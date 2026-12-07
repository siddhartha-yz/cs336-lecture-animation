// Stanford CS229 L02 · Act 2 (Least-Squares Cost, 3D Quadratic Bowl & Gradient Descent)
// 10 Refined 3B1B Cinema v3 scenes (l02_11..l02_20) — 100% VISUAL_CONSTITUTION_v3 compliant.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ALPHA_RULER_GRID,
  CVX_TRAJS,
  NC_TRAJ_LEFT,
  NC_TRAJ_RIGHT,
  PORTLAND_ACT2,
  PORTLAND_BG,
  TRAJ_DIVERGE,
  TRAJ_GOOD,
  TRAJ_SMALL,
  bowlGrad,
  bowlHeight,
  computeBowlGDSteps,
  convexBowlHeight,
  nonConvexHeight,
  olsPredict,
  uvToTheta,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Vector Helper Primitives (100% PALETTE compliant, zero glass)
// ---------------------------------------------------------------------------

/** Crisp vector checkmark `✓` drawn as a smooth 3-point polyline. */
function drawCheck(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 3.6, a = 1, glow = 8, main = false}: {st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0 || r <= 0.4) return;
  g.path(
    [
      [x - r * 0.85, y + r * 0.05],
      [x - r * 0.22, y + r * 0.72],
      [x + r * 0.95, y - r * 0.68],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
}

/** Elastic zig-zag vertical spring connecting (x, yA) to (x, yB) with smooth tension stretch. */
function drawVerticalSpring(
  g: Stage,
  x: number,
  yA: number,
  yB: number,
  color: string,
  {
    coils = 6,
    amp = 7.5,
    st = 2.0,
    a = 1,
    glow = 6,
    main = false,
  }: {coils?: number; amp?: number; st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0) return;
  const dy = yB - yA;
  const len = Math.abs(dy);
  if (len < 12) {
    g.line([x, yA, x, yB], color, st, a, false, main, false, glow);
    return;
  }
  const lead = Math.min(8, len * 0.16);
  const sgn = dy >= 0 ? 1 : -1;
  const startY = yA + sgn * lead;
  const endY = yB - sgn * lead;
  const effAmp = Math.min(amp, len * 0.16);
  const pts: Point[] = [
    [x, yA],
    [x, startY],
  ];
  const nVerts = coils * 2;
  for (let i = 1; i < nVerts; i++) {
    const f = i / nVerts;
    const side = i % 2 === 1 ? 1 : -1;
    pts.push([x + side * effAmp, mix(startY, endY, f)]);
  }
  pts.push([x, endY], [x, yB]);
  g.path(pts, color, st, a, main, false, glow);
}

/** Sample a continuous floating-point point & partial trail along a discrete 3D polyline. */
function sampleTrail3D(pts: readonly Vec3[], progress: number): {trail: Vec3[]; head: Vec3} {
  const n = pts.length - 1;
  const u = clamp(progress) * n;
  const idx = Math.min(n - 1, Math.floor(u));
  const frac = u - idx;
  const p0 = pts[idx];
  const p1 = pts[idx + 1];
  const head: Vec3 = [
    mix(p0[0], p1[0], frac),
    mix(p0[1], p1[1], frac),
    mix(p0[2], p1[2], frac),
  ];
  const trail: Vec3[] = [];
  for (let i = 0; i <= idx; i++) trail.push(pts[i]);
  trail.push(head);
  return {trail, head};
}

/** Draw centered mathematical axes with Y-axis passing through x = 0 (ideal for J(theta) = theta^2). */
function drawCenteredParabolaAxes(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    xTicks = [-2, -1, 1, 2],
    yTicks = [1, 2, 3, 4],
    showZero = true,
    gridAlpha = 0.12,
    main = true,
  }: {
    a?: number;
    xTicks?: readonly number[];
    yTicks?: readonly number[];
    showZero?: boolean;
    gridAlpha?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const xZero = ax.px(0);
  // Subtle grid
  if (gridAlpha > 0) {
    for (const xt of xTicks) {
      const sx = ax.px(xt);
      g.line([sx, ax.y0, sx, ax.y1], P.axis, 1, a * gridAlpha, false, false);
    }
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      g.line([ax.x0, sy, ax.x1, sy], P.axis, 1, a * gridAlpha, false, false);
    }
  }
  // Horizontal theta axis
  g.line([ax.x0 - 16, ax.y0, ax.x1 + 24, ax.y0], P.gloss, 2.4, a, true, main);
  // Centered vertical J(theta) axis at theta = 0
  g.line([xZero, ax.y0 + 10, xZero, ax.y1 - 20], P.gloss, 2.4, a, true, main);

  for (const xt of xTicks) {
    const sx = ax.px(xt);
    g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.8, a * 0.85);
    g.text(String(xt), sx, ax.y0 + 27, 21, 'number', {color: P.gloss, a: a * 0.9});
  }
  if (showZero) {
    g.text('0', xZero, ax.y0 + 27, 21, 'number', {color: P.green, a: a * 0.92});
  }
  for (const yt of yTicks) {
    const sy = ax.py(yt);
    g.line([xZero - 5, sy, xZero + 5, sy], P.gloss, 1.8, a * 0.8);
    g.text(String(yt), xZero - 16, sy, 20, 'number', {color: P.gloss, a: a * 0.72, align: 'right'});
  }
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, ax.x1 + 42, ax.y0, 30, 'formula', {a, align: 'left'});
  g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, xZero, ax.y1 - 44, 28, 'formula', {a});
}

/** Draw an elliptical iso-cost contour ring on the z = zLevel plane in 3D. */
function drawIsoRing3D(
  g: Stage,
  cam: Cam3D,
  rx: number,
  ry: number,
  zLevel: number,
  color: string,
  {st = 1.4, a = 0.45, dashed = true, segs = 44}: {st?: number; a?: number; dashed?: boolean; segs?: number} = {},
): void {
  if (a <= 0) return;
  const pts: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([Math.cos(th) * rx, Math.sin(th) * ry, zLevel]);
  }
  drawCurve3D(g, cam, pts, color, {st, a, dashed});
}

// ===========================================================================
// s01 · l02_11_residual_squares (1669f)
// Left: Portland scatter + vertical coral residuals unfolding into glowing squares.
// Right: Single-call color-coded LaTeX equations + quadratic penalty showcase + sum accumulator.
// ===========================================================================
const RESID_AX = createAxes2D({
  x0: 108,
  y0: 742,
  x1: 1038,
  y1: 162,
  xRange: [800, 3400],
  yRange: [120, 620],
});

function residualSquares(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.55);
  const tOls = on(b, 'ols', 42);
  const tPred = on(b, 'pred', 42);
  const tTruth = on(b, 'truth', 38);
  const tResid = on(b, 'resid', 42);
  const wResid = on(b, 'resid', 48);
  const tCancel = on(b, 'focus', 44);
  const tSq = on(b, 'square', 66);
  const wSq = on(b, 'square', 48);
  const tPen = on(b, 'penalty', 48);
  const tSum = on(b, 'sum', 54);
  const wSum = on(b, 'sum', 48);

  // Slightly suboptimal line so residuals and their squares are vivid and dramatic
  const lineT0 = 42;
  const lineT1 = 0.146;
  const hLine = (x: number) => lineT0 + lineT1 * x;

  drawAxes2D(g, RESID_AX, {
    a: intro,
    xTicks: [1000, 1500, 2000, 2500, 3000],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.12,
    main: true,
  });

  g.tex(`\\textcolor{${P.cyan}}{x}`, RESID_AX.x1 + 36, RESID_AX.y0, 28, 'formula', {a: intro * 0.9, align: 'left'});
  safeText(g, '房屋面积 · ft²', (RESID_AX.x0 + RESID_AX.x1) * 0.5, RESID_AX.y0 + 58, 21, 'gloss', {
    color: P.gloss,
    a: intro * 0.82,
  });
  g.tex(`\\textcolor{${P.green}}{y}`, RESID_AX.x0, RESID_AX.y1 - 40, 28, 'formula', {a: intro * 0.9});

  // Subtle background cloud of remaining authentic Portland houses
  for (const [area, price] of PORTLAND_BG) {
    const sx = RESID_AX.px(area);
    const sy = RESID_AX.py(price);
    g.dot(sx, sy, 3.0, P.blue, intro * 0.22);
  }

  // Hypothesis line h_theta(x)
  drawCurve2D(g, RESID_AX, hLine, {
    color: P.green,
    st: 3.4,
    a: intro * mix(0.45, 0.96, tOls),
    t: ease((b.frame + 12) / 52),
    glow: 10,
    xMin: 860,
    xMax: 3340,
    main: true,
  });
  if (tPred > 0.01) {
    g.tex(`\\textcolor{${P.green}}{h_\\theta(x)}`, RESID_AX.px(1160), RESID_AX.py(hLine(1160)) - 38, 27, 'formula', {
      a: tPred * 0.95,
      align: 'center',
      glow: 6,
    });
  }

  // Spotlight house index 7: (1458, 465) -> huge positive residual, index 11: (2637, 300) -> huge negative residual
  const spotIdx = 7;
  const negIdx = 11;

  // Draw residual squares (unfolding smoothly horizontally from each vertical residual line at `square@966`)
  PORTLAND_ACT2.forEach(([area, price], idx) => {
    const sx = RESID_AX.px(area);
    const syTrue = RESID_AX.py(price);
    const syPred = RESID_AX.py(hLine(area));
    const dyPx = syPred - syTrue; // >0 means house above line
    const sidePx = Math.abs(dyPx);

    const isSpot = idx === spotIdx;
    const isNeg = idx === negIdx;
    const lineAppear = isSpot ? tResid : ease((tResid - 0.15 - (idx / PORTLAND_ACT2.length) * 0.35) / 0.4);

    // Unfolding coral square of exact side = |residual|
    if (tSq > 0.01 && sidePx > 3) {
      const sqDelay = (idx / PORTLAND_ACT2.length) * 0.35;
      const uSq = ease((tSq - sqDelay) / 0.65);
      if (uSq > 0.005) {
        const wSqPx = sidePx * uSq;
        // Expand leftward for right-edge points so squares never overflow right edge of plot
        const dir = sx + sidePx > RESID_AX.x1 - 8 ? -1 : 1;
        const rx = dir > 0 ? sx : sx - wSqPx;
        const ry = Math.min(syTrue, syPred);
        const penBoost = isSpot || isNeg ? mix(1, 1.45, tPen) : mix(1, 0.72, tPen);
        const sqAlpha = uSq * (isSpot || isNeg ? 0.34 : 0.20) * clamp(penBoost);
        g.poly(
          [
            [rx, ry],
            [rx + wSqPx, ry],
            [rx + wSqPx, ry + sidePx],
            [rx, ry + sidePx],
          ],
          {
            fill: isSpot || isNeg ? P.coral : P.orange,
            fill2: P.coral,
            line: isSpot || isNeg ? P.coral : P.orange,
            st: isSpot || isNeg ? mix(1.6, 2.6, tPen) : 1.2,
            a: uSq * mix(0.75, 0.95, isSpot || isNeg ? tPen : 0),
            fillAlpha: sqAlpha,
            glow: isSpot || isNeg ? 10 * tPen : 0,
            main: true,
          },
        );
      }
    }

    // Crisp vertical residual segment
    if (lineAppear > 0.005) {
      const segGlow = isSpot || (isNeg && tCancel > 0.1) ? 10 : 4;
      g.line([sx, syTrue, sx, syPred], P.coral, isSpot || isNeg ? 3.2 : 2.1, lineAppear * 0.92, false, false, false, segGlow);
      // Small prediction dot on line
      g.dot(sx, syPred, isSpot ? 5.2 : 3.2, P.green, lineAppear * 0.9, false, isSpot ? 8 : 0);
    }

    // True house data point
    const ptAppear = ease((intro - (idx / PORTLAND_ACT2.length) * 0.3) / 0.7);
    drawGlowDot(g, sx, syTrue, isSpot ? 6.4 : 4.8, P.cyan, {
      a: ptAppear * 0.95,
      glow: isSpot ? 12 : 6,
      main: isSpot,
    });
  });

  // Spotlight callout labels on house (1458, 465) when pred & truth are introduced (fade cleanly when squares open)
  const spotFade = 1 - ease((tSq - 0.1) / 0.5);
  if (tPred > 0.01 && spotFade > 0.01) {
    const [sArea, sPrice] = PORTLAND_ACT2[spotIdx];
    const sx = RESID_AX.px(sArea);
    const syT = RESID_AX.py(sPrice);
    const syP = RESID_AX.py(hLine(sArea));
    drawRing(g, sx, syT, 12, P.cyan, {st: 2.2, a: tTruth * spotFade * 0.9, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{y^{(i)}}`, sx - 24, syT - 6, 25, 'formula', {
      a: tTruth * spotFade,
      align: 'right',
    });
    drawRing(g, sx, syP, 11, P.green, {st: 2.2, a: tPred * spotFade * 0.9, glow: 8});
    g.tex(`\\textcolor{${P.green}}{h_\\theta(x^{(i)})}`, sx - 24, syP + 20, 24, 'formula', {
      a: tPred * spotFade,
      align: 'right',
    });
  }

  // Brief +/- sign cancellation badges on opposite-side outliers at `focus@750` (fades before squares)
  const cancelWin = tCancel * (1 - tSq);
  if (cancelWin > 0.01) {
    const [a1, p1] = PORTLAND_ACT2[spotIdx];
    const [a2, p2] = PORTLAND_ACT2[negIdx];
    g.tex(`\\textcolor{${P.coral}}{-}`, RESID_AX.px(a1) + 24, (RESID_AX.py(p1) + RESID_AX.py(hLine(a1))) * 0.5, 30, 'formula', {
      a: cancelWin * 0.95,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.orange}}{+}`, RESID_AX.px(a2) + 24, (RESID_AX.py(p2) + RESID_AX.py(hLine(a2))) * 0.5, 30, 'formula', {
      a: cancelWin * 0.95,
      glow: 8,
    });
  }

  // Luminous coral aggregation streams flowing from left scatter into right sum equation at `sum@1452`
  if (tSum > 0.01) {
    const srcIndices = [7, 0, 11];
    srcIndices.forEach((sIdx, k) => {
      const [ar, pr] = PORTLAND_ACT2[sIdx];
      const sx = RESID_AX.px(ar);
      const sy = (RESID_AX.py(pr) + RESID_AX.py(hLine(ar))) * 0.5;
      g.bezier(
        [sx + 20, sy],
        [1035, sy],
        [1080, 625 + (k - 1) * 18],
        [1135, 625 + (k - 1) * 14],
        P.coral,
        {st: 2.2, a: tSum * 0.52, t: tSum, arrow: k === 1, glow: 8},
      );
    });
  }

  // --- Right Floating Mathematical Stage (rx = 1465, pure velvet black, zero cards!) ---
  const rx = 1465;
  // Phase swap between residual formula (Phase A) and squared error formula (Phase B) at `square@966`
  const [resOutA, sqInA] = phaseSwap(tSq);

  if (wResid > 0.005 && resOutA > 0.005) {
    bilingualAnchor(g, 'Vertical Residual', '竖直残差', rx, 198, tResid * resOutA * 0.92, {
      size: 24,
      enColor: P.coral,
      zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.cyan}}{y^{(i)}}`, rx, 286, 44, 'formula', {
      a: clamp(wResid * 1.5) * resOutA,
      write: wResid,
      glow: 8,
    });
    if (cancelWin > 0.01) {
      safeText(g, '直接相加：正负误差彼此抵消', rx, 376, 24, 'gloss', {
        color: P.orange,
        a: cancelWin * 0.92,
      });
      // Minimalist opposing vectors cancelling to 0
      const cy = 448;
      g.line([rx - 150, cy, rx - 22, cy], P.orange, 3.2, cancelWin * 0.9, true, false, false, 8);
      g.line([rx + 150, cy, rx + 22, cy], P.coral, 3.2, cancelWin * 0.9, true, false, false, 8);
      g.tex(`\\approx 0`, rx, cy + 44, 28, 'formula', {color: P.gloss, a: cancelWin * 0.9});
    }
  }

  if (sqInA > 0.005) {
    bilingualAnchor(g, 'Squared Error', '误差平方', rx, 178, sqInA * 0.94, {
      size: 24,
      enColor: P.coral,
      zhColor: P.gloss,
    });
    g.tex(`\\left(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.cyan}}{y^{(i)}}\\right)^2`, rx, 268, 42, 'formula', {
      a: clamp(wSq * 1.5) * sqInA,
      write: wSq,
      glow: 10,
    });

    // Geometric 1x vs 2x -> 4x penalty square visual (pure geometry, ZERO glass cards!)
    if (tPen > 0.01) {
      const sqBaseY = 468;
      const smallS = 54;
      const bigS = 108;
      // 1x square
      g.gradRect([rx - 195, sqBaseY - smallS, smallS, smallS], P.orange, P.coral, {
        dir: 'y',
        line: P.orange,
        st: 2.0,
        a: tPen * 0.55,
        main: false,
      });
      safeText(g, '1× 偏差 → 1×', rx - 195 + smallS * 0.5, sqBaseY + 28, 20, 'number', {
        color: P.gloss,
        a: tPen * 0.88,
      });
      // Arrow
      g.line([rx - 108, sqBaseY - 40, rx - 30, sqBaseY - 40], P.gold, 2.4, tPen * 0.85, true);
      // 2x -> 4x square
      g.gradRect([rx + 12, sqBaseY - bigS, bigS, bigS], P.coral, P.magenta, {
        dir: 'y',
        line: P.coral,
        st: 2.4,
        a: tPen * 0.68,
        glow: 10,
        main: true,
      });
      // Crisp 2x2 interior subdivision lines proving 4x area!
      g.line([rx + 12 + bigS * 0.5, sqBaseY - bigS, rx + 12 + bigS * 0.5, sqBaseY], P.white, 1.2, tPen * 0.5, false, false, true);
      g.line([rx + 12, sqBaseY - bigS * 0.5, rx + 12 + bigS, sqBaseY - bigS * 0.5], P.white, 1.2, tPen * 0.5, false, false, true);
      safeText(g, '2× 偏差 → 4× 重罚', rx + 12 + bigS * 0.5, sqBaseY + 28, 21, 'number', {
        color: P.coral,
        a: tPen * 0.96,
      });
    }
  }

  // Total Sum of Squared Errors at `sum@1452`
  if (wSum > 0.005) {
    g.tex(`\\sum_{i=1}^{m} \\left(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.cyan}}{y^{(i)}}\\right)^2`, rx, 628, 40, 'formula', {
      a: clamp(wSum * 1.5),
      write: wSum,
      glow: 12,
    });
    bilingualAnchor(g, 'Ordinary Least Squares', '最小二乘 · 总平方误差', rx, 718, tSum * 0.94, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s02 · l02_12_half_factor_cost_function (1734f)
// Top hero J(theta) = 1/2 sum(...). Bottom-left: f(theta) vs 1/2 f(theta) sharing theta*.
// Bottom-right: Phase 1 derivative 1/2 * 2 cancellation -> Phase 2 faint Gaussian bell foreshadowing.
// ===========================================================================
const HALF_AX = createAxes2D({
  x0: 155,
  y0: 760,
  x1: 915,
  y1: 350,
  xRange: [-2.2, 3.0],
  yRange: [0, 6.8],
});

const GAUSS_AX = createAxes2D({
  x0: 1090,
  y0: 690,
  x1: 1790,
  y1: 390,
  xRange: [-3.2, 3.2],
  yRange: [0, 1.15],
});

function halfFactorCostFunction(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const tHalf = on(b, 'half', 36);
  const wDefJ = on(b, 'defJ', 48);
  const tDefJ = on(b, 'defJ', 40);
  const tSame = on(b, 'focus', 66);
  const tDeriv = on(b, 'deriv', 48);
  const wDeriv = on(b, 'deriv', 48);
  const tCancel2 = on(b, 'cancel2', 42);
  const tGauss = on(b, 'gauss', 56);
  const wGauss = on(b, 'gauss', 48);

  // Top centered hero Cost Function formula (unified single-call g.tex!)
  if (tHalf > 0.01) {
    bilingualAnchor(g, 'Cost Function', '代价函数', 960, 86, tHalf * 0.92, {
      size: 25,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
  if (wDefJ > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{J(\\theta)} = \\textcolor{${P.gold}}{\\frac{1}{2}} \\sum_{i=1}^{m} \\left(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.cyan}}{y^{(i)}}\\right)^2`, 960, 192, 50, 'formula', {
      a: clamp(wDefJ * 1.5),
      write: wDefJ,
      glow: 12,
    });
  }

  // --- Bottom-Left: Dual Parabola Compression (f(theta) -> 1/2 f(theta), same theta*) ---
  const plotA = intro * mix(0.45, 1, tDefJ);
  drawAxes2D(g, HALF_AX, {
    a: plotA,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [2, 4, 6],
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, HALF_AX.x1 + 32, HALF_AX.y0, 26, 'formula', {a: plotA, align: 'left'});

  const thStar = 0.65;
  const fFull = (x: number) => 1.05 * (x - thStar) * (x - thStar) + 1.2;
  const fComp = (x: number) => mix(1, 0.5, tSame) * fFull(x);

  // Original parabola f(theta)
  drawCurve2D(g, HALF_AX, fFull, {
    color: P.cyan,
    st: 3.2,
    a: plotA * mix(0.95, 0.55, tSame),
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{f(\\theta)}`, HALF_AX.px(2.55), HALF_AX.py(fFull(2.55)) - 22, 26, 'formula', {
    a: plotA * mix(0.95, 0.65, tSame),
    align: 'right',
  });

  // Compressed parabola 1/2 f(theta) peeling smoothly downward from f(theta) at `focus@777`
  if (tSame > 0.01) {
    drawCurve2D(g, HALF_AX, fComp, {
      color: P.gold,
      st: 3.8,
      a: tSame * 0.98,
      glow: 12,
      main: true,
    });
    // Vertical halving compression arrows at two flanking x values
    for (const axX of [-0.95, 2.15]) {
      const sx = HALF_AX.px(axX);
      const yTop = HALF_AX.py(fFull(axX)) + 8;
      const yBot = HALF_AX.py(fComp(axX)) - 8;
      if (yBot - yTop > 18) {
        g.line([sx, yTop, sx, yBot], P.gold, 2.0, tSame * 0.72, true, false, true);
      }
    }
    g.tex(`\\textcolor{${P.gold}}{\\frac{1}{2}\\,f(\\theta)}`, HALF_AX.px(2.68), HALF_AX.py(0.5 * fFull(2.68)) + 52, 26, 'formula', {
      a: ease((tSame - 0.25) / 0.75),
      align: 'center',
      glow: 8,
    });
  }

  // Rock-solid invariant minimizer vertical line at theta*
  const sxStar = HALF_AX.px(thStar);
  const syFullMin = HALF_AX.py(fFull(thStar));
  const syHalfMin = HALF_AX.py(fComp(thStar));
  const minLineA = plotA * mix(0.35, 1, tSame);
  g.line([sxStar, HALF_AX.y0, sxStar, syFullMin - 18], P.green, 2.4, minLineA * 0.85, false, false, true, 8);
  drawGlowDot(g, sxStar, syFullMin, 6.2, P.cyan, {a: plotA * mix(0.9, 0.6, tSame), glow: 8});
  if (tSame > 0.02) {
    drawGlowDot(g, sxStar, syHalfMin, 7.2, P.green, {a: tSame, glow: 14, main: true});
    drawRing(g, sxStar, syHalfMin, mix(20, 13, tSame), P.green, {st: 2.2, a: tSame * 0.85, glow: 8});
  }
  g.tex(`\\textcolor{${P.green}}{\\theta^*}`, sxStar, HALF_AX.y0 + 46, 26, 'formula', {a: minLineA, glow: 8});
  if (tSame > 0.15) {
    bilingualAnchor(g, 'Same Minimizer', '极小点纹丝不动', (HALF_AX.x0 + HALF_AX.x1) * 0.5, 846, ease((tSame - 0.15) / 0.6), {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }

  // --- Bottom-Right: Phase 1 Derivative Cancellation -> Phase 2 Gaussian Bell Foreshadowing ---
  const rx = 1440;
  const [derivOutA, gaussInA] = phaseSwap(tGauss);

  if (tDeriv > 0.005 && derivOutA > 0.005) {
    const da = derivOutA;
    bilingualAnchor(g, 'Half Factor · Clean Derivative', '求导干净相消', rx, 378, tDeriv * da * 0.94, {
      size: 24,
      enColor: P.gold,
      zhColor: P.gloss,
    });
    g.tex(`\\frac{d}{d\\theta}\\!\\left[\\,\\textcolor{${P.gold}}{\\frac{1}{2}}\\, u^2\\,\\right]`, rx, 476, 40, 'formula', {
      a: clamp(wDeriv * 1.5) * da,
      write: wDeriv,
      glow: 8,
    });
    if (tCancel2 > 0.01) {
      const ca = tCancel2 * da;
      g.line([rx, 534, rx, 578], P.gloss, 2.2, ca * 0.8, true);
      g.tex(`= \\textcolor{${P.gold}}{\\frac{1}{2}} \\cdot \\textcolor{${P.coral}}{2}\\, u\\, \\frac{du}{d\\theta} \\;=\\; \\textcolor{${P.green}}{u\\, \\frac{du}{d\\theta}}`, rx, 646, 38, 'formula', {
        a: ca,
        glow: 10,
      });
      // Crisp animated diagonal cancel ticks over 1/2 and 2
      const slashA = ease((tCancel2 - 0.35) / 0.55) * da;
      if (slashA > 0.01) {
        g.line([rx - 144, 672, rx - 114, 618], P.coral, 2.8, slashA * 0.92, false, true, false, 8);
        g.line([rx - 90, 668, rx - 62, 622], P.coral, 2.8, slashA * 0.92, false, true, false, 8);
        safeText(g, '指数 2 与 1/2 恰好相消', rx, 738, 22, 'gloss', {color: P.gold, a: slashA * 0.92});
      }
    }
  }

  // Phase 2: Ethereal translucent Gaussian noise bell curve foreshadowing next lecture
  if (gaussInA > 0.005) {
    const ga = gaussInA;
    // Baseline axis for Gaussian bell
    g.line([GAUSS_AX.x0, GAUSS_AX.y0, GAUSS_AX.x1, GAUSS_AX.y0], P.axis, 1.8, ga * 0.72, true);
    const bell = (z: number) => Math.exp(-0.5 * z * z);

    // Translucent shaded Gaussian area polygon
    const bellPts: Point[] = [[GAUSS_AX.px(-3.0), GAUSS_AX.y0]];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const xv = mix(-3.0, 3.0, i / steps);
      bellPts.push([GAUSS_AX.px(xv), GAUSS_AX.py(bell(xv))]);
    }
    bellPts.push([GAUSS_AX.px(3.0), GAUSS_AX.y0]);
    g.poly(bellPts, {
      fill: P.purple,
      fill2: P.cyan,
      a: ga * 0.9,
      fillAlpha: 0.22,
      main: true,
    });
    drawCurve2D(g, GAUSS_AX, bell, {
      color: P.purple,
      st: 3.4,
      a: ga * 0.95,
      t: ease((tGauss - 0.2) / 0.75),
      glow: 12,
      xMin: -3.0,
      xMax: 3.0,
      main: true,
    });
    // Center symmetry dashed line
    g.line([GAUSS_AX.px(0), GAUSS_AX.y0, GAUSS_AX.px(0), GAUSS_AX.py(1.0)], P.lightCyan, 1.6, ga * 0.5, false, false, true);
    g.tex(`\\varepsilon^{(i)} \\sim \\textcolor{${P.purple}}{\\mathcal{N}(0, \\sigma^2)}`, rx, 365, 34, 'formula', {
      a: clamp(wGauss * 1.5) * ga,
      write: wGauss,
      glow: 8,
    });
    bilingualAnchor(g, 'Gaussian Noise · Probability View', '高斯噪声 · 概率视角伏笔', rx, 762, ga * 0.92, {
      size: 22,
      enColor: P.purple,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s03 · l02_13_dual_space_bowl_link (1813f) — FLAGSHIP SHOWCASE #1!
// 50/50 Live-Coupled Dual Space:
// Left: 2D Portland Scatter + Dynamic Regression Line + Live Elastic Coral Residual Springs.
// Right: Rotating 3D Convex Paraboloid Cost Bowl J(theta_0, theta_1) (`cinema3d.ts`)
// with a golden particle strictly coupled to the exact 2D line parameters gliding to green bottom!
// ===========================================================================
const DUAL_AX = createAxes2D({
  x0: 112,
  y0: 745,
  x1: 862,
  y1: 185,
  xRange: [800, 3400],
  yRange: [120, 620],
});

function dualSpaceBowlLink(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLeft = on(b, 'leftData', 42);
  const tSprings = on(b, 'springs', 48);
  const tRight = on(b, 'right3D', 54);
  const tAxes = on(b, 'focus', 44);
  const tCostZ = on(b, 'costZ', 42);
  const tCouple = on(b, 'couple', 48);
  const tBottom = on(b, 'bottom', 60);

  // Continuous live-coupled parameter trajectory (u(f), v(f)) in normalized parameter space:
  // Before `couple@1164`: gently breathes around an off-optimal rim pose (-1.05, 0.88).
  // From `couple@1164` to `1765`: sweeps smoothly in a graceful damped spiral down into (0, 0)!
  const descRaw = clamp((b.frame - 1164) / 595);
  const descT = ease(descRaw);
  const idleWobble = (1 - descT) * 0.08 * Math.sin(b.frame * 0.025);
  const radius = mix(1.22, 0.0, descT);
  const angle = 2.42 - descT * 4.15 + idleWobble;
  const curU = radius * Math.cos(angle);
  const curV = radius * Math.sin(angle);
  const [curT0, curT1] = uvToTheta(curU, curV);
  const curZ = bowlHeight(curU, curV);

  // Subtle top math titles (floating pure math, ZERO PPT header bars!)
  g.tex(`h_\\theta(x) = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1} x`, 488, 108, 34, 'formula', {
    a: intro * mix(0.65, 1, tLeft),
    glow: 6,
  });
  if (tRight > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{J}(\\textcolor{${P.gold}}{\\theta_0}, \\textcolor{${P.gold}}{\\theta_1})`, 1410, 108, 34, 'formula', {
      a: tRight,
      glow: 8,
    });
  }

  // --- LEFT STAGE: 2D Data Space (Portland Scatter + Live Line + Elastic Coral Residual Springs) ---
  drawAxes2D(g, DUAL_AX, {
    a: intro,
    xTicks: [1000, 1500, 2000, 2500, 3000],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}`, DUAL_AX.x1 + 28, DUAL_AX.y0, 25, 'formula', {a: intro * 0.88, align: 'left'});
  g.tex(`\\textcolor{${P.green}}{y}`, DUAL_AX.x0, DUAL_AX.y1 - 36, 25, 'formula', {a: intro * 0.88});

  // Live elastic coral residual springs stretching/compressing with (curT0, curT1)!
  for (const [area, price] of PORTLAND_ACT2) {
    const sx = DUAL_AX.px(area);
    const syTrue = DUAL_AX.py(price);
    const syPred = Math.max(DUAL_AX.y1, Math.min(DUAL_AX.y0, DUAL_AX.py(olsPredict(area, curT0, curT1))));
    if (tSprings > 0.01) {
      drawVerticalSpring(g, sx, syTrue, syPred, P.coral, {
        coils: 5,
        amp: 6.5,
        st: 1.9,
        a: tSprings * 0.86,
        glow: 6,
      });
    }
    drawGlowDot(g, sx, syTrue, 4.9, P.cyan, {a: intro * 0.94, glow: 7});
  }

  // Dynamic regression line (smooth crossfade from cyan -> luminous green as it locks onto optimal bottom!)
  const [lineCyanA, lineGreenA] = crossfade(tBottom);
  const lineFn = (x: number) => olsPredict(x, curT0, curT1);
  if (lineCyanA > 0.005) {
    drawCurve2D(g, DUAL_AX, lineFn, {
      color: P.cyan,
      st: 3.8,
      a: intro * lineCyanA * 0.96,
      glow: 10,
      xMin: 860,
      xMax: 3340,
      main: true,
    });
  }
  if (lineGreenA > 0.005) {
    drawCurve2D(g, DUAL_AX, lineFn, {
      color: P.green,
      st: 4.2,
      a: intro * lineGreenA,
      glow: 14,
      xMin: 860,
      xMax: 3340,
      main: true,
    });
  }

  // Live numeric parameter readout floating cleanly inside upper-left corner of plot
  safeText(
    g,
    `θ₀ = ${curT0.toFixed(1)}   θ₁ = ${curT1.toFixed(4)}`,
    DUAL_AX.x0 + 24,
    DUAL_AX.y1 + 26,
    20,
    'number',
    {color: P.gold, a: intro * mix(0.65, 0.96, tCouple), align: 'left', font: 'mono'},
  );

  bilingualAnchor(g, 'Data Space', '数据空间 · 残差弹簧', 488, 822, intro * 0.92, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });

  // --- CENTER LIVE COUPLING ENERGY ARC ---
  if (tRight > 0.05) {
    const linkA = ease((tRight - 0.05) / 0.7) * mix(0.45, 0.92, tCouple);
    g.bezier([878, 468], [925, 428], [975, 428], [1022, 468], P.gold, {
      st: 2.8,
      a: linkA,
      arrow: true,
      glow: mix(6, 14, tCouple),
    });
    g.bezier([1022, 492], [975, 532], [925, 532], [878, 492], P.coral, {
      st: 2.2,
      a: linkA * 0.75,
      arrow: true,
      dashed: true,
      glow: 6,
    });
  }

  // --- RIGHT STAGE: Rotating 3D Convex Quadratic Paraboloid Bowl J(theta_0, theta_1) ---
  if (tRight > 0.005) {
    const orbitYaw = -0.66 + (b.frame / 1813) * 0.72;
    const cam = makeCam3D({
      yaw: orbitYaw,
      pitch: 0.42,
      dist: 5.4,
      cx: 1410,
      cy: 492,
      scale: 820,
      target: [0, 0, 0.72],
      lightDir: [0.46, -0.54, 0.70],
    });

    // Parameter floor grid (z = 0) & 3D axes
    drawGrid3D(g, cam, {
      xRange: [-1.42, 1.42],
      yRange: [-1.42, 1.42],
      z: 0,
      stepX: 0.71,
      stepY: 0.71,
      color: P.blue,
      borderColor: P.cyan,
      a: tRight * 0.28,
      borderAlpha: tRight * 0.78,
      main: true,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.42, 1.42],
      yRange: [-1.42, 1.42],
      zRange: [0, 2.05],
      origin: [-1.42, -1.42, 0],
      ticks: 4,
      color: P.gloss,
      a: tRight * mix(0.65, 0.95, tAxes),
      main: true,
    });

    // Subtle concentric elliptical iso-cost contours on z = 0 floor
    drawIsoRing3D(g, cam, 0.45, 0.42, 0.01, P.green, {st: 1.5, a: tRight * 0.42});
    drawIsoRing3D(g, cam, 0.88, 0.82, 0.01, P.blue, {st: 1.4, a: tRight * 0.36});
    drawIsoRing3D(g, cam, 1.28, 1.20, 0.01, P.purple, {st: 1.3, a: tRight * 0.30});

    // Painter-sorted translucent 3D paraboloid cost bowl
    drawSurface3D(g, cam, bowlHeight, [-1.34, 1.34], [-1.34, 1.34], {
      nu: 20,
      nv: 20,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.62,
      a: tRight * 0.40,
      shadeStrength: 0.52,
      zClip: [0, 2.02],
      yMaxScreen: 795,
      opacityFn: (u, v, _z, shade) => {
        const r = Math.hypot(u, v);
        if (r > 1.42) return 0;
        const rimFade = 1 - ease((r - 1.20) / 0.22);
        return tRight * 0.42 * shade * rimFade;
      },
      main: true,
    });

    // 3D Axis tip LaTeX labels (\theta_0, \theta_1, J(\theta))
    const pXTip = cam.project([1.66, -1.42, 0]);
    const pYTip = cam.project([-1.58, 1.76, 0]);
    const pZTip = cam.project([-1.42, -1.42, 2.22]);
    if (pXTip.visible && pXTip.y < 795) {
      g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, pXTip.x, pXTip.y, 24, 'formula', {a: tRight * mix(0.6, 1, tAxes)});
    }
    if (pYTip.visible && pYTip.y < 795) {
      g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, pYTip.x, pYTip.y, 24, 'formula', {a: tRight * mix(0.6, 1, tAxes)});
    }
    if (pZTip.visible && pZTip.y >= 62 && pZTip.y < 795) {
      g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, pZTip.x, pZTip.y - 8, 25, 'formula', {
        a: tRight * mix(0.6, 1, tCostZ),
        glow: 6 * tCostZ,
      });
    }

    // Green global minimum beacon at exact bowl bottom (0, 0, bowlHeight(0, 0))
    const pOpt = cam.project([0, 0, bowlHeight(0, 0)]);
    if (pOpt.visible) {
      const optGlow = mix(8, 20, tBottom);
      drawRing(g, pOpt.x, pOpt.y, mix(10, 17, tBottom), P.green, {
        st: 2.6,
        a: tRight * mix(0.55, 1, tBottom),
        glow: optGlow,
      });
      drawGlowDot(g, pOpt.x, pOpt.y, mix(4.8, 7.2, tBottom), P.green, {
        a: tRight * mix(0.75, 1, tBottom),
        glow: optGlow,
      });
      if (tBottom > 0.15) {
        g.tex(`\\textcolor{${P.green}}{\\theta^*}`, pOpt.x + 28, pOpt.y + 18, 26, 'formula', {
          a: ease((tBottom - 0.15) / 0.6),
          glow: 10,
        });
      }
    }

    // Glowing golden trail along the 3D bowl surface as particle spirals down
    if (descT > 0.01) {
      const trailPts: Vec3[] = [];
      const segs = 44;
      for (let i = 0; i <= segs; i++) {
        const s = (i / segs) * descT;
        const sr = mix(1.22, 0.0, s);
        const sa = 2.42 - s * 4.15;
        const su = sr * Math.cos(sa);
        const sv = sr * Math.sin(sa);
        trailPts.push([su, sv, bowlHeight(su, sv) + 0.025]);
      }
      drawCurve3D(g, cam, trailPts, P.gold, {st: 3.4, a: tRight * 0.92, glow: 12, main: true});
    }

    // Vertical drop-line from golden particle down to parameter plane (theta_0, theta_1, 0)
    const pCur = cam.project([curU, curV, curZ + 0.03]);
    const pFloor = cam.project([curU, curV, 0.01]);
    if (pCur.visible && pFloor.visible) {
      g.line([pFloor.x, pFloor.y, pCur.x, pCur.y], P.coral, 2.0, tRight * 0.72, false, false, true, 6);
      g.dot(pFloor.x, pFloor.y, 4.2, P.gold, tRight * 0.75);
      // Radiant golden coupled particle on the 3D bowl surface
      drawRing(g, pCur.x, pCur.y, 14, P.gold, {st: 2.6, a: tRight * 0.9, glow: 14});
      drawGlowDot(g, pCur.x, pCur.y, 7.6, P.gold, {a: tRight, glow: 18, main: true});
    }

    bilingualAnchor(g, 'Parameter Space · 3D Bowl', '参数空间 · 三维二次碗', 1410, 822, tRight * 0.94, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s04 · l02_14_gradient_descent_intuition (1789f)
// Zoomed-in 3D convex hillside, golden particle at init, 360-deg cyan tangent compass ring
// sweeping and locking onto bright green steepest-descent arrow, taking 4 crisp steps!
// ===========================================================================
const GD_STEPS_4 = computeBowlGDSteps(-1.08, 0.86, 0.34, 4);

function gradientDescentIntuition(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tGd = on(b, 'gdIntro', 42);
  const tInit = on(b, 'init', 44);
  const tZero = on(b, 'zeroVec', 44);
  const tHill = on(b, 'hill', 54);
  const tComp = on(b, 'compass', 48);
  const tSteep = on(b, 'steepest', 42);
  const tStep1 = on(b, 'step1', 64);
  const tRep = on(b, 'repeat', 140);

  // Smooth zoom-in camera from overview -> intimate hillside perspective as we stand on the slope
  const camZoom = ease((b.frame - 860) / 140);
  const yaw = -0.62 + (b.frame / 1789) * 0.42;
  const cam = makeCam3D({
    yaw,
    pitch: mix(0.42, 0.36, camZoom),
    dist: mix(5.35, 4.65, camZoom),
    cx: 745,
    cy: 485,
    scale: mix(880, 960, camZoom),
    target: [mix(0, -0.15, camZoom), mix(0, 0.12, camZoom), mix(0.72, 0.58, camZoom)],
    lightDir: [0.44, -0.56, 0.70],
  });

  // 3D parameter floor grid & axes
  drawGrid3D(g, cam, {
    xRange: [-1.42, 1.42],
    yRange: [-1.42, 1.42],
    z: 0,
    stepX: 0.71,
    stepY: 0.71,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.7,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.42, 1.42],
    yRange: [-1.42, 1.42],
    zRange: [0, 2.02],
    origin: [-1.42, -1.42, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.85,
    main: true,
  });

  // Concentric contour ellipses on z = 0 floor
  drawIsoRing3D(g, cam, 0.45, 0.42, 0.01, P.green, {st: 1.5, a: intro * 0.38});
  drawIsoRing3D(g, cam, 0.90, 0.84, 0.01, P.blue, {st: 1.4, a: intro * 0.32});

  // Translucent 3D cost bowl hillside
  drawSurface3D(g, cam, bowlHeight, [-1.34, 1.34], [-1.34, 1.34], {
    nu: 22,
    nv: 22,
    color: P.cyan,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.62,
    a: intro * 0.44,
    shadeStrength: 0.54,
    zClip: [0, 2.02],
    yMaxScreen: 840,
    opacityFn: (u, v, _z, shade) => {
      const r = Math.hypot(u, v);
      if (r > 1.42) return 0;
      return intro * 0.44 * shade * (1 - ease((r - 1.18) / 0.24));
    },
    main: true,
  });

  // Axis tips
  const pX = cam.project([1.66, -1.42, 0]);
  const pY = cam.project([-1.60, 1.74, 0]);
  const pZ = cam.project([-1.42, -1.42, 2.18]);
  if (pX.visible && pX.y < 835) g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, pX.x, pX.y, 24, 'formula', {a: intro * 0.88});
  if (pY.visible && pY.y < 835) g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, pY.x, pY.y, 24, 'formula', {a: intro * 0.88});
  if (pZ.visible && pZ.y > 60 && pZ.y < 835) g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, pZ.x, pZ.y - 8, 25, 'formula', {a: intro * 0.88});

  // Valley floor green target beacon
  const pMin = cam.project([0, 0, bowlHeight(0, 0)]);
  if (pMin.visible) {
    drawRing(g, pMin.x, pMin.y, 13, P.green, {st: 2.2, a: intro * 0.72, glow: 10});
    drawGlowDot(g, pMin.x, pMin.y, 5.2, P.green, {a: intro * 0.9, glow: 10});
  }

  // Brief faint alternate random starting dots at `zeroVec@696` (fading out before hill compass)
  const altA = tZero * (1 - tHill);
  if (altA > 0.01) {
    const alts: readonly [number, number][] = [
      [0.95, 0.78],
      [0.82, -0.92],
      [-0.78, -0.88],
    ];
    for (const [au, av] of alts) {
      const pa = cam.project([au, av, bowlHeight(au, av) + 0.03]);
      if (pa.visible) {
        drawRing(g, pa.x, pa.y, 10, P.purple, {st: 2.0, a: altA * 0.65, glow: 6});
        g.dot(pa.x, pa.y, 4.0, P.purple, altA * 0.7);
      }
    }
  }

  // Smooth continuous 4-step staircase progression:
  // Step 0 -> 1 happens on `step1@1464`, Steps 1 -> 2 -> 3 -> 4 smoothly unfold on `repeat@1578`.
  const stepFrac = clamp(tStep1) + 3 * ease(tRep); // 0 .. 4.0 continuous!
  const stepIdx = Math.min(3, Math.floor(stepFrac));
  const localU = ease(stepFrac - stepIdx);
  const pStart = GD_STEPS_4[stepIdx];
  const pEnd = GD_STEPS_4[stepIdx + 1];
  const curPos: Vec3 = [
    mix(pStart[0], pEnd[0], localU),
    mix(pStart[1], pEnd[1], localU),
    bowlHeight(mix(pStart[0], pEnd[0], localU), mix(pStart[1], pEnd[1], localU)) + 0.03,
  ];

  // Draw completed golden staircase segments + landing footprint dots
  for (let k = 0; k < 4; k++) {
    const segProg = clamp(stepFrac - k);
    if (segProg <= 0.005) continue;
    const sA = GD_STEPS_4[k];
    const sB = GD_STEPS_4[k + 1];
    const segPts: Vec3[] = [];
    const nSub = 16;
    for (let j = 0; j <= nSub; j++) {
      const f = (j / nSub) * ease(segProg);
      const u = mix(sA[0], sB[0], f);
      const v = mix(sA[1], sB[1], f);
      segPts.push([u, v, bowlHeight(u, v) + 0.03]);
    }
    drawCurve3D(g, cam, segPts, P.gold, {st: 3.6, a: 0.94, glow: 12, main: true});
    const pFoot = cam.project([sA[0], sA[1], sA[2] + 0.03]);
    if (pFoot.visible) {
      g.dot(pFoot.x, pFoot.y, 4.8, P.gold, 0.85, false, 6);
    }
  }

  // 360-degree Cyan Tangent Compass Ring around current particle (`compass@1164`)
  if (tComp > 0.01) {
    const [cu, cv] = curPos;
    const rRing = 0.34;
    const ringPts: Vec3[] = [];
    const nSeg = 42;
    for (let i = 0; i <= nSeg; i++) {
      const th = (i / nSeg) * Math.PI * 2;
      const ru = cu + Math.cos(th) * rRing;
      const rv = cv + Math.sin(th) * rRing;
      ringPts.push([ru, rv, bowlHeight(ru, rv) + 0.035]);
    }
    drawCurve3D(g, cam, ringPts, P.cyan, {st: 2.2, a: tComp * 0.78, dashed: true, glow: 8});

    // Sweeping 360-degree probe radar arm before steepest lock (`compass@1164..steepest@1344`)
    const sweepFade = tComp * (1 - tSteep);
    if (sweepFade > 0.01) {
      const sweepAng = ((b.frame - 1164) / 170) * Math.PI * 2;
      const su = cu + Math.cos(sweepAng) * rRing;
      const sv = cv + Math.sin(sweepAng) * rRing;
      const pC = cam.project(curPos);
      const pS = cam.project([su, sv, bowlHeight(su, sv) + 0.035]);
      if (pC.visible && pS.visible) {
        g.line([pC.x, pC.y, pS.x, pS.y], P.lightCyan, 2.8, sweepFade * 0.92, true, false, false, 10);
      }
    }

    // Locked bright green steepest-descent negative gradient vector -\nabla J(\theta)
    if (tSteep > 0.01) {
      const [gu, gv] = bowlGrad(cu, cv);
      const gLen = Math.hypot(gu, gv) || 1;
      const dirLen = Math.min(0.46, gLen * 0.32);
      const du = -(gu / gLen) * dirLen;
      const dv = -(gv / gLen) * dirLen;
      const pC = cam.project(curPos);
      const pTip = cam.project([cu + du, cv + dv, bowlHeight(cu + du, cv + dv) + 0.04]);
      if (pC.visible && pTip.visible) {
        const arrowA = tSteep * (1 - 0.65 * ease((stepFrac - 3.5) / 0.5));
        g.line([pC.x, pC.y, pTip.x, pTip.y], P.green, 4.2, arrowA, true, true, false, 14);
      }
    }
  }

  // Radiant golden hiker particle on the hillside
  if (tInit > 0.01) {
    const pCur = cam.project(curPos);
    if (pCur.visible) {
      drawRing(g, pCur.x, pCur.y, 15, P.gold, {st: 2.6, a: tInit * 0.9, glow: 14});
      drawGlowDot(g, pCur.x, pCur.y, 8.0, P.gold, {a: tInit, glow: 18, main: true});
    }
  }

  // --- Right Floating Mathematical Margin (rx = 1525, ZERO cards!) ---
  const rx = 1525;
  if (tGd > 0.01) {
    bilingualAnchor(g, 'Gradient Descent', '梯度下降', rx, 165, tGd * 0.95, {
      size: 27,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
  if (tInit > 0.01) {
    bilingualAnchor(g, 'Initialization', '初始起点', rx, 264, tInit * 0.88, {
      size: 22,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.gold}}{\\theta^{(0)}} = \\vec{0}`, rx, 326, 36, 'formula', {
      a: tInit,
      glow: 8,
    });
  }
  if (tSteep > 0.01) {
    bilingualAnchor(g, 'Steepest Descent', '最陡下坡方向', rx, 444, tSteep * 0.92, {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
    });
    g.tex(`\\textcolor{${P.green}}{-\\nabla J(\\theta)}`, rx, 506, 38, 'formula', {
      a: tSteep,
      glow: 12,
    });
  }

  // Sleek vertical live altitude gauge J(theta) dropping step-by-step across the 4 steps!
  const gaugeA = Math.max(tHill * 0.75, tStep1);
  if (gaugeA > 0.01) {
    const gx = 1480;
    const gyTop = 612;
    const gyBot = 796;
    const gw = 34;
    const maxH = gyBot - gyTop;
    const jNorm = clamp((curPos[2] - 0.16) / 1.45);
    const barH = Math.max(12, jNorm * maxH);

    // Subtle gauge frame outline
    g.rect([gx, gyTop, gw, maxH], P.axis, 1.5, gaugeA * 0.6);
    g.gradRect([gx + 2, gyBot - barH, gw - 4, barH], P.coral, P.green, {
      dir: 'y',
      line: P.gold,
      st: 1.4,
      a: gaugeA * 0.9,
      glow: 8,
      main: true,
    });
    g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, gx + gw * 0.5, gyTop - 24, 24, 'formula', {a: gaugeA * 0.92});
    safeText(g, `海拔高度`, gx + gw + 22, gyBot - barH * 0.5, 21, 'gloss', {
      color: P.gloss,
      a: gaugeA * 0.88,
      align: 'left',
    });
  }
}

// ===========================================================================
// s05 · l02_15_local_vs_global_minima (1958f) — FLAGSHIP SHOWCASE #2!
// Left: Non-Convex Double-Valley 3D Landscape with 2 nearby starts falling into DIFFERENT valleys.
// Right: Linear Regression Strictly Convex Quadratic Bowl with 4 starts converging to 1 global min!
// ===========================================================================
function localVsGlobalMinima(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tNonCvx = on(b, 'nonconvex', 54);
  const tLeftRoll = on(b, 'leftValley', 120);
  const tNudge = on(b, 'focus', 42);
  const tRightRoll = on(b, 'rightValley', 130);
  const tGood = on(b, 'goodNews', 54);
  const tCvxBowl = on(b, 'convexBowl', 66);
  const tCvxRoll = on(b, 'convexBowl', 150);
  const tGlobal = on(b, 'uniqueGlobal', 54);

  // Subtle top formulas
  if (tNonCvx > 0.01) {
    bilingualAnchor(g, 'Non-Convex Surface', '一般非凸曲面', 490, 96, tNonCvx * 0.94, {
      size: 25,
      enColor: P.coral,
      zhColor: P.gloss,
      weight: 700,
    });
  }
  if (tGood > 0.01) {
    g.tex(`J(\\theta) = \\frac{1}{2}\\sum_{i=1}^{m}\\left(h_\\theta(x^{(i)}) - y^{(i)}\\right)^2`, 1430, 98, 28, 'formula', {
      a: tGood * 0.94,
      glow: 6,
    });
  }

  // Subtle central vertical divider once right side enters
  if (tGood > 0.01) {
    g.line([960, 132, 960, 775], P.axis, 1.5, tGood * 0.42, false, false, true);
  }

  // --- LEFT 3D STAGE: Non-Convex Double-Valley Landscape ---
  const leftYaw = -0.52 + Math.sin(b.frame * 0.0012) * 0.24;
  const camL = makeCam3D({
    yaw: leftYaw,
    pitch: 0.44,
    dist: 5.5,
    cx: 485,
    cy: 492,
    scale: 745,
    target: [0, 0, 0.72],
    lightDir: [0.42, -0.55, 0.72],
  });

  const leftA = intro * mix(0.55, 1, tNonCvx);
  drawGrid3D(g, camL, {
    xRange: [-1.42, 1.42],
    yRange: [-1.42, 1.42],
    z: 0,
    stepX: 0.71,
    stepY: 0.71,
    color: P.purple,
    borderColor: P.coral,
    a: leftA * 0.24,
    borderAlpha: leftA * 0.68,
    main: true,
  });

  drawSurface3D(g, camL, nonConvexHeight, [-1.35, 1.35], [-1.35, 1.35], {
    nu: 22,
    nv: 22,
    color: P.coral,
    color2: P.purple,
    wireColor: P.magenta,
    wireSt: 0.58,
    a: leftA * 0.46,
    shadeStrength: 0.56,
    zClip: [0, 2.0],
    yMaxScreen: 785,
    main: true,
  });

  // Cyan particle rolling into LEFT deeper local valley
  const {trail: trailL, head: headL} = sampleTrail3D(NC_TRAJ_LEFT, tLeftRoll);
  if (tLeftRoll > 0.01) {
    drawCurve3D(g, camL, trailL, P.cyan, {st: 3.4, a: leftA * 0.94, glow: 12, main: true});
  }
  const pHeadL = camL.project(headL);
  if (pHeadL.visible) {
    drawRing(g, pHeadL.x, pHeadL.y, 12, P.cyan, {st: 2.4, a: leftA * 0.9, glow: 10});
    drawGlowDot(g, pHeadL.x, pHeadL.y, 6.8, P.cyan, {a: leftA, glow: 14, main: true});
  }

  // Purple particle nudged slightly right across the ridge, rolling into RIGHT shallower local valley
  if (tNudge > 0.01) {
    const {trail: trailR, head: headR} = sampleTrail3D(NC_TRAJ_RIGHT, tRightRoll);
    if (tRightRoll > 0.01) {
      drawCurve3D(g, camL, trailR, P.purple, {st: 3.4, a: tNudge * 0.95, glow: 12, main: true});
    }
    const pHeadR = camL.project(headR);
    if (pHeadR.visible) {
      drawRing(g, pHeadR.x, pHeadR.y, 12, P.purple, {st: 2.4, a: tNudge * 0.92, glow: 10});
      drawGlowDot(g, pHeadR.x, pHeadR.y, 6.8, P.purple, {a: tNudge, glow: 14, main: true});
    }
    // Highlight the two distinct local minima basins once trails settle
    const settleL = ease((tLeftRoll - 0.72) / 0.28);
    const settleR = ease((tRightRoll - 0.72) / 0.28);
    if (settleL > 0.01) {
      const endL = camL.project(NC_TRAJ_LEFT[NC_TRAJ_LEFT.length - 1]);
      if (endL.visible) {
        safeText(g, '局部极小 A', endL.x - 16, endL.y + 30, 20, 'gloss', {color: P.cyan, a: settleL * 0.94});
      }
    }
    if (settleR > 0.01) {
      const endR = camL.project(NC_TRAJ_RIGHT[NC_TRAJ_RIGHT.length - 1]);
      if (endR.visible) {
        safeText(g, '局部极小 B', endR.x + 18, endR.y + 30, 20, 'gloss', {color: P.purple, a: settleR * 0.94});
      }
    }
  }

  bilingualAnchor(g, 'Local Optima · Start-Sensitive', '非凸局部极小 · 依赖起点', 485, 822, leftA * 0.92, {
    size: 22,
    enColor: P.coral,
    zhColor: P.gloss,
  });

  // --- RIGHT 3D STAGE: Strictly Convex Quadratic Bowl (Linear Regression) ---
  if (tGood > 0.005) {
    const rightA = tGood;
    const rightYaw = -0.68 + (b.frame / 1958) * 0.65;
    const camR = makeCam3D({
      yaw: rightYaw,
      pitch: 0.42,
      dist: 5.5,
      cx: 1435,
      cy: 492,
      scale: 745,
      target: [0, 0, 0.68],
      lightDir: [0.46, -0.52, 0.72],
    });

    drawGrid3D(g, camR, {
      xRange: [-1.42, 1.42],
      yRange: [-1.42, 1.42],
      z: 0,
      stepX: 0.71,
      stepY: 0.71,
      color: P.blue,
      borderColor: P.cyan,
      a: rightA * 0.25,
      borderAlpha: rightA * 0.74,
      main: true,
    });
    drawIsoRing3D(g, camR, 0.48, 0.45, 0.01, P.green, {st: 1.5, a: rightA * 0.42});
    drawIsoRing3D(g, camR, 0.96, 0.90, 0.01, P.blue, {st: 1.4, a: rightA * 0.34});

    drawSurface3D(g, camR, convexBowlHeight, [-1.34, 1.34], [-1.34, 1.34], {
      nu: 20,
      nv: 20,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.62,
      a: rightA * mix(0.26, 0.44, tCvxBowl),
      shadeStrength: 0.52,
      zClip: [0, 2.0],
      yMaxScreen: 785,
      opacityFn: (u, v, _z, shade) => {
        const r = Math.hypot(u, v);
        if (r > 1.42) return 0;
        return rightA * 0.44 * shade * (1 - ease((r - 1.18) / 0.24));
      },
      main: true,
    });

    // 4 particles released from 4 opposite rim directions all converging to the exact same green bottom!
    const colors4 = [P.gold, P.cyan, P.purple, P.lightCyan] as const;
    if (tCvxBowl > 0.01) {
      CVX_TRAJS.forEach((traj, idx) => {
        const {trail, head} = sampleTrail3D(traj, tCvxRoll);
        const col = colors4[idx];
        if (tCvxRoll > 0.01) {
          drawCurve3D(g, camR, trail, col, {st: 3.0, a: tCvxBowl * 0.9, glow: 10, main: idx === 0});
        }
        const ph = camR.project(head);
        if (ph.visible) {
          drawGlowDot(g, ph.x, ph.y, 5.8, col, {a: tCvxBowl, glow: 12});
        }
      });
    }

    // Unique Global Minimum green halo & theta* label
    const pGlob = camR.project([0, 0, convexBowlHeight(0, 0)]);
    if (pGlob.visible) {
      drawRing(g, pGlob.x, pGlob.y, mix(11, 20, tGlobal), P.green, {
        st: 2.8,
        a: rightA * mix(0.5, 1, tGlobal),
        glow: mix(8, 20, tGlobal),
      });
      drawGlowDot(g, pGlob.x, pGlob.y, mix(5.0, 7.6, tGlobal), P.green, {
        a: rightA * mix(0.7, 1, tGlobal),
        glow: 18,
      });
      if (tGlobal > 0.1) {
        g.tex(`\\textcolor{${P.green}}{\\theta^*}`, pGlob.x + 30, pGlob.y + 18, 28, 'formula', {
          a: ease((tGlobal - 0.1) / 0.6),
          glow: 12,
        });
      }
    }

    bilingualAnchor(g, 'Convex Quadratic · Unique Global Min', '凸二次大碗 · 唯一全局最优', 1435, 822, rightA * 0.94, {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s06 · l02_16_assignment_vs_equality (1917f)
// Top: Single-call color-coded Gradient Descent Update Formula.
// Bottom-Left: Assignment `a := a + 1` (live memory register overwrite 3 -> 4 + green checkmark).
// Bottom-Right: Truth Assertion `a = a + 1` (tilting broken balance scale + coral cross).
// ===========================================================================
function assignmentVsEquality(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const wUpd = on(b, 'update', 48);
  const tUpd = on(b, 'update', 40);
  const tPart = on(b, 'focus', 44);
  const tJ = on(b, 'jRange', 40);
  const tColon = on(b, 'colonEq', 42);
  const tAssign = on(b, 'assignEx', 48);
  const tOver = on(b, 'assignEx', 56, 78);
  const tEq = on(b, 'equalEx', 48);
  const tAbsurd = on(b, 'absurd', 54);

  // Top Hero Gradient Descent Update Formula (unified single-call color-coded g.tex!)
  bilingualAnchor(g, 'Gradient Descent Update', '梯度下降更新规则', 960, 102, intro * mix(0.7, 0.95, tUpd), {
    size: 25,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  if (wUpd > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} \\;\\textcolor{${P.gold}}{:=}\\; \\textcolor{${P.gold}}{\\theta_j} - \\textcolor{${P.cyan}}{\\alpha}\\,\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}} \\textcolor{${P.coral}}{J(\\theta)}`, 960, 212, 54, 'formula', {
      a: clamp(wUpd * 1.5),
      write: wUpd,
      glow: 12,
    });
  }

  // Highlight pulse beneath partial derivative (fades cleanly when colonEq takes spotlight)
  const partHalo = tPart * (1 - tColon);
  if (partHalo > 0.01) {
    g.line([1048, 276, 1295, 276], P.coral, 2.8, partHalo * 0.9, false, false, false, 10);
    bilingualAnchor(g, 'Partial Derivative', '偏导数 · 沿第 j 维斜率', 1172, 316, partHalo * 0.94, {
      size: 21,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }

  // Parameter index range j = 0, 1, ..., n floating cleanly centered below main equation
  if (tJ > 0.01) {
    g.tex(`(j = 0, 1, \\dots, n)`, 960, 318, 28, 'formula', {
      color: P.gloss,
      a: tJ * (1 - 0.65 * partHalo) * 0.92,
    });
  }

  // Golden spotlight ring around `:=` when `colonEq@1140` fires
  if (tColon > 0.01) {
    drawRing(g, 796, 212, 34, P.gold, {st: 2.6, a: tColon * 0.88, glow: 14, main: true});
    // Subtle downward guiding arc to left Assignment stage
    g.bezier([776, 248], [685, 318], [565, 348], [520, 412], P.gold, {
      st: 2.2,
      a: tColon * 0.65,
      t: tColon,
      arrow: true,
      dashed: true,
      main: true,
      glow: 6,
    });
  }

  // Subtle vertical divider between Left (:=) and Right (=)
  if (tAssign > 0.01) {
    g.line([960, 405, 960, 790], P.axis, 1.5, Math.max(tAssign, tEq) * 0.4, false, true, true);
  }

  // --- LOWER-LEFT (cx = 520): Assignment `a := a + 1` (Memory Slot Overwrite 3 -> 4) ---
  if (tAssign > 0.01) {
    const lx = 520;
    g.tex(`\\textcolor{${P.green}}{a \\;:=\\; a + 1}`, lx, 456, 40, 'formula', {
      a: tAssign,
      glow: 8,
    });

    // Clean vector memory slot (sharp 0px corners, NO glass!)
    const cellW = 196;
    const cellH = 98;
    const cellX = lx - cellW * 0.5;
    const cellY = 568;
    g.gradRect([cellX, cellY, cellW, cellH], P.cyan, P.blue, {
      dir: 'x',
      line: P.green,
      st: 2.4,
      a: tAssign * 0.22,
      glow: mix(6, 14, tOver),
      main: true,
    });
    g.rect([cellX, cellY, cellW, cellH], P.green, 2.4, tAssign * 0.92, true, false, 8);
    g.tex(`a`, cellX - 36, cellY + cellH * 0.5, 30, 'formula', {color: P.gloss, a: tAssign * 0.9});

    // Strictly mutually exclusive phaseSwap from `3` -> `4` inside memory slot!
    const [val3A, val4A] = phaseSwap(tOver);
    if (val3A > 0.005) {
      g.text('3', lx, cellY + cellH * 0.5, 48, 'number', {color: P.cyan, a: tAssign * val3A, weight: 700});
    }
    if (val4A > 0.005) {
      g.text('4', lx, cellY + cellH * 0.5, 48, 'number', {color: P.green, a: tAssign * val4A, weight: 700});
    }

    // Looping `+1` overwrite arc above the memory cell
    if (tOver > 0.01) {
      g.bezier(
        [lx + 42, cellY - 6],
        [lx + 86, cellY - 68],
        [lx - 86, cellY - 68],
        [lx - 42, cellY - 8],
        P.gold,
        {st: 2.8, a: tOver * 0.92, t: ease(tOver / 0.75), arrow: true, glow: 10},
      );
      g.tex(`\\textcolor{${P.gold}}{+1}`, lx, cellY - 76, 26, 'formula', {
        a: ease(tOver / 0.5),
        glow: 8,
      });
    }

    // Crisp green vector checkmark to the right of the cell
    drawCheck(g, cellX + cellW + 52, cellY + cellH * 0.5, 22, P.green, {
      st: 4.0,
      a: tAssign * mix(0.45, 1, tOver),
      glow: 12,
      main: true,
    });

    bilingualAnchor(g, 'Assignment :=', '赋值覆盖 · 内存写入', lx, 748, tAssign * 0.94, {
      size: 23,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }

  // --- LOWER-RIGHT (cx = 1400): Truth Assertion `a = a + 1` (Tilted Broken Balance Scale) ---
  if (tEq > 0.01) {
    const rx = 1400;
    g.tex(`\\textcolor{${P.coral}}{a \\;=\\; a + 1}`, rx, 456, 40, 'formula', {
      a: tEq,
      glow: 8,
    });

    // Fulcrum triangle at (rx, 678)
    const fulX = rx;
    const fulY = 678;
    const tilt = mix(0.0, 0.24, tAbsurd); // tilts sharply down-right when +1 makes right side heavier!
    const arm = 148;
    const lxEnd = fulX - Math.cos(tilt) * arm;
    const lyEnd = fulY - 56 - Math.sin(tilt) * arm;
    const rxEnd = fulX + Math.cos(tilt) * arm;
    const ryEnd = fulY - 56 + Math.sin(tilt) * arm;

    // Fulcrum pedestal triangle
    g.poly(
      [
        [fulX, fulY - 54],
        [fulX - 24, fulY],
        [fulX + 24, fulY],
      ],
      {fill: P.axis, line: P.gloss, st: 1.8, a: tEq * 0.85, fillAlpha: 0.4, main: true},
    );
    // Balance beam (smooth crossfade gloss -> coral as contradiction hits)
    const [beamGlossA, beamCoralA] = crossfade(tAbsurd);
    if (beamGlossA > 0.005) {
      g.line([lxEnd, lyEnd, rxEnd, ryEnd], P.gloss, 3.6, tEq * beamGlossA, false, true);
    }
    if (beamCoralA > 0.005) {
      g.line([lxEnd, lyEnd, rxEnd, ryEnd], P.coral, 4.0, tEq * beamCoralA, false, true, false, 12);
    }
    // Left pan holding `a`
    g.line([lxEnd - 34, lyEnd + 16, lxEnd + 34, lyEnd + 16], P.cyan, 2.8, tEq * 0.9);
    g.tex(`\\textcolor{${P.cyan}}{a}`, lxEnd, lyEnd - 18, 28, 'formula', {a: tEq});
    // Right pan holding `a + 1` (weighed down!)
    g.line([rxEnd - 44, ryEnd + 16, rxEnd + 44, ryEnd + 16], P.coral, 2.8, tEq * 0.9);
    g.tex(`\\textcolor{${P.coral}}{a + 1}`, rxEnd, ryEnd - 18, 28, 'formula', {a: tEq});

    // Crisp glowing coral X contradiction mark at `absurd@1770`
    if (tAbsurd > 0.01) {
      drawCross(g, fulX + arm + 66, fulY - 46, 22, P.coral, {st: 4.0, a: tAbsurd, glow: 14, main: true});
      g.tex(`\\textcolor{${P.coral}}{0 \\neq 1}`, fulX, fulY + 34, 24, 'formula', {
        a: ease((tAbsurd - 0.2) / 0.7),
        glow: 6,
      });
    }

    bilingualAnchor(g, 'Truth Assertion =', '数学事实断言', rx, 748, tEq * 0.94, {
      size: 23,
      enColor: P.coral,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s07 · l02_17_why_subtract_gradient_question (1470f + 180f hold) — QUESTION #1 & SHOWCASE #3!
// Pure velvet black centered parabola J(theta) = theta^2.
// Strictly keeps (960, 831) r=34 SPOTLESS (all graphics <= y=745) for the 180f #FFD43B countdown ring!
// ===========================================================================
const Q1_AX = createAxes2D({
  x0: 420,
  y0: 668,
  x1: 1500,
  y1: 248,
  xRange: [-2.2, 2.2],
  yRange: [0, 4.4],
});

function whySubtractGradientQuestion(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.4});
  const intro = b.intro(0.5);
  const wSign = on(b, 'signQ', 48);
  const tSign = on(b, 'signQ', 40);
  const tPara = on(b, 'parabola', 60);
  const wPara = on(b, 'focus', 48);
  const tOrig = on(b, 'origin', 44);
  const tSides = on(b, 'bothSides', 54);
  const tWhy = on(b, 'whySub', 48);

  // Subtle golden pulse on the operator slot (frozen nicely during post-voice hold since b.frame clamps at 1469!)
  const pulse = 0.78 + 0.22 * Math.sin(b.frame * 0.08);

  // Top Hero Equation with visually highlighted operator brackets + hollow pulsing golden frame (NO bare `?`, NO solid box!)
  if (wSign > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta} \\;:=\\; \\textcolor{${P.gold}}{\\theta} \\;\\; \\textcolor{${P.gold}}{[\\,-\\;/\\;+\\,]} \\;\\; \\textcolor{${P.cyan}}{\\alpha}\\,\\frac{d\\textcolor{${P.coral}}{J}}{d\\textcolor{${P.gold}}{\\theta}}`, 960, 128, 48, 'formula', {
      a: clamp(wSign * 1.5),
      write: wSign,
      glow: mix(8, 16 * pulse, tWhy),
    });
    if (tWhy > 0.01) {
      g.rect([888, 90, 176, 74], P.gold, 2.2, tWhy * 0.72 * pulse, false, true, 12);
    }
  }

  // Centered 1D Parabola Stage (strictly y = 220..700, >= 95px clearance above (960, 831) ring!)
  drawCenteredParabolaAxes(g, Q1_AX, {
    a: intro * mix(0.45, 1, tPara),
    xTicks: [-2, -1, 1, 2],
    yTicks: [1, 2, 3, 4],
    showZero: true,
    gridAlpha: 0.11,
    main: true,
  });

  // Smooth symmetric parabola J(theta) = theta^2 drawing outward from vertex
  const paraFn = (x: number) => x * x;
  if (tPara > 0.01) {
    drawCurve2D(g, Q1_AX, paraFn, {
      color: P.cyan,
      st: 3.8,
      a: tPara * 0.96,
      t: tPara,
      glow: 12,
      xMin: -2.05,
      xMax: 2.05,
      main: true,
    });
  }
  if (wPara > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{J(\\theta)} = \\textcolor{${P.cyan}}{\\theta^2}`, 1560, 292, 34, 'formula', {
      a: clamp(wPara * 1.5),
      write: wPara,
      glow: 8,
    });
  }

  // Origin minimum beacon at (0, 0)
  if (tOrig > 0.01) {
    const ox = Q1_AX.px(0);
    const oy = Q1_AX.py(0);
    drawRing(g, ox, oy, mix(18, 12, tOrig), P.green, {st: 2.6, a: tOrig * 0.92, glow: 12});
    drawGlowDot(g, ox, oy, 6.4, P.green, {a: tOrig, glow: 14, main: true});
    safeText(g, '最小值', ox + 66, oy - 24, 20, 'gloss', {color: P.green, a: tOrig * 0.9});
  }

  // Right point theta = +1 (upward-right tangent slope) & Left point theta = -1 (downward-right tangent slope)
  if (tSides > 0.01) {
    // Right branch: theta = +1, J = 1, slope = +2
    const rx = Q1_AX.px(1);
    const ry = Q1_AX.py(1);
    const rdx = 0.42;
    const tR0: Point = [Q1_AX.px(1 - rdx), Q1_AX.py(1 - 2 * rdx)];
    const tR1: Point = [Q1_AX.px(1 + rdx), Q1_AX.py(1 + 2 * rdx)];
    g.line([tR0[0], tR0[1], tR1[0], tR1[1]], P.lightCyan, 3.0, tSides * 0.92, true, true, false, 10);
    g.line([rx, Q1_AX.y0, rx, ry + 10], P.gold, 1.6, tSides * 0.55, false, false, true);
    drawRing(g, rx, ry, 14, P.gold, {st: 2.6, a: tSides * 0.9, glow: 12});
    drawGlowDot(g, rx, ry, 7.2, P.gold, {a: tSides, glow: 16, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\theta = +1}`, rx + 26, ry + 16, 25, 'formula', {a: tSides, align: 'left'});

    // Left branch: theta = -1, J = 1, slope = -2
    const lx = Q1_AX.px(-1);
    const ly = Q1_AX.py(1);
    const tL0: Point = [Q1_AX.px(-1 - rdx), Q1_AX.py(1 + 2 * rdx)];
    const tL1: Point = [Q1_AX.px(-1 + rdx), Q1_AX.py(1 - 2 * rdx)];
    g.line([tL0[0], tL0[1], tL1[0], tL1[1]], P.lightCyan, 3.0, tSides * 0.92, true, true, false, 10);
    g.line([lx, Q1_AX.y0, lx, ly + 10], P.purple, 1.6, tSides * 0.55, false, false, true);
    drawRing(g, lx, ly, 13, P.purple, {st: 2.4, a: tSides * 0.88, glow: 10});
    drawGlowDot(g, lx, ly, 6.8, P.purple, {a: tSides, glow: 14, main: true});
    g.tex(`\\textcolor{${P.purple}}{\\theta = -1}`, lx - 26, ly + 16, 25, 'formula', {a: tSides, align: 'right'});

    // Tentative opposing direction arrows along x-axis when `whySub` fires
    if (tWhy > 0.01) {
      // Right point: left (green/gold) vs right (coral)
      g.line([rx - 14, Q1_AX.y0 - 24, rx - 88, Q1_AX.y0 - 24], P.gold, 3.0, tWhy * 0.92, true, false, false, 10);
      g.line([rx + 14, Q1_AX.y0 - 24, rx + 84, Q1_AX.y0 - 24], P.coral, 2.6, tWhy * 0.72, true, false, true, 6);
      // Left point: right (gold) vs left (coral)
      g.line([lx + 14, Q1_AX.y0 - 24, lx + 88, Q1_AX.y0 - 24], P.gold, 3.0, tWhy * 0.92, true, false, false, 10);
      g.line([lx - 14, Q1_AX.y0 - 24, lx - 84, Q1_AX.y0 - 24], P.coral, 2.6, tWhy * 0.72, true, false, true, 6);
    }
  }

  // Flanking anchors strictly away from center (960, 831) countdown ring!
  if (tSign > 0.01) {
    bilingualAnchor(g, 'Tangent Slope', '切线斜率', 440, 742, tSign * 0.88, {
      size: 22,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
    bilingualAnchor(g, 'Update Sign', '减号 vs 加号', 1480, 742, tSign * 0.88, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s08 · l02_18_sign_check_parabola_reveal (1934f)
// Seamless continuation of s07's J(theta) = theta^2!
// Right branch (+1, slope +2 -> subtract moves LEFT to 0), Left branch (-1, slope -2 -> subtract moves RIGHT to 0),
// plus dashed coral arrow illustrating `+ gradient` exploding to infinity!
// ===========================================================================
const REVEAL_AX = createAxes2D({
  x0: 460,
  y0: 715,
  x1: 1460,
  y1: 235,
  xRange: [-2.2, 2.2],
  yRange: [0, 4.4],
});

function signCheckParabolaReveal(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const tPos1 = on(b, 'posOne', 42);
  const tPosSlope = on(b, 'posSlope', 44);
  const tMoveL = on(b, 'moveLeft', 54);
  const tSubPos = on(b, 'focus', 48);
  const tNeg1 = on(b, 'negOne', 44);
  const tNegSlope = on(b, 'negSlope', 44);
  const tSubNeg = on(b, 'subNeg', 60);
  const tAddExp = on(b, 'addExplode', 54);

  // Top unified reveal equation (green minus sign locked in!)
  g.tex(`\\textcolor{${P.gold}}{\\theta} \\;:=\\; \\textcolor{${P.gold}}{\\theta} \\;\\textcolor{${P.green}}{-}\\; \\textcolor{${P.cyan}}{\\alpha}\\,\\frac{dJ}{d\\theta} \\qquad \\left(\\frac{dJ}{d\\theta} = 2\\theta\\right)`, 960, 108, 42, 'formula', {
    a: intro,
    glow: 10,
  });

  drawCenteredParabolaAxes(g, REVEAL_AX, {
    a: intro,
    xTicks: [-2, -1, 1, 2],
    yTicks: [1, 2, 3, 4],
    showZero: true,
    gridAlpha: 0.11,
    main: true,
  });

  const paraFn = (x: number) => x * x;
  drawCurve2D(g, REVEAL_AX, paraFn, {
    color: P.cyan,
    st: 3.6,
    a: intro * 0.92,
    glow: 10,
    xMin: -2.05,
    xMax: 2.05,
    main: true,
  });

  // Origin minimum beacon
  const ox = REVEAL_AX.px(0);
  const oy = REVEAL_AX.py(0);
  drawRing(g, ox, oy, 12, P.green, {st: 2.4, a: intro * 0.9, glow: 10});
  drawGlowDot(g, ox, oy, 6.0, P.green, {a: intro, glow: 12});

  // --- RIGHT BRANCH PROOF: theta = +1, slope = +2 > 0, subtract moves LEFT toward 0 ---
  if (tPos1 > 0.01) {
    const rTheta = mix(1.0, 0.35, tSubPos);
    const rxStart = REVEAL_AX.px(1.0);
    const ryStart = REVEAL_AX.py(1.0);
    const rxCur = REVEAL_AX.px(rTheta);
    const ryCur = REVEAL_AX.py(rTheta * rTheta);

    // Tangent at theta = +1 (slope = +2)
    if (tPosSlope > 0.01) {
      const d = 0.42;
      g.line(
        [REVEAL_AX.px(1 - d), REVEAL_AX.py(1 - 2 * d), REVEAL_AX.px(1 + d), REVEAL_AX.py(1 + 2 * d)],
        P.lightCyan,
        3.0,
        tPosSlope * 0.9,
        true,
        false,
        false,
        10,
      );
      g.tex(`\\frac{dJ}{d\\theta} = \\textcolor{${P.cyan}}{+2} > 0`, 1675, 392, 30, 'formula', {
        a: tPosSlope,
        glow: 6,
      });
    }

    // Green descent arrow curving left down the parabola toward 0
    if (tMoveL > 0.01) {
      g.bezier(
        [rxStart - 8, ryStart + 18],
        [REVEAL_AX.px(0.62), REVEAL_AX.py(0.32) + 22],
        [REVEAL_AX.px(0.34), REVEAL_AX.py(0.10) + 18],
        [ox + 18, oy - 8],
        P.green,
        {st: 4.0, a: tMoveL * 0.96, t: tMoveL, arrow: true, glow: 14, main: true},
      );
      g.tex(`\\theta - \\alpha(\\textcolor{${P.cyan}}{+2}) \\;\\textcolor{${P.green}}{\\leftarrow}\\; 0`, 1675, 486, 29, 'formula', {
        a: tSubPos,
        glow: 8,
      });
      bilingualAnchor(g, 'Positive Slope → Left', '正斜率 · 减正数左移', 1650, 562, tSubPos * 0.92, {
        size: 21,
        enColor: P.green,
        zhColor: P.gloss,
      });
    }

    // Ghost ring at initial theta = +1 + sliding golden particle
    drawRing(g, rxStart, ryStart, 10, P.gold, {st: 1.8, a: tPos1 * 0.45});
    drawGlowDot(g, rxCur, ryCur, 7.6, P.gold, {a: tPos1, glow: 16, main: true});
  }

  // --- LEFT BRANCH PROOF: theta = -1, slope = -2 < 0, subtracting negative moves RIGHT toward 0 ---
  if (tNeg1 > 0.01) {
    const lTheta = mix(-1.0, -0.35, tSubNeg);
    const lxStart = REVEAL_AX.px(-1.0);
    const lyStart = REVEAL_AX.py(1.0);
    const lxCur = REVEAL_AX.px(lTheta);
    const lyCur = REVEAL_AX.py(lTheta * lTheta);

    // Tangent at theta = -1 (slope = -2)
    if (tNegSlope > 0.01) {
      const d = 0.42;
      g.line(
        [REVEAL_AX.px(-1 - d), REVEAL_AX.py(1 + 2 * d), REVEAL_AX.px(-1 + d), REVEAL_AX.py(1 - 2 * d)],
        P.lightCyan,
        3.0,
        tNegSlope * 0.9,
        true,
        false,
        false,
        10,
      );
      g.tex(`\\frac{dJ}{d\\theta} = \\textcolor{${P.coral}}{-2} < 0`, 245, 392, 30, 'formula', {
        a: tNegSlope,
        glow: 6,
      });
    }

    // Green descent arrow curving right down the parabola toward 0
    if (tSubNeg > 0.01) {
      g.bezier(
        [lxStart + 8, lyStart + 18],
        [REVEAL_AX.px(-0.62), REVEAL_AX.py(0.32) + 22],
        [REVEAL_AX.px(-0.34), REVEAL_AX.py(0.10) + 18],
        [ox - 18, oy - 8],
        P.green,
        {st: 4.0, a: tSubNeg * 0.96, t: tSubNeg, arrow: true, glow: 14, main: true},
      );
      g.tex(`\\theta - \\alpha(\\textcolor{${P.coral}}{-2}) = \\theta + 2\\alpha`, 245, 486, 27, 'formula', {
        a: tSubNeg,
        glow: 8,
      });
      bilingualAnchor(g, 'Negative Slope → Right', '负斜率 · 负负得正右移', 265, 562, tSubNeg * 0.92, {
        size: 21,
        enColor: P.green,
        zhColor: P.gloss,
      });
    }

    drawRing(g, lxStart, lyStart, 10, P.purple, {st: 1.8, a: tNeg1 * 0.45});
    drawGlowDot(g, lxCur, lyCur, 7.6, P.purple, {a: tNeg1, glow: 16, main: true});
  }

  // --- WRONG SIGN EXPLOSION: Adding gradient shoots straight up toward infinity! ---
  if (tAddExp > 0.01) {
    g.bezier(
      [REVEAL_AX.px(1.06), REVEAL_AX.py(1.12)],
      [REVEAL_AX.px(1.45), REVEAL_AX.py(1.85)],
      [REVEAL_AX.px(1.75), REVEAL_AX.py(2.95)],
      [REVEAL_AX.px(1.98), REVEAL_AX.py(3.98)],
      P.coral,
      {st: 3.4, a: tAddExp * 0.94, t: tAddExp, arrow: true, dashed: true, glow: 12},
    );
    g.tex(`+\\alpha\\frac{dJ}{d\\theta} \\to +\\infty`, 1650, 245, 27, 'formula', {
      color: P.coral,
      a: tAddExp * 0.96,
      glow: 8,
    });
    safeText(g, '若相加：冲向无穷高处', 1650, 290, 20, 'gloss', {color: P.coral, a: tAddExp * 0.92});
  }

  bilingualAnchor(g, 'Subtract Gradient · Always Downhill', '减去梯度 · 左右两侧皆回谷底', 960, 822, intro * 0.92, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s09 · l02_19_learning_rate_alpha_role (1722f) — SHOWCASE #4!
// 1D parabola with 3 learning-rate trajectories (cyan crawling small, green smooth optimal, coral overshooting)
// + bottom exponential log-scale ruler 0.01 · 0.02 · 0.04 · 0.08 + feature scaling [-1, 1].
// ===========================================================================
const ALPHA_AX = createAxes2D({
  x0: 255,
  y0: 632,
  x1: 1665,
  y1: 176,
  xRange: [-2.45, 2.45],
  yRange: [0, 5.2],
});

/** Helper to draw a stepped parabola trajectory with smooth hopping arcs between consecutive iterates. */
function drawParabolaSteps(
  g: Stage,
  ax: Axes2D,
  thetas: readonly number[],
  progress: number,
  color: string,
  {a = 1, st = 3.0, glow = 10, arcLift = 26, main = false}: {a?: number; st?: number; glow?: number; arcLift?: number; main?: boolean} = {},
): void {
  if (a <= 0 || progress <= 0.004) return;
  const nHops = thetas.length - 1;
  const totalU = clamp(progress) * nHops;

  // Starting dot
  const sx0 = ax.px(thetas[0]);
  const sy0 = ax.py(thetas[0] * thetas[0]);
  drawGlowDot(g, sx0, sy0, 5.8, color, {a: a * 0.92, glow});

  for (let i = 0; i < nHops; i++) {
    const hopT = clamp(totalU - i);
    if (hopT <= 0.005) break;
    const xA = thetas[i];
    const xB = thetas[i + 1];
    const p0: Point = [ax.px(xA), ax.py(xA * xA)];
    const p1: Point = [ax.px(xB), ax.py(xB * xB)];
    const midX = (p0[0] + p1[0]) * 0.5;
    const midY = Math.min(p0[1], p1[1]) - arcLift;
    const c1: Point = [mix(p0[0], midX, 0.7), midY];
    const c2: Point = [mix(p1[0], midX, 0.7), midY];

    g.bezier(p0, c1, c2, p1, color, {
      st,
      a: a * 0.92,
      t: ease(hopT),
      arrow: true,
      glow,
      main,
    });
    if (hopT > 0.85) {
      const da = ease((hopT - 0.85) / 0.15);
      drawGlowDot(g, p1[0], p1[1], i === nHops - 1 ? 6.8 : 4.8, color, {a: a * da, glow});
    }
  }
}

function learningRateAlphaRole(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const wAlpha = on(b, 'alphaDef', 48);
  const tStep = on(b, 'stepSize', 56);
  const tScale = on(b, 'focus', 44);
  const tStart001 = on(b, 'start001', 44);
  const tGrid = on(b, 'grid', 88);
  const tSmall = on(b, 'tooSmall', 56);
  const tBig = on(b, 'tooBig', 64);

  // Top-left floating update rule spotlighting alpha
  if (wAlpha > 0.005) {
    g.tex(`\\theta := \\theta - \\textcolor{${P.gold}}{\\alpha}\\,\\frac{\\partial J}{\\partial \\theta}`, 340, 102, 36, 'formula', {
      a: clamp(wAlpha * 1.5),
      write: wAlpha,
      glow: 10,
    });
  }

  // Top-right feature scaling indicator `x_j in [-1, 1]` at `focus@780`
  if (tScale > 0.01) {
    g.tex(`x_j \\in \\textcolor{${P.cyan}}{[-1,\\; 1]}`, 1585, 96, 32, 'formula', {
      a: tScale,
      glow: 8,
    });
    bilingualAnchor(g, 'Feature Scaling', '特征缩放量级', 1585, 144, tScale * 0.9, {
      size: 20,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // Clean centered parabola axes & muted backdrop curve
  drawCenteredParabolaAxes(g, ALPHA_AX, {
    a: intro,
    xTicks: [-2, -1, 1, 2],
    yTicks: [1, 2, 3, 4],
    showZero: true,
    gridAlpha: 0.10,
    main: true,
  });
  drawCurve2D(g, ALPHA_AX, x => x * x, {
    color: P.blue,
    st: 3.0,
    a: intro * 0.72,
    glow: 6,
    xMin: -2.26,
    xMax: 2.26,
    main: true,
  });

  // Vertex green target
  drawRing(g, ALPHA_AX.px(0), ALPHA_AX.py(0), 11, P.green, {st: 2.2, a: intro * 0.85, glow: 10});

  // 1) Good learning rate (green smooth convergence, appears at `stepSize@324`)
  const goodProg = ease((b.frame - 324) / 140);
  const goodDim = mix(1, 0.72, clamp(tSmall * 0.5 + tBig * 0.5));
  if (tStep > 0.01) {
    drawParabolaSteps(g, ALPHA_AX, TRAJ_GOOD, goodProg, P.green, {
      a: tStep * goodDim,
      st: 3.4,
      glow: 12,
      arcLift: 24,
      main: true,
    });
    if (goodProg > 0.6) {
      safeText(g, 'α 恰当 · 顺滑收敛', ALPHA_AX.px(1.18), ALPHA_AX.py(0.45), 21, 'anchor', {
        color: P.green,
        a: ease((goodProg - 0.6) / 0.4) * goodDim,
      });
    }
  }

  // 2) Too small learning rate (cyan baby steps crawling down left rim, spotlights at `tooSmall@1404`)
  const smallProg = ease((b.frame - 1180) / 240);
  const smallA = Math.max(onAt(b, 1180, 48) * 0.65, tSmall);
  if (smallA > 0.01) {
    drawParabolaSteps(g, ALPHA_AX, TRAJ_SMALL, smallProg, P.cyan, {
      a: smallA * 0.95,
      st: 2.6,
      glow: mix(6, 14, tSmall),
      arcLift: 12,
      main: true,
    });
    safeText(g, 'α 过小 · 步幅微弱', 195, 376, 21, 'anchor', {
      color: P.cyan,
      a: smallA * 0.95,
      align: 'left',
    });
  }

  // 3) Too large learning rate (coral overshoot climbing higher and higher across axis at `tooBig@1506`)
  const bigProg = ease((b.frame - 1490) / 135);
  if (tBig > 0.01) {
    drawParabolaSteps(g, ALPHA_AX, TRAJ_DIVERGE, bigProg, P.coral, {
      a: tBig * 0.98,
      st: 3.6,
      glow: 14,
      arcLift: 34,
      main: true,
    });
    safeText(g, 'α 过大 · 跨底发散', 1808, 286, 21, 'anchor', {
      color: P.coral,
      a: tBig * 0.96,
      align: 'right',
    });
    g.tex(`\\textcolor{${P.coral}}{J(\\theta) \\uparrow}`, 1722, 336, 28, 'formula', {
      a: ease((tBig - 0.3) / 0.6),
      glow: 10,
    });
  }

  // --- BOTTOM EXPONENTIAL LOG-SCALE RULER: 0.01 · 0.02 · 0.04 · 0.08 ---
  const rulerA = Math.max(tScale * 0.45, tStart001);
  if (rulerA > 0.01) {
    const rx0 = 420;
    const rx1 = 1500;
    const ry = 746;

    // Base ruler track
    g.line([rx0 - 30, ry, rx1 + 45, ry], P.axis, 2.4, rulerA * 0.85, true, true);
    // Golden exponential sweep beam along the ruler as grid lights up
    const sweepEnd = mix(rx0, rx1, tGrid);
    if (tGrid > 0.01) {
      g.line([rx0, ry, sweepEnd, ry], P.gold, 3.6, rulerA * 0.95, false, false, false, 12);
    }

    // Left scale label
    g.tex(`\\textcolor{${P.gold}}{\\alpha}`, rx0 - 66, ry, 30, 'formula', {a: rulerA});

    ALPHA_RULER_GRID.forEach((item, i) => {
      const tx = mix(rx0, rx1, i / (ALPHA_RULER_GRID.length - 1));
      const lit = i === 0 ? tStart001 : ease((tGrid - (i - 0.5) / 3.2) / 0.38);
      const tickCol = i === 0 ? P.cyan : i === 1 || i === 2 ? P.green : P.coral;

      g.line([tx, ry - 10, tx, ry + 10], P.gloss, 2.0, rulerA * 0.85);
      if (lit > 0.01) {
        drawRing(g, tx, ry, 13, tickCol, {st: 2.4, a: lit * 0.92, glow: 10});
        drawGlowDot(g, tx, ry, 6.0, tickCol, {a: lit, glow: 12});
      }
      const [glossA, whiteA] = crossfade(lit);
      if (glossA > 0.005) {
        g.text(item.label, tx, ry + 34, 24, 'number', {
          color: P.gloss,
          a: rulerA * 0.72 * glossA,
        });
      }
      if (whiteA > 0.005) {
        g.text(item.label, tx, ry + 34, 24, 'number', {
          color: P.white,
          a: rulerA * whiteA,
          weight: 700,
        });
      }

      // Curved `×2` exponential doubling hop arcs between consecutive ruler stops
      if (i > 0) {
        const prevX = mix(rx0, rx1, (i - 1) / (ALPHA_RULER_GRID.length - 1));
        const arcT = ease((tGrid - (i - 1) / 3) / 0.35);
        if (arcT > 0.01) {
          g.bezier([prevX + 18, ry - 14], [mix(prevX, tx, 0.35), ry - 48], [mix(prevX, tx, 0.65), ry - 48], [tx - 18, ry - 14], P.gold, {
            st: 2.0,
            a: arcT * 0.82,
            t: arcT,
            arrow: true,
            glow: 6,
          });
          safeText(g, '×2', (prevX + tx) * 0.5, ry - 58, 20, 'number', {color: P.gold, a: arcT * 0.9});
        }
      }
    });

    bilingualAnchor(g, 'Exponential Grid · Learning Rate', '指数倍增试探网格 · 学习率', 960, 826, rulerA * 0.94, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s10 · l02_20_simultaneous_update_rule (1428f)
// Pure geometric vector timeline comparison (ZERO glass/dashboard cards!):
// Left: Simultaneous Update (Frozen Snapshot -> Parallel temp_j -> Golden Sync Gate -> New theta).
// Right: Serial Overwrite Bug (theta_0 new immediately polluting dJ/dtheta_1).
// Bottom: Derivative equation bridging naturally into calculus derivation (zero "Next:" / "Act 3"!).
// ===========================================================================
function simultaneousUpdateRule(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.5);
  const tParams = on(b, 'params', 44);
  const tSame = on(b, 'sameTime', 54);
  const tSync = on(b, 'syncWrite', 56);
  const tWrong = on(b, 'focus', 54);
  const tPollute = on(b, 'focus', 64, 72);
  const tReady = on(b, 'ready', 48);
  const wDeriv = on(b, 'calcDeriv', 48);

  const rowYs = [245, 395, 555] as const;

  // --- LEFT STAGE (x = 95..925): SIMULTANEOUS UPDATE (CORRECT) ---
  bilingualAnchor(g, 'Simultaneous Update', '同步更新', 475, 114, intro * 0.96, {
    size: 25,
    enColor: P.green,
    zhColor: P.white,
    weight: 700,
  });
  drawCheck(g, 718, 114, 15, P.green, {st: 3.4, a: intro * 0.95, glow: 10});

  // Column 1: Frozen Snapshot of Old Parameters theta_0, theta_1, ..., theta_n
  const colOldX = 165;
  if (tParams > 0.01) {
    drawBracket(g, colOldX - 52, rowYs[0] - 46, rowYs[2] + 46, 'left', {
      color: P.cyan,
      st: 2.4,
      a: tParams * 0.85,
      hook: 14,
      glow: 6,
      main: true,
    });
    drawBracket(g, colOldX + 52, rowYs[0] - 46, rowYs[2] + 46, 'right', {
      color: P.cyan,
      st: 2.4,
      a: tParams * 0.85,
      hook: 14,
      glow: 6,
      main: true,
    });
    safeText(g, '冻结快照', colOldX, rowYs[2] + 78, 20, 'gloss', {color: P.cyan, a: tParams * 0.9});
  }

  const oldTex = [
    {latex: `\\textcolor{${P.cyan}}{\\theta_0}`},
    {latex: `\\textcolor{${P.cyan}}{\\theta_1}`},
    {latex: `\\textcolor{${P.cyan}}{\\theta_n}`},
  ] as const;
  const tempTex = [
    {latex: `\\mathrm{temp}_0 := \\theta_0 - \\alpha \\frac{\\partial J}{\\partial \\theta_0}`},
    {latex: `\\mathrm{temp}_1 := \\theta_1 - \\alpha \\frac{\\partial J}{\\partial \\theta_1}`},
    {latex: `\\mathrm{temp}_n := \\theta_n - \\alpha \\frac{\\partial J}{\\partial \\theta_n}`},
  ] as const;
  const newTex = [
    {latex: `\\textcolor{${P.green}}{\\theta_0}`},
    {latex: `\\textcolor{${P.green}}{\\theta_1}`},
    {latex: `\\textcolor{${P.green}}{\\theta_n}`},
  ] as const;

  // Vertical ellipsis between row 1 and row 2
  for (const dyDot of [-14, 0, 14]) {
    g.dot(colOldX, 475 + dyDot, 2.6, P.gloss, intro * tParams * 0.7);
    if (tSame > 0.1) g.dot(475, 475 + dyDot, 2.6, P.gloss, tSame * 0.65);
    if (tSync > 0.1) g.dot(845, 475 + dyDot, 2.6, P.gloss, tSync * 0.7);
  }

  const colTempX = 475;
  const gateX = 720;
  const colNewX = 845;

  rowYs.forEach((ry, i) => {
    // Old snapshot node
    const nodeA = intro * mix(0.4, 1, tParams);
    drawRing(g, colOldX, ry, 28, P.cyan, {st: 2.4, a: nodeA, glow: 8, main: i === 0 || i === 2});
    g.tex(oldTex[i].latex, colOldX, ry, 27, 'formula', {a: nodeA});

    // Parallel frozen-snapshot arrows -> temp_j equations
    if (tSame > 0.01) {
      g.bezier([colOldX + 58, ry], [colOldX + 100, ry], [260, ry], [292, ry], P.cyan, {
        st: 2.4,
        a: tSame * 0.85,
        t: tSame,
        arrow: true,
        glow: 6,
      });
      g.tex(tempTex[i].latex, colTempX, ry, 27, 'formula', {
        color: P.white,
        a: tSame * 0.96,
      });
    }

    // Simultaneous write arrows crossing the Golden Sync Gate -> new theta_j
    if (tSync > 0.01) {
      g.bezier([664, ry], [705, ry], [765, ry], [colNewX - 36, ry], P.green, {
        st: 2.8,
        a: tSync * 0.95,
        t: tSync,
        arrow: true,
        glow: 10,
      });
      drawRing(g, colNewX, ry, 28, P.green, {st: 2.6, a: tSync, glow: 12, main: i === 0 || i === 2});
      g.tex(newTex[i].latex, colNewX, ry, 27, 'formula', {a: tSync, glow: 8});
    }
  });

  // Glowing Vertical Golden Sync Gate (locks all updates to the exact same timestep!)
  if (tSame > 0.1) {
    const gateA = ease((tSame - 0.1) / 0.6);
    g.line([gateX, rowYs[0] - 58, gateX, rowYs[2] + 58], P.gold, mix(2.4, 3.8, tSync), gateA * mix(0.55, 0.96, tSync), false, true, false, mix(6, 16, tSync));
    safeText(g, '同步闸门', gateX, rowYs[2] + 78, 20, 'gloss', {color: P.gold, a: gateA * 0.94});
  }
  if (tSync > 0.2) {
    safeText(g, '同步写入', colNewX, rowYs[2] + 78, 20, 'gloss', {color: P.green, a: ease((tSync - 0.2) / 0.6) * 0.94});
  }

  // Subtle vertical divider between Left (Correct Sync) and Right (Incorrect Serial)
  if (tWrong > 0.01) {
    g.line([960, 128, 960, 648], P.axis, 1.5, tWrong * 0.42, false, false, true);
  }

  // --- RIGHT STAGE (x = 1020..1830): INCORRECT SERIAL OVERWRITE (POLLUTED GRADIENT) ---
  if (tWrong > 0.01) {
    const rx = 1425;
    bilingualAnchor(g, 'Serial Overwrite', '错误串行覆盖', rx - 24, 114, tWrong * 0.94, {
      size: 25,
      enColor: P.coral,
      zhColor: P.gloss,
      weight: 700,
    });
    drawCross(g, rx + 218, 114, 14, P.coral, {st: 3.4, a: tWrong * 0.95, glow: 10});

    // Row 0: theta_0 immediately overwritten in-place!
    g.tex(`\\textcolor{${P.coral}}{\\theta_0^{\\mathrm{new}}} \\;:=\\; \\theta_0 - \\alpha\\frac{\\partial J}{\\partial \\theta_0}`, rx, rowYs[0], 30, 'formula', {
      a: tWrong * 0.95,
      glow: 6,
    });

    // Row 1: theta_1 gradient accidentally reads the ALREADY-OVERWRITTEN theta_0^new!
    g.tex(`\\theta_1 \\;:=\\; \\theta_1 - \\alpha\\frac{\\partial J(\\textcolor{${P.coral}}{\\theta_0^{\\mathrm{new}}},\\, \\theta_1, \\dots)}{\\partial \\theta_1}`, rx, rowYs[1] + 22, 29, 'formula', {
      a: tWrong * 0.95,
    });

    // Dashed coral pollution arc plunging from theta_0^new directly into theta_1's partial derivative!
    if (tPollute > 0.01) {
      g.bezier(
        [rx - 105, rowYs[0] + 24],
        [rx - 125, rowYs[0] + 104],
        [rx + 26, rowYs[1] - 68],
        [rx + 46, rowYs[1] - 26],
        P.coral,
        {st: 3.2, a: tPollute * 0.95, t: tPollute, arrow: true, dashed: true, glow: 12, main: true},
      );
      drawRing(g, rx + 54, rowYs[1] + 2, 34, P.coral, {st: 2.2, a: tPollute * 0.85, glow: 10});
      safeText(g, '立刻覆盖 → 污染后续偏导！', rx, rowYs[2] - 24, 22, 'anchor', {
        color: P.coral,
        a: tPollute * 0.96,
      });
      bilingualAnchor(g, 'Mixed Timesteps', '新旧参数混用失真', rx, rowYs[2] + 36, tPollute * 0.88, {
        size: 21,
        enColor: P.coral,
        zhColor: P.gloss,
      });
    }
  }

  // --- BOTTOM BRIDGE: Ready to Differentiate J(theta) (pure mathematical transition, ZERO "Next:"!) ---
  if (tReady > 0.01) {
    g.line([280, 682, 1640, 682], P.axis, 1.3, tReady * 0.42);
    if (wDeriv > 0.005) {
      g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}} \\textcolor{${P.coral}}{J(\\theta)} = \\frac{\\partial}{\\partial \\textcolor{${P.gold}}{\\theta_j}} \\!\\left[\\,\\frac{1}{2}\\sum_{i=1}^{m}\\left(\\textcolor{${P.green}}{h_\\theta(x^{(i)})} - \\textcolor{${P.cyan}}{y^{(i)}}\\right)^2\\,\\right]`, 960, 774, 34, 'formula', {
        a: clamp(wDeriv * 1.5),
        write: wDeriv,
        glow: 10,
      });
    }
  }
}

const scenes: Record<string, Draw> = {
  l02_11_residual_squares: residualSquares,
  l02_12_half_factor_cost_function: halfFactorCostFunction,
  l02_13_dual_space_bowl_link: dualSpaceBowlLink,
  l02_14_gradient_descent_intuition: gradientDescentIntuition,
  l02_15_local_vs_global_minima: localVsGlobalMinima,
  l02_16_assignment_vs_equality: assignmentVsEquality,
  l02_17_why_subtract_gradient_question: whySubtractGradientQuestion,
  l02_18_sign_check_parabola_reveal: signCheckParabolaReveal,
  l02_19_learning_rate_alpha_role: learningRateAlphaRole,
  l02_20_simultaneous_update_rule: simultaneousUpdateRule,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
