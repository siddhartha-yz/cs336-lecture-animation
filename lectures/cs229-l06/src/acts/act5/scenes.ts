// CS229-L06 Act 5 (Scenes 41–50): Lagrange Duality, Min-Max Saddle & Slater Strong Duality.
// True 3Blue1Brown v4 Pure-English Standard: zero on-screen CJK, zero bottom banners,
// zero idle camera/sine jitter, 300gsm archival cotton paper plate (#49), unified g.tex, zero hard cuts.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  SAFE,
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
  phaseSwap,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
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
  const intro = b.intro(0.5);
  const tMin = on(b, 'minObj', 48);
  const tCurve = on(b, 'eqCurve', 54);
  const tLag = on(b, 'lagrange', 54);
  const tPart = on(b, 'partial', 48);
  const tTan = on(b, 'tangent', 48);

  // Left 2D contour stage: generous pure-geometry canvas x in [105..895], y in [105..805]
  const ax = createAxes2D({
    x0: 105,
    y0: 805,
    x1: 895,
    y1: 105,
    xRange: [-2.8, 2.8],
    yRange: [-2.15, 2.15],
  });

  const ox = ax.px(0);
  const oy = ax.py(0);
  g.line([ax.x0, oy, ax.x1, oy], P.axis, 1.6, intro * 0.52, true, true);
  g.line([ox, ax.y0, ox, ax.y1], P.axis, 1.6, intro * 0.52, true, true);
  g.tex('w_1', ax.x1 - 8, oy + 28, 26, 'formula', {color: P.gloss, a: intro * 0.85, align: 'right'});
  g.tex('w_2', ox + 26, ax.y1 + 14, 26, 'formula', {color: P.gloss, a: intro * 0.85, align: 'left'});

  // Concentric objective ellipses f(w) = c
  const cScreen: Point = [ax.px(S41.center[0]), ax.py(S41.center[1])];
  S41.levels.forEach((lvl, idx) => {
    const wave = ease(tMin * 1.45 - idx * 0.08);
    if (wave <= 0.01) return;
    const pts = S41.ellipsePts(lvl, 96).map(([wx, wy]): Point => [ax.px(wx), ax.py(wy)]);
    const isActiveLevel = idx === 3;
    const baseCol = idx <= 2 ? P.cyan : P.blue;
    if (isActiveLevel) {
      const [cA, gA] = crossfade(tTan);
      if (cA > 0.01) g.path(pts, P.cyan, 2.8, wave * 0.84 * cA, true, false, 6);
      if (gA > 0.01) g.path(pts, P.gold, 3.6, wave * 0.96 * gA, true, false, 14);
    } else {
      g.path(pts, baseCol, 2.1, wave * mix(0.76, 0.34, idx / 5), true, false, idx === 0 ? 8 : 0);
    }
  });
  drawGlowDot(g, cScreen[0], cScreen[1], 6, P.cyan, {a: tMin * 0.9, glow: 12});
  g.tex('f(w)', cScreen[0] - 62, cScreen[1] - 82, 28, 'formula', {
    color: P.cyan,
    a: tMin * 0.94,
    align: 'right',
  });

  // Smooth purple equality constraint curve h(w) = 0
  const curvePts: Point[] = [];
  const segs = 96;
  for (let i = 0; i <= segs; i++) {
    const s = mix(-2.2, 2.1, i / segs);
    const [wx, wy] = S41.constraintPt(s);
    const sx = ax.px(wx);
    const sy = ax.py(wy);
    if (sx >= ax.x0 - 8 && sx <= ax.x1 + 8 && sy >= ax.y1 - 8 && sy <= ax.y0 + 8) {
      curvePts.push([sx, sy]);
    }
  }
  drawPartialPath(g, curvePts, tCurve, P.purple, 4.0, tCurve * 0.96, {main: true, glow: 14});
  if (curvePts.length > 4) {
    const tip = curvePts[curvePts.length - 1];
    g.tex('h(w) = 0', Math.min(ax.x1 - 12, tip[0] + 6), Math.max(ax.y1 + 28, tip[1] - 32), 28, 'formula', {
      color: P.purple,
      a: ease((tCurve - 0.5) / 0.5),
      align: 'right',
    });
  }

  // Exact tangent point w*, dashed common tangent line, and antiparallel gradients
  const starS: Point = [ax.px(S41.wStar[0]), ax.py(S41.wStar[1])];
  if (tTan > 0.01) {
    const tWorldA: Point = [S41.wStar[0] - S41.tUnit[0] * 1.18, S41.wStar[1] - S41.tUnit[1] * 1.18];
    const tWorldB: Point = [S41.wStar[0] + S41.tUnit[0] * 1.18, S41.wStar[1] + S41.tUnit[1] * 1.18];
    const taS: Point = [ax.px(tWorldA[0]), ax.py(tWorldA[1])];
    const tbS: Point = [ax.px(tWorldB[0]), ax.py(tWorldB[1])];
    g.line(
      [mix(starS[0], taS[0], tTan), mix(starS[1], taS[1], tTan), mix(starS[0], tbS[0], tTan), mix(starS[1], tbS[1], tTan)],
      P.gold,
      1.9,
      tTan * 0.68,
      false,
      false,
      true,
    );

    const nfWorld: Point = [S41.wStar[0] + S41.nUnit[0] * 0.95, S41.wStar[1] + S41.nUnit[1] * 0.95];
    const nhWorld: Point = [S41.wStar[0] - S41.nUnit[0] * 0.88, S41.wStar[1] - S41.nUnit[1] * 0.88];
    const nfS: Point = [ax.px(nfWorld[0]), ax.py(nfWorld[1])];
    const nhS: Point = [ax.px(nhWorld[0]), ax.py(nhWorld[1])];

    g.line(
      [starS[0], starS[1], mix(starS[0], nfS[0], tTan), mix(starS[1], nfS[1], tTan)],
      P.cyan,
      3.8,
      tTan,
      true,
      true,
      false,
      12,
    );
    g.line(
      [starS[0], starS[1], mix(starS[0], nhS[0], tTan), mix(starS[1], nhS[1], tTan)],
      P.purple,
      3.8,
      tTan,
      true,
      true,
      false,
      12,
    );

    g.tex('\\nabla f(w^*)', nfS[0] + 20, nfS[1] + 26, 27, 'formula', {
      color: P.cyan,
      a: tTan,
      align: 'left',
    });
    g.tex('\\nabla h(w^*)', nhS[0] + 6, nhS[1] - 34, 27, 'formula', {
      color: P.purple,
      a: tTan,
      align: 'center',
    });

    drawRing(g, starS[0], starS[1], 14 * tTan, P.gold, {st: 2.8, a: tTan * 0.95, glow: 14});
    drawGlowDot(g, starS[0], starS[1], 6.5 * tTan, P.gold, {a: tTan, glow: 16});
    g.tex('w^*', starS[0] + 28, starS[1] - 28, 28, 'formula', {
      color: P.gold,
      a: tTan,
      align: 'left',
    });
    g.text('Tangent Gradients', ax.x0 + 185, ax.y0 - 20, 22, 'anchor', {
      color: P.gold,
      a: tTan * 0.86,
      align: 'center',
    });
  }

  // Subtle vertical luminous divider
  g.line([956, 120, 956, 795], P.axis, 1.4, intro * 0.4, false, false);

  // Right derivation stage (x in [1015..1845])
  const rx = 1420;
  if (tMin > 0.01) {
    g.tex(`\\min_{\\textcolor{${P.cyan}}{w}} \\; \\textcolor{${P.cyan}}{f(w)} \\qquad \\text{s.t.} \\quad \\textcolor{${P.purple}}{h_i(w) = 0}, \\;\\; i = 1, \\dots, l`,
      rx,
      198,
      33,
      'formula',
      {color: P.white, a: tMin * 0.92, write: tMin},
    );
  }

  if (tLag > 0.01) {
    const eqL = {latex: `\\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.gold}}{\\beta}) = \\textcolor{${P.cyan}}{f(w)} + \\sum_{i=1}^{l} \\textcolor{${P.gold}}{\\beta_i} \\textcolor{${P.purple}}{h_i(w)}`}.latex;
    texFrame(g, eqL, rx, 392, 44, 'center', P.gold, tLag * 0.68, {
      padX: 30,
      padY: 24,
      st: 1.9,
      glow: 10,
      main: true,
    });
    g.tex(eqL, rx, 392, 44, 'formula', {color: P.white, a: tLag, write: tLag, glow: 4});
    g.text('Equality Lagrangian', rx, 510, 22, 'anchor', {
      color: P.gold,
      a: tLag * 0.82,
    });
  }

  if (tPart > 0.01) {
    g.tex(`\\frac{\\partial \\mathcal{L}}{\\partial \\textcolor{${P.cyan}}{w_i}} = 0, \\qquad \\frac{\\partial \\mathcal{L}}{\\partial \\textcolor{${P.gold}}{\\beta_i}} = 0`,
      rx,
      614,
      40,
      'formula',
      {color: P.white, a: tPart, write: tPart},
    );
  }

  if (tTan > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\nabla f(w^*)} = -\\textcolor{${P.gold}}{\\beta^*} \\textcolor{${P.purple}}{\\nabla h(w^*)}`,
      rx,
      746,
      36,
      'formula',
      {color: P.white, a: tTan, write: tTan, glow: 6},
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 42: General Primal Optimization Problem & SVM Standard-Form Alignment
// ---------------------------------------------------------------------------
function draw42GeneralPrimal(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tIneq = on(b, 'ineqIntro', 42);
  const tPrimal = on(b, 'primalForm', 48);
  const tGi = on(b, 'focus', 42);
  const tHi = on(b, 'hiCue', 42);
  const tSvm = on(b, 'svmStart', 42);
  const tShift = on(b, 'svmShift', 48);

  // LEFT HALF: General Primal Problem + Large 2D Feasible Half-Space Geometry
  const lx = 475;
  if (tPrimal > 0.01) {
    g.text('Primal Problem', lx, 88, 22, 'anchor', {color: P.cyan, a: tPrimal * 0.78});
    g.tex(`\\min_{\\textcolor{${P.cyan}}{w}} \\;\\; \\textcolor{${P.cyan}}{f(w)}`, lx, 148, 42, 'formula', {
      color: P.white,
      a: tPrimal,
      write: tPrimal,
    });
  }
  if (tGi > 0.01) {
    g.tex(`\\text{s.t.} \\quad \\textcolor{${P.purple}}{g_i(w) \\le 0}, \\quad i = 1, \\dots, k`, lx, 236, 35, 'formula', {
      color: P.white,
      a: tGi,
      write: tGi,
    });
  }
  if (tHi > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{h_i(w) = 0}, \\quad i = 1, \\dots, l`, lx + 36, 312, 35, 'formula', {
      color: P.white,
      a: tHi,
      write: tHi,
    });
  }

  // Left-bottom 2D Feasible Domain Visualizer (x: 110..850, y: 392..825)
  const ax = createAxes2D({
    x0: 110,
    y0: 825,
    x1: 850,
    y1: 392,
    xRange: [-2.6, 2.6],
    yRange: [-1.85, 1.85],
  });
  const mapPt = ([x, y]: Point): Point => [ax.px(x), ax.py(y)];

  g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.axis, 1.3, intro * 0.4, false, true);
  g.line([ax.px(0), ax.y0, ax.px(0), ax.y1], P.axis, 1.3, intro * 0.4, false, true);

  const polyPts = S42_FEASIBLE.poly.map(mapPt);
  g.poly(polyPts, {
    fill: P.green,
    line: P.green,
    st: 1.5,
    a: Math.max(intro * 0.35, tGi) * 0.92,
    fillAlpha: 0.17,
    main: true,
  });

  // Objective contours inside left stage
  const cX = ax.px(-0.8);
  const cY = ax.py(-0.2);
  for (let k = 1; k <= 4; k++) {
    const pts: Point[] = [];
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2;
      pts.push([cX + Math.cos(th) * (k * 48), cY + Math.sin(th) * (k * 34)]);
    }
    g.path(pts, P.cyan, 1.7, intro * mix(0.68, 0.28, (k - 1) / 3), true, false);
  }

  const [g1a, g1b] = S42_FEASIBLE.g1Line.map(mapPt);
  const [g2a, g2b] = S42_FEASIBLE.g2Line.map(mapPt);
  const gAlpha = Math.max(intro * 0.4, tGi);
  g.line([g1a[0], g1a[1], g1b[0], g1b[1]], P.purple, 3.2, gAlpha, false, true, false, 8);
  g.line([g2a[0], g2a[1], g2b[0], g2b[1]], P.purple, 3.2, gAlpha, false, true, false, 8);
  g.tex('g_1(w) \\le 0', g1b[0] + 22, g1b[1] + 24, 25, 'formula', {
    color: P.purple,
    a: gAlpha,
    align: 'left',
  });
  g.tex('g_2(w) \\le 0', g2b[0] - 10, g2b[1] - 34, 25, 'formula', {
    color: P.purple,
    a: gAlpha,
    align: 'right',
  });

  const [ha, hb] = S42_FEASIBLE.hLine.map(mapPt);
  if (tHi > 0.01) {
    g.line(
      [ha[0], ha[1], mix(ha[0], hb[0], tHi), mix(ha[1], hb[1], tHi)],
      P.gold,
      3.4,
      tHi * 0.95,
      false,
      true,
      false,
      10,
    );
    g.tex('h_1(w) = 0', hb[0] - 6, hb[1] + 46, 25, 'formula', {
      color: P.gold,
      a: tHi,
      align: 'right',
    });
    const optS = mapPt(S42_FEASIBLE.optPt);
    drawGlowDot(g, optS[0], optS[1], 7.0 * tHi, P.green, {a: tHi, glow: 14});
  }

  // RIGHT HALF: SVM Margin Inequality Morph -> Standard Form g_i(w,b) <= 0
  const rx = 1405;
  g.line([928, 115, 928, 825], P.axis, 1.4, intro * 0.42, false, false);

  const svmOrigA = Math.max(tIneq * 0.85, tSvm);
  if (svmOrigA > 0.01) {
    const eqOrig = {latex: `y^{(i)}\\big(\\textcolor{${P.cyan}}{w}^T x^{(i)} + \\textcolor{${P.cyan}}{b}\\big) \\ge \\textcolor{${P.gold}}{1}`}.latex;
    texFrame(g, eqOrig, rx, 206, 38, 'center', P.cyan, svmOrigA * 0.54, {
      padX: 28,
      padY: 18,
      st: 1.7,
      dashed: true,
      glow: 6,
      main: true,
    });
    g.tex(eqOrig, rx, 206, 38, 'formula', {
      color: P.white,
      a: svmOrigA,
      write: tIneq,
    });
    g.text('SVM Margin', rx, 282, 22, 'anchor', {color: P.cyan, a: svmOrigA * 0.82});
  }

  if (tShift > 0.01) {
    g.zoomRibbon([rx - 225, rx + 225, 320], [rx - 305, rx + 305, 456], P.cyan, {
      fill2: P.purple,
      line: P.purple,
      st: 1.9,
      a: tShift * 0.86,
      fillAlpha: 0.22,
      t: tShift,
      main: true,
      glow: 8,
    });

    g.tex(`\\textcolor{${P.gold}}{1} - y^{(i)}\\big(\\textcolor{${P.cyan}}{w}^T x^{(i)} + \\textcolor{${P.cyan}}{b}\\big) \\le \\textcolor{${P.purple}}{0}`,
      rx,
      516,
      38,
      'formula',
      {color: P.white, a: tShift, write: tShift},
    );

    const tFinal = ease((tShift - 0.35) / 0.65);
    if (tFinal > 0.01) {
      const eqAligned = {latex: `\\textcolor{${P.purple}}{g_i(w, b)} = 1 - y^{(i)}\\big(w^T x^{(i)} + b\\big) \\textcolor{${P.purple}}{\\le 0}`}.latex;
      texFrame(g, eqAligned, rx, 678, 38, 'center', P.green, tFinal * 0.86, {
        padX: 28,
        padY: 22,
        st: 2.3,
        glow: 12,
        main: true,
      });
      g.tex(eqAligned, rx, 678, 38, 'formula', {
        color: P.white,
        a: tFinal,
        write: 1,
        glow: 4,
      });
      g.text('SVM Alignment', rx, 762, 22, 'anchor', {color: P.green, a: tFinal * 0.85});

      g.bezier(
        [rx - 352, 678],
        [940, 585],
        [940, 272],
        [lx + 245, 236],
        P.green,
        {st: 2.5, a: tFinal * 0.84, t: tFinal, arrow: true, dashed: true, glow: 8},
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 43: Generalized Lagrangian & Multiplier Sign Domains (Eq. 6.1)
// ---------------------------------------------------------------------------
function draw43GeneralizedLagrangian(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tDef = on(b, 'defL', 60);
  const tG = on(b, 'termG', 42);
  const tH = on(b, 'termH', 42);
  const tBeta = on(b, 'betaAxis', 42);
  const tBetaGlide = on(b, 'betaAxis', 150);
  const tAlpha = on(b, 'alphaAxis', 42);
  const tAlphaGlide = on(b, 'alphaAxis', 150);
  const tMagic = on(b, 'magic', 48);

  // Hero Centerpiece Equation 6.1 on pure black velvet
  const heroLatex = {latex: `\\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta}) = \\textcolor{${P.cyan}}{f(w)} + \\sum_{i=1}^{k} \\textcolor{${P.purple}}{\\alpha_i} g_i(w) + \\sum_{i=1}^{l} \\textcolor{${P.gold}}{\\beta_i} h_i(w)`}.latex;
  const [hx, hy, hw, hh] = texFrame(g, heroLatex, 960, 212, 50, 'center', P.axis, intro * 0.4, {
    padX: 40,
    padY: 28,
    st: 1.5,
    glow: 0,
    main: true,
  });
  g.text('Generalized Lagrangian', 960, hy - 26, 22, 'anchor', {
    color: P.gloss,
    a: intro * 0.78,
  });
  if (tDef > 0.01) {
    g.tex(heroLatex, 960, 212, 50, 'formula', {
      color: P.white,
      a: tDef,
      write: tDef,
      glow: 5,
    });
  }

  // Colored underline accents under each term synced to narration
  const ulY = hy + hh + 14;
  g.line([hx + hw * 0.30, ulY, hx + hw * 0.41, ulY], P.cyan, 3.2, tDef * 0.85, false, false, false, 8);
  if (tG > 0.01) {
    const xL = hx + hw * 0.45;
    const xR = hx + hw * 0.69;
    g.line([xL, ulY, mix(xL, xR, tG), ulY], P.purple, 3.8, tG * 0.95, false, true, false, 12);
    g.text('Inequality', (xL + xR) * 0.5, ulY + 32, 21, 'anchor', {color: P.purple, a: tG * 0.88});
  }
  if (tH > 0.01) {
    const xL = hx + hw * 0.73;
    const xR = hx + hw * 0.96;
    g.line([xL, ulY, mix(xL, xR, tH), ulY], P.gold, 3.8, tH * 0.95, false, true, false, 12);
    g.text('Equality', (xL + xR) * 0.5, ulY + 32, 21, 'anchor', {color: P.gold, a: tH * 0.88});
  }

  // Graceful bezier conduits from formula terms down to dual number lines
  if (tAlpha > 0.01) {
    g.bezier(
      [hx + hw * 0.57, ulY + 52],
      [hx + hw * 0.50, 425],
      [540, 435],
      [495, 502],
      P.purple,
      {st: 2.3, a: tAlpha * 0.74, t: tAlpha, arrow: true, dashed: true, glow: 8},
    );
  }
  if (tBeta > 0.01) {
    g.bezier(
      [hx + hw * 0.85, ulY + 52],
      [hx + hw * 0.87, 425],
      [1425, 435],
      [1425, 502],
      P.gold,
      {st: 2.3, a: tBeta * 0.74, t: tBeta, arrow: true, dashed: true, glow: 8},
    );
  }

  // LEFT NUMBER LINE: alpha_i >= 0 (One-way non-negative lock)
  const aLeft = 125;
  const aRight = 875;
  const aZero = 385;
  const lineY = 648;
  const aAlphaVis = Math.max(intro * 0.35, tAlpha);

  // Forbidden negative zone (-inf, 0)
  g.line([aLeft, lineY, aZero, lineY], P.coral, 2.3, aAlphaVis * 0.48, false, true, true);
  for (let i = 0; i < 6; i++) {
    const hx0 = mix(aLeft + 18, aZero - 22, i / 5);
    g.line([hx0 - 8, lineY + 12, hx0 + 8, lineY - 12], P.coral, 1.6, aAlphaVis * 0.44, false, false);
  }
  g.text('Forbidden', (aLeft + aZero) * 0.5, lineY + 38, 20, 'gloss', {color: P.coral, a: aAlphaVis * 0.78});

  // Allowed non-negative luminous ray [0, +inf)
  const beamW = (aRight - aZero) * Math.max(0.15, tAlpha);
  g.gradRect([aZero, lineY - 15, beamW, 30], P.purple, P.cyan, {
    dir: 'x',
    line: P.purple,
    st: 0,
    a: aAlphaVis * 0.25,
    main: true,
  });
  g.line([aZero, lineY, aZero + beamW, lineY], P.purple, 4.6, aAlphaVis, true, true, false, 14);

  // Crisp one-way vertical lock gate at alpha_i = 0 (settles rock-steady!)
  g.line([aZero, lineY - 40, aZero, lineY + 40], P.purple, 4.2, aAlphaVis, false, true, false, 10 + 14 * tMagic);
  drawGlowDot(g, aZero, lineY, mix(8, 10, tMagic), P.purple, {a: aAlphaVis, glow: 14 + 12 * tMagic});
  if (tMagic > 0.01) {
    drawRing(g, aZero, lineY, mix(14, 26, tMagic), P.gold, {st: 2.8, a: tMagic * 0.92, glow: 16});
  }
  g.text('0', aZero, lineY + 58, 24, 'number', {color: P.white, a: aAlphaVis});
  g.tex('+\\infty', aRight - 6, lineY + 56, 25, 'formula', {color: P.purple, a: aAlphaVis, align: 'right'});

  // Deterministic damped glide bead strictly inside [0, +inf) — settles to exact rest!
  const alphaPos = clamp(0.12 + 0.62 * tAlphaGlide + 0.22 * Math.sin(tAlphaGlide * Math.PI * 2) * (1 - tAlphaGlide));
  const alphaBeadX = mix(aZero + 36, aRight - 62, alphaPos);
  if (tAlpha > 0.12) {
    drawGlowDot(g, alphaBeadX, lineY, 10.5, P.purple, {a: tAlpha, glow: 18});
  }

  if (tAlpha > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\alpha_i \\ge 0} \\quad (\\alpha_i \\in [0, +\\infty))`, 495, 550, 35, 'formula', {
      color: P.white,
      a: tAlpha,
      write: tAlpha,
    });
  }
  g.text('Non-Negative', 495, 766, 23, 'anchor', {color: P.purple, a: aAlphaVis * 0.88});

  // RIGHT NUMBER LINE: beta_i in (-inf, +inf) (Unconstrained real line)
  const bLeft = 1045;
  const bRight = 1795;
  const bZero = 1420;
  const aBetaVis = Math.max(intro * 0.35, tBeta);

  const halfSpan = (bRight - bLeft) * 0.5 * Math.max(0.15, tBeta);
  g.gradRect([bZero - halfSpan, lineY - 12, halfSpan * 2, 24], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 0,
    a: aBetaVis * 0.2,
    main: true,
  });
  g.line([bZero, lineY, bZero + halfSpan, lineY], P.gold, 4.2, aBetaVis, true, true, false, 12);
  g.line([bZero, lineY, bZero - halfSpan, lineY], P.gold, 4.2, aBetaVis, true, true, false, 12);
  g.line([bZero, lineY - 15, bZero, lineY + 15], P.white, 2.3, aBetaVis * 0.85, false, false);
  g.text('0', bZero, lineY + 58, 24, 'number', {color: P.white, a: aBetaVis});
  g.tex('-\\infty', bLeft + 8, lineY + 56, 25, 'formula', {color: P.gold, a: aBetaVis, align: 'left'});
  g.tex('+\\infty', bRight - 8, lineY + 56, 25, 'formula', {color: P.gold, a: aBetaVis, align: 'right'});

  // Deterministic sweep across both signs, settling cleanly to rest!
  const betaPos = clamp(0.5 + 0.36 * Math.sin(tBetaGlide * Math.PI * 2) * (1 - tBetaGlide) - 0.16 * tBetaGlide);
  const betaBeadX = mix(bLeft + 55, bRight - 55, betaPos);
  if (tBeta > 0.12) {
    drawGlowDot(g, betaBeadX, lineY, 10.5, P.gold, {a: tBeta, glow: 18});
  }

  if (tBeta > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\beta_i \\in \\mathbb{R}} \\quad (\\beta_i \\in (-\\infty, +\\infty))`, 1420, 550, 35, 'formula', {
      color: P.white,
      a: tBeta,
      write: tBeta,
    });
  }
  g.text('Unconstrained', 1420, 766, 23, 'anchor', {color: P.gold, a: aBetaVis * 0.88});
}

// ---------------------------------------------------------------------------
// Scene 44: Primal Function theta_P(w) & Infinite Penalty Wall (+inf)
// ---------------------------------------------------------------------------
function draw44PrimalBarrier(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tDef = on(b, 'defThetaP', 54);
  const tFix = on(b, 'fixW', 48);
  const tViol = on(b, 'focus', 60);
  const tShoot = on(b, 'alphaShoot', 48);
  const tShootRamp = on(b, 'alphaShoot', 120);
  const tEqH = on(b, 'violateH', 48);

  // Top Hero Formula (Equation 6.2)
  if (tDef > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\theta_P(w)} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`,
      960,
      108,
      44,
      'formula',
      {color: P.white, a: tDef, write: tDef, glow: 5},
    );
  }

  // Left 2D Plot: w in [-2.2, 4.2], value in [0, 10]
  const ax = createAxes2D({
    x0: 140,
    y0: 810,
    x1: 1170,
    y1: 230,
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

  // Feasible (w <= 2) & Violation (w > 2) shaded regions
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
    {fill: P.coral, a: Math.max(intro * 0.4, tViol), fillAlpha: mix(0.05, 0.15, tShoot), main: true},
  );

  // Boundary line g(w) = 0 at w = 2.0
  g.line([xBnd, ax.y0, xBnd, ax.y1], P.purple, 2.8, intro * 0.9, false, true, true, 8);
  g.tex('g(w) = 0', xBnd, ax.y1 - 24, 24, 'formula', {color: P.purple, a: intro * 0.95});
  g.tex('g(w) \\le 0', (ax.x0 + xBnd) * 0.5, ax.y1 + 28, 25, 'formula', {color: P.green, a: intro * 0.88});
  g.tex('g(w) > 0', (xBnd + ax.x1) * 0.5 + 34, ax.y1 - 24, 25, 'formula', {
    color: P.coral,
    a: Math.max(intro * 0.6, tViol),
  });

  // Smooth convex objective f(w)
  drawCurve2D(g, ax, s44Objective, {
    color: P.cyan,
    st: 4.2,
    a: intro * 0.96,
    t: Math.max(intro, tFix),
    glow: 12,
    main: true,
  });
  g.tex('f(w)', ax.px(-1.3), ax.py(s44Objective(-1.3)) - 34, 28, 'formula', {
    color: P.cyan,
    a: intro,
  });

  // Rising penalty curves f(w) + alpha * g(w) on w > 2
  const alphaVal = mix(0, 9.5, tShootRamp);
  if (tShootRamp > 0.02) {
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
    drawCurve2D(g, ax, w => s44Objective(w) + alphaVal * s44ConstraintG(w), {
      xMin: S44_BOUNDARY_W,
      xMax: 4.2,
      color: P.coral,
      st: 4.4,
      a: tShoot * 0.96,
      glow: 16,
      main: true,
    });
  }

  // Blazing vertical coral +inf cliff along w = 2.0+
  if (tShoot > 0.15) {
    const wallA = ease((tShootRamp - 0.35) / 0.65);
    const yBase = ax.py(s44Objective(S44_BOUNDARY_W));
    const yTop = mix(yBase, ax.y1 + 6, wallA);
    g.line([xBnd, yBase, xBnd, yTop], P.coral, 5.4, wallA, true, true, false, 18);
    for (const wx of [2.52, 3.48, 3.92]) {
      const sx = ax.px(wx);
      const y0s = ax.py(s44Objective(wx)) - 14;
      const y1s = mix(y0s, ax.y1 + 114, wallA);
      g.line([sx, y0s, sx, y1s], P.coral, 2.8, wallA * 0.85, true, false, false, 10);
    }
    g.tex('+\\infty', xBnd - 54, ax.y1 + 48, 40, 'formula', {
      color: P.coral,
      a: wallA,
      glow: 10,
    });
  }

  // Probe point w moving from feasible (0.85) into violation (3.05) and rocketing up
  const wProbe = mix(0.85, 3.05, tViol);
  const fProbe = s44Objective(wProbe);
  const liftedVal =
    wProbe > S44_BOUNDARY_W
      ? Math.min(8.35, fProbe + alphaVal * s44ConstraintG(wProbe))
      : fProbe;
  const pxProbe = ax.px(wProbe);
  const pyF = ax.py(fProbe);
  const pyLift = ax.py(liftedVal);

  const violColorT = ease((wProbe - 1.85) / 0.35);
  const [cOk, cBad] = crossfade(violColorT);
  if (tFix > 0.01) {
    g.line([pxProbe, ax.y0, pxProbe, pyF], P.axis, 1.8, tFix * 0.65, false, false, true);
    if (cOk > 0.01) drawGlowDot(g, pxProbe, pyF, 8.5, P.cyan, {a: tFix * cOk, glow: 14});
    if (cBad > 0.01) drawGlowDot(g, pxProbe, pyF, 8.5, P.coral, {a: tFix * cBad, glow: 14});
    if (pyF - pyLift > 6) {
      g.line([pxProbe, pyF, pxProbe, pyLift], P.coral, 3.6, tShoot, true, false, false, 14);
      drawGlowDot(g, pxProbe, pyLift, 9.5, P.coral, {a: tShoot, glow: 18});
    }
  }

  // RIGHT PRECISION INSTRUMENT PANEL (x: 1255..1845, pure English & math)
  const rLeft = 1265;
  const rMid = 1550;

  if (tViol > 0.01) {
    g.text('Infeasible w', rMid, 268, 24, 'anchor', {color: P.coral, a: tViol * 0.92});
    g.tex(`g_i(w) > 0`, rMid, 334, 36, 'formula', {color: P.coral, a: tViol});

    const barY = 422;
    const barW = 520;
    g.line([rLeft, barY, rLeft + barW, barY], P.axis, 2.2, tViol * 0.7, true, true);
    const fillW = barW * mix(0.08, 0.96, tShootRamp);
    g.gradRect([rLeft, barY - 11, fillW, 22], P.purple, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 0,
      a: tViol * 0.88,
      glow: 10,
      main: true,
    });
    drawGlowDot(g, rLeft + fillW, barY, 9.5, P.coral, {a: tViol, glow: 16});
    g.tex(`\\textcolor{${P.purple}}{\\alpha_i} \\to +\\infty`, rMid, barY + 46, 32, 'formula', {
      color: P.white,
      a: Math.max(tViol * 0.45, tShoot),
    });
  }

  if (tShoot > 0.01) {
    const eqExplode = {latex: `\\textcolor{${P.purple}}{\\alpha_i} \\cdot \\textcolor{${P.coral}}{g_i(w)} \\;\\longrightarrow\\; \\textcolor{${P.coral}}{+\\infty}`}.latex;
    texFrame(g, eqExplode, rMid, 566, 36, 'center', P.coral, tShoot * 0.8, {
      padX: 24,
      padY: 18,
      st: 1.9,
      glow: 10,
      main: true,
    });
    g.tex(eqExplode, rMid, 566, 36, 'formula', {color: P.white, a: tShoot, write: tShoot});
  }

  if (tEqH > 0.01) {
    g.line([rLeft + 30, 658, rLeft + 490, 658], P.axis, 1.4, tEqH * 0.5, false, false);
    g.text('Equality Violation', rMid, 704, 22, 'anchor', {color: P.gold, a: tEqH * 0.88});
    g.tex(`h_i(w) \\neq 0 \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{\\beta_i} h_i(w) \\to \\textcolor{${P.coral}}{+\\infty}`,
      rMid,
      774,
      32,
      'formula',
      {color: P.white, a: tEqH, write: tEqH},
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 45: Feasible Collapse to f(w) & Complete Piecewise Barrier
// ---------------------------------------------------------------------------
function draw45FeasibleCollapse(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tBack = on(b, 'feasibleBack', 54);
  const tH0 = on(b, 'hZero', 42);
  const tGneg = on(b, 'gNeg', 42);
  const tDrag = on(b, 'focus', 108);
  const tMax0 = on(b, 'maxZero', 42);
  const tMaxSnap = on(b, 'maxZero', 72);
  const tPiece = on(b, 'piecewise', 54);

  // Left 2D Plot (visual continuity with Scene 44)
  const ax = createAxes2D({
    x0: 120,
    y0: 810,
    x1: 1010,
    y1: 145,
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
  g.poly(
    [
      [ax.x0, ax.y0],
      [xBnd, ax.y0],
      [xBnd, ax.y1],
      [ax.x0, ax.y1],
    ],
    {fill: P.green, a: intro * 0.9, fillAlpha: mix(0.06, 0.13, tMaxSnap), main: true},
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

  // Vertical coral +inf cliff on w > 2
  const yBndF = ax.py(s44Objective(S44_BOUNDARY_W));
  g.line([xBnd, ax.y0, xBnd, yBndF], P.purple, 2.2, intro * 0.75, false, false, true);
  g.line([xBnd, yBndF, xBnd, ax.y1 + 6], P.coral, 5.0, intro * 0.95, true, true, false, 16);
  g.tex('+\\infty', xBnd + 74, ax.y1 + 62, 38, 'formula', {color: P.coral, a: intro * 0.95, glow: 8});
  g.tex('g(w) \\le 0', (ax.x0 + xBnd) * 0.5, ax.y1 + 30, 25, 'formula', {color: P.green, a: intro * 0.9});
  g.text('Feasible Region', (ax.x0 + xBnd) * 0.5, ax.y1 + 68, 22, 'anchor', {
    color: P.green,
    a: intro * 0.78,
  });

  // Base curve f(w)
  drawCurve2D(g, ax, s44Objective, {
    xMin: -2.2,
    xMax: 4.0,
    color: P.cyan,
    st: 3.0,
    a: intro * 0.52,
    dashed: true,
    glow: 0,
    main: true,
  });

  // Downward drag f(w) + alpha * g(w) < f(w) on w <= 2, collapsing flush back to f(w) at maxZero
  const dragAmount = mix(0, 1.85, tDrag) * (1 - tMaxSnap);
  if (dragAmount > 0.02) {
    drawCurve2D(g, ax, w => s44Objective(w) + dragAmount * s44ConstraintG(w), {
      xMin: -2.2,
      xMax: S44_BOUNDARY_W,
      color: P.purple,
      st: 3.4,
      a: 0.9 * (1 - tMaxSnap),
      dashed: false,
      glow: 10,
      main: false,
    });
  }

  // Exact feasible curve theta_P(w) = f(w) hugging w <= 2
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
      st: 3.6,
      a: tPiece * 0.75,
      glow: 16,
      main: false,
    });
  }

  // Probe point gliding back inside feasible zone (w = 0.65)
  const wTest = mix(2.55, 0.65, tBack);
  const fTest = s44Objective(wTest);
  const draggedY = Math.max(0.4, fTest + dragAmount * s44ConstraintG(wTest));
  const sxT = ax.px(wTest);
  const syF = ax.py(fTest);
  const syD = ax.py(draggedY);

  g.line([sxT, ax.y0, sxT, syF], P.axis, 1.6, intro * 0.55, false, false, true);
  if (syD - syF > 5) {
    g.line([sxT, syF, sxT, syD], P.purple, 3.6, (1 - tMaxSnap) * 0.95, true, false, false, 10);
    drawGlowDot(g, sxT, syD, 8, P.purple, {a: 1 - tMaxSnap, glow: 14});
    g.tex('\\alpha g(w) < 0', sxT + 22, (syF + syD) * 0.5, 26, 'formula', {
      color: P.purple,
      a: (1 - tMaxSnap) * tDrag,
      align: 'left',
    });
  }
  const [cDrag, cCeiling] = crossfade(tMaxSnap);
  if (cDrag > 0.01) drawGlowDot(g, sxT, syF, 8.5, P.cyan, {a: intro * cDrag, glow: 12});
  if (cCeiling > 0.01) {
    drawRing(g, sxT, syF, 14, P.green, {st: 2.8, a: cCeiling, glow: 14});
    drawGlowDot(g, sxT, syF, 7.5, P.green, {a: cCeiling, glow: 16});
    g.tex('\\theta_P(w) = f(w)', sxT - 14, syF - 40, 29, 'formula', {
      color: P.green,
      a: cCeiling,
      align: 'center',
    });
  }

  // RIGHT DERIVATION COLUMN (x: 1095..1855)
  const rx = 1480;
  g.line([1078, 135, 1078, 815], P.axis, 1.4, intro * 0.4, false, false);

  if (tH0 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{h_i(w) = 0} \\;\\Longrightarrow\\; \\sum_{i=1}^{l} \\textcolor{${P.gold}}{\\beta_i} h_i(w) = 0`,
      rx,
      192,
      32,
      'formula',
      {color: P.white, a: tH0 * mix(1, 0.72, tPiece), write: tH0},
    );
    g.text('Equalities Vanish', rx, 266, 21, 'anchor', {color: P.gold, a: tH0 * 0.82});
  }

  if (tGneg > 0.01) {
    const eqGneg = {latex: `\\textcolor{${P.purple}}{\\alpha_i \\ge 0},\\;\\; \\textcolor{${P.green}}{g_i(w) \\le 0} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{\\alpha_i} g_i(w) \\le 0`}.latex;
    texFrame(g, eqGneg, rx, 376, 32, 'center', P.purple, tGneg * 0.48, {
      padX: 22,
      padY: 16,
      st: 1.5,
      dashed: true,
      glow: 0,
      main: true,
    });
    g.tex(eqGneg, rx, 376, 32, 'formula', {color: P.white, a: tGneg * mix(1, 0.78, tPiece), write: tGneg});
  }

  if (tMax0 > 0.01) {
    g.tex(`\\max_{\\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\; \\sum_{i=1}^{k} \\textcolor{${P.purple}}{\\alpha_i} g_i(w) = \\textcolor{${P.green}}{0}`,
      rx,
      488,
      34,
      'formula',
      {color: P.white, a: tMax0, write: tMax0},
    );
  }

  if (tPiece > 0.01) {
    const eqPiece = {latex: `\\textcolor{${P.cyan}}{\\theta_P(w)} = \\begin{cases} \\textcolor{${P.green}}{f(w)} & \\text{if } w \\text{ is feasible} \\\\ \\textcolor{${P.coral}}{+\\infty} & \\text{otherwise} \\end{cases}`}.latex;
    texFrame(g, eqPiece, rx, 688, 38, 'center', P.gold, tPiece * 0.84, {
      padX: 30,
      padY: 24,
      st: 2.3,
      glow: 12,
      main: true,
    });
    g.tex(eqPiece, rx, 688, 38, 'formula', {
      color: P.white,
      a: tPiece,
      write: tPiece,
      glow: 4,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 46: Primal Min-Max Equivalence & Two-Player Zero-Sum Game
// ---------------------------------------------------------------------------
function draw46PrimalMinMax(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tEquiv = on(b, 'equiv', 54);
  const tMinP = on(b, 'minThetaP', 54);
  const tFeas = on(b, 'feasibleMin', 54);
  const tRoll = on(b, 'feasibleMin', 120);
  const tGame = on(b, 'game', 54);
  const tSettle = on(b, 'game', 90);

  // Top: Original Constrained Primal Problem
  const eqConstrained = {latex: `\\min_{\\textcolor{${P.cyan}}{w}} \\; \\textcolor{${P.cyan}}{f(w)} \\qquad \\text{s.t.} \\quad \\textcolor{${P.purple}}{g_i(w) \\le 0},\\;\\; \\textcolor{${P.gold}}{h_i(w) = 0}`}.latex;
  texFrame(g, eqConstrained, 960, 118, 36, 'center', P.axis, intro * 0.65, {
    padX: 32,
    padY: 18,
    st: 1.6,
    dashed: true,
    glow: 0,
    main: true,
  });
  g.tex(eqConstrained, 960, 118, 36, 'formula', {
    color: P.white,
    a: intro * mix(1, 0.72, tMinP),
  });

  // Flowing zoomRibbon transforming constrained problem -> unconstrained min-max
  if (tEquiv > 0.01) {
    g.zoomRibbon([600, 1320, 174], [310, 1610, 306], P.cyan, {
      fill2: P.purple,
      line: P.lightCyan,
      st: 1.9,
      a: tEquiv * 0.86,
      fillAlpha: 0.21,
      t: tEquiv,
      main: true,
      glow: 10,
    });
    g.text('Exact Equivalence', 960, 240, 22, 'anchor', {color: P.lightCyan, a: tEquiv * 0.86});
  }

  // Center Hero Min-Max Equation
  if (tMinP > 0.01) {
    const eqMinMax = {latex: `\\textcolor{${P.gold}}{p^*} = \\min_{\\textcolor{${P.cyan}}{w}} \\textcolor{${P.cyan}}{\\theta_P(w)} = \\min_{\\textcolor{${P.cyan}}{w}} \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`}.latex;
    texFrame(g, eqMinMax, 960, 392, 46, 'center', P.gold, Math.max(tMinP * 0.58, tFeas * 0.92), {
      padX: 36,
      padY: 24,
      st: 2.3,
      glow: 12,
      main: true,
    });
    g.tex(eqMinMax, 960, 392, 46, 'formula', {
      color: P.white,
      a: tMinP,
      write: tMinP,
      glow: 5,
    });
  }

  // Bottom Two-Player Zero-Sum Arena (y: 525..830, settles completely to zero-jitter equilibrium!)
  const arenaA = Math.max(tMinP * 0.55, tFeas);
  // Deterministic damped swing during tRoll -> tSettle, reaching EXACT 0 at tSettle = 1
  const damp = (1 - tSettle) * tRoll;
  const swing = Math.sin(tRoll * Math.PI * 2.5) * damp;

  // LEFT PLAYER: Primal Minimizer w (Cyan)
  const leftCx = 415;
  const valleyBaseY = 768;
  if (arenaA > 0.01) {
    const vPts: Point[] = [];
    for (let i = 0; i <= 56; i++) {
      const u = mix(-1, 1, i / 56);
      vPts.push([leftCx + u * 245, valleyBaseY - u * u * 124]);
    }
    g.path(vPts, P.cyan, 3.8, arenaA * 0.92, true, false, 10);

    // Cyan orb rolls from side into exact valley minimum (u = 0) and rests cleanly!
    const orbU = mix(0.58, 0, tRoll) + 0.16 * swing;
    const orbX = leftCx + orbU * 245;
    const orbY = valleyBaseY - orbU * orbU * 124 - 13;
    drawGlowDot(g, orbX, orbY, 11.5, P.cyan, {a: arenaA, glow: 18});

    // Downward force arrows (glide into place on tGame and lock steady)
    const arrowDrop = mix(-16, 0, tGame);
    for (const dx of [-74, 0, 74]) {
      const ay0 = 588 + arrowDrop;
      g.line([leftCx + dx, ay0, leftCx + dx, ay0 + 56], P.cyan, 3.0, arenaA * 0.88, true, false, false, 8);
    }
    g.tex(`\\min_{\\textcolor{${P.cyan}}{w}}`, leftCx, 544, 36, 'formula', {
      color: P.cyan,
      a: arenaA,
    });
    g.text('Minimize', leftCx, 822, 22, 'anchor', {color: P.cyan, a: arenaA * 0.85});
  }

  // CENTER ZERO-SUM EQUILIBRIUM FULCRUM (x: 755..1165)
  if (arenaA > 0.01) {
    const beamY = 678;
    const tilt = 18 * swing;
    g.line([765, beamY - tilt, 1155, beamY + tilt], P.gloss, 3.2, arenaA * 0.84, false, true);
    g.poly(
      [
        [960, beamY + 4],
        [934, beamY + 46],
        [986, beamY + 46],
      ],
      {fill: P.gold, line: P.gold, st: 1.6, a: arenaA * 0.88, fillAlpha: 0.36, main: true},
    );
    drawRing(g, 960, beamY, 19, P.gold, {st: 2.8, a: Math.max(arenaA * 0.6, tFeas), glow: 14});
    drawGlowDot(g, 960, beamY, 8.5, P.gold, {a: Math.max(arenaA * 0.6, tFeas), glow: 18});
    g.tex(`\\textcolor{${P.gold}}{p^*}`, 960, beamY - 46, 36, 'formula', {
      color: P.gold,
      a: Math.max(tMinP * 0.5, tFeas),
      glow: 8,
    });
    g.text('Zero-Sum Game', 960, 822, 22, 'anchor', {color: P.gold, a: Math.max(arenaA * 0.45, tGame) * 0.9});
  }

  // RIGHT PLAYER: Dual Adversary alpha, beta (Purple/Gold)
  const rightCx = 1505;
  const archTopY = 644;
  if (arenaA > 0.01) {
    const aPts: Point[] = [];
    for (let i = 0; i <= 56; i++) {
      const u = mix(-1, 1, i / 56);
      aPts.push([rightCx + u * 245, archTopY + u * u * 124]);
    }
    g.path(aPts, P.purple, 3.8, arenaA * 0.92, true, false, 10);

    // Purple orb climbs smoothly to arch crest (u = 0) and locks steady
    const orbU = mix(-0.58, 0, tRoll) - 0.16 * swing;
    const orbX = rightCx + orbU * 245;
    const orbY = archTopY + orbU * orbU * 124 + 13;
    drawGlowDot(g, orbX, orbY, 11.5, P.purple, {a: arenaA, glow: 18});

    const arrowRise = mix(16, 0, tGame);
    for (const dx of [-74, 0, 74]) {
      const ay0 = 768 + arrowRise;
      g.line([rightCx + dx, ay0, rightCx + dx, ay0 - 56], P.purple, 3.0, arenaA * 0.88, true, false, false, 8);
    }
    g.tex(`\\max_{\\textcolor{${P.purple}}{\\alpha_i \\ge 0},\\, \\textcolor{${P.gold}}{\\beta}}`, rightCx, 544, 34, 'formula', {
      color: P.purple,
      a: arenaA,
    });
    g.text('Maximize', rightCx, 822, 22, 'anchor', {color: P.purple, a: arenaA * 0.85});
  }
}

// ---------------------------------------------------------------------------
// Scene 47: Symmetrical Operator Swap -> Dual Function theta_D & Concave Envelope
// ---------------------------------------------------------------------------
function draw47FlipToDual(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tFlip = on(b, 'flip', 96);
  const tDefD = on(b, 'defThetaD', 48);
  const tInner = on(b, 'focus', 66);
  const tOuter = on(b, 'outerMax', 66);
  const tDualOpt = on(b, 'dualOpt', 72);

  // TOP OPERATOR SWAP THEATER (y ~ 142) — strict phaseSwap handoff (zero ghost overlap!)
  const leftSlotX = 760;
  const rightSlotX = 955;
  const baseOpY = 148;
  const arcLift = Math.sin(tFlip * Math.PI);

  const minX = mix(leftSlotX, rightSlotX, tFlip);
  const minY = baseOpY - arcLift * 52;
  const maxX = mix(rightSlotX, leftSlotX, tFlip);
  const maxY = baseOpY + arcLift * 52;

  const [swapA, unifiedA] = phaseSwap(tDualOpt);

  if (swapA * intro > 0.01) {
    const guideA = arcLift * swapA * 0.85;
    if (guideA > 0.01) {
      g.bezier([leftSlotX, baseOpY - 24], [858, baseOpY - 102], [858, baseOpY - 102], [rightSlotX, baseOpY - 24], P.cyan, {
        st: 2.4,
        a: guideA,
        arrow: true,
        dashed: true,
        glow: 10,
      });
      g.bezier([rightSlotX, baseOpY + 26], [858, baseOpY + 102], [858, baseOpY + 102], [leftSlotX, baseOpY + 26], P.purple, {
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
    const eqDualFull = {latex: `\\textcolor{${P.gold}}{d^*} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\textcolor{${P.purple}}{\\theta_D(\\alpha, \\beta)} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\min_{\\textcolor{${P.cyan}}{w}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`}.latex;
    texFrame(g, eqDualFull, 960, 142, 42, 'center', P.gold, unifiedA * 0.86, {
      padX: 32,
      padY: 20,
      st: 2.3,
      glow: 12,
      main: true,
    });
    g.tex(eqDualFull, 960, 142, 42, 'formula', {
      color: P.white,
      a: unifiedA,
      write: unifiedA,
      glow: 4,
    });
  }

  // BOTTOM-LEFT GEOMETRIC STAGE: Pointwise Infimum of Affine Family -> Concave Arch theta_D(alpha)
  const ax = createAxes2D({
    x0: 130,
    y0: 785,
    x1: 995,
    y1: 278,
    xRange: [0, 5.2],
    yRange: [0, 7.2],
  });
  drawAxes2D(g, ax, {
    a: Math.max(intro * 0.5, tDefD),
    xTicks: [0, 1, 2, 3, 4, 5],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
  });
  g.tex('\\alpha \\ge 0', ax.x1 + 34, ax.y0 + 2, 25, 'formula', {
    color: P.purple,
    a: Math.max(intro * 0.5, tDefD),
    align: 'left',
  });
  g.tex('\\mathcal{L}(w, \\alpha)', ax.x0 + 16, ax.y1 - 24, 26, 'formula', {
    color: P.gloss,
    a: Math.max(intro * 0.5, tDefD),
    align: 'left',
  });

  // Family of 7 affine lines L(w_k, alpha) for fixed w_k
  S47_SAMPLE_W.forEach((wk, idx) => {
    const wave = ease(tInner * 1.45 - idx * 0.09);
    if (wave <= 0.01) return;
    drawCurve2D(g, ax, a => s47AffineLine(wk, a), {
      xMin: 0,
      xMax: 5.2,
      color: idx === 3 ? P.cyan : P.blue,
      st: idx === 3 ? 2.3 : 1.7,
      a: wave * (idx === 3 ? 0.68 : 0.45),
      t: wave,
      glow: 0,
      main: true,
    });
  });

  // Luminous concave lower envelope theta_D(alpha) = min_w L(w, alpha)
  const envT = ease((tInner - 0.25) / 0.75);
  if (envT > 0.01) {
    const envPts: Point[] = [[ax.px(0), ax.y0]];
    const nSteps = 64;
    for (let i = 0; i <= nSteps; i++) {
      const aVal = mix(0, 5.2 * envT, i / nSteps);
      envPts.push([ax.px(aVal), ax.py(s47ThetaD(aVal))]);
    }
    envPts.push([ax.px(5.2 * envT), ax.y0]);
    g.poly(envPts, {fill: P.purple, a: envT * 0.85, fillAlpha: 0.15, main: true});

    drawCurve2D(g, ax, s47ThetaD, {
      xMin: 0,
      xMax: 5.2,
      color: P.purple,
      st: 4.8,
      a: envT,
      t: envT,
      glow: 16,
      main: true,
    });
    g.tex('\\theta_D(\\alpha)', ax.px(4.32), ax.py(s47ThetaD(4.32)) - 36, 29, 'formula', {
      color: P.purple,
      a: ease((envT - 0.6) / 0.4),
    });
  }

  // Climbing golden probe reaching summit (alpha*, d*) during outerMax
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
      g.tex(`\\textcolor{${P.gold}}{d^*}`, ax.x0 - 44, ax.py(S47_DUAL_STAR), 29, 'formula', {
        color: P.gold,
        a: topA,
        align: 'right',
        glow: 8,
      });
      g.tex(`\\textcolor{${P.purple}}{\\alpha^*}`, ax.px(S47_ALPHA_STAR), ax.y0 + 54, 27, 'formula', {
        color: P.purple,
        a: topA,
      });
    }
  }

  // BOTTOM-RIGHT COLUMN (x: 1125..1845, pure English & math)
  const rx = 1485;
  g.line([1104, 285, 1104, 815], P.axis, 1.4, Math.max(intro * 0.35, tDefD) * 0.42, false, false);

  if (tDefD > 0.01) {
    const eqDefD = {latex: `\\textcolor{${P.purple}}{\\theta_D(\\alpha, \\beta)} = \\min_{\\textcolor{${P.cyan}}{w}} \\mathcal{L}(\\textcolor{${P.cyan}}{w}, \\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta})`}.latex;
    texFrame(g, eqDefD, rx, 376, 37, 'center', P.purple, tDefD * 0.6, {
      padX: 26,
      padY: 18,
      st: 1.9,
      glow: 8,
      main: true,
    });
    g.tex(eqDefD, rx, 376, 37, 'formula', {color: P.white, a: tDefD, write: tDefD});
    g.text('Dual Function', rx, 456, 22, 'anchor', {color: P.purple, a: tDefD * 0.85});
  }

  if (tInner > 0.1) {
    const infoA = ease((tInner - 0.1) / 0.5);
    g.text('Pointwise Infimum', rx, 558, 24, 'anchor', {color: P.cyan, a: infoA * 0.9});
    g.line([rx, 588, rx, 634], P.purple, 2.8, infoA * 0.85, true, false, false, 8);
    g.text('Always Concave', rx, 668, 25, 'anchor', {color: P.purple, a: infoA * 0.95, weight: 700});
  }

  if (tOuter > 0.15) {
    const maxA = ease((tOuter - 0.15) / 0.5);
    g.tex(`\\textcolor{${P.gold}}{d^*} = \\max_{\\textcolor{${P.purple}}{\\alpha_i \\ge 0},\\, \\textcolor{${P.gold}}{\\beta}} \\textcolor{${P.purple}}{\\theta_D(\\alpha, \\beta)}`,
      rx,
      766,
      36,
      'formula',
      {color: P.white, a: maxA, glow: 6},
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 48: 3D Lagrangian Saddle Surface & Weak Duality (Flagship 3D Stage #4)
// ---------------------------------------------------------------------------
function draw48Saddle3D(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tSaddle = on(b, 'saddleIntro', 66);
  const tValley = on(b, 'valleyW', 54);
  const tArch = on(b, 'archAlpha', 54);
  const tDualFirst = on(b, 'focus', 72);
  const tPrimalFirst = on(b, 'primalFirst', 72);
  const tWeak = on(b, 'weakDuality', 54);

  // Majestic 3D perspective orbit during geometric exploration, then locks crisp & steady
  // by frame 2020 so the final ~500 frames (including stableFrames[1]=2352) achieve maxDelta=0!
  const orbitT = ease(clamp((b.frame - 20) / 1980));
  const cam = makeCam3D({
    yaw: mix(-0.78, -0.38, orbitT),
    pitch: mix(0.39, 0.45, orbitT),
    dist: 5.55,
    cx: 645,
    cy: 365,
    scale: 880,
    target: [0, 0, -0.06],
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
    a: intro * 0.3,
    borderAlpha: intro * 0.68,
    st: 1.15,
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
    a: intro * 0.8,
    st: 2.0,
    main: true,
  });

  const pTipW = cam.project([1.70, -1.35, -1.15]);
  const pTipA = cam.project([-1.42, 1.72, -1.15]);
  const pTipZ = cam.project([-1.42, -1.35, 1.50]);
  if (pTipW.visible) g.tex('w', pTipW.x + 8, pTipW.y, 29, 'formula', {color: P.cyan, a: intro * 0.95, align: 'left'});
  if (pTipA.visible) g.tex('\\alpha \\ge 0', pTipA.x - 24, pTipA.y, 27, 'formula', {color: P.purple, a: intro * 0.95, align: 'right'});
  if (pTipZ.visible) g.tex('\\mathcal{L}(w, \\alpha)', pTipZ.x + 12, pTipZ.y - 10, 27, 'formula', {color: P.white, a: intro * 0.95, align: 'left'});

  // Painter-sorted translucent 3D Saddle Surface L(w, alpha) = 0.54 w^2 - 0.46 alpha^2
  if (tSaddle > 0.01) {
    drawSurface3D(g, cam, s48SaddleZ, S48_W_RANGE, S48_A_RANGE, {
      nu: 26,
      nv: 24,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.68,
      a: tSaddle * 0.6,
      shadeStrength: 0.54,
      yMaxScreen: 685,
      main: true,
    });
  }

  // 1) Convex valley along w (a = 0) — luminous cyan spine
  if (tValley > 0.01) {
    const valleyPts = s48CurveW(0, 64);
    drawCurve3D(g, cam, valleyPts, P.cyan, {st: 4.6, a: tValley, glow: 16, main: true});
    const vTip = cam.project(valleyPts[valleyPts.length - 1]);
    if (vTip.visible) {
      g.tex('\\text{valley } (w)', vTip.x + 14, vTip.y - 18, 23, 'formula', {
        color: P.cyan,
        a: tValley * 0.94,
        align: 'left',
      });
    }
  }

  // 2) Concave ridge arch along alpha (w = 0) — luminous purple spine
  if (tArch > 0.01) {
    const archPts = s48CurveAlpha(0, 64);
    drawCurve3D(g, cam, archPts, P.purple, {st: 4.6, a: tArch, glow: 16, main: true});
    const aTip = cam.project(archPts[0]);
    if (aTip.visible) {
      g.tex('\\text{ridge } (\\alpha)', aTip.x - 16, aTip.y + 18, 23, 'formula', {
        color: P.purple,
        a: tArch * 0.94,
        align: 'right',
      });
    }
  }

  // 3) Interactive Game Probes on the 3D Saddle
  if (tDualFirst > 0.01) {
    const aPick = mix(-0.95, 0, ease(tDualFirst));
    const zLow = s48SaddleZ(0, aPick);
    const pDual = cam.project([0, aPick, zLow]);
    const pDualFloor = cam.project([0, aPick, -1.15]);
    if (pDual.visible && pDualFloor.visible) {
      g.line([pDualFloor.x, pDualFloor.y, pDual.x, pDual.y], P.purple, 2.2, tDualFirst * 0.72, false, false, true);
      drawGlowDot(g, pDual.x, pDual.y, 9.5, P.purple, {a: tDualFirst * (1 - 0.35 * tWeak), glow: 16});
    }
  }

  if (tPrimalFirst > 0.01) {
    const wPick = mix(0.98, 0, ease(tPrimalFirst));
    const zHigh = s48SaddleZ(wPick, 0);
    const pPrimal = cam.project([wPick, 0, zHigh]);
    if (pPrimal.visible) {
      drawGlowDot(g, pPrimal.x, pPrimal.y, 9.5, P.cyan, {a: tPrimalFirst * (1 - 0.35 * tWeak), glow: 16});
    }
  }

  // Golden Minimax Saddle Jewel at (0, 0, 0)
  const pSaddle = cam.project([0, 0, 0]);
  const saddleA = Math.max(tArch * 0.78, tWeak);
  if (pSaddle.visible && saddleA > 0.01) {
    drawRing(g, pSaddle.x, pSaddle.y, 17, P.gold, {st: 3.0, a: saddleA, glow: 16});
    drawGlowDot(g, pSaddle.x, pSaddle.y, 8, P.gold, {a: saddleA, glow: 20});
  }

  // RIGHT SIDE: Weak Duality Vertical Height Caliper (x: 1230..1855, y: 145..640 — 0 jitter!)
  const rulerX = 1320;
  const rulerTop = 180;
  const rulerBot = 620;
  const rulerA = Math.max(intro * 0.4, tDualFirst);

  if (rulerA > 0.01) {
    g.line([rulerX, rulerBot, rulerX, rulerTop], P.axis, 2.4, rulerA * 0.85, true, true);
    g.text('Weak Duality', rulerX, rulerTop - 32, 22, 'anchor', {color: P.gold, a: rulerA * 0.88});

    const yP = mix(310, 275, tPrimalFirst);
    const yD = mix(435, 470, tDualFirst);

    // Shaded duality gap band (p* - d* >= 0)
    g.gradRect([rulerX - 18, yP, 36, yD - yP], P.cyan, P.purple, {
      dir: 'y',
      line: P.gold,
      st: 0,
      a: Math.max(tPrimalFirst * 0.45, tWeak * 0.6) * 0.44,
      main: true,
    });

    // p* upper envelope marker (cyan)
    const pA = Math.max(rulerA * 0.5, tPrimalFirst);
    g.line([rulerX - 38, yP, rulerX + 120, yP], P.cyan, 3.6, pA, false, true, false, 12);
    drawGlowDot(g, rulerX, yP, 9, P.cyan, {a: pA, glow: 16});
    g.tex(`\\textcolor{${P.cyan}}{p^*} = \\min_w \\max_{\\alpha,\\beta} \\mathcal{L}`, rulerX + 138, yP, 30, 'formula', {
      color: P.white,
      a: pA,
      align: 'left',
    });
    g.text('Primal First', rulerX + 138, yP + 38, 20, 'gloss', {
      color: P.cyan,
      a: tPrimalFirst * 0.86,
      align: 'left',
    });

    // d* lower bound marker (purple)
    const dA = Math.max(rulerA * 0.5, tDualFirst);
    g.line([rulerX - 38, yD, rulerX + 120, yD], P.purple, 3.6, dA, false, true, false, 12);
    drawGlowDot(g, rulerX, yD, 9, P.purple, {a: dA, glow: 16});
    g.tex(`\\textcolor{${P.purple}}{d^*} = \\max_{\\alpha,\\beta} \\min_w \\mathcal{L}`, rulerX + 138, yD, 30, 'formula', {
      color: P.white,
      a: dA,
      align: 'left',
    });
    g.text('Dual First', rulerX + 138, yD + 38, 20, 'gloss', {
      color: P.purple,
      a: tDualFirst * 0.86,
      align: 'left',
    });

    // Vertical gap caliper with gold inequality label
    const gapMidY = (yP + yD) * 0.5;
    g.line([rulerX - 58, yP + 8, rulerX - 58, yD - 8], P.gold, 2.4, Math.max(tPrimalFirst * 0.6, tWeak), false, false, true);
    g.tex(`d^* \\le p^*`, rulerX - 76, gapMidY, 28, 'formula', {
      color: P.gold,
      a: Math.max(tPrimalFirst * 0.6, tWeak),
      align: 'right',
      glow: 8,
    });
    g.tex(`p^* - d^* \\ge 0`, rulerX + 138, gapMidY, 25, 'formula', {
      color: P.gold,
      a: tWeak * 0.92,
      align: 'left',
    });
  }

  // BOTTOM GRAND WEAK DUALITY INEQUALITY (cleanly at y = 782, zero bottom banners!)
  if (tWeak > 0.01) {
    const eqWeak = {latex: `\\textcolor{${P.purple}}{d^*} = \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\min_{\\textcolor{${P.cyan}}{w}} \\mathcal{L} \\;\\; \\textcolor{${P.gold}}{\\le} \\;\\; \\min_{\\textcolor{${P.cyan}}{w}} \\max_{\\textcolor{${P.purple}}{\\alpha}, \\textcolor{${P.gold}}{\\beta} : \\, \\textcolor{${P.purple}}{\\alpha_i \\ge 0}} \\mathcal{L} = \\textcolor{${P.cyan}}{p^*}`}.latex;
    texFrame(g, eqWeak, 960, 782, 38, 'center', P.gold, tWeak * 0.84, {
      padX: 32,
      padY: 20,
      st: 2.2,
      glow: 12,
      main: true,
    });
    g.tex(eqWeak, 960, 782, 38, 'formula', {
      color: P.white,
      a: tWeak,
      write: tWeak,
      glow: 4,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 49: 300gsm Archival Cotton-Paper Plate #3 — Strong Duality & Slater's Condition
// (Pure English + Fountain-Pen Math + Watercolor Wash, width 84%, bottom y=860, Ma & Ng §6.5)
// ---------------------------------------------------------------------------
function draw49SlaterPaper(g: Stage, b: Clock): void {
  const aCard = b.intro(0.55) * b.exit(0.45);
  const tRule = b.intro(0.75);
  const tStrong = on(b, 'strongIntro', 48);
  const tHead = on(b, 'slaterHeader', 42);
  const tC1 = on(b, 'cond1', 42);
  const tC2 = on(b, 'cond2', 42);
  const tC3 = on(b, 'cond3', 42);
  const tConc = on(b, 'conclusion', 54);

  // 300gsm Archival Cotton-Paper Sheet: [154, 104, 1612, 752] -> width=84.0%, height=84.5%, bottom=856
  const px = 154;
  const py = 104;
  const pw = 1612;
  const ph = 752;
  g.paper([px, py, pw, ph], aCard, 4906);

  const innerL = px + 74;
  const innerR = px + pw - 74;

  // Soft purple/iris watercolor header rubrication wash strictly inside the title band
  g.watercolor([innerR - 300, py + 14, 310, 56], PAPER_INK.irisWash, {
    a: aCard * 0.24,
    t: tRule,
    style: 'wash',
    seed: 4911,
    pooling: 0.9,
  });

  // Top Archival Monograph Header (zero CJK, zero P.white!)
  g.text('THEOREM · STRONG DUALITY', innerL, py + 44, 22, 'anchor', {
    color: PAPER_INK.carbon,
    a: aCard,
    align: 'left',
    weight: 700,
  });
  g.text('SLATER CONDITION', innerR, py + 44, 22, 'anchor', {
    color: PAPER_INK.iris,
    a: aCard,
    align: 'right',
    weight: 700,
  });
  g.booktabsRule(innerL, innerR, py + 74, PAPER_INK.faintRule, {
    a: aCard * 0.9,
    t: tRule,
    double: true,
    seed: 4912,
  });

  // Weak Duality Baseline Row
  const yWeak = py + 130;
  g.text('Weak Duality', innerL, yWeak, 21, 'anchor', {
    color: PAPER_INK.sepia,
    a: Math.max(aCard * 0.72, tStrong) * aCard,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\textcolor{${PAPER_INK.iris}}{d^*} = \\max_{\\alpha, \\beta : \\, \\alpha_i \\ge 0} \\min_{w} \\mathcal{L}(w, \\alpha, \\beta) \\;\\le\\; \\min_{w} \\max_{\\alpha, \\beta : \\, \\alpha_i \\ge 0} \\mathcal{L}(w, \\alpha, \\beta) = \\textcolor{${PAPER_INK.prussian}}{p^*}`,
    (innerL + 176 + innerR) * 0.5,
    yWeak,
    31,
    'formula',
    {color: PAPER_INK.carbon, a: aCard, ink: 'fountain'},
  );
  g.booktabsRule(innerL, innerR, py + 178, PAPER_INK.faintRule, {
    a: aCard * 0.65,
    t: tRule,
    double: false,
    seed: 4913,
  });

  // Slater's Three Sufficient Conditions (left) + Archival Ink Margin Vignette (right)
  const headA = Math.max(aCard * 0.5, tHead) * aCard;
  g.text('SLATER SUFFICIENT CONDITIONS', innerL, py + 218, 20, 'anchor', {
    color: PAPER_INK.sepia,
    a: headA,
    align: 'left',
    weight: 700,
  });

  // Condition I: Convex f and g_i
  const y1 = py + 280;
  const a1 = tC1 * aCard;
  if (a1 > 0.01) {
    g.watercolor([innerL, y1 - 24, 14, 48], PAPER_INK.prussianWash, {
      a: a1 * 0.72,
      t: tC1,
      style: 'bar',
      seed: 4921,
    });
    g.text('I. Convex', innerL + 28, y1, 22, 'anchor', {
      color: PAPER_INK.prussian,
      a: a1,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${PAPER_INK.prussian}}{f(w)},\\; \\textcolor{${PAPER_INK.iris}}{g_i(w)} \\;\\text{ convex } \\;(\\nabla^2 \\succeq 0)`,
      innerL + 230,
      y1,
      30,
      'formula',
      {color: PAPER_INK.carbon, a: a1, align: 'left', write: tC1, ink: 'fountain'},
    );
  }

  // Condition II: Affine h_i
  const y2 = py + 360;
  const a2 = tC2 * aCard;
  if (a2 > 0.01) {
    g.watercolor([innerL, y2 - 24, 14, 48], PAPER_INK.irisWash, {
      a: a2 * 0.72,
      t: tC2,
      style: 'bar',
      seed: 4922,
    });
    g.text('II. Affine', innerL + 28, y2, 22, 'anchor', {
      color: PAPER_INK.iris,
      a: a2,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\textcolor{${PAPER_INK.ochre}}{h_i(w)} = a_i^T w + b_i \\quad (i = 1, \\dots, l)`,
      innerL + 230,
      y2,
      30,
      'formula',
      {color: PAPER_INK.carbon, a: a2, align: 'left', write: tC2, ink: 'fountain'},
    );
  }

  // Condition III: Strict Feasibility
  const y3 = py + 440;
  const a3 = tC3 * aCard;
  if (a3 > 0.01) {
    g.watercolor([innerL, y3 - 24, 14, 48], PAPER_INK.emeraldWash, {
      a: a3 * 0.72,
      t: tC3,
      style: 'bar',
      seed: 4923,
    });
    g.text('III. Interior', innerL + 28, y3, 22, 'anchor', {
      color: PAPER_INK.emerald,
      a: a3,
      align: 'left',
      weight: 700,
    });
    g.tex(`\\exists\\, w : \\; \\textcolor{${PAPER_INK.emerald}}{g_i(w) < 0} \\quad \\forall\\, i = 1, \\dots, k`,
      innerL + 230,
      y3,
      30,
      'formula',
      {color: PAPER_INK.carbon, a: a3, align: 'left', write: tC3, ink: 'fountain'},
    );
  }

  // Right-Margin Hand-Inked Geometric Sketch (x: 1320..1670, y: py+235..py+468)
  const skX0 = 1325;
  const skX1 = 1665;
  const skY0 = py + 236;
  const skY1 = py + 468;
  const skA = Math.max(a1 * 0.65, a2 * 0.85, a3) * aCard;
  if (skA > 0.01) {
    // Soft emerald watercolor interior feasible pool
    g.watercolor([skX0 + 68, skY0 + 80, 200, 114], PAPER_INK.emeraldWash, {
      a: a3 * 0.34,
      t: tC3,
      style: 'wash',
      seed: 4931,
      pooling: 1.0,
    });
    // Subtle hand-inked axes
    g.inkLine([skX0 + 18, skY1 - 14, skX1 - 8, skY1 - 14], PAPER_INK.faintRule, {
      st: 1.5,
      a: skA * 0.75,
      t: Math.max(tC1, tHead),
      arrow: true,
      seed: 4932,
      wobble: 0.4,
      wetTip: false,
    });
    g.inkLine([skX0 + 28, skY1 - 6, skX0 + 28, skY0 + 14], PAPER_INK.faintRule, {
      st: 1.5,
      a: skA * 0.75,
      t: Math.max(tC1, tHead),
      arrow: true,
      seed: 4933,
      wobble: 0.4,
      wetTip: false,
    });
    // Convex bowl curve f(w) in Prussian fountain ink
    g.inkBezier(
      [skX0 + 54, skY0 + 34],
      [skX0 + 125, skY1 - 24],
      [skX1 - 115, skY1 - 24],
      [skX1 - 36, skY0 + 44],
      PAPER_INK.prussian,
      {st: 2.8, a: a1 * 0.95, t: tC1, seed: 4934, wobble: 0.7, wetTip: true},
    );
    // Affine line h(w)=0 in ochre fountain ink
    g.inkLine([skX0 + 44, skY0 + 154, skX1 - 22, skY0 + 104], PAPER_INK.ochre, {
      st: 2.2,
      a: a2 * 0.9,
      t: tC2,
      dashed: true,
      seed: 4935,
      wobble: 0.55,
      wetTip: false,
    });
    // Strict interior feasible point in emerald ink
    if (a3 > 0.01) {
      const ix = skX0 + 178;
      const iy = skY0 + 130;
      drawRing(g, ix, iy, 12 * tC3, PAPER_INK.emerald, {st: 2.2, a: a3 * 0.9, glow: 0});
      g.dot(ix, iy, 5.2 * tC3, PAPER_INK.emerald, a3);
      g.tex('g_i(w) < 0', ix, iy - 42, 22, 'formula', {
        color: PAPER_INK.emerald,
        a: a3,
        align: 'center',
        ink: 'fountain',
      });
    }
  }

  // Strong Duality Conclusion Plate (classic Bourbaki double-ruled theorem box + gold wash)
  const aConc = tConc * aCard;
  if (aConc > 0.01) {
    const bx = innerL;
    const by = py + 516;
    const bw = innerR - innerL;
    const bh = 152;
    g.watercolor([bx + 8, by + 6, bw - 16, bh - 12], PAPER_INK.goldWash, {
      a: aConc * 0.24,
      t: tConc,
      style: 'wash',
      seed: 4941,
      pooling: 0.85,
    });
    g.booktabsRule(bx, bx + bw, by, PAPER_INK.carbon, {
      a: aConc * 0.92,
      t: tConc,
      double: true,
      seed: 4942,
    });
    g.booktabsRule(bx, bx + bw, by + bh, PAPER_INK.carbon, {
      a: aConc * 0.92,
      t: tConc,
      double: false,
      seed: 4943,
    });
    g.watercolor([bx, by + 6, 12, bh - 12], PAPER_INK.emeraldWash, {
      a: aConc * 0.82,
      t: tConc,
      style: 'bar',
      seed: 4944,
    });

    g.text('STRONG DUALITY · OPTIMAL SADDLE POINT', 960, by + 38, 21, 'anchor', {
      color: PAPER_INK.emerald,
      a: aConc,
      weight: 700,
    });
    g.tex(`\\exists\\, (w^*, \\alpha^*, \\beta^*) : \\qquad \\textcolor{${PAPER_INK.prussian}}{p^*} \\;=\\; \\textcolor{${PAPER_INK.iris}}{d^*} \\;=\\; \\mathcal{L}(w^*, \\alpha^*, \\beta^*)`,
      960,
      by + 102,
      40,
      'formula',
      {color: PAPER_INK.carbon, a: aConc, write: tConc, ink: 'fountain'},
    );
  }

  // Bottom-right scholarly citation
  g.text('Ma & Ng, CS229 Notes §6.5', innerR, py + ph - 30, 20, 'source', {
    color: PAPER_INK.sepia,
    a: aCard,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 50: SVM Satisfies Slater's Conditions — Three Luminous Verification Rails
// ---------------------------------------------------------------------------
function draw50SvmSlater(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tR1 = on(b, 'rail1', 42);
  const tR2 = on(b, 'rail2', 42);
  const tR3 = on(b, 'rail3', 42);
  const tScale = on(b, 'rail3', 150);
  const tSeal = on(b, 'sealed', 48);

  const nodeX = 148;
  const eqX = 220;
  const railLeft = 104;
  const railRight = 1816;

  // --- RAIL 1: Convex Objective f(w) = 1/2 ||w||^2, Hessian = I >= 0 ---
  const y1 = 172;
  const a1 = Math.max(intro * 0.35, tR1);
  g.line([railLeft, y1 + 92, railRight, y1 + 92], P.axis, 1.2, intro * 0.35, false, true);
  if (tR1 > 0.01) {
    g.line([railLeft, y1 + 92, mix(railLeft, railRight, tR1), y1 + 92], P.green, 2.6, tR1 * 0.74, false, true, false, 8);
  }
  drawCheckNode(g, nodeX, y1, 25, tR1, intro);
  if (tR1 > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{f(w) = \\tfrac{1}{2}\\|w\\|^2} \\;\\;\\Longrightarrow\\;\\; \\nabla^2 f(w) = \\textcolor{${P.green}}{I \\succeq 0}`,
      eqX,
      y1 - 10,
      38,
      'formula',
      {color: P.white, a: tR1, align: 'left', write: tR1},
    );
    g.text('Strictly Convex', eqX, y1 + 48, 22, 'anchor', {
      color: P.cyan,
      a: tR1 * 0.85,
      align: 'left',
    });
  }

  // Rail 1 Miniature Vignette: Crisp 3x3 Identity Matrix I
  if (a1 > 0.01) {
    const mx = 1610;
    const my = y1 + 6;
    drawBracket(g, mx - 90, my - 62, my + 62, 'left', {color: P.green, st: 2.8, a: a1, hook: 15, glow: 8});
    drawBracket(g, mx + 90, my - 62, my + 62, 'right', {color: P.green, st: 2.8, a: a1, hook: 15, glow: 8});
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cx = mx + (c - 1) * 54;
        const cy = my + (r - 1) * 40;
        const diag = r === c;
        if (diag) {
          g.dot(cx, cy, 14, P.green, a1 * 0.24, false, 8);
          g.text('1', cx, cy, 27, 'number', {color: P.green, a: a1, weight: 700});
        } else {
          g.text('0', cx, cy, 24, 'number', {color: P.axis, a: a1 * 0.72});
        }
      }
    }
  }

  // --- RAIL 2: Affine Inequality Constraints g_i(w,b), No Equalities ---
  const y2 = 386;
  const a2 = Math.max(intro * 0.35, tR2);
  g.line([railLeft, y2 + 92, railRight, y2 + 92], P.axis, 1.2, intro * 0.35, false, true);
  if (tR2 > 0.01) {
    g.line([railLeft, y2 + 92, mix(railLeft, railRight, tR2), y2 + 92], P.green, 2.6, tR2 * 0.74, false, true, false, 8);
  }
  drawCheckNode(g, nodeX, y2, 25, tR2, intro);
  if (tR2 > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{g_i(w, b) = 1 - y^{(i)}(w^T x^{(i)} + b)} \\;\\; (\\text{affine, } l = 0)`,
      eqX,
      y2 - 10,
      35,
      'formula',
      {color: P.white, a: tR2, align: 'left', write: tR2},
    );
    g.text('Affine Constraints', eqX, y2 + 48, 22, 'anchor', {
      color: P.purple,
      a: tR2 * 0.85,
      align: 'left',
    });
  }

  // Rail 2 Miniature Vignette: Straight Affine Half-Space Plane
  if (a2 > 0.01) {
    const vx0 = 1485;
    const vx1 = 1735;
    const vy0 = y2 - 60;
    const vy1 = y2 + 68;
    g.poly(
      [
        [vx0, vy1],
        [vx1, vy0 + 18],
        [vx1, vy1],
      ],
      {fill: P.green, a: a2 * 0.9, fillAlpha: 0.18, main: false},
    );
    g.line([vx0, vy1, vx1, vy0 + 18], P.purple, 3.6, a2, false, true, false, 10);
    const midX = (vx0 + vx1) * 0.5;
    const midY = (vy1 + vy0 + 18) * 0.5;
    g.line([midX, midY, midX + 24, midY + 34], P.green, 2.8, a2, true, false, false, 8);
    g.tex('g_i \\le 0', midX + 82, midY + 46, 23, 'formula', {color: P.green, a: a2});
  }

  // --- RAIL 3: Strict Feasibility (Slater Rescaling on Separable Data) ---
  const y3 = 600;
  const a3 = Math.max(intro * 0.35, tR3);
  g.line([railLeft, y3 + 92, railRight, y3 + 92], P.axis, 1.2, intro * 0.35, false, true);
  if (tR3 > 0.01) {
    g.line([railLeft, y3 + 92, mix(railLeft, railRight, tR3), y3 + 92], P.green, 2.6, tR3 * 0.74, false, true, false, 8);
  }
  drawCheckNode(g, nodeX, y3, 25, tR3, intro);
  if (tR3 > 0.01) {
    g.tex(`(w, b) \\mapsto (c w, c b) \\implies y^{(i)}(w^T x^{(i)} + b) > 1 \\;\\; (\\textcolor{${P.green}}{g_i < 0})`,
      eqX,
      y3 - 10,
      34,
      'formula',
      {color: P.white, a: tR3, align: 'left', write: tR3},
    );
    g.text('Strict Feasibility', eqX, y3 + 48, 22, 'anchor', {
      color: P.green,
      a: tR3 * 0.85,
      align: 'left',
    });
  }

  // Rail 3 Miniature Vignette: Separable Data with Margin Rescaling
  if (a3 > 0.01) {
    const cx = 1610;
    const cy = y3 + 4;
    const sc = 74;
    const dirX = 0.62;
    const dirY = -0.78;
    const norX = 0.78;
    const norY = 0.62;
    const marginGap = mix(0.68, 0.28, tScale) * sc;
    g.line([cx - dirX * 82, cy + dirY * 82, cx + dirX * 82, cy - dirY * 82], P.gold, 3.0, a3, false, true, false, 10);
    g.line(
      [cx - dirX * 72 + norX * marginGap, cy + dirY * 72 - norY * marginGap, cx + dirX * 72 + norX * marginGap, cy - dirY * 72 - norY * marginGap],
      P.green,
      1.9,
      a3 * 0.85,
      false,
      false,
      true,
    );
    g.line(
      [cx - dirX * 72 - norX * marginGap, cy + dirY * 72 + norY * marginGap, cx + dirX * 72 - norX * marginGap, cy - dirY * 72 + norY * marginGap],
      P.green,
      1.9,
      a3 * 0.85,
      false,
      false,
      true,
    );

    for (const [px, py] of S50_POS_PTS) {
      const sx = cx + px * sc;
      const sy = cy - py * sc;
      if (tScale > 0.35) {
        drawRing(g, sx, sy, 10.5, P.green, {st: 1.9, a: ease((tScale - 0.35) / 0.65) * 0.88, glow: 8});
      }
      drawGlowDot(g, sx, sy, 5.8, P.cyan, {a: a3, glow: 10});
    }
    for (const [px, py] of S50_NEG_PTS) {
      const sx = cx + px * sc;
      const sy = cy - py * sc;
      if (tScale > 0.35) {
        drawRing(g, sx, sy, 10.5, P.green, {st: 1.9, a: ease((tScale - 0.35) / 0.65) * 0.88, glow: 8});
      }
      drawCross(g, sx, sy, 5.8, P.coral, {st: 2.6, a: a3, glow: 8});
    }
  }

  // --- BOTTOM CONVERGENCE SEAL: d* = p* = L(w*, b*, alpha*) ---
  if (tSeal > 0.01) {
    g.bezier([nodeX, y3 + 30], [nodeX, 792], [340, 792], [465, 792], P.green, {
      st: 2.8,
      a: tSeal * 0.86,
      t: tSeal,
      arrow: true,
      glow: 12,
    });
    g.bezier([railRight - 40, y3 + 92], [railRight - 40, 792], [1580, 792], [1455, 792], P.gold, {
      st: 2.8,
      a: tSeal * 0.86,
      t: tSeal,
      arrow: true,
      glow: 12,
    });

    const eqSeal = {latex: `\\textcolor{${P.green}}{\\text{Slater Verified}} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{d^*} \\;=\\; \\textcolor{${P.cyan}}{p^*} \\;=\\; \\mathcal{L}(\\textcolor{${P.gold}}{w^*, b^*, \\alpha^*})`}.latex;
    texFrame(g, eqSeal, 960, 792, 40, 'center', P.gold, tSeal * 0.92, {
      padX: 36,
      padY: 20,
      st: 2.4,
      glow: 16,
      main: true,
    });
    g.tex(eqSeal, 960, 792, 40, 'formula', {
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
