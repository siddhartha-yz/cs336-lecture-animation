// Stanford CS229 L10 · Act 3 (High Dimensions, Model Assumptions & Choosing K) — True 3B1B v4 Pure-English Gold.
// Principles:
//   1) ZERO Chinese/CJK characters anywhere on the 1920x1080 canvas (including s22 archival cotton-paper plate).
//   2) ZERO idle camera drift or sine-wave shimmer: locked 2D camera & settled reading windows (maxDelta = 0).
//   3) ZERO PPT chrome: no headers, no pills, no bottom banners, no bilingualAnchor(), no g.glass().
//   4) Cotton-Paper Plate #2 on s22 (Ma & Ng, CS229 Notes, Ch. 10, pp. 148-149) + cinema3d.ts hypersphere on s23
//      + Question #2 hold clearance at (960, 831) on s26 + K-Means -> GMM metamorphosis on s30.
import {
  drawAxes3D,
  drawCurve3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  off,
  offAt,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  S21_BRIDGE,
  S21_LEFT_MASS,
  S21_RIGHT_MASS,
  S23_SAMPLES,
  S24_BOX,
  S24_HIST_BINS,
  S24_KMEANS,
  S24_UNIFORM_PTS,
  S25_GENE_ROWS,
  S26_BLOBS,
  S26_BLOB_CENTERS,
  S26_JK_PREVIEW,
  S27_POINTS,
  S27_SOLUTIONS,
  S28_K2_PTS,
  S28_K5_PTS,
  S28_MULTI_PTS,
  S29_CRESCENT_A,
  S29_CRESCENT_B,
  S29_EIGENVALUES,
  S30_COMP1,
  S30_COMP2,
  S30_MU1,
  S30_MU2,
  S30_POINTS,
  S30_PROBE_P1,
  S30_PROBE_PT,
  highDimDistDensity,
  s21Distortion,
  shellVolumeFraction,
  starSpectrumCool,
  starSpectrumHot,
  starSpectrumSolar,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Pure-Vector Geometry Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawRotatedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  {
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
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawRotatedEllipsePath(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  color: string,
  {
    st = 2.4,
    a = 1,
    dashed = false,
    glow = 0,
    segs = 64,
    main = false,
  }: {
    st?: number;
    a?: number;
    dashed?: boolean;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

// ===========================================================================
// s21 · Slow-Tail Convergence & Edge-Point Flipping (2764f)
// ===========================================================================
const S21_AX = createAxes2D({
  x0: 1095,
  y0: 755,
  x1: 1815,
  y1: 215,
  xRange: [0, 24],
  yRange: [0, 110],
});

function s21SlowTail(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tMono = on(b, 'monotone', 48);
  const tHeavy = on(b, 'heavyMasses', 48);
  const tFringe = on(b, 'fringe', 44);
  const tS1 = on(b, 'shift1', 64);
  const tFocus = on(b, 'focus', 44);
  const tS2 = on(b, 'flip2', 64);
  const tCrawl = on(b, 'crawl', 140);
  const tMax = on(b, 'maxIter', 48);
  const tTie = on(b, 'tieCase', 48);
  const tReal = on(b, 'realData', 48);

  // Subtle left stage perimeter anchor for clean spatial balance
  const leftA = Math.max(intro * 0.72, tHeavy);
  g.line([110, 755, 965, 755], P.axis, 1.4, leftA * 0.38, false, true);
  g.line([110, 175, 110, 755], P.axis, 1.4, leftA * 0.38, false, true);

  // Continuous step progress: 0 -> 1 (shift1) -> 2 (flip2) -> 4 (crawl)
  const stepProg = tS1 + tS2 + tCrawl * 2;
  const mu1X = 276 + stepProg * 14.5;
  const mu1Y = 468 - tS1 * 4 + tS2 * 5;
  const mu2X = 796 + stepProg * 10.5;
  const mu2Y = 468 + tS1 * 3 - tS2 * 4;
  const wallX = 0.5 * (mu1X + mu2X) - 42 + stepProg * 15;

  // Soft translucent density halos behind the two heavy point masses
  drawRotatedEllipse(g, 274, 468, 152, 206, 0, {
    fill: P.blue,
    line: P.cyan,
    st: 1.4,
    a: leftA * 0.42,
    fillAlpha: 0.14,
    main: true,
  });
  drawRotatedEllipse(g, 798, 468, 152, 206, 0, {
    fill: P.coral,
    line: P.coral,
    st: 1.4,
    a: leftA * 0.42,
    fillAlpha: 0.14,
    main: true,
  });

  // Heavy point masses (Cyan left, Coral right)
  for (const [x, y] of S21_LEFT_MASS) {
    drawGlowDot(g, x, y, 5.2, P.cyan, {a: leftA * 0.9, glow: 5});
  }
  for (const [x, y] of S21_RIGHT_MASS) {
    drawGlowDot(g, x, y, 5.2, P.coral, {a: leftA * 0.9, glow: 5});
  }

  // Sparse bridge of edge outliers hovering across the boundary, flipping cleanly via crossfade
  if (tFringe > 0.005) {
    for (let i = 0; i < S21_BRIDGE.length; i++) {
      const bp = S21_BRIDGE[i];
      const flipT =
        i === 0
          ? tS1
          : i === 1
            ? tS2
            : i === 2
              ? ease(clamp(tCrawl * 1.8))
              : ease(clamp((tCrawl - 0.45) / 0.55));
      const [aCoral, aCyan] = crossfade(flipT);
      if (aCoral > 0.01) {
        drawGlowDot(g, bp.x, bp.y, 7.2, P.coral, {a: tFringe * aCoral, glow: 10});
      }
      if (aCyan > 0.01) {
        drawGlowDot(g, bp.x, bp.y, 7.2, P.cyan, {a: tFringe * aCyan, glow: 12});
      }
      // Focus ring pulsing once as point crosses boundary
      const ringA = tFringe * Math.sin(clamp(flipT) * Math.PI);
      if (ringA > 0.01) {
        drawRing(g, bp.x, bp.y, 17, P.gold, {st: 2.2, a: ringA, glow: 10});
      }
    }
  }

  // Moving Voronoi perpendicular boundary wall
  g.line([wallX, 175, wallX, 755], P.gold, 2.8, leftA * 0.92, false, true, true, 10);

  // Twin theoretical tie-state dashed wall (on tieCase, gently fades on realData)
  const tieA = tTie * (1 - tReal * 0.72);
  if (tieA > 0.005) {
    g.line([wallX - 24, 195, wallX - 24, 735], P.purple, 2.0, tieA * 0.78, false, false, true, 8);
    g.line([wallX + 24, 195, wallX + 24, 735], P.purple, 2.0, tieA * 0.78, false, false, true, 8);
    g.tex(`J_A = J_B`, wallX, 146, 26, 'formula', {color: P.purple, a: tieA * 0.95});
  }

  // Centroids + tiny nudge vector arrow on focus
  drawCross(g, mu1X, mu1Y, 13, P.white, {st: 3.4, a: leftA, glow: 12, main: true});
  drawRing(g, mu1X, mu1Y, 17, P.cyan, {st: 2.4, a: leftA, glow: 10});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, mu1X - 28, mu1Y - 34, 28, 'formula', {a: leftA});

  drawCross(g, mu2X, mu2Y, 13, P.white, {st: 3.4, a: leftA, glow: 12, main: true});
  drawRing(g, mu2X, mu2Y, 17, P.coral, {st: 2.4, a: leftA, glow: 10});
  g.tex(`\\textcolor{${P.coral}}{\\mu_2}`, mu2X + 38, mu2Y - 46, 28, 'formula', {a: leftA});

  if (tFocus > 0.01) {
    const nudgeA = tFocus * (1 - tMax * 0.75);
    if (nudgeA > 0.01) {
      g.line([mu1X + 24, mu1Y, mu1X + 68, mu1Y], P.gold, 2.6, nudgeA, true, false, false, 8);
    }
  }

  // --- Right Stage: Monotonic Distortion Curve J(t) with Slow Tail & Max Iter ---
  drawAxes2D(g, S21_AX, {
    a: intro,
    xTicks: [0, 5, 10, 15, 20],
    yTicks: [20, 60, 100],
    xFmt: v => String(v),
    yFmt: v => String(v),
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{J(t)}`, S21_AX.x0 - 24, S21_AX.y1 - 44, 30, 'formula', {
    a: intro,
    align: 'left',
  });
  g.tex(`t`, S21_AX.x1 + 30, S21_AX.y0 + 2, 28, 'formula', {color: P.gloss, a: intro});

  // Curve progress tracks narration smoothly from rapid drop to crawling tail up to t = 20
  const curveProg = clamp(
    0.16 * intro + 0.18 * tMono + 0.14 * tS1 + 0.14 * tS2 + 0.24 * tCrawl + 0.14 * tMax,
  );
  const tCur = mix(0, 22, curveProg);
  drawCurve2D(g, S21_AX, s21Distortion, {
    color: P.gold,
    st: 3.8,
    a: intro * 0.96,
    t: clamp(tCur / 24),
    glow: 12,
    main: true,
  });

  // Live glowing bead tracing along J(t)
  const bx = S21_AX.px(tCur);
  const by = S21_AX.py(s21Distortion(tCur));
  drawGlowDot(g, bx, by, 6.8, P.gold, {a: intro, glow: 14});

  // Monotone inequality equation written cleanly at monotone cue (48f, finishes << 1340)
  if (tMono > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{J(t+1)} \\le \\textcolor{${P.lightCyan}}{J(t)}`,
      1465,
      146,
      36,
      'formula',
      {a: clamp(tMono * 1.8), write: tMono, glow: 8},
    );
    safeText(g, 'Monotone', 1240, 285, 24, 'anchor', {color: P.lightCyan, a: tMono * 0.92, weight: 700});
  }

  // Slow Tail callout along flat plateau
  if (tCrawl > 0.25) {
    const tailA = ease((tCrawl - 0.25) / 0.5);
    safeText(g, 'Slow Tail', 1515, 565, 25, 'anchor', {color: P.gold, a: tailA * 0.95, weight: 700});
  }

  // Crisp vertical Max Iter cutoff at t = 20
  if (tMax > 0.005) {
    const mx = S21_AX.px(20);
    const yTop = mix(S21_AX.y0, S21_AX.y1 + 12, tMax);
    g.line([mx, S21_AX.y0, mx, yTop], P.coral, 3.0, tMax * 0.96, false, true, true, 12);
    safeText(g, 'Max Iter', mx, S21_AX.y1 - 8, 24, 'anchor', {
      color: P.coral,
      a: tMax * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s22 · Cotton-Paper Plate #2: Distortion & Coordinate Descent (2791f)
// ===========================================================================
function s22CottonPaperPlate(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tRef = on(b, 'notesRef', 44);
  const tDist = on(b, 'distObj', 52);
  const tSum = on(b, 'sumNorms', 44);
  const tCoord = on(b, 'focus', 44);
  const tStepC = on(b, 'stepC', 48);
  const tIneq1 = on(b, 'ineq1', 48);
  const tStepMu = on(b, 'stepMu', 48);
  const tBound = on(b, 'bounded', 54);

  // Physical cotton-rag settle over first 44 frames, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 44));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-6, 0, settle), [960, 472]);
  }

  // 300gsm Arches archival cotton-paper plate: x in [140, 1780], y in [96, 848]
  const px = 140;
  const py = 96;
  const pw = 1640;
  const ph = 752;
  g.paper([px, py, pw, ph], intro, 22910);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colC = PAPER_INK.prussian;
  const colMu = PAPER_INK.ochre;
  const colMin = PAPER_INK.emerald;

  // --- Archival Masthead & Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'Distortion & Coordinate Descent', 960, 148, 32, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(216, 1704, 184, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 44)),
    double: true,
    seed: 221,
  });

  // --- Hero Band (y = 266): Single-Call Fountain-Pen Distortion Objective ---
  const heroTex = `J(\\textcolor{${colC}}{c}, \\textcolor{${colMu}}{\\mu}) = \\sum_{i=1}^{n} \\left\\| x^{(i)} - \\textcolor{${colMu}}{\\mu}_{\\textcolor{${colC}}{c^{(i)}}} \\right\\|^{2}`;
  const heroSize = 42;
  const heroY = 266;
  const heroM = measureTex(heroTex, heroSize);
  const heroLeft = 960 - heroM.width * 0.5;

  // Muted slate (Prussian) & terracotta (Ochre) watercolor washes behind hero equation
  if (tDist > 0.35) {
    const wA = ease((tDist - 0.35) / 0.55);
    g.watercolor([heroLeft - 22, heroY - 40, heroM.width * 0.32, 76], PAPER_INK.prussianWash, {
      a: wA * 0.44,
      t: wA,
      style: 'wash',
      seed: 223,
      pooling: 0.78,
    });
    g.watercolor(
      [heroLeft + heroM.width * 0.42, heroY - 42, heroM.width * 0.62, 80],
      PAPER_INK.ochreWash,
      {
        a: Math.max(wA * 0.38, tSum * 0.54),
        t: Math.max(wA, tSum),
        style: 'wash',
        seed: 227,
        pooling: 0.84,
      },
    );
  }
  if (tDist > 0.005) {
    g.tex(heroTex, 960, heroY, heroSize, 'formula', {
      color: ink,
      a: clamp(tDist * 2.0),
      write: tDist,
      ink: 'fountain',
    });
  } else {
    // Clean muted preview label before distortion cue arrives (never blank, zero overlap via offAt)
    const preA = intro * offAt(b, 718, 28);
    if (preA > 0.005) {
      safeText(g, 'K-Means Objective', 960, heroY, 28, 'anchor', {
        color: sepia,
        a: preA * 0.86,
      });
    }
  }

  // Horizontal booktabs divider separating distortion objective from coordinate-descent body
  g.booktabsRule(216, 1704, 348, ruleInk, {
    a: intro * 0.62,
    t: ease(clamp((b.frame - 18) / 48)),
    double: false,
    seed: 229,
  });

  // Vertical hand-inked column rule
  g.inkLine([1112, 372, 1112, 782], ruleInk, {
    st: 1.25,
    a: intro * 0.58,
    t: ease(clamp((b.frame - 28) / 52)),
    wobble: 0.45,
    wetTip: false,
    seed: 233,
  });

  // --- Lower-Left Column (x: 215..1085): Block Coordinate Descent Chain ---
  const leftHeadA = Math.max(intro * 0.48, tCoord);
  safeText(g, 'Coordinate Descent', 226, 396, 26, 'anchor', {
    color: ink,
    a: leftHeadA * 0.96,
    align: 'left',
    weight: 700,
  });

  // Row 1: Assignment Step (fix mu, minimize over c)
  if (tStepC > 0.005) {
    g.watercolor([226, 444, 7.5, 76], colC, {
      a: tStepC * 0.94,
      t: tStepC,
      style: 'bar',
      seed: 239,
      pooling: 0.85,
    });
    g.watercolor([242, 442, 836, 80], PAPER_INK.prussianWash, {
      a: tStepC * 0.36,
      t: tStepC,
      style: 'wash',
      seed: 241,
      pooling: 0.55,
    });
    safeText(g, 'Assign', 260, 482, 22, 'anchor', {
      color: colC,
      a: tStepC * 0.96,
      align: 'left',
      weight: 700,
    });
    if (tIneq1 > 0.005) {
      g.tex(
        `J(\\textcolor{${colC}}{c^{(t+1)}}, \\textcolor{${colMu}}{\\mu^{(t)}}) \\le J(\\textcolor{${colC}}{c^{(t)}}, \\textcolor{${colMu}}{\\mu^{(t)}})`,
        368,
        482,
        29,
        'formula',
        {color: ink, a: clamp(tIneq1 * 2.0), align: 'left', write: tIneq1, ink: 'fountain'},
      );
    }
  }

  // Row 2: Centroid Step (fix c, minimize over mu)
  if (tStepMu > 0.005) {
    g.watercolor([226, 548, 7.5, 76], colMu, {
      a: tStepMu * 0.94,
      t: tStepMu,
      style: 'bar',
      seed: 251,
      pooling: 0.85,
    });
    g.watercolor([242, 546, 836, 80], PAPER_INK.ochreWash, {
      a: tStepMu * 0.38,
      t: tStepMu,
      style: 'wash',
      seed: 257,
      pooling: 0.58,
    });
    safeText(g, 'Update', 260, 586, 22, 'anchor', {
      color: colMu,
      a: tStepMu * 0.96,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `J(\\textcolor{${colC}}{c^{(t+1)}}, \\textcolor{${colMu}}{\\mu^{(t+1)}}) \\le J(\\textcolor{${colC}}{c^{(t+1)}}, \\textcolor{${colMu}}{\\mu^{(t)}})`,
      368,
      586,
      29,
      'formula',
      {color: ink, a: clamp(tStepMu * 2.0), align: 'left', write: tStepMu, ink: 'fountain'},
    );
  }

  // Row 3: Master Non-Increasing Bounded Chain (0 <= J(t+1) <= ... <= J(t))
  if (tBound > 0.005) {
    g.watercolor([226, 668, 7.5, 84], colMin, {
      a: tBound * 0.95,
      t: tBound,
      style: 'bar',
      seed: 263,
      pooling: 0.9,
    });
    g.watercolor([242, 666, 836, 88], PAPER_INK.goldWash, {
      a: tBound * 0.52,
      t: tBound,
      style: 'wash',
      seed: 269,
      pooling: 0.72,
    });
    g.tex(
      `0 \\le J(\\textcolor{${colC}}{c^{(t+1)}}, \\textcolor{${colMu}}{\\mu^{(t+1)}}) \\le J(\\textcolor{${colC}}{c^{(t+1)}}, \\textcolor{${colMu}}{\\mu^{(t)}}) \\le J(\\textcolor{${colC}}{c^{(t)}}, \\textcolor{${colMu}}{\\mu^{(t)}})`,
      658,
      710,
      24,
      'formula',
      {color: ink, a: clamp(tBound * 2.0), write: tBound, ink: 'fountain'},
    );
  }

  // --- Lower-Right Column (x: 1155..1700, y: 385..775): Ink-Drawn 2D Coordinate Descent Staircase ---
  const axX0 = 1192;
  const axY0 = 736;
  const axX1 = 1672;
  const axY1 = 412;
  const diagA = Math.max(intro * 0.55, tCoord);

  // Hand-drawn c-axis (horizontal) and mu-axis (vertical)
  g.inkLine([axX0, axY0, axX1, axY0], ink, {
    st: 2.2,
    a: diagA * 0.92,
    t: ease(clamp(b.frame / 54)),
    arrow: true,
    seed: 271,
    wobble: 0.5,
  });
  g.inkLine([axX0, axY0, axX0, axY1], ink, {
    st: 2.2,
    a: diagA * 0.92,
    t: ease(clamp(b.frame / 54)),
    arrow: true,
    seed: 277,
    wobble: 0.5,
  });
  g.tex(`\\textcolor{${colC}}{c}`, axX1 + 22, axY0 + 2, 26, 'formula', {
    a: diagA,
    ink: 'fountain',
  });
  g.tex(`\\textcolor{${colMu}}{\\mu}`, axX0 - 24, axY1 - 6, 26, 'formula', {
    a: diagA,
    ink: 'fountain',
  });

  // Elliptical level contours of J(c, mu) centered around local minimum (minX, minY)
  const minX = 1528;
  const minY = 532;
  g.watercolor([minX - 66, minY - 46, 132, 92], PAPER_INK.emeraldWash, {
    a: diagA * 0.34,
    t: diagA,
    style: 'wash',
    seed: 281,
    pooling: 0.72,
  });
  const radii: readonly [number, number][] = [
    [68, 44],
    [136, 86],
    [206, 128],
  ];
  for (const [rx, ry] of radii) {
    drawRotatedEllipsePath(g, minX, minY, rx, ry, -0.34, ruleInk, {
      st: 1.4,
      a: diagA * 0.56,
      dashed: true,
      segs: 52,
    });
  }

  // Coordinate-descent staircase points alternating horizontal (c-step) and vertical (mu-step)
  const p0: Point = [1274, 678];
  const p1: Point = [1422, 678]; // horizontal c-step 1
  const p2: Point = [1422, 588]; // vertical mu-step 1
  const p3: Point = [1496, 588]; // horizontal c-step 2
  const p4: Point = [1496, 544]; // vertical mu-step 2
  const p5: Point = [minX, minY]; // converged local min

  g.dot(p0[0], p0[1], 5.0, ink, diagA * 0.9, false, 0);

  if (tStepC > 0.005) {
    g.inkLine([p0[0], p0[1], p1[0], p1[1]], colC, {
      st: 3.0,
      a: tStepC * 0.96,
      t: tStepC,
      arrow: true,
      seed: 283,
      wobble: 0.6,
    });
  }
  if (tStepMu > 0.005) {
    g.inkLine([p1[0], p1[1], p2[0], p2[1]], colMu, {
      st: 3.0,
      a: tStepMu * 0.96,
      t: tStepMu,
      arrow: true,
      seed: 293,
      wobble: 0.6,
    });
  }
  if (tBound > 0.005) {
    const s3 = ease(clamp(tBound * 2.2));
    const s4 = ease(clamp((tBound - 0.32) / 0.42));
    const s5 = ease(clamp((tBound - 0.66) / 0.34));
    g.inkLine([p2[0], p2[1], p3[0], p3[1]], colC, {
      st: 2.8,
      a: s3 * 0.95,
      t: s3,
      arrow: true,
      seed: 307,
      wobble: 0.55,
    });
    if (s4 > 0.005) {
      g.inkLine([p3[0], p3[1], p4[0], p4[1]], colMu, {
        st: 2.8,
        a: s4 * 0.95,
        t: s4,
        arrow: true,
        seed: 311,
        wobble: 0.55,
      });
    }
    if (s5 > 0.005) {
      g.inkLine([p4[0], p4[1], p5[0], p5[1]], colMin, {
        st: 2.6,
        a: s5 * 0.95,
        t: s5,
        arrow: false,
        seed: 313,
        wobble: 0.45,
      });
      drawRing(g, minX, minY, 12, colMin, {st: 2.6, a: s5 * 0.96, glow: 0});
      g.dot(minX, minY, 4.8, colMin, s5, false, 0);
      g.tex(`\\textcolor{${colMin}}{J^{*}}`, minX + 26, minY - 18, 25, 'formula', {
        a: s5,
        ink: 'fountain',
      });
    }
  }

  // --- Bottom Scholarly Footnote (exact CS229 notes citation) ---
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 10, pp. 148–149', 960, 816, 19, 'source', {
    color: sepia,
    a: Math.max(intro * 0.72, tRef * 0.96),
  });
}

// ===========================================================================
// s23 · High Dimensions: 3D Hypersphere Outer Shell & Distance Collapse (2659f)
// ===========================================================================
const S23_HIST_AX = createAxes2D({
  x0: 1110,
  y0: 428,
  x1: 1810,
  y1: 165,
  xRange: [0.2, 1.8],
  yRange: [0, 1.15],
});

function s23HighDimensions(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tHigh = on(b, 'highDim', 54);
  const tStr = on(b, 'euclidStr', 64);
  const tFocus = on(b, 'focus', 52);
  const tNear = on(b, 'nearFar', 52);
  const tBall = on(b, 'ballVol', 64);
  const tShell = on(b, 'shell', 68);
  const tLose = on(b, 'loseContrast', 52);

  // Smooth deterministic dimension trajectory d: 2 -> 3 -> 10 -> 100 (locks completely at frame ~2050!)
  const pDim = clamp(tStr * 0.18 + tFocus * 0.24 + tBall * 0.30 + tShell * 0.28);
  const logD = mix(Math.log(2), Math.log(100), pDim);
  const dVal = Math.exp(logD);

  // --- Left 3D Stage (cinema3d.ts): Translucent Unit Sphere & Draining Interior ---
  // Deterministic finite orbit sweep that locks completely before loseContrast (maxDelta = 0 settled!)
  const orbitT = ease(clamp((b.frame - 600) / 1380));
  const cam = makeCam3D({
    yaw: mix(-0.78, -0.26, orbitT),
    pitch: 0.36,
    dist: 4.9,
    cx: 530,
    cy: 432,
    scale: 1220,
    target: [0, 0, 0],
  });

  // 3D orthogonal coordinate axes through the unit ball
  drawAxes3D(g, cam, {
    xRange: [-1.22, 1.22],
    yRange: [-1.22, 1.22],
    zRange: [-1.22, 1.22],
    origin: [0, 0, 0],
    ticks: 0,
    color: P.axis,
    a: intro * 0.45,
    st: 1.5,
    main: false,
  });

  // Translucent glowing 3D unit sphere surface (nu=18, nv=12 = 216 quads)
  const sphereFn = (u: number, v: number): Vec3 => [
    Math.cos(u) * Math.sin(v),
    Math.sin(u) * Math.sin(v),
    Math.cos(v),
  ];
  drawSurface3D(g, cam, sphereFn, [0, Math.PI * 2], [0.005, Math.PI - 0.005], {
    nu: 18,
    nv: 14,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: intro * mix(0.24, 0.34, tShell),
    shadeStrength: 0.55,
    main: true,
  });

  // Glowing outer shell rim circles (equator + meridian)
  const eqPts: Vec3[] = [];
  const merPts: Vec3[] = [];
  for (let i = 0; i <= 56; i++) {
    const th = (i / 56) * Math.PI * 2;
    eqPts.push([Math.cos(th), Math.sin(th), 0]);
    merPts.push([Math.cos(th), 0, Math.sin(th)]);
  }
  const shellRimColor = tShell > 0.5 ? P.gold : P.cyan;
  drawCurve3D(g, cam, eqPts, P.cyan, {
    st: 2.2,
    a: intro * (1 - tShell * 0.45),
    glow: 8,
    main: true,
  });
  if (tShell > 0.01) {
    drawCurve3D(g, cam, eqPts, P.gold, {st: 2.8, a: tShell * 0.94, glow: 14});
    drawCurve3D(g, cam, merPts, P.gold, {st: 2.0, a: tShell * 0.72, glow: 10});
  } else {
    drawCurve3D(g, cam, merPts, P.lightCyan, {st: 1.6, a: intro * 0.48, glow: 4});
  }

  // Exact uniform d-ball samples: radius r_i = u_i^(1/d) migrates outward into outer shell [0.95, 1]!
  const projectedSamples = S23_SAMPLES.map(s => {
    const r = Math.pow(s.u, 1 / dVal);
    const pr = cam.project([s.dir[0] * r, s.dir[1] * r, s.dir[2] * r]);
    return {pr, r};
  }).sort((a, b2) => b2.pr.depth - a.pr.depth);

  for (const {pr, r} of projectedSamples) {
    if (!pr.visible) continue;
    const inShell = ease(clamp((r - 0.86) / 0.11));
    const [aIn, aOut] = crossfade(inShell);
    const dotR = mix(4.2, 5.4, inShell);
    if (aIn > 0.02) {
      drawGlowDot(g, pr.x, pr.y, dotR, P.lightCyan, {a: intro * aIn * 0.86, glow: 5});
    }
    if (aOut > 0.02) {
      drawGlowDot(g, pr.x, pr.y, dotR, P.gold, {a: intro * aOut * 0.96, glow: 10});
    }
  }

  // Minimalist 3D stage labels + horizontal dimension progression axis d = 2, 3, 10, 100
  safeText(g, 'High Dimensions', 530, 102, 28, 'anchor', {
    color: P.white,
    a: Math.max(intro * 0.78, tHigh),
    weight: 700,
  });
  if (tShell > 0.05) {
    safeText(g, 'Outer Shell', 815, 224, 24, 'anchor', {
      color: P.gold,
      a: tShell * 0.96,
      weight: 700,
    });
    const rimPt = cam.project([0.74, -0.67, 0.36]);
    if (rimPt.visible) {
      g.line([742, 232, rimPt.x, rimPt.y], P.gold, 1.8, tShell * 0.84, true, false, false, 6);
    }
  }

  // Smooth continuous dimension track beneath the 3D sphere (zero hard-cut text swaps!)
  const trX0 = 230;
  const trX1 = 830;
  const trY = 746;
  g.line([trX0, trY, trX1, trY], P.axis, 2.2, intro * 0.85, false, true);
  g.line([trX0, trY, mix(trX0, trX1, pDim), trY], shellRimColor, 3.6, intro * 0.95, false, false, false, 10);
  const dimMarks: readonly [number, string][] = [
    [2, '2'],
    [3, '3'],
    [10, '10'],
    [100, '100'],
  ];
  for (const [dv, lbl] of dimMarks) {
    const u = (Math.log(dv) - Math.log(2)) / (Math.log(100) - Math.log(2));
    const sx = mix(trX0, trX1, u);
    g.line([sx, trY - 6, sx, trY + 6], P.gloss, 1.8, intro * 0.9);
    safeText(g, lbl, sx, trY + 28, 22, 'number', {color: P.gloss, a: intro * 0.92});
  }
  g.tex(`d`, trX0 - 34, trY, 28, 'formula', {color: P.lightCyan, a: intro});
  drawGlowDot(g, mix(trX0, trX1, pDim), trY, 7.5, P.gold, {a: intro, glow: 14});

  // Shell volume formula written cleanly on ballVol (dur=48f)
  if (tBall > 0.005) {
    g.tex(
      `V_{\\text{shell}} = 1 - (1 - \\epsilon)^{\\textcolor{${P.gold}}{d}}`,
      530,
      826,
      32,
      'formula',
      {a: clamp(tBall * 2.0), write: tBall, glow: 8},
    );
  }

  // --- Right Top: Pairwise Distance Distribution collapsing d_min -> d_max ---
  drawAxes2D(g, S23_HIST_AX, {
    a: intro * 0.92,
    xTicks: [0.5, 1.0, 1.5],
    yTicks: [],
    xFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });
  safeText(g, 'Pairwise Distance', 1460, 120, 24, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.92,
    weight: 700,
  });

  // Smoothly sharpening distance density curve as d grows
  drawCurve2D(g, S23_HIST_AX, r => highDimDistDensity(r, dVal), {
    steps: 96,
    color: P.cyan,
    st: 3.4,
    a: intro * (1 - tLose * 0.35),
    glow: 10,
    main: true,
  });
  if (tLose > 0.01) {
    drawCurve2D(g, S23_HIST_AX, r => highDimDistDensity(r, dVal), {
      steps: 96,
      color: P.gold,
      st: 3.8,
      a: tLose * 0.96,
      glow: 14,
      main: false,
    });
  }

  // Sliding d_min & d_max markers converging inward around r = 1.0
  const spread = 0.56 / Math.sqrt(Math.max(1, dVal * 0.45));
  const rMinX = S23_HIST_AX.px(Math.max(0.28, 1.0 - spread));
  const rMaxX = S23_HIST_AX.px(Math.min(1.72, 1.0 + spread));
  g.line([rMinX, S23_HIST_AX.y0, rMinX, S23_HIST_AX.y1 + 42], P.cyan, 2.2, intro * 0.9, false, false, true, 8);
  g.line([rMaxX, S23_HIST_AX.y0, rMaxX, S23_HIST_AX.y1 + 42], P.coral, 2.2, intro * 0.9, false, false, true, 8);
  drawGlowDot(g, rMinX, S23_HIST_AX.y0, 5.5, P.cyan, {a: intro, glow: 8});
  drawGlowDot(g, rMaxX, S23_HIST_AX.y0, 5.5, P.coral, {a: intro, glow: 8});

  if (tNear > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{d_{\\min}} \\approx \\textcolor{${P.coral}}{d_{\\max}}`,
      1668,
      228,
      34,
      'formula',
      {a: clamp(tNear * 2.0), write: tNear, glow: 10},
    );
  }

  // --- Right Bottom: Exact Outer-Shell Volume Fraction Bars (eps = 0.05) ---
  const barDims = [2, 3, 10, 100] as const;
  const barBaseX = 1205;
  const barMaxW = 490;
  const barTopY = 536;
  const barGap = 62;
  const barH = 34;
  const barsA = Math.max(intro * 0.45, tFocus * 0.72, tBall);

  safeText(g, 'Shell Share (5% Rim)', 1460, 496, 23, 'anchor', {
    color: P.gloss,
    a: barsA * 0.94,
    weight: 700,
  });

  barDims.forEach((dv, idx) => {
    const by = barTopY + idx * barGap;
    const frac = shellVolumeFraction(dv, 0.05);
    const active = idx === 3 ? tShell : idx === 2 ? tBall : 1;
    const fillW = Math.max(8, barMaxW * frac * Math.max(0.25, barsA));
    const isHi = idx === 3 && tShell > 0.2;

    g.tex(`d=${dv}`, barBaseX - 18, by + barH * 0.5, 22, 'formula', {
      color: isHi ? P.gold : P.gloss,
      a: barsA * 0.94,
      align: 'right',
    });
    g.line([barBaseX, by + barH + 5, barBaseX + barMaxW, by + barH + 5], P.axis, 1.0, barsA * 0.35);
    g.gradRect([barBaseX, by, fillW, barH], isHi ? P.orange : P.blue, isHi ? P.gold : P.cyan, {
      dir: 'x',
      line: isHi ? P.gold : P.lightCyan,
      st: 1.4,
      a: barsA * mix(0.62, 0.96, active),
      glow: isHi ? 12 : 4,
      main: idx === 3,
    });
    safeText(g, `${(frac * 100).toFixed(1)}%`, barBaseX + fillW + 14, by + barH * 0.5, 22, 'number', {
      color: isHi ? P.gold : P.white,
      a: barsA * 0.95,
      align: 'left',
      weight: isHi ? 700 : 400,
    });
  });
}

// ===========================================================================
// s24 · Uniform Noise Sliced by K-Means: Algorithmic Artifact (2342f)
// ===========================================================================
const S24_HIST_AX = createAxes2D({
  x0: 1230,
  y0: 660,
  x1: 1805,
  y1: 350,
  xRange: [0, 8],
  yRange: [0, 32],
});

function s24UniformNoise(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tUnif = on(b, 'uniform', 44);
  const tK3 = on(b, 'k3', 52);
  const tFocus = on(b, 'focus', 56);
  const tCent = on(b, 'centroids', 44);
  const tArt = on(b, 'artifact', 48);
  const tFade = on(b, 'fadeLines', 72);
  const tThin = on(b, 'thinAir', 56);

  // Partition visibility: rises cleanly on k3 -> focus, dissolves on fadeLines, ghostly echo on thinAir
  const vorVis = clamp(tFocus * (1 - tFade) + tThin * 0.30);
  const centVis = clamp(Math.max(tK3 * 0.65, tCent) * (1 - tFade * 0.85) + tThin * 0.36);

  // --- Left Hero Square Canvas (Uniform Noise + Exact Clipped Voronoi Polygons) ---
  const bx = S24_BOX.x0;
  const by = S24_BOX.y0;
  const bw = S24_BOX.x1 - S24_BOX.x0;
  const bh = S24_BOX.y1 - S24_BOX.y0;

  // Clean vector boundary frame (no gray wireframe cards; pure coordinate domain)
  g.rect([bx, by, bw, bh], P.axis, 2.0, intro * 0.85, true, false);
  safeText(g, 'Uniform Noise', bx + bw * 0.5, 96, 28, 'anchor', {
    color: P.white,
    a: Math.max(intro * 0.78, tUnif),
    weight: 700,
  });

  // Exact clipped Voronoi polygons
  const cellColors = [P.cyan, P.gold, P.coral] as const;
  if (vorVis > 0.008) {
    S24_KMEANS.polygons.forEach((poly, j) => {
      g.poly(poly as Point[], {
        fill: cellColors[j],
        line: cellColors[j],
        st: 2.6,
        a: vorVis,
        fillAlpha: 0.14,
        glow: 8 * (1 - tFade * 0.5),
        main: true,
      });
    });
  }

  // Uniform random spray of ivory points smoothly tinted during k=3 partition, then back to pure ivory!
  for (let i = 0; i < S24_UNIFORM_PTS.length; i++) {
    const [x, y] = S24_UNIFORM_PTS[i];
    const col = cellColors[S24_KMEANS.labels[i]];
    const [aWhite, aTint] = crossfade(vorVis);
    if (aWhite > 0.02) {
      drawGlowDot(g, x, y, 4.6, P.white, {a: intro * aWhite * 0.86, glow: 4, coreRatio: 0});
    }
    if (aTint > 0.02) {
      drawGlowDot(g, x, y, 5.0, col, {a: intro * aTint * 0.94, glow: 7});
    }
  }

  // Three converged centroids gliding from initial centers into exact k-means means
  if (centVis > 0.008) {
    const initCent: readonly Point[] = [
      [355, 315],
      [880, 325],
      [610, 645],
    ];
    const glide = ease(clamp(tK3 * 0.4 + tFocus * 0.6));
    S24_KMEANS.centroids.forEach(([tx, ty], j) => {
      const cx = mix(initCent[j][0], tx, glide);
      const cy = mix(initCent[j][1], ty, glide);
      drawRing(g, cx, cy, 18, cellColors[j], {st: 2.6, a: centVis, glow: 10});
      drawCross(g, cx, cy, 11, P.white, {st: 3.2, a: centVis, glow: 10});
    });
  }

  // --- Right Companion Stage: Flat Uniform Marginal Density & Artifact Readout ---
  const rightCenter = 1518;
  if (tK3 > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{k = 3}`, rightCenter, 174, 46, 'formula', {
      a: clamp(tK3 * 2.0),
      write: tK3,
      glow: 10,
    });
  }

  // Uniform marginal density histogram (8 flat bars -> 0 peaks!)
  drawAxes2D(g, S24_HIST_AX, {
    a: intro * 0.9,
    xTicks: [0, 4, 8],
    yTicks: [16],
    xFmt: v => (v === 0 ? '0' : v === 8 ? '1' : '0.5'),
    yFmt: () => 'p',
    gridAlpha: 0.1,
    main: true,
  });
  safeText(g, 'Density Profile', rightCenter, 312, 24, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.92,
    weight: 700,
  });

  const binW = (S24_HIST_AX.x1 - S24_HIST_AX.x0) / 8;
  S24_HIST_BINS.forEach((cnt, idx) => {
    const bx0 = S24_HIST_AX.x0 + idx * binW + 5;
    const bhPx = (S24_HIST_AX.y0 - S24_HIST_AX.py(cnt)) * intro;
    g.gradRect([bx0, S24_HIST_AX.y0 - bhPx, binW - 10, bhPx], P.blue, P.lightCyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.2,
      a: intro * 0.72,
      main: idx === 7,
    });
  });

  // Flat uniform expectation line (zero peaks)
  const flatY = S24_HIST_AX.py(16.5);
  g.line([S24_HIST_AX.x0, flatY, S24_HIST_AX.x1, flatY], P.gold, 2.4, intro * 0.88, false, true, true, 8);
  safeText(g, '0 Density Peaks', rightCenter, 720, 24, 'anchor', {
    color: P.gloss,
    a: Math.max(intro * 0.5, tArt * 0.95),
  });

  // Prominent Coral "Artifact" seal on artifact cue
  if (tArt > 0.005) {
    safeText(g, 'Artifact', rightCenter, 782, 34, 'anchor', {
      color: P.coral,
      a: tArt * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s25 · Scientific Domains: Gene Homologs & Stellar Spectra (2627f)
// ===========================================================================
const S25_SPEC_AX = createAxes2D({
  x0: 1055,
  y0: 598,
  x1: 1805,
  y1: 185,
  xRange: [0, 1],
  yRange: [0, 1.2],
});

function s25ScientificDomains(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tGene = on(b, 'geneStart', 48);
  const tHomo = on(b, 'homologs', 78);
  const tFocus = on(b, 'focus', 48);
  const tAstro = on(b, 'astroStart', 54);
  const tSpec = on(b, 'spectra', 64);
  const tVal = on(b, 'validate', 52);
  const tExt = on(b, 'extDomain', 52);

  // --- Left Panel (x: 135..885, y: 175..605): Gene Expression Homolog Heatmap ---
  const hmX = 165;
  const hmY = 188;
  const hmW = 700;
  const hmH = 408;
  const rowH = hmH / 12;
  const colW = hmW / 14;
  const geneA = Math.max(intro * 0.72, tGene);

  safeText(g, 'Gene Homologs', hmX + hmW * 0.5, 134, 28, 'anchor', {
    color: P.cyan,
    a: geneA * 0.96,
    weight: 700,
  });

  const heatColor = (v: number): string => {
    if (v < 0.34) return P.blue;
    if (v < 0.62) return P.cyan;
    if (v < 0.80) return P.gold;
    return P.coral;
  };

  for (const row of S25_GENE_ROWS) {
    const rPos = mix(row.unsortedIdx, row.sortedIdx, tHomo);
    const ry = hmY + rPos * rowH;
    for (let c = 0; c < row.values.length; c++) {
      const v = row.values[c];
      const cx = hmX + c * colW;
      g.data(
        [cx + 1.5, ry + 2, colW - 3, rowH - 4],
        heatColor(v),
        geneA * (0.28 + 0.68 * v),
        v > 0.82 ? 5 * tFocus : 0,
      );
    }
  }

  // Three clean family brackets appear once rows finish sorting into homolog families
  if (tFocus > 0.01) {
    const famCols = [P.cyan, P.gold, P.coral] as const;
    for (let fIdx = 0; fIdx < 3; fIdx++) {
      const y0 = hmY + fIdx * 4 * rowH + 4;
      const y1 = hmY + (fIdx + 1) * 4 * rowH - 4;
      drawBracket(g, hmX - 18, y0, y1, 'left', {
        color: famCols[fIdx],
        st: 2.6,
        a: tFocus * 0.94,
        hook: 12,
        glow: 8,
        main: true,
      });
    }
  }

  // --- Right Panel (x: 1055..1805, y: 185..598): Stellar Emission Spectra ---
  const astroA = Math.max(intro * 0.52, tAstro);
  safeText(g, 'Star Spectra', 1430, 134, 28, 'anchor', {
    color: P.gold,
    a: astroA * 0.96,
    weight: 700,
  });

  drawAxes2D(g, S25_SPEC_AX, {
    a: astroA * 0.9,
    xTicks: [0.2, 0.5, 0.8],
    yTicks: [],
    xFmt: v => (v === 0.2 ? '400' : v === 0.5 ? '550' : '700'),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\lambda`, S25_SPEC_AX.x1 + 26, S25_SPEC_AX.y0 + 2, 26, 'formula', {
    color: P.gloss,
    a: astroA,
  });
  g.tex(`I(\\lambda)`, S25_SPEC_AX.x0 - 12, S25_SPEC_AX.y1 - 38, 24, 'formula', {
    color: P.gloss,
    a: astroA,
    align: 'left',
  });

  const specDraw = clamp(intro * 0.12 + tAstro * 0.44 + tSpec * 0.44);
  drawCurve2D(g, S25_SPEC_AX, starSpectrumHot, {
    color: P.cyan,
    st: 3.4,
    a: astroA * 0.96,
    t: specDraw,
    glow: 12,
    main: true,
  });
  drawCurve2D(g, S25_SPEC_AX, starSpectrumSolar, {
    color: P.gold,
    st: 3.4,
    a: astroA * 0.96,
    t: ease(clamp((specDraw - 0.12) / 0.88)),
    glow: 12,
    main: true,
  });
  drawCurve2D(g, S25_SPEC_AX, starSpectrumCool, {
    color: P.coral,
    st: 3.4,
    a: astroA * 0.96,
    t: ease(clamp((specDraw - 0.24) / 0.76)),
    glow: 12,
    main: true,
  });

  // Compact spectral class markers near each curve peak
  if (tSpec > 0.15) {
    const la = ease((tSpec - 0.15) / 0.55);
    safeText(g, 'Class O/B', S25_SPEC_AX.px(0.22), S25_SPEC_AX.py(1.06), 21, 'anchor', {
      color: P.cyan,
      a: la,
      weight: 700,
    });
    safeText(g, 'Class G', S25_SPEC_AX.px(0.49), S25_SPEC_AX.py(0.98), 21, 'anchor', {
      color: P.gold,
      a: la,
      weight: 700,
    });
    safeText(g, 'Class M', S25_SPEC_AX.px(0.77), S25_SPEC_AX.py(1.02), 21, 'anchor', {
      color: P.coral,
      a: la,
      weight: 700,
    });
  }

  // --- Lower Convergence Arcs -> External Validation Checkmark Ring ---
  const valA = Math.max(tVal, tExt);
  if (valA > 0.005) {
    const cx = 960;
    const cy = 746;
    g.bezier([515, 620], [515, 746], [760, 746], [cx - 52, cy], P.cyan, {
      st: 2.8,
      a: valA * 0.9,
      t: tVal,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.bezier([1430, 636], [1430, 746], [1160, 746], [cx + 52, cy], P.gold, {
      st: 2.8,
      a: valA * 0.9,
      t: tVal,
      arrow: true,
      glow: 10,
      main: true,
    });

    drawRing(g, cx, cy, 38, P.green, {st: 3.4, a: valA, glow: 14, main: true});
    // Crisp vector checkmark inside validation ring
    const ckT = Math.max(tVal * 0.45, tExt);
    if (ckT > 0.02) {
      g.path(
        [
          [cx - 15, cy + 2],
          [cx - 4, cy + 14],
          [cx + 18, cy - 12],
        ],
        P.green,
        4.2,
        ckT,
        false,
        false,
        12,
      );
    }
    safeText(g, 'External Validation', cx, 822, 26, 'anchor', {
      color: P.green,
      a: valA * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s26 · Question #2: Four Paired Blobs & Choosing k (2562f + 180f hold)
// ===========================================================================
const S26_JK_AX = createAxes2D({
  x0: 1320,
  y0: 646,
  x1: 1805,
  y1: 215,
  xRange: [0.6, 4.4],
  yRange: [0, 108],
});

function s26QuestionChoosingK(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPick = on(b, 'pickK', 44);
  const tBlobs = on(b, 'fourBlobs', 54);
  const tK2 = on(b, 'k2', 52);
  const tK4 = on(b, 'focus', 52);
  const tK3 = on(b, 'k3', 52);
  const tIdea = on(b, 'studentIdea', 56);
  const tAsk = on(b, 'questionAsk', 52);

  // Keep (960, 831) & bottom band y >= 720 100% CLEAR for the 180f golden countdown ring!

  // --- Center-Left Stage: 2x2 Hierarchy of Four Compact Blobs ---
  const blobVis = Math.max(intro * 0.62, tBlobs);
  const blobColors = [P.cyan, P.lightCyan, P.gold, P.green] as const;

  // Determine smooth contour visibility for k=2, k=4, k=3 without any 1-frame switches
  const wK2 = tK2 * off(b, 'focus', 44) + tIdea * 0.55;
  const wK4 = tK4 * off(b, 'k3', 44) + tIdea * 0.85;
  const wK3 = tK3 * off(b, 'studentIdea', 44);

  // Macro k=2 ellipses wrapping left pair & right pair
  if (wK2 > 0.008) {
    drawRotatedEllipse(g, 400, 405, 134, 218, -0.22, {
      fill: P.blue,
      line: P.cyan,
      st: 3.0,
      a: wK2 * 0.92,
      fillAlpha: 0.14,
      glow: 10,
      main: true,
    });
    drawRotatedEllipse(g, 880, 405, 134, 218, -0.22, {
      fill: P.gold,
      line: P.gold,
      st: 3.0,
      a: wK2 * 0.92,
      fillAlpha: 0.14,
      glow: 10,
      main: true,
    });
  }

  // Micro k=4 tight sub-cluster circles
  if (wK4 > 0.008) {
    S26_BLOB_CENTERS.forEach(([cx, cy], idx) => {
      drawRotatedEllipse(g, cx, cy, 88, 84, 0, {
        fill: blobColors[idx],
        line: blobColors[idx],
        st: 2.8,
        a: wK4 * 0.95,
        fillAlpha: 0.15,
        glow: 10,
        main: true,
      });
    });
  }

  // Awkward asymmetric k=3 split (left pair merged, right pair split with mismatch divider)
  if (wK3 > 0.008) {
    drawRotatedEllipse(g, 400, 405, 134, 218, -0.22, {
      fill: P.cyan,
      line: P.cyan,
      st: 2.8,
      a: wK3 * 0.9,
      fillAlpha: 0.14,
      glow: 8,
      main: true,
    });
    drawRotatedEllipse(g, 855, 290, 90, 86, 0, {
      fill: P.coral,
      line: P.coral,
      st: 2.8,
      a: wK3 * 0.94,
      fillAlpha: 0.16,
      glow: 10,
      main: true,
    });
    drawRotatedEllipse(g, 905, 520, 90, 86, 0, {
      fill: P.gold,
      line: P.gold,
      st: 2.8,
      a: wK3 * 0.94,
      fillAlpha: 0.16,
      glow: 10,
      main: true,
    });
    g.line([748, 405, 1022, 405], P.coral, 2.4, wK3 * 0.92, false, false, true, 10);
  }

  // Four tight blobs of luminous points
  S26_BLOBS.forEach((pts, bIdx) => {
    const col = blobColors[bIdx];
    for (const [x, y] of pts) {
      drawGlowDot(g, x, y, 5.2, col, {a: blobVis * 0.92, glow: 6, main: bIdx === 0 || bIdx === 3});
    }
  });

  // Top-left active k indicator pills (mutually exclusive smooth phase labels, zero overlap)
  const k2LblA = tK2 * off(b, 'focus', 34);
  const k4LblA = tK4 * off(b, 'k3', 34);
  const k3LblA = tK3 * off(b, 'studentIdea', 34);
  if (k2LblA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{k = 2}`, 640, 118, 44, 'formula', {a: k2LblA, glow: 10});
  }
  if (k4LblA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{k = 4}`, 640, 118, 44, 'formula', {a: k4LblA, glow: 10});
  }
  if (k3LblA > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{k = 3}`, 640, 118, 44, 'formula', {a: k3LblA, glow: 10});
  }
  if (tIdea > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{k=2} \\;\\text{vs.}\\; \\textcolor{${P.coral}}{k=3} \\;\\text{vs.}\\; \\textcolor{${P.gold}}{k=4}`,
      640,
      118,
      34,
      'formula',
      {a: tIdea * 0.96, glow: 8},
    );
  } else if (tPick > 0.01 && tK2 < 0.99) {
    const preA = tPick * (1 - tK2);
    if (preA > 0.01) {
      g.tex(`k = ?`, 640, 118, 44, 'formula', {color: P.gold, a: preA, glow: 10});
    }
  }

  // --- Right Panel: J(k) Preview for k = 1, 2, 3, 4 (above y = 680 so bottom center stays wide open) ---
  const plotA = Math.max(intro * 0.36, tIdea);
  drawAxes2D(g, S26_JK_AX, {
    a: plotA * 0.92,
    xTicks: [1, 2, 3, 4],
    yTicks: [0, 50, 100],
    xFmt: v => String(v),
    yFmt: v => String(v),
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{J(k)}`, S26_JK_AX.x0 - 16, S26_JK_AX.y1 - 30, 30, 'formula', {
    a: plotA,
    align: 'left',
  });
  g.tex(`k`, S26_JK_AX.x1 + 26, S26_JK_AX.y0 + 2, 28, 'formula', {color: P.gloss, a: plotA});

  // Smoothly reveal J(1), J(2), J(3), J(4) descending segments on studentIdea
  const segProg = clamp(tIdea * 1.15);
  if (segProg > 0.02) {
    const pts: Point[] = [];
    const totalSegs = S26_JK_PREVIEW.length - 1;
    const fIdx = segProg * totalSegs;
    for (let i = 0; i < S26_JK_PREVIEW.length; i++) {
      const [kv, jv] = S26_JK_PREVIEW[i];
      if (i <= Math.floor(fIdx)) {
        pts.push([S26_JK_AX.px(kv), S26_JK_AX.py(jv)]);
      } else if (i === Math.floor(fIdx) + 1) {
        const frac = fIdx - Math.floor(fIdx);
        const [pk, pj] = S26_JK_PREVIEW[i - 1];
        pts.push([
          S26_JK_AX.px(mix(pk, kv, frac)),
          S26_JK_AX.py(mix(pj, jv, frac)),
        ]);
      }
    }
    if (pts.length >= 2) {
      g.path(pts, P.gold, 3.6, tIdea * 0.96, true, false, 12);
    }
    S26_JK_PREVIEW.forEach(([kv, jv], idx) => {
      const da = ease(clamp((segProg * 4 - idx * 0.72) / 0.5));
      if (da > 0.01) {
        const px = S26_JK_AX.px(kv);
        const py = S26_JK_AX.py(jv);
        const col = idx === 3 ? P.coral : P.gold;
        drawGlowDot(g, px, py, 7.2, col, {a: da, glow: 12});
      }
    });
  }

  // Question prompt formula above J(4) on questionAsk (settled well before speechEnd & hold!)
  if (tAsk > 0.005) {
    const x4 = S26_JK_AX.px(4);
    const y4 = S26_JK_AX.py(8);
    drawRing(g, x4, y4, 18, P.coral, {st: 2.8, a: tAsk, glow: 14});
    g.tex(
      `\\arg\\min_{k}\\, \\textcolor{${P.gold}}{J(k)} \\;?`,
      1575,
      274,
      36,
      'formula',
      {color: P.coral, a: clamp(tAsk * 2.0), write: tAsk, glow: 12},
    );
  }
}

// ===========================================================================
// s27 · Distortion Collapse: k -> n => J(c, mu) = 0 (2406f)
// ===========================================================================
const S27_AX = createAxes2D({
  x0: 1085,
  y0: 742,
  x1: 1790,
  y1: 252,
  xRange: [1, 24],
  yRange: [0, 108],
});

function s27DistortionCollapse(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPlot = on(b, 'plotTrap', 44);
  const tAdd = on(b, 'addOne', 52);
  const tPlace = on(b, 'placeTop', 52);
  const tFocus = on(b, 'focus', 52);
  const tPush = on(b, 'pushN', 88);
  const tOwn = on(b, 'ownCenter', 64);
  const tZero = on(b, 'zeroJ', 48);
  const tAlways = on(b, 'alwaysN', 48);

  // Smooth stage weights across k = 1 -> 2 -> 4 -> 8 -> 24 (zero hard-cut jumps!)
  const w1 = intro * off(b, 'addOne', 36);
  const w2 = tAdd * off(b, 'placeTop', 36);
  const w4 = tPlace * off(b, 'focus', 36);
  const w8 = tFocus * off(b, 'pushN', 44);
  const w24 = clamp(tPush * 0.45 + tOwn * 0.55);

  // Continuous k readout for synchronizing right J(k) curve with left centroids
  const kFloat = mix(
    1,
    mix(2, mix(4, mix(8, 24, clamp(tPush * 0.65 + tOwn * 0.35)), tFocus), tPlace),
    tAdd,
  );

  // --- Left Stage (x: 115..915, y: 155..755): n = 24 Points & Multiplying Centroids ---
  g.rect([120, 158, 795, 594], P.axis, 1.8, intro * 0.65, true, false);
  g.tex(`n = 24`, 160, 122, 28, 'formula', {color: P.lightCyan, a: intro * 0.94, align: 'left'});

  const stagePalette = [P.cyan, P.gold, P.green, P.coral, P.purple, P.lightCyan, P.orange, P.pink] as const;

  const paintStage = (kIdx: number, alpha: number) => {
    if (alpha <= 0.01) return;
    const sol = S27_SOLUTIONS[kIdx - 1];
    // Radial error spokes from points to assigned centroids (vanish when k = 24!)
    if (kIdx < 24) {
      for (let i = 0; i < S27_POINTS.length; i++) {
        const [px, py] = S27_POINTS[i];
        const [cx, cy] = sol.centroids[sol.assign[i]];
        const col = stagePalette[sol.assign[i] % stagePalette.length];
        g.line([px, py, cx, cy], col, 1.6, alpha * 0.55, false, false, true);
      }
    }
    // Glowing centroids
    sol.centroids.forEach(([cx, cy], j) => {
      const col = kIdx === 24 ? P.gold : stagePalette[j % stagePalette.length];
      const rad = kIdx === 24 ? 9.5 : 12.5;
      drawCross(g, cx, cy, rad, col, {st: kIdx === 24 ? 2.6 : 3.2, a: alpha, glow: 10});
      if (kIdx < 24) {
        drawRing(g, cx, cy, 16, col, {st: 2.0, a: alpha * 0.85, glow: 8});
      }
    });
  };

  paintStage(1, w1);
  paintStage(2, w2);
  paintStage(4, w4);
  paintStage(8, w8);
  paintStage(24, w24);

  // Underlying 24 data points always crisp & glowing
  for (const [px, py] of S27_POINTS) {
    drawGlowDot(g, px, py, 5.4, P.white, {a: intro * 0.92, glow: 5, coreRatio: 0});
  }

  // Bottom-left k -> n indicator
  if (tPush > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{k \\to n}`, 518, 796, 34, 'formula', {
      a: tPush * 0.96,
      glow: 10,
    });
  } else {
    safeText(g, 'Data Points', 518, 796, 24, 'anchor', {
      color: P.gloss,
      a: intro * (1 - tPush),
    });
  }

  // --- Right Stage: Monotonically Falling Curve J(k) Plunging to Exact J(24) = 0 ---
  const axA = Math.max(intro * 0.72, tPlot);
  drawAxes2D(g, S27_AX, {
    a: axA,
    xTicks: [1, 4, 8, 12, 16, 20, 24],
    yTicks: [0, 50, 100],
    xFmt: v => String(v),
    yFmt: v => String(v),
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{J(k)}`, S27_AX.x0 - 20, S27_AX.y1 - 42, 30, 'formula', {
    a: axA,
    align: 'left',
  });
  g.tex(`k`, S27_AX.x1 + 38, S27_AX.y0 + 2, 28, 'formula', {color: P.gloss, a: axA});

  // Piecewise exact J(k) polyline interpolated smoothly up to kFloat
  const kPts: Point[] = [];
  const kFloor = Math.min(24, Math.max(1, Math.floor(kFloat)));
  for (let k = 1; k <= kFloor; k++) {
    kPts.push([S27_AX.px(k), S27_AX.py(S27_SOLUTIONS[k - 1].distortion)]);
  }
  if (kFloor < 24) {
    const frac = kFloat - kFloor;
    const j0 = S27_SOLUTIONS[kFloor - 1].distortion;
    const j1 = S27_SOLUTIONS[kFloor].distortion;
    kPts.push([S27_AX.px(kFloat), S27_AX.py(mix(j0, j1, frac))]);
  }
  if (kPts.length >= 2) {
    g.path(kPts, P.cyan, 3.8, axA * 0.96, true, false, 12);
  }
  const tip = kPts[kPts.length - 1];
  drawGlowDot(g, tip[0], tip[1], 7.4, kFloat > 23.5 ? P.coral : P.gold, {a: axA, glow: 14});

  // Exact J(n) = 0 landing halo + single-call g.tex theorem
  if (tZero > 0.005) {
    const zx = S27_AX.px(24);
    const zy = S27_AX.py(0);
    drawRing(g, zx, zy, 14, P.coral, {st: 2.8, a: tZero, glow: 14});
    g.tex(`\\textcolor{${P.coral}}{J(n) = 0}`, zx - 16, zy - 44, 28, 'formula', {
      a: tZero,
      align: 'right',
      glow: 8,
    });
    g.tex(
      `\\textcolor{${P.gold}}{k = n} \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{J(c, \\mu) = 0}`,
      1450,
      148,
      40,
      'formula',
      {a: clamp(tZero * 2.0), write: tZero, glow: 12},
    );
  }

  if (tAlways > 0.05) {
    safeText(g, 'Zero Compression', 1450, 804, 24, 'anchor', {
      color: P.gloss,
      a: tAlways * 0.94,
    });
  }
}

// ===========================================================================
// s28 · Choosing k is a Modeling Choice: Domain Hypothesis Tree (2531f)
// ===========================================================================
function s28HypothesisTree(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tChoice = on(b, 'modelingChoice', 48);
  const tK2 = on(b, 'k2Hyp', 52);
  const tFocus = on(b, 'focus', 48);
  const tK5 = on(b, 'k5Hyp', 52);
  const tFive = on(b, 'fiveSources', 48);
  const tMulti = on(b, 'multiK', 56);
  const tAssump = on(b, 'assumptions', 56);

  // --- Left Root Hub: Domain Hypothesis / Modeling Choice ---
  const hubX = 290;
  const hubY = 445;
  const hubA = Math.max(intro * 0.85, tChoice);

  drawRing(g, hubX, hubY, 96, P.gold, {st: 3.0, a: hubA * 0.96, glow: 14, main: true});
  drawRing(g, hubX, hubY, 114, P.cyan, {st: 1.6, a: hubA * 0.52, glow: 6});
  safeText(g, 'Domain', hubX, hubY - 16, 28, 'anchor', {color: P.white, a: hubA, weight: 700});
  safeText(g, 'Hypothesis', hubX, hubY + 20, 28, 'anchor', {color: P.gold, a: hubA, weight: 700});

  if (tChoice > 0.01) {
    safeText(g, 'Modeling Choice', hubX, 272, 26, 'anchor', {
      color: P.lightCyan,
      a: tChoice * 0.96,
      weight: 700,
    });
  }

  // Three horizontal branch centers
  const ys = [205, 445, 685] as const;
  const branchCols = [P.cyan, P.gold, P.green] as const;
  const branchTs = [
    Math.max(intro * 0.25, tK2),
    Math.max(intro * 0.20, tK5),
    Math.max(intro * 0.16, tMulti),
  ];

  // Sweeping cubic Bezier trunks from hub to each instantiation
  ys.forEach((ty, idx) => {
    const bt = branchTs[idx];
    if (bt <= 0.01) return;
    g.bezier([hubX + 106, hubY], [510, hubY], [555, ty], [726, ty], branchCols[idx], {
      st: 3.2,
      a: bt * 0.92,
      t: bt,
      arrow: true,
      glow: 10,
      main: true,
    });
  });

  // --- Branch 1 (y = 205): k = 2 -> Event vs. None ---
  const a1 = Math.max(intro * 0.24, tK2);
  if (a1 > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{k = 2}`, 815, 205, 36, 'formula', {a: a1, glow: 8});
    const cloudA = Math.max(a1 * 0.7, tFocus);
    // Clean miniature two-cluster cloud + dashed dividing boundary
    for (const [x, y, c] of S28_K2_PTS) {
      drawGlowDot(g, x, y, 4.4, c === 0 ? P.coral : P.cyan, {a: cloudA * 0.92, glow: 6, main: true});
    }
    g.line([1192, 130, 1192, 280], P.white, 2.0, cloudA * 0.72, false, false, true);
    drawRotatedEllipsePath(g, 1080, 205, 76, 62, 0, P.coral, {st: 2.0, a: cloudA * 0.72, glow: 6});
    drawRotatedEllipsePath(g, 1305, 205, 76, 62, 0, P.cyan, {st: 2.0, a: cloudA * 0.72, glow: 6});
    safeText(g, 'Event vs. None', 1455, 205, 26, 'anchor', {
      color: P.lightCyan,
      a: cloudA * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // --- Branch 2 (y = 445): k = 5 -> 5 Physical Sources ---
  const a2 = Math.max(intro * 0.20, tK5);
  if (a2 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{k = 5}`, 815, 445, 36, 'formula', {a: a2, glow: 8});
    const cloudA = Math.max(a2 * 0.7, tFive);
    const cols5 = [P.cyan, P.gold, P.green, P.coral, P.purple] as const;
    for (const [x, y, c] of S28_K5_PTS) {
      drawGlowDot(g, x, y, 4.2, cols5[c % 5], {a: cloudA * 0.92, glow: 6, main: true});
    }
    const c5: readonly Point[] = [
      [1025, 412],
      [1115, 488],
      [1195, 405],
      [1280, 486],
      [1355, 415],
    ];
    c5.forEach(([cx, cy], i) => {
      drawRing(g, cx, cy, 34, cols5[i], {st: 1.8, a: cloudA * 0.68, glow: 6});
    });
    safeText(g, '5 Physical Sources', 1455, 445, 26, 'anchor', {
      color: P.gold,
      a: cloudA * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // --- Branch 3 (y = 685): Multi-k -> Exploratory Lens ---
  const a3 = Math.max(intro * 0.16, tMulti);
  if (a3 > 0.01) {
    safeText(g, 'Multi-k', 815, 685, 30, 'anchor', {color: P.green, a: a3, weight: 700});
    for (const [x, y, c] of S28_MULTI_PTS) {
      drawGlowDot(g, x, y, 4.2, c < 2 ? P.cyan : P.green, {a: a3 * 0.92, glow: 6, main: true});
    }
    // Nested macro + micro granularity rings
    drawRotatedEllipsePath(g, 1082, 686, 86, 74, 0, P.cyan, {st: 2.0, a: a3 * 0.65, dashed: true});
    drawRotatedEllipsePath(g, 1282, 686, 86, 74, 0, P.green, {st: 2.0, a: a3 * 0.65, dashed: true});
    const c4: readonly Point[] = [
      [1055, 652],
      [1110, 720],
      [1255, 652],
      [1310, 720],
    ];
    for (const [cx, cy] of c4) {
      drawRing(g, cx, cy, 30, P.gold, {st: 1.6, a: a3 * 0.68});
    }
    safeText(g, 'Exploratory Lens', 1455, 685, 26, 'anchor', {
      color: P.green,
      a: a3 * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // Closing unification highlight on assumptions cue
  if (tAssump > 0.01) {
    drawBracket(g, 1785, 165, 725, 'right', {
      color: P.gold,
      st: 2.6,
      a: tAssump * 0.88,
      hook: 16,
      glow: 10,
      main: true,
    });
    safeText(g, 'Explicit Assumptions', hubX, 616, 24, 'anchor', {
      color: P.gold,
      a: tAssump * 0.95,
      weight: 700,
    });
  }
}

// ===========================================================================
// s29 · Elbow Limits, Crescent Domain Shape, PCA Spectrum & Gaussian Shift (2772f)
// ===========================================================================
const S29_ELBOW_AX = createAxes2D({
  x0: 148,
  y0: 725,
  x1: 880,
  y1: 215,
  xRange: [1, 8],
  yRange: [0, 105],
});

const S29_DIFF_AX = createAxes2D({
  x0: 1085,
  y0: 725,
  x1: 1805,
  y1: 215,
  xRange: [0, 6],
  yRange: [0, 1.0],
});

function s29CrescentsAndPCA(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tElbow = on(b, 'elbowQ', 52);
  const tRaw = on(b, 'rawLimits', 48);
  const tAux = on(b, 'auxKnow', 52);
  const tCresc = on(b, 'crescents', 52);
  const tPca = on(b, 'pcaNext', 52);
  const tEig = on(b, 'eigenSpec', 54);
  const tProb = on(b, 'probModel', 64);

  // --- LEFT STAGE: Mutually exclusive Phase 1 (Ambiguous Elbow) -> Phase 2 (Spatial Crescents) ---
  const elbowOut = offAt(b, 1344, 48); // reaches exact 0 at 1392 (before auxKnow=1410)
  const elbowA = Math.max(intro * 0.85, tElbow) * elbowOut;

  if (elbowA > 0.008) {
    drawAxes2D(g, S29_ELBOW_AX, {
      a: elbowA,
      xTicks: [1, 2, 3, 4, 5, 6, 7, 8],
      yTicks: [0, 50, 100],
      xFmt: v => String(v),
      yFmt: v => String(v),
      gridAlpha: 0.14,
      main: true,
    });
    safeText(g, 'Ambiguous Elbow', 514, 152, 27, 'anchor', {
      color: P.gold,
      a: elbowA * 0.95,
      weight: 700,
    });
    g.tex(`J(k)`, S29_ELBOW_AX.x0 - 18, S29_ELBOW_AX.y1 - 28, 28, 'formula', {
      color: P.gold,
      a: elbowA,
      align: 'left',
    });
    // Smooth featureless decay curve with NO sharp elbow!
    drawCurve2D(g, S29_ELBOW_AX, k => 96 * Math.exp(-0.32 * (k - 1)) + 8, {
      color: P.gold,
      st: 3.6,
      a: elbowA * 0.95,
      t: clamp(intro * 0.4 + tElbow * 0.6),
      glow: 10,
      main: true,
    });
    // Ambiguous candidate markers at k=2, 3, 4, 5
    if (tRaw > 0.02) {
      for (const kc of [2, 3, 4, 5]) {
        const kx = S29_ELBOW_AX.px(kc);
        const ky = S29_ELBOW_AX.py(96 * Math.exp(-0.32 * (kc - 1)) + 8);
        drawRing(g, kx, ky, 12, P.coral, {st: 2.2, a: elbowA * tRaw * 0.82, glow: 8});
      }
      safeText(g, 'No Clear Kink', 610, 340, 24, 'anchor', {
        color: P.coral,
        a: elbowA * tRaw * 0.94,
        weight: 700,
      });
    }
  }

  // Phase 2 Left: Interlocking Spatial Crescents (Domain Shape / Auxiliary Knowledge)
  if (tAux > 0.008) {
    safeText(g, 'Auxiliary Knowledge', 505, 136, 28, 'anchor', {
      color: P.lightCyan,
      a: tAux * 0.96,
      weight: 700,
    });

    // Upper cyan crescent + lower gold crescent
    for (const [x, y] of S29_CRESCENT_A) {
      drawGlowDot(g, x, y, 5.4, P.cyan, {a: tAux * 0.94, glow: 7, main: true});
    }
    for (const [x, y] of S29_CRESCENT_B) {
      drawGlowDot(g, x, y, 5.4, P.gold, {a: tAux * 0.94, glow: 7, main: true});
    }

    // Naive straight k-means cut slicing straight through both crescents
    const badCutA = tAux * (1 - tCresc * 0.55);
    if (badCutA > 0.01) {
      g.line([505, 225, 505, 745], P.coral, 2.4, badCutA * 0.82, false, false, true, 8);
    }

    // Smooth curved crescent spines tracing the true domain geometry on crescents cue
    if (tCresc > 0.01) {
      const arcA: Point[] = [];
      const arcB: Point[] = [];
      for (let i = 0; i <= 40; i++) {
        const th = Math.PI * (0.06 + (0.88 * i) / 40);
        arcA.push([445 + Math.cos(th) * 175, 520 - Math.sin(th) * 175]);
        arcB.push([565 - Math.cos(th) * 175, 465 + Math.sin(th) * 175]);
      }
      g.path(arcA, P.cyan, 3.2, tCresc * 0.9, true, false, 10);
      g.path(arcB, P.gold, 3.2, tCresc * 0.9, true, false, 10);
      safeText(g, 'Domain Shape', 505, 788, 25, 'anchor', {
        color: P.cyan,
        a: tCresc * 0.95,
        weight: 700,
      });
    }
  }

  // --- RIGHT STAGE: Phase 1 (Flat Squared-Distance Metric) -> Phase 2 (PCA Eigenvalues) -> Phase 3 (Gaussian Bloom) ---
  const rightP1Out = offAt(b, 1890, 48); // reaches exact 0 at 1938 (before pcaNext=1956)
  const rightP1A = Math.max(intro * 0.65, tRaw) * rightP1Out;

  if (rightP1A > 0.008) {
    drawAxes2D(g, S29_DIFF_AX, {
      a: rightP1A,
      xTicks: [1, 2, 3, 4, 5],
      yTicks: [0.5, 1.0],
      xFmt: v => String(v),
      yFmt: v => v.toFixed(1),
      gridAlpha: 0.12,
      main: true,
    });
    safeText(g, 'Squared-Distance Only', 1445, 152, 26, 'anchor', {
      color: P.gloss,
      a: rightP1A * 0.92,
      weight: 700,
    });
    const flatDeltas = [0.46, 0.34, 0.25, 0.19, 0.14];
    flatDeltas.forEach((val, idx) => {
      const bx = S29_DIFF_AX.px(idx + 0.68);
      const bw = 64;
      const bh = S29_DIFF_AX.y0 - S29_DIFF_AX.py(val);
      g.gradRect([bx, S29_DIFF_AX.y0 - bh, bw, bh], P.axis, P.gloss, {
        dir: 'y',
        line: P.gloss,
        st: 1.2,
        a: rightP1A * 0.62,
        main: idx === 4,
      });
    });
    g.tex(`\\Delta J(k)`, S29_DIFF_AX.x0 - 14, S29_DIFF_AX.y1 - 28, 26, 'formula', {
      color: P.gloss,
      a: rightP1A,
      align: 'left',
    });
  }

  // Phase 2 Right: Glowing PCA Eigenvalue Spectrum (pcaNext -> eigenSpec, gently dims as Gaussian blooms)
  if (tPca > 0.008) {
    const pcaDim = 1 - tProb * 0.65;
    const pcaA = tPca * pcaDim;

    drawAxes2D(g, S29_DIFF_AX, {
      a: pcaA * 0.94,
      xTicks: [],
      yTicks: [0.25, 0.5],
      yFmt: v => `${Math.round(v * 100)}%`,
      gridAlpha: 0.12,
      main: true,
    });
    safeText(g, 'PCA Eigenvalues', 1445, 136, 28, 'anchor', {
      color: P.gold,
      a: pcaA * 0.96,
      weight: 700,
    });

    const barW = 74;
    S29_EIGENVALUES.forEach((ev, idx) => {
      const bx = S29_DIFF_AX.px(idx + 0.5) - barW * 0.5;
      const h = (S29_DIFF_AX.y0 - S29_DIFF_AX.py(ev)) * ease(clamp((tPca * 1.3 - idx * 0.08) / 0.7));
      const isTop = idx < 2;
      g.gradRect([bx, S29_DIFF_AX.y0 - h, barW, h], isTop ? P.orange : P.blue, isTop ? P.gold : P.cyan, {
        dir: 'y',
        line: isTop ? P.gold : P.lightCyan,
        st: 1.6,
        a: pcaA * 0.94,
        glow: isTop ? 12 : 6,
        main: idx === 0 || idx === 5,
      });
      g.tex(`\\lambda_{${idx + 1}}`, bx + barW * 0.5, S29_DIFF_AX.y0 + 30, 24, 'formula', {
        color: isTop ? P.gold : P.gloss,
        a: pcaA * 0.95,
      });
    });

    if (tEig > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\lambda_1} \\ge \\textcolor{${P.gold}}{\\lambda_2} \\ge \\cdots \\ge \\lambda_d`,
        1490,
        248,
        32,
        'formula',
        {a: clamp(tEig * 2.0) * pcaDim, write: tEig, glow: 8},
      );
    }
  }

  // Phase 3 Right: Smooth Translucent Gaussian Density Overlay blooming on probModel!
  if (tProb > 0.008) {
    const gCx1 = 1320;
    const gCy1 = 445;
    const gCx2 = 1585;
    const gCy2 = 505;
    const scales = [1.0, 0.72, 0.44] as const;
    for (const s of scales) {
      drawRotatedEllipse(g, gCx1, gCy1, 148 * s * tProb, 98 * s * tProb, -0.32, {
        fill: P.cyan,
        line: P.lightCyan,
        st: 1.8,
        a: tProb * 0.85,
        fillAlpha: 0.14,
        glow: 10,
        main: s === 1.0,
      });
      drawRotatedEllipse(g, gCx2, gCy2, 175 * s * tProb, 94 * s * tProb, 0.42, {
        fill: P.magenta,
        line: P.pink,
        st: 1.8,
        a: tProb * 0.85,
        fillAlpha: 0.14,
        glow: 10,
        main: s === 1.0,
      });
    }
    safeText(g, 'Probabilistic Model', 1445, 788, 26, 'anchor', {
      color: P.pink,
      a: tProb * 0.98,
      weight: 700,
    });
  }
}

// ===========================================================================
// s30 · Dramatic Metamorphosis: K-Means Hard Voronoi -> Gaussian Mixture Model (2762f)
// ===========================================================================
function s30KMeansToGMM(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tIso = on(b, 'isoSphere', 56);
  const tVor = on(b, 'voronoi', 52);
  const tHard = on(b, 'hardBinary', 48);
  const tFocus = on(b, 'focus', 48);
  const tEsc = on(b, 'escape', 84);
  const tLike = on(b, 'likelihood', 56);
  const tLift = on(b, 'liftGMM', 72);
  const tBayes = on(b, 'bayesRule', 48);

  // Master continuous geometric metamorphosis parameter m: 0 (rigid K-Means) -> 1 (anisotropic GMM)
  const morph = clamp(tEsc * 0.56 + tLift * 0.44);
  const [aKm, aGmm] = crossfade(morph);

  // --- 1. Deforming Geometric Envelopes: Identical Circles -> Nested Tilted Gaussian Ellipses ---
  const ringVis = Math.max(intro * 0.45, tIso);
  if (ringVis > 0.008) {
    // Component 1: morphs smoothly from isotropic circle (r=182) -> compact tilted Gaussian
    const c1Rx = mix(182, S30_COMP1.rx, morph);
    const c1Ry = mix(182, S30_COMP1.ry, morph);
    const c1Ang = mix(0, S30_COMP1.angle, morph);

    // Component 2: morphs smoothly from identical circle (r=182) -> elongated diagonal Gaussian
    const c2Rx = mix(182, S30_COMP2.rx, morph);
    const c2Ry = mix(182, S30_COMP2.ry, morph);
    const c2Ang = mix(0, S30_COMP2.angle, morph);

    // Outer translucent multi-sigma Gaussian shells bloom smoothly as morph increases
    const shellMults = [1.54, 1.14, 0.74] as const;
    const shellAlphas = [0.09, 0.14, 0.21] as const;
    if (aGmm > 0.01) {
      shellMults.forEach((mult, idx) => {
        drawRotatedEllipse(g, S30_COMP1.cx, S30_COMP1.cy, c1Rx * mult, c1Ry * mult, c1Ang, {
          fill: P.cyan,
          fill2: P.blue,
          line: P.lightCyan,
          st: idx === 1 ? 2.2 : 1.3,
          a: aGmm * 0.92,
          fillAlpha: shellAlphas[idx],
          glow: idx === 1 ? 10 : 4,
          main: idx === 0,
        });
        drawRotatedEllipse(g, S30_COMP2.cx, S30_COMP2.cy, c2Rx * mult, c2Ry * mult, c2Ang, {
          fill: P.coral,
          fill2: P.magenta,
          line: P.pink,
          st: idx === 1 ? 2.2 : 1.3,
          a: aGmm * 0.92,
          fillAlpha: shellAlphas[idx],
          glow: idx === 1 ? 10 : 4,
          main: idx === 0,
        });
      });
    }

    // Rigid isotropic circular boundaries during K-Means phase (fade smoothly to 0 as GMM blooms)
    if (aKm > 0.01) {
      drawRotatedEllipsePath(g, S30_MU1[0], S30_MU1[1], c1Rx, c1Ry, c1Ang, P.cyan, {
        st: 3.0,
        a: ringVis * aKm * 0.9,
        dashed: true,
        glow: 10,
        main: true,
      });
      drawRotatedEllipsePath(g, S30_MU2[0], S30_MU2[1], c2Rx, c2Ry, c2Ang, P.coral, {
        st: 3.0,
        a: ringVis * aKm * 0.9,
        dashed: true,
        glow: 10,
        main: true,
      });
    }
  }

  // --- 2. Rigid Perpendicular Voronoi Wall (dissolves cleanly into soft overlap) ---
  // Exact perpendicular bisector between S30_MU1=(685,420) and S30_MU2=(1145,470):
  // Midpoint M = (915, 445), direction (dx=460, dy=50) -> perpendicular normal (-50, 460)
  const vorA = Math.max(intro * 0.3, tVor) * aKm;
  if (vorA > 0.008) {
    const mx = 915;
    const my = 445;
    const ux = -50 / Math.hypot(50, 460);
    const uy = 460 / Math.hypot(50, 460);
    g.line(
      [mx - ux * 265, my - uy * 265, mx + ux * 265, my + uy * 265],
      P.white,
      3.4,
      vorA * 0.95,
      false,
      true,
      false,
      12,
    );
  }

  // --- 3. Data Points: Hard Binary Colors -> Soft Posterior Blended Halos ---
  for (const pt of S30_POINTS) {
    const hardCol = pt.hardCluster === 0 ? P.cyan : P.coral;
    if (aKm > 0.02) {
      drawGlowDot(g, pt.x, pt.y, 5.2, hardCol, {a: intro * aKm * 0.92, glow: 6, main: true});
    }
    if (aGmm > 0.02) {
      // Soft dual-layer posterior coloring: points in overlap zone visibly blend cyan & coral!
      const p1 = pt.softP1;
      const p2 = 1 - p1;
      if (p1 > 0.04) {
        drawGlowDot(g, pt.x, pt.y, 5.4, P.cyan, {
          a: intro * aGmm * p1 * 0.96,
          glow: 8 * p1,
          coreRatio: 0.25,
        });
      }
      if (p2 > 0.04) {
        drawGlowDot(g, pt.x, pt.y, 5.4, P.coral, {
          a: intro * aGmm * p2 * 0.96,
          glow: 8 * p2,
          coreRatio: 0.25,
        });
      }
    }
  }

  // --- 4. Cluster Means mu_1, mu_2 ---
  drawCross(g, S30_MU1[0], S30_MU1[1], 12, P.white, {st: 3.2, a: intro, glow: 12});
  drawCross(g, S30_MU2[0], S30_MU2[1], 12, P.white, {st: 3.2, a: intro, glow: 12});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, S30_MU1[0] - 28, S30_MU1[1] - 34, 28, 'formula', {
    a: intro * 0.95,
  });
  g.tex(`\\textcolor{${P.coral}}{\\mu_2}`, S30_MU2[0] + 32, S30_MU2[1] - 34, 28, 'formula', {
    a: intro * 0.95,
  });

  // --- 5. Ambiguous Boundary Point Probe: Hard 100%/0% -> Soft Posterior via phaseSwap! ---
  const probeA = Math.max(tHard * 0.6, tFocus);
  if (probeA > 0.008) {
    const [px, py] = S30_PROBE_PT;
    drawRing(g, px, py, 16, P.gold, {st: 2.8, a: probeA, glow: 14});
    drawGlowDot(g, px, py, 6.2, P.gold, {a: probeA, glow: 12});
    g.line([px, py + 22, px, 742], P.gold, 2.0, probeA * 0.84, false, false, true, 6);

    const [hardLblA, softLblA] = phaseSwap(tEsc);
    if (hardLblA > 0.01) {
      g.tex(
        `\\textcolor{${P.cyan}}{100\\%} \\;/\\; \\textcolor{${P.axis}}{0\\%}`,
        px,
        782,
        34,
        'formula',
        {a: probeA * hardLblA, glow: 8},
      );
    }
    if (softLblA > 0.01) {
      const p2 = 100 - S30_PROBE_P1;
      g.tex(
        `\\textcolor{${P.cyan}}{${S30_PROBE_P1}\\%} \\;/\\; \\textcolor{${P.coral}}{${p2}\\%}`,
        px,
        782,
        34,
        'formula',
        {a: probeA * softLblA, glow: 10},
      );
    }
  }

  // --- 6. Top Density Equation & Sparse Model Anchors ---
  // Left/Right opposing anchors smoothly hand off focus from k-Means -> Gaussian Mixture
  safeText(g, 'k-Means', 210, 108, 30, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.96, 0.32, morph),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Gaussian Mixture', 1710, 108, 30, 'anchor', {
    color: P.gold,
    a: Math.max(tLike * 0.45, tLift * 0.98),
    align: 'right',
    weight: 700,
  });

  if (tLift > 0.005) {
    g.tex(
      `p(x) = \\sum_{j=1}^{k} \\textcolor{${P.gold}}{\\phi_j} \\, \\mathcal{N}\\!\\left(x \\;\\middle|\\; \\textcolor{${P.cyan}}{\\mu_j}, \\textcolor{${P.coral}}{\\Sigma_j}\\right)`,
      960,
      118,
      36,
      'formula',
      {a: clamp(tLift * 2.0), write: tLift, glow: 12},
    );
  }

  if (tBayes > 0.01) {
    safeText(g, "Bayes' Rule", 960, 822, 24, 'anchor', {
      color: P.gold,
      a: tBayes * 0.95,
      weight: 700,
    });
  }
}

// ===========================================================================
// Act 3 Scene Table Export
// ===========================================================================
const scenes: Record<string, Draw> = {
  s21: s21SlowTail,
  s22: s22CottonPaperPlate,
  s23: s23HighDimensions,
  s24: s24UniformNoise,
  s25: s25ScientificDomains,
  s26: s26QuestionChoosingK,
  s27: s27DistortionCollapse,
  s28: s28HypothesisTree,
  s29: s29CrescentsAndPCA,
  s30: s30KMeansToGMM,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
