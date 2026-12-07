// CS229 L17 · Act 5 (s41..s50): The Log-Derivative Trick & Deriving REINFORCE
// True 3B1B v4 Gold Standard: pure #000000 velvet black, zero CJK on canvas, zero camera jitter,
// zero text clutter, bespoke geometric & 3D (cinema3d.ts) choreography synced to word-timings.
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
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  off,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Subtle outlined stage rail (zero g.glass(), pure crisp geometric framing).
function drawFrame(
  g: Stage,
  box: [number, number, number, number],
  line: string,
  {a = 1, st = 2, dashed = false, glow = 0, main = true}: {
    a?: number;
    st?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  g.rect(box, line, st, a, main, dashed, glow);
}

// Smooth vector arrow with glowing head in 2D.
function drawVec2D(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  {st = 3.2, a = 1, glow = 10, main = true, dashed = false}: {
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 2) return;
  g.line([x0, y0, x1, y1], color, st, a, true, main, dashed, glow);
}

// Project a 3D vector arrow with a crisp screen-space arrowhead.
function drawVec3D(
  g: Stage,
  cam: Cam3D,
  p0: Vec3,
  p1: Vec3,
  color: string,
  {st = 3.6, a = 1, glow = 12, main = true, dashed = false}: {
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const a0 = cam.project(p0);
  const a1 = cam.project(p1);
  if (!a0.visible || !a1.visible) return;
  if (Math.hypot(a1.x - a0.x, a1.y - a0.y) < 2) return;
  g.line([a0.x, a0.y, a1.x, a1.y], color, st, a, true, main, dashed, glow);
}

// Gaussian bump helper for smooth probability densities.
function gauss(x: number, mu: number, sig: number): number {
  const z = (x - mu) / sig;
  return Math.exp(-0.5 * z * z);
}

// ---------------------------------------------------------------------------
// s41: Explicit Integral & Fixed Measure d\tau
// ---------------------------------------------------------------------------
function s41(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 32);
  const wEq1 = onAt(b, 18, 42);
  const swapInt = on(b, 'focus', 48);
  const [eq1Out, eq2In] = phaseSwap(swapInt);
  const barsT = on(b, 'focus', 56, 20);
  const changedT = on(b, 'changed', 44);
  const lebT = on(b, 'lebesgue', 48);
  const zeroT = on(b, 'zeroDep', 42);

  // Deterministic parameter shift during [lebesgue..zeroDep+110] to illustrate fixed d\tau measure.
  const thetaShift =
    0.58 * ease((b.frame - 1932) / 140) - 0.34 * ease((b.frame - 2160) / 130);

  // Top Hero Equation Zone (y = 138)
  if (eq1Out > 0.01 && wEq1 > 0.01) {
    g.tex(
      `\\eta(\\theta) = \\mathbb{E}_{\\tau \\sim \\textcolor{${P.coral}}{P_{\\theta}}}\\![\\textcolor{${P.green}}{f(\\tau)}]`,
      960,
      138,
      48,
      'formula',
      {a: intro * eq1Out, write: wEq1, glow: 6},
    );
  }
  if (eq2In > 0.01) {
    g.tex(
      `\\eta(\\theta) = \\textcolor{${P.cyan}}{\\int} \\textcolor{${P.coral}}{P_{\\theta}(\\tau)}\\, \\textcolor{${P.green}}{f(\\tau)}\\, \\textcolor{${P.cyan}}{d\\tau}`,
      960,
      138,
      48,
      'formula',
      {a: eq2In, write: 1, glow: 8 * clamp(0.4 + 0.6 * lebT)},
    );
  }

  // Sparse label tags flanking top equation
  safeText(g, 'Explicit Integral', 210, 128, 22, 'anchor', {
    color: P.cyan,
    a: 0.9 * eq2In,
    align: 'left',
  });
  if (lebT > 0.01) {
    safeText(g, 'Fixed Measure', 1710, 128, 22, 'anchor', {
      color: P.cyan,
      a: 0.92 * lebT,
      align: 'right',
    });
  }

  // Main 2D Trajectory-Space Lebesgue Integration Stage (x: 190..1730, y: 270..765)
  const ax = createAxes2D({
    x0: 210,
    y0: 745,
    x1: 1710,
    y1: 280,
    xRange: [0, 10],
    yRange: [0, 1.35],
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    yTicks: [0.4, 0.8, 1.2],
    xFmt: (v) => String(v),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: mix(0.12, 0.24, lebT),
    axisColor: P.gloss,
    xGlowColor: P.cyan,
    xGlow: 0.85 * lebT,
    main: true,
  });

  // Density P_\theta(\tau) & Payoff f(\tau) functions
  const pFn = (u: number) =>
    0.72 * gauss(u, 4.2 + thetaShift, 1.45) +
    0.34 * gauss(u, 7.1 + thetaShift * 0.7, 1.15);
  const fFn = (u: number) =>
    0.38 + 0.44 * Math.sin(0.55 * u - 0.6) + 0.24 * Math.cos(0.95 * u - 1.2);

  // Discrete Lebesgue measure slabs d\tau along the trajectory axis
  const bins = 30;
  const binW = (ax.x1 - ax.x0) / bins;
  for (let i = 0; i < bins; i++) {
    const u0 = (i / bins) * 10;
    const uc = ((i + 0.5) / bins) * 10;
    const pVal = pFn(uc);
    const fVal = fFn(uc);
    const prod = pVal * fVal * 1.15;
    const sx = ax.px(u0);

    // Subtle coral density slab
    const pTop = ax.py(pVal * intro);
    const pH = Math.max(0, ax.y0 - pTop);
    if (pH > 1) {
      g.gradRect([sx + 2, pTop, binW - 4, pH], P.coral, P.purple, {
        dir: 'y',
        line: P.coral,
        st: 0.9,
        a: intro * mix(0.28, 0.16, barsT),
        main: false,
      });
    }

    // Gold integrand product bars P_\theta(\tau) f(\tau) d\tau
    if (barsT > 0.01) {
      const barH = Math.max(0, ax.y0 - ax.py(prod * barsT));
      if (barH > 1) {
        g.gradRect([sx + 5, ax.y0 - barH, binW - 10, barH], P.gold, P.cyan, {
          dir: 'y',
          line: P.gold,
          st: 1.2,
          a: barsT * 0.52,
          main: true,
        });
      }
    }

    // Rock-solid fixed measure vertical ticks d\tau illuminated at `lebesgue`
    if (lebT > 0.01) {
      g.line([sx, ax.y0 - 9, sx, ax.y0 + 11], P.cyan, 1.8, lebT * 0.85, false, false, false, 6);
    }
  }

  // Smooth continuous curves
  drawCurve2D(g, ax, pFn, {
    color: P.coral,
    st: 3.8,
    a: intro,
    t: onAt(b, 10, 48),
    glow: 10,
    main: true,
  });
  drawCurve2D(g, ax, fFn, {
    color: P.green,
    st: 3.4,
    a: intro * 0.92,
    t: onAt(b, 36, 48),
    glow: 8,
    dashed: false,
    main: true,
  });

  // Curve math tags cleanly positioned
  g.tex(`P_{\\theta}(\\tau)`, ax.px(4.2 + thetaShift), ax.py(pFn(4.2 + thetaShift)) - 34, 28, 'formula', {
    color: P.coral,
    a: intro,
  });
  g.tex(`f(\\tau)`, ax.px(8.55), ax.py(fFn(8.55)) - 32, 28, 'formula', {
    color: P.green,
    a: intro,
  });
  if (barsT > 0.02) {
    g.tex(`P_{\\theta}(\\tau)\\,f(\\tau)\\,d\\tau`, ax.px(6.6), ax.py(0.16), 25, 'formula', {
      color: P.gold,
      a: barsT * 0.95,
      glow: 6,
    });
  }

  // Axis symbol and fixed measure callout below axis (strictly y <= 840)
  g.tex(`\\tau \\in \\mathcal{T}`, ax.x1 + 36, ax.y0 + 2, 26, 'formula', {
    color: P.gloss,
    a: intro,
    align: 'left',
  });

  // Cyan fixed-measure bracket under [3.5..6.5] highlighting d\tau independence
  if (changedT > 0.01) {
    const bx0 = ax.px(3.0);
    const bx1 = ax.px(7.0);
    const by = 805;
    g.line([bx0, by, bx1, by], P.cyan, 2.4, changedT * 0.9, false, true, false, 8 * lebT);
    g.line([bx0, by - 10, bx0, by + 6], P.cyan, 2.2, changedT * 0.9);
    g.line([bx1, by - 10, bx1, by + 6], P.cyan, 2.2, changedT * 0.9);
    g.tex(`d\\tau`, (bx0 + bx1) * 0.5, by + 30, 28, 'formula', {
      color: P.cyan,
      a: changedT,
      glow: 8 * lebT,
    });
  }

  if (zeroT > 0.01) {
    g.tex(`\\nabla_{\\theta}(d\\tau) = 0`, 1510, 825, 26, 'formula', {
      color: P.cyan,
      a: zeroT,
      glow: 8,
    });
  }
}

// ---------------------------------------------------------------------------
// s42: Swap Gradient & Integral; Constant f(\tau)
// ---------------------------------------------------------------------------
function s42(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 30);
  const wEq1 = onAt(b, 14, 40);
  const hopT = on(b, 'interchange', 44);
  const pushT = on(b, 'pushIn', 46);
  const constT = on(b, 'payoffConst', 44);
  const cleanT = on(b, 'cleanForm', 46);

  const [eq1Out, eq2In] = phaseSwap(pushT);
  const [eq2Out, eq3In] = phaseSwap(cleanT);

  // Upper Hero Equation Rail (x: 190..1730, y: 112..295)
  drawFrame(g, [190, 108, 1540, 174], P.axis, {a: intro * 0.45, st: 1.4, main: true});

  if (eq1Out > 0.01 && wEq1 > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\nabla_{\\theta}} \\Big( \\textcolor{${P.cyan}}{\\int} \\textcolor{${P.coral}}{P_{\\theta}(\\tau)}\\, \\textcolor{${P.green}}{f(\\tau)}\\, \\textcolor{${P.cyan}}{d\\tau} \\Big)`,
      960,
      194,
      44,
      'formula',
      {a: intro * eq1Out, write: wEq1, glow: 6},
    );
    // Curved gold hop arrow showing \nabla_\theta passing inside \int
    if (hopT > 0.01) {
      g.bezier(
        [705, 148],
        [750, 96],
        [818, 96],
        [858, 148],
        P.gold,
        {st: 3.0, a: hopT * eq1Out, t: hopT, arrow: true, glow: 10},
      );
    }
  }

  const eq2A = eq2In * eq2Out;
  if (eq2A > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\nabla_{\\theta}} \\eta(\\theta) = \\textcolor{${P.cyan}}{\\int} \\textcolor{${P.gold}}{\\nabla_{\\theta}}\\big[\\textcolor{${P.coral}}{P_{\\theta}(\\tau)}\\, \\textcolor{${P.green}}{f(\\tau)}\\big]\\, \\textcolor{${P.cyan}}{d\\tau}`,
      960,
      194,
      44,
      'formula',
      {a: eq2A, write: 1, glow: 7},
    );
    if (constT > 0.01) {
      // Green lock bracket under f(\tau)
      g.line([1160, 246, 1265, 246], P.green, 2.4, constT * eq2A, false, false, false, 8);
      g.tex(`\\nabla_{\\theta} f(\\tau) = 0`, 1212, 268, 22, 'formula', {
        color: P.green,
        a: constT * eq2A,
      });
    }
  }

  if (eq3In > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\nabla_{\\theta}} \\eta(\\theta) = \\textcolor{${P.cyan}}{\\int} \\big(\\textcolor{${P.gold}}{\\nabla_{\\theta}} \\textcolor{${P.coral}}{P_{\\theta}(\\tau)}\\big)\\, \\textcolor{${P.green}}{f(\\tau)}\\, \\textcolor{${P.cyan}}{d\\tau}`,
      960,
      194,
      46,
      'formula',
      {a: eq3In, write: 1, glow: 10},
    );
  }

  // Minimal phase corner labels
  const [lbl1, lbl2] = crossfade(constT);
  safeText(g, 'Swap Gradient & Integral', 225, 134, 21, 'anchor', {
    color: P.gold,
    a: intro * lbl1 * 0.9,
    align: 'left',
  });
  safeText(g, 'Constant Payoff', 225, 134, 21, 'anchor', {
    color: P.green,
    a: intro * lbl2 * 0.92,
    align: 'left',
  });

  // Lower Twin Analytical Plots (y: 380..790, main: true)
  // Left Plot: Density Sensitivity \nabla_\theta P_\theta(\tau)
  const axL = createAxes2D({
    x0: 210,
    y0: 760,
    x1: 890,
    y1: 390,
    xRange: [0, 10],
    yRange: [-0.35, 1.05],
  });
  drawAxes2D(g, axL, {
    a: intro,
    xTicks: [2, 4, 6, 8],
    yTicks: [0, 0.5, 1.0],
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });

  // Zero line inside left plot
  g.line([axL.x0, axL.py(0), axL.x1, axL.py(0)], P.axis, 1.4, intro * 0.7, false, false, true);

  const dTheta = 0.55 * ease((b.frame - 320) / 140);
  const pBase = (u: number) => 0.85 * gauss(u, 4.8, 1.55);
  const pPert = (u: number) => 0.85 * gauss(u, 4.8 + dTheta, 1.55);
  const dpFn = (u: number) => (pPert(u) - pBase(u)) * 1.45;

  drawCurve2D(g, axL, pBase, {color: P.coral, st: 3.4, a: intro * 0.9, glow: 8, main: true});
  if (hopT > 0.01) {
    drawCurve2D(g, axL, pPert, {
      color: P.gold,
      st: 2.6,
      a: hopT * 0.85,
      dashed: true,
      glow: 6,
      main: false,
    });
  }

  // Signed derivative bars \nabla_\theta P_\theta(\tau)
  if (pushT > 0.01) {
    const nBars = 22;
    const bw = (axL.x1 - axL.x0) / nBars;
    const yZero = axL.py(0);
    for (let i = 0; i < nBars; i++) {
      const uc = ((i + 0.5) / nBars) * 10;
      const dv = dpFn(uc) * pushT;
      const yTip = axL.py(dv);
      const sx = axL.px((i / nBars) * 10) + 4;
      const col = dv >= 0 ? P.gold : P.coral;
      const top = Math.min(yZero, yTip);
      const h = Math.abs(yTip - yZero);
      if (h > 1.5) {
        g.data([sx, top, bw - 8, h], col, pushT * 0.62, 4);
      }
    }
    drawCurve2D(g, axL, dpFn, {color: P.gold, st: 3.2, a: pushT, glow: 10, main: false});
  }

  g.tex(`\\nabla_{\\theta} P_{\\theta}(\\tau) \\neq 0`, 550, 354, 28, 'formula', {
    color: P.gold,
    a: intro * clamp(0.45 + 0.55 * pushT),
  });
  safeText(g, 'Depends on Weights', 550, 818, 22, 'anchor', {color: P.coral, a: intro * 0.9});

  // Right Plot: Invariant Payoff f(\tau)
  const axR = createAxes2D({
    x0: 1030,
    y0: 760,
    x1: 1710,
    y1: 390,
    xRange: [0, 10],
    yRange: [0, 1.2],
  });
  drawAxes2D(g, axR, {
    a: intro,
    xTicks: [2, 4, 6, 8],
    yTicks: [0, 0.5, 1.0],
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    yGlowColor: P.green,
    yGlow: 0.65 * constT,
    main: true,
  });

  const payoffFn = (u: number) => 0.45 + 0.38 * Math.sin(0.62 * u - 0.5) + 0.2 * Math.cos(1.1 * u);
  drawCurve2D(g, axR, payoffFn, {
    color: P.green,
    st: 3.8,
    a: intro,
    glow: mix(8, 16, constT),
    main: true,
  });

  // Deterministic \theta-slider bar inside right panel proving f(\tau) stays frozen
  const sliderPos = ease((b.frame - 1140) / 260) - 0.5 * ease((b.frame - 1460) / 180);
  const slX0 = 1150;
  const slX1 = 1590;
  const slY = 445;
  if (constT > 0.01) {
    g.line([slX0, slY, slX1, slY], P.axis, 3, constT * 0.85);
    const knobX = mix(slX0 + 40, slX1 - 40, clamp(0.2 + 0.75 * sliderPos));
    drawGlowDot(g, knobX, slY, 9, P.gold, {a: constT, glow: 12});
    g.tex(`\\theta`, knobX, slY - 26, 24, 'formula', {color: P.gold, a: constT});
  }

  g.tex(`\\nabla_{\\theta} f(\\tau) = 0`, 1370, 354, 28, 'formula', {
    color: P.green,
    a: intro * clamp(0.45 + 0.55 * constT),
    glow: 8 * constT,
  });
  safeText(g, 'Invariant Payoff', 1370, 818, 22, 'anchor', {color: P.green, a: intro * 0.9});
}

// ---------------------------------------------------------------------------
// s43: Intractable Trajectory Integral vs. Missing Bare Density P_\theta(\tau)
// ---------------------------------------------------------------------------
function s43(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 30);
  const wTop = onAt(b, 14, 42);
  const exactT = on(b, 'exact', 42);
  const roadT = on(b, 'roadblock', 48);
  const sampT = on(b, 'sampling', 46);
  const missT = on(b, 'missingP', 46);

  // Top Hero Equation (y = 114)
  if (wTop > 0.01) {
    g.tex(
      `\\nabla_{\\theta}\\eta(\\theta) = \\int \\textcolor{${P.coral}}{\\big(\\nabla_{\\theta} P_{\\theta}(\\tau)\\big)}\\, \\textcolor{${P.green}}{f(\\tau)}\\, d\\tau`,
      960,
      114,
      44,
      'formula',
      {a: intro, write: wTop, glow: 6},
    );
  }
  if (missT > 0.01) {
    // Coral dashed highlight box around (\nabla_\theta P_\theta(\tau))
    drawFrame(g, [805, 70, 270, 86], P.coral, {
      a: missT * 0.95,
      st: 2.6,
      dashed: true,
      glow: 10,
      main: false,
    });
  }

  // Left Half: 3D Receding Combinatorial Trajectory Lattice via cinema3d.ts (x: 110..980, y: 230..815)
  const yaw = mix(-0.56, -0.44, roadT);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.8,
    cx: 530,
    cy: 495,
    scale: 740,
    target: [0, 0, 0.25],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.85, 1.85],
    yRange: [-1.6, 1.6],
    z: -0.2,
    stepX: 0.62,
    stepY: 0.54,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * mix(0.26, 0.42, roadT),
    borderAlpha: intro * 0.65,
    main: true,
  });

  // Exponential branching trajectory fan in 3D from origin s_0 = (-1.9, 0, 0.1)
  const layers = [
    [[-1.9, 0, 0.15]] as Vec3[],
    [
      [-0.7, -0.75, 0.45],
      [-0.7, 0.05, 0.55],
      [-0.7, 0.85, 0.35],
    ] as Vec3[],
    [
      [0.55, -1.35, 0.65],
      [0.55, -0.75, 0.8],
      [0.55, -0.15, 0.5],
      [0.55, 0.45, 0.9],
      [0.55, 1.0, 0.6],
      [0.55, 1.45, 0.4],
    ] as Vec3[],
    [
      [1.8, -1.65, 0.8],
      [1.8, -1.25, 0.95],
      [1.8, -0.85, 0.6],
      [1.8, -0.45, 1.1],
      [1.8, -0.05, 0.75],
      [1.8, 0.35, 1.05],
      [1.8, 0.75, 0.65],
      [1.8, 1.15, 0.9],
      [1.8, 1.55, 0.55],
    ] as Vec3[],
  ];

  // Draw dense branching web rising smoothly at roadblock
  const webA = intro * mix(0.28, 0.78, roadT);
  for (let l = 0; l < layers.length - 1; l++) {
    const src = layers[l];
    const dst = layers[l + 1];
    for (let i = 0; i < src.length; i++) {
      for (let j = 0; j < dst.length; j++) {
        if (Math.abs(src[i][1] - dst[j][1]) <= 0.92) {
          const [c1, c2] = crossfade(roadT);
          drawCurve3D(g, cam, [src[i], dst[j]], P.blue, {st: 1.5, a: webA * c1 * 0.7, main: false});
          drawCurve3D(g, cam, [src[i], dst[j]], P.coral, {st: 1.6, a: webA * c2 * 0.52, main: false});
        }
      }
    }
  }
  const [nodeC1, nodeC2] = crossfade(roadT);
  for (let l = 0; l < layers.length; l++) {
    for (const pt of layers[l]) {
      const pr = cam.project(pt);
      if (pr.visible) {
        const nr = l === 0 ? 7 : 4.2;
        if (nodeC1 > 0.01) g.dot(pr.x, pr.y, nr, P.lightCyan, webA * 0.85 * nodeC1, true);
        if (nodeC2 > 0.01) g.dot(pr.x, pr.y, nr, P.purple, webA * 0.85 * nodeC2, true);
      }
    }
  }

  // Highlight one single tractable trajectory \tau with glowing cyan & f(\tau)
  const heroPath: Vec3[] = [layers[0][0], layers[1][1], layers[2][3], layers[3][5]];
  drawCurve3D(g, cam, heroPath, P.cyan, {
    st: 4.2,
    a: intro * clamp(0.4 + 0.6 * exactT) * mix(1, 0.55, roadT),
    glow: 14,
    main: true,
  });
  for (const pt of heroPath) {
    const pr = cam.project(pt);
    if (pr.visible) {
      drawGlowDot(g, pr.x, pr.y, 7, P.cyan, {a: intro * clamp(0.5 + 0.5 * exactT), glow: 10});
    }
  }

  const endHero = cam.project(heroPath[3]);
  if (exactT > 0.01 && endHero.visible) {
    g.tex(`f(\\tau)`, endHero.x + 42, endHero.y - 12, 26, 'formula', {
      color: P.green,
      a: exactT * mix(1, 0.7, roadT),
    });
  }

  // Astronomical count badge on left stage
  if (roadT > 0.01) {
    g.tex(`|\\mathcal{S}|^T\\,|\\mathcal{A}|^T`, 530, 268, 34, 'formula', {
      color: P.coral,
      a: roadT,
      glow: 10,
    });
    drawCross(g, 330, 268, 16, P.coral, {a: roadT, glow: 8});
    safeText(g, 'Intractable Integral', 530, 816, 23, 'anchor', {color: P.coral, a: roadT});
  } else {
    safeText(g, 'Trajectory Space', 530, 816, 23, 'anchor', {color: P.gloss, a: intro * 0.85});
  }

  // Right Half: Clean Contrast — Required Sampling Form vs. Current Integrand (x: 1050..1820, y: 245..790)
  const rx = 1060;
  const rw = 745;

  // Upper Box: Required Monte Carlo Form (Cyan)
  const cardTopA = intro * clamp(0.28 + 0.72 * sampT);
  drawFrame(g, [rx, 255, rw, 222], P.cyan, {
    a: cardTopA,
    st: 2.4,
    glow: 10 * sampT,
    main: true,
  });
  safeText(g, 'Sampling Requirement', rx + 30, 294, 22, 'anchor', {
    color: P.cyan,
    a: cardTopA,
    align: 'left',
  });
  g.tex(
    `\\int \\textcolor{${P.cyan}}{P_{\\theta}(\\tau)} \\cdot \\textcolor{${P.gold}}{[\\,\\text{vector}\\,]}\\, d\\tau`,
    rx + rw * 0.5,
    378,
    36,
    'formula',
    {a: cardTopA, write: 1, glow: 6 * sampT},
  );
  g.tex(`= \\mathbb{E}_{\\tau \\sim P_{\\theta}}[\\,\\text{vector}\\,]`, rx + rw * 0.5, 440, 27, 'formula', {
    color: P.lightCyan,
    a: sampT,
  });

  // Lower Box: Current Integrand (Coral Dashed)
  const cardBotA = intro * clamp(0.45 + 0.55 * missT);
  drawFrame(g, [rx, 545, rw, 222], P.coral, {
    a: cardBotA,
    st: 2.6,
    dashed: true,
    glow: 12 * missT,
    main: true,
  });
  safeText(g, 'Missing Density', rx + 30, 584, 22, 'anchor', {
    color: P.coral,
    a: cardBotA,
    align: 'left',
  });
  g.tex(
    `\\int \\textcolor{${P.coral}}{\\nabla_{\\theta} P_{\\theta}(\\tau)} \\cdot \\textcolor{${P.green}}{f(\\tau)}\\, d\\tau`,
    rx + rw * 0.5,
    668,
    36,
    'formula',
    {a: cardBotA, write: 1, glow: 8 * missT},
  );
  g.tex(`\\nabla_{\\theta} P_{\\theta}(\\tau) \\neq P_{\\theta}(\\tau)`, rx + rw * 0.5, 730, 27, 'formula', {
    color: P.coral,
    a: missT,
  });

  // Vertical mismatch bridge between the two cards
  if (sampT > 0.01) {
    const mx = rx + rw * 0.36;
    g.line([mx, 478, mx, 544], P.gold, 2.4, sampT * 0.9, true, false, true, 8 * missT);
  }
}

// ---------------------------------------------------------------------------
// s44: Question #4 (kind: "question", holdFrames: 180)
// CRITICAL: Keep (880..1040, 770..885) 100% SPOTLESS PURE BLACK for the gold timer arc!
// All geometry stays strictly above y = 740.
// ---------------------------------------------------------------------------
function s44(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 30);
  const wHero = onAt(b, 18, 44);
  const blockT = on(b, 'blocked', 42);
  const bareT = on(b, 'wantBare', 46);
  const mcT = on(b, 'monteCarlo', 48);
  const askT = on(b, 'askQ', 46);

  // Top Center Hero Pivot Frame (x: 240..1680, y: 92..302, main: true)
  drawFrame(g, [240, 92, 1440, 210], P.gold, {
    a: intro * clamp(0.45 + 0.55 * askT),
    st: 2.4,
    glow: 12 * askT,
    main: true,
  });

  safeText(g, 'Calculus Identity', 960, 128, 22, 'anchor', {
    color: P.gold,
    a: intro * clamp(0.55 + 0.45 * askT),
  });

  // Main Question Identity Equation with geometric placeholder \square (NO duplicate '?')
  if (wHero > 0.01) {
    g.tex(
      `\\textcolor{${P.coral}}{\\nabla_{\\theta} P_{\\theta}(\\tau)} = \\textcolor{${P.cyan}}{P_{\\theta}(\\tau)} \\cdot \\; \\textcolor{${P.gold}}{\\square}`,
      960,
      216,
      58,
      'formula',
      {a: intro, write: wHero, glow: 10 * askT},
    );
  }

  // Luminous target box symmetrically framing the \square slot on the right of the equation
  if (askT > 0.01) {
    drawFrame(g, [1164, 174, 74, 74], P.gold, {
      a: askT * 0.9,
      st: 2.6,
      dashed: true,
      glow: 14,
      main: false,
    });
  }

  // Lower Bridge: Left (Blocked Integral) ---> Right (Restored Monte Carlo Sampling)
  // Strictly bounded inside y ∈ [370..730] so y >= 760 is 100% pure #000000 black!
  const leftBox: [number, number, number, number] = [150, 385, 620, 335];
  drawFrame(g, leftBox, P.coral, {
    a: intro * clamp(0.35 + 0.65 * blockT),
    st: 2.2,
    dashed: true,
    glow: 6 * blockT,
    main: true,
  });
  safeText(g, 'Blocked Integral', 460, 428, 23, 'anchor', {
    color: P.coral,
    a: intro * clamp(0.45 + 0.55 * blockT),
  });
  g.tex(
    `\\int \\textcolor{${P.coral}}{\\nabla_{\\theta} P_{\\theta}(\\tau)}\\, \\textcolor{${P.green}}{f(\\tau)}\\, d\\tau`,
    460,
    522,
    34,
    'formula',
    {a: intro * clamp(0.45 + 0.55 * blockT), write: 1},
  );
  // Subtle non-density signed curve inside left box (y: 595..695)
  const ptsNeg: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const x = mix(220, 700, u);
    const s = (u - 0.5) * 4.5;
    const y = 648 - 44 * (-s * Math.exp(-0.5 * s * s));
    ptsNeg.push([x, y]);
  }
  g.line([220, 648, 700, 648], P.axis, 1.4, intro * 0.6, false, false, true);
  g.path(ptsNeg, P.coral, 3.0, intro * clamp(0.4 + 0.6 * blockT), false, false, 6);

  // Right Box: Restored Sampling Form (x: 1150..1770, y: 385..720)
  const rightBox: [number, number, number, number] = [1150, 385, 620, 335];
  drawFrame(g, rightBox, P.cyan, {
    a: intro * clamp(0.35 + 0.65 * bareT),
    st: 2.4,
    glow: 10 * mcT,
    main: true,
  });
  safeText(g, 'Restore Sampling Form', 1460, 428, 23, 'anchor', {
    color: P.cyan,
    a: intro * clamp(0.45 + 0.55 * bareT),
  });
  g.tex(
    `\\mathbb{E}_{\\tau \\sim \\textcolor{${P.cyan}}{P_{\\theta}}}\\!\\big[\\,\\textcolor{${P.gold}}{\\square} \\cdot \\textcolor{${P.green}}{f(\\tau)}\\,\\big]`,
    1460,
    522,
    34,
    'formula',
    {a: intro * clamp(0.45 + 0.55 * bareT), write: 1, glow: 6 * mcT},
  );

  // Monte Carlo rollout rays fanning from a cyan policy hub inside right box (y: 595..695)
  const hubX = 1235;
  const hubY = 648;
  drawGlowDot(g, hubX, hubY, 8, P.cyan, {a: intro * clamp(0.4 + 0.6 * mcT), glow: 10});
  const rayEnds: [number, number, string][] = [
    [1685, 594, P.green],
    [1705, 622, P.cyan],
    [1710, 650, P.lightCyan],
    [1695, 676, P.gold],
    [1675, 700, P.purple],
  ];
  for (let i = 0; i < rayEnds.length; i++) {
    const [ex, ey, col] = rayEnds[i];
    const rt = clamp(mcT * 1.3 - i * 0.08);
    if (rt > 0.01) {
      g.bezier(
        [hubX, hubY],
        [mix(hubX, ex, 0.38), mix(hubY, ey, 0.15) - 10],
        [mix(hubX, ex, 0.72), mix(hubY, ey, 0.92) + 8],
        [ex, ey],
        col,
        {st: 2.5, a: rt * 0.9, t: ease(rt), arrow: true, glow: 6},
      );
    }
  }

  // Sweeping Gold Bridge Arrow between Left and Right Boxes (centered at y = 550, well above y = 770)
  const bridgeA = intro * clamp(0.35 + 0.65 * bareT);
  g.bezier([785, 552], [900, 496], [1020, 496], [1135, 552], P.gold, {
    st: 3.6,
    a: bridgeA,
    t: clamp(0.35 + 0.65 * bareT),
    arrow: true,
    glow: 12 * askT,
    main: true,
  });
  g.tex(`\\square`, 960, 588, 42, 'formula', {
    color: P.gold,
    a: intro * clamp(0.4 + 0.6 * askT),
    glow: 10 * askT,
  });
}

// ---------------------------------------------------------------------------
// s45: The Log-Derivative Trick Reveal!
// ---------------------------------------------------------------------------
function s45(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 28);
  const trickT = on(b, 'trick', 42);
  const chainT = on(b, 'chainRule', 46);
  const rearT = on(b, 'rearrange', 48);
  const subT = on(b, 'substitute', 48);
  const colT = on(b, 'collapse', 48);
  const [intOut, expIn] = phaseSwap(colT);

  // Subtle flanking geometric instruments (upper-left: log(p) tangent; upper-right: score vector dial)
  // Left Mini-Plot: y = log(p), slope = 1/p (x: 110..455, y: 120..440)
  const axLog = createAxes2D({
    x0: 145,
    y0: 415,
    x1: 445,
    y1: 145,
    xRange: [0.15, 2.2],
    yRange: [-1.8, 0.95],
  });
  drawAxes2D(g, axLog, {
    a: intro * clamp(0.35 + 0.65 * chainT),
    xTicks: [1, 2],
    yTicks: [-1, 0],
    gridAlpha: 0.1,
    main: true,
  });
  drawCurve2D(g, axLog, (p) => Math.log(p), {
    color: P.cyan,
    st: 3.4,
    a: intro * clamp(0.4 + 0.6 * chainT),
    glow: 10,
    main: true,
  });
  // Tangent line at p = 0.85 showing slope 1/p
  const p0 = 0.85;
  const y0 = Math.log(p0);
  const sl = 1 / p0;
  if (chainT > 0.01) {
    g.line(
      [axLog.px(p0 - 0.45), axLog.py(y0 - sl * 0.45), axLog.px(p0 + 0.55), axLog.py(y0 + sl * 0.55)],
      P.gold,
      2.6,
      chainT * 0.9,
      false,
      false,
      false,
      8,
    );
    drawGlowDot(g, axLog.px(p0), axLog.py(y0), 6.5, P.gold, {a: chainT, glow: 10});
    g.tex(`\\frac{1}{p}`, axLog.px(1.65), axLog.py(-0.28), 28, 'formula', {
      color: P.gold,
      a: chainT,
    });
  }
  safeText(g, 'Log-Derivative Trick', 295, 108, 22, 'anchor', {
    color: P.gold,
    a: intro * clamp(0.4 + 0.6 * trickT),
  });

  // Right Mini-Plot: Score Function Vector Dial (x: 1465..1810, y: 120..440)
  const dialCx = 1640;
  const dialCy = 285;
  drawRing(g, dialCx, dialCy, 118, P.blue, {st: 1.6, a: intro * 0.5, glow: 0, main: true});
  drawRing(g, dialCx, dialCy, 74, P.cyan, {st: 1.6, a: intro * 0.65, glow: 4, main: false});
  drawGlowDot(g, dialCx, dialCy, 6, P.white, {a: intro});
  const scoreAng = mix(-0.9, -0.58, colT);
  const vecR = mix(55, 112, rearT);
  drawVec2D(
    g,
    dialCx,
    dialCy,
    dialCx + Math.cos(scoreAng) * vecR,
    dialCy + Math.sin(scoreAng) * vecR,
    P.gold,
    {st: 4.0, a: intro * clamp(0.4 + 0.6 * rearT), glow: 12, main: true},
  );
  safeText(g, 'Score Function', dialCx, 108, 22, 'anchor', {
    color: P.cyan,
    a: intro * clamp(0.4 + 0.6 * rearT),
  });
  g.tex(`\\nabla_{\\theta}\\log P_{\\theta}`, dialCx, 434, 24, 'formula', {
    color: P.gold,
    a: intro * clamp(0.4 + 0.6 * rearT),
  });

  // Center 3-Tier Algebraic Cascade (x: 520..1400, y: 105..795)
  // Tier 1: Chain Rule Identity (y = 185)
  drawFrame(g, [555, 104, 810, 152], P.axis, {a: intro * 0.5, st: 1.6, main: true});
  if (chainT > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\nabla_{\\theta} \\log P_{\\theta}(\\tau)} = \\frac{\\textcolor{${P.coral}}{\\nabla_{\\theta} P_{\\theta}(\\tau)}}{\\textcolor{${P.cyan}}{P_{\\theta}(\\tau)}}`,
      960,
      180,
      40,
      'formula',
      {a: chainT, write: chainT, glow: 6},
    );
  } else {
    // Clean teaser formula on entry so canvas is immediately rich from f=0
    g.tex(
      `\\textcolor{${P.coral}}{\\nabla_{\\theta} P_{\\theta}(\\tau)} = \\textcolor{${P.cyan}}{P_{\\theta}(\\tau)} \\cdot \\textcolor{${P.gold}}{\\square}`,
      960,
      180,
      40,
      'formula',
      {a: intro * off(b, 'chainRule', 24), write: 1},
    );
  }

  // Sweeping Cyan Arc showing denominator P_\theta multiplying across at `rearrange`
  if (rearT > 0.01) {
    g.bezier([1165, 226], [1145, 294], [835, 294], [810, 326], P.cyan, {
      st: 3.0,
      a: rearT * 0.9,
      t: rearT,
      arrow: true,
      glow: 10,
    });
  }

  // Tier 2: Rearranged Identity (y = 378)
  drawFrame(g, [535, 314, 850, 128], P.gold, {
    a: rearT * 0.95,
    st: 2.5,
    glow: 10 * rearT,
    main: true,
  });
  if (rearT > 0.01) {
    g.tex(
      `\\textcolor{${P.coral}}{\\nabla_{\\theta} P_{\\theta}(\\tau)} = \\textcolor{${P.cyan}}{P_{\\theta}(\\tau)}\\, \\textcolor{${P.gold}}{\\nabla_{\\theta} \\log P_{\\theta}(\\tau)}`,
      960,
      378,
      40,
      'formula',
      {a: rearT, write: rearT, glow: 8},
    );
  }

  // Gold substitution ribbon flowing down into Tier 3
  if (subT > 0.01) {
    g.zoomRibbon([760, 1160, 444], [520, 1400, 560], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.8,
      a: subT * 0.85,
      fillAlpha: 0.16,
      t: subT,
      glow: 6,
      main: true,
    });
  }

  // Tier 3: Full-Width Integral -> Expectation Collapse Box (x: 145..1775, y: 562..786)
  const [boxGold, boxCyan] = crossfade(colT);
  const boxBaseA = clamp(0.25 * intro + 0.75 * subT);
  drawFrame(g, [145, 562, 1630, 214], P.gold, {
    a: boxBaseA * boxGold,
    st: 2.6,
    glow: 8 * boxGold,
    main: true,
  });
  drawFrame(g, [145, 562, 1630, 214], P.cyan, {
    a: boxBaseA * boxCyan,
    st: 2.6,
    glow: 12 * expIn,
    main: true,
  });

  if (subT > 0.01 && intOut > 0.01) {
    g.tex(
      `\\nabla_{\\theta} \\eta(\\theta) = \\textcolor{${P.cyan}}{\\int P_{\\theta}(\\tau)}\\, \\big(\\textcolor{${P.gold}}{\\nabla_{\\theta} \\log P_{\\theta}(\\tau)}\\big)\\, \\textcolor{${P.green}}{f(\\tau)}\\, \\textcolor{${P.cyan}}{d\\tau}`,
      960,
      668,
      40,
      'formula',
      {a: subT * intOut, write: subT, glow: 6},
    );
  }

  if (expIn > 0.01) {
    g.tex(
      `\\nabla_{\\theta} \\mathbb{E}_{\\tau \\sim \\textcolor{${P.cyan}}{P_{\\theta}}}[\\textcolor{${P.green}}{f(\\tau)}] = \\mathbb{E}_{\\tau \\sim \\textcolor{${P.cyan}}{P_{\\theta}}}\\!\\big[\\big(\\textcolor{${P.gold}}{\\nabla_{\\theta} \\log P_{\\theta}(\\tau)}\\big)\\, \\textcolor{${P.green}}{f(\\tau)}\\big]`,
      960,
      668,
      41,
      'formula',
      {a: expIn, write: 1, glow: 10},
    );
  }
}

// ---------------------------------------------------------------------------
// s46: Empirical Estimator & Unbiased Sample Vector Average
// ---------------------------------------------------------------------------
function s46(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 30);
  const wEq1 = onAt(b, 14, 42);
  const drawT = on(b, 'drawRollouts', 54);
  const focT = on(b, 'focus', 44);
  const avgT = on(b, 'averageVec', 52);
  const unbT = on(b, 'unbiased', 46);
  const notScT = on(b, 'notScalar', 42);

  const [eq1Out, eq2In] = phaseSwap(avgT);

  // Top Hero Equation Zone (y = 126)
  if (eq1Out > 0.01 && wEq1 > 0.01) {
    g.tex(
      `\\nabla_{\\theta}\\mathbb{E}_{\\tau \\sim P_{\\theta}}[f(\\tau)] = \\mathbb{E}_{\\tau \\sim P_{\\theta}}\\![(\\textcolor{${P.gold}}{\\nabla_{\\theta}\\log P_{\\theta}(\\tau)})\\,\\textcolor{${P.green}}{f(\\tau)}]`,
      960,
      126,
      38,
      'formula',
      {a: intro * eq1Out, write: wEq1},
    );
  }
  if (eq2In > 0.01) {
    g.tex(
      `\\nabla_{\\theta} \\eta(\\theta) \\approx \\frac{1}{n} \\sum_{i=1}^{n} \\big(\\textcolor{${P.gold}}{\\nabla_{\\theta} \\log P_{\\theta}(\\tau^{(i)})}\\big)\\, \\textcolor{${P.green}}{f(\\tau^{(i)})}`,
      960,
      126,
      42,
      'formula',
      {a: eq2In, write: 1, glow: 8 * clamp(0.4 + 0.6 * unbT)},
    );
  }

  // Left Stage: Policy \pi_\theta Rollout Emitter (x: 110..870, y: 245..810, main: true)
  drawFrame(g, [110, 245, 760, 555], P.axis, {a: intro * 0.45, st: 1.6, main: true});
  safeText(g, 'Empirical Rollouts', 142, 282, 22, 'anchor', {
    color: P.cyan,
    a: intro * 0.9,
    align: 'left',
  });

  const hubX = 195;
  const hubY = 528;
  drawGlowDot(g, hubX, hubY, 13, P.cyan, {a: intro, glow: 14, main: true});
  g.tex(`\\pi_{\\theta}`, hubX, hubY - 36, 30, 'formula', {color: P.cyan, a: intro});

  // 6 stochastic trajectories with varied payoffs f(\tau^{(i)})
  const trajs = [
    {yEnd: 315, cy1: 420, cy2: 330, fVal: 2.1, label: '+2.1', col: P.green, ang: -0.78, len0: 78},
    {yEnd: 398, cy1: 470, cy2: 390, fVal: 1.6, label: '+1.6', col: P.green, ang: -0.42, len0: 76},
    {yEnd: 482, cy1: 505, cy2: 472, fVal: 0.9, label: '+0.9', col: P.cyan, ang: -0.15, len0: 72},
    {yEnd: 566, cy1: 550, cy2: 575, fVal: 0.5, label: '+0.5', col: P.lightCyan, ang: 0.35, len0: 70},
    {yEnd: 650, cy1: 605, cy2: 660, fVal: -0.8, label: '-0.8', col: P.orange, ang: 2.35, len0: 72},
    {yEnd: 734, cy1: 650, cy2: 745, fVal: -1.4, label: '-1.4', col: P.coral, ang: 2.68, len0: 76},
  ];

  for (let i = 0; i < trajs.length; i++) {
    const tr = trajs[i];
    const tt = ease(clamp(drawT * 1.35 - i * 0.08));
    const baseVis = clamp(0.25 * intro + 0.75 * tt);
    const xEnd = 715;
    g.bezier(
      [hubX + 12, hubY],
      [350, tr.cy1],
      [540, tr.cy2],
      [xEnd, tr.yEnd],
      tr.col,
      {st: 3.0, a: baseVis * 0.92, t: clamp(0.2 + 0.8 * tt), arrow: true, glow: 8, main: true},
    );
    if (tt > 0.35) {
      const ta = ease((tt - 0.35) / 0.65);
      g.tex(`\\tau^{(${i + 1})}`, xEnd + 36, tr.yEnd, 23, 'formula', {color: tr.col, a: ta});
      safeText(g, tr.label, xEnd + 106, tr.yEnd, 22, 'number', {color: tr.col, a: ta});
    }
  }

  // Right Stage: Weight-Space Score Vectors & Unbiased Average (x: 950..1810, y: 245..810, main: true)
  drawFrame(g, [950, 245, 860, 555], P.axis, {a: intro * 0.45, st: 1.6, main: true});
  safeText(g, 'Unbiased Gradient', 982, 282, 22, 'anchor', {
    color: P.gold,
    a: intro * clamp(0.4 + 0.6 * unbT),
    align: 'left',
  });

  const ox = 1320;
  const oy = 575;
  // Subtle contour rings of \eta(\theta) centered uphill at (1540, 395)
  const peakX = 1580;
  const peakY = 390;
  for (const r of [75, 145, 225, 310]) {
    drawRing(g, peakX, peakY, r, P.blue, {st: 1.2, a: intro * 0.24, glow: 0, main: false});
  }
  drawGlowDot(g, ox, oy, 7, P.white, {a: intro, glow: 8});
  g.tex(`\\theta`, ox - 24, oy + 24, 28, 'formula', {color: P.white, a: intro});

  // Draw individual score vectors scaling by f(\tau^{(i)})
  let sumDx = 0;
  let sumDy = 0;
  for (let i = 0; i < trajs.length; i++) {
    const tr = trajs[i];
    const vA = clamp(0.25 * intro + 0.75 * focT);
    const ux = Math.cos(tr.ang);
    const uy = Math.sin(tr.ang);
    // Unscaled score vector -> scaled by fVal (note negative fVal reverses direction!)
    const scaleFactor = mix(1.0, tr.fVal, avgT);
    const dx = ux * tr.len0 * scaleFactor;
    const dy = uy * tr.len0 * scaleFactor;
    sumDx += ux * tr.len0 * tr.fVal;
    sumDy += uy * tr.len0 * tr.fVal;

    drawVec2D(g, ox, oy, ox + dx, oy + dy, tr.col, {
      st: 2.6,
      a: vA * mix(0.88, 0.62, unbT),
      glow: 6,
      main: true,
    });
  }

  // Empirical Average Vector \hat{g} = (1/n) \sum g^{(i)}
  const meanDx = (sumDx / trajs.length) * 2.15;
  const meanDy = (sumDy / trajs.length) * 2.15;
  if (avgT > 0.05) {
    const gt = ease((avgT - 0.05) / 0.95);
    drawVec2D(g, ox, oy, ox + meanDx * gt, oy + meanDy * gt, P.gold, {
      st: 5.2,
      a: gt,
      glow: 16,
      main: true,
    });
    g.tex(`\\widehat{\\nabla_{\\theta}\\eta}`, ox + meanDx + 42, oy + meanDy - 18, 28, 'formula', {
      color: P.gold,
      a: gt,
      glow: 8,
    });
  }

  // True gradient dashed reference arrow aligning with unbiased estimator
  if (unbT > 0.01) {
    const trueDx = (peakX - ox) * 0.78;
    const trueDy = (peakY - oy) * 0.78;
    drawVec2D(g, ox, oy, ox + trueDx * unbT, oy + trueDy * unbT, P.white, {
      st: 2.4,
      a: unbT * 0.85,
      dashed: true,
      glow: 6,
      main: false,
    });
    g.tex(`\\nabla_{\\theta}\\eta(\\theta)`, ox + trueDx - 48, oy + trueDy - 32, 26, 'formula', {
      color: P.white,
      a: unbT,
    });
  }

  if (notScT > 0.01) {
    safeText(g, 'Gradient Vector', 1665, 765, 22, 'anchor', {
      color: P.gold,
      a: notScT,
      align: 'right',
    });
  }
}

// ---------------------------------------------------------------------------
// s47: Trajectory Likelihood Alternating Chain
// ---------------------------------------------------------------------------
function s47(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 30);
  const wTop = onAt(b, 14, 42);
  const unkT = on(b, 'unknown', 42);
  const seqT = on(b, 'trajSeq', 44);
  const focT = on(b, 'focus', 48);
  const muT = on(b, 'termMu', 36);
  const pi0T = on(b, 'termPi0', 36);
  const p0T = on(b, 'termP0', 36);
  const pi1T = on(b, 'termPi1', 36);
  const tailT = onAt(b, 2120, 42);

  const [eq1Out, eq2In] = phaseSwap(focT);

  // Top Hero Equation (y = 136)
  if (eq1Out > 0.01 && wTop > 0.01) {
    g.tex(`\\tau = (s_0,\\, a_0,\\, s_1,\\, a_1,\\, \\dots,\\, s_T)`, 960, 136, 44, 'formula', {
      a: intro * eq1Out,
      write: wTop,
    });
  }
  if (eq2In > 0.01) {
    g.tex(`P_{\\theta}(\\tau) = \\textcolor{${P.gloss}}{\\mu(s_0)} \\prod_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\pi_{\\theta}(a_t \\mid s_t)}\\, \\textcolor{${P.coral}}{P_{s_t a_t}(s_{t+1})}`, 960, 136, 43, 'formula', {
      a: eq2In,
      write: 1,
      glow: 6,
    });
  }

  // Alternating Markov Trajectory Chain along y = 408 (x: 150..1770, main: true)
  const yChain = 408;
  const nodes: {x: number; latex: string; kind: 'state' | 'action'}[] = [
    {x: 245, latex: 's_0', kind: 'state'},
    {x: 495, latex: 'a_0', kind: 'action'},
    {x: 745, latex: 's_1', kind: 'state'},
    {x: 995, latex: 'a_1', kind: 'action'},
    {x: 1245, latex: 's_2', kind: 'state'},
    {x: 1695, latex: 's_T', kind: 'state'},
  ];

  // Entry arrow for \mu(s_0)
  drawVec2D(g, 130, yChain, 200, yChain, P.gloss, {
    st: 3.0,
    a: intro * clamp(0.45 + 0.55 * muT),
    glow: 8 * muT,
    main: true,
  });

  // Alternating edges: s0->a0 (cyan), a0->s1 (coral), s1->a1 (cyan), a1->s2 (coral), s2...sT (dashed)
  const edges: {x0: number; x1: number; col: string; active: number; dashed?: boolean}[] = [
    {x0: 292, x1: 448, col: P.cyan, active: pi0T},
    {x0: 542, x1: 698, col: P.coral, active: p0T, dashed: true},
    {x0: 792, x1: 948, col: P.cyan, active: pi1T},
    {x0: 1042, x1: 1198, col: P.coral, active: tailT, dashed: true},
  ];

  for (const e of edges) {
    const ea = intro * clamp(0.42 + 0.58 * e.active);
    g.bezier(
      [e.x0, yChain - 6],
      [mix(e.x0, e.x1, 0.35), yChain - 66],
      [mix(e.x0, e.x1, 0.65), yChain - 66],
      [e.x1, yChain - 6],
      e.col,
      {st: 3.4, a: ea, arrow: true, dashed: Boolean(e.dashed), glow: 12 * e.active, main: true},
    );
  }
  // Ellipsis connector s_2 -> s_T
  g.line([1310, yChain, 1625, yChain], P.axis, 2.4, intro * 0.7, true, false, true);
  g.tex(`\\cdots`, 1468, yChain - 26, 36, 'formula', {color: P.gloss, a: intro * 0.85});

  // Draw State Circles and Action Diamonds/Squares
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i];
    const na = intro * clamp(0.45 + 0.55 * seqT);
    if (nd.kind === 'state') {
      drawRing(g, nd.x, yChain, 36, P.white, {st: 2.8, a: na, glow: 6, main: true});
      g.tex(nd.latex, nd.x, yChain, 30, 'formula', {color: P.white, a: na});
    } else {
      const r = 34;
      g.poly(
        [
          [nd.x, yChain - r],
          [nd.x + r, yChain],
          [nd.x, yChain + r],
          [nd.x - r, yChain],
        ],
        {line: P.cyan, st: 2.8, a: na, fillAlpha: 0, glow: 8, main: true},
      );
      g.tex(nd.latex, nd.x, yChain, 30, 'formula', {color: P.cyan, a: na});
    }
  }

  // Lower Factor Drop Cards (y = 585..735, main: true)
  const factorCards: {
    cx: number;
    w: number;
    latex: string;
    col: string;
    t: number;
    fromX: number;
  }[] = [
    {cx: 215, w: 175, latex: '\\mu(s_0)', col: P.gloss, t: muT, fromX: 175},
    {cx: 480, w: 235, latex: '\\pi_{\\theta}(a_0 \\mid s_0)', col: P.cyan, t: pi0T, fromX: 370},
    {cx: 775, w: 240, latex: 'P_{s_0 a_0}(s_1)', col: P.coral, t: p0T, fromX: 620},
    {cx: 1070, w: 235, latex: '\\pi_{\\theta}(a_1 \\mid s_1)', col: P.cyan, t: pi1T, fromX: 870},
    {cx: 1365, w: 240, latex: 'P_{s_1 a_1}(s_2)', col: P.coral, t: tailT, fromX: 1120},
  ];

  // Ensure lower rail has clean presence at first stableFrame (f=1160)
  const railA = intro * clamp(0.35 + 0.65 * focT);
  drawFrame(g, [118, 568, 1684, 168], P.axis, {a: railA * 0.45, st: 1.5, main: true});

  for (let i = 0; i < factorCards.length; i++) {
    const fc = factorCards[i];
    const cardA = clamp(0.28 * focT + 0.72 * fc.t);
    const dropY = mix(592, 652, ease(fc.t));
    if (cardA > 0.01) {
      drawFrame(g, [fc.cx - fc.w * 0.5, dropY - 46, fc.w, 92], fc.col, {
        a: cardA,
        st: 2.2,
        dashed: fc.col === P.coral,
        glow: 10 * fc.t,
        main: true,
      });
      g.tex(fc.latex, fc.cx, dropY, 27, 'formula', {color: fc.col, a: cardA});
      // Vertical connector drop line from chain edge
      if (fc.t > 0.05) {
        g.line([fc.fromX, yChain + 42, fc.cx, dropY - 48], fc.col, 1.8, fc.t * 0.65, true, false, true);
      }
      if (i > 0) {
        const prev = factorCards[i - 1];
        const midX = (prev.cx + prev.w * 0.5 + fc.cx - fc.w * 0.5) * 0.5;
        g.tex(`\\times`, midX, 652, 26, 'formula', {color: P.gold, a: cardA * 0.9});
      }
    }
  }
  g.tex(`\\times \\cdots`, 1635, 652, 28, 'formula', {color: P.gloss, a: clamp(0.35 * focT + 0.65 * tailT)});

  // Minimal Bottom Legend (y = 815)
  drawGlowDot(g, 640, 815, 7, P.cyan, {a: intro});
  safeText(g, 'Policy (Known)', 664, 815, 22, 'anchor', {color: P.cyan, a: intro, align: 'left'});
  drawGlowDot(g, 1080, 815, 7, P.coral, {a: intro * clamp(0.5 + 0.5 * unkT)});
  safeText(g, 'Dynamics (Unknown)', 1104, 815, 22, 'anchor', {
    color: P.coral,
    a: intro * clamp(0.5 + 0.5 * unkT),
    align: 'left',
  });
}

// ---------------------------------------------------------------------------
// s48: Log Turns Product to Sum; Clean Additive Split
// ---------------------------------------------------------------------------
function s48(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 30);
  const scanT = on(b, 'applyLog', 280); // sweeps left-to-right across [66..346]
  const plusT = on(b, 'convertPlus', 60);
  const wEq = on(b, 'eq217', 48);
  const polT = on(b, 'policySum', 46);
  const envT = on(b, 'envSum', 46);
  const splitT = on(b, 'splitApart', 66);

  // Top Hero Equation 21.7 (y = 132)
  if (wEq > 0.01) {
    g.tex(`\\log P_{\\theta}(\\tau) = \\textcolor{${P.gloss}}{\\log \\mu(s_0)} + \\textcolor{${P.cyan}}{\\sum_{t=0}^{T-1} \\log \\pi_{\\theta}(a_t \\mid s_t)} + \\textcolor{${P.coral}}{\\sum_{t=0}^{T-1} \\log P_{s_t a_t}(s_{t+1})}`, 960, 132, 35, 'formula', {
      a: intro,
      write: wEq,
      glow: 6,
    });
  } else {
    g.tex(`\\textcolor{${P.gold}}{\\log}\\, P_{\\theta}(\\tau) = \\textcolor{${P.gold}}{\\log}\\!\\Big(\\mu(s_0) \\prod_{t=0}^{T-1} \\pi_{\\theta}(a_t \\mid s_t)\\, P_{s_t a_t}(s_{t+1})\\Big)`, 960, 132, 36, 'formula', {
      a: intro * off(b, 'eq217', 24),
      write: 1,
    });
  }

  // Main Factor-Split Stage (x: 135..1785, y: 265..805, main: true)
  const stageTop = 275;
  const stageBot = 790;

  // Sweeping gold \log scanner beam across the chain
  const scanFade = on(b, 'applyLog', 24) * off(b, 'convertPlus', 42, 60);
  const beamX = mix(170, 1750, scanT);
  if (scanFade > 0.01) {
    g.line([beamX, 345, beamX, 715], P.gold, 4.0, scanFade * 0.92, false, false, false, 16);
    g.tex(`\\log`, beamX, 312, 34, 'formula', {color: P.gold, a: scanFade, glow: 10});
  }

  // Two lane guide rails: softly previewed from start, illuminating strongly as factors separate vertically
  const yMid = 530;
  const yUpper = 390;
  const yLower = 670;

  // Upper Known Policy Target Lane & Lower Unknown Physics Target Lane
  drawFrame(g, [140, yUpper - 76, 1640, 152], P.cyan, {
    a: intro * mix(0.26, 0.78, splitT),
    st: mix(1.4, 2.2, splitT),
    dashed: false,
    glow: 8 * polT,
    main: true,
  });
  drawFrame(g, [140, yLower - 76, 1640, 152], P.coral, {
    a: intro * mix(0.26, 0.78, splitT),
    st: mix(1.4, 2.2, splitT),
    dashed: true,
    glow: 8 * envT,
    main: true,
  });
  // Dashed separation axis across middle
  g.line([160, yMid, 1760, yMid], P.axis, 1.8, intro * mix(0.22, 0.65, splitT), false, false, true);

  // 5 factor blocks gliding smoothly from single middle chain into two cleanly separated additive lanes!
  const blocks: {
    x0: number;
    x1: number;
    y1: number;
    w: number;
    raw: {latex: string};
    logged: {latex: string};
    col: string;
  }[] = [
    {
      x0: 270,
      x1: 315,
      y1: yLower,
      w: 210,
      raw: {latex: '\\mu(s_0)'},
      logged: {latex: '\\log \\mu(s_0)'},
      col: P.gloss,
    },
    {
      x0: 575,
      x1: 425,
      y1: yUpper,
      w: 295,
      raw: {latex: '\\pi_{\\theta}(a_0 \\mid s_0)'},
      logged: {latex: '\\log \\pi_{\\theta}(a_0 \\mid s_0)'},
      col: P.cyan,
    },
    {
      x0: 910,
      x1: 695,
      y1: yLower,
      w: 295,
      raw: {latex: 'P_{s_0 a_0}(s_1)'},
      logged: {latex: '\\log P_{s_0 a_0}(s_1)'},
      col: P.coral,
    },
    {
      x0: 1245,
      x1: 815,
      y1: yUpper,
      w: 295,
      raw: {latex: '\\pi_{\\theta}(a_1 \\mid s_1)'},
      logged: {latex: '\\log \\pi_{\\theta}(a_1 \\mid s_1)'},
      col: P.cyan,
    },
    {
      x0: 1580,
      x1: 1085,
      y1: yLower,
      w: 295,
      raw: {latex: 'P_{s_1 a_1}(s_2)'},
      logged: {latex: '\\log P_{s_1 a_1}(s_2)'},
      col: P.coral,
    },
  ];

  for (let i = 0; i < blocks.length; i++) {
    const bk = blocks[i];
    const cx = mix(bk.x0, bk.x1, splitT);
    const cy = mix(yMid, bk.y1, splitT);
    // Individual block crosses into log-form as gold scanner passes x0
    const localLog = clamp(ease((beamX - (bk.x0 - 80)) / 140) + plusT);
    const [rawA, logA] = crossfade(localLog);

    drawFrame(g, [cx - bk.w * 0.5, cy - 44, bk.w, 88], bk.col, {
      a: intro * 0.92,
      st: 2.2,
      dashed: bk.col === P.coral,
      glow: bk.col === P.cyan ? 8 * polT : bk.col === P.coral ? 8 * envT : 0,
      main: true,
    });
    if (rawA > 0.01) {
      g.tex(bk.raw.latex, cx, cy, 24, 'formula', {color: bk.col, a: intro * rawA});
    }
    if (logA > 0.01) {
      g.tex(bk.logged.latex, cx, cy, 24, 'formula', {color: bk.col, a: intro * logA});
    }

    // Middle-chain operator morph (\times -> +) while unsplit
    if (i > 0 && splitT < 0.96) {
      const opA = intro * (1 - splitT);
      const midX = (blocks[i - 1].x0 + bk.x0) * 0.5;
      const opMorph = clamp(ease((beamX - (midX - 50)) / 100) + plusT);
      const [mulA, addA] = crossfade(opMorph);
      if (mulA > 0.01) {
        g.tex(`\\times`, midX, yMid, 30, 'formula', {color: P.gloss, a: opA * mulA});
      }
      if (addA > 0.01) {
        g.tex(`+`, midX, yMid, 34, 'formula', {color: P.gold, a: opA * addA, glow: 8});
      }
    }
  }

  // Split-lane additive pluses and right-hand collected sum badges
  if (splitT > 0.05) {
    const sp = ease((splitT - 0.05) / 0.95);
    // Upper policy lane pluses + sum readout
    g.tex(`+`, 620, yUpper, 32, 'formula', {color: P.gold, a: sp});
    g.tex(`+ \\cdots`, 1045, yUpper, 30, 'formula', {color: P.cyan, a: sp});
    drawBracket(g, 1175, yUpper - 46, yUpper + 46, 'right', {color: P.cyan, a: sp, st: 2.4});
    g.tex(`\\sum_{t=0}^{T-1} \\log \\pi_{\\theta}(a_t \\mid s_t)`, 1465, yUpper, 30, 'formula', {
      color: P.cyan,
      a: sp,
      glow: 8,
    });
    safeText(g, 'Known Policy', 1738, yUpper - 54, 20, 'anchor', {
      color: P.cyan,
      a: sp,
      align: 'right',
    });

    // Lower unknown physics lane pluses + sum readout
    g.tex(`+`, 484, yLower, 32, 'formula', {color: P.gold, a: sp});
    g.tex(`+`, 890, yLower, 32, 'formula', {color: P.gold, a: sp});
    drawBracket(g, 1272, yLower - 46, yLower + 46, 'right', {color: P.coral, a: sp, st: 2.4});
    g.tex(`\\log\\mu + \\sum \\log P`, 1518, yLower, 30, 'formula', {
      color: P.coral,
      a: sp,
      glow: 6,
    });
    safeText(g, 'Unknown Physics', 1738, yLower - 54, 20, 'anchor', {
      color: P.coral,
      a: sp,
      align: 'right',
    });
  }

  // Keep bottom reference bounds crisp
  safeText(g, 'Log Turns Product to Sum', 960, stageBot + 42, 22, 'anchor', {
    color: P.gold,
    a: intro * clamp(0.45 + 0.55 * plusT),
  });
  void stageTop;
}

// ---------------------------------------------------------------------------
// s49: Physics Cancels Out! Autodiff Miracle
// ---------------------------------------------------------------------------
function s49(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 30);
  const diffT = on(b, 'diffStart', 46);
  const noThT = on(b, 'noTheta', 46);
  const zeroT = on(b, 'zeroOut', 46);
  const vanT = on(b, 'vanish', 54);
  const survT = on(b, 'survive', 54);
  const autoT = on(b, 'autodiff', 54);

  const [fullOut, cleanIn] = phaseSwap(survT);

  // Upper Algebraic Cancellation Stage (y = 105..320, main: true)
  const [frameAxis, frameCyan] = crossfade(survT);
  drawFrame(g, [120, 106, 1680, 212], P.axis, {
    a: intro * 0.45 * frameAxis,
    st: 2.2,
    main: true,
  });
  drawFrame(g, [120, 106, 1680, 212], P.cyan, {
    a: intro * frameCyan,
    st: 2.2,
    glow: 10 * cleanIn,
    main: true,
  });

  // Phase 1: Full differentiated sum with animated cancellation slashes & zero badges
  if (fullOut > 0.01) {
    const keepA = intro * fullOut;
    const cancelA = keepA * (1 - vanT * 0.92);

    // LHS
    g.tex(`\\textcolor{${P.gold}}{\\nabla_{\\theta}} \\log P_{\\theta}(\\tau) =`, 325, 198, 34, 'formula', {
      a: keepA,
      write: 1,
    });

    // Term A: \nabla_\theta \log \mu(s_0) -> cancels to 0
    if (cancelA > 0.01) {
      g.tex(`\\nabla_{\\theta} \\log \\mu(s_0)`, 640, 198, 32, 'formula', {
        color: P.gloss,
        a: cancelA,
      });
      if (zeroT > 0.01) {
        g.line([548, 224, 732, 172], P.coral, 3.6, zeroT * cancelA, false, false, false, 8);
        g.tex(`= 0`, 640, 266, 30, 'formula', {color: P.coral, a: zeroT * cancelA, glow: 8});
      }
    }

    // Term B: Surviving Policy Term (Cyan!)
    g.tex(`+ \\sum_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)}`, 1028, 198, 34, 'formula', {
      a: keepA,
      glow: 8 * clamp(0.3 + 0.7 * diffT),
    });

    // Term C: Unknown Transition Dynamics -> cancels to 0
    if (cancelA > 0.01) {
      g.tex(`+ \\sum_{t=0}^{T-1} \\nabla_{\\theta} \\log P_{s_t a_t}(s_{t+1})`, 1495, 198, 32, 'formula', {
        color: P.coral,
        a: cancelA,
      });
      if (zeroT > 0.01) {
        g.line([1320, 228, 1685, 168], P.coral, 3.6, zeroT * cancelA, false, false, false, 8);
        g.tex(`= 0`, 1502, 266, 30, 'formula', {color: P.coral, a: zeroT * cancelA, glow: 8});
      }
    }

    // Subtle "No \theta" marker during noTheta
    if (noThT > 0.01 && vanT < 0.95) {
      safeText(g, 'Independent of Weights', 1502, 134, 20, 'anchor', {
        color: P.coral,
        a: noThT * (1 - vanT) * fullOut,
      });
    }
  }

  // Phase 2: Clean Hero Surviving Score Identity centered at y = 212
  if (cleanIn > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_{\\theta} \\log P_{\\theta}(\\tau)} = \\sum_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)}`, 960, 212, 48, 'formula', {
      a: cleanIn,
      write: 1,
      glow: 10,
    });
  }

  // Lower Geometric Stage (y = 385..805, main: true):
  // Transitions smoothly from Dynamics-Cancellation Bars -> Policy Network Autodiff Graph!
  const [lanesOut, nnIn] = phaseSwap(survT);

  if (lanesOut > 0.01) {
    const la = intro * lanesOut;
    // Policy Lane (survives glowing cyan)
    drawFrame(g, [180, 410, 1560, 145], P.cyan, {a: la * 0.9, st: 2.4, glow: 10, main: true});
    safeText(g, 'Policy Network', 225, 456, 22, 'anchor', {color: P.cyan, a: la, align: 'left'});
    g.tex(`\\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)`, 960, 482, 34, 'formula', {
      color: P.cyan,
      a: la,
    });
    safeText(g, 'Survives', 1690, 482, 22, 'anchor', {color: P.green, a: la * clamp(0.4 + 0.6 * zeroT), align: 'right'});

    // Environment Lane (crosses out and fades to zero)
    const envA = la * (1 - vanT * 0.85);
    if (envA > 0.01) {
      drawFrame(g, [180, 610, 1560, 145], P.coral, {
        a: envA * 0.85,
        st: 2.2,
        dashed: true,
        main: true,
      });
      safeText(g, 'Environment Physics', 225, 656, 22, 'anchor', {color: P.coral, a: envA, align: 'left'});
      g.tex(`\\nabla_{\\theta} \\log \\mu(s_0) = 0, \\quad \\nabla_{\\theta} \\log P_{s_t a_t}(s_{t+1}) = 0`, 960, 682, 30, 'formula', {
        color: P.coral,
        a: envA,
      });
      if (zeroT > 0.01) {
        g.line([210, 738, 1710, 626], P.coral, 3.4, zeroT * envA, false, false, false, 8);
      }
    }
  }

  // Policy Network Automatic Differentiation Graph (y = 395..795)
  if (nnIn > 0.01) {
    drawFrame(g, [160, 395, 1600, 390], P.axis, {a: nnIn * 0.48, st: 1.6, main: true});
    safeText(g, 'Autodiff Only', 200, 434, 22, 'anchor', {
      color: P.gold,
      a: nnIn * clamp(0.5 + 0.5 * autoT),
      align: 'left',
    });

    const layerXs = [360, 640, 920, 1200];
    const layerNodes: Point[][] = [
      [
        [360, 500],
        [360, 590],
        [360, 680],
      ],
      [
        [640, 465],
        [640, 548],
        [640, 632],
        [640, 715],
      ],
      [
        [920, 465],
        [920, 548],
        [920, 632],
        [920, 715],
      ],
      [
        [1200, 505],
        [1200, 590],
        [1200, 675],
      ],
    ];

    // Forward cyan edges
    for (let l = 0; l < layerNodes.length - 1; l++) {
      for (const pA of layerNodes[l]) {
        for (const pB of layerNodes[l + 1]) {
          g.line([pA[0], pA[1], pB[0], pB[1]], P.blue, 1.5, nnIn * 0.42, false, false);
        }
      }
    }

    // Backward gold autodiff gradient flow pulses moving right -> left once `autodiff` fires
    const bpWave = ease((b.frame - 2046) / 140);
    if (autoT > 0.01) {
      for (let l = 0; l < layerNodes.length - 1; l++) {
        const segStart = (2 - l) / 3;
        const segT = clamp((bpWave - segStart * 0.65) / 0.35);
        if (segT > 0.01) {
          for (let i = 0; i < layerNodes[l].length; i++) {
            for (let j = 0; j < layerNodes[l + 1].length; j++) {
              if ((i + j) % 2 === 0) {
                const pTo = layerNodes[l][i];
                const pFrom = layerNodes[l + 1][j];
                const hx = mix(pFrom[0], pTo[0], segT);
                const hy = mix(pFrom[1], pTo[1], segT);
                g.line([pFrom[0], pFrom[1], hx, hy], P.gold, 2.4, autoT * 0.72, false, false, false, 6);
              }
            }
          }
        }
      }
    }

    // Network nodes
    for (let l = 0; l < layerNodes.length; l++) {
      const col = l === 0 ? P.white : l === 3 ? P.green : P.cyan;
      for (const [nx, ny] of layerNodes[l]) {
        drawGlowDot(g, nx, ny, 11, col, {a: nnIn, glow: 8, main: true});
      }
    }

    // Input & Output math tags
    g.tex(`s_t`, 255, 590, 34, 'formula', {color: P.white, a: nnIn});
    drawVec2D(g, 286, 590, 336, 590, P.white, {st: 2.6, a: nnIn, glow: 4, main: false});
    drawVec2D(g, 1230, 590, 1340, 590, P.cyan, {st: 3.0, a: nnIn, glow: 8, main: false});
    g.tex(`\\log \\pi_{\\theta}(a_t \\mid s_t)`, 1520, 560, 31, 'formula', {
      color: P.cyan,
      a: nnIn,
      glow: 8,
    });
    if (autoT > 0.01) {
      g.bezier([1445, 678], [1160, 762], [750, 762], [510, 738], P.gold, {
        st: 3.2,
        a: autoT * 0.92,
        t: ease(bpWave),
        arrow: true,
        glow: 12,
        main: true,
      });
      g.tex(`\\nabla_{\\theta} \\log \\pi_{\\theta}`, 1545, 646, 30, 'formula', {
        color: P.gold,
        a: autoT,
        glow: 10,
      });
    }
    void layerXs;
  }

  const [footOut, footIn] = phaseSwap(survT);
  if (footOut > 0.01) {
    safeText(g, 'Differentiate Log-Likelihood', 960, 834, 22, 'anchor', {
      color: P.gold,
      a: intro * 0.9 * footOut,
    });
  }
  if (footIn > 0.01) {
    safeText(g, 'Physics Cancels Out', 960, 834, 22, 'anchor', {
      color: P.cyan,
      a: intro * 0.9 * footIn,
    });
  }
}

// ---------------------------------------------------------------------------
// s50: Climax — Vanilla REINFORCE & 3D Parameter Space Score-Force Field (cinema3d.ts Hero)
// ---------------------------------------------------------------------------
function s50(g: Stage, b: Clock): void {
  const intro = onAt(b, 0, 32);
  const wEq = on(b, 'reinforce', 54);
  const scoreT = on(b, 'scorePart', 42);
  const retT = on(b, 'focus', 42);
  const geomT = on(b, 'geomCue', 54);
  const dirT = on(b, 'scoreDir', 48);
  const scaleT = on(b, 'scalePush', 54);
  const highT = on(b, 'highRew', 46);
  const lowT = on(b, 'lowRew', 46);

  // Top Hero Equation 21.8: Vanilla REINFORCE (y = 104)
  if (wEq > 0.01) {
    g.tex(`\\nabla_{\\theta} \\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_{\\theta}}\\!\\Big[\\textcolor{${P.cyan}}{\\Big(\\sum_{t=0}^{T-1} \\nabla_{\\theta} \\log \\pi_{\\theta}(a_t \\mid s_t)\\Big)}\\,\\textcolor{${P.gold}}{\\Big(\\sum_{t=0}^{T-1} \\gamma^t R(s_t, a_t)\\Big)}\\Big]`, 960, 104, 33, 'formula', {
      a: intro,
      write: wEq,
      glow: 8,
    });
  } else {
    g.tex(`\\nabla_{\\theta} \\eta(\\theta) = \\text{REINFORCE}`, 960, 104, 38, 'formula', {
      color: P.gold,
      a: intro * off(b, 'reinforce', 24),
      write: 1,
    });
  }

  // Minimal factor captions directly underneath the two bracketed factors (y = 178)
  if (scoreT > 0.01) {
    safeText(g, 'Trajectory Score', 935, 178, 21, 'anchor', {color: P.cyan, a: scoreT * 0.92});
  }
  if (retT > 0.01) {
    safeText(g, 'Discounted Return', 1245, 178, 21, 'anchor', {color: P.gold, a: retT * 0.92});
  }

  // Main 3D Policy Performance Surface & Score Vector Field via cinema3d.ts
  // Deterministic gentle yaw settle (ZERO sine oscillation, 0 static shimmer during final hold)
  const yaw = mix(-0.68, -0.48, ease((b.frame - 1392) / 560));
  const pitch = mix(0.46, 0.39, geomT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.5,
    cx: 1110,
    cy: 495,
    scale: 820,
    target: [0, 0, 0.45],
  });

  // Smooth performance hill \eta(\theta_1, \theta_2) peaking near (0.85, 0.72)
  const etaSurface = (u: number, v: number): number => {
    const peak = 1.62 * Math.exp(-0.42 * ((u - 0.85) ** 2 + (v - 0.72) ** 2));
    const ridge = 0.48 * Math.exp(-0.55 * ((u + 0.75) ** 2 + (v - 0.25) ** 2));
    const basin = -0.35 * Math.exp(-0.65 * ((u + 0.55) ** 2 + (v + 1.05) ** 2));
    return 0.12 + peak + ridge + basin;
  };

  drawGrid3D(g, cam, {
    xRange: [-1.65, 1.65],
    yRange: [-1.65, 1.65],
    z: 0,
    stepX: 0.55,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.32,
    borderAlpha: intro * 0.68,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.65, 1.65],
    yRange: [-1.65, 1.65],
    zRange: [0, 1.85],
    origin: [-1.65, -1.65, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.78,
    st: 2.0,
    main: true,
  });

  drawSurface3D(g, cam, etaSurface, [-1.6, 1.6], [-1.6, 1.6], {
    nu: 22,
    nv: 22,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.75,
    a: intro * 0.56,
    shadeStrength: 0.52,
    yMaxScreen: 855,
    main: true,
  });

  // Axis labels on 3D frame
  const xTip = cam.project([1.8, -1.65, 0]);
  const yTip = cam.project([-1.65, 1.8, 0]);
  const zTip = cam.project([-1.65, -1.65, 1.98]);
  if (xTip.visible) g.tex(`\\theta_1`, xTip.x + 12, Math.min(845, xTip.y + 8), 26, 'formula', {color: P.gloss, a: intro});
  if (yTip.visible) g.tex(`\\theta_2`, yTip.x - 20, Math.min(845, yTip.y + 12), 26, 'formula', {color: P.gloss, a: intro});
  if (zTip.visible) g.tex(`\\eta(\\theta)`, zTip.x - 10, zTip.y - 24, 27, 'formula', {color: P.cyan, a: intro});

  // Current parameter point \theta = (-0.28, -0.35) on the slope + Summit \theta^* = (0.85, 0.72)
  const thU = -0.28;
  const thV = -0.35;
  const thZ = etaSurface(thU, thV);
  const pTheta: Vec3 = [thU, thV, thZ];
  const pBase: Vec3 = [thU, thV, 0];

  // Vertical drop line from surface point \theta to base plane
  drawCurve3D(g, cam, [pBase, pTheta], P.white, {st: 1.8, a: intro * 0.65, dashed: true});
  const prTheta = cam.project(pTheta);
  if (prTheta.visible) {
    drawGlowDot(g, prTheta.x, prTheta.y, 10, P.white, {a: intro, glow: 14, main: true});
    g.tex(`\\theta`, prTheta.x + 28, prTheta.y + 26, 28, 'formula', {color: P.white, a: intro});
  }

  // Summit star dot
  const pPeak: Vec3 = [0.85, 0.72, etaSurface(0.85, 0.72)];
  const prPeak = cam.project(pPeak);
  if (prPeak.visible) {
    drawGlowDot(g, prPeak.x, prPeak.y, 8, P.gold, {a: intro * 0.9, glow: 14});
    g.tex(`\\theta^*`, prPeak.x - 36, prPeak.y - 26, 26, 'formula', {color: P.gold, a: intro * 0.9});
  }

  // Three Sampled Trajectory Score Vectors radiating distinctly from \theta in parameter space
  // 1) High-reward \tau^{(1)} (green): points uphill-right, elongated strongly by f = +8.4
  const d1Scale = mix(0.62, 1.28, highT);
  const p1End: Vec3 = [
    thU + 0.92 * d1Scale,
    thV + 0.34 * d1Scale,
    etaSurface(thU + 0.92 * d1Scale, thV + 0.34 * d1Scale) + 0.08,
  ];
  // 2) Moderate \tau^{(2)} (cyan): tangential-left, modest weight f = +1.2
  const d2Scale = mix(0.68, 0.62, scaleT);
  const p2End: Vec3 = [
    thU - 0.68 * d2Scale,
    thV + 0.62 * d2Scale,
    etaSurface(thU - 0.68 * d2Scale, thV + 0.62 * d2Scale) + 0.06,
  ];
  // 3) Low/Negative \tau^{(3)} (coral): raw score points downhill (-0.36, -0.82),
  //    then reverses direction into (+0.28, +0.96) when multiplied by negative return f = -4.6!
  const d3Dir = mix(0.75, -0.82, lowT);
  const p3End: Vec3 = [
    thU - 0.34 * d3Dir,
    thV - 0.88 * d3Dir,
    etaSurface(thU - 0.34 * d3Dir, thV - 0.88 * d3Dir) + 0.08,
  ];

  const vecVis = clamp(0.32 * intro + 0.68 * dirT);
  // Draw tangent score arrows on surface
  drawVec3D(g, cam, pTheta, p1End, P.green, {st: 4.4, a: vecVis, glow: 14 * clamp(0.4 + 0.6 * highT), main: true});
  drawVec3D(g, cam, pTheta, p2End, P.cyan, {st: 3.4, a: vecVis * 0.9, glow: 8, main: true});
  drawVec3D(g, cam, pTheta, p3End, P.coral, {st: 4.0, a: vecVis, glow: 12 * clamp(0.4 + 0.6 * lowT), main: true});

  // Label vector tips cleanly with generous non-overlapping offsets
  const pr1 = cam.project(p1End);
  const pr2 = cam.project(p2End);
  const pr3 = cam.project(p3End);
  if (pr1.visible && dirT > 0.1) {
    g.tex(`\\tau^{(1)}`, pr1.x + 38, pr1.y + 12, 24, 'formula', {color: P.green, a: dirT});
  }
  if (pr2.visible && dirT > 0.1) {
    g.tex(`\\tau^{(2)}`, pr2.x - 36, pr2.y - 16, 24, 'formula', {color: P.cyan, a: dirT});
  }
  if (pr3.visible && dirT > 0.1) {
    g.tex(`\\tau^{(3)}`, pr3.x - 42, pr3.y - 14, 24, 'formula', {color: P.coral, a: dirT});
  }

  // Net Resultant REINFORCE Update Climb Curve toward peak (Gold glowing!)
  if (scaleT > 0.05) {
    const climbT = ease((scaleT - 0.05) / 0.95);
    const climbPts: Vec3[] = [];
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const s = (i / steps) * climbT;
      const cu = mix(thU, 0.72, s);
      const cv = mix(thV, 0.58, s);
      climbPts.push([cu, cv, etaSurface(cu, cv) + 0.12]);
    }
    drawCurve3D(g, cam, climbPts, P.gold, {st: 5.0, a: climbT, glow: 16, main: true});
    const lastClimb = climbPts[climbPts.length - 1];
    const prLast = cam.project(lastClimb);
    if (prLast.visible) {
      drawGlowDot(g, prLast.x, prLast.y, 9, P.gold, {a: climbT, glow: 14});
      g.tex(`\\theta + \\alpha\\nabla_{\\theta}\\eta`, prLast.x + 122, prLast.y - 12, 25, 'formula', {
        color: P.gold,
        a: climbT,
        glow: 8,
      });
    }
  }

  // Left Compact Trajectory Return Legend (x: 105..445, y: 270..735, main: true)
  drawFrame(g, [105, 270, 350, 455], P.axis, {a: intro * 0.55, st: 1.6, main: true});
  safeText(g, 'Vanilla REINFORCE', 280, 308, 22, 'anchor', {color: P.gold, a: intro});

  const rows: {y: number; tex: string; val: string; tag: string; col: string; active: number}[] = [
    {y: 410, tex: '\\tau^{(1)}', val: '+8.4', tag: 'Reinforce', col: P.green, active: highT},
    {y: 530, tex: '\\tau^{(2)}', val: '+1.2', tag: 'Modest', col: P.cyan, active: scaleT},
    {y: 650, tex: '\\tau^{(3)}', val: '-4.6', tag: 'Suppress', col: P.coral, active: lowT},
  ];

  for (const r of rows) {
    const ra = intro * clamp(0.45 + 0.55 * r.active);
    drawGlowDot(g, 140, r.y, 7, r.col, {a: ra, glow: 10 * r.active});
    g.tex(r.tex, 188, r.y, 28, 'formula', {color: r.col, a: ra});
    safeText(g, r.val, 268, r.y, 25, 'number', {color: r.col, a: ra});
    safeText(g, r.tag, 432, r.y, 20, 'anchor', {color: r.col, a: ra * 0.9, align: 'right'});
    // Proportional return bar below each row
    const barW = Math.min(272, Math.abs(Number(r.val)) * 28);
    g.data([140, r.y + 24, barW, 10], r.col, ra * 0.72, 6 * r.active);
  }

  safeText(g, 'Score × Return', 280, 766, 22, 'anchor', {
    color: P.gold,
    a: intro * clamp(0.45 + 0.55 * scaleT),
  });
}

const scenes: Record<string, Draw> = {
  s41,
  s42,
  s43,
  s44,
  s45,
  s46,
  s47,
  s48,
  s49,
  s50,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
