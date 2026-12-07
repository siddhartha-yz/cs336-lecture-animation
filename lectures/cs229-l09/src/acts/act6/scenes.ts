// Stanford CS229 Spring 2026 · Lecture 9 · Act 6 (Vectorization, Conventions & Unified Synthesis)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero Chinese/CJK on canvas (pure math notation + sparse 1-3 word English labels)
//   - Zero jitter (100% locked 2D camera, bounded one-way settles, 60-frame static-shimmer = 0)
//   - Zero PPT headers, zero bottom banners, zero bilingualAnchor(), zero g.glass()
//   - 300gsm archival cotton-paper + watercolor + fountain-pen Plate #3 on s04 (Eqs. 7.85-7.88)
//   - Cinema 3D mathematical stages on s05 (3D matrix transpose & arc-swap) and s10 (dual 3D loss landscapes)
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Cam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  drawBracket,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  BATCH_B,
  INPUT_DIM_D,
  WEIGHT_ROWS,
  buildMatrixSlab3D,
  descentParticleAt,
  inputCellAlpha,
  outputCellAlpha,
  sampleDescentPath,
  testLossSurface,
  trainLossSurface,
  weightCellAlpha,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE / PAPER_INK compliant)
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
    fillAlpha = 0.14,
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

function drawWire(
  g: Stage,
  p0: Point,
  p1: Point,
  color: string,
  {
    st = 2.2,
    a = 1,
    t = 1,
    arrow = true,
    dashed = false,
    glow = 0,
    bend = 0,
    main = false,
  }: {
    st?: number;
    a?: number;
    t?: number;
    arrow?: boolean;
    dashed?: boolean;
    glow?: number;
    bend?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || t <= 0.005) return;
  const dx = p1[0] - p0[0];
  const c1: Point = [p0[0] + dx * 0.45, p0[1] + bend];
  const c2: Point = [p1[0] - dx * 0.45, p1[1] + bend];
  g.bezier(p0, c1, c2, p1, color, {st, a, t, arrow, dashed, glow, main});
}

function drawColumnCells(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  color: string,
  color2: string,
  {
    a = 1,
    glow = 0,
    dashed = false,
    fillScale = 0.72,
    main = true,
    cellAlphaFn,
  }: {
    a?: number;
    glow?: number;
    dashed?: boolean;
    fillScale?: number;
    main?: boolean;
    cellAlphaFn?: (r: number) => number;
  } = {},
): void {
  if (a <= 0.005) return;
  const pad = 5;
  const cellH = (h - pad * (rows - 1)) / rows;
  for (let r = 0; r < rows; r++) {
    const cy = y + r * (cellH + pad);
    const inten = cellAlphaFn ? cellAlphaFn(r) : 0.68;
    if (dashed) {
      g.rect([x, cy, w, cellH], color, 2.0, a * 0.82, main && r === 0, true, glow);
      g.data([x + 2, cy + 2, w - 4, cellH - 4], color, a * 0.16 * inten, 0);
    } else {
      g.gradRect([x, cy, w, cellH], color, color2, {
        dir: 'y',
        line: color,
        st: 1.4,
        a: a * (0.28 + fillScale * 0.62 * inten),
        glow,
        main: main && (r === 0 || r === rows - 1),
      });
    }
  }
}

function drawInkBrackets(
  g: Stage,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  color: string,
  a: number,
  seed: number,
  hook = 12,
): void {
  if (a <= 0.005) return;
  g.inkLine([x0 + hook, y0, x0, y0], color, {st: 2.0, a, t: a, seed, wobble: 0.4, wetTip: false});
  g.inkLine([x0, y0, x0, y1], color, {st: 2.2, a, t: a, seed: seed + 1, wobble: 0.45, wetTip: false});
  g.inkLine([x0, y1, x0 + hook, y1], color, {st: 2.0, a, t: a, seed: seed + 2, wobble: 0.4, wetTip: false});
  g.inkLine([x1 - hook, y0, x1, y0], color, {st: 2.0, a, t: a, seed: seed + 3, wobble: 0.4, wetTip: false});
  g.inkLine([x1, y0, x1, y1], color, {st: 2.2, a, t: a, seed: seed + 4, wobble: 0.45, wetTip: false});
  g.inkLine([x1, y1, x1 - hook, y1], color, {st: 2.0, a, t: a, seed: seed + 5, wobble: 0.4, wetTip: false});
}

// ===========================================================================
// s01 · bracket_vs_paren_notation (2615f) — Dual Superscript Disambiguation
// ===========================================================================
function bracketVsParenNotation(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tBrackets = on(b, 'brackets', 44);
  const tLayerSym = on(b, 'layerSym', 42);
  const tLayerNum = on(b, 'layerNum', 40);
  const tParens = on(b, 'parens', 44);
  const tFocus = on(b, 'focus', 44);
  const tExIdx = on(b, 'exIndex', 40);
  const tBatch = on(b, 'minibatch', 44);
  const tSide = on(b, 'sideBySide', 44);
  const wEq1 = on(b, 'eq1', 46);
  const wEq23 = on(b, 'eq23', 46);

  // --- Center Hero Dual-Superscript Symbol ---
  const heroA = Math.max(intro * 0.95, tSide);
  const heroY = 266;
  drawCirclePoly(g, 960, heroY, 134, {
    fill: P.blue,
    line: P.cyan,
    st: 1.5,
    a: intro * 0.32,
    fillAlpha: 0.08,
    glow: 10 * tSide,
    main: true,
  });
  g.tex(
    `z^{\\textcolor{${P.cyan}}{[1]}\\textcolor{${P.gold}}{(2)}}`,
    960,
    heroY + 6,
    92,
    'formula',
    {color: P.white, a: heroA, glow: 8 * Math.max(tBrackets, tParens)},
  );

  // Crisp glowing anchor dots above [1] and (2) (zero overlap with glyphs)
  if (tBrackets > 0.01) {
    drawGlowDot(g, 956, heroY - 56, 5.5, P.cyan, {a: tBrackets * 0.95, glow: 12});
  }
  if (tParens > 0.01) {
    drawGlowDot(g, 1026, heroY - 56, 5.5, P.gold, {a: tParens * 0.95, glow: 12});
  }

  // --- LEFT WING: Square Brackets [l] -> Vertical Network Layer Stack ---
  const leftA = Math.max(intro * 0.28, tBrackets);
  g.bezier(
    [952, heroY - 60],
    [790, 128],
    [605, 136],
    [470, 206],
    P.cyan,
    {st: 2.8, a: leftA * 0.92, t: Math.max(intro * 0.35, tBrackets), arrow: true, glow: 10 * tBrackets, main: true},
  );
  safeText(g, 'Layer Index', 340, 114, 27, 'anchor', {
    color: P.cyan,
    a: leftA,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.cyan}}{[1],\\; [2],\\; \\dots,\\; [r]}`, 340, 160, 26, 'formula', {
    color: P.cyan,
    a: leftA * 0.94,
  });

  // Vertical 3-layer stack geometry (x = 180..480, y = 235..515)
  const layerYs = [255, 375, 495];
  const layerLabels = ['[1]', '[2]', '[r]'];
  for (let i = 0; i < 3; i++) {
    const ly = layerYs[i];
    const lit = i === 0 ? Math.max(leftA, tLayerNum) : leftA * 0.82;
    for (let k = 0; k < 4; k++) {
      const nx = 215 + k * 76;
      drawCirclePoly(g, nx, ly, 16, {
        fill: i === 0 ? P.cyan : P.blue,
        line: i === 0 ? P.cyan : P.lightCyan,
        st: 2.0,
        a: lit,
        fillAlpha: i === 0 ? 0.24 : 0.12,
        glow: i === 0 ? 10 * tLayerNum : 0,
        main: (i === 0 || i === 2) && k === 0,
      });
      if (i < 2) {
        g.line([nx, ly + 18, nx, layerYs[i + 1] - 18], P.blue, 1.4, leftA * 0.45, false, false);
      }
    }
    g.tex(`\\textcolor{${i === 0 ? P.cyan : P.lightCyan}}{${layerLabels[i]}}`, 148, ly, 24, 'formula', {
      a: lit,
    });
  }
  if (tLayerSym > 0.01) {
    g.tex(
      `W^{\\textcolor{${P.cyan}}{[1]}},\\;\\; b^{\\textcolor{${P.cyan}}{[1]}},\\;\\; z^{\\textcolor{${P.cyan}}{[1]}}`,
      340,
      554,
      28,
      'formula',
      {color: P.white, a: tLayerSym * 0.96, glow: 6 * tLayerNum},
    );
  }

  // --- RIGHT WING: Parentheses (i) -> Horizontal Dataset Mini-Batch ---
  const rightA = Math.max(intro * 0.28, tParens);
  g.bezier(
    [1030, heroY - 60],
    [1190, 128],
    [1345, 136],
    [1465, 206],
    P.gold,
    {st: 2.8, a: rightA * 0.92, t: Math.max(intro * 0.35, tParens), arrow: true, glow: 10 * tParens, main: true},
  );
  safeText(g, 'Example Index', 1580, 114, 27, 'anchor', {
    color: P.gold,
    a: rightA,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.gold}}{(1),\\; (2),\\; (3)}`, 1580, 160, 26, 'formula', {
    color: P.gold,
    a: rightA * 0.94,
  });

  // Three horizontal mini-batch example column glyphs (x = 1405..1755, y = 232..470)
  const exCols: readonly [number, string, string, string][] = [
    [1440, P.cyan, P.blue, 'x^{(1)}'],
    [1560, P.green, P.cyan, 'x^{(2)}'],
    [1680, P.gold, P.orange, 'x^{(3)}'],
  ];
  for (let j = 0; j < 3; j++) {
    const [ex, c1, c2, tex] = exCols[j];
    const lit = Math.max(rightA * 0.85, tFocus, tBatch);
    drawColumnCells(g, ex, 240, 44, 212, 5, c1, c2, {
      a: lit,
      glow: j === 1 ? 10 * tExIdx : 4 * tBatch,
      main: j === 2,
      cellAlphaFn: (r) => inputCellAlpha(r, j),
    });
    g.tex(`\\textcolor{${c1}}{${tex}}`, ex + 22, 488, 26, 'formula', {a: lit});
  }
  if (tBatch > 0.01) {
    safeText(g, 'Mini-Batch (3 Examples)', 1580, 536, 22, 'gloss', {
      color: P.gold,
      a: tBatch * 0.92,
    });
  }

  // --- LOWER STAGE: Three Parallel Layer-1 Pre-Activation Equations ---
  const sepA = Math.max(tBatch * 0.55, wEq1);
  if (sepA > 0.005) {
    g.line([180, 594, 1740, 594], P.axis, 1.4, sepA * 0.5, false, false, true);
  }
  if (wEq1 > 0.005) {
    g.tex(
      `z^{\\textcolor{${P.cyan}}{[1]}\\textcolor{${P.cyan}}{(1)}} = W^{\\textcolor{${P.cyan}}{[1]}} x^{\\textcolor{${P.cyan}}{(1)}} + b^{\\textcolor{${P.cyan}}{[1]}}`,
      960,
      656,
      36,
      'formula',
      {color: P.white, a: clamp(wEq1 * 1.8), write: wEq1, glow: 6},
    );
  }
  if (wEq23 > 0.005) {
    g.tex(
      `z^{\\textcolor{${P.cyan}}{[1]}\\textcolor{${P.green}}{(2)}} = W^{\\textcolor{${P.cyan}}{[1]}} x^{\\textcolor{${P.green}}{(2)}} + b^{\\textcolor{${P.cyan}}{[1]}}`,
      540,
      758,
      34,
      'formula',
      {color: P.white, a: clamp(wEq23 * 1.8), write: wEq23},
    );
    g.tex(
      `z^{\\textcolor{${P.cyan}}{[1]}\\textcolor{${P.gold}}{(3)}} = W^{\\textcolor{${P.cyan}}{[1]}} x^{\\textcolor{${P.gold}}{(3)}} + b^{\\textcolor{${P.cyan}}{[1]}}`,
      1380,
      758,
      34,
      'formula',
      {color: P.white, a: clamp(wEq23 * 1.8), write: wEq23},
    );
  }
}

// ===========================================================================
// s02 · column_stacking_math_form (2560f) — Stacking Columns into X & Z^[1]
// ===========================================================================
function columnStackingMathForm(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tDefX = on(b, 'defX', 44);
  const tCol1 = on(b, 'col1', 36);
  const tCol2 = on(b, 'col2', 36);
  const tCol3 = on(b, 'col3', 36);
  // Smooth one-way column-stacking glide over frames [720..1120] (settles well before stableFrame 1340!)
  const stackT = ease(clamp((b.frame - 720) / 400));
  const tW = on(b, 'wShape', 44);
  const tB = on(b, 'bShape', 42);
  const tMult = on(b, 'multWX', 46);
  // Bounded sweep of W^[1] across all 3 columns of X over [1540..1980] (settles cleanly at 1980!)
  const sweepT = ease(clamp((b.frame - 1540) / 440));
  const wUnified = on(b, 'addBias', 48);

  // --- Top Unified Matrix Equation (Eq. 7.86) ---
  if (wUnified > 0.005) {
    g.tex(
      `Z^{\\textcolor{${P.cyan}}{[1]}} = W^{\\textcolor{${P.cyan}}{[1]}} X + b^{\\textcolor{${P.cyan}}{[1]}} \\in \\mathbb{R}^{4 \\times 3}`,
      960,
      108,
      44,
      'formula',
      {color: P.white, a: clamp(wUnified * 1.8), write: wUnified, glow: 8},
    );
  } else {
    safeText(g, 'Column-Major Stacking', 960, 102, 28, 'anchor', {
      color: P.cyan,
      a: intro * 0.92 * (1 - clamp(wUnified * 2)),
      weight: 700,
    });
  }

  // --- LEFT: Weight Matrix W^[1] (4 x d) ---
  const wx = 178;
  const wy = 290;
  const ww = 292;
  const wh = 280;
  const wA = Math.max(intro * 0.25, tW);
  if (wA > 0.005) {
    drawBracket(g, wx - 14, wy - 8, wy + wh + 8, 'left', {color: P.cyan, a: wA, main: true});
    drawBracket(g, wx + ww + 14, wy - 8, wy + wh + 8, 'right', {color: P.cyan, a: wA, main: true});
    const cellW = (ww - 4 * 5) / INPUT_DIM_D;
    const cellH = (wh - 3 * 5) / WEIGHT_ROWS;
    for (let r = 0; r < WEIGHT_ROWS; r++) {
      for (let c = 0; c < INPUT_DIM_D; c++) {
        const cx = wx + c * (cellW + 5);
        const cy = wy + r * (cellH + 5);
        g.gradRect([cx, cy, cellW, cellH], P.cyan, P.blue, {
          dir: 'x',
          line: P.cyan,
          st: 1.1,
          a: wA * (0.28 + 0.54 * weightCellAlpha(r, c)),
          glow: 6 * tMult,
          main: r === 0 && c === 0,
        });
      }
    }
    g.tex(`W^{\\textcolor{${P.cyan}}{[1]}} \\in \\mathbb{R}^{4 \\times d}`, wx + ww * 0.5, 628, 28, 'formula', {
      color: P.cyan,
      a: wA,
    });
  }

  // --- CENTER-LEFT: Stacked Input Matrix X (d x 3) ---
  const xBase = 582;
  const xy = 246;
  const colW = 54;
  const colH = 368;
  const colGap = 12;
  const colConfigs: readonly [string, string, number, string, number][] = [
    [P.cyan, P.blue, 0, 'x^{(1)}', tCol1],
    [P.green, P.cyan, 1, 'x^{(2)}', tCol2],
    [P.gold, P.orange, 2, 'x^{(3)}', tCol3],
  ];

  // Brackets snap around X as columns lock together
  const brA = Math.max(intro * 0.25, tDefX) * (0.35 + 0.65 * stackT);
  const xLeftEdge = xBase - 14;
  const xRightEdge = xBase + 3 * colW + 2 * colGap + 14;
  drawBracket(g, xLeftEdge, xy - 8, xy + colH + 8, 'left', {color: P.white, a: brA, main: true});
  drawBracket(g, xRightEdge, xy - 8, xy + colH + 8, 'right', {color: P.white, a: brA, main: true});

  for (let j = 0; j < BATCH_B; j++) {
    const [c1, c2, idx, sym, cueA] = colConfigs[j];
    const startX = 1120 + idx * 142;
    const endX = xBase + idx * (colW + colGap);
    const curX = mix(startX, endX, stackT);
    const colA = Math.max(intro * 0.78, cueA);
    const colSweepHit = tMult > 0.01 ? ease(clamp(sweepT * 3 - idx)) : 0;
    drawColumnCells(g, curX, xy, colW, colH, INPUT_DIM_D, c1, c2, {
      a: colA,
      glow: 6 * cueA + 10 * colSweepHit * (1 - clamp(sweepT * 3 - idx - 1) * 0.5),
      main: idx === 2,
      cellAlphaFn: (r) => inputCellAlpha(r, idx),
    });
    g.tex(`\\textcolor{${c1}}{${sym}}`, curX + colW * 0.5, xy - 30, 23, 'formula', {
      a: colA,
    });
  }
  g.tex(`X = \\bigl[\\,x^{(1)}\\;\\; x^{(2)}\\;\\; x^{(3)}\\,\\bigr] \\in \\mathbb{R}^{d \\times 3}`, xBase + (xRightEdge - xLeftEdge) * 0.5 - 14, 658, 25, 'formula', {
    color: P.white,
    a: Math.max(intro * 0.4, stackT),
  });
  safeText(g, 'Column-Major X', xBase + 92, 708, 22, 'gloss', {
    color: P.gloss,
    a: Math.max(intro * 0.35, stackT),
  });

  // --- CENTER-RIGHT: Bias Column Vector b^[1] (4 x 1) in exact equation order W^[1] X + b^[1] = Z^[1] ---
  const zY = 290;
  const zH = 280;
  if (tB > 0.01) {
    const bx = 958;
    const bw = 64;
    g.tex(`+`, 864, zY + zH * 0.5, 42, 'formula', {color: P.gold, a: tB * 0.92});
    drawBracket(g, bx - 12, zY - 8, zY + zH + 8, 'left', {color: P.gold, a: tB, main: true});
    drawBracket(g, bx + bw + 12, zY - 8, zY + zH + 8, 'right', {color: P.gold, a: tB, main: true});
    drawColumnCells(g, bx, zY, bw, zH, WEIGHT_ROWS, P.gold, P.orange, {
      a: tB,
      glow: 10 * wUnified,
      main: true,
      cellAlphaFn: (r) => 0.62 + 0.1 * r,
    });
    g.tex(`b^{\\textcolor{${P.gold}}{[1]}} \\in \\mathbb{R}^{4 \\times 1}`, bx + bw * 0.5, 628, 26, 'formula', {
      color: P.gold,
      a: tB,
    });
  }

  // --- RIGHT: Unified Output Matrix Z^[1] (4 x 3) ---
  const zX = 1266;
  const zColW = 68;
  const zColGap = 14;
  if (tMult > 0.01) {
    const zTotalW = 3 * zColW + 2 * zColGap;
    g.tex(`=`, 1142, zY + zH * 0.5, 42, 'formula', {color: P.gold, a: tMult * 0.92, glow: 6});
    // Graceful overhead column-correspondence arcs (completely clear of matrix cells!)
    for (let j = 0; j < BATCH_B; j++) {
      const [c1] = colConfigs[j];
      const prog = ease(clamp(sweepT * 3 - j * 0.85));
      if (prog <= 0.01) continue;
      const sx = xBase + j * (colW + colGap) + colW * 0.5;
      const tx = zX + j * (zColW + zColGap) + zColW * 0.5;
      const arcTop = 192 - j * 14;
      g.bezier(
        [sx, xy - 48],
        [mix(sx, tx, 0.35), arcTop],
        [mix(sx, tx, 0.65), arcTop],
        [tx, zY - 52],
        c1,
        {st: 2.0, a: prog * 0.62, t: prog, arrow: true, glow: 6},
      );
    }
    drawBracket(g, zX - 14, zY - 8, zY + zH + 8, 'left', {color: P.white, a: tMult, main: true});
    drawBracket(g, zX + zTotalW + 14, zY - 8, zY + zH + 8, 'right', {color: P.white, a: tMult, main: true});
    const outLabels = ['z^{[1](1)}', 'z^{[1](2)}', 'z^{[1](3)}'];
    for (let j = 0; j < BATCH_B; j++) {
      const [c1, c2] = colConfigs[j];
      const prog = ease(clamp(sweepT * 3 - j * 0.85));
      if (prog <= 0.01) continue;
      const cx = zX + j * (zColW + zColGap);
      drawColumnCells(g, cx, zY, zColW, zH, WEIGHT_ROWS, c1, c2, {
        a: prog,
        glow: 8 * wUnified,
        main: j === 2,
        cellAlphaFn: (r) => outputCellAlpha(r, j),
      });
      g.tex(`\\textcolor{${c1}}{${outLabels[j]}}`, cx + zColW * 0.5, zY - 30, 21, 'formula', {a: prog});
    }
    g.tex(`Z^{\\textcolor{${P.cyan}}{[1]}} \\in \\mathbb{R}^{4 \\times 3}`, zX + zTotalW * 0.5, 628, 28, 'formula', {
      color: P.white,
      a: tMult,
    });
    safeText(g, 'Unified Output', zX + zTotalW * 0.5, 678, 22, 'gloss', {
      color: P.gold,
      a: Math.max(tMult * 0.5, wUnified),
    });
  }

  // Equation citation whisper at bottom left (well above y=890)
  safeText(g, 'Eqs. (7.85) & (7.86)', 960, 814, 21, 'source', {
    color: P.gloss,
    a: Math.max(intro * 0.55, wUnified) * 0.85,
  });
}

// ===========================================================================
// s03 · broadcasting_bias_matrix (2858f) — Shape Mismatch -> Virtual Columns
// ===========================================================================
function broadcastingBiasMatrix(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tWx = on(b, 'wxShape', 42);
  const tBias = on(b, 'bShape', 42);
  const tUndef = on(b, 'undef', 44);
  const tBcast = on(b, 'bcast', 48);
  const tFocus = on(b, 'focus', 44);
  // Smooth virtual column projection over [1710..2020] (settles completely at 2020!)
  const ghostT = ease(clamp((b.frame - 1710) / 310));
  const wZEq = on(b, 'zEq', 48);
  const tZeroRam = on(b, 'zeroRam', 44);

  // --- Top Equation: Phase-Swap from Dimension Check to Eq. 7.87 ---
  const [phaseCheckA, phaseEq787A] = phaseSwap(on(b, 'zEq', 56, -24));
  if (phaseCheckA > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{W^{[1]} X} \\;\\;+\\;\\; \\textcolor{${P.gold}}{b^{[1]}}`,
      960,
      104,
      44,
      'formula',
      {color: P.white, a: intro * phaseCheckA},
    );
  }
  if (phaseEq787A > 0.01) {
    g.tex(
      `Z^{[1]} = W^{[1]} X + \\textcolor{${P.gold}}{\\tilde{b}^{[1]}} = W^{[1]} X + \\bigl[\\,\\textcolor{${P.gold}}{b^{[1]}}\\;\\; \\textcolor{${P.gold}}{b^{[1]}}\\;\\; \\textcolor{${P.gold}}{b^{[1]}}\\,\\bigr]`,
      960,
      104,
      38,
      'formula',
      {color: P.white, a: phaseEq787A, write: wZEq, glow: 8},
    );
  }

  // --- LEFT MATRIX: W^[1] X (4 x 3), symmetrically balanced around x = 960 ---
  const matY = 272;
  const matH = 340;
  const colW = 68;
  const colGap = 14;
  const wxX = 348;
  const wxW = 3 * colW + 2 * colGap; // 232 (348..580)
  const colPalette: readonly [string, string][] = [
    [P.cyan, P.blue],
    [P.green, P.cyan],
    [P.lightCyan, P.blue],
  ];

  drawBracket(g, wxX - 14, matY - 8, matY + matH + 8, 'left', {color: P.cyan, a: intro, main: true});
  drawBracket(g, wxX + wxW + 14, matY - 8, matY + matH + 8, 'right', {color: P.cyan, a: intro, main: true});
  for (let j = 0; j < 3; j++) {
    const [c1, c2] = colPalette[j];
    drawColumnCells(g, wxX + j * (colW + colGap), matY, colW, matH, WEIGHT_ROWS, c1, c2, {
      a: intro * (0.72 + 0.28 * tWx),
      glow: 6 * tWx,
      main: j === 0,
      cellAlphaFn: (r) => outputCellAlpha(r, j),
    });
  }
  g.tex(`W^{[1]} X`, wxX + wxW * 0.5, 224, 30, 'formula', {color: P.cyan, a: intro});
  g.tex(`\\textcolor{${P.cyan}}{4 \\times 3}`, wxX + wxW * 0.5, 650, 30, 'formula', {
    a: Math.max(intro * 0.65, tWx),
    glow: 8 * tUndef * (1 - tBcast),
  });

  // Plus operator between W^[1]X and b^[1]
  g.tex(`+`, 712, matY + matH * 0.5, 46, 'formula', {color: P.white, a: intro});

  // --- CENTER MATRIX: b^[1] (4 x 1) -> Broadcasted Virtual \tilde{b}^{[1]} (4 x 3) ---
  const bx = 844;
  const expandW = mix(colW, 3 * colW + 2 * colGap, ghostT);
  drawBracket(g, bx - 14, matY - 8, matY + matH + 8, 'left', {color: P.gold, a: intro, main: true});
  drawBracket(g, bx + expandW + 14, matY - 8, matY + matH + 8, 'right', {color: P.gold, a: intro, main: true});

  // Real bias column 0 (solid gold)
  drawColumnCells(g, bx, matY, colW, matH, WEIGHT_ROWS, P.gold, P.orange, {
    a: Math.max(intro * 0.8, tBias),
    glow: 10 * tBias,
    main: true,
    cellAlphaFn: (r) => 0.65 + 0.08 * r,
  });

  // Virtual ghost columns 1 & 2 projecting smoothly to the right during ghostT
  for (let copyIdx = 1; copyIdx <= 2; copyIdx++) {
    const copyProg = ease(clamp(ghostT * 2 - (copyIdx - 1) * 0.48));
    if (copyProg <= 0.01) continue;
    const gx = mix(bx, bx + copyIdx * (colW + colGap), copyProg);
    drawColumnCells(g, gx, matY, colW, matH, WEIGHT_ROWS, P.gold, P.orange, {
      a: copyProg * 0.72,
      dashed: true,
      glow: 6 * copyProg,
      main: copyIdx === 2,
      cellAlphaFn: (r) => 0.55 + 0.08 * r,
    });
    // Clean overhead broadcast arc staying in y = 212..258 (well below \tilde{b}^{[1]} at y=174!)
    g.bezier(
      [bx + colW * 0.5, matY - 14],
      [mix(bx + colW * 0.5, gx + colW * 0.5, 0.45), matY - 40 - copyIdx * 16],
      [mix(bx + colW * 0.5, gx + colW * 0.5, 0.75), matY - 40 - copyIdx * 16],
      [gx + colW * 0.5, matY - 14],
      P.gold,
      {st: 2.0, a: copyProg * 0.85, t: copyProg, arrow: true, dashed: true, glow: 6},
    );
  }

  // Smooth crossfade label above b^[1] -> \tilde{b}^{[1]}
  const [bLblA, tildeLblA] = crossfade(ghostT);
  if (bLblA > 0.01) {
    g.tex(`b^{[1]}`, bx + colW * 0.5, 224, 30, 'formula', {color: P.gold, a: intro * bLblA});
  }
  if (tildeLblA > 0.01) {
    g.tex(`\\tilde{b}^{[1]}`, bx + (3 * colW + 2 * colGap) * 0.5, 174, 32, 'formula', {
      color: P.gold,
      a: tildeLblA,
      glow: 8,
    });
  }

  // Dimension below bias column crossfades 4x1 -> 4x3 (virtual)
  const [dim1A, dim3A] = crossfade(ghostT);
  if (dim1A > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{4 \\times 1}`, bx + colW * 0.5, 650, 30, 'formula', {
      a: Math.max(intro * 0.65, tBias) * dim1A,
    });
  }
  if (dim3A > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{4 \\times 3}\\;\\text{(virtual)}`, bx + (3 * colW + 2 * colGap) * 0.5, 650, 26, 'formula', {
      color: P.gloss,
      a: dim3A,
    });
  }

  // --- Mismatch Warning Pulse (fades out cleanly once broadcasting engages!) ---
  const warnA = tUndef * (1 - tBcast);
  if (warnA > 0.01) {
    g.bezier(
      [wxX + wxW * 0.5 + 48, 650],
      [660, 728],
      [740, 728],
      [bx + colW * 0.5 - 48, 650],
      P.coral,
      {st: 3.0, a: warnA * 0.95, t: tUndef, arrow: false, dashed: true, glow: 12},
    );
    g.tex(`\\textcolor{${P.coral}}{3 \\neq 1}`, 700, 726, 32, 'formula', {
      a: warnA,
      glow: 10,
    });
    safeText(g, 'Undefined in Strict Linear Algebra', 700, 778, 22, 'anchor', {
      color: P.coral,
      a: warnA * 0.94,
    });
  }

  // --- Broadcasting Active Callout & Zero-RAM Confirmation ---
  if (tBcast > 0.01) {
    safeText(g, 'Broadcasting', 960, 722, 26, 'anchor', {
      color: P.gold,
      a: tBcast * 0.95,
      weight: 700,
    });
  }
  if (tZeroRam > 0.01) {
    g.line([782, 762, 1138, 762], P.green, 2.0, tZeroRam * 0.85, false, false, false, 8);
    safeText(g, 'Virtual Broadcast · 0 Extra RAM', 960, 798, 24, 'anchor', {
      color: P.green,
      a: tZeroRam * 0.96,
      weight: 700,
    });
  }

  // --- RIGHT MATRIX: Aligned Output Z^[1] = W^[1]X + \tilde{b}^{[1]} (4 x 3) ---
  const resA = Math.max(intro * 0.28, tFocus * 0.45, wZEq);
  if (resA > 0.01) {
    const eqX = 1208;
    const zx = 1340;
    const zw = 3 * colW + 2 * colGap;
    g.tex(`=`, eqX, matY + matH * 0.5, 46, 'formula', {color: P.white, a: resA});
    drawBracket(g, zx - 14, matY - 8, matY + matH + 8, 'left', {color: P.green, a: resA, main: true});
    drawBracket(g, zx + zw + 14, matY - 8, matY + matH + 8, 'right', {color: P.green, a: resA, main: true});
    for (let j = 0; j < 3; j++) {
      const [c1] = colPalette[j];
      drawColumnCells(g, zx + j * (colW + colGap), matY, colW, matH, WEIGHT_ROWS, c1, P.gold, {
        a: resA,
        glow: 8 * wZEq,
        main: j === 2,
        cellAlphaFn: (r) => outputCellAlpha(r, j),
      });
    }
    g.tex(`Z^{[1]} \\in \\mathbb{R}^{4 \\times 3}`, zx + zw * 0.5, 224, 30, 'formula', {
      color: P.green,
      a: resA,
    });
    safeText(g, 'Virtual Columns Aligned', zx + zw * 0.5, 650, 23, 'gloss', {
      color: P.green,
      a: resA * 0.92,
    });
  }
}

// ===========================================================================
// s04 · column_vs_row_vectorization_plate (3177f) — COTTON-PAPER PLATE #3
// ===========================================================================
function columnVsRowVectorizationPlate(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tLeft = on(b, 'leftCol', 44);
  const tColX = on(b, 'colX', 44);
  const tColW = on(b, 'colW', 44);
  const wColZ = on(b, 'focus', 48);
  const tRight = on(b, 'rightRow', 46);
  const tRowX = on(b, 'rowX', 44);
  const tRowW = on(b, 'rowW', 44);
  const tRowB = on(b, 'rowB', 42);
  const wRowZ = on(b, 'rowZ', 48);

  // Tactile 300gsm sheet settle over first 48f, then 100% locked identity (0 shimmer!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.012, 1.0, settle), 0, mix(-6, 0, settle), [960, 470]);
  }

  // 300gsm Arches archival cotton rag sheet (88.5% wide, 85.8% high, ends at y=852 << 890)
  g.paper([110, 88, 1700, 764], intro, 22954);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const prussian = PAPER_INK.prussian;
  const vermilion = PAPER_INK.vermilion;
  const ochre = PAPER_INK.ochre;
  const emerald = PAPER_INK.emerald;

  // --- Masthead + Double Booktabs Rule ---
  safeText(g, 'Column-Major vs. Row-Major Vectorization', 180, 134, 28, 'anchor', {
    color: ink,
    a: intro * 0.96,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eqs. (7.85)–(7.88)', 1740, 134, 24, 'anchor', {
    color: sepia,
    a: intro * 0.92,
    align: 'right',
  });
  g.booktabsRule(180, 1740, 168, ruleInk, {
    a: intro * 0.88,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 601,
  });

  // Center Vertical Archival Divider Line
  g.inkLine([960, 190, 960, 762], ruleInk, {
    st: 1.8,
    a: intro * 0.72,
    t: ease(clamp((b.frame - 12) / 48)),
    dashed: false,
    seed: 605,
    wobble: 0.4,
    wetTip: false,
  });

  // =========================================================================
  // LEFT COLUMN: Column-Major (Papers / Notes) — Deep Prussian Blue Ink
  // =========================================================================
  const leftA = Math.max(intro * 0.75, tLeft);
  safeText(g, 'Column-Major (Papers / Notes)', 555, 208, 25, 'anchor', {
    color: prussian,
    a: leftA,
    weight: 700,
  });
  g.booktabsRule(210, 900, 234, prussian, {a: leftA * 0.55, t: leftA, double: false, seed: 611});

  // Hand-drawn Fountain-Pen 3-Column Matrix Multiplication Diagram (y = 264..450)
  const diagA = Math.max(leftA * 0.85, tColX);
  // W^[1] (4 x d) block
  const lwX = 248;
  const lwY = 294;
  const lwW = 148;
  const lwH = 112;
  drawInkBrackets(g, lwX, lwX + lwW, lwY, lwY + lwH, prussian, Math.max(diagA * 0.7, tColW), 620, 10);
  g.watercolor([lwX + 10, lwY + 8, lwW - 20, lwH - 16], PAPER_INK.prussianWash, {
    a: Math.max(diagA * 0.32, tColW * 0.45),
    t: 1,
    style: 'wash',
    seed: 626,
    pooling: 0.75,
  });
  for (let r = 1; r < 4; r++) {
    const ry = lwY + (r / 4) * lwH;
    g.inkLine([lwX + 12, ry, lwX + lwW - 12, ry], prussian, {
      st: 1.2,
      a: diagA * 0.48,
      t: diagA,
      seed: 630 + r,
      wobble: 0.3,
      wetTip: false,
    });
  }
  g.tex(`\\textcolor{${prussian}}{W^{[1]}}`, lwX + lwW * 0.5, lwY - 24, 24, 'formula', {
    a: Math.max(diagA * 0.8, tColW),
    ink: 'fountain',
  });
  g.tex(`\\textcolor{${sepia}}{4 \\times d}`, lwX + lwW * 0.5, lwY + lwH + 26, 21, 'formula', {
    a: Math.max(diagA * 0.75, tColW),
    ink: 'fountain',
  });

  // X (d x 3) with 3 vertical watercolor columns
  const lxX = 434;
  const lxY = 278;
  const lxW = 128;
  const lxH = 144;
  drawInkBrackets(g, lxX, lxX + lxW, lxY, lxY + lxH, prussian, diagA, 640, 10);
  const colWashes = [PAPER_INK.prussianWash, PAPER_INK.emeraldWash, PAPER_INK.ochreWash];
  for (let c = 0; c < 3; c++) {
    const cx = lxX + 14 + c * 35;
    g.watercolor([cx, lxY + 10, 28, lxH - 20], colWashes[c], {
      a: diagA * 0.56,
      t: 1,
      style: 'wash',
      seed: 646 + c,
      pooling: 0.82,
    });
    g.inkLine([cx + 14, lxY + 14, cx + 14, lxY + lxH - 14], ink, {
      st: 1.3,
      a: diagA * 0.45,
      t: diagA,
      seed: 650 + c,
      wobble: 0.3,
      wetTip: false,
    });
  }
  g.tex(`\\textcolor{${prussian}}{X}`, lxX + lxW * 0.5, lxY - 22, 24, 'formula', {a: diagA, ink: 'fountain'});
  g.tex(`\\textcolor{${sepia}}{d \\times 3}`, lxX + lxW * 0.5, lxY + lxH + 24, 21, 'formula', {a: diagA, ink: 'fountain'});

  // + \tilde{b}^{[1]} -> Z^[1] (4 x 3)
  g.tex(`\\textcolor{${ink}}{+}`, 588, 350, 26, 'formula', {a: diagA, ink: 'fountain'});
  const lbX = 616;
  const lbY = 294;
  const lbW = 84;
  const lbH = 112;
  drawInkBrackets(g, lbX, lbX + lbW, lbY, lbY + lbH, ochre, diagA, 656, 8);
  g.watercolor([lbX + 10, lbY + 10, 20, lbH - 20], PAPER_INK.goldWash, {a: diagA * 0.52, t: 1, seed: 662});
  g.inkLine([lbX + 42, lbY + 14, lbX + 42, lbY + lbH - 14], ochre, {st: 1.4, a: diagA * 0.65, t: diagA, dashed: true, seed: 663, wetTip: false});
  g.inkLine([lbX + 64, lbY + 14, lbX + 64, lbY + lbH - 14], ochre, {st: 1.4, a: diagA * 0.65, t: diagA, dashed: true, seed: 664, wetTip: false});
  g.tex(`\\textcolor{${ochre}}{\\tilde{b}^{[1]}}`, lbX + lbW * 0.5, lbY - 24, 23, 'formula', {a: diagA, ink: 'fountain'});

  g.tex(`\\textcolor{${ink}}{=}`, 726, 350, 26, 'formula', {a: diagA, ink: 'fountain'});
  const lzX = 754;
  const lzW = 118;
  drawInkBrackets(g, lzX, lzX + lzW, lwY, lwY + lwH, prussian, diagA, 670, 9);
  for (let c = 0; c < 3; c++) {
    g.watercolor([lzX + 12 + c * 32, lwY + 10, 26, lwH - 20], colWashes[c], {a: diagA * 0.45, t: 1, seed: 676 + c});
  }
  g.tex(`\\textcolor{${prussian}}{Z^{[1]}}`, lzX + lzW * 0.5, lwY - 24, 24, 'formula', {a: diagA, ink: 'fountain'});
  g.tex(`\\textcolor{${sepia}}{4 \\times 3}`, lzX + lzW * 0.5, lwY + lwH + 26, 21, 'formula', {a: diagA, ink: 'fountain'});

  // Left Fountain-Pen Equations (y = 516..710)
  g.tex(
    `\\textcolor{${ink}}{X = [\\,x^{(1)}\\;\\; x^{(2)}\\;\\; x^{(3)}\\,] \\in \\textcolor{${prussian}}{\\mathbb{R}^{d \\times 3}}}`,
    555,
    518,
    27,
    'formula',
    {a: Math.max(leftA * 0.65, tColX), ink: 'fountain'},
  );
  g.tex(
    `\\textcolor{${ink}}{W^{[1]} \\in \\textcolor{${prussian}}{\\mathbb{R}^{4 \\times d}},\\quad \\tilde{b}^{[1]} \\in \\textcolor{${ochre}}{\\mathbb{R}^{4 \\times 3}}}`,
    555,
    586,
    27,
    'formula',
    {a: Math.max(leftA * 0.65, tColW), ink: 'fountain'},
  );
  const colEqTex = `\\textcolor{${prussian}}{Z^{[1]}} = \\textcolor{${prussian}}{W^{[1]} X} + \\textcolor{${ochre}}{\\tilde{b}^{[1]}} \\in \\mathbb{R}^{4 \\times 3}`;
  const colEqM = measureTex(colEqTex, 32);
  if (wColZ > 0.005) {
    if (wColZ > 0.4) {
      const wt = ease((wColZ - 0.4) / 0.6);
      g.watercolor([555 - colEqM.width * 0.5 - 16, 650, colEqM.width + 32, 58], PAPER_INK.prussianWash, {
        a: 0.48 * wt,
        t: wt,
        style: 'wash',
        seed: 682,
        pooling: 0.85,
      });
    }
    g.tex(colEqTex, 555, 678, 32, 'formula', {
      color: ink,
      a: clamp(wColZ * 1.8),
      write: wColZ,
      ink: 'fountain',
    });
  }
  safeText(g, 'Examples as Columns · Eqs. (7.85)–(7.87)', 555, 738, 20, 'gloss', {
    color: sepia,
    a: Math.max(leftA * 0.6, wColZ),
  });

  // =========================================================================
  // RIGHT COLUMN: Row-Major (PyTorch / NumPy) — Deep Vermilion Ink (Eq. 7.88)
  // =========================================================================
  const rightA = Math.max(intro * 0.32, tRight);
  safeText(g, 'Row-Major (PyTorch / NumPy)', 1365, 208, 25, 'anchor', {
    color: vermilion,
    a: rightA,
    weight: 700,
  });
  g.booktabsRule(1020, 1710, 234, vermilion, {a: rightA * 0.55, t: rightA, double: false, seed: 711});

  // Hand-drawn Fountain-Pen 3-Row Matrix Multiplication Diagram (y = 264..450)
  const rDiagA = Math.max(rightA * 0.85, tRowX);
  // X (3 x d) with 3 horizontal watercolor rows (Axis 0 = Batch)
  const rxX = 1044;
  const rxY = 296;
  const rxW = 148;
  const rxH = 108;
  drawInkBrackets(g, rxX, rxX + rxW, rxY, rxY + rxH, vermilion, rDiagA, 720, 10);
  const rowWashes = [PAPER_INK.vermilionWash, PAPER_INK.ochreWash, PAPER_INK.emeraldWash];
  for (let r = 0; r < 3; r++) {
    const ry = rxY + 10 + r * 31;
    g.watercolor([rxX + 12, ry, rxW - 24, 24], rowWashes[r], {
      a: rDiagA * 0.56,
      t: 1,
      style: 'wash',
      seed: 726 + r,
      pooling: 0.82,
    });
    g.inkLine([rxX + 16, ry + 12, rxX + rxW - 16, ry + 12], ink, {
      st: 1.3,
      a: rDiagA * 0.44,
      t: rDiagA,
      seed: 730 + r,
      wobble: 0.3,
      wetTip: false,
    });
  }
  g.tex(`\\textcolor{${vermilion}}{X}`, rxX + rxW * 0.5, rxY - 24, 24, 'formula', {a: rDiagA, ink: 'fountain'});
  g.tex(`\\textcolor{${sepia}}{3 \\times d}`, rxX + rxW * 0.5, rxY + rxH + 26, 21, 'formula', {a: rDiagA, ink: 'fountain'});

  // W^[1] (d x m) tall matrix
  const rwX = 1226;
  const rwY = 278;
  const rwW = 114;
  const rwH = 144;
  drawInkBrackets(g, rwX, rwX + rwW, rwY, rwY + rwH, vermilion, Math.max(rDiagA * 0.7, tRowW), 740, 9);
  g.watercolor([rwX + 10, rwY + 10, rwW - 20, rwH - 20], PAPER_INK.vermilionWash, {
    a: Math.max(rDiagA * 0.3, tRowW * 0.42),
    t: 1,
    seed: 746,
  });
  for (let c = 1; c < 4; c++) {
    const cx = rwX + (c / 4) * rwW;
    g.inkLine([cx, rwY + 12, cx, rwY + rwH - 12], vermilion, {
      st: 1.2,
      a: rDiagA * 0.46,
      t: rDiagA,
      seed: 750 + c,
      wobble: 0.3,
      wetTip: false,
    });
  }
  g.tex(`\\textcolor{${vermilion}}{W^{[1]}}`, rwX + rwW * 0.5, rwY - 22, 24, 'formula', {
    a: Math.max(rDiagA * 0.8, tRowW),
    ink: 'fountain',
  });
  g.tex(`\\textcolor{${sepia}}{d \\times m}`, rwX + rwW * 0.5, rwY + rwH + 24, 21, 'formula', {
    a: Math.max(rDiagA * 0.75, tRowW),
    ink: 'fountain',
  });

  // + b^[1] (1 x m horizontal row) -> Z^[1] (3 x m)
  g.tex(`\\textcolor{${ink}}{+}`, 1366, 350, 26, 'formula', {a: Math.max(rDiagA * 0.7, tRowB), ink: 'fountain'});
  const rbX = 1392;
  const rbY = 334;
  const rbW = 104;
  const rbH = 34;
  drawInkBrackets(g, rbX, rbX + rbW, rbY, rbY + rbH, emerald, Math.max(rDiagA * 0.7, tRowB), 756, 7);
  g.watercolor([rbX + 8, rbY + 6, rbW - 16, rbH - 12], PAPER_INK.emeraldWash, {
    a: Math.max(rDiagA * 0.45, tRowB * 0.55),
    t: 1,
    seed: 762,
  });
  g.tex(`\\textcolor{${emerald}}{b^{[1]}}`, rbX + rbW * 0.5, rbY - 22, 23, 'formula', {
    a: Math.max(rDiagA * 0.8, tRowB),
    ink: 'fountain',
  });
  g.tex(`\\textcolor{${sepia}}{1 \\times m}`, rbX + rbW * 0.5, rbY + rbH + 24, 20, 'formula', {
    a: Math.max(rDiagA * 0.75, tRowB),
    ink: 'fountain',
  });

  g.tex(`\\textcolor{${ink}}{=}`, 1522, 350, 26, 'formula', {a: rDiagA, ink: 'fountain'});
  const rzX = 1548;
  const rzW = 136;
  drawInkBrackets(g, rzX, rzX + rzW, rxY, rxY + rxH, vermilion, rDiagA, 770, 9);
  for (let r = 0; r < 3; r++) {
    g.watercolor([rzX + 12, rxY + 10 + r * 31, rzW - 24, 24], rowWashes[r], {a: rDiagA * 0.45, t: 1, seed: 776 + r});
  }
  g.tex(`\\textcolor{${vermilion}}{Z^{[1]}}`, rzX + rzW * 0.5, rxY - 24, 24, 'formula', {a: rDiagA, ink: 'fountain'});
  g.tex(`\\textcolor{${sepia}}{3 \\times m}`, rzX + rzW * 0.5, rxY + rxH + 26, 21, 'formula', {a: rDiagA, ink: 'fountain'});

  // Right Fountain-Pen Equations (y = 516..710)
  g.tex(
    `\\textcolor{${ink}}{X \\in \\textcolor{${vermilion}}{\\mathbb{R}^{3 \\times d}} \\quad (\\text{Axis } 0 = \\text{Batch})}`,
    1365,
    518,
    27,
    'formula',
    {a: Math.max(rightA * 0.65, tRowX), ink: 'fountain'},
  );
  g.tex(
    `\\textcolor{${ink}}{W^{[1]} \\in \\textcolor{${vermilion}}{\\mathbb{R}^{d \\times m}},\\quad b^{[1]} \\in \\textcolor{${emerald}}{\\mathbb{R}^{1 \\times m}}}`,
    1365,
    586,
    27,
    'formula',
    {a: Math.max(rightA * 0.65, tRowW, tRowB), ink: 'fountain'},
  );
  const rowEqTex = `\\textcolor{${vermilion}}{Z^{[1]}} = \\textcolor{${vermilion}}{X W^{[1]}} + \\textcolor{${emerald}}{b^{[1]}} \\in \\mathbb{R}^{3 \\times m}`;
  const rowEqM = measureTex(rowEqTex, 32);
  if (wRowZ > 0.005) {
    if (wRowZ > 0.4) {
      const wt = ease((wRowZ - 0.4) / 0.6);
      g.watercolor([1365 - rowEqM.width * 0.5 - 16, 650, rowEqM.width + 32, 58], PAPER_INK.vermilionWash, {
        a: 0.46 * wt,
        t: wt,
        style: 'wash',
        seed: 782,
        pooling: 0.85,
      });
    }
    g.tex(rowEqTex, 1365, 678, 32, 'formula', {
      color: ink,
      a: clamp(wRowZ * 1.8),
      write: wRowZ,
      ink: 'fountain',
    });
  }
  safeText(g, 'Examples as Rows · Eq. (7.88)', 1365, 738, 20, 'gloss', {
    color: sepia,
    a: Math.max(rightA * 0.6, wRowZ),
  });

  // --- Bottom Booktabs Rule & Primary Source Citation ---
  g.booktabsRule(180, 1740, 774, ruleInk, {
    a: intro * 0.72,
    t: ease(clamp((b.frame - 24) / 52)),
    double: false,
    seed: 791,
  });
  safeText(g, 'Ma & Ng, CS229 Notes, §7.5, Eqs. (7.85)–(7.88), pp. 112–113', 1740, 812, 19, 'source', {
    color: sepia,
    a: intro * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s05 · transpose_flip_conversion_rule (2905f) — 3D MATRIX TRANSPOSE & ARC SWAP
// ===========================================================================
function drawSlabCells3D(
  g: Stage,
  cam: Cam3D,
  cells: ReturnType<typeof buildMatrixSlab3D>,
  colorFn: (r: number, c: number) => readonly [string, string, number],
  a: number,
  main: boolean,
): void {
  if (a <= 0.005) return;
  type ProjectedQuad = {
    pts: Point[];
    depth: number;
    fill: string;
    line: string;
    fillAlpha: number;
    glow: number;
  };
  const quads: ProjectedQuad[] = [];
  for (const cell of cells) {
    const projs = cell.corners.map((v) => cam.project(v));
    if (projs.some((p) => !p.visible)) continue;
    const avgDepth = (projs[0].depth + projs[1].depth + projs[2].depth + projs[3].depth) * 0.25;
    const [fill, line, boost] = colorFn(cell.r, cell.c);
    quads.push({
      pts: projs.map((p) => [p.x, p.y] as Point),
      depth: avgDepth,
      fill,
      line,
      fillAlpha: 0.30 + 0.42 * boost,
      glow: boost > 0.75 ? 10 : 0,
    });
  }
  quads.sort((p, q) => q.depth - p.depth);
  for (let i = 0; i < quads.length; i++) {
    const q = quads[i];
    g.poly(q.pts, {
      fill: q.fill,
      line: q.line,
      st: 1.8,
      a,
      fillAlpha: q.fillAlpha,
      glow: q.glow,
      main: main && (i === 0 || i === quads.length - 1),
    });
  }
}

function transposeFlipConversionRule(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  // Subtle one-way 3D camera settle over [0..340], then 100% locked (0 shimmer!)
  const camSettle = ease(clamp(b.frame / 340));
  const yaw = mix(-0.42, -0.26, camSettle);
  const pitch = mix(0.32, 0.28, camSettle);

  // Phase A: Both 3D matrices transpose 180 deg around main diagonal over [552..980]
  const transT = ease(clamp((b.frame - 552) / 428));
  // Phase B: Transposed slabs lift along opposing 3D arcs and swap left <-> right over [1002..1520]
  const swapT = ease(clamp((b.frame - 1002) / 518));
  const wIdentity = on(b, 'focus', 48);
  const tRowNot = on(b, 'rowNotation', 44);
  const tAxisZero = on(b, 'axisZero', 48);

  // --- Top Unified Identity Formula ---
  const idA = Math.max(intro * 0.3, wIdentity);
  g.tex(
    `\\bigl(\\textcolor{${P.cyan}}{W}\\textcolor{${P.gold}}{X}\\bigr)^{\\top} = \\textcolor{${P.gold}}{X}^{\\top}\\textcolor{${P.cyan}}{W}^{\\top}`,
    960,
    102,
    46,
    'formula',
    {color: P.white, a: idA, write: wIdentity > 0.01 ? wIdentity : 1, glow: 8 * wIdentity},
  );

  // --- 3D Mathematical Stage ---
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.2,
    cx: 960,
    cy: 436,
    scale: 1040,
    target: [0, 0, 0.24],
  });

  // Ground reference plane in 3D space (spans ~64% wide, stays cleanly above y=740 << 890)
  drawGrid3D(g, cam, {
    xRange: [-3.15, 3.15],
    yRange: [-1.15, 1.15],
    z: -0.58,
    stepX: 0.7875,
    stepY: 0.575,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.62,
    main: true,
  });

  // Arc trajectories of the two 3D slabs
  const arcSin = Math.sin(swapT * Math.PI);
  const wCenter: Vec3 = [mix(-1.35, 1.35, swapT), -0.68 * arcSin, 0.36 + 0.42 * arcSin];
  const xCenter: Vec3 = [mix(1.35, -1.35, swapT), 0.68 * arcSin, 0.36 + 0.42 * arcSin];

  // Draw dashed 3D swap guide arcs during swap
  if (swapT > 0.02) {
    const arcW: Vec3[] = [];
    const arcX: Vec3[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * swapT;
      const s = Math.sin(u * Math.PI);
      arcW.push([mix(-1.35, 1.35, u), -0.68 * s, 0.36 + 0.42 * s]);
      arcX.push([mix(1.35, -1.35, u), 0.68 * s, 0.36 + 0.42 * s]);
    }
    drawCurve3D(g, cam, arcW, P.cyan, {st: 2.2, a: intro * 0.55 * (1 - 0.5 * tAxisZero), dashed: true, glow: 6});
    drawCurve3D(g, cam, arcX, P.gold, {st: 2.2, a: intro * 0.55 * (1 - 0.5 * tAxisZero), dashed: true, glow: 6});
  }

  // Build 3D matrix slabs: W is 4x5, X is 5x3 (after 180 deg diagonal flip, W^T is 5x4 and X^T is 3x5!)
  const wCells = buildMatrixSlab3D(4, 5, 0.33, transT, wCenter);
  const xCells = buildMatrixSlab3D(5, 3, 0.33, transT, xCenter);

  // Depth-sort the two slabs relative to camera
  const wDepth = cam.project(wCenter).depth;
  const xDepth = cam.project(xCenter).depth;

  const paintW = () =>
    drawSlabCells3D(
      g,
      cam,
      wCells,
      (r, c) => [r % 2 === 0 ? P.cyan : P.blue, P.lightCyan, 0.42 + 0.3 * weightCellAlpha(r, c)],
      intro * 0.94,
      true,
    );
  const paintX = () =>
    drawSlabCells3D(
      g,
      cam,
      xCells,
      (_r, c) => {
        // Each column c (0,1,2) carries its own distinct color so flipping columns -> rows is unmistakable!
        const paletteCols = [P.cyan, P.green, P.gold];
        const col = paletteCols[c] ?? P.gold;
        // At axisZero, highlight Row i (which was column 1 -> green/gold batch slice X[i]!)
        const isRowI = c === 1 && tAxisZero > 0.05;
        const boost = isRowI ? 0.95 : 0.48 + 0.22 * (c === 1 ? 1 : 0.6);
        return [isRowI ? P.gold : col, isRowI ? P.white : col, boost];
      },
      intro * 0.94,
      true,
    );

  if (wDepth >= xDepth) {
    paintW();
    paintX();
  } else {
    paintX();
    paintW();
  }

  // Dynamic 3D-anchored symbols floating cleanly above each slab
  const wTop = cam.project([wCenter[0], wCenter[1], wCenter[2] + 0.95]);
  const xTop = cam.project([xCenter[0], xCenter[1], xCenter[2] + 0.95]);
  const [preA, postA] = crossfade(transT);

  if (wTop.visible) {
    if (preA > 0.01) {
      g.tex(`W^{[1]}`, wTop.x, Math.max(158, wTop.y), 32, 'formula', {color: P.cyan, a: intro * preA});
    }
    if (postA > 0.01) {
      g.tex(`W^{[1]\\top}`, wTop.x, Math.max(158, wTop.y), 32, 'formula', {color: P.cyan, a: intro * postA, glow: 8});
    }
  }
  if (xTop.visible) {
    if (preA > 0.01) {
      g.tex(`X`, xTop.x, Math.max(158, xTop.y), 32, 'formula', {color: P.gold, a: intro * preA});
    }
    if (postA > 0.01) {
      g.tex(`X^{\\top}`, xTop.x, Math.max(158, xTop.y), 32, 'formula', {color: P.gold, a: intro * postA, glow: 8});
    }
  }

  // Axis 0 = Batch Index callout pointing directly to the highlighted horizontal row of X^T
  if (tAxisZero > 0.01) {
    const rowAnchor = cam.project([xCenter[0] - 0.78, xCenter[1], xCenter[2]]);
    if (rowAnchor.visible) {
      g.bezier(
        [240, 495],
        [340, 495],
        [rowAnchor.x - 80, rowAnchor.y],
        [rowAnchor.x - 16, rowAnchor.y],
        P.gold,
        {st: 2.8, a: tAxisZero * 0.95, t: tAxisZero, arrow: true, glow: 12},
      );
      g.tex(`\\textcolor{${P.gold}}{X[i]}`, 178, 495, 34, 'formula', {a: tAxisZero, glow: 10});
      safeText(g, 'i-th Example', 178, 544, 21, 'gloss', {color: P.gold, a: tAxisZero * 0.92});
    }
  }

  // --- Lower Minimalist Anchors (y = 788..838 << 890) ---
  const [colRuleA, rowRuleA] = crossfade(tRowNot);
  if (colRuleA > 0.01) {
    safeText(g, 'Transpose & Flip Order', 960, 796, 26, 'anchor', {
      color: P.lightCyan,
      a: intro * colRuleA * 0.92,
      weight: 700,
    });
  }
  if (rowRuleA > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{X}\\textcolor{${P.cyan}}{W} \\quad\\;\\;\\text{(Row-Major)}`,
      960,
      784,
      30,
      'formula',
      {color: P.gloss, a: rowRuleA * 0.95},
    );
  }
  if (tAxisZero > 0.01) {
    safeText(g, 'Axis 0 = Batch Index', 960, 836, 24, 'anchor', {
      color: P.gold,
      a: tAxisZero * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s06 · batched_backward_gemms (2988f) — Algorithm 3 Batched Backward GEMMs
// ===========================================================================
function batchedBackwardGemms(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tStack = on(b, 'stackG', 44);
  const wGDef = on(b, 'gDef', 46);
  const tAct = on(b, 'actGrad', 46);
  const wFocus = on(b, 'focus', 46);
  const tRank1 = on(b, 'rank1', 46);
  // Bounded fusion of B rank-1 outer products into one GEMM over [1878..2100] (settles at 2100!)
  const fuseT = ease(clamp((b.frame - 1878) / 222));
  const tScaleB = on(b, 'scaleB', 42);
  const tBias = on(b, 'bGrad', 46);
  const tDual = on(b, 'rowDual', 48);

  // --- CENTER HUB: Upstream Gradient Matrix G (m_{k+1} x B) ---
  const gx = 806;
  const gy = 342;
  const gColW = 56;
  const gGap = 10;
  const gW = 4 * gColW + 3 * gGap; // 254
  const gH = 224;
  const hubA = Math.max(intro * 0.85, tStack);

  drawBracket(g, gx - 14, gy - 8, gy + gH + 8, 'left', {color: P.coral, a: hubA, main: true});
  drawBracket(g, gx + gW + 14, gy - 8, gy + gH + 8, 'right', {color: P.coral, a: hubA, main: true});
  const gCols: readonly [string, string][] = [
    [P.coral, P.orange],
    [P.orange, P.gold],
    [P.coral, P.magenta],
    [P.gold, P.coral],
  ];
  for (let j = 0; j < 4; j++) {
    const [c1, c2] = gCols[j];
    drawColumnCells(g, gx + j * (gColW + gGap), gy, gColW, gH, 4, c1, c2, {
      a: hubA,
      glow: 8 * tStack,
      main: j === 0 || j === 3,
      cellAlphaFn: (r) => 0.55 + 0.1 * ((r + j) % 4),
    });
  }
  g.tex(
    `\\textcolor{${P.coral}}{G} = \\frac{\\partial J}{\\partial Z^{[k+1]}}`,
    gx + gW * 0.5,
    gy - 46,
    34,
    'formula',
    {color: P.white, a: Math.max(intro * 0.4, wGDef), write: wGDef > 0.01 ? wGDef : 1, glow: 8 * wGDef},
  );
  safeText(g, 'B Stacked Columns', gx + gW * 0.5, gy + gH + 34, 21, 'gloss', {
    color: P.coral,
    a: hubA * 0.9,
  });

  // --- STREAM 1 (LEFT): Activation Backward GEMM W^[k+1]^T G ---
  if (tAct > 0.005) {
    g.bezier(
      [gx - 22, gy + gH * 0.5],
      [635, gy + gH * 0.5],
      [560, gy + gH * 0.5],
      [482, gy + gH * 0.5],
      P.cyan,
      {st: 3.4, a: tAct * 0.94, t: tAct, arrow: true, glow: 12 * wFocus, main: true},
    );
    // Compact activation gradient block on left
    const ax = 128;
    const ay = 360;
    const aw = 286;
    const ah = 188;
    drawBracket(g, ax - 12, ay - 6, ay + ah + 6, 'left', {color: P.cyan, a: tAct, main: true});
    drawBracket(g, ax + aw + 12, ay - 6, ay + ah + 6, 'right', {color: P.cyan, a: tAct, main: true});
    for (let j = 0; j < 4; j++) {
      drawColumnCells(g, ax + j * 73, ay, 64, ah, 4, P.cyan, P.blue, {
        a: tAct * 0.88,
        glow: 8 * wFocus,
        main: j === 0,
        cellAlphaFn: (r) => weightCellAlpha(r, j),
      });
    }
    safeText(g, 'Activation Backward', ax + aw * 0.5, 308, 23, 'anchor', {
      color: P.cyan,
      a: tAct,
      weight: 700,
    });
    g.tex(
      `\\frac{\\partial J}{\\partial A^{[k]}} = \\textcolor{${P.cyan}}{W^{[k+1]\\top}} \\textcolor{${P.coral}}{G}`,
      ax + aw * 0.5,
      610,
      30,
      'formula',
      {color: P.white, a: Math.max(tAct * 0.5, wFocus), write: wFocus > 0.01 ? wFocus : 1, glow: 8 * wFocus},
    );
  }

  // --- STREAM 2 (TOP): Weight Backward — B Rank-1 Outer Products -> Single Fused GEMM ---
  if (tRank1 > 0.005) {
    g.bezier(
      [gx + gW * 0.5, gy - 82],
      [gx + gW * 0.5, 224],
      [gx + gW * 0.5, 212],
      [gx + gW * 0.5, 192],
      P.green,
      {st: 3.2, a: tRank1 * 0.92, t: tRank1, arrow: true, glow: 10 * fuseT, main: true},
    );

    // Three small rank-1 outer product tiles that glide smoothly inward and fuse into one crisp GEMM frame!
    const tileY = 82;
    const tileH = 96;
    const centerGX = gx + gW * 0.5; // 933
    const [sepA, fusedA] = crossfade(fuseT);
    for (let k = 0; k < 3; k++) {
      const startX = 720 + k * 172;
      const targetX = centerGX - 40;
      const tx = mix(startX, targetX, fuseT);
      if (sepA > 0.01) {
        g.gradRect([tx, tileY + 10, 76, tileH - 20], P.green, P.cyan, {
          dir: 'x',
          line: P.green,
          st: 1.6,
          a: tRank1 * sepA * 0.72,
          glow: 6,
          main: k === 0,
        });
      }
    }
    if (fusedA > 0.01) {
      g.data([centerGX - 220, tileY, 440, tileH], P.green, fusedA * 0.14, 0);
      g.rect([centerGX - 220, tileY, 440, tileH], P.green, 2.2, fusedA * 0.92, true, false, 12);
    }
    const weightEq =
      `\\frac{\\partial J}{\\partial W^{[k+1]}} = \\frac{1}{B}\\,\\textcolor{${P.coral}}{G}\\,\\textcolor{${P.green}}{A^{[k]\\top}}`;
    const [noScaleA, withScaleA] = crossfade(tScaleB);
    if (noScaleA > 0.01) {
      g.tex(`\\textcolor{${P.green}}{G A^{[k]\\top}}`, centerGX, tileY + tileH * 0.5, 32, 'formula', {
        a: Math.max(tRank1 * 0.65, fuseT) * noScaleA,
      });
    }
    if (withScaleA > 0.01) {
      g.tex(weightEq, centerGX, tileY + tileH * 0.5, 30, 'formula', {
        color: P.white,
        a: withScaleA,
        glow: 6,
      });
    }
    safeText(g, 'Fused Weight GEMM', centerGX + 242, tileY + tileH * 0.5, 22, 'anchor', {
      color: P.green,
      a: Math.max(tRank1 * 0.6, fuseT),
      align: 'left',
      weight: 700,
    });
  }

  // --- STREAM 3 (BOTTOM): Bias Backward — Column Sum Reduction ---
  if (tBias > 0.005) {
    g.bezier(
      [gx + gW * 0.5, gy + gH + 58],
      [gx + gW * 0.5, 678],
      [gx + gW * 0.5, 694],
      [gx + gW * 0.5, 720],
      P.gold,
      {st: 3.0, a: tBias * 0.92, t: tBias, arrow: true, glow: 10, main: true},
    );
    // Horizontal compression arrows into a single gold column readout
    g.tex(
      `\\frac{\\partial J}{\\partial b^{[k+1]}} = \\sum_{\\text{cols}} \\textcolor{${P.coral}}{G}`,
      gx + gW * 0.5,
      774,
      32,
      'formula',
      {color: P.gold, a: tBias, glow: 8},
    );
    safeText(g, 'Bias Column Sum', gx + gW * 0.5, 832, 21, 'gloss', {
      color: P.gold,
      a: tBias * 0.9,
    });
  }

  // --- RIGHT PANEL (Hairline-Separated): Row-Major GPU Kernel Dual ---
  if (tDual > 0.005) {
    g.line([1385, 190, 1385, 780], P.axis, 1.5, tDual * 0.55, false, false, true);
    safeText(g, 'Row-Major GPU Dual', 1618, 250, 24, 'anchor', {
      color: P.purple,
      a: tDual,
      weight: 700,
    });
    g.tex(
      `\\frac{\\partial J}{\\partial A^{[k]}} = \\textcolor{${P.coral}}{G}\\,\\textcolor{${P.purple}}{W^{[k+1]\\top}}`,
      1618,
      392,
      30,
      'formula',
      {color: P.white, a: tDual, glow: 6},
    );
    g.tex(
      `\\frac{\\partial J}{\\partial W^{[k+1]}} = \\textcolor{${P.green}}{A^{[k]\\top}}\\,\\textcolor{${P.coral}}{G}`,
      1618,
      520,
      30,
      'formula',
      {color: P.white, a: tDual, glow: 6},
    );
    safeText(g, 'Fused Tensor Core GEMMs', 1618, 636, 21, 'gloss', {
      color: P.lightCyan,
      a: tDual * 0.88,
    });
  }
}

// ===========================================================================
// s07 · complete_autodiff_systems_view (2510f) — GPU Execution Graph Panorama
// ===========================================================================
function completeAutodiffSystemsView(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGpu = on(b, 'gpuCluster', 42);
  // Upward forward sweep over [708..1120] (settles at 1120!)
  const fwdWave = ease(clamp((b.frame - 708) / 412));
  const tCache = on(b, 'cacheHbm', 44);
  const tBwdRev = on(b, 'bwdRev', 44);
  // Downward backward chain sweep over [1410..1920] (settles at 1920!)
  const bwdWave = ease(clamp((b.frame - 1410) / 510));
  const tParam = on(b, 'paramPar', 48);
  // Top-to-bottom HBM release wave over [2166..2340] (settles cleanly at 2340!)
  const freeWave = ease(clamp((b.frame - 2166) / 174));
  const tReduce = on(b, 'allReduce', 48);

  const layerYs = [756, 606, 456, 306]; // Layer 1 (bottom) -> Layer 4 (top)
  const lossY = 166;

  // Column Anchors (top sparse labels, well clear of J(theta) at y=166)
  safeText(g, 'HBM Cache', 300, 78, 25, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.65, tCache),
    weight: 700,
  });
  safeText(g, 'GPU Execution Graph', 816, 78, 25, 'anchor', {
    color: P.white,
    a: Math.max(intro * 0.85, tGpu),
    weight: 700,
  });
  safeText(g, 'Parameter Sync', 1550, 78, 25, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.3, tParam, tReduce),
    weight: 700,
  });

  // --- LEFT COLUMN: HBM Activation Cache Slots (Fill on Forward, Release on Backward) ---
  const hbmX = 165;
  const hbmW = 266;
  const hbmH = 82;
  for (let i = 0; i < 4; i++) {
    const ly = layerYs[i];
    const fillProg = ease(clamp(fwdWave * 4 - i * 0.85));
    // Release top-down: i=3 releases first, i=0 releases last
    const revIdx = 3 - i;
    const relProg = ease(clamp(freeWave * 4 - revIdx * 0.72));
    const heldA = fillProg * (1 - 0.82 * relProg);

    // Subtle slot frame
    g.rect([hbmX, ly - hbmH * 0.5, hbmW, hbmH], P.axis, 1.4, intro * 0.48, i === 0 || i === 3, true);
    if (heldA > 0.01) {
      g.gradRect([hbmX + 4, ly - hbmH * 0.5 + 4, (hbmW - 8) * fillProg, hbmH - 8], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.5,
        a: heldA * 0.72,
        glow: 8 * heldA,
        main: i === 0,
      });
    }
    g.tex(`Z^{[${i + 1}]},\\; A^{[${i + 1}]}`, hbmX + hbmW * 0.5, ly, 24, 'formula', {
      color: P.white,
      a: intro * (0.35 + 0.65 * heldA),
    });

    // Horizontal cache feed wire from Forward Spine -> HBM
    if (fillProg > 0.02) {
      drawWire(g, [618, ly], [hbmX + hbmW + 10, ly], P.cyan, {
        st: 2.0,
        a: fillProg * (0.78 - 0.55 * relProg),
        t: fillProg,
        arrow: true,
        dashed: relProg > 0.5,
      });
    }
  }
  if (freeWave > 0.1) {
    safeText(g, 'Memory Freed', 300, 836, 22, 'anchor', {
      color: P.green,
      a: ease(freeWave) * 0.94,
      weight: 700,
    });
  }

  // --- CENTER-LEFT SPINE: Upward Cyan Forward GEMMs ---
  const fwdX = 668;
  const bwdX = 964;
  for (let i = 0; i < 4; i++) {
    const ly = layerYs[i];
    const lit = ease(clamp(fwdWave * 4.2 - i * 0.85));
    drawMedallion(g, fwdX, ly, 42, {
      latex: `F_${i + 1}`,
      color: P.cyan,
      a: intro * (0.45 + 0.55 * lit),
      texSize: 26,
      glow: 6 + 10 * lit,
      fillAlpha: 0.14 + 0.18 * lit,
      main: i === 0 || i === 3,
    });
    if (i < 3) {
      const nextY = layerYs[i + 1];
      const segLit = ease(clamp(fwdWave * 4.2 - (i + 0.4) * 0.85));
      g.line([fwdX, ly - 46, fwdX, nextY + 46], P.cyan, 3.0, intro * (0.3 + 0.7 * segLit), true, true, false, 10 * segLit);
    }
  }
  // Top wire from F_4 to Scalar Loss J(theta)
  const topFwdLit = ease(clamp((fwdWave - 0.72) / 0.28));
  g.bezier([fwdX, layerYs[3] - 46], [fwdX, 178], [760, 146], [786, lossY + 12], P.cyan, {
    st: 3.0,
    a: intro * (0.3 + 0.7 * topFwdLit),
    t: Math.max(0.25, topFwdLit),
    arrow: true,
    glow: 10 * topFwdLit,
  });

  // Scalar Loss Peak Medallion J(theta)
  drawMedallion(g, 816, lossY, 44, {
    latex: 'J(\\theta)',
    color: P.gold,
    a: intro * (0.55 + 0.45 * Math.max(topFwdLit, tBwdRev)),
    texSize: 26,
    glow: 10 + 12 * tBwdRev,
    fillAlpha: 0.22,
    main: true,
    texColor: P.gold,
  });

  // --- CENTER-RIGHT SPINE: Downward Sequential Coral Activation Gradient Chain ---
  if (tBwdRev > 0.01) {
    g.bezier([858, lossY + 12], [935, 148], [bwdX, 178], [bwdX, layerYs[3] - 46], P.coral, {
      st: 3.2,
      a: tBwdRev * 0.95,
      t: tBwdRev,
      arrow: true,
      glow: 12,
    });
  }

  const paramX = 1286;
  const reduceX = 1656;
  const reduceY = 514;

  for (let i = 3; i >= 0; i--) {
    const revIdx = 3 - i;
    const ly = layerYs[i];
    const lit = ease(clamp(bwdWave * 4.2 - revIdx * 0.85));
    if (lit <= 0.01) continue;

    drawMedallion(g, bwdX, ly, 42, {
      latex: `\\nabla A^{[${i + 1}]}`,
      color: P.coral,
      a: lit,
      texSize: 21,
      glow: 10 * lit,
      fillAlpha: 0.18,
      main: i === 0 || i === 3,
    });

    if (i > 0) {
      const nextY = layerYs[i - 1];
      const segLit = ease(clamp(bwdWave * 4.2 - (revIdx + 0.45) * 0.85));
      if (segLit > 0.01) {
        g.line([bwdX, ly + 46, bwdX, nextY - 46], P.coral, 3.2, segLit, true, true, false, 10 * segLit);
      }
    }

    // Parallel Emerald Parameter Gradient Branch peeling off to the right!
    const pLit = ease(clamp(lit * 1.15 - 0.15)) * tParam;
    if (pLit > 0.01) {
      drawWire(g, [bwdX + 46, ly], [paramX - 48, ly], P.green, {
        st: 2.8,
        a: pLit * 0.94,
        t: pLit,
        arrow: true,
        glow: 10 * pLit,
        main: i === 3,
      });
      drawMedallion(g, paramX, ly, 42, {
        latex: `\\nabla W^{[${i + 1}]}`,
        color: P.green,
        a: pLit,
        texSize: 21,
        glow: 10 * pLit,
        fillAlpha: 0.18,
        main: i === 0 || i === 3,
      });

      // Golden horizontal All-Reduce communication beam!
      if (tReduce > 0.01) {
        drawWire(g, [paramX + 46, ly], [reduceX - 74, reduceY + (ly - reduceY) * 0.22], P.gold, {
          st: 2.6,
          a: pLit * tReduce * 0.92,
          t: tReduce,
          arrow: true,
          glow: 12 * tReduce,
        });
      }
    }
  }

  // --- FAR RIGHT: Golden All-Reduce Ring Hub ---
  if (tReduce > 0.01) {
    drawCirclePoly(g, reduceX, reduceY, 72, {
      fill: P.gold,
      line: P.gold,
      st: 3.0,
      a: tReduce * 0.94,
      fillAlpha: 0.14,
      glow: 16 * tReduce,
      main: true,
    });
    drawRing(g, reduceX, reduceY, 86, P.gold, {st: 1.8, a: tReduce * 0.6, glow: 8});
    safeText(g, 'All-Reduce', reduceX, reduceY - 4, 24, 'anchor', {
      color: P.gold,
      a: tReduce,
      weight: 700,
    });
    safeText(g, 'GPU Sync', reduceX, reduceY + 28, 20, 'gloss', {
      color: P.white,
      a: tReduce * 0.9,
    });
  }
}

// ===========================================================================
// s08 · beyond_mlps_general_circuits (2826f) — 4-Quadrant General Circuits
// ===========================================================================
function beyondMlpsGeneralCircuits(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tArb = on(b, 'arbCirc', 44);
  const tRes = on(b, 'resnet', 46);
  const tSum = on(b, 'focus', 44);
  const tLn = on(b, 'layernorm', 46);
  const tConv = on(b, 'convGated', 46);
  const tHvp = on(b, 'hvp', 46);
  const tUniv = on(b, 'universalB', 48);
  const tON = on(b, 'oN', 44);

  const cx = 960;
  const cy = 468;

  // --- CENTER UNIVERSAL CORE: Local Backward Operator B[M, .] & O(N) ---
  const coreBoost = Math.max(intro * 0.65, tArb * 0.8, tUniv);
  drawCirclePoly(g, cx, cy, 94, {
    fill: P.bg,
    a: intro,
    fillAlpha: 1,
    main: false,
  });
  drawCirclePoly(g, cx, cy, 94, {
    fill: P.cyan,
    line: P.cyan,
    st: 3.0,
    a: coreBoost,
    fillAlpha: 0.14 + 0.12 * tUniv,
    glow: 12 + 14 * tUniv,
    main: true,
  });
  drawRing(g, cx, cy, 110, P.gold, {st: 2.2, a: Math.max(intro * 0.35, tUniv) * 0.88, glow: 12 * tUniv});
  g.tex(`B[M,\\,\\cdot\\,]`, cx, cy - 14, 32, 'formula', {
    color: P.white,
    a: coreBoost,
    glow: 8 * tUniv,
  });
  g.tex(`\\textcolor{${P.gold}}{O(N)}`, cx, cy + 32, 30, 'formula', {
    a: Math.max(intro * 0.45, tON, tUniv),
    glow: 10 * tON,
  });

  // --- QUADRANT 1 (TOP-LEFT): ResNet Residual Skip Connection (Eq. 7.41) ---
  const q1A = Math.max(intro * 0.35, tRes);
  safeText(g, 'ResNet · Eq. 7.41', 420, 114, 24, 'anchor', {color: P.cyan, a: q1A, weight: 700});
  // Input z -> Nonlinear Block F(z) -> + node, plus arched skip connection!
  drawMedallion(g, 200, 266, 26, {latex: 'z', color: P.lightCyan, a: q1A, texSize: 24, main: true});
  g.gradRect([338, 232, 146, 68], P.cyan, P.blue, {line: P.cyan, st: 2.0, a: q1A * 0.88, glow: 8 * tRes, main: true});
  g.tex(`F(z)`, 411, 266, 28, 'formula', {color: P.white, a: q1A});
  drawMedallion(g, 594, 266, 26, {latex: '+', color: P.gold, a: q1A, texSize: 28, glow: 10 * tSum});
  // Forward path
  g.line([230, 266, 332, 266], P.cyan, 2.4, q1A, true);
  g.line([488, 266, 562, 266], P.cyan, 2.4, q1A, true);
  // Skip arch
  g.bezier([218, 240], [320, 144], [490, 144], [576, 240], P.lightCyan, {
    st: 2.8,
    a: q1A * 0.94,
    t: q1A,
    arrow: true,
    glow: 10 * tRes,
  });
  // Backward gradient sum along both branches at focus!
  if (tSum > 0.01) {
    g.bezier([572, 246], [488, 166], [322, 166], [234, 246], P.coral, {
      st: 2.4,
      a: tSum * 0.92,
      t: tSum,
      arrow: true,
      dashed: true,
      glow: 10,
    });
    g.bezier([568, 294], [480, 344], [330, 344], [232, 290], P.coral, {
      st: 2.4,
      a: tSum * 0.92,
      t: tSum,
      arrow: true,
      dashed: true,
      glow: 10,
    });
    safeText(g, 'Gradient Sum', 411, 356, 20, 'gloss', {color: P.coral, a: tSum * 0.92});
  }
  // Spoke to core
  drawWire(g, [626, 286], [cx - 94, cy - 54], P.cyan, {st: 2.2, a: q1A * 0.72, t: q1A, arrow: true, glow: 8 * tUniv});

  // --- QUADRANT 2 (TOP-RIGHT): LayerNorm (Eq. 7.43) ---
  const q2A = Math.max(intro * 0.25, tLn);
  safeText(g, 'LayerNorm · Eq. 7.43', 1500, 114, 24, 'anchor', {color: P.green, a: q2A, weight: 700});
  const lnBarHs = [78, 36, 98, 52];
  for (let i = 0; i < 4; i++) {
    const bx = 1296 + i * 32;
    g.gradRect([bx, 310 - lnBarHs[i], 20, lnBarHs[i]], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.2,
      a: q2A * 0.85,
      main: i === 0,
    });
  }
  drawMedallion(g, 1516, 266, 38, {
    latex: '\\mu,\\sigma',
    color: P.green,
    a: q2A,
    texSize: 22,
    glow: 10 * tLn,
    main: true,
  });
  g.line([1424, 266, 1472, 266], P.green, 2.4, q2A, true);
  g.line([1560, 266, 1608, 266], P.green, 2.4, q2A, true);
  // Normalized unit-scale bars on right
  const normHs = [62, 54, 68, 58];
  for (let i = 0; i < 4; i++) {
    const bx = 1622 + i * 32;
    g.gradRect([bx, 310 - normHs[i], 20, normHs[i]], P.green, P.gold, {
      dir: 'y',
      line: P.green,
      st: 1.2,
      a: q2A * 0.92,
      glow: 6 * tLn,
      main: i === 3,
    });
  }
  drawWire(g, [1292, 294], [cx + 94, cy - 54], P.green, {st: 2.2, a: q2A * 0.72, t: q2A, arrow: true, glow: 8 * tUniv});

  // --- QUADRANT 3 (BOTTOM-LEFT): Conv2D & Gated Activations ---
  const q3A = Math.max(intro * 0.25, tConv);
  safeText(g, 'Conv2D & Gated Units', 420, 560, 24, 'anchor', {color: P.gold, a: q3A, weight: 700});
  // Mini 4x4 2D convolution grid with highlighted 2x2 sliding kernel
  const cgx = 180;
  const cgy = 618;
  const cCell = 36;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const inK = r >= 1 && r <= 2 && c >= 1 && c <= 2;
      g.rect(
        [cgx + c * cCell, cgy + r * cCell, cCell - 4, cCell - 4],
        inK ? P.gold : P.blue,
        inK ? 2.2 : 1.2,
        q3A * (inK ? 0.95 : 0.55),
        r === 3 && c === 0,
        false,
        inK ? 8 * tConv : 0,
      );
    }
  }
  // Gated dual linear projection multiplying entrywise (\odot)
  g.gradRect([406, 622, 92, 46], P.cyan, P.blue, {line: P.cyan, st: 1.6, a: q3A * 0.86, main: false});
  g.tex(`W_1 z`, 452, 645, 22, 'formula', {color: P.white, a: q3A});
  g.gradRect([406, 712, 92, 46], P.gold, P.orange, {line: P.gold, st: 1.6, a: q3A * 0.86, main: false});
  g.tex(`\\sigma(W_2 z)`, 452, 735, 20, 'formula', {color: P.white, a: q3A});
  drawMedallion(g, 588, 690, 28, {latex: '\\odot', color: P.gold, a: q3A, texSize: 28, glow: 10 * tConv, main: true});
  g.line([504, 645, 558, 678], P.cyan, 2.2, q3A, true);
  g.line([504, 735, 558, 702], P.gold, 2.2, q3A, true);
  drawWire(g, [622, 668], [cx - 94, cy + 54], P.gold, {st: 2.2, a: q3A * 0.72, t: q3A, arrow: true, glow: 8 * tUniv});

  // --- QUADRANT 4 (BOTTOM-RIGHT): Second-Order Hessian-Vector Products ---
  const q4A = Math.max(intro * 0.25, tHvp);
  safeText(g, 'Hessian-Vector Products', 1500, 560, 24, 'anchor', {color: P.purple, a: q4A, weight: 700});
  drawMedallion(g, 1340, 690, 34, {latex: 'f', color: P.cyan, a: q4A, texSize: 26, main: false});
  drawMedallion(g, 1508, 690, 38, {latex: '\\nabla f \\cdot v', color: P.gold, a: q4A, texSize: 21, glow: 8 * tHvp});
  drawMedallion(g, 1684, 690, 42, {
    latex: 'H v',
    color: P.purple,
    a: q4A,
    texSize: 26,
    glow: 14 * tHvp,
    main: true,
    texColor: P.white,
  });
  g.bezier([1376, 676], [1416, 636], [1448, 636], [1470, 670], P.cyan, {st: 2.4, a: q4A, t: q4A, arrow: true});
  g.bezier([1548, 670], [1586, 634], [1616, 634], [1644, 668], P.purple, {st: 2.6, a: q4A, t: q4A, arrow: true, glow: 10 * tHvp});
  g.bezier([1646, 718], [1578, 774], [1438, 774], [1374, 716], P.coral, {
    st: 2.2,
    a: q4A * 0.85,
    t: q4A,
    arrow: true,
    dashed: true,
  });
  drawWire(g, [1296, 668], [cx + 94, cy + 54], P.purple, {st: 2.2, a: q4A * 0.72, t: q4A, arrow: true, glow: 8 * tUniv});

  // Subtle bottom anchor (y = 838 << 890)
  safeText(g, 'Universal Autodiff Contract', 960, 838, 23, 'anchor', {
    color: P.gloss,
    a: Math.max(intro * 0.4, tUniv) * 0.92,
  });
}

// ===========================================================================
// s09 · four_pillars_of_backprop (2959f) — Minimalist Luminous Diamond Synthesis
// ===========================================================================
function fourPillarsOfBackprop(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tP1 = on(b, 'p1', 48);
  const tP2 = on(b, 'p2', 48);
  const tP3 = on(b, 'p3', 48);
  const tP4 = on(b, 'p4', 48);

  const cx = 960;
  const cy = 468;

  // Four balanced diamond vertices (55%+ pure black negative space, zero boxes!)
  const p1: Point = [cx, 198];       // Top: Theorem 7.4.1 · O(N)
  const p2: Point = [1488, cy];      // Right: Markovian B[g, z]
  const p3: Point = [cx, 738];       // Bottom: Concrete Modules
  const p4: Point = [432, cy];       // Left: Algorithm 3 & Batch GEMM

  // --- Interlocking Golden Circuit Loop connecting the 4 Pillars ---
  const loopSegs: readonly [Point, Point, Point, Point, number][] = [
    [[p1[0] + 74, p1[1] + 22], [1268, 224], [1448, 322], [p2[0] - 28, p2[1] - 72], tP2],
    [[p2[0] - 28, p2[1] + 72], [1448, 614], [1268, 712], [p3[0] + 74, p3[1] - 22], tP3],
    [[p3[0] - 74, p3[1] - 22], [652, 712], [472, 614], [p4[0] + 28, p4[1] + 72], tP4],
    [[p4[0] + 28, p4[1] - 72], [472, 322], [652, 224], [p1[0] - 74, p1[1] + 22], tP4],
  ];
  for (const [a0, c1, c2, a1, prog] of loopSegs) {
    // Faint orbital guide at intro
    g.bezier(a0, c1, c2, a1, P.axis, {st: 1.6, a: intro * 0.32, dashed: true});
    if (prog > 0.01) {
      g.bezier(a0, c1, c2, a1, P.gold, {st: 3.0, a: prog * 0.9, t: prog, arrow: true, glow: 12 * prog, main: true});
    }
  }

  // --- Center Minimalist Core Anchor ---
  drawRing(g, cx, cy, 138, P.gold, {st: 1.8, a: intro * 0.45 + 0.4 * tP4, glow: 10 * tP4});
  safeText(g, 'Backpropagation', cx, cy - 12, 28, 'anchor', {
    color: P.white,
    a: intro * 0.96,
    weight: 700,
  });
  safeText(g, 'Four Pillars', cx, cy + 26, 22, 'gloss', {
    color: P.gold,
    a: intro * 0.9,
  });

  // --- PILLAR 1 (TOP · CYAN): Theorem 7.4.1 · O(N) ---
  const a1 = Math.max(intro * 0.35, tP1);
  drawMedallion(g, p1[0], p1[1], 68, {
    latex: 'O(N)',
    color: P.cyan,
    a: a1,
    texSize: 34,
    glow: 14 * tP1,
    fillAlpha: 0.16 + 0.12 * tP1,
    main: true,
    texColor: P.cyan,
  });
  safeText(g, 'Theorem 7.4.1', p1[0], 98, 25, 'anchor', {color: P.cyan, a: a1, weight: 700});
  g.tex(`\\nabla f(x),\\;\\; Hv`, p1[0] + 195, p1[1] - 12, 24, 'formula', {color: P.lightCyan, a: tP1 * 0.92});

  // --- PILLAR 2 (RIGHT · GOLD): Markovian B[g, z] (labels placed cleanly outside diamond) ---
  const a2 = Math.max(intro * 0.3, tP2);
  drawMedallion(g, p2[0], p2[1], 68, {
    latex: 'B[g,z]',
    color: P.gold,
    a: a2,
    texSize: 30,
    glow: 14 * tP2,
    fillAlpha: 0.16 + 0.12 * tP2,
    main: true,
    texColor: P.gold,
  });
  safeText(g, 'Markovian Chain Rule', p2[0] + 88, p2[1] - 18, 23, 'anchor', {
    color: P.gold,
    a: a2,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Local Operators', p2[0] + 88, p2[1] + 22, 21, 'gloss', {
    color: P.gloss,
    a: tP2 * 0.9,
    align: 'left',
  });

  // --- PILLAR 3 (BOTTOM · GREEN): W^T v · v z^T · sigma' \odot v ---
  const a3 = Math.max(intro * 0.3, tP3);
  drawMedallion(g, p3[0], p3[1], 68, {
    latex: '\\sigma^{\\prime} \\odot v',
    color: P.green,
    a: a3,
    texSize: 28,
    glow: 14 * tP3,
    fillAlpha: 0.16 + 0.12 * tP3,
    main: true,
    texColor: P.green,
  });
  g.tex(
    `\\textcolor{${P.cyan}}{W^{\\top} v} \\;\\;\\cdot\\;\\; \\textcolor{${P.gold}}{v z^{\\top}} \\;\\;\\cdot\\;\\; \\textcolor{${P.green}}{\\sigma^{\\prime} \\odot v}`,
    p3[0],
    836,
    30,
    'formula',
    {a: a3, glow: 6 * tP3},
  );

  // --- PILLAR 4 (LEFT · PURPLE): Algorithm 3 & Batch GEMM (labels placed cleanly outside diamond) ---
  const a4 = Math.max(intro * 0.3, tP4);
  drawMedallion(g, p4[0], p4[1], 68, {
    latex: 'G A^{\\top}',
    color: P.purple,
    a: a4,
    texSize: 30,
    glow: 14 * tP4,
    fillAlpha: 0.16 + 0.12 * tP4,
    main: true,
    texColor: P.purple,
  });
  safeText(g, 'Algorithm 3', p4[0] - 88, p4[1] - 18, 24, 'anchor', {
    color: P.purple,
    a: a4,
    align: 'right',
    weight: 700,
  });
  safeText(g, 'Batched GEMMs', p4[0] - 88, p4[1] + 22, 21, 'gloss', {
    color: P.lightCyan,
    a: tP4 * 0.9,
    align: 'right',
  });
}

// ===========================================================================
// s10 · bridge_to_generalization (2457f + 90f hold = 2547f) — Dual 3D Landscapes
// ===========================================================================
function bridgeToGeneralization(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tLift = ease(clamp((b.frame - 20) / 140));
  // Smooth gradient descent into the training valley over [594..1520] (settles at 1520!)
  const descentT = ease(clamp((b.frame - 594) / 926));
  // One-way smooth camera shift left -> dual stage over [1518..1878] (100% locked after 1878!)
  const panT = ease(clamp((b.frame - 1518) / 360));
  // Second unseen test distribution surface L(theta) rises gracefully over [1640..2080] (settles at 2080!)
  const testLift = ease(clamp((b.frame - 1640) / 440));
  const tGen = on(b, 'generalize', 48);
  const tUnseen = on(b, 'unseenTest', 48);

  // --- LEFT 3D STAGE: Empirical Training Loss Landscape J(theta) ---
  const leftCx = mix(960, 520, panT);
  const leftScale = mix(860, 690, panT);
  const camTrain = makeCam3D({
    yaw: -0.62,
    pitch: 0.42,
    dist: 5.7,
    cx: leftCx,
    cy: 468,
    scale: leftScale,
    target: [0, 0, 0.48],
  });

  drawGrid3D(g, camTrain, {
    xRange: [-1.45, 1.45],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.58,
    stepY: 0.54,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.36,
    borderAlpha: intro * 0.68,
    main: true,
  });
  drawAxes3D(g, camTrain, {
    xRange: [-1.45, 1.45],
    yRange: [-1.35, 1.35],
    zRange: [0, 1.55],
    origin: [-1.45, -1.35, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.78,
    st: 1.8,
    main: true,
  });

  if (tLift > 0.002) {
    const trainSurf: Surface3DSpec[] = [
      {
        fn: (u, v): Vec3 => [u, v, tLift * trainLossSurface(u, v)],
        uRange: [-1.38, 1.38],
        vRange: [-1.28, 1.28],
        opts: {
          nu: 16,
          nv: 16,
          color: P.cyan,
          color2: P.green,
          wireColor: P.lightCyan,
          wireSt: 0.62,
          a: intro * clamp(tLift * 2.2) * 0.48,
          shadeStrength: 0.48,
          zClip: [0.02, 1.8],
          yMaxScreen: 855,
          main: true,
        },
      },
    ];
    drawSurfaces3D(g, camTrain, trainSurf);
  }

  // Smooth Gradient Descent Trajectory & Luminous Particle sliding to J(theta*) -> 0
  const fullPath = sampleDescentPath(44);
  if (descentT > 0.01) {
    const count = Math.max(2, Math.round(descentT * (fullPath.length - 1)) + 1);
    const drawnPath = fullPath.slice(0, count);
    drawCurve3D(g, camTrain, drawnPath, P.gold, {st: 3.2, a: intro * 0.94, glow: 10});
  }
  const part3 = descentParticleAt(descentT);
  const part2 = camTrain.project([part3[0], part3[1], tLift * part3[2]]);
  if (part2.visible && tLift > 0.2) {
    drawGlowDot(g, part2.x, part2.y, 9.5, P.gold, {a: intro, glow: 16, core: P.white, coreRatio: 0.44, main: true});
    drawRing(g, part2.x, part2.y, 17, P.cyan, {st: 2.0, a: intro * 0.8, glow: 8});
  }

  // Training Loss Top Label
  safeText(g, 'Training Loss', leftCx, 108, 26, 'anchor', {
    color: P.cyan,
    a: intro * 0.96,
    weight: 700,
  });
  g.tex(`J(\\theta) \\to 0`, leftCx, 156, 34, 'formula', {
    color: P.gold,
    a: intro * (0.45 + 0.55 * descentT),
    glow: 8 * descentT,
  });

  // --- RIGHT 3D STAGE: Unseen Test Distribution Landscape L(theta) + Generalization Gap ---
  if (testLift > 0.01) {
    const rightCx = 1400;
    const camTest = makeCam3D({
      yaw: -0.62,
      pitch: 0.42,
      dist: 5.7,
      cx: rightCx,
      cy: 468,
      scale: 690,
      target: [0, 0, 0.48],
    });

    drawGrid3D(g, camTest, {
      xRange: [-1.45, 1.45],
      yRange: [-1.35, 1.35],
      z: 0,
      stepX: 0.58,
      stepY: 0.54,
      color: P.purple,
      borderColor: P.coral,
      a: testLift * 0.34,
      borderAlpha: testLift * 0.65,
      main: true,
    });
    drawAxes3D(g, camTest, {
      xRange: [-1.45, 1.45],
      yRange: [-1.35, 1.35],
      zRange: [0, 1.55],
      origin: [-1.45, -1.35, 0],
      ticks: 4,
      color: P.gloss,
      a: testLift * 0.78,
      st: 1.8,
      main: true,
    });

    const testSurf: Surface3DSpec[] = [
      {
        fn: (u, v): Vec3 => [u, v, testLift * testLossSurface(u, v)],
        uRange: [-1.38, 1.38],
        vRange: [-1.28, 1.28],
        opts: {
          nu: 16,
          nv: 16,
          color: P.purple,
          color2: P.coral,
          wireColor: P.pink,
          wireSt: 0.6,
          a: testLift * 0.48,
          shadeStrength: 0.48,
          zClip: [0.02, 1.8],
          yMaxScreen: 855,
          main: true,
        },
      },
    ];
    drawSurfaces3D(g, camTest, testSurf);

    // Same optimal training parameter theta* = (0.28, -0.22) evaluated on unseen test landscape!
    const uStar = 0.28;
    const vStar = -0.22;
    const zTrainStar = trainLossSurface(uStar, vStar);
    const zTestStar = testLossSurface(uStar, vStar);
    const pLow = camTest.project([uStar, vStar, testLift * zTrainStar]);
    const pHigh = camTest.project([uStar, vStar, testLift * zTestStar]);

    if (pLow.visible && pHigh.visible && tGen > 0.01) {
      // Luminous vertical coral Generalization Gap segment!
      g.line([pLow.x, pLow.y, pHigh.x, pHigh.y], P.coral, 4.2, tGen, false, true, false, 14);
      drawGlowDot(g, pLow.x, pLow.y, 7.5, P.gold, {a: tGen, glow: 10});
      drawGlowDot(g, pHigh.x, pHigh.y, 9.0, P.coral, {a: tGen, glow: 16});
      safeText(g, 'Generalization Gap', rightCx + 150, Math.min(820, (pLow.y + pHigh.y) * 0.5), 22, 'anchor', {
        color: P.coral,
        a: tGen * 0.96,
        align: 'left',
        weight: 700,
      });
    }

    safeText(g, 'Generalization', rightCx, 108, 26, 'anchor', {
      color: P.coral,
      a: Math.max(testLift * 0.7, tGen),
      weight: 700,
    });
    g.tex(`L(\\theta)`, rightCx, 156, 34, 'formula', {
      color: P.coral,
      a: Math.max(testLift * 0.7, tUnseen),
      glow: 8 * tUnseen,
    });
  }

  // Serene horizontal bridge connecting J(theta) -> L(theta) in the center negative space
  if (panT > 0.25 && tGen > 0.01) {
    const brA = ease((panT - 0.25) / 0.75) * tGen;
    g.bezier([780, 480], [900, 444], [1020, 444], [1140, 480], P.coral, {
      st: 2.6,
      a: brA * 0.85,
      t: tGen,
      arrow: true,
      dashed: true,
      glow: 10,
    });
  }
}

// ===========================================================================
// Act 6 Scene Dispatch Table
// ===========================================================================
const scenes: Record<string, Draw> = {
  bracket_vs_paren_notation: bracketVsParenNotation,
  column_stacking_math_form: columnStackingMathForm,
  broadcasting_bias_matrix: broadcastingBiasMatrix,
  column_vs_row_vectorization_plate: columnVsRowVectorizationPlate,
  transpose_flip_conversion_rule: transposeFlipConversionRule,
  batched_backward_gemms: batchedBackwardGemms,
  complete_autodiff_systems_view: completeAutodiffSystemsView,
  beyond_mlps_general_circuits: beyondMlpsGeneralCircuits,
  four_pillars_of_backprop: fourPillarsOfBackprop,
  bridge_to_generalization: bridgeToGeneralization,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
