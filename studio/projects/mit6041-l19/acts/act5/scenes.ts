import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  ease,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Exact Analytical Models & Pure-Geometry Helpers (Pure #000000, ZERO g.rect())
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** Exact normalized Gaussian PDF N(mu, sigma^2) with unit total area. */
function normalPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/**
 * Exact Binomial(n, p = 0.5) PMF table computed once via stable central-peak recurrence.
 * Used in s40 for exact two-sided sample-mean tail probabilities P(|f_hat - 0.5| >= eps)
 * and the exact Binomial sample-mean density curve.
 */
const BINOM_N = 1100;
const BINOM_PMF: Float64Array = (() => {
  const n = BINOM_N;
  const half = n >> 1;
  const arr = new Float64Array(n + 1);
  arr[half] = 1.0;
  let total = 1.0;
  for (let k = half; k < n; k++) {
    const nxt = arr[k] * ((n - k) / (k + 1));
    arr[k + 1] = nxt;
    const sym = n - (k + 1);
    arr[sym] = nxt;
    total += 2 * nxt;
    if (nxt < 1e-18) break;
  }
  const inv = 1 / total;
  for (let k = 0; k <= n; k++) arr[k] *= inv;
  return arr;
})();

/** Exact survival lookup S[d] = P(|Bin(n, 0.5) - n/2| >= d) for d = 0..n/2. */
const BINOM_TWO_TAIL: Float64Array = (() => {
  const half = BINOM_N >> 1;
  const surv = new Float64Array(half + 2);
  let acc = 0;
  for (let d = half; d >= 1; d--) {
    acc += BINOM_PMF[half + d] + BINOM_PMF[half - d];
    surv[d] = clamp(acc);
  }
  surv[0] = 1.0;
  return surv;
})();

/**
 * Continuous piecewise-linear interpolation of exact Binomial(1100, 0.5) two-sided tail
 * probability P(|f_hat - 0.5| >= eps). Exact at every lattice multiple d / 1100!
 */
function exactBinomialTwoTail(eps: number): number {
  const half = BINOM_N >> 1;
  const dReal = Math.max(0, Math.min(half, eps * BINOM_N));
  const d0 = Math.floor(dReal);
  const d1 = Math.min(half + 1, d0 + 1);
  const frac = dReal - d0;
  return mix(BINOM_TWO_TAIL[d0], BINOM_TWO_TAIL[d1], frac);
}

/** Smoothly interpolated Binomial(1100, 0.5) sample-mean density f_{f_hat}(x) scaled by n. */
function exactBinomialMeanDensity(x: number): number {
  const kReal = x * BINOM_N;
  if (kReal < 0 || kReal > BINOM_N) return 0;
  const k0 = Math.floor(kReal);
  const k1 = Math.min(BINOM_N, k0 + 1);
  const frac = kReal - k0;
  return mix(BINOM_PMF[k0], BINOM_PMF[k1], frac) * BINOM_N;
}

/** Deterministic 20x12 citizen mosaic (240 citizens: exact 48 = 20.0% Coke, 192 = 80.0% Pepsi). */
type CitizenNode = {
  col: number;
  row: number;
  isCoke: boolean;
  jitterX: number;
  jitterY: number;
};

const POP_COLS = 20;
const POP_ROWS = 12;
const POP_COKE_INDICES = new Set<number>([
  3, 8, 14, 18,
  21, 27, 33, 39,
  44, 49, 55, 58,
  62, 66, 71, 76,
  83, 88, 94, 97,
  101, 105, 112, 118,
  124, 129, 135, 139,
  142, 147, 153, 157,
  161, 168, 174, 179,
  183, 186, 191, 196,
  202, 208, 213, 219,
  225, 229, 234, 238,
]);

const CITIZENS: readonly CitizenNode[] = (() => {
  const list: CitizenNode[] = [];
  for (let r = 0; r < POP_ROWS; r++) {
    for (let c = 0; c < POP_COLS; c++) {
      const idx = r * POP_COLS + c;
      const h1 = Math.sin(idx * 12.9898 + 4.1414) * 43758.5453;
      const h2 = Math.sin(idx * 78.233 + 1.618) * 24634.6345;
      const jx = (h1 - Math.floor(h1) - 0.5) * 6.5;
      const jy = (h2 - Math.floor(h2) - 0.5) * 6.5;
      list.push({col: c, row: r, isCoke: POP_COKE_INDICES.has(idx), jitterX: jx, jitterY: jy});
    }
  }
  return list;
})();

/** Ten deterministic sampled respondents from CITIZENS (3 Coke = 1, 7 Pepsi = 0 -> f_hat = 0.30). */
const SAMPLED_INDICES: readonly number[] = [27, 51, 88, 106, 124, 149, 171, 192, 216, 231];

/** Smoothly shaded area beneath fn(x) over [xFrom, xTo] on Axes2D (ZERO g.rect()). */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.24,
    a = 1,
    steps = 64,
    lineColor,
    st = 2.8,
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
  if (a <= 0.006 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 4, Math.min(yBase, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, clamp(a * 0.96), true, false, glow);
    }
  }
}

/** Pure g.poly quadrilateral fill (ZERO g.rect()). */
function drawQuadFill(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.16,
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
  if (a <= 0.006 || Math.abs(x1 - x0) < 0.5 || Math.abs(y1 - y0) < 0.5) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill: color, fill2, fillAlpha, line, st, a: clamp(a), glow, main},
  );
}

/** Sleek proportional horizontal bar drawn via polygon + luminous top/cap edge (ZERO g.rect()). */
function drawPolyBar(
  g: Stage,
  x0: number,
  x1: number,
  yCenter: number,
  height: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.44,
    a = 1,
    glow = 10,
  }: {fill2?: string; fillAlpha?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.006 || x1 - x0 < 1.5) return;
  const yT = yCenter - height * 0.5;
  const yB = yCenter + height * 0.5;
  g.poly(
    [
      [x0, yT],
      [x1, yT],
      [x1, yB],
      [x0, yB],
    ],
    {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true},
  );
  g.line([x0, yT, x1, yT], color, 2.2, clamp(a * 0.95), false, true, false, glow);
  g.line([x1, yT, x1, yB], color, 2.8, clamp(a * 0.98), false, true, false, glow);
}

/** Dashed outline ghost footprint of a collapsed bar (ZERO g.rect(), ZERO arrowheads). */
function drawDashedBarGhost(
  g: Stage,
  x0: number,
  x1: number,
  yCenter: number,
  height: number,
  color: string,
  a = 1,
): void {
  if (a <= 0.008 || x1 - x0 < 4) return;
  const yT = yCenter - height * 0.5;
  const yB = yCenter + height * 0.5;
  g.line([x0, yT, x1, yT], color, 1.8, clamp(a), false, false, true, 0);
  g.line([x0, yB, x1, yB], color, 1.8, clamp(a), false, false, true, 0);
  g.line([x1, yT, x1, yB], color, 2.0, clamp(a), false, false, true, 0);
}

/** Crisp 3B1B triangular balance fulcrum with apex at (cx, tipY). */
function drawFulcrum(
  g: Stage,
  cx: number,
  tipY: number,
  size: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const h = size * 0.92;
  const halfW = size * 0.68;
  g.poly(
    [
      [cx, tipY + 1],
      [cx - halfW, tipY + h],
      [cx + halfW, tipY + h],
    ],
    {fill: color, fillAlpha: 0.36, line: color, st: 2.2, a: clamp(a), glow, main: true},
  );
  drawGlowDot(g, cx, tipY, 4.2, color, {a: clamp(a), glow});
}

/** Crisp vector checkmark inside a glowing ring. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 10}: {st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  drawRing(g, cx, cy, r, color, {st: 2.2, a: clamp(a * 0.9), glow});
  g.path(
    [
      [cx - r * 0.44, cy + r * 0.04],
      [cx - r * 0.1, cy + r * 0.38],
      [cx + r * 0.48, cy - r * 0.36],
    ],
    color,
    st,
    clamp(a),
    true,
    false,
    glow,
  );
}

/** Circular random-sampling reticle with four crisp crosshair ticks. */
function drawReticle(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {a = 1, glow = 12}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  drawRing(g, cx, cy, r, color, {st: 2.6, a: clamp(a), glow});
  const inner = r * 0.58;
  const outer = r * 1.38;
  g.line([cx - outer, cy, cx - inner, cy], color, 2.2, clamp(a * 0.9), false, false, false, glow * 0.6);
  g.line([cx + inner, cy, cx + outer, cy], color, 2.2, clamp(a * 0.9), false, false, false, glow * 0.6);
  g.line([cx, cy - outer, cx, cy - inner], color, 2.2, clamp(a * 0.9), false, false, false, glow * 0.6);
  g.line([cx, cy + inner, cx, cy + outer], color, 2.2, clamp(a * 0.9), false, false, false, glow * 0.6);
}

/** Vertical caliper measuring span [yTop, yBot] at horizontal position x. */
function drawVerticalCaliper(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  color: string,
  {jawW = 9, a = 1, st = 2.4, glow = 8}: {jawW?: number; a?: number; st?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || Math.abs(yBot - yTop) < 4) return;
  g.line([x, yTop, x, yBot], color, st, clamp(a), false, true, false, glow);
  g.line([x - jawW, yTop, x + jawW, yTop], color, st, clamp(a), false, true, false, glow);
  g.line([x - jawW, yBot, x + jawW, yBot], color, st, clamp(a), false, true, false, glow);
}

/** Smoothly shaded ribbon between upper curve fTop(x) and lower curve fBot(x) (ZERO g.rect()). */
function drawBetweenCurves(
  g: Stage,
  ax: Axes2D,
  fTop: (x: number) => number,
  fBot: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.2,
    a = 1,
    steps = 72,
  }: {fill2?: string; fillAlpha?: number; a?: number; steps?: number} = {},
): void {
  if (a <= 0.006 || xTo - xFrom <= 1e-4) return;
  const pts: Point[] = [];
  const yBase = ax.py(ax.yRange[0]);
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1, Math.min(yBase, ax.py(fTop(xv))));
    pts.push([ax.px(xv), sy]);
  }
  for (let i = steps; i >= 0; i--) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1, Math.min(yBase, ax.py(fBot(xv))));
    pts.push([ax.px(xv), sy]);
  }
  g.poly(pts, {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: false});
}

/** Crisp 3B1B lollipop PMF stem (vertical shaft + luminous cap dot). */
function drawStem(
  g: Stage,
  ax: Axes2D,
  xVal: number,
  yVal: number,
  color: string,
  {
    a = 1,
    st = 5.4,
    dotR = 7.6,
    glow = 12,
    grow = 1,
  }: {a?: number; st?: number; dotR?: number; glow?: number; grow?: number} = {},
): void {
  const gAmt = clamp(grow);
  if (a <= 0.006 || gAmt <= 0.006) return;
  const sx = ax.px(xVal);
  const sy0 = ax.py(ax.yRange[0]);
  const sy1 = mix(sy0, ax.py(yVal), gAmt);
  if (Math.abs(sy0 - sy1) > 1.5) {
    g.line([sx, sy0, sx, sy1], color, st, clamp(a * 0.95), false, true, false, glow * 0.7);
  }
  drawGlowDot(g, sx, sy1, dotR * Math.min(1, 0.45 + 0.55 * gAmt), color, {
    a: clamp(a),
    glow,
    core: P.white,
    coreRatio: 0.36,
    main: true,
  });
}

// ---------------------------------------------------------------------------
// Act 5 Scenes (s33..s40) — Polling Design: Coke vs. Pepsi, Two-Knob Contract,
// Chebyshev Catch, Worst-Case Variance Question (#3), 50,000 Shock, 3% Leverage,
// and Why Chebyshev Leaves Vast Slack Before the Central Limit Theorem
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s33: Polling Design — 100M Coke vs. Pepsi Mosaic, f vs. Random Variable f_hat
  // frames=3421, speechFrames=3382, holdFrames=0, maxAnimFinish<=3361
  // =========================================================================
  s33_polling_coke_pepsi_model: (g, b) => {
    const intro = b.intro(0.5);
    const tPopField = onAt(b, 355, 110); // SEG 02: "fraction of a national population"
    const tCokePepsi = onAt(b, 488, 90); // SEG 02: "prefers Coke over Pepsi"
    const tCallF = onAt(b, 644, 78); // SEG 03: "unknown true population fraction f"
    const tPop100M = onAt(b, 822, 84); // SEG 04: "twenty million out of one hundred million citizens"
    const tF02 = onAt(b, 1039, 78); // SEG 04: "then f equals zero point two"
    const tDetNum = onAt(b, 1231, 84); // SEG 05: "exact deterministic number sitting quietly"
    const tCantAll = windowAt(b, 1572, 1770, 48, 42); // SEG 06: "cannot interview one hundred million people"
    const tReticle = onAt(b, 1818, 340); // SEG 07: "pick a random sample of n people" (settles at 2158)
    const tXi = onAt(b, 1994, 84); // SEG 07: "Bernoulli indicator X sub i to respondent i"
    const tRecord10 = onAt(b, 2243, 90); // SEG 08: "Record one for each yes to Coke and zero for each no"
    const tFHatEq = onAt(b, 2636, 108); // SEG 09: "f hat equals X_1 + ... + X_n over n"
    const tFluct = onAt(b, 2760, 360); // SEG 09-10: repeated random draws of f_hat (settles at 3120)
    const tContrastF = onAt(b, 3192, 60); // SEG 10: "f is a number" (settles 3252)
    const tContrastFHat = onAt(b, 3265, 58); // SEG 10: "while f hat"
    const tRandVarLbl = onAt(b, 3334, 26); // SEG 10: "random variable" (settles 3360 <= 3361!)

    // ---- HEADER ----
    safeText(g, 'Polling Design  ·  Coke Versus Pepsi', 960, 52, 33, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Subtle vertical spine splitting Population Mosaic (left) & Estimator Mechanics (right)
    g.line([928, 120, 928, 728], P.axis, 1.2, intro * tPopField * 0.46, false, false, true);

    // ---- LEFT STAGE: 100-Million Citizen Dot-Mosaic (x = 104..874, y = 212..614) ----
    const gridX0 = 114;
    const gridY0 = 214;
    const cellW = 39.2;
    const cellH = 34.4;

    const citizenPos = (idx: number): Point => {
      const c = CITIZENS[idx];
      return [gridX0 + c.col * cellW + c.jitterX, gridY0 + c.row * cellH + c.jitterY];
    };

    if (tPopField > 0.005) {
      safeText(g, 'National Population', 490, 126, 25, 'anchor', {
        color: P.gloss,
        a: tPopField,
        weight: 700,
      });

      // Clean Coke vs Pepsi legend above dot mosaic (SEG 02)
      if (tCokePepsi > 0.005) {
        drawGlowDot(g, 336, 174, 7.2, P.orange, {a: tCokePepsi, glow: 12});
        safeText(g, 'Coke', 360, 174, 22, 'anchor', {align: 'left', color: P.gold, a: tCokePepsi, weight: 700});
        drawGlowDot(g, 566, 174, 7.2, P.cyan, {a: tCokePepsi, glow: 10});
        safeText(g, 'Pepsi', 590, 174, 22, 'anchor', {align: 'left', color: P.cyan, a: tCokePepsi, weight: 700});
      }

      const [aNeutral, aSplit] = crossfade(tCokePepsi);
      const sampledSet = new Set<number>();
      const numVisited = tReticle > 0.005 ? Math.floor(ease(tReticle) * SAMPLED_INDICES.length) : 0;
      for (let k = 0; k < numVisited; k++) sampledSet.add(SAMPLED_INDICES[k]);

      CITIZENS.forEach((c, idx) => {
        const wave = ease(clamp(tPopField * 1.45 - ((c.col + c.row) / (POP_COLS + POP_ROWS)) * 0.45));
        if (wave <= 0.008) return;
        const [px, py] = citizenPos(idx);
        const dimForSample = tReticle > 0.005 && !sampledSet.has(idx) ? mix(1.0, 0.44, clamp(tReticle * 1.8)) : 1.0;

        if (aNeutral > 0.008) {
          g.dot(px, py, 5.0 * wave, P.gloss, wave * aNeutral * 0.72 * dimForSample, false, 0);
        }
        if (aSplit > 0.008) {
          if (c.isCoke) {
            drawGlowDot(g, px, py, 6.2 * wave, P.orange, {
              a: wave * aSplit * dimForSample,
              glow: 10 * dimForSample,
              core: P.gold,
              coreRatio: 0.45,
            });
          } else {
            g.dot(px, py, 4.9 * wave, P.cyan, wave * aSplit * 0.78 * dimForSample, false, 4 * dimForSample);
          }
        }
      });

      // Sampling reticle gliding smoothly across 10 plucked respondents (SEG 07)
      if (tReticle > 0.005) {
        const uR = ease(tReticle);
        const fIdx = uR * (SAMPLED_INDICES.length - 1);
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(SAMPLED_INDICES.length - 1, i0 + 1);
        const segU = ease(fIdx - i0);
        const [xA, yA] = citizenPos(SAMPLED_INDICES[i0]);
        const [xB, yB] = citizenPos(SAMPLED_INDICES[i1]);
        const rx = mix(xA, xB, segU);
        const ry = mix(yA, yB, segU);

        // Glowing golden rings lingering on each sampled citizen (smooth ramp per node!)
        SAMPLED_INDICES.forEach((citIdx, k) => {
          const hitT = clamp((uR * SAMPLED_INDICES.length - k) * 2.2);
          if (hitT <= 0.008) return;
          const [sx, sy] = citizenPos(citIdx);
          const col = CITIZENS[citIdx].isCoke ? P.gold : P.lightCyan;
          drawRing(g, sx, sy, 12.5 * ease(hitT), col, {st: 2.2, a: ease(hitT) * 0.92, glow: 10});
        });

        // Reticle softly settles over the final plucked voter and dims smoothly after sampling completes
        const reticleA = clamp(tReticle * 4) * mix(1.0, 0.55, onAt(b, 2240, 72));
        drawReticle(g, rx, ry, 21, P.gold, {a: reticleA, glow: 14});
      }

      // Population count readout beneath mosaic (y = 684)
      const [fUnknownOut, pop100In] = phaseSwap(tPop100M);
      if (tCallF > 0.005 && fUnknownOut > 0.008) {
        g.tex(`\\text{True Fraction:}\\quad \\textcolor{${P.cyan}}{f}`, 490, 684, 30, 'formula', {
          color: P.white,
          a: clamp(tCallF * 1.4) * fUnknownOut,
          write: tCallF,
          glow: 10,
        });
      }
      if (pop100In > 0.008) {
        const [ratioOnlyOut, eq02In] = phaseSwap(tF02);
        if (ratioOnlyOut > 0.008) {
          g.tex(
            `\\textcolor{${P.gold}}{20\\,\\text{million}} \\;/\\; \\textcolor{${P.cyan}}{100\\,\\text{million}}`,
            490,
            684,
            29,
            'formula',
            {color: P.white, a: pop100In * ratioOnlyOut, glow: 8},
          );
        }
        if (eq02In > 0.008) {
          g.tex(
            `\\textcolor{${P.cyan}}{f} = \\frac{20\\,\\text{M}}{100\\,\\text{M}} = \\textcolor{${P.cyan}}{0.20}`,
            490,
            684,
            32,
            'formula',
            {color: P.white, a: pop100In * eq02In, glow: 12},
          );
        }
      }

      // Brief "Cannot Interview All 100M" overlay accent during SEG 06
      if (tCantAll > 0.008) {
        drawCross(g, 250, 728, 15, P.coral, {st: 3.0, a: tCantAll, glow: 10});
        safeText(g, 'Exhaustive Census Impossible', 508, 728, 22, 'anchor', {
          color: P.coral,
          a: tCantAll,
          weight: 700,
        });
      }
    }

    // ---- RIGHT STAGE: Proportion Axis (f vs. f_hat) + Bernoulli Indicators + Sample Mean ----
    const ax = createAxes2D({
      x0: 1004,
      x1: 1810,
      y0: 274,
      y1: 186,
      xRange: [0, 0.54],
      yRange: [0, 1],
    });

    if (tDetNum > 0.005) {
      safeText(g, 'Population Truth vs. Sample Estimate', 1406, 126, 25, 'anchor', {
        color: P.gold,
        a: tDetNum,
        weight: 700,
      });

      // Clean [0, 0.5] proportion line with exact 1:1 scale
      g.line([ax.x0, ax.y0, ax.x1 + 16, ax.y0], P.gloss, 2.4, tDetNum * 0.9, true, true);
      for (const tv of [0, 0.1, 0.2, 0.3, 0.4, 0.5]) {
        const tx = ax.px(tv);
        g.line([tx, ax.y0 - 5, tx, ax.y0 + 7], P.gloss, 1.7, tDetNum * 0.8);
        g.tex(tv === 0 ? '0' : tv.toFixed(1), tx, ax.y0 + 30, 20, 'formula', {color: P.gloss, a: tDetNum * 0.88});
      }

      // Immovable luminous cyan beacon pinned strictly at true f = 0.20
      const pxF = ax.px(0.2);
      g.line([pxF, 184, pxF, ax.y0], P.cyan, 2.6, tDetNum * 0.86, false, false, true, 8);
      drawFulcrum(g, pxF, ax.y0, 15, P.cyan, {a: tDetNum, glow: 12});
      drawGlowDot(g, pxF, ax.y0 - 24, 8.5, P.cyan, {a: tDetNum, glow: 16, main: true});
      g.tex(`\\textcolor{${P.cyan}}{f = 0.20}`, pxF, 166, 27, 'formula', {
        a: clamp(tDetNum * 1.4),
        write: tDetNum,
        glow: 12,
      });
    }

    // Repeated fluctuating golden f_hat draws along the same proportion axis (SEG 09-10, settles by 3120!)
    if (tFluct > 0.005) {
      const draws: readonly number[] = [0.3, 0.14, 0.25, 0.17, 0.23, 0.22];
      const uF = ease(tFluct);
      draws.forEach((val, idx) => {
        const dProg = ease(clamp(uF * draws.length - idx));
        if (dProg <= 0.008) return;
        const isLast = idx === draws.length - 1;
        const px = ax.px(val);
        const py = ax.y0 - 26 - (isLast ? 0 : (idx % 2) * 14);
        drawGlowDot(g, px, py, isLast ? 8.5 * dProg : 5.2 * dProg, P.gold, {
          a: dProg * (isLast ? 1.0 : 0.48),
          glow: isLast ? 14 : 6,
        });
      });

      const lastPx = ax.px(0.22);
      const lblA = onAt(b, 2860, 72);
      if (lblA > 0.005) {
        drawCalloutArc(g, [lastPx + 70, 188], [lastPx + 6, ax.y0 - 38], {
          bend: 0.22,
          color: P.gold,
          st: 2.2,
          a: lblA,
          t: lblA,
          arrow: true,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{\\hat{f}\\;\\text{(fluctuates)}}`, lastPx + 178, 176, 25, 'formula', {
          a: lblA,
          glow: 10,
        });
      }
    }

    // Bernoulli Respondent Stream X_1, ..., X_n -> {1, 0} (y = 398..500)
    if (tXi > 0.005) {
      const xStart = 1030;
      const xStep = 78;
      const yRow = 434;

      g.tex(`\\text{Random Sample of } \\textcolor{${P.gold}}{n} \\text{ Voters}`, 1406, 366, 24, 'formula', {
        color: P.gloss,
        a: tXi,
        glow: 6,
      });

      const [symOnly, valIn] = phaseSwap(tRecord10);
      SAMPLED_INDICES.forEach((citIdx, k) => {
        const itemT = ease(clamp(tXi * 1.6 - (k / SAMPLED_INDICES.length) * 0.55));
        if (itemT <= 0.008) return;
        const cx = xStart + k * xStep;
        const isCoke = CITIZENS[citIdx].isCoke;
        const col = isCoke ? P.gold : P.cyan;

        drawRing(g, cx, yRow, 24, col, {st: 2.2, a: itemT * 0.9, glow: isCoke ? 10 : 6});
        if (symOnly > 0.008) {
          g.tex(`X_{${k + 1}}`, cx, yRow, 20, 'formula', {color: P.white, a: itemT * symOnly});
        }
        if (valIn > 0.008) {
          g.tex(`\\textcolor{${col}}{${isCoke ? '1' : '0'}}`, cx, yRow, 25, 'formula', {
            a: itemT * valIn,
            glow: isCoke ? 10 : 6,
          });
        }
      });

      if (tRecord10 > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{X_i = 1}\\;\\text{(Coke)},\\qquad \\textcolor{${P.cyan}}{X_i = 0}\\;\\text{(Pepsi)}`,
          1406,
          496,
          24,
          'formula',
          {color: P.white, a: clamp(tRecord10 * 1.4), write: tRecord10, glow: 8},
        );
      }
    }

    // Hero Sample Fraction Equation (y = 618)
    if (tFHatEq > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{\\hat{f}} \\;=\\; \\frac{X_1 + X_2 + \\cdots + X_n}{n}`,
        1406,
        618,
        38,
        'formula',
        {color: P.white, a: clamp(tFHatEq * 1.4), write: tFHatEq, glow: 14},
      );
    }

    // ---- BOTTOM CONTRAST BAR (y = 758..832 << 885!): f (Number) vs. f_hat (Random Variable) ----
    if (tContrastF > 0.005) {
      g.line([150, 748, 1770, 748], P.axis, 1.3, tContrastF * 0.56, false, false, true);
      g.tex(`\\textcolor{${P.cyan}}{f}`, 340, 804, 38, 'formula', {a: tContrastF, glow: 14});
      safeText(g, 'Fixed Deterministic Number', 575, 804, 27, 'anchor', {
        color: P.cyan,
        a: tContrastF,
        weight: 700,
      });
    }
    if (tContrastFHat > 0.005) {
      g.line([928, 766, 928, 842], P.axis, 1.3, tContrastFHat * 0.56, false, false, true);
      g.tex(`\\textcolor{${P.gold}}{\\hat{f}}`, 1150, 804, 38, 'formula', {a: tContrastFHat, glow: 14});
    }
    if (tRandVarLbl > 0.005) {
      safeText(g, 'Fluctuating Random Variable', 1420, 804, 27, 'anchor', {
        color: P.gold,
        a: tRandVarLbl,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s34: Negotiating Accuracy (±0.01) & Confidence (95% / 0.05 Tail Cap)
  // frames=4161, speechFrames=4122, holdFrames=0, maxAnimFinish<=4101
  // =========================================================================
  s34_negotiating_accuracy_confidence: (g, b) => {
    const intro = b.intro(0.5);
    const tBossExact = onAt(b, 145, 78); // SEG 01: "report the exact value of f"
    const tImposs = onAt(b, 575, 78); // SEG 02: "knowing f exactly is impossible"
    const tRelax1 = onAt(b, 834, 96); // SEG 03: "within one percentage point of true f"
    const tEx040 = onAt(b, 1130, 84); // SEG 04: "if f equals zero point four zero"
    const tEx3941 = onAt(b, 1357, 84); // SEG 04: "between zero point three nine and zero point four one"
    const tCurve = onAt(b, 1634, 108); // SEG 05: "one percent guarantee cannot be promised with 100% certainty"
    const tTails = onAt(b, 1900, 96); // SEG 06: "Unlucky sampling could hand you unrepresentative voters"
    const tTwoSpecs = onAt(b, 2263, 84); // SEG 07: "two specifications: desired accuracy and desired confidence"
    const tEps001 = onAt(b, 2669, 84); // SEG 08: "epsilon equals zero point zero one"
    const tConf95 = onAt(b, 2892, 90); // SEG 09: "Confidence of ninety five percent"
    const tCap005 = onAt(b, 3067, 96); // SEG 09: "one minus zero point nine five or zero point zero five"
    const tMandate = onAt(b, 3367, 84); // SEG 10: "one clean mathematical inequality"
    const tLHS = onAt(b, 3649, 102); // SEG 11: "P(|f_hat - f| >= 0.01)"
    const tLock005 = onAt(b, 4027, 68); // SEG 11: "zero point zero five" (settles 4095 <= 4101!)

    // ---- HEADER ----
    safeText(g, 'Statistical Contract  ·  Accuracy and Confidence', 960, 52, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- TOP DEMAND SLOT (y = 128): Exact Demand -> Relaxed +-0.01 Window ----
    const [exactOut, relaxIn] = phaseSwap(tRelax1);
    if (tBossExact > 0.005 && exactOut > 0.008) {
      g.tex(`\\text{Boss's First Ask:}\\quad \\textcolor{${P.gold}}{\\hat{f}} = \\textcolor{${P.cyan}}{f}\\;\\text{(exact)}`, 960, 128, 34, 'formula', {
        color: P.white,
        a: clamp(tBossExact * 1.4) * exactOut,
        write: tBossExact,
        glow: 10,
      });
      if (tImposs > 0.005) {
        drawCross(g, 1345, 128, 22, P.coral, {st: 3.4, a: tImposs * exactOut, glow: 12});
        safeText(g, 'Impossible Without Full Census', 960, 184, 23, 'gloss', {
          color: P.coral,
          a: tImposs * exactOut,
          weight: 700,
        });
      }
    }
    if (relaxIn > 0.008) {
      g.tex(
        `\\text{Accuracy Window:}\\quad \\textcolor{${P.gold}}{|\\hat{f} - f| < 0.01} \\qquad (\\pm 1\\%)`,
        960,
        128,
        34,
        'formula',
        {color: P.white, a: relaxIn, glow: 10},
      );
    }

    // ---- CENTER HERO DISTRIBUTION & TWO-KNOB STAGE (x = 180..1740, y = 212..566) ----
    const ax = createAxes2D({
      x0: 196,
      x1: 1724,
      y0: 556,
      y1: 218,
      xRange: [0.365, 0.435],
      yRange: [0, 88],
    });
    const trueF = 0.4;
    const eps = 0.01;
    const sigma = 0.0051; // exact 95% mass inside [0.39, 0.41], 5.0% in twin outer tails!
    const pdf = (x: number) => normalPdf(x, trueF, sigma);

    const pxF = ax.px(trueF);
    const pxL = ax.px(trueF - eps);
    const pxR = ax.px(trueF + eps);

    // Base number line & fixed true f fulcrum
    const axisA = clamp(intro * 0.4 + tBossExact * 0.6);
    g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.4, axisA * 0.9, true, true);
    g.tex(`\\textcolor{${P.gold}}{\\hat{f}}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: axisA * 0.92});

    // True f pin at center (dim cyan dashed line softly behind 95% label once illuminated)
    drawFulcrum(g, pxF, ax.y0, 14, P.cyan, {a: axisA, glow: 10});
    const centerLineA = axisA * mix(0.72, 0.24, ease(tConf95));
    g.line([pxF, ax.y1 + 14, pxF, ax.y0], P.cyan, 2.0, centerLineA, false, false, true);

    // Center label swaps cleanly from f -> f = 0.40 on SEG 04
    const [fSymOut, f040In] = phaseSwap(tEx040);
    if (axisA > 0.005 && fSymOut > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{f}`, pxF, ax.y0 + 44, 28, 'formula', {a: axisA * fSymOut, glow: 10});
    }
    if (f040In > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{f = 0.40}`, pxF, ax.y0 + 44, 27, 'formula', {a: f040In, glow: 10});
    }

    // Golden Accuracy Corridor [f - 0.01, f + 0.01] expanding symmetrically (SEG 03)
    if (tRelax1 > 0.005) {
      const uR = ease(tRelax1);
      const curL = mix(pxF, pxL, uR);
      const curR = mix(pxF, pxR, uR);
      drawQuadFill(g, curL, ax.y1 + 24, curR, ax.y0, P.gold, {fillAlpha: 0.11, a: tRelax1});
      g.line([curL, ax.y1 + 24, curL, ax.y0], P.gold, 2.8, tRelax1 * 0.94, false, true, false, 10);
      g.line([curR, ax.y1 + 24, curR, ax.y0], P.gold, 2.8, tRelax1 * 0.94, false, true, false, 10);

      // Top brace measuring spatial accuracy window
      drawBrace(g, curL, curR, ax.y1 + 14, {dir: 'up', depth: 14, color: P.gold, st: 2.2, a: tRelax1, glow: 8});
      const [pmOut, epsLblIn] = phaseSwap(tEps001);
      if (pmOut > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\pm 0.01}`, pxF, ax.y1 - 24, 25, 'formula', {a: tRelax1 * pmOut, glow: 8});
      }
      if (epsLblIn > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\pm \\epsilon = \\pm 0.01}`, pxF, ax.y1 - 24, 26, 'formula', {
          a: epsLblIn,
          glow: 10,
        });
      }

      // Boundary tick labels: f - 0.01 -> 0.39 and f + 0.01 -> 0.41
      const [symBOut, numBIn] = phaseSwap(tEx3941);
      if (symBOut > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{f - 0.01}`, pxL, ax.y0 + 44, 23, 'formula', {a: tRelax1 * symBOut});
        g.tex(`\\textcolor{${P.gold}}{f + 0.01}`, pxR, ax.y0 + 44, 23, 'formula', {a: tRelax1 * symBOut});
      }
      if (numBIn > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{0.39}\\;\\scriptstyle{(f - 0.01)}`, pxL, ax.y0 + 44, 22, 'formula', {
          a: numBIn,
          glow: 6,
        });
        g.tex(`\\textcolor{${P.gold}}{0.41}\\;\\scriptstyle{(f + 0.01)}`, pxR, ax.y0 + 44, 22, 'formula', {
          a: numBIn,
          glow: 6,
        });
      }
    }

    // Sampling Distribution Curve of f_hat (SEG 05) + Twin Coral Error Tails (SEG 06) + 95% Interior (SEG 09)
    if (tCurve > 0.005) {
      const [cyanCore, greenCore] = crossfade(tConf95);
      if (cyanCore > 0.008) {
        drawShadedArea(g, ax, pdf, trueF - eps, trueF + eps, P.cyan, {
          fillAlpha: 0.16,
          a: tCurve * cyanCore,
          steps: 56,
        });
      }
      if (greenCore > 0.008) {
        drawShadedArea(g, ax, pdf, trueF - eps, trueF + eps, P.green, {
          fillAlpha: 0.24,
          a: tCurve * greenCore,
          steps: 56,
        });
      }
      drawCurve2D(g, ax, pdf, {
        xMin: 0.368,
        xMax: 0.432,
        color: P.cyan,
        st: 3.6,
        a: tCurve * 0.94,
        t: tCurve,
        glow: 10,
        steps: 112,
      });

      // 95% confidence glowing interior readout inside the bell (SEG 09)
      if (tConf95 > 0.005) {
        g.tex(`\\textcolor{${P.green}}{95\\%}`, pxF, 434, 42, 'formula', {
          a: clamp(tConf95 * 1.4),
          write: tConf95,
          glow: 14,
        });
        safeText(g, 'Confidence', pxF, 488, 21, 'anchor', {color: P.green, a: tConf95 * 0.92, weight: 700});
      }
    }

    if (tTails > 0.005) {
      drawShadedArea(g, ax, pdf, 0.368, trueF - eps, P.coral, {
        fillAlpha: 0.64,
        a: tTails,
        steps: 32,
        lineColor: P.coral,
        st: 3.0,
        glow: 12,
      });
      drawShadedArea(g, ax, pdf, trueF + eps, 0.432, P.coral, {
        fillAlpha: 0.64,
        a: tTails,
        steps: 32,
        lineColor: P.coral,
        st: 3.0,
        glow: 12,
      });

      // Twin curved callout arcs pointing to both coral error tails
      drawCalloutArc(g, [pxL - 170, 386], [pxL - 42, 514], {
        bend: -0.22,
        color: P.coral,
        st: 2.4,
        a: tTails,
        t: tTails,
        arrow: true,
        glow: 8,
      });
      drawCalloutArc(g, [pxR + 170, 386], [pxR + 42, 514], {
        bend: 0.22,
        color: P.coral,
        st: 2.4,
        a: tTails,
        t: tTails,
        arrow: true,
        glow: 8,
      });

      const [unluckyOut, capIn] = phaseSwap(tCap005);
      if (unluckyOut > 0.008) {
        safeText(g, 'Unlucky Tail', pxL - 188, 352, 22, 'anchor', {color: P.coral, a: tTails * unluckyOut, weight: 700});
        safeText(g, 'Unlucky Tail', pxR + 188, 352, 22, 'anchor', {color: P.coral, a: tTails * unluckyOut, weight: 700});
      }
      if (capIn > 0.008) {
        safeText(g, 'Left Error Tail', pxL - 188, 352, 23, 'anchor', {
          color: P.coral,
          a: capIn,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.coral}}{\\text{Both Tails Combined } \\le 0.05}`, pxR + 218, 348, 23, 'formula', {
          a: capIn,
          glow: 10,
        });
      }
    }

    // ---- LOWER CONTRACT STAGE (y = 650..842 << 885!): Two Knobs -> phaseSwap -> Hero Inequality ----
    g.line([160, 646, 1760, 646], P.axis, 1.3, tTwoSpecs * 0.5, false, false, true);

    const [knobsOut, heroIn] = phaseSwap(tMandate);

    // Sub-Phase A (SEG 07-09): Two-Knob Specification Breakdown
    if (tTwoSpecs > 0.005 && knobsOut > 0.008) {
      const aK = tTwoSpecs * knobsOut;
      g.line([960, 668, 960, 836], P.axis, 1.2, aK * 0.48, false, false, true);

      // Left Knob: Desired Accuracy
      drawRing(g, 286, 712, 19, P.gold, {st: 2.4, a: aK, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{1}`, 286, 712, 22, 'formula', {a: aK});
      safeText(g, 'Desired Accuracy', 518, 712, 26, 'anchor', {color: P.gold, a: aK, weight: 700});
      if (tEps001 > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{\\epsilon = 0.01} \\quad (\\pm 1\\%\\;\\text{margin})`, 530, 788, 30, 'formula', {
          color: P.white,
          a: aK * clamp(tEps001 * 1.4),
          write: tEps001,
          glow: 10,
        });
      }

      // Right Knob: Desired Confidence
      drawRing(g, 1188, 712, 19, P.green, {st: 2.4, a: aK, glow: 8});
      g.tex(`\\textcolor{${P.green}}{2}`, 1188, 712, 22, 'formula', {a: aK});
      safeText(g, 'Desired Confidence', 1438, 712, 26, 'anchor', {color: P.green, a: aK, weight: 700});
      if (tCap005 > 0.005) {
        g.tex(`\\textcolor{${P.green}}{95\\%} \\;\\Longrightarrow\\; \\text{Error} \\le \\textcolor{${P.coral}}{1 - 0.95 = 0.05}`, 1425, 788, 28, 'formula', {
          color: P.white,
          a: aK * clamp(tCap005 * 1.4),
          write: tCap005,
          glow: 10,
        });
      }
    }

    // Sub-Phase B (SEG 10-11): One Clean Mathematical Inequality Locking Boss's Mandate
    if (heroIn > 0.008) {
      safeText(g, 'Polling Engineering Mandate', 960, 692, 25, 'anchor', {
        color: P.gold,
        a: heroIn,
        weight: 700,
      });

      const [lhsOut, fullIn] = phaseSwap(tLock005);
      if (tLHS > 0.005 && lhsOut > 0.008) {
        g.tex(
          `\\text{Choose } \\textcolor{${P.cyan}}{n}:\\qquad \\textcolor{${P.coral}}{P\\bigl(|\\hat{f} - f| \\ge \\textcolor{${P.gold}}{0.01}\\bigr)}`,
          960,
          778,
          40,
          'formula',
          {color: P.white, a: heroIn * clamp(tLHS * 1.4) * lhsOut, write: tLHS, glow: 12},
        );
      }
      if (fullIn > 0.008) {
        g.tex(
          `\\text{Choose } \\textcolor{${P.cyan}}{n}:\\qquad \\textcolor{${P.coral}}{P\\bigl(|\\hat{f} - f| \\ge \\textcolor{${P.gold}}{0.01}\\bigr)} \\;\\le\\; \\textcolor{${P.coral}}{0.05}`,
          960,
          778,
          40,
          'formula',
          {color: P.white, a: heroIn * fullIn, glow: 14},
        );
        g.line([430, 830, 1490, 830], P.gold, 2.2, heroIn * fullIn * 0.78, false, false, false, 10);
      }
    }
  },

  // =========================================================================
  // s35: Applying Chebyshev to f_hat & Hitting the Unknown Variance Circular Catch
  // frames=3731, speechFrames=3692, holdFrames=0, maxAnimFinish<=3671
  // =========================================================================
  s35_polling_chebyshev_catch: (g, b) => {
    const intro = b.intro(0.5);
    const tChebBase = onAt(b, 128, 84); // SEG 01: "Chebyshev's inequality is the sole tail weapon"
    const tApply = onAt(b, 452, 78); // SEG 02: "apply it straight to our sample estimator f hat"
    const tMeanF = onAt(b, 808, 72); // SEG 03: "its mean is f"
    const tVarSig = onAt(b, 905, 84); // SEG 03: "its variance is sigma sub X squared over n"
    const tChebLHS = onAt(b, 1292, 90); // SEG 04: "P(|f_hat - f| >= 0.01)"
    const tChebRHS = onAt(b, 1592, 96); // SEG 05: "is at most sigma_X^2 / (n * 0.01^2)"
    const tCert005 = onAt(b, 2003, 90); // SEG 06: "at most 0.05 will certify our boss's specification"
    const tCatch = onAt(b, 2287, 84); // SEG 07: "Wait a second, strike an awkward circular catch"
    const tBernSub = onAt(b, 2762, 96); // SEG 08: "variance sigma_X^2 equals f(1 - f)"
    const tPulseWin = windowAt(b, 2900, 3610, 48, 72); // Finite pulse window -> 0 shimmer in final 60f!
    const tCircLoop = onAt(b, 3068, 108); // SEG 09: "f is the very unknown quantity we launched this poll to estimate"
    const tUpperHint = onAt(b, 3619, 50); // SEG 10: "conservative upper bound" (settles 3669 <= 3671!)

    // ---- HEADER (clean phaseSwap into Coral Alert on SEG 07) ----
    const [hdr1Out, hdr2In] = phaseSwap(tCatch);
    if (intro > 0.005 && hdr1Out > 0.008) {
      safeText(g, 'Applying Chebyshev to the Poll Estimator', 960, 52, 33, 'anchor', {
        color: P.cyan,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Wait  ·  The Unknown Variance Catch', 960, 52, 33, 'anchor', {
        color: P.coral,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- UPPER CONTEXT ROW (y = 136..242): General Chebyshev -> Estimator Moments ----
    if (tChebBase > 0.005) {
      const dimTop = mix(1.0, 0.56, ease(tChebRHS));
      g.tex(
        `\\text{Chebyshev:}\\quad P(|Y - \\mu| \\ge \\epsilon) \\;\\le\\; \\frac{\\operatorname{var}(Y)}{\\epsilon^2}`,
        960,
        136,
        30,
        'formula',
        {color: P.gloss, a: clamp(tChebBase * 1.4) * dimTop, write: tChebBase, glow: 6},
      );
    }

    // Moments strip (y = 228): mean = f (left) & variance = sigma_X^2 / n (right)
    if (tApply > 0.005) {
      g.line([210, 184, 1710, 184], P.axis, 1.2, tApply * 0.45, false, false, true);
    }
    if (tMeanF > 0.005) {
      g.tex(`\\mathbb{E}[\\textcolor{${P.gold}}{\\hat{f}}] \\;=\\; \\textcolor{${P.cyan}}{f}`, 560, 232, 32, 'formula', {
        color: P.white,
        a: clamp(tMeanF * 1.4),
        write: tMeanF,
        glow: 10,
      });
    }
    if (tVarSig > 0.005) {
      const [sigVarOut, bernVarIn] = phaseSwap(tBernSub);
      if (sigVarOut > 0.008) {
        g.tex(
          `\\operatorname{var}(\\textcolor{${P.gold}}{\\hat{f}}) \\;=\\; \\frac{\\textcolor{${P.gold}}{\\sigma_X^2}}{n}`,
          1340,
          232,
          32,
          'formula',
          {color: P.white, a: clamp(tVarSig * 1.4) * sigVarOut, write: tVarSig, glow: 10},
        );
      }
      if (bernVarIn > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\sigma_X^2} \\;=\\; \\textcolor{${P.coral}}{f(1 - f)}`,
          1340,
          232,
          34,
          'formula',
          {color: P.white, a: bernVarIn, glow: 12},
        );
      }
    }

    // ---- HERO DERIVATION CHAIN (y = 368): Strictly Disjoint phaseSwap Chain ----
    const [lhsOut, rhsIn] = phaseSwap(tChebRHS);
    const [rhsOut, certIn] = phaseSwap(tCert005);
    const [certOut, bernIn] = phaseSwap(tBernSub);

    if (tChebLHS > 0.005 && lhsOut > 0.008) {
      g.tex(
        `P\\bigl(|\\textcolor{${P.gold}}{\\hat{f}} - \\textcolor{${P.cyan}}{f}| \\ge 0.01\\bigr)`,
        960,
        368,
        42,
        'formula',
        {color: P.white, a: clamp(tChebLHS * 1.4) * lhsOut, write: tChebLHS, glow: 12},
      );
    }

    if (rhsIn > 0.008 && rhsOut > 0.008) {
      g.tex(
        `P\\bigl(|\\textcolor{${P.gold}}{\\hat{f}} - \\textcolor{${P.cyan}}{f}| \\ge 0.01\\bigr) \\;\\le\\; \\frac{\\textcolor{${P.gold}}{\\sigma_X^2}}{n\\,(0.01)^2}`,
        960,
        368,
        42,
        'formula',
        {color: P.white, a: rhsIn * rhsOut, glow: 12},
      );
    }

    if (certIn > 0.008 && certOut > 0.008) {
      g.tex(
        `P\\bigl(|\\textcolor{${P.gold}}{\\hat{f}} - \\textcolor{${P.cyan}}{f}| \\ge 0.01\\bigr) \\;\\le\\; \\frac{\\textcolor{${P.gold}}{\\sigma_X^2}}{n\\,(0.01)^2} \\;\\le\\; \\textcolor{${P.green}}{0.05}`,
        960,
        368,
        40,
        'formula',
        {color: P.white, a: certIn * certOut, glow: 14},
      );
    }

    if (bernIn > 0.008) {
      g.tex(
        `P\\bigl(|\\textcolor{${P.gold}}{\\hat{f}} - \\textcolor{${P.cyan}}{f}| \\ge 0.01\\bigr) \\;\\le\\; \\frac{\\textcolor{${P.coral}}{f(1 - f)}}{n\\,(0.01)^2} \\;\\le\\; \\textcolor{${P.green}}{0.05}`,
        960,
        368,
        40,
        'formula',
        {color: P.white, a: bernIn, glow: 14},
      );

      // Pulsing coral interrogation ring tightly framing the unknown numerator f(1 - f)!
      // Bounded pulse envelope tPulseWin guarantees 0 moving px in final 60+ frames!
      const ringCx = 1076;
      const ringCy = 334;
      const pulse = tPulseWin > 0.005 ? Math.sin((b.frame - 2900) * 0.14) * tPulseWin : 0;
      const rxBase = 76 + pulse * 5.5;
      const ryBase = 30 + pulse * 3.0;
      const ellPts: Point[] = [];
      for (let i = 0; i <= 40; i++) {
        const th = (i / 40) * Math.PI * 2;
        ellPts.push([ringCx + Math.cos(th) * rxBase, ringCy + Math.sin(th) * ryBase]);
      }
      g.path(ellPts, P.coral, 2.8, bernIn * (0.86 + 0.14 * Math.abs(pulse)), true, false, 14);
      g.tex(`\\textcolor{${P.coral}}{?}`, ringCx + 94, ringCy - 30, 30, 'formula', {
        a: bernIn,
        glow: 12,
      });
    }

    // ---- LOWER CIRCULAR DEPENDENCY DIAGRAM (y = 486..766 << 885!) ----
    if (tCircLoop > 0.005) {
      const aL = tCircLoop;
      g.line([180, 464, 1740, 464], P.axis, 1.2, aL * 0.45, false, false, true);

      const xLeft = 510;
      const xRight = 1410;
      const yMid = 626;

      // Left Circular Node: Goal — Estimate Unknown f
      drawRing(g, xLeft, yMid, 72, P.cyan, {st: 2.8, a: aL, glow: 12});
      safeText(g, 'Estimate', xLeft, yMid - 18, 22, 'anchor', {color: P.gloss, a: aL, weight: 700});
      g.tex(`\\textcolor{${P.cyan}}{f}`, xLeft, yMid + 22, 34, 'formula', {a: aL, glow: 12});

      // Right Circular Node: Compute Variance f(1 - f)
      drawRing(g, xRight, yMid, 72, P.coral, {st: 2.8, a: aL, glow: 12});
      safeText(g, 'Need', xRight, yMid - 18, 22, 'anchor', {color: P.gloss, a: aL, weight: 700});
      g.tex(`\\textcolor{${P.coral}}{f(1 - f)}`, xRight, yMid + 22, 26, 'formula', {a: aL, glow: 12});

      // Upper Curved Dependency Arc: apex ~y=530, label cleanly ABOVE at y=496!
      drawCalloutArc(g, [xLeft + 74, yMid - 34], [xRight - 74, yMid - 34], {
        bend: -0.11,
        color: P.gold,
        st: 3.0,
        a: aL,
        t: aL,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\text{Choose } \\textcolor{${P.gold}}{n} \\text{ via Chebyshev}`, 960, 496, 24, 'formula', {
        color: P.gold,
        a: aL,
        glow: 8,
      });

      // Lower Curved Return Arc: apex ~y=722, label cleanly BELOW at y=756!
      drawCalloutArc(g, [xRight - 74, yMid + 34], [xLeft + 74, yMid + 34], {
        bend: -0.11,
        color: P.coral,
        st: 3.0,
        a: aL,
        t: aL,
        arrow: true,
        glow: 10,
      });
      g.tex(`\\text{Requires knowing unknown } \\textcolor{${P.coral}}{f}`, 960, 756, 24, 'formula', {
        color: P.coral,
        a: aL,
        glow: 8,
      });

      // Central circular deadlock emblem
      drawRing(g, 960, yMid, 30, P.coral, {st: 2.4, a: aL * 0.9, glow: 10});
      safeText(g, 'Circular Catch', 960, yMid + 54, 21, 'gloss', {color: P.coral, a: aL * 0.92, weight: 700});
      g.tex(`\\textcolor{${P.coral}}{?}`, 960, yMid, 32, 'formula', {a: aL, glow: 12});
    }

    // ---- ESCAPE HINT (SEG 10: Conservative Upper Bound — ZERO spoiler of 1/4!) ----
    if (tUpperHint > 0.005) {
      g.tex(
        `\\text{Escape:}\\quad \\text{Replace } \\textcolor{${P.coral}}{f(1 - f)} \\text{ with a } \\textcolor{${P.green}}{\\text{Conservative Upper Bound}}`,
        960,
        826,
        29,
        'formula',
        {color: P.white, a: clamp(tUpperHint * 1.4), write: tUpperHint, glow: 12},
      );
    }
  },

  // =========================================================================
  // s36: Question Hold #3 — Worst-Case Maximum of Bernoulli Variance f(1 - f)
  // kind=question | frames=3377 | speechFrames=3377 | holdFrames=180
  // ZERO-DEFECT FREEZE PARITY WITH s23:
  // - bLock freezes 100% at freezeF = 3362 (row.frames - 15) -> 0 moving px across 180f hold!
  // - Uniform P.gold option rings (1/2, 1/4, 1) -> ZERO spoilers, ZERO highlight on 1/4!
  // - (860..1060, 760..895) AND y = 885..1080 100% SPOTLESS #000000!
  // =========================================================================
  s36_worst_case_bernoulli_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3362: 100% frozen before speechEnd & across all 180 holdFrames!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tWorst = onAt(bLock, 308, 84); // SEG 01: "we take a worst case bound"
    const tReplace = onAt(bLock, 589, 84); // SEG 02: "largest possible value keeps Chebyshev true for every f"
    const tParabola = onAt(bLock, 998, 120); // SEG 03: "smooth cyan parabola plotted across f from 0 to 1"
    const tRoot0 = onAt(bLock, 1279, 84); // SEG 04: "At f = 0, nobody chooses Coke, variance vanishes"
    const tRoot1 = onAt(bLock, 1622, 84); // SEG 05: "At f = 1, everyone chooses Coke, variance drops back to 0"
    const tSymmetry = onAt(bLock, 1934, 96); // SEG 06: "By exact symmetry, arch reaches lone golden summit"
    const tMidHalf = onAt(bLock, 2220, 66); // SEG 06: "midpoint f equals one half"
    const tPulseWin = windowAt(bLock, 2099, 3260, 48, 80); // Damped beacon pulse, settles cleanly before freezeF!
    const tEvalCue = onAt(bLock, 2364, 84); // SEG 07: "Evaluate f(1 - f) right at that symmetric midpoint"
    const tAsk = onAt(bLock, 2900, 90); // SEG 08-09: "what is the worst case maximum f(1 - f) can ever reach"
    const tOptA = onAt(bLock, 3228, 38); // SEG 09: "one half" (settles 3266)
    const tOptB = onAt(bLock, 3286, 38); // SEG 09: "one fourth" (settles 3324)
    const tOptC = onAt(bLock, 3341, 21); // SEG 09: "or one" (settles 3362 === freezeF!)

    // ---- HEADER ----
    safeText(g, 'Pause and Predict  ·  Worst-Case Bernoulli Variance', 960, 52, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER CONTEXT STRIP (y = 120, strictly clear of parabola!) ----
    if (tWorst > 0.005) {
      g.tex(`\\text{Valid } \\forall\\,\\textcolor{${P.cyan}}{f \\in [0, 1]}:\\quad \\textcolor{${P.green}}{95\\%\\;\\text{Confidence}}`, 430, 120, 25, 'formula', {
        color: P.white,
        a: clamp(tWorst * 1.4),
        write: tWorst,
        glow: 8,
      });
    }
    if (tReplace > 0.005) {
      g.tex(`\\sigma_X^2 = \\textcolor{${P.cyan}}{f(1 - f)} \\;\\le\\; \\textcolor{${P.gold}}{\\max_{0 \\le f \\le 1} f(1 - f)}`, 1440, 120, 26, 'formula', {
        color: P.white,
        a: clamp(tReplace * 1.4),
        write: tReplace,
        glow: 8,
      });
    }

    // ---- HERO VARIANCE PARABOLA STAGE (y = 184..480 << 562!) ----
    // ZERO y-axis numeric spoiler ticks (only origin 0 and neutral golden ? at summit height!)
    const ax = createAxes2D({
      x0: 420,
      x1: 1500,
      y0: 440,
      y1: 184,
      xRange: [-0.08, 1.08],
      yRange: [0, 0.31],
    });
    const vf = (f: number) => f * (1 - f);
    const px0 = ax.px(0);
    const pxHalf = ax.px(0.5);
    const px1 = ax.px(1);
    const pyPeak = ax.py(0.25);

    if (tParabola > 0.005) {
      // Clean axes without any numerical y-ticks (ZERO spoiler of 0.25!)
      g.line([ax.x0, ax.y0, ax.x1 + 22, ax.y0], P.gloss, 2.4, tParabola * 0.9, true, true);
      g.line([px0, ax.y0, px0, ax.y1 - 14], P.gloss, 2.4, tParabola * 0.9, true, true);
      g.tex(`\\textcolor{${P.gloss}}{f}`, ax.x1 + 48, ax.y0, 26, 'formula', {a: tParabola * 0.92});
      g.tex(`\\textcolor{${P.cyan}}{v(f) = f(1 - f)}`, px0 - 16, ax.y1 - 18, 25, 'formula', {
        align: 'right',
        a: tParabola * 0.95,
        glow: 8,
      });

      // Shaded cyan interior under parabola & glowing cyan arch sweeping 0 -> 1
      const fEnd = mix(0, 1, ease(tParabola));
      drawShadedArea(g, ax, vf, 0, fEnd, P.cyan, {fillAlpha: 0.16, a: tParabola, steps: 72});
      drawCurve2D(g, ax, vf, {
        xMin: 0,
        xMax: 1,
        color: P.cyan,
        st: 4.0,
        a: tParabola * 0.96,
        t: tParabola,
        glow: 12,
        steps: 96,
      });
    }

    // Root dot at f = 0 (SEG 04)
    if (tRoot0 > 0.005) {
      drawGlowDot(g, px0, ax.y0, 8.2, P.cyan, {a: tRoot0, glow: 14, main: true});
      drawRing(g, px0, ax.y0, 14, P.cyan, {st: 2.0, a: tRoot0 * 0.78, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{0}`, px0, ax.y0 + 34, 24, 'formula', {a: tRoot0});
      g.tex(`\\textcolor{${P.gloss}}{v(0) = 0}`, px0 - 24, ax.y0 - 38, 22, 'formula', {
        align: 'right',
        a: clamp(tRoot0 * 1.4),
        write: tRoot0,
        glow: 6,
      });
    }

    // Root dot at f = 1 (SEG 05)
    if (tRoot1 > 0.005) {
      drawGlowDot(g, px1, ax.y0, 8.2, P.cyan, {a: tRoot1, glow: 14, main: true});
      drawRing(g, px1, ax.y0, 14, P.cyan, {st: 2.0, a: tRoot1 * 0.78, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{1}`, px1, ax.y0 + 34, 24, 'formula', {a: tRoot1});
      g.tex(`\\textcolor{${P.gloss}}{v(1) = 0}`, px1 + 24, ax.y0 - 38, 22, 'formula', {
        align: 'left',
        a: clamp(tRoot1 * 1.4),
        write: tRoot1,
        glow: 6,
      });
    }

    // Exact Symmetry Axis & Neutral Pulsing Golden Summit Beacon at f = 1/2 (SEG 06)
    if (tSymmetry > 0.005) {
      const uS = ease(tSymmetry);
      const yCur = mix(ax.y0, pyPeak, uS);
      // Dashed vertical symmetry line (arrow: false!)
      g.line([pxHalf, ax.y0, pxHalf, yCur], P.gold, 2.4, tSymmetry * 0.88, false, false, true, 8);
      // Dashed horizontal height projection to y-axis (arrow: false!)
      const xProj = mix(pxHalf, px0, uS);
      g.line([pxHalf, pyPeak, xProj, pyPeak], P.gold, 2.2, tSymmetry * 0.82, false, false, true, 8);

      // Neutral golden height label "?" on y-axis (ZERO spoiler of 1/4!)
      drawGlowDot(g, px0, pyPeak, 5.2, P.gold, {a: tSymmetry, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{?}`, px0 - 26, pyPeak, 30, 'formula', {
        align: 'right',
        a: tSymmetry,
        glow: 12,
      });

      // Summit beacon with finite damped halo pulse (freezes 100% before freezeF!)
      const pulse = tPulseWin > 0.005 ? Math.sin((bLock.frame - 2099) * 0.13) * tPulseWin : 0;
      const haloR = 19 + pulse * 6.5;
      drawRing(g, pxHalf, pyPeak, haloR, P.gold, {st: 2.4, a: tSymmetry * (0.78 + 0.2 * Math.abs(pulse)), glow: 12});
      drawGlowDot(g, pxHalf, pyPeak, 9.2, P.gold, {a: tSymmetry, glow: 16, main: true});
      g.tex(`\\textcolor{${P.gold}}{?}`, pxHalf, pyPeak - 36, 30, 'formula', {
        a: tSymmetry,
        glow: 12,
      });
    }

    // Midpoint tick f = 1/2 revealed cleanly at SEG 06 ("f equals one half")
    if (tMidHalf > 0.005) {
      g.line([pxHalf, ax.y0 - 6, pxHalf, ax.y0 + 8], P.gold, 2.4, tMidHalf);
      g.tex(`\\textcolor{${P.gold}}{f = \\frac{1}{2}}`, pxHalf, ax.y0 + 36, 25, 'formula', {
        a: clamp(tMidHalf * 1.4),
        write: tMidHalf,
        glow: 10,
      });
    }

    // Neutral evaluation prompt right of parabola (SEG 07)
    if (tEvalCue > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{v\\!\\left(\\tfrac{1}{2}\\right) = \\; ?}`, 1368, 246, 29, 'formula', {
        a: clamp(tEvalCue * 1.4),
        write: tEvalCue,
        glow: 10,
      });
    }

    // ---- QUESTION FORMULA (y = 562, well above option rings & countdown zone!) ----
    if (tAsk > 0.005) {
      g.tex(
        `\\max_{0 \\le f \\le 1}\\; \\textcolor{${P.cyan}}{f(1 - f)} \\;=\\; \\textcolor{${P.gold}}{?}`,
        960,
        562,
        42,
        'formula',
        {color: P.white, a: clamp(tAsk * 1.4), write: tAsk, glow: 12},
      );
    }

    // ---- THREE COMPLETELY NEUTRAL, UNBIASED P.gold OPTION RINGS (y = 668 << 760!) ----
    // Lowest ring edge: 668 + 42 = 710 (+ glow 8 <= 734 << 760) -> (860..1060, 760..895) SPOTLESS #000000!
    const drawNeutralOption = (cx: number, tex: string, alpha: number) => {
      if (alpha <= 0.005) return;
      drawRing(g, cx, 668, 42, P.gold, {st: 2.8, a: alpha, glow: 8});
      g.tex(tex, cx, 668, 32, 'formula', {color: P.white, a: alpha, glow: 6});
    };
    drawNeutralOption(560, `\\frac{1}{2}`, tOptA);
    drawNeutralOption(960, `\\frac{1}{4}`, tOptB);
    drawNeutralOption(1360, `1`, tOptC);
  },

  // =========================================================================
  // s37: Summit Reveal (1/4), Emerald Ceiling & Solving for n = 50,000
  // frames=3592, speechFrames=3553, holdFrames=0, maxAnimFinish<=3532
  // =========================================================================
  s37_parabola_bound_and_50000: (g, b) => {
    const intro = b.intro(0.45);
    const tWin14 = onAt(b, 138, 78); // SEG 01: "summit of the variance parabola is one fourth"
    const tHalfMul = onAt(b, 392, 90); // SEG 02: "multiplying 1/2 by 1/2 gives exactly 1/4"
    const tCeiling = onAt(b, 844, 96); // SEG 03: "sigma_X^2 is at most one fourth"
    const tSub14 = onAt(b, 1111, 90); // SEG 04: "Substitute worst case 1/4 into Chebyshev's numerator"
    const tDenom4 = onAt(b, 1730, 90); // SEG 06: "at most 1 / (4n * 0.01^2)"
    const tTenM4 = onAt(b, 2000, 84); // SEG 07: "0.01^2 is 10^-4"
    const tSimp2500 = onAt(b, 2254, 84); // SEG 07: "simplifies neatly to 2500 / n"
    const tEnforce005 = onAt(b, 2546, 90); // SEG 08: "set 2500 / n <= 0.05"
    const tSolveStep = onAt(b, 2820, 84); // SEG 09: "yields n >= 2500 / 0.05"
    const tRoll50k = onAt(b, 3104, 96); // SEG 09: "which is fifty thousand" (settles 3200)
    const tCertify = onAt(b, 3415, 78); // SEG 10: "one percent ninety five percent contract" (settles 3493 <= 3532!)

    // ---- HEADER (zero premature spoiler of 50,000!) ----
    const [hdr1Out, hdr2In] = phaseSwap(tRoll50k);
    if (intro > 0.005 && hdr1Out > 0.008) {
      safeText(g, 'Worst-Case Bound  ·  Solving for Sample Size', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Chebyshev Certifies Fifty Thousand Voters', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // Subtle vertical divider separating Left Parabola Stage & Right Step-by-Step Algebra
    g.line([902, 122, 902, 836], P.axis, 1.3, intro * 0.48, false, false, true);

    // ---- LEFT STAGE (x = 96..864): Parabola Summit 1/4 & Emerald Ceiling ----
    const ax = createAxes2D({
      x0: 190,
      x1: 820,
      y0: 562,
      y1: 230,
      xRange: [-0.08, 1.08],
      yRange: [0, 0.31],
    });
    const vf = (f: number) => f * (1 - f);
    const px0 = ax.px(0);
    const pxHalf = ax.px(0.5);
    const px1 = ax.px(1);
    const pyPeak = ax.py(0.25);

    safeText(g, 'Worst-Case Variance Parabola', 488, 134, 24, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // Axes & cyan arch
    g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], P.gloss, 2.2, intro * 0.88, true, true);
    g.line([px0, ax.y0, px0, ax.y1 - 12], P.gloss, 2.2, intro * 0.88, true, true);
    g.tex(`\\textcolor{${P.gloss}}{f}`, ax.x1 + 40, ax.y0, 23, 'formula', {a: intro * 0.9});
    g.tex(`0`, px0, ax.y0 + 30, 21, 'formula', {color: P.gloss, a: intro * 0.88});
    g.tex(`\\textcolor{${P.gold}}{\\tfrac{1}{2}}`, pxHalf, ax.y0 + 32, 23, 'formula', {a: intro});
    g.tex(`1`, px1, ax.y0 + 30, 21, 'formula', {color: P.gloss, a: intro * 0.88});

    drawShadedArea(g, ax, vf, 0, 1, P.cyan, {fillAlpha: 0.16, a: intro, steps: 64});
    drawCurve2D(g, ax, vf, {xMin: 0, xMax: 1, color: P.cyan, st: 3.8, a: intro * 0.95, glow: 10, steps: 84});
    drawGlowDot(g, px0, ax.y0, 6.2, P.cyan, {a: intro, glow: 10});
    drawGlowDot(g, px1, ax.y0, 6.2, P.cyan, {a: intro, glow: 10});

    // Vertical symmetry dashed drop (arrow: false!)
    g.line([pxHalf, ax.y0, pxHalf, pyPeak], P.gold, 2.2, intro * 0.78, false, false, true, 6);

    // Emerald Universal Ceiling Line v(f) <= 1/4 sweeping across entire plot (SEG 03)
    if (tCeiling > 0.005) {
      const xCeilEnd = mix(ax.x0, ax.x1, ease(tCeiling));
      g.line([ax.x0, pyPeak, xCeilEnd, pyPeak], P.green, 3.4, tCeiling * 0.96, false, true, false, 14);
      g.tex(`\\textcolor{${P.green}}{v(f) = f(1 - f) \\le \\frac{1}{4}}`, 488, 188, 27, 'formula', {
        a: clamp(tCeiling * 1.4),
        write: tCeiling,
        glow: 12,
      });
    }

    // Summit ignition to radiant gold 1/4 (SEG 01)
    const [qOut, ans14In] = phaseSwap(tWin14);
    drawGlowDot(g, pxHalf, pyPeak, mix(8.5, 11.0, ease(tWin14)), P.gold, {a: intro, glow: 16, main: true});
    if (intro > 0.005 && qOut > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{?}`, px0 - 24, pyPeak, 28, 'formula', {align: 'right', a: intro * qOut, glow: 10});
    }
    if (ans14In > 0.008) {
      drawRing(g, pxHalf, pyPeak, 18, P.gold, {st: 2.6, a: ans14In, glow: 14});
      drawGlowDot(g, px0, pyPeak, 5.5, P.gold, {a: ans14In, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{\\frac{1}{4}}`, px0 - 24, pyPeak, 28, 'formula', {
        align: 'right',
        a: ans14In,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.gold}}{\\left(\\tfrac{1}{2},\\;\\tfrac{1}{4}\\right)}`, pxHalf + 114, pyPeak - 34, 24, 'formula', {
        a: ans14In,
        glow: 10,
      });
      drawCheckMark(g, pxHalf + 216, pyPeak - 34, 15, P.green, {st: 2.8, a: ans14In, glow: 10});
    }

    // Direct 1/2 * 1/2 = 1/4 verification beneath parabola (SEG 02)
    if (tHalfMul > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f = \\frac{1}{2}} \\;\\Longrightarrow\\; \\frac{1}{2} \\cdot \\frac{1}{2} \\;=\\; \\textcolor{${P.gold}}{\\frac{1}{4}}`,
        488,
        666,
        32,
        'formula',
        {color: P.white, a: clamp(tHalfMul * 1.4), write: tHalfMul, glow: 12},
      );
    }
    if (tCeiling > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{\\sigma_X^2 \\le \\frac{1}{4}} \\qquad (\\text{for every } f \\in [0, 1])`,
        488,
        758,
        28,
        'formula',
        {color: P.white, a: clamp(tCeiling * 1.4), write: tCeiling, glow: 10},
      );
    }

    // ---- RIGHT STAGE (x = 946..1856, rx = 1400): Step-by-Step phaseSwap Algebra -> n = 50,000 ----
    const rx = 1400;

    if (tSub14 > 0.005) {
      safeText(g, 'Chebyshev Sample-Size Derivation', rx, 134, 24, 'anchor', {
        color: P.gold,
        a: tSub14,
        weight: 700,
      });

      // Row 1 (y = 244): Substitute 1/4 -> 1 / (4n * 0.01^2)
      const [subOut, d4In] = phaseSwap(tDenom4);
      if (subOut > 0.008) {
        g.tex(
          `P\\bigl(|\\hat{f} - f| \\ge 0.01\\bigr) \\;\\le\\; \\frac{\\textcolor{${P.gold}}{1/4}}{n\\,(0.01)^2}`,
          rx,
          244,
          36,
          'formula',
          {color: P.white, a: clamp(tSub14 * 1.4) * subOut, write: tSub14, glow: 12},
        );
      }
      if (d4In > 0.008) {
        g.tex(
          `P\\bigl(|\\hat{f} - f| \\ge 0.01\\bigr) \\;\\le\\; \\frac{1}{\\textcolor{${P.gold}}{4n\\,(0.01)^2}}`,
          rx,
          244,
          36,
          'formula',
          {color: P.white, a: d4In, glow: 12},
        );
      }
    }

    // Row 2 (y = 368): (0.01)^2 = 10^-4 -> simplifies cleanly to 2500 / n
    if (tTenM4 > 0.005) {
      const [tenOut, simpIn] = phaseSwap(tSimp2500);
      if (tenOut > 0.008) {
        g.tex(`(0.01)^2 \\;=\\; \\textcolor{${P.cyan}}{10^{-4}}`, rx, 368, 34, 'formula', {
          color: P.white,
          a: clamp(tTenM4 * 1.4) * tenOut,
          write: tTenM4,
          glow: 10,
        });
      }
      if (simpIn > 0.008) {
        g.tex(
          `\\frac{1}{4n \\cdot 10^{-4}} \\;=\\; \\textcolor{${P.gold}}{\\frac{2{,}500}{n}}`,
          rx,
          368,
          38,
          'formula',
          {color: P.white, a: simpIn, glow: 14},
        );
      }
    }

    // Row 3 (y = 486): Enforce 2500 / n <= 0.05
    if (tEnforce005 > 0.005) {
      g.tex(
        `\\text{Enforce:}\\qquad \\textcolor{${P.gold}}{\\frac{2{,}500}{n}} \\;\\le\\; \\textcolor{${P.coral}}{0.05}`,
        rx,
        486,
        36,
        'formula',
        {color: P.white, a: clamp(tEnforce005 * 1.4), write: tEnforce005, glow: 12},
      );
    }

    // Row 4 (y = 594): Solve n >= 2500 / 0.05
    if (tSolveStep > 0.005) {
      g.tex(
        `n \\;\\ge\\; \\frac{2{,}500}{0.05}`,
        rx,
        594,
        38,
        'formula',
        {color: P.white, a: clamp(tSolveStep * 1.4), write: tSolveStep, glow: 12},
      );
    }

    // Row 5 (y = 720): Dramatic Rolling Counter Locking n = 50,000!
    // Uses {,} across 2,500..50,000 (consistent #{,}# pattern in hard-cuts.ts -> 0 hard cuts & crisp spacing!)
    if (tRoll50k > 0.005) {
      const curN = Math.round(mix(2500, 50000, ease(tRoll50k)));
      const fmtN = curN.toLocaleString('en-US').replace(/,/g, '{,}');
      g.line([1048, 656, 1752, 656], P.axis, 1.2, tRoll50k * 0.5, false, false, true);
      g.tex(`\\textcolor{${P.gold}}{n = ${fmtN}}`, rx, 722, 54, 'formula', {
        a: clamp(tRoll50k * 1.8),
        glow: 18,
      });
      g.line([1120, 772, 1680, 772], P.gold, 2.6, tRoll50k * 0.85, false, false, false, 12);
    }

    // Final Certification Checkmark & Contract Lock (SEG 10, settles 3493 <= 3532!)
    if (tCertify > 0.005) {
      drawCheckMark(g, 1692, 722, 22, P.green, {st: 3.4, a: tCertify, glow: 14});
      g.tex(
        `\\textcolor{${P.green}}{\\pm 1\\%\\;\\text{Accuracy},\\quad 95\\%\\;\\text{Confidence Certified}}`,
        rx,
        822,
        25,
        'formula',
        {a: clamp(tCertify * 1.4), write: tCertify, glow: 10},
      );
    }
  },

  // =========================================================================
  // s38: Newspaper Poll Reality Check — Exact 1:1 50,000 vs. 1,200 (40x Gap!)
  // frames=3377, speechFrames=3338, holdFrames=0, maxAnimFinish<=3317
  // =========================================================================
  s38_newspaper_poll_puzzle: (g, b) => {
    const intro = b.intro(0.5);
    const t50kCard = onAt(b, 233, 84); // SEG 01: "fifty thousand voters"
    const tNewsCue = onAt(b, 506, 84); // SEG 02: "ordinary morning newspaper"
    const tFinePrint = onAt(b, 850, 78); // SEG 03: "check the fine print below"
    const tReal1200 = onAt(b, 1092, 84); // SEG 04: "roughly 1,000 to 1,200 likely voters"
    const tScaleAxis = onAt(b, 1296, 84); // SEG 05: "dramatic proportional comparison"
    const tChebBar = onAt(b, 1514, 114); // SEG 06: "Chebyshev's coral bar spans 50,000 people across entire canvas"
    const tRealBar = onAt(b, 1824, 96); // SEG 07: "real 1,200 voter poll"
    const tGap40x = onAt(b, 1984, 96); // SEG 07: "barely 2.4% as wide, over 40 times smaller"
    const tExpensive = windowAt(b, 2381, 2940, 60, 54); // SEG 08: "simply far too expensive"
    const tTwoLevers = onAt(b, 2976, 96); // SEG 10: "exact two places where we can slash that 50,000 bill"
    const tRigorous = onAt(b, 3235, 72); // SEG 10: "cleanly and rigorously" (settles 3307 <= 3317!)

    // ---- HEADER ----
    safeText(g, 'Reality Check  ·  The Newspaper Poll Puzzle', 960, 52, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER CONTRAST READOUTS (y = 132..204) ----
    if (t50kCard > 0.005) {
      safeText(g, 'Chebyshev Guarantee', 490, 126, 23, 'anchor', {color: P.coral, a: t50kCard, weight: 700});
      g.tex(`n \\;=\\; \\textcolor{${P.coral}}{50{,}000}`, 490, 182, 38, 'formula', {
        color: P.white,
        a: clamp(t50kCard * 1.4),
        write: t50kCard,
        glow: 12,
      });
    }

    if (tNewsCue > 0.005) {
      g.line([960, 108, 960, 224], P.axis, 1.3, tNewsCue * 0.48, false, false, true);
      safeText(g, 'Morning Newspaper Poll', 1430, 126, 23, 'anchor', {color: P.green, a: tNewsCue, weight: 700});
      const [fpOut, n1200In] = phaseSwap(tReal1200);
      if (tFinePrint > 0.005 && fpOut > 0.008) {
        safeText(g, 'Check the Fine Print', 1430, 182, 26, 'gloss', {
          color: P.gloss,
          a: tFinePrint * fpOut,
          weight: 700,
        });
      }
      if (n1200In > 0.008) {
        g.tex(`n \\;\\approx\\; \\textcolor{${P.green}}{1{,}000\\text{ to }1{,}200}`, 1430, 182, 36, 'formula', {
          color: P.white,
          a: n1200In,
          glow: 12,
        });
      }
    }

    // ---- HERO EXACT 1:1 PROPORTIONAL SCALE SHOCK (x = 270..1750 -> 1480 px === 50,000 voters!) ----
    const xBar0 = 270;
    const barSpan = 1480; // Exact 1:1 scale: 50,000 voters = 1480.0 px; 1,200 voters = 35.52 px (exact 2.4%!)
    const xAtN = (n: number) => xBar0 + barSpan * (n / 50000);
    const yCheb = 368;
    const yReal = 492;
    const yAxis = 576;

    if (tScaleAxis > 0.005) {
      g.line([xBar0, 286, xBar0, yAxis], P.gloss, 2.2, tScaleAxis * 0.88);
      g.line([xBar0, yAxis, xBar0 + barSpan + 24, yAxis], P.gloss, 2.2, tScaleAxis * 0.88, true, false);
      for (const nv of [0, 10000, 20000, 30000, 40000, 50000]) {
        const tx = xAtN(nv);
        g.line([tx, yAxis - 5, tx, yAxis + 7], P.gloss, 1.7, tScaleAxis * 0.82);
        if (nv > 0) {
          g.line([tx, 294, tx, yAxis], P.axis, 1.0, tScaleAxis * 0.22, false, false, true);
        }
        const lbl = nv === 0 ? '0' : `${nv / 1000}{,}000`;
        g.tex(lbl, tx, yAxis + 32, 20, 'formula', {color: P.gloss, a: tScaleAxis * 0.9});
      }
      safeText(g, 'Exact Proportional Scale', 960, 266, 22, 'gloss', {
        color: P.gloss,
        a: tScaleAxis * 0.9,
        weight: 700,
      });
    }

    // Top Coral Bar: Chebyshev 50,000 spanning full 1480 px (SEG 06)
    if (tChebBar > 0.005) {
      const uC = ease(tChebBar);
      const xChebEnd = mix(xBar0, xAtN(50000), uC);
      safeText(g, 'Chebyshev', xBar0 - 22, yCheb, 24, 'anchor', {
        align: 'right',
        color: P.coral,
        a: tChebBar,
        weight: 700,
      });
      drawPolyBar(g, xBar0, xChebEnd, yCheb, 64, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.46,
        a: tChebBar,
        glow: 14,
      });
      g.tex(`\\textcolor{${P.coral}}{50{,}000\\;\\text{voters}}`, xAtN(50000) - 8, yCheb - 54, 27, 'formula', {
        align: 'right',
        a: clamp(tChebBar * 1.4),
        write: tChebBar,
        glow: 10,
      });
    }

    // Bottom Emerald Bar: Real 1,200 Voter Poll = exact 35.52 px (2.4% of coral bar!) (SEG 07)
    if (tRealBar > 0.005) {
      const uR = ease(tRealBar);
      const xRealEnd = mix(xBar0, xAtN(1200), uR); // 270 -> 305.52 px (exact 1:1!)
      safeText(g, 'Real Poll', xBar0 - 22, yReal, 24, 'anchor', {
        align: 'right',
        color: P.green,
        a: tRealBar,
        weight: 700,
      });
      drawPolyBar(g, xBar0, Math.max(xBar0 + 2, xRealEnd), yReal, 64, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.68,
        a: tRealBar,
        glow: 14,
      });
      g.tex(`\\textcolor{${P.green}}{1{,}200}`, xAtN(1200) + 18, yReal, 27, 'formula', {
        align: 'left',
        a: clamp(tRealBar * 1.4),
        write: tRealBar,
        glow: 10,
      });
    }

    // Massive 40x Ratio Cavern Callout (SEG 07)
    if (tGap40x > 0.005) {
      const xGapStart = xAtN(1200) + 118;
      const xGapEnd = xAtN(50000);
      drawBrace(g, xGapStart, xGapEnd, yReal - 46, {
        dir: 'down',
        depth: 15,
        color: P.gold,
        st: 2.4,
        a: tGap40x,
        glow: 10,
      });
      g.tex(
        `\\textcolor{${P.green}}{2.4\\%\\;\\text{as wide}} \\qquad\\bigl(\\textcolor{${P.gold}}{> 40\\times\\;\\text{smaller}}\\bigr)`,
        (xGapStart + xGapEnd) * 0.5,
        yReal + 6,
        32,
        'formula',
        {color: P.white, a: clamp(tGap40x * 1.4), write: tGap40x, glow: 12},
      );
    }

    // Brief Cost Warning Highlight during SEG 08 (fades cleanly before Two Levers arrive!)
    if (tExpensive > 0.008) {
      safeText(g, 'Far Too Expensive for Any Newsroom', 960, 686, 28, 'anchor', {
        color: P.coral,
        a: tExpensive,
        weight: 700,
      });
    }

    // ---- LOWER TWO-LEVER PREVIEW (SEG 10, y = 668..834 << 885!, ZERO spoilers of 3% or CLT!) ----
    if (tTwoLevers > 0.005) {
      g.line([200, 650, 1720, 650], P.axis, 1.3, tTwoLevers * 0.5, false, false, true);

      // Lever 1
      drawRing(g, 384, 728, 22, P.gold, {st: 2.6, a: tTwoLevers, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{1}`, 384, 728, 24, 'formula', {a: tTwoLevers});
      safeText(g, 'Relax the Accuracy Margin', 428, 728, 26, 'anchor', {
        align: 'left',
        color: P.gold,
        a: tTwoLevers,
        weight: 700,
      });

      // Lever 2
      drawRing(g, 1110, 728, 22, P.green, {st: 2.6, a: tTwoLevers, glow: 10});
      g.tex(`\\textcolor{${P.green}}{2}`, 1110, 728, 24, 'formula', {a: tTwoLevers});
      safeText(g, 'Replace the Loose Tail Bound', 1154, 728, 26, 'anchor', {
        align: 'left',
        color: P.green,
        a: tTwoLevers,
        weight: 700,
      });
    }

    if (tRigorous > 0.005) {
      safeText(g, 'Two Clean Mathematical Reductions', 960, 816, 25, 'anchor', {
        color: P.gloss,
        a: tRigorous,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s39: Quadratic Leverage of ±3% Margin (50,000 / 9 = 5,556 vs. 1,000)
  // frames=3867, speechFrames=3828, holdFrames=0, maxAnimFinish<=3807
  // =========================================================================
  s39_three_percent_margin_leverage: (g, b) => {
    const intro = b.intro(0.5);
    const tOnePct = onAt(b, 205, 78); // SEG 01: "plus or minus one percentage point"
    const tThreeNews = onAt(b, 782, 84); // SEG 03: "margin of error of plus or minus three percentage points"
    const tChebDenom = onAt(b, 970, 84); // SEG 04: "inside Chebyshev's denominator"
    const tTriple = onAt(b, 1123, 180); // SEG 04: "triples from 0.01 to 0.03" (ends 1303)
    const tSqLaw = onAt(b, 1430, 84); // SEG 05: "epsilon appears squared"
    const tTimes9 = onAt(b, 1688, 90); // SEG 05: "three squared which equals nine"
    const tBarShrink = onAt(b, 1934, 210); // SEG 06: "cuts our sample size by a factor of nine" (ends 2144)
    const tDiv9 = onAt(b, 2279, 84); // SEG 07: "Divide fifty thousand by nine"
    const tLock5556 = onAt(b, 2512, 84); // SEG 07: "drops cleanly to five thousand five hundred fifty six"
    const tSaved44k = onAt(b, 2942, 84); // SEG 08: "saved over forty four thousand calls"
    const tPoll1000 = onAt(b, 3305, 84); // SEG 09: "real one thousand voter newspaper poll"
    const tStill5x = onAt(b, 3623, 72); // SEG 10: "still more than five times too large"
    const tCulprit = onAt(b, 3733, 64); // SEG 10: "pointing to a deeper culprit" (settles 3797 <= 3807!)

    // ---- HEADER ----
    safeText(g, 'Lever One  ·  Quadratic Leverage of the Margin', 960, 52, 33, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Subtle divider between Upper Left (Bracket Widening) & Upper Right (Quadratic Denominator Algebra)
    g.line([956, 116, 956, 424], P.axis, 1.3, intro * 0.46, false, false, true);

    // ---- UPPER-LEFT STAGE (x = 120..920, y = 124..414): Exact 3x Bracket Widening ----
    const axB = createAxes2D({
      x0: 148,
      x1: 904,
      y0: 292,
      y1: 184,
      xRange: [-0.044, 0.044],
      yRange: [0, 1],
    });
    const uTri = ease(tTriple);
    const curEps = mix(0.01, 0.03, uTri); // exact 3x widening: 0.01 -> 0.03!
    const pxCenter = axB.px(0);
    const pxOldL = axB.px(-0.01);
    const pxOldR = axB.px(0.01);
    const pxCurL = axB.px(-curEps);
    const pxCurR = axB.px(curEps);

    safeText(g, 'Accuracy Bracket Width', 526, 134, 24, 'anchor', {color: P.gold, a: intro, weight: 700});
    g.line([axB.x0, axB.y0, axB.x1 + 16, axB.y0], P.gloss, 2.2, intro * 0.88, true, true);
    drawFulcrum(g, pxCenter, axB.y0, 13, P.cyan, {a: intro, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{f}`, pxCenter, axB.y0 + 36, 25, 'formula', {a: intro, glow: 8});

    // Subtle dashed ghost markers left at original +-0.01 once widening begins (arrow: false!)
    if (tTriple > 0.05) {
      const gA = ease(tTriple) * 0.56;
      g.line([pxOldL, axB.y1 + 26, pxOldL, axB.y0], P.gloss, 1.8, gA, false, false, true);
      g.line([pxOldR, axB.y1 + 26, pxOldR, axB.y0], P.gloss, 1.8, gA, false, false, true);
    }

    // Active golden accuracy band expanding exact 3x!
    if (tOnePct > 0.005) {
      drawQuadFill(g, pxCurL, axB.y1 + 26, pxCurR, axB.y0, P.gold, {fillAlpha: 0.16, a: tOnePct});
      g.line([pxCurL, axB.y1 + 26, pxCurL, axB.y0], P.gold, 3.0, tOnePct * 0.96, false, true, false, 10);
      g.line([pxCurR, axB.y1 + 26, pxCurR, axB.y0], P.gold, 3.0, tOnePct * 0.96, false, true, false, 10);
      drawBrace(g, pxCurL, pxCurR, axB.y1 + 18, {dir: 'up', depth: 14, color: P.gold, st: 2.2, a: tOnePct, glow: 8});

      // Bracket label swaps cleanly from +-0.01 -> +-0.03 (3x wider)
      const [m1Out, m3In] = phaseSwap(tTriple);
      if (m1Out > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\pm 0.01\\;(\\pm 1\\%)}`, pxCenter, axB.y1 - 16, 24, 'formula', {
          a: tOnePct * m1Out,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.gold}}{f - 0.01}`, pxOldL - 6, axB.y0 + 36, 20, 'formula', {
          align: 'right',
          a: tOnePct * m1Out,
        });
        g.tex(`\\textcolor{${P.gold}}{f + 0.01}`, pxOldR + 6, axB.y0 + 36, 20, 'formula', {
          align: 'left',
          a: tOnePct * m1Out,
        });
      }
      if (m3In > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\pm 0.03\\;(3\\times\\;\\text{wider})}`, pxCenter, axB.y1 - 16, 25, 'formula', {
          a: m3In,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.gold}}{f - 0.03}`, pxCurL, axB.y0 + 36, 21, 'formula', {a: m3In, glow: 6});
        g.tex(`\\textcolor{${P.gold}}{f + 0.03}`, pxCurR, axB.y0 + 36, 21, 'formula', {a: m3In, glow: 6});
      }
    }

    // Newspaper norm note below bracket (SEG 03)
    if (tThreeNews > 0.005) {
      g.tex(
        `\\text{Newspaper Standard:}\\quad \\textcolor{${P.gold}}{\\epsilon = 0.03} \\;\\;(\\pm 3\\%)`,
        526,
        388,
        25,
        'formula',
        {color: P.white, a: clamp(tThreeNews * 1.4), write: tThreeNews, glow: 8},
      );
    }

    // ---- UPPER-RIGHT STAGE (x = 990..1850, rx = 1420): Quadratic 3^2 = 9 Denominator Leverage ----
    const rx = 1420;
    if (tChebDenom > 0.005) {
      safeText(g, 'Squared Denominator Effect', rx, 134, 24, 'anchor', {color: P.cyan, a: tChebDenom, weight: 700});
      g.tex(
        `P\\bigl(|\\hat{f} - f| \\ge \\epsilon\\bigr) \\;\\le\\; \\frac{1}{4n\\,\\textcolor{${P.gold}}{\\epsilon^2}}`,
        rx,
        214,
        35,
        'formula',
        {color: P.white, a: clamp(tChebDenom * 1.4), write: tChebDenom, glow: 12},
      );
    }

    // Quadratic leverage equation (y = 308): (3 eps)^2 -> (0.03)^2 = 9 * (0.01)^2
    if (tSqLaw > 0.005) {
      const [sq1Out, sq9In] = phaseSwap(tTimes9);
      if (sq1Out > 0.008) {
        g.tex(`(3\\epsilon)^2 \\;=\\; \\textcolor{${P.gold}}{3^2}\\,\\epsilon^2`, rx, 308, 33, 'formula', {
          color: P.white,
          a: clamp(tSqLaw * 1.4) * sq1Out,
          write: tSqLaw,
          glow: 10,
        });
      }
      if (sq9In > 0.008) {
        g.tex(`(0.03)^2 \\;=\\; \\textcolor{${P.gold}}{9} \\times (0.01)^2`, rx, 308, 34, 'formula', {
          color: P.white,
          a: sq9In,
          glow: 14,
        });
      }
    }

    // Division by 9 -> 5,556 (y = 388, zero spoiler of 5,556 before frame 2512!)
    if (tDiv9 > 0.005) {
      const [divOut, ans5556In] = phaseSwap(tLock5556);
      if (divOut > 0.008) {
        g.tex(`n \\;\\ge\\; \\frac{50{,}000}{\\textcolor{${P.gold}}{9}}`, rx, 388, 34, 'formula', {
          color: P.white,
          a: clamp(tDiv9 * 1.4) * divOut,
          write: tDiv9,
          glow: 10,
        });
      }
      if (ans5556In > 0.008) {
        g.tex(`n \\;\\ge\\; \\frac{50{,}000}{9} \\;\\approx\\; \\textcolor{${P.gold}}{5{,}556}`, rx, 388, 35, 'formula', {
          color: P.white,
          a: ans5556In,
          glow: 14,
        });
      }
    }

    // ---- LOWER EXACT 1:1 BAR COLLAPSE STAGE (y = 446..840 << 885!) ----
    g.line([140, 446, 1780, 446], P.axis, 1.3, intro * 0.5, false, false, true);

    const xBar0 = 270;
    const barSpan = 1480; // Exact 1:1 scale: 50,000 = 1480 px; 5,556 = 164.46 px (1/9th); 1,000 = 29.60 px!
    const xAtN = (n: number) => xBar0 + barSpan * (n / 50000);
    const yTopBar = 534;
    const yBotBar = 668;
    const yAxis = 724;

    // Calibrated voter scale axis
    g.line([xBar0, 476, xBar0, yAxis], P.gloss, 2.0, intro * 0.85);
    g.line([xBar0, yAxis, xBar0 + barSpan + 22, yAxis], P.gloss, 2.0, intro * 0.85, true, false);
    for (const nv of [0, 10000, 20000, 30000, 40000, 50000]) {
      const tx = xAtN(nv);
      g.line([tx, yAxis - 4, tx, yAxis + 6], P.gloss, 1.6, intro * 0.78);
      if (nv > 0) g.line([tx, 484, tx, yAxis], P.axis, 1.0, intro * 0.18, false, false, true);
      g.tex(nv === 0 ? '0' : `${nv / 1000}{,}000`, tx, yAxis + 26, 19, 'formula', {color: P.gloss, a: intro * 0.85});
    }

    // Top Bar: Smooth collapse from 50,000 (coral) -> 5,556 (gold, exact 1/9th width!)
    const uShrink = ease(tBarShrink);
    const curNVal = mix(50000, 5556, uShrink);
    const curXEnd = xAtN(curNVal);
    const [aCoralBar, aGoldBar] = crossfade(tBarShrink);

    // Dashed coral ghost preserving the original 50,000 footprint!
    if (uShrink > 0.02) {
      drawDashedBarGhost(g, curXEnd, xAtN(50000), yTopBar, 54, P.coral, clamp(uShrink * 1.4) * 0.56);
    }

    // Smooth dual-layer coral -> gold color crossfade (ZERO 1-frame color flip!)
    if (aCoralBar > 0.008) {
      drawPolyBar(g, xBar0, curXEnd, yTopBar, 54, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.46,
        a: intro * aCoralBar,
        glow: 12,
      });
    }
    if (aGoldBar > 0.008) {
      drawPolyBar(g, xBar0, curXEnd, yTopBar, 54, P.gold, {
        fill2: P.yellow,
        fillAlpha: 0.46,
        a: intro * aGoldBar,
        glow: 14,
      });
    }

    // Left bar label smoothly swaps +-1% -> +-3%
    const [lbl1Out, lbl3In] = phaseSwap(tBarShrink);
    if (lbl1Out > 0.008) {
      g.tex(`\\textcolor{${P.coral}}{\\text{Chebyshev } (\\pm 1\\%)}`, xBar0 - 16, yTopBar, 21, 'formula', {
        align: 'right',
        a: intro * lbl1Out,
      });
      g.tex(`\\textcolor{${P.coral}}{50{,}000}`, xAtN(50000) - 8, yTopBar - 44, 24, 'formula', {
        align: 'right',
        a: intro * lbl1Out,
        glow: 8,
      });
    }
    if (lbl3In > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{\\text{Chebyshev } (\\pm 3\\%)}`, xBar0 - 16, yTopBar, 21, 'formula', {
        align: 'right',
        a: lbl3In,
      });
    }

    // Right readout beside collapsed bar: "1/9x" until 2512, then locks 5,556 (ZERO spoiler!)
    if (tBarShrink > 0.55) {
      const aMid = ease((tBarShrink - 0.55) / 0.45);
      const [facOut, num5556In] = phaseSwap(tLock5556);
      if (facOut > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\frac{1}{9}\\times 50{,}000}`, xAtN(5556) + 20, yTopBar, 26, 'formula', {
          align: 'left',
          a: aMid * facOut,
          glow: 10,
        });
      }
      if (num5556In > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{5{,}556}`, xAtN(5556) + 20, yTopBar, 30, 'formula', {
          align: 'left',
          a: num5556In,
          glow: 12,
        });
      }
    }

    // Saved > 44,000 calls golden-emerald brace across the reclaimed ghost span (SEG 08)
    if (tSaved44k > 0.005) {
      const xSave0 = xAtN(5556) + 128;
      const xSave1 = xAtN(50000);
      drawBrace(g, xSave0, xSave1, yTopBar + 34, {
        dir: 'down',
        depth: 14,
        color: P.green,
        st: 2.2,
        a: tSaved44k,
        glow: 8,
      });
      g.tex(
        `\\textcolor{${P.green}}{> 44{,}000\\;\\text{interviews saved}} \\quad (95\\%\\;\\text{unchanged})`,
        (xSave0 + xSave1) * 0.5,
        yTopBar + 74,
        24,
        'formula',
        {color: P.white, a: clamp(tSaved44k * 1.4), write: tSaved44k, glow: 8},
      );
    }

    // Bottom Exact 1:1 Emerald Bar: Real 1,000-voter newspaper poll (29.60 px!) (SEG 09)
    if (tPoll1000 > 0.005) {
      const uP = ease(tPoll1000);
      const xP = mix(xBar0, xAtN(1000), uP);
      safeText(g, 'Real Poll', xBar0 - 16, yBotBar, 22, 'anchor', {
        align: 'right',
        color: P.green,
        a: tPoll1000,
        weight: 700,
      });
      drawPolyBar(g, xBar0, Math.max(xBar0 + 2, xP), yBotBar, 54, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.72,
        a: tPoll1000,
        glow: 14,
      });
      g.tex(`\\textcolor{${P.green}}{1{,}000}`, xAtN(1000) + 18, yBotBar, 26, 'formula', {
        align: 'left',
        a: clamp(tPoll1000 * 1.4),
        write: tPoll1000,
        glow: 10,
      });
    }

    // Final Remaining > 5x Gap & Deeper Culprit Synthesis (SEG 10, settles 3797 <= 3807!)
    if (tStill5x > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{5{,}556} \\;\\text{vs.}\\; \\textcolor{${P.green}}{1{,}000} \\;\\Longrightarrow\\; \\text{Still } \\textcolor{${P.coral}}{> 5\\times\\;\\text{too large}}`,
        680,
        812,
        28,
        'formula',
        {color: P.white, a: clamp(tStill5x * 1.4), write: tStill5x, glow: 12},
      );
    }
    if (tCulprit > 0.005) {
      g.line([1120, 788, 1120, 838], P.axis, 1.3, tCulprit * 0.55, false, false, true);
      safeText(g, 'Pointing to a Deeper Culprit', 1435, 812, 28, 'anchor', {
        color: P.coral,
        a: tCulprit,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s40: Why Chebyshev Is Too Loose — Coral 1/(4n eps^2) vs. Exact Emerald Binomial Tails
  // frames=3814, speechFrames=3718, holdFrames=0, ACT_EDGE starts at 3786 -> settle <= 3720!
  // ZERO "Next:" / ZERO "Act 2" / ZERO "Act 6" bumpers anywhere!
  // =========================================================================
  s40_why_chebyshev_is_too_loose: (g, b) => {
    const intro = b.intro(0.5);
    const tGap5x = onAt(b, 60, 84); // SEG 01: "remaining fivefold gap between 5,556 and 1,000"
    const tThreeSpike = onAt(b, 550, 96); // SEG 02: "worst case three spike distribution"
    const tBlunt = onAt(b, 851, 84); // SEG 03: "ONLY a blunt upper bound ... pathological distribution"
    const tDiscard = onAt(b, 1381, 84); // SEG 04: "discard nearly everything about its true shape"
    const tNotMonster = onAt(b, 1674, 84); // SEG 05: "NOT some adversarial three spike monster"
    const tBinomShape = onAt(b, 1885, 108); // SEG 06: "average of thousands of independent Bernoulli flips ... tight Binomial curve"
    const tOverlay = onAt(b, 2238, 84); // SEG 07: "Look at both curves overlaid on screen"
    const tChebCurve = onAt(b, 2386, 108); // SEG 07: "Chebyshev's sluggish coral ceiling towers far above"
    const tBinomTail = onAt(b, 2574, 108); // SEG 07: "steep emerald Binomial tails"
    const tSlack = onAt(b, 2749, 108); // SEG 08: "dark empty air between them is wasted slack"
    const tSharper = onAt(b, 3185, 84); // SEG 09: "sharper limit theorem capturing actual shape of i.i.d. sums"
    const tCLT = onAt(b, 3654, 66); // SEG 10: "Central Limit Theorem" (settles 3720 <= 3726 << 3786!)

    // ---- HEADER (clean phaseSwap: Deeper Culprit -> Central Limit Theorem, ZERO "Next:"/"Act N"!) ----
    const [hdr1Out, hdr2In] = phaseSwap(tCLT);
    if (intro > 0.005 && hdr1Out > 0.008) {
      safeText(g, 'The Deeper Culprit  ·  Why Chebyshev Is Too Loose', 960, 52, 33, 'anchor', {
        color: P.coral,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Closing the Gap  ·  The Central Limit Theorem', 960, 52, 33, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    const [p1Out, p2In] = phaseSwap(tOverlay);

    // =========================================================================
    // PHASE 1 (f = 0..2275): Three-Spike Adversary vs. Actual Binomial Sample Mean
    // =========================================================================
    if (intro > 0.004 && p1Out > 0.004) {
      const a1 = intro * p1Out;

      // Top remaining-gap banner equation (y = 126)
      if (tGap5x > 0.005) {
        g.tex(
          `\\text{Remaining Gap:}\\quad \\textcolor{${P.coral}}{5{,}556} \\;\\text{vs.}\\; \\textcolor{${P.green}}{1{,}000} \\quad (\\textcolor{${P.gold}}{> 5\\times})`,
          960,
          126,
          31,
          'formula',
          {color: P.white, a: a1 * clamp(tGap5x * 1.4), write: tGap5x, glow: 10},
        );
      }

      // Vertical spine separating Left (Adversary) & Right (Binomial Reality)
      if (tThreeSpike > 0.005) {
        g.line([960, 184, 960, 774], P.axis, 1.3, a1 * tThreeSpike * 0.46, false, false, true);
      }

      // ---- LEFT WING: Worst-Case Three-Spike Adversary (x = 126..900) ----
      if (tThreeSpike > 0.005) {
        const aL = a1 * tThreeSpike;
        safeText(g, 'Worst-Case Three-Spike Adversary', 514, 210, 25, 'anchor', {
          color: P.coral,
          a: aL,
          weight: 700,
        });

        const axS = createAxes2D({
          x0: 146,
          x1: 882,
          y0: 544,
          y1: 274,
          xRange: [-4.2, 4.2],
          yRange: [0, 1.05],
        });
        g.line([axS.x0, axS.y0, axS.x1 + 16, axS.y0], P.gloss, 2.2, aL * 0.88, true, false);

        // Exact 3-spike PMF for k = 2 (outer = 1/8 = 0.125, center = 3/4 = 0.75, exact sum = 1.0)
        drawStem(g, axS, -2.5, 0.125, P.coral, {a: aL, st: 6.2, dotR: 8.0, glow: 14, grow: ease(tThreeSpike)});
        drawStem(g, axS, 2.5, 0.125, P.coral, {a: aL, st: 6.2, dotR: 8.0, glow: 14, grow: ease(tThreeSpike)});
        drawStem(g, axS, 0, 0.75, P.cyan, {a: aL, st: 6.8, dotR: 8.2, glow: 14, grow: ease(tThreeSpike)});

        g.tex(`\\textcolor{${P.coral}}{f - \\epsilon}`, axS.px(-2.5), axS.y0 + 32, 22, 'formula', {a: aL});
        g.tex(`\\textcolor{${P.cyan}}{f}`, axS.px(0), axS.y0 + 32, 24, 'formula', {a: aL});
        g.tex(`\\textcolor{${P.coral}}{f + \\epsilon}`, axS.px(2.5), axS.y0 + 32, 22, 'formula', {a: aL});

        // Cross out the adversarial monster on SEG 05!
        if (tNotMonster > 0.005) {
          drawCross(g, 514, 412, 86, P.coral, {st: 4.4, a: a1 * tNotMonster * 0.85, glow: 14});
        }

        if (tBlunt > 0.005) {
          safeText(g, 'Guards Every Pathological Shape', 514, 636, 24, 'anchor', {
            color: P.coral,
            a: a1 * tBlunt,
            weight: 700,
          });
        }
        if (tDiscard > 0.005) {
          safeText(g, 'Discards True Sample-Mean Geometry', 514, 706, 22, 'gloss', {
            color: P.gloss,
            a: a1 * tDiscard,
            weight: 700,
          });
        }
      }

      // ---- RIGHT WING: Actual Tight Binomial Sample-Mean Curve (x = 1020..1794) ----
      if (tBinomShape > 0.005) {
        const aR = a1 * tBinomShape;
        safeText(g, 'Actual Binomial Sample Mean', 1406, 210, 25, 'anchor', {
          color: P.green,
          a: aR,
          weight: 700,
        });

        const axB = createAxes2D({
          x0: 1038,
          x1: 1774,
          y0: 544,
          y1: 274,
          xRange: [0.435, 0.565],
          yRange: [0, 28],
        });
        g.line([axB.x0, axB.y0, axB.x1 + 16, axB.y0], P.gloss, 2.2, aR * 0.88, true, false);

        // Exact Binomial(1100, 0.5) sample-mean density centered at f = 0.5!
        drawShadedArea(g, axB, exactBinomialMeanDensity, 0.47, 0.53, P.green, {
          fillAlpha: 0.28,
          a: aR,
          steps: 72,
        });
        drawCurve2D(g, axB, exactBinomialMeanDensity, {
          xMin: 0.438,
          xMax: 0.562,
          color: P.green,
          st: 3.8,
          a: aR * 0.96,
          t: tBinomShape,
          glow: 12,
          steps: 108,
        });

        const pxBL = axB.px(0.47);
        const pxBR = axB.px(0.53);
        g.line([pxBL, axB.y1 + 20, pxBL, axB.y0], P.gold, 2.2, aR * 0.82, false, false, true);
        g.line([pxBR, axB.y1 + 20, pxBR, axB.y0], P.gold, 2.2, aR * 0.82, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{f - 0.03}`, pxBL, axB.y0 + 32, 21, 'formula', {a: aR});
        g.tex(`\\textcolor{${P.cyan}}{f}`, axB.px(0.5), axB.y0 + 32, 24, 'formula', {a: aR});
        g.tex(`\\textcolor{${P.gold}}{f + 0.03}`, pxBR, axB.y0 + 32, 21, 'formula', {a: aR});

        g.tex(
          `\\textcolor{${P.green}}{\\hat{f} = \\frac{1}{n}\\sum_{i=1}^{n} X_i} \\qquad (\\text{i.i.d. Bernoulli})`,
          1406,
          636,
          29,
          'formula',
          {color: P.white, a: a1 * clamp(tBinomShape * 1.4), write: tBinomShape, glow: 10},
        );
        safeText(g, 'Sharp Exponentially Decaying Tails', 1406, 706, 22, 'gloss', {
          color: P.green,
          a: aR * 0.94,
          weight: 700,
        });
      }
    }

    // =========================================================================
    // PHASE 2 (f = 2285..3814): Hero Full-Canvas Exact Overlay —
    // Chebyshev Coral Envelope 1/(4 n eps^2) vs. Exact Emerald Binomial Tails!
    // =========================================================================
    if (p2In > 0.004) {
      const a2 = p2In;
      const ax = createAxes2D({
        x0: 236,
        x1: 1696,
        y0: 662,
        y1: 168,
        xRange: [0.02, 0.075],
        yRange: [0, 0.42],
      });

      const chebTail = (e: number) => Math.min(0.42, 1 / (4 * BINOM_N * e * e));
      const xStartCheb = Math.sqrt(1 / (4 * BINOM_N * 0.42)); // ~0.02327 where Chebyshev enters y = 0.42

      // Clean Axes & calibrated ticks (eps in [0.02..0.075], tail probability in [0..0.42])
      drawAxes2D(g, ax, {
        a: a2 * 0.92,
        gridAlpha: 0.1,
        xTicks: [0.02, 0.03, 0.04, 0.05, 0.06, 0.07],
        yTicks: [0.05, 0.1, 0.2, 0.3, 0.4],
        xFmt: (v) => v.toFixed(2),
        yFmt: (v) => v.toFixed(2),
      });
      g.tex(`\\textcolor{${P.gold}}{\\epsilon}`, ax.x1 + 42, ax.y0, 28, 'formula', {a: a2 * 0.94});
      g.tex(`\\text{Tail Prob. } P(|\\hat{f} - f| \\ge \\epsilon)`, ax.x0 + 18, ax.y1 - 36, 25, 'formula', {
        align: 'left',
        color: P.gloss,
        a: a2 * 0.95,
      });
      g.tex(`n = 1{,}100,\\; f = \\tfrac{1}{2}`, ax.x1, ax.y1 - 36, 23, 'formula', {
        align: 'right',
        color: P.gloss,
        a: a2 * 0.85,
      });

      // Subtle dashed 0.05 confidence failure threshold line (arrow: false!)
      const py005 = ax.py(0.05);
      g.line([ax.x0, py005, ax.x1, py005], P.gold, 1.8, a2 * 0.56, false, false, true);

      // Wasted Slack Shaded Cavity between Chebyshev and Binomial (SEG 08)
      if (tSlack > 0.005) {
        drawBetweenCurves(g, ax, chebTail, exactBinomialTwoTail, xStartCheb, 0.074, P.coral, {
          fill2: P.purple,
          fillAlpha: 0.16,
          a: a2 * tSlack,
          steps: 80,
        });

        // Vertical golden caliper right at eps = 0.03 measuring exact 5.08x slack (25.3% vs 5.0%!)
        const px03 = ax.px(0.03);
        const yCheb03 = ax.py(chebTail(0.03));
        const yBin03 = ax.py(exactBinomialTwoTail(0.03));
        drawVerticalCaliper(g, px03, yCheb03 + 6, yBin03 - 6, P.gold, {
          jawW: 10,
          a: a2 * tSlack,
          st: 2.6,
          glow: 10,
        });
        drawGlowDot(g, px03, yCheb03, 7.2, P.coral, {a: a2 * tSlack, glow: 14});
        drawGlowDot(g, px03, yBin03, 7.2, P.green, {a: a2 * tSlack, glow: 14});

        // Clean callout sitting strictly INSIDE the wide dark cavity (below coral curve & above 0.05 line!)
        drawCalloutArc(g, [px03 + 114, 544], [px03 + 14, (yCheb03 + yBin03) * 0.5 + 8], {
          bend: 0.14,
          color: P.gold,
          st: 2.4,
          a: a2 * tSlack,
          t: tSlack,
          arrow: true,
          glow: 8,
        });
        safeText(g, 'Wasted Slack', px03 + 216, 544, 25, 'anchor', {
          color: P.gold,
          a: a2 * tSlack,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.coral}}{25.3\\%} \\;\\text{vs.}\\; \\textcolor{${P.green}}{5.0\\%}`,
          px03 + 216,
          579,
          21,
          'formula',
          {color: P.white, a: a2 * clamp(tSlack * 1.4), write: tSlack, glow: 8},
        );
      }

      // Sluggish Coral Chebyshev Envelope 1 / (4 n eps^2) (SEG 07)
      if (tChebCurve > 0.005) {
        drawCurve2D(g, ax, chebTail, {
          xMin: xStartCheb,
          xMax: 0.074,
          color: P.coral,
          st: 4.2,
          a: a2 * tChebCurve * 0.96,
          t: tChebCurve,
          glow: 14,
          steps: 96,
        });
        drawCalloutArc(g, [1110, 316], [964, ax.py(chebTail(0.0475)) - 10], {
          bend: -0.18,
          color: P.coral,
          st: 2.4,
          a: a2 * tChebCurve,
          t: tChebCurve,
          arrow: true,
          glow: 10,
        });
        g.tex(
          `\\textcolor{${P.coral}}{\\text{Chebyshev Ceiling:}\\; \\frac{1}{4n\\epsilon^2}}`,
          1275,
          292,
          29,
          'formula',
          {a: a2 * clamp(tChebCurve * 1.4), write: tChebCurve, glow: 12},
        );
      }

      // Razor-Steep Exact Emerald Binomial Tail Curve (SEG 07)
      if (tBinomTail > 0.005) {
        drawShadedArea(g, ax, exactBinomialTwoTail, 0.02, 0.074, P.green, {
          fillAlpha: 0.24,
          a: a2 * tBinomTail,
          steps: 80,
        });
        drawCurve2D(g, ax, exactBinomialTwoTail, {
          xMin: 0.02,
          xMax: 0.074,
          color: P.green,
          st: 4.2,
          a: a2 * tBinomTail * 0.98,
          t: tBinomTail,
          glow: 14,
          steps: 96,
        });
        // Placed strictly below both the coral curve & 0.05 line, above the emerald tail -> ZERO curve crossing!
        drawCalloutArc(g, [1156, 634], [1038, ax.py(exactBinomialTwoTail(0.0502)) - 5], {
          bend: 0.16,
          color: P.green,
          st: 2.4,
          a: a2 * tBinomTail,
          t: tBinomTail,
          arrow: true,
          glow: 10,
        });
        g.tex(
          `\\textcolor{${P.green}}{\\text{Exact Binomial Tail}}`,
          1290,
          632,
          24,
          'formula',
          {a: a2 * clamp(tBinomTail * 1.4), write: tBinomTail, glow: 12},
        );
      }

      // ---- LOWER SYNTHESIS CREST (y = 752..834 << 885!): Sharper Limit Theorem -> Central Limit Theorem ----
      const [shOut, cltIn] = phaseSwap(tCLT);
      if (tSharper > 0.005 && shOut > 0.008) {
        g.line([260, 732, 1660, 732], P.axis, 1.2, a2 * tSharper * shOut * 0.5, false, false, true);
        safeText(g, 'Need a Sharper Limit Theorem for Sums', 960, 790, 29, 'anchor', {
          color: P.cyan,
          a: a2 * tSharper * shOut,
          weight: 700,
        });
      }
      if (cltIn > 0.008) {
        g.line([360, 742, 1560, 742], P.gold, 2.0, a2 * cltIn * 0.78, false, false, false, 10);
        safeText(g, 'The Central Limit Theorem', 960, 796, 38, 'anchor', {
          color: P.gold,
          a: a2 * cltIn,
          weight: 700,
        });
        g.line([540, 842, 1380, 842], P.gold, 1.8, a2 * cltIn * 0.65, false, false, false, 8);
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
