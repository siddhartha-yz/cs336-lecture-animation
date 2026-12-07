// CS229-L06 Act 5 (Scenes 41–50): Lagrange Duality, Min-Max Saddle & Slater Strong Duality.
// Refined 3B1B Cinema v3 standard: pure #000000 velvet (warm #F2F1EC paper only in Scene 49),
// 100% PALETTE compliant, unified g.tex with color linkage, zero g.glass(), zero hard cuts.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  SAFE,
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {texBounds} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  S41,
  S42_FEASIBLE,
  S44_BOUNDARY_W,
  S47_ALPHA_STAR,
  S47_DUAL_STAR,
  S47_SAMPLE_W,
  S48_A_RANGE,
  S48_W_RANGE,
  S50_NEG_PTS,
  S50_POS_PTS,
  s44ConstraintG,
  s44Objective,
  s47AffineLine,
  s47ThetaD,
  s48CurveAlpha,
  s48CurveW,
  s48SaddleZ,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared micro-primitives for Act 5
// ---------------------------------------------------------------------------

/** Hollow vector frame tightly measured around a LaTeX expression (never MathJax \boxed{}). */
function texFrame(
  g: Stage,
  latex: string,
  x: number,
  y: number,
  size: number,
  align: 'left' | 'center' | 'right',
  color: string,
  a: number,
  {
    padX = 24,
    padY = 16,
    st = 2.0,
    dashed = false,
    glow = 8,
    main = true,
  }: {
    padX?: number;
    padY?: number;
    st?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): readonly [number, number, number, number] {
  const [x0, y0, x1, y1] = texBounds(latex, x, y, size, align);
  const bx = Math.max(SAFE.left, x0 - padX);
  const by = Math.max(SAFE.top, y0 - padY);
  const bw = Math.min(SAFE.right - bx, x1 - x0 + padX * 2);
  const bh = Math.min(SAFE.bottom - by, y1 - y0 + padY * 2);
  if (a > 0) {
    g.rect([bx, by, bw, bh], color, st, a, main, dashed, glow);
  }
  return [bx, by, bw, bh];
}

/** Crisp vector checkmark inside a glowing verification ring. */
function drawCheckNode(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  tCheck: number,
  aBase: number,
): void {
  const [dimA, litA] = crossfade(tCheck);
  if (dimA * aBase > 0.01) {
    drawRing(g, cx, cy, r, P.axis, {st: 2.2, a: dimA * aBase * 0.75, glow: 0, main: true});
  }
  if (litA * aBase > 0.01) {
    drawRing(g, cx, cy, r, P.green, {st: 3.0, a: litA * aBase, glow: 12, main: true});
    const p0: Point = [cx - r * 0.42, cy + r * 0.02];
    const p1: Point = [cx - r * 0.08, cy + r * 0.36];
    const p2: Point = [cx + r * 0.48, cy - r * 0.34];
    const u1 = clamp(tCheck * 2);
    const u2 = clamp(tCheck * 2 - 1);
    const pts: Point[] = [p0];
    if (u1 > 0.01) {
      pts.push([mix(p0[0], p1[0], u1), mix(p0[1], p1[1], u1)]);
    }
    if (u2 > 0.01) {
      pts.push([mix(p1[0], p2[0], u2), mix(p1[1], p2[1], u2)]);
    }
    if (pts.length >= 2) {
      g.path(pts, P.green, 3.6, litA * aBase, true, false, 10);
    }
  }
}

/** Draw an animated partial path along a precomputed point array (pure float, zero snap). */
function drawPartialPath(
  g: Stage,
  pts: readonly Point[],
  t: number,
  color: string,
  st: number,
  a: number,
  {main = true, dashed = false, glow = 0}: {main?: boolean; dashed?: boolean; glow?: number} = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.005 || pts.length < 2) return;
  const maxIdx = u * (pts.length - 1);
  const lastFull = Math.floor(maxIdx);
  const frac = maxIdx - lastFull;
  const out: Point[] = [];
  for (let i = 0; i <= lastFull && i < pts.length; i++) {
    out.push(pts[i]);
  }
  if (lastFull + 1 < pts.length && frac > 0.001) {
    const pA = pts[lastFull];
    const pB = pts[lastFull + 1];
    out.push([mix(pA[0], pB[0], frac), mix(pA[1], pB[1], frac)]);
  }
  if (out.length >= 2) {
    g.path(out, color, st, a, main, dashed, glow);
  }
}

// ---------------------------------------------------------------------------
// Scene 41: Equality-Constrained Lagrange Multipliers
// ---------------------------------------------------------------------------
function draw41EqualityLagrange(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const tMin = on(b, 'minObj', 48);
  const tCurve = on(b, 'eqCurve', 54);
  const tLag = on(b, 'lagrange', 54);
  const tPart = on(b, 'partial', 48);
  const tTan = on(b, 'tangent', 48);

  // Left 2D contour plane: x in [100..880], y in [120..760]
  const ax = createAxes2D({
    x0: 120,
    y0: 745,
    x1: 865,
    y1: 125,
    xRange: [-2.8, 2.8],
    yRange: [-2.1, 2.1],
  });

  // Subtle coordinate axes through origin (0,0)
  const ox = ax.px(0);
  const oy = ax.py(0);
  g.line([ax.x0, oy, ax.x1, oy], P.axis, 1.6, intro * 0.55, true, true);
  g.line([ox, ax.y0, ox, ax.y1], P.axis, 1.6, intro * 0.55, true, true);
  g.tex('w_1', ax.x1 - 6, oy + 28, 26, 'formula', {color: P.gloss, a: intro * 0.85, align: 'right'});
  g.tex('w_2', ox + 26, ax.y1 + 12, 26, 'formula', {color: P.gloss, a: intro * 0.85, align: 'left'});

  // Concentric objective ellipses f(w) = c
  const cScreen: Point = [ax.px(S41.center[0]), ax.py(S41.center[1])];
  S41.levels.forEach((lvl, idx) => {
    const wave = ease((tMin * 1.45) - idx * 0.08);
    if (wave <= 0.01) return;
    const pts = S41.ellipsePts(lvl, 90).map(([wx, wy]): Point => [ax.px(wx), ax.py(wy)]);
    const isActiveLevel = idx === 3;
    const baseCol = idx <= 2 ? P.cyan : P.blue;
    if (isActiveLevel) {
      const [cA, gA] = crossfade(tTan);
      if (cA > 0.01) g.path(pts, P.cyan, 2.8, wave * 0.82 * cA, true, false, 6);
      if (gA > 0.01) g.path(pts, P.gold, 3.4, wave * 0.96 * gA, true, false, 14);
    } else {
      g.path(pts, baseCol, 2.0, wave * mix(0.75, 0.34, idx / 5), true, false, idx === 0 ? 8 : 0);
    }
  });
  drawGlowDot(g, cScreen[0], cScreen[1], 6, P.cyan, {a: tMin * 0.9, glow: 12});
  g.tex('f(w)', cScreen[0] - 58, cScreen[1] - 74, 26, 'formula', {
    color: P.cyan,
    a: tMin * 0.92,
    align: 'right',
  });

  // Smooth purple equality constraint curve h(w) = 0
  const curvePts: Point[] = [];
  const segs = 90;
  for (let i = 0; i <= segs; i++) {
    const s = mix(-2.15, 2.05, i / segs);
    const [wx, wy] = S41.constraintPt(s);
    const sx = ax.px(wx);
    const sy = ax.py(wy);
    if (sx >= ax.x0 - 10 && sx <= ax.x1 + 10 && sy >= ax.y1 - 10 && sy <= ax.y0 + 10) {
      curvePts.push([sx, sy]);
    }
  }
  drawPartialPath(g, curvePts, tCurve, P.purple, 3.8, tCurve * 0.95, {main: true, glow: 12});
  if (curvePts.length > 4) {
    const tip = curvePts[curvePts.length - 1];
    g.tex('h(w) = 0', Math.min(ax.x1 - 10, tip[0] + 8), Math.max(ax.y1 + 26, tip[1] - 28), 27, 'formula', {
      color: P.purple,
      a: ease((tCurve - 0.5) / 0.5),
      align: 'right',
    });
  }

  // Exact tangent point w*, dashed common tangent line, and antiparallel gradients
  const starS: Point = [ax.px(S41.wStar[0]), ax.py(S41.wStar[1])];
  if (tTan > 0.01) {
    // Convert unit tangent/normal into screen direction
    const tWorldA: Point = [S41.wStar[0] - S41.tUnit[0] * 1.15, S41.wStar[1] - S41.tUnit[1] * 1.15];
    const tWorldB: Point = [S41.wStar[0] + S41.tUnit[0] * 1.15, S41.wStar[1] + S41.tUnit[1] * 1.15];
    const taS: Point = [ax.px(tWorldA[0]), ax.py(tWorldA[1])];
    const tbS: Point = [ax.px(tWorldB[0]), ax.py(tWorldB[1])];
    g.line(
      [mix(starS[0], taS[0], tTan), mix(starS[1], taS[1], tTan), mix(starS[0], tbS[0], tTan), mix(starS[1], tbS[1], tTan)],
      P.gold,
      1.8,
      tTan * 0.65,
      false,
      false,
      true,
    );

    // Outward gradient nabla f (cyan) and antiparallel nabla h (purple)
    const nfWorld: Point = [S41.wStar[0] + S41.nUnit[0] * 0.92, S41.wStar[1] + S41.nUnit[1] * 0.92];
    const nhWorld: Point = [S41.wStar[0] - S41.nUnit[0] * 0.85, S41.wStar[1] - S41.nUnit[1] * 0.85];
    const nfS: Point = [ax.px(nfWorld[0]), ax.py(nfWorld[1])];
    const nhS: Point = [ax.px(nhWorld[0]), ax.py(nhWorld[1])];

    g.line(
      [starS[0], starS[1], mix(starS[0], nfS[0], tTan), mix(starS[1], nfS[1], tTan)],
      P.cyan,
      3.6,
      tTan,
      true,
      true,
      false,
      12,
    );
    g.line(
      [starS[0], starS[1], mix(starS[0], nhS[0], tTan), mix(starS[1], nhS[1], tTan)],
      P.purple,
      3.6,
      tTan,
      true,
      true,
      false,
      12,
    );

    g.tex('\\nabla f(w^*)', nfS[0] + 18, nfS[1] + 24, 27, 'formula', {
      color: P.cyan,
      a: tTan,
      align: 'left',
    });
    g.tex('\\nabla h(w^*)', nhS[0] + 4, nhS[1] - 32, 27, 'formula', {
      color: P.purple,
      a: tTan,
      align: 'center',
    });

    drawRing(g, starS[0], starS[1], 14 * tTan, P.gold, {st: 2.6, a: tTan * 0.95, glow: 14});
    drawGlowDot(g, starS[0], starS[1], 6.5 * tTan, P.gold, {a: tTan, glow: 16});
    g.tex('w^*', starS[0] + 26, starS[1] - 26, 28, 'formula', {
      color: P.gold,
      a: tTan,
      align: 'left',
    });
  }

  // Subtle vertical luminous divider
  g.line([946, 130, 946, 760], P.axis, 1.4, intro * 0.45, false, false);

  // Right derivation stage (x in [1010..1830])
  const rx = 1410;
  // 1) Constrained problem
  if (tMin > 0.01) {
    g.tex(`\\min_{\\textcolor{${P.cyan}}{w}} \\; \\textcolor{${P.cyan}}{f(w)} \\qquad \\text{s.t.} \\quad \\textcolor{${P.purple}}{h_i(w) = 0}, \\;\\; i = 1, \\dots, l`, rx, 195, 32, 'formula', {color: P.white, a: tMin * 0.92, write: tMin});
  }

  // 2) Equality Lagrangian (Hero equation)
  if (tLag > 0.01) {
    const eqL = {latex: `\\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.gold}}{\\beta}) = \\textcolor{${P.cyan}}{f(w)} + \\sum_{i=1}^{l} \\textcolor{${P.gold}}{\\beta_i} \\textcolor{${P.purple}}{h_i(w)}`}.latex;
    texFrame(g, eqL, rx, 375, 42, 'center', P.gold, tLag * 0.65, {
      padX: 28,
      padY: 22,
      st: 1.8,
      glow: 10,
      main: true,
    });
    g.tex(eqL, rx, 375, 42, 'formula', {color: P.white, a: tLag, write: tLag, glow: 4});
    bilingualAnchor(g, 'Multipliers', '经典拉格朗日乘子', rx, 492, tLag * 0.88, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // 3) Stationarity equations
  if (tPart > 0.01) {
    g.tex(`\\frac{\\partial \\mathcal{L}}{\\partial \\textcolor{${P.cyan}}{w_i}} = 0, \\qquad \\frac{\\partial \\mathcal{L}}{\\partial \\textcolor{${P.gold}}{\\beta_i}} = 0`, rx, 588, 38, 'formula', {color: P.white, a: tPart, write: tPart});
  }

  // 4) Tangent collinearity lock-in
  if (tTan > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\nabla f(w^*)} = -\\textcolor{${P.gold}}{\\beta^*} \\textcolor{${P.purple}}{\\nabla h(w^*)}`, rx, 708, 34, 'formula', {color: P.white, a: tTan, write: tTan, glow: 6});
  }

  // Understated bottom bilingual anchors
  bilingualAnchor(g, 'Equality Lagrangian', '等式拉格朗日', 495, 842, intro * 0.88, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Tangent Gradients', '等高线相切', rx, 842, Math.max(tLag * 0.5, tTan) * 0.92, {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 42: General Primal Optimization Problem & SVM Standard-Form Alignment
// ---------------------------------------------------------------------------
function draw42GeneralPrimal(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const tIneq = on(b, 'ineqIntro', 42);
  const tPrimal = on(b, 'primalForm', 48);
  const tGi = on(b, 'focus', 42);
  const tHi = on(b, 'hiCue', 42);
  const tSvm = on(b, 'svmStart', 42);
  const tShift = on(b, 'svmShift', 48);

  // LEFT HALF: General Primal Problem + 2D Feasible Half-Space Geometry
  const lx = 470;
  if (tPrimal > 0.01) {
    g.tex(`\\min_{\\textcolor{${P.cyan}}{w}} \\;\\; \\textcolor{${P.cyan}}{f(w)}`, lx, 138, 40, 'formula', {color: P.white, a: tPrimal, write: tPrimal});
  }
  if (tGi > 0.01) {
    g.tex(`\\text{s.t.} \\quad \\textcolor{${P.purple}}{g_i(w) \\le 0}, \\quad i = 1, \\dots, k`, lx, 224, 34, 'formula', {color: P.white, a: tGi, write: tGi});
  }
  if (tHi > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{h_i(w) = 0}, \\quad i = 1, \\dots, l`, lx + 36, 298, 34, 'formula', {color: P.white, a: tHi, write: tHi});
  }

  // Left-bottom 2D Feasible Domain Visualizer (x: 110..830, y: 385..770)
  const ax = createAxes2D({
    x0: 120,
    y0: 765,
    x1: 825,
    y1: 390,
    xRange: [-2.6, 2.6],
    yRange: [-1.85, 1.85],
  });
  const mapPt = ([x, y]: Point): Point => [ax.px(x), ax.py(y)];

  // Subtle boundary frame for geometry stage
  g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.axis, 1.3, intro * 0.4, false, true);
  g.line([ax.px(0), ax.y0, ax.px(0), ax.y1], P.axis, 1.3, intro * 0.4, false, true);

  // Feasible polygon shading (green translucent)
  const polyPts = S42_FEASIBLE.poly.map(mapPt);
  g.poly(polyPts, {
    fill: P.green,
    line: P.green,
    st: 1.4,
    a: Math.max(intro * 0.35, tGi) * 0.9,
    fillAlpha: 0.16,
    main: true,
  });

  // Objective contours inside left stage
  const cX = ax.px(-0.8);
  const cY = ax.py(-0.2);
  for (let k = 1; k <= 4; k++) {
    const pts: Point[] = [];
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      pts.push([cX + Math.cos(th) * (k * 44), cY + Math.sin(th) * (k * 30)]);
    }
    g.path(pts, P.cyan, 1.6, intro * mix(0.65, 0.28, (k - 1) / 3), true, false);
  }

  // Inequality boundary lines g1(w) = 0, g2(w) = 0
  const [g1a, g1b] = S42_FEASIBLE.g1Line.map(mapPt);
  const [g2a, g2b] = S42_FEASIBLE.g2Line.map(mapPt);
  const gAlpha = Math.max(intro * 0.4, tGi);
  g.line([g1a[0], g1a[1], g1b[0], g1b[1]], P.purple, 3.0, gAlpha, false, true, false, 8);
  g.line([g2a[0], g2a[1], g2b[0], g2b[1]], P.purple, 3.0, gAlpha, false, true, false, 8);
  g.tex('g_1(w) \\le 0', g1b[0] + 22, g1b[1] + 22, 24, 'formula', {
    color: P.purple,
    a: gAlpha,
    align: 'left',
  });
  g.tex('g_2(w) \\le 0', g2b[0] - 10, g2b[1] - 32, 24, 'formula', {
    color: P.purple,
    a: gAlpha,
    align: 'right',
  });

  // Equality constraint line h1(w) = 0
  const [ha, hb] = S42_FEASIBLE.hLine.map(mapPt);
  if (tHi > 0.01) {
    g.line(
      [ha[0], ha[1], mix(ha[0], hb[0], tHi), mix(ha[1], hb[1], tHi)],
      P.gold,
      3.2,
      tHi * 0.95,
      false,
      true,
      false,
      10,
    );
    g.tex('h_1(w) = 0', hb[0] - 6, hb[1] + 44, 24, 'formula', {
      color: P.gold,
      a: tHi,
      align: 'right',
    });
    const optS = mapPt(S42_FEASIBLE.optPt);
    drawGlowDot(g, optS[0], optS[1], 6.5 * tHi, P.green, {a: tHi, glow: 14});
  }

  // RIGHT HALF: SVM Margin Inequality Morph -> Standard Form g_i(w,b) <= 0
  const rx = 1395;
  g.line([920, 125, 920, 775], P.axis, 1.4, intro * 0.45, false, false);

  // Top-right: Original SVM inequality y^(i)(w^T x^(i) + b) >= 1
  const svmOrigA = Math.max(tIneq * 0.85, tSvm);
  if (svmOrigA > 0.01) {
    const eqOrig = {latex: `y^{(i)}\\big(\\textcolor{${P.cyan}}{w}^T x^{(i)} + \\textcolor{${P.cyan}}{b}\\big) \\ge \\textcolor{${P.gold}}{1}`}.latex;
    texFrame(g, eqOrig, rx, 200, 36, 'center', P.cyan, svmOrigA * 0.52, {
      padX: 26,
      padY: 16,
      st: 1.6,
      dashed: true,
      glow: 6,
      main: true,
    });
    g.tex(eqOrig, rx, 200, 36, 'formula', {
      color: P.white,
      a: svmOrigA,
      write: tIneq,
    });
    bilingualAnchor(g, 'SVM Margin Constraint', '原始间隔约束', rx, 272, svmOrigA * 0.85, {
      size: 21,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // Smooth zoomRibbon morphing original inequality into rearranged <= 0 standard form
  if (tShift > 0.01) {
    g.zoomRibbon([rx - 220, rx + 220, 308], [rx - 300, rx + 300, 442], P.cyan, {
      fill2: P.purple,
      line: P.purple,
      st: 1.8,
      a: tShift * 0.85,
      fillAlpha: 0.22,
      t: tShift,
      main: true,
      glow: 8,
    });

    // Rearranged inequality
    g.tex(`\\textcolor{${P.gold}}{1} - y^{(i)}\\big(\\textcolor{${P.cyan}}{w}^T x^{(i)} + \\textcolor{${P.cyan}}{b}\\big) \\le \\textcolor{${P.purple}}{0}`, rx, 498, 36, 'formula', {color: P.white, a: tShift, write: tShift});

    // Final unified standard-form alignment
    const tFinal = ease((tShift - 0.35) / 0.65);
    if (tFinal > 0.01) {
      const eqAligned = {latex: `\\textcolor{${P.purple}}{g_i(w, b)} = 1 - y^{(i)}\\big(w^T x^{(i)} + b\\big) \\textcolor{${P.purple}}{\\le 0}`}.latex;
      texFrame(g, eqAligned, rx, 646, 36, 'center', P.green, tFinal * 0.85, {
        padX: 26,
        padY: 22,
        st: 2.2,
        glow: 12,
        main: true,
      });
      g.tex(eqAligned, rx, 646, 36, 'formula', {
        color: P.white,
        a: tFinal,
        write: 1,
        glow: 4,
      });

      // Graceful curved alignment arrow linking right standard form to left g_i(w) <= 0
      g.bezier(
        [rx - 340, 646],
        [930, 560],
        [930, 260],
        [lx + 245, 224],
        P.green,
        {st: 2.4, a: tFinal * 0.82, t: tFinal, arrow: true, dashed: true, glow: 8},
      );
    }
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, 'General Primal Problem', '一般原问题', lx, 842, intro * 0.9, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Standard Inequality Form', '不等式标准形对齐', rx, 842, Math.max(tSvm * 0.6, tShift) * 0.92, {
    size: 23,
    enColor: P.purple,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 43: Generalized Lagrangian & Multiplier Sign Domains
// ---------------------------------------------------------------------------
function draw43GeneralizedLagrangian(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.2});
  const intro = b.intro(0.5);
  const tDef = on(b, 'defL', 66);
  const tG = on(b, 'termG', 42);
  const tH = on(b, 'termH', 42);
  const tBeta = on(b, 'betaAxis', 42);
  const tAlpha = on(b, 'alphaAxis', 42);
  const tMagic = on(b, 'magic', 48);

  // Hero Centerpiece Equation on pure black velvet
  const heroLatex = {latex: `\\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta}) = \\textcolor{${P.cyan}}{f(w)} + \\sum_{i=1}^{k} \\textcolor{${P.purple}}{\\alpha_i} g_i(w) + \\sum_{i=1}^{l} \\textcolor{${P.gold}}{\\beta_i} h_i(w)`}.latex;
  const [hx, hy, hw, hh] = texFrame(g, heroLatex, 960, 215, 48, 'center', P.axis, intro * 0.38, {
    padX: 38,
    padY: 26,
    st: 1.5,
    glow: 0,
    main: true,
  });
  if (tDef > 0.01) {
    g.tex(heroLatex, 960, 215, 48, 'formula', {
      color: P.white,
      a: tDef,
      write: tDef,
      glow: 5,
    });
  }

  // Colored underline accents under each term synced to narration
  const ulY = hy + hh + 12;
  // Term 1: f(w)
  g.line([hx + hw * 0.30, ulY, hx + hw * 0.41, ulY], P.cyan, 3.2, tDef * 0.85, false, false, false, 8);
  // Term 2: sum alpha_i g_i(w)
  if (tG > 0.01) {
    const xL = hx + hw * 0.45;
    const xR = hx + hw * 0.69;
    g.line([xL, ulY, mix(xL, xR, tG), ulY], P.purple, 3.6, tG * 0.95, false, true, false, 12);
    g.text('不等式惩罚项', (xL + xR) * 0.5, ulY + 30, 21, 'gloss', {color: P.purple, a: tG * 0.92});
  }
  // Term 3: sum beta_i h_i(w)
  if (tH > 0.01) {
    const xL = hx + hw * 0.73;
    const xR = hx + hw * 0.96;
    g.line([xL, ulY, mix(xL, xR, tH), ulY], P.gold, 3.6, tH * 0.95, false, true, false, 12);
    g.text('等式惩罚项', (xL + xR) * 0.5, ulY + 30, 21, 'gloss', {color: P.gold, a: tH * 0.92});
  }

  // Graceful bezier conduits from formula terms down to dual number lines
  if (tAlpha > 0.01) {
    g.bezier(
      [hx + hw * 0.57, ulY + 48],
      [hx + hw * 0.50, 410],
      [560, 420],
      [500, 482],
      P.purple,
      {st: 2.2, a: tAlpha * 0.72, t: tAlpha, arrow: true, dashed: true, glow: 8},
    );
  }
  if (tBeta > 0.01) {
    g.bezier(
      [hx + hw * 0.85, ulY + 48],
      [hx + hw * 0.87, 410],
      [1420, 420],
      [1420, 482],
      P.gold,
      {st: 2.2, a: tBeta * 0.72, t: tBeta, arrow: true, dashed: true, glow: 8},
    );
  }

  // LEFT NUMBER LINE: alpha_i >= 0 (One-way non-negative lock!)
  const aLeft = 140;
  const aRight = 860;
  const aZero = 390;
  const lineY = 615;
  const aAlphaVis = Math.max(intro * 0.35, tAlpha);

  // Forbidden negative zone [-inf, 0)
  g.line([aLeft, lineY, aZero, lineY], P.coral, 2.2, aAlphaVis * 0.45, false, true, true);
  // Subtle diagonal hatch ticks in forbidden zone
  for (let i = 0; i < 6; i++) {
    const hx0 = mix(aLeft + 18, aZero - 22, i / 5);
    g.line([hx0 - 8, lineY + 11, hx0 + 8, lineY - 11], P.coral, 1.5, aAlphaVis * 0.42, false, false);
  }
  g.text('禁止区', (aLeft + aZero) * 0.5, lineY + 34, 20, 'gloss', {color: P.coral, a: aAlphaVis * 0.75});

  // Allowed non-negative luminous ray [0, +inf)
  const beamW = (aRight - aZero) * Math.max(0.15, tAlpha);
  g.gradRect([aZero, lineY - 14, beamW, 28], P.purple, P.cyan, {
    dir: 'x',
    line: P.purple,
    st: 0,
    a: aAlphaVis * 0.24,
    main: true,
  });
  g.line([aZero, lineY, aZero + beamW, lineY], P.purple, 4.4, aAlphaVis, true, true, false, 14);

  // One-way vertical lock gate at alpha_i = 0
  const lockPulse = 1 + 0.25 * Math.sin((b.frame / 60) * 3.4) * tMagic;
  g.line([aZero, lineY - 38, aZero, lineY + 38], P.purple, 4.0, aAlphaVis, false, true, false, 10 + 14 * tMagic);
  drawGlowDot(g, aZero, lineY, 8 * lockPulse, P.purple, {a: aAlphaVis, glow: 14 + 12 * tMagic});
  if (tMagic > 0.01) {
    drawRing(g, aZero, lineY, 24 * lockPulse, P.gold, {st: 2.6, a: tMagic * 0.9, glow: 16});
  }
  g.text('0', aZero, lineY + 54, 24, 'number', {color: P.white, a: aAlphaVis});
  g.tex('+\\infty', aRight - 6, lineY + 52, 24, 'formula', {color: P.purple, a: aAlphaVis, align: 'right'});

  // Smoothly gliding purple multiplier bead strictly inside [0, +inf)
  const alphaPhase = 0.5 + 0.42 * Math.sin(((b.frame - 1374) / 60) * 1.45);
  const alphaBeadX = mix(aZero + 38, aRight - 65, clamp(alphaPhase));
  if (tAlpha > 0.15) {
    drawGlowDot(g, alphaBeadX, lineY, 10, P.purple, {a: tAlpha, glow: 18});
  }

  // Formula & anchor for alpha_i
  if (tAlpha > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\alpha_i \\ge 0} \\quad (\\alpha_i \\in [0, +\\infty))`, 500, 526, 33, 'formula', {
      color: P.white,
      a: tAlpha,
      write: tAlpha,
    });
  }
  bilingualAnchor(g, 'Non-Negative Multiplier', '非负不等式乘子', 500, 742, aAlphaVis * 0.92, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });

  // RIGHT NUMBER LINE: beta_i in (-inf, +inf) (Unconstrained full real axis)
  const bLeft = 1060;
  const bRight = 1780;
  const bZero = 1420;
  const aBetaVis = Math.max(intro * 0.35, tBeta);

  const halfSpan = (bRight - bLeft) * 0.5 * Math.max(0.15, tBeta);
  g.gradRect([bZero - halfSpan, lineY - 11, halfSpan * 2, 22], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 0,
    a: aBetaVis * 0.18,
    main: true,
  });
  g.line([bZero, lineY, bZero + halfSpan, lineY], P.gold, 4.0, aBetaVis, true, true, false, 12);
  g.line([bZero, lineY, bZero - halfSpan, lineY], P.gold, 4.0, aBetaVis, true, true, false, 12);
  g.line([bZero, lineY - 14, bZero, lineY + 14], P.white, 2.2, aBetaVis * 0.85, false, false);
  g.text('0', bZero, lineY + 54, 24, 'number', {color: P.white, a: aBetaVis});
  g.tex('-\\infty', bLeft + 8, lineY + 52, 24, 'formula', {color: P.gold, a: aBetaVis, align: 'left'});
  g.tex('+\\infty', bRight - 8, lineY + 52, 24, 'formula', {color: P.gold, a: aBetaVis, align: 'right'});

  const betaPhase = 0.5 + 0.44 * Math.sin(((b.frame - 1164) / 60) * 1.25);
  const betaBeadX = mix(bLeft + 55, bRight - 55, clamp(betaPhase));
  if (tBeta > 0.15) {
    drawGlowDot(g, betaBeadX, lineY, 10, P.gold, {a: tBeta, glow: 18});
  }

  if (tBeta > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\beta_i \\in \\mathbb{R}} \\quad (\\beta_i \\in (-\\infty, +\\infty))`, 1420, 526, 33, 'formula', {
      color: P.white,
      a: tBeta,
      write: tBeta,
    });
  }
  bilingualAnchor(g, 'Unconstrained Multiplier', '自由等式乘子', 1420, 742, aBetaVis * 0.92, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // Bottom overarching anchor
  bilingualAnchor(g, 'Generalized Lagrangian', '广义拉格朗日函数', 960, 842, intro * 0.9, {
    size: 24,
    enColor: P.white,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 44: Primal Function theta_P(w) & Infinite Penalty Wall (+inf)
// ---------------------------------------------------------------------------
function draw44PrimalBarrier(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const tDef = on(b, 'defThetaP', 54);
  const tFix = on(b, 'fixW', 48);
  const tViol = on(b, 'focus', 60);
  const tShoot = on(b, 'alphaShoot', 48);
  const tShootRamp = on(b, 'alphaShoot', 120);
  const tEqH = on(b, 'violateH', 48);

  // Top Hero Formula
  if (tDef > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\theta_P(w)} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`,
      960,
      108,
      42,
      'formula',
      {color: P.white, a: tDef, write: tDef, glow: 5},
    );
  }

  // Left 2D Plot: w in [-2.2, 4.2], value in [0, 10]
  const ax = createAxes2D({
    x0: 150,
    y0: 765,
    x1: 1170,
    y1: 225,
    xRange: [-2.2, 4.2],
    yRange: [0, 10],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [-2, -1, 0, 1, 2, 3, 4],
    yTicks: [2, 4, 6, 8],
    gridAlpha: 0.12,
  });
  g.tex('w', ax.x1 + 26, ax.y0 + 4, 28, 'formula', {color: P.cyan, a: intro, align: 'left'});

  // Feasible (w <= 2) & Violation (w > 2) background regions
  const xBnd = ax.px(S44_BOUNDARY_W);
  g.poly(
    [
      [ax.x0, ax.y0],
      [xBnd, ax.y0],
      [xBnd, ax.y1],
      [ax.x0, ax.y1],
    ],
    {fill: P.green, a: intro * 0.85, fillAlpha: 0.06, main: true},
  );
  g.poly(
    [
      [xBnd, ax.y0],
      [ax.x1, ax.y0],
      [ax.x1, ax.y1],
      [xBnd, ax.y1],
    ],
    {fill: P.coral, a: Math.max(intro * 0.4, tViol), fillAlpha: mix(0.05, 0.14, tShoot), main: true},
  );

  // Boundary line g(w) = 0 at w = 2.0
  g.line([xBnd, ax.y0, xBnd, ax.y1], P.purple, 2.8, intro * 0.9, false, true, true, 8);
  g.tex('g(w) = 0', xBnd, ax.y1 - 24, 24, 'formula', {color: P.purple, a: intro * 0.95});
  g.tex('g(w) \\le 0', (ax.x0 + xBnd) * 0.5, ax.y1 + 28, 24, 'formula', {color: P.green, a: intro * 0.85});
  g.tex('g(w) > 0', (xBnd + ax.x1) * 0.5 + 36, ax.y1 - 24, 24, 'formula', {
    color: P.coral,
    a: Math.max(intro * 0.6, tViol),
  });

  // Smooth convex objective f(w)
  drawCurve2D(g, ax, s44Objective, {
    color: P.cyan,
    st: 4.0,
    a: intro * 0.95,
    t: Math.max(intro, tFix),
    glow: 12,
    main: true,
  });
  g.tex('f(w)', ax.px(-1.3), ax.py(s44Objective(-1.3)) - 34, 28, 'formula', {
    color: P.cyan,
    a: intro,
  });

  // Rising penalty curves f(w) + alpha * g(w) on w > 2 as adversary cranks alpha -> +inf
  const alphaVal = mix(0, 9.5, tShootRamp);
  if (tShootRamp > 0.02) {
    // Faint ghost traces at intermediate alphas
    for (const ghostAlpha of [1.2, 3.0, 5.8]) {
      const ga = ease((alphaVal - ghostAlpha * 0.5) / 2.2) * 0.35;
      if (ga > 0.01) {
        drawCurve2D(g, ax, w => s44Objective(w) + ghostAlpha * s44ConstraintG(w), {
          xMin: S44_BOUNDARY_W,
          xMax: 4.2,
          color: P.orange,
          st: 2.0,
          a: ga,
          dashed: true,
          glow: 0,
          main: false,
        });
      }
    }
    // Live active rising curve
    drawCurve2D(g, ax, w => s44Objective(w) + alphaVal * s44ConstraintG(w), {
      xMin: S44_BOUNDARY_W,
      xMax: 4.2,
      color: P.coral,
      st: 4.2,
      a: tShoot * 0.96,
      glow: 16,
      main: true,
    });
  }

  // Blazing vertical coral +inf wall along w = 2.0+
  if (tShoot > 0.15) {
    const wallA = ease((tShootRamp - 0.35) / 0.65);
    const yBase = ax.py(s44Objective(S44_BOUNDARY_W));
    const yTop = mix(yBase, ax.y1 + 6, wallA);
    g.line([xBnd, yBase, xBnd, yTop], P.coral, 5.2, wallA, true, true, false, 18);
    // Upward surge arrows inside violation zone (spaced cleanly below +inf label)
    for (const wx of [2.52, 3.48, 3.92]) {
      const sx = ax.px(wx);
      const y0s = ax.py(s44Objective(wx)) - 14;
      const y1s = mix(y0s, ax.y1 + 108, wallA);
      g.line([sx, y0s, sx, y1s], P.coral, 2.8, wallA * 0.85, true, false, false, 10);
    }
    g.tex('+\\infty', xBnd - 52, ax.y1 + 46, 38, 'formula', {
      color: P.coral,
      a: wallA,
      glow: 10,
    });
  }

  // Probe point w_0 moving from feasible (0.8) into violation (3.05) and rocketing up!
  const wProbe = mix(0.85, 3.05, tViol);
  const fProbe = s44Objective(wProbe);
  const liftedVal = wProbe > S44_BOUNDARY_W
    ? Math.min(8.35, fProbe + alphaVal * s44ConstraintG(wProbe))
    : fProbe;
  const pxProbe = ax.px(wProbe);
  const pyF = ax.py(fProbe);
  const pyLift = ax.py(liftedVal);

  // Smooth color crossfade from cyan (feasible) to coral (violating)
  const violColorT = ease((wProbe - 1.85) / 0.35);
  const [cOk, cBad] = crossfade(violColorT);
  if (tFix > 0.01) {
    g.line([pxProbe, ax.y0, pxProbe, pyF], P.axis, 1.8, tFix * 0.65, false, false, true);
    if (cOk > 0.01) drawGlowDot(g, pxProbe, pyF, 8.5, P.cyan, {a: tFix * cOk, glow: 14});
    if (cBad > 0.01) drawGlowDot(g, pxProbe, pyF, 8.5, P.coral, {a: tFix * cBad, glow: 14});
    if (pyF - pyLift > 6) {
      g.line([pxProbe, pyF, pxProbe, pyLift], P.coral, 3.4, tShoot, true, false, false, 14);
      drawGlowDot(g, pxProbe, pyLift, 9.5, P.coral, {a: tShoot, glow: 18});
    }
  }

  // RIGHT PRECISION INSTRUMENT PANEL (x: 1245..1845, borderless)
  const rLeft = 1260;
  const rMid = 1545;

  // 1) Inequality Violation Gauge
  if (tViol > 0.01) {
    bilingualAnchor(g, 'Constraint Violated', '不等式违约惩罚', rMid, 265, tViol * 0.92, {
      size: 22,
      enColor: P.coral,
      zhColor: P.gloss,
    });
    g.tex(`g_i(w) > 0`, rMid, 326, 34, 'formula', {color: P.coral, a: tViol});

    // Multiplier alpha_i rocket bar
    const barY = 408;
    const barW = 520;
    g.line([rLeft, barY, rLeft + barW, barY], P.axis, 2.2, tViol * 0.7, true, true);
    const fillW = barW * mix(0.08, 0.96, tShootRamp);
    g.gradRect([rLeft, barY - 10, fillW, 20], P.purple, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 0,
      a: tViol * 0.85,
      glow: 10,
      main: true,
    });
    drawGlowDot(g, rLeft + fillW, barY, 9, P.coral, {a: tViol, glow: 16});
    g.tex(`\\textcolor{${P.purple}}{\\alpha_i} \\to +\\infty`, rMid, barY + 42, 30, 'formula', {
      color: P.white,
      a: Math.max(tViol * 0.45, tShoot),
    });
  }

  // 2) Product explosion formula
  if (tShoot > 0.01) {
    const eqExplode = {latex: `\\textcolor{${P.purple}}{\\alpha_i} \\cdot \\textcolor{${P.coral}}{g_i(w)} \\;\\longrightarrow\\; \\textcolor{${P.coral}}{+\\infty}`}.latex;
    texFrame(g, eqExplode, rMid, 540, 34, 'center', P.coral, tShoot * 0.78, {
      padX: 22,
      padY: 16,
      st: 1.8,
      glow: 10,
      main: true,
    });
    g.tex(eqExplode, rMid, 540, 34, 'formula', {color: P.white, a: tShoot, write: tShoot});
  }

  // 3) Equality Violation Counterpart (h_i(w) != 0)
  if (tEqH > 0.01) {
    g.line([rLeft + 30, 622, rLeft + 490, 622], P.axis, 1.4, tEqH * 0.5, false, false);
    bilingualAnchor(g, 'Equality Violation', '等式违约同理', rMid, 666, tEqH * 0.9, {
      size: 21,
      enColor: P.gold,
      zhColor: P.gloss,
    });
    g.tex(`h_i(w) \\neq 0 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{\\beta_i} h_i(w) \\to \\textcolor{${P.coral}}{+\\infty}`, rMid, 732, 30, 'formula', {color: P.white, a: tEqH, write: tEqH});
  }

  // Bottom bilingual anchors
  texWithGloss(g, '原函数势垒 ·', `\\textcolor{${P.cyan}}{\\theta_P(w)}`, 660, 842, 23, {
    glossColor: P.gloss,
    a: intro * 0.9,
  });
  bilingualAnchor(g, 'Barrier Shoots to +∞', '违约直冲正无穷', rMid, 842, Math.max(tViol * 0.5, tShoot) * 0.92, {
    size: 22,
    enColor: P.coral,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 45: Feasible Collapse to f(w) & Complete Piecewise Barrier
// ---------------------------------------------------------------------------
function draw45FeasibleCollapse(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);
  const tBack = on(b, 'feasibleBack', 54);
  const tH0 = on(b, 'hZero', 42);
  const tGneg = on(b, 'gNeg', 42);
  const tDrag = on(b, 'gNeg', 96);
  const tMax0 = on(b, 'maxZero', 42);
  const tMaxSnap = on(b, 'maxZero', 72);
  const tPiece = on(b, 'piecewise', 54);

  // Left 2D Plot (continuity with Scene 44!)
  const ax = createAxes2D({
    x0: 120,
    y0: 765,
    x1: 1010,
    y1: 165,
    xRange: [-2.2, 4.0],
    yRange: [0, 10],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [-2, -1, 0, 1, 2, 3, 4],
    yTicks: [2, 4, 6, 8],
    gridAlpha: 0.12,
  });
  g.tex('w', ax.x1 + 26, ax.y0 + 2, 26, 'formula', {color: P.cyan, a: intro, align: 'left'});

  const xBnd = ax.px(S44_BOUNDARY_W);
  // Feasible (green) vs Forbidden (coral) zones
  g.poly(
    [
      [ax.x0, ax.y0],
      [xBnd, ax.y0],
      [xBnd, ax.y1],
      [ax.x0, ax.y1],
    ],
    {fill: P.green, a: intro * 0.9, fillAlpha: mix(0.06, 0.12, tMaxSnap), main: true},
  );
  g.poly(
    [
      [xBnd, ax.y0],
      [ax.x1, ax.y0],
      [ax.x1, ax.y1],
      [xBnd, ax.y1],
    ],
    {fill: P.coral, a: intro * 0.85, fillAlpha: 0.12, main: true},
  );

  // Boundary vertical cliff (coral +inf barrier on w > 2)
  const yBndF = ax.py(s44Objective(S44_BOUNDARY_W));
  g.line([xBnd, ax.y0, xBnd, yBndF], P.purple, 2.2, intro * 0.75, false, false, true);
  g.line([xBnd, yBndF, xBnd, ax.y1 + 6], P.coral, 4.8, intro * 0.95, true, true, false, 16);
  g.tex('+\\infty', xBnd + 74, ax.y1 + 58, 36, 'formula', {color: P.coral, a: intro * 0.95, glow: 8});
  g.tex('g(w) \\le 0', (ax.x0 + xBnd) * 0.5, ax.y1 + 30, 24, 'formula', {color: P.green, a: intro * 0.9});

  // Base curve f(w)
  drawCurve2D(g, ax, s44Objective, {
    xMin: -2.2,
    xMax: 4.0,
    color: P.cyan,
    st: 3.0,
    a: intro * 0.55,
    dashed: true,
    glow: 0,
    main: true,
  });

  // Downward drag visualization in feasible zone: f(w) + alpha * g(w) < f(w) when alpha > 0
  // Rises from 0 -> 1.8 during tDrag, then collapses back to 0 during tMaxSnap!
  const dragAmount = mix(0, 1.85, tDrag) * (1 - tMaxSnap);
  if (dragAmount > 0.02) {
    drawCurve2D(g, ax, w => s44Objective(w) + dragAmount * s44ConstraintG(w), {
      xMin: -2.2,
      xMax: S44_BOUNDARY_W,
      color: P.purple,
      st: 3.2,
      a: 0.88 * (1 - tMaxSnap),
      dashed: false,
      glow: 10,
      main: false,
    });
  }

  // Exact feasible curve theta_P(w) = f(w) hugging w <= 2 in radiant green-cyan glow
  const hugAlpha = Math.max(intro * 0.5, tMaxSnap);
  drawCurve2D(g, ax, s44Objective, {
    xMin: -2.2,
    xMax: S44_BOUNDARY_W,
    color: P.cyan,
    st: 4.8,
    a: hugAlpha,
    glow: 14 * Math.max(0.35, tMaxSnap),
    main: true,
  });
  if (tPiece > 0.01) {
    drawCurve2D(g, ax, s44Objective, {
      xMin: -2.2,
      xMax: S44_BOUNDARY_W,
      color: P.green,
      st: 3.4,
      a: tPiece * 0.72,
      glow: 16,
      main: false,
    });
  }

  // Probe point inside feasible zone (w = 0.75, g(w) = -1.25 < 0)
  const wTest = mix(2.55, 0.65, tBack);
  const fTest = s44Objective(wTest);
  const draggedY = Math.max(0.4, fTest + dragAmount * s44ConstraintG(wTest));
  const sxT = ax.px(wTest);
  const syF = ax.py(fTest);
  const syD = ax.py(draggedY);

  g.line([sxT, ax.y0, sxT, syF], P.axis, 1.6, intro * 0.55, false, false, true);
  if (syD - syF > 5) {
    // Downward purple drag arrow + shaded downward drag vector
    g.line([sxT, syF, sxT, syD], P.purple, 3.4, (1 - tMaxSnap) * 0.95, true, false, false, 10);
    drawGlowDot(g, sxT, syD, 8, P.purple, {a: 1 - tMaxSnap, glow: 14});
    g.tex('\\alpha g(w) < 0', sxT + 20, (syF + syD) * 0.5, 25, 'formula', {
      color: P.purple,
      a: (1 - tMaxSnap) * tDrag,
      align: 'left',
    });
  }
  const [cDrag, cCeiling] = crossfade(tMaxSnap);
  if (cDrag > 0.01) drawGlowDot(g, sxT, syF, 8.5, P.cyan, {a: intro * cDrag, glow: 12});
  if (cCeiling > 0.01) {
    drawRing(g, sxT, syF, 14, P.green, {st: 2.6, a: cCeiling, glow: 14});
    drawGlowDot(g, sxT, syF, 7.5, P.green, {a: cCeiling, glow: 16});
    g.tex('\\theta_P(w) = f(w)', sxT - 14, syF - 38, 28, 'formula', {
      color: P.green,
      a: cCeiling,
      align: 'center',
    });
  }

  // RIGHT DERIVATION COLUMN (x: 1095..1855)
  const rx = 1475;
  g.line([1078, 150, 1078, 775], P.axis, 1.4, intro * 0.4, false, false);

  // Step 1: Equalities vanish
  if (tH0 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{h_i(w) = 0} \\;\\Longrightarrow\\; \\sum_{i=1}^{l} \\textcolor{${P.gold}}{\\beta_i} h_i(w) = 0`, rx, 186, 30, 'formula', {color: P.white, a: tH0 * mix(1, 0.72, tPiece), write: tH0});
    bilingualAnchor(g, 'Equality Term Vanishes', '等式项直接归零', rx, 264, tH0 * 0.85, {
      size: 20,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // Step 2: Inequality term is non-positive
  if (tGneg > 0.01) {
    const eqGneg = {latex: `\\textcolor{${P.purple}}{\\alpha_i \\ge 0},\\;\\; \\textcolor{${P.green}}{g_i(w) \\le 0} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{\\alpha_i} g_i(w) \\le 0`}.latex;
    texFrame(g, eqGneg, rx, 360, 30, 'center', P.purple, tGneg * 0.45, {
      padX: 20,
      padY: 14,
      st: 1.4,
      dashed: true,
      glow: 0,
      main: true,
    });
    g.tex(eqGneg, rx, 360, 30, 'formula', {color: P.white, a: tGneg * mix(1, 0.78, tPiece), write: tGneg});
  }

  // Step 3: Maximization hits ceiling 0
  if (tMax0 > 0.01) {
    g.tex(`\\max_{\\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\; \\sum_{i=1}^{k} \\textcolor{${P.purple}}{\\alpha_i} g_i(w) = \\textcolor{${P.green}}{0}`, rx, 456, 32, 'formula', {color: P.white, a: tMax0, write: tMax0});
  }

  // Step 4: Grand Piecewise Barrier Formula
  if (tPiece > 0.01) {
    const eqPiece = {latex: `\\textcolor{${P.cyan}}{\\theta_P(w)} = \\begin{cases} \\textcolor{${P.green}}{f(w)} & \\text{if } w \\text{ is feasible} \\\\ \\textcolor{${P.coral}}{+\\infty} & \\text{otherwise} \\end{cases}`}.latex;
    texFrame(g, eqPiece, rx, 646, 36, 'center', P.gold, tPiece * 0.82, {
      padX: 28,
      padY: 22,
      st: 2.2,
      glow: 12,
      main: true,
    });
    g.tex(eqPiece, rx, 646, 36, 'formula', {
      color: P.white,
      a: tPiece,
      write: tPiece,
      glow: 4,
    });
  }

  // Bottom anchors
  bilingualAnchor(g, 'Feasible Region', '合法可行域精确还原', 575, 842, intro * 0.9, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Exact Barrier Function', '分段无穷势垒', rx, 842, Math.max(tMax0 * 0.5, tPiece) * 0.92, {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 46: Primal Min-Max Equivalence & Two-Player Zero-Sum Game
// ---------------------------------------------------------------------------
function draw46PrimalMinMax(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const tEquiv = on(b, 'equiv', 54);
  const tMinP = on(b, 'minThetaP', 54);
  const tFeas = on(b, 'feasibleMin', 48);
  const tGame = on(b, 'game', 42);

  // Top: Original Constrained Primal Problem
  const eqConstrained = {latex: `\\min_{\\textcolor{${P.cyan}}{w}} \\; \\textcolor{${P.cyan}}{f(w)} \\qquad \\text{s.t.} \\quad \\textcolor{${P.purple}}{g_i(w) \\le 0},\\;\\; \\textcolor{${P.gold}}{h_i(w) = 0}`}.latex;
  texFrame(g, eqConstrained, 960, 128, 34, 'center', P.axis, intro * 0.65, {
    padX: 30,
    padY: 16,
    st: 1.6,
    dashed: true,
    glow: 0,
    main: true,
  });
  g.tex(eqConstrained, 960, 128, 34, 'formula', {
    color: P.white,
    a: intro * mix(1, 0.72, tMinP),
  });

  // Flowing zoomRibbon transforming constrained problem -> unconstrained min-max
  if (tEquiv > 0.01) {
    g.zoomRibbon([610, 1310, 178], [320, 1600, 304], P.cyan, {
      fill2: P.purple,
      line: P.lightCyan,
      st: 1.8,
      a: tEquiv * 0.85,
      fillAlpha: 0.20,
      t: tEquiv,
      main: true,
      glow: 10,
    });
    bilingualAnchor(g, 'Exact Equivalence', '彻底等价变形', 960, 240, tEquiv * 0.9, {
      size: 22,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }

  // Center Hero Min-Max Equation
  if (tMinP > 0.01) {
    const eqMinMax = `\\textcolor{${P.gold}}{p^*} = \\min_{\\textcolor{${P.cyan}}{w}} \\textcolor{${P.cyan}}{\\theta_P(w)} = \\min_{\\textcolor{${P.cyan}}{w}} \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`;
    texFrame(g, eqMinMax, 960, 384, 44, 'center', P.gold, Math.max(tMinP * 0.55, tFeas * 0.9), {
      padX: 34,
      padY: 22,
      st: 2.2,
      glow: 12,
      main: true,
    });
    g.tex(eqMinMax, 960, 384, 44, 'formula', {
      color: P.white,
      a: tMinP,
      write: tMinP,
      glow: 5,
    });
  }

  // Bottom Two-Player Zero-Sum Arena (y: 500..795)
  const arenaA = Math.max(tMinP * 0.55, tFeas);
  const pulse = Math.sin((b.frame / 60) * 2.2);

  // LEFT PLAYER: Primal Minimizer w (Cyan)
  const leftCx = 420;
  const valleyBaseY = 730;
  if (arenaA > 0.01) {
    // Convex valley curve
    const vPts: Point[] = [];
    for (let i = 0; i <= 50; i++) {
      const u = mix(-1, 1, i / 50);
      vPts.push([leftCx + u * 235, valleyBaseY - u * u * 115]);
    }
    g.path(vPts, P.cyan, 3.6, arenaA * 0.9, true, false, 10);

    // Rolling cyan orb settling into valley floor
    const orbU = 0.45 * (1 - tFeas) * Math.cos((b.frame / 60) * 2.1) + 0.08 * pulse * tGame;
    const orbX = leftCx + orbU * 235;
    const orbY = valleyBaseY - orbU * orbU * 115 - 12;
    drawGlowDot(g, orbX, orbY, 11, P.cyan, {a: arenaA, glow: 18});

    // Downward force arrows (Minimize!)
    for (const dx of [-70, 0, 70]) {
      const ay0 = 562 + 5 * pulse;
      g.line([leftCx + dx, ay0, leftCx + dx, ay0 + 52], P.cyan, 2.8, arenaA * 0.85, true, false, false, 8);
    }
    g.tex(`\\min_{\\textcolor{${P.cyan}}{w}}`, leftCx, 526, 34, 'formula', {
      color: P.cyan,
      a: arenaA,
    });
    bilingualAnchor(g, 'Player w · Minimize', '原变量向下压低', leftCx, 778, arenaA * 0.9, {
      size: 21,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // CENTER TENSION BALANCE / ZERO-SUM EQUILIBRIUM (x: 760..1160)
  if (arenaA > 0.01) {
    const beamY = 648;
    const tilt = 16 * Math.sin((b.frame / 60) * 1.6) * (1 - 0.65 * tGame);
    g.line([770, beamY - tilt, 1150, beamY + tilt], P.gloss, 3.0, arenaA * 0.8, false, true);
    // Fulcrum triangle
    g.poly(
      [
        [960, beamY + 4],
        [936, beamY + 44],
        [984, beamY + 44],
      ],
      {fill: P.gold, line: P.gold, st: 1.5, a: arenaA * 0.85, fillAlpha: 0.35, main: true},
    );
    drawRing(g, 960, beamY, 18, P.gold, {st: 2.6, a: Math.max(arenaA * 0.6, tFeas), glow: 14});
    drawGlowDot(g, 960, beamY, 8, P.gold, {a: Math.max(arenaA * 0.6, tFeas), glow: 18});
    g.tex(`\\textcolor{${P.gold}}{p^*}`, 960, beamY - 42, 34, 'formula', {
      color: P.gold,
      a: Math.max(tMinP * 0.5, tFeas),
      glow: 8,
    });
  }

  // RIGHT PLAYER: Dual Adversary alpha, beta (Purple/Gold)
  const rightCx = 1500;
  const archTopY = 615;
  if (arenaA > 0.01) {
    // Concave barrier arch curve
    const aPts: Point[] = [];
    for (let i = 0; i <= 50; i++) {
      const u = mix(-1, 1, i / 50);
      aPts.push([rightCx + u * 235, archTopY + u * u * 115]);
    }
    g.path(aPts, P.purple, 3.6, arenaA * 0.9, true, false, 10);

    // Rising purple orb pushing upward
    const orbU = -0.45 * (1 - tFeas) * Math.cos((b.frame / 60) * 2.1) - 0.08 * pulse * tGame;
    const orbX = rightCx + orbU * 235;
    const orbY = archTopY + orbU * orbU * 115 + 12;
    drawGlowDot(g, orbX, orbY, 11, P.purple, {a: arenaA, glow: 18});

    // Upward force arrows (Maximize!)
    for (const dx of [-70, 0, 70]) {
      const ay0 = 736 - 5 * pulse;
      g.line([rightCx + dx, ay0, rightCx + dx, ay0 - 52], P.purple, 2.8, arenaA * 0.85, true, false, false, 8);
    }
    g.tex(`\\max_{\\textcolor{${P.purple}}{\\alpha_i \\ge 0},\\, \\textcolor{${P.gold}}{\\beta}}`, rightCx, 526, 32, 'formula', {
      color: P.purple,
      a: arenaA,
    });
    bilingualAnchor(g, 'Adversary α, β · Maximize', '乘子对手向上推高', rightCx, 778, arenaA * 0.9, {
      size: 21,
      enColor: P.purple,
      zhColor: P.gloss,
    });
  }

  // Bottom anchor
  bilingualAnchor(g, 'Two-Player Zero-Sum Game', '双人零和极小极大博弈', 960, 842, Math.max(intro * 0.6, tGame) * 0.95, {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 47: Symmetrical Operator Swap -> Dual Function theta_D & Concave Envelope
// ---------------------------------------------------------------------------
function draw47FlipToDual(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);
  const tFlip = on(b, 'flip', 96);
  const tDefD = on(b, 'defThetaD', 48);
  const tInner = on(b, 'focus', 66);
  const tOuter = on(b, 'outerMax', 66);
  const tDualOpt = on(b, 'dualOpt', 48);

  // TOP OPERATOR SWAP THEATER (y ~ 138)
  // Smooth floating-point orbital swap of min_w and max_{alpha,beta}
  const leftSlotX = 760;
  const rightSlotX = 955;
  const baseOpY = 148;
  const arcLift = Math.sin(tFlip * Math.PI);

  const minX = mix(leftSlotX, rightSlotX, tFlip);
  const minY = baseOpY - arcLift * 54;
  const maxX = mix(rightSlotX, leftSlotX, tFlip);
  const maxY = baseOpY + arcLift * 54;

  // Before dualOpt settles into unified single equation, show dynamic orbital swap;
  // once tDualOpt rises, smoothly crossfade via phaseSwap-like clean handoff to unified single g.tex!
  const [swapA, unifiedA] = crossfade(tDualOpt);

  if (swapA * intro > 0.01) {
    // Curved swap trajectory guides
    const guideA = arcLift * swapA * 0.85;
    if (guideA > 0.01) {
      g.bezier([leftSlotX, baseOpY - 24], [858, baseOpY - 104], [858, baseOpY - 104], [rightSlotX, baseOpY - 24], P.cyan, {
        st: 2.4,
        a: guideA,
        arrow: true,
        dashed: true,
        glow: 10,
      });
      g.bezier([rightSlotX, baseOpY + 26], [858, baseOpY + 104], [858, baseOpY + 104], [leftSlotX, baseOpY + 26], P.purple, {
        st: 2.4,
        a: guideA,
        arrow: true,
        dashed: true,
        glow: 10,
      });
    }
    g.tex(`\\min_{\\textcolor{${P.cyan}}{w}}`, minX, minY, 40, 'formula', {
      color: P.cyan,
      a: intro * swapA,
      glow: 6 * arcLift,
    });
    g.tex(`\\max_{\\textcolor{${P.purple}}{\\alpha},\\textcolor{${P.gold}}{\\beta}:\\,\\textcolor{${P.purple}}{\\alpha_i \\ge 0}}`, maxX, maxY, 36, 'formula', {
      color: P.purple,
      a: intro * swapA,
      glow: 6 * arcLift,
    });
    g.tex(`\\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`, 1175, baseOpY, 40, 'formula', {
      color: P.white,
      a: intro * swapA,
    });
  }

  // Unified complete Dual Problem centerpiece at y = 142
  if (unifiedA > 0.01) {
    const eqDualFull = `\\textcolor{${P.gold}}{d^*} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\textcolor{${P.purple}}{\\theta_D(\\alpha, \\beta)} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\min_{\\textcolor{${P.cyan}}{w}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`;
    texFrame(g, eqDualFull, 960, 142, 40, 'center', P.gold, unifiedA * 0.85, {
      padX: 30,
      padY: 18,
      st: 2.2,
      glow: 12,
      main: true,
    });
    g.tex(eqDualFull, 960, 142, 40, 'formula', {
      color: P.white,
      a: unifiedA,
      write: tDualOpt,
      glow: 4,
    });
  }

  // BOTTOM-LEFT GEOMETRIC STAGE: Pointwise Infimum of Affine Family -> Concave Arch theta_D(alpha)!
  const ax = createAxes2D({
    x0: 135,
    y0: 744,
    x1: 990,
    y1: 282,
    xRange: [0, 5.2],
    yRange: [0, 7.2],
  });
  drawAxes2D(g, ax, {
    a: Math.max(intro * 0.5, tDefD),
    xTicks: [0, 1, 2, 3, 4, 5],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
  });
  g.tex('\\alpha \\ge 0', ax.x1 + 22, ax.y0 + 2, 24, 'formula', {
    color: P.purple,
    a: Math.max(intro * 0.5, tDefD),
    align: 'left',
  });
  g.tex('\\mathcal{L}(w, \\alpha)', ax.x0 + 14, ax.y1 - 24, 25, 'formula', {
    color: P.gloss,
    a: Math.max(intro * 0.5, tDefD),
    align: 'left',
  });

  // Family of 7 affine lines L(w_k, alpha) for fixed w_k (cyan-blue fan)
  S47_SAMPLE_W.forEach((wk, idx) => {
    const wave = ease(tInner * 1.45 - idx * 0.09);
    if (wave <= 0.01) return;
    drawCurve2D(g, ax, a => s47AffineLine(wk, a), {
      xMin: 0,
      xMax: 5.2,
      color: idx === 3 ? P.cyan : P.blue,
      st: idx === 3 ? 2.2 : 1.7,
      a: wave * (idx === 3 ? 0.65 : 0.44),
      t: wave,
      glow: 0,
      main: true,
    });
  });

  // Bold luminous concave lower envelope theta_D(alpha) = min_w L(w, alpha)
  const envT = ease((tInner - 0.25) / 0.75);
  if (envT > 0.01) {
    // Soft translucent concave fill underneath theta_D(alpha)
    const envPts: Point[] = [[ax.px(0), ax.y0]];
    const nSteps = 60;
    for (let i = 0; i <= nSteps; i++) {
      const aVal = mix(0, 5.2 * envT, i / nSteps);
      envPts.push([ax.px(aVal), ax.py(s47ThetaD(aVal))]);
    }
    envPts.push([ax.px(5.2 * envT), ax.y0]);
    g.poly(envPts, {fill: P.purple, a: envT * 0.85, fillAlpha: 0.14, main: true});

    drawCurve2D(g, ax, s47ThetaD, {
      xMin: 0,
      xMax: 5.2,
      color: P.purple,
      st: 4.6,
      a: envT,
      t: envT,
      glow: 16,
      main: true,
    });
    g.tex('\\theta_D(\\alpha)', ax.px(4.35), ax.py(s47ThetaD(4.35)) - 34, 28, 'formula', {
      color: P.purple,
      a: ease((envT - 0.6) / 0.4),
    });
  }

  // Climbing golden probe reaching summit (alpha*, d*) during outerMax!
  if (tOuter > 0.01) {
    const curAlpha = mix(0.45, S47_ALPHA_STAR, tOuter);
    const curVal = s47ThetaD(curAlpha);
    drawProbe2D(g, ax, curAlpha, curVal, {
      a: tOuter,
      vProgress: 1,
      hProgress: ease((tOuter - 0.55) / 0.45),
      color: P.gold,
      glow: 14,
    });
    if (tOuter > 0.7) {
      const topA = ease((tOuter - 0.7) / 0.3);
      g.tex(`\\textcolor{${P.gold}}{d^*}`, ax.x0 - 44, ax.py(S47_DUAL_STAR), 28, 'formula', {
        color: P.gold,
        a: topA,
        align: 'right',
        glow: 8,
      });
      g.tex(`\\textcolor{${P.purple}}{\\alpha^*}`, ax.px(S47_ALPHA_STAR), ax.y0 + 52, 26, 'formula', {
        color: P.purple,
        a: topA,
      });
    }
  }

  // BOTTOM-RIGHT EXPLANATION COLUMN (x: 1120..1845)
  const rx = 1485;
  g.line([1100, 290, 1100, 775], P.axis, 1.4, Math.max(intro * 0.35, tDefD) * 0.45, false, false);

  if (tDefD > 0.01) {
    const eqDefD = {latex: `\\textcolor{${P.purple}}{\\theta_D(\\alpha, \\beta)} = \\min_{\\textcolor{${P.cyan}}{w}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`}.latex;
    texFrame(g, eqDefD, rx, 368, 36, 'center', P.purple, tDefD * 0.58, {
      padX: 24,
      padY: 18,
      st: 1.8,
      glow: 8,
      main: true,
    });
    g.tex(eqDefD, rx, 368, 36, 'formula', {color: P.white, a: tDefD, write: tDefD});
    bilingualAnchor(g, 'Dual Function', '对偶下界函数', rx, 444, tDefD * 0.9, {
      size: 22,
      enColor: P.purple,
      zhColor: P.gloss,
    });
  }

  if (tInner > 0.1) {
    const infoA = ease((tInner - 0.1) / 0.5);
    bilingualAnchor(g, 'Pointwise Infimum', '仿射族逐点下确界', rx, 540, infoA * 0.92, {
      size: 23,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
    g.line([rx, 574, rx, 616], P.purple, 2.6, infoA * 0.85, true, false, false, 8);
    bilingualAnchor(g, 'Always Concave', '恒为向上拱起的凹函数', rx, 650, infoA * 0.95, {
      size: 24,
      enColor: P.purple,
      zhColor: P.white,
    });
  }

  if (tOuter > 0.15) {
    const maxA = ease((tOuter - 0.15) / 0.5);
    g.tex(
      `\\textcolor{${P.gold}}{d^*} = \\max_{\\textcolor{${P.purple}}{\\alpha_i \\ge 0},\\, \\textcolor{${P.gold}}{\\beta}} \\textcolor{${P.purple}}{\\theta_D(\\alpha, \\beta)}`,
      rx,
      742,
      34,
      'formula',
      {color: P.white, a: maxA, glow: 6},
    );
  }

  // Bottom anchors
  bilingualAnchor(g, 'Swap Min & Max', '对称翻转先后手', 585, 842, intro * 0.9, {
    size: 23,
    enColor: P.purple,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Dual Optimal Value', '对偶最优下界', rx, 842, Math.max(tDefD * 0.5, tDualOpt) * 0.92, {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 48: 3D Lagrangian Saddle Surface & Weak Duality (cinema3d.ts Hero #4)
// ---------------------------------------------------------------------------
function draw48Saddle3D(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tSaddle = on(b, 'saddleIntro', 66);
  const tValley = on(b, 'valleyW', 54);
  const tArch = on(b, 'archAlpha', 54);
  const tDualFirst = on(b, 'focus', 72);
  const tPrimalFirst = on(b, 'primalFirst', 72);
  const tWeak = on(b, 'weakDuality', 54);

  // Smoothly orbiting 3D camera showcasing the saddle in full perspective (clears bottom equation cleanly!)
  const progress = clamp(b.frame / b.row.frames);
  const cam = makeCam3D({
    yaw: mix(-0.74, -0.34, ease(progress)),
    pitch: 0.42 + 0.03 * Math.sin(progress * Math.PI * 2),
    dist: 5.75,
    cx: 650,
    cy: 348,
    scale: 840,
    target: [0, 0, -0.08],
  });

  // Base 3D reference floor grid at z = -1.15
  drawGrid3D(g, cam, {
    xRange: S48_W_RANGE,
    yRange: S48_A_RANGE,
    z: -1.15,
    stepX: 0.48,
    stepY: 0.45,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.65,
    st: 1.1,
    main: true,
  });

  // 3D Axes
  drawAxes3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.50, 1.50],
    zRange: [-1.15, 1.35],
    origin: [-1.42, -1.35, -1.15],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.78,
    st: 1.9,
    main: true,
  });

  // Axis tip labels in 3D projected space
  const pTipW = cam.project([1.70, -1.35, -1.15]);
  const pTipA = cam.project([-1.42, 1.72, -1.15]);
  const pTipZ = cam.project([-1.42, -1.35, 1.50]);
  if (pTipW.visible) g.tex('w', pTipW.x + 8, pTipW.y, 28, 'formula', {color: P.cyan, a: intro * 0.95, align: 'left'});
  if (pTipA.visible) g.tex('\\alpha \\ge 0', pTipA.x - 24, pTipA.y, 26, 'formula', {color: P.purple, a: intro * 0.95, align: 'right'});
  if (pTipZ.visible) g.tex('\\mathcal{L}(w, \\alpha)', pTipZ.x + 12, pTipZ.y - 10, 26, 'formula', {color: P.white, a: intro * 0.95, align: 'left'});

  // Painter-sorted translucent 3D Saddle Surface L(w, alpha) = 0.54 w^2 - 0.46 alpha^2
  if (tSaddle > 0.01) {
    drawSurface3D(g, cam, s48SaddleZ, S48_W_RANGE, S48_A_RANGE, {
      nu: 24,
      nv: 22,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: tSaddle * 0.58,
      shadeStrength: 0.52,
      yMaxScreen: 660,
      main: true,
    });
  }

  // Highlighted 3D Principal Curvature Slices:
  // 1) Convex valley along w (a = 0) — cyan luminous spine
  if (tValley > 0.01) {
    const valleyPts = s48CurveW(0, 60);
    drawCurve3D(g, cam, valleyPts, P.cyan, {st: 4.4, a: tValley, glow: 16, main: true});
    const vTip = cam.project(valleyPts[valleyPts.length - 1]);
    if (vTip.visible) {
      g.tex('\\text{valley } (w)', vTip.x + 14, vTip.y - 16, 22, 'formula', {
        color: P.cyan,
        a: tValley * 0.92,
        align: 'left',
      });
    }
  }

  // 2) Concave bridge arch along alpha (w = 0) — purple luminous spine
  if (tArch > 0.01) {
    const archPts = s48CurveAlpha(0, 60);
    drawCurve3D(g, cam, archPts, P.purple, {st: 4.4, a: tArch, glow: 16, main: true});
    const aTip = cam.project(archPts[0]);
    if (aTip.visible) {
      g.tex('\\text{arch } (\\alpha)', aTip.x - 16, aTip.y + 18, 22, 'formula', {
        color: P.purple,
        a: tArch * 0.92,
        align: 'right',
      });
    }
  }

  // 3) Interactive Game Probes on the 3D Saddle:
  // Dual-first probe (alpha chosen, adversary drops w to bottom of valley -> lower envelope d*)
  if (tDualFirst > 0.01) {
    const aPick = mix(-0.92, 0, ease(tDualFirst));
    const wWorst = 0;
    const zLow = s48SaddleZ(wWorst, aPick);
    const pDual = cam.project([wWorst, aPick, zLow]);
    const pDualFloor = cam.project([wWorst, aPick, -1.15]);
    if (pDual.visible && pDualFloor.visible) {
      g.line([pDualFloor.x, pDualFloor.y, pDual.x, pDual.y], P.purple, 2.2, tDualFirst * 0.72, false, false, true);
      drawGlowDot(g, pDual.x, pDual.y, 9, P.purple, {a: tDualFirst * (1 - 0.4 * tWeak), glow: 16});
    }
  }

  // Primal-first probe (w chosen, adversary pushes alpha to top of arch -> upper envelope p*)
  if (tPrimalFirst > 0.01) {
    const wPick = mix(0.95, 0, ease(tPrimalFirst));
    const aWorst = 0;
    const zHigh = s48SaddleZ(wPick, aWorst);
    const pPrimal = cam.project([wPick, aWorst, zHigh]);
    if (pPrimal.visible) {
      drawGlowDot(g, pPrimal.x, pPrimal.y, 9, P.cyan, {a: tPrimalFirst * (1 - 0.4 * tWeak), glow: 16});
    }
  }

  // Golden Minimax Saddle Jewel at (0, 0, 0)
  const pSaddle = cam.project([0, 0, 0]);
  const saddleA = Math.max(tArch * 0.75, tWeak);
  if (pSaddle.visible && saddleA > 0.01) {
    drawRing(g, pSaddle.x, pSaddle.y, 16, P.gold, {st: 2.8, a: saddleA, glow: 16});
    drawGlowDot(g, pSaddle.x, pSaddle.y, 7.5, P.gold, {a: saddleA, glow: 20});
  }

  // RIGHT SIDE: Weak Duality Vertical Height Ruler & Game Logic (x: 1210..1850, y: 120..650)
  const rx = 1525;
  const rulerX = 1320;
  const rulerTop = 185;
  const rulerBot = 595;
  const rulerA = Math.max(intro * 0.4, tDualFirst);

  if (rulerA > 0.01) {
    // Vertical height axis
    g.line([rulerX, rulerBot, rulerX, rulerTop], P.axis, 2.4, rulerA * 0.85, true, true);
    g.text('目标高度', rulerX, rulerTop - 26, 20, 'gloss', {color: P.gloss, a: rulerA * 0.85});

    // Breathing vertical positions for p* (upper ceiling) and d* (lower bound floor)
    const gapBreathe = 10 * Math.sin((b.frame / 60) * 1.8);
    const yP = 285 - gapBreathe * 0.5;
    const yD = 455 + gapBreathe * 0.5;

    // Shaded duality gap band (p* - d* >= 0)
    g.gradRect([rulerX - 18, yP, 36, yD - yP], P.cyan, P.purple, {
      dir: 'y',
      line: P.gold,
      st: 0,
      a: Math.max(tPrimalFirst * 0.45, tWeak * 0.55) * 0.42,
      main: true,
    });

    // p* ceiling marker (cyan)
    const pA = Math.max(rulerA * 0.5, tPrimalFirst);
    g.line([rulerX - 38, yP, rulerX + 125, yP], P.cyan, 3.4, pA, false, true, false, 12);
    drawGlowDot(g, rulerX, yP, 8.5, P.cyan, {a: pA, glow: 16});
    g.tex(`\\textcolor{${P.cyan}}{p^*} = \\min_w \\max_{\\alpha,\\beta} \\mathcal{L}`, rulerX + 142, yP, 28, 'formula', {
      color: P.white,
      a: pA,
      align: 'left',
    });
    g.text('对手先定 w · 你往上顶', rulerX + 142, yP + 36, 20, 'gloss', {
      color: P.cyan,
      a: tPrimalFirst * 0.85,
      align: 'left',
    });

    // d* lower bound marker (purple)
    const dA = Math.max(rulerA * 0.5, tDualFirst);
    g.line([rulerX - 38, yD, rulerX + 125, yD], P.purple, 3.4, dA, false, true, false, 12);
    drawGlowDot(g, rulerX, yD, 8.5, P.purple, {a: dA, glow: 16});
    g.tex(`\\textcolor{${P.purple}}{d^*} = \\max_{\\alpha,\\beta} \\min_w \\mathcal{L}`, rulerX + 142, yD, 28, 'formula', {
      color: P.white,
      a: dA,
      align: 'left',
    });
    g.text('你先定乘子 · 对手往下砸', rulerX + 142, yD + 36, 20, 'gloss', {
      color: P.purple,
      a: tDualFirst * 0.85,
      align: 'left',
    });

    // Vertical gap bracket with gold inequality label
    const gapMidY = (yP + yD) * 0.5;
    g.line([rulerX - 58, yP + 8, rulerX - 58, yD - 8], P.gold, 2.2, Math.max(tPrimalFirst * 0.6, tWeak), false, false, true);
    g.tex(`d^* \\le p^*`, rulerX - 76, gapMidY, 27, 'formula', {
      color: P.gold,
      a: Math.max(tPrimalFirst * 0.6, tWeak),
      align: 'right',
      glow: 8,
    });
    texWithGloss(g, '对偶间隙', `p^* - d^* \\ge 0`, rx + 65, gapMidY, 22, {
      glossColor: P.gloss,
      texColor: P.gold,
      a: tWeak * 0.92,
    });
  }

  // BOTTOM GRAND WEAK DUALITY INEQUALITY (spanning cleanly at y = 748)
  if (tWeak > 0.01) {
    const eqWeak = `\\textcolor{${P.purple}}{d^*} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\min_{\\textcolor{${P.cyan}}{w}} \\mathcal{L} \\;\\; \\textcolor{${P.gold}}{\\le} \\;\\; \\min_{\\textcolor{${P.cyan}}{w}} \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\mathcal{L} = \\textcolor{${P.cyan}}{p^*}`;
    texFrame(g, eqWeak, 960, 742, 36, 'center', P.gold, tWeak * 0.82, {
      padX: 30,
      padY: 18,
      st: 2.0,
      glow: 12,
      main: true,
    });
    g.tex(eqWeak, 960, 742, 36, 'formula', {
      color: P.white,
      a: tWeak,
      write: tWeak,
      glow: 4,
    });
  }

  // Bottom bilingual anchors
  bilingualAnchor(g, '3D Lagrangian Saddle', '三维拉格朗日鞍面', 480, 842, intro * 0.9, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Weak Duality Always Holds', '弱对偶恒成立', 1440, 842, Math.max(tDualFirst * 0.5, tWeak) * 0.92, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ---------------------------------------------------------------------------
// Scene 49: Scholarly Warm Paper Card #3 — Strong Duality & Slater's Condition
// (#F2F1EC warm paper, 1px #C8C6BE border, width 84%, bottom y=860, Ma & Ng §6.5)
// ---------------------------------------------------------------------------
function draw49SlaterPaper(g: Stage, b: Clock): void {
  const aCard = b.intro(0.55) * b.exit(0.45);
  const tStrong = on(b, 'strongIntro', 48);
  const tHead = on(b, 'slaterHeader', 42);
  const tC1 = on(b, 'cond1', 42);
  const tC2 = on(b, 'cond2', 42);
  const tC3 = on(b, 'cond3', 42);
  const tConc = on(b, 'conclusion', 48);

  // Scholarly Warm Paper Card: [154, 104, 1612, 752] -> width = 84.0%, height = 84.5% (<= 86%), bottom = 856 (<= 860)
  const px = 154;
  const py = 104;
  const pw = 1612;
  const ph = 752;
  g.paper([px, py, pw, ph], aCard);

  const innerL = px + 68;
  const innerR = px + pw - 68;
  const ink = P.bg; // #000000 crisp scholarly ink on #F2F1EC warm paper

  // Top Monograph Header
  g.text('THEOREM · STRONG DUALITY & SLATER CONDITION', innerL, py + 46, 21, 'anchor', {
    color: P.axis,
    a: aCard,
    align: 'left',
    weight: 700,
  });
  g.text('强对偶定理与 Slater 充分条件', innerR, py + 46, 25, 'anchor', {
    color: ink,
    a: aCard,
    align: 'right',
    weight: 700,
  });
  g.line([innerL, py + 78, innerR, py + 78], P.axis, 1.5, aCard * 0.75, false, false);

  // Weak Duality Baseline Row
  const yWeak = py + 130;
  g.text('弱对偶恒成立', innerL, yWeak, 22, 'anchor', {
    color: P.axis,
    a: Math.max(aCard * 0.7, tStrong),
    align: 'left',
    weight: 700,
  });
  g.tex(`d^* = \\max_{\\alpha, \\beta : \\, \\alpha_i \\ge 0} \\min_{w} \\mathcal{L}(w, \\alpha, \\beta) \\;\\le\\; \\min_{w} \\max_{\\alpha, \\beta : \\, \\alpha_i \\ge 0} \\mathcal{L}(w, \\alpha, \\beta) = p^*`, (innerL + 170 + innerR) * 0.5, yWeak, 31, 'formula', {color: ink, a: aCard});
  g.line([innerL, py + 178, innerR, py + 178], P.axis, 1.0, aCard * 0.45, false, false, true);

  // Section Intro: Three Slater Sufficient Conditions
  const headA = Math.max(aCard * 0.5, tHead) * aCard;
  g.text('Slater 充分条件（满足以下三条，对偶间隙严格归零）：', innerL, py + 218, 23, 'anchor', {
    color: ink,
    a: headA,
    align: 'left',
    weight: 700,
  });

  // Condition 1: f and g_i are convex
  const y1 = py + 280;
  const a1 = tC1 * aCard;
  if (a1 > 0.01) {
    g.gradRect([innerL, y1 - 22, 6, 44], P.blue, P.cyan, {dir: 'y', line: P.blue, st: 0, a: a1, main: false});
    g.text('01 · 凸性条件', innerL + 26, y1, 23, 'anchor', {color: ink, a: a1, align: 'left', weight: 700});
    g.tex(`f(w) \\;\\text{ and }\\; g_i(w) \\;\\; (i = 1, \\dots, k) \\;\\text{ are convex functions}`, innerL + 260, y1, 30, 'formula', {color: ink, a: a1, align: 'left', write: tC1});
  }

  // Condition 2: h_i(w) = a_i^T w + b_i are affine
  const y2 = py + 360;
  const a2 = tC2 * aCard;
  if (a2 > 0.01) {
    g.gradRect([innerL, y2 - 22, 6, 44], P.purple, P.magenta, {dir: 'y', line: P.purple, st: 0, a: a2, main: false});
    g.text('02 · 仿射等式', innerL + 26, y2, 23, 'anchor', {color: ink, a: a2, align: 'left', weight: 700});
    g.tex(`h_i(w) = a_i^T w + b_i \\;\\; (i = 1, \\dots, l) \\;\\text{ are affine}`, innerL + 260, y2, 30, 'formula', {color: ink, a: a2, align: 'left', write: tC2});
  }

  // Condition 3: Strict feasibility (Slater)
  const y3 = py + 440;
  const a3 = tC3 * aCard;
  if (a3 > 0.01) {
    g.gradRect([innerL, y3 - 22, 6, 44], P.green, P.blue, {dir: 'y', line: P.green, st: 0, a: a3, main: false});
    g.text('03 · 严格可行', innerL + 26, y3, 23, 'anchor', {color: ink, a: a3, align: 'left', weight: 700});
    g.tex(`\\exists\\, w \\;\\text{ such that }\\; g_i(w) < 0 \\quad \\forall\\, i = 1, \\dots, k`, innerL + 260, y3, 30, 'formula', {color: ink, a: a3, align: 'left', write: tC3});
  }

  // Strong Duality Conclusion Box (crisp hollow dark frame + green left margin accent, zero \boxed{})
  const aConc = tConc * aCard;
  if (aConc > 0.01) {
    const bx = innerL;
    const by = py + 510;
    const bw = innerR - innerL;
    const bh = 148;
    g.rect([bx, by, bw, bh], ink, 2.0, aConc * 0.88, true, false);
    g.gradRect([bx, by, 8, bh], P.green, P.blue, {dir: 'y', line: P.green, st: 0, a: aConc, main: false});

    g.text('Strong Duality & Optimal Saddle Point · 强对偶闭环成立', 960, by + 38, 22, 'anchor', {
      color: P.axis,
      a: aConc,
      weight: 700,
    });
    g.tex(`\\exists\\, (w^*, \\alpha^*, \\beta^*) : \\qquad p^* \\;=\\; d^* \\;=\\; \\mathcal{L}(w^*, \\alpha^*, \\beta^*)`, 960, by + 100, 38, 'formula', {color: ink, a: aConc, write: tConc});
  }

  // Bottom-right scholarly citation
  g.text('Ma & Ng, CS229 Notes §6.5', innerR, py + ph - 36, 20, 'source', {
    color: P.axis,
    a: aCard,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 50: SVM Satisfies Slater's Conditions — Three Luminous Light-Rails
// ---------------------------------------------------------------------------
function draw50SvmSlater(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.45);
  const tR1 = on(b, 'rail1', 42);
  const tR2 = on(b, 'rail2', 42);
  const tR3 = on(b, 'rail3', 42);
  const tScale = on(b, 'rail3', 135);
  const tSeal = on(b, 'sealed', 48);

  // Horizontal verification rails at y = 175, 385, 595 (pure black velvet, ZERO card boxes!)
  const nodeX = 148;
  const eqX = 220;
  const railLeft = 104;
  const railRight = 1816;

  // --- RAIL 1: Convex Objective f(w) = 1/2 ||w||^2, Hessian = I >= 0 ---
  const y1 = 178;
  const a1 = Math.max(intro * 0.35, tR1);
  g.line([railLeft, y1 + 88, railRight, y1 + 88], P.axis, 1.2, intro * 0.35, false, true);
  if (tR1 > 0.01) {
    g.line([railLeft, y1 + 88, mix(railLeft, railRight, tR1), y1 + 88], P.green, 2.4, tR1 * 0.72, false, true, false, 8);
  }
  drawCheckNode(g, nodeX, y1, 24, tR1, intro);
  if (tR1 > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{f(w) = \\tfrac{1}{2}\\|w\\|^2} \\;\\;\\Longrightarrow\\;\\; \\nabla^2 f(w) = \\textcolor{${P.green}}{I \\succeq 0}`, eqX, y1 - 12, 36, 'formula', {color: P.white, a: tR1, align: 'left', write: tR1});
    bilingualAnchor(g, 'Strictly Convex Objective', 'Hessian 单位阵严格凸', eqX, y1 + 46, tR1 * 0.9, {
      size: 21,
      enColor: P.cyan,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // Rail 1 Miniature Vignette: Crisp 3x3 Identity Matrix I (x: 1475..1745)
  if (a1 > 0.01) {
    const mx = 1610;
    const my = y1 + 6;
    drawBracket(g, mx - 88, my - 60, my + 60, 'left', {color: P.green, st: 2.6, a: a1, hook: 14, glow: 8});
    drawBracket(g, mx + 88, my - 60, my + 60, 'right', {color: P.green, st: 2.6, a: a1, hook: 14, glow: 8});
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cx = mx + (c - 1) * 52;
        const cy = my + (r - 1) * 38;
        const diag = r === c;
        if (diag) {
          g.dot(cx, cy, 14, P.green, a1 * 0.22, false, 8);
          g.text('1', cx, cy, 26, 'number', {color: P.green, a: a1, weight: 700});
        } else {
          g.text('0', cx, cy, 24, 'number', {color: P.axis, a: a1 * 0.72});
        }
      }
    }
  }

  // --- RAIL 2: Affine Inequality Constraints g_i(w,b), No Equalities ---
  const y2 = 388;
  const a2 = Math.max(intro * 0.35, tR2);
  g.line([railLeft, y2 + 88, railRight, y2 + 88], P.axis, 1.2, intro * 0.35, false, true);
  if (tR2 > 0.01) {
    g.line([railLeft, y2 + 88, mix(railLeft, railRight, tR2), y2 + 88], P.green, 2.4, tR2 * 0.72, false, true, false, 8);
  }
  drawCheckNode(g, nodeX, y2, 24, tR2, intro);
  if (tR2 > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{g_i(w, b) = 1 - y^{(i)}(w^T x^{(i)} + b)} \\;\\; (\\text{affine, } l = 0)`, eqX, y2 - 12, 34, 'formula', {color: P.white, a: tR2, align: 'left', write: tR2});
    bilingualAnchor(g, 'Affine Constraints · Convex', '仿射线性约束且无等式', eqX, y2 + 46, tR2 * 0.9, {
      size: 21,
      enColor: P.purple,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // Rail 2 Miniature Vignette: Straight Affine Half-Space Plane (x: 1475..1745)
  if (a2 > 0.01) {
    const vx0 = 1485;
    const vx1 = 1735;
    const vy0 = y2 - 58;
    const vy1 = y2 + 66;
    // Feasible half-space translucent green triangle/quad
    g.poly(
      [
        [vx0, vy1],
        [vx1, vy0 + 18],
        [vx1, vy1],
      ],
      {fill: P.green, a: a2 * 0.9, fillAlpha: 0.18, main: false},
    );
    g.line([vx0, vy1, vx1, vy0 + 18], P.purple, 3.4, a2, false, true, false, 10);
    // Normal vector pointing into feasible half-space
    const midX = (vx0 + vx1) * 0.5;
    const midY = (vy1 + vy0 + 18) * 0.5;
    g.line([midX, midY, midX + 24, midY + 34], P.green, 2.6, a2, true, false, false, 8);
    g.tex('g_i \\le 0', midX + 82, midY + 46, 22, 'formula', {color: P.green, a: a2});
  }

  // --- RAIL 3: Strict Feasibility (Slater Rescaling on Separable Data) ---
  const y3 = 598;
  const a3 = Math.max(intro * 0.35, tR3);
  g.line([railLeft, y3 + 88, railRight, y3 + 88], P.axis, 1.2, intro * 0.35, false, true);
  if (tR3 > 0.01) {
    g.line([railLeft, y3 + 88, mix(railLeft, railRight, tR3), y3 + 88], P.green, 2.4, tR3 * 0.72, false, true, false, 8);
  }
  drawCheckNode(g, nodeX, y3, 24, tR3, intro);
  if (tR3 > 0.01) {
    g.tex(`(w, b) \\mapsto (c w, c b) \\implies y^{(i)}(w^T x^{(i)} + b) > 1 \\;\\; (\\textcolor{${P.green}}{g_i < 0})`, eqX, y3 - 12, 33, 'formula', {color: P.white, a: tR3, align: 'left', write: tR3});
    bilingualAnchor(g, 'Slater Strict Feasibility', '同乘大常数令所有约束严格小于 0', eqX, y3 + 46, tR3 * 0.9, {
      size: 21,
      enColor: P.green,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // Rail 3 Miniature Vignette: Separable Data with Expanding Margin Rescaling (x: 1475..1745)
  if (a3 > 0.01) {
    const cx = 1610;
    const cy = y3 + 4;
    const sc = 72;
    // Separating hyperplane w^T x = 0 (slope dy/dx = -0.78/0.62)
    const dirX = 0.62;
    const dirY = -0.78;
    const norX = 0.78;
    const norY = 0.62;
    // Unit margin lines shrink relative to rescaled points (or equivalently margin corridor tightens around boundary so all points sit strictly outside |margin| > 1!)
    const marginGap = mix(0.68, 0.28, tScale) * sc;
    g.line([cx - dirX * 82, cy + dirY * 82, cx + dirX * 82, cy - dirY * 82], P.gold, 2.8, a3, false, true, false, 10);
    g.line(
      [cx - dirX * 72 + norX * marginGap, cy + dirY * 72 - norY * marginGap, cx + dirX * 72 + norX * marginGap, cy - dirY * 72 - norY * marginGap],
      P.green,
      1.8,
      a3 * 0.85,
      false,
      false,
      true,
    );
    g.line(
      [cx - dirX * 72 - norX * marginGap, cy + dirY * 72 + norY * marginGap, cx + dirX * 72 - norX * marginGap, cy - dirY * 72 + norY * marginGap],
      P.green,
      1.8,
      a3 * 0.85,
      false,
      false,
      true,
    );

    // Positive (+1) & Negative (-1) separable points gaining green Slater halos as rescaling kicks in
    for (const [px, py] of S50_POS_PTS) {
      const sx = cx + px * sc;
      const sy = cy - py * sc;
      if (tScale > 0.35) {
        drawRing(g, sx, sy, 10, P.green, {st: 1.8, a: ease((tScale - 0.35) / 0.65) * 0.85, glow: 8});
      }
      drawGlowDot(g, sx, sy, 5.5, P.cyan, {a: a3, glow: 10});
    }
    for (const [px, py] of S50_NEG_PTS) {
      const sx = cx + px * sc;
      const sy = cy - py * sc;
      if (tScale > 0.35) {
        drawRing(g, sx, sy, 10, P.green, {st: 1.8, a: ease((tScale - 0.35) / 0.65) * 0.85, glow: 8});
      }
      drawCross(g, sx, sy, 5.5, P.coral, {st: 2.6, a: a3, glow: 8});
    }
  }

  // --- BOTTOM CONVERGENCE SEAL: d* = p* = L(w*, b*, alpha*) ---
  if (tSeal > 0.01) {
    // Luminous energy threads converging from left check rail into golden seal
    g.bezier([nodeX, y3 + 28], [nodeX, 785], [340, 785], [470, 785], P.green, {
      st: 2.6,
      a: tSeal * 0.85,
      t: tSeal,
      arrow: true,
      glow: 12,
    });
    g.bezier([railRight - 40, y3 + 88], [railRight - 40, 785], [1580, 785], [1450, 785], P.gold, {
      st: 2.6,
      a: tSeal * 0.85,
      t: tSeal,
      arrow: true,
      glow: 12,
    });

    const eqSeal = `\\textcolor{${P.green}}{\\text{Slater Verified}} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{d^*} \\;=\\; \\textcolor{${P.cyan}}{p^*} \\;=\\; \\mathcal{L}(\\textcolor{${P.gold}}{w^*, b^*, \\alpha^*})`;
    texFrame(g, eqSeal, 960, 785, 38, 'center', P.gold, tSeal * 0.9, {
      padX: 34,
      padY: 18,
      st: 2.4,
      glow: 16,
      main: true,
    });
    g.tex(eqSeal, 960, 785, 38, 'formula', {
      color: P.white,
      a: tSeal,
      write: tSeal,
      glow: 6,
    });
  }
}

const scenes: Record<string, Draw> = {
  l06_41_equality_lagrange_multipliers: draw41EqualityLagrange,
  l06_42_general_primal_problem: draw42GeneralPrimal,
  l06_43_generalized_lagrangian: draw43GeneralizedLagrangian,
  l06_44_primal_barrier_theta_p: draw44PrimalBarrier,
  l06_45_feasible_collapse_to_fw: draw45FeasibleCollapse,
  l06_46_primal_min_max_equivalence: draw46PrimalMinMax,
  l06_47_flip_to_dual_problem: draw47FlipToDual,
  l06_48_3d_saddle_weak_duality: draw48Saddle3D,
  l06_49_primal_dual_minimax_inequality: draw49SlaterPaper,
  l06_50_svm_satisfies_slater: draw50SvmSlater,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
