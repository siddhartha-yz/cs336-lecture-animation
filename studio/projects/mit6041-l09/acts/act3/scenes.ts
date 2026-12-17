import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawRing,
  ease,
  makeCam3D,
  mix,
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

// ============================================================================
// SHARED PURE-GEOMETRY HELPERS (ZERO g.rect(), ZERO CJK, 100% PALETTE / INK)
// ============================================================================

/** Deterministic PRNG (Mulberry32) so every needle, clip, and Monte Carlo dart is bit-exact. */
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Closed/open ellipse polyline for rings, halos, and organic domain contours. */
function ellipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segs = 56,
  a0 = 0,
  a1 = Math.PI * 2,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Smooth filled region beneath a 2D curve using g.poly (zero g.rect() boxes). */
function drawShadedUnderCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {fillAlpha = 0.26, a = 1, steps = 64, lineColor}: {fillAlpha?: number; a?: number; steps?: number; lineColor?: string} = {},
): void {
  if (a <= 0.01 || xEnd <= xStart + 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xStart), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xStart, xEnd, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), yBase]);
  g.poly(pts, {fill: color, fillAlpha, a, line: lineColor, st: lineColor ? 1.2 : 0, main: false});
}

/** Crisp vertical 3B1B vector curly brace spanning yTop..yBot at baseline x (zero boxes). */
function drawVerticalBrace(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  {
    dir = 'right' as 'right' | 'left',
    depth = 16,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const span = Math.abs(yBot - yTop);
  if (a <= 0.01 || span < 14) return;
  const y0 = Math.min(yTop, yBot);
  const y1 = Math.max(yTop, yBot);
  const ym = (y0 + y1) * 0.5;
  const s = dir === 'right' ? 1 : -1;
  const r = Math.min(depth, span * 0.18);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  g.bezier([x, y0], [xMid, y0], [xMid, y0 + r * 0.4], [xMid, y0 + r], color, {st, a, glow});
  if (ym - r > y0 + r + 1) {
    g.line([xMid, y0 + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

  g.bezier([xTip, ym], [xMid + s * depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (y1 - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, y1 - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, y1 - r], [xMid, y1 - r * 0.4], [xMid, y1], [x, y1], color, {st, a, glow});
}

/** Smooth four-step Buffon modeling tracker spine with continuous crossfade (zero boxes, zero snaps). */
function drawFourStepSpine(g: Stage, step4Blend: number, a: number): void {
  if (a <= 0.01) return;
  const labels = ['1. Space', '2. Model', '3. Event', '4. Calculate'];
  const xs = [540, 820, 1100, 1380];
  const y = 78;
  g.line([xs[0], y, xs[3], y], P.axis, 1.6, a * 0.55, false, false);
  const [s3Act, s4Act] = crossfade(step4Blend);
  for (let i = 0; i < 4; i++) {
    if (i < 2) {
      drawGlowDot(g, xs[i], y, 5.0, P.lightCyan, {a: a * 0.72, glow: 4, coreRatio: 0.2});
      safeText(g, labels[i], xs[i], y + 26, 20, 'gloss', {color: P.gloss, a: a * 0.55});
    } else if (i === 2) {
      // Smoothly transition Step 3 from active gold -> completed lightCyan
      if (s3Act > 0.01) {
        drawGlowDot(g, xs[i], y, mix(5.0, 7.5, s3Act), P.gold, {a: a * s3Act, glow: 12 * s3Act, coreRatio: 0.38});
        safeText(g, labels[i], xs[i], y + 26, 20, 'gloss', {color: P.gold, a: a * 0.98 * s3Act, weight: 700});
      }
      if (s4Act > 0.01) {
        drawGlowDot(g, xs[i], y, 5.0, P.lightCyan, {a: a * 0.72 * s4Act, glow: 4, coreRatio: 0.2});
        safeText(g, labels[i], xs[i], y + 26, 20, 'gloss', {color: P.gloss, a: a * 0.55 * s4Act});
      }
    } else {
      // Smoothly transition Step 4 from pending axis -> active gold
      if (s3Act > 0.01) {
        drawGlowDot(g, xs[i], y, 5.0, P.axis, {a: a * 0.72 * s3Act, glow: 0, coreRatio: 0.2});
        safeText(g, labels[i], xs[i], y + 26, 20, 'gloss', {color: P.gloss, a: a * 0.55 * s3Act});
      }
      if (s4Act > 0.01) {
        drawGlowDot(g, xs[i], y, mix(5.0, 7.5, s4Act), P.gold, {a: a * s4Act, glow: 12 * s4Act, coreRatio: 0.38});
        safeText(g, labels[i], xs[i], y + 26, 20, 'gloss', {color: P.gold, a: a * 0.98 * s4Act, weight: 700});
      }
    }
  }
}

/** Stylized metallic trombone paper clip rendered purely via smooth continuous wire path (zero g.rect()). */
function drawPaperClip(
  g: Stage,
  cx: number,
  cy: number,
  len: number,
  angle: number,
  color: string,
  a: number,
  {st = 3.1, glow = 8, sheen = true}: {st?: number; glow?: number; sheen?: boolean} = {},
): void {
  if (a <= 0.01) return;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const xform = (lx: number, ly: number): Point => [cx + lx * c - ly * s, cy + lx * s + ly * c];

  const halfL = len * 0.5;
  const rOut = len * 0.145;
  const rMid = len * 0.108;
  const rIn = len * 0.072;

  const pts: Point[] = [];
  const pushArc = (ax: number, ay: number, r: number, th0: number, th1: number, segs: number) => {
    for (let i = 0; i <= segs; i++) {
      const th = mix(th0, th1, i / segs);
      pts.push(xform(ax + Math.cos(th) * r, ay + Math.sin(th) * r));
    }
  };

  // Start inner-left wire end -> run right -> small right inner U-turn -> run left -> outer left U-turn -> run right -> large right outer U-turn -> run left outer wire end
  const xInL = -halfL + rOut * 1.45;
  const xInR = halfL - rOut * 1.42;
  const xOutL = -halfL + rOut;
  const xOutR = halfL - rOut;

  pts.push(xform(xInL, -rIn));
  pushArc(xInR, 0, rIn, -Math.PI * 0.5, Math.PI * 0.5, 10);
  pushArc(xOutL, 0, rMid, Math.PI * 0.5, Math.PI * 1.5, 12);
  pushArc(xOutR, 0, rOut, -Math.PI * 0.5, Math.PI * 0.5, 12);
  pts.push(xform(xOutL * 0.72, rOut));

  g.path(pts, color, st, a * 0.96, true, false, glow);
  if (sheen) {
    // Subtle metallic highlight along outer loop wire
    const sheenPts: Point[] = [];
    for (let i = Math.floor(pts.length * 0.55); i < Math.floor(pts.length * 0.94); i++) {
      sheenPts.push(pts[i]);
    }
    if (sheenPts.length >= 2) {
      g.path(sheenPts, P.white, st * 0.34, a * 0.45, false, false, 0);
    }
  }
}

/** Tapered antique brass / steel needle drawn with g.line + delicate eyelet ring (zero boxes). */
function drawNeedle(
  g: Stage,
  cx: number,
  cy: number,
  len: number,
  angle: number,
  color: string,
  a: number,
  {st = 3.0, glow = 8, eyelet = true}: {st?: number; glow?: number; eyelet?: boolean} = {},
): void {
  if (a <= 0.01) return;
  const dx = Math.cos(angle) * len * 0.5;
  const dy = Math.sin(angle) * len * 0.5;
  g.line([cx - dx, cy - dy, cx + dx, cy + dy], color, st, a * 0.96, false, true, false, glow);
  g.dot(cx + dx, cy + dy, st * 0.55, P.white, a * 0.65, false, 0);
  if (eyelet) {
    drawRing(g, cx - dx * 0.86, cy - dy * 0.86, Math.max(2.2, st * 0.95), color, {
      st: 1.4,
      a: a * 0.85,
      glow: glow * 0.4,
      segs: 14,
    });
  }
}

// ============================================================================
// PRECOMPUTED DETERMINISTIC DATA (s19 NEEDLES, s21 LLN TRACE, s23 MONTE CARLO)
// ============================================================================

// --- s19: 48 vintage ruled-page needles (6 lines spaced by D=96, needle L=72 => L/D=0.75, true p = 1.5/pi = 0.4775) ---
const S19_LINES_Y = [315, 411, 507, 603, 699, 795] as const;
const S19_L = 72;

type NeedleDrop = {
  cx: number;
  cy: number;
  angle: number;
  cross: boolean;
  hitX: number;
  hitY: number;
  startFrame: number;
};

const S19_DROPS: NeedleDrop[] = (() => {
  const rng = makeRng(186408); // 23/48 = 0.479 -> piHat = 3.13 (right near pi = 3.14159!)
  const out: NeedleDrop[] = [];
  for (let i = 0; i < 48; i++) {
    const cx = 205 + rng() * 1005;
    const cy = 342 + rng() * 425;
    const angle = (rng() - 0.5) * Math.PI;
    const halfDy = Math.abs(Math.sin(angle)) * (S19_L * 0.5);
    let cross = false;
    let hitX = cx;
    let hitY = cy;
    for (const ly of S19_LINES_Y) {
      if (Math.abs(cy - ly) <= halfDy + 0.5) {
        cross = true;
        hitY = ly;
        const sy = Math.sin(angle);
        const sx = Math.cos(angle);
        const sParam = Math.abs(sy) > 1e-4 ? (ly - cy) / sy : 0;
        hitX = cx + sParam * sx;
        break;
      }
    }
    // Wave 1 (24 needles): f=2160..2875; Wave 2 (24 needles during Civil War hospital tale): f=3490..4110
    const startFrame = i < 24 ? 2160 + i * 30 : 3490 + (i - 24) * 25;
    out.push({cx, cy, angle, cross, hitX, hitY, startFrame});
  }
  return out;
})();

// --- s21: Mini Buffon grid (220 needles) + Law of Large Numbers convergence curve (N = 8 .. 10,000) ---
const S21_LINES_Y = [215, 325, 435, 545, 655] as const;
const S21_L = 55; // d = 110 = 2l => p = 1/pi

type MiniNeedle = {cx: number; cy: number; angle: number; cross: boolean; logThreshold: number};

const S21_NEEDLES: MiniNeedle[] = (() => {
  const rng = makeRng(60410921);
  const out: MiniNeedle[] = [];
  // First 8 match Tsitsiklis's 4 hits / 4 misses cleanly
  const first8: [number, number, number][] = [
    [185, 318, 1.15], // hit y=325
    [295, 270, 0.22], // miss
    [430, 442, -1.25], // hit y=435
    [535, 380, -0.30], // miss
    [640, 490, 0.18], // miss
    [255, 538, 1.05], // hit y=545
    [475, 600, 0.35], // miss
    [615, 332, -1.10], // hit y=325
  ];
  for (const [cx, cy, angle] of first8) {
    const halfDy = Math.abs(Math.sin(angle)) * (S21_L * 0.5);
    const cross = S21_LINES_Y.some(ly => Math.abs(cy - ly) <= halfDy + 0.5);
    out.push({cx, cy, angle, cross, logThreshold: 0.903});
  }
  // Remaining 212 needles distributed across log10(N) in (0.95 .. 3.96]
  for (let i = 0; i < 212; i++) {
    const cx = 132 + rng() * 590;
    const cy = 232 + rng() * 406;
    const angle = (rng() - 0.5) * Math.PI;
    const halfDy = Math.abs(Math.sin(angle)) * (S21_L * 0.5);
    const cross = S21_LINES_Y.some(ly => Math.abs(cy - ly) <= halfDy + 0.5);
    const logThreshold = mix(0.98, 3.94, i / 211);
    out.push({cx, cy, angle, cross, logThreshold});
  }
  return out;
})();

type LlnSample = {logN: number; n: number; pHat: number; piHat: number};

const S21_TRACE: LlnSample[] = (() => {
  // Deterministic realistic Buffon trajectory anchored to exact classroom & lecture milestones:
  // N=8 -> piHat=2.00; N=100 -> pHat~0.324, piHat~3.08; N=1,000 -> piHat~3.144; N=10,000 -> piHat=3.1416
  const rng = makeRng(31415926);
  const pTrue = 1 / Math.PI;
  const pts: LlnSample[] = [];
  const total = 180;
  let walk = 0;
  for (let i = 0; i <= total; i++) {
    const u = i / total;
    const logN = mix(Math.log10(8), 4.0, u);
    const n = Math.max(8, Math.round(Math.pow(10, logN)));
    if (i === 0) {
      pts.push({logN, n: 8, pHat: 0.5, piHat: 2.0});
      continue;
    }
    const z = (rng() + rng() + rng() - 1.5) * 1.15;
    walk = walk * 0.84 + z * 0.36;
    // Standard error of pHat ~ sqrt(p(1-p)/N); smooth transition from initial classroom 2.0 -> LLN band
    const initBias = (0.5 - pTrue) * Math.exp(-Math.pow((logN - 0.903) / 0.38, 1.5));
    const sigmaP = Math.sqrt((pTrue * (1 - pTrue)) / n);
    // Gentle deterministic ripple matching the narration milestones without artificial jaggedness
    const ripple = (walk * 0.65 + Math.sin(logN * 7.2) * 0.55) * sigmaP * 1.35 * (1 - 0.88 * Math.pow(u, 4));
    const pHat = clamp(pTrue + initBias + ripple);
    const piHat = Math.max(1.75, Math.min(4.25, 1 / Math.max(0.22, pHat)));
    pts.push({logN, n, pHat, piHat});
  }
  // Exact tidy endpoint near 3.1416
  pts[pts.length - 1] = {logN: 4.0, n: 10000, pHat: 0.31831, piHat: 3.14159};
  return pts;
})();

function sampleLlnTrace(logN: number): LlnSample {
  const minLog = S21_TRACE[0].logN;
  const maxLog = S21_TRACE[S21_TRACE.length - 1].logN;
  const f = clamp((logN - minLog) / (maxLog - minLog)) * (S21_TRACE.length - 1);
  const idx = Math.min(S21_TRACE.length - 2, Math.floor(f));
  const frac = f - idx;
  const a = S21_TRACE[idx];
  const b = S21_TRACE[idx + 1];
  return {
    logN: mix(a.logN, b.logN, frac),
    n: Math.round(Math.pow(10, mix(a.logN, b.logN, frac))),
    pHat: mix(a.pHat, b.pHat, frac),
    piHat: mix(a.piHat, b.piHat, frac),
  };
}

// --- s23: High-dimensional organic domain contour & 160 deterministic Monte Carlo dart samples ---
function organicTargetRadius(th: number): number {
  return 162 + 34 * Math.cos(2 * th - 0.4) + 22 * Math.sin(3 * th + 0.7) + 12 * Math.cos(5 * th - 0.9);
}

const S23_CX = 505;
const S23_CY = 515;

type McDart = {x: number; y: number; inside: boolean; startFrame: number};

const S23_DARTS: McDart[] = (() => {
  const rng = makeRng(1002026);
  const out: McDart[] = [];
  const count = 160;
  for (let i = 0; i < count; i++) {
    // Sample uniformly inside outer ellipse (rx=335, ry=225)
    const u = Math.sqrt(rng());
    const th = rng() * Math.PI * 2;
    const dx = Math.cos(th) * 320 * u;
    const dy = Math.sin(th) * 212 * u;
    const rNorm = Math.hypot(dx / 1.25, dy / 0.92);
    const ang = Math.atan2(dy / 0.92, dx / 1.25);
    const inside = rNorm <= organicTargetRadius(ang) * 0.96;
    const startFrame = 2190 + Math.round((i / (count - 1)) * 1210); // f=2190..3400
    out.push({x: S23_CX + dx, y: S23_CY + dy, inside, startFrame});
  }
  return out;
})();

const S23_MC_TRACE: {u: number; est: number}[] = (() => {
  const trueVal = 0.435;
  const pts: {u: number; est: number}[] = [];
  let hits = 0;
  for (let i = 0; i < S23_DARTS.length; i++) {
    if (S23_DARTS[i].inside) hits++;
    // Smooth Bayesian prior warm-start for first 2 draws so trace stays strictly inside plot yRange [0.22..0.68]
    const raw = (hits + 0.65) / (i + 2.2);
    const u = i / (S23_DARTS.length - 1);
    const est = Math.max(0.22, Math.min(0.68, mix(raw, trueVal + (raw - trueVal) * 0.14, Math.pow(u, 1.35))));
    pts.push({u, est});
  }
  pts[pts.length - 1] = {u: 1, est: trueVal};
  return pts;
})();

// --- s24: Paper-plate Monte Carlo hand-inked dots ---
const S24_MC_DOTS: {dx: number; dy: number; inside: boolean}[] = (() => {
  const rng = makeRng(34024);
  const out: {dx: number; dy: number; inside: boolean}[] = [];
  for (let i = 0; i < 32; i++) {
    const u = Math.sqrt(0.06 + rng() * 0.88);
    const th = rng() * Math.PI * 2;
    const dx = Math.cos(th) * 215 * u;
    const dy = Math.sin(th) * 82 * u;
    const r = Math.hypot(dx / 1.35, dy / 0.86);
    const ang = Math.atan2(dy / 0.86, dx / 1.35);
    const lim = 78 + 15 * Math.cos(2 * ang - 0.4) + 10 * Math.sin(3 * ang + 0.6);
    out.push({dx, dy, inside: r <= lim});
  }
  return out;
})();

// ============================================================================
// ACT 3 SCENES — EVALUATING BUFFON'S INTEGRAL, PAPER CLIPS & MONTE CARLO
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s17: Setting Up Buffon's Double Integral
  // frames=3915 | speechFrames=3876 | maxAnimFinish<=3861
  // --------------------------------------------------------------------------
  s17_buffon_double_integral: (g, b) => {
    const intro = b.intro(0.5);
    const tStep4 = onAt(b, 298, 48); // 298:step 341:four step procedure
    const tCondEq = onAt(b, 895, 76); // 895:at 902:most 916:l over two times sine of theta
    const tRect = onAt(b, 1146, 56); // 1146:rectangular 1176:sample 1202:space
    const tThetaAxis = onAt(b, 1247, 52); // 1247:theta 1271:runs from 0 to pi/2
    const tXAxis = onAt(b, 1414, 52); // 1414:x 1439:runs from 0 to d/2
    const tSineDraw = onAt(b, 1609, 145); // 1609:inequality 1639:carves out a smooth sine arch
    const tFillArch = onAt(b, 2088, 110); // 2088:integrate 2130:joint density over region beneath arch
    const tFlatGrid = onAt(b, 2598, 72); // 2598:flat across the rectangle
    const tDensityEq = onAt(b, 2725, 78); // 2725:constant value 2773:four over pi d
    const tDoubleIntro = onAt(b, 3005, 82); // 3005:the iterated double integral
    const tFixTheta = onAt(b, 3121, 52); // 3121:fix any angle theta
    const tVertSlice = onAt(b, 3350, 150); // 3350:vertical slice 3434:x sweeps from 0 up to (l/2)sin(theta)
    const tSwapIter = onAt(b, 3340, 56); // phaseSwap generic double integral -> explicit iterated limits
    const tFadeFixed = onAt(b, 3654, 34); // smoothly fade fixed-angle fiber before outer sweep begins
    const tOuterSweep = onAt(b, 3692, 162); // 3691:outer integral sweeps theta from 0 to pi/2 (finishes 3854 <= 3861!)
    const tSweepIn = onAt(b, 3692, 28); // smooth opacity entrance for sweeping curtain & needle

    // Upper 4-step spine (Step 4 smoothly crossfades gold at f=298)
    drawFourStepSpine(g, tStep4, intro);

    // Left Coordinate Stage: (theta, x) in [0, pi/2] x [0, d/2]
    const lRatio = 0.72; // l/d = 0.72 < 1 so peak l/2 sits strictly below d/2
    const halfPi = Math.PI * 0.5;
    const ax = createAxes2D({
      x0: 158,
      x1: 848,
      y0: 748,
      y1: 235,
      xRange: [0, halfPi * 1.08],
      yRange: [0, 1.12], // y=1 represents d/2, y=lRatio represents l/2
    });
    const sineFn = (th: number) => lRatio * Math.sin(th);

    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
      xGlowColor: P.cyan,
      xGlow: tThetaAxis * 0.85,
      yGlowColor: P.gold,
      yGlow: tXAxis * 0.85,
    });

    // Crisp LaTeX axis variable & boundary tick labels
    g.tex(`\\textcolor{${P.cyan}}{\\theta}`, ax.x1 + 36, ax.y0 + 2, 28, 'formula', {a: intro * 0.95});
    g.tex(`\\textcolor{${P.gold}}{x}`, ax.x0 - 4, ax.y1 - 34, 28, 'formula', {a: intro * 0.95});
    g.tex(`0`, ax.x0 - 22, ax.y0 + 22, 22, 'formula', {color: P.gloss, a: intro * 0.85});

    const pxPi2 = ax.px(halfPi);
    const pyD2 = ax.py(1.0);
    const pyL2 = ax.py(lRatio);

    // Tick marks & crisp LaTeX labels for pi/2 and d/2
    g.line([pxPi2, ax.y0 - 6, pxPi2, ax.y0 + 7], P.cyan, 2.2, Math.max(intro * 0.5, tThetaAxis), false, false);
    g.tex(`\\textcolor{${P.cyan}}{\\frac{\\pi}{2}}`, pxPi2, ax.y0 + 44, 26, 'formula', {
      a: Math.max(intro * 0.45, tThetaAxis),
      glow: 6 * tThetaAxis,
    });

    g.line([ax.x0 - 7, pyD2, ax.x0 + 6, pyD2], P.gold, 2.2, Math.max(intro * 0.5, tXAxis), false, false);
    g.tex(`\\textcolor{${P.gold}}{\\frac{d}{2}}`, ax.x0 - 40, pyD2, 26, 'formula', {
      a: Math.max(intro * 0.45, tXAxis),
      glow: 6 * tXAxis,
    });

    // Rectangular sample space dashed ceiling & right wall (zero g.rect())
    if (tRect > 0.01) {
      g.line([ax.x0, pyD2, mix(ax.x0, pxPi2, tRect), pyD2], P.gloss, 1.8, tRect * 0.65, false, false, true);
      g.line([pxPi2, ax.y0, pxPi2, mix(ax.y0, pyD2, tRect)], P.gloss, 1.8, tRect * 0.65, false, false, true);
    }

    // Flat constant density elevation hatch inside [0, pi/2] x [0, d/2]
    if (tFlatGrid > 0.01) {
      g.poly(
        [
          [ax.x0, ax.y0],
          [pxPi2, ax.y0],
          [pxPi2, pyD2],
          [ax.x0, pyD2],
        ],
        {fill: P.green, fillAlpha: 0.07, a: tFlatGrid, st: 0, main: false},
      );
      for (let r = 1; r <= 4; r++) {
        const yy = mix(ax.y0, pyD2, r / 5);
        g.line([ax.x0 + 6, yy, pxPi2 - 6, yy], P.green, 1.0, tFlatGrid * 0.24, false, false, true);
      }
      g.tex(`\\textcolor{${P.green}}{f_{X,\\Theta} = \\frac{4}{\\pi d}}`, ax.px(0.38), pyD2 + 40, 24, 'formula', {
        a: tFlatGrid * 0.92,
        glow: 6,
      });
    }

    // Translucent teal-emerald region beneath the sine arch
    if (tFillArch > 0.01) {
      drawShadedUnderCurve(g, ax, sineFn, 0, halfPi, P.green, {
        fillAlpha: 0.22,
        a: tFillArch,
        steps: 72,
      });
    }

    // Live sweeping golden integral curtain (f=3692..3854, zero teleport!)
    const theta0 = 0.60 * halfPi;
    const thetaSweep = mix(0.05 * halfPi, 0.96 * halfPi, tOuterSweep);
    if (tOuterSweep > 0.01) {
      drawShadedUnderCurve(g, ax, sineFn, 0, thetaSweep, P.gold, {
        fillAlpha: 0.24,
        a: tSweepIn,
        steps: 64,
      });
    }

    // Smooth cyan sine arch x = (l/2) sin(theta)
    if (tSineDraw > 0.01) {
      drawCurve2D(g, ax, sineFn, {
        color: P.lightCyan,
        st: 4.0,
        a: clamp(tSineDraw * 1.4),
        t: tSineDraw,
        xMin: 0,
        xMax: halfPi,
        glow: 10,
        steps: 100,
      });
      // Peak tick l/2 strictly below d/2
      const aPeak = ease((tSineDraw - 0.72) / 0.28);
      if (aPeak > 0.01) {
        g.line([ax.x0 - 6, pyL2, ax.x0 + 5, pyL2], P.lightCyan, 1.8, aPeak * 0.85, false, false);
        g.line([ax.x0, pyL2, pxPi2, pyL2], P.lightCyan, 1.2, aPeak * 0.34, false, false, true);
        g.tex(`\\textcolor{${P.lightCyan}}{\\frac{\\ell}{2}}`, ax.x0 - 40, pyL2, 24, 'formula', {a: aPeak * 0.92});
        g.tex(`\\textcolor{${P.lightCyan}}{x = \\frac{\\ell}{2}\\sin\\theta}`, ax.px(1.10), pyL2 - 42, 26, 'formula', {
          a: aPeak,
          glow: 6,
        });
      }
    }

    // (A) Fixed angle theta0 & vertical growing integration fiber (fades out cleanly before sweep!)
    const fixedFiberA = tFixTheta * (1 - tFadeFixed);
    if (fixedFiberA > 0.01) {
      const sx = ax.px(theta0);
      const syTop = ax.py(sineFn(theta0));
      const syCur = mix(ax.y0, syTop, tVertSlice);

      g.line([sx, ax.y0, sx, pyD2], P.gold, 1.3, fixedFiberA * 0.32, false, false, true);
      drawGlowDot(g, sx, ax.y0, 6.5, P.gold, {a: fixedFiberA, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{\\theta}`, sx, ax.y0 + 36, 24, 'formula', {a: fixedFiberA, glow: 6});

      if (tVertSlice > 0.01) {
        const va = fixedFiberA * clamp(tVertSlice * 1.5);
        g.line([sx, ax.y0, sx, syCur], P.gold, 4.6, va, false, true, false, 12);
        drawGlowDot(g, sx, syCur, 7.5, P.gold, {a: va, glow: 14, main: true});

        const braceA = ease((tVertSlice - 0.55) / 0.45) * fixedFiberA;
        if (braceA > 0.01) {
          drawVerticalBrace(g, sx + 14, syTop, ax.y0, {dir: 'right', depth: 16, color: P.gold, st: 2.1, a: braceA, glow: 6});
          g.tex(`\\textcolor{${P.gold}}{\\frac{\\ell}{2}\\sin\\theta}`, sx + 95, (syTop + ax.y0) * 0.5, 24, 'formula', {
            a: braceA,
            glow: 6,
          });
        }
      }
    }

    // (B) Sweeping vertical golden fiber gliding continuously across [0, pi/2]
    if (tSweepIn > 0.01) {
      const sx = ax.px(thetaSweep);
      const syTop = ax.py(sineFn(thetaSweep));
      g.line([sx, ax.y0, sx, pyD2], P.gold, 1.3, tSweepIn * 0.32, false, false, true);
      g.line([sx, ax.y0, sx, syTop], P.gold, 4.6, tSweepIn, false, true, false, 12);
      drawGlowDot(g, sx, ax.y0, 6.5, P.gold, {a: tSweepIn, glow: 10});
      drawGlowDot(g, sx, syTop, 7.5, P.gold, {a: tSweepIn, glow: 14, main: true});
    }

    // Center subtle vertical hairline divider
    g.line([946, 180, 946, 820], P.axis, 1.3, intro * 0.4, false, false, true);

    // Right Algebraic Stage (x in [990..1850], cx = 1420)
    const rx = 1420;

    // Row 1: Crossing condition (f=895)
    if (tCondEq > 0.01) {
      safeText(g, 'Crossing Region', rx, 206, 22, 'anchor', {color: P.lightCyan, a: tCondEq * 0.9, weight: 700});
      g.tex(
        `\\textcolor{${P.gold}}{X} \\le \\frac{\\ell}{2}\\sin\\textcolor{${P.cyan}}{\\Theta}`,
        rx,
        268,
        38,
        'formula',
        {color: P.white, a: clamp(tCondEq * 1.4), write: tCondEq, glow: 8},
      );
    }

    // Row 2: Uniform Joint PDF (f=2725)
    if (tDensityEq > 0.01) {
      safeText(g, 'Flat Joint Density', rx, 362, 22, 'anchor', {color: P.green, a: tDensityEq * 0.9, weight: 700});
      g.tex(
        `f_{X,\\Theta}(x,\\theta) = \\textcolor{${P.green}}{\\frac{4}{\\pi d}}`,
        rx,
        428,
        38,
        'formula',
        {color: P.white, a: clamp(tDensityEq * 1.4), write: tDensityEq, glow: 8},
      );
    }

    // Row 3: Iterated Double Integral (phaseSwap from abstract region integral -> explicit iterated integral)
    const [genOut, iterIn] = phaseSwap(tSwapIter);
    if (tDoubleIntro > 0.01 && genOut > 0.01) {
      g.tex(
        `P(\\text{cross}) = \\iint_{S} \\textcolor{${P.green}}{\\frac{4}{\\pi d}}\\,dx\\,d\\theta`,
        rx,
        605,
        40,
        'formula',
        {color: P.white, a: clamp(tDoubleIntro * 1.4) * genOut, write: tDoubleIntro, glow: 10},
      );
    }

    if (iterIn > 0.01) {
      g.tex(
        `P(\\text{cross}) = \\int_{\\textcolor{${P.cyan}}{0}}^{\\textcolor{${P.cyan}}{\\pi/2}} \\!\\! \\int_{\\textcolor{${P.gold}}{0}}^{\\textcolor{${P.gold}}{\\frac{\\ell}{2}\\sin\\theta}} \\textcolor{${P.green}}{\\frac{4}{\\pi d}}\\,\\textcolor{${P.gold}}{dx}\\,\\textcolor{${P.cyan}}{d\\theta}`,
        rx,
        605,
        40,
        'formula',
        {color: P.white, a: iterIn, glow: 10},
      );

      // Clean explanatory curly braces strictly below formula (no collision!)
      const aInnerTag = onAt(b, 3440, 44); // 3434:sweeps from zero up to (l/2)sin(theta)
      if (aInnerTag > 0.01) {
        drawBrace(g, 1418, 1648, 694, {dir: 'down', depth: 14, color: P.gold, st: 2.0, a: iterIn * aInnerTag, glow: 6});
        safeText(g, 'Inner x-Slice', 1533, 738, 21, 'anchor', {
          color: P.gold,
          a: iterIn * aInnerTag,
          weight: 700,
        });
      }
      const aOuterTag = onAt(b, 3705, 48); // 3691:outer integral sweeps theta
      if (aOuterTag > 0.01) {
        drawCalloutArc(g, [1265, 790], [1354, 678], {
          bend: -0.22,
          color: P.cyan,
          st: 2.1,
          a: iterIn * aOuterTag,
          t: aOuterTag,
          glow: 6,
        });
        safeText(g, 'Outer Angle Sweep', 1255, 816, 21, 'anchor', {
          color: P.cyan,
          a: iterIn * aOuterTag,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s18: Evaluating to 2l / (pi d)
  // frames=3865 | speechFrames=3826 | maxAnimFinish<=3811
  // --------------------------------------------------------------------------
  s18_buffon_gem_2l_over_pid: (g, b) => {
    const intro = b.intro(0.5);
    const tInnerChords = onAt(b, 396, 68); // 396:inner integral over x while holding theta fixed
    const tPullOut = onAt(b, 895, 56); // 894:it pulls cleanly outside the integral sign
    const tOneDx = onAt(b, 1154, 52); // 1154:integral of one dx
    const tRow2 = onAt(b, 1679, 76); // 1679:giving l over two times sine of theta
    const tCancel = onAt(b, 2110, 52); // 2102:factor of two cancels out
    const tSwapRow2 = onAt(b, 2225, 56); // 2219:That leaves 2l/(pi d) multiplying outer integral
    const tNormSine = onAt(b, 2394, 96); // 2394:outer integral of sine of theta d theta
    const tSweepUnit = onAt(b, 2449, 145); // 2449:sine of theta d theta from 0 to pi/2
    const tRow3 = onAt(b, 2820, 74); // 2820:sine of theta is minus cosine of theta
    const tSwapRow3 = onAt(b, 3095, 56); // 3109:yields zero minus negative one which equals one
    const tAreaOne = onAt(b, 3260, 52); // 3264:which equals one
    const tHero = onAt(b, 3617, 88); // 3617:crossing probability equals 2l/(pi d) (finishes 3705)
    const tHeroHalo = onAt(b, 3710, 80); // gentle golden bloom (finishes 3790 <= 3811!)

    // Left Geometric Morph Stage: Sine Arch Chords -> Unit Area under sin(theta)
    const halfPi = Math.PI * 0.5;
    const ax = createAxes2D({
      x0: 145,
      x1: 815,
      y0: 710,
      y1: 245,
      xRange: [0, halfPi * 1.06],
      yRange: [0, 1.15],
    });
    const amp = mix(0.72, 1.0, tNormSine);
    const curSine = (th: number) => amp * Math.sin(th);

    // Top-left geometry title cleanly swapped when switching to unit sine lobe
    const [geoT1Out, geoT2In] = phaseSwap(onAt(b, 2380, 52));
    if (intro > 0.01 && geoT1Out > 0.01) {
      safeText(g, 'Inner Slice Lengths', 480, 122, 26, 'anchor', {
        color: P.gold,
        a: intro * geoT1Out,
        weight: 700,
      });
    }
    if (geoT2In > 0.01) {
      safeText(g, 'Quarter-Sine Unit Area', 480, 122, 26, 'anchor', {
        color: P.cyan,
        a: geoT2In,
        weight: 700,
      });
    }

    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\theta}`, ax.x1 + 32, ax.y0 + 2, 26, 'formula', {a: intro * 0.95});
    g.tex(`0`, ax.x0 - 20, ax.y0 + 22, 22, 'formula', {color: P.gloss, a: intro * 0.85});
    const pxPi2 = ax.px(halfPi);
    g.line([pxPi2, ax.y0 - 6, pxPi2, ax.y0 + 6], P.cyan, 2.2, intro * 0.9);
    g.tex(`\\textcolor{${P.cyan}}{\\frac{\\pi}{2}}`, pxPi2, ax.y0 + 42, 25, 'formula', {a: intro * 0.92});

    // Dynamic vertical tick label: l/2 cleanly phaseSwaps to 1 as curve rescales to pure sin(theta)
    const pyPeak = ax.py(amp);
    g.line([ax.x0 - 6, pyPeak, ax.x0 + 5, pyPeak], P.lightCyan, 2.0, intro * 0.9);
    g.line([ax.x0, pyPeak, pxPi2, pyPeak], P.axis, 1.2, intro * 0.4, false, false, true);
    if (geoT1Out > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\frac{\\ell}{2}}`, ax.x0 - 38, pyPeak, 24, 'formula', {a: intro * geoT1Out});
    }
    if (geoT2In > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{1}`, ax.x0 - 28, pyPeak, 24, 'formula', {a: geoT2In});
    }

    // Soft base fill beneath sine arch (morphs from translucent gold to luminous cyan sweep)
    drawShadedUnderCurve(g, ax, curSine, 0, halfPi, P.gold, {
      fillAlpha: mix(0.18, 0.05, tNormSine),
      a: intro,
      steps: 64,
    });

    // Vertical inner-slice chords (glowing gold ribs) that fade gracefully as unit sine sweep takes over
    const chordA = tInnerChords * (1 - tNormSine);
    if (chordA > 0.01) {
      const nChords = 11;
      for (let i = 1; i <= nChords; i++) {
        const th = mix(0.08 * halfPi, 0.95 * halfPi, (i - 1) / (nChords - 1));
        const sx = ax.px(th);
        const sy = ax.py(curSine(th));
        const isMid = i === 7;
        g.line([sx, ax.y0, sx, sy], P.gold, isMid ? 4.2 : 2.1, chordA * (isMid ? 0.96 : 0.56), false, isMid, false, isMid ? 12 : 4);
        if (isMid) {
          drawGlowDot(g, sx, sy, 7, P.gold, {a: chordA, glow: 12});
        }
      }
      g.tex(`\\textcolor{${P.gold}}{\\text{length} = \\frac{\\ell}{2}\\sin\\theta}`, ax.px(0.55), pyPeak - 38, 25, 'formula', {
        a: chordA * clamp(onAt(b, 1575, 44)),
        glow: 6,
      });
    }

    // Sweeping unit-sine area fill on [0, pi/2]
    if (tSweepUnit > 0.01) {
      const sweepEnd = mix(0.02, halfPi, tSweepUnit);
      drawShadedUnderCurve(g, ax, curSine, 0, sweepEnd, P.cyan, {
        fillAlpha: 0.30,
        a: clamp(tSweepUnit * 1.6),
        steps: 72,
      });
      if (tSweepUnit < 0.99) {
        const sx = ax.px(sweepEnd);
        const sy = ax.py(curSine(sweepEnd));
        g.line([sx, ax.y0, sx, sy], P.gold, 3.0, Math.sin(tSweepUnit * Math.PI) * 0.95, false, false, false, 10);
        drawGlowDot(g, sx, sy, 6.5, P.gold, {a: Math.sin(tSweepUnit * Math.PI), glow: 12});
      }
    }

    // Main sine curve stroke (smooth color crossfade gold -> cyan)
    const [aGoldCurve, aCyanCurve] = crossfade(tNormSine);
    if (aGoldCurve > 0.01) {
      drawCurve2D(g, ax, curSine, {color: P.gold, st: 3.8, a: intro * aGoldCurve, xMin: 0, xMax: halfPi, glow: 10});
    }
    if (aCyanCurve > 0.01) {
      drawCurve2D(g, ax, curSine, {color: P.cyan, st: 4.0, a: intro * aCyanCurve, xMin: 0, xMax: halfPi, glow: 12});
    }

    // Unit-area badge centered inside the spacious lower-right belly of the quarter-sine arch
    if (tAreaOne > 0.01) {
      g.tex(`\\textcolor{${P.green}}{\\text{Area} = 1}`, ax.px(1.06), ax.py(0.38), 32, 'formula', {
        a: tAreaOne,
        glow: 10,
      });
      // Endpoint annotations cleanly below x-axis
      g.tex(`\\textcolor{${P.cyan}}{\\int_0^{\\pi/2}\\sin\\theta\\,d\\theta = 1}`, 480, 818, 28, 'formula', {
        a: tAreaOne,
        glow: 8,
      });
    }

    // Center subtle hairline divider
    g.line([905, 110, 905, 835], P.axis, 1.3, intro * 0.4, false, false, true);

    // ========================================================================
    // RIGHT ALGEBRAIC DERIVATION STAGE (x in [950..1860], cx = 1405)
    // 3 cleanly separated vertical bands + radiant Hero Finale (ZERO overlaps!)
    // ========================================================================
    const rx = 1405;

    // Band 1 (y = 178): Starting integral -> factor out 4/(pi d)
    const [r1Out, r1In] = phaseSwap(tPullOut);
    if (intro > 0.01 && r1Out > 0.01) {
      g.tex(
        `P(\\text{cross}) = \\int_0^{\\pi/2}\\!\\!\\int_0^{\\frac{\\ell}{2}\\sin\\theta} \\textcolor{${P.green}}{\\frac{4}{\\pi d}}\\,dx\\,d\\theta`,
        rx,
        178,
        35,
        'formula',
        {color: P.white, a: intro * r1Out, glow: 8},
      );
    }
    if (r1In > 0.01) {
      g.tex(
        `P(\\text{cross}) = \\textcolor{${P.green}}{\\frac{4}{\\pi d}} \\int_0^{\\pi/2}\\!\\left(\\int_0^{\\frac{\\ell}{2}\\sin\\theta} \\textcolor{${P.gold}}{1\\,dx}\\right)d\\theta`,
        rx,
        178,
        34,
        'formula',
        {color: P.white, a: r1In, glow: 8},
      );
      if (tOneDx > 0.01) {
        drawBrace(g, 1405, 1665, 250, {dir: 'down', depth: 12, color: P.gold, st: 2.0, a: r1In * tOneDx * (1 - tSwapRow2 * 0.55), glow: 6});
      }
    }

    // Band 2 (y = 355): Inner length -> cancel factor of 2 -> 2l/(pi d) int sin(theta)
    const [r2Out, r2In] = phaseSwap(tSwapRow2);
    if (tRow2 > 0.01 && r2Out > 0.01) {
      g.tex(
        `= \\textcolor{${P.green}}{\\frac{4}{\\pi d}} \\int_0^{\\pi/2} \\textcolor{${P.gold}}{\\frac{\\ell}{2}\\sin\\theta}\\,d\\theta`,
        rx,
        355,
        36,
        'formula',
        {color: P.white, a: clamp(tRow2 * 1.4) * r2Out, write: tRow2, glow: 8},
      );
      // Coral cancellation slashes aligned directly across 4 and 2
      if (tCancel > 0.01) {
        const ca = tCancel * r2Out;
        g.line([1298, 342, 1322, 314], P.coral, 3.0, ca, false, false, false, 8);
        g.line([1435, 392, 1458, 366], P.coral, 3.0, ca, false, false, false, 8);
      }
    }
    if (r2In > 0.01) {
      g.tex(
        `= \\textcolor{${P.gold}}{\\frac{2\\ell}{\\pi d}} \\int_0^{\\pi/2} \\textcolor{${P.cyan}}{\\sin\\theta}\\,d\\theta`,
        rx,
        355,
        38,
        'formula',
        {color: P.white, a: r2In, glow: 10},
      );
    }

    // Band 3 (y = 530): Antiderivative [-cos theta] -> (0 - (-1)) = 1
    const [r3Out, r3In] = phaseSwap(tSwapRow3);
    if (tRow3 > 0.01 && r3Out > 0.01) {
      g.tex(
        `= \\textcolor{${P.gold}}{\\frac{2\\ell}{\\pi d}} \\Big[-\\textcolor{${P.cyan}}{\\cos\\theta}\\Big]_0^{\\pi/2}`,
        rx,
        530,
        38,
        'formula',
        {color: P.white, a: clamp(tRow3 * 1.4) * r3Out, write: tRow3, glow: 8},
      );
    }
    if (r3In > 0.01) {
      g.tex(
        `= \\textcolor{${P.gold}}{\\frac{2\\ell}{\\pi d}}\\,\\bigl(0 - (-1)\\bigr) = \\textcolor{${P.gold}}{\\frac{2\\ell}{\\pi d}} \\cdot \\textcolor{${P.green}}{1}`,
        rx,
        530,
        36,
        'formula',
        {color: P.white, a: r3In, glow: 10},
      );
    }

    // Band 4 (y = 740): Luminous Golden Hero Result with elliptical radiance halo (ZERO g.rect()!)
    if (tHero > 0.01) {
      const hy = 740;
      const haloPts = ellipsePts(rx, hy, 285, 86, 64);
      g.poly(haloPts, {fill: P.gold, fillAlpha: 0.09 + 0.05 * tHeroHalo, a: tHero, st: 0, main: false});
      g.path(haloPts, P.gold, 2.4, tHero * 0.78, false, false, 12);
      g.path(ellipsePts(rx, hy, 304, 98, 64), P.gold, 1.2, tHeroHalo * 0.42, false, true, 8);
      g.tex(
        `\\textcolor{${P.gold}}{P(\\text{cross}) = \\frac{2\\ell}{\\pi d}}`,
        rx,
        hy,
        52,
        'formula',
        {color: P.gold, a: clamp(tHero * 1.4), write: tHero, glow: 14},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s19: Measuring Pi by Throwing Needles (Civil War Hospital Motif)
  // frames=4266 | speechFrames=4227 | maxAnimFinish<=4212
  // --------------------------------------------------------------------------
  s19_measuring_pi_civil_war: (g, b) => {
    const intro = b.intro(0.5);
    const tArrowPred = onAt(b, 642, 48); // 642:plug in known constant pi to predict probability
    const tRulerDims = onAt(b, 1284, 56); // 1284:needle length l and 1354:line spacing d
    const tRearrange = onAt(b, 1474, 58); // 1474:Rearranging gives pi = 2l / (p d)
    const tNoCircle = onAt(b, 1939, 54); // 1939:without ever drawing a circle
    const tRuledField = onAt(b, 2096, 64); // 2096:Fix l and d, toss ... onto ruled page
    const tTallyOpen = onAt(b, 2392, 52); // 2392:record the fraction that intersect a line
    const tHatSwap = onAt(b, 2642, 58); // 2642:estimates p -> empirical estimator piHat
    const tPiReadout = onAt(b, 2854, 54); // 2854:experimental estimate of pi
    const tHospitalNote = onAt(b, 3385, 58); // 3385:American Civil War hospital
    const tRockSolid = onAt(b, 4097, 56); // 4097:mathematics behind it is rock solid (finishes 4153 <= 4212!)

    // Upper Algebraic Inversion Stage (y = 112)
    const [p1Out, p2In] = phaseSwap(tRearrange);
    const [p2Out, p3In] = phaseSwap(tHatSwap);

    if (intro > 0.01 && p1Out > 0.01) {
      g.tex(
        `\\textcolor{${P.green}}{p} = \\frac{2\\textcolor{${P.cyan}}{\\ell}}{\\textcolor{${P.gold}}{\\pi}\\,\\textcolor{${P.lightCyan}}{d}}`,
        960,
        118,
        48,
        'formula',
        {color: P.white, a: intro * p1Out, glow: 10},
      );
      if (tArrowPred > 0.01) {
        g.tex(
          `\\text{Known } \\textcolor{${P.gold}}{\\pi} \\;\\longrightarrow\\; \\text{Predict } \\textcolor{${P.green}}{p}`,
          960,
          204,
          26,
          'formula',
          {color: P.gloss, a: tArrowPred * p1Out},
        );
      }
    }

    if (p2In > 0.01 && p2Out > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{\\pi} = \\frac{2\\textcolor{${P.cyan}}{\\ell}}{\\textcolor{${P.green}}{p}\\,\\textcolor{${P.lightCyan}}{d}}`,
        960,
        118,
        50,
        'formula',
        {color: P.white, a: p2In * p2Out, glow: 12},
      );
      safeText(g, 'Experimental Reversal', 960, 204, 23, 'anchor', {
        color: P.gold,
        a: p2In * p2Out * 0.9,
        weight: 700,
      });
    }

    if (p3In > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{\\hat{\\pi}} = \\frac{2\\textcolor{${P.cyan}}{\\ell}}{\\textcolor{${P.green}}{\\hat{p}}\\,\\textcolor{${P.lightCyan}}{d}}`,
        960,
        118,
        50,
        'formula',
        {color: P.white, a: p3In, glow: 12},
      );
      safeText(g, 'Empirical Estimator', 960, 204, 23, 'anchor', {
        color: P.gold,
        a: p3In * 0.9,
        weight: 700,
      });
    }

    // Playful "No Circle Needed" glyph in upper-right corner (f=1939..2500)
    const noCircleA = tNoCircle * (1 - onAt(b, 2460, 56));
    if (noCircleA > 0.01) {
      drawRing(g, 1690, 128, 38, P.lightCyan, {st: 2.4, a: noCircleA * 0.72, glow: 6, segs: 40});
      g.line([1652, 166, 1728, 90], P.coral, 3.2, noCircleA * 0.92, false, false, false, 8);
      safeText(g, 'No Circle Needed', 1690, 194, 20, 'gloss', {color: P.coral, a: noCircleA * 0.9});
    }

    // ========================================================================
    // LOWER STAGE: Vintage Ruled-Lines Field (x in [115..1250], y in [315..795])
    // ========================================================================
    const fieldA = Math.max(intro * 0.25, tRulerDims * 0.85, tRuledField);
    // Subtle antique left margin line (coral-tinted hairline) + 6 ruled horizontal lines
    g.line([162, 285, 162, 822], P.coral, 1.4, fieldA * 0.34, false, false);
    for (const ly of S19_LINES_Y) {
      g.line([122, ly, 1245, ly], P.gloss, 1.5, fieldA * 0.56, false, false);
    }

    // Specimen ruler measurements (l and d) — fade gently once needle shower starts
    const specA = tRulerDims * (1 - clamp(onAt(b, 2145, 42) * 0.72));
    if (specA > 0.01) {
      // Vertical line-spacing caliper brace d on left margin
      drawVerticalBrace(g, 114, S19_LINES_Y[0], S19_LINES_Y[1], {
        dir: 'left',
        depth: 14,
        color: P.lightCyan,
        st: 2.0,
        a: specA,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.lightCyan}}{d}`, 78, (S19_LINES_Y[0] + S19_LINES_Y[1]) * 0.5, 26, 'formula', {
        a: specA,
        glow: 6,
      });
    }

    // Horizontal specimen needle with length brace l (fades out cleanly before tosses populate the field)
    const specNeedleA = tRulerDims * (1 - onAt(b, 2110, 46));
    if (specNeedleA > 0.01) {
      const nx = 685;
      const ny = 555;
      drawNeedle(g, nx, ny, S19_L * 1.4, 0, P.cyan, specNeedleA, {st: 3.4, glow: 10});
      drawBrace(g, nx - S19_L * 0.7, nx + S19_L * 0.7, ny + 18, {
        dir: 'down',
        depth: 14,
        color: P.cyan,
        st: 2.0,
        a: specNeedleA,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\ell}`, nx, ny + 56, 28, 'formula', {a: specNeedleA, glow: 6});
    }

    // Live raining deterministic needles (48 needles across Wave 1 & Wave 2)
    let landed = 0;
    let hits = 0;
    for (const nd of S19_DROPS) {
      const t = onAt(b, nd.startFrame, 30);
      if (t <= 0.01) continue;
      if (t > 0.5) {
        landed++;
        if (nd.cross) hits++;
      }
      // Subtle airborne settling glide (dx/dy tiny, smooth ease -> zero hard cuts)
      const dropY = mix(nd.cy - 22, nd.cy, t);
      const dropAng = mix(nd.angle - 0.18, nd.angle, t);
      const col = nd.cross ? P.gold : P.lightCyan;
      drawNeedle(g, nd.cx, dropY, S19_L, dropAng, col, t * (nd.cross ? 0.94 : 0.68), {
        st: nd.cross ? 2.7 : 2.1,
        glow: nd.cross ? 8 : 3,
        eyelet: true,
      });
      if (nd.cross && t > 0.7) {
        const ringA = ease((t - 0.7) / 0.3);
        drawRing(g, nd.hitX, nd.hitY, 5.5, P.gold, {st: 1.5, a: ringA * 0.85, glow: 8, segs: 16});
      }
    }

    // ========================================================================
    // RIGHT LIVE TALLY & ESTIMATOR READOUT (x in [1310..1850], ZERO g.rect()!)
    // ========================================================================
    if (tTallyOpen > 0.01) {
      g.line([1302, 285, 1302, 825], P.axis, 1.3, tTallyOpen * 0.45, false, false, true);

      const pHat = landed > 0 ? hits / landed : 0;
      const piHat = pHat > 0.01 ? (2 * (S19_L / 96)) / pHat : 0;

      safeText(g, 'Empirical Tally', 1575, 312, 25, 'anchor', {
        color: P.gloss,
        a: tTallyOpen * 0.94,
        weight: 700,
      });

      // Fixed-left x=1360 alignment keeps center stable as digits increment (0 hard cuts!)
      g.tex(`N = ${landed}`, 1365, 396, 32, 'formula', {
        color: P.white,
        a: tTallyOpen,
        align: 'left',
        glow: 4,
      });
      g.tex(`\\text{Hits} = \\textcolor{${P.gold}}{${hits}}`, 1365, 474, 32, 'formula', {
        color: P.white,
        a: tTallyOpen,
        align: 'left',
        glow: 6,
      });
      g.tex(`\\hat{p} = \\textcolor{${P.green}}{${landed > 0 ? pHat.toFixed(3) : '0.000'}}`, 1365, 558, 32, 'formula', {
        color: P.white,
        a: tTallyOpen,
        align: 'left',
        glow: 6,
      });

      if (tPiReadout > 0.01) {
        g.line([1355, 616, 1795, 616], P.axis, 1.4, tPiReadout * 0.65);
        g.tex(
          `\\textcolor{${P.gold}}{\\hat{\\pi} \\approx ${piHat > 0 ? piHat.toFixed(2) : '0.00'}}`,
          1365,
          688,
          44,
          'formula',
          {color: P.gold, a: tPiReadout, align: 'left', glow: 12 + 4 * tRockSolid},
        );
        g.tex(`\\textcolor{${P.gloss}}{(\\pi = 3.14159\\dots)}`, 1365, 746, 22, 'formula', {
          color: P.gloss,
          a: tPiReadout * 0.85,
          align: 'left',
        });
      }

      if (tHospitalNote > 0.01) {
        safeText(g, '1864 · Hospital Needle Legend', 1575, 816, 21, 'gloss', {
          color: P.gold,
          a: tHospitalNote * 0.85,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s20: Tsitsiklis's Live MIT Classroom Paper-Clip Demo!
  // frames=3652 | speechFrames=3613 | maxAnimFinish<=3598
  // 8 clips (3.1 cm), d = 2l (6.2 cm): EXACTLY 4 gold hits & 4 cyan misses!
  // --------------------------------------------------------------------------
  s20_tsitsiklis_paper_clips: (g, b) => {
    const intro = b.intro(0.5);
    const tAlg1 = onAt(b, 546, 56); // 546:choosing line spacing d equal to twice needle length l
    const tPlugIn = onAt(b, 828, 56); // 828:Plugging d equals two l into p equals two l over pi d
    const tCancel = onAt(b, 1031, 48); // 1031:cancels two l cleanly
    const tSwapAlg = onAt(b, 1159, 52); // 1159:leaving p equals one over pi
    const tRecip = onAt(b, 1495, 52); // 1495:taking the reciprocal of the hit fraction
    const tGridSpec = onAt(b, 1700, 56); // 1700:printed parallel grid 1882:3.1 cm
    const tClipSpec = onAt(b, 2190, 56); // 2190:everyday paper clips measuring 3.1 cm
    const tTallyHeader = onAt(b, 2436, 48); // 2440:Tossing eight paper clips
    const tHalfEq = onAt(b, 2944, 64); // 2944:giving an empirical probability of one half
    const tPiTwo = onAt(b, 3143, 64); // 3143:one half yielded an estimate for pi equal to two
    const tBallpark = onAt(b, 3425, 68); // 3448:right in the ballpark (finishes 3493 <= 3598!)

    // Top Algebra Simplification Stage (y = 96): strictly zero-spoiler 4-stage phaseSwap!
    //   Stage 0 (0..546):    MIT Classroom Overhead Demo
    //   Stage 1 (546..828):  d = 2l
    //   Stage 2 (828..1159): d = 2l => p = 2l / (pi (2l)) + cancellation slashes at 1031
    //   Stage 3 (1159..1495): d = 2l => p = 1/pi
    //   Stage 4 (1495..end): d = 2l => p = 1/pi <=> pi_hat = 1/p_hat + golden brace
    const [s0Out, s1In] = phaseSwap(tAlg1);
    const [s1Out, s2In] = phaseSwap(tPlugIn);
    const [s2Out, s3In] = phaseSwap(tSwapAlg);
    const [s3Out, s4In] = phaseSwap(tRecip);

    const aStage0 = intro * s0Out;
    const aStage1 = s1In * s1Out;
    const aStage2 = s2In * s2Out;
    const aStage3 = s3In * s3Out;
    const aStage4 = s4In;

    if (aStage0 > 0.01) {
      safeText(g, 'MIT Classroom Overhead Demo', 960, 96, 34, 'anchor', {
        color: P.gold,
        a: aStage0,
        weight: 700,
      });
    }
    if (aStage1 > 0.01) {
      g.tex(`\\textcolor{${P.lightCyan}}{d = 2\\ell}`, 960, 96, 44, 'formula', {
        color: P.white,
        a: aStage1,
        glow: 8,
      });
    }
    if (aStage2 > 0.01) {
      g.tex(
        `\\textcolor{${P.lightCyan}}{d = 2\\ell} \\;\\Longrightarrow\\; p = \\frac{2\\ell}{\\pi\\,(2\\ell)}`,
        960,
        96,
        42,
        'formula',
        {color: P.white, a: aStage2, glow: 8},
      );
      if (tCancel > 0.01) {
        const ca = tCancel * s2Out;
        g.line([1092, 82, 1138, 52], P.coral, 3.0, ca, false, false, false, 8);
        g.line([1104, 138, 1158, 106], P.coral, 3.0, ca, false, false, false, 8);
      }
    }
    if (aStage3 > 0.01) {
      g.tex(
        `\\textcolor{${P.lightCyan}}{d = 2\\ell} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{p = \\frac{1}{\\pi}}`,
        960,
        96,
        42,
        'formula',
        {color: P.white, a: aStage3, glow: 10},
      );
    }
    if (aStage4 > 0.01) {
      g.tex(
        `\\textcolor{${P.lightCyan}}{d = 2\\ell} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{p = \\frac{1}{\\pi}} \\;\\Longleftrightarrow\\; \\textcolor{${P.gold}}{\\hat{\\pi} = \\frac{1}{\\hat{p}}}`,
        960,
        96,
        42,
        'formula',
        {color: P.white, a: aStage4, glow: 10},
      );
      drawBrace(g, 1135, 1265, 152, {dir: 'down', depth: 11, color: P.gold, st: 1.9, a: aStage4, glow: 6});
    }

    // ========================================================================
    // LEFT/CENTER OVERHEAD PROJECTOR GRID (x in [155..1175], 4 lines, D=192 = 2*L)
    // ========================================================================
    const linesY = [228, 420, 612, 804] as const; // exact spacing D = 192 px (6.2 cm)
    const clipLen = 96; // exact length L = 96 px (3.1 cm => d = 2l!)
    const gx0 = 165;
    const gx1 = 1175;

    // Subtle overhead-projector corner ticks (zero g.rect()!)
    const corner = 24;
    const cA = intro * 0.55;
    g.line([gx0 - 14, 198, gx0 - 14 + corner, 198], P.gloss, 2.0, cA);
    g.line([gx0 - 14, 198, gx0 - 14, 198 + corner], P.gloss, 2.0, cA);
    g.line([gx1 + 14, 198, gx1 + 14 - corner, 198], P.gloss, 2.0, cA);
    g.line([gx1 + 14, 198, gx1 + 14, 198 + corner], P.gloss, 2.0, cA);
    g.line([gx0 - 14, 834, gx0 - 14 + corner, 834], P.gloss, 2.0, cA);
    g.line([gx0 - 14, 834, gx0 - 14, 834 - corner], P.gloss, 2.0, cA);
    g.line([gx1 + 14, 834, gx1 + 14 - corner, 834], P.gloss, 2.0, cA);
    g.line([gx1 + 14, 834, gx1 + 14, 834 - corner], P.gloss, 2.0, cA);

    for (const ly of linesY) {
      g.line([gx0, ly, gx1, ly], P.gloss, 2.0, intro * 0.72, false, false);
    }

    // Vertical spacing brace d = 6.2 cm on left margin
    if (tGridSpec > 0.01) {
      drawVerticalBrace(g, gx0 - 24, linesY[0], linesY[1], {
        dir: 'left',
        depth: 14,
        color: P.lightCyan,
        st: 2.0,
        a: tGridSpec,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.lightCyan}}{d}`, gx0 - 58, (linesY[0] + linesY[1]) * 0.5 - 16, 25, 'formula', {
        a: tGridSpec,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gloss}}{6.2\\text{ cm}}`, gx0 - 78, (linesY[0] + linesY[1]) * 0.5 + 18, 20, 'formula', {
        a: tGridSpec * 0.9,
      });
    }

    // Eight classroom paper clips: EXACTLY 4 crossing (gold) & 4 missing (cyan)!
    // Every clip length = 96px (half = 48px), lines at y = 228, 420, 612, 804
    const clips: {cx: number; cy: number; angle: number; cross: boolean; hitLineY: number; startF: number}[] = [
      {cx: 300, cy: 406, angle: 1.12, cross: true, hitLineY: 420, startF: 2445}, // Hit #1 (crosses 420)
      {cx: 448, cy: 324, angle: 0.24, cross: false, hitLineY: 0, startF: 2488}, // Miss #1 (mid 228..420)
      {cx: 618, cy: 245, angle: -1.18, cross: true, hitLineY: 228, startF: 2531}, // Hit #2 (crosses 228)
      {cx: 498, cy: 516, angle: -0.44, cross: false, hitLineY: 0, startF: 2574}, // Miss #2 (mid 420..612)
      {cx: 760, cy: 326, angle: 1.36, cross: false, hitLineY: 0, startF: 2617}, // Miss #3 (dist 98/94 >> 48)
      {cx: 855, cy: 625, angle: 0.92, cross: true, hitLineY: 612, startF: 2660}, // Hit #3 (crosses 612)
      {cx: 952, cy: 708, angle: 0.34, cross: false, hitLineY: 0, startF: 2703}, // Miss #4 (mid 612..804)
      {cx: 1038, cy: 432, angle: -0.88, cross: true, hitLineY: 420, startF: 2746}, // Hit #4 (crosses 420)
    ];

    for (const cl of clips) {
      const t = onAt(b, cl.startF, 36);
      if (t <= 0.01) continue;
      const curY = mix(cl.cy - 28, cl.cy, t);
      const curAng = mix(cl.angle - 0.35, cl.angle, t);
      const col = cl.cross ? P.gold : P.lightCyan;
      drawPaperClip(g, cl.cx, curY, clipLen, curAng, col, t, {
        st: cl.cross ? 3.5 : 2.9,
        glow: cl.cross ? 12 : 6,
        sheen: true,
      });
      if (cl.cross && t > 0.72) {
        const ra = ease((t - 0.72) / 0.28);
        const ix = cl.cx + (cl.hitLineY - cl.cy) / Math.tan(cl.angle);
        drawRing(g, ix, cl.hitLineY, 10, P.gold, {st: 2.2, a: ra * 0.92, glow: 12, segs: 24});
        drawGlowDot(g, ix, cl.hitLineY, 4.0, P.white, {a: ra * 0.85, glow: 8});
      }
    }

    // ========================================================================
    // RIGHT STAGE: Specimen Paper Clip (f=2190..2430) -> Live 8-Clip Tally (f=2440..)
    // ========================================================================
    g.line([1232, 200, 1232, 835], P.axis, 1.3, intro * 0.42, false, false, true);
    const rx = 1545;

    const [specOut, tallyIn] = phaseSwap(tTallyHeader);

    // Specimen 3.1 cm paper clip showcase before tosses start
    if (tClipSpec > 0.01 && specOut > 0.01) {
      const sa = tClipSpec * specOut;
      safeText(g, 'Improvised Paper Clip', rx, 265, 25, 'anchor', {color: P.gold, a: sa, weight: 700});
      drawPaperClip(g, rx, 378, 220, 0, P.gold, sa, {st: 4.5, glow: 14, sheen: true});
      drawBrace(g, rx - 110, rx + 110, 428, {dir: 'down', depth: 16, color: P.gold, st: 2.2, a: sa, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{\\ell = 3.1\\text{ cm}}`, rx, 480, 32, 'formula', {a: sa, glow: 8});
      g.tex(`\\textcolor{${P.lightCyan}}{d = 6.2\\text{ cm} = 2\\ell}`, rx, 560, 28, 'formula', {a: sa * 0.92});
    }

    // Live 8-clip classroom tally & piHat = 2 comparison
    if (tallyIn > 0.01) {
      safeText(g, 'MIT Classroom Tally (8 Clips)', rx, 240, 24, 'anchor', {
        color: P.gloss,
        a: tallyIn * 0.95,
        weight: 700,
      });

      // 8 synchronized status orbs (gold = crossing, cyan = miss)
      const orbStartX = 1328;
      const orbStep = 62;
      const orbY = 310;
      clips.forEach((cl, idx) => {
        const ox = orbStartX + idx * orbStep;
        const landedT = onAt(b, cl.startF + 18, 26);
        drawRing(g, ox, orbY, 15, P.axis, {st: 1.5, a: tallyIn * 0.45, glow: 0, segs: 20});
        if (landedT > 0.01) {
          const col = cl.cross ? P.gold : P.lightCyan;
          drawGlowDot(g, ox, orbY, 11 * landedT, col, {a: tallyIn * landedT, glow: cl.cross ? 12 : 6});
        }
        safeText(g, String(idx + 1), ox, orbY + 36, 20, 'number', {
          color: P.gloss,
          a: tallyIn * 0.65,
        });
      });

      // Empirical hit fraction 4/8 = 1/2
      if (tHalfEq > 0.01) {
        g.tex(
          `\\hat{p} = \\frac{\\textcolor{${P.gold}}{4}}{8} = \\textcolor{${P.green}}{\\frac{1}{2}}`,
          rx,
          446,
          40,
          'formula',
          {color: P.white, a: tallyIn * clamp(tHalfEq * 1.4), write: tHalfEq, glow: 8},
        );
      }

      // Inversion -> piHat = 2
      if (tPiTwo > 0.01) {
        drawCalloutArc(g, [rx - 95, 490], [rx - 95, 558], {
          bend: 0.28,
          color: P.gold,
          st: 2.2,
          a: tallyIn * tPiTwo,
          t: tPiTwo,
          glow: 6,
        });
        g.tex(
          `\\textcolor{${P.gold}}{\\hat{\\pi}} = \\frac{1}{1/2} = \\textcolor{${P.gold}}{2}`,
          rx,
          594,
          46,
          'formula',
          {color: P.white, a: tallyIn * clamp(tPiTwo * 1.4), write: tPiTwo, glow: 12},
        );
      }

      // Clean comparison number-line: 2 vs true pi = 3.14159
      if (tBallpark > 0.01) {
        const sx0 = 1310;
        const sx1 = 1780;
        const sy = 735;
        const toX = (v: number) => mix(sx0, sx1, (v - 1.5) / 2.5); // [1.5 .. 4.0]
        const x2 = toX(2.0);
        const xPi = toX(Math.PI);

        g.line([sx0, sy, sx1, sy], P.axis, 2.2, tallyIn * tBallpark * 0.85, true, false);
        // Connecting span between 2 and pi
        g.line([x2, sy, mix(x2, xPi, tBallpark), sy], P.gold, 3.2, tallyIn * tBallpark * 0.65, false, false, true);

        drawGlowDot(g, x2, sy, 8.5, P.gold, {a: tallyIn * tBallpark, glow: 14, main: true});
        g.tex(`\\textcolor{${P.gold}}{\\hat{\\pi}=2}`, x2, sy + 42, 24, 'formula', {a: tallyIn * tBallpark});

        drawGlowDot(g, xPi, sy, 8.5, P.green, {a: tallyIn * tBallpark, glow: 12, main: true});
        g.tex(`\\textcolor{${P.green}}{\\pi \\approx 3.14}`, xPi, sy + 42, 24, 'formula', {a: tallyIn * tBallpark});

        drawBrace(g, x2, xPi, sy - 16, {dir: 'up', depth: 12, color: P.gloss, st: 1.8, a: tallyIn * tBallpark * 0.85, glow: 0});
        safeText(g, 'Engineering Ballpark', (x2 + xPi) * 0.5, sy - 50, 21, 'gloss', {
          color: P.gloss,
          a: tallyIn * tBallpark * 0.92,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s21: Law of Large Numbers Buffon Convergence Theater
  // frames=3869 | speechFrames=3830 | maxAnimFinish<=3815
  // Left: Mini Buffon grid N=8 -> 100 -> 1,000 -> 10,000
  // Right: Live log-scale trace piHat_N locking steadily onto pi = 3.14159
  // --------------------------------------------------------------------------
  s21_lln_buffon_convergence: (g, b) => {
    const intro = b.intro(0.5);
    const tTwoHits = onAt(b, 1157, 48); // 1157:two hits out of eight -> 4
    const tThreeHits = onAt(b, 1357, 48); // 1357:three hits -> 2.67
    const tFourHits = onAt(b, 1506, 48); // 1506:four hits -> 2
    const tScaleSwap = onAt(b, 1915, 56); // 1915:unfolds when we scale upward
    const tTo100 = onAt(b, 2000, 480); // 2000..2480 -> N = 100 (2250:one hundred, 2497:hovers near 0.32)
    const tTo1000 = onAt(b, 2680, 320); // 2680..3000 -> N = 1,000 (2773:one thousand, 3013:around 3.14)
    const tTo10000 = onAt(b, 3120, 410); // 3120..3530 -> N = 10,000 (3130:ten thousand, 3472:3.14159)
    const tLockHalo = onAt(b, 3624, 68); // 3624:validating Buffon's exact integral (finishes 3692 <= 3815!)

    // Smooth piecewise log10(N) progression synchronized directly to narration milestones
    const log8 = Math.log10(8);
    const logN = log8 + (2.0 - log8) * tTo100 + (3.0 - 2.0) * tTo1000 + (4.0 - 3.0) * tTo10000;
    const curSample = sampleLlnTrace(logN);

    // Top Floating Header (mutually exclusive via phaseSwap)
    const [h1Out, h2In] = phaseSwap(tScaleSwap);
    if (intro > 0.01 && h1Out > 0.01) {
      safeText(g, 'Why Eight Trials Are Noisy', 960, 74, 30, 'anchor', {
        color: P.gold,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.01) {
      safeText(g, 'Law of Large Numbers · Buffon Convergence', 960, 74, 30, 'anchor', {
        color: P.gold,
        a: h2In,
        weight: 700,
      });
    }

    // ========================================================================
    // LEFT PANEL: Mini Buffon Grid (x in [100..750], y in [215..655])
    // ========================================================================
    safeText(g, 'Simulated Needle Drops', 425, 160, 23, 'anchor', {
      color: P.lightCyan,
      a: intro * 0.92,
      weight: 700,
    });
    for (const ly of S21_LINES_Y) {
      g.line([112, ly, 738, ly], P.gloss, 1.5, intro * 0.56, false, false);
    }

    // Render deterministic needles progressively as logN climbs (smooth fade per needle -> 0 hard cuts!)
    for (let i = 0; i < S21_NEEDLES.length; i++) {
      const nd = S21_NEEDLES[i];
      const na = i < 8 ? intro : ease((logN - nd.logThreshold) / 0.16);
      if (na <= 0.01) continue;
      const col = nd.cross ? P.gold : P.lightCyan;
      const dx = Math.cos(nd.angle) * S21_L * 0.5;
      const dy = Math.sin(nd.angle) * S21_L * 0.5;
      g.line(
        [nd.cx - dx, nd.cy - dy, nd.cx + dx, nd.cy + dy],
        col,
        i < 8 ? 2.8 : 1.7,
        na * (nd.cross ? 0.84 : 0.48),
        false,
        false,
        false,
        i < 8 && nd.cross ? 8 : 0,
      );
    }

    // Left-panel bottom readout (clean phaseSwap: coarse N=8 table -> live N & pHat)
    if (h1Out > 0.01) {
      g.tex(`\\textcolor{${P.gloss}}{\\text{Step size} = \\tfrac{1}{8}}`, 425, 720, 26, 'formula', {
        a: intro * h1Out * clamp(onAt(b, 770, 44)),
      });
      if (tTwoHits > 0.01) {
        g.tex(`\\tfrac{2}{8}\\!\\to\\!\\textcolor{${P.coral}}{4.00}`, 195, 795, 26, 'formula', {
          color: P.white,
          a: tTwoHits * h1Out,
        });
      }
      if (tThreeHits > 0.01) {
        g.tex(`\\tfrac{3}{8}\\!\\to\\!\\textcolor{${P.cyan}}{2.67}`, 425, 795, 26, 'formula', {
          color: P.white,
          a: tThreeHits * h1Out,
        });
      }
      if (tFourHits > 0.01) {
        g.tex(`\\tfrac{4}{8}\\!\\to\\!\\textcolor{${P.gold}}{2.00}`, 655, 795, 26, 'formula', {
          color: P.white,
          a: tFourHits * h1Out,
        });
      }
    }

    if (h2In > 0.01) {
      const nFmt = curSample.n.toLocaleString('en-US');
      g.tex(`N = \\textcolor{${P.cyan}}{${nFmt}}`, 155, 756, 32, 'formula', {
        color: P.white,
        a: h2In,
        align: 'left',
        glow: 6,
      });
      g.tex(`\\hat{p} = \\textcolor{${P.green}}{${curSample.pHat.toFixed(4)}}`, 445, 756, 32, 'formula', {
        color: P.white,
        a: h2In,
        align: 'left',
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gloss}}{\\tfrac{1}{\\pi} \\approx 0.3183}`, 425, 822, 24, 'formula', {
        a: h2In * 0.85,
      });
    }

    // Center vertical hairline divider
    g.line([795, 155, 795, 835], P.axis, 1.3, intro * 0.4, false, false, true);

    // ========================================================================
    // RIGHT PANEL: Log-Scale Convergence Trajectory (x in [895..1815], y in [225..735])
    // ========================================================================
    const ax = createAxes2D({
      x0: 895,
      x1: 1815,
      y0: 735,
      y1: 225,
      xRange: [0.75, 4.12],
      yRange: [1.6, 4.3],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [],
      yTicks: [2, 3, 4],
      gridAlpha: 0.1,
    });

    // Custom LaTeX x-ticks at 8, 100, 1000, 10000
    const xMilestones: [number, string][] = [
      [log8, '8'],
      [2.0, '100'],
      [3.0, '1{,}000'],
      [4.0, '10{,}000'],
    ];
    for (const [xv, lbl] of xMilestones) {
      const sx = ax.px(xv);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.8, intro * 0.85);
      g.line([sx, ax.y0, sx, ax.y1], P.axis, 1.0, intro * 0.12, false, false);
      g.tex(lbl, sx, ax.y0 + 34, 22, 'formula', {color: P.gloss, a: intro * 0.9});
    }
    safeText(g, 'Number of Needles (log scale)', 1355, 816, 22, 'gloss', {color: P.gloss, a: intro * 0.85});
    g.tex(`\\textcolor{${P.gold}}{\\hat{\\pi}_N}`, ax.x0 - 24, ax.y1 - 34, 28, 'formula', {a: intro * 0.95});

    // Golden horizontal asymptote horizon at true pi = 3.14159
    const yPi = ax.py(Math.PI);
    g.line([ax.x0, yPi, ax.x1, yPi], P.gold, 2.4, intro * 0.88, false, false, true, 8 + 4 * tLockHalo);
    g.tex(`\\textcolor{${P.gold}}{\\pi = 3.14159\\dots}`, ax.x1 - 8, yPi - 28, 23, 'formula', {
      a: intro * 0.94,
      align: 'right',
      glow: 8,
    });

    // Translucent shrinking 1/sqrt(N) convergence funnel around pi (enters as scaling starts)
    if (h2In > 0.01) {
      const envUpper: Point[] = [];
      const envLower: Point[] = [];
      const envSteps = 44;
      for (let i = 0; i <= envSteps; i++) {
        const lx = mix(log8, 4.0, i / envSteps);
        const nn = Math.pow(10, lx);
        const halfBand = Math.min(1.1, 4.6 / Math.sqrt(nn));
        envUpper.push([ax.px(lx), ax.py(Math.min(4.28, Math.PI + halfBand))]);
        envLower.push([ax.px(lx), ax.py(Math.max(1.62, Math.PI - halfBand))]);
      }
      g.poly([...envUpper, ...envLower.reverse()], {
        fill: P.green,
        fillAlpha: 0.09,
        a: h2In,
        st: 0,
        main: false,
      });
    }

    // Coarse N=8 discrete dots at x = log10(8) during first half
    const x8 = ax.px(log8);
    if (tTwoHits > 0.01 && h1Out > 0.01) {
      drawGlowDot(g, x8, ax.py(4.0), 7.5, P.coral, {a: tTwoHits * h1Out, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{4.00}`, x8 + 44, ax.py(4.0), 22, 'formula', {a: tTwoHits * h1Out});
    }
    if (tThreeHits > 0.01 && h1Out > 0.01) {
      drawGlowDot(g, x8, ax.py(2.667), 7.5, P.cyan, {a: tThreeHits * h1Out, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{2.67}`, x8 + 44, ax.py(2.667), 22, 'formula', {a: tThreeHits * h1Out});
    }
    drawGlowDot(g, x8, ax.py(2.0), 8.0, P.gold, {a: intro * mix(1, 0.55, h2In), glow: 12});

    // Live convergence trajectory polyline drawn up to current logN
    const tracePts: Point[] = [];
    for (const pt of S21_TRACE) {
      if (pt.logN <= logN) {
        tracePts.push([ax.px(pt.logN), ax.py(pt.piHat)]);
      } else {
        break;
      }
    }
    const headX = ax.px(curSample.logN);
    const headY = ax.py(curSample.piHat);
    if (tracePts.length >= 1) {
      tracePts.push([headX, headY]);
    }
    if (tracePts.length >= 2) {
      g.path(tracePts, P.cyan, 3.6, intro * 0.96, true, false, 10);
    }

    // Live glowing head beacon + synchronized numeric readout above right plot
    drawGlowDot(g, headX, headY, 8.5, P.gold, {a: intro, glow: 14, main: true});
    if (tLockHalo > 0.01) {
      drawRing(g, headX, headY, 18 * tLockHalo, P.gold, {st: 2.2, a: tLockHalo * 0.9, glow: 12, segs: 28});
    }
    g.tex(`\\textcolor{${P.gold}}{\\hat{\\pi}_N = ${curSample.piHat.toFixed(4)}}`, 1810, 160, 32, 'formula', {
      a: intro,
      align: 'right',
      glow: 10,
    });
  },

  // --------------------------------------------------------------------------
  // s22: Curse of 100 Dimensions (with 3D cinema3d 10x10x10 Cube Lattice!)
  // frames=4130 | speechFrames=4091 | maxAnimFinish<=4076
  // --------------------------------------------------------------------------
  s22_curse_of_100_dimensions: (g, b) => {
    const intro = b.intro(0.5);
    // Phase 1 (0..2525): Friendly 2D Buffon -> Intractable 100-fold Integral
    const t2DTag = onAt(b, 790, 52); // 790:only two variables
    const tComplex = onAt(b, 1435, 68); // 1435:integrand is far too intricate
    const tClimb = onAt(b, 1769, 64); // 1769:dimension climbs far beyond two
    const t100Fold = onAt(b, 2191, 86); // 2191:one hundred random variables -> 100-fold integral
    // Phase 2 (2530..4076): Deterministic Grid Explosion 1D -> 2D -> 3D cinema3d -> 100D (10^100)
    const tGridPhase = onAt(b, 2530, 58); // 2540:Try evaluating with standard deterministic computer grid
    const t1D = onAt(b, 2890, 62); // 2890:just ten sample points -> 3098:ten points in 1D
    const t2D = onAt(b, 3218, 56); // 3226:one hundred in two
    const t3D = onAt(b, 3282, 62); // 3286:one thousand in three
    const t3DSpin = onAt(b, 3282, 560); // smooth deterministic 3D orbit (settles f=3842 <= 4076)
    const t100D = onAt(b, 3422, 68); // 3422:ten to the one hundredth power
    const tAtoms = onAt(b, 3718, 58); // 3718:every atom in the observable universe
    const tCollapse = onAt(b, 3863, 72); // 3863:completely breaking deterministic numerical integration (finishes 3935 <= 4076!)

    const [p1Out, p2In] = phaseSwap(tGridPhase);

    // ========================================================================
    // PHASE 1: Friendly 2D Chalkboard Calculus vs. 100-Fold Integral
    // ========================================================================
    if (p1Out > 0.01) {
      safeText(g, 'From Two Dimensions to One Hundred', 960, 80, 32, 'anchor', {
        color: P.lightCyan,
        a: intro * p1Out,
        weight: 700,
      });

      // Left: Friendly 2D Buffon mini sine arch (x in [150..740], y in [260..625])
      const ax2 = createAxes2D({
        x0: 175,
        x1: 720,
        y0: 615,
        y1: 285,
        xRange: [0, Math.PI * 0.54],
        yRange: [0, 1.05],
      });
      drawAxes2D(g, ax2, {a: intro * p1Out * 0.88, gridAlpha: 0});
      drawShadedUnderCurve(g, ax2, th => 0.72 * Math.sin(th), 0, Math.PI * 0.5, P.gold, {
        fillAlpha: 0.24,
        a: intro * p1Out,
        steps: 56,
      });
      drawCurve2D(g, ax2, th => 0.72 * Math.sin(th), {
        color: P.gold,
        st: 3.6,
        a: intro * p1Out,
        xMin: 0,
        xMax: Math.PI * 0.5,
        glow: 10,
      });
      safeText(g, 'Buffon · 2 Variables', 448, 224, 24, 'anchor', {
        color: P.gold,
        a: intro * p1Out,
        weight: 700,
      });
      if (t2DTag > 0.01) {
        g.tex(
          `\\int_0^{\\pi/2}\\!\\!\\int_0^{\\frac{\\ell}{2}\\sin\\theta} \\frac{4}{\\pi d}\\,dx\\,d\\theta = \\textcolor{${P.gold}}{\\frac{2\\ell}{\\pi d}}`,
          448,
          718,
          30,
          'formula',
          {color: P.white, a: t2DTag * p1Out, glow: 8},
        );
      }

      // Transition streamlines sweeping toward 100D
      if (tClimb > 0.01) {
        drawCalloutArc(g, [760, 445], [965, 445], {
          bend: -0.18,
          color: P.coral,
          st: 2.8,
          a: tClimb * p1Out,
          t: tClimb,
          glow: 8,
        });
      }

      // Right: Intricate multi-ridge contour constellation + 100-fold integral
      if (tComplex > 0.01) {
        const cxR = 1415;
        const cyR = 425;
        // Concentric warped high-dimensional contour rings
        const ringRadii = [65, 118, 172, 228];
        ringRadii.forEach((rad, idx) => {
          const pts: Point[] = [];
          const segs = 72;
          for (let i = 0; i <= segs; i++) {
            const th = (i / segs) * Math.PI * 2;
            const warp = 1 + 0.16 * Math.cos(3 * th + idx * 0.7) + 0.11 * Math.sin(5 * th - idx * 0.5);
            pts.push([cxR + Math.cos(th) * rad * warp * 1.28, cyR + Math.sin(th) * rad * warp * 0.68]);
          }
          const col = idx === 0 ? P.coral : idx === 1 ? P.purple : P.cyan;
          g.path(pts, col, 2.2 - idx * 0.25, tComplex * p1Out * (0.85 - idx * 0.15), false, false, 8);
        });
        safeText(g, 'Physics & Statistics · High Dimension', cxR, 224, 24, 'anchor', {
          color: P.purple,
          a: tComplex * p1Out,
          weight: 700,
        });
      }

      if (t100Fold > 0.01) {
        g.tex(
          `\\int\\!\\cdots\\!\\int g(x_1, x_2, \\dots, x_{100})\\,dx_1 \\cdots dx_{100}`,
          1415,
          705,
          30,
          'formula',
          {color: P.white, a: clamp(t100Fold * 1.4) * p1Out, write: t100Fold, glow: 8},
        );
        drawBrace(g, 1170, 1264, 750, {dir: 'down', depth: 11, color: P.coral, st: 2.0, a: t100Fold * p1Out, glow: 6});
        g.tex(`\\textcolor{${P.coral}}{100\\text{ folds}}`, 1217, 788, 22, 'formula', {
          a: t100Fold * p1Out,
          glow: 6,
        });
      }
    }

    // ========================================================================
    // PHASE 2: Exponential Deterministic Grid Escalation (1D -> 2D -> 3D -> 100D)
    // ========================================================================
    if (p2In > 0.01) {
      safeText(g, 'Curse of Dimensionality · 10 Points / Axis', 960, 76, 30, 'anchor', {
        color: P.coral,
        a: p2In,
        weight: 700,
      });

      // --- Column 1: 1D Line (10 points, cx = 225) ---
      if (t1D > 0.01) {
        const a1 = p2In * t1D;
        const xL = 115;
        const xR = 335;
        const yM = 405;
        g.tex(`\\textcolor{${P.cyan}}{1\\text{D}}`, 225, 198, 30, 'formula', {a: a1, glow: 6});
        g.line([xL, yM, xR, yM], P.cyan, 2.6, a1 * 0.8, false, false, false, 6);
        for (let i = 0; i < 10; i++) {
          const sx = mix(xL, xR, i / 9);
          drawGlowDot(g, sx, yM, 5.5, P.cyan, {a: a1, glow: 10});
        }
        g.tex(`\\textcolor{${P.cyan}}{10^1 = 10}`, 225, 588, 30, 'formula', {a: a1, glow: 6});
      }

      // --- Column 2: 2D Square Lattice (10 x 10 = 100 points, cx = 590) ---
      if (t2D > 0.01) {
        const a2 = p2In * t2D;
        const xL = 480;
        const xR = 700;
        const yT = 295;
        const yB = 515;
        g.tex(`\\textcolor{${P.green}}{2\\text{D}}`, 590, 198, 30, 'formula', {a: a2, glow: 6});
        for (let i = 0; i < 10; i++) {
          const u = i / 9;
          const sx = mix(xL, xR, u);
          const sy = mix(yT, yB, u);
          g.line([sx, yT, sx, yB], P.green, 0.9, a2 * 0.28);
          g.line([xL, sy, xR, sy], P.green, 0.9, a2 * 0.28);
        }
        for (let i = 0; i < 10; i++) {
          const sx = mix(xL, xR, i / 9);
          for (let j = 0; j < 10; j++) {
            const sy = mix(yT, yB, j / 9);
            g.dot(sx, sy, 3.0, P.green, a2 * 0.92, false, 0);
          }
        }
        g.tex(`\\textcolor{${P.green}}{10^2 = 100}`, 590, 588, 30, 'formula', {a: a2, glow: 6});
      }

      // --- Column 3: 3D cinema3d Cube Lattice (10 x 10 x 10 = 1,000 points, cx = 1000) ---
      if (t3D > 0.01) {
        const a3 = p2In * t3D;
        g.tex(`\\textcolor{${P.gold}}{3\\text{D}}`, 1000, 198, 30, 'formula', {a: a3, glow: 6});

        const cam = makeCam3D({
          yaw: mix(-0.76, -0.34, t3DSpin),
          pitch: 0.44,
          dist: 5.5,
          cx: 1000,
          cy: 405,
          scale: 525,
          target: [0, 0, 0],
        });

        // 12 outer cube wireframe edges via drawCurve3D
        const s = 0.85;
        const corners: Vec3[] = [
          [-s, -s, -s],
          [s, -s, -s],
          [s, s, -s],
          [-s, s, -s],
          [-s, -s, s],
          [s, -s, s],
          [s, s, s],
          [-s, s, s],
        ];
        const edgePairs: [number, number][] = [
          [0, 1], [1, 2], [2, 3], [3, 0],
          [4, 5], [5, 6], [6, 7], [7, 4],
          [0, 4], [1, 5], [2, 6], [3, 7],
        ];
        for (const [i0, i1] of edgePairs) {
          drawCurve3D(g, cam, [corners[i0], corners[i1]], P.gold, {st: 1.8, a: a3 * 0.72, glow: 4});
        }

        // Genuine 10 x 10 x 10 = 1,000-vertex 3D lattice inside cube
        for (let ix = 0; ix < 10; ix++) {
          const x = mix(-s, s, ix / 9);
          for (let iy = 0; iy < 10; iy++) {
            const y = mix(-s, s, iy / 9);
            for (let iz = 0; iz < 10; iz++) {
              const z = mix(-s, s, iz / 9);
              const pr = cam.project([x, y, z]);
              if (!pr.visible) continue;
              const depthFade = clamp(1.15 - (pr.depth - 4.0) * 0.22);
              g.dot(pr.x, pr.y, 1.75, P.gold, a3 * depthFade * 0.86, false, 0);
            }
          }
        }
        g.tex(`\\textcolor{${P.gold}}{10^3 = 1{,}000}`, 1000, 588, 30, 'formula', {a: a3, glow: 6});
      }

      // --- Column 4: 100D Exponential Wall & Observable Universe Atoms (x in [1315..1825]) ---
      if (t100D > 0.01) {
        const a4 = p2In * t100D;
        const cx4 = 1570;
        g.tex(`\\textcolor{${P.coral}}{100\\text{D}}`, cx4, 198, 30, 'formula', {a: a4, glow: 8});

        const axE = createAxes2D({
          x0: 1345,
          x1: 1805,
          y0: 525,
          y1: 262,
          xRange: [0, 106],
          yRange: [0, 108],
        });
        drawAxes2D(g, axE, {a: a4 * 0.85, xTicks: [], yTicks: [], gridAlpha: 0});
        g.tex(`d`, axE.x1 + 32, axE.y0 + 2, 22, 'formula', {color: P.gloss, a: a4 * 0.9});
        g.tex(`\\log_{10} N`, axE.x0 - 8, axE.y1 - 36, 21, 'formula', {color: P.gloss, a: a4 * 0.9});

        // Shooting exponential log-line log10(10^d) = d
        const dMax = mix(3, 100, t100D);
        drawShadedUnderCurve(g, axE, d => d, 1, dMax, P.coral, {
          fillAlpha: 0.2,
          a: a4,
          steps: 40,
        });
        drawCurve2D(g, axE, d => d, {
          color: P.coral,
          st: 4.0,
          a: a4,
          xMin: 1,
          xMax: dMax,
          glow: 12,
          steps: 64,
        });
        const px100 = axE.px(dMax);
        const py100 = axE.py(dMax);
        drawGlowDot(g, px100, py100, 8.5, P.coral, {a: a4, glow: 14, main: true});

        // Observable universe atoms reference line at 10^80
        if (tAtoms > 0.01) {
          const y80 = axE.py(80);
          g.line([axE.x0, y80, axE.x1, y80], P.purple, 2.0, a4 * tAtoms * 0.9, false, false, true, 8);
          g.tex(`\\textcolor{${P.purple}}{10^{80}\\text{ atoms}}`, axE.x0 + 110, y80 - 22, 22, 'formula', {
            a: a4 * tAtoms,
            glow: 6,
          });
        }

        g.tex(`\\textcolor{${P.coral}}{10^{100}}`, cx4, 588, 38, 'formula', {a: a4, glow: 12});
      }

      // Bottom Payoff: Deterministic Grids Collapse
      if (tCollapse > 0.01) {
        const aC = p2In * tCollapse;
        drawBrace(g, 195, 1725, 650, {dir: 'down', depth: 18, color: P.coral, st: 2.3, a: aC, glow: 8});
        g.tex(
          `\\textcolor{${P.coral}}{10^{100}} \\;\\gg\\; \\textcolor{${P.purple}}{10^{80}} \\quad\\Longrightarrow\\quad \\text{Deterministic Grids Collapse}`,
          960,
          755,
          34,
          'formula',
          {color: P.white, a: clamp(aC * 1.4), write: aC, glow: 10},
        );
      }
    }
  },

  // --------------------------------------------------------------------------
  // s23: The Monte Carlo Method (High-Dimensional Random Sampling + O(1/sqrt(N)))
  // frames=4211 | speechFrames=4172 | maxAnimFinish<=4157
  // --------------------------------------------------------------------------
  s23_monte_carlo_integration: (g, b) => {
    const intro = b.intro(0.5);
    const tGridGhost = onAt(b, 596, 56); // 596:defeats both hand calculus and deterministic grids
    const tReinterp = onAt(b, 1037, 60); // 1037:Reinterpret that intractable integral as probability / expected value
    const tKillGrid = onAt(b, 1846, 60); // 1846:never march across 10^100 grid cells
    const tDartsStart = onAt(b, 2184, 48); // 2184:draw independent random samples
    const tTraceStart = onAt(b, 2460, 56); // 2465:simulated experiment thousands or millions of times
    const tAvgFormula = onAt(b, 3070, 76); // 3070:average the outcomes
    const tErrorLaw = onAt(b, 3392, 72); // 3392:sharp numerical estimate
    const tMcTitle = onAt(b, 3632, 56); // 3632:the Monte Carlo method
    const tFields = onAt(b, 4000, 62); // 4014:physics 4062:statistics 4117:computer science (finishes 4062 <= 4157!)

    // Top Floating Title (clean phaseSwap: Turning Around -> Monte Carlo Integration)
    const [tTopOut, tTopIn] = phaseSwap(tMcTitle);
    if (intro > 0.01 && tTopOut > 0.01) {
      safeText(g, 'Reversing the High-Dimensional Integral', 960, 64, 28, 'anchor', {
        color: P.lightCyan,
        a: intro * tTopOut,
        weight: 700,
      });
    }
    if (tTopIn > 0.01) {
      safeText(g, 'The Monte Carlo Method', 960, 64, 30, 'anchor', {
        color: P.gold,
        a: tTopIn,
        weight: 700,
      });
    }

    // Core Reinterpretation Formula (y = 148, well below y=64 title)
    if (tReinterp > 0.01) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\int_{D} g(\\mathbf{u})\\,d\\mathbf{u}} \\;=\\; \\textcolor{${P.purple}}{\\operatorname{Vol}(D)} \\cdot \\textcolor{${P.gold}}{\\mathbb{E}\\bigl[g(\\mathbf{U})\\bigr]}`,
        960,
        148,
        40,
        'formula',
        {color: P.white, a: clamp(tReinterp * 1.4), write: tReinterp, glow: 10},
      );
    }

    // ========================================================================
    // LEFT STAGE: Organic High-Dimensional Domain Silhouette & Random Dart Stream
    // (center S23_CX=505, S23_CY=515, zero g.rect()!)
    // ========================================================================
    const outerLoop = ellipsePts(S23_CX, S23_CY, 345, 232, 72);
    g.poly(outerLoop, {fill: P.purple, fillAlpha: 0.06, a: intro, st: 0, main: false});
    g.path(outerLoop, P.purple, 2.2, intro * 0.68, false, true, 6);
    g.tex(`\\textcolor{${P.purple}}{D \\subset \\mathbb{R}^{100}}`, 212, 290, 26, 'formula', {a: intro * 0.92, glow: 6});

    // Organic smooth closed target manifold A inside D
    const targetPts: Point[] = [];
    for (let i = 0; i <= 90; i++) {
      const th = (i / 90) * Math.PI * 2;
      const rad = organicTargetRadius(th);
      targetPts.push([S23_CX + Math.cos(th) * rad * 1.25, S23_CY + Math.sin(th) * rad * 0.92]);
    }
    g.poly(targetPts, {fill: P.gold, fillAlpha: 0.11, a: intro, st: 0, main: false});
    g.path(targetPts, P.gold, 2.8, intro * 0.86, true, false, 10);
    g.tex(`\\textcolor{${P.gold}}{\\text{Target } A}`, S23_CX + 185, S23_CY - 125, 24, 'formula', {a: intro * 0.92, glow: 6});

    // Fading coral deterministic grid (appears at f=596, dissolves away at f=1846!)
    const deadGridA = tGridGhost * (1 - tKillGrid);
    if (deadGridA > 0.01) {
      for (let i = -4; i <= 4; i++) {
        const vx = S23_CX + i * 68;
        const hy = S23_CY + i * 44;
        g.line([vx, S23_CY - 190, vx, S23_CY + 190], P.coral, 1.1, deadGridA * 0.36, false, false);
        g.line([S23_CX - 300, hy, S23_CX + 300, hy], P.coral, 1.1, deadGridA * 0.36, false, false);
      }
      safeText(g, 'Deterministic Grid Blocked', S23_CX, 792, 22, 'anchor', {
        color: P.coral,
        a: deadGridA * 0.92,
        weight: 700,
      });
    }

    // Independent random sample darts firing smoothly into D (f=2190..3400)
    let activeCount = 0;
    for (const d of S23_DARTS) {
      const dt = onAt(b, d.startFrame, 24);
      if (dt <= 0.01) continue;
      if (dt > 0.4) activeCount++;
      const col = d.inside ? P.gold : P.lightCyan;
      drawGlowDot(g, d.x, d.y, (d.inside ? 4.8 : 3.6) * dt, col, {
        a: dt * (d.inside ? 0.96 : 0.64),
        glow: d.inside ? 10 : 4,
        coreRatio: d.inside ? 0.36 : 0.15,
      });
    }

    // Crisp minimal legend beneath left domain once darts begin (cleanly after deadGridA fades out!)
    if (tDartsStart > 0.01) {
      drawGlowDot(g, 330, 795, 6.0, P.gold, {a: tDartsStart, glow: 10});
      safeText(g, 'Hit in A', 348, 795, 22, 'gloss', {color: P.gold, a: tDartsStart * 0.94, align: 'left', weight: 700});
      drawGlowDot(g, 525, 795, 5.2, P.lightCyan, {a: tDartsStart, glow: 6});
      safeText(g, 'Sample Outside', 543, 795, 22, 'gloss', {color: P.lightCyan, a: tDartsStart * 0.85, align: 'left'});
    }

    // Vertical subtle hairline divider
    g.line([922, 232, 922, 845], P.axis, 1.3, intro * 0.4, false, false, true);

    // ========================================================================
    // RIGHT STAGE: Empirical Mean Estimator & O(1/sqrt(N)) Convergence Plot
    // ========================================================================
    const rx = 1415;

    // Sample-average formula (y = 280)
    if (tAvgFormula > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{\\hat{I}_N} = \\frac{\\textcolor{${P.purple}}{\\operatorname{Vol}(D)}}{N}\\sum_{i=1}^{N} g(\\mathbf{U}_i)`,
        rx,
        282,
        36,
        'formula',
        {color: P.white, a: clamp(tAvgFormula * 1.4), write: tAvgFormula, glow: 8},
      );
    }

    // Convergence Plot (x in [1015..1815], y in [395..625])
    if (tTraceStart > 0.01) {
      const axR = createAxes2D({
        x0: 1015,
        x1: 1815,
        y0: 625,
        y1: 395,
        xRange: [0, 1.04],
        yRange: [0.18, 0.72],
      });
      drawAxes2D(g, axR, {
        a: tTraceStart * 0.9,
        xTicks: [],
        yTicks: [],
        gridAlpha: 0,
      });
      g.tex(`\\textcolor{${P.gold}}{\\hat{I}_N}`, axR.x0 - 24, axR.y1 - 12, 24, 'formula', {a: tTraceStart * 0.92});
      g.tex(`N`, axR.x1 + 32, axR.y0 + 2, 23, 'formula', {color: P.gloss, a: tTraceStart * 0.9});

      // True integral value horizon
      const trueVal = 0.435;
      const yTrue = axR.py(trueVal);
      g.line([axR.x0, yTrue, axR.x1, yTrue], P.green, 2.2, tTraceStart * 0.88, false, false, true, 8);
      g.tex(`\\textcolor{${P.green}}{\\text{True } I}`, axR.x1 - 6, yTrue - 24, 22, 'formula', {
        a: tTraceStart * 0.92,
        align: 'right',
        glow: 6,
      });

      // Shrinking O(1/sqrt(N)) envelope funnel
      const upEnv: Point[] = [];
      const loEnv: Point[] = [];
      for (let i = 0; i <= 40; i++) {
        const u = mix(0.03, 1.0, i / 40);
        const half = Math.min(0.24, 0.042 / Math.sqrt(u));
        upEnv.push([axR.px(u), axR.py(Math.min(0.71, trueVal + half))]);
        loEnv.push([axR.px(u), axR.py(Math.max(0.19, trueVal - half))]);
      }
      g.poly([...upEnv, ...loEnv.reverse()], {fill: P.purple, fillAlpha: 0.1, a: tTraceStart, st: 0, main: false});

      // Smoothly growing Monte Carlo trace locked to active dart count
      const traceProg = onAt(b, 2500, 960); // 2500..3460 synchronized with dart stream
      const maxIdx = Math.max(1, Math.floor(traceProg * (S23_MC_TRACE.length - 1)));
      const pts: Point[] = [];
      for (let i = 0; i <= maxIdx; i++) {
        pts.push([axR.px(S23_MC_TRACE[i].u), axR.py(S23_MC_TRACE[i].est)]);
      }
      if (pts.length >= 2) {
        g.path(pts, P.gold, 3.4, tTraceStart * 0.96, true, false, 10);
        const last = pts[pts.length - 1];
        drawGlowDot(g, last[0], last[1], 7.5, P.gold, {a: tTraceStart, glow: 14, main: true});
      }
      g.tex(`\\text{Samples: } \\textcolor{${P.cyan}}{${Math.max(1, activeCount * 62)}}`, axR.x0 + 14, axR.y1 + 14, 22, 'formula', {
        color: P.gloss,
        a: tTraceStart * 0.9,
        align: 'left',
      });
    }

    // Dimension-independent convergence rate law (y = 716)
    if (tErrorLaw > 0.01) {
      g.tex(
        `\\text{Error} \\;=\\; \\textcolor{${P.green}}{\\mathcal{O}\\!\\left(\\frac{1}{\\sqrt{N}}\\right)} \\quad \\text{(independent of } d\\text{)}`,
        rx,
        716,
        30,
        'formula',
        {color: P.white, a: clamp(tErrorLaw * 1.4), write: tErrorLaw, glow: 8},
      );
    }

    // Three scientific pillars at bottom-right (y = 815, f=4000..4062 <= 4157)
    if (tFields > 0.01) {
      const pillars: [number, string, string][] = [
        [1085, 'Physics', P.cyan],
        [1370, 'Statistics', P.gold],
        [1685, 'Computer Science', P.green],
      ];
      for (const [px, lbl, col] of pillars) {
        drawGlowDot(g, px - 72, 815, 5.5, col, {a: tFields, glow: 10});
        safeText(g, lbl, px - 56, 815, 22, 'anchor', {color: col, a: tFields, align: 'left', weight: 700});
      }
    }
  },

  // --------------------------------------------------------------------------
  // s24: ARCHIVAL 300gsm COTTON-PAPER PLATE #2 (§3.4)
  // frames=4082 | speechFrames=3986
  // CRITICAL: ALL animations MUST settle STRICTLY BEFORE f = 2734 (0.67 * 4082)
  // Here the final cue tRightMC finishes at f = 2700 < 2734 -> 0 pixel shimmer!
  // --------------------------------------------------------------------------
  s24_buffon_montecarlo_plate: (g, b) => {
    const intro = b.intro(0.45); // settles f=27
    const tLeftDiag = onAt(b, 460, 60); // 462:left rests 4-step Buffon derivation (settles 520)
    const tStep1 = onAt(b, 894, 58); // 894:First define continuous sample space (settles 952)
    const tStep2 = onAt(b, 1457, 58); // 1457:Second express pure symmetry -> 4/(pi d) (settles 1515)
    const tStep3 = onAt(b, 1937, 58); // 1937:Third isolate crossing region beneath sine arch (settles 1995)
    const tStep4 = onAt(b, 2359, 60); // 2359:Fourth integrate over x then theta -> 2l/(pi d) (settles 2419)
    const tRightMC = onAt(b, 2610, 90); // Monte Carlo plate settles STRICTLY at f=2700 < 2734 (0 shimmer!)

    // Archival 300gsm warm cotton paper sheet strictly inside x in [110..1810], y in [74..854]
    const px = 110;
    const py = 74;
    const pw = 1700;
    const ph = 780;
    g.paper([px, py, pw, ph], intro, 604109);

    // Header & double booktabs top rule (100% PAPER_INK)
    safeText(g, 'Plate II  ·  Buffon’s Needle & Monte Carlo', px + 50, py + 52, 28, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Section 3.4', px + pw - 50, py + 52, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 46, px + pw - 46, py + 82, INK.carbon, {a: intro * 0.9, double: true});

    // ========================================================================
    // LEFT COLUMN: Buffon's Four-Step Derivation (px + 48 .. px + 930)
    // ========================================================================
    safeText(g, 'I. Buffon’s Needle  ·  Four-Step Derivation', px + 54, py + 118, 22, 'gloss', {
      color: INK.prussian,
      a: Math.max(intro * 0.75, tLeftDiag),
      align: 'left',
      weight: 700,
    });

    // Step (1): Continuous Sample Space (upper-left beside hand-inked sine arch)
    if (tStep1 > 0.01) {
      g.watercolor([px + 52, py + 144, 560, 86], INK.prussianWash, {a: tStep1 * 0.16, t: tStep1, seed: 11});
      safeText(g, '(1) Sample Space', px + 62, py + 166, 20, 'gloss', {
        color: INK.prussian,
        a: tStep1,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `x \\in \\bigl[0,\\,\\tfrac{d}{2}\\bigr], \\quad \\theta \\in \\bigl[0,\\,\\tfrac{\\pi}{2}\\bigr]`,
        px + 345,
        py + 204,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tStep1 * 1.4), write: tStep1, ink: 'fountain'},
      );
    }

    g.booktabsRule(px + 54, px + 610, py + 244, INK.faintRule, {a: tStep2 * 0.65, double: false});

    // Step (2): Uniform Independent Joint Density
    if (tStep2 > 0.01) {
      g.watercolor([px + 52, py + 258, 560, 88], INK.emeraldWash, {a: tStep2 * 0.16, t: tStep2, seed: 23});
      safeText(g, '(2) Uniform Independent Model', px + 62, py + 280, 20, 'gloss', {
        color: INK.emerald,
        a: tStep2,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `f_{X,\\Theta}(x,\\theta) = \\textcolor{${INK.emerald}}{\\frac{4}{\\pi d}}`,
        px + 345,
        py + 318,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tStep2 * 1.4), write: tStep2, ink: 'fountain'},
      );
    }

    // Hand-Inked Sine-Arch Diagram nestled cleanly in upper-right of Left Column (px + 655 .. px + 912)
    if (tLeftDiag > 0.01) {
      const sAx = createAxes2D({
        x0: px + 676,
        x1: px + 904,
        y0: py + 324,
        y1: py + 154,
        xRange: [0, Math.PI * 0.54],
        yRange: [0, 1.12],
      });
      const halfPi = Math.PI * 0.5;
      const sineFn = (th: number) => 0.72 * Math.sin(th);
      const pxPi2 = sAx.px(halfPi);
      const pyD2 = sAx.py(1.0);

      // Axes & dashed ceiling d/2
      g.inkLine([sAx.x0 - 4, sAx.y0, sAx.x1 + 8, sAx.y0], INK.carbon, {st: 1.8, a: tLeftDiag * 0.88, arrow: true, wobble: 0.35});
      g.inkLine([sAx.x0, sAx.y0 + 4, sAx.x0, sAx.y1 - 8], INK.carbon, {st: 1.8, a: tLeftDiag * 0.88, arrow: true, wobble: 0.35});
      g.inkLine([sAx.x0, pyD2, pxPi2, pyD2], INK.faintRule, {st: 1.2, a: tLeftDiag * 0.75, dashed: true, wobble: 0.25, wetTip: false});
      g.inkLine([pxPi2, sAx.y0, pxPi2, pyD2], INK.faintRule, {st: 1.2, a: tLeftDiag * 0.75, dashed: true, wobble: 0.25, wetTip: false});

      // Shaded Prussian wash under sine arch on Step 3
      if (tStep3 > 0.01) {
        drawShadedUnderCurve(g, sAx, sineFn, 0, halfPi, INK.prussianWash, {
          fillAlpha: 0.24,
          a: tStep3,
          steps: 36,
        });
      }

      // Hand-inked sine curve
      const segs = 28;
      for (let i = 0; i < segs; i++) {
        const thA = mix(0, halfPi, i / segs);
        const thB = mix(0, halfPi, (i + 1) / segs);
        g.inkLine(
          [sAx.px(thA), sAx.py(sineFn(thA)), sAx.px(thB), sAx.py(sineFn(thB))],
          INK.prussian,
          {st: 2.6, a: tLeftDiag * 0.96, wobble: 0.2, wetTip: false},
        );
      }

      g.tex(`\\tfrac{d}{2}`, sAx.x0 - 20, pyD2, 18, 'formula', {color: INK.sepia, a: tLeftDiag * 0.9, ink: 'fountain'});
      g.tex(`\\tfrac{\\pi}{2}`, pxPi2, sAx.y0 + 22, 18, 'formula', {color: INK.sepia, a: tLeftDiag * 0.9, ink: 'fountain'});
      g.tex(`\\theta`, sAx.x1 + 12, sAx.y0 + 4, 18, 'formula', {color: INK.carbon, a: tLeftDiag * 0.9, ink: 'fountain'});
      g.tex(`x`, sAx.x0 - 16, sAx.y1 - 8, 18, 'formula', {color: INK.carbon, a: tLeftDiag * 0.9, ink: 'fountain'});
    }

    g.booktabsRule(px + 54, px + 914, py + 368, INK.faintRule, {a: tStep3 * 0.65, double: false});

    // Step (3): Crossing Region Beneath Sine Arch
    if (tStep3 > 0.01) {
      g.watercolor([px + 286, py + 384, 622, 82], INK.ochreWash, {a: tStep3 * 0.16, t: tStep3, seed: 37});
      safeText(g, '(3) Crossing Event', px + 62, py + 425, 21, 'gloss', {
        color: INK.ochre,
        a: tStep3,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `X \\le \\textcolor{${INK.ochre}}{\\frac{\\ell}{2}\\sin\\Theta} \\qquad (\\ell < d)`,
        px + 600,
        py + 425,
        28,
        'formula',
        {color: INK.carbon, a: clamp(tStep3 * 1.4), write: tStep3, ink: 'fountain'},
      );
    }

    g.booktabsRule(px + 54, px + 914, py + 484, INK.faintRule, {a: tStep4 * 0.65, double: false});

    // Step (4): Double Integral -> Hero Result 2l / (pi d) & Special Case d = 2l -> 1/pi
    if (tStep4 > 0.01) {
      g.watercolor([px + 240, py + 504, 672, 164], INK.goldWash, {a: tStep4 * 0.24, t: tStep4, seed: 53});
      safeText(g, '(4) Evaluate', px + 62, py + 558, 21, 'gloss', {
        color: INK.vermilion,
        a: tStep4,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `P(\\text{cross}) = \\int_0^{\\pi/2}\\!\\!\\int_0^{\\frac{\\ell}{2}\\sin\\theta} \\frac{4}{\\pi d}\\,dx\\,d\\theta = \\textcolor{${INK.vermilion}}{\\frac{2\\ell}{\\pi d}}`,
        px + 576,
        py + 558,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tStep4 * 1.4), write: tStep4, ink: 'fountain'},
      );
      g.tex(
        `d = 2\\ell \\;\\Longrightarrow\\; P(\\text{cross}) = \\textcolor{${INK.prussian}}{\\frac{1}{\\pi}}`,
        px + 576,
        py + 634,
        24,
        'formula',
        {color: INK.sepia, a: tStep4, ink: 'fountain'},
      );
    }

    // Vertical faint archival margin divider
    g.inkLine([px + 946, py + 106, px + 946, py + ph - 92], INK.faintRule, {st: 1.4, a: intro * 0.55, wobble: 0.3});

    // ========================================================================
    // RIGHT COLUMN: Monte Carlo High-Dimensional Integration (px + 976 .. px + 1652)
    // Settles strictly by f = 2700 < 2734 -> 0 pixel shimmer across final third!
    // ========================================================================
    const rCx = px + 1316;

    safeText(g, 'II. Monte Carlo Integration', px + 978, py + 118, 22, 'gloss', {
      color: INK.iris,
      a: Math.max(intro * 0.75, tRightMC),
      align: 'left',
      weight: 700,
    });

    // Hand-Inked High-Dimensional Domain & Random Sample Scatter Sketch (y in [py+150..py+375])
    const dCx = rCx;
    const dCy = py + 262;
    const sketchA = Math.max(intro * 0.55, tRightMC);

    // Outer dashed domain ellipse D
    const outerE = ellipsePts(dCx, dCy, 240, 96, 44);
    for (let i = 0; i < outerE.length - 1; i += 2) {
      g.inkLine([outerE[i][0], outerE[i][1], outerE[i + 1][0], outerE[i + 1][1]], INK.faintRule, {
        st: 1.4,
        a: sketchA * 0.72,
        wobble: 0.25,
        wetTip: false,
      });
    }

    // Inner organic target contour A + soft ochre watercolor wash
    const innerPts: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      const rad = 78 + 15 * Math.cos(2 * th - 0.4) + 10 * Math.sin(3 * th + 0.6);
      innerPts.push([dCx + Math.cos(th) * rad * 1.35, dCy + Math.sin(th) * rad * 0.86]);
    }
    g.poly(innerPts, {fill: INK.ochreWash, fillAlpha: 0.2, a: sketchA, st: 0, main: false});
    for (let i = 0; i < innerPts.length - 1; i++) {
      g.inkLine([innerPts[i][0], innerPts[i][1], innerPts[i + 1][0], innerPts[i + 1][1]], INK.ochre, {
        st: 2.2,
        a: sketchA * 0.92,
        wobble: 0.2,
        wetTip: false,
      });
    }

    // Archival ink sample dots inside & outside A
    for (const pt of S24_MC_DOTS) {
      g.dot(dCx + pt.dx, dCy + pt.dy, pt.inside ? 3.8 : 3.0, pt.inside ? INK.vermilion : INK.prussian, sketchA * 0.9);
    }
    g.tex(`D \\subset \\mathbb{R}^n`, dCx - 224, dCy - 86, 20, 'formula', {
      color: INK.sepia,
      a: sketchA * 0.92,
      align: 'left',
      ink: 'fountain',
    });
    g.tex(`A`, dCx + 114, dCy - 66, 21, 'formula', {color: INK.ochre, a: sketchA * 0.95, ink: 'fountain'});

    g.booktabsRule(px + 978, px + pw - 50, py + 388, INK.faintRule, {a: tRightMC * 0.65, double: false});

    // Monte Carlo Equivalence Principle (settles strictly at f=2700 < 2734!)
    if (tRightMC > 0.01) {
      g.watercolor([px + 986, py + 402, 660, 146], INK.irisWash, {a: tRightMC * 0.16, t: tRightMC, seed: 71});
      g.tex(
        `\\int_D g(\\mathbf{u})\\,d\\mathbf{u} = \\operatorname{Vol}(D)\\,\\mathbb{E}\\bigl[g(\\mathbf{U})\\bigr]`,
        rCx,
        py + 432,
        24,
        'formula',
        {color: INK.carbon, a: clamp(tRightMC * 1.4), write: tRightMC, ink: 'fountain'},
      );
      g.tex(
        `\\approx \\textcolor{${INK.iris}}{\\frac{\\operatorname{Vol}(D)}{N}\\sum_{i=1}^{N} g(\\mathbf{U}_i)}`,
        rCx,
        py + 510,
        24,
        'formula',
        {color: INK.carbon, a: tRightMC, ink: 'fountain'},
      );

      g.booktabsRule(px + 978, px + pw - 50, py + 564, INK.faintRule, {a: tRightMC * 0.65, double: false});

      // Convergence Rate & High-Dimensional Takeaway
      g.watercolor([px + 1050, py + 634, 532, 12], INK.emeraldWash, {
        style: 'underline',
        a: tRightMC * 0.42,
        t: tRightMC,
        seed: 89,
      });
      g.tex(
        `\\text{Error} = \\textcolor{${INK.emerald}}{\\mathcal{O}\\bigl(N^{-1/2}\\bigr)} \\quad (\\text{independent of } n)`,
        rCx,
        py + 608,
        24,
        'formula',
        {color: INK.carbon, a: tRightMC, ink: 'fountain'},
      );
      safeText(g, 'Random simulation bypasses exponential grids', rCx, py + 670, 20, 'gloss', {
        color: INK.sepia,
        a: tRightMC * 0.92,
      });
    }

    // Bottom double booktabs rule & archival English textbook citation (y = 818 <= 838!)
    g.booktabsRule(px + 46, px + pw - 46, py + ph - 72, INK.carbon, {a: intro * 0.88, double: true});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.4', px + pw - 52, py + ph - 36, 20, 'source', {
      color: INK.sepia,
      a: ease(intro) * 0.9,
      align: 'right',
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
