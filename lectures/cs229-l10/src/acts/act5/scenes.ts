// Stanford CS229 L10 - Act 5 (The E-Step, M-Step & Exact K-Means Duality, s41-s50)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters anywhere on canvas (pure math notation + sparse 1-3 word English labels).
//   2) ZERO jitter: locked 2D camera, zero idle sine oscillation -> 60-frame static-shimmer = 0.
//   3) Minimalist geometry: zero PPT headers, zero bottom banners, zero g.glass(), zero bilingualAnchor().
//   4) NO cotton-paper plates in Act 5; Question #4 (s49) keeps (960, 831) strictly clear for 180f gold ring.
import {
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
  safeText,
  type Axes2D,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  S43_CENTERS,
  S43_ROWS,
  S44_POINTS,
  S44_TOTALS,
  S45_HULL,
  S45_MU_NEW,
  S45_MU_OLD,
  S45_POINTS,
  S45_SUM_W,
  S46_COV,
  S46_MU,
  S46_POINTS,
  S48_BLUE_MU,
  S48_POINTS,
  S48_RED_MU,
  S48_STAR_PT,
  S49_GMM_LL,
  S49_KMEANS_J,
  S50_THETA_NEXT,
  S50_THETA_T,
  gauss1D,
  gauss2DAniso,
  s50Surrogate,
  s50TrueLL,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE compliant, zero shimmer)
// ---------------------------------------------------------------------------

function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  {
    rot = 0,
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0,
    glow = 0,
    segs = 64,
    main = false,
  }: {
    rot?: number;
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
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawDashedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  {
    rot = 0,
    st = 2.0,
    a = 1,
    glow = 6,
    segs = 56,
    main = false,
  }: {
    rot?: number;
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  g.path(pts, color, st, a, main, true, glow);
}

function drawFilledCurve2D(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  {
    steps = 72,
    fill = P.cyan,
    fillAlpha = 0.14,
    a = 1,
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
    yBase = ax.yRange[0],
    main = false,
  }: {
    steps?: number;
    fill?: string;
    fillAlpha?: number;
    a?: number;
    xMin?: number;
    xMax?: number;
    yBase?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [[ax.px(xMin), ax.py(yBase)]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xMax, i / steps);
    const sy = Math.max(ax.y1, Math.min(ax.y0, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xMax), ax.py(yBase)]);
  g.poly(pts, {fill, a, fillAlpha, main});
}

function drawCentroidCross(
  g: Stage,
  x: number,
  y: number,
  color: string,
  a: number,
  {r = 14, ringR = 22, glow = 12, main = true}: {r?: number; ringR?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  drawRing(g, x, y, ringR, color, {st: 2.0, a: a * 0.55, glow: glow * 0.6, main: false});
  drawCross(g, x, y, r, color, {st: 4.2, a, glow, main});
  g.dot(x, y, 3.4, P.white, a * 0.9, false, 0);
}

function drawHorizontalBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 'up' | 'down',
  color: string,
  a: number,
  depth = 12,
): void {
  if (a <= 0.005) return;
  const dy = dir === 'down' ? depth : -depth;
  const xm = 0.5 * (x0 + x1);
  g.path(
    [
      [x0, y],
      [x0, y + dy * 0.55],
      [xm - 10, y + dy * 0.55],
      [xm, y + dy],
      [xm + 10, y + dy * 0.55],
      [x1, y + dy * 0.55],
      [x1, y],
    ],
    color,
    2.2,
    a,
    false,
    false,
    8,
  );
}

// ===========================================================================
// s41 - Mixing Weights Intuition: Equal Density Crossing vs 100x Prior Flip
// ===========================================================================
function paintS41(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPhi = on(b, 'phi', 48);
  const tLearn = on(b, 'learn', 48);
  const tCross = on(b, 'crossing', 54);
  const tFifty = on(b, 'fifty', 42);
  const tHundred = on(b, 'hundred', 96);
  const tAlmost = on(b, 'almost', 54);
  const tBayes = on(b, 'bayes', 48);

  const ax = createAxes2D({
    x0: 145,
    y0: 745,
    x1: 1355,
    y1: 205,
    xRange: [-4.6, 6.2],
    yRange: [0, 0.52],
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [-4, -2, 0, 2, 4, 6],
    yTicks: [0.1, 0.2, 0.3, 0.4, 0.5],
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });

  // Two 1D Gaussians with equal sigma so their unweighted curves cross at exact x* = 0.8
  const mu1 = -1.2;
  const mu2 = 2.8;
  const sig = 1.35;
  const xStar = 0.8;

  // Visual height scaling: equal raw densities (scale = 1.0) -> weighted by 1:100 prior
  // We keep cluster 1 clearly legible at 0.14x while cluster 2 scales up to 1.68x so the 100x shift dominates!
  const scale1 = mix(1.0, 0.14, tHundred);
  const scale2 = mix(1.0, 1.62, tHundred);

  const fn1 = (x: number) => scale1 * gauss1D(x, mu1, sig);
  const fn2 = (x: number) => scale2 * gauss1D(x, mu2, sig);

  // Ghost unweighted reference curves left softly behind during the 100x prior morph
  if (tHundred > 0.01) {
    drawCurve2D(g, ax, (x) => gauss1D(x, mu1, sig), {
      color: P.cyan,
      st: 1.6,
      a: intro * tHundred * 0.28,
      dashed: true,
      glow: 0,
      main: false,
    });
    drawCurve2D(g, ax, (x) => gauss1D(x, mu2, sig), {
      color: P.coral,
      st: 1.6,
      a: intro * tHundred * 0.28,
      dashed: true,
      glow: 0,
      main: false,
    });
  }

  // Soft shaded washes under the two active density curves
  drawFilledCurve2D(g, ax, fn1, {
    fill: P.cyan,
    fillAlpha: mix(0.14, 0.07, tHundred),
    a: intro,
    main: false,
  });
  drawFilledCurve2D(g, ax, fn2, {
    fill: P.coral,
    fillAlpha: mix(0.14, 0.20, tHundred),
    a: intro,
    main: false,
  });

  // Main Gaussian curves
  drawCurve2D(g, ax, fn1, {
    color: P.cyan,
    st: 3.8,
    a: intro * mix(1.0, 0.82, tHundred),
    t: ease(clamp(intro * 1.15)),
    glow: 10,
    main: true,
  });
  drawCurve2D(g, ax, fn2, {
    color: P.coral,
    st: 3.8,
    a: intro,
    t: ease(clamp(intro * 1.15)),
    glow: 12,
    main: true,
  });

  // Curve equation tags smoothly hand off from raw N_j to weighted phi_j N_j
  const [rawTagA, wTagA] = phaseSwap(tHundred);
  const peak1Y = ax.py(fn1(mu1)) - 42;
  const peak2Y = Math.max(158, ax.py(fn2(mu2)) - 44);
  if (rawTagA > 0.01) {
    g.tex('\\mathcal{N}_1(x)', ax.px(mu1), peak1Y, 30, 'formula', {
      color: P.cyan,
      a: intro * rawTagA,
    });
    g.tex('\\mathcal{N}_2(x)', ax.px(mu2), peak2Y, 30, 'formula', {
      color: P.coral,
      a: intro * rawTagA,
    });
  }
  if (wTagA > 0.01) {
    g.tex('\\phi_1 \\mathcal{N}_1(x)', ax.px(mu1), peak1Y, 30, 'formula', {
      color: P.cyan,
      a: intro * wTagA,
    });
    g.tex('\\phi_2 \\mathcal{N}_2(x)', ax.px(mu2), peak2Y, 30, 'formula', {
      color: P.coral,
      a: intro * wTagA,
    });
  }

  // Exact crossing probe at x* = 0.8
  const y1Star = fn1(xStar);
  const y2Star = fn2(xStar);
  const sxStar = ax.px(xStar);
  const sy1Star = ax.py(y1Star);
  const sy2Star = ax.py(y2Star);

  if (tCross > 0.005) {
    drawProbe2D(g, ax, xStar, y2Star, {
      a: tCross,
      vProgress: tCross,
      hProgress: 0,
      color: P.gold,
      glow: 10,
    });

    // Horizontal crosshair tick at crossing height
    g.line([sxStar - 22, sy2Star, sxStar + 22, sy2Star], P.gold, 2.2, tCross * 0.85, false, false, false, 8);
    g.tex('x^*', sxStar, ax.y0 + 62, 32, 'formula', {color: P.gold, a: tCross});

    // Crossing dot smoothly crossfades from purple (50/50) -> decisive coral (cluster 2)
    const [aSplit, aCoral] = crossfade(tAlmost);
    if (aSplit > 0.01) {
      drawGlowDot(g, sxStar, sy1Star, 9.5, P.purple, {a: tCross * aSplit, glow: 14, main: true});
    }
    if (aCoral > 0.01) {
      drawGlowDot(g, sxStar, sy1Star, 7.0, P.cyan, {a: tCross * aCoral * 0.85, glow: 8, main: false});
      drawGlowDot(g, sxStar, sy2Star, 10.5, P.coral, {a: tCross * aCoral, glow: 16, main: true});
    }

    // Dramatic vertical golden gap bracket between phi_1 N_1(x*) and phi_2 N_2(x*)
    if (tHundred > 0.15) {
      const gapA = ease((tHundred - 0.15) / 0.85);
      g.line([sxStar + 18, sy1Star, sxStar + 18, sy2Star], P.coral, 3.4, gapA * 0.92, true, true, false, 12);
    }

    // Equal Density / 50-50 badge fades out as 100x prior takes over
    const [aEq, aFlip] = phaseSwap(tHundred);
    if (aEq > 0.01) {
      safeText(g, 'Equal Density', sxStar, sy1Star - 78, 25, 'anchor', {
        color: P.gold,
        a: tCross * aEq * 0.95,
        weight: 700,
      });
      safeText(g, '50 / 50', sxStar, sy1Star - 44, 24, 'number', {
        color: P.purple,
        a: tFifty * aEq * 0.95,
        weight: 700,
      });
    }
    if (aFlip > 0.01) {
      safeText(g, 'Cluster 2 Wins', sxStar + 148, sy2Star - 10, 24, 'anchor', {
        color: P.coral,
        a: tAlmost * aFlip * 0.95,
        weight: 700,
      });
    }
  }

  // Right Mixing-Weight Prior Meter (x in [1460, 1825])
  if (tPhi > 0.005) {
    const baseLineY = 745;
    const maxBarH = 445;
    const barW = 88;
    const xBar1 = 1505;
    const xBar2 = 1675;

    // Subtle meter baseline
    g.line([1455, baseLineY, 1815, baseLineY], P.gloss, 2.2, tPhi * 0.85, false, true);

    // Bars scale smoothly from 0.50 / 0.50 -> 0.01 / 0.99
    const p1 = mix(0.50, 0.01, tHundred);
    const p2 = mix(0.50, 0.99, tHundred);
    const h1 = Math.max(12, p1 * maxBarH);
    const h2 = Math.max(12, p2 * maxBarH);

    g.gradRect([xBar1, baseLineY - h1, barW, h1], P.blue, P.cyan, {
      dir: 'y',
      line: P.cyan,
      st: 1.8,
      a: tPhi,
      glow: 8,
      main: true,
    });
    g.gradRect([xBar2, baseLineY - h2, barW, h2], P.orange, P.coral, {
      dir: 'y',
      line: P.coral,
      st: 1.8,
      a: tPhi,
      glow: mix(8, 16, tHundred),
      main: true,
    });

    g.tex('\\phi_1', xBar1 + barW * 0.5, baseLineY + 42, 30, 'formula', {color: P.cyan, a: tPhi});
    g.tex('\\phi_2', xBar2 + barW * 0.5, baseLineY + 42, 30, 'formula', {color: P.coral, a: tPhi});

    // Live numeric readouts above bars
    safeText(g, `${Math.round(p1 * 100)}%`, xBar1 + barW * 0.5, baseLineY - h1 - 24, 24, 'number', {
      color: P.cyan,
      a: tPhi,
      weight: 700,
    });
    safeText(g, `${Math.round(p2 * 100)}%`, xBar2 + barW * 0.5, baseLineY - h2 - 24, 24, 'number', {
      color: P.coral,
      a: tPhi,
      weight: 700,
    });

    // Learned from data vs 100x Prior caption cleanly above meter
    const [aLearnLabel, aHundredLabel] = phaseSwap(tHundred);
    if (aLearnLabel > 0.01) {
      safeText(g, 'Learned Prior', 1634, 232, 24, 'anchor', {
        color: P.gloss,
        a: tLearn * aLearnLabel * 0.9,
      });
    }
    if (aHundredLabel > 0.01) {
      g.tex('100\\times \\text{ Prior}', 1634, 232, 28, 'anchor', {
        color: P.gold,
        a: aHundredLabel,
      });
    }
  }

  // Top Bayes' Rule synthesis equation & label
  if (tBayes > 0.005) {
    g.tex(
      `p(z = j \\mid x^*) \\propto \\textcolor{${P.coral}}{\\phi_j}\\, \\textcolor{${P.cyan}}{p(x^* \\mid z = j)}`,
      750,
      106,
      36,
      'formula',
      {color: P.white, a: tBayes, write: tBayes},
    );
    safeText(g, "Bayes' Rule", 1634, 106, 28, 'anchor', {
      color: P.gold,
      a: tBayes,
      weight: 700,
    });
  }
}

// ===========================================================================
// s42 - Forward Model vs Posterior Inversion (Bayes Pipeline)
// ===========================================================================
function paintS42(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tFwd = on(b, 'forward', 54);
  const tCause = on(b, 'cause', 48);
  const tDens = on(b, 'density', 52);
  const tObs = on(b, 'observed', 50);
  const tGuess = on(b, 'guesses', 56);
  const tRev = on(b, 'reverse', 56);
  const tInv = on(b, 'invert', 52);

  const leftX = 355;
  const rightX = 1565;
  const cy = 445;
  const nodeR = 132;

  // Left Node: Latent Source z^(i)
  drawEllipse(g, leftX, cy, nodeR, nodeR, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.8,
    a: intro,
    fillAlpha: 0.07,
    glow: 12,
    main: true,
  });
  drawDashedEllipse(g, leftX, cy, nodeR + 16, nodeR + 16, P.blue, {
    st: 1.4,
    a: intro * 0.45,
    glow: 0,
  });

  // Discrete latent clusters inside Left Node
  const latentDots: readonly [number, number, string][] = [
    [leftX - 48, cy - 42, P.cyan],
    [leftX + 46, cy - 36, P.coral],
    [leftX, cy + 54, P.purple],
  ];
  for (const [dx, dy, col] of latentDots) {
    drawGlowDot(g, dx, dy, 8.5, col, {a: intro * mix(0.45, 0.95, tCause), glow: 10});
  }
  g.tex('z^{(i)} = j', leftX, cy + 2, 34, 'formula', {color: P.white, a: intro});
  safeText(g, 'Latent Cause', leftX, cy - nodeR - 44, 24, 'anchor', {
    color: P.cyan,
    a: intro * 0.92,
    weight: 700,
  });

  // Right Node: Observed Data Point x^(i)
  const obsA = intro * mix(0.65, 1.0, tObs);
  drawEllipse(g, rightX, cy, nodeR, nodeR, {
    fill: P.gold,
    line: P.gold,
    st: 2.8,
    a: obsA,
    fillAlpha: 0.07,
    glow: mix(8, 16, tObs),
    main: true,
  });
  drawDashedEllipse(g, rightX, cy, nodeR + 16, nodeR + 16, P.gold, {
    st: 1.4,
    a: obsA * 0.42,
    glow: 0,
  });
  // Subtle coordinate axes inside Right Node
  g.line([rightX - 78, cy + 44, rightX + 82, cy + 44], P.axis, 1.6, obsA * 0.75, true);
  g.line([rightX - 60, cy + 62, rightX - 60, cy - 68], P.axis, 1.6, obsA * 0.75, true);
  drawGlowDot(g, rightX + 26, cy - 22, 9.5, P.gold, {a: obsA, glow: 14});
  g.tex('x^{(i)}', rightX + 26, cy + 12, 34, 'formula', {color: P.white, a: obsA});
  safeText(g, 'Observed Data', rightX, cy - nodeR - 44, 24, 'anchor', {
    color: P.gold,
    a: obsA * 0.95,
    weight: 700,
  });

  // Top Forward Model Arch: z^(i) -> x^(i)
  if (tFwd > 0.005) {
    g.bezier([leftX + 108, cy - 102], [685, 162], [1235, 162], [rightX - 108, cy - 102], P.cyan, {
      st: 4.0,
      a: tFwd * 0.96,
      t: tFwd,
      arrow: true,
      main: true,
      glow: 14,
    });
    safeText(g, 'Forward Model', 960, 152, 26, 'anchor', {
      color: P.cyan,
      a: tFwd * 0.96,
      weight: 700,
    });
  }
  if (tDens > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{p(x^{(i)} \\mid z^{(i)} = j;\\, \\mu, \\Sigma)}`,
      960,
      94,
      36,
      'formula',
      {color: P.cyan, a: tDens, write: tDens},
    );
  }

  // Center Interlocking Parameter Rings (phi, mu, Sigma)
  if (tGuess > 0.005) {
    const rRing = 64 * tGuess;
    const rings: readonly [number, number, string, string][] = [
      [888, cy - 28, P.cyan, '\\phi'],
      [1032, cy - 28, P.gold, '\\mu'],
      [960, cy + 44, P.purple, '\\Sigma'],
    ];
    for (const [rx, ry, col, tex] of rings) {
      drawEllipse(g, rx, ry, rRing, rRing, {
        fill: col,
        line: col,
        st: 2.4,
        a: tGuess * 0.92,
        fillAlpha: 0.09,
        glow: 10,
        main: true,
      });
      g.tex(tex, rx, ry + 2, 34, 'formula', {color: col, a: tGuess});
    }
    safeText(g, 'Current Parameters', 960, cy - 122, 22, 'gloss', {
      color: P.gloss,
      a: tGuess * 0.88,
    });
  }

  // Bottom Posterior Inversion Arch: x^(i) -> z^(i)
  if (tRev > 0.005) {
    g.bezier([rightX - 108, cy + 102], [1235, 728], [685, 728], [leftX + 108, cy + 102], P.gold, {
      st: 4.2,
      a: tRev * 0.96,
      t: tRev,
      arrow: true,
      main: true,
      glow: 16,
    });
    safeText(g, 'Posterior Inversion', 960, 738, 26, 'anchor', {
      color: P.gold,
      a: tRev * 0.96,
      weight: 700,
    });
    g.tex(
      `\\textcolor{${P.gold}}{p(z^{(i)} = j \\mid x^{(i)};\\, \\phi, \\mu, \\Sigma)}`,
      960,
      804,
      36,
      'formula',
      {color: P.gold, a: tRev, write: tRev},
    );
  }

  // Subtle vertical coupling arrows linking Parameters -> Posterior Inversion at invert
  if (tInv > 0.005) {
    g.line([960, cy + 112, 960, 646], P.gold, 2.4, tInv * 0.85, true, false, true, 10);
    safeText(g, "Bayes' Rule", 986, 602, 23, 'anchor', {
      color: P.gold,
      a: tInv * 0.92,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s43 - E-Step Equation & Live Soft-Responsibility Matrix (n x k)
// ===========================================================================
function paintS43(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tEstep = on(b, 'estep', 52);
  const tEvery = on(b, 'every', 54);
  const tWeight = on(b, 'weight', 52);
  const tPost = on(b, 'posterior', 54);
  const tNum = on(b, 'numerator', 54);
  const tDen = on(b, 'denominator', 54);
  const tValid = on(b, 'valid', 50);

  // Top-left minimal label
  safeText(g, 'E-Step', 142, 98, 30, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.7, tEstep),
    align: 'left',
    weight: 700,
  });

  // Hero Single-Call E-Step Equation centered in upper half
  if (tEstep > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{w_j^{(i)}} := p(z^{(i)} = j \\mid x^{(i)};\\, \\phi, \\mu, \\Sigma) = \\frac{\\textcolor{${P.cyan}}{p(x^{(i)} \\mid z^{(i)} = j;\\, \\mu, \\Sigma)\\,\\phi_j}}{\\textcolor{${P.purple}}{\\sum_{l=1}^{k} p(x^{(i)} \\mid z^{(i)} = l;\\, \\mu, \\Sigma)\\,\\phi_l}}`, 960, 204, 34, 'formula', {
      color: P.white,
      a: tEstep,
      write: tEstep,
    });
  }

  // Highlight callouts pointing cleanly to LHS, Numerator, and Denominator
  if (tWeight > 0.005) {
    drawHorizontalBrace(g, 492, 550, 248, 'down', P.gold, tWeight * 0.9, 12);
    safeText(g, 'Responsibility', 521, 290, 21, 'anchor', {
      color: P.gold,
      a: tWeight * 0.92,
    });
  }
  if (tNum > 0.005) {
    drawHorizontalBrace(g, 1025, 1385, 134, 'up', P.cyan, tNum * 0.92, 12);
    safeText(g, 'Joint Likelihood', 1205, 98, 22, 'anchor', {
      color: P.cyan,
      a: tNum * 0.95,
      weight: 700,
    });
  }
  if (tDen > 0.005) {
    drawHorizontalBrace(g, 995, 1420, 286, 'down', P.purple, tDen * 0.92, 12);
    safeText(g, 'Normalizing Sum', 1208, 326, 22, 'anchor', {
      color: P.purple,
      a: tDen * 0.95,
      weight: 700,
    });
  }

  // Bottom Left: Compact 2D Cluster Scatter (x in [120, 565], y in [395, 835])
  const ax = createAxes2D({
    x0: 135,
    y0: 820,
    x1: 560,
    y1: 405,
    xRange: [-3.5, 3.5],
    yRange: [-3.2, 3.0],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    gridAlpha: 0.10,
    main: true,
  });

  const cCols = [P.cyan, P.coral, P.purple] as const;
  const cRots = [-0.25, 0.22, 0.08] as const;
  for (let j = 0; j < 3; j++) {
    const [cx, cy] = S43_CENTERS[j];
    const sx = ax.px(cx);
    const sy = ax.py(cy);
    drawEllipse(g, sx, sy, 86, 62, {
      rot: cRots[j],
      fill: cCols[j],
      line: cCols[j],
      st: 2.0,
      a: intro * 0.85,
      fillAlpha: 0.11,
      glow: 8,
      main: true,
    });
    drawCentroidCross(g, sx, sy, cCols[j], intro * 0.88, {r: 8, ringR: 13, glow: 8, main: false});
  }

  // Scatter points numbered 1..6
  for (let i = 0; i < S43_ROWS.length; i++) {
    const row = S43_ROWS[i];
    const sx = ax.px(row.x);
    const sy = ax.py(row.y);
    const rowT = ease(clamp((tEvery * 1.4 - i * 0.12) / 0.55));
    const maxJ = row.w[0] >= row.w[1] && row.w[0] >= row.w[2] ? 0 : row.w[1] >= row.w[2] ? 1 : 2;
    const [aW, aC] = crossfade(tPost);
    if (aW > 0.01) {
      drawGlowDot(g, sx, sy, 7.5, P.white, {a: intro * aW * 0.92, glow: 8, main: true});
    }
    if (aC > 0.01) {
      drawGlowDot(g, sx, sy, 8.2, cCols[maxJ], {a: intro * aC * 0.96, glow: 10, main: true});
    }
    safeText(g, String(row.id), sx + 15, sy - 14, 20, 'number', {
      color: P.gloss,
      a: intro * Math.max(0.55, rowT),
    });
  }

  // Bottom Right: Live n x k Soft-Responsibility Matrix (x in [685, 1765], y in [400, 825])
  const matX = 760;
  const matW = 795;
  const matTop = 445;
  const rowStep = 61;
  const barH = 38;
  const matBot = matTop + S43_ROWS.length * rowStep - 16;

  // Crisp matrix brackets
  drawBracket(g, matX - 18, matTop - 16, matBot + 8, 'left', {
    color: P.gloss,
    st: 2.6,
    a: intro * 0.9,
    main: true,
  });
  drawBracket(g, matX + matW + 18, matTop - 16, matBot + 8, 'right', {
    color: P.gloss,
    st: 2.6,
    a: intro * 0.9,
    main: true,
  });

  // Column cluster headers
  const colW = matW / 3;
  for (let j = 0; j < 3; j++) {
    g.tex(`j = ${j + 1}`, matX + colW * (j + 0.5), matTop - 38, 28, 'formula', {
      color: cCols[j],
      a: intro,
    });
  }

  // Matrix rows: stacked glowing probability bars summing to 1.00
  for (let i = 0; i < S43_ROWS.length; i++) {
    const row = S43_ROWS[i];
    const ry = matTop + i * rowStep;
    const fillT = ease(clamp((tPost * 1.45 - i * 0.1) / 0.55));

    // Row index label
    g.tex(`x^{(${row.id})}`, matX - 66, ry + barH * 0.5, 26, 'formula', {
      color: P.gloss,
      a: intro * 0.92,
    });

    // Subtle track outline
    g.rect([matX, ry, matW, barH], P.axis, 1.4, intro * 0.55, true);

    // Stacked probability segments
    let cursor = matX;
    for (let j = 0; j < 3; j++) {
      const segW = matW * row.w[j] * fillT;
      if (segW > 2) {
        g.data([cursor, ry + 2, Math.max(0, segW - 2), barH - 4], cCols[j], fillT * 0.9, 6);
        if (segW > 78) {
          safeText(g, row.w[j].toFixed(2), cursor + segW * 0.5, ry + barH * 0.5 + 1, 21, 'number', {
            color: P.bg,
            a: fillT,
            weight: 700,
          });
        }
      }
      cursor += segW;
    }

    // Valid probability vector row sum = 1.00
    if (tValid > 0.005) {
      safeText(g, '= 1.00', matX + matW + 84, ry + barH * 0.5 + 1, 24, 'number', {
        color: P.green,
        a: tValid * 0.96,
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s44 - M-Step I: Mixing Weights phi_j via Fractional Mass Streams
// ===========================================================================
function paintS44(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tMstep = on(b, 'mstep', 48);
  const tFrac = on(b, 'fractional', 54);
  const tMix = on(b, 'mixing', 54);
  const tAvg = on(b, 'average', 60);
  const tForm = on(b, 'formula', 54);
  const tHalf = on(b, 'half', 54);

  // Top labels & Hero Formula
  safeText(g, 'M-Step', 140, 102, 30, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.72, tMstep),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Mixing Weights', 1780, 102, 28, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.5, tMix),
    align: 'right',
    weight: 700,
  });

  if (tForm > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\phi_j} := \\frac{1}{n} \\sum_{i=1}^{n} \\textcolor{${P.cyan}}{w_j^{(i)}}`, 960, 144, 44, 'formula', {
      color: P.white,
      a: tForm,
      write: tForm,
    });
  }

  const cCols = [P.cyan, P.coral, P.purple] as const;

  // Soft reference ellipses on Left Data Stage (x in [160, 770], y in [280, 815])
  drawEllipse(g, 285, 415, 132, 128, {
    fill: P.cyan,
    line: P.cyan,
    st: 1.8,
    a: intro * 0.75,
    fillAlpha: 0.07,
    glow: 6,
    main: true,
  });
  drawEllipse(g, 665, 428, 122, 122, {
    fill: P.coral,
    line: P.coral,
    st: 1.8,
    a: intro * 0.75,
    fillAlpha: 0.07,
    glow: 6,
    main: true,
  });
  drawEllipse(g, 480, 712, 140, 96, {
    fill: P.purple,
    line: P.purple,
    st: 1.8,
    a: intro * 0.75,
    fillAlpha: 0.07,
    glow: 6,
    main: true,
  });

  // Right Accumulator Columns (3 vertical mass towers normalized by 1/n, n = 8)
  const colXs = [1210, 1435, 1660] as const;
  const colW = 132;
  const baseLineY = 785;
  const unitH = 112; // 1.0 full point count = 112px; max stack 3.5 -> 392px (top at y = 393)

  g.line([1145, baseLineY, 1835, baseLineY], P.gloss, 2.4, intro * 0.9, false, true);

  // Horizontal subtle unit reference ticks (1/n .. 4/n)
  for (let u = 1; u <= 4; u++) {
    const ty = baseLineY - u * unitH;
    g.line([1155, ty, 1820, ty], P.axis, 1.1, intro * 0.25, false, false, true);
    safeText(g, `${u}/8`, 1126, ty, 20, 'number', {color: P.gloss, a: tAvg * 0.85, align: 'right'});
  }

  // Track running stack heights in each column for crisp block stacking + stream targeting
  const stackCur = [0, 0, 0];

  // Draw glowing mass streams from each point to its target column(s)
  for (let i = 0; i < S44_POINTS.length; i++) {
    const pt = S44_POINTS[i];
    const isMid = Boolean(pt.isMidpoint);
    const streamT = isMid
      ? Math.max(tMix * 0.55, tHalf)
      : ease(clamp((tMix * 1.4 - i * 0.08) / 0.6));

    for (let j = 0; j < 3; j++) {
      const w = pt.w[j];
      if (w <= 0) continue;
      const targetX = colXs[j];
      const targetY = baseLineY - (stackCur[j] + w * 0.5) * unitH;
      const col = cCols[j];

      if (streamT > 0.005) {
        const isHot = isMid && tHalf > 0.05;
        g.bezier(
          [pt.x + 12, pt.y],
          [mix(pt.x, targetX, 0.42), pt.y],
          [mix(pt.x, targetX, 0.58), targetY],
          [targetX - 4, targetY],
          isHot ? P.gold : col,
          {
            st: isHot ? 4.2 : 1.6 + 2.4 * w,
            a: streamT * (isHot ? 0.95 : 0.62),
            t: streamT,
            arrow: isHot,
            glow: isHot ? 14 : 6,
            main: true,
          },
        );
      }

      // Fractional block inside accumulator column
      const blockH = w * unitH * streamT;
      if (blockH > 2) {
        const by = baseLineY - stackCur[j] * unitH - blockH;
        const blockColor = isMid ? P.gold : col;
        g.gradRect([targetX, by + 2, colW, Math.max(0, blockH - 4)], col, blockColor, {
          dir: 'x',
          line: isMid ? P.gold : P.white,
          st: isMid ? 2.2 : 1.2,
          a: streamT * 0.92,
          glow: isMid ? 12 : 6,
          main: true,
        });
        if (blockH > 32) {
          safeText(
            g,
            w === 1 ? '1.0' : '0.5',
            targetX + colW * 0.5,
            by + blockH * 0.5 + 1,
            21,
            'number',
            {color: P.bg, a: streamT, weight: 700},
          );
        }
      }

      stackCur[j] += w;
    }
  }

  // Draw data points on top of streams
  for (let i = 0; i < S44_POINTS.length; i++) {
    const pt = S44_POINTS[i];
    if (pt.isMidpoint) {
      // Midpoint 50/50 split marker
      drawRing(g, pt.x, pt.y, mix(15, 22, tHalf), P.gold, {
        st: 2.8,
        a: intro * Math.max(0.6, tHalf),
        glow: 14,
      });
      drawGlowDot(g, pt.x, pt.y, 10, P.purple, {a: intro, glow: 14, main: true});
      safeText(g, '0.5 / 0.5', pt.x, pt.y - 36, 22, 'number', {
        color: P.gold,
        a: Math.max(tFrac * 0.85, tHalf),
        weight: 700,
      });
    } else {
      const col = pt.w[0] > 0.5 ? P.cyan : pt.w[1] > 0.5 ? P.coral : P.purple;
      drawGlowDot(g, pt.x, pt.y, 9.5, col, {a: intro, glow: 10, main: true});
    }
  }

  // Column footers & final normalized mixing weights phi_j
  for (let j = 0; j < 3; j++) {
    const cx = colXs[j] + colW * 0.5;
    g.tex(`\\phi_${j + 1}`, cx, baseLineY + 42, 32, 'formula', {color: cCols[j], a: intro});
    const topY = baseLineY - S44_TOTALS[j] * unitH - 30;
    const valStr = (S44_TOTALS[j] / 8).toFixed(2);
    safeText(g, valStr, cx, topY, 26, 'number', {
      color: cCols[j],
      a: tAvg * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s45 - M-Step II: Weighted Mean mu_j & Effective Count Denominator
// ===========================================================================
function paintS45(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tWeight = on(b, 'weight', 56);
  const tSum = on(b, 'sum', 54);
  const tEff = on(b, 'effective', 54);
  const tDenom = on(b, 'denom', 54);
  const tConvex = on(b, 'convex', 54);
  const tEmpty = on(b, 'empty', 52);
  const tVanish = on(b, 'vanish', 54);

  // Top-left label
  safeText(g, 'Weighted Mean', 140, 102, 28, 'anchor', {
    color: P.cyan,
    a: intro * 0.92,
    align: 'left',
    weight: 700,
  });

  // Top Hero Equation (single-call g.tex)
  if (tSum > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\mu_j} := \\frac{\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{w_j^{(i)}}\\, x^{(i)}}{\\textcolor{${P.gold}}{\\sum_{i=1}^{n} w_j^{(i)}}}`, 960, 148, 44, 'formula', {
      color: P.white,
      a: tSum,
      write: tSum,
    });
  }

  // Golden underline highlight on denominator at denom
  if (tDenom > 0.005) {
    drawHorizontalBrace(g, 895, 1135, 224, 'down', P.gold, tDenom * 0.95, 12);
    safeText(g, 'Effective Count', 1015, 262, 22, 'anchor', {
      color: P.gold,
      a: tDenom * 0.96,
      weight: 700,
    });
  }

  // Main 2D Tether Stage (x in [145, 1300], y in [300, 825])
  const ax = createAxes2D({
    x0: 150,
    y0: 815,
    x1: 1280,
    y1: 305,
    xRange: [-1.4, 5.6],
    yRange: [-0.2, 3.4],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [-1, 0, 1, 2, 3, 4, 5],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.11,
    main: true,
  });

  // Smooth centroid glide from mu_old -> exact weighted balance point mu_new
  const glide = ease(clamp(tWeight * 0.35 + tEff * 0.65));
  const muX = mix(S45_MU_OLD[0], S45_MU_NEW[0], glide);
  const muY = mix(S45_MU_OLD[1], S45_MU_NEW[1], glide);
  const muPx = ax.px(muX);
  const muPy = ax.py(muY);

  // Convex hull polygon of active points at convex
  if (tConvex > 0.005) {
    const hullPts: Point[] = S45_HULL.map(([hx, hy]) => [ax.px(hx), ax.py(hy)]);
    g.poly(hullPts, {
      fill: P.cyan,
      line: P.lightCyan,
      st: 2.0,
      a: tConvex * 0.88,
      fillAlpha: 0.075,
      glow: 8,
      main: true,
    });
    safeText(g, 'Convex Hull', ax.px(3.55), ax.py(2.98), 22, 'anchor', {
      color: P.lightCyan,
      a: tConvex * 0.92,
      weight: 700,
    });
  }

  // Ghost initial centroid + dashed travel path
  const oldPx = ax.px(S45_MU_OLD[0]);
  const oldPy = ax.py(S45_MU_OLD[1]);
  if (glide > 0.02) {
    drawRing(g, oldPx, oldPy, 13, P.gloss, {st: 1.8, a: intro * 0.5, glow: 0});
    g.line([oldPx, oldPy, muPx, muPy], P.gold, 2.4, intro * 0.72, true, false, true, 8);
  }

  // Weighted responsibility tethers pulling centroid mu_j
  for (const pt of S45_POINTS) {
    const px = ax.px(pt.x);
    const py = ax.py(pt.y);
    const tetherA = intro * (0.22 + 0.78 * tWeight) * (0.18 + 0.82 * pt.w);
    const col = pt.w > 0.65 ? P.cyan : pt.w > 0.25 ? P.purple : P.coral;
    g.line([px, py, muPx, muPy], col, 1.0 + 4.4 * pt.w, tetherA, false, true, pt.w < 0.2, pt.w > 0.65 ? 8 : 0);
  }

  // Data points sized & colored by responsibility weight w_j^(i)
  for (const pt of S45_POINTS) {
    const px = ax.px(pt.x);
    const py = ax.py(pt.y);
    const col = pt.w > 0.65 ? P.cyan : pt.w > 0.25 ? P.purple : P.coral;
    drawGlowDot(g, px, py, 5.5 + 5.2 * pt.w, col, {
      a: intro * (0.45 + 0.55 * pt.w),
      glow: pt.w > 0.5 ? 11 : 4,
      main: true,
    });
    if (pt.w > 0.85 || pt.w < 0.15) {
      const below = pt.y < 1.6 && pt.w > 0.5;
      const right = pt.x > 2.6 && pt.w > 0.5;
      safeText(
        g,
        pt.w.toFixed(2),
        right ? px + 34 : px,
        below ? py + 24 : right ? py + 2 : py - 22,
        20,
        'number',
        {
          color: col,
          a: tWeight * 0.88,
        },
      );
    }
  }

  // Active Centroid mu_j
  drawCentroidCross(g, muPx, muPy, P.gold, intro, {r: 15, ringR: 25, glow: 16, main: true});
  g.tex('\\mu_j', muPx + 36, muPy - 28, 34, 'formula', {color: P.gold, a: intro});

  // Right Gauge Panel: Effective Count vs Empty Cluster Degeneracy (x in [1410, 1815])
  const gBaseY = 785;
  const gMaxH = 385;
  const barW = 92;
  const xAct = 1445;
  const xEmp = 1655;

  g.line([1400, gBaseY, 1795, gBaseY], P.gloss, 2.2, intro * 0.9, false, true);

  // Active cluster effective count bar (N_j = 6.20)
  const effFill = clamp(0.3 + 0.7 * tEff);
  const actH = (S45_SUM_W / 8.0) * gMaxH * effFill;
  g.gradRect([xAct, gBaseY - actH, barW, actH], P.blue, P.cyan, {
    dir: 'y',
    line: P.cyan,
    st: 1.8,
    a: intro * Math.max(0.55, tEff),
    glow: 10,
    main: true,
  });
  safeText(g, (S45_SUM_W * effFill).toFixed(2), xAct + barW * 0.5, gBaseY - actH - 26, 25, 'number', {
    color: P.cyan,
    a: intro * Math.max(0.55, tEff),
    weight: 700,
  });
  g.tex('\\sum_i w_j^{(i)}', xAct + barW * 0.5, gBaseY + 42, 26, 'formula', {color: P.cyan, a: intro});

  // Empty cluster warning gauge drops to 0.00 at empty -> vanish
  if (tEmpty > 0.005) {
    const empVal = mix(2.4, 0.0, tVanish);
    const empH = Math.max(8, (empVal / 8.0) * gMaxH);
    g.gradRect([xEmp, gBaseY - empH, barW, empH], P.orange, P.coral, {
      dir: 'y',
      line: P.coral,
      st: 1.8,
      a: tEmpty * 0.95,
      glow: mix(6, 14, tVanish),
      main: true,
    });
    safeText(g, empVal.toFixed(2), xEmp + barW * 0.5, gBaseY - empH - 26, 25, 'number', {
      color: P.coral,
      a: tEmpty,
      weight: 700,
    });
    safeText(g, 'Empty', xEmp + barW * 0.5, gBaseY + 42, 22, 'anchor', {
      color: P.coral,
      a: tEmpty,
      weight: 700,
    });
    if (tVanish > 0.05) {
      g.tex('\\frac{0}{0}\\;\\text{!}', xEmp + barW * 0.5, gBaseY - 125, 34, 'formula', {
        color: P.coral,
        a: tVanish,
      });
    }
  }
}

// ===========================================================================
// s46 - M-Step III: Weighted Empirical Covariance Sigma_j
// ===========================================================================
function paintS46(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tConfirm = on(b, 'confirm', 48);
  const tOuter = on(b, 'outer', 54);
  const tMult = on(b, 'multiply', 54);
  const tDiv = on(b, 'divide', 54);
  const tReshape = on(b, 'reshape', 78);

  // Top-left label
  safeText(g, 'Covariance', 135, 102, 28, 'anchor', {
    color: P.gold,
    a: intro * 0.94,
    align: 'left',
    weight: 700,
  });

  // Hero Single-Call Covariance Equation
  if (tOuter > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\Sigma_j} := \\frac{\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{w_j^{(i)}} (x^{(i)} - \\mu_j)(x^{(i)} - \\mu_j)^T}{\\sum_{i=1}^{n} w_j^{(i)}}`, 980, 146, 36, 'formula', {
      color: P.white,
      a: tOuter,
      write: tOuter,
    });
  }

  // Left/Center 2D Covariance Morph Stage (x in [145, 1235], y in [285, 835])
  const ax = createAxes2D({
    x0: 155,
    y0: 825,
    x1: 1215,
    y1: 295,
    xRange: [-3.4, 3.4],
    yRange: [-2.2, 2.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.88,
    xTicks: [-3, -2, -1, 0, 1, 2, 3],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.11,
    main: true,
  });

  const cx = ax.px(S46_MU[0]);
  const cy = ax.py(S46_MU[1]);
  const scaleX = (ax.x1 - ax.x0) / (ax.xRange[1] - ax.xRange[0]);
  const scaleY = (ax.y0 - ax.y1) / (ax.yRange[1] - ax.yRange[0]);

  // Smooth morph from isotropic circle (std = 1.0, angle = 0) -> empirical covariance ellipse
  // Screen y-axis points down, so math angle +theta becomes screen rotation -theta!
  const morph = ease(clamp(tDiv * 0.25 + tReshape * 0.75));
  const curStd1 = mix(1.0, S46_COV.std1, morph);
  const curStd2 = mix(1.0, S46_COV.std2, morph);
  const curRotScreen = mix(0, -S46_COV.angle, morph);

  // Ghost isotropic initial circle reference
  drawDashedEllipse(g, cx, cy, 1.0 * scaleX, 1.0 * scaleY, P.gloss, {
    st: 1.7,
    a: intro * mix(0.65, 0.3, morph),
    glow: 0,
    main: false,
  });

  // Concentric Gaussian covariance contours (1.0s, 1.65s, 2.2s) morphing smoothly to hug the cloud
  const levels: readonly [number, number, string][] = [
    [2.15, 0.06, P.blue],
    [1.6, 0.10, P.cyan],
    [1.0, 0.16, P.gold],
  ];
  for (const [kSig, fa, col] of levels) {
    drawEllipse(g, cx, cy, curStd1 * kSig * scaleX, curStd2 * kSig * scaleY, {
      rot: curRotScreen,
      fill: col,
      line: col,
      st: kSig === 1.0 ? 3.2 : 1.9,
      a: intro * Math.max(0.55, tConfirm),
      fillAlpha: fa,
      glow: kSig === 1.0 ? 12 : 6,
      main: true,
    });
  }

  // Principal eigenvector axes radiating cleanly at reshape
  if (morph > 0.05) {
    const cr = Math.cos(curRotScreen);
    const sr = Math.sin(curRotScreen);
    const r1x = curStd1 * 1.75 * scaleX;
    const r2y = curStd2 * 1.75 * scaleY;
    g.line(
      [cx - r1x * cr, cy - r1x * sr, cx + r1x * cr, cy + r1x * sr],
      P.gold,
      2.4,
      morph * 0.85,
      false,
      false,
      true,
      8,
    );
    g.line(
      [cx + r2y * sr, cy - r2y * cr, cx - r2y * sr, cy + r2y * cr],
      P.lightCyan,
      2.0,
      morph * 0.72,
      false,
      false,
      true,
      6,
    );
  }

  // Residual displacement vectors (x^(i) - mu_j) radiating outward from mu_j
  if (tOuter > 0.005) {
    for (const pt of S46_POINTS) {
      const px = ax.px(pt.x);
      const py = ax.py(pt.y);
      const tx = mix(cx, px, tOuter);
      const ty = mix(cy, py, tOuter);
      const wScale = mix(0.7, pt.w, tMult);
      const col = pt.w > 0.5 ? P.cyan : P.coral;
      g.line(
        [cx, cy, tx, ty],
        col,
        1.1 + 2.4 * wScale,
        tOuter * (0.2 + 0.65 * wScale) * mix(1.0, 0.55, tReshape),
        pt.w > 0.5,
        false,
        pt.w < 0.5,
        pt.w > 0.5 ? 6 : 0,
      );
    }
  }

  // Data points
  for (const pt of S46_POINTS) {
    const px = ax.px(pt.x);
    const py = ax.py(pt.y);
    const col = pt.w > 0.5 ? P.cyan : P.coral;
    drawGlowDot(g, px, py, pt.w > 0.5 ? 7.8 : 5.6, col, {
      a: intro * (pt.w > 0.5 ? 0.96 : 0.52),
      glow: pt.w > 0.5 ? 10 : 4,
      main: true,
    });
  }

  // Center mu_j
  drawCentroidCross(g, cx, cy, P.gold, intro, {r: 12, ringR: 20, glow: 14, main: true});
  g.tex('\\mu_j', cx + 18, cy + 44, 30, 'formula', {color: P.gold, a: intro});

  // Right Live 2x2 Covariance Matrix Readout (x in [1335, 1815], y in [345, 765])
  const matL = 1410;
  const matR = 1780;
  const matTop = 420;
  const matBot = 675;
  const cellW = 148;
  const cellH = 98;

  safeText(g, 'Outer Product', 1595, 355, 25, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.55, tOuter),
    weight: 700,
  });

  g.tex('\\Sigma_j =', 1345, (matTop + matBot) * 0.5, 34, 'formula', {
    color: P.gold,
    a: intro,
  });
  drawBracket(g, matL, matTop, matBot, 'left', {color: P.white, st: 3.0, a: intro, main: true});
  drawBracket(g, matR, matTop, matBot, 'right', {color: P.white, st: 3.0, a: intro, main: true});

  const mXX = mix(1.0, S46_COV.cxx, morph);
  const mXY = mix(0.0, S46_COV.cxy, morph);
  const mYY = mix(1.0, S46_COV.cyy, morph);
  const cells: readonly [number, number, number, string][] = [
    [0, 0, mXX, P.cyan],
    [0, 1, mXY, P.gold],
    [1, 0, mXY, P.gold],
    [1, 1, mYY, P.cyan],
  ];
  for (const [r, c, val, col] of cells) {
    const bx = matL + 26 + c * (cellW + 22);
    const by = matTop + 20 + r * (cellH + 18);
    const isOff = r !== c;
    g.rect([bx, by, cellW, cellH], col, isOff ? 2.2 : 1.8, intro * (isOff ? mix(0.35, 0.92, morph) : 0.85), true, false, isOff ? 10 * morph : 6);
    safeText(g, val.toFixed(2), bx + cellW * 0.5, by + cellH * 0.5 + 1, 32, 'number', {
      color: col,
      a: intro,
      weight: 700,
    });
  }

  safeText(g, 'Tilt & Stretch', 1595, 738, 24, 'anchor', {
    color: P.gold,
    a: tReshape * 0.95,
    weight: 700,
  });
}

// ===========================================================================
// s47 - GDA vs GMM: Literal 1-to-1 Structural Correspondence
// ===========================================================================
function paintS47(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tGda = on(b, 'gda', 48);
  const tGmm = on(b, 'gmm', 48);
  const tIdent = on(b, 'identical', 54);
  const tBin = on(b, 'binary', 54);
  const tLat = on(b, 'latent', 52);
  const tRep = on(b, 'replace', 60);
  const tSeam = on(b, 'seamless', 48);

  const leftCx = 465;
  const rightCx = 1455;
  const rowYs = [278, 472, 678] as const;

  // Column headers & structural rules
  const gdaA = Math.max(intro * 0.7, tGda);
  const gmmA = Math.max(intro * 0.45, tGmm);

  safeText(g, 'Observed z (GDA)', leftCx, 114, 30, 'anchor', {
    color: P.cyan,
    a: gdaA,
    weight: 700,
  });
  g.line([110, 152, 820, 152], P.cyan, 2.4, gdaA * 0.85, false, true, false, 8);

  safeText(g, 'Latent z (GMM)', rightCx, 114, 30, 'anchor', {
    color: P.gold,
    a: gmmA,
    weight: 700,
  });
  g.line([1100, 152, 1810, 152], P.gold, 2.4, gmmA * 0.85, false, true, false, 8);

  // Clean subtle row guide frames (minimal outlines, zero glass)
  for (let r = 0; r < 3; r++) {
    const ry = rowYs[r];
    const hBox = r === 2 ? 156 : 144;
    g.rect([96, ry - hBox * 0.5, 738, hBox], P.cyan, 1.5, gdaA * mix(0.28, 0.62, tBin), true);
    g.rect([1086, ry - hBox * 0.5, 738, hBox], P.gold, 1.5, gmmA * mix(0.28, 0.68, tRep), true);
  }

  // Left Column: Observed-z GDA formulas with cyan 1{z^(i) = j}
  g.tex(`\\phi_j = \\frac{1}{n} \\sum_{i=1}^{n} \\textcolor{${P.cyan}}{\\mathbf{1}\\{z^{(i)} = j\\}}`, leftCx, rowYs[0], 30, 'formula', {
    color: P.white,
    a: gdaA,
  });
  g.tex(`\\mu_j = \\frac{\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{\\mathbf{1}\\{z^{(i)} = j\\}}\\, x^{(i)}}{\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{\\mathbf{1}\\{z^{(i)} = j\\}}}`, leftCx, rowYs[1], 30, 'formula', {
    color: P.white,
    a: gdaA,
  });
  g.tex(`\\Sigma_j = \\frac{\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{\\mathbf{1}\\{z^{(i)} = j\\}} (x^{(i)} - \\mu_j)(x^{(i)} - \\mu_j)^T}{\\sum_{i=1}^{n} \\textcolor{${P.cyan}}{\\mathbf{1}\\{z^{(i)} = j\\}}}`, leftCx, rowYs[2], 24, 'formula', {
    color: P.white,
    a: gdaA,
  });

  // Right Column: Latent-z GMM M-step formulas with glowing gold w_j^(i)
  g.tex(`\\phi_j = \\frac{1}{n} \\sum_{i=1}^{n} \\textcolor{${P.gold}}{w_j^{(i)}}`, rightCx, rowYs[0], 30, 'formula', {
    color: P.white,
    a: gmmA,
  });
  g.tex(`\\mu_j = \\frac{\\sum_{i=1}^{n} \\textcolor{${P.gold}}{w_j^{(i)}}\\, x^{(i)}}{\\sum_{i=1}^{n} \\textcolor{${P.gold}}{w_j^{(i)}}}`, rightCx, rowYs[1], 30, 'formula', {
    color: P.white,
    a: gmmA,
  });
  g.tex(`\\Sigma_j = \\frac{\\sum_{i=1}^{n} \\textcolor{${P.gold}}{w_j^{(i)}} (x^{(i)} - \\mu_j)(x^{(i)} - \\mu_j)^T}{\\sum_{i=1}^{n} \\textcolor{${P.gold}}{w_j^{(i)}}}`, rightCx, rowYs[2], 26, 'formula', {
    color: P.white,
    a: gmmA,
  });

  // Center Synchronized Structural Correspondence Ribbons connecting all three rows
  const ribbonProg = ease(clamp(tIdent * 0.35 + tRep * 0.65));
  const rowLabels = ['\\phi_j', '\\mu_j', '\\Sigma_j'] as const;
  if (ribbonProg > 0.005) {
    for (let r = 0; r < 3; r++) {
      const ry = rowYs[r];
      const stagger = ease(clamp((ribbonProg * 1.3 - r * 0.14) / 0.72));
      if (stagger <= 0.005) continue;
      // Luminous center bridge arrow + soft translucent ribbon wash
      g.poly(
        [
          [842, ry - 18],
          [mix(842, 1078, stagger), ry - 18],
          [mix(842, 1078, stagger), ry + 18],
          [842, ry + 18],
        ],
        {
          fill: P.cyan,
          fill2: P.gold,
          a: stagger * 0.9,
          fillAlpha: 0.18,
          main: true,
        },
      );
      g.bezier([842, ry], [920, ry], [1000, ry], [1078, ry], P.gold, {
        st: 3.4,
        a: stagger * 0.95,
        t: stagger,
        arrow: true,
        glow: 12,
        main: true,
      });
      g.tex(rowLabels[r], 960, ry - 36, 26, 'formula', {
        color: P.gold,
        a: stagger * 0.95,
      });
    }
  }

  // Bottom 1-to-1 Slot-for-Slot Replacement Identity
  const mapT = Math.max(tLat * 0.45, tSeam);
  if (mapT > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\mathbf{1}\\{z^{(i)} = j\\} \\in \\{0, 1\\}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{w_j^{(i)} \\in [0, 1]}`, 960, 826, 34, 'formula', {
      color: P.white,
      a: mapT,
      write: tRep,
    });
  }
}

// ===========================================================================
// s48 - Live 2D E/M Theater: Anisotropic Ellipse Flip & Hard Limit = k-Means
// ===========================================================================
function paintS48(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tColor = on(b, 'color', 48);
  const tIter = on(b, 'iter', 64);
  const tStretch = on(b, 'stretch', 96);
  const tDecay = on(b, 'decay', 96);
  const tFroze = on(b, 'froze', 96);

  // Main 2D Chris Re Whiteboard Theater (x in [145, 1255], y in [145, 810])
  const ax = createAxes2D({
    x0: 155,
    y0: 805,
    x1: 1245,
    y1: 160,
    xRange: [-4.4, 4.4],
    yRange: [-2.5, 2.5],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.85,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.10,
    main: true,
  });

  const scaleX = (ax.x1 - ax.x0) / (ax.xRange[1] - ax.xRange[0]);
  const scaleY = (ax.y0 - ax.y1) / (ax.yRange[1] - ax.yRange[0]);

  // Dynamic cluster parameters across 3 phases:
  //   Phase 1 (intro..stretch): Two moderate ellipses; star point p* is near-purple (50/50)
  //   Phase 2 (stretch..froze): Red stretches into razor-thin diagonal ellipse -> p* flips cleanly to pure blue!
  //   Phase 3 (froze..end): Hard limit w_j -> {0,1} snaps ellipses to equal isotropic circles + Voronoi bisector!
  const aniso = ease(clamp(tStretch * 0.55 + tDecay * 0.45)) * (1 - tFroze);

  // Red cluster geometry: rotates along +33 deg (screen -33 deg), major widens, minor tightens sharply
  const redAngleMath = 0.57;
  const redSx = mix(1.38, 2.15, aniso);
  const redSy = mix(1.12, 0.34, aniso);
  const redRotScreen = -redAngleMath * aniso;

  // Blue cluster geometry: broad isotropic ellipse (kept comfortably above x-axis)
  const blueSx = mix(1.38, 1.56, aniso);
  const blueSy = mix(1.16, 1.24, aniso);
  const blueRotScreen = 0.12 * aniso;

  // Slight E/M centroid drift on iteration beat
  const rMuX = mix(-1.85, S48_RED_MU[0], tIter);
  const rMuY = mix(0.45, S48_RED_MU[1], tIter);
  const bMuX = mix(2.05, S48_BLUE_MU[0], tIter);
  const bMuY = mix(-0.35, S48_BLUE_MU[1], tIter);

  // Hard-limit k-means Voronoi perpendicular bisector at froze
  if (tFroze > 0.01) {
    const mx = 0.5 * (rMuX + bMuX);
    const my = 0.5 * (rMuY + bMuY);
    const dx = bMuX - rMuX;
    const dy = bMuY - rMuY;
    // Perpendicular direction (-dy, dx)
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len;
    const py = dx / len;
    const sA: Point = [ax.px(mx - px * 2.5), ax.py(my - py * 2.5)];
    const sB: Point = [ax.px(mx + px * 2.5), ax.py(my + py * 2.5)];
    g.line([sA[0], sA[1], sB[0], sB[1]], P.gold, 3.2, tFroze * 0.94, false, true, false, 12);
  }

  // Concentric Gaussian Ellipses for Red (coral) & Blue (cyan)
  const rCx = ax.px(rMuX);
  const rCy = ax.py(rMuY);
  const bCx = ax.px(bMuX);
  const bCy = ax.py(bMuY);

  const ringScales: readonly [number, number][] = [
    [1.55, 0.06],
    [1.10, 0.13],
  ];
  for (const [ks, fa] of ringScales) {
    drawEllipse(g, rCx, rCy, redSx * ks * scaleX, redSy * ks * scaleY, {
      rot: redRotScreen,
      fill: P.coral,
      line: P.coral,
      st: ks < 1.3 ? 3.0 : 1.8,
      a: intro * 0.92,
      fillAlpha: fa,
      glow: ks < 1.3 ? 12 : 6,
      main: ks < 1.3,
    });
    drawEllipse(g, bCx, bCy, blueSx * ks * scaleX, blueSy * ks * scaleY, {
      rot: blueRotScreen,
      fill: P.cyan,
      line: P.cyan,
      st: ks < 1.3 ? 3.0 : 1.8,
      a: intro * 0.92,
      fillAlpha: fa,
      glow: ks < 1.3 ? 12 : 6,
      main: ks < 1.3,
    });
  }

  // Tight perpendicular variance caliper on razor-thin red ellipse
  if (aniso > 0.12) {
    const nx = -Math.sin(redAngleMath);
    const ny = Math.cos(redAngleMath);
    const c1x = ax.px(rMuX - nx * redSy * 1.15);
    const c1y = ax.py(rMuY - ny * redSy * 1.15);
    const c2x = ax.px(rMuX + nx * redSy * 1.15);
    const c2y = ax.py(rMuY + ny * redSy * 1.15);
    g.line([c1x, c1y, c2x, c2y], P.gold, 2.6, aniso * 0.9, false, false, false, 10);
    g.tex('\\sigma_{\\perp}', c2x - 36, c2y - 24, 26, 'formula', {color: P.gold, a: aniso});
  }

  // Analytic live posterior responsibility w_red(x, y) -> blends coral / purple / cyan smoothly
  const evalWRed = (x: number, y: number): number => {
    const pRed = gauss2DAniso(x, y, rMuX, rMuY, redSx, redSy, redAngleMath * aniso);
    const pBlue = gauss2DAniso(x, y, bMuX, bMuY, blueSx, blueSy, -0.12 * aniso);
    const soft = pRed / (pRed + pBlue + 1e-12);
    // In hard limit (tFroze -> 1), sharpen smoothly toward binary Euclidean nearest centroid
    const dR = (x - rMuX) ** 2 + (y - rMuY) ** 2;
    const dB = (x - bMuX) ** 2 + (y - bMuY) ** 2;
    const hard = dR <= dB ? 1.0 : 0.0;
    return mix(soft, hard, tFroze);
  };

  const paintSoftPoint = (px: number, py: number, wRed: number, r: number, aScale: number) => {
    const cRed = clamp((wRed - 0.5) * 2);
    const cBlue = clamp((0.5 - wRed) * 2);
    const cPurp = clamp(1 - Math.abs(wRed - 0.5) * 2);
    const tint = tColor;
    if (1 - tint > 0.01) {
      drawGlowDot(g, px, py, r, P.white, {a: aScale * (1 - tint), glow: 6});
    }
    if (tint > 0.01) {
      if (cPurp > 0.02) drawGlowDot(g, px, py, r, P.purple, {a: aScale * tint * cPurp, glow: 10});
      if (cRed > 0.02) drawGlowDot(g, px, py, r, P.coral, {a: aScale * tint * cRed, glow: 10});
      if (cBlue > 0.02) drawGlowDot(g, px, py, r, P.cyan, {a: aScale * tint * cBlue, glow: 10});
    }
  };

  for (const [x, y] of S48_POINTS) {
    paintSoftPoint(ax.px(x), ax.py(y), evalWRed(x, y), 7.2, intro * 0.92);
  }

  // Highlighted Off-Axis Star Point p* (flips dramatically from purple -> pure blue!)
  const starPx = ax.px(S48_STAR_PT[0]);
  const starPy = ax.py(S48_STAR_PT[1]);
  const starWRed = evalWRed(S48_STAR_PT[0], S48_STAR_PT[1]);
  const starWBlue = 1 - starWRed;

  drawRing(g, starPx, starPy, 18, P.gold, {st: 2.6, a: intro * Math.max(0.5, tStretch), glow: 12});
  paintSoftPoint(starPx, starPy, starWRed, 10.2, intro);
  g.tex('x^*', starPx - 28, starPy + 28, 30, 'formula', {color: P.gold, a: intro});

  // Curved reassignment pull arrow from x* toward blue center during anisotropic flip
  if (aniso > 0.25) {
    const pullA = ease((aniso - 0.25) / 0.75);
    g.bezier([starPx + 18, starPy + 4], [starPx + 120, starPy + 48], [bCx - 110, bCy + 35], [bCx - 24, bCy + 8], P.cyan, {
      st: 3.0,
      a: pullA * 0.9,
      t: pullA,
      arrow: true,
      dashed: true,
      glow: 10,
    });
  }

  // Centroids on top
  drawCentroidCross(g, rCx, rCy, P.coral, intro, {r: 12, ringR: 20, glow: 12, main: true});
  drawCentroidCross(g, bCx, bCy, P.cyan, intro, {r: 12, ringR: 20, glow: 12, main: true});

  // Right Inspector Panel (x in [1335, 1805], y in [165, 805]):
  //   1) Top: 1D Perpendicular Cross-Section Slice showing exponential decay
  const sliceAx = createAxes2D({
    x0: 1355,
    y0: 445,
    x1: 1795,
    y1: 215,
    xRange: [-2.4, 2.4],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, sliceAx, {a: intro * 0.85, gridAlpha: 0.08, main: true});
  safeText(g, 'Perpendicular Slice', 1585, 166, 23, 'anchor', {
    color: P.gloss,
    a: intro * 0.9,
    weight: 700,
  });

  // Narrowing red density vs broad blue density along slice passing through x* (s = 1.05)
  const sliceRed = (s: number) => {
    const sigR = mix(1.05, 0.34, aniso);
    return 0.95 * Math.exp(-0.5 * (s / sigR) ** 2);
  };
  const sliceBlue = (s: number) => {
    const sigB = 1.25;
    return 0.62 * Math.exp(-0.5 * ((s - 1.35) / sigB) ** 2);
  };
  drawCurve2D(g, sliceAx, sliceRed, {color: P.coral, st: 3.2, a: intro, glow: 8, main: true});
  drawCurve2D(g, sliceAx, sliceBlue, {color: P.cyan, st: 3.2, a: intro, glow: 8, main: true});
  drawProbe2D(g, sliceAx, 1.05, sliceBlue(1.05), {a: intro * Math.max(0.45, tDecay), color: P.gold});

  //   2) Middle: Live Posterior Bar for x* (w_1 coral vs w_2 cyan)
  const barX = 1365;
  const barY = 555;
  const barW = 440;
  const barH = 44;
  g.tex('x^* \\text{ Posterior}', 1585, 514, 26, 'anchor', {color: P.gold, a: intro});
  g.rect([barX, barY, barW, barH], P.gloss, 1.8, intro * 0.85, true);
  const wRedPx = barW * starWRed;
  const wBluePx = barW * starWBlue;
  if (wRedPx > 2) g.data([barX + 1, barY + 2, Math.max(0, wRedPx - 2), barH - 4], P.coral, intro * 0.92, 8);
  if (wBluePx > 2) g.data([barX + wRedPx + 1, barY + 2, Math.max(0, wBluePx - 2), barH - 4], P.cyan, intro * 0.92, 8);

  safeText(g, `${Math.round(starWRed * 100)}%`, barX + 12, barY + barH + 28, 23, 'number', {
    color: P.coral,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, `${Math.round(starWBlue * 100)}%`, barX + barW - 12, barY + barH + 28, 23, 'number', {
    color: P.cyan,
    a: intro,
    align: 'right',
    weight: 700,
  });

  //   3) Bottom: Clean phase-swapped mode title (Anisotropic Ellipse -> Hard Limit = k-Means)
  const [aAnisoLbl, aHardLbl] = phaseSwap(tFroze);
  if (aAnisoLbl > 0.01) {
    safeText(g, 'Anisotropic Ellipse', 1585, 720, 26, 'anchor', {
      color: P.coral,
      a: tStretch * aAnisoLbl * 0.96,
      weight: 700,
    });
    g.tex('\\Sigma_1 \\neq \\sigma^2 I', 1585, 774, 30, 'formula', {
      color: P.gold,
      a: tStretch * aAnisoLbl,
    });
  }
  if (aHardLbl > 0.01) {
    safeText(g, 'Hard Limit = k-Means', 1585, 720, 26, 'anchor', {
      color: P.gold,
      a: aHardLbl * 0.98,
      weight: 700,
    });
    g.tex('w_j^{(i)} \\in \\{0, 1\\}', 1585, 774, 32, 'formula', {
      color: P.cyan,
      a: aHardLbl,
      write: tFroze,
    });
  }
}

// ===========================================================================
// s49 - QUESTION #4: What Guarantees Monotonic Log-Likelihood Ascent?
//       Strict clearance around (960, 831) for 180f post-speech gold timer!
// ===========================================================================
function paintS49(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tMirrors = on(b, 'mirrors', 50);
  const tRig = on(b, 'rigorous', 54);
  const tKm = on(b, 'kmeans', 54);
  const tDist = on(b, 'distortion', 54);
  const tAlt = on(b, 'alternating', 54);
  const tGuar = on(b, 'guarantee', 54);
  const tInc = on(b, 'increase', 64);

  // Subtle vertical center divider stops cleanly at y = 710 (leaving y = 710..890 open for countdown ring!)
  g.line([960, 128, 960, 710], P.axis, 1.8, intro * 0.55, false, false, true);

  // -------------------------------------------------------------------------
  // LEFT PANEL: Solved k-Means Monotonic Descent Guarantee (x in [115, 860], y in [120, 735])
  // -------------------------------------------------------------------------
  const kmAlpha = Math.max(intro * 0.72, tKm);
  safeText(g, 'k-Means', 485, 118, 32, 'anchor', {
    color: P.cyan,
    a: kmAlpha,
    weight: 700,
  });
  g.tex(
    `\\textcolor{${P.green}}{J^{(t+1)} \\le J^{(t)}}`,
    485,
    182,
    38,
    'formula',
    {color: P.green, a: Math.max(intro * 0.65, tDist), write: tMirrors},
  );

  const kmAx = createAxes2D({
    x0: 155,
    y0: 710,
    x1: 845,
    y1: 275,
    xRange: [0, 6.3],
    yRange: [0, 9.5],
  });
  drawAxes2D(g, kmAx, {
    a: kmAlpha * 0.9,
    xTicks: [0, 1, 2, 3, 4, 5, 6],
    yTicks: [2, 4, 6, 8],
    gridAlpha: 0.11,
    main: true,
  });

  // Monotone-descending distortion curve with crisp step arrows
  const kmPts: Point[] = S49_KMEANS_J.map((val, t) => [kmAx.px(t), kmAx.py(val)]);
  g.path(kmPts, P.cyan, 3.6, kmAlpha, true, false, 10);
  for (let i = 0; i < kmPts.length; i++) {
    const [px, py] = kmPts[i];
    drawGlowDot(g, px, py, 7.5, P.green, {a: kmAlpha, glow: 10, main: true});
    if (i < kmPts.length - 1 && i < 4) {
      const [nx, ny] = kmPts[i + 1];
      g.line([px + 12, py, nx, py], P.axis, 1.4, kmAlpha * 0.45, false, false, true);
      g.line([nx, py + 6, nx, ny - 10], P.green, 2.2, kmAlpha * 0.85, true, false, false, 6);
    }
  }

  // Solved green checkmark badge (top-right inside left plot)
  g.path(
    [
      [742, 336],
      [760, 356],
      [798, 312],
    ],
    P.green,
    4.6,
    kmAlpha * Math.max(0.55, tDist),
    false,
    false,
    12,
  );
  g.tex('J(c, \\mu) \\downarrow', 715, 405, 30, 'formula', {color: P.green, a: kmAlpha});

  // -------------------------------------------------------------------------
  // RIGHT PANEL: Open GMM Monotonic Ascent Question (x in [1055, 1810], y in [120, 735])
  // -------------------------------------------------------------------------
  const gmmAlpha = Math.max(intro * 0.72, tAlt);
  safeText(g, 'GMM', 1435, 118, 32, 'anchor', {
    color: P.gold,
    a: gmmAlpha,
    weight: 700,
  });
  g.tex(
    `\\textcolor{${P.gold}}{\\ell(\\theta^{(t+1)}) \\;\\stackrel{?}{\\ge}\\; \\ell(\\theta^{(t)})}`,
    1435,
    182,
    38,
    'formula',
    {color: P.gold, a: Math.max(intro * 0.55, tRig), write: tRig},
  );

  // Compact Alternating E-Step <-> M-Step Cycle above the log-likelihood plot (y in [242, 336])
  const cycY = 290;
  const eNodeX = 1235;
  const mNodeX = 1635;
  g.rect([eNodeX - 96, cycY - 30, 192, 60], P.cyan, 2.4, gmmAlpha, true, false, 8);
  safeText(g, 'E-Step', eNodeX, cycY + 1, 25, 'anchor', {color: P.cyan, a: gmmAlpha, weight: 700});

  g.rect([mNodeX - 96, cycY - 30, 192, 60], P.gold, 2.4, gmmAlpha, true, false, 8);
  safeText(g, 'M-Step', mNodeX, cycY + 1, 25, 'anchor', {color: P.gold, a: gmmAlpha, weight: 700});

  g.bezier([eNodeX + 102, cycY - 14], [1385, cycY - 52], [1485, cycY - 52], [mNodeX - 102, cycY - 14], P.cyan, {
    st: 2.8,
    a: gmmAlpha * 0.92,
    t: Math.max(intro, tAlt),
    arrow: true,
    glow: 8,
  });
  g.bezier([mNodeX - 102, cycY + 14], [1485, cycY + 52], [1385, cycY + 52], [eNodeX + 102, cycY + 14], P.gold, {
    st: 2.8,
    a: gmmAlpha * 0.92,
    t: Math.max(intro, tAlt),
    arrow: true,
    glow: 8,
  });

  // Veiled Log-Likelihood Ascent Curve (y in [385, 710])
  const llAx = createAxes2D({
    x0: 1095,
    y0: 710,
    x1: 1795,
    y1: 385,
    xRange: [0, 6.3],
    yRange: [-9.5, -1.0],
  });
  drawAxes2D(g, llAx, {
    a: gmmAlpha * 0.9,
    xTicks: [0, 1, 2, 3, 4, 5, 6],
    yTicks: [-8, -6, -4, -2],
    gridAlpha: 0.11,
    main: true,
  });

  // Subtle translucent uncertainty veil along the ascending curve
  const veilTop: Point[] = S49_GMM_LL.map((val, t) => [llAx.px(t), llAx.py(val + 0.85)]);
  const veilBot: Point[] = [...S49_GMM_LL].reverse().map((val, idx) => {
    const t = S49_GMM_LL.length - 1 - idx;
    return [llAx.px(t), llAx.py(val - 0.85)];
  });
  g.poly([...veilTop, ...veilBot], {
    fill: P.gold,
    a: gmmAlpha * Math.max(0.45, tGuar),
    fillAlpha: 0.085,
    main: true,
  });

  // Dashed veiled log-likelihood trajectory
  const llPts: Point[] = S49_GMM_LL.map((val, t) => [llAx.px(t), llAx.py(val)]);
  g.path(llPts, P.gold, 3.4, gmmAlpha * 0.92, true, true, 10);
  for (const [px, py] of llPts) {
    drawGlowDot(g, px, py, 6.8, P.gold, {a: gmmAlpha * 0.92, glow: 10, main: true});
  }

  // Smoothly rising upward golden arrow beside ell(theta) — settles cleanly (ZERO sine shimmer!)
  if (tInc > 0.005) {
    const arrX = 1720;
    const arrY0 = 655;
    const arrY1 = mix(640, 445, tInc);
    g.line([arrX, arrY0, arrX, arrY1], P.gold, 4.4, tInc * 0.96, true, true, false, 16);
    g.tex('\\ell(\\theta) \\uparrow', 1625, 598, 30, 'formula', {color: P.gold, a: tInc});
  }

  // Crisp golden question mark focal glyph hovering over the veiled region
  if (tGuar > 0.005) {
    drawRing(g, 1435, 505, 42, P.gold, {st: 2.4, a: tGuar * 0.72, glow: 12});
    g.tex('\\mathbf{?}', 1435, 507, 56, 'question', {color: P.gold, a: tGuar});
  }
}

// ===========================================================================
// s50 - Jensen's Inequality Geometric Lens & Smooth Surrogate L_t(theta)
// ===========================================================================
function paintS50(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tRoad = on(b, 'roadblock', 50);
  const tTraps = on(b, 'traps', 50);
  const tJensen = on(b, 'jensen', 56);
  const tPush = on(b, 'push', 56);
  const tSurr = on(b, 'surrogate', 64);
  const tEm = on(b, 'em', 56);

  // -------------------------------------------------------------------------
  // TOP: Tangled Intractable Log-of-Sum Expression (y ~ 124)
  // -------------------------------------------------------------------------
  const topA = Math.max(intro * 0.75, tRoad);
  g.tex(
    `\\ell(\\theta) = \\sum_{i=1}^{n} \\textcolor{${P.coral}}{\\log \\sum_{z^{(i)}} p(x^{(i)}, z^{(i)};\\, \\theta)}`,
    960,
    118,
    38,
    'formula',
    {color: P.white, a: topA},
  );
  if (tTraps > 0.005) {
    drawHorizontalBrace(g, 878, 1212, 168, 'down', P.coral, tTraps * 0.92, 11);
    safeText(g, 'Coupled Log-of-Sum', 1045, 200, 22, 'anchor', {
      color: P.coral,
      a: tTraps * 0.92,
      weight: 700,
    });
  }

  // -------------------------------------------------------------------------
  // MIDDLE: Glowing Biconvex Geometric Lens ("Jensen's Inequality", y in [242, 344])
  // -------------------------------------------------------------------------
  const lensA = Math.max(intro * 0.35, tJensen);
  const lensCx = 960;
  const lensCy = 292;
  const lensRx = 270;
  const lensRy = 48;

  // Build smooth biconvex lens contour
  const lensPts: Point[] = [];
  const segs = 32;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = mix(lensCx - lensRx, lensCx + lensRx, u);
    const y = lensCy - Math.sin(u * Math.PI) * lensRy;
    lensPts.push([x, y]);
  }
  for (let i = 0; i <= segs; i++) {
    const u = 1 - i / segs;
    const x = mix(lensCx - lensRx, lensCx + lensRx, u);
    const y = lensCy + Math.sin(u * Math.PI) * lensRy;
    lensPts.push([x, y]);
  }
  g.poly(lensPts, {
    fill: P.gold,
    line: P.gold,
    st: 2.8,
    a: lensA * 0.95,
    fillAlpha: 0.14,
    glow: 14,
    main: true,
  });
  safeText(g, "Jensen's Inequality", lensCx, lensCy + 1, 27, 'anchor', {
    color: P.gold,
    a: lensA,
    weight: 700,
  });

  // Left & right lens algebraic lever transformation callouts
  if (tPush > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\log \\mathbb{E}[\\,\\cdot\\,]}`, 520, lensCy + 1, 34, 'formula', {
      color: P.coral,
      a: tPush,
      write: tPush,
    });
    g.line([615, lensCy, 675, lensCy], P.gold, 2.6, tPush * 0.9, true, false, false, 8);
    g.line([1245, lensCy, 1305, lensCy], P.gold, 2.6, tPush * 0.9, true, false, false, 8);
    g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[\\log(\\,\\cdot\\,)]}`, 1410, lensCy + 1, 34, 'formula', {
      color: P.gold,
      a: tPush,
      write: tPush,
    });

    // Refracted light beam from top equation through lens down toward the surrogate arch
    g.zoomRibbon([855, 1065, 198], [765, 1155, 250], P.coral, {
      fill2: P.gold,
      line: P.gold,
      st: 1.2,
      a: tPush * 0.55,
      fillAlpha: 0.14,
      t: tPush,
      main: false,
    });
    g.zoomRibbon([765, 1155, 336], [620, 1300, 425], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.2,
      a: tSurr * 0.52,
      fillAlpha: 0.12,
      t: tSurr,
      main: false,
    });
  }

  // -------------------------------------------------------------------------
  // BOTTOM HERO STAGE: True Non-Concave ell(theta) & Tangent Surrogate L_t(theta)
  // -------------------------------------------------------------------------
  const ax = createAxes2D({
    x0: 210,
    y0: 810,
    x1: 1710,
    y1: 425,
    xRange: [-3.2, 3.6],
    yRange: [0.0, 4.9],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [-3, -2, -1, 0, 1, 2, 3],
    yTicks: [1, 2, 3, 4],
    gridAlpha: 0.10,
    main: true,
  });
  g.tex('\\theta', ax.x1 + 42, ax.y0, 30, 'formula', {color: P.gloss, a: intro});

  // True non-concave log-likelihood landscape ell(theta) in cyan
  drawFilledCurve2D(g, ax, s50TrueLL, {
    fill: P.cyan,
    fillAlpha: 0.08,
    a: intro,
    main: false,
  });
  drawCurve2D(g, ax, s50TrueLL, {
    color: P.cyan,
    st: 4.0,
    a: intro,
    t: ease(clamp(intro * 1.15)),
    glow: 12,
    main: true,
  });
  g.tex('\\ell(\\theta)', ax.px(2.45), ax.py(s50TrueLL(2.45)) - 34, 34, 'formula', {
    color: P.cyan,
    a: intro,
  });

  // Tangency point theta^(t)
  const tx0 = ax.px(S50_THETA_T);
  const ty0 = ax.py(s50TrueLL(S50_THETA_T));
  if (tJensen > 0.005) {
    drawProbe2D(g, ax, S50_THETA_T, s50TrueLL(S50_THETA_T), {
      a: tJensen * 0.9,
      vProgress: tJensen,
      color: P.gold,
    });
    g.tex('\\theta^{(t)}', tx0, ax.y0 + 56, 28, 'formula', {color: P.gold, a: tJensen});
  }

  // Smooth concave golden lower-bound surrogate arch L_t(theta) <= ell(theta) everywhere!
  if (tSurr > 0.005) {
    // Shaded golden arch under L_t(theta)
    drawFilledCurve2D(g, ax, s50Surrogate, {
      fill: P.gold,
      fillAlpha: 0.14,
      a: tSurr,
      xMin: -1.32,
      xMax: 3.02,
      main: false,
    });
    drawCurve2D(g, ax, s50Surrogate, {
      color: P.gold,
      st: 4.0,
      a: tSurr,
      t: tSurr,
      xMin: -1.32,
      xMax: 3.02,
      glow: 14,
      main: true,
    });
    g.tex('L_t(\\theta)', ax.px(2.15), ax.py(s50Surrogate(2.15)) + 44, 32, 'formula', {
      color: P.gold,
      a: tSurr,
    });
    safeText(g, 'Surrogate', ax.px(2.15), ax.py(s50Surrogate(2.15)) + 80, 22, 'anchor', {
      color: P.gold,
      a: tSurr * 0.9,
      weight: 700,
    });
  }

  // EM Step Ascent Proof: maximize L_t -> theta^(t+1) climbs strictly up ell(theta)!
  if (tEm > 0.005) {
    const tx1 = ax.px(S50_THETA_NEXT);
    const tySurr1 = ax.py(s50Surrogate(S50_THETA_NEXT));
    const tyTrue1 = ax.py(s50TrueLL(S50_THETA_NEXT));

    // Vertical dashed ascent guide at theta^(t+1)
    g.line([tx1, ax.y0, tx1, tyTrue1], P.green, 2.4, tEm * 0.9, false, false, true, 8);
    drawGlowDot(g, tx1, tySurr1, 8.5, P.gold, {a: tEm, glow: 12, main: true});
    drawGlowDot(g, tx1, tyTrue1, 9.5, P.green, {a: tEm, glow: 14, main: true});

    // Horizontal & vertical ascent arrow from (theta^t, ell(theta^t)) -> (theta^(t+1), ell(theta^(t+1)))
    g.line([tx1 + 16, ty0, tx1 + 16, tyTrue1], P.green, 3.6, tEm * 0.96, true, true, false, 12);
    g.tex('\\theta^{(t+1)}', tx1, ax.y0 + 56, 28, 'formula', {color: P.green, a: tEm});
    g.tex('\\ell(\\theta^{(t+1)}) \\ge \\ell(\\theta^{(t)})', ax.px(-1.75), 485, 32, 'formula', {
      color: P.green,
      a: tEm,
      write: tEm,
    });
  }
}

// ===========================================================================
// Act 5 Scene Registry & Export
// ===========================================================================
const scenes: Record<string, Draw> = {
  s41: paintS41,
  s42: paintS42,
  s43: paintS43,
  s44: paintS44,
  s45: paintS45,
  s46: paintS46,
  s47: paintS47,
  s48: paintS48,
  s49: paintS49,
  s50: paintS50,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
