import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurface3D,
  drawSurfaces3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (True 3B1B v4 — ZERO g.rect(), 100% PALETTE)
// ---------------------------------------------------------------------------

/** Crisp vertical 3B1B vector curly brace spanning y0..y1 at horizontal baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    dir = 'right' as 'left' | 'right',
    depth = 18,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const top = Math.min(y0, y1);
  const bot = Math.max(y0, y1);
  const span = bot - top;
  if (a <= 0.01 || span < 16) return;
  const s = dir === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.14);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  // Top half: outer curl -> vertical stem -> center cusp
  g.bezier([x, top], [xMid, top], [xMid, top + r * 0.4], [xMid, top + r], color, {st, a, glow});
  if (ym - r > top + r + 1) {
    g.line([xMid, top + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

  // Bottom half: center cusp -> vertical stem -> outer curl
  g.bezier([xTip, ym], [xMid + s * depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (bot - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, bot - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, bot - r], [xMid, bot - r * 0.4], [xMid, bot], [x, bot], color, {st, a, glow});
}

/** Filled polygon rectangle built strictly via g.poly (0 g.rect() calls). */
function drawPatchPoly(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  fill: string,
  {
    fill2,
    fillAlpha = 0.24,
    line,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill2?: string;
    fillAlpha?: number;
    line?: string;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || Math.abs(x1 - x0) < 1 || Math.abs(y1 - y0) < 1) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill, fill2, fillAlpha, line, st, a, glow, main},
  );
}

/** Smoothly shaded integral area beneath fn(x) over [xFrom, xTo] on a 2D Axes2D. */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.6,
    glow = 8,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(yBase, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, a * 0.96, true, false, glow);
    }
  }
}

/** Crisp circular arc via g.path for geometric angles (screen coords, angle ccw from +x). */
function drawAngleArc(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  radStart: number,
  radEnd: number,
  color: string,
  {st = 2.8, a = 1, glow = 8, segs = 28}: {st?: number; a?: number; glow?: number; segs?: number} = {},
): void {
  if (a <= 0.008 || r <= 2 || Math.abs(radEnd - radStart) < 1e-3) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(radStart, radEnd, i / segs);
    pts.push([cx + Math.cos(th) * r, cy - Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, false, false, glow);
}

/** Sleek Buffon needle rendered purely with luminous vector strokes & endpoint beads. */
function drawNeedle(
  g: Stage,
  cx: number,
  cy: number,
  lengthPx: number,
  angleRad: number,
  color: string,
  {
    st = 4.2,
    a = 1,
    glow = 10,
    showCenter = false,
    centerColor = P.white as string,
    main = true,
  } = {},
): {x1: number; y1: number; x2: number; y2: number} {
  const half = lengthPx * 0.5;
  const dx = Math.cos(angleRad) * half;
  const dy = -Math.sin(angleRad) * half;
  const x1 = cx - dx;
  const y1 = cy - dy;
  const x2 = cx + dx;
  const y2 = cy + dy;
  if (a > 0.008) {
    g.line([x1, y1, x2, y2], color, st, a, false, main, false, glow);
    g.dot(x1, y1, st * 0.72, color, a * 0.95, false, glow * 0.6);
    g.dot(x2, y2, st * 0.72, color, a * 0.95, false, glow * 0.6);
    if (showCenter) {
      drawGlowDot(g, cx, cy, 5.5, centerColor, {a, glow: 10});
    }
  }
  return {x1, y1, x2, y2};
}

/** Crisp vector checkmark for answer resolution (zero text glyph glitches). */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.6, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  drawRing(g, cx, cy, r, color, {st: 2.4, a: a * 0.9, glow});
  g.path(
    [
      [cx - r * 0.44, cy + r * 0.04],
      [cx - r * 0.1, cy + r * 0.38],
      [cx + r * 0.48, cy - r * 0.36],
    ],
    color,
    st,
    a,
    true,
    false,
    glow,
  );
}

/** Tsitsiklis 4-step workflow arcs (Sample Space -> Model -> Event -> Calculate, ZERO g.rect()). */
function drawFourStepArcs(
  g: Stage,
  {
    a = 1,
    activeStep = 0, // 0..3
    doneBefore = true,
    stepAlphas = [1, 1, 1, 1] as readonly [number, number, number, number],
    y = 84,
  } = {},
): void {
  if (a <= 0.008) return;
  const xs = [360, 760, 1160, 1560];
  const labels = ['Sample Space', 'Model', 'Event', 'Calculate'];

  for (let i = 0; i < 3; i++) {
    const arcA = a * Math.min(stepAlphas[i], stepAlphas[i + 1]);
    if (arcA > 0.008) {
      const doneArc = doneBefore && i < activeStep;
      const col = doneArc ? P.green : i === activeStep - 1 ? P.gold : P.axis;
      drawCalloutArc(g, [xs[i] + 30, y], [xs[i + 1] - 30, y], {
        bend: -0.09,
        color: col,
        st: doneArc ? 2.4 : 1.9,
        a: arcA * (doneArc ? 0.85 : 0.58),
        arrow: true,
        glow: doneArc ? 6 : 0,
      });
    }
  }

  for (let i = 0; i < 4; i++) {
    const na = a * stepAlphas[i];
    if (na <= 0.008) continue;
    const isAct = i === activeStep;
    const isDone = doneBefore && i < activeStep;
    const col = isAct ? P.gold : isDone ? P.green : P.axis;
    const rad = isAct ? 22 : 18;

    drawRing(g, xs[i], y, rad, col, {st: isAct ? 3.0 : 2.0, a: na * (isAct ? 0.98 : 0.72), glow: isAct ? 12 : isDone ? 6 : 0});
    if (isAct) {
      drawGlowDot(g, xs[i], y, 14, P.gold, {a: na * 0.14, glow: 8, coreRatio: 0});
    } else if (isDone) {
      drawGlowDot(g, xs[i], y, 13, P.green, {a: na * 0.12, glow: 4, coreRatio: 0});
    }
    safeText(g, String(i + 1), xs[i], y + 1, 20, 'number', {
      color: isAct || isDone ? P.white : P.gloss,
      a: na * (isAct ? 1 : isDone ? 0.94 : 0.82),
      font: 'mono',
      weight: 700,
    });
    safeText(g, labels[i], xs[i], y + 36, 21, 'anchor', {
      color: isAct ? P.gold : isDone ? P.green : P.gloss,
      a: na * (isAct ? 0.98 : isDone ? 0.78 : 0.58),
      weight: isAct ? 700 : 400,
    });
  }
}

// ---------------------------------------------------------------------------
// Analytical Marginal Profiles for s09 Separable 3D Product Surface
// ---------------------------------------------------------------------------

/** Smooth skewed x-marginal profile f_X(x) on [-1.45, 1.45]. */
function sepFx(x: number): number {
  return 0.78 * Math.exp(-Math.pow((x + 0.18) / 0.72, 2)) + 0.28 * Math.exp(-Math.pow((x - 0.62) / 0.48, 2));
}

/** Distinctive bimodal asymmetric y-marginal profile f_Y(y) so identical slice shapes jump off the screen! */
function sepFy(y: number): number {
  return 0.88 * Math.exp(-Math.pow((y + 0.42) / 0.44, 2)) + 0.48 * Math.exp(-Math.pow((y - 0.58) / 0.36, 2));
}

/** Non-independent twisted diagonal ridge (brief coral ghost contrast in s09). */
function twistedRidge(x: number, y: number): number {
  const diag = x - 0.82 * y;
  const env = Math.exp(-(x * x + y * y) / 2.2);
  return 0.98 * Math.exp(-(diag * diag) / 0.26) * env;
}

/** Smooth 1D marginals for s10 Cartesian event factorization. */
function s10Fx(x: number): number {
  return 0.34 * Math.exp(-Math.pow((x - 1.85) / 1.05, 2)) + 0.11 * Math.exp(-Math.pow((x - 3.1) / 0.65, 2));
}

function s10Fy(y: number): number {
  return 0.31 * Math.exp(-Math.pow((y - 2.25) / 0.95, 2)) + 0.14 * Math.exp(-Math.pow((y - 1.05) / 0.62, 2));
}

// ---------------------------------------------------------------------------
// Act 2 Scenes (s09_continuous_independence .. s16_buffon_sine_region)
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s09: Continuous Independence — 3D cinema3d Separable Product Surface
  // frames=3978, speechFrames=3939, maxAnimFinish<=3924
  // =========================================================================
  s09_continuous_independence: (g, b) => {
    const intro = b.intro(0.5);
    const tDiscrete = onAt(b, 535, 64); // 539:discrete 565:joint 583:mass 604:functions
    const tMargX = onAt(b, 1140, 68); // 1142:their 1151:two 1166:marginal 1195:densities
    const tMargY = onAt(b, 1166, 68);
    const tFormulaSwap = onAt(b, 1235, 62); // 1265:f sub X comma Y ... equals f_X(x) f_Y(y)
    const tForAll = onAt(b, 1794, 60); // 1794:universally for every real pair x and y
    const tOrbit = onAt(b, 2060, 260); // 2071:equation 2101:sculpts 2156:geometrically in 3D
    const tTwistIn = onAt(b, 2305, 56); // 2311:twisting freely across the plane
    const tTwistOut = offAt(b, 2455, 58); // dissolves cleanly as separable surface arrives
    const tSurf = onAt(b, 2495, 92); // 2497:surface 2573:separable 2608:product
    const tCurveLink = onAt(b, 2660, 64); // 2660:one x curve and one y curve
    const tSlice1 = onAt(b, 2850, 56); // 2852:slice taken at a fixed x
    const tSlice2 = onAt(b, 2945, 56); // 2932:x 3004:exact 3029:same y profile shape
    const tSlice3 = onAt(b, 3040, 56);
    const tScaleInspector = onAt(b, 3150, 68); // 3154:scaled taller or shorter by f_X(x)
    const tIntuit = onAt(b, 3674, 72); // 3674:knowing X never alters beliefs about Y (finishes 3746 <= 3924)

    const [hdrOut, eqIn] = phaseSwap(tFormulaSwap);

    // Top Hero Slot (y = 84)
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Continuous Independence', 960, 84, 36, 'anchor', {
        color: P.cyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (eqIn > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{X,Y}(x, y)} = \\textcolor{${P.cyan}}{f_X(x)} \\cdot \\textcolor{${P.green}}{f_Y(y)}`,
        960,
        84,
        44,
        'formula',
        {color: P.white, a: eqIn, glow: 10},
      );
    }

    // 3D Camera (deterministic slow orbit on 3D reveal, zero idle sinusoidal jitter)
    const cam = makeCam3D({
      cx: 635,
      cy: 525,
      scale: 920,
      dist: 5.55,
      yaw: mix(-0.74, -0.52, ease(tOrbit)),
      pitch: 0.46,
      target: [0, 0, 0.34],
    });

    // Base grid & 3D axes
    drawGrid3D(g, cam, {
      xRange: [-1.45, 1.45],
      yRange: [-1.45, 1.45],
      z: 0,
      stepX: 0.58,
      stepY: 0.58,
      color: P.axis,
      borderColor: P.gloss,
      a: intro * 0.28,
      borderAlpha: intro * 0.55,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.45, 1.45],
      yRange: [-1.45, 1.45],
      zRange: [0, 1.5],
      origin: [-1.45, -1.45, 0],
      ticks: 4,
      color: P.gloss,
      a: intro * 0.88,
      st: 2.2,
    });

    const pXTip = cam.project([1.68, -1.45, 0]);
    const pYTip = cam.project([-1.45, 1.68, 0]);
    const pZTip = cam.project([-1.45, -1.45, 1.66]);
    g.tex(`\\textcolor{${P.cyan}}{x}`, pXTip.x, pXTip.y, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.green}}{y}`, pYTip.x, pYTip.y, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.gold}}{f_{X,Y}}`, pZTip.x, pZTip.y, 24, 'formula', {a: intro * 0.92});

    // Cyan marginal profile f_X(x) along the x-wall (y = -1.45)
    if (tMargX > 0.008) {
      const nWall = 56;
      const ptsX: Vec3[] = [];
      const polyX: Point[] = [];
      const pBase0 = cam.project([-1.45, -1.45, 0]);
      polyX.push([pBase0.x, pBase0.y]);
      for (let i = 0; i <= nWall; i++) {
        const u = mix(-1.45, 1.45, (i / nWall) * tMargX);
        const z = 1.12 * sepFx(u);
        const v3: Vec3 = [u, -1.45, z];
        ptsX.push(v3);
        const pr = cam.project(v3);
        polyX.push([pr.x, Math.min(855, pr.y)]);
      }
      const pBaseEnd = cam.project([mix(-1.45, 1.45, tMargX), -1.45, 0]);
      polyX.push([pBaseEnd.x, pBaseEnd.y]);
      if (polyX.length >= 3) {
        g.poly(polyX, {fill: P.cyan, fillAlpha: 0.16, a: tMargX, st: 0, main: false});
      }
      drawCurve3D(g, cam, ptsX, P.cyan, {st: 3.8, a: tMargX, glow: 10, main: true});
      const lblX = cam.project([0.62, -1.45, 1.18]);
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, lblX.x, lblX.y, 26, 'formula', {a: tMargX, glow: 8});
    }

    // Emerald marginal profile f_Y(y) along the y-wall (x = -1.45)
    if (tMargY > 0.008) {
      const nWall = 56;
      const ptsY: Vec3[] = [];
      const polyY: Point[] = [];
      const pBase0 = cam.project([-1.45, -1.45, 0]);
      polyY.push([pBase0.x, pBase0.y]);
      for (let i = 0; i <= nWall; i++) {
        const v = mix(-1.45, 1.45, (i / nWall) * tMargY);
        const z = 1.12 * sepFy(v);
        const v3: Vec3 = [-1.45, v, z];
        ptsY.push(v3);
        const pr = cam.project(v3);
        polyY.push([pr.x, Math.min(855, pr.y)]);
      }
      const pBaseEnd = cam.project([-1.45, mix(-1.45, 1.45, tMargY), 0]);
      polyY.push([pBaseEnd.x, pBaseEnd.y]);
      if (polyY.length >= 3) {
        g.poly(polyY, {fill: P.green, fillAlpha: 0.16, a: tMargY, st: 0, main: false});
      }
      drawCurve3D(g, cam, ptsY, P.green, {st: 3.8, a: tMargY, glow: 10, main: true});
      const lblY = cam.project([-1.45, 0.35, 1.28]);
      g.tex(`\\textcolor{${P.green}}{f_Y(y)}`, lblY.x, lblY.y, 26, 'formula', {a: tMargY, glow: 8});
    }

    // Brief ghosted diagonally twisted ridge in coral (illustrating non-independence contrast)
    const twistA = tTwistIn * tTwistOut;
    if (twistA > 0.01) {
      drawSurface3D(g, cam, twistedRidge, [-1.35, 1.35], [-1.35, 1.35], {
        nu: 14,
        nv: 14,
        color: P.coral,
        wireColor: P.orange,
        wireSt: 0.9,
        a: twistA * 0.42,
        yMaxScreen: 855,
        main: false,
      });
    }

    // Hero Separable 3D Product Surface z = 1.38 * f_X(x) * f_Y(y)
    if (tSurf > 0.008) {
      const zScale = 1.38 * ease(tSurf);
      drawSurface3D(
        g,
        cam,
        (u, v) => zScale * sepFx(u) * sepFy(v),
        [-1.38, 1.38],
        [-1.38, 1.38],
        {
          nu: 20,
          nv: 20,
          color: P.blue,
          color2: P.cyan,
          wireColor: P.lightCyan,
          wireSt: 0.72,
          a: tSurf * 0.62,
          yMaxScreen: 855,
          main: true,
        },
      );
    }

    // Glowing link beams showing product multiplication at peak (x=-0.12, y=-0.42)
    if (tCurveLink > 0.008) {
      const xPeak = -0.12;
      const yPeak = -0.42;
      const zPeak = 1.38 * sepFx(xPeak) * sepFy(yPeak);
      drawCurve3D(g, cam, [[xPeak, -1.45, 0], [xPeak, yPeak, 0]], P.cyan, {
        st: 2.0,
        a: tCurveLink * 0.72,
        dashed: true,
      });
      drawCurve3D(g, cam, [[-1.45, yPeak, 0], [xPeak, yPeak, 0]], P.green, {
        st: 2.0,
        a: tCurveLink * 0.72,
        dashed: true,
      });
      drawCurve3D(g, cam, [[xPeak, yPeak, 0], [xPeak, yPeak, zPeak]], P.gold, {
        st: 2.4,
        a: tCurveLink * 0.85,
        dashed: true,
        glow: 8,
      });
      const pk2d = cam.project([xPeak, yPeak, zPeak]);
      drawGlowDot(g, pk2d.x, pk2d.y, 7.5, P.gold, {a: tCurveLink, glow: 14});
    }

    // Three highlighted fixed-x vertical slices proving identical normalized y-profile shape!
    const slices = [
      {xVal: -0.78, t: tSlice1, col: P.lightCyan},
      {xVal: -0.12, t: tSlice2, col: P.gold},
      {xVal: 0.68, t: tSlice3, col: P.green},
    ];
    for (const sl of slices) {
      if (sl.t <= 0.008) continue;
      const pts: Vec3[] = [];
      const ribPoly: Point[] = [];
      const p0 = cam.project([sl.xVal, -1.38, 0]);
      ribPoly.push([p0.x, Math.min(855, p0.y)]);
      const nSeg = 42;
      for (let i = 0; i <= nSeg; i++) {
        const yv = mix(-1.38, 1.38, i / nSeg);
        const zv = 1.38 * sepFx(sl.xVal) * sepFy(yv) + 0.015;
        pts.push([sl.xVal, yv, zv]);
        const pr = cam.project([sl.xVal, yv, zv]);
        ribPoly.push([pr.x, Math.min(855, pr.y)]);
      }
      const pEnd = cam.project([sl.xVal, 1.38, 0]);
      ribPoly.push([pEnd.x, Math.min(855, pEnd.y)]);
      g.poly(ribPoly, {fill: sl.col, fillAlpha: 0.2, a: sl.t, st: 0, main: false});
      drawCurve3D(g, cam, pts, sl.col, {st: 3.8, a: sl.t, glow: 12, main: true});
    }

    // --- RIGHT COLUMN (x = 1230..1830): Analogy, Universal Quantifier & 2D Scaled Slice Inspector ---
    g.line([1208, 175, 1208, 845], P.axis, 1.2, intro * 0.42, false, false, true);

    // Discrete Twin Analogy (top-right, y = 215)
    if (tDiscrete > 0.008) {
      const discDim = mix(1.0, 0.58, eqIn);
      safeText(g, 'Discrete Analogy', 1520, 180, 22, 'anchor', {
        color: P.gloss,
        a: tDiscrete * discDim,
        weight: 700,
      });
      g.tex(
        `p_{X,Y}(x,y) = p_X(x)\\,p_Y(y)`,
        1520,
        232,
        28,
        'formula',
        {color: P.lightCyan, a: clamp(tDiscrete * 1.4) * discDim, write: tDiscrete},
      );
    }

    // Universal quantifier (y = 330)
    if (tForAll > 0.008) {
      g.tex(
        `\\forall\\,(x, y) \\in \\mathbb{R}^2`,
        1520,
        326,
        30,
        'formula',
        {color: P.white, a: clamp(tForAll * 1.4), write: tForAll, glow: 6},
      );
    }

    // Brief non-independent contrast note (fades out cleanly before slice inspector appears!)
    if (twistA > 0.01) {
      safeText(g, 'Twisted Ridge: Dependent', 1520, 445, 24, 'anchor', {
        color: P.coral,
        a: twistA,
        weight: 700,
      });
    }

    // 2D Overlaid Scaled Slice Inspector (y = 435..735)
    if (tScaleInspector > 0.008) {
      safeText(g, 'Fixed-x Slices: Same Shape', 1520, 422, 23, 'anchor', {
        color: P.gold,
        a: tScaleInspector,
        weight: 700,
      });
      const sliceAx = createAxes2D({
        x0: 1275,
        x1: 1775,
        y0: 690,
        y1: 472,
        xRange: [-1.45, 1.45],
        yRange: [0, 1.15],
      });
      drawAxes2D(g, sliceAx, {
        a: tScaleInspector * 0.85,
        xTicks: [],
        yTicks: [],
        gridAlpha: 0,
      });
      g.tex(`\\textcolor{${P.green}}{y}`, 1806, 690, 22, 'formula', {a: tScaleInspector * 0.9});

      for (const sl of slices) {
        const scaleFactor = sepFx(sl.xVal);
        drawCurve2D(g, sliceAx, (yv) => scaleFactor * sepFy(yv), {
          color: sl.col,
          st: sl.col === P.gold ? 3.8 : 2.8,
          a: tScaleInspector * 0.95,
          t: tScaleInspector,
          glow: sl.col === P.gold ? 10 : 5,
          steps: 72,
        });
      }
      g.tex(
        `\\text{height} = \\textcolor{${P.cyan}}{f_X(x_i)}\\,\\textcolor{${P.green}}{f_Y(y)}`,
        1525,
        734,
        24,
        'formula',
        {color: P.gloss, a: tScaleInspector},
      );
    }

    // Intuitive bottom anchor (y = 815, finishes at 3746 <= 3924)
    if (tIntuit > 0.008) {
      g.tex(
        `\\text{Knowing } \\textcolor{${P.cyan}}{X} \\;\\not\\!\\!\\implies\\; \\text{change in } \\textcolor{${P.green}}{Y}`,
        1525,
        815,
        26,
        'formula',
        {color: P.gold, a: clamp(tIntuit * 1.4), write: tIntuit, glow: 8},
      );
    }
  },

  // =========================================================================
  // s10: Product of Event Probabilities — 2D Cartesian Patch A x B
  // frames=4143, speechFrames=4104, maxAnimFinish<=4089
  // =========================================================================
  s10_product_of_event_probs: (g, b) => {
    const intro = b.intro(0.5);
    const tHyp = onAt(b, 545, 68); // 546:X and 599:Y are 634:independent
    const tSetA = onAt(b, 975, 58); // 970:in 986:some 1000:set 1010:A
    const tSetB = onAt(b, 1130, 58); // 1130:in 1144:some 1156:set 1168:B
    const tLine1 = onAt(b, 1326, 84); // 1326:integrate the joint density over A cross B
    const tAxB = onAt(b, 1440, 66); // 1441:Cartesian 1475:product 1499:region A cross B
    const tLine2 = onAt(b, 1690, 88); // 1692:factored product f_X(x) f_Y(y) into double integral
    const tSlideArc = onAt(b, 2295, 68); // 2300:slides cleanly outside the inner integral over B
    const tSplit = onAt(b, 2548, 90); // 2548:splits effortlessly into two separate 1D integrals
    const tRailX = onAt(b, 2848, 64); // 2848:integral of f_X over A
    const tRailY = onAt(b, 2987, 64); // 2987:integral of f_Y over B
    const tFinal = onAt(b, 3220, 88); // 3227:probability that X lies in A times Y lies in B
    const tOperational = onAt(b, 3955, 68); // 3965:independence means multiplying probabilities (finishes 4023 <= 4089)

    // Top Hero Title
    safeText(g, 'Independent Event Probabilities', 960, 76, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // --- LEFT STAGE: 2D (x, y) Plane + Synchronized Marginal Density Rails ---
    const ax = createAxes2D({
      x0: 245,
      x1: 830,
      y0: 615,
      y1: 185,
      xRange: [0, 4.2],
      yRange: [0, 4.2],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
    });
    g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.green}}{y}`, ax.x0, ax.y1 - 36, 26, 'formula', {a: intro * 0.92});

    // Subtle 2D background grid lines inside (x, y) plane
    for (let k = 1; k <= 4; k++) {
      g.line([ax.px(k), ax.y0, ax.px(k), ax.y1], P.axis, 1, intro * 0.14);
      g.line([ax.x0, ax.py(k), ax.x1, ax.py(k)], P.axis, 1, intro * 0.14);
    }

    const a0 = 1.05;
    const a1 = 2.75;
    const b0 = 1.35;
    const b1 = 3.15;
    const xa0 = ax.px(a0);
    const xa1 = ax.px(a1);
    const yb0 = ax.py(b0);
    const yb1 = ax.py(b1);

    // Horizontal set A on x-axis + vertical projection strip
    if (tSetA > 0.008) {
      drawPatchPoly(g, xa0, ax.y1, xa1, ax.y0, P.cyan, {fillAlpha: 0.09, a: tSetA});
      g.line([xa0, ax.y0, xa0, ax.y1], P.cyan, 1.5, tSetA * 0.55, false, false, true);
      g.line([xa1, ax.y0, xa1, ax.y1], P.cyan, 1.5, tSetA * 0.55, false, false, true);
      g.line([xa0, ax.y0, xa1, ax.y0], P.cyan, 5.2, tSetA, false, true, false, 12);
      drawGlowDot(g, xa0, ax.y0, 5.5, P.cyan, {a: tSetA, glow: 8});
      drawGlowDot(g, xa1, ax.y0, 5.5, P.cyan, {a: tSetA, glow: 8});
      drawBrace(g, xa0, xa1, ax.y0 + 10, {dir: 'down', depth: 14, color: P.cyan, st: 2.2, a: tSetA, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{A}`, (xa0 + xa1) * 0.5, ax.y0 + 48, 28, 'formula', {a: tSetA, glow: 6});
    }

    // Vertical set B on y-axis + horizontal projection strip
    if (tSetB > 0.008) {
      drawPatchPoly(g, ax.x0, yb1, ax.x1, yb0, P.green, {fillAlpha: 0.09, a: tSetB});
      g.line([ax.x0, yb0, ax.x1, yb0], P.green, 1.5, tSetB * 0.55, false, false, true);
      g.line([ax.x0, yb1, ax.x1, yb1], P.green, 1.5, tSetB * 0.55, false, false, true);
      g.line([ax.x0, yb0, ax.x0, yb1], P.green, 5.2, tSetB, false, true, false, 12);
      drawGlowDot(g, ax.x0, yb0, 5.5, P.green, {a: tSetB, glow: 8});
      drawGlowDot(g, ax.x0, yb1, 5.5, P.green, {a: tSetB, glow: 8});
      drawVerticalBrace(g, ax.x0 - 10, yb1, yb0, {dir: 'left', depth: 14, color: P.green, st: 2.2, a: tSetB, glow: 6});
      g.tex(`\\textcolor{${P.green}}{B}`, ax.x0 - 44, (yb0 + yb1) * 0.5, 28, 'formula', {a: tSetB, glow: 6});
    }

    // Luminous Cartesian product intersection A x B (g.poly, ZERO g.rect()!)
    if (tAxB > 0.008) {
      drawPatchPoly(g, xa0, yb1, xa1, yb0, P.gold, {
        fill2: P.green,
        fillAlpha: 0.28,
        line: P.gold,
        st: 3.0,
        a: tAxB,
        glow: 10,
        main: true,
      });
      // Delicate internal dx-dy integration weave
      for (let i = 1; i <= 5; i++) {
        const lx = mix(xa0, xa1, i / 6);
        const ly = mix(yb1, yb0, i / 6);
        g.line([lx, yb1, lx, yb0], P.gold, 1.0, tAxB * 0.26);
        g.line([xa0, ly, xa1, ly], P.gold, 1.0, tAxB * 0.26);
      }
      g.tex(
        `\\textcolor{${P.cyan}}{A} \\times \\textcolor{${P.green}}{B}`,
        (xa0 + xa1) * 0.5,
        (yb0 + yb1) * 0.5,
        34,
        'formula',
        {color: P.white, a: tAxB, glow: 10},
      );
    }

    // 1D Marginal Density Rail along bottom (f_X(x) shaded over A)
    const railX = createAxes2D({
      x0: 245,
      x1: 830,
      y0: 822,
      y1: 706,
      xRange: [0, 4.2],
      yRange: [0, 0.44],
    });
    if (tRailX > 0.008) {
      g.line([railX.x0, railX.y0, railX.x1, railX.y0], P.axis, 1.8, tRailX * 0.85, true);
      drawShadedArea(g, railX, s10Fx, a0, a1, P.cyan, {fillAlpha: 0.36, a: tRailX, steps: 48});
      drawCurve2D(g, railX, s10Fx, {color: P.cyan, st: 3.0, a: tRailX, t: tRailX, glow: 8, steps: 72});
      g.tex(`\\textcolor{${P.cyan}}{\\int_A f_X(x)\\,dx}`, 538, 854, 23, 'formula', {a: tRailX});
    }

    // 1D Marginal Density Rail along left side (rotated f_Y(y) shaded over B, strictly x >= 68)
    if (tRailY > 0.008) {
      const yRailBaseX = 164;
      const yRailSpan = 88;
      g.line([yRailBaseX, ax.y0, yRailBaseX, ax.y1], P.axis, 1.8, tRailY * 0.85, true);
      const steps = 64;
      const fullPts: Point[] = [];
      for (let i = 0; i <= steps; i++) {
        const yv = mix(0, 4.2, (i / steps) * tRailY);
        const fv = s10Fy(yv);
        fullPts.push([yRailBaseX - (fv / 0.42) * yRailSpan, ax.py(yv)]);
      }
      const shadePts: Point[] = [[yRailBaseX, yb0]];
      for (let i = 0; i <= 40; i++) {
        const yv = mix(b0, b1, i / 40);
        const fv = s10Fy(yv);
        shadePts.push([yRailBaseX - (fv / 0.42) * yRailSpan, ax.py(yv)]);
      }
      shadePts.push([yRailBaseX, yb1]);
      g.poly(shadePts, {fill: P.green, fillAlpha: 0.36, a: tRailY, st: 0, main: false});
      g.path(fullPts, P.green, 3.0, tRailY, true, false, 8);
      g.tex(`\\textcolor{${P.green}}{f_Y(y)}`, 114, 154, 24, 'formula', {a: tRailY});
    }

    // Vertical divider
    g.line([922, 148, 922, 845], P.axis, 1.2, intro * 0.4, false, false, true);

    // --- RIGHT STAGE: Two-Line Integral Factorization Cascade ---
    const rx = 1405;

    if (tHyp > 0.008) {
      g.tex(
        `\\text{Independent: }\\; f_{X,Y}(x,y) = \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_Y(y)}`,
        rx,
        175,
        29,
        'formula',
        {color: P.gloss, a: clamp(tHyp * 1.4), write: tHyp},
      );
    }

    if (tLine1 > 0.008) {
      g.tex(
        `P(\\textcolor{${P.cyan}}{X \\in A},\\, \\textcolor{${P.green}}{Y \\in B}) = \\iint_{\\textcolor{${P.gold}}{A \\times B}} f_{X,Y}(x,y)\\,dx\\,dy`,
        rx,
        298,
        32,
        'formula',
        {color: P.white, a: clamp(tLine1 * 1.4), write: tLine1, glow: 6},
      );
    }

    if (tLine2 > 0.008) {
      g.tex(
        `= \\int_{\\textcolor{${P.cyan}}{A}} \\int_{\\textcolor{${P.green}}{B}} \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_Y(y)}\\,dy\\,dx`,
        rx,
        432,
        34,
        'formula',
        {color: P.white, a: clamp(tLine2 * 1.4), write: tLine2, glow: 6},
      );
    }

    // Graceful curved arc sliding f_X(x) cleanly outside the inner integral over B
    if (tSlideArc > 0.008) {
      drawCalloutArc(g, [1425, 398], [1270, 398], {
        bend: 0.25,
        color: P.cyan,
        st: 2.5,
        a: tSlideArc,
        t: tSlideArc,
        arrow: true,
        glow: 8,
      });
      safeText(g, 'constant in y', 1348, 344, 20, 'anchor', {
        color: P.cyan,
        a: tSlideArc * 0.92,
        weight: 700,
      });
    }

    if (tSplit > 0.008) {
      g.tex(
        `= \\left(\\int_{\\textcolor{${P.cyan}}{A}} \\textcolor{${P.cyan}}{f_X(x)}\\,dx\\right)\\!\\left(\\int_{\\textcolor{${P.green}}{B}} \\textcolor{${P.green}}{f_Y(y)}\\,dy\\right)`,
        rx,
        584,
        33,
        'formula',
        {color: P.white, a: clamp(tSplit * 1.4), write: tSplit, glow: 8},
      );
    }

    if (tFinal > 0.008) {
      g.tex(
        `= \\textcolor{${P.cyan}}{P(X \\in A)} \\cdot \\textcolor{${P.green}}{P(Y \\in B)}`,
        rx,
        724,
        40,
        'formula',
        {color: P.white, a: clamp(tFinal * 1.4), write: tFinal, glow: 12},
      );
    }

    if (tOperational > 0.008) {
      drawBrace(g, 1140, 1670, 774, {dir: 'down', depth: 16, color: P.gold, st: 2.4, a: tOperational, glow: 8});
      safeText(g, 'Multiply Independent Probabilities', rx, 824, 24, 'anchor', {
        color: P.gold,
        a: tOperational,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s11: Buffon's Needle Tabletop Theater
  // frames=3701, speechFrames=3662, maxAnimFinish<=3647
  // =========================================================================
  s11_buffon_needle_intro: (g, b) => {
    const intro = b.intro(0.5);
    const tLines = onAt(b, 985, 76); // 991:ruled 1087:parallel 1111:lines
    const tBraceD = onAt(b, 1170, 60); // 1170:by a fixed 1210:distance 1232:d
    const tHeroNeedle = onAt(b, 1365, 68); // 1370:needle of 1399:length little l
    const tTossHero = onAt(b, 1488, 125); // 1488:toss it onto the ruled plane
    const tShortEq = onAt(b, 2010, 68); // 2017:little l is less than d
    const tVertTest = onAt(b, 2175, 135); // 2182:shorter than d, never bridge two lines
    const tMisses = onAt(b, 2635, 78); // 2646:misses every line cleanly
    const tHits = onAt(b, 2750, 84); // 2761:crosses exactly one line
    const tChallenge = onAt(b, 3045, 76); // 3055:probability that the needle intersects a line
    const tModelCue = onAt(b, 3550, 68); // 3569:precise mathematical model (finishes 3618 <= 3647)

    // Top Hero Title
    safeText(g, 'Buffon\u2019s Needle Problem (1777)', 960, 78, 34, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Parallel Horizontal Ruled Tabletop: x in [100, 1290], 4 lines spaced by D_PX = 190
    const xL = 100;
    const xR = 1290;
    const lineYs = [195, 385, 575, 765];
    const D_PX = 190;
    const L_PX = 132; // l < d (132 < 190, ratio 0.695)

    // Subtle tabletop ambient guide during intro before full line sweep
    const lineGrow = mix(0.18, 1.0, ease(tLines));
    const xCurR = mix(xL, xR, lineGrow);
    for (const ly of lineYs) {
      g.line([xL, ly, xCurR, ly], P.gloss, 2.2, intro * mix(0.32, 0.88, tLines), false, true);
    }

    // Vertical spacing brace d between lines 2 & 3
    if (tBraceD > 0.008) {
      drawVerticalBrace(g, xR + 18, lineYs[1], lineYs[2], {
        dir: 'right',
        depth: 18,
        color: P.lightCyan,
        st: 2.4,
        a: tBraceD,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.lightCyan}}{d}`, xR + 62, (lineYs[1] + lineYs[2]) * 0.5, 32, 'formula', {
        a: tBraceD,
        glow: 6,
      });
    }

    // Hero Tossed Needle (enters near top-left, glides & settles cleanly between lines 1 & 2)
    if (tHeroNeedle > 0.008) {
      const hCx = mix(380, 310, ease(tTossHero));
      const hCy = mix(245, 290, ease(tTossHero));
      const hAng = mix(0.0, 0.42, ease(tTossHero));
      drawNeedle(g, hCx, hCy, L_PX, hAng, P.cyan, {st: 4.4, a: tHeroNeedle, glow: 10});

      // Length callout l (smoothly fades out before toss finishes so it never collides)
      const lblA = tHeroNeedle * (1 - clamp(tTossHero * 1.4));
      if (lblA > 0.01) {
        drawBrace(g, hCx - L_PX * 0.5, hCx + L_PX * 0.5, hCy - 16, {
          dir: 'up',
          depth: 14,
          color: P.gold,
          st: 2.0,
          a: lblA,
        });
        g.tex(`\\textcolor{${P.gold}}{\\ell}`, hCx, hCy - 52, 28, 'formula', {a: lblA});
      }
    }

    // Visual Proof that l < d forbids bridging 2 lines: upright test needle pinned to lineYs[1]
    if (tVertTest > 0.008) {
      const vx = 1135;
      const vTop = lineYs[1]; // touches upper line at y = 385
      const vBot = vTop + L_PX; // ends at y = 517, leaving 58px daylight above lineYs[2] = 575!
      const curAng = mix(0.35, Math.PI * 0.5, ease(tVertTest));
      const vCy = vTop + L_PX * 0.5 * Math.sin(curAng);
      drawNeedle(g, vx, vCy, L_PX, curAng, P.gold, {st: 4.8, a: tVertTest, glow: 12});

      const gapReveal = ease(clamp((tVertTest - 0.55) / 0.45));
      if (gapReveal > 0.01) {
        // Highlight impossible bridge gap from needle tip (517) to next line (575)
        g.line([vx, vBot + 6, vx, lineYs[2] - 4], P.coral, 2.6, gapReveal * 0.95, true, false, true, 8);
        drawGlowDot(g, vx, vTop, 5.5, P.gold, {a: gapReveal, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{\\ell}`, vx - 34, (vTop + vBot) * 0.5, 26, 'formula', {a: gapReveal});
        safeText(g, 'Cannot Bridge 2 Lines', vx - 24, 545, 21, 'anchor', {
          color: P.coral,
          a: gapReveal,
          align: 'right',
          weight: 700,
        });
      }
    }

    // Outcome 1: Clean Misses (Cyan, 0 crossings)
    if (tMisses > 0.008) {
      const misses = [
        {cx: 540, cy: 486, ang: 0.24},
        {cx: 295, cy: 668, ang: -0.34},
        {cx: 790, cy: 678, ang: 0.16},
      ];
      misses.forEach((m, idx) => {
        const localT = ease(clamp(tMisses * 1.35 - idx * 0.14));
        const curCy = mix(m.cy - 24, m.cy, localT);
        drawNeedle(g, m.cx, curCy, L_PX, m.ang, P.cyan, {st: 4.2, a: localT * 0.94, glow: 8});
      });
      safeText(g, '0 Crossings (Miss)', 540, 434, 22, 'anchor', {
        color: P.cyan,
        a: tMisses,
        weight: 700,
      });
    }

    // Outcome 2: Clean Single-Line Crossings (Gold + glowing intersection spark!)
    if (tHits > 0.008) {
      const hits = [
        {cx: 660, cy: 215, ang: 1.08, hitLine: lineYs[0]},
        {cx: 850, cy: 365, ang: -0.94, hitLine: lineYs[1]},
        {cx: 585, cy: 748, ang: 1.18, hitLine: lineYs[3]},
      ];
      hits.forEach((h, idx) => {
        const localT = ease(clamp(tHits * 1.35 - idx * 0.14));
        const curCy = mix(h.cy - 22, h.cy, localT);
        drawNeedle(g, h.cx, curCy, L_PX, h.ang, P.gold, {st: 4.6, a: localT, glow: 12});

        // Exact intersection point of line through (cx, curCy) at angle h.ang with y = h.hitLine
        const sinA = Math.sin(h.ang);
        const sParam = (curCy - h.hitLine) / sinA;
        if (Math.abs(sParam) <= L_PX * 0.5) {
          const ix = h.cx + Math.cos(h.ang) * sParam;
          const sparkA = ease(clamp((localT - 0.45) / 0.55));
          drawGlowDot(g, ix, h.hitLine, 7.5, P.gold, {a: sparkA, glow: 14});
          drawRing(g, ix, h.hitLine, 15 * sparkA, P.gold, {st: 2.0, a: sparkA * 0.72, glow: 8});
        }
      });
      safeText(g, '1 Crossing (Hit)', 985, 336, 22, 'anchor', {
        color: P.gold,
        a: tHits,
        weight: 700,
      });
    }

    // --- RIGHT EQUATION COLUMN (x = 1410..1855) ---
    g.line([1395, 165, 1395, 815], P.axis, 1.2, intro * 0.38, false, false, true);
    const rx = 1625;

    if (tShortEq > 0.008) {
      safeText(g, 'Short Needle Rule', rx, 215, 23, 'anchor', {
        color: P.lightCyan,
        a: tShortEq,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gold}}{\\ell} < \\textcolor{${P.lightCyan}}{d}`, rx, 286, 48, 'formula', {
        color: P.white,
        a: clamp(tShortEq * 1.4),
        write: tShortEq,
        glow: 10,
      });
    }

    if (tChallenge > 0.008) {
      safeText(g, 'Buffon\u2019s Question', rx, 446, 23, 'anchor', {
        color: P.gold,
        a: tChallenge,
        weight: 700,
      });
      g.tex(`P(\\text{crossing}) = \\;?`, rx, 518, 38, 'formula', {
        color: P.gold,
        a: clamp(tChallenge * 1.4),
        write: tChallenge,
        glow: 10,
      });
    }

    if (tModelCue > 0.008) {
      safeText(g, 'Build a Precise Model', rx, 688, 24, 'anchor', {
        color: P.green,
        a: tModelCue,
        weight: 700,
      });
      drawCalloutArc(g, [rx - 95, 725], [rx + 95, 725], {
        bend: 0.14,
        color: P.green,
        st: 2.4,
        a: tModelCue,
        t: tModelCue,
        arrow: true,
        glow: 8,
      });
    }
  },

  // =========================================================================
  // s12: Four-Step Workflow & Needle Coordinates (X, Theta)
  // frames=3781, speechFrames=3742, maxAnimFinish<=3727
  // =========================================================================
  s12_four_step_sample_space: (g, b) => {
    const intro = b.intro(0.5);
    const tStep1 = onAt(b, 344, 52); // 344:set up the 368:sample 382:space
    const tStep2 = onAt(b, 462, 52); // 478:probability 500:model
    const tStep3 = onAt(b, 587, 52); // 608:event of interest
    const tStep4 = onAt(b, 705, 52); // 744:calculate
    const tStage = onAt(b, 850, 66); // 834:Step One chooses two minimal coordinates
    const tCenter = onAt(b, 1280, 56); // 1284:needle's 1306:center
    const tVarX = onAt(b, 1390, 64); // 1392:X perpendicular distance to nearest line
    const tMidline = onAt(b, 1890, 62); // 1930:halfway across the gap
    const tRangeX = onAt(b, 2170, 68); // 2204:zero to d over two
    const tThetaArc = onAt(b, 2494, 66); // 2494:Theta acute angle between needle & line
    const tSweepUp = onAt(b, 2970, 175); // 2974:zero when parallel up to 3082:pi/2 perpendicular
    const tSweepBack = onAt(b, 3190, 110); // settle smoothly to expressive acute pose
    const tRangeTheta = onAt(b, 2915, 68); // 2902:Theta ranges cleanly 0 to pi/2
    const tRectSpace = onAt(b, 3330, 82); // 3354:pair (x, theta) yields rectangular sample space
    const tDance = onAt(b, 3390, 260); // synchronized live dot tracing rectangle (finishes 3650 <= 3727)
    const tDomainTex = onAt(b, 3550, 88); // 3550:zero to d/2 cross zero to pi/2 (finishes 3638 <= 3727)

    // Top 4-Step Luminous Node & Curved Arc Tracker (ZERO g.rect()!)
    drawFourStepArcs(g, {
      a: intro,
      activeStep: 0,
      doneBefore: false,
      stepAlphas: [clamp(intro * 0.25 + tStep1 * 0.75), tStep2, tStep3, tStep4],
      y: 80,
    });

    // Smoothly choreographed needle state (X in [0, 0.5], Theta in [0, pi/2])
    const thBase = mix(0.62, 0.12, ease(clamp(tSweepUp * 2.4)));
    const thUp = mix(thBase, 1.46, ease(clamp((tSweepUp - 0.36) / 0.64)));
    const thSettled = mix(thUp, 0.64, ease(tSweepBack));
    // Gentle synchronized exploration across the rectangle during tDance
    const danceU = ease(tDance);
    const thetaLive =
      danceU <= 0.001
        ? thSettled
        : 0.64 + 0.42 * Math.sin(danceU * Math.PI * 2);
    const xFracLive =
      danceU <= 0.001
        ? 0.28 // X / d in [0, 0.5]
        : 0.28 + 0.14 * Math.sin(danceU * Math.PI * 4) * Math.sin(danceU * Math.PI);

    // --- LEFT STAGE: Zoomed Physical Pair of Parallel Lines (x in [100, 910]) ---
    const yTop = 225;
    const yBot = 685;
    const D_PX = yBot - yTop; // 460 px
    const yMid = (yTop + yBot) * 0.5; // 455 px (d/2)
    const L_PX = 310;

    if (tStage > 0.008) {
      // Adjacent parallel lines spaced by d
      g.line([105, yTop, 905, yTop], P.gloss, 2.6, tStage * 0.92, false, true);
      g.line([105, yBot, 905, yBot], P.gloss, 2.6, tStage * 0.92, false, true);
      safeText(g, 'Nearest Line', 225, yTop - 26, 21, 'anchor', {color: P.gloss, a: tStage * 0.85});

      // Dashed halfway midline at d/2
      const midA = tStage * mix(0.22, 0.85, tMidline);
      g.line([105, yMid, 905, yMid], P.lightCyan, 1.8, midA, false, false, true);
      if (tMidline > 0.008) {
        drawVerticalBrace(g, 875, yTop, yMid, {dir: 'right', depth: 14, color: P.lightCyan, st: 2.0, a: tMidline});
        g.tex(`\\textcolor{${P.lightCyan}}{\\tfrac{d}{2}}`, 922, (yTop + yMid) * 0.5, 25, 'formula', {a: tMidline});
        safeText(g, 'Midline', 180, yMid + 24, 20, 'anchor', {color: P.lightCyan, a: tMidline * 0.85});
      }

      // Landed Needle centered at (475, yTop + xFracLive * D_PX)
      const nCx = 475;
      const nCy = yTop + xFracLive * D_PX;
      drawNeedle(g, nCx, nCy, L_PX, thetaLive, P.gold, {
        st: 5.0,
        a: tStage,
        glow: 12,
        showCenter: tCenter > 0.05,
        centerColor: P.white,
      });

      if (tCenter > 0.008) {
        drawRing(g, nCx, nCy, 12, P.white, {st: 2.2, a: tCenter * 0.85, glow: 8});
      }

      // Vertical cyan distance X from center to nearest line (yTop)
      if (tVarX > 0.008) {
        g.line([nCx, nCy, nCx, yTop], P.cyan, 2.8, tVarX * 0.95, false, true, true, 8);
        drawGlowDot(g, nCx, yTop, 5.5, P.cyan, {a: tVarX, glow: 8});
        drawVerticalBrace(g, nCx - 16, yTop, nCy, {
          dir: 'left',
          depth: 15,
          color: P.cyan,
          st: 2.4,
          a: tVarX,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.cyan}}{X}`, nCx - 54, (yTop + nCy) * 0.5, 32, 'formula', {
          a: tVarX,
          glow: 8,
        });
      }

      // Horizontal parallel reference ray + emerald acute angle arc Theta
      if (tThetaArc > 0.008) {
        g.line([nCx, nCy, nCx + 190, nCy], P.gloss, 2.0, tThetaArc * 0.78, false, false, true);
        drawAngleArc(g, nCx, nCy, 76, 0, thetaLive, P.green, {st: 3.4, a: tThetaArc, glow: 10});
        const midAng = thetaLive * 0.5;
        const lblR = 112;
        g.tex(
          `\\textcolor{${P.green}}{\\Theta}`,
          nCx + Math.cos(midAng) * lblR,
          nCy - Math.sin(midAng) * lblR,
          30,
          'formula',
          {a: tThetaArc, glow: 8},
        );
      }
    }

    // Bottom coordinate bounds beneath left stage (cleanly side-by-side at y = 790)
    if (tRangeX > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{X} \\in \\left[0,\\, \\tfrac{d}{2}\\right]`, 315, 790, 32, 'formula', {
        color: P.white,
        a: clamp(tRangeX * 1.4),
        write: tRangeX,
        glow: 8,
      });
    }
    if (tRangeTheta > 0.008) {
      g.tex(`\\textcolor{${P.green}}{\\Theta} \\in \\left[0,\\, \\tfrac{\\pi}{2}\\right]`, 695, 790, 32, 'formula', {
        color: P.white,
        a: clamp(tRangeTheta * 1.4),
        write: tRangeTheta,
        glow: 8,
      });
    }

    // --- RIGHT STAGE: Rectangular Sample Space [0, pi/2] x [0, d/2] ---
    if (tRectSpace > 0.008) {
      const domAx = createAxes2D({
        x0: 1120,
        x1: 1755,
        y0: 665,
        y1: 270,
        xRange: [0, Math.PI * 0.54],
        yRange: [0, 0.55],
      });
      drawAxes2D(g, domAx, {
        a: tRectSpace * 0.9,
        xTicks: [],
        yTicks: [],
        gridAlpha: 0,
      });

      const rxPi2 = domAx.px(Math.PI * 0.5);
      const ryD2 = domAx.py(0.5);

      // Translucent sample rectangle (g.poly, ZERO g.rect()!)
      drawPatchPoly(g, domAx.x0, ryD2, rxPi2, domAx.y0, P.cyan, {
        fill2: P.green,
        fillAlpha: 0.14,
        line: P.lightCyan,
        st: 2.4,
        a: tRectSpace,
        glow: 6,
        main: true,
      });

      // Algebraic axis endpoint ticks
      g.tex(`0`, domAx.x0 - 20, domAx.y0 + 26, 23, 'formula', {color: P.gloss, a: tRectSpace});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{\\pi}{2}}`, rxPi2, domAx.y0 + 36, 26, 'formula', {a: tRectSpace});
      g.tex(`\\textcolor{${P.green}}{\\theta}`, domAx.x1 + 36, domAx.y0, 26, 'formula', {a: tRectSpace});
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{d}{2}}`, domAx.x0 - 34, ryD2, 26, 'formula', {a: tRectSpace});
      g.tex(`\\textcolor{${P.cyan}}{x}`, domAx.x0, domAx.y1 - 36, 26, 'formula', {a: tRectSpace});
      safeText(g, 'Sample Space', (domAx.x0 + rxPi2) * 0.5, 224, 24, 'anchor', {
        color: P.gold,
        a: tRectSpace,
        weight: 700,
      });

      // Synchronized live coordinate dot (theta, x) tracing smoothly inside the rectangle
      const dotX = domAx.px(thetaLive);
      const dotY = domAx.py(xFracLive);
      if (danceU > 0.02) {
        const trail: Point[] = [];
        const nTr = 44;
        for (let i = 0; i <= nTr; i++) {
          const uu = (i / nTr) * danceU;
          const tTh = 0.64 + 0.42 * Math.sin(uu * Math.PI * 2);
          const tXf = 0.28 + 0.14 * Math.sin(uu * Math.PI * 4) * Math.sin(uu * Math.PI);
          trail.push([domAx.px(tTh), domAx.py(tXf)]);
        }
        g.path(trail, P.gold, 2.0, tRectSpace * 0.48, false, true, 4);
      }
      g.line([dotX, domAx.y0, dotX, dotY], P.green, 1.8, tRectSpace * 0.72, false, false, true);
      g.line([domAx.x0, dotY, dotX, dotY], P.cyan, 1.8, tRectSpace * 0.72, false, false, true);
      drawGlowDot(g, dotX, dotY, 8.0, P.gold, {a: tRectSpace, glow: 14, main: true});
      g.tex(`(\\theta, x)`, dotX, dotY - 46, 23, 'formula', {color: P.gold, a: tRectSpace});
    }

    if (tDomainTex > 0.008) {
      g.tex(
        `\\Omega = \\left[0,\\, \\tfrac{d}{2}\\right] \\times \\left[0,\\, \\tfrac{\\pi}{2}\\right]`,
        1438,
        790,
        32,
        'formula',
        {color: P.white, a: clamp(tDomainTex * 1.4), write: tDomainTex, glow: 8},
      );
    }
  },

  // =========================================================================
  // s13: Buffon Uniform Independence Model (Split Dual-Density Stage)
  // frames=4027, speechFrames=3988, maxAnimFinish<=3973
  // =========================================================================
  s13_buffon_uniform_model: (g, b) => {
    const intro = b.intro(0.5);
    const tPreview = onAt(b, 560, 64); // 576:completely 637:tossing the needle with zero bias
    const tSpinMotion = onAt(b, 620, 2850); // bounded smooth needle spin/translation (finishes 3470 << 3973)
    const tLeftAx = onAt(b, 920, 64); // 920:distance equally plausible
    const tLeftSlab = onAt(b, 1145, 72); // 1153:uniform across 0 to d/2
    const tLeftArea = onAt(b, 1360, 56); // 1348:integrate to one over length d/2
    const tLeftEq = onAt(b, 1625, 86); // 1625:f_X(x) must equal 2/d
    const tRightAx = onAt(b, 1920, 64); // 1901:spinning freely, no preferred angle
    const tRightSlab = onAt(b, 2135, 72); // 2141:Theta uniform on 0 to pi/2
    const tRightEq = onAt(b, 2400, 86); // 2400:f_Theta(theta) = 2/pi
    const tIndep = onAt(b, 2960, 76); // 2966:X and 3026:Theta 3064:independent
    const tAssump = onAt(b, 3525, 72); // 3528:modeling 3563:assumption (finishes 3597 << 3973)

    // Top 4-Step Tracker highlighting Step 2 (Model)
    drawFourStepArcs(g, {a: intro, activeStep: 1, doneBefore: true, y: 78});

    // Live Spinning/Translating Needle Preview at Top-Center (y = 175..320)
    if (tPreview > 0.008) {
      const pL = 740;
      const pR = 1180;
      const py1 = 186;
      const py2 = 308;
      g.line([pL, py1, pR, py1], P.gloss, 2.0, tPreview * 0.72);
      g.line([pL, py2, pR, py2], P.gloss, 2.0, tPreview * 0.72);
      g.line([pL, (py1 + py2) * 0.5, pR, (py1 + py2) * 0.5], P.axis, 1.2, tPreview * 0.4, false, false, true);

      const uMot = ease(tSpinMotion);
      // Bounded smooth vertical & rotational sweep that rests calmly after f = 3470
      const liveY = (py1 + py2) * 0.5 - 32 * Math.sin(uMot * Math.PI * 5);
      const liveAng = 0.78 + 0.58 * Math.sin(uMot * Math.PI * 3.5);
      drawNeedle(g, 960, liveY, 84, liveAng, P.gold, {
        st: 4.0,
        a: tPreview,
        glow: 10,
        showCenter: true,
        centerColor: P.cyan,
      });
      safeText(g, 'Unbiased Toss', 960, 158, 21, 'anchor', {
        color: P.gloss,
        a: tPreview * 0.88,
      });
    }

    // --- LEFT DENSITY STAGE: f_X(x) = 2/d on [0, d/2] ---
    const axL = createAxes2D({
      x0: 165,
      x1: 775,
      y0: 610,
      y1: 375,
      xRange: [-0.22, 1.32],
      yRange: [0, 1.4],
    });
    if (tLeftAx > 0.008) {
      drawAxes2D(g, axL, {a: tLeftAx * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axL.x1 + 32, axL.y0, 24, 'formula', {a: tLeftAx});
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axL.x0, axL.y1 - 30, 25, 'formula', {a: tLeftAx});
      g.tex(`0`, axL.px(0), axL.y0 + 28, 22, 'formula', {color: P.gloss, a: tLeftAx});
      g.tex(`\\tfrac{d}{2}`, axL.px(1), axL.y0 + 34, 24, 'formula', {color: P.cyan, a: tLeftAx});
    }

    if (tLeftSlab > 0.008) {
      const sx0 = axL.px(0);
      const sx1 = axL.px(1);
      const syTop = axL.py(ease(tLeftSlab) * 1.0);
      drawPatchPoly(g, sx0, syTop, sx1, axL.y0, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.3,
        a: tLeftSlab,
        main: true,
      });
      g.line([sx0, syTop, sx1, syTop], P.cyan, 4.2, tLeftSlab, false, true, false, 10);
      g.line([sx0, axL.y0, sx0, syTop], P.cyan, 1.8, tLeftSlab * 0.6, false, false, true);
      g.line([sx1, axL.y0, sx1, syTop], P.cyan, 1.8, tLeftSlab * 0.6, false, false, true);
      g.line([axL.x0, axL.y0, sx0, axL.y0], P.cyan, 2.8, tLeftSlab * 0.7);
      g.line([sx1, axL.y0, axL.x1, axL.y0], P.cyan, 2.8, tLeftSlab * 0.7);

      if (tLeftArea > 0.008) {
        g.tex(`\\tfrac{2}{d}`, axL.x0 - 34, axL.py(1.0), 25, 'formula', {color: P.cyan, a: tLeftArea});
        g.line([axL.x0, axL.py(1.0), sx0, axL.py(1.0)], P.cyan, 1.4, tLeftArea * 0.55, false, false, true);
        safeText(g, 'Area = 1', (sx0 + sx1) * 0.5, (axL.py(1.0) + axL.y0) * 0.5, 24, 'anchor', {
          color: P.white,
          a: tLeftArea,
          weight: 700,
        });
      }
    }

    if (tLeftEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} = \\frac{2}{d}, \\quad x \\in \\left[0,\\, \\tfrac{d}{2}\\right]`,
        470,
        718,
        32,
        'formula',
        {color: P.white, a: clamp(tLeftEq * 1.4), write: tLeftEq, glow: 8},
      );
    }

    // --- RIGHT DENSITY STAGE: f_Theta(theta) = 2/pi on [0, pi/2] ---
    const axR = createAxes2D({
      x0: 1145,
      x1: 1755,
      y0: 610,
      y1: 375,
      xRange: [-0.22, 1.32],
      yRange: [0, 1.4],
    });
    if (tRightAx > 0.008) {
      drawAxes2D(g, axR, {a: tRightAx * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.green}}{\\theta}`, axR.x1 + 32, axR.y0, 24, 'formula', {a: tRightAx});
      g.tex(`\\textcolor{${P.green}}{f_\\Theta(\\theta)}`, axR.x0, axR.y1 - 30, 25, 'formula', {a: tRightAx});
      g.tex(`0`, axR.px(0), axR.y0 + 28, 22, 'formula', {color: P.gloss, a: tRightAx});
      g.tex(`\\tfrac{\\pi}{2}`, axR.px(1), axR.y0 + 34, 24, 'formula', {color: P.green, a: tRightAx});
    }

    if (tRightSlab > 0.008) {
      const sx0 = axR.px(0);
      const sx1 = axR.px(1);
      const syTop = axR.py(ease(tRightSlab) * 1.0);
      drawPatchPoly(g, sx0, syTop, sx1, axR.y0, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.28,
        a: tRightSlab,
        main: true,
      });
      g.line([sx0, syTop, sx1, syTop], P.green, 4.2, tRightSlab, false, true, false, 10);
      g.line([sx0, axR.y0, sx0, syTop], P.green, 1.8, tRightSlab * 0.6, false, false, true);
      g.line([sx1, axR.y0, sx1, syTop], P.green, 1.8, tRightSlab * 0.6, false, false, true);
      g.line([axR.x0, axR.y0, sx0, axR.y0], P.green, 2.8, tRightSlab * 0.7);
      g.line([sx1, axR.y0, axR.x1, axR.y0], P.green, 2.8, tRightSlab * 0.7);

      g.tex(`\\tfrac{2}{\\pi}`, axR.x0 - 34, axR.py(1.0), 25, 'formula', {color: P.green, a: tRightSlab});
      g.line([axR.x0, axR.py(1.0), sx0, axR.py(1.0)], P.green, 1.4, tRightSlab * 0.55, false, false, true);
      safeText(g, 'Area = 1', (sx0 + sx1) * 0.5, (axR.py(1.0) + axR.y0) * 0.5, 24, 'anchor', {
        color: P.white,
        a: tRightSlab,
        weight: 700,
      });
    }

    if (tRightEq > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{f_\\Theta(\\theta)} = \\frac{2}{\\pi}, \\quad \\theta \\in \\left[0,\\, \\tfrac{\\pi}{2}\\right]`,
        1450,
        718,
        32,
        'formula',
        {color: P.white, a: clamp(tRightEq * 1.4), write: tRightEq, glow: 8},
      );
    }

    // Luminous Center Independence Bridge X _|_ Theta
    if (tIndep > 0.008) {
      drawCalloutArc(g, [795, 495], [892, 495], {
        bend: -0.18,
        color: P.cyan,
        st: 2.6,
        a: tIndep,
        t: tIndep,
        arrow: true,
        glow: 8,
      });
      drawCalloutArc(g, [1125, 495], [1028, 495], {
        bend: 0.18,
        color: P.green,
        st: 2.6,
        a: tIndep,
        t: tIndep,
        arrow: true,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{X} \\perp \\textcolor{${P.green}}{\\Theta}`, 960, 495, 40, 'formula', {
        color: P.gold,
        a: clamp(tIndep * 1.4),
        write: tIndep,
        glow: 12,
      });
      safeText(g, 'Independent', 960, 550, 22, 'anchor', {
        color: P.gold,
        a: tIndep,
        weight: 700,
      });
    }

    // Bottom Explicit Symmetry Assumption Anchor (y <= 845, 0 clutter)
    if (tAssump > 0.008) {
      drawBrace(g, 560, 1360, 782, {dir: 'down', depth: 16, color: P.gold, st: 2.4, a: tAssump, glow: 8});
      safeText(g, 'Explicit Symmetry Modeling Assumption', 960, 834, 24, 'anchor', {
        color: P.gold,
        a: tAssump,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s14: Buffon Joint Density — 3D cinema3d Flat Probability Tabletop
  // frames=3725, speechFrames=3686, maxAnimFinish<=3671
  // =========================================================================
  s14_buffon_joint_tabletop: (g, b) => {
    const intro = b.intro(0.5);
    const tProdSwap = onAt(b, 585, 66); // 602:joint density equals product of marginals
    const tWalls = onAt(b, 690, 64); // marginal wall previews
    const tMulSub = onAt(b, 940, 84); // 965:2/d times 1163:2/pi
    const tRise = onAt(b, 1255, 110); // 1266:flat constant across rectangle 4/(pi d)
    const tHeightTag = onAt(b, 1455, 58); // 1460:four over pi d
    const tOutside = onAt(b, 1620, 72); // 1568:outside the valid rectangle -> 0
    const tPiecewise = onAt(b, 1990, 92); // 2003:joint density equals 2239:zero
    const tBaseGlow = onAt(b, 2630, 72); // 2654:base spans d/2 by pi/2
    const tAreaEq = onAt(b, 2860, 78); // 2887:area pi d over 4
    const tVolEq = onAt(b, 3150, 94); // 3155:height 4/(pi d) locks volume to 1
    const tDoneTag = onAt(b, 3530, 66); // 3472:Step Two finished, 3554:Step Three (finishes 3596 <= 3671)

    const [hdrOut, eqIn] = phaseSwap(tProdSwap);

    // Top Hero Slot
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Buffon Joint Density Tabletop', 960, 82, 34, 'anchor', {
        color: P.cyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (eqIn > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{f_{X,\\Theta}(x, \\theta)} = \\textcolor{${P.cyan}}{f_X(x)} \\cdot \\textcolor{${P.green}}{f_\\Theta(\\theta)}`,
        960,
        84,
        42,
        'formula',
        {color: P.white, a: eqIn, glow: 10},
      );
    }

    // 3D Camera (gentle deterministic yaw swing during tabletop extrusion, zero idle jitter)
    const cam = makeCam3D({
      cx: 635,
      cy: 525,
      scale: 940,
      dist: 5.65,
      yaw: mix(-0.72, -0.54, ease(tRise)),
      pitch: 0.45,
      target: [0.85, 0.62, 0.36],
    });

    // Extended exterior floor plane (showing zero-density apron outside [0, 1.57] x [0, 1.2])
    const U_MAX = 1.57; // theta in [0, pi/2]
    const V_MAX = 1.2; // x in [0, d/2]
    const H_TOP = 1.05; // visual elevation representing 4/(pi d)

    drawGrid3D(g, cam, {
      xRange: [-0.35, 2.05],
      yRange: [-0.35, 1.65],
      z: 0,
      stepX: 0.4,
      stepY: 0.4,
      color: P.axis,
      borderColor: P.axis,
      a: intro * 0.24,
      borderAlpha: intro * 0.42,
    });

    // Subtle coral exterior zero-floor apron labels clearly outside the tabletop footprint
    if (tOutside > 0.008) {
      const zeroCorner = cam.project([1.92, -0.22, 0.02]);
      g.tex(`\\textcolor{${P.coral}}{0}`, zeroCorner.x, zeroCorner.y, 26, 'formula', {
        a: tOutside,
        glow: 6,
      });
      const zeroCorner2 = cam.project([-0.24, -0.22, 0.02]);
      g.tex(`\\textcolor{${P.coral}}{0}`, zeroCorner2.x, zeroCorner2.y, 26, 'formula', {
        a: tOutside * 0.9,
      });
    }

    // 3D Axes anchored at (0, 0, 0)
    drawAxes3D(g, cam, {
      xRange: [0, 2.05],
      yRange: [0, 1.65],
      zRange: [0, 1.5],
      origin: [0, 0, 0],
      ticks: 4,
      color: P.gloss,
      a: intro * 0.9,
      st: 2.2,
    });

    const pThTip = cam.project([2.24, 0, 0]);
    const pXTip = cam.project([0, 1.84, 0]);
    const pZTip = cam.project([0, 0, 1.66]);
    g.tex(`\\textcolor{${P.green}}{\\theta}`, pThTip.x, pThTip.y, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.cyan}}{x}`, pXTip.x, pXTip.y, 26, 'formula', {a: intro * 0.92});
    g.tex(`\\textcolor{${P.gold}}{f_{X,\\Theta}}`, pZTip.x, pZTip.y, 24, 'formula', {a: intro * 0.92});

    // Base rectangular support perimeter on z = 0
    const basePts: Vec3[] = [
      [0, 0, 0.01],
      [U_MAX, 0, 0.01],
      [U_MAX, V_MAX, 0.01],
      [0, V_MAX, 0.01],
      [0, 0, 0.01],
    ];
    drawCurve3D(g, cam, basePts, P.lightCyan, {
      st: mix(2.4, 4.0, tBaseGlow),
      a: intro * mix(0.8, 1.0, tBaseGlow),
      glow: mix(4, 14, tBaseGlow),
      main: true,
    });

    // Edge marginal bars preview before tabletop rises
    const wallFade = tWalls * (1 - ease(tRise) * 0.65);
    if (wallFade > 0.01) {
      drawCurve3D(g, cam, [[0, 0, 0], [0, 0, 0.8], [U_MAX, 0, 0.8], [U_MAX, 0, 0]], P.green, {
        st: 3.0,
        a: wallFade,
        glow: 8,
      });
      drawCurve3D(g, cam, [[0, 0, 0], [0, 0, 0.8], [0, V_MAX, 0.8], [0, V_MAX, 0]], P.cyan, {
        st: 3.0,
        a: wallFade,
        glow: 8,
      });
    }

    // Rising 3D Flat Probability Tabletop (unified painter-sorted top + 4 translucent walls!)
    if (tRise > 0.008) {
      const hCur = H_TOP * ease(tRise);
      const aSurf = tRise * 0.64;
      drawSurfaces3D(g, cam, [
        // Top flat tabletop at z = hCur
        {
          fn: (u, v): Vec3 => [u, v, hCur],
          uRange: [0, U_MAX],
          vRange: [0, V_MAX],
          opts: {
            nu: 12,
            nv: 10,
            color: P.cyan,
            color2: P.gold,
            wireColor: P.lightCyan,
            wireSt: 0.8,
            a: aSurf * 1.15,
            yMaxScreen: 855,
            main: true,
          },
        },
        // Front wall (v = 0)
        {
          fn: (u, w): Vec3 => [u, 0, w * hCur],
          uRange: [0, U_MAX],
          vRange: [0, 1],
          opts: {nu: 10, nv: 4, color: P.blue, wireColor: P.cyan, wireSt: 0.55, a: aSurf * 0.56, yMaxScreen: 855},
        },
        // Right wall (u = U_MAX)
        {
          fn: (v, w): Vec3 => [U_MAX, v, w * hCur],
          uRange: [0, V_MAX],
          vRange: [0, 1],
          opts: {nu: 8, nv: 4, color: P.green, wireColor: P.lightCyan, wireSt: 0.55, a: aSurf * 0.52, yMaxScreen: 855},
        },
        // Back wall (v = V_MAX)
        {
          fn: (u, w): Vec3 => [u, V_MAX, w * hCur],
          uRange: [0, U_MAX],
          vRange: [0, 1],
          opts: {nu: 10, nv: 4, color: P.blue, wireColor: P.cyan, wireSt: 0.5, a: aSurf * 0.36, yMaxScreen: 855},
        },
        // Left wall (u = 0)
        {
          fn: (v, w): Vec3 => [0, v, w * hCur],
          uRange: [0, V_MAX],
          vRange: [0, 1],
          opts: {nu: 8, nv: 4, color: P.cyan, wireColor: P.lightCyan, wireSt: 0.5, a: aSurf * 0.38, yMaxScreen: 855},
        },
      ]);

      // Crisp glowing golden top perimeter rim
      const topRim: Vec3[] = [
        [0, 0, hCur],
        [U_MAX, 0, hCur],
        [U_MAX, V_MAX, hCur],
        [0, V_MAX, hCur],
        [0, 0, hCur],
      ];
      drawCurve3D(g, cam, topRim, P.gold, {st: 3.2, a: tRise * 0.96, glow: 10, main: true});
    }

    // 3D Dimension Callouts: height 4/(pi d), base sides pi/2 and d/2
    if (tHeightTag > 0.008) {
      const pTopH = cam.project([U_MAX + 0.16, 0, H_TOP]);
      const pBotH = cam.project([U_MAX + 0.16, 0, 0]);
      g.line([pBotH.x, pBotH.y, pTopH.x, pTopH.y], P.gold, 2.6, tHeightTag, true, false, false, 8);
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{4}{\\pi d}}`, pTopH.x + 42, (pTopH.y + pBotH.y) * 0.5, 28, 'formula', {
        a: tHeightTag,
        glow: 8,
      });
    }

    if (tBaseGlow > 0.008) {
      const pMidTh = cam.project([U_MAX * 0.5, -0.22, 0]);
      const pMidX = cam.project([-0.24, V_MAX * 0.5, 0]);
      g.tex(`\\textcolor{${P.green}}{\\tfrac{\\pi}{2}}`, pMidTh.x, pMidTh.y, 26, 'formula', {a: tBaseGlow, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{d}{2}}`, pMidX.x, pMidX.y, 26, 'formula', {a: tBaseGlow, glow: 6});
    }

    // --- RIGHT EQUATION COLUMN (x = 1215..1845) ---
    g.line([1202, 165, 1202, 845], P.axis, 1.2, intro * 0.4, false, false, true);
    const rx = 1525;

    if (tMulSub > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\frac{2}{d}} \\cdot \\textcolor{${P.green}}{\\frac{2}{\\pi}} = \\textcolor{${P.gold}}{\\frac{4}{\\pi d}}`,
        rx,
        228,
        40,
        'formula',
        {color: P.white, a: clamp(tMulSub * 1.4), write: tMulSub, glow: 10},
      );
    }

    if (tPiecewise > 0.008) {
      g.tex(
        `f_{X,\\Theta}(x,\\theta) = \\begin{cases} \\textcolor{${P.gold}}{\\tfrac{4}{\\pi d}}, & \\text{inside} \\\\[4pt] \\textcolor{${P.coral}}{0}, & \\text{outside} \\end{cases}`,
        rx,
        388,
        32,
        'formula',
        {color: P.white, a: clamp(tPiecewise * 1.4), write: tPiecewise, glow: 6},
      );
    }

    if (tAreaEq > 0.008) {
      g.tex(
        `\\text{Area} = \\textcolor{${P.green}}{\\frac{\\pi}{2}} \\cdot \\textcolor{${P.cyan}}{\\frac{d}{2}} = \\textcolor{${P.lightCyan}}{\\frac{\\pi d}{4}}`,
        rx,
        552,
        32,
        'formula',
        {color: P.white, a: clamp(tAreaEq * 1.4), write: tAreaEq, glow: 6},
      );
    }

    if (tVolEq > 0.008) {
      g.tex(
        `\\text{Volume} = \\textcolor{${P.lightCyan}}{\\frac{\\pi d}{4}} \\cdot \\textcolor{${P.gold}}{\\frac{4}{\\pi d}} = \\textcolor{${P.green}}{1}`,
        rx,
        686,
        34,
        'formula',
        {color: P.white, a: clamp(tVolEq * 1.4), write: tVolEq, glow: 10},
      );
    }

    if (tDoneTag > 0.008) {
      drawCheckMark(g, rx - 178, 796, 17, P.green, {st: 3.0, a: tDoneTag, glow: 8});
      safeText(g, 'Model Normalized (Vol = 1)', rx + 24, 796, 23, 'anchor', {
        color: P.green,
        a: tDoneTag,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s15: INTERACTIVE QUESTION HOLD #1 — When Does the Needle Cross?
  // kind="question", frames=3185, speechFrames=3185, holdFrames=180
  // - STRICTLY frozen via bLock at freezeF = row.frames - 15 (3170) -> 0 shimmer!
  // - (880..1040, 770..885) stays 100% SPOTLESS #000000 for 3.0s gold arc!
  // - NEVER spoils which candidate is right!
  // =========================================================================
  s15_buffon_crossing_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3170: 100% static before speechEnd & across all 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tDiagram = onAt(bLock, 520, 64); // 526:geometric condition clearest in a diagram
    const tUpperHalf = onAt(bLock, 795, 64); // 798:needle half pointing toward nearest line
    const tHalfLbl = onAt(bLock, 960, 58); // 968:l over two from center to tip
    const tDrop = onAt(bLock, 1140, 68); // 1153:vertical segment from tip to horizontal line
    const tRightTri = onAt(bLock, 1415, 64); // 1420:right triangle with hypotenuse l/2
    const tAngle = onAt(bLock, 1594, 58); // 1594:acute angle Theta
    const tVertLeg = onAt(bLock, 1980, 68); // 1986:l over two times sine theta
    const tCompareX = onAt(bLock, 2230, 68); // 2232:distance X directly against vertical half reach
    const tPromptSwap = onAt(bLock, 2500, 60); // 2491:Pause three seconds and check the picture
    const tCandA = onAt(bLock, 2755, 64); // 2761:X <= (l/2) sin(theta)
    const tCandB = onAt(bLock, 2995, 64); // 3008:X >= (l/2) sin(theta) (finishes 3059 << 3170!)

    const [stepOut, promptIn] = phaseSwap(tPromptSwap);

    // Top Slot: Step 3 tracker smoothly swaps to the question prompt (y = 84)
    if (intro > 0.005 && stepOut > 0.005) {
      drawFourStepArcs(g, {a: intro * stepOut, activeStep: 2, doneBefore: true, y: 78});
    }
    if (promptIn > 0.005) {
      safeText(g, 'When does the needle cross the nearest line?', 960, 88, 36, 'anchor', {
        color: P.gold,
        a: promptIn,
        weight: 700,
      });
    }

    // --- HERO ZOOMED GEOMETRIC RIGHT-TRIANGLE DIAGRAM (strictly y in [170..690] << 740!) ---
    // Exact 50/50 needle symmetry around Center (cx, cy): BOTH halves use identical halfLen = 368px!
    const yLine = 198;
    const cx = 920;
    const cy = 468; // X_px = 468 - 198 = 270 px
    const theta = 0.62; // ~35.5 degrees
    const halfLen = 368; // exact half-length l/2; vertical reach = halfLen * sin(theta) = 213.8 px
    const dx = Math.cos(theta) * halfLen; // 299.5
    const dy = Math.sin(theta) * halfLen; // 213.8
    const tipX = cx + dx; // 1219.5
    const tipY = cy - dy; // 254.2 (56.2 px clean daylight below yLine = 198)
    const lowX = cx - dx; // 620.5
    const lowY = cy + dy; // 681.8 (exact mirror of upper half; >60 px above candidate (A) & hold corridor!)

    if (tDiagram > 0.008) {
      // Nearest horizontal parallel line across upper stage
      g.line([230, yLine, 1690, yLine], P.gloss, 3.0, tDiagram * 0.94, false, true);
      safeText(g, 'Nearest Line', 330, yLine - 27, 22, 'anchor', {
        color: P.gloss,
        a: tDiagram * 0.9,
        weight: 700,
      });

      // Lower needle half (exact same halfLen as upper half; stays clearly readable so 50/50 symmetry is unmistakable)
      const lowerAlpha = tDiagram * mix(0.92, 0.56, tUpperHalf);
      g.line([lowX, lowY, cx, cy], P.gloss, 4.4, lowerAlpha, false, false);
      g.dot(lowX, lowY, 4.2, P.gloss, lowerAlpha);

      // Upper needle half (hypotenuse of exact length l/2): crossfades from gloss to radiant gold
      const [uBaseA, uLitA] = crossfade(tUpperHalf);
      if (uBaseA > 0.008) {
        g.line([cx, cy, tipX, tipY], P.gloss, 4.6, tDiagram * uBaseA * 0.92, false, true);
        g.dot(tipX, tipY, 4.2, P.gloss, tDiagram * uBaseA * 0.92);
      }
      if (uLitA > 0.008) {
        g.line([cx, cy, tipX, tipY], P.gold, 5.6, tDiagram * uLitA, false, true, false, 14);
        drawGlowDot(g, tipX, tipY, 7.5, P.gold, {a: tDiagram * uLitA, glow: 14});
      }

      // Exact geometric midpoint dot ("Center")
      drawGlowDot(g, cx, cy, 7.5, P.white, {a: tDiagram, glow: 10});
      safeText(g, 'Center', cx + 28, cy + 32, 21, 'anchor', {color: P.white, a: tDiagram * 0.9});
    }

    // Hypotenuse label l/2 perpendicular above midpoint of C -> T
    if (tHalfLbl > 0.008) {
      const midX = (cx + tipX) * 0.5 - Math.sin(theta) * 48;
      const midY = (cy + tipY) * 0.5 - Math.cos(theta) * 48;
      g.tex(`\\textcolor{${P.gold}}{\\frac{\\ell}{2}}`, midX, midY, 34, 'formula', {
        a: clamp(tHalfLbl * 1.4),
        write: tHalfLbl,
        glow: 8,
      });
    }

    // Horizontal center reference line & vertical drop segment from tip T to foot F = (tipX, cy)
    const xBar = 610;
    if (tDrop > 0.008) {
      const hStartX = mix(cx - 120, xBar - 8, ease(tCompareX));
      const hEndX = mix(cx, tipX + 42, ease(tDrop));
      g.line([hStartX, cy, hEndX, cy], P.gloss, 2.0, tDrop * 0.78, false, false, true);
      const dropY = mix(tipY, cy, ease(tDrop));
      g.line([tipX, tipY, tipX, dropY], P.gold, 3.6, tDrop * 0.96, false, true, false, 10);
    }

    // Right-triangle translucent interior fill + crisp right-angle corner at F = (tipX, cy)
    if (tRightTri > 0.008) {
      g.poly(
        [
          [cx, cy],
          [tipX, cy],
          [tipX, tipY],
        ],
        {fill: P.gold, fillAlpha: 0.11, a: tRightTri, st: 0, main: false},
      );
      // Right-angle corner bracket
      const sq = 22;
      g.path(
        [
          [tipX - sq, cy],
          [tipX - sq, cy - sq],
          [tipX, cy - sq],
        ],
        P.gold,
        2.4,
        tRightTri * 0.92,
      );
    }

    // Emerald acute angle arc Theta at center C
    if (tAngle > 0.008) {
      drawAngleArc(g, cx, cy, 80, 0, theta, P.green, {st: 3.6, a: tAngle, glow: 10});
      const angMid = theta * 0.5;
      g.tex(
        `\\textcolor{${P.green}}{\\Theta}`,
        cx + Math.cos(angMid) * 116,
        cy - Math.sin(angMid) * 116,
        32,
        'formula',
        {a: tAngle, glow: 8},
      );
    }

    // Vertical half-reach brace & trig label (l/2) sin(Theta) on right side of leg
    if (tVertLeg > 0.008) {
      drawVerticalBrace(g, tipX + 18, tipY, cy, {
        dir: 'right',
        depth: 18,
        color: P.gold,
        st: 2.6,
        a: tVertLeg,
        glow: 8,
      });
      g.tex(
        `\\textcolor{${P.gold}}{\\frac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\Theta}`,
        tipX + 132,
        (tipY + cy) * 0.5,
        34,
        'formula',
        {color: P.white, a: clamp(tVertLeg * 1.4), write: tVertLeg, glow: 8},
      );
    }

    // Center-to-nearest-line distance X on the left side + comparison guide from tip
    if (tCompareX > 0.008) {
      g.line([xBar, yLine, xBar, cy], P.cyan, 3.0, tCompareX * 0.95, false, true, true, 10);
      drawGlowDot(g, xBar, yLine, 5.5, P.cyan, {a: tCompareX, glow: 8});
      drawGlowDot(g, xBar, cy, 5.5, P.cyan, {a: tCompareX, glow: 8});
      drawVerticalBrace(g, xBar - 16, yLine, cy, {
        dir: 'left',
        depth: 18,
        color: P.cyan,
        st: 2.6,
        a: tCompareX,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{X}`, xBar - 64, (yLine + cy) * 0.5, 38, 'formula', {
        a: tCompareX,
        glow: 10,
      });
      // Subtle horizontal dotted height guide from needle tip leftward toward X-brace
      g.line([xBar + 10, tipY, tipX - 10, tipY], P.gold, 1.5, tCompareX * 0.45, false, false, true);
    }

    // --- TWO SYMMETRIC CANDIDATE INEQUALITIES (strictly left of x=840 & right of x=1080!) ---
    // Center corridor (840..1080, 740..890) remains 100% SPOTLESS #000000 for the 3.0s gold timer!
    if (tCandA > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(A)}}\\;\\; \\textcolor{${P.cyan}}{X} \\le \\textcolor{${P.gold}}{\\frac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\Theta}`,
        470,
        782,
        36,
        'formula',
        {color: P.white, a: clamp(tCandA * 1.4), write: tCandA, glow: 8},
      );
    }
    if (tCandB > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{(B)}}\\;\\; \\textcolor{${P.cyan}}{X} \\ge \\textcolor{${P.gold}}{\\frac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\Theta}`,
        1450,
        782,
        36,
        'formula',
        {color: P.white, a: clamp(tCandB * 1.4), write: tCandB, glow: 8},
      );
    }
  },

  // =========================================================================
  // s16: Resolution & Carving the Quarter-Sine Crossing Region
  // frames=3903, speechFrames=3807, maxAnimFinish<=3792
  // =========================================================================
  s16_buffon_sine_region: (g, b) => {
    const intro = b.intro(0.45);
    const tPierce = onAt(b, 120, 125); // 128:vertical half reach meets or exceeds center distance X
    const tWinLock = onAt(b, 430, 68); // 433:crossing inequality X <= (l/2) sin(theta)
    const tMissCase = onAt(b, 845, 68); // 846:X exceeds (l/2) sin(theta), tip falls short
    const tPhase2 = onAt(b, 1190, 72); // 1194:Now draw this inequality on our sample rectangle
    const tThetaAxis = onAt(b, 1385, 64); // 1398:plotting theta horizontally 0 to pi/2
    const tXAxis = onAt(b, 1590, 64); // 1604:plotting x vertically 0 up to d/2
    const tCurveEq = onAt(b, 1895, 82); // 1898:x = (l/2) sin(theta)
    const tOrigin = onAt(b, 2195, 48); // 2209:Starting at zero when theta is zero
    const tCurve = onAt(b, 2290, 290); // 2321:climbs smoothly along quarter sine arch -> peak at 2580
    const tPeak = onAt(b, 2555, 56); // 2513:peak height l/2 at theta = pi/2
    const tHeadroom = onAt(b, 2995, 72); // 2999:peak height l/2 stays strictly below d/2
    const tShade = onAt(b, 3505, 92); // 3517:shaded zone beneath arch is crossing event
    const tEventDef = onAt(b, 3630, 88); // 3643:crossing event ready next (finishes 3718 <= 3792)

    const [p1Out, p2In] = phaseSwap(tPhase2);

    // ========================================================================
    // PHASE 1 (0 .. 1222): Resolution — Locking (A) X <= (l/2) sin(Theta)
    // ========================================================================
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      g.tex(
        `\\text{Crossing Condition: }\\; \\textcolor{${P.cyan}}{X} \\le \\textcolor{${P.gold}}{\\frac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\Theta}`,
        960,
        84,
        40,
        'formula',
        {color: P.white, a: a1, glow: 10},
      );

      // Left Diagram: Needle piercing the nearest line as center glides closer (X shrinks below reach!)
      // Exact 50/50 needle symmetry around Center (cx, cy): BOTH halves use identical halfLen = 336px!
      const yLine = 275;
      g.line([110, yLine, 945, yLine], P.gloss, 3.0, a1 * 0.94, false, true);
      safeText(g, 'Nearest Line', 210, yLine - 26, 21, 'anchor', {color: P.gloss, a: a1 * 0.85});

      const cx = 505;
      const cy = mix(555, 455, ease(tPierce)); // X shrinks from 280px down to 180px < 221.6px reach!
      const theta = 0.72;
      const halfLen = 336; // vertical reach = 221.6px
      const dx = Math.cos(theta) * halfLen; // 252.6
      const dy = Math.sin(theta) * halfLen; // 221.6
      const tipX = cx + dx; // 757.6
      const tipY = cy - dy;
      const lowX = cx - dx; // 252.4
      const lowY = cy + dy; // <= 776.6 (< 840!)

      g.line([lowX, lowY, cx, cy], P.gloss, 4.0, a1 * 0.58);
      g.dot(lowX, lowY, 3.8, P.gloss, a1 * 0.58);
      g.line([cx, cy, tipX, tipY], P.gold, 5.2, a1, false, true, false, 12);
      drawGlowDot(g, tipX, tipY, 6.0, P.gold, {a: a1, glow: 10});
      g.line([cx - 175, cy, tipX + 25, cy], P.gloss, 1.8, a1 * 0.7, false, false, true);
      g.line([tipX, tipY, tipX, cy], P.gold, 3.0, a1 * 0.9, false, false, true, 8);
      drawGlowDot(g, cx, cy, 7.0, P.white, {a: a1, glow: 10});
      drawAngleArc(g, cx, cy, 66, 0, theta, P.green, {st: 3.0, a: a1, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\Theta}`, cx + 86, cy - 30, 26, 'formula', {a: a1});

      // X vertical brace on left (strictly above y = cy, never colliding with lower half!)
      const xBar16 = cx - 165;
      g.line([xBar16, yLine, xBar16, cy], P.cyan, 2.8, a1 * 0.9, false, false, true);
      drawVerticalBrace(g, xBar16 - 13, yLine, cy, {dir: 'left', depth: 14, color: P.cyan, st: 2.2, a: a1});
      g.tex(`\\textcolor{${P.cyan}}{X}`, xBar16 - 50, (yLine + cy) * 0.5, 30, 'formula', {a: a1});

      // Intersection spark ignites cleanly once tip crosses yLine
      const crossed = ease(clamp((yLine - tipY) / 36));
      if (crossed > 0.01) {
        const sInt = (cy - yLine) / Math.sin(theta);
        const ix = cx + Math.cos(theta) * sInt;
        drawGlowDot(g, ix, yLine, 9.0, P.gold, {a: a1 * crossed, glow: 16, main: true});
        drawRing(g, ix, yLine, 18 * crossed, P.green, {st: 2.6, a: a1 * crossed, glow: 10});
        safeText(g, 'Pierces Line!', ix - 116, yLine - 30, 22, 'anchor', {
          color: P.green,
          a: a1 * crossed,
          weight: 700,
        });
      }

      // Vertical reach label
      g.tex(
        `\\textcolor{${P.gold}}{\\tfrac{\\ell}{2}\\sin\\Theta}`,
        tipX + 78,
        (tipY + cy) * 0.5,
        28,
        'formula',
        {a: a1},
      );

      // Divider
      g.line([985, 175, 985, 810], P.axis, 1.2, a1 * 0.4, false, false, true);

      // Right Resolution Panel
      const rx = 1435;
      if (tWinLock > 0.008) {
        drawCheckMark(g, 1235, 345, 24, P.green, {st: 4.0, a: a1 * tWinLock, glow: 12});
        g.tex(
          `\\textcolor{${P.cyan}}{X} \\le \\textcolor{${P.gold}}{\\frac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\Theta}`,
          rx + 20,
          345,
          46,
          'formula',
          {color: P.white, a: a1 * clamp(tWinLock * 1.4), write: tWinLock, glow: 12},
        );
        safeText(g, 'Needle Crosses Line (Hit)', rx + 20, 424, 24, 'anchor', {
          color: P.green,
          a: a1 * tWinLock,
          weight: 700,
        });
      }

      if (tMissCase > 0.008) {
        g.line([1120, 505, 1760, 505], P.axis, 1.2, a1 * tMissCase * 0.45, false, false, true);
        g.tex(
          `\\textcolor{${P.cyan}}{X} > \\textcolor{${P.gold}}{\\frac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\Theta}`,
          rx + 20,
          595,
          38,
          'formula',
          {color: P.gloss, a: a1 * clamp(tMissCase * 1.4), write: tMissCase},
        );
        safeText(g, 'Tip Falls Short (Miss)', rx + 20, 666, 23, 'anchor', {
          color: P.lightCyan,
          a: a1 * tMissCase * 0.9,
        });
      }
    }

    // ========================================================================
    // PHASE 2 (1230 .. 3903): Carving the Quarter-Sine Arch in (theta, x) Space
    // ========================================================================
    if (p2In > 0.005) {
      const a2 = p2In;

      safeText(g, 'Carving the Crossing Event in Sample Space', 960, 78, 34, 'anchor', {
        color: P.gold,
        a: a2,
        weight: 700,
      });

      // Hero 2D (theta, x) Probability Rectangle Stage
      const ax = createAxes2D({
        x0: 195,
        x1: 1095,
        y0: 760,
        y1: 200,
        xRange: [0, Math.PI * 0.56],
        yRange: [0, 1.16],
      });

      const xPi2 = ax.px(Math.PI * 0.5);
      const yD2 = ax.py(1.0); // d/2 = 1.0
      const halfLRatio = 0.68; // l/2 = 0.68 < 1.0 = d/2 (strict headroom!)
      const yL2 = ax.py(halfLRatio);
      const sineArch = (th: number) => halfLRatio * Math.sin(th);

      // Axes & Rectangle perimeter (ZERO g.rect()!)
      drawAxes2D(g, ax, {
        a: a2 * 0.92,
        xAxisAlpha: clamp(0.25 + 0.75 * tThetaAxis),
        yAxisAlpha: clamp(0.25 + 0.75 * tXAxis),
        yGrow: clamp(0.25 + 0.75 * tXAxis),
        xTicks: [],
        yTicks: [],
        gridAlpha: 0,
      });

      // Subtle translucent rectangle fill & crisp dashed top/right ceiling
      const rectA = a2 * Math.min(tThetaAxis, tXAxis);
      if (rectA > 0.008) {
        drawPatchPoly(g, ax.x0, yD2, xPi2, ax.y0, P.cyan, {fillAlpha: 0.06, a: rectA});
        g.line([ax.x0, yD2, xPi2, yD2], P.cyan, 2.4, rectA * 0.88, false, true, true);
        g.line([xPi2, ax.y0, xPi2, yD2], P.green, 2.4, rectA * 0.88, false, true, true);
      }

      // Crisp algebraic axis labels
      g.tex(`0`, ax.x0 - 22, ax.y0 + 26, 24, 'formula', {color: P.gloss, a: a2});
      if (tThetaAxis > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\tfrac{\\pi}{2}}`, xPi2, ax.y0 + 38, 28, 'formula', {a: a2 * tThetaAxis});
        g.tex(`\\textcolor{${P.green}}{\\theta}`, ax.x1 + 36, ax.y0, 28, 'formula', {a: a2 * tThetaAxis});
      }
      if (tXAxis > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{\\tfrac{d}{2}}`, ax.x0 - 38, yD2, 28, 'formula', {a: a2 * tXAxis});
        g.tex(`\\textcolor{${P.cyan}}{x}`, ax.x0, ax.y1 - 34, 28, 'formula', {a: a2 * tXAxis});
      }

      // Shaded golden crossing event region beneath x = (l/2) sin(theta)
      if (tShade > 0.008) {
        drawShadedArea(g, ax, sineArch, 0, Math.PI * 0.5, P.gold, {
          fill2: P.orange,
          fillAlpha: 0.3,
          a: a2 * tShade,
          steps: 90,
        });
        safeText(g, 'Crossing Event', ax.px(1.06), ax.py(0.28), 26, 'anchor', {
          color: P.white,
          a: a2 * tShade,
          weight: 700,
        });
        safeText(g, 'Miss', ax.px(0.45), ax.py(0.76), 24, 'anchor', {
          color: P.lightCyan,
          a: a2 * tShade * 0.82,
        });
      }

      // Quarter-sine arch x = (l/2) sin(theta) drawn smoothly by glowing golden pen
      if (tOrigin > 0.008) {
        drawGlowDot(g, ax.px(0), ax.py(0), 6.5, P.gold, {a: a2 * tOrigin, glow: 10});
      }
      if (tCurve > 0.008) {
        const uCurve = ease(tCurve);
        drawCurve2D(g, ax, sineArch, {
          color: P.gold,
          st: 4.8,
          a: a2,
          t: uCurve,
          xMin: 0,
          xMax: Math.PI * 0.5,
          glow: 14,
          steps: 100,
        });
        const curTh = mix(0, Math.PI * 0.5, uCurve);
        const curX = sineArch(curTh);
        drawGlowDot(g, ax.px(curTh), ax.py(curX), 8.5, P.gold, {a: a2, glow: 16, main: true});
      }

      // Peak height l/2 milestone at theta = pi/2
      if (tPeak > 0.008) {
        g.line([ax.x0, yL2, xPi2, yL2], P.gold, 1.8, a2 * tPeak * 0.72, false, false, true);
        drawRing(g, xPi2, yL2, 13, P.gold, {st: 2.4, a: a2 * tPeak, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{\\tfrac{\\ell}{2}}`, ax.x0 - 38, yL2, 28, 'formula', {
          a: a2 * tPeak,
          glow: 8,
        });
      }

      // Strict Clearance Brace proving l/2 < d/2 (zero clipping at rectangle ceiling!)
      if (tHeadroom > 0.008) {
        drawVerticalBrace(g, xPi2 + 16, yD2, yL2, {
          dir: 'right',
          depth: 16,
          color: P.green,
          st: 2.6,
          a: a2 * tHeadroom,
          glow: 8,
        });
        safeText(g, 'No Clipping', xPi2 + 106, (yD2 + yL2) * 0.5, 21, 'anchor', {
          color: P.green,
          a: a2 * tHeadroom,
          weight: 700,
        });
      }

      // --- RIGHT EQUATION COLUMN (x = 1230..1855) ---
      g.line([1208, 175, 1208, 820], P.axis, 1.2, a2 * 0.4, false, false, true);
      const rx = 1532;

      if (tCurveEq > 0.008) {
        safeText(g, 'Boundary Curve', rx, 206, 23, 'anchor', {
          color: P.gold,
          a: a2 * tCurveEq,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.cyan}}{x} = \\textcolor{${P.gold}}{\\frac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\theta}`,
          rx,
          274,
          42,
          'formula',
          {color: P.white, a: a2 * clamp(tCurveEq * 1.4), write: tCurveEq, glow: 10},
        );
      }

      if (tHeadroom > 0.008) {
        g.tex(
          `\\ell < d \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{\\frac{\\ell}{2}} < \\textcolor{${P.cyan}}{\\frac{d}{2}}`,
          rx,
          432,
          34,
          'formula',
          {color: P.white, a: a2 * clamp(tHeadroom * 1.4), write: tHeadroom, glow: 8},
        );
        safeText(g, 'Tucked Cleanly Inside', rx, 496, 22, 'anchor', {
          color: P.green,
          a: a2 * tHeadroom,
          weight: 700,
        });
      }

      if (tEventDef > 0.008) {
        safeText(g, 'Crossing Region', rx, 616, 23, 'anchor', {
          color: P.gold,
          a: a2 * tEventDef,
          weight: 700,
        });
        g.tex(
          `S = \\left\\{(\\theta, x) : \\textcolor{${P.cyan}}{x} \\le \\textcolor{${P.gold}}{\\tfrac{\\ell}{2}}\\sin\\textcolor{${P.green}}{\\theta}\\right\\}`,
          rx,
          692,
          30,
          'formula',
          {color: P.white, a: a2 * clamp(tEventDef * 1.4), write: tEventDef, glow: 10},
        );
        safeText(g, 'Ready for Integration', rx, 772, 22, 'anchor', {
          color: P.lightCyan,
          a: a2 * tEventDef,
        });
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
