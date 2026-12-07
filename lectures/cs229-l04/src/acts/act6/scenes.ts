// Stanford CS229 Lecture 4 · Act 6 (Scenes 51–60):
// Cross-Entropy Loss, One-Hot Collapse to NLL, Clean Logit Gradient (phi - e_y),
// Chain Rule Parameter Gradient, Flagship 2D Voronoi <-> 3D Probability Simplex Softmax GD,
// Universal Update Echo, 3D GLM Prism Atlas & Discriminative -> Generative Bridge.
// 100% Refined 3B1B Cinema v3 (VISUAL_CONSTITUTION_v3 compliant, zero hard bans).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  SAFE,
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  type Axes2D,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';
import {
  GD_HISTORY,
  ONE_HOT_TRI,
  PRED_PROBS,
  SIMPLEX_V0,
  SIMPLEX_V1,
  SIMPLEX_V2,
  SOFTMAX_SAMPLES,
  convexBowlZ,
  gaussPeakA,
  gaussPeakB,
  negLog,
  sampleGdState,
  simplexPoint,
  softmaxTriplePoint,
  softmaxVoronoiRegion,
  type ClassIdx,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

const CLASS_COLORS: readonly [string, string, string] = [P.cyan, P.purple, P.green];
const CLASS_COLORS_ALT: readonly [string, string, string] = [P.blue, P.magenta, P.lightCyan];

// ---------------------------------------------------------------------------
// Shared Refined 3B1B Cinema v3 Geometric Primitives for Act 6
// ---------------------------------------------------------------------------

/** Crisp vector class glyph: 0 = cyan triangle, 1 = purple square, 2 = green circle. */
function drawClassGlyph(
  g: Stage,
  cls: ClassIdx,
  x: number,
  y: number,
  r: number,
  {
    a = 1,
    glow = 8,
    fillAlpha = 0.78,
    st = 2.4,
    main = false,
  }: {a?: number; glow?: number; fillAlpha?: number; st?: number; main?: boolean} = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  const col = CLASS_COLORS[cls];
  if (cls === 0) {
    const pts: Point[] = [
      [x, y - r * 1.12],
      [x + r * 0.98, y + r * 0.72],
      [x - r * 0.98, y + r * 0.72],
    ];
    g.poly(pts, {fill: col, line: P.white, st, a, fillAlpha, glow, main});
  } else if (cls === 1) {
    const d = r * 0.82;
    const pts: Point[] = [
      [x - d, y - d],
      [x + d, y - d],
      [x + d, y + d],
      [x - d, y + d],
    ];
    g.poly(pts, {fill: col, line: P.white, st, a, fillAlpha, glow, main});
  } else {
    g.dot(x, y, r * 0.88, col, a * fillAlpha, main, glow);
    drawRing(g, x, y, r * 0.92, P.white, {st: st * 0.85, a, glow: glow * 0.45, segs: 24, main});
  }
}

/** Smoothly grown straight arrow segment from (x0,y0) to (x1,y1). */
function drawArrowProg(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  t: number,
  color: string,
  {st = 2.8, a = 1, dashed = false, glow = 8, arrow = true, main = false}: {
    st?: number;
    a?: number;
    dashed?: boolean;
    glow?: number;
    arrow?: boolean;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return;
  g.line([x0, y0, mix(x0, x1, u), mix(y0, y1, u)], color, st, a, arrow && u > 0.25, main, dashed, glow);
}

/** Subtle shaded area beneath a 2D curve down to yBase. */
function drawCurveFill(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  yBase: number,
  color: string,
  {steps = 72, t = 1, fillAlpha = 0.16, a = 1, xMin = ax.xRange[0], xMax = ax.xRange[1]}: {
    steps?: number;
    t?: number;
    fillAlpha?: number;
    a?: number;
    xMin?: number;
    xMax?: number;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.02) return;
  const xEnd = mix(xMin, xMax, u);
  const pts: Point[] = [[ax.px(xMin), ax.py(yBase)]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const sy = Math.max(SAFE.top, Math.min(SAFE.bottom, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), ax.py(yBase)]);
  g.poly(pts, {fill: color, fillAlpha, a, main: false});
}

/**
 * Luminous 3D Probability Simplex Delta^2 in R^3 (first-octant perspective):
 * Draws recessed coordinate axes, translucent equilateral simplex surface,
 * optional 3 Voronoi decision sub-regions, barycentric grid lines, glowing vertices,
 * and clean outward-offset LaTeX vertex annotations.
 */
function drawProbabilitySimplex3D(
  g: Stage,
  cam: Cam3D,
  {
    a = 1,
    voronoiAlpha = 0.24,
    gridAlpha = 0.28,
    highlightVertex = -1 as -1 | ClassIdx,
    vertexLabelSize = 26,
    showAxes = true,
    main = true,
  }: {
    a?: number;
    voronoiAlpha?: number;
    gridAlpha?: number;
    highlightVertex?: -1 | ClassIdx;
    vertexLabelSize?: number;
    showAxes?: boolean;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;

  // 1. Recessed coordinate axes from (0,0,0) behind the simplex (ending cleanly at vertices)
  if (showAxes) {
    drawAxes3D(g, cam, {
      xRange: [0, 1.03],
      yRange: [0, 1.03],
      zRange: [0, 1.03],
      origin: [0, 0, 0],
      ticks: 3,
      tickSize: 0.035,
      color: P.axis,
      a: a * 0.68,
      st: 1.7,
      main: false,
    });
  }

  const p0 = cam.project(SIMPLEX_V0);
  const p1 = cam.project(SIMPLEX_V1);
  const p2 = cam.project(SIMPLEX_V2);
  if (!p0.visible || !p1.visible || !p2.visible) return;

  // 2. Translucent glowing simplex face + optional 3 Voronoi argmax sub-regions
  const cMid = cam.project([1 / 3, 1 / 3, 1 / 3]);
  const m01 = cam.project([0.5, 0.5, 0]);
  const m12 = cam.project([0, 0.5, 0.5]);
  const m20 = cam.project([0.5, 0, 0.5]);

  g.poly(
    [
      [p0.x, p0.y],
      [p1.x, p1.y],
      [p2.x, p2.y],
    ],
    {fill: P.blue, fill2: P.purple, fillAlpha: 0.14, a, main},
  );

  if (voronoiAlpha > 0 && cMid.visible && m01.visible && m12.visible && m20.visible) {
    // Sub-region 0 (Triangle wins: p0 >= p1, p0 >= p2)
    g.poly(
      [
        [p0.x, p0.y],
        [m01.x, m01.y],
        [cMid.x, cMid.y],
        [m20.x, m20.y],
      ],
      {fill: P.cyan, fillAlpha: voronoiAlpha, a, main: false},
    );
    // Sub-region 1 (Square wins)
    g.poly(
      [
        [p1.x, p1.y],
        [m12.x, m12.y],
        [cMid.x, cMid.y],
        [m01.x, m01.y],
      ],
      {fill: P.purple, fillAlpha: voronoiAlpha, a, main: false},
    );
    // Sub-region 2 (Circle wins)
    g.poly(
      [
        [p2.x, p2.y],
        [m20.x, m20.y],
        [cMid.x, cMid.y],
        [m12.x, m12.y],
      ],
      {fill: P.green, fillAlpha: voronoiAlpha, a, main: false},
    );
    // Crisp dashed internal Voronoi medians meeting at (1/3, 1/3, 1/3)
    g.line([cMid.x, cMid.y, m01.x, m01.y], P.white, 1.4, a * 0.42, false, false, true);
    g.line([cMid.x, cMid.y, m12.x, m12.y], P.white, 1.4, a * 0.42, false, false, true);
    g.line([cMid.x, cMid.y, m20.x, m20.y], P.white, 1.4, a * 0.42, false, false, true);
  }

  // 3. Subtle barycentric grid lines inside Delta^2
  if (gridAlpha > 0) {
    for (const frac of [0.25, 0.5, 0.75]) {
      const sA = cam.project([frac, 1 - frac, 0]);
      const sB = cam.project([frac, 0, 1 - frac]);
      g.line([sA.x, sA.y, sB.x, sB.y], P.lightCyan, 1.0, a * gridAlpha, false, false);

      const tA = cam.project([1 - frac, frac, 0]);
      const tB = cam.project([0, frac, 1 - frac]);
      g.line([tA.x, tA.y, tB.x, tB.y], P.lightCyan, 1.0, a * gridAlpha, false, false);

      const uA = cam.project([1 - frac, 0, frac]);
      const uB = cam.project([0, 1 - frac, frac]);
      g.line([uA.x, uA.y, uB.x, uB.y], P.lightCyan, 1.0, a * gridAlpha, false, false);
    }
  }

  // 4. Luminous outer simplex perimeter
  g.poly(
    [
      [p0.x, p0.y],
      [p1.x, p1.y],
      [p2.x, p2.y],
    ],
    {line: P.lightCyan, st: 2.8, a: a * 0.94, fillAlpha: 0, glow: 9, main},
  );

  // 5. Glowing vertices & outward-offset LaTeX labels
  const verts: readonly [
    {x: number; y: number},
    ClassIdx,
    string,
    string,
    readonly [number, number],
  ][] = [
    [p0, 0, `\\textcolor{${P.cyan}}{e_\\triangle}`, '(1,0,0)', [-44, 24]],
    [p1, 1, `\\textcolor{${P.purple}}{e_\\square}`, '(0,1,0)', [48, 24]],
    [p2, 2, `\\textcolor{${P.green}}{e_\\circ}`, '(0,0,1)', [0, -34]],
  ];

  for (const [vp, cls, texSym, _coord, [ox, oy]] of verts) {
    const isHi = highlightVertex === cls;
    const col = CLASS_COLORS[cls];
    drawGlowDot(g, vp.x, vp.y, isHi ? 10 : 7.5, col, {a, glow: isHi ? 18 : 10, main: false});
    if (isHi) {
      drawRing(g, vp.x, vp.y, 17, P.gold, {st: 2.6, a: a * 0.92, glow: 12});
    }
    const lx = Math.max(SAFE.left + 26, Math.min(SAFE.right - 26, vp.x + ox));
    const ly = Math.max(SAFE.top + 18, Math.min(SAFE.bottom - 24, vp.y + oy));
    g.tex(texSym, lx, ly, vertexLabelSize, 'formula', {a, glow: isHi ? 8 : 0});
  }
}

/** Clean probability vertical bar trio (Triangle, Square, Circle) with exact numeric readouts. */
function drawProbBarTrio(
  g: Stage,
  probs: readonly [number, number, number],
  x0: number,
  yBase: number,
  barW: number,
  gap: number,
  maxH: number,
  {
    a = 1,
    grow = 1,
    glow = 8,
    showValues = true,
    showRefLine = true,
    main = true,
  }: {a?: number; grow?: number; glow?: number; showValues?: boolean; showRefLine?: boolean; main?: boolean} = {},
): readonly [number, number, number] {
  const totalW = barW * 3 + gap * 2;
  const centers: [number, number, number] = [0, 0, 0];
  if (a <= 0) return centers;

  // Baseline axis
  g.line([x0 - 22, yBase, x0 + totalW + 22, yBase], P.gloss, 2.2, a * 0.88, false, main);
  // Optional 1.0 reference dashed line
  if (showRefLine) {
    g.line([x0 - 16, yBase - maxH, x0 + totalW + 16, yBase - maxH], P.axis, 1.3, a * 0.45, false, false, true);
  }

  for (let i = 0; i < 3; i++) {
    const cls = i as ClassIdx;
    const bx = x0 + i * (barW + gap);
    const cx = bx + barW * 0.5;
    centers[i] = cx;
    const p = probs[i];
    const h = Math.max(0, p * maxH * clamp(grow));
    if (h > 2) {
      g.gradRect([bx, yBase - h, barW, h], CLASS_COLORS[cls], CLASS_COLORS_ALT[cls], {
        dir: 'y',
        line: P.white,
        st: 1.5,
        a,
        glow,
        main,
      });
    } else {
      // Zero bar indicator hairline
      g.line([bx + 4, yBase - 2, bx + barW - 4, yBase - 2], CLASS_COLORS[cls], 2.4, a * 0.5, false, false);
    }
    if (showValues) {
      const valY = Math.max(SAFE.top + 22, yBase - h - 22);
      g.text(p.toFixed(2), cx, valY, 22, 'number', {
        color: p > 0.01 ? P.white : P.gloss,
        a: a * (p > 0.01 ? 0.96 : 0.72),
      });
    }
    drawClassGlyph(g, cls, cx, yBase + 30, 11, {a: a * 0.94, glow: 6, fillAlpha: 0.82});
  }
  return centers;
}

// ---------------------------------------------------------------------------
// Scene 51 · True One-Hot vs Predicted Distribution on 3D Simplex
// ---------------------------------------------------------------------------
const s51: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});

  const tSimplex = on(b, 'simplex', 44) * intro;
  const tPred = on(b, 'predDist', 48);
  const tSum = on(b, 'sumOne', 36);
  const tTrue = on(b, 'focus', 44);
  const tOneHot = on(b, 'oneHot', 48);
  const tPull = on(b, 'pullGoal', 52);

  // Left half: Two probability bar charts side-by-side
  // Chart A: Predicted distribution p_hat(y|x)
  const predX = 110;
  const trueX = 535;
  const yBase = 640;
  const maxH = 340;
  const barW = 74;
  const gap = 30;

  if (tPred > 0) {
    drawProbBarTrio(g, PRED_PROBS, predX, yBase, barW, gap, maxH, {
      a: tPred * intro,
      grow: tPred,
      glow: 9,
      main: true,
    });
    texWithGloss(g, '预测分布', `\\textcolor{${P.green}}{\\hat{p}(y \\mid x)}`, predX + 141, 185, 25, {
      texSize: 30,
      glossColor: P.gloss,
      a: tPred * intro,
      gap: 14,
    });
    // Reference 1.0 tick on left
    g.text('1.0', predX - 36, yBase - maxH, 21, 'number', {color: P.gloss, a: tPred * intro * 0.85, align: 'right'});
    g.text('0', predX - 36, yBase, 21, 'number', {color: P.gloss, a: tPred * intro * 0.85, align: 'right'});
  }

  // Sum = 1 gentle brace underneath predicted chart
  if (tSum > 0) {
    g.tex(`\\sum_{c} \\hat{p}(c) = \\textcolor{${P.gold}}{1}`, predX + 141, 742, 27, 'formula', {
      a: tSum * intro,
      glow: 6,
    });
  }

  // Chart B: One-hot true distribution p(y)
  const trueBarsAlpha = Math.max(tTrue * 0.35, tOneHot) * intro;
  if (trueBarsAlpha > 0) {
    drawProbBarTrio(g, ONE_HOT_TRI, trueX, yBase, barW, gap, maxH, {
      a: trueBarsAlpha,
      grow: Math.max(0.25, tOneHot),
      glow: 10,
      main: true,
    });
    texWithGloss(g, '独热目标', `\\textcolor{${P.cyan}}{p(y)}`, trueX + 141, 185, 25, {
      texSize: 30,
      glossColor: P.gloss,
      a: tTrue * intro,
      gap: 14,
    });
    if (tOneHot > 0) {
      g.tex(`e_\\triangle = (\\textcolor{${P.cyan}}{1},\\,0,\\,0)`, trueX + 141, 742, 27, 'formula', {
        a: tOneHot * intro,
        glow: 6,
      });
    }
  }

  // Subtle vertical luminous divider separating Bar Stage & 3D Simplex Stage
  g.line([925, 140, 925, 780], P.axis, 1.4, intro * 0.35, false, false, true);

  // Right half: 3D Probability Simplex Delta^2
  const yaw = 2.34 + 0.08 * Math.sin(b.frame * 0.004);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 4.15,
    cx: 1410,
    cy: 475,
    scale: 1320,
    target: [0.33, 0.33, 0.33],
  });

  if (tSimplex > 0) {
    drawProbabilitySimplex3D(g, cam, {
      a: tSimplex,
      voronoiAlpha: 0.16,
      gridAlpha: 0.3,
      highlightVertex: tOneHot > 0.25 ? 0 : -1,
      vertexLabelSize: 28,
      main: true,
    });
    g.tex(`\\Delta^2 \\subset \\mathbb{R}^3`, 1410, 148, 30, 'formula', {
      color: P.lightCyan,
      a: tSimplex * 0.92,
    });
  }

  // Interior predicted point p_hat on Delta^2
  const pHat3D = simplexPoint(PRED_PROBS[0], PRED_PROBS[1], PRED_PROBS[2]);
  const pHatProj = cam.project(pHat3D);
  const vTriProj = cam.project(SIMPLEX_V0);

  if (tPred > 0 && pHatProj.visible) {
    drawGlowDot(g, pHatProj.x, pHatProj.y, 10, P.green, {a: tPred * intro, glow: 16});
    g.tex(`\\textcolor{${P.green}}{\\hat{p}}`, pHatProj.x + 30, pHatProj.y - 28, 30, 'formula', {
      a: tPred * intro,
      glow: 8,
    });
  }

  // Golden curved pull arc from p_hat toward e_triangle on Delta^2
  if (tPull > 0 && pHatProj.visible && vTriProj.visible) {
    const midX = (pHatProj.x + vTriProj.x) * 0.5 - 32;
    const midY = (pHatProj.y + vTriProj.y) * 0.5 - 58;
    g.bezier(
      [pHatProj.x, pHatProj.y],
      [midX, midY],
      [midX - 18, midY + 14],
      [vTriProj.x + 14, vTriProj.y - 10],
      P.gold,
      {st: 3.6, a: tPull * intro, t: tPull, arrow: true, glow: 14, main: false},
    );
    bilingualAnchor(g, 'Pull Toward Vertex', '拉近顶点', 1410, 818, tPull * intro, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  } else if (tPred > 0) {
    bilingualAnchor(g, 'Probability Simplex', '概率单纯形', 1410, 818, tSimplex * 0.9, {
      size: 23,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }
};

// ---------------------------------------------------------------------------
// Scene 52 · Cross-Entropy Definition & Negative-Log Penalty Curve
// ---------------------------------------------------------------------------
const s52: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  const tDef = on(b, 'defWrite', 48);
  const tCurve = on(b, 'focus', 52);
  const tNegSign = on(b, 'negSign', 38);
  const tNonNeg = on(b, 'nonNeg', 44);
  // Smooth continuous glide from q = 0.16 down to q = 1.00 across frames 1356..1650
  const glideT = onAt(b, 1368, 260);
  const tZero = on(b, 'exactZero', 36);

  // Upper main equation (single unified color-coded g.tex with clean 48f Write)
  if (tDef > 0) {
    g.tex(`H(\\textcolor{${P.cyan}}{p},\\,\\textcolor{${P.green}}{\\hat{p}}) = \\textcolor{${P.coral}}{-}\\sum_{c=1}^{k} \\textcolor{${P.cyan}}{p(c)}\\,\\log \\textcolor{${P.green}}{\\hat{p}(c)}`, 960, 168, 46, 'formula', {a: intro, write: tDef, glow: 8});
  }

  // Understated bilingual anchor right above formula (never PPT corner pill)
  const ceA = on(b, 'ceIntro', 34) * intro;
  if (ceA > 0) {
    bilingualAnchor(g, 'Cross-Entropy', '交叉熵', 960, 68, ceA, {
      size: 24,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // Lower 2D coordinate stage for -log(q) on q in (0, 1.08], y in [0, 3.6]
  const ax = createAxes2D({
    x0: 270,
    y0: 760,
    x1: 1580,
    y1: 295,
    xRange: [0, 1.08],
    yRange: [0, 3.6],
  });

  drawAxes2D(g, ax, {
    a: intro * 0.94,
    xTicks: [0.2, 0.4, 0.6, 0.8, 1.0],
    yTicks: [1, 2, 3],
    xFmt: v => v.toFixed(1),
    yFmt: v => String(v),
    gridAlpha: 0.15,
    main: true,
  });

  // Axis labels
  g.tex(`q = \\textcolor{${P.green}}{\\hat{p}(c)}`, ax.x1 + 38, ax.y0 + 36, 26, 'formula', {
    a: intro * 0.92,
    align: 'right',
  });
  g.tex(`\\textcolor{${P.coral}}{-\\log q}`, ax.x0 - 28, ax.y1 - 24, 28, 'formula', {
    a: Math.max(intro * 0.45, tCurve),
    align: 'right',
    glow: 6,
  });

  // Dashed vertical asymptote indicator at q -> 0
  if (tCurve > 0.15) {
    g.line([ax.px(0.03), ax.y1, ax.px(0.03), ax.y0], P.coral, 1.6, tCurve * 0.45, false, false, true);
    g.tex(`\\to +\\infty`, ax.px(0.055), ax.y1 + 22, 24, 'formula', {
      color: P.coral,
      a: tCurve * 0.9,
      align: 'left',
    });
  }

  // Non-negative shaded region under -log(q)
  if (tCurve > 0) {
    drawCurveFill(g, ax, negLog, 0, P.coral, {
      steps: 84,
      t: tCurve,
      fillAlpha: mix(0.11, 0.21, tNonNeg),
      a: intro,
      xMin: 0.028,
      xMax: 1.0,
    });
    drawCurve2D(g, ax, negLog, {
      steps: 100,
      color: P.coral,
      st: 4.2,
      a: intro,
      t: tCurve,
      glow: 12,
      xMin: 0.028,
      xMax: 1.0,
      main: true,
    });
  }

  // Non-negative property highlight callout in open upper-right negative space
  if (tNegSign > 0) {
    g.tex(`0 < \\hat{p}(c) \\le 1 \\;\\Longrightarrow\\; \\log \\hat{p}(c) \\le 0 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{-\\log \\hat{p}(c) \\ge 0}`, 1155, 362, 27, 'formula', {a: tNegSign * intro, glow: 6});
  }

  // Live gliding golden probe sliding from q=0.16 down to q=1.00
  const qProbe = mix(0.16, 1.0, glideT);
  const yProbe = negLog(qProbe);
  if (tCurve > 0.65) {
    const probeA = ease((tCurve - 0.65) / 0.35) * intro;
    drawProbe2D(g, ax, qProbe, yProbe, {
      a: probeA,
      vProgress: 1,
      hProgress: 1,
      color: P.gold,
      glow: 12,
    });
    const px = ax.px(qProbe);
    const py = ax.py(yProbe);
    // Keep live readout cleanly to the upper-left of the probe (never collides with Exact Match at q=1)
    const labelX = Math.max(ax.x0 + 185, px - 22);
    const labelY = Math.max(ax.y1 + 90, Math.min(ax.y0 - 78, py - 46));
    g.text(`q = ${qProbe.toFixed(2)}`, labelX, labelY - 16, 22, 'number', {color: P.green, a: probeA, align: 'right'});
    g.text(`loss = ${yProbe.toFixed(2)}`, labelX, labelY + 14, 22, 'number', {color: P.coral, a: probeA, align: 'right'});
  }

  // Exact match (1, 0) glowing green target anchor with delicate leader line
  const ex = ax.px(1.0);
  const ey = ax.y0;
  if (tCurve > 0.8) {
    const ea = ease((tCurve - 0.8) / 0.2) * intro;
    drawGlowDot(g, ex, ey, 9 + 3 * tZero, P.green, {a: ea, glow: 14 + 8 * tZero});
    if (tZero > 0) {
      drawRing(g, ex, ey, 19, P.green, {st: 2.6, a: tZero * intro, glow: 10});
    }
    const labelA = Math.max(ea * 0.72, tZero);
    g.line([ex, ey - 22, ex, ey - 102], P.green, 1.8, labelA * 0.7, false, false, true);
    bilingualAnchor(g, 'Zero at Exact Match', '吻合归零', ex + 10, ey - 124, labelA, {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
      align: 'right',
    });
  }

  // Non-negative anchor in lower-left open zone
  if (tNonNeg > 0) {
    bilingualAnchor(g, 'Non-Negative Loss', '非负惩罚', 1155, 424, tNonNeg * intro, {
      size: 22,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }
};

// ---------------------------------------------------------------------------
// Scene 53 · One-Hot Collapse to Multinomial Negative Log-Likelihood
// ---------------------------------------------------------------------------
const s53: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  const tSubIn = on(b, 'subIn', 48);
  const tOnlyOne = on(b, 'onlyOne', 36);
  const tEvap = on(b, 'evaporate', 44);
  const [phase1A, phase2A] = phaseSwap(on(b, 'collapse', 76, -24));
  const tEquiv = on(b, 'nllEquiv', 42);

  // Upper Equation Choreography (strictly phase-swapped, zero overlap!)
  if (phase1A > 0 && tSubIn > 0) {
    g.tex(`H(p,\\hat{p}) = -\\textcolor{${P.cyan}}{1}\\cdot\\log\\textcolor{${P.green}}{\\hat{p}_\\triangle} - \\textcolor{${P.axis}}{0}\\cdot\\log\\hat{p}_\\square - \\textcolor{${P.axis}}{0}\\cdot\\log\\hat{p}_\\circ`, 960, 155, 42, 'formula', {a: phase1A * intro, write: tSubIn, glow: 6});

    // Coral strike-through rays + rising evaporation sparks over the two zero terms
    if (tEvap > 0) {
      const evA = tEvap * phase1A * intro;
      g.line([1045, 178, 1285, 130], P.coral, 3.2, evA, false, false, false, 10);
      g.line([1320, 178, 1555, 130], P.coral, 3.2, evA, false, false, false, 10);
      for (let k = 0; k < 6; k++) {
        const sx = 1090 + k * 78;
        const sy = 152 - tEvap * (38 + (k % 3) * 14);
        g.dot(sx, sy, 3.6 * (1 - tEvap * 0.5), P.coral, evA * (1 - tEvap * 0.6), false, 8);
      }
    }
  }

  // Phase 2: Collapsed single term -> Expanded Softmax NLL
  if (phase2A > 0) {
    const singleA = phase2A * intro;
    // Smoothly phase-swap from compact -\log\hat{p}(y) to full Softmax expansion on expandSoftmax
    const [compactA, fullA] = phaseSwap(on(b, 'expandSoftmax', 56, -20));
    if (compactA > 0) {
      g.tex(`\\ell_{\\text{ce}}(t, y) = -\\log \\textcolor{${P.green}}{\\hat{p}(y)} = -\\log \\textcolor{${P.green}}{\\hat{p}_\\triangle}`, 960, 155, 44, 'formula', {a: singleA * compactA, glow: 10});
    }
    if (fullA > 0) {
      g.tex(`\\ell_{\\text{ce}}(t, y) = -\\log\\frac{\\exp(\\textcolor{${P.gold}}{\\theta_y}^T \\textcolor{${P.cyan}}{x})}{\\sum_{j=1}^{k} \\exp(\\textcolor{${P.gold}}{\\theta_j}^T \\textcolor{${P.cyan}}{x})}`, 960, 162, 42, 'formula', {a: fullA * intro, write: 1, glow: 10});
    }
  }

  // Lower-Left Apparatus: One-hot mask [1, 0, 0] filtering the 3 class terms
  const rowXs = [215, 455, 695];
  const maskY = 342;
  const termVals = [1, 0, 0] as const;
  for (let i = 0; i < 3; i++) {
    const cls = i as ClassIdx;
    const isAlive = i === 0;
    const dimFactor = isAlive ? 1 : mix(0.88, 0.28, tEvap);
    const barH = isAlive ? 230 : mix(155, 12, tEvap);
    const cx = rowXs[i];

    // Top mask multiplier pill-free vector readout
    g.text(String(termVals[i]), cx, maskY - 38, 30, 'number', {
      color: isAlive ? P.cyan : P.axis,
      a: intro * dimFactor,
      weight: isAlive ? 700 : 400,
    });
    g.line([cx, maskY - 14, cx, maskY + 26], isAlive ? P.cyan : P.axis, 2.4, intro * dimFactor, true, true);

    // Probability bar
    const bw = 76;
    const yBase = 648;
    if (barH > 4) {
      g.gradRect([cx - bw * 0.5, yBase - barH, bw, barH], CLASS_COLORS[cls], CLASS_COLORS_ALT[cls], {
        dir: 'y',
        line: P.white,
        st: 1.5,
        a: intro * dimFactor,
        glow: isAlive ? 12 : 3,
        main: true,
      });
    }
    drawClassGlyph(g, cls, cx, yBase + 32, 12, {a: intro * dimFactor, glow: isAlive ? 10 : 2, main: isAlive});
  }

  // Baseline under filter bars
  g.line([135, 648, 775, 648], P.gloss, 2.2, intro * 0.82, false, true);
  if (tOnlyOne > 0) {
    bilingualAnchor(g, 'Single Term Survives', '单项存活', 455, 720, tOnlyOne * intro, {
      size: 22,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // Lower-Right Apparatus: 3D Probability Simplex focusing vertex e_triangle
  const cam = makeCam3D({
    yaw: 2.34 + 0.08 * Math.sin(b.frame * 0.004),
    pitch: 0.43,
    dist: 4.15,
    cx: 1390,
    cy: 510,
    scale: 1320,
    target: [0.33, 0.33, 0.33],
  });

  drawProbabilitySimplex3D(g, cam, {
    a: intro * 0.96,
    voronoiAlpha: 0.2,
    gridAlpha: 0.26,
    highlightVertex: 0,
    vertexLabelSize: 25,
    main: true,
  });

  // Glowing p_hat -> e_triangle NLL projection path on simplex
  const pHat = cam.project(simplexPoint(PRED_PROBS[0], PRED_PROBS[1], PRED_PROBS[2]));
  const v0 = cam.project(SIMPLEX_V0);
  if (pHat.visible && v0.visible) {
    drawGlowDot(g, pHat.x, pHat.y, 8.5, P.green, {a: intro, glow: 14});
    g.line([pHat.x, pHat.y, v0.x, v0.y], P.gold, 2.6, intro * 0.85, true, false, true, 10);
  }

  // Bottom Golden Equivalence Bridge: Cross-Entropy === Multinomial NLL
  if (tEquiv > 0) {
    g.line([360, 804, 885, 804], P.coral, 2.6, tEquiv * intro * 0.85, false, false, false, 8);
    g.line([1035, 804, 1560, 804], P.green, 2.6, tEquiv * intro * 0.85, false, false, false, 8);
    drawRing(g, 960, 804, 28, P.gold, {st: 3.0, a: tEquiv * intro, glow: 14});
    g.tex(`\\equiv`, 960, 804, 34, 'formula', {color: P.gold, a: tEquiv * intro, glow: 10});

    bilingualAnchor(g, 'Cross-Entropy', '交叉熵', 615, 780, tEquiv * intro, {
      size: 23,
      enColor: P.coral,
      zhColor: P.gloss,
    });
    bilingualAnchor(g, 'Multinomial NLL', '多项负对数似然', 1305, 780, tEquiv * intro, {
      size: 23,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }
};

// ---------------------------------------------------------------------------
// Scene 54 · Dataset NLL Objective & Globally Convex 3D Loss Bowl
// ---------------------------------------------------------------------------
const s54: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  const tSingle = on(b, 'singleLoss', 42);
  const tSum = on(b, 'sumSamples', 48);
  const tGlobal = on(b, 'globalObj', 48);
  const tApi = on(b, 'focus', 40);
  const tConvex = on(b, 'convexity', 52);

  // Top unified global dataset objective equation
  if (tGlobal > 0) {
    g.tex(`\\ell(\\textcolor{${P.gold}}{\\theta}) = \\sum_{i=1}^{m} \\ell_{\\text{ce}}\\!\\left((\\textcolor{${P.gold}}{\\theta_1}^T \\textcolor{${P.cyan}}{x^{(i)}}, \\dots, \\textcolor{${P.gold}}{\\theta_k}^T \\textcolor{${P.cyan}}{x^{(i)}}),\\, \\textcolor{${P.coral}}{y^{(i)}}\\right)`, 960, 142, 38, 'formula', {a: intro, write: tGlobal, glow: 8});
  } else if (tSingle > 0) {
    g.tex(`\\ell_{\\text{ce}}(\\textcolor{${P.gold}}{t},\\, \\textcolor{${P.coral}}{y}) = -\\log\\,\\text{softmax}(\\textcolor{${P.gold}}{t})_y`, 960, 142, 40, 'formula', {a: intro * (1 - on(b, 'globalObj', 20, -24)), write: tSingle, glow: 8});
  }

  // Left Apparatus: m Sample Logit Streams -> Softmax Cross-Entropy Funnel
  const sampleYs = [310, 415, 520, 625];
  const sampleLabels = ['x^{(1)}, y^{(1)}', 'x^{(2)}, y^{(2)}', 'x^{(3)}, y^{(3)}', 'x^{(m)}, y^{(m)}'];
  const sampleLogits: readonly (readonly [number, number, number])[] = [
    [0.82, 0.35, 0.25],
    [0.28, 0.88, 0.42],
    [0.34, 0.26, 0.86],
    [0.78, 0.40, 0.32],
  ];
  const mergeX = 760;
  const mergeY = 468;

  for (let i = 0; i < 4; i++) {
    const rowA = i === 0 ? tSingle * intro : tSum * intro;
    if (rowA <= 0) continue;
    const ry = sampleYs[i];
    // Sample TeX badge (borderless)
    g.tex(`(${sampleLabels[i]})`, 155, ry, 24, 'formula', {color: P.cyan, a: rowA, align: 'center'});
    // Mini 3-bar logits strip
    const stripX = 275;
    for (let c = 0; c < 3; c++) {
      const w = sampleLogits[i][c] * 54;
      g.gradRect([stripX + c * 62, ry - 12, w, 24], CLASS_COLORS[c as ClassIdx], CLASS_COLORS_ALT[c as ClassIdx], {
        dir: 'x',
        line: P.white,
        st: 1.0,
        a: rowA * 0.92,
        glow: 5,
        main: true,
      });
    }
    // Glowing bezier stream flowing into summation core
    g.bezier(
      [485, ry],
      [605, ry],
      [635, mergeY],
      [mergeX - 54, mergeY],
      i === 0 ? P.cyan : P.gold,
      {st: 2.5, a: rowA * 0.86, t: rowA, arrow: true, glow: 8, main: true},
    );
  }

  // Ellipsis between row 3 and row m
  if (tSum > 0) {
    g.dot(155, 565, 3, P.gloss, tSum * intro * 0.75);
    g.dot(155, 578, 3, P.gloss, tSum * intro * 0.75);
    g.dot(155, 591, 3, P.gloss, tSum * intro * 0.75);
  }

  // Summation Operator Ring (generous breathing room around \sum_{i=1}^m)
  drawRing(g, mergeX, mergeY, 48, P.gold, {st: 3.0, a: Math.max(tSingle, tSum) * intro, glow: 14, main: true});
  g.tex(`\\sum_{i=1}^{m}`, mergeX, mergeY, 30, 'formula', {
    color: P.gold,
    a: Math.max(tSingle, tSum) * intro,
    glow: 8,
  });

  // Modern framework mono API readout underneath funnel (strictly font: 'mono')
  if (tApi > 0) {
    g.line([150, 720, 820, 720], P.axis, 1.4, tApi * intro * 0.5, false, false, true);
    g.text('PyTorch / JAX', 235, 760, 23, 'anchor', {color: P.gold, a: tApi * intro});
    g.text('cross_entropy(logits, y)', 560, 760, 24, 'sample', {
      color: P.lightCyan,
      a: tApi * intro,
      font: 'mono',
    });
    bilingualAnchor(g, 'Dataset Loss', '总损失函数', 475, 818, tApi * intro, {
      size: 22,
      enColor: P.white,
      zhColor: P.gloss,
    });
  }

  // Right Apparatus: Luminous 3D Globally Convex Loss Bowl (cinema3d.ts)
  const bowlA = Math.max(intro * 0.25, tConvex) * intro;
  const bowlCam = makeCam3D({
    yaw: -0.68 + 0.14 * Math.sin(b.frame * 0.0045),
    pitch: 0.48,
    dist: 5.6,
    cx: 1385,
    cy: 470,
    scale: 800,
    target: [0, 0, 0.55],
  });

  drawGrid3D(g, bowlCam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    z: 0,
    stepX: 0.516,
    stepY: 0.516,
    color: P.blue,
    borderColor: P.cyan,
    a: bowlA * 0.28,
    borderAlpha: bowlA * 0.68,
    main: true,
  });

  drawSurface3D(g, bowlCam, convexBowlZ, [-1.5, 1.5], [-1.5, 1.5], {
    nu: 20,
    nv: 20,
    color: P.green,
    color2: P.blue,
    wireColor: P.lightCyan,
    wireSt: 0.85,
    a: bowlA * 0.72,
    shadeStrength: 0.45,
    main: true,
  });

  // Glowing golden global minimum sphere theta* at bottom of convex bowl
  const minPt = bowlCam.project([0, 0, convexBowlZ(0, 0)]);
  if (minPt.visible && tConvex > 0.15) {
    const mA = ease((tConvex - 0.15) / 0.85) * intro;
    drawGlowDot(g, minPt.x, minPt.y, 11, P.gold, {a: mA, glow: 20});
    drawRing(g, minPt.x, minPt.y, 20, P.gold, {st: 2.4, a: mA * 0.85, glow: 10});
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, minPt.x + 36, minPt.y - 26, 30, 'formula', {a: mA, glow: 8});
  }

  if (tConvex > 0) {
    bilingualAnchor(g, 'Globally Convex', '全局凸面', 1385, 818, tConvex * intro, {
      size: 23,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }
};

// ---------------------------------------------------------------------------
// Scene 55 · Clean Logit Gradient (phi - e_y) + Live Forces on Bars & 3D Simplex
// ---------------------------------------------------------------------------
const s55: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  const tLoss = on(b, 'lossSetup', 48);
  const tDiff = on(b, 'diffTi', 44);
  const tSoftmax = on(b, 'focus', 44);
  const [phase1A, phase2A] = phaseSwap(on(b, 'mergeGrad', 70, -20));
  const tVec = on(b, 'vecForm', 48);
  const tBoost = on(b, 'boostTrue', 44);
  const tSuppress = on(b, 'suppressWrong', 36);

  // Upper Equation Choreography (strictly phase-swapped, zero overlap!)
  if (phase1A > 0 && tLoss > 0) {
    g.tex(`\\ell_{\\text{ce}}(t, y) = -\\textcolor{${P.cyan}}{t_y} + \\log \\sum_{j=1}^{k} \\exp(\\textcolor{${P.gold}}{t_j})`, 960, 142, 44, 'formula', {a: phase1A * intro, write: tLoss, glow: 8});
    if (tDiff > 0) {
      g.tex(`\\frac{\\partial}{\\partial t_i}(-\\textcolor{${P.cyan}}{t_y}) = -\\textcolor{${P.cyan}}{\\mathbf{1}\\{y=i\\}}`, 600, 228, 30, 'formula', {a: tDiff * phase1A * intro, glow: 6});
    }
    if (tSoftmax > 0) {
      g.tex(`\\frac{\\partial}{\\partial t_i}\\log\\sum_j e^{t_j} = \\frac{e^{t_i}}{\\sum_j e^{t_j}} = \\textcolor{${P.green}}{\\phi_i}`, 1305, 228, 30, 'formula', {a: tSoftmax * phase1A * intro, glow: 8});
    }
  }

  // Phase 2: Flagship Clean Logit Gradient (scalar + vector form)
  if (phase2A > 0) {
    const scalarX = mix(960, 620, tVec);
    g.tex(`\\frac{\\partial \\ell_{\\text{ce}}(t, y)}{\\partial t_i} = \\textcolor{${P.green}}{\\phi_i} - \\textcolor{${P.cyan}}{\\mathbf{1}\\{y = i\\}}`, scalarX, 152, 44, 'formula', {a: phase2A * intro, glow: 10});
    if (tVec > 0) {
      g.tex(`\\Longleftrightarrow`, 1075, 152, 34, 'formula', {color: P.gold, a: tVec * phase2A * intro});
      g.tex(`\\frac{\\partial \\ell_{\\text{ce}}}{\\partial t} = \\textcolor{${P.green}}{\\phi} - \\textcolor{${P.cyan}}{e_y}`, 1425, 152, 46, 'formula', {a: phase2A * intro, write: tVec, glow: 12});
    }
  }

  // Lower-Left Apparatus: Probability Bars with Upward Green Boost & Downward Coral Suppress Vectors
  const barX = 165;
  const yBase = 685;
  const maxH = 290;
  const barW = 104;
  const gap = 82;
  const centers = drawProbBarTrio(g, PRED_PROBS, barX, yBase, barW, gap, maxH, {
    a: intro * 0.96,
    grow: 1,
    glow: 9,
    showValues: false,
    showRefLine: false,
    main: true,
  });

  // Probability labels inside / right above bar baselines
  for (let i = 0; i < 3; i++) {
    const p = PRED_PROBS[i];
    const topY = yBase - p * maxH;
    g.text(p.toFixed(2), centers[i], yBase - 22, 22, 'number', {color: P.white, a: intro * 0.95});
    // Force arrows: negative gradient (-dL/dt) pushes logit UP for true class, DOWN for wrong classes
    if (i === 0 && tBoost > 0) {
      const tipY = topY - 122;
      drawArrowProg(g, centers[0], topY - 10, centers[0], tipY, tBoost, P.green, {
        st: 4.8,
        a: intro,
        glow: 16,
        main: true,
      });
      g.tex(`-\\frac{\\partial\\ell}{\\partial t_\\triangle} = +0.58`, centers[0] + 10, tipY - 34, 26, 'formula', {
        color: P.green,
        a: tBoost * intro,
        glow: 8,
      });
      bilingualAnchor(g, 'Boost True Class', '推高真类', 165, 768, tBoost * intro, {
        size: 21,
        enColor: P.green,
        zhColor: P.gloss,
        align: 'left',
      });
    } else if (i > 0 && tSuppress > 0) {
      const len = i === 1 ? 94 : 68;
      const startY = topY - 14 - len;
      drawArrowProg(g, centers[i], startY, centers[i], topY - 12, tSuppress, P.coral, {
        st: 4.2,
        a: intro,
        glow: 14,
        main: true,
      });
      const valStr = i === 1 ? '-0.35' : '-0.23';
      g.text(valStr, centers[i], startY - 22, 23, 'number', {
        color: P.coral,
        a: tSuppress * intro,
      });
    }
  }
  if (tSuppress > 0) {
    bilingualAnchor(g, 'Suppress Wrong Classes', '压低误类', 165, 814, tSuppress * intro, {
      size: 21,
      enColor: P.coral,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // Lower-Right Apparatus: 3D Probability Simplex with Exact Gradient Step Vector (e_y - phi)
  const cam = makeCam3D({
    yaw: 2.34 + 0.08 * Math.sin(b.frame * 0.004),
    pitch: 0.43,
    dist: 4.2,
    cx: 1380,
    cy: 550,
    scale: 1240,
    target: [0.33, 0.33, 0.33],
  });

  drawProbabilitySimplex3D(g, cam, {
    a: intro * 0.96,
    voronoiAlpha: 0.24,
    gridAlpha: 0.28,
    highlightVertex: 0,
    vertexLabelSize: 27,
    main: true,
  });

  const phiProj = cam.project(simplexPoint(PRED_PROBS[0], PRED_PROBS[1], PRED_PROBS[2]));
  const eyProj = cam.project(SIMPLEX_V0);
  if (phiProj.visible && eyProj.visible) {
    drawGlowDot(g, phiProj.x, phiProj.y, 10, P.green, {a: intro, glow: 16});
    g.tex(`\\textcolor{${P.green}}{\\phi}`, phiProj.x + 30, phiProj.y - 24, 30, 'formula', {a: intro, glow: 8});

    // Glowing negative gradient vector -(phi - e_y) = e_y - phi directly toward e_triangle
    const vecT = Math.max(tVec, tBoost);
    if (vecT > 0) {
      drawArrowProg(g, phiProj.x, phiProj.y, eyProj.x + 12, eyProj.y - 8, vecT, P.gold, {
        st: 4.2,
        a: intro,
        glow: 16,
        main: false,
      });
      const mx = (phiProj.x + eyProj.x) * 0.5 - 56;
      const my = (phiProj.y + eyProj.y) * 0.5 - 46;
      g.tex(`\\textcolor{${P.gold}}{e_y - \\phi}`, mx, my, 27, 'formula', {a: vecT * intro, glow: 10});
    }
  }
};

// ---------------------------------------------------------------------------
// Scene 56 · Chain Rule to Parameter Gradient theta_i & Batch Update Vector
// ---------------------------------------------------------------------------
const s56: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  const tChain = on(b, 'chainStart', 44);
  const tLin = on(b, 'linearGrad', 42);
  const tFocus = on(b, 'focus', 48);
  const tBatch = on(b, 'batchSum', 48);
  const tGd = on(b, 'gdReady', 44);

  // Top Computation Graph: theta_i -> t_i -> l_ce (forward top, backward bottom arcs!)
  const nodeYs = 190;
  const nodeXs = [410, 960, 1510];
  const nodeCols = [P.gold, P.lightCyan, P.coral];
  const nodeSpecs = [
    {latex: `\\textcolor{${P.gold}}{\\theta_i}`},
    {latex: `\\textcolor{${P.lightCyan}}{t_i}`},
    {latex: `\\textcolor{${P.coral}}{\\ell_{\\text{ce}}}`},
  ];

  for (let i = 0; i < 3; i++) {
    drawRing(g, nodeXs[i], nodeYs, 40, nodeCols[i], {st: 3.0, a: intro * 0.94, glow: 12, main: true});
    g.tex(nodeSpecs[i].latex, nodeXs[i], nodeYs, 34, 'formula', {a: intro, glow: 6});
  }

  // Forward edges
  drawArrowProg(g, nodeXs[0] + 48, nodeYs, nodeXs[1] - 48, nodeYs, intro, P.gloss, {st: 2.6, a: intro * 0.85, glow: 4, main: true});
  drawArrowProg(g, nodeXs[1] + 48, nodeYs, nodeXs[2] - 48, nodeYs, intro, P.gloss, {st: 2.6, a: intro * 0.85, glow: 4, main: true});

  g.tex(`t_i = \\textcolor{${P.gold}}{\\theta_i}^T \\textcolor{${P.cyan}}{x}`, (nodeXs[0] + nodeXs[1]) * 0.5, nodeYs - 44, 28, 'formula', {
    a: Math.max(intro * 0.65, tLin),
    glow: tLin > 0.2 ? 8 : 0,
  });
  g.tex(`\\text{Softmax} + \\text{NLL}`, (nodeXs[1] + nodeXs[2]) * 0.5, nodeYs - 44, 25, 'formula', {
    color: P.gloss,
    a: intro * 0.88,
  });

  // Backward chain-rule arcs underneath
  if (tChain > 0) {
    g.bezier(
      [nodeXs[2] - 28, nodeYs + 34],
      [1330, nodeYs + 115],
      [1140, nodeYs + 115],
      [nodeXs[1] + 28, nodeYs + 34],
      P.green,
      {st: 3.2, a: tChain * intro, t: tChain, arrow: true, glow: 12, main: true},
    );
    g.tex(`\\textcolor{${P.green}}{\\phi_i} - \\textcolor{${P.cyan}}{\\mathbf{1}\\{y=i\\}}`, 1235, nodeYs + 124, 27, 'formula', {
      a: tChain * intro,
      glow: 8,
    });
  }
  if (tLin > 0) {
    g.bezier(
      [nodeXs[1] - 28, nodeYs + 34],
      [780, nodeYs + 115],
      [590, nodeYs + 115],
      [nodeXs[0] + 28, nodeYs + 34],
      P.cyan,
      {st: 3.2, a: tLin * intro, t: tLin, arrow: true, glow: 12, main: true},
    );
    g.tex(`\\frac{\\partial t_i}{\\partial \\theta_i} = \\textcolor{${P.cyan}}{x}`, 685, nodeYs + 124, 28, 'formula', {
      a: tLin * intro,
      glow: 8,
    });
  }

  // Center-Stage Unified Chain Rule Derivation
  if (tFocus > 0) {
    g.tex(`\\frac{\\partial \\ell_{\\text{ce}}}{\\partial \\textcolor{${P.gold}}{\\theta_i}} = \\frac{\\partial \\ell_{\\text{ce}}}{\\partial t_i} \\cdot \\frac{\\partial t_i}{\\partial \\textcolor{${P.gold}}{\\theta_i}} = \\left(\\textcolor{${P.green}}{\\phi_i} - \\textcolor{${P.cyan}}{\\mathbf{1}\\{y=i\\}}\\right)\\textcolor{${P.cyan}}{x}`, 960, 465, 44, 'formula', {a: intro, write: tFocus, glow: 10});
  }

  // Lower-Left Batch Gradient over m samples (Eq. 2.19)
  if (tBatch > 0) {
    g.tex(`\\nabla_{\\textcolor{${P.gold}}{\\theta_i}}\\ell(\\theta) = \\sum_{j=1}^{m}\\left(\\textcolor{${P.green}}{\\phi_i^{(j)}} - \\textcolor{${P.cyan}}{\\mathbf{1}\\{y^{(j)}=i\\}}\\right)\\textcolor{${P.cyan}}{x^{(j)}}`, 710, 642, 38, 'formula', {a: intro, write: tBatch, glow: 10});
    bilingualAnchor(g, 'Batch Gradient (Eq. 2.19)', '全样本参数梯度', 710, 745, tBatch * intro, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // Lower-Right Geometric Parameter Step Vector Triangle (wide-angle, zero overlapping labels)
  const vx = 1445;
  const vy = 724;
  const stepA = Math.max(tFocus * 0.45, tGd) * intro;
  if (stepA > 0) {
    g.dot(vx, vy, 5.5, P.white, stepA);
    // Original theta_i (shallow upward-right vector)
    drawArrowProg(g, vx, vy, vx + 168, vy - 50, 1, P.gold, {st: 3.0, a: stepA * 0.85, glow: 6, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\theta_i}`, vx + 115, vy - 4, 26, 'formula', {a: stepA * 0.92});
    // Step delta along -alpha * grad (steep upward-right vector)
    drawArrowProg(g, vx + 168, vy - 50, vx + 235, vy - 182, Math.max(0.3, tGd), P.cyan, {
      st: 3.2,
      a: stepA,
      glow: 10,
      main: true,
    });
    g.tex(`-\\alpha\\nabla_{\\theta_i}\\ell`, vx + 266, vy - 115, 23, 'formula', {color: P.cyan, a: stepA});
    // Updated theta'_i (diagonal resultant)
    drawArrowProg(g, vx, vy, vx + 235, vy - 182, Math.max(0.3, tGd), P.green, {
      st: 3.4,
      a: stepA,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\theta'_i}`, vx + 95, vy - 122, 27, 'formula', {a: stepA});

    if (tGd > 0) {
      bilingualAnchor(g, 'Ready for GD / SGD', '梯度下降就绪', 1585, 792, tGd * intro, {
        size: 21,
        enColor: P.green,
        zhColor: P.gloss,
      });
    }
  }
};

// ---------------------------------------------------------------------------
// Scene 57 · FLAGSHIP 50/50 Coupled Stage:
// Left: 2D Luminous Voronoi Decision Regions rotating across Iter 0 -> 100
// Right Top: 3D Probability Simplex Delta^2 with glowing probability trajectory
// Right Bottom: Synchronized Cross-Entropy Loss Curve dropping smoothly
// ---------------------------------------------------------------------------
const s57: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});

  const tStage = on(b, 'stageIn', 38) * intro;
  const tSample = on(b, 'sampleTri', 38);
  const tPullPush = on(b, 'pullPush', 44);
  // Smooth continuous optimization sweep from Iter 0 -> 100 across frames 880..1690
  const gdProg = onAt(b, 880, 810);
  const st = sampleGdState(gdProg);

  // ---- LEFT HALF: 2D Feature Space (x1, x2) with Exact Voronoi Decision Regions ----
  const axL = createAxes2D({
    x0: 115,
    y0: 780,
    x1: 875,
    y1: 145,
    xRange: [-2.2, 2.2],
    yRange: [-2.0, 2.0],
  });

  // 1. Three luminous translucent Voronoi decision polygons clipped to axL box
  const regionAlphas = [0.22, 0.22, 0.22];
  for (let c = 0; c < 3; c++) {
    const cls = c as ClassIdx;
    const polyData = softmaxVoronoiRegion(st.theta, cls, -2.2, 2.2, -2.0, 2.0);
    if (polyData.length >= 3) {
      const screenPts: Point[] = polyData.map(([x, y]) => [axL.px(x), axL.py(y)]);
      g.poly(screenPts, {
        fill: CLASS_COLORS[cls],
        line: CLASS_COLORS[cls],
        st: 1.2,
        a: tStage,
        fillAlpha: regionAlphas[c],
        main: true,
      });
    }
  }

  // 2. Crisp glowing decision boundary rays separating the 3 Voronoi regions
  const tp = softmaxTriplePoint(st.theta);
  if (tp) {
    const tpx = axL.px(tp[0]);
    const tpy = axL.py(tp[1]);
    // Draw each pairwise boundary clipped inside the box using polygon shared edges
    for (let c = 0; c < 3; c++) {
      const polyData = softmaxVoronoiRegion(st.theta, c as ClassIdx, -2.2, 2.2, -2.0, 2.0);
      for (let i = 0; i < polyData.length; i++) {
        const aPt = polyData[i];
        const bPt = polyData[(i + 1) % polyData.length];
        // Interior boundary edges are those NOT lying purely on the outer bounding box frame
        const onOuter =
          (Math.abs(aPt[0] + 2.2) < 1e-3 && Math.abs(bPt[0] + 2.2) < 1e-3) ||
          (Math.abs(aPt[0] - 2.2) < 1e-3 && Math.abs(bPt[0] - 2.2) < 1e-3) ||
          (Math.abs(aPt[1] + 2.0) < 1e-3 && Math.abs(bPt[1] + 2.0) < 1e-3) ||
          (Math.abs(aPt[1] - 2.0) < 1e-3 && Math.abs(bPt[1] - 2.0) < 1e-3);
        if (!onOuter) {
          g.line(
            [axL.px(aPt[0]), axL.py(aPt[1]), axL.px(bPt[0]), axL.py(bPt[1])],
            P.white,
            2.6,
            tStage * 0.92,
            false,
            true,
            false,
            10,
          );
        }
      }
    }
    if (tp[0] > -2.1 && tp[0] < 2.1 && tp[1] > -1.9 && tp[1] < 1.9) {
      drawGlowDot(g, tpx, tpy, 5.5, P.gold, {a: tStage, glow: 12});
    }
  }

  // Crisp subtle outer coordinate frame & axes lines at origin
  g.rect([axL.x0, axL.y1, axL.x1 - axL.x0, axL.y0 - axL.y1], P.axis, 1.6, tStage * 0.72, true);
  g.line([axL.px(0), axL.y1, axL.px(0), axL.y0], P.axis, 1.2, tStage * 0.42, false, false, true);
  g.line([axL.x0, axL.py(0), axL.x1, axL.py(0)], P.axis, 1.2, tStage * 0.42, false, false, true);
  g.tex(`x_1`, axL.x1 - 14, axL.py(0) + 24, 24, 'formula', {color: P.gloss, a: tStage * 0.9});
  g.tex(`x_2`, axL.px(0) + 22, axL.y1 + 22, 24, 'formula', {color: P.gloss, a: tStage * 0.9});

  // 3. Data samples (Triangle, Square, Circle)
  let featPx = 0;
  let featPy = 0;
  for (const s of SOFTMAX_SAMPLES) {
    const sx = axL.px(s.x1);
    const sy = axL.py(s.x2);
    if (s.featured) {
      featPx = sx;
      featPy = sy;
    }
    drawClassGlyph(g, s.cls, sx, sy, s.featured ? 12 : 9.5, {
      a: tStage,
      glow: s.featured ? 16 : 8,
      fillAlpha: 0.88,
      st: s.featured ? 2.8 : 2.0,
    });
  }

  // Featured training sample x golden ring + pull/push parameter vectors during early beat
  const forceFade = tPullPush * (1 - ease((gdProg - 0.12) / 0.25));
  if (tSample > 0) {
    drawRing(g, featPx, featPy, 22, P.gold, {st: 2.8, a: tSample * tStage * 0.92, glow: 12});
    g.tex(`\\textcolor{${P.gold}}{x}`, featPx - 30, featPy - 24, 26, 'formula', {a: tSample * tStage, glow: 8});
  }
  if (forceFade > 0.01) {
    const ox = axL.px(0);
    const oy = axL.py(0);
    // Pull theta_triangle toward x
    drawArrowProg(g, ox, oy, featPx + 18, featPy + 18, forceFade, P.cyan, {st: 3.4, a: forceFade, glow: 14});
    g.tex(`\\theta_\\triangle \\to x`, (ox + featPx) * 0.5 - 38, (oy + featPy) * 0.5 - 30, 23, 'formula', {
      color: P.cyan,
      a: forceFade,
      glow: 6,
    });
    // Push theta_square & theta_circle away from x
    drawArrowProg(g, ox, oy, ox + 135, oy + 78, forceFade, P.purple, {st: 3.0, a: forceFade, glow: 10});
    drawArrowProg(g, ox, oy, ox + 42, oy + 148, forceFade, P.green, {st: 3.0, a: forceFade, glow: 10});
    g.tex(`\\theta_\\square, \\theta_\\circ \\;\\text{push}`, ox + 128, oy + 124, 22, 'formula', {
      color: P.coral,
      a: forceFade,
    });
  }

  // Left top readout: Iter counter & bilingual anchor
  const iterNum = Math.round(st.iter);
  g.text(`Iter ${iterNum}`, axL.x0 + 14, 92, 28, 'number', {color: P.gold, a: tStage, align: 'left', weight: 700});
  bilingualAnchor(g, 'Voronoi Decision Regions', '发光决策区域', 610, 92, tStage, {
    size: 23,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });

  // ---- RIGHT UPPER: Flagship 3D Probability Simplex Delta^2 with Live Trajectory ----
  const cam = makeCam3D({
    yaw: 2.34 + 0.12 * Math.sin(b.frame * 0.0038),
    pitch: 0.44,
    dist: 4.18,
    cx: 1410,
    cy: 368,
    scale: 1090,
    target: [0.33, 0.33, 0.33],
  });

  drawProbabilitySimplex3D(g, cam, {
    a: tStage,
    voronoiAlpha: 0.28,
    gridAlpha: 0.28,
    highlightVertex: gdProg > 0.35 ? 0 : -1,
    vertexLabelSize: 25,
    main: true,
  });

  // Glowing 3D probability trajectory curve across the simplex face up to current GD step
  const trajPts: Vec3[] = [];
  const maxIdx = Math.max(1, Math.floor(gdProg * (GD_HISTORY.length - 1)));
  for (let i = 0; i <= maxIdx; i++) {
    const pp = GD_HISTORY[i].probeProbs;
    trajPts.push(simplexPoint(pp[0], pp[1], pp[2]));
  }
  trajPts.push(simplexPoint(st.probeProbs[0], st.probeProbs[1], st.probeProbs[2]));
  if (trajPts.length >= 2) {
    drawCurve3D(g, cam, trajPts, P.gold, {st: 3.6, a: tStage * 0.96, glow: 14, main: false});
  }

  // Live glowing test-sample dot on Delta^2
  const curSimplexProj = cam.project(simplexPoint(st.probeProbs[0], st.probeProbs[1], st.probeProbs[2]));
  if (curSimplexProj.visible) {
    drawGlowDot(g, curSimplexProj.x, curSimplexProj.y, 10.5, P.gold, {a: tStage, glow: 18});
    g.text(
      `(${st.probeProbs[0].toFixed(2)}, ${st.probeProbs[1].toFixed(2)}, ${st.probeProbs[2].toFixed(2)})`,
      1410,
      550,
      22,
      'number',
      {color: P.gold, a: tStage * 0.95},
    );
  }
  bilingualAnchor(g, '3D Probability Simplex', '三维概率单纯形', 1410, 74, tStage, {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // ---- RIGHT LOWER: Synchronized Cross-Entropy Loss Curve ----
  const axLoss = createAxes2D({
    x0: 1055,
    y0: 780,
    x1: 1795,
    y1: 605,
    xRange: [0, 100],
    yRange: [0, 1.65],
  });

  drawAxes2D(g, axLoss, {
    a: tStage * 0.9,
    xTicks: [0, 25, 50, 75, 100],
    yTicks: [0, 0.8, 1.6],
    xFmt: v => String(v),
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    main: true,
  });

  // Plot loss history up to gdProg smoothly
  const lossPts: Point[] = [];
  for (let i = 0; i <= maxIdx; i++) {
    lossPts.push([axLoss.px(GD_HISTORY[i].iter), axLoss.py(GD_HISTORY[i].loss)]);
  }
  lossPts.push([axLoss.px(st.iter), axLoss.py(st.loss)]);
  if (lossPts.length >= 2) {
    // Subtle area fill
    const fillPts: Point[] = [[axLoss.px(0), axLoss.y0], ...lossPts, [axLoss.px(st.iter), axLoss.y0]];
    g.poly(fillPts, {fill: P.coral, fillAlpha: 0.16, a: tStage, main: false});
    g.path(lossPts, P.coral, 3.6, tStage, true, false, 10);
  }
  const lx = axLoss.px(st.iter);
  const ly = axLoss.py(st.loss);
  drawGlowDot(g, lx, ly, 7.5, P.gold, {a: tStage, glow: 14});
  g.text(`loss = ${st.loss.toFixed(2)}`, Math.min(axLoss.x1 - 80, lx + 82), Math.max(axLoss.y1 + 20, ly - 18), 22, 'number', {
    color: P.coral,
    a: tStage,
  });
  bilingualAnchor(g, 'Cross-Entropy Drops', '交叉熵落底', 1425, 836, tStage, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });
};

// ---------------------------------------------------------------------------
// Scene 58 · Four Update Rules, One Mathematical Soul (Golden Echo)
// ---------------------------------------------------------------------------
const s58: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.6});

  const tRows = [
    on(b, 'rowPerceptron', 36),
    on(b, 'rowOls', 36),
    on(b, 'rowLogistic', 36),
    on(b, 'rowSoftmax', 40),
  ];
  const tFocus = on(b, 'focus', 48);
  const tCore = on(b, 'coreSoul', 48);
  const tSolve = on(b, 'mysterySolved', 42);

  // Subtle horizontal golden pulse band framed precisely around the shared (Target - Pred) * x core
  const hlA = tFocus * intro;
  if (hlA > 0) {
    g.rect([915, 126, 352, 514], P.gold, 2.2, hlA * 0.72, true, true, 14);
  }

  const rowYs = [182, 316, 450, 584];
  const rowMeta: readonly {
    readonly en: string;
    readonly zh: string;
    readonly col: string;
    readonly plain: {readonly latex: string};
    readonly gold: {readonly latex: string};
  }[] = [
    {
      en: 'Perceptron',
      zh: '感知机',
      col: P.orange,
      plain: {latex: `\\theta \\leftarrow \\theta + \\alpha\\,\\big(y - \\mathbf{1}\\{\\theta^T x \\ge 0\\}\\big)\\,x`},
      gold: {latex: `\\theta \\leftarrow \\theta + \\alpha\\,\\textcolor{${P.gold}}{\\big(y - \\mathbf{1}\\{\\theta^T x \\ge 0\\}\\big)\\,x}`},
    },
    {
      en: 'Gaussian · OLS',
      zh: '最小二乘',
      col: P.cyan,
      plain: {latex: `\\theta \\leftarrow \\theta + \\alpha\\,\\big(y - \\theta^T x\\big)\\,x`},
      gold: {latex: `\\theta \\leftarrow \\theta + \\alpha\\,\\textcolor{${P.gold}}{\\big(y - \\theta^T x\\big)\\,x}`},
    },
    {
      en: 'Bernoulli · Logistic',
      zh: '逻辑回归',
      col: P.purple,
      plain: {latex: `\\theta \\leftarrow \\theta + \\alpha\\,\\big(y - \\sigma(\\theta^T x)\\big)\\,x`},
      gold: {latex: `\\theta \\leftarrow \\theta + \\alpha\\,\\textcolor{${P.gold}}{\\big(y - \\sigma(\\theta^T x)\\big)\\,x}`},
    },
    {
      en: 'Multinomial · Softmax',
      zh: '多项回归',
      col: P.green,
      plain: {latex: `\\theta_i \\leftarrow \\theta_i + \\alpha\\,\\big(\\mathbf{1}\\{y=i\\} - \\phi_i\\big)\\,x`},
      gold: {latex: `\\theta_i \\leftarrow \\theta_i + \\alpha\\,\\textcolor{${P.gold}}{\\big(\\mathbf{1}\\{y=i\\} - \\phi_i\\big)\\,x}`},
    },
  ];

  // Smooth dual-layer opacity crossfade from white -> gold on the shared core (Hard Ban #6)
  const [plainA, goldA] = crossfade(tFocus);

  for (let i = 0; i < 4; i++) {
    const rA = Math.max(intro * 0.25, tRows[i]) * intro;
    const ry = rowYs[i];
    const m = rowMeta[i];

    // Left glowing distribution micro-emblem + crisp anchor
    const ex = 195;
    if (i === 0) {
      // Step function glyph
      g.path(
        [
          [ex - 36, ry + 18],
          [ex, ry + 18],
          [ex, ry - 18],
          [ex + 36, ry - 18],
        ],
        m.col,
        3.2,
        rA,
        true,
        false,
        10,
      );
    } else if (i === 1) {
      // Gaussian bell glyph
      const pts: Point[] = [];
      for (let k = 0; k <= 28; k++) {
        const u = mix(-2.2, 2.2, k / 28);
        pts.push([ex + u * 18, ry + 18 - 38 * Math.exp(-0.75 * u * u)]);
      }
      g.path(pts, m.col, 3.2, rA, true, false, 10);
    } else if (i === 2) {
      // Bernoulli dual bars
      g.gradRect([ex - 26, ry - 6, 20, 26], P.purple, P.magenta, {dir: 'y', line: P.white, st: 1.2, a: rA, glow: 8, main: true});
      g.gradRect([ex + 6, ry - 22, 20, 42], P.purple, P.magenta, {dir: 'y', line: P.white, st: 1.2, a: rA, glow: 8, main: true});
    } else {
      // Multinomial 3 bars
      g.gradRect([ex - 32, ry - 14, 16, 34], P.cyan, P.blue, {dir: 'y', line: P.white, st: 1.0, a: rA, glow: 6, main: true});
      g.gradRect([ex - 8, ry - 24, 16, 44], P.purple, P.magenta, {dir: 'y', line: P.white, st: 1.0, a: rA, glow: 6, main: true});
      g.gradRect([ex + 16, ry - 6, 16, 26], P.green, P.lightCyan, {dir: 'y', line: P.white, st: 1.0, a: rA, glow: 6, main: true});
    }

    // Distribution label
    g.text(m.en, 275, ry - 12, 24, 'anchor', {color: m.col, a: rA, align: 'left', weight: 700});
    g.text(m.zh, 275, ry + 18, 22, 'gloss', {color: P.gloss, a: rA * 0.9, align: 'left'});

    // Subtle hairline separator between rows (tablet engraving, zero boxes)
    if (i < 3) {
      g.line([145, ry + 67, 1775, ry + 67], P.axis, 1.1, intro * 0.28, false, true);
    }

    // Aligned unified g.tex update equation (smooth crossfade to gold core! Row 4 nudged -22px so all 4 '(' align)
    const eqX = i === 3 ? 733 : 755;
    if (plainA > 0.005) {
      g.tex(m.plain.latex, eqX, ry, 36, 'formula', {a: rA * plainA, align: 'left'});
    }
    if (goldA > 0.005) {
      g.tex(m.gold.latex, eqX, ry, 36, 'formula', {a: rA * goldA, align: 'left', glow: 8 + 4 * tSolve});
    }
  }

  // Bottom Grand Synthesis Equation: Delta theta proportional to (y - h_theta(x)) x
  if (tCore > 0) {
    g.line([360, 692, 1560, 692], P.gold, 2.0, tCore * intro * 0.65, false, true, false, 10);
    g.tex(`\\Delta \\theta \\;\\propto\\; \\textcolor{${P.gold}}{\\big(y - h_\\theta(x)\\big)\\,x}`, 960, 756, 46, 'formula', {a: intro, write: tCore, glow: 14 + 6 * tSolve});
    bilingualAnchor(g, 'Four Rules, One Core', '四式同构 · 误差乘特征', 960, 828, tCore * intro, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
};

// ---------------------------------------------------------------------------
// Scene 59 · Unified GLM Atlas: 3D Exponential Family Prism & 4 Spectral Rays
// ---------------------------------------------------------------------------
const s59: Draw = (g, b) => {
  const intro = b.intro(0.45);
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});

  const tPrism = on(b, 'prismIn', 46) * intro;
  const tRays = [
    on(b, 'rayGaussian', 42),
    on(b, 'rayBernoulli', 42),
    on(b, 'focus', 42),
    on(b, 'rayMultinomial', 42),
  ];
  const tResp = on(b, 'canonicalResp', 48);
  const tConvex = on(b, 'convexShield', 44);

  // ---- Center-Left 3D Rotating Exponential Family Optical Prism (cinema3d.ts) ----
  const spin = 0.42 + b.frame * 0.0022;
  const prismCam = makeCam3D({
    yaw: -0.52,
    pitch: 0.34,
    dist: 5.3,
    cx: 625,
    cy: 392,
    scale: 880,
    target: [0, 0, 0],
  });

  const R = 0.88;
  const H = 1.02;
  const ringPts = (z: number): Vec3[] =>
    [0, 1, 2].map(k => {
      const th = spin + (k * Math.PI * 2) / 3;
      return [R * Math.cos(th), R * Math.sin(th), z];
    });
  const bot = ringPts(-H);
  const top = ringPts(H);

  // Depth-sorted translucent prism faces
  type Face = {pts: Point[]; depth: number; fill: string; fill2?: string; fillAlpha: number};
  const faces: Face[] = [];
  const pushFace = (verts: Vec3[], fill: string, fill2: string | undefined, fillAlpha: number) => {
    const projs = verts.map(v => prismCam.project(v));
    if (projs.some(p => !p.visible)) return;
    const depth = projs.reduce((acc, p) => acc + p.depth, 0) / projs.length;
    faces.push({
      pts: projs.map(p => [p.x, p.y]),
      depth,
      fill,
      fill2,
      fillAlpha,
    });
  };
  pushFace([bot[0], bot[1], top[1], top[0]], P.cyan, P.purple, 0.24);
  pushFace([bot[1], bot[2], top[2], top[1]], P.purple, P.blue, 0.24);
  pushFace([bot[2], bot[0], top[0], top[2]], P.blue, P.cyan, 0.24);
  pushFace([top[0], top[1], top[2]], P.lightCyan, P.gold, 0.3);
  pushFace([bot[0], bot[1], bot[2]], P.blue, undefined, 0.18);
  faces.sort((aFace, bFace) => bFace.depth - aFace.depth);

  for (const fc of faces) {
    g.poly(fc.pts, {
      fill: fc.fill,
      fill2: fc.fill2,
      line: P.lightCyan,
      st: 2.0,
      a: tPrism * 0.94,
      fillAlpha: fc.fillAlpha,
      glow: 8,
      main: true,
    });
  }

  // Label cleanly below prism (zero overlap with bottom tip)
  bilingualAnchor(g, 'Exponential Family', '指数族棱镜', 625, 668, tPrism, {
    size: 22,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });

  // ---- Left Golden Linear Engine Input Beam: eta = theta^T x ----
  const inStartX = 115;
  const inEndX = 515;
  const inY = 392;
  drawArrowProg(g, inStartX, inY, inEndX, inY, tPrism, P.gold, {st: 5.0, a: tPrism, glow: 16, main: true});
  drawGlowDot(g, inEndX + 18, inY, 12, P.gold, {a: tPrism, glow: 22});
  g.tex(`\\textcolor{${P.gold}}{\\eta} = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 300, inY - 52, 38, 'formula', {
    a: tPrism,
    glow: 10,
  });
  bilingualAnchor(g, 'Linear Engine', '线性自然参数', 300, inY + 46, tPrism, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // ---- Right 4 Spectral Fan-Out Beams to the 4 GLM Families ----
  const rayTargets = [
    {
      y: 160,
      col: P.cyan,
      dist: 'Gaussian',
      model: 'OLS · 最小二乘',
      latex: `y \\in \\mathbb{R},\\quad g(\\eta) = \\textcolor{${P.cyan}}{\\eta}`,
    },
    {
      y: 325,
      col: P.purple,
      dist: 'Bernoulli',
      model: 'Logistic · 逻辑回归',
      latex: `y \\in \\{0,1\\},\\quad g(\\eta) = \\textcolor{${P.purple}}{\\sigma(\\eta)}`,
    },
    {
      y: 490,
      col: P.gold,
      dist: 'Poisson',
      model: 'Count GLM · 泊松回归',
      latex: `y \\in \\mathbb{N}_0,\\quad g(\\eta) = \\textcolor{${P.gold}}{e^\\eta}`,
    },
    {
      y: 655,
      col: P.green,
      dist: 'Multinomial',
      model: 'Softmax · 多分类',
      latex: `y \\in \\{1,\\dots,k\\},\\quad g(\\eta)_i = \\textcolor{${P.green}}{\\phi_i}`,
    },
  ];

  for (let i = 0; i < 4; i++) {
    const r = rayTargets[i];
    const rA = Math.max(tPrism * 0.2, tRays[i]) * intro;
    const beamT = Math.max(0.25, tRays[i]);
    g.bezier(
      [722, 392],
      [875, 392],
      [910, r.y],
      [1045, r.y],
      r.col,
      {st: 3.6, a: rA, t: beamT, arrow: true, glow: 12, main: true},
    );
    drawGlowDot(g, 1068, r.y, 7.5, r.col, {a: rA, glow: 12});
    g.text(r.dist, 1098, r.y - 22, 25, 'anchor', {color: r.col, a: rA, align: 'left', weight: 700});
    g.text(r.model, 1098, r.y + 12, 22, 'gloss', {color: P.gloss, a: rA * 0.92, align: 'left'});
    g.tex(r.latex, 1390, r.y - 4, 28, 'formula', {a: rA, align: 'left', glow: tRays[i] > 0.5 ? 6 : 0});
  }

  // ---- Bottom Unified Canonical Response & Convexity Guarantee ----
  if (tResp > 0) {
    g.line([130, 725, 1790, 725], P.axis, 1.2, tResp * intro * 0.42, false, false, true);
    g.tex(`h_\\theta(x) = \\textcolor{${P.gold}}{g(\\eta)} = \\nabla_\\eta \\textcolor{${P.purple}}{a(\\eta)}`, 565, 788, 36, 'formula', {a: intro, write: tResp, glow: 10});
  }
  if (tConvex > 0) {
    // Mini glowing convex curve emblem next to convexity guarantee
    const cx = 1130;
    const cy = 790;
    const bowlPts: Point[] = [];
    for (let k = 0; k <= 24; k++) {
      const u = mix(-1, 1, k / 24);
      bowlPts.push([cx + u * 36, cy + 16 - 30 * u * u]);
    }
    g.path(bowlPts, P.green, 3.2, tConvex * intro, true, false, 12);
    drawGlowDot(g, cx, cy + 16, 5.5, P.gold, {a: tConvex * intro, glow: 12});

    g.tex(`\\nabla^2 \\ell(\\theta) \\succeq 0`, 1320, 788, 34, 'formula', {
      color: P.green,
      a: tConvex * intro,
      glow: 8,
    });
    bilingualAnchor(g, 'Guaranteed Convexity', '凸优化保证', 1640, 788, tConvex * intro, {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }
};

// ---------------------------------------------------------------------------
// Scene 60 · Poetic Finale: Discriminative GLMs -> Bayes' Rule -> Generative Learning
// ---------------------------------------------------------------------------
const s60: Draw = (g, b) => {
  const intro = b.intro(0.5);
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.5});

  const tDisc = on(b, 'discRealm', 46) * intro;
  const tCond = on(b, 'condDist', 48);
  const tFlip = on(b, 'flipView', 52);
  const tGen = on(b, 'genGauss', 56);
  const tBayes = on(b, 'bayesArc', 48);

  // Left realm gracefully dims to quiet luminous velvet when perspective flips
  const leftFocus = mix(1.0, 0.42, tFlip);
  const leftA = tDisc * leftFocus;

  // ---- LEFT REALM: Discriminative Learning x -> p(y|x) ----
  const axDisc = createAxes2D({
    x0: 130,
    y0: 660,
    x1: 720,
    y1: 240,
    xRange: [-2.0, 2.0],
    yRange: [-1.5, 1.5],
  });

  // Subtle translucent half-plane tints separated by direct linear decision boundary
  g.poly(
    [
      [axDisc.x0, axDisc.y1],
      [axDisc.px(0.32), axDisc.y1],
      [axDisc.px(-0.38), axDisc.y0],
      [axDisc.x0, axDisc.y0],
    ],
    {fill: P.cyan, fillAlpha: 0.14, a: leftA, main: true},
  );
  g.poly(
    [
      [axDisc.px(0.32), axDisc.y1],
      [axDisc.x1, axDisc.y1],
      [axDisc.x1, axDisc.y0],
      [axDisc.px(-0.38), axDisc.y0],
    ],
    {fill: P.coral, fillAlpha: 0.14, a: leftA, main: true},
  );
  // Crisp glowing linear decision boundary
  g.line([axDisc.px(-0.38), axDisc.y0, axDisc.px(0.32), axDisc.y1], P.gold, 3.6, leftA, false, true, false, 12);
  g.rect([axDisc.x0, axDisc.y1, axDisc.x1 - axDisc.x0, axDisc.y0 - axDisc.y1], P.axis, 1.4, leftA * 0.55, true);

  // Clean discriminative data points on each side
  const discPts: readonly [number, number, 0 | 1][] = [
    [-1.45, 0.85, 0],
    [-1.12, 0.25, 0],
    [-0.78, 0.72, 0],
    [-1.32, -0.45, 0],
    [-0.92, -0.88, 0],
    [-0.55, 0.12, 0],
    [0.65, 0.82, 1],
    [1.15, 0.55, 1],
    [1.48, -0.15, 1],
    [0.85, -0.42, 1],
    [1.32, -0.85, 1],
    [0.42, -0.92, 1],
  ];
  for (const [dx, dy, cls] of discPts) {
    drawGlowDot(g, axDisc.px(dx), axDisc.py(dy), 7.5, cls === 0 ? P.cyan : P.coral, {
      a: leftA * 0.92,
      glow: 8,
    });
  }

  // Discriminative formula x -> p(y|x)
  if (tCond > 0) {
    g.tex(`\\textcolor{${P.cyan}}{x} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{p(y \\mid x)}`, 425, 166, 40, 'formula', {a: leftFocus * intro, write: tCond, glow: 10});
  }
  g.text('OLS · Logistic · GLM · Softmax', 425, 718, 22, 'anchor', {color: P.gloss, a: leftA * 0.9});
  bilingualAnchor(g, 'Discriminative Learning', '判别式学习', 425, 780, leftA, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.gloss,
  });

  // ---- RIGHT REALM: Generative Learning Preview — Twin 3D Multivariate Gaussians (cinema3d.ts) ----
  // Softly foreshadowed as a quiet dark-velvet silhouette before blooming at flipView/genGauss
  const genA = Math.max(intro * 0.18, tFlip * 0.45, tGen) * intro;
  if (genA > 0) {
    const genCam = makeCam3D({
      yaw: -0.58 + 0.10 * Math.sin(b.frame * 0.0038),
      pitch: 0.44,
      dist: 5.9,
      cx: 1445,
      cy: 404,
      scale: 785,
      target: [0, 0, 0.45],
    });

    drawGrid3D(g, genCam, {
      xRange: [-1.9, 1.9],
      yRange: [-1.5, 1.5],
      z: 0,
      stepX: 0.633,
      stepY: 0.75,
      color: P.blue,
      borderColor: P.purple,
      a: genA * 0.24,
      borderAlpha: genA * 0.58,
      main: true,
    });

    // Twin intersecting 3D Gaussian density peaks p(x|y=0) & p(x|y=1)
    drawSurfaces3D(g, genCam, [
      {
        fn: gaussPeakA,
        uRange: [-1.85, 0.45],
        vRange: [-1.4, 1.4],
        opts: {
          nu: 18,
          nv: 18,
          color: P.cyan,
          color2: P.green,
          wireColor: P.lightCyan,
          wireSt: 0.75,
          a: genA * 0.74,
          shadeStrength: 0.45,
          main: true,
        },
      },
      {
        fn: gaussPeakB,
        uRange: [-0.45, 1.85],
        vRange: [-1.4, 1.4],
        opts: {
          nu: 18,
          nv: 18,
          color: P.purple,
          color2: P.coral,
          wireColor: P.pink,
          wireSt: 0.75,
          a: genA * 0.74,
          shadeStrength: 0.45,
          main: true,
        },
      },
    ]);

    g.tex(`\\textcolor{${P.purple}}{p(x \\mid y)},\\quad \\textcolor{${P.gold}}{p(y)}`, 1445, 166, 40, 'formula', {a: genA, glow: 10});

    // Compact prior p(y) balance bars underneath 3D Gaussians
    const priorY = 716;
    g.gradRect([1295, priorY - 12, 130, 22], P.cyan, P.green, {dir: 'x', line: P.white, st: 1.2, a: genA * 0.9, glow: 6, main: true});
    g.gradRect([1435, priorY - 12, 130, 22], P.purple, P.coral, {dir: 'x', line: P.white, st: 1.2, a: genA * 0.9, glow: 6, main: true});
    g.tex(`p(y=0)`, 1215, priorY, 22, 'formula', {color: P.cyan, a: genA * 0.92});
    g.tex(`p(y=1)`, 1645, priorY, 22, 'formula', {color: P.purple, a: genA * 0.92});

    bilingualAnchor(g, 'Generative Learning', '生成式学习', 1445, 780, genA, {
      size: 24,
      enColor: P.purple,
      zhColor: P.gloss,
    });
  }

  // ---- CENTER BRIDGE: Luminous Golden Bayes' Rule Inversion Arc ----
  if (tBayes > 0) {
    // Graceful golden inversion arc curving from Generative (right) back to Discriminative (left)
    g.bezier(
      [1135, 340],
      [1040, 265],
      [880, 265],
      [785, 340],
      P.gold,
      {st: 3.8, a: tBayes * intro, t: tBayes, arrow: true, glow: 16, main: true},
    );
    g.tex(`p(y \\mid x) = \\frac{\\textcolor{${P.purple}}{p(x \\mid y)}\\,\\textcolor{${P.gold}}{p(y)}}{p(x)}`, 960, 430, 30, 'formula', {a: intro, write: tBayes, glow: 10});
    bilingualAnchor(g, "Bayes' Rule", '贝叶斯反推', 960, 505, tBayes * intro, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
};

// ---------------------------------------------------------------------------
// Act 6 Registry
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l04_51_true_vs_predicted_distribution: s51,
  l04_52_cross_entropy_definition: s52,
  l04_53_one_hot_collapse_to_nll: s53,
  l04_54_dataset_nll_objective: s54,
  l04_55_clean_logit_gradient: s55,
  l04_56_chain_rule_theta_gradient: s56,
  l04_57_softmax_gd_in_action: s57,
  l04_58_universal_update_echo: s58,
  l04_59_unified_glm_atlas: s59,
  l04_60_discriminative_to_generative_bridge: s60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
