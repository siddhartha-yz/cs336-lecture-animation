import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSignalWave,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Cam3D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Mathematical Helpers (True 3B1B v4 · ZERO g.rect())
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);
const BIT_SIGMA = 0.52;
// Exact voltage y* > 0.5 where f_{Y|X}(y*|1) / f_{Y|X}(y*|0) = 3.000000:
// exp((2y* - 1) / (2 * sigma^2)) = 3  ==>  y* = 0.5 + sigma^2 * ln(3)
const BIT_Y_STAR = 0.5 + BIT_SIGMA * BIT_SIGMA * Math.log(3);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

function bitPdf0(y: number): number {
  return normalPdf(y, 0, BIT_SIGMA);
}

function bitPdf1(y: number): number {
  return normalPdf(y, 1, BIT_SIGMA);
}

function bitMixturePdf(y: number): number {
  return 0.5 * bitPdf0(y) + 0.5 * bitPdf1(y);
}

function bitPosterior1(y: number): number {
  const f0 = bitPdf0(y);
  const f1 = bitPdf1(y);
  return f1 / Math.max(1e-12, f0 + f1);
}

/** Exact Gamma(shape, rate) density for integer shape k >= 1 on x > 0. */
function gammaPdf(x: number, k: number, rate: number): number {
  if (x <= 0) return 0;
  let fact = 1;
  for (let i = 2; i < k; i++) fact *= i;
  return (Math.pow(rate, k) / fact) * Math.pow(x, k - 1) * Math.exp(-rate * x);
}

/** Exact Poisson(lambda) PMF at integer y >= 0. */
function poissonPmf(y: number, lambda: number): number {
  let fact = 1;
  for (let i = 2; i <= y; i++) fact *= i;
  return (Math.pow(lambda, y) * Math.exp(-lambda)) / fact;
}

/** Crisp vertical 3B1B vector curly brace spanning y0..y1 at horizontal baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  {
    dir = 'right' as 'left' | 'right',
    depth = 16,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const top = Math.min(y0, y1);
  const bot = Math.max(y0, y1);
  const span = bot - top;
  if (a <= 0.01 || span < 14) return;
  const s = dir === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.14);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  g.bezier([x, top], [xMid, top], [xMid, top + r * 0.4], [xMid, top + r], color, {st, a, glow});
  if (ym - r > top + r + 1) {
    g.line([xMid, top + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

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

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on a 2D Axes2D. */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.26,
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

/** Crisp vector checkmark inside a glowing ring (zero font-glyph issues). */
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

/** Closed ellipse points for optical apertures, halos, and rings. */
function ellipsePts(cx: number, cy: number, rx: number, ry: number, segs = 48): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Hand-inked archival fountain-pen arc for 300gsm cotton-paper sketches (uses INK.* only). */
function drawInkArc(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  {a = 1, st = 1.6, segs = 14, seed = 1}: {a?: number; st?: number; segs?: number; seed?: number} = {},
): void {
  if (a <= 0.008) return;
  for (let i = 0; i < segs; i++) {
    const th0 = mix(a0, a1, i / segs);
    const th1 = mix(a0, a1, (i + 1) / segs);
    g.inkLine(
      [cx + Math.cos(th0) * r, cy + Math.sin(th0) * r, cx + Math.cos(th1) * r, cy + Math.sin(th1) * r],
      color,
      {st, a, wobble: 0.22, wetTip: false, seed: seed + i * 7},
    );
  }
}

/** Upright translucent 3D density sheet standing at fixed world X = xWorld along y in [yMin, yMax]. */
function draw3DDensitySheet(
  g: Stage,
  cam: Cam3D,
  xWorld: number,
  yMin: number,
  yMax: number,
  zFn: (y: number) => number,
  color: string,
  {
    fill2,
    fillAlpha = 0.24,
    a = 1,
    steps = 56,
    ribCount = 7,
    st = 3.6,
    glow = 10,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    ribCount?: number;
    st?: number;
    glow?: number;
  } = {},
): void {
  if (a <= 0.008) return;
  const polyPts: Point[] = [];
  const top3D: Vec3[] = [];
  const p0 = cam.project([xWorld, yMin, 0]);
  if (p0.visible) polyPts.push([p0.x, Math.min(860, p0.y)]);
  for (let i = 0; i <= steps; i++) {
    const yv = mix(yMin, yMax, i / steps);
    const zv = Math.max(0, zFn(yv));
    top3D.push([xWorld, yv, zv]);
    const pr = cam.project([xWorld, yv, zv]);
    if (pr.visible) polyPts.push([pr.x, Math.min(860, pr.y)]);
  }
  const p1 = cam.project([xWorld, yMax, 0]);
  if (p1.visible) polyPts.push([p1.x, Math.min(860, p1.y)]);

  if (polyPts.length >= 3) {
    g.poly(polyPts, {fill: color, fill2, fillAlpha, a, st: 0, main: true});
  }
  // Base track on floor z=0
  drawCurve3D(
    g,
    cam,
    [
      [xWorld, yMin, 0],
      [xWorld, yMax, 0],
    ],
    color,
    {st: 2.0, a: a * 0.72},
  );
  // Subtle vertical ribs for architectural depth
  for (let r = 1; r <= ribCount; r++) {
    const yv = mix(yMin + 0.35, yMax - 0.35, r / (ribCount + 1));
    const zv = Math.max(0, zFn(yv));
    if (zv > 0.04) {
      drawCurve3D(
        g,
        cam,
        [
          [xWorld, yv, 0],
          [xWorld, yv, zv],
        ],
        color,
        {st: 1.1, a: a * 0.28},
      );
    }
  }
  // Glowing top ridge curve
  drawCurve3D(g, cam, top3D, color, {st, a, glow, main: true});
}

/** Glowing 3D delta-strip slice standing inside a sheet at fixed xWorld over [yA, yB]. */
function draw3DSheetStrip(
  g: Stage,
  cam: Cam3D,
  xWorld: number,
  yA: number,
  yB: number,
  zFn: (y: number) => number,
  color: string,
  {fillAlpha = 0.56, a = 1, glow = 12}: {fillAlpha?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || yB <= yA) return;
  const pts: Point[] = [];
  const p0 = cam.project([xWorld, yA, 0]);
  if (p0.visible) pts.push([p0.x, Math.min(860, p0.y)]);
  const steps = 10;
  const top3D: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const yv = mix(yA, yB, i / steps);
    const zv = Math.max(0, zFn(yv));
    top3D.push([xWorld, yv, zv]);
    const pr = cam.project([xWorld, yv, zv]);
    if (pr.visible) pts.push([pr.x, Math.min(860, pr.y)]);
  }
  const p1 = cam.project([xWorld, yB, 0]);
  if (p1.visible) pts.push([p1.x, Math.min(860, p1.y)]);
  if (pts.length >= 3) {
    g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.6, a, glow, main: true});
  }
  drawCurve3D(g, cam, top3D, P.white, {st: 3.2, a: a * 0.92, glow});
}

// ---------------------------------------------------------------------------
// Act 2 Scenes (s09..s16) — Mixed Bayes, Question Hold #1, Cotton-Paper Plate #1
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s09: Case Three: Transmitting a Noisy Bit (frames=3340, maxAnimFinish<=3286)
  // =========================================================================
  s09_noisy_bit_channel: (g, b) => {
    const intro = b.intro(0.5);
    const tUnivDisc = onAt(b, 188, 54); // "both discrete" (188..221)
    const tUnivCont = onAt(b, 244, 54); // "both continuous" (244..288)
    const tCrossBorder = onAt(b, 412, 84); // "cross that border pairing one discrete with one continuous" (412..623)
    const tPhaseChannel = onAt(b, 690, 72); // "That brings us to Case Three..." (664..983)
    const tHeaderX = onAt(b, 774, 54); // "hidden X is discrete" (774..850)
    const tHeaderY = onAt(b, 888, 54); // "while measurement Y is continuous" (888..983)
    const tTitle = onAt(b, 1109, 60); // "canonical problem from every digital communication textbook" (1109..1288)
    const tXSet = onAt(b, 1442, 54); // "binary bit X equal to either zero or one" (1442..1596)
    const tBit0 = onAt(b, 1525, 48); // "zero" (1540)
    const tBit1 = onAt(b, 1565, 48); // "or one" (1580)
    const tPriorEq = onAt(b, 1718, 66); // "prior PMF p_X assigns weights... one half each" (1718..1920)
    const tHalfTick = onAt(b, 1865, 48); // "one half each" (1876..1920)
    const tNoise = onAt(b, 1974, 84); // "Gaussian channel noise W corrupts the signal" (1974..2124)
    const tYeqXW = onAt(b, 2206, 66); // "continuous voltage Y equals X plus W" (2206..2329)
    const tRightAxis = onAt(b, 2456, 60); // "two separate continuous density curves for Y" (2456..2603)
    const tBell0 = onAt(b, 2731, 90); // "When bit zero is sent Y follows a bell f_{Y|X}(y|0) around zero" (2731..3013)
    const tBell1 = onAt(b, 3125, 90); // "When bit one is sent Y follows a shifted bell centered at one" (3125..3289, settles 3215 <= 3286)

    const [p1Out, p2In] = phaseSwap(tPhaseChannel);

    // ---- PHASE 1 (f = 0 .. 725): Two Pure Universes -> Crossing the Border ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      safeText(g, 'Crossing Between Discrete & Continuous Worlds', 960, 82, 34, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      // Center soft vertical border separating the two worlds
      g.line([960, 175, 960, 775], P.axis, 1.8, a1 * 0.65, false, false, true);

      // Left Universe: Pure Discrete stems
      const axL = createAxes2D({
        x0: 175,
        x1: 815,
        y0: 660,
        y1: 270,
        xRange: [-0.5, 4.5],
        yRange: [0, 0.42],
      });
      const aD = a1 * clamp(0.32 + 0.68 * tUnivDisc);
      drawAxes2D(g, axL, {a: aD * 0.85, xTicks: [0, 1, 2, 3, 4], yTicks: [], gridAlpha: 0.08});
      const masses = [0.1, 0.24, 0.34, 0.22, 0.1];
      masses.forEach((m, k) => {
        const rise = ease(clamp(tUnivDisc * 1.4 - k * 0.08));
        const sx = axL.px(k);
        const sy = axL.py(m * rise);
        g.line([sx, axL.y0, sx, sy], P.cyan, 4.2, a1 * rise, false, true, false, 10);
        drawGlowDot(g, sx, sy, 8, P.cyan, {a: a1 * rise, glow: 12});
      });
      if (tUnivDisc > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{p_X,\\; p_Y}`, 495, 224, 34, 'formula', {
          a: a1 * clamp(tUnivDisc * 1.4),
          write: tUnivDisc,
          glow: 8,
        });
        safeText(g, 'Both Discrete', 495, 742, 26, 'anchor', {color: P.cyan, a: a1 * tUnivDisc, weight: 700});
      }

      // Right Universe: Pure Continuous density wave
      const axR = createAxes2D({
        x0: 1105,
        x1: 1745,
        y0: 660,
        y1: 270,
        xRange: [-2.4, 2.4],
        yRange: [0, 0.46],
      });
      const aC = a1 * clamp(0.32 + 0.68 * tUnivCont);
      drawAxes2D(g, axR, {a: aC * 0.85, xTicks: [], yTicks: [], gridAlpha: 0.08});
      if (tUnivCont > 0.008) {
        const contFn = (u: number) => 0.58 * normalPdf(u, -0.55, 0.65) + 0.42 * normalPdf(u, 0.82, 0.72);
        drawShadedArea(g, axR, contFn, -2.3, 2.3, P.gold, {fill2: P.purple, fillAlpha: 0.22, a: a1 * tUnivCont});
        drawCurve2D(g, axR, contFn, {color: P.gold, st: 4.0, a: a1 * tUnivCont, t: tUnivCont, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{f_X,\\; f_Y}`, 1425, 224, 34, 'formula', {
          a: a1 * clamp(tUnivCont * 1.4),
          write: tUnivCont,
          glow: 8,
        });
        safeText(g, 'Both Continuous', 1425, 742, 26, 'anchor', {color: P.gold, a: a1 * tUnivCont, weight: 700});
      }

      // Luminous golden crossing bridge linking discrete X to continuous Y
      if (tCrossBorder > 0.008) {
        drawCalloutArc(g, [640, 388], [1280, 388], {
          bend: -0.24,
          color: P.green,
          st: 3.6,
          a: a1 * tCrossBorder,
          t: tCrossBorder,
          arrow: true,
          glow: 12,
        });
        safeText(g, 'Hybrid System', 960, 236, 26, 'anchor', {
          color: P.green,
          a: a1 * tCrossBorder,
          weight: 700,
        });
      }
    }

    // ---- PHASE 2 (f = 730 .. 3340): Digital-to-Analog Noisy Bit Channel ----
    if (p2In > 0.004) {
      const a2 = p2In;

      // Top floating title
      const titleA = a2 * clamp(0.45 + 0.55 * tTitle);
      safeText(g, 'Case Three  ·  Digital Communication Channel', 960, 74, 34, 'anchor', {
        color: P.gold,
        a: titleA,
        weight: 700,
      });

      // ---- LEFT STAGE (x = 105..455): Discrete Binary Transmitter X in {0, 1} ----
      const axBit = createAxes2D({
        x0: 135,
        x1: 435,
        y0: 668,
        y1: 318,
        xRange: [-0.65, 1.65],
        yRange: [0, 0.72],
      });
      if (tHeaderX > 0.005) {
        const aX = a2 * tHeaderX;
        safeText(g, 'Discrete Bit X', 285, 162, 25, 'anchor', {color: P.cyan, a: aX, weight: 700});
        drawAxes2D(g, axBit, {a: aX * 0.88, xTicks: [], yTicks: [], gridAlpha: 0});
        g.tex(`\\textcolor{${P.cyan}}{x}`, axBit.x1 + 28, axBit.y0, 24, 'formula', {a: aX * 0.9});
      }

      if (tXSet > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{X} \\in \\{\\textcolor{${P.cyan}}{0},\\; \\textcolor{${P.gold}}{1}\\}`, 285, 224, 32, 'formula', {
          a: a2 * clamp(tXSet * 1.4),
          write: tXSet,
          glow: 8,
        });
      }

      // Dashed horizontal 1/2 reference line & tick
      if (tHalfTick > 0.005) {
        const yHalf = axBit.py(0.5);
        g.line([axBit.x0, yHalf, axBit.px(1.2), yHalf], P.gloss, 1.6, a2 * tHalfTick * 0.65, false, false, true);
        g.tex(`\\tfrac{1}{2}`, axBit.x0 - 30, yHalf, 24, 'formula', {color: P.gloss, a: a2 * tHalfTick});
      }

      // Stem X = 0 (cyan)
      const x0Px = axBit.px(0);
      const x1Px = axBit.px(1);
      const yStemTop = axBit.py(0.5);
      if (tBit0 > 0.005) {
        const curY0 = mix(axBit.y0, yStemTop, ease(tBit0));
        g.line([x0Px, axBit.y0, x0Px, curY0], P.cyan, 5.2, a2 * tBit0, false, true, false, 12);
        drawGlowDot(g, x0Px, curY0, 9.5, P.cyan, {a: a2 * tBit0, glow: 14, main: true});
        g.tex(`\\textcolor{${P.cyan}}{0}`, x0Px, axBit.y0 + 34, 28, 'formula', {a: a2 * tBit0, glow: 6});
      }
      // Stem X = 1 (gold)
      if (tBit1 > 0.005) {
        const curY1 = mix(axBit.y0, yStemTop, ease(tBit1));
        g.line([x1Px, axBit.y0, x1Px, curY1], P.gold, 5.2, a2 * tBit1, false, true, false, 12);
        drawGlowDot(g, x1Px, curY1, 9.5, P.gold, {a: a2 * tBit1, glow: 14, main: true});
        g.tex(`\\textcolor{${P.gold}}{1}`, x1Px, axBit.y0 + 34, 28, 'formula', {a: a2 * tBit1, glow: 6});
      }

      // Prior PMF formula cleanly below left axis
      if (tPriorEq > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{p_X(0)} = \\textcolor{${P.gold}}{p_X(1)} = \\tfrac{1}{2}`,
          285,
          778,
          30,
          'formula',
          {color: P.white, a: a2 * clamp(tPriorEq * 1.4), write: tPriorEq, glow: 8},
        );
      }

      // ---- CENTER STAGE (x = 505..885): Living Gaussian Noise Channel Aperture (ZERO boxes!) ----
      if (tNoise > 0.005) {
        const aN = a2 * tNoise;
        const cxN = 695;
        const cyN = 490;
        const auraPts = ellipsePts(cxN, cyN, 152, 118, 48);
        g.poly(auraPts, {fill: P.purple, fill2: P.coral, fillAlpha: 0.1, a: aN, st: 0, main: false});
        g.path(auraPts, P.purple, 2.0, aN * 0.65, false, true, 10);

        // Two shimmering noise waveforms (phase tied strictly to finite tNoise + tBell1 so scene settles cleanly!)
        const wavePhase = ease(tNoise) * 3.4 + ease(tBell0) * 1.8 + ease(tBell1) * 1.8;
        drawSignalWave(g, cxN - 122, cxN + 122, cyN - 26, {
          amp: 16,
          cycles: 4,
          phase: wavePhase,
          noiseAmp: 11,
          color: P.coral,
          st: 2.0,
          a: aN * 0.72,
          glow: 8,
        });
        drawSignalWave(g, cxN - 122, cxN + 122, cyN + 26, {
          amp: 16,
          cycles: 4.5,
          phase: -wavePhase * 0.9 + 1.2,
          noiseAmp: 11,
          color: P.purple,
          st: 2.0,
          a: aN * 0.72,
          glow: 8,
        });

        // Curved signal streamlines flowing into the noise aperture from stems 0 and 1
        drawCalloutArc(g, [x0Px + 14, yStemTop + 18], [cxN - 150, cyN + 46], {
          bend: 0.2,
          color: P.cyan,
          st: 2.6,
          a: aN * 0.85,
          t: tNoise,
          arrow: true,
          glow: 8,
        });
        drawCalloutArc(g, [x1Px + 14, yStemTop - 8], [cxN - 150, cyN - 44], {
          bend: -0.2,
          color: P.gold,
          st: 2.6,
          a: aN * 0.85,
          t: tNoise,
          arrow: true,
          glow: 8,
        });

        safeText(g, 'Gaussian Noise', cxN, 650, 22, 'anchor', {color: P.purple, a: aN, weight: 700});
        g.tex(`\\textcolor{${P.purple}}{W} \\sim \\mathcal{N}(0, \\sigma^2)`, cxN, 704, 26, 'formula', {
          color: P.gloss,
          a: aN,
        });
      }

      if (tYeqXW > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{Y} = \\textcolor{${P.cyan}}{X} + \\textcolor{${P.purple}}{W}`,
          695,
          224,
          36,
          'formula',
          {color: P.white, a: a2 * clamp(tYeqXW * 1.4), write: tYeqXW, glow: 10},
        );
      }

      // ---- RIGHT STAGE (x = 965..1825): Continuous Voltage Y & Two Overlapping Gaussian Bells ----
      const axY = createAxes2D({
        x0: 970,
        x1: 1815,
        y0: 668,
        y1: 280,
        xRange: [-1.55, 2.55],
        yRange: [0, 0.9],
      });
      if (tHeaderY > 0.005) {
        const aY = a2 * tHeaderY;
        safeText(g, 'Continuous Voltage Y', 1392, 162, 25, 'anchor', {color: P.gold, a: aY, weight: 700});
        const axisA = aY * clamp(0.45 + 0.55 * tRightAxis);
        // Horizontal real-line voltage axis
        g.line([axY.x0, axY.y0, axY.x1 + 18, axY.y0], P.gloss, 2.6, axisA, true, true);
        g.tex(`\\textcolor{${P.gold}}{y}`, axY.x1 + 34, axY.y0, 26, 'formula', {a: axisA});

        // Clean ticks at 0 and 1
        const px0 = axY.px(0);
        const px1 = axY.px(1);
        g.line([px0, axY.y0 - 6, px0, axY.y0 + 7], P.cyan, 2.2, axisA);
        g.tex(`\\textcolor{${P.cyan}}{0}`, px0, axY.y0 + 34, 26, 'formula', {a: axisA});
        g.line([px1, axY.y0 - 6, px1, axY.y0 + 7], P.gold, 2.2, axisA);
        g.tex(`\\textcolor{${P.gold}}{1}`, px1, axY.y0 + 34, 26, 'formula', {a: axisA});
      }

      // Bell 0: f_{Y|X}(y | 0) centered cleanly at y = 0 (cyan)
      if (tBell0 > 0.005) {
        const aB0 = a2 * tBell0;
        drawCalloutArc(g, [845, 535], [axY.px(-0.55), axY.py(bitPdf0(-0.55)) + 16], {
          bend: 0.16,
          color: P.cyan,
          st: 2.4,
          a: aB0 * 0.8,
          t: tBell0,
          arrow: true,
          glow: 8,
        });
        drawShadedArea(g, axY, bitPdf0, -1.5, 1.55, P.cyan, {fillAlpha: 0.22, a: aB0, steps: 72});
        drawCurve2D(g, axY, bitPdf0, {
          color: P.cyan,
          st: 4.2,
          a: aB0,
          t: tBell0,
          xMin: -1.5,
          xMax: 1.55,
          glow: 12,
        });
        const px0 = axY.px(0);
        g.line([px0, axY.y0, px0, axY.py(bitPdf0(0))], P.cyan, 1.6, aB0 * 0.6, false, false, true);
        g.tex(`\\textcolor{${P.cyan}}{f_{Y|X}(y \\mid 0)}`, 1140, 246, 30, 'formula', {
          a: a2 * clamp(tBell0 * 1.4),
          write: tBell0,
          glow: 8,
        });
      }

      // Bell 1: f_{Y|X}(y | 1) centered cleanly at y = 1 (gold)
      if (tBell1 > 0.005) {
        const aB1 = a2 * tBell1;
        drawCalloutArc(g, [845, 445], [axY.px(0.82), axY.py(bitPdf1(0.82)) - 14], {
          bend: -0.24,
          color: P.gold,
          st: 2.4,
          a: aB1 * 0.8,
          t: tBell1,
          arrow: true,
          glow: 8,
        });
        drawShadedArea(g, axY, bitPdf1, -0.55, 2.5, P.gold, {fillAlpha: 0.22, a: aB1, steps: 72});
        drawCurve2D(g, axY, bitPdf1, {
          color: P.gold,
          st: 4.2,
          a: aB1,
          t: tBell1,
          xMin: -0.55,
          xMax: 2.5,
          glow: 12,
        });
        const px1 = axY.px(1);
        g.line([px1, axY.y0, px1, axY.py(bitPdf1(1))], P.gold, 1.6, aB1 * 0.6, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{f_{Y|X}(y \\mid 1)}`, 1630, 246, 30, 'formula', {
          a: a2 * clamp(tBell1 * 1.4),
          write: tBell1,
          glow: 8,
        });
      }
    }
  },

  // =========================================================================
  // s10: Deriving the Mixed Multiplication Law (frames=4202, maxAnimFinish<=4148)
  // cinema3d Stage #3 — 3D Twin-Sheet Mixed Density + Delta-Strip Cancellation
  // =========================================================================
  s10_mixed_delta_derivation: (g, b) => {
    const intro = b.intro(0.5);
    const tPointFail = onAt(b, 427, 54); // "cannot write P(Y = y) because single points carry probability zero" (427..781)
    const tSwapEvent = onAt(b, 855, 60); // "Instead Tsitsiklis pairs exact discrete event X = x..." (836..1264)
    const tDeltaBand = onAt(b, 1144, 78); // "tiny delta band for Y" (1144..1264)
    const tJointEventEq = onAt(b, 1339, 72); // "joint event that X equals x and Y lands inside y to y + delta" (1339..1686)
    const tStripHighlight = onAt(b, 1482, 78); // "Y lands inside y to y + delta" (1482..1686)
    const tWay1 = onAt(b, 2090, 78); // "Way One multiplies p_X(x) by conditional strip area f_{Y|X} delta" (2090..2497)
    const tWay2 = onAt(b, 2549, 78); // "Way Two multiplies marginal strip f_Y(y) delta by posterior p_{X|Y}" (2549..3005)
    const tEquate = onAt(b, 3061, 72); // "Both sides approximate the exact same event probability" (3061..3380)
    const tShrinkDelta = onAt(b, 3271, 84); // "as delta becomes vanishingly small" (3271..3380)
    const tCancel = onAt(b, 3446, 66); // "Cancel the common positive factor delta cleanly from left and right" (3446..3624)
    const tFinalLaw = onAt(b, 3725, 84); // "Out emerges our mixed law p_X f_{Y|X} = f_Y p_{X|Y}" (3725..4154, settles 3809 <= 4148)

    const [failOut, eventIn] = phaseSwap(tSwapEvent);

    // Top Floating Header
    safeText(g, 'Mixed Multiplication  ·  Thin-Strip Proof', 960, 70, 32, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE (x = 55..940): cinema3d Stage #3 — 3D Twin-Sheet Mixed Density ----
    const camYaw = mix(-0.74, -0.60, ease(tDeltaBand));
    const cam = makeCam3D({
      yaw: camYaw,
      pitch: 0.43,
      dist: 7.4,
      cx: 485,
      cy: 530,
      scale: 820,
      target: [0, 0.5, 0.46],
    });

    // Translucent 3D floor grid over discrete x in {-0.85, +0.85} and continuous y in [-1.5, 2.5]
    drawGrid3D(g, cam, {
      xRange: [-1.45, 1.45],
      yRange: [-1.5, 2.5],
      z: 0,
      stepX: 0.725,
      stepY: 0.5,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.24,
      borderAlpha: intro * 0.56,
      st: 1.0,
    });
    drawAxes3D(g, cam, {
      xRange: [-1.45, 1.45],
      yRange: [-1.5, 2.5],
      zRange: [0, 1.45],
      origin: [-1.45, 2.5, 0],
      ticks: 4,
      color: P.gloss,
      a: intro * 0.86,
      st: 2.0,
    });

    // 3D axis tips (all floating in spotless black space cleanly clear of the twin sheets!)
    const pXTip = cam.project([1.68, -1.5, 0]);
    const pYTip = cam.project([-1.45, -1.82, 0]);
    const pZTip = cam.project([-1.45, 2.5, 1.66]);
    g.tex(`\\textcolor{${P.cyan}}{x \\in \\{0,1\\}}`, pXTip.x + 56, pXTip.y + 18, 22, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{y}`, pYTip.x - 18, pYTip.y + 14, 24, 'formula', {a: intro * 0.92});
    g.tex(`p_X f_{Y|X}`, pZTip.x - 12, pZTip.y - 16, 22, 'formula', {color: P.gloss, a: intro * 0.9});

    // Discrete level markers along floor
    const pBit0Floor = cam.project([-0.85, -1.78, 0]);
    const pBit1Floor = cam.project([0.85, -1.78, 0]);
    g.tex(`\\textcolor{${P.cyan}}{0}`, pBit0Floor.x, pBit0Floor.y, 22, 'formula', {a: intro * 0.9});
    g.tex(`\\textcolor{${P.gold}}{1}`, pBit1Floor.x, pBit1Floor.y, 22, 'formula', {a: intro * 0.9});

    // Sheet height functions (weighted by prior 1/2, visually scaled for majestic 3D silhouette)
    const sheetScale = 1.58;
    const zSheet0 = (yv: number) => sheetScale * bitPdf0(yv);
    const zSheet1 = (yv: number) => sheetScale * bitPdf1(yv);

    // Strip interval [yA, yB] narrows gently when delta -> 0
    const yCenter = 0.78;
    const deltaW = mix(0.32, 0.16, ease(tShrinkDelta));
    const yA = yCenter - deltaW * 0.5;
    const yB = yCenter + deltaW * 0.5;

    // Brief zero-width point needle (when P(Y = y) = 0 is shown)
    const failA = tPointFail * failOut;
    if (failA > 0.008) {
      drawCurve3D(
        g,
        cam,
        [
          [-1.45, yCenter, 0],
          [1.45, yCenter, 0],
        ],
        P.coral,
        {st: 2.8, a: failA, glow: 10},
      );
      drawCurve3D(
        g,
        cam,
        [
          [0.85, yCenter, 0],
          [0.85, yCenter, zSheet1(yCenter)],
        ],
        P.coral,
        {st: 3.4, a: failA, glow: 12},
      );
    }

    // Glowing floor band [y, y + delta] cutting across both sheets
    if (tDeltaBand > 0.008) {
      const f00 = cam.project([-1.45, yA, 0.005]);
      const f10 = cam.project([1.45, yA, 0.005]);
      const f11 = cam.project([1.45, yB, 0.005]);
      const f01 = cam.project([-1.45, yB, 0.005]);
      g.poly(
        [
          [f00.x, Math.min(860, f00.y)],
          [f10.x, Math.min(860, f10.y)],
          [f11.x, Math.min(860, f11.y)],
          [f01.x, Math.min(860, f01.y)],
        ],
        {fill: P.gold, fillAlpha: 0.24, line: P.gold, st: 1.8, a: tDeltaBand, glow: 8, main: false},
      );
      const pDelLbl = cam.project([-1.74, yCenter, 0]);
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, pDelLbl.x, pDelLbl.y, 24, 'formula', {
        a: tDeltaBand,
        glow: 8,
      });
    }

    // Painter-sorted BACK sheet first: x = 1 (xWorld = +0.85, gold)
    draw3DDensitySheet(g, cam, 0.85, -0.6, 2.45, zSheet1, P.gold, {
      fill2: P.orange,
      fillAlpha: 0.22,
      a: intro * 0.94,
    });
    if (tStripHighlight > 0.008) {
      draw3DSheetStrip(g, cam, 0.85, yA, yB, zSheet1, P.green, {
        fillAlpha: mix(0.46, 0.64, ease(tWay1)),
        a: tStripHighlight,
        glow: 12,
      });
    }

    // Painter-sorted FRONT sheet second: x = 0 (xWorld = -0.85, cyan)
    draw3DDensitySheet(g, cam, -0.85, -1.45, 1.6, zSheet0, P.cyan, {
      fill2: P.blue,
      fillAlpha: 0.22,
      a: intro * 0.94,
    });
    // On Way 2, ALSO illuminate sheet x = 0's strip to reveal the marginal total f_Y(y)*delta across both sheets!
    if (tWay2 > 0.008) {
      draw3DSheetStrip(g, cam, -0.85, yA, yB, zSheet0, P.gold, {
        fillAlpha: 0.5,
        a: tWay2,
        glow: 10,
      });
    }

    // ---- RIGHT STAGE (x = 975..1855): Step-by-Step Two-Way Multiplication Proof ----
    g.line([968, 145, 968, 835], P.axis, 1.3, intro * 0.42, false, false, true);
    const rx = 1418;

    // Upper-Right Slot (y = 188): Zero-point failure -> swaps cleanly into Joint Thin-Strip Event
    if (failA > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{P(Y = y) = 0}`, rx - 24, 198, 38, 'formula', {
        a: failA,
        glow: 10,
      });
      drawCross(g, rx + 188, 198, 18, P.coral, {st: 3.4, a: failA, glow: 10});
      safeText(g, 'Single Continuous Point Carries Zero Mass', rx, 260, 22, 'anchor', {
        color: P.coral,
        a: failA * 0.92,
      });
    }

    if (eventIn > 0.008 && tJointEventEq > 0.005) {
      safeText(g, 'Nonzero Hybrid Event', rx, 142, 21, 'gloss', {
        color: P.gloss,
        a: eventIn * tJointEventEq,
        weight: 700,
      });
      g.tex(
        `P\\bigl(\\textcolor{${P.cyan}}{X = x},\\; \\textcolor{${P.gold}}{y \\le Y \\le y + \\delta}\\bigr)`,
        rx,
        196,
        34,
        'formula',
        {color: P.white, a: eventIn * clamp(tJointEventEq * 1.4), write: tJointEventEq, glow: 8},
      );
    }

    // Way 1 (y = 282..342)
    if (tWay1 > 0.005) {
      safeText(g, 'Way 1  ·  Condition on Discrete X', rx, 276, 21, 'gloss', {
        color: P.cyan,
        a: tWay1,
        weight: 700,
      });
      g.tex(
        `\\approx\\; \\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}\\,\\textcolor{${P.gold}}{\\delta}`,
        rx,
        332,
        34,
        'formula',
        {color: P.white, a: clamp(tWay1 * 1.4), write: tWay1, glow: 8},
      );
    }

    // Way 2 (y = 414..472)
    if (tWay2 > 0.005) {
      safeText(g, 'Way 2  ·  Condition on Continuous Y', rx, 408, 21, 'gloss', {
        color: P.gold,
        a: tWay2,
        weight: 700,
      });
      g.tex(
        `\\approx\\; \\textcolor{${P.gold}}{f_Y(y)\\,\\delta}\\,\\textcolor{${P.purple}}{p_{X|Y}(x \\mid y)}`,
        rx,
        464,
        34,
        'formula',
        {color: P.white, a: clamp(tWay2 * 1.4), write: tWay2, glow: 8},
      );
    }

    // Equating Both Sides & Animated Coral Cancellation Slashes on BOTH delta glyphs (y = 594)
    if (tEquate > 0.005) {
      g.line([1045, 530, 1795, 530], P.axis, 1.3, tEquate * 0.55, false, false, true);
      g.tex(
        `\\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)}\\,\\textcolor{${P.gold}}{\\delta} \\;=\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.gold}}{\\delta}\\,\\textcolor{${P.purple}}{p_{X|Y}(x \\mid y)}`,
        rx,
        594,
        30,
        'formula',
        {color: P.white, a: clamp(tEquate * 1.4), write: tEquate, glow: 8},
      );
      if (tCancel > 0.005) {
        const cU = ease(tCancel);
        // Exact glyph centers of both \delta symbols measured via compileTex at (1418, 594, size=30):
        const d1x = 1386.4;
        const d2x = 1532.8;
        const dy = 589.4;
        g.line([d1x - 12, dy + 17, mix(d1x - 12, d1x + 12, cU), mix(dy + 17, dy - 17, cU)], P.coral, 3.6, cU, false, true, false, 10);
        g.line([d2x - 12, dy + 17, mix(d2x - 12, d2x + 12, cU), mix(dy + 17, dy - 17, cU)], P.coral, 3.6, cU, false, true, false, 10);
      }
    }

    // Hero Final Mixed Multiplication Law (y = 758, settles 3809 <= 4148)
    if (tFinalLaw > 0.005) {
      g.line([1045, 678, 1795, 678], P.gold, 1.8, tFinalLaw * 0.72, false, false, false, 8);
      safeText(g, 'Mixed Multiplication Law', rx, 706, 22, 'anchor', {
        color: P.gold,
        a: tFinalLaw,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.green}}{f_{Y|X}(y \\mid x)} \\;=\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.purple}}{p_{X|Y}(x \\mid y)}`,
        rx,
        772,
        34,
        'formula',
        {color: P.white, a: clamp(tFinalLaw * 1.4), write: tFinalLaw, glow: 12},
      );
    }
  },

  // =========================================================================
  // s11: Mastering Mixed p and f Notation (frames=3636, maxAnimFinish<=3582)
  // =========================================================================
  s11_mixed_notation_logic: (g, b) => {
    const intro = b.intro(0.5);
    const tGoldenRule = onAt(b, 413, 60); // "Tsitsiklis hands us one golden rule" (413..620)
    const tCheckBefore = onAt(b, 857, 66); // "Check the variable standing before the conditioning bar" (857..1154)
    const tDiscRule = onAt(b, 1206, 72); // "Discrete X always wears a mass function p" (1206..1526)
    const tContRule = onAt(b, 1543, 72); // "Continuous Y remains continuous even given X... density f" (1543..1885)
    const tPhaseBayes = onAt(b, 1950, 72); // "Now divide our mixed identity by f_Y(y)" (1931..2340)
    const tMixedFormula = onAt(b, 2060, 84); // "isolate posterior p_{X|Y}" (2060..2340)
    const tTerms = onAt(b, 2410, 72); // "equals prior p_X times conditional density f_{Y|X} divided by f_Y" (2410..2824)
    const tDenomStage = onAt(b, 2900, 66); // "what creates that marginal density f_Y(y) in the denominator" (2900..3110)
    const tMixtureEq = onAt(b, 3164, 90); // "Summing p_X(x') f_{Y|X}(y|x') over all x'" (3164..3464)
    const tMixtureCurve = onAt(b, 3260, 120); // "yields a weighted density mixture" (3260..3583)
    const tAreaTag = onAt(b, 3485, 64); // "weighted density mixture" (settles 3549 <= 3582)

    const [p1Out, p2In] = phaseSwap(tPhaseBayes);

    // ---- PHASE 1 (f = 0 .. 1985): Golden Notation Rule — Check Before | ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      safeText(g, 'Mastering Mixed p and f Notation', 960, 76, 34, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      // Hero Mixed Multiplication Identity smoothly color-binds as Discrete X & Continuous Y rules land
      const [neutA, colXA] = crossfade(tDiscRule);
      const [onlyXA, bothA] = crossfade(tContRule);
      if (neutA > 0.008) {
        g.tex(
          `\\textcolor{${P.white}}{p_X(x)}\\,\\textcolor{${P.white}}{f_{Y|X}(y \\mid x)} \\;=\\; \\textcolor{${P.white}}{f_Y(y)}\\,\\textcolor{${P.white}}{p_{X|Y}(x \\mid y)}`,
          960,
          196,
          44,
          'formula',
          {color: P.white, a: a1 * neutA, glow: 6},
        );
      }
      if (colXA * onlyXA > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.white}}{f_{Y|X}(y \\mid x)} \\;=\\; \\textcolor{${P.white}}{f_Y(y)}\\,\\textcolor{${P.cyan}}{p_{X|Y}(x \\mid y)}`,
          960,
          196,
          44,
          'formula',
          {color: P.white, a: a1 * colXA * onlyXA, glow: 8},
        );
      }
      if (bothA > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.gold}}{f_{Y|X}(y \\mid x)} \\;=\\; \\textcolor{${P.gold}}{f_Y(y)}\\,\\textcolor{${P.cyan}}{p_{X|Y}(x \\mid y)}`,
          960,
          196,
          44,
          'formula',
          {color: P.white, a: a1 * bothA, glow: 10},
        );
      }

      // Golden underline & Rule Anchor
      if (tGoldenRule > 0.005) {
        const hw = 430 * ease(tGoldenRule);
        g.line([960 - hw, 250, 960 + hw, 250], P.gold, 2.2, a1 * tGoldenRule * 0.82, false, false, false, 8);
      }
      if (tCheckBefore > 0.005) {
        safeText(g, 'Golden Rule: Check the Variable Before the Bar', 960, 304, 27, 'anchor', {
          color: P.gold,
          a: a1 * tCheckBefore,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.gold}}{\\text{Target}} \\;\\big|\\; \\textcolor{${P.gloss}}{\\text{Given}}`, 960, 368, 32, 'formula', {
          a: a1 * clamp(tCheckBefore * 1.4),
          write: tCheckBefore,
          glow: 8,
        });
      }

      // Left Column (cx = 475): Discrete X -> always PMF p (with live stem motif)
      if (tDiscRule > 0.005) {
        const aD = a1 * tDiscRule;
        safeText(g, 'Discrete X  ·  Always Mass p', 475, 456, 26, 'anchor', {
          color: P.cyan,
          a: aD,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.cyan}}{p_X(x)} \\qquad\\text{and}\\qquad \\textcolor{${P.cyan}}{p_{X|Y}(x \\mid y)}`,
          475,
          532,
          34,
          'formula',
          {color: P.gloss, a: a1 * clamp(tDiscRule * 1.4), write: tDiscRule, glow: 8},
        );
        // Living miniature discrete stems beneath
        const axD = createAxes2D({x0: 255, x1: 695, y0: 760, y1: 615, xRange: [-0.5, 3.5], yRange: [0, 0.5]});
        drawAxes2D(g, axD, {a: aD * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
        [0.18, 0.42, 0.28, 0.12].forEach((v, k) => {
          const sx = axD.px(k);
          const sy = axD.py(v * ease(tDiscRule));
          g.line([sx, axD.y0, sx, sy], P.cyan, 4.4, aD, false, true, false, 10);
          drawGlowDot(g, sx, sy, 7.5, P.cyan, {a: aD, glow: 12});
        });
        safeText(g, 'Point Masses Summing to 1', 475, 816, 22, 'gloss', {color: P.lightCyan, a: aD});
      }

      // Right Column (cx = 1445): Continuous Y -> always PDF f (with live smooth density curve)
      if (tContRule > 0.005) {
        const aC = a1 * tContRule;
        g.line([960, 446, 960, 825], P.axis, 1.4, aC * 0.45, false, false, true);
        safeText(g, 'Continuous Y  ·  Always Density f', 1445, 456, 26, 'anchor', {
          color: P.gold,
          a: aC,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.gold}}{f_Y(y)} \\qquad\\text{and}\\qquad \\textcolor{${P.gold}}{f_{Y|X}(y \\mid x)}`,
          1445,
          532,
          34,
          'formula',
          {color: P.gloss, a: a1 * clamp(tContRule * 1.4), write: tContRule, glow: 8},
        );
        const axC = createAxes2D({x0: 1225, x1: 1665, y0: 760, y1: 615, xRange: [-1.5, 2.5], yRange: [0, 0.88]});
        drawAxes2D(g, axC, {a: aC * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
        drawShadedArea(g, axC, bitPdf1, -0.5, 2.45, P.gold, {fillAlpha: 0.24, a: aC, steps: 64});
        drawCurve2D(g, axC, bitPdf1, {color: P.gold, st: 3.8, a: aC, t: tContRule, glow: 12});
        safeText(g, 'Smooth Density Integrating to 1', 1445, 816, 22, 'gloss', {color: P.gold, a: aC});
      }
    }

    // ---- PHASE 2 (f = 1990 .. 3636): Mixed Bayes' Rule + Bimodal Mixture Denominator ----
    if (p2In > 0.004) {
      const a2 = p2In;

      safeText(g, 'Mixed Bayes Rule  ·  Discrete X, Continuous Y', 960, 74, 34, 'anchor', {
        color: P.gold,
        a: a2,
        weight: 700,
      });

      // Upper Hero Mixed Bayes' Formula (y = 220)
      if (tMixedFormula > 0.005) {
        g.tex(
          `\\textcolor{${P.cyan}}{p_{X|Y}(x \\mid y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{p_X(x)}\\,\\textcolor{${P.gold}}{f_{Y|X}(y \\mid x)}}{\\textcolor{${P.green}}{f_Y(y)}}`,
          960,
          224,
          46,
          'formula',
          {color: P.white, a: a2 * clamp(tMixedFormula * 1.4), write: tMixedFormula, glow: 12},
        );
      }

      // Clean Curved Callout Annotations (14+ px daylight outside every glyph, ZERO overlap!)
      if (tTerms > 0.005) {
        const aT = a2 * tTerms;
        // Left callout: Posterior PMF
        drawCalloutArc(g, [516, 198], [622, 222], {bend: -0.22, color: P.cyan, st: 2.2, a: aT, t: tTerms, glow: 6});
        safeText(g, 'Posterior PMF', 416, 194, 23, 'anchor', {color: P.cyan, a: aT, weight: 700});
        // Top-right callout: Prior * Forward PDF
        drawCalloutArc(g, [1416, 162], [1298, 180], {bend: -0.14, color: P.gold, st: 2.2, a: aT, t: tTerms, glow: 6});
        safeText(g, 'Prior × Likelihood PDF', 1568, 158, 23, 'anchor', {color: P.gold, a: aT, weight: 700});
        // Lower-right callout: Marginal Mixture PDF
        drawCalloutArc(g, [1355, 294], [1182, 272], {bend: 0.16, color: P.green, st: 2.2, a: aT, t: tTerms, glow: 6});
        safeText(g, 'Marginal Mixture PDF', 1510, 294, 23, 'anchor', {color: P.green, a: aT, weight: 700});
      }

      // Lower Stage (y = 385..835): Weighted Bimodal Density Mixture f_Y(y)
      if (tDenomStage > 0.005) {
        const aM = a2 * tDenomStage;
        g.line([140, 376, 1780, 376], P.axis, 1.3, aM * 0.45, false, false, true);

        // Left 2D Mixture Plot (x = 120..960, y0 = 780, y1 = 448)
        const axMix = createAxes2D({
          x0: 135,
          x1: 945,
          y0: 780,
          y1: 452,
          xRange: [-1.55, 2.55],
          yRange: [0, 0.56],
        });
        g.line([axMix.x0, axMix.y0, axMix.x1 + 18, axMix.y0], P.gloss, 2.4, aM * 0.9, true, true);
        g.tex(`\\textcolor{${P.gold}}{y}`, axMix.x1 + 34, axMix.y0, 24, 'formula', {a: aM * 0.9});
        const px0 = axMix.px(0);
        const px1 = axMix.px(1);
        g.line([px0, axMix.y0 - 5, px0, axMix.y0 + 6], P.cyan, 2.0, aM * 0.85);
        g.tex(`0`, px0, axMix.y0 + 30, 22, 'formula', {color: P.cyan, a: aM * 0.9});
        g.line([px1, axMix.y0 - 5, px1, axMix.y0 + 6], P.gold, 2.0, aM * 0.85);
        g.tex(`1`, px1, axMix.y0 + 30, 22, 'formula', {color: P.gold, a: aM * 0.9});

        // Two half-weighted component bells (dashed cyan & dashed gold)
        const half0 = (yv: number) => 0.5 * bitPdf0(yv);
        const half1 = (yv: number) => 0.5 * bitPdf1(yv);
        drawCurve2D(g, axMix, half0, {color: P.cyan, st: 2.6, a: aM * 0.82, dashed: true, xMin: -1.5, xMax: 1.7});
        drawCurve2D(g, axMix, half1, {color: P.gold, st: 2.6, a: aM * 0.82, dashed: true, xMin: -0.7, xMax: 2.5});
        g.tex(`\\tfrac{1}{2}f_{Y|X}(y\\mid 0)`, axMix.px(-0.92), axMix.py(0.38), 22, 'formula', {color: P.cyan, a: aM * 0.9});
        g.tex(`\\tfrac{1}{2}f_{Y|X}(y\\mid 1)`, axMix.px(1.92), axMix.py(0.38), 22, 'formula', {color: P.gold, a: aM * 0.9});

        // Vertically stacked radiant emerald bimodal mixture curve f_Y(y)
        if (tMixtureCurve > 0.005) {
          const lift = ease(tMixtureCurve);
          const mixFn = (yv: number) => mix(Math.max(half0(yv), half1(yv)), bitMixturePdf(yv), lift);
          drawShadedArea(g, axMix, mixFn, -1.5, 2.5, P.green, {
            fill2: P.cyan,
            fillAlpha: 0.24 * lift,
            a: a2 * tMixtureCurve,
            steps: 96,
          });
          drawCurve2D(g, axMix, mixFn, {
            color: P.green,
            st: 4.4,
            a: a2 * tMixtureCurve,
            t: clamp(tMixtureCurve * 1.35),
            glow: 14,
            steps: 100,
          });
          g.tex(`\\textcolor{${P.green}}{f_Y(y)}`, axMix.px(0.5), axMix.py(bitMixturePdf(0.5)) - 34, 28, 'formula', {
            a: a2 * tMixtureCurve,
            glow: 10,
          });
        }

        // Right Denominator Equation (cx = 1445)
        if (tMixtureEq > 0.005) {
          safeText(g, 'Total Probability Mixture', 1445, 476, 25, 'anchor', {
            color: P.green,
            a: a2 * tMixtureEq,
            weight: 700,
          });
          g.tex(
            `\\textcolor{${P.green}}{f_Y(y)} \\;=\\; \\sum_{x'} \\textcolor{${P.cyan}}{p_X(x')}\\,\\textcolor{${P.gold}}{f_{Y|X}(y \\mid x')}`,
            1445,
            572,
            38,
            'formula',
            {color: P.white, a: a2 * clamp(tMixtureEq * 1.4), write: tMixtureEq, glow: 10},
          );
          drawCalloutArc(g, [1115, 578], [axMix.px(1.05), axMix.py(bitMixturePdf(1.05)) - 8], {
            bend: -0.18,
            color: P.green,
            st: 2.4,
            a: a2 * tMixtureEq * 0.85,
            t: tMixtureEq,
            arrow: true,
            glow: 8,
          });
        }

        if (tAreaTag > 0.005) {
          g.tex(`\\int_{-\\infty}^{\\infty} \\textcolor{${P.green}}{f_Y(y)}\\,dy = 1`, 1445, 720, 30, 'formula', {
            color: P.gloss,
            a: a2 * clamp(tAreaTag * 1.4),
            write: tAreaTag,
            glow: 6,
          });
        }
      }
    }
  },

  // =========================================================================
  // s12: INTERACTIVE QUESTION HOLD #1 — From Density Heights to Bit Probability
  // kind="question", frames=3521, speechFrames=3521, holdFrames=180
  // - STRICTLY frozen at freezeF = row.frames - 15 (3506) -> 0 shimmer in hold!
  // - (880..1040, 770..885) & y = 885..1080 100% SPOTLESS #000000!
  // - ZERO spoilers: all 3 options styled identically!
  // =========================================================================
  s12_bit_odds_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3506: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tEqualPrior = onAt(bLock, 414, 60); // "equal prior probabilities of one half each" (414..583)
    const tPropEq = onAt(bLock, 1072, 66); // "posterior bit probabilities are proportional to curve heights at y" (1072..1313)
    const tObsBeam = onAt(bLock, 1459, 64); // "voltage reading lands to the right of midpoint one half" (1459..1615)
    const tMidpoint = onAt(bLock, 1524, 48); // "midpoint one half" (1524..1615)
    const tHeight1 = onAt(bLock, 1842, 60); // "golden curve for bit one stands exactly three times taller" (1842..1987)
    const tHeight0 = onAt(bLock, 1885, 54); // "than bit zero" (1987..2040)
    const tNormHint = onAt(bLock, 2180, 60); // "what probability normalization demands across the two binary outcomes" (2180..2389)
    const tPromptSwap = onAt(bLock, 2762, 54); // "Under equal priors if bit one's density height is three times..." (2762..3048)
    const tAskEq = onAt(bLock, 3112, 52); // "what is p_{X|Y}(1|y)" (3112..3284)
    const tOptA = onAt(bLock, 3314, 44); // "three fourths" (3314..3368, settles 3358)
    const tOptB = onAt(bLock, 3424, 38); // "one third" (3424..3462, settles 3462)
    const tOptC = onAt(bLock, 3466, 36); // "or three" (3481..3493, settles 3502 <= 3506!)

    const [hdrOut, promptIn] = phaseSwap(tPromptSwap);

    // Top Header Slot (y = 72)
    if (intro > 0.005 && hdrOut > 0.005) {
      safeText(g, 'Equal-Prior Bit Channel  ·  Height Ratio', 960, 72, 33, 'anchor', {
        color: P.cyan,
        a: intro * hdrOut,
        weight: 700,
      });
    }
    if (promptIn > 0.005) {
      safeText(g, 'What is the posterior probability of bit 1?', 960, 72, 35, 'anchor', {
        color: P.gold,
        a: promptIn,
        weight: 700,
      });
    }

    // Upper Corner Context Anchors (y = 148..210, completely clear of bell peaks)
    if (tEqualPrior > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{p_X(0)} = \\textcolor{${P.gold}}{p_X(1)} = \\tfrac{1}{2}`, 320, 152, 26, 'formula', {
        color: P.white,
        a: clamp(tEqualPrior * 1.4),
        write: tEqualPrior,
      });
    }
    if (tNormHint > 0.005) {
      g.tex(`p_{X|Y}(0\\mid y) + p_{X|Y}(1\\mid y) = 1`, 320, 212, 24, 'formula', {
        color: P.gloss,
        a: clamp(tNormHint * 1.4),
        write: tNormHint,
      });
    }
    if (tPropEq > 0.005) {
      g.tex(`p_{X|Y}(x \\mid y) \\propto f_{Y|X}(y \\mid x)`, 1575, 152, 28, 'formula', {
        color: P.white,
        a: clamp(tPropEq * 1.4),
        write: tPropEq,
        glow: 6,
      });
    }

    // ---- HERO OVERLAPPING BELL STAGE (strictly y in [186..548] << 760!) ----
    const ax = createAxes2D({
      x0: 250,
      x1: 1670,
      y0: 516,
      y1: 186,
      xRange: [-1.45, 2.45],
      yRange: [0, 0.86],
    });

    // Horizontal y-axis
    g.line([ax.x0, ax.y0, ax.x1 + 20, ax.y0], P.gloss, 2.6, intro * 0.92, true, true);
    g.tex(`\\textcolor{${P.gloss}}{y}`, ax.x1 + 38, ax.y0, 26, 'formula', {a: intro * 0.92});

    const px0 = ax.px(0);
    const pxHalf = ax.px(0.5);
    const px1 = ax.px(1);
    const pxStar = ax.px(BIT_Y_STAR);

    g.line([px0, ax.y0 - 6, px0, ax.y0 + 7], P.cyan, 2.2, intro * 0.9);
    g.tex(`\\textcolor{${P.cyan}}{0}`, px0, ax.y0 + 30, 24, 'formula', {a: intro * 0.92});
    g.line([px1, ax.y0 - 6, px1, ax.y0 + 7], P.gold, 2.2, intro * 0.9);
    g.tex(`\\textcolor{${P.gold}}{1}`, px1, ax.y0 + 30, 24, 'formula', {a: intro * 0.92});

    // Overlapping Gaussian Bells (exact sigma = 0.52)
    drawShadedArea(g, ax, bitPdf0, -1.42, 1.55, P.cyan, {fillAlpha: 0.16, a: intro, steps: 80});
    drawShadedArea(g, ax, bitPdf1, -0.55, 2.42, P.gold, {fillAlpha: 0.16, a: intro, steps: 80});
    drawCurve2D(g, ax, bitPdf0, {color: P.cyan, st: 4.0, a: intro, xMin: -1.42, xMax: 1.55, glow: 10});
    drawCurve2D(g, ax, bitPdf1, {color: P.gold, st: 4.0, a: intro, xMin: -0.55, xMax: 2.42, glow: 10});

    // Clean curve labels left & right of peaks (zero overlap with corner formulas or vertical bars)
    g.tex(`\\textcolor{${P.cyan}}{f_{Y|X}(y \\mid 0)}`, ax.px(-0.62), ax.py(0.58), 26, 'formula', {a: intro, glow: 6});
    g.tex(`\\textcolor{${P.gold}}{f_{Y|X}(y \\mid 1)}`, ax.px(1.66), ax.py(0.58), 26, 'formula', {a: intro, glow: 6});

    // Midpoint 1/2 dashed divider
    if (tMidpoint > 0.005) {
      g.line([pxHalf, ax.y0, pxHalf, ax.py(bitPdf0(0.5)) - 22], P.axis, 1.8, tMidpoint * 0.85, false, false, true);
      g.tex(`\\tfrac{1}{2}`, pxHalf, ax.y0 + 32, 22, 'formula', {color: P.gloss, a: tMidpoint * 0.9});
    }

    // Exact 3:1 Height Geometry at y* = 0.797065 (pixel-exact 3.000x ratio!)
    const h0 = bitPdf0(BIT_Y_STAR); // 0.2370
    const h1 = bitPdf1(BIT_Y_STAR); // 0.7109 = exactly 3 * h0!
    const yH0 = ax.py(h0);
    const yH1 = ax.py(h1);

    if (tObsBeam > 0.005) {
      const topBeam = mix(ax.y0, yH1 - 24, ease(tObsBeam));
      g.line([pxStar, ax.y0, pxStar, topBeam], P.white, 1.8, tObsBeam * 0.7, false, false, true);
      drawGlowDot(g, pxStar, ax.y0, 7.5, P.gold, {a: tObsBeam, glow: 12});
      g.tex(`\\textcolor{${P.white}}{y}`, pxStar, ax.y0 + 30, 26, 'formula', {a: tObsBeam, glow: 6});
    }

    // Cyan vertical height segment h (just left of pxStar) + left brace
    if (tHeight0 > 0.005) {
      const curY0 = mix(ax.y0, yH0, ease(tHeight0));
      g.line([pxStar - 6, ax.y0, pxStar - 6, curY0], P.cyan, 5.4, tHeight0, false, true, false, 10);
      drawGlowDot(g, pxStar - 6, curY0, 6.5, P.cyan, {a: tHeight0, glow: 10});
      drawVerticalBrace(g, pxStar - 18, yH0, ax.y0, {
        dir: 'left',
        depth: 14,
        color: P.cyan,
        st: 2.4,
        a: tHeight0,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.cyan}}{h}`, pxStar - 54, (ax.y0 + yH0) * 0.5, 28, 'formula', {
        a: tHeight0,
        glow: 8,
      });
    }

    // Gold vertical height segment 3h (just right of pxStar) + 3 equal tick divisions + right brace
    if (tHeight1 > 0.005) {
      const curY1 = mix(ax.y0, yH1, ease(tHeight1));
      g.line([pxStar + 6, ax.y0, pxStar + 6, curY1], P.gold, 5.4, tHeight1, false, true, false, 10);
      drawGlowDot(g, pxStar + 6, curY1, 6.5, P.gold, {a: tHeight1, glow: 10});
      // Exact 1h and 2h horizontal division ticks proving visual 3:1 proportion
      for (const mult of [1, 2]) {
        const yTick = ax.py(h0 * mult);
        g.line([pxStar - 1, yTick, pxStar + 13, yTick], P.white, 2.0, tHeight1 * 0.9);
      }
      drawVerticalBrace(g, pxStar + 18, yH1, ax.y0, {
        dir: 'right',
        depth: 16,
        color: P.gold,
        st: 2.4,
        a: tHeight1,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{3h}`, pxStar + 66, (ax.y0 + yH1) * 0.5, 30, 'formula', {
        a: tHeight1,
        glow: 8,
      });
    }

    // ---- QUESTION & THREE NEUTRAL OPTIONS (strictly above y = 735 << 770!) ----
    // Center countdown zone (880..1040, 770..885) & bottom corridor y = 885..1080 stay 100% SPOTLESS #000000!
    if (tAskEq > 0.005) {
      g.tex(`p_{X|Y}(1 \\mid y) \\;=\\; \\textcolor{${P.gold}}{?}`, 960, 610, 36, 'formula', {
        color: P.white,
        a: clamp(tAskEq * 1.4),
        write: tAskEq,
        glow: 8,
      });
    }
    if (tOptA > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\text{(A)}}\\;\\; \\frac{3}{4}`, 520, 692, 34, 'formula', {
        color: P.white,
        a: clamp(tOptA * 1.4),
        write: tOptA,
        glow: 6,
      });
    }
    if (tOptB > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\text{(B)}}\\;\\; \\frac{1}{3}`, 960, 692, 34, 'formula', {
        color: P.white,
        a: clamp(tOptB * 1.4),
        write: tOptB,
        glow: 6,
      });
    }
    if (tOptC > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\text{(C)}}\\;\\; 3`, 1400, 692, 34, 'formula', {
        color: P.white,
        a: clamp(tOptC * 1.4),
        write: tOptC,
        glow: 6,
      });
    }
  },

  // =========================================================================
  // s13: Relative Odds and Decision Boundaries (frames=3634, maxAnimFinish<=3580)
  // =========================================================================
  s13_bit_odds_resolution: (g, b) => {
    const intro = b.intro(0.45);
    const tAnswer = onAt(b, 190, 60); // "probability that bit one was transmitted is three fourths" (190..294)
    const tCallH = onAt(b, 674, 60); // "Call h the height of the zero bit curve f_{Y|X}(y|0)" (674..1013)
    const tCall3H = onAt(b, 1139, 60); // "bit one stands at height three h setting relative odds at 3 to 1" (1139..1378)
    const tNormBar = onAt(b, 1525, 78); // "plug both bells into the mixed denominator so total sums to one" (1525..1734)
    const tDenomEq = onAt(b, 1778, 84); // "mixture denominator equals 1/2 h + 1/2 (3h) = 2h" (1778..2106)
    const tRatioEq = onAt(b, 2177, 84); // "Dividing (1/2)(3h) by 2h cancels h and 1/2" (2177..2484)
    const tBit0Eq = onAt(b, 2676, 66); // "three fourths for bit one and one fourth for bit zero" (2676..2785)
    const tPhaseSweep = onAt(b, 2860, 72); // "Notice how Tsitsiklis reads the entire Bayesian decoder..." (2836..3137)
    const tSweep = onAt(b, 3178, 360); // "Sweeping y across the axis traces a smooth logistic curve" (3178..3581, settles 3538 <= 3580)
    const tSigmoidEq = onAt(b, 3280, 84); // logistic curve formula on right (settles 3364 <= 3580)

    const [p1Out, p2In] = phaseSwap(tPhaseSweep);

    // ---- PHASE 1 (f = 0 .. 2895): Exact Normalization Proof (3h + h -> 3/4, 1/4) ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      safeText(g, 'Normalizing Relative Density Heights', 960, 72, 34, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      // Left Overlapping Bell Plot (x = 100..940, y0 = 515, y1 = 185)
      const axL = createAxes2D({
        x0: 105,
        x1: 935,
        y0: 515,
        y1: 185,
        xRange: [-1.45, 2.45],
        yRange: [0, 0.86],
      });
      g.line([axL.x0, axL.y0, axL.x1 + 16, axL.y0], P.gloss, 2.4, a1 * 0.9, true, true);
      g.tex(`\\textcolor{${P.gloss}}{y}`, axL.x1 + 32, axL.y0, 24, 'formula', {a: a1 * 0.9});
      const px0 = axL.px(0);
      const px1 = axL.px(1);
      const pxS = axL.px(BIT_Y_STAR);
      g.line([px0, axL.y0 - 5, px0, axL.y0 + 6], P.cyan, 2.0, a1 * 0.88);
      g.tex(`0`, px0, axL.y0 + 28, 22, 'formula', {color: P.cyan, a: a1 * 0.9});
      g.line([px1, axL.y0 - 5, px1, axL.y0 + 6], P.gold, 2.0, a1 * 0.88);
      g.tex(`1`, px1, axL.y0 + 28, 22, 'formula', {color: P.gold, a: a1 * 0.9});

      drawShadedArea(g, axL, bitPdf0, -1.4, 1.55, P.cyan, {fillAlpha: 0.16, a: a1, steps: 72});
      drawShadedArea(g, axL, bitPdf1, -0.55, 2.4, P.gold, {fillAlpha: 0.16, a: a1, steps: 72});
      drawCurve2D(g, axL, bitPdf0, {color: P.cyan, st: 3.6, a: a1, xMin: -1.4, xMax: 1.55, glow: 8});
      drawCurve2D(g, axL, bitPdf1, {color: P.gold, st: 3.6, a: a1, xMin: -0.55, xMax: 2.4, glow: 8});

      // Vertical h and 3h bars at y*
      const yH0 = axL.py(bitPdf0(BIT_Y_STAR));
      const yH1 = axL.py(bitPdf1(BIT_Y_STAR));
      g.line([pxS - 5, axL.y0, pxS - 5, yH0], P.cyan, 5.2, a1 * clamp(0.6 + 0.4 * tCallH), false, true, false, 10);
      g.line([pxS + 5, axL.y0, pxS + 5, yH1], P.gold, 5.2, a1 * clamp(0.6 + 0.4 * tCall3H), false, true, false, 10);
      drawGlowDot(g, pxS - 5, yH0, 6.0, P.cyan, {a: a1, glow: 10});
      drawGlowDot(g, pxS + 5, yH1, 6.0, P.gold, {a: a1, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{h}`, pxS - 36, (axL.y0 + yH0) * 0.5, 26, 'formula', {a: a1, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{3h}`, pxS + 44, (axL.y0 + yH1) * 0.5, 28, 'formula', {a: a1, glow: 6});
      g.tex(`y`, pxS, axL.y0 + 28, 24, 'formula', {color: P.white, a: a1});

      // Lower-Left 4-Part Normalization Bar (tipping 3h + h into 3/4 + 1/4 = 1, ZERO g.rect()!)
      if (tNormBar > 0.005) {
        const aBar = a1 * tNormBar;
        const bx0 = 145;
        const bx1 = 905;
        const by0 = 654;
        const by1 = 720;
        const bSpan = (bx1 - bx0) * ease(tNormBar);
        const splitX = bx0 + bSpan * 0.75;

        safeText(g, 'Unit Normalization  (3 + 1 = 4 Parts)', 525, 610, 22, 'anchor', {
          color: P.gloss,
          a: aBar,
          weight: 700,
        });
        // Gold 3/4 portion (3 equal segments)
        drawPatchPoly(g, bx0, by0, splitX, by1, P.gold, {
          fillAlpha: 0.34,
          line: P.gold,
          st: 2.6,
          a: aBar,
          glow: 10,
          main: true,
        });
        // Cyan 1/4 portion (1 segment)
        drawPatchPoly(g, splitX, by0, bx0 + bSpan, by1, P.cyan, {
          fillAlpha: 0.34,
          line: P.cyan,
          st: 2.6,
          a: aBar,
          glow: 10,
          main: true,
        });
        // Quarter ticks inside gold bar
        for (const q of [0.25, 0.5]) {
          const qx = bx0 + bSpan * q;
          g.line([qx, by0 + 4, qx, by1 - 4], P.gold, 1.5, aBar * 0.55, false, false, true);
        }
        g.tex(`\\textcolor{${P.gold}}{\\tfrac{3}{4}}`, (bx0 + splitX) * 0.5, (by0 + by1) * 0.5, 32, 'formula', {
          a: aBar,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{4}}`, (splitX + bx0 + bSpan) * 0.5, (by0 + by1) * 0.5, 32, 'formula', {
          a: aBar,
          glow: 8,
        });
        drawBrace(g, bx0, bx0 + bSpan, by1 + 12, {dir: 'down', depth: 16, color: P.green, st: 2.2, a: aBar, glow: 6});
        g.tex(`\\textcolor{${P.green}}{\\text{Total} = 1}`, 525, by1 + 54, 24, 'formula', {a: aBar});
      }

      // ---- RIGHT ALGEBRAIC PROOF COLUMN (x = 1020..1845) ----
      g.line([995, 148, 995, 830], P.axis, 1.3, a1 * 0.42, false, false, true);
      const rx = 1425;

      // Top Answer Banner (y = 186)
      if (tAnswer > 0.005) {
        drawCheckMark(g, 1175, 186, 20, P.green, {st: 3.4, a: a1 * tAnswer, glow: 10});
        g.tex(`p_{X|Y}(1 \\mid y) \\;=\\; \\textcolor{${P.gold}}{\\frac{3}{4}}`, rx + 25, 186, 40, 'formula', {
          color: P.white,
          a: a1 * clamp(tAnswer * 1.4),
          write: tAnswer,
          glow: 12,
        });
      }

      // Height definitions (y = 290 & 364)
      if (tCallH > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{f_{Y|X}(y \\mid 0)} = \\textcolor{${P.cyan}}{h}`, rx, 290, 30, 'formula', {
          color: P.white,
          a: a1 * clamp(tCallH * 1.4),
          write: tCallH,
        });
      }
      if (tCall3H > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{f_{Y|X}(y \\mid 1)} = \\textcolor{${P.gold}}{3h} \\quad (3 : 1\\text{ odds})`, rx, 366, 30, 'formula', {
          color: P.white,
          a: a1 * clamp(tCall3H * 1.4),
          write: tCall3H,
        });
      }

      // Mixture Denominator (y = 478)
      if (tDenomEq > 0.005) {
        g.line([1070, 424, 1785, 424], P.axis, 1.2, a1 * tDenomEq * 0.5, false, false, true);
        g.tex(
          `\\textcolor{${P.green}}{f_Y(y)} = \\tfrac{1}{2}\\textcolor{${P.cyan}}{h} + \\tfrac{1}{2}(\\textcolor{${P.gold}}{3h}) = \\textcolor{${P.green}}{2h}`,
          rx,
          480,
          32,
          'formula',
          {color: P.white, a: a1 * clamp(tDenomEq * 1.4), write: tDenomEq, glow: 8},
        );
      }

      // Exact Posterior Ratios (y = 618 & 756)
      if (tRatioEq > 0.005) {
        g.tex(
          `p_{X|Y}(1 \\mid y) = \\frac{\\tfrac{1}{2}(\\textcolor{${P.gold}}{3h})}{\\textcolor{${P.green}}{2h}} = \\textcolor{${P.gold}}{\\frac{3}{4}}`,
          rx,
          618,
          38,
          'formula',
          {color: P.white, a: a1 * clamp(tRatioEq * 1.4), write: tRatioEq, glow: 12},
        );
      }
      if (tBit0Eq > 0.005) {
        g.tex(
          `p_{X|Y}(0 \\mid y) = \\frac{\\tfrac{1}{2}\\textcolor{${P.cyan}}{h}}{\\textcolor{${P.green}}{2h}} = \\textcolor{${P.cyan}}{\\frac{1}{4}}`,
          rx,
          758,
          36,
          'formula',
          {color: P.white, a: a1 * clamp(tBit0Eq * 1.4), write: tBit0Eq, glow: 10},
        );
      }
    }

    // ---- PHASE 2 (f = 2900 .. 3634): Sweeping y Traces Smooth Logistic Decision Curve ----
    if (p2In > 0.004) {
      const a2 = p2In;

      safeText(g, 'Bayesian Decoder  ·  Logistic Curve', 960, 72, 34, 'anchor', {
        color: P.gold,
        a: a2,
        weight: 700,
      });

      const xMinS = -1.35;
      const xMaxS = 2.35;
      // Top Aligned Twin Bells (x = 155..1195, y0 = 434, y1 = 152)
      const axTop = createAxes2D({
        x0: 155,
        x1: 1195,
        y0: 434,
        y1: 152,
        xRange: [xMinS, xMaxS],
        yRange: [0, 0.86],
      });
      // Bottom Aligned Sigmoid Posterior Curve (identical xRange! y0 = 796, y1 = 526)
      const axBot = createAxes2D({
        x0: 155,
        x1: 1195,
        y0: 796,
        y1: 526,
        xRange: [xMinS, xMaxS],
        yRange: [0, 1.12],
      });

      // Top Axes + Bells
      g.line([axTop.x0, axTop.y0, axTop.x1 + 16, axTop.y0], P.gloss, 2.2, a2 * 0.9, true, true);
      drawShadedArea(g, axTop, bitPdf0, xMinS, 1.5, P.cyan, {fillAlpha: 0.16, a: a2, steps: 72});
      drawShadedArea(g, axTop, bitPdf1, -0.5, xMaxS, P.gold, {fillAlpha: 0.16, a: a2, steps: 72});
      drawCurve2D(g, axTop, bitPdf0, {color: P.cyan, st: 3.6, a: a2, xMin: xMinS, xMax: 1.5, glow: 8});
      drawCurve2D(g, axTop, bitPdf1, {color: P.gold, st: 3.6, a: a2, xMin: -0.5, xMax: xMaxS, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{f_{Y|X}(y\\mid 0)}`, axTop.px(-0.65), axTop.py(0.62), 24, 'formula', {a: a2});
      g.tex(`\\textcolor{${P.gold}}{f_{Y|X}(y\\mid 1)}`, axTop.px(1.65), axTop.py(0.62), 24, 'formula', {a: a2});

      // Bottom Axes + Horizontal 0.5 and 1.0 Reference Lines
      drawAxes2D(g, axBot, {a: a2 * 0.9, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.gloss}}{y}`, axBot.x1 + 32, axBot.y0, 24, 'formula', {a: a2 * 0.9});
      const yOne = axBot.py(1.0);
      const yHalf = axBot.py(0.5);
      g.line([axBot.x0, yOne, axBot.x1, yOne], P.axis, 1.4, a2 * 0.55, false, false, true);
      g.line([axBot.x0, yHalf, axBot.x1, yHalf], P.axis, 1.4, a2 * 0.55, false, false, true);
      g.tex(`1`, axBot.x0 - 26, yOne, 22, 'formula', {color: P.gloss, a: a2 * 0.9});
      g.tex(`\\tfrac{1}{2}`, axBot.x0 - 30, yHalf, 22, 'formula', {color: P.gold, a: a2 * 0.9});
      g.tex(`0`, axBot.x0 - 26, axBot.y0, 22, 'formula', {color: P.gloss, a: a2 * 0.9});

      // Aligned vertical decision boundary at y = 1/2
      const pxMid = axTop.px(0.5);
      g.line([pxMid, axTop.y1 + 20, pxMid, axBot.y0], P.green, 1.8, a2 * 0.55, false, false, true);
      g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{2}}`, pxMid, axBot.y0 + 30, 24, 'formula', {a: a2 * 0.92});

      // Sweeping vertical cursor & LIVE traced smooth logistic curve p_{X|Y}(1 | y)
      const uSw = ease(tSweep);
      const yCur = mix(xMinS + 0.12, xMaxS - 0.12, uSw);
      const pxCur = axTop.px(yCur);

      if (tSweep > 0.005) {
        // Traced glowing logistic curve up to yCur
        drawCurve2D(g, axBot, bitPosterior1, {
          color: P.gold,
          st: 4.6,
          a: a2,
          t: uSw,
          xMin: xMinS + 0.12,
          xMax: xMaxS - 0.12,
          glow: 14,
          steps: 100,
        });

        // Synchronized vertical scanner linking top bells to bottom logistic curve
        g.line([pxCur, axTop.y1 + 12, pxCur, axBot.y0], P.white, 1.8, a2 * 0.65, false, false, true);
        drawGlowDot(g, pxCur, axTop.py(bitPdf0(yCur)), 6.0, P.cyan, {a: a2, glow: 10});
        drawGlowDot(g, pxCur, axTop.py(bitPdf1(yCur)), 6.0, P.gold, {a: a2, glow: 10});
        drawGlowDot(g, pxCur, axBot.py(bitPosterior1(yCur)), 8.5, P.gold, {a: a2, glow: 16, main: true});

        // Highlight (1/2, 1/2) inflection milestone once sweep passes midpoint
        const midLit = ease(clamp((yCur - 0.42) / 0.25));
        if (midLit > 0.01) {
          drawRing(g, pxMid, yHalf, 12, P.green, {st: 2.6, a: a2 * midLit, glow: 10});
          drawGlowDot(g, pxMid, yHalf, 5.0, P.white, {a: a2 * midLit, glow: 8});
        }
      }

      // Right Explanatory Column (x = 1265..1855)
      g.line([1248, 152, 1248, 825], P.axis, 1.3, a2 * 0.42, false, false, true);
      const rx2 = 1555;
      if (tSigmoidEq > 0.005) {
        safeText(g, 'Posterior Logistic Curve', rx2, 236, 25, 'anchor', {
          color: P.gold,
          a: a2 * tSigmoidEq,
          weight: 700,
        });
        g.tex(
          `p_{X|Y}(1 \\mid y) = \\frac{1}{1 + e^{-(2y - 1)/(2\\sigma^2)}}`,
          rx2,
          342,
          32,
          'formula',
          {color: P.white, a: a2 * clamp(tSigmoidEq * 1.4), write: tSigmoidEq, glow: 10},
        );
        g.line([1315, 452, 1795, 452], P.axis, 1.2, a2 * tSigmoidEq * 0.48, false, false, true);
        safeText(g, 'Optimal Decision Threshold', rx2, 524, 24, 'anchor', {
          color: P.green,
          a: a2 * tSigmoidEq,
          weight: 700,
        });
        g.tex(`y > \\tfrac{1}{2} \\;\\Longrightarrow\\; \\text{decode } \\textcolor{${P.gold}}{1}`, rx2, 622, 30, 'formula', {
          color: P.white,
          a: a2 * tSigmoidEq,
        });
        g.tex(`y < \\tfrac{1}{2} \\;\\Longrightarrow\\; \\text{decode } \\textcolor{${P.cyan}}{0}`, rx2, 712, 30, 'formula', {
          color: P.white,
          a: a2 * tSigmoidEq,
        });
      }
    }
  },

  // =========================================================================
  // s14: Case Four: Counting Photons from Current (frames=3894, maxAnimFinish<=3840)
  // =========================================================================
  s14_photon_counter_model: (g, b) => {
    const intro = b.intro(0.5);
    const tContX = onAt(b, 149, 54); // "continuous hidden X" (149..202)
    const tDiscY = onAt(b, 236, 54); // "discrete observation Y" (236..348)
    const tOptics = onAt(b, 572, 72); // "low intensity quantum optics experiment" (572..712)
    const tDriveCurrent = onAt(b, 845, 66); // "unknown continuous electrical current X drives a dim LED" (845..1079)
    const tPriorFx = onAt(b, 1236, 84); // "smooth continuous density f_X(x)" (1236..1420)
    const tPhotons = onAt(b, 1546, 260); // "individual discrete packets called photons... detector counts Y" (1546..2180)
    const tPoissonPmf = onAt(b, 2392, 90); // "discrete conditional PMF p_{Y|X}" (2392..2650)
    const tMultLaw = onAt(b, 3074, 84); // "f_X times p_{Y|X} equals p_Y times f_{X|Y}" (3074..3444)
    const tSwapBayes = onAt(b, 3481, 66); // "Dividing by the marginal integral p_Y(y)" (3481..3660)
    const tPostUpdate = onAt(b, 3552, 120); // "updated continuous density for the current" (3552..3841, settles 3672 <= 3840)

    const [multOut, bayesIn] = phaseSwap(tSwapBayes);

    // Top Floating Header
    safeText(g, 'Case Four  ·  Current X & Photon Count Y', 960, 70, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE (x = 95..625): Continuous Drive Current Prior f_X(x) -> Posterior f_{X|Y}(x|y) ----
    const axX = createAxes2D({
      x0: 115,
      x1: 605,
      y0: 506,
      y1: 218,
      xRange: [0, 7.2],
      yRange: [0, 0.54],
    });
    const priorCur = (x: number) => gammaPdf(x, 2, 0.85); // mean ~2.35
    const postCur = (x: number) => gammaPdf(x, 6, 1.85); // conjugate update after observing y = 4 photons!

    if (tContX > 0.005) {
      safeText(g, 'Continuous Current X', 360, 150, 24, 'anchor', {color: P.cyan, a: tContX, weight: 700});
      drawAxes2D(g, axX, {a: tContX * 0.88, xTicks: [], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.cyan}}{x}`, axX.x1 + 26, axX.y0, 24, 'formula', {a: tContX * 0.9});
    }

    if (tPriorFx > 0.005) {
      const priorDim = mix(1.0, 0.42, ease(tPostUpdate));
      drawShadedArea(g, axX, priorCur, 0.01, 7.1, P.cyan, {
        fillAlpha: 0.22 * priorDim,
        a: tPriorFx,
        steps: 72,
      });
      drawCurve2D(g, axX, priorCur, {
        color: P.cyan,
        st: mix(4.0, 2.4, ease(tPostUpdate)),
        a: tPriorFx * priorDim,
        t: tPriorFx,
        xMin: 0.01,
        xMax: 7.1,
        glow: mix(10, 4, ease(tPostUpdate)),
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, axX.px(1.15), axX.py(0.37), 26, 'formula', {
        a: tPriorFx * priorDim,
        glow: 6,
      });
    }

    // Conjugate Posterior Update overlay f_{X|Y}(x | 4) in radiant emerald!
    if (tPostUpdate > 0.005) {
      const pU = ease(tPostUpdate);
      const morphCur = (x: number) => mix(priorCur(x), postCur(x), pU);
      drawShadedArea(g, axX, morphCur, 0.01, 7.1, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.28 * pU,
        a: tPostUpdate,
        steps: 76,
      });
      drawCurve2D(g, axX, morphCur, {
        color: P.green,
        st: 4.4,
        a: tPostUpdate,
        xMin: 0.01,
        xMax: 7.1,
        glow: 14,
      });
      g.tex(`\\textcolor{${P.green}}{f_{X|Y}(x \\mid 4)}`, axX.px(4.35), axX.py(0.45), 26, 'formula', {
        a: tPostUpdate,
        glow: 10,
      });
    }

    // ---- CENTER STAGE (x = 650..1150): Living Quantum Optics Emitter & Parabolic Detector (ZERO boxes!) ----
    if (tOptics > 0.005) {
      const aO = tOptics;
      const emitX = 748;
      const detX = 1072;
      const midY = 365;

      // Supply current wire entering emitter from left
      const wireProg = ease(tDriveCurrent);
      if (wireProg > 0.01) {
        g.line([632, midY, mix(632, emitX - 28, wireProg), midY], P.cyan, 3.2, aO * wireProg, true, true, false, 10);
        g.tex(`\\textcolor{${P.cyan}}{X}`, 664, midY - 30, 24, 'formula', {a: aO * wireProg});
      }

      // Dim LED / Light-Emitting Dome (pure Bezier glass dome + glowing inner filament)
      g.bezier(
        [emitX - 26, midY - 46],
        [emitX + 42, midY - 46],
        [emitX + 42, midY + 46],
        [emitX - 26, midY + 46],
        P.lightCyan,
        {st: 2.8, a: aO * 0.9, glow: 8},
      );
      g.line([emitX - 26, midY - 46, emitX - 26, midY + 46], P.lightCyan, 2.8, aO * 0.9);
      // Glowing filament coil inside
      g.path(
        [
          [emitX - 22, midY - 14],
          [emitX - 4, midY - 14],
          [emitX + 4, midY - 22],
          [emitX + 12, midY],
          [emitX + 4, midY + 22],
          [emitX - 4, midY + 14],
          [emitX - 22, midY + 14],
        ],
        P.gold,
        2.6,
        aO * clamp(0.45 + 0.55 * wireProg),
        true,
        false,
        12,
      );
      drawGlowDot(g, emitX + 4, midY, 8, P.gold, {a: aO * 0.55, glow: 16, coreRatio: 0.4});
      safeText(g, 'Dim Emitter', emitX, midY + 84, 21, 'gloss', {color: P.lightCyan, a: aO});

      // Curved Parabolic Optical Detector Dish on right
      g.bezier(
        [detX - 18, midY - 58],
        [detX + 34, midY - 32],
        [detX + 34, midY + 32],
        [detX - 18, midY + 58],
        P.gold,
        {st: 3.4, a: aO * 0.95, glow: 10},
      );
      drawGlowDot(g, detX + 4, midY, 6.5, P.gold, {a: aO, glow: 12});
      safeText(g, 'Detector (1s)', detX, midY + 84, 21, 'gloss', {color: P.gold, a: aO});

      // Discrete traveling golden photon packets (4 crisp wave packets settled cleanly on arrival!)
      if (tPhotons > 0.005) {
        const lanes = [-30, -10, 12, 32];
        lanes.forEach((dy, idx) => {
          const prog = ease(clamp(tPhotons * 1.45 - idx * 0.14));
          if (prog <= 0.01) return;
          const px = mix(emitX + 36, detX - 16, prog);
          const py = midY + dy;
          // Tiny sinusoidal photon wave tail behind each quantum dot
          const tailLen = 34;
          const pts: Point[] = [];
          for (let s = 0; s <= 12; s++) {
            const u = s / 12;
            pts.push([px - u * tailLen, py + Math.sin(u * Math.PI * 3 + idx * 1.2) * 5.5 * (1 - u)]);
          }
          g.path(pts, P.gold, 2.2, aO * clamp(prog * 1.5), false, false, 8);
          drawGlowDot(g, px, py, 6.0, P.gold, {a: aO, glow: 14, main: true});
        });
        safeText(g, 'Discrete Photons', (emitX + detX) * 0.5, midY - 82, 22, 'anchor', {
          color: P.gold,
          a: aO * clamp(tPhotons * 1.6),
          weight: 700,
        });
      }
    }

    // ---- RIGHT STAGE (x = 1190..1830): Discrete Conditional Photon PMF p_{Y|X}(y | x) ----
    const axY = createAxes2D({
      x0: 1215,
      x1: 1810,
      y0: 506,
      y1: 218,
      xRange: [-0.6, 8.6],
      yRange: [0, 0.28],
    });
    if (tDiscY > 0.005) {
      safeText(g, 'Discrete Count Y', 1512, 150, 24, 'anchor', {color: P.gold, a: tDiscY, weight: 700});
      drawAxes2D(g, axY, {a: tDiscY * 0.88, xTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8], yTicks: [], gridAlpha: 0});
      g.tex(`\\textcolor{${P.gold}}{y}`, axY.x1 + 26, axY.y0, 24, 'formula', {a: tDiscY * 0.9});
    }

    if (tPoissonPmf > 0.005) {
      const lam = 3.2;
      for (let k = 0; k <= 8; k++) {
        const rise = ease(clamp(tPoissonPmf * 1.4 - k * 0.05));
        if (rise <= 0.01) continue;
        const sx = axY.px(k);
        const sy = axY.py(poissonPmf(k, lam) * rise);
        if (k === 4) {
          // Crossfade observed photon count y = 4 from gold to radiant emerald when posterior updates!
          const [gA, eA] = crossfade(tPostUpdate);
          if (gA > 0.008) {
            g.line([sx, axY.y0, sx, sy], P.gold, 4.4, gA, false, true, false, 10);
            drawGlowDot(g, sx, sy, 8.0, P.gold, {a: gA, glow: 12});
          }
          if (eA > 0.008) {
            g.line([sx, axY.y0, sx, sy], P.green, 5.6, eA, false, true, false, 14);
            drawGlowDot(g, sx, sy, 9.5, P.green, {a: eA, glow: 16, main: true});
          }
        } else {
          const dim = mix(1.0, 0.55, ease(tPostUpdate));
          g.line([sx, axY.y0, sx, sy], P.gold, 4.2, dim, false, true, false, 8);
          drawGlowDot(g, sx, sy, 7.5, P.gold, {a: dim, glow: 10});
        }
      }
      g.tex(`\\textcolor{${P.gold}}{p_{Y|X}(y \\mid x)}`, axY.px(5.6), axY.py(0.24), 26, 'formula', {
        a: clamp(tPoissonPmf * 1.4),
        write: tPoissonPmf,
        glow: 8,
      });
    }

    // ---- LOWER ALGEBRAIC BAY (y = 576..840): Swapped Mixed Law -> Case 4 Bayes' Rule ----
    if (tMultLaw > 0.005) {
      g.line([140, 574, 1780, 574], P.axis, 1.3, tMultLaw * 0.45, false, false, true);
    }

    // Phase A: Swapped Multiplication Identity
    if (tMultLaw > 0.005 && multOut > 0.005) {
      safeText(g, 'Swapped Roles  ·  Continuous X, Discrete Y', 960, 620, 24, 'anchor', {
        color: P.gloss,
        a: tMultLaw * multOut,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{p_{Y|X}(y \\mid x)} \\;=\\; \\textcolor{${P.gold}}{p_Y(y)}\\,\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}`,
        960,
        724,
        42,
        'formula',
        {color: P.white, a: clamp(tMultLaw * 1.4) * multOut, write: tMultLaw, glow: 12},
      );
    }

    // Phase B: Final Case 4 Bayes' Rule + Marginal Integral Denominator
    if (bayesIn > 0.005) {
      safeText(g, 'Case 4 Posterior Density', 555, 622, 23, 'anchor', {
        color: P.green,
        a: bayesIn,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)} \\;=\\; \\frac{\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{p_{Y|X}(y \\mid x)}}{\\textcolor{${P.gold}}{p_Y(y)}}`,
        555,
        734,
        38,
        'formula',
        {color: P.white, a: bayesIn, glow: 12},
      );
      g.line([968, 608, 968, 822], P.axis, 1.3, bayesIn * 0.45, false, false, true);
      safeText(g, 'Marginal Probability Integral', 1395, 622, 23, 'anchor', {
        color: P.gold,
        a: bayesIn,
        weight: 700,
      });
      g.tex(
        `\\textcolor{${P.gold}}{p_Y(y)} \\;=\\; \\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(t)}\\,\\textcolor{${P.gold}}{p_{Y|X}(y \\mid t)}\\,dt`,
        1395,
        734,
        34,
        'formula',
        {color: P.white, a: bayesIn, glow: 10},
      );
    }
  },

  // =========================================================================
  // s15: Conceptual Clarity vs Real-World Complexity (frames=3791, maxAnimFinish<=3737)
  // =========================================================================
  s15_devil_in_the_details: (g, b) => {
    const intro = b.intro(0.5);
    const tQ1 = onAt(b, 120, 54); // "complete edifice ... all four quadrants" (113..311)
    const tQ2 = onAt(b, 210, 54);
    const tQ3 = onAt(b, 446, 54); // "discrete continuous or mixed" (446..551)
    const tQ4 = onAt(b, 551, 54);
    const tUnify = onAt(b, 782, 78); // "Posterior equals prior times forward likelihood divided by marginal" (782..1139)
    const tPhaseReality = onAt(b, 1459, 72); // "If all Bayesian inference fits into four one-line formulas..." (1459..1874)
    const tDevil = onAt(b, 2044, 60); // "the devil is in the details" (2044..2131)
    const tChallenge1 = onAt(b, 2188, 90); // "First comes real-world modeling: priors f_X and sensor models" (2188..2573)
    const tChallenge2 = onAt(b, 2630, 96); // "Second comes computation: high-dimensional integrals and sums" (2630..3001)
    const tFoundation = onAt(b, 3470, 72); // "four equations already form the unshakable foundation" (3470..3734, settles 3542 <= 3737)

    const [p1Out, p2In] = phaseSwap(tPhaseReality);

    // ---- PHASE 1 (f = 0 .. 1495): The Complete Four-Quadrant Edifice + Unifying Law ----
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      safeText(g, 'All Four Quadrants of Bayesian Inference', 960, 74, 34, 'anchor', {
        color: P.gold,
        a: a1,
        weight: 700,
      });

      // Open 2x2 architectural layout separated ONLY by delicate hairline cross-axes (ZERO boxes!)
      g.line([160, 368, 1760, 368], P.axis, 1.3, a1 * 0.45, false, false, true);
      g.line([960, 148, 960, 588], P.axis, 1.3, a1 * 0.45, false, false, true);

      // Q1: Discrete / Discrete (Top-Left, cx = 530, y = 264)
      if (tQ1 > 0.005) {
        safeText(g, 'Discrete X,  Discrete Y', 530, 174, 22, 'anchor', {color: P.cyan, a: a1 * tQ1, weight: 700});
        g.tex(
          `\\textcolor{${P.cyan}}{p_{X|Y}} = \\frac{p_X\\,p_{Y|X}}{\\sum p_X\\,p_{Y|X}}`,
          530,
          274,
          34,
          'formula',
          {color: P.white, a: a1 * clamp(tQ1 * 1.4), write: tQ1, glow: 8},
        );
      }

      // Q2: Continuous / Continuous (Top-Right, cx = 1390, y = 264)
      if (tQ2 > 0.005) {
        safeText(g, 'Continuous X,  Continuous Y', 1390, 174, 22, 'anchor', {color: P.green, a: a1 * tQ2, weight: 700});
        g.tex(
          `\\textcolor{${P.green}}{f_{X|Y}} = \\frac{f_X\\,f_{Y|X}}{\\int f_X\\,f_{Y|X}\\,dt}`,
          1390,
          274,
          34,
          'formula',
          {color: P.white, a: a1 * clamp(tQ2 * 1.4), write: tQ2, glow: 8},
        );
      }

      // Q3: Discrete / Continuous (Bottom-Left, cx = 530, y = 496)
      if (tQ3 > 0.005) {
        safeText(g, 'Discrete X,  Continuous Y', 530, 412, 22, 'anchor', {color: P.gold, a: a1 * tQ3, weight: 700});
        g.tex(
          `\\textcolor{${P.gold}}{p_{X|Y}} = \\frac{p_X\\,f_{Y|X}}{\\sum p_X\\,f_{Y|X}}`,
          530,
          506,
          34,
          'formula',
          {color: P.white, a: a1 * clamp(tQ3 * 1.4), write: tQ3, glow: 8},
        );
      }

      // Q4: Continuous / Discrete (Bottom-Right, cx = 1390, y = 496)
      if (tQ4 > 0.005) {
        safeText(g, 'Continuous X,  Discrete Y', 1390, 412, 22, 'anchor', {color: P.purple, a: a1 * tQ4, weight: 700});
        g.tex(
          `\\textcolor{${P.purple}}{f_{X|Y}} = \\frac{f_X\\,p_{Y|X}}{\\int f_X\\,p_{Y|X}\\,dt}`,
          1390,
          506,
          34,
          'formula',
          {color: P.white, a: a1 * clamp(tQ4 * 1.4), write: tQ4, glow: 8},
        );
      }

      // Bottom Unifying Law (y = 724)
      if (tUnify > 0.005) {
        g.line([260, 622, 1660, 622], P.gold, 1.6, a1 * tUnify * 0.65, false, false, false, 6);
        g.tex(
          `\\textcolor{${P.green}}{\\text{Posterior}} \\;=\\; \\frac{\\textcolor{${P.cyan}}{\\text{Prior}} \\;\\times\\; \\textcolor{${P.gold}}{\\text{Forward Likelihood}}}{\\textcolor{${P.purple}}{\\text{Normalizing Marginal}}}`,
          960,
          732,
          38,
          'formula',
          {color: P.white, a: a1 * clamp(tUnify * 1.4), write: tUnify, glow: 12},
        );
      }
    }

    // ---- PHASE 2 (f = 1500 .. 3791): Reality Check — The Devil Is in the Details ----
    if (p2In > 0.004) {
      const a2 = p2In;

      // Compact Golden Frieze of all four one-line laws along top horizon (y = 122)
      const friezeY = 122;
      g.line([110, 186, 1810, 186], P.gold, 1.4, a2 * 0.45, false, false, false, 6);
      g.tex(`\\textcolor{${P.cyan}}{p_{X|Y}} = \\tfrac{p_X p_{Y|X}}{p_Y}`, 295, friezeY, 26, 'formula', {color: P.gloss, a: a2 * 0.86});
      g.tex(`\\textcolor{${P.green}}{f_{X|Y}} = \\tfrac{f_X f_{Y|X}}{f_Y}`, 740, friezeY, 26, 'formula', {color: P.gloss, a: a2 * 0.86});
      g.tex(`\\textcolor{${P.gold}}{p_{X|Y}} = \\tfrac{p_X f_{Y|X}}{f_Y}`, 1180, friezeY, 26, 'formula', {color: P.gloss, a: a2 * 0.86});
      g.tex(`\\textcolor{${P.purple}}{f_{X|Y}} = \\tfrac{f_X p_{Y|X}}{p_Y}`, 1625, friezeY, 26, 'formula', {color: P.gloss, a: a2 * 0.86});

      // Centerpiece Reality-Check Headline (y = 250)
      if (tDevil > 0.005) {
        safeText(g, 'The Devil Is in the Details', 960, 250, 38, 'anchor', {
          color: P.coral,
          a: a2 * tDevil,
          weight: 700,
        });
      }

      // ---- LEFT CHALLENGE (cx = 490): Real-World Modeling — Ideal Bell vs Irregular Nature ----
      if (tChallenge1 > 0.005) {
        const aC1 = a2 * tChallenge1;
        safeText(g, '1. Real-World Modeling', 490, 336, 26, 'anchor', {
          color: P.cyan,
          a: aC1,
          weight: 700,
        });

        const axM = createAxes2D({
          x0: 145,
          x1: 835,
          y0: 662,
          y1: 392,
          xRange: [-2.4, 2.8],
          yRange: [0, 0.56],
        });
        drawAxes2D(g, axM, {a: aC1 * 0.82, xTicks: [], yTicks: [], gridAlpha: 0.06});

        // Clean dashed textbook Gaussian vs irregular multi-modal skewed physical sensor density
        const idealFn = (u: number) => normalPdf(u, 0.2, 0.85);
        const natureFn = (u: number) =>
          0.34 * normalPdf(u, -1.05, 0.42) +
          0.42 * normalPdf(u, 0.35, 0.52) +
          0.24 * normalPdf(u, 1.55, 0.34) +
          0.015 * Math.sin(u * 5.2) * Math.exp(-0.22 * u * u);

        drawCurve2D(g, axM, idealFn, {color: P.axis, st: 2.2, a: aC1 * 0.72, dashed: true});
        drawShadedArea(g, axM, natureFn, -2.35, 2.75, P.cyan, {fill2: P.purple, fillAlpha: 0.2, a: aC1, steps: 96});
        drawCurve2D(g, axM, natureFn, {color: P.cyan, st: 3.8, a: aC1, t: tChallenge1, glow: 10, steps: 104});

        // Deterministic scattered sensor measurement beads hugging the empirical curve
        const samples: readonly [number, number][] = [
          [-1.32, 0.26], [-0.95, 0.41], [-0.62, 0.28], [-0.15, 0.21],
          [0.18, 0.36], [0.46, 0.39], [0.85, 0.25], [1.22, 0.19], [1.54, 0.32], [1.85, 0.22],
        ];
        samples.forEach(([sx, sy], idx) => {
          const da = aC1 * ease(clamp(tChallenge1 * 1.4 - idx * 0.05));
          drawGlowDot(g, axM.px(sx), axM.py(sy), 4.8, P.gold, {a: da, glow: 8});
        });

        g.tex(`\\textcolor{${P.cyan}}{f_X(x)},\\;\\; \\textcolor{${P.gold}}{f_{Y|X}(y \\mid x)}`, 490, 728, 30, 'formula', {
          a: a2 * clamp(tChallenge1 * 1.4),
          write: tChallenge1,
          glow: 6,
        });
      }

      // ---- RIGHT CHALLENGE (cx = 1430): High-Dimensional Computation (3D Rugged Integrand Mesh) ----
      if (tChallenge2 > 0.005) {
        const aC2 = a2 * tChallenge2;
        g.line([960, 326, 960, 766], P.axis, 1.3, aC2 * 0.42, false, false, true);
        safeText(g, '2. High-Dimensional Computation', 1430, 336, 26, 'anchor', {
          color: P.coral,
          a: aC2,
          weight: 700,
        });

        const camRug = makeCam3D({
          yaw: mix(-0.78, -0.58, ease(tChallenge2)),
          pitch: 0.48,
          dist: 8.2,
          cx: 1430,
          cy: 506,
          scale: 550,
          target: [0, 0, 0.42],
        });
        drawGrid3D(g, camRug, {
          xRange: [-2.0, 2.0],
          yRange: [-2.0, 2.0],
          z: 0,
          stepX: 1.0,
          stepY: 1.0,
          color: P.axis,
          borderColor: P.coral,
          a: aC2 * 0.24,
          borderAlpha: aC2 * 0.55,
          st: 0.9,
        });
        const ruggedFn = (u: number, v: number) => {
          const r2 = u * u + v * v;
          const env = Math.exp(-0.24 * r2);
          const osc = 0.65 + 0.35 * Math.cos(2.3 * u) * Math.cos(2.3 * v) + 0.25 * Math.sin(1.9 * (u - v));
          return Math.max(0.04, 1.35 * env * osc) * ease(tChallenge2);
        };
        drawSurface3D(g, camRug, ruggedFn, [-1.95, 1.95], [-1.95, 1.95], {
          nu: 16,
          nv: 16,
          color: P.coral,
          color2: P.purple,
          wireColor: P.gold,
          wireSt: 0.65,
          a: aC2 * 0.72,
          yMaxScreen: 655,
        });

        g.tex(
          `\\int_{\\mathbb{R}^d} \\textcolor{${P.cyan}}{f_X(\\mathbf{t})}\\,\\textcolor{${P.coral}}{f_{Y|X}(\\mathbf{y} \\mid \\mathbf{t})}\\,d\\mathbf{t}`,
          1430,
          728,
          29,
          'formula',
          {color: P.white, a: a2 * clamp(tChallenge2 * 1.4), write: tChallenge2, glow: 8},
        );
      }

      // Bottom Serene Foundation Emblem (y = 824, settles 3542 <= 3737)
      if (tFoundation > 0.005) {
        const hw = 310 * ease(tFoundation);
        g.line([960 - hw, 792, 960 + hw, 792], P.gold, 1.6, a2 * tFoundation * 0.62, false, false, false, 6);
        safeText(g, 'Unshakable Foundation of Bayesian Science', 960, 828, 25, 'anchor', {
          color: P.gold,
          a: a2 * tFoundation,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s16: 300gsm Archival Cotton-Paper Plate #1 · Four Bayesian Worlds (§3.6)
  // frames=3706, speechFrames=3610
  // - EXCLUSIVELY PAPER_INK.* inside the plate + fountain-pen g.tex
  // - ALL animations settle STRICTLY BEFORE floor(0.65 * 3706) = 2408!
  //   (last cue tRuleLegend finishes at f = 2370 < 2408 -> 60f shimmer = 0!)
  // =========================================================================
  s16_four_bayes_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tGrid = onAt(b, 359, 66); // "Four crisp quadrants map every pairing" (settles f = 425)
    const tQ1 = onAt(b, 715, 78); // "Top left holds our pure discrete radar world" (settles f = 793)
    const tQ2 = onAt(b, 1150, 78); // "Top right holds our continuous resistor world" (settles f = 1228)
    const tQ3 = onAt(b, 1530, 78); // "Bottom left captures our noisy bit channel" (settles f = 1608)
    const tQ4 = onAt(b, 1913, 78); // "Bottom right records our dim photon counter" (settles f = 1991)
    const tRuleLegend = onAt(b, 2286, 84); // "Check Tsitsiklis's letter rule" (settles f = 2370 < 2408!)

    // 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854] (y=885..1080 spotless #000000!)
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 106);

    // Header & double booktabs top rule
    safeText(g, 'Plate I  ·  Four Bayesian Worlds', px + 46, py + 40, 28, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 10  ·  § 3.6', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 101});

    // Quadrant Dividers (vertical center spine + horizontal midline)
    if (tGrid > 0.005) {
      g.inkLine([960, py + 82, 960, py + 634], INK.faintRule, {
        st: 1.4,
        a: tGrid * 0.65,
        t: tGrid,
        wobble: 0.25,
        wetTip: false,
        seed: 103,
      });
      g.booktabsRule(px + 48, px + pw - 48, py + 358, INK.faintRule, {
        a: tGrid * 0.72,
        t: tGrid,
        double: false,
        seed: 107,
      });
    }

    // =========================================================================
    // QUADRANT I (Top-Left): Discrete X, Discrete Y · Radar (y = py + 84..348)
    // =========================================================================
    if (tQ1 > 0.005) {
      g.watercolor([px + 48, py + 84, 788, 260], INK.prussianWash, {a: tQ1 * 0.13, t: tQ1, seed: 109});
      safeText(g, '(I)  Discrete X,  Discrete Y  ·  Radar', px + 64, py + 114, 21, 'gloss', {
        color: INK.prussian,
        a: tQ1,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{p_{X|Y}(x \\mid y)} = \\frac{p_X(x)\\,p_{Y|X}(y \\mid x)}{\\sum_{x'} p_X(x')\\,p_{Y|X}(y \\mid x')}`,
        px + 345,
        py + 234,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tQ1 * 1.3), write: tQ1, ink: 'fountain'},
      );

      // Hand-inked Mini-Sketch I: Radar sweep arcs + discrete stems (cx = px + 738, cy = py + 232)
      const rX = px + 738;
      const rY = py + 258;
      g.watercolor([rX - 66, rY - 82, 132, 94], INK.prussianWash, {a: tQ1 * 0.24, seed: 113});
      drawInkArc(g, rX, rY, 64, -Math.PI * 0.9, -Math.PI * 0.1, INK.prussian, {a: tQ1 * 0.72, st: 1.5, seed: 127});
      drawInkArc(g, rX, rY, 38, -Math.PI * 0.9, -Math.PI * 0.1, INK.prussian, {a: tQ1 * 0.62, st: 1.3, seed: 131});
      g.inkLine([rX - 70, rY, rX + 70, rY], INK.carbon, {st: 1.7, a: tQ1 * 0.85, wobble: 0.25, wetTip: false, seed: 137});
      g.inkLine([rX, rY, rX + 38, rY - 54], INK.vermilion, {st: 2.0, a: tQ1 * 0.9, wobble: 0.2, wetTip: false, seed: 139});
      g.dot(rX + 28, rY - 40, 4.2, INK.vermilion, tQ1 * 0.95);
      // Two discrete mass stems on right corner
      g.inkLine([rX - 36, rY, rX - 36, rY - 28], INK.prussian, {st: 2.4, a: tQ1 * 0.9, wobble: 0.18, wetTip: false, seed: 149});
      g.dot(rX - 36, rY - 28, 3.6, INK.prussian, tQ1);
      g.inkLine([rX - 12, rY, rX - 12, rY - 46], INK.prussian, {st: 2.4, a: tQ1 * 0.9, wobble: 0.18, wetTip: false, seed: 151});
      g.dot(rX - 12, rY - 46, 3.6, INK.prussian, tQ1);
    }

    // =========================================================================
    // QUADRANT II (Top-Right): Continuous X, Continuous Y · Resistor
    // =========================================================================
    if (tQ2 > 0.005) {
      g.watercolor([976, py + 84, 788, 260], INK.emeraldWash, {a: tQ2 * 0.13, t: tQ2, seed: 157});
      safeText(g, '(II)  Continuous X,  Continuous Y  ·  Resistor', 992, py + 114, 21, 'gloss', {
        color: INK.emerald,
        a: tQ2,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.emerald}}{f_{X|Y}(x \\mid y)} = \\frac{f_X(x)\\,f_{Y|X}(y \\mid x)}{\\int_{-\\infty}^{\\infty} f_X(t)\\,f_{Y|X}(y \\mid t)\\,dt}`,
        1278,
        py + 234,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tQ2 * 1.3), write: tQ2, ink: 'fountain'},
      );

      // Hand-inked Mini-Sketch II: Resistor zigzag + continuous posterior bell slice (cx = 1676, cy = py + 232)
      const cX = 1676;
      const cY = py + 258;
      g.watercolor([cX - 64, cY - 82, 128, 92], INK.emeraldWash, {a: tQ2 * 0.24, seed: 163});
      // Resistor zigzag along top
      const zig: Point[] = [
        [cX - 58, cY - 68], [cX - 36, cY - 68], [cX - 28, cY - 80], [cX - 12, cY - 56],
        [cX + 4, cY - 80], [cX + 20, cY - 56], [cX + 36, cY - 68], [cX + 58, cY - 68],
      ];
      for (let i = 0; i < zig.length - 1; i++) {
        g.inkLine([zig[i][0], zig[i][1], zig[i + 1][0], zig[i + 1][1]], INK.sepia, {
          st: 1.7,
          a: tQ2 * 0.85,
          wobble: 0.2,
          wetTip: false,
          seed: 167 + i * 5,
        });
      }
      // Smooth continuous density bell underneath
      g.inkLine([cX - 68, cY, cX + 68, cY], INK.carbon, {st: 1.7, a: tQ2 * 0.85, wobble: 0.25, wetTip: false, seed: 173});
      g.inkBezier([cX - 60, cY - 2], [cX - 24, cY - 4], [cX - 14, cY - 46], [cX, cY - 46], INK.emerald, {
        st: 2.2,
        a: tQ2 * 0.94,
        wobble: 0.24,
        wetTip: false,
        seed: 179,
      });
      g.inkBezier([cX, cY - 46], [cX + 14, cY - 46], [cX + 24, cY - 4], [cX + 60, cY - 2], INK.emerald, {
        st: 2.2,
        a: tQ2 * 0.94,
        wobble: 0.24,
        wetTip: false,
        seed: 181,
      });
    }

    // =========================================================================
    // QUADRANT III (Bottom-Left): Discrete X, Continuous Y · Noisy Bit Channel
    // =========================================================================
    if (tQ3 > 0.005) {
      g.watercolor([px + 48, py + 370, 788, 258], INK.goldWash, {a: tQ3 * 0.16, t: tQ3, seed: 191});
      safeText(g, '(III)  Discrete X,  Continuous Y  ·  Noisy Bit', px + 64, py + 400, 21, 'gloss', {
        color: INK.ochre,
        a: tQ3,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{p_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${INK.prussian}}{p_X(x)}\\,\\textcolor{${INK.ochre}}{f_{Y|X}(y \\mid x)}}{\\sum_{x'} \\textcolor{${INK.prussian}}{p_X(x')}\\,\\textcolor{${INK.ochre}}{f_{Y|X}(y \\mid x')}}`,
        px + 345,
        py + 520,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tQ3 * 1.3), write: tQ3, ink: 'fountain'},
      );

      // Hand-inked Mini-Sketch III: Twin overlapping Gaussian bells + vertical 3h:h slice (cx = px + 738)
      const bX = px + 738;
      const bY = py + 544;
      g.watercolor([bX - 66, bY - 76, 132, 86], INK.goldWash, {a: tQ3 * 0.26, seed: 193});
      g.inkLine([bX - 70, bY, bX + 70, bY], INK.carbon, {st: 1.7, a: tQ3 * 0.85, wobble: 0.25, wetTip: false, seed: 197});
      // Left bell (Prussian, bit 0)
      g.inkBezier([bX - 66, bY - 2], [bX - 42, bY - 4], [bX - 32, bY - 62], [bX - 18, bY - 62], INK.prussian, {
        st: 2.0,
        a: tQ3 * 0.9,
        wobble: 0.22,
        wetTip: false,
        seed: 199,
      });
      g.inkBezier([bX - 18, bY - 62], [bX - 4, bY - 62], [bX + 8, bY - 4], [bX + 34, bY - 2], INK.prussian, {
        st: 2.0,
        a: tQ3 * 0.9,
        wobble: 0.22,
        wetTip: false,
        seed: 211,
      });
      // Right bell (Ochre, bit 1)
      g.inkBezier([bX - 34, bY - 2], [bX - 8, bY - 4], [bX + 4, bY - 62], [bX + 18, bY - 62], INK.ochre, {
        st: 2.0,
        a: tQ3 * 0.9,
        wobble: 0.22,
        wetTip: false,
        seed: 223,
      });
      g.inkBezier([bX + 18, bY - 62], [bX + 32, bY - 62], [bX + 42, bY - 4], [bX + 66, bY - 2], INK.ochre, {
        st: 2.0,
        a: tQ3 * 0.9,
        wobble: 0.22,
        wetTip: false,
        seed: 227,
      });
      // Vertical observation reading slice at y*
      g.inkLine([bX + 10, bY, bX + 10, bY - 58], INK.vermilion, {st: 2.0, a: tQ3 * 0.92, wobble: 0.16, wetTip: false, seed: 229});
      g.dot(bX + 10, bY - 58, 3.4, INK.vermilion, tQ3);
      g.dot(bX + 10, bY - 20, 3.4, INK.prussian, tQ3);
    }

    // =========================================================================
    // QUADRANT IV (Bottom-Right): Continuous X, Discrete Y · Photon Counter
    // =========================================================================
    if (tQ4 > 0.005) {
      g.watercolor([976, py + 370, 788, 258], INK.irisWash, {a: tQ4 * 0.13, t: tQ4, seed: 233});
      safeText(g, '(IV)  Continuous X, Discrete Y · Photons', 992, py + 400, 21, 'gloss', {
        color: INK.iris,
        a: tQ4,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.ochre}}{f_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${INK.ochre}}{f_X(x)}\\,\\textcolor{${INK.prussian}}{p_{Y|X}(y \\mid x)}}{\\int_{-\\infty}^{\\infty} \\textcolor{${INK.ochre}}{f_X(t)}\\,\\textcolor{${INK.prussian}}{p_{Y|X}(y \\mid t)}\\,dt}`,
        1278,
        py + 520,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tQ4 * 1.3), write: tQ4, ink: 'fountain'},
      );

      // Hand-inked Mini-Sketch IV: Continuous current wave emitting discrete photon stems (cx = 1676)
      const qX = 1676;
      const qY = py + 544;
      g.watercolor([qX - 66, qY - 76, 132, 86], INK.irisWash, {a: tQ4 * 0.24, seed: 239});
      // Continuous prior wave on left half
      g.inkLine([qX - 68, qY, qX - 10, qY], INK.carbon, {st: 1.5, a: tQ4 * 0.8, wobble: 0.2, wetTip: false, seed: 241});
      g.inkBezier([qX - 64, qY - 2], [qX - 52, qY - 52], [qX - 30, qY - 52], [qX - 14, qY - 4], INK.iris, {
        st: 2.1,
        a: tQ4 * 0.92,
        wobble: 0.22,
        wetTip: false,
        seed: 251,
      });
      // Photon arrow bridge
      g.inkLine([qX - 10, qY - 30, qX + 12, qY - 30], INK.ochre, {st: 1.8, a: tQ4 * 0.9, arrow: true, wobble: 0.2, wetTip: false, seed: 257});
      // Discrete photon-count stems on right half
      g.inkLine([qX + 16, qY, qX + 70, qY], INK.carbon, {st: 1.5, a: tQ4 * 0.8, wobble: 0.2, wetTip: false, seed: 263});
      const stHeights = [18, 38, 52, 34, 16];
      stHeights.forEach((sh, idx) => {
        const sx = qX + 22 + idx * 11;
        g.inkLine([sx, qY, sx, qY - sh], INK.prussian, {
          st: 2.1,
          a: tQ4 * 0.92,
          wobble: 0.16,
          wetTip: false,
          seed: 269 + idx * 7,
        });
        g.dot(sx, qY - sh, 3.0, idx === 2 ? INK.vermilion : INK.prussian, tQ4);
      });
    }

    // =========================================================================
    // UNIVERSAL NOTATION RULE BAND (settles f = 2370 < 2408 -> 60f shimmer = 0!)
    // =========================================================================
    if (tRuleLegend > 0.005) {
      g.booktabsRule(px + 48, px + pw - 48, py + 642, INK.faintRule, {
        a: tRuleLegend * 0.72,
        t: tRuleLegend,
        double: false,
        seed: 277,
      });
      g.watercolor([px + 185, py + 654, pw - 370, 56], INK.goldWash, {
        a: tRuleLegend * 0.18,
        t: tRuleLegend,
        seed: 281,
      });
      g.tex(
        `\\text{Letter Rule:}\\quad \\textcolor{${INK.prussian}}{\\text{Discrete}} \\;\\Rightarrow\\; \\textcolor{${INK.prussian}}{p,\\;\\sum} \\qquad\\big|\\qquad \\textcolor{${INK.ochre}}{\\text{Continuous}} \\;\\Rightarrow\\; \\textcolor{${INK.ochre}}{f,\\;\\int}`,
        960,
        py + 684,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tRuleLegend * 1.3), write: tRuleLegend, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 283});
    safeText(g, 'Chapter 3 Complete  ·  Universal Bayesian Reversal', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.6', px + pw - 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
