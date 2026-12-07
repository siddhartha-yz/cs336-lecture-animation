// Stanford CS229 Lecture 3 · Act 6 (Scenes 51–60):
// Newton's Method, Quadratic Convergence, 3D Concave Dome & Fisher Scoring, O(n^3) Cubic Wall, GLM Outro.
// True 3Blue1Brown v4 Pure-English Standard (VISUAL_CONSTITUTION_v4 compliant):
// Zero on-screen CJK, zero bottom banners, zero idle camera jitter, museum-grade 300gsm paper plate on s03.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  SAFE,
  createAxes2D,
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
import {PAPER_INK} from '../../paper-texture';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  CUBIC_BARS,
  DOME_Z_PEAK,
  GRAD_3D_PATH,
  NEWTON_3D_PATH,
  NEWTON_ROOT,
  NEWTON_SEQ,
  QUAD_DIGIT_ROWS,
  S51_ROOT,
  concaveD1,
  concaveD2,
  concaveFn,
  convexD1,
  convexD2,
  convexFn,
  domeZ,
  gradLogErr,
  localQuadParaboloid,
  newtonCurve,
  newtonCurveDeriv,
  newtonLogErr,
  s51Deriv,
  s51LogLik,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// Helper: draw a glowing vector arrowed line along partial progress t in [0..1]
function drawArrowProg(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  t: number,
  color: string,
  {st = 2.6, a = 1, dashed = false, glow = 0, arrow = true, main = false}: {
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
  const ex = mix(x0, x1, u);
  const ey = mix(y0, y1, u);
  g.line([x0, y0, ex, ey], color, st, a, arrow && u > 0.25, main, dashed, glow);
}

// Helper: draw subtle shaded area under a 2D curve above baseline yBase
function drawCurveFill(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  yBase: number,
  color: string,
  {steps = 64, t = 1, fillAlpha = 0.14, a = 1, xMin = ax.xRange[0], xMax = ax.xRange[1]}: {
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

// Helper: draw a crisp right-angle square indicator at corner (cx, cy)
function drawRightAngle(
  g: Stage,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  color: string,
  a: number,
): void {
  if (a <= 0) return;
  g.path(
    [
      [cx + dx, cy],
      [cx + dx, cy + dy],
      [cx, cy + dy],
    ],
    color,
    2.0,
    a,
    false,
  );
}

// ---------------------------------------------------------------------------
// Scene 51 · Root-Finding Reformulation: max l(theta) <=> l'(theta) = 0
// ---------------------------------------------------------------------------
function scene51(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 36);
  const fIn = on(b, 'fCurve', 52);
  const rootOn = on(b, 'focus', 44);
  const likIn = on(b, 'likelihood', 52);
  const peakOn = on(b, 'peakTangent', 48);
  const equivOn = on(b, 'equiv', 48);

  // Vertically aligned dual 1D plots sharing exact theta axis x in [150, 1185]
  const topAx = createAxes2D({
    x0: 150,
    y0: 385,
    x1: 1185,
    y1: 95,
    xRange: [-1.4, 4.0],
    yRange: [-0.2, 2.75],
  });
  const botAx = createAxes2D({
    x0: 150,
    y0: 810,
    x1: 1185,
    y1: 455,
    xRange: [-1.4, 4.0],
    yRange: [-2.2, 2.2],
  });

  // Top axes softly present at 0.22 before likelihood enters, rising to 1.0
  const topFrameA = mix(0.22 * baseIn, 1.0, likIn);
  drawAxes2D(g, topAx, {
    a: topFrameA,
    xTicks: [-1, 0, 1, 2, 3, 4],
    yTicks: [0, 1, 2],
    gridAlpha: 0.11,
    main: true,
  });
  g.tex('\\ell(\\theta)', topAx.x0 + 36, topAx.y1 + 14, 28, 'formula', {
    color: P.purple,
    a: topFrameA,
    align: 'left',
  });

  // Bottom axes (f(theta) = l'(theta)) with crisp y = 0 horizontal axis
  drawAxes2D(g, botAx, {
    a: baseIn,
    xTicks: [-1, 0, 1, 2, 3, 4],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.11,
    main: true,
  });
  const botZeroY = botAx.py(0);
  g.line([botAx.x0, botZeroY, botAx.x1 + 18, botZeroY], P.white, 2.2, baseIn * 0.72, true, true);
  g.tex('\\theta', botAx.x1 + 36, botZeroY, 26, 'formula', {color: P.gold, a: baseIn, align: 'left'});
  g.tex('f(\\theta)', botAx.x0 + 165, botAx.y1 + 4, 28, 'formula', {
    color: P.cyan,
    a: baseIn,
    align: 'left',
  });

  // Top concave dome l(theta)
  if (likIn > 0.01) {
    drawCurveFill(g, topAx, s51LogLik, -0.2, P.purple, {
      t: likIn,
      fillAlpha: 0.13,
      a: likIn,
      xMin: -1.1,
      xMax: 3.7,
    });
    drawCurve2D(g, topAx, s51LogLik, {
      color: P.purple,
      st: 4.0,
      a: likIn,
      t: likIn,
      glow: 12,
      xMin: -1.1,
      xMax: 3.7,
      main: true,
    });
  }

  // Bottom derivative curve f(theta) = l'(theta)
  if (fIn > 0.01) {
    drawCurve2D(g, botAx, s51Deriv, {
      color: P.cyan,
      st: 4.0,
      a: fIn,
      t: fIn,
      glow: 12,
      xMin: -1.1,
      xMax: 3.7,
      main: true,
    });
  }

  // Root point (theta*, 0) on bottom plot
  const sxRoot = botAx.px(S51_ROOT);
  const syPeak = topAx.py(s51LogLik(S51_ROOT));
  if (rootOn > 0.01) {
    drawRing(g, sxRoot, botZeroY, 15, P.green, {st: 2.8, a: rootOn, glow: 12});
    drawGlowDot(g, sxRoot, botZeroY, 7, P.green, {a: rootOn, glow: 14});
    g.tex('f(\\theta^*) = 0', sxRoot + 24, botZeroY - 34, 28, 'formula', {
      color: P.green,
      a: rootOn,
      align: 'left',
    });
    g.tex('\\theta^*', sxRoot, botAx.y0 + 54, 26, 'formula', {
      color: P.green,
      a: rootOn,
    });
  }

  // Peak horizontal golden tangent + vertical emerald alignment ray shooting straight down
  if (peakOn > 0.01) {
    const tanHalf = mix(0, 145, peakOn);
    g.line(
      [sxRoot - tanHalf, syPeak, sxRoot + tanHalf, syPeak],
      P.gold,
      3.4,
      peakOn,
      false,
      true,
      false,
      14,
    );
    drawGlowDot(g, sxRoot, syPeak, 8, P.gold, {a: peakOn, glow: 16});
    g.tex("\\ell'(\\theta^*) = 0", sxRoot + 162, syPeak - 4, 28, 'formula', {
      color: P.gold,
      a: peakOn,
      align: 'left',
    });

    const rayY = mix(syPeak, botZeroY, peakOn);
    g.line([sxRoot, syPeak + 12, sxRoot, rayY], P.green, 2.8, peakOn * 0.92, false, true, true, 10);
    g.zoomRibbon([sxRoot - 6, sxRoot + 6, syPeak + 14], [sxRoot - 16, sxRoot + 16, botZeroY - 14], P.green, {
      fill2: P.gold,
      line: P.green,
      st: 1.0,
      a: peakOn * 0.65,
      fillAlpha: 0.14,
      t: peakOn,
      main: false,
    });
  }

  // Right symbolic column (x = 1270..1860): single-call unified equations, ultra-sparse English labels
  const eqX = 1565;
  const rootFindWrite = on(b, 'rootIntro', 46);
  if (rootFindWrite > 0.01) {
    g.tex(
      `\\text{Find } \\theta^* : \\textcolor{${P.cyan}}{f(\\theta^*)} = \\textcolor{${P.green}}{0}`,
      eqX,
      252,
      34,
      'formula',
      {color: P.white, a: on(b, 'rootIntro', 32), write: rootFindWrite},
    );
    g.text('Root Finding', eqX, 314, 22, 'anchor', {
      color: P.cyan,
      a: on(b, 'rootIntro', 36) * 0.9,
    });
  }

  if (equivOn > 0.01) {
    drawArrowProg(g, eqX, 368, eqX, 450, equivOn, P.gold, {st: 2.6, a: equivOn * 0.85, glow: 8});
    g.tex(
      `\\textcolor{${P.cyan}}{f(\\theta)} \\;:=\\; \\textcolor{${P.purple}}{\\ell'(\\theta)}`,
      eqX,
      504,
      36,
      'formula',
      {color: P.white, a: equivOn, write: equivOn},
    );
    g.tex(
      `\\max_{\\theta} \\textcolor{${P.purple}}{\\ell(\\theta)} \\iff \\textcolor{${P.cyan}}{\\ell'(\\theta)} = \\textcolor{${P.green}}{0}`,
      eqX,
      620,
      34,
      'formula',
      {color: P.white, a: on(b, 'equiv', 44, 18), write: on(b, 'equiv', 46, 18), glow: 6},
    );
    g.text('Stationary Point', eqX, 696, 22, 'anchor', {
      color: P.gold,
      a: on(b, 'equiv', 40, 24) * 0.9,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 52 · 1D Newton Tangent Step Derivation
// ---------------------------------------------------------------------------
function scene52(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 36);
  const startOn = on(b, 'startTheta', 40);
  const tanOn = on(b, 'tangent', 52);
  const interOn = on(b, 'intercept', 42);
  const deltaOn = on(b, 'delta', 42);
  const eq1Write = on(b, 'theta1Eq', 42);
  const triOn = on(b, 'triangle', 44);
  const eq2Write = on(b, 'slopeEq', 46);
  const eq3Write = on(b, 'newtonEq', 48);

  // Left zoomed coordinate stage (x = 98..1015, y = 105..718)
  const ax = createAxes2D({
    x0: 98,
    y0: 718,
    x1: 1015,
    y1: 105,
    xRange: [0.8, 5.1],
    yRange: [-0.32, 3.65],
  });
  drawAxes2D(g, ax, {
    a: baseIn,
    xAxisAlpha: 0,
    xTicks: [],
    yTicks: [0, 1, 2, 3],
    gridAlpha: 0.12,
    main: true,
  });
  const yZero = ax.py(0);
  g.line([ax.x0, yZero, ax.x1 + 18, yZero], P.white, 2.4, baseIn * 0.82, true, true);
  for (const xt of [1, 2, 3, 4, 5]) {
    const sx = ax.px(xt);
    g.line([sx, yZero - 5, sx, yZero + 5], P.gloss, 1.8, baseIn * 0.8);
    g.line([sx, ax.y0, sx, ax.y1], P.axis, 1.0, baseIn * 0.11);
    g.text(String(xt), sx, yZero + 24, 20, 'number', {color: P.gloss, a: baseIn * 0.85});
  }
  g.tex('\\theta', ax.x1 + 36, yZero, 26, 'formula', {color: P.gold, a: baseIn, align: 'left'});
  g.tex('f(\\theta)', ax.x0 + 28, ax.y1 + 12, 28, 'formula', {color: P.cyan, a: baseIn, align: 'left'});

  // Exact analytic curve f(theta)
  drawCurve2D(g, ax, newtonCurve, {
    color: P.cyan,
    st: 4.2,
    a: baseIn,
    t: onAt(b, 12, 54),
    glow: 12,
    xMin: 0.9,
    xMax: 4.85,
    main: true,
  });

  // Subtle green marker at true root theta* = 1.3
  const sxTrueRoot = ax.px(NEWTON_ROOT);
  drawRing(g, sxTrueRoot, yZero, 8, P.green, {st: 2.2, a: baseIn * 0.75, glow: 6});

  const t0 = NEWTON_SEQ[0]; // 4.5
  const t1 = NEWTON_SEQ[1]; // 2.822
  const f0 = newtonCurve(t0);
  const sx0 = ax.px(t0);
  const sy0 = ax.py(f0);
  const sx1 = ax.px(t1);

  // Shaded right triangle formed by (t1, 0), (t0, 0), (t0, f(t0))
  if (triOn > 0.01) {
    g.poly(
      [
        [sx1, yZero],
        [sx0, yZero],
        [sx0, sy0],
      ],
      {fill: P.gold, fill2: P.coral, line: P.gold, st: 1.4, a: triOn * 0.85, fillAlpha: 0.16, main: true},
    );
    drawRightAngle(g, sx0, yZero, -20, -20, P.gold, triOn * 0.9);
  }

  // Starting point theta^(0) & vertical height f(theta^(0))
  if (startOn > 0.01) {
    const curY = mix(yZero, sy0, startOn);
    g.line([sx0, yZero, sx0, curY], P.gold, 2.6, startOn * 0.92, false, true, true, 8);
    drawGlowDot(g, sx0, yZero, 6.5, P.gold, {a: startOn, glow: 10});
    drawGlowDot(g, sx0, sy0, 8.5, P.gold, {a: startOn, glow: 14});
    g.tex('\\theta^{(0)}', sx0, yZero + 56, 28, 'formula', {color: P.gold, a: startOn});
    g.tex('f(\\theta^{(0)})', sx0 + 18, mix(yZero, sy0, 0.5), 26, 'formula', {
      color: P.cyan,
      a: startOn,
      align: 'left',
    });
  }

  // Coral tangent ray extending cleanly from (t0, f(t0)) through (t1, 0)
  if (tanOn > 0.01) {
    const slope = newtonCurveDeriv(t0);
    const tLow = t1 - 0.18;
    const tHigh = t0 + 0.22;
    const pStart: Point = [ax.px(tHigh), ax.py(f0 + slope * (tHigh - t0))];
    const pEnd: Point = [ax.px(tLow), ax.py(f0 + slope * (tLow - t0))];
    const ex = mix(sx0, pEnd[0], tanOn);
    const ey = mix(sy0, pEnd[1], tanOn);
    g.line([pStart[0], pStart[1], ex, ey], P.coral, 3.8, tanOn, false, true, false, 12);
  }

  // Tangent x-intercept theta^(1)
  if (interOn > 0.01) {
    drawRing(g, sx1, yZero, 14, P.green, {st: 2.8, a: interOn, glow: 12});
    drawGlowDot(g, sx1, yZero, 7, P.green, {a: interOn, glow: 14});
    g.tex('\\theta^{(1)}', sx1 - 12, yZero + 56, 28, 'formula', {color: P.green, a: interOn});
  }

  // Base horizontal span bracket Delta = theta^(0) - theta^(1)
  if (deltaOn > 0.01) {
    const by = yZero + 104;
    g.line([sx1 + 4, by, sx0 - 4, by], P.gold, 2.6, deltaOn, false, false, false, 8);
    g.line([sx1 + 4, by - 9, sx1 + 4, by + 9], P.gold, 2.2, deltaOn);
    g.line([sx0 - 4, by - 9, sx0 - 4, by + 9], P.gold, 2.2, deltaOn);
    g.tex(
      `\\textcolor{${P.gold}}{\\Delta} = \\theta^{(0)} - \\theta^{(1)}`,
      (sx1 + sx0) * 0.5,
      by + 36,
      26,
      'formula',
      {color: P.white, a: deltaOn},
    );
  }

  if (triOn > 0.01) {
    const midX = mix(sx1, sx0, 0.44);
    const midY = mix(yZero, sy0, 0.44);
    g.tex("\\text{slope } f'(\\theta^{(0)})", midX - 28, midY - 46, 26, 'formula', {
      color: P.coral,
      a: triOn,
      align: 'right',
    });
  }

  // Right derivation stage (x = 1120..1865)
  const rx = 1485;

  if (eq1Write > 0.01) {
    g.line([1260, 246, 1710, 246], P.axis, 1.4, on(b, 'theta1Eq', 32) * 0.45, false, true);
    g.tex(
      `\\theta^{(1)} = \\theta^{(0)} - \\textcolor{${P.gold}}{\\Delta}`,
      rx,
      195,
      40,
      'formula',
      {color: P.white, a: on(b, 'theta1Eq', 28), write: eq1Write},
    );
  }

  if (eq2Write > 0.01) {
    g.tex(
      `\\begin{aligned}\\textcolor{${P.coral}}{f'(\\theta^{(0)})} &= \\dfrac{\\textcolor{${P.cyan}}{f(\\theta^{(0)})}}{\\textcolor{${P.gold}}{\\Delta}} \\\\[14pt] \\textcolor{${P.gold}}{\\Delta} &= \\dfrac{\\textcolor{${P.cyan}}{f(\\theta^{(0)})}}{\\textcolor{${P.coral}}{f'(\\theta^{(0)})}}\\end{aligned}`,
      rx,
      382,
      36,
      'formula',
      {color: P.white, a: on(b, 'slopeEq', 30), write: eq2Write},
    );
  }

  if (eq3Write > 0.01) {
    const boxA = on(b, 'newtonEq', 34);
    g.rect([1165, 535, 640, 148], P.gold, 2.4, boxA * 0.9, true, false, 12);
    g.tex(
      `\\theta^{(t+1)} := \\theta^{(t)} - \\dfrac{\\textcolor{${P.cyan}}{f(\\theta^{(t)})}}{\\textcolor{${P.coral}}{f'(\\theta^{(t)})}}`,
      rx,
      609,
      42,
      'formula',
      {color: P.white, a: boxA, write: eq3Write, glow: 6},
    );
    g.text('1D Newton Update', rx, 730, 23, 'anchor', {
      color: P.gold,
      a: on(b, 'newtonEq', 38, 12) * 0.92,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 53 · 300gsm Archival Cotton Paper Plate #3: CS229 Notes §2.4 Triptych
//            Exact Tangent Jumps: 4.5 -> 2.8 -> 1.8 -> 1.3 (Fountain Pen & Watercolor)
// ---------------------------------------------------------------------------
function scene53(g: Stage, b: Clock): void {
  const paperA = onAt(b, 0, 38);
  const rootOn = on(b, 'trueRoot', 38);
  const s0On = on(b, 'start45', 40);
  const s1On = on(b, 'focus', 48);
  const land1On = on(b, 'land28', 36);
  const s2On = on(b, 'step2', 48);
  const land2On = on(b, 'land18', 36);
  const s3On = on(b, 'step3', 56);
  const lockOn = on(b, 'lock13', 36);

  // Museum-grade 300gsm Arches/Fabriano archival cotton paper plate (deterministic seed, zero flicker)
  g.paper([144, 68, 1632, 752], paperA, 22953);

  // Archival monograph header & classic double booktabs rule
  g.text("Newton's Method: Tangent Intercepts", 960, 110, 28, 'anchor', {
    color: PAPER_INK.carbon,
    a: paperA * 0.94,
    weight: 700,
  });
  g.booktabsRule(194, 1726, 140, PAPER_INK.faintRule, {
    a: paperA * 0.85,
    t: paperA,
    double: true,
    seed: 5301,
  });

  const panels = [
    {x0: 198, x1: 654, active: s0On, sub: '4.5 → 2.8', wash: PAPER_INK.ochreWash, seed: 5310},
    {x0: 732, x1: 1188, active: s2On, sub: '2.8 → 1.8', wash: PAPER_INK.vermilionWash, seed: 5320},
    {x0: 1266, x1: 1722, active: s3On, sub: '1.8 → 1.4 → 1.3', wash: PAPER_INK.emeraldWash, seed: 5330},
  ] as const;

  const t0 = NEWTON_SEQ[0]; // 4.50
  const t1 = NEWTON_SEQ[1]; // 2.82
  const t2 = NEWTON_SEQ[2]; // 1.86
  const t3 = NEWTON_SEQ[3]; // 1.42
  const t4 = NEWTON_SEQ[4]; // 1.31

  const paintPanel = (idx: 0 | 1 | 2) => {
    const p = panels[idx];
    const pA = paperA * mix(0.32, 1.0, idx === 0 ? Math.max(paperA, s0On) : p.active);
    const ax = createAxes2D({
      x0: p.x0 + 38,
      y0: 545,
      x1: p.x1 - 14,
      y1: 188,
      xRange: [0.8, 5.0],
      yRange: [-0.55, 3.5],
    });
    const y0 = ax.py(0);

    // Subtle translucent watercolor wash behind each active panel plot
    g.watercolor([p.x0 + 18, 172, p.x1 - p.x0 - 20, 396], p.wash, {
      a: pA * (idx === 0 ? 0.14 : 0.16 * p.active),
      t: idx === 0 ? paperA : Math.max(0.25, p.active),
      style: 'wash',
      seed: p.seed,
      pooling: 0.85,
    });

    // Fountain-pen axes
    g.inkLine([ax.x0, ax.y0, ax.x0, ax.y1 - 8], PAPER_INK.carbon, {
      st: 1.9,
      a: pA * 0.86,
      arrow: true,
      seed: p.seed + 1,
      wobble: 0.42,
      wetTip: false,
    });
    g.inkLine([ax.x0, y0, ax.x1 + 10, y0], PAPER_INK.carbon, {
      st: 1.9,
      a: pA * 0.86,
      arrow: true,
      seed: p.seed + 2,
      wobble: 0.42,
      wetTip: false,
    });

    for (const xt of [1, 2, 3, 4, 5]) {
      const sx = ax.px(xt);
      g.line([sx, y0 - 4, sx, y0 + 5], PAPER_INK.sepia, 1.4, pA * 0.78);
      g.text(String(xt), sx, y0 + 23, 20, 'number', {color: PAPER_INK.sepia, a: pA * 0.92});
    }
    g.tex('\\theta', ax.x1 + 18, y0 + 2, 22, 'formula', {
      color: PAPER_INK.carbon,
      a: pA * 0.9,
      align: 'left',
      ink: 'fountain',
    });
    g.tex('f(\\theta)', ax.x0 + 14, ax.y1 + 4, 22, 'formula', {
      color: PAPER_INK.prussian,
      a: pA,
      align: 'left',
      ink: 'fountain',
    });

    // Curve f(theta) in deep Prussian blue fountain-pen ink
    drawCurve2D(g, ax, newtonCurve, {
      color: PAPER_INK.prussian,
      st: 3.3,
      a: pA,
      t: 1,
      glow: 0,
      xMin: 0.95,
      xMax: 4.85,
      main: false,
    });

    // True root 1.3 emerald archival dot
    const rx = ax.px(NEWTON_ROOT);
    if (rootOn > 0.01) {
      drawRing(g, rx, y0, 7.5, PAPER_INK.emerald, {st: 2.4, a: pA * rootOn, glow: 0});
      g.dot(rx, y0, 3.8, PAPER_INK.emerald, pA * rootOn);
    }

    const drawStepTangent = (
      thFrom: number,
      thTo: number,
      prog: number,
      fadeAlpha: number,
      highlight: boolean,
      seedOff: number,
    ) => {
      const u = clamp(prog);
      if (u <= 0.01 || fadeAlpha <= 0.01) return;
      const sxF = ax.px(thFrom);
      const syF = ax.py(newtonCurve(thFrom));
      const sxT = ax.px(thTo);
      const liftU = clamp(u * 2.0);
      const tanU = clamp((u - 0.35) / 0.65);

      // Dashed archival vertical lift line
      g.inkLine([sxF, y0, sxF, syF], PAPER_INK.faintRule, {
        st: 1.7,
        a: fadeAlpha * 0.88,
        t: liftU,
        dashed: true,
        seed: p.seed + seedOff,
        wobble: 0.35,
        wetTip: false,
      });
      g.dot(sxF, y0, highlight ? 5.2 : 3.8, PAPER_INK.carbon, fadeAlpha);
      g.dot(sxF, syF, highlight ? 5.6 : 4.0, highlight ? PAPER_INK.ochre : PAPER_INK.sepia, fadeAlpha * liftU);

      // Fountain-pen vermilion tangent stroke shooting to x-intercept
      if (tanU > 0.01) {
        g.inkLine([sxF, syF, sxT, y0], highlight ? PAPER_INK.vermilion : PAPER_INK.faintRule, {
          st: highlight ? 3.2 : 1.7,
          a: fadeAlpha,
          t: tanU,
          seed: p.seed + seedOff + 5,
          wobble: highlight ? 0.55 : 0.35,
          wetTip: highlight,
        });
      }
      if (tanU > 0.85) {
        const la = fadeAlpha * ease((tanU - 0.85) / 0.15);
        g.dot(sxT, y0, highlight ? 6.0 : 4.0, highlight ? PAPER_INK.vermilion : PAPER_INK.sepia, la);
      }
    };

    if (idx === 0) {
      if (s0On > 0.01) {
        g.dot(ax.px(t0), y0, 5.5, PAPER_INK.ochre, pA * s0On);
        g.tex('4.5', ax.px(t0) + 12, y0 - 20, 21, 'number', {
          color: PAPER_INK.ochre,
          a: pA * s0On,
          align: 'left',
          ink: 'fountain',
        });
      }
      drawStepTangent(t0, t1, s1On, pA, true, 10);
      if (land1On > 0.01) {
        g.tex('2.8', ax.px(t1), y0 + 50, 22, 'number', {
          color: PAPER_INK.vermilion,
          a: pA * land1On,
          ink: 'fountain',
        });
      }
    } else if (idx === 1) {
      drawStepTangent(t0, t1, 1, pA * 0.28, false, 10);
      drawStepTangent(t1, t2, s2On, pA, true, 20);
      if (land2On > 0.01) {
        g.tex('1.8', ax.px(t2), y0 + 50, 22, 'number', {
          color: PAPER_INK.vermilion,
          a: pA * land2On,
          ink: 'fountain',
        });
      }
    } else {
      drawStepTangent(t0, t1, 1, pA * 0.20, false, 10);
      drawStepTangent(t1, t2, 1, pA * 0.30, false, 20);
      drawStepTangent(t2, t3, clamp(s3On * 1.8), pA, true, 30);
      drawStepTangent(t3, t4, clamp((s3On - 0.45) / 0.55), pA, true, 40);
      if (lockOn > 0.01 || s3On > 0.85) {
        const la = pA * Math.max(lockOn, ease((s3On - 0.82) / 0.18));
        g.watercolor([rx - 18, y0 - 18, 36, 36], PAPER_INK.emeraldWash, {
          a: la * 0.35,
          t: la,
          style: 'wash',
          seed: 5390,
          pooling: 1.0,
        });
        drawRing(g, rx, y0, 13, PAPER_INK.emerald, {st: 2.8, a: la, glow: 0});
        g.inkBezier(
          [rx + 26, y0 - 94],
          [rx + 18, y0 - 58],
          [rx + 6, y0 - 34],
          [rx + 1, y0 - 17],
          PAPER_INK.emerald,
          {st: 1.9, a: la * 0.9, t: la, arrow: true, seed: 5391, wobble: 0.45},
        );
        g.tex('\\theta^* \\approx 1.3', rx + 10, y0 - 110, 22, 'formula', {
          color: PAPER_INK.emerald,
          a: la,
          align: 'left',
          ink: 'fountain',
        });
      }
    }

    // Understated archival panel caption + watercolor underline
    const midX = (p.x0 + p.x1) * 0.5;
    g.watercolor([midX - 88, 600, 176, 26], p.wash, {
      a: pA * 0.22,
      t: pA,
      style: 'underline',
      seed: p.seed + 50,
    });
    g.text(p.sub, midX, 610, 22, 'number', {
      color: PAPER_INK.carbon,
      a: pA * 0.92,
      weight: 700,
    });
  };

  paintPanel(0);
  paintPanel(1);
  paintPanel(2);

  // Bottom archival booktabs divider + single unified fountain-pen convergence chain
  g.booktabsRule(194, 1726, 650, PAPER_INK.faintRule, {
    a: paperA * 0.72,
    t: paperA,
    double: false,
    seed: 5302,
  });
  const seqA = Math.max(paperA * 0.35, s0On);
  g.tex(
    `\\textcolor{${PAPER_INK.ochre}}{\\theta^{(0)} = 4.5} \\;\\longrightarrow\\; \\textcolor{${PAPER_INK.vermilion}}{\\theta^{(1)} \\approx 2.8} \\;\\longrightarrow\\; \\textcolor{${PAPER_INK.vermilion}}{\\theta^{(2)} \\approx 1.8} \\;\\longrightarrow\\; \\textcolor{${PAPER_INK.emerald}}{\\theta^* \\approx 1.3}`,
    960,
    708,
    34,
    'formula',
    {color: PAPER_INK.carbon, a: seqA, write: on(b, 'start45', 46), ink: 'fountain'},
  );

  // Scholarly source attribution bottom-right inside archival cotton sheet
  g.text('Ma & Ng, CS229 Notes §2.4', 1732, 792, 19, 'source', {
    color: PAPER_INK.sepia,
    a: paperA * 0.88,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 54 · Applying to Log-Likelihood & Curvature Auto-Sign Invariance
// ---------------------------------------------------------------------------
function scene54(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 34);
  const swapT = on(b, 'subPrime', 56);
  const [oldA, newA] = phaseSwap(swapT);
  const signFocus = on(b, 'sameSign', 40);
  const leftPlotIn = on(b, 'finalEq', 50);
  const concAnim = on(b, 'concave', 54);
  const rightPlotIn = on(b, 'signQ', 50);
  const convAnim = on(b, 'convex', 54);

  // Top hero formula stage: strictly mutually exclusive phaseSwap
  if (oldA > 0.01) {
    g.tex(
      `\\theta^{(t+1)} := \\theta^{(t)} - \\dfrac{\\textcolor{${P.cyan}}{f(\\theta^{(t)})}}{\\textcolor{${P.coral}}{f'(\\theta^{(t)})}}`,
      960,
      152,
      48,
      'formula',
      {color: P.white, a: baseIn * oldA},
    );
  }
  if (newA > 0.01) {
    g.rect([595, 78, 730, 150], P.gold, 2.2, newA * mix(0.28, 0.88, signFocus), true, false, signFocus * 12);
    g.tex(
      `\\theta^{(t+1)} := \\theta^{(t)} \\textcolor{${P.gold}}{-} \\dfrac{\\textcolor{${P.cyan}}{\\ell'(\\theta^{(t)})}}{\\textcolor{${P.purple}}{\\ell''(\\theta^{(t)})}}`,
      960,
      152,
      48,
      'formula',
      {color: P.white, a: newA, glow: signFocus * 6},
    );
  }

  g.text('Same Minus Sign for Max & Min', 960, 266, 23, 'anchor', {
    color: P.gold,
    a: signFocus * 0.94,
  });

  // Delicate luminous curves sweeping outside the label from golden frame to each plot
  if (signFocus > 0.01) {
    g.bezier([590, 155], [465, 165], [435, 240], [435, 302], P.purple, {
      st: 2.2,
      a: signFocus * 0.78,
      t: signFocus,
      arrow: true,
      glow: 6,
    });
    g.bezier([1330, 155], [1455, 165], [1485, 240], [1485, 302], P.cyan, {
      st: 2.2,
      a: signFocus * 0.78,
      t: signFocus,
      arrow: true,
      glow: 6,
    });
  }

  // ---- Left Plot: Concave Maximize l(theta), l'' < 0 => auto uphill ----
  const axL = createAxes2D({
    x0: 145,
    y0: 760,
    x1: 865,
    y1: 420,
    xRange: [0.0, 4.0],
    yRange: [-0.2, 2.75],
  });
  const lA = mix(0.16 * baseIn, 1.0, leftPlotIn);
  drawAxes2D(g, axL, {
    a: lA,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: [0, 1, 2],
    gridAlpha: 0.1,
    main: true,
  });
  drawCurveFill(g, axL, concaveFn, -0.2, P.purple, {t: leftPlotIn, fillAlpha: 0.13, a: leftPlotIn, xMin: 0.25, xMax: 3.75});
  drawCurve2D(g, axL, concaveFn, {
    color: P.purple,
    st: 4.0,
    a: leftPlotIn,
    t: leftPlotIn,
    glow: 12,
    xMin: 0.25,
    xMax: 3.75,
    main: true,
  });

  const lPeakX = axL.px(2.0);
  const lPeakY = axL.py(concaveFn(2.0));
  drawRing(g, lPeakX, lPeakY, 12, P.green, {st: 2.6, a: leftPlotIn, glow: 10});

  const lStart = 0.85;
  const lNext = lStart - concaveD1(lStart) / concaveD2(lStart);
  if (concAnim > 0.01) {
    const curT = mix(lStart, lNext, ease(concAnim));
    const sxS = axL.px(lStart);
    const syS = axL.py(concaveFn(lStart));
    const sxE = axL.px(lNext);
    const syE = axL.py(concaveFn(lNext));
    const cx = axL.px(curT);
    const cy = axL.py(concaveFn(curT));
    g.dot(sxS, syS, 6.5, P.gold, concAnim * 0.65);
    g.bezier([sxS, syS], [mix(sxS, sxE, 0.4), syS - 72], [mix(sxS, sxE, 0.75), syE - 54], [sxE, syE], P.gold, {
      st: 3.4,
      a: concAnim,
      t: concAnim,
      arrow: true,
      glow: 12,
    });
    drawGlowDot(g, cx, cy, 8.5, P.gold, {a: concAnim, glow: 16});
  }
  g.tex(
    `\\textcolor{${P.purple}}{\\ell''(\\theta) < 0} \\;\\Longrightarrow\\; -\\dfrac{(+)}{(-)} > 0`,
    505,
    356,
    27,
    'formula',
    {color: P.white, a: Math.max(leftPlotIn * 0.75, concAnim)},
  );
  g.text('Concave · Maximize', 505, 824, 23, 'anchor', {
    color: P.purple,
    a: Math.max(leftPlotIn * 0.7, concAnim),
  });

  // ---- Right Plot: Convex Minimize J(theta), J'' > 0 => auto downhill ----
  const axR = createAxes2D({
    x0: 1055,
    y0: 760,
    x1: 1775,
    y1: 420,
    xRange: [0.0, 4.0],
    yRange: [-0.2, 2.75],
  });
  const rA = mix(0.14 * baseIn, 1.0, rightPlotIn);
  drawAxes2D(g, axR, {
    a: rA,
    xTicks: [0, 1, 2, 3, 4],
    yTicks: [0, 1, 2],
    gridAlpha: 0.1,
    main: true,
  });
  drawCurve2D(g, axR, convexFn, {
    color: P.cyan,
    st: 4.0,
    a: rightPlotIn,
    t: rightPlotIn,
    glow: 12,
    xMin: 0.25,
    xMax: 3.75,
    main: true,
  });

  const rMinX = axR.px(2.0);
  const rMinY = axR.py(convexFn(2.0));
  drawRing(g, rMinX, rMinY, 12, P.green, {st: 2.6, a: rightPlotIn, glow: 10});

  const rStart = 3.15;
  const rNext = rStart - convexD1(rStart) / convexD2(rStart);
  if (convAnim > 0.01) {
    const curT = mix(rStart, rNext, ease(convAnim));
    const sxS = axR.px(rStart);
    const syS = axR.py(convexFn(rStart));
    const sxE = axR.px(rNext);
    const syE = axR.py(convexFn(rNext));
    const cx = axR.px(curT);
    const cy = axR.py(convexFn(curT));
    g.dot(sxS, syS, 6.5, P.gold, convAnim * 0.65);
    g.bezier([sxS, syS], [mix(sxS, sxE, 0.35), syS + 30], [mix(sxS, sxE, 0.7), syE + 62], [sxE, syE], P.gold, {
      st: 3.4,
      a: convAnim,
      t: convAnim,
      arrow: true,
      glow: 12,
    });
    drawGlowDot(g, cx, cy, 8.5, P.gold, {a: convAnim, glow: 16});
  }
  g.tex(
    `\\textcolor{${P.cyan}}{J''(\\theta) > 0} \\;\\Longrightarrow\\; -\\dfrac{(+)}{(+)} < 0`,
    1415,
    356,
    27,
    'formula',
    {color: P.white, a: Math.max(rightPlotIn * 0.75, convAnim)},
  );
  g.text('Convex · Minimize', 1415, 824, 23, 'anchor', {
    color: P.cyan,
    a: Math.max(rightPlotIn * 0.7, convAnim),
  });
}

// ---------------------------------------------------------------------------
// Scene 55 · Quadratic Convergence: Digit Doubling (0.01 -> 0.0001 -> 0.00000001)
//            & Log-Error Waterfall Plunge
// ---------------------------------------------------------------------------
function scene55(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 36);
  const quadWrite = on(b, 'quadTitle', 44);
  const dblOn = on(b, 'focus', 40);
  const r0On = on(b, 'err0', 38);
  const r1On = on(b, 'err1', 38);
  const r2On = on(b, 'err2', 42);
  const tenOn = on(b, 'tenIter', 38);

  // ---- Left Stage: Quadratic Bound & Digit-Doubling Precision Gauge ----
  if (quadWrite > 0.01) {
    g.tex(
      `\\left|\\theta^{(t+1)} - \\theta^*\\right| \\;\\le\\; C\\,\\left|\\theta^{(t)} - \\theta^*\\right|^{\\textcolor{${P.gold}}{2}}`,
      515,
      128,
      37,
      'formula',
      {color: P.white, a: on(b, 'quadTitle', 28), write: quadWrite, glow: 4},
    );
  }

  const rowYs = [282, 448, 614] as const;
  const rowProgs = [Math.max(dblOn * 0.32, r0On), r1On, r2On] as const;
  const cellStartX = 266;
  const cellW = 54;
  const cellGap = 8;
  const cellH = 66;
  const spanRight = (n: number) => cellStartX + n * (cellW + cellGap) - cellGap;

  if (r1On > 0.01) {
    g.zoomRibbon(
      [cellStartX, spanRight(2), rowYs[0] + cellH * 0.5 + 6],
      [cellStartX, spanRight(4), rowYs[1] - cellH * 0.5 - 6],
      P.green,
      {fill2: P.gold, line: P.gold, st: 1.6, a: r1On * 0.85, fillAlpha: 0.16, t: r1On, main: true},
    );
    g.tex('\\times 2', spanRight(3) + 84, (rowYs[0] + rowYs[1]) * 0.5, 25, 'formula', {
      color: P.gold,
      a: r1On,
    });
  }
  if (r2On > 0.01) {
    g.zoomRibbon(
      [cellStartX, spanRight(4), rowYs[1] + cellH * 0.5 + 6],
      [cellStartX, spanRight(8), rowYs[2] - cellH * 0.5 - 6],
      P.green,
      {fill2: P.gold, line: P.gold, st: 1.6, a: r2On * 0.85, fillAlpha: 0.16, t: r2On, main: true},
    );
    g.tex('\\times 2', spanRight(6) + 92, (rowYs[1] + rowYs[2]) * 0.5, 25, 'formula', {
      color: P.gold,
      a: r2On,
    });
  }

  QUAD_DIGIT_ROWS.forEach((row, idx) => {
    const p = rowProgs[idx];
    if (p <= 0.01) return;
    const ry = rowYs[idx];
    g.tex(row.iter.latex, 96, ry, 28, 'formula', {color: P.gold, a: p, align: 'left'});
    g.text('0.', 222, ry, 38, 'number', {color: P.white, a: p, font: 'mono', weight: 700});

    row.digits.forEach((digit, di) => {
      const cx = cellStartX + di * (cellW + cellGap);
      const cellA = clamp(p * 1.35 - di * 0.07);
      const isLast = di === row.digits.length - 1;
      g.gradRect(
        [cx, ry - cellH * 0.5, cellW, cellH],
        isLast ? P.gold : P.green,
        isLast ? P.orange : P.cyan,
        {
          dir: 'y',
          line: isLast ? P.gold : P.green,
          st: 1.8,
          a: Math.max(p * 0.28, cellA) * 0.9,
          glow: isLast ? 10 : 6,
          main: true,
        },
      );
      g.text(digit, cx + cellW * 0.5, ry + 1, 36, 'number', {
        color: P.bg,
        a: Math.max(p * 0.28, cellA),
        font: 'mono',
        weight: 700,
      });
    });

    const rightX = Math.max(spanRight(row.digits.length) + 26, 796);
    g.tex(row.pow.latex, rightX, ry - 15, 26, 'formula', {color: P.cyan, a: p, align: 'left'});
    g.text(row.countLabel, rightX, ry + 20, 22, 'anchor', {
      color: P.green,
      a: p,
      align: 'left',
      weight: 700,
    });
  });

  g.text('Quadratic Convergence', 495, 778, 24, 'anchor', {
    color: P.green,
    a: Math.max(baseIn * 0.72, dblOn),
  });

  // ---- Right Stage: Log10 Error vs Iteration Comparison ----
  const ax = createAxes2D({
    x0: 1135,
    y0: 715,
    x1: 1835,
    y1: 170,
    xRange: [0, 50],
    yRange: [-12.5, 0.6],
  });
  drawAxes2D(g, ax, {
    a: baseIn,
    xTicks: [0, 10, 20, 30, 40, 50],
    yTicks: [],
    gridAlpha: 0.12,
    main: true,
  });

  const logTicks: readonly [number, {latex: string}][] = [
    [0, {latex: '10^0'}],
    [-4, {latex: '10^{-4}'}],
    [-8, {latex: '10^{-8}'}],
    [-12, {latex: '10^{-12}'}],
  ];
  for (const [yv, tick] of logTicks) {
    const sy = ax.py(yv);
    g.line([ax.x0, sy, ax.x1, sy], P.axis, 1.0, baseIn * 0.18);
    g.line([ax.x0 - 6, sy, ax.x0 + 5, sy], P.gloss, 1.8, baseIn * 0.85);
    g.tex(tick.latex, ax.x0 - 16, sy, 21, 'number', {color: P.gloss, a: baseIn * 0.9, align: 'right'});
  }
  g.text('Iterations', 1485, 778, 22, 'anchor', {color: P.gloss, a: baseIn * 0.88});
  g.tex('\\left|\\theta^{(t)} - \\theta^*\\right|', ax.x0 + 26, ax.y1 - 24, 24, 'formula', {
    color: P.white,
    a: baseIn * 0.92,
    align: 'left',
  });

  // Slow linear Gradient Ascent line (P.cyan)
  const gradProg = onAt(b, 48, 66);
  drawCurve2D(g, ax, gradLogErr, {
    color: P.cyan,
    st: 3.4,
    a: gradProg * 0.9,
    t: gradProg,
    glow: 8,
    xMin: 0,
    xMax: 50,
    main: true,
  });
  if (gradProg > 0.6) {
    const la = ease((gradProg - 0.6) / 0.4);
    g.text('Gradient Ascent', ax.px(35), ax.py(gradLogErr(35)) - 30, 22, 'anchor', {
      color: P.cyan,
      a: la,
    });
  }

  // Steep quadratic Newton waterfall plunge (P.gold)
  const newtProg = onAt(b, 140, 72);
  drawCurve2D(g, ax, newtonLogErr, {
    color: P.gold,
    st: 4.2,
    a: newtProg,
    t: newtProg,
    glow: 14,
    xMin: 0,
    xMax: 9.2,
    main: true,
  });
  if (newtProg > 0.65) {
    const la = ease((newtProg - 0.65) / 0.35);
    g.text("Newton's Method", ax.px(11.5), ax.py(-5.6), 22, 'anchor', {
      color: P.gold,
      a: la,
      align: 'left',
      weight: 700,
    });
  }

  // Machine-precision milestone at ~10 iterations
  const sx10 = ax.px(10);
  const sy12 = ax.py(-12);
  if (tenOn > 0.01) {
    g.line([sx10, ax.y0, sx10, sy12], P.green, 2.2, tenOn * 0.85, false, false, true, 8);
    drawRing(g, ax.px(9.0), sy12, 12, P.green, {st: 2.8, a: tenOn, glow: 14});
    drawGlowDot(g, ax.px(9.0), sy12, 5.5, P.green, {a: tenOn, glow: 14});
    safeText(g, '~10 iterations', sx10 + 22, sy12 - 22, 23, 'anchor', {
      color: P.green,
      a: tenOn,
      align: 'left',
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 56 · Multidimensional Newton-Raphson / Fisher Scoring
//            3D Concave Log-Likelihood Dome + Local Quadratic Paraboloid Leaps
//            (cinema3d.ts Flagship Stage #4; smooth orbit settles before f=2760)
// ---------------------------------------------------------------------------
function scene56(g: Stage, b: Clock): void {
  const surfIn = onAt(b, 0, 44);
  const fisherOn = on(b, 'fisher', 38);
  const vecEqWrite = on(b, 'newtonVecEq', 48);
  const hessOn = on(b, 'hessianDef', 42);
  const hijWrite = on(b, 'hijEq', 46);
  const quadSurfOn = on(b, 'quadSurf', 52);
  const leapOn = on(b, 'leapPeak', 56);

  // Smooth deterministic 3D orbit that settles completely still by f=2760 (0-shimmer reading window!)
  const orbitT = ease(clamp(b.frame / 2760));
  const cam = makeCam3D({
    yaw: mix(-0.78, -0.56, orbitT),
    pitch: mix(0.45, 0.48, orbitT),
    dist: 6.4,
    cx: 540,
    cy: 416,
    scale: 845,
    target: [0, 0, 0.92],
    lightDir: [0.45, -0.52, 0.72],
  });

  // Base parameter grid z = 0
  drawGrid3D(g, cam, {
    xRange: [-1.85, 1.85],
    yRange: [-1.85, 1.85],
    z: 0,
    stepX: 0.74,
    stepY: 0.74,
    color: P.blue,
    borderColor: P.cyan,
    a: surfIn * 0.28,
    borderAlpha: surfIn * 0.72,
    st: 1.1,
    main: true,
  });

  // 3D Axes placed at far-left corner [-1.85, 1.85, 0]
  drawAxes3D(g, cam, {
    xRange: [-1.85, 1.85],
    yRange: [-1.85, 1.85],
    zRange: [0, 2.55],
    origin: [-1.85, 1.85, 0],
    ticks: 4,
    color: P.gloss,
    a: surfIn * 0.82,
    st: 2.0,
    main: true,
  });

  const pX = cam.project([2.06, -1.85, 0]);
  const pY = cam.project([-1.85, 2.06, 0]);
  const pZ = cam.project([-1.85, 1.85, 2.78]);
  if (pX.visible) g.tex('\\theta_0', pX.x, pX.y, 24, 'formula', {color: P.gold, a: surfIn * 0.9});
  if (pY.visible) g.tex('\\theta_1', pY.x - 10, pY.y + 8, 24, 'formula', {color: P.gold, a: surfIn * 0.9});
  if (pZ.visible) g.tex('\\ell(\\theta)', pZ.x - 8, pZ.y - 6, 26, 'formula', {color: P.purple, a: surfIn * 0.95});

  // Painter-sorted 3D surfaces: Purple Concave Log-Likelihood Dome + Translucent Golden Local Quadratic Paraboloid
  const p0 = NEWTON_3D_PATH[0];
  const surfaces = [
    {
      fn: (u: number, v: number) => domeZ(u, v),
      uRange: [-1.8, 1.8] as const,
      vRange: [-1.8, 1.8] as const,
      opts: {
        nu: 18,
        nv: 18,
        color: P.purple,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: surfIn * 0.62,
        shadeStrength: 0.52,
        zClip: [0.06, 2.35] as const,
        yMaxScreen: 785,
        main: true,
      },
    },
    ...(quadSurfOn > 0.02
      ? [
          {
            fn: (u: number, v: number) => localQuadParaboloid(p0[0], p0[1], u, v) + 0.035,
            uRange: [-1.62, 0.45] as const,
            vRange: [-1.35, 0.38] as const,
            opts: {
              nu: 12,
              nv: 12,
              color: P.gold,
              color2: P.orange,
              wireColor: P.gold,
              wireSt: 0.85,
              a: quadSurfOn * 0.50,
              shadeStrength: 0.44,
              zClip: [0.12, 2.42] as const,
              yMaxScreen: 785,
              main: false,
            },
          },
        ]
      : []),
  ];
  drawSurfaces3D(g, cam, surfaces);

  // Summit emerald beacon at (0, 0, DOME_Z_PEAK)
  const summitP = cam.project([0, 0, DOME_Z_PEAK + 0.03]);
  if (summitP.visible) {
    drawRing(g, summitP.x, summitP.y, 13, P.green, {st: 2.8, a: surfIn, glow: 14});
    drawGlowDot(g, summitP.x, summitP.y, 6, P.green, {a: surfIn, glow: 14});
  }

  // Slow zig-zagging Cyan Gradient Ascent trajectory crawling up the flank
  const gradStepProgress = clamp((b.frame - 180) / 960);
  if (gradStepProgress > 0.01) {
    const exactIdx = gradStepProgress * (GRAD_3D_PATH.length - 1);
    const kMax = Math.floor(exactIdx);
    const frac = exactIdx - kMax;
    const gPts: Vec3[] = [];
    for (let k = 0; k <= kMax; k++) {
      const pt = GRAD_3D_PATH[k];
      gPts.push([pt[0], pt[1], pt[2] + 0.04]);
    }
    if (kMax < GRAD_3D_PATH.length - 1 && frac > 0.005) {
      const a3 = GRAD_3D_PATH[kMax];
      const b3 = GRAD_3D_PATH[kMax + 1];
      gPts.push([mix(a3[0], b3[0], frac), mix(a3[1], b3[1], frac), mix(a3[2], b3[2], frac) + 0.04]);
    }
    drawCurve3D(g, cam, gPts, P.cyan, {st: 3.2, a: surfIn * 0.92, glow: 10});
    const head = gPts[gPts.length - 1];
    const hp = cam.project(head);
    if (hp.visible) drawGlowDot(g, hp.x, hp.y, 6.2, P.cyan, {a: surfIn, glow: 12});
  }

  // Giant Golden Newton Parabolic Tangent Leaps (3 hops straight to the emerald peak)
  const newtonTotalProg = clamp(mix(on(b, 'newtonVecEq', 160) * 0.35, 1.0, leapOn));
  if (newtonTotalProg > 0.01) {
    const hops = NEWTON_3D_PATH.length - 1;
    const scaled = newtonTotalProg * hops;
    for (let h = 0; h < hops; h++) {
      const hu = clamp(scaled - h);
      if (hu <= 0.005) continue;
      const a3 = NEWTON_3D_PATH[h];
      const b3 = NEWTON_3D_PATH[h + 1];
      const arcPts: Vec3[] = [];
      const segs = 24;
      const lift = h === 0 ? 0.36 : h === 1 ? 0.22 : 0.12;
      for (let s = 0; s <= segs; s++) {
        const f = (s / segs) * hu;
        const u = mix(a3[0], b3[0], f);
        const v = mix(a3[1], b3[1], f);
        const z = mix(a3[2], b3[2], f) + lift * Math.sin(f * Math.PI) + 0.05;
        arcPts.push([u, v, z]);
      }
      drawCurve3D(g, cam, arcPts, P.gold, {st: 4.2, a: surfIn, glow: 14});
      const ap = cam.project([a3[0], a3[1], a3[2] + 0.05]);
      if (ap.visible) drawGlowDot(g, ap.x, ap.y, 6.5, P.gold, {a: surfIn * 0.85, glow: 10});
      if (hu < 0.99 || h === hops - 1) {
        const tip = arcPts[arcPts.length - 1];
        const tp = cam.project(tip);
        if (tp.visible) drawGlowDot(g, tp.x, tp.y, 8.8, P.gold, {a: surfIn, glow: 18});
      }
    }
  }

  // Clean bottom-left legend for the 3D stage
  const legY = 826;
  drawGlowDot(g, 148, legY, 6, P.gold, {a: surfIn * 0.95, glow: 10});
  g.text('Newton (3 leaps)', 166, legY, 22, 'anchor', {color: P.gold, a: surfIn * 0.95, align: 'left'});
  drawGlowDot(g, 438, legY, 6, P.cyan, {a: surfIn * 0.95, glow: 10});
  g.text('Gradient Ascent', 456, legY, 22, 'anchor', {
    color: P.cyan,
    a: surfIn * 0.9,
    align: 'left',
  });

  // ---- Right Symbolic & Hessian Matrix Stage (x = 1075..1865) ----
  const rx = 1470;
  g.text('Newton-Raphson / Fisher Scoring', rx, 108, 23, 'anchor', {
    color: P.gold,
    a: fisherOn * 0.92,
  });

  if (vecEqWrite > 0.01) {
    const eqA = on(b, 'newtonVecEq', 32);
    g.rect([1105, 152, 730, 124], P.gold, 2.2, eqA * 0.85, true, false, 10);
    g.tex(
      `\\theta^{(t+1)} := \\theta^{(t)} - \\textcolor{${P.purple}}{H^{-1}} \\textcolor{${P.cyan}}{\\nabla_\\theta \\ell(\\theta)}`,
      rx,
      214,
      42,
      'formula',
      {color: P.white, a: eqA, write: vecEqWrite, glow: 6},
    );
  }

  if (hijWrite > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{H_{ij}} = \\dfrac{\\partial^2 \\ell(\\theta)}{\\partial \\theta_i \\, \\partial \\theta_j}, \\quad \\textcolor{${P.purple}}{H} \\in \\mathbb{R}^{(n+1)\\times(n+1)}`, rx, 368, 31, 'formula', {color: P.white, a: on(b, 'hijEq', 30), write: hijWrite});
  }

  if (hessOn > 0.01) {
    const mx0 = 1235;
    const my0 = 468;
    const mw = 470;
    const mh = 250;
    drawBracket(g, mx0 + 16, my0, my0 + mh, 'left', {color: P.purple, st: 3.0, a: hessOn, hook: 20, glow: 8});
    drawBracket(g, mx0 + mw - 16, my0, my0 + mh, 'right', {
      color: P.purple,
      st: 3.0,
      a: hessOn,
      hook: 20,
      glow: 8,
    });
    g.tex(`\\begin{matrix} \\dfrac{\\partial^2 \\ell}{\\partial \\theta_0^2} & \\cdots & \\dfrac{\\partial^2 \\ell}{\\partial \\theta_0 \\partial \\theta_n} \\\\[16pt] \\vdots & \\ddots & \\vdots \\\\[16pt] \\dfrac{\\partial^2 \\ell}{\\partial \\theta_n \\partial \\theta_0} & \\cdots & \\dfrac{\\partial^2 \\ell}{\\partial \\theta_n^2} \\end{matrix}`, rx, my0 + mh * 0.5, 28, 'formula', {color: P.white, a: hessOn});
    g.text('Local Quadratic Fit', rx, 782, 23, 'anchor', {
      color: P.purple,
      a: Math.max(hessOn * 0.7, quadSurfOn),
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 57 · Q#3: Newton Advantages vs High-Dim Cost Tradeoff (Question Hold!)
//            CRITICAL: Keep (960, 831) 100% SPOTLESS for 180f #FFD43B ring!
//            All artwork strictly y <= 700, 100% static settled window (0 shimmer).
// ---------------------------------------------------------------------------
function scene57(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 36);
  const prosOn = on(b, 'pros', 40);
  const quadProOn = on(b, 'quadPro', 40);
  const vsGradOn = on(b, 'focus', 40);
  const highOn = on(b, 'highDim', 48);
  const [preQ, postQ] = phaseSwap(on(b, 'whyDrop', 44));

  // Mutually exclusive top cue (zero ghost overlap; kind === 'question' allows '?')
  if (preQ > 0.01) {
    g.text('Speed vs. Dimension', 960, 82, 26, 'anchor', {
      color: P.gold,
      a: baseIn * preQ * 0.9,
    });
  }
  if (postQ > 0.01) {
    g.text('Why drop Newton at large n?', 960, 82, 32, 'question', {
      color: P.gold,
      a: postQ,
      weight: 700,
    });
  }

  // ---- Center Minimalist Balance Scale (Fulcrum at (960, 560), bottom <= 665) ----
  const tiltAngle = mix(-0.085, 0.135, highOn);
  const pivotX = 960;
  const pivotY = 560;
  const halfBeam = 415;
  const lx = pivotX - Math.cos(tiltAngle) * halfBeam;
  const ly = pivotY - Math.sin(tiltAngle) * halfBeam;
  const rx = pivotX + Math.cos(tiltAngle) * halfBeam;
  const ry = pivotY + Math.sin(tiltAngle) * halfBeam;

  // Fulcrum pedestal (strictly y <= 662, >130px above countdown ring!)
  g.poly(
    [
      [pivotX, pivotY + 6],
      [pivotX - 42, pivotY + 96],
      [pivotX + 42, pivotY + 96],
    ],
    {fill: P.gold, fill2: P.axis, line: P.gold, st: 2.0, a: baseIn * 0.85, fillAlpha: 0.22, main: true},
  );
  g.line([pivotX - 96, pivotY + 98, pivotX + 96, pivotY + 98], P.gloss, 2.4, baseIn * 0.78);
  g.line([lx, ly, rx, ry], P.gold, 3.6, baseIn * 0.95, false, true, false, 10);
  drawGlowDot(g, pivotX, pivotY, 8, P.gold, {a: baseIn, glow: 12});
  drawGlowDot(g, lx, ly, 6.5, P.green, {a: baseIn, glow: 10});
  drawGlowDot(g, rx, ry, 6.5, P.coral, {a: Math.max(baseIn * 0.45, highOn), glow: 10});

  // Roberval-style horizontal pan trays elevated on short vertical stems above beam tips
  g.line([lx, ly - 2, lx, ly - 28], P.green, 2.2, baseIn * 0.8);
  g.line([lx - 155, ly - 28, lx + 155, ly - 28], P.green, 2.6, baseIn * 0.85, false, true);
  g.line([rx, ry - 2, rx, ry - 28], P.purple, 2.2, Math.max(baseIn * 0.35, highOn) * 0.85);
  g.line([rx - 165, ry - 28, rx + 165, ry - 28], P.purple, 2.6, Math.max(baseIn * 0.35, highOn) * 0.9, false, true);

  // ---- Left Pan Content: Newton's Strengths (Pure English + LaTeX) ----
  const leftCx = lx;
  const leftBaseY = ly - 38;

  g.line([leftCx - 290, leftBaseY - 300, leftCx - 290, leftBaseY - 34], P.green, 3.4, baseIn * 0.9, false, true, false, 10);

  g.text("Newton's Method", leftCx - 262, leftBaseY - 278, 28, 'anchor', {
    color: P.green,
    a: baseIn,
    align: 'left',
    weight: 700,
  });

  if (prosOn > 0.01) {
    g.tex(`\\text{No learning rate } \\textcolor{${P.gold}}{\\alpha}`, leftCx - 262, leftBaseY - 212, 26, 'formula', {
      color: P.white,
      a: prosOn,
      align: 'left',
    });
  }
  if (quadProOn > 0.01) {
    g.text('Quadratic convergence', leftCx - 262, leftBaseY - 148, 25, 'anchor', {
      color: P.white,
      a: quadProOn,
      align: 'left',
    });
    g.text('~10 iterations', leftCx - 262, leftBaseY - 104, 24, 'number', {
      color: P.green,
      a: quadProOn,
      align: 'left',
      weight: 700,
    });
  }

  // Mini step-count comparison bars
  if (vsGradOn > 0.01) {
    const barX = leftCx - 262;
    const barY = leftBaseY - 66;
    g.gradRect([barX, barY, 44, 18], P.gold, P.green, {line: P.gold, st: 1.2, a: vsGradOn, glow: 8, main: false});
    g.text('~10 steps', barX + 58, barY + 9, 20, 'number', {color: P.gold, a: vsGradOn, align: 'left'});
    g.gradRect([barX, barY + 26, 224, 14], P.cyan, P.blue, {line: P.cyan, st: 1.0, a: vsGradOn * 0.65, main: false});
    g.text('100–1,000 steps', barX + 238, barY + 33, 20, 'number', {color: P.cyan, a: vsGradOn * 0.85, align: 'left'});
  }

  // ---- Right Pan Content: Colossal High-Dim Hessian Silhouette (100% deterministic, zero shimmer!) ----
  const rightCx = rx;
  const rightBaseY = ry - 40;
  const rA = Math.max(baseIn * 0.22, highOn);

  g.text('n = 10,000 – 50,000', rightCx, rightBaseY - 344, 30, 'number', {
    color: P.coral,
    a: highOn,
    weight: 700,
  });
  g.text('High-Dim Parameters', rightCx, rightBaseY - 304, 22, 'gloss', {
    color: P.gloss,
    a: highOn * 0.9,
  });

  const matSize = 186;
  const mx = rightCx - matSize * 0.5;
  const my = rightBaseY - 268;
  const gridN = 8;
  const cellS = matSize / gridN;
  for (let r = 0; r < gridN; r++) {
    for (let c = 0; c < gridN; c++) {
      const isDiag = r === c;
      const dist = Math.abs(r - c) / (gridN - 1);
      const cellReveal = Math.max(baseIn * 0.22, ease(clamp((highOn - (r + c) * 0.025) / 0.65)));
      const shade = isDiag ? 0.92 : mix(0.56, 0.28, dist);
      g.gradRect(
        [mx + c * cellS + 2, my + r * cellS + 2, cellS - 4, cellS - 4],
        isDiag ? P.coral : P.purple,
        isDiag ? P.gold : P.magenta,
        {
          dir: 'x',
          line: isDiag ? P.coral : P.purple,
          st: 0.7,
          a: cellReveal * shade,
          main: true,
        },
      );
    }
  }
  drawBracket(g, mx - 12, my - 4, my + matSize + 4, 'left', {
    color: P.purple,
    st: 3.0,
    a: rA,
    hook: 16,
    glow: 10,
  });
  drawBracket(g, mx + matSize + 12, my - 4, my + matSize + 4, 'right', {
    color: P.purple,
    st: 3.0,
    a: rA,
    hook: 16,
    glow: 10,
  });

  g.tex(
    `\\textcolor{${P.purple}}{H} \\in \\mathbb{R}^{(n+1)\\times(n+1)}`,
    rightCx,
    my + matSize + 36,
    28,
    'formula',
    {color: P.white, a: rA},
  );
}

// ---------------------------------------------------------------------------
// Scene 58 · O(n^3) Hessian Cubic Wall & Engineering Watershed
// ---------------------------------------------------------------------------
function scene58(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 36);
  const [preCubicA, postCubicA] = phaseSwap(on(b, 'cubic', 44));
  const cubicWrite = on(b, 'cubic', 44);
  const lowWinOn = on(b, 'lowWin', 38);
  const highOn = on(b, 'highDim', 44);
  const elem25On = on(b, 'elements25', 42);
  const ruleOn = on(b, 'rule', 42);
  const gradRuleOn = on(b, 'gradRule', 40);

  // ---- Left Stage: Log10 O(n^3) Cubic Cost Wall (x = 75..1170) ----
  if (preCubicA > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{H} \\in \\mathbb{R}^{(n+1)\\times(n+1)}`, 600, 118, 36, 'formula', {
      color: P.white,
      a: baseIn * preCubicA,
    });
  }
  if (postCubicA > 0.01) {
    g.tex(`\\text{Per-Step Inversion: } \\textcolor{${P.purple}}{H^{-1}} \\sim \\textcolor{${P.coral}}{O(n^3)}`, 600, 118, 38, 'formula', {color: P.white, a: postCubicA, write: cubicWrite, glow: 6});
  }

  // Logarithmic horizontal bar chart: log10(n^3) in [0..15]
  const barX0 = 265;
  const maxBarW = 635;
  const barYs = [215, 315, 445, 550, 655] as const;
  const barH = 54;

  g.line([barX0, 180, barX0, 725], P.gloss, 2.2, baseIn * 0.85, false, true);
  for (const exp of [3, 6, 9, 12, 15]) {
    const gx = barX0 + (exp / 15) * maxBarW;
    g.line([gx, 185, gx, 725], P.axis, 1.0, baseIn * 0.22);
    g.tex(`10^{${exp}}`, gx, 750, 20, 'number', {color: P.gloss, a: baseIn * 0.82});
  }

  const divY = 398;
  g.line([105, divY, 1145, divY], P.gold, 1.8, Math.max(baseIn * 0.25, highOn) * 0.72, false, false, true);

  CUBIC_BARS.forEach((bar, i) => {
    const rawP = on(b, bar.cue, 42, bar.delayFrames);
    const p = i < 2 ? Math.max(baseIn * 0.32, rawP) : rawP;
    if (p <= 0.01) return;
    const by = barYs[i];
    const targetW = (bar.log10Ops / 15) * maxBarW;
    const curW = Math.max(8, targetW * ease(p));
    const isHero25 = bar.nLabel === 'n = 50,000';

    g.text(bar.nLabel, barX0 - 20, by + barH * 0.5, 24, 'number', {
      color: bar.isWall ? P.coral : P.green,
      a: p,
      align: 'right',
      weight: 700,
    });

    g.gradRect([barX0, by, curW, barH], bar.fill, bar.fill2, {
      dir: 'x',
      line: isHero25 ? P.gold : bar.fill,
      st: isHero25 ? 2.4 : 1.6,
      a: p * 0.92,
      glow: isHero25 ? 14 : bar.isWall ? 8 : 6,
      main: true,
    });

    const lx = barX0 + curW + 20;
    const opsW = measureTex(bar.ops.latex, 24).width;
    const safeLx = Math.min(lx, 1155 - opsW);
    g.tex(bar.ops.latex, safeLx, by + (bar.extraNote ? 16 : barH * 0.5), 24, 'number', {
      color: bar.isWall ? P.gold : P.white,
      a: p,
      align: 'left',
    });
    if (bar.extraNote) {
      safeText(g, bar.extraNote, safeLx, by + 44, 21, 'anchor', {
        color: P.coral,
        a: p,
        align: 'left',
        weight: 700,
        maxX: 1175,
      });
    }
  });

  g.text('Cubic Inversion Wall (Log Scale)', 600, 818, 23, 'anchor', {
    color: P.coral,
    a: Math.max(baseIn * 0.65, highOn),
  });

  // ---- Right Stage: Matrix Size Contrast + Engineering Rule of Thumb ----
  const topY = 175;
  const lowA = Math.max(baseIn * 0.35, lowWinOn);
  g.gradRect([1275, topY + 72, 46, 46], P.green, P.cyan, {
    line: P.green,
    st: 2.0,
    a: lowA,
    glow: 10,
    main: true,
  });
  g.tex('50 \\times 50', 1298, topY + 148, 23, 'number', {color: P.green, a: lowA});
  g.text('Effortless', 1298, topY + 184, 21, 'gloss', {color: P.gloss, a: lowA});

  drawArrowProg(g, 1365, topY + 95, 1465, topY + 95, Math.max(highOn, elem25On), P.gold, {
    st: 2.4,
    a: Math.max(highOn, elem25On) * 0.85,
  });

  const bigA = Math.max(highOn * 0.65, elem25On);
  const bx = 1500;
  const by = topY + 12;
  const bs = 166;
  const gn = 6;
  const cs = bs / gn;
  for (let r = 0; r < gn; r++) {
    for (let c = 0; c < gn; c++) {
      g.gradRect([bx + c * cs + 1.5, by + r * cs + 1.5, cs - 3, cs - 3], P.coral, P.purple, {
        dir: 'y',
        line: P.coral,
        st: 0.7,
        a: bigA * (r === c ? 0.9 : 0.45),
        main: false,
      });
    }
  }
  g.rect([bx - 4, by - 4, bs + 8, bs + 8], P.coral, 2.2, bigA, true, false, 10);
  g.tex('2.5 \\times 10^9', bx + bs + 22, by + 64, 25, 'number', {
    color: P.gold,
    a: bigA,
    align: 'left',
  });
  safeText(g, 'entries', bx + bs + 22, by + 102, 21, 'anchor', {
    color: P.coral,
    a: bigA,
    align: 'left',
    maxX: SAFE.right,
  });

  // Bottom Practical Rule of Thumb (pure English + LaTeX, luminous vertical accent bars)
  const wY1 = 485;
  const wY2 = 650;
  if (ruleOn > 0.01) {
    g.line([1245, wY1 - 24, 1245, wY1 + 88], P.green, 4.2, ruleOn, false, true, false, 10);
    g.tex(`\\text{Low–Mod Dim } (\\textcolor{${P.green}}{n \\le 100})`, 1272, wY1, 26, 'formula', {
      color: P.green,
      a: ruleOn,
      align: 'left',
    });
    g.text('Newton · 10–15 iterations', 1272, wY1 + 42, 23, 'anchor', {
      color: P.white,
      a: ruleOn * 0.94,
      align: 'left',
    });
    g.text('Exact second-order leaps', 1272, wY1 + 76, 20, 'gloss', {
      color: P.gloss,
      a: ruleOn * 0.84,
      align: 'left',
    });
  }

  if (gradRuleOn > 0.01) {
    g.line([1245, wY2 - 24, 1245, wY2 + 88], P.cyan, 4.2, gradRuleOn, false, true, false, 10);
    g.tex(`\\text{High Dim } (\\textcolor{${P.cyan}}{n \\ge 10{,}000})`, 1272, wY2, 26, 'formula', {
      color: P.cyan,
      a: gradRuleOn,
      align: 'left',
    });
    g.tex(`\\text{Gradient Methods } \\cdot \\; \\textcolor{${P.gold}}{O(n)}`, 1272, wY2 + 42, 23, 'formula', {
      color: P.white,
      a: gradRuleOn * 0.94,
      align: 'left',
    });
    g.text('Linear cost per step', 1272, wY2 + 76, 20, 'gloss', {
      color: P.gloss,
      a: gradRuleOn * 0.84,
      align: 'left',
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 59 · Panoramic 4-Totem Causal Scroll: Unified Lecture 3 Synthesis
// ---------------------------------------------------------------------------
function scene59(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 36);
  const p1 = on(b, 'p1Lwr', 44);
  const p2 = on(b, 'p2Mle', 44);
  const p3 = on(b, 'p3Log', 44);
  const p4 = on(b, 'p4Newt', 44);
  const finaleAll = onAt(b, 2820, 48);

  const spot1 = mix(mix(1.0, 0.56, p2), 1.0, finaleAll) * Math.max(baseIn * 0.25, p1);
  const spot2 = mix(mix(1.0, 0.56, p3), 1.0, finaleAll) * Math.max(baseIn * 0.20, p2);
  const spot3 = mix(mix(1.0, 0.56, p4), 1.0, finaleAll) * Math.max(baseIn * 0.18, p3);
  const spot4 = Math.max(baseIn * 0.16, p4);

  const cxs = [258, 722, 1196, 1662] as const;
  const topY = 195;
  const botY = 565;
  const midY = 380;

  // Overarching probabilistic framework luminous arc spanning Totems 2 -> 3 -> 4
  if (p3 > 0.01) {
    g.bezier([cxs[1], 165], [960, 102], [1420, 102], [cxs[3], 165], P.gold, {
      st: 2.2,
      a: Math.max(p3 * 0.65, p4 * 0.9),
      t: Math.max(p3 * 0.6, p4),
      dashed: true,
      glow: 8,
      main: true,
    });
    g.text('Probabilistic Optimization', 1192, 74, 23, 'anchor', {
      color: P.gold,
      a: Math.max(p3 * 0.8, p4),
    });
  }

  // Flowing luminous bezier connectors between adjacent totems
  if (p2 > 0.01) {
    g.bezier([cxs[0] + 155, midY], [485, midY - 36], [505, midY + 36], [cxs[1] - 155, midY], P.gold, {
      st: 2.6,
      a: p2 * 0.85,
      t: p2,
      arrow: true,
      glow: 8,
    });
  }
  if (p3 > 0.01) {
    g.bezier([cxs[1] + 155, midY], [950, midY - 36], [970, midY + 36], [cxs[2] - 155, midY], P.cyan, {
      st: 2.6,
      a: p3 * 0.85,
      t: p3,
      arrow: true,
      glow: 8,
    });
  }
  if (p4 > 0.01) {
    g.bezier([cxs[2] + 155, midY], [1420, midY - 36], [1440, midY + 36], [cxs[3] - 155, midY], P.purple, {
      st: 2.6,
      a: p4 * 0.85,
      t: p4,
      arrow: true,
      glow: 8,
    });
  }

  // ---- Totem 1 (cx = 258): LWR Sliding Gaussian Window (sweeps during LWR beat, settles static!) ----
  {
    const ax = createAxes2D({x0: cxs[0] - 135, y0: botY, x1: cxs[0] + 135, y1: topY, xRange: [0, 6], yRange: [0, 3.2]});
    g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.axis, 1.8, spot1 * 0.75, false, true);
    g.line([ax.x0, ax.y0, ax.x0, ax.y1], P.axis, 1.8, spot1 * 0.75, false, true);
    const qx = mix(1.45, 3.25, ease(clamp((b.frame - 384) / 696)));
    drawCurve2D(g, ax, (x) => 0.45 + 1.15 * Math.sin(x * 0.55) + 0.18 * x, {
      color: P.green,
      st: 3.2,
      a: spot1,
      glow: 8,
      main: true,
    });
    drawCurveFill(g, ax, (x) => 1.55 * Math.exp(-((x - qx) ** 2) / 1.1), 0, P.gold, {
      fillAlpha: 0.2,
      a: spot1,
    });
    drawCurve2D(g, ax, (x) => 1.55 * Math.exp(-((x - qx) ** 2) / 1.1), {
      color: P.gold,
      st: 2.6,
      a: spot1,
      glow: 8,
      main: false,
    });
    for (const [dx, dy] of [[0.7, 1.1], [1.6, 1.8], [2.7, 2.25], [3.6, 2.05], [4.5, 1.75], [5.4, 1.65]]) {
      drawGlowDot(g, ax.px(dx), ax.py(dy), 4.6, P.cyan, {a: spot1, glow: 6});
    }
    g.tex('w^{(i)} = \\exp\\!\\left(-\\tfrac{(x^{(i)}-x)^2}{2\\tau^2}\\right)', cxs[0], 628, 22, 'formula', {
      color: P.gold,
      a: spot1,
    });
    g.text('LWR Kernel', cxs[0], 718, 22, 'anchor', {color: P.gold, a: spot1});
  }

  // ---- Totem 2 (cx = 722): Gaussian Noise Bells Along Line => MLE === LS ----
  {
    const ax = createAxes2D({x0: cxs[1] - 135, y0: botY, x1: cxs[1] + 135, y1: topY, xRange: [0, 5], yRange: [0, 4]});
    g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.axis, 1.8, spot2 * 0.75, false, true);
    g.line([ax.x0, ax.y0, ax.x0, ax.y1], P.axis, 1.8, spot2 * 0.75, false, true);
    g.line([ax.px(0.3), ax.py(0.8), ax.px(4.7), ax.py(3.3)], P.cyan, 3.2, spot2, false, true, false, 8);
    for (const bx of [1.2, 2.5, 3.8]) {
      const by = 0.63 + 0.568 * bx;
      const pts: Point[] = [];
      for (let s = -14; s <= 14; s++) {
        const dy = s * 0.075;
        const h = 0.58 * Math.exp(-(dy * dy) / 0.24);
        pts.push([ax.px(bx + h * 0.52), ax.py(by + dy)]);
      }
      g.poly(pts, {fill: P.purple, line: P.purple, st: 2.0, a: spot2 * 0.85, fillAlpha: 0.24, main: false});
      drawGlowDot(g, ax.px(bx), ax.py(by + (bx === 2.5 ? 0.22 : -0.18)), 4.6, P.gold, {a: spot2, glow: 6});
    }
    g.tex('\\max \\ell(\\theta) \\iff \\min J(\\theta)', cxs[1], 628, 24, 'formula', {
      color: P.purple,
      a: spot2,
    });
    g.text('Gaussian MLE', cxs[1], 718, 22, 'anchor', {color: P.purple, a: spot2});
  }

  // ---- Totem 3 (cx = 1196): Sigmoid g(z) + Binary Classification ----
  {
    const ax = createAxes2D({x0: cxs[2] - 135, y0: botY, x1: cxs[2] + 135, y1: topY, xRange: [-4.5, 4.5], yRange: [-0.15, 1.15]});
    g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.axis, 1.8, spot3 * 0.75, false, true);
    g.line([ax.px(0), ax.y0, ax.px(0), ax.y1], P.axis, 1.4, spot3 * 0.5, false, false, true);
    drawCurve2D(g, ax, (z) => 1 / (1 + Math.exp(-z)), {
      color: P.cyan,
      st: 3.6,
      a: spot3,
      glow: 10,
      main: true,
    });
    for (const nx of [-3.6, -2.5, -1.4]) drawCross(g, ax.px(nx), ax.py(0), 6.5, P.coral, {st: 2.4, a: spot3});
    for (const px of [1.4, 2.5, 3.6]) drawRing(g, ax.px(px), ax.py(1), 6.5, P.green, {st: 2.4, a: spot3});
    g.tex('h_\\theta(x) = \\dfrac{1}{1+e^{-\\theta^T x}}', cxs[2], 628, 25, 'formula', {
      color: P.cyan,
      a: spot3,
    });
    g.text('Logistic Ascent', cxs[2], 718, 22, 'anchor', {color: P.cyan, a: spot3});
  }

  // ---- Totem 4 (cx = 1662): Concave Peak + Golden Newton Tangent Jump ----
  {
    const ax = createAxes2D({x0: cxs[3] - 135, y0: botY, x1: cxs[3] + 135, y1: topY, xRange: [-2.2, 2.2], yRange: [0, 2.6]});
    g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.axis, 1.8, spot4 * 0.75, false, true);
    g.line([ax.x0, ax.y0, ax.x0, ax.y1], P.axis, 1.8, spot4 * 0.75, false, true);
    drawCurveFill(g, ax, (x) => 2.25 - 0.42 * x * x, 0, P.purple, {fillAlpha: 0.16, a: spot4, xMin: -2.0, xMax: 2.0});
    drawCurve2D(g, ax, (x) => 2.25 - 0.42 * x * x, {
      color: P.purple,
      st: 3.4,
      a: spot4,
      glow: 10,
      xMin: -2.0,
      xMax: 2.0,
      main: true,
    });
    const j0: Point = [ax.px(-1.55), ax.py(2.25 - 0.42 * 1.55 * 1.55)];
    const j1: Point = [ax.px(-0.25), ax.py(2.25 - 0.42 * 0.25 * 0.25)];
    const j2: Point = [ax.px(0), ax.py(2.25)];
    g.bezier(j0, [ax.px(-1.1), ax.py(2.2)], [ax.px(-0.55), ax.py(2.45)], j1, P.gold, {
      st: 3.0,
      a: spot4,
      arrow: true,
      glow: 10,
    });
    drawRing(g, j2[0], j2[1], 9, P.green, {st: 2.6, a: spot4, glow: 10});
    drawGlowDot(g, j0[0], j0[1], 5, P.gold, {a: spot4, glow: 8});
    g.tex('\\theta := \\theta - H^{-1}\\nabla_\\theta \\ell(\\theta)', cxs[3], 628, 24, 'formula', {
      color: P.gold,
      a: spot4,
    });
    g.text('Newton Hessian', cxs[3], 718, 22, 'anchor', {color: P.gold, a: spot4});
  }
}

// ---------------------------------------------------------------------------
// Scene 60 · Dual Arches & Grand Closing Bridge into Lecture 4 GLMs
//            (Rock-steady locked 2D camera through 90f serene closing hold)
// ---------------------------------------------------------------------------
function scene60(g: Stage, b: Clock): void {
  const baseIn = onAt(b, 0, 38);
  const leftArchOn = on(b, 'gaussArch', 52);
  const rightArchOn = on(b, 'bernArch', 52);
  const ruleOn = on(b, 'sameRule', 46);
  const expOn = on(b, 'expFamily', 52);
  const crownOn = on(b, 'glmCrown', 48);

  // Helper to paint a graceful luminous cathedral arch
  const drawArch = (cx: number, baseY: number, halfW: number, h: number, color: string, color2: string, prog: number) => {
    const u = clamp(prog);
    if (u <= 0.01) return;
    const xL = cx - halfW;
    const xR = cx + halfW;
    const topY = baseY - h;
    g.bezier([xL, baseY], [xL, topY + h * 0.16], [cx - halfW * 0.42, topY], [cx, topY], color, {
      st: 4.0,
      a: u,
      t: u,
      glow: 14,
      main: true,
    });
    g.bezier([xR, baseY], [xR, topY + h * 0.16], [cx + halfW * 0.42, topY], [cx, topY], color, {
      st: 4.0,
      a: u,
      t: u,
      glow: 14,
      main: true,
    });
    const ih = h - 22;
    const iw = halfW - 18;
    g.bezier([cx - iw, baseY], [cx - iw, baseY - ih + ih * 0.18], [cx - iw * 0.42, baseY - ih], [cx, baseY - ih], color2, {
      st: 1.6,
      a: u * 0.55,
      t: u,
    });
    g.bezier([cx + iw, baseY], [cx + iw, baseY - ih + ih * 0.18], [cx + iw * 0.42, baseY - ih], [cx, baseY - ih], color2, {
      st: 1.6,
      a: u * 0.55,
      t: u,
    });
    g.line([xL - 22, baseY, xR + 22, baseY], color, 2.0, u * 0.65);
  };

  const archBaseY = 746;
  const archH = 356;
  const archHW = 230;
  const leftCx = 460;
  const rightCx = 1460;
  const archTopY = archBaseY - archH;

  // ---- Left Arch: Gaussian -> Linear Regression ----
  drawArch(leftCx, archBaseY, archHW, archH, P.purple, P.lightCyan, Math.max(baseIn * 0.25, leftArchOn));
  if (leftArchOn > 0.01) {
    const axG = createAxes2D({
      x0: leftCx - 125,
      y0: 560,
      x1: leftCx + 125,
      y1: 465,
      xRange: [-3, 3],
      yRange: [0, 1.15],
    });
    drawCurveFill(g, axG, (x) => Math.exp(-0.5 * x * x), 0, P.purple, {fillAlpha: 0.22, a: leftArchOn});
    drawCurve2D(g, axG, (x) => Math.exp(-0.5 * x * x), {color: P.purple, st: 3.0, a: leftArchOn, glow: 8, main: false});
    g.tex('\\mathcal{N}(\\mu, \\sigma^2)', leftCx, 610, 27, 'formula', {color: P.purple, a: leftArchOn});
    g.text('Gaussian → Linear', leftCx, 666, 24, 'anchor', {color: P.white, a: leftArchOn, weight: 700});
    g.text('Linear Regression', leftCx, 704, 20, 'gloss', {color: P.gloss, a: leftArchOn * 0.85});
  }

  // ---- Right Arch: Bernoulli -> Logistic Regression ----
  drawArch(rightCx, archBaseY, archHW, archH, P.cyan, P.green, Math.max(baseIn * 0.20, rightArchOn));
  if (rightArchOn > 0.01) {
    const axB = createAxes2D({
      x0: rightCx - 125,
      y0: 560,
      x1: rightCx + 125,
      y1: 465,
      xRange: [-4.5, 4.5],
      yRange: [0, 1.05],
    });
    drawCurve2D(g, axB, (z) => 1 / (1 + Math.exp(-z)), {color: P.cyan, st: 3.2, a: rightArchOn, glow: 8, main: false});
    g.tex('\\text{Bernoulli}(\\phi)', rightCx, 610, 27, 'formula', {color: P.cyan, a: rightArchOn});
    g.text('Bernoulli → Logistic', rightCx, 666, 24, 'anchor', {color: P.white, a: rightArchOn, weight: 700});
    g.text('Logistic Regression', rightCx, 704, 20, 'gloss', {color: P.gloss, a: rightArchOn * 0.85});
  }

  // ---- Shared Identical Update Rule Connecting Both Arches ----
  if (ruleOn > 0.01) {
    g.line([leftCx + archHW + 24, 646, rightCx - archHW - 24, 646], P.gold, 1.8, ruleOn * 0.55, false, false, true);
    g.tex(`\\theta_j := \\theta_j + \\alpha\\,\\big(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.cyan}}{h_\\theta(x^{(i)})}\\big)\\,x_j^{(i)}`, 960, 810, 30, 'formula', {color: P.gold, a: ruleOn, write: ruleOn, glow: 6});
  }

  // ---- Twin Golden Sweeping Arcs Converging Upward to the GLM Keystone ----
  const keystoneY = 308;
  if (expOn > 0.01) {
    g.bezier([leftCx, archTopY - 8], [leftCx + 95, 318], [760, 308], [944, keystoneY], P.gold, {
      st: 3.6,
      a: expOn,
      t: expOn,
      glow: 14,
      main: true,
    });
    g.bezier([rightCx, archTopY - 8], [rightCx - 95, 318], [1160, 308], [976, keystoneY], P.gold, {
      st: 3.6,
      a: expOn,
      t: expOn,
      glow: 14,
      main: true,
    });
    drawRing(g, 960, keystoneY, 12, P.gold, {st: 2.6, a: expOn, glow: 14});
    drawGlowDot(g, 960, keystoneY, 5.5, P.white, {a: expOn, glow: 12});
  }

  // ---- Grand Floating Central Dome Crown: Generalized Linear Models & Exponential Family ----
  if (crownOn > 0.01) {
    g.text('Generalized Linear Models', 960, 96, 46, 'anchor', {
      color: P.gold,
      a: crownOn,
      weight: 700,
    });
    g.text('Exponential Family', 960, 148, 24, 'gloss', {
      color: P.gloss,
      a: crownOn * 0.92,
    });
  }
  if (expOn > 0.01) {
    g.tex(`p(y;\\textcolor{${P.gold}}{\\eta}) = b(y)\\,\\exp\\!\\big(\\textcolor{${P.gold}}{\\eta}^T T(y) - a(\\textcolor{${P.gold}}{\\eta})\\big)`, 960, 228, 37, 'formula', {color: P.white, a: expOn, write: expOn, glow: 8});
  }

  // ---- Four Exponential Family Members Fanning Out Beneath Keystone (Synced to Exact Spoken Words!) ----
  const fams = [
    {label: 'Gaussian', x: 758, col: P.purple, startF: 2004},
    {label: 'Bernoulli', x: 892, col: P.cyan, startF: 2088},
    {label: 'Poisson', x: 1026, col: P.green, startF: 2196},
    {label: 'Softmax', x: 1160, col: P.gold, startF: 2346},
  ] as const;
  const memY = 398;
  for (const fm of fams) {
    const mA = onAt(b, fm.startF, 36);
    if (mA <= 0.01) continue;
    g.line([960, keystoneY + 14, fm.x, memY - 22], fm.col, 1.6, mA * 0.65, false, false);
    drawGlowDot(g, fm.x, memY - 18, 4.5, fm.col, {a: mA, glow: 8});
    g.text(fm.label, fm.x, memY + 6, 21, 'anchor', {color: fm.col, a: mA, weight: 700});
  }
}

const scenes: Record<string, Draw> = {
  l03_51_root_finding_reformulation: scene51,
  l03_52_1d_tangent_step_derivation: scene52,
  l03_53_newton_tangent_geometry: scene53,
  l03_54_applying_to_log_likelihood: scene54,
  l03_55_quadratic_convergence_digits: scene55,
  l03_56_multidim_newton_hessian: scene56,
  l03_57_newton_cost_tradeoff_question: scene57,
  l03_58_hessian_cubic_wall: scene58,
  l03_59_lecture_unified_synthesis: scene59,
  l03_60_glm_bridge_outro: scene60,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
