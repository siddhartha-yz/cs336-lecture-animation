import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurfaces3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
  type Axes2D,
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L20 Act 1
// (Pure #000000, ZERO g.rect(), ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Abramowitz & Stegun 7.1.26 error function (< 1.5e-7 max error). */
function erf(x: number): number {
  const s = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return s * (1 - poly * Math.exp(-ax * ax));
}

/** Exact standard normal CDF Phi(z) = P(Z <= z). */
function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** Lanczos log-gamma for exact standardized Gamma(k, 1) density. */
function logGamma(z: number): number {
  const cof = [
    76.18009172947146,
    -86.50532032941677,
    24.01409824083091,
    -1.231739572450155,
    0.001208650973866179,
    -0.000005395239384953,
  ];
  let y = z;
  let tmp = z + 5.5;
  tmp -= (z + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (let j = 0; j < cof.length; j++) {
    y += 1;
    ser += cof[j] / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / z);
}

/**
 * Exact standardized Gamma(k, 1) PDF: Z = (Y - k)/sqrt(k).
 * Exact mean = 0 and exact variance = 1 for EVERY k >= 2, smoothly morphing
 * from skewed (k = 2..4) to standard normal N(0, 1) as k -> infinity.
 */
function stdGammaPdf(z: number, k: number): number {
  const sq = Math.sqrt(k);
  const x = k + z * sq;
  if (x <= 1e-5) return 0;
  const lp = 0.5 * Math.log(k) + (k - 1) * Math.log(x) - x - logGamma(k);
  return lp < -50 ? 0 : Math.exp(lp);
}

/** Precomputed exact monotonic CDF lookup table for standardized Gamma(k, 1). */
const CDF_GRID_N = 180;
const CDF_Z_MIN = -3.8;
const CDF_Z_MAX = 3.8;

function buildStdGammaCdfTable(k: number): number[] {
  const out = new Array<number>(CDF_GRID_N + 1).fill(0);
  const dz = (CDF_Z_MAX - CDF_Z_MIN) / CDF_GRID_N;
  // Integrate from -sqrt(k) (or -8) up to CDF_Z_MIN first to capture exact left tail
  let acc = 0;
  const leftStart = Math.max(-8, -Math.sqrt(k));
  if (leftStart < CDF_Z_MIN) {
    const subN = 64;
    const subDz = (CDF_Z_MIN - leftStart) / subN;
    let prev = stdGammaPdf(leftStart, k);
    for (let i = 1; i <= subN; i++) {
      const cur = stdGammaPdf(leftStart + i * subDz, k);
      acc += 0.5 * (prev + cur) * subDz;
      prev = cur;
    }
  }
  out[0] = clamp(acc);
  let prev = stdGammaPdf(CDF_Z_MIN, k);
  for (let i = 1; i <= CDF_GRID_N; i++) {
    const z = CDF_Z_MIN + i * dz;
    const cur = stdGammaPdf(z, k);
    acc += 0.5 * (prev + cur) * dz;
    out[i] = clamp(acc);
    prev = cur;
  }
  return out;
}

const GAMMA_CDF_K2 = buildStdGammaCdfTable(2.0);
const GAMMA_CDF_K6 = buildStdGammaCdfTable(6.0);
const GAMMA_CDF_K18 = buildStdGammaCdfTable(18.0);

function sampleCdfTable(tab: readonly number[], z: number): number {
  if (z <= CDF_Z_MIN) return tab[0];
  if (z >= CDF_Z_MAX) return tab[tab.length - 1];
  const u = ((z - CDF_Z_MIN) / (CDF_Z_MAX - CDF_Z_MIN)) * CDF_GRID_N;
  const idx = Math.floor(u);
  const frac = u - idx;
  return mix(tab[idx], tab[Math.min(CDF_GRID_N, idx + 1)], frac);
}

/** Smoothly interpolated empirical CDF F_{Z_n}(z) tightening onto Phi(z) as u: 0 -> 1. */
function empiricalCdf(z: number, u: number): number {
  const s = clamp(u);
  const phi = normalCdf(z);
  if (s < 0.34) {
    return mix(sampleCdfTable(GAMMA_CDF_K2, z), sampleCdfTable(GAMMA_CDF_K6, z), ease(s / 0.34));
  }
  if (s < 0.68) {
    return mix(sampleCdfTable(GAMMA_CDF_K6, z), sampleCdfTable(GAMMA_CDF_K18, z), ease((s - 0.34) / 0.34));
  }
  return mix(sampleCdfTable(GAMMA_CDF_K18, z), phi, ease((s - 0.68) / 0.32));
}

/** Pure g.poly translucent filled region beneath fn(x) over [xFrom, xTo]. */
function drawShadedUnder(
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
    steps = 68,
    lineColor,
    st = 3.0,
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
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0 + 2, ax.py(Math.max(0, fn(xv)))));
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

/** Pure-poly vertical bar (ZERO g.rect()!) from yBase upward to yTop. */
function drawPolyBar(
  g: Stage,
  cx: number,
  width: number,
  yBase: number,
  yTop: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.36,
    lineAlpha = 0.92,
    st = 1.8,
    a = 1,
    glow = 0,
    main = true,
  }: {
    fill2?: string;
    fillAlpha?: number;
    lineAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || Math.abs(yBase - yTop) < 1 || width < 1) return;
  const x0 = cx - width * 0.5;
  const x1 = cx + width * 0.5;
  const top = Math.min(yBase, yTop);
  const bot = Math.max(yBase, yTop);
  const pts: Point[] = [
    [x0, bot],
    [x0, top],
    [x1, top],
    [x1, bot],
  ];
  g.poly(pts, {fill: color, fill2, fillAlpha, st: 0, a: clamp(a), main});
  if (lineAlpha > 0.01 && st > 0) {
    g.path(
      [
        [x0, bot],
        [x0, top],
        [x1, top],
        [x1, bot],
      ],
      color,
      st,
      clamp(a * lineAlpha),
      main,
      false,
      glow,
    );
  }
}

/** Clean horizontal & optional vertical axis with generous +28px arrowhead clearance past last tick. */
function drawCleanAxes(
  g: Stage,
  ax: Axes2D,
  {
    a = 1,
    xTicks = [] as readonly number[],
    yTicks = [] as readonly number[],
    xFmt = (v: number) => String(v),
    yFmt = (v: number) => String(v),
    showY = true,
    axisColor = P.gloss as string,
    gridAlpha = 0.1,
    tickSize = 20,
    tickOffset = 28,
    xTipExtra = 28,
    yTipExtra = 20,
  } = {},
): void {
  if (a <= 0.008) return;
  if (gridAlpha > 0 && showY) {
    for (const xt of xTicks) {
      const sx = ax.px(xt);
      if (sx > ax.x0 + 4 && sx <= ax.x1 + 1) {
        g.line([sx, ax.y0, sx, ax.y1], P.axis, 1.0, a * gridAlpha, false, false);
      }
    }
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      if (sy < ax.y0 - 4 && sy >= ax.y1 - 1) {
        g.line([ax.x0, sy, ax.x1, sy], P.axis, 1.0, a * gridAlpha, false, false);
      }
    }
  }
  // X-axis with generous >= +28px arrowhead clearance past rightmost tick
  const lastTickX = xTicks.length > 0 ? Math.max(ax.x1, ax.px(xTicks[xTicks.length - 1]) + xTipExtra) : ax.x1 + xTipExtra;
  const xEnd = Math.min(1856, Math.max(ax.x1 + xTipExtra, lastTickX));
  g.line([ax.x0, ax.y0, xEnd, ax.y0], axisColor, 2.3, a * 0.92, true, true);
  for (const xt of xTicks) {
    const sx = ax.px(xt);
    g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], axisColor, 1.7, a * 0.82);
    safeText(g, xFmt(xt), sx, ax.y0 + tickOffset, tickSize, 'number', {
      color: P.gloss,
      a: a * 0.9,
    });
  }
  if (showY) {
    g.line([ax.x0, ax.y0, ax.x0, ax.y1 - yTipExtra], axisColor, 2.3, a * 0.92, true, true);
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      g.line([ax.x0 - 6, sy, ax.x0 + 5, sy], axisColor, 1.7, a * 0.82);
      safeText(g, yFmt(yt), ax.x0 - 15, sy, tickSize, 'number', {
        color: P.gloss,
        a: a * 0.9,
        align: 'right',
      });
    }
  }
}

/** Crisp luminous triangular fulcrum balancing at apex (apexX, apexY). */
function drawFulcrum(
  g: Stage,
  apexX: number,
  apexY: number,
  {w = 28, h = 20, color = P.gold as string, fillAlpha = 0.34, a = 1, glow = 10} = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [
    [apexX, apexY],
    [apexX - w * 0.5, apexY + h],
    [apexX + w * 0.5, apexY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.2, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 4.0, P.white, {a: clamp(a * 0.95), glow: glow * 0.7});
}

/** Luminous faceted optical diamond prism (ZERO g.rect()!) for summation / standardization. */
function drawOpticalPrism(
  g: Stage,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  color: string,
  accent: string,
  {a = 1, glow = 12} = {},
): void {
  if (a <= 0.008) return;
  const outer: Point[] = [
    [cx, cy - hh],
    [cx + hw, cy - hh * 0.36],
    [cx + hw, cy + hh * 0.36],
    [cx, cy + hh],
    [cx - hw, cy + hh * 0.36],
    [cx - hw, cy - hh * 0.36],
  ];
  const innerFacet: Point[] = [
    [cx, cy - hh * 0.74],
    [cx + hw * 0.68, cy],
    [cx, cy + hh * 0.74],
    [cx - hw * 0.68, cy],
  ];
  g.poly(outer, {fill: color, fill2: accent, fillAlpha: 0.14, line: color, st: 2.6, a: clamp(a), glow, main: true});
  g.poly(innerFacet, {fill: accent, fillAlpha: 0.08, line: accent, st: 1.4, a: clamp(a * 0.75), glow: glow * 0.5, main: false});
  // Crisp internal facet sheen lines
  g.line([cx, cy - hh, cx, cy - hh * 0.74], P.white, 1.4, a * 0.5);
  g.line([cx, cy + hh, cx, cy + hh * 0.74], P.white, 1.4, a * 0.5);
  g.line([cx - hw, cy - hh * 0.36, cx - hw * 0.68, cy], color, 1.3, a * 0.55);
  g.line([cx + hw, cy - hh * 0.36, cx + hw * 0.68, cy], accent, 1.3, a * 0.55);
  g.line([cx - hw, cy + hh * 0.36, cx - hw * 0.68, cy], color, 1.3, a * 0.55);
  g.line([cx + hw, cy + hh * 0.36, cx + hw * 0.68, cy], accent, 1.3, a * 0.55);
}

/** Mechanical caliper jaw facing inward toward center (used in s02 standardization compression). */
function drawCaliperJaw(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  side: 'left' | 'right',
  color: string,
  {a = 1, glow = 10} = {},
): void {
  if (a <= 0.008) return;
  const dir = side === 'left' ? 1 : -1;
  const hook = 18 * dir;
  const midY = (yTop + yBot) * 0.5;
  // C-jaw profile
  g.path(
    [
      [x + hook, yTop],
      [x, yTop],
      [x, yBot],
      [x + hook, yBot],
    ],
    color,
    3.2,
    clamp(a),
    true,
    false,
    glow,
  );
  // Inward force piston shaft + chevron arrow
  g.line([x - 42 * dir, midY, x - 4 * dir, midY], color, 2.8, clamp(a * 0.92), true, true, false, glow * 0.8);
  drawGlowDot(g, x, midY, 4.6, P.white, {a: clamp(a * 0.9), glow: glow * 0.6});
}

// ============================================================================
// Precomputed Deterministic Simulation Data (Zero Runtime Nondeterminism)
// ============================================================================

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// --- s05: Exploding n-fold Convolution Lattice Nodes & Edges ---
type ConvNode = {x: number; y: number; layer: number};
const S05_LAYERS_Y = [292, 372, 456, 542, 628];
const S05_LAYER_COUNTS = [2, 3, 5, 9, 13];
const S05_NODES: readonly ConvNode[] = (() => {
  const nodes: ConvNode[] = [];
  S05_LAYER_COUNTS.forEach((cnt, li) => {
    const span = li === 0 ? 220 : li === 1 ? 360 : li === 2 ? 540 : li === 3 ? 680 : 730;
    for (let j = 0; j < cnt; j++) {
      const u = cnt === 1 ? 0.5 : j / (cnt - 1);
      const jitter = li >= 3 ? Math.sin(j * 2.7 + li * 1.3) * 9 : 0;
      nodes.push({
        x: 480 + (u - 0.5) * span,
        y: S05_LAYERS_Y[li] + jitter,
        layer: li,
      });
    }
  });
  return nodes;
})();

type ConvEdge = {a: number; b: number; layer: number; dense: boolean};
const S05_EDGES: readonly ConvEdge[] = (() => {
  const edges: ConvEdge[] = [];
  const offsets: number[] = [];
  let off = 0;
  for (const c of S05_LAYER_COUNTS) {
    offsets.push(off);
    off += c;
  }
  for (let li = 0; li < S05_LAYER_COUNTS.length - 1; li++) {
    const cA = S05_LAYER_COUNTS[li];
    const cB = S05_LAYER_COUNTS[li + 1];
    for (let i = 0; i < cA; i++) {
      for (let j = 0; j < cB; j++) {
        const uA = cA === 1 ? 0.5 : i / (cA - 1);
        const uB = cB === 1 ? 0.5 : j / (cB - 1);
        const dist = Math.abs(uA - uB);
        if (li < 2 || dist <= 0.36 || ((i * 7 + j * 11) % 5 === 0 && dist <= 0.62)) {
          edges.push({
            a: offsets[li] + i,
            b: offsets[li + 1] + j,
            layer: li,
            dense: li >= 2,
          });
        }
      }
    }
  }
  return edges;
})();

// --- s05: Standard Normal Table Data (exact Phi(z) values) ---
const S05_TABLE_ROWS = ['0.0', '0.5', '1.0', '1.5', '2.0'];
const S05_TABLE_COLS = ['.00', '.02', '.04', '.06'];
const S05_TABLE_VALS: readonly (readonly string[])[] = S05_TABLE_ROWS.map((rStr) =>
  S05_TABLE_COLS.map((cStr) => normalCdf(Number(rStr) + Number(cStr)).toFixed(4)),
);

// --- s06: Deterministic Brownian 2D Particle Trajectory + 25-bin Gaussian Histogram ---
const S06_WALK_STEPS = 240;
const S06_WALK: readonly Point[] = (() => {
  const rng = makeRng(2026041);
  const pts: Point[] = [[0, 0]];
  let x = 0;
  let y = 0;
  for (let i = 1; i <= S06_WALK_STEPS; i++) {
    const ang = rng() * Math.PI * 2;
    const step = 6.5 + rng() * 6.5;
    // Gentle harmonic restoring pull keeps particle well inside the 168px fluid chamber
    x = x * 0.988 + Math.cos(ang) * step;
    y = y * 0.985 + Math.sin(ang) * step;
    const r = Math.hypot(x, y);
    if (r > 132) {
      x *= 132 / r;
      y *= 132 / r;
    }
    pts.push([x, y]);
  }
  return pts;
})();

type MolKick = {ang: number; phaseOff: number; speed: number; rInner: number; rOuter: number};
const S06_MOLECULES: readonly MolKick[] = (() => {
  const rng = makeRng(604120);
  const list: MolKick[] = [];
  for (let i = 0; i < 42; i++) {
    list.push({
      ang: (i / 42) * Math.PI * 2 + (rng() - 0.5) * 0.14,
      phaseOff: rng(),
      speed: 2.4 + rng() * 2.2,
      rInner: 26 + rng() * 34,
      rOuter: 138 + rng() * 34,
    });
  }
  return list;
})();

const S06_HIST_BINS = 25;
const S06_HIST_DATA: readonly {z: number; density: number}[] = (() => {
  const rng = makeRng(31415926);
  const counts = new Array<number>(S06_HIST_BINS).fill(0);
  const zMin = -3.25;
  const zMax = 3.25;
  const binW = (zMax - zMin) / S06_HIST_BINS;
  const trials = 1600;
  const kicks = 72;
  const scale = Math.sqrt(kicks / 3); // variance of Uniform[-1, 1] is 1/3
  for (let t = 0; t < trials; t++) {
    let sum = 0;
    for (let k = 0; k < kicks; k++) {
      sum += rng() * 2 - 1;
    }
    const z = sum / scale;
    const bi = Math.floor((z - zMin) / binW);
    if (bi >= 0 && bi < S06_HIST_BINS) counts[bi]++;
  }
  return counts.map((c, i) => ({
    z: zMin + (i + 0.5) * binW,
    density: c / (trials * binW),
  }));
})();

// --- s07: Exact 3D Brownian Diffusion Bell vs. Heavy-Tailed Financial Return Ridge ---
function s07Sigma(t: number): number {
  return 0.72 * Math.sqrt(Math.max(0.35, t));
}

function s07GaussZ(r: number, t: number): number {
  const sig = s07Sigma(t);
  return 2.75 * normalPdf(r, 0, sig);
}

/** Student-t-like heavy-tailed empirical density: matches center shoulder yet flares high in |r| > 2 wings. */
function s07HeavyZ(r: number, t: number): number {
  const sig = s07Sigma(t);
  const u = r / sig;
  // Exact normalized power-law tail profile (nu ~ 2.4): flares 8x-40x above Gaussian in outer wings!
  const dens = (0.435 / sig) * Math.pow(1 + (u * u) / 2.25, -1.52);
  return 2.75 * dens;
}

// ============================================================================
// ACT 1 SCENES — s01_l20_opening_limit_summit .. s08_normal_table_mechanics
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s01: Finishing Limit Theorems and Why Sums Drift
  // frames=3700, speechFrames=3661, holdFrames=0, all anims finish <= 3570
  // --------------------------------------------------------------------------
  s01_l20_opening_limit_summit: (g, b) => {
    const intro = b.intro(0.5);

    // Word-locked beats from act1_sheet.txt (all finish <= 3570 << 3640!)
    const tLimitHdr = onAt(b, 380, 68); // "limit theorems"
    const tWlln = onAt(b, 624, 60); // "Weak Law of Large Numbers"
    const tBridgeArc = onAt(b, 726, 68); // "opened the Central Limit Theorem"
    const tCltHdr = onAt(b, 769, 68); // "Central Limit Theorem"
    const tSaysNot = onAt(b, 983, 72); // "what the CLT says, what it does not say"
    const tApp1 = onAt(b, 1246, 54); // "cargo shipping"
    const tApp2 = onAt(b, 1312, 54); // "polling"
    const tApp3 = onAt(b, 1367, 54); // "binomial distribution"
    const tIntroOut = offAt(b, 1442, 52); // clears opening roadmap cleanly by f=1494 before i.i.d. stage!

    const tIidField = onAt(b, 1506, 92); // "a large collection of independent identically distributed"
    const tIidTag = onAt(b, 1592, 64); // "independent identically distributed"
    const tXList = onAt(b, 1789, 72); // "X sub one through X sub n"
    const tMu = onAt(b, 1944, 64); // "finite mean mu"
    const tSig2 = onAt(b, 2034, 64); // "finite variance sigma squared"
    const tPrism = onAt(b, 2243, 84); // "distribution of their sum"
    const tSnEq = onAt(b, 2320, 84); // "their sum S sub n"
    const tCurveIn = onAt(b, 2352, 72); // initial S_n at n = 1
    const tGrow5 = onAt(b, 2560, 100); // "S_n is approximately normal" (n: 1 -> 5)
    const tWarn = onAt(b, 2864, 72); // "casual wording cannot be quite right"
    const tGrow20 = onAt(b, 3012, 156); // "As n grows toward infinity" (n: 5 -> 20)
    const tGrow60 = onAt(b, 3180, 230); // "drifts at mean n mu and spreads wider forever" (n: 20 -> 60, ends 3410)
    const tMeanEq = onAt(b, 3206, 72); // "mean n mu"
    const tVarEq = onAt(b, 3289, 72); // "spreads wider forever"
    const tNoLimit = onAt(b, 3464, 96); // "never settles into any fixed limiting distribution" (ends 3560!)
    // Bounded stream clock settles 100% by f=3510 (190f static tail -> 60f shimmer = 0!)
    const uFlow = ease(onAt(b, 1510, 2000));

    // ---- Top Minimalist Header (zero early CLT spoiler!) ----
    safeText(g, 'MIT 6.041  ·  Lecture 20', 960, 52, 22, 'gloss', {
      color: P.gloss,
      a: intro * 0.9,
      weight: 700,
    });
    const [hdr1Out, hdr2In] = phaseSwap(tCltHdr);
    if (tLimitHdr > 0.008 && hdr1Out > 0.008) {
      safeText(g, 'Limit Theorems', 960, 100, 38, 'anchor', {
        color: P.white,
        a: ease(tLimitHdr) * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Central Limit Theorem', 960, 100, 38, 'anchor', {
        color: P.green,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- PHASE A (SEG 02-05): Opening Summit Constellation (clears cleanly by f=1494) ----
    if (tIntroOut > 0.008) {
      // Subtle horizon arc anchoring opening milestone
      const arcPts: Point[] = [];
      for (let i = 0; i <= 56; i++) {
        const u = i / 56;
        arcPts.push([mix(240, 1680, u), 292 - Math.sin(u * Math.PI) * 58]);
      }
      g.path(arcPts, P.axis, 1.6, intro * tIntroOut * 0.45);

      if (tWlln > 0.008) {
        const aW = ease(tWlln) * tIntroOut;
        drawGlowDot(g, 520, 258, 9.5, P.cyan, {a: aW, glow: 14});
        drawRing(g, 520, 258, 22, P.cyan, {st: 1.8, a: aW * 0.55, glow: 6});
        safeText(g, 'Weak Law of Large Numbers', 520, 314, 24, 'anchor', {
          color: P.lightCyan,
          a: aW,
          weight: 700,
        });
      }

      if (tBridgeArc > 0.008) {
        const aB = ease(tBridgeArc) * tIntroOut;
        drawCalloutArc(g, [554, 252], [1366, 252], {
          bend: -0.14,
          color: P.gold,
          st: 2.8,
          a: aB * 0.9,
          t: tBridgeArc,
          glow: 10,
        });
        drawGlowDot(g, 1400, 258, 11.5, P.green, {a: aB, glow: 18});
        drawRing(g, 1400, 258, 28, P.green, {st: 2.2, a: aB * 0.72, glow: 10});
        safeText(g, 'Central Limit Theorem', 1400, 314, 26, 'anchor', {
          color: P.green,
          a: aB,
          weight: 700,
        });
      }

      if (tSaysNot > 0.008) {
        const aS = ease(tSaysNot) * tIntroOut;
        drawCalloutArc(g, [1320, 344], [678, 434], {
          bend: -0.09,
          color: P.green,
          st: 2.0,
          a: aS * 0.78,
          t: tSaysNot,
          glow: 6,
        });
        drawCalloutArc(g, [1415, 344], [1302, 434], {
          bend: 0.1,
          color: P.coral,
          st: 2.0,
          a: aS * 0.78,
          t: tSaysNot,
          glow: 6,
        });
        drawGlowDot(g, 640, 444, 6.5, P.green, {a: aS, glow: 10});
        safeText(g, 'What It Asserts', 640, 488, 25, 'anchor', {color: P.green, a: aS, weight: 700});
        drawGlowDot(g, 1280, 444, 6.5, P.coral, {a: aS, glow: 10});
        safeText(g, 'What It Does Not', 1280, 488, 25, 'anchor', {color: P.coral, a: aS, weight: 700});
      }

      // Three crisp application emblems (Cargo Shipping, Polling, Binomial)
      if (tApp1 > 0.008) {
        const a1 = ease(tApp1) * tIntroOut;
        const cx = 440;
        const cy = 626;
        // Minimalist geometric cargo wing polygon (zero g.rect!)
        g.poly(
          [
            [cx - 34, cy],
            [cx + 32, cy - 12],
            [cx + 42, cy],
            [cx + 32, cy + 10],
          ],
          {fill: P.cyan, fillAlpha: 0.25, line: P.cyan, st: 2.2, a: a1, glow: 8},
        );
        g.line([cx - 6, cy - 26, cx + 10, cy + 26], P.lightCyan, 2.4, a1 * 0.85);
        safeText(g, 'Cargo Shipping', cx, 684, 24, 'anchor', {color: P.white, a: a1, weight: 700});
      }
      if (tApp2 > 0.008) {
        const a2 = ease(tApp2) * tIntroOut;
        const cx = 960;
        const cy = 626;
        for (let k = -2; k <= 2; k++) {
          const px = cx + k * 18;
          const py = cy + ((k + 4) % 2 === 0 ? -9 : 9);
          drawGlowDot(g, px, py, 5.2, k % 2 === 0 ? P.gold : P.cyan, {a: a2, glow: 8});
        }
        safeText(g, 'Statistical Polling', cx, 684, 24, 'anchor', {color: P.white, a: a2, weight: 700});
      }
      if (tApp3 > 0.008) {
        const a3 = ease(tApp3) * tIntroOut;
        const cx = 1480;
        const baseY = 650;
        const hs = [14, 34, 52, 34, 14];
        hs.forEach((h, i) => {
          drawPolyBar(g, cx + (i - 2) * 16, 10, baseY, baseY - h, P.green, {
            fillAlpha: 0.42,
            st: 1.6,
            a: a3,
            glow: 6,
          });
        });
        safeText(g, 'Binomial Approximation', cx, 684, 24, 'anchor', {color: P.white, a: a3, weight: 700});
      }
    }

    // ---- PHASE B (SEG 06-12): i.i.d. Pulses -> Summation Prism -> Unscaled Drift S_n ----
    const prismX = 602;
    const prismY = 536;

    if (tIidField > 0.008) {
      const aF = ease(tIidField);
      const laneYs = [416, 476, 536, 596, 656];

      laneYs.forEach((ly, li) => {
        const stag = ease(clamp(aF * 1.45 - li * 0.1));
        if (stag <= 0.01) return;
        // Identical miniature cyan skewed pulse profile per lane (visually encodes "identically distributed")
        const miniPts: Point[] = [];
        for (let j = 0; j <= 28; j++) {
          const u = j / 28;
          const mx = mix(170, 315, u);
          const z = (u - 0.34) * 5.2;
          const mh = stdGammaPdf(z, 3.2) * 62;
          miniPts.push([mx, ly + 18 - mh]);
        }
        g.path(miniPts, P.cyan, 2.2, stag * 0.9, true, false, 7);
        g.line([165, ly + 18, 322, ly + 18], P.axis, 1.2, stag * 0.55);

        // Graceful cyan flow stream converging from lane into summation prism
        const p0: Point = [334, ly + 6];
        const c1: Point = [438, ly + 6];
        const c2: Point = [480, prismY + (ly - prismY) * 0.28];
        const p1: Point = [prismX - 52, prismY + (ly - prismY) * 0.16];
        g.bezier(p0, c1, c2, p1, P.cyan, {
          st: 1.8,
          a: stag * mix(0.45, 0.72, ease(tPrism)),
          t: stag,
          glow: 5,
        });

        // Smoothly traveling luminous pulse dot (zero pop at wrap because alpha = sin(pi * loc))
        const loc = (uFlow * 3.2 + li * 0.21) % 1;
        const pulseA = Math.sin(loc * Math.PI) * stag * 0.92;
        if (pulseA > 0.02) {
          const om = 1 - loc;
          const bx =
            om * om * om * p0[0] +
            3 * om * om * loc * c1[0] +
            3 * om * loc * loc * c2[0] +
            loc * loc * loc * p1[0];
          const by =
            om * om * om * p0[1] +
            3 * om * om * loc * c1[1] +
            3 * om * loc * loc * c2[1] +
            loc * loc * loc * p1[1];
          drawGlowDot(g, bx, by, 4.8, P.lightCyan, {a: pulseA, glow: 10});
        }
      });

      if (tIidTag > 0.008) {
        safeText(g, 'i.i.d. Inputs', 244, 728, 24, 'anchor', {
          color: P.lightCyan,
          a: ease(tIidTag),
          weight: 700,
        });
      }
    }

    // Left-stage mathematical specs (X_1..X_n, mean mu, variance sigma^2)
    if (tXList > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{X_1, X_2, \\dots, X_n}`,
        270,
        198,
        34,
        'formula',
        {color: P.white, a: clamp(tXList * 1.4), write: tXList, glow: 10},
      );
    }
    if (tMu > 0.008) {
      g.tex(
        `\\mathbb{E}[X_i] = \\textcolor{${P.cyan}}{\\mu}`,
        270,
        266,
        30,
        'formula',
        {color: P.white, a: clamp(tMu * 1.4), write: tMu, glow: 8},
      );
    }
    if (tSig2 > 0.008) {
      g.tex(
        `\\operatorname{var}(X_i) = \\textcolor{${P.cyan}}{\\sigma^2}`,
        270,
        328,
        30,
        'formula',
        {color: P.white, a: clamp(tSig2 * 1.4), write: tSig2, glow: 8},
      );
    }

    // Luminous Summation Prism
    if (tPrism > 0.008) {
      const aP = ease(tPrism);
      drawOpticalPrism(g, prismX, prismY, 52, 74, P.cyan, P.gold, {a: aP, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{\\Sigma}`, prismX, prismY, 38, 'formula', {a: aP, glow: 12});
      // Output luminous beam from prism to right coordinate axis
      g.line([prismX + 54, prismY, 728, prismY], P.gold, 2.8, aP * 0.85, true, true, false, 10);
    }

    // Hero Sum Formula S_n = X_1 + X_2 + ... + X_n
    if (tSnEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{S_n} = \\textcolor{${P.cyan}}{X_1 + X_2 + \\cdots + X_n}`,
        1278,
        194,
        38,
        'formula',
        {color: P.white, a: clamp(tSnEq * 1.4), write: tSnEq, glow: 12},
      );
    }

    // ---- RIGHT STAGE: Unscaled Sum S_n Drifting Right (n*mu) and Flattening (n*sigma^2) ----
    const ax = createAxes2D({
      x0: 752,
      x1: 1806,
      y0: 682,
      y1: 356,
      xRange: [-4, 80],
      yRange: [0, 0.44],
    });
    const mu0 = 1.05;
    const sig0 = 1.0;

    if (tCurveIn > 0.008) {
      const aC = ease(tCurveIn);
      drawCleanAxes(g, ax, {
        a: aC,
        xTicks: [0, 20, 40, 60],
        yTicks: [],
        showY: false,
        axisColor: P.gloss,
        xTipExtra: 32,
      });

      // Continuous n trajectory: 1 -> 5 -> 20 -> 60 (100% monotonic, finishes f=3410)
      const n1 = mix(1, 5, ease(tGrow5));
      const n2 = mix(n1, 20, ease(tGrow20));
      const nLive = mix(n2, 60, ease(tGrow60));
      const meanLive = nLive * mu0;
      const sigLive = Math.sqrt(nLive) * sig0;

      // Faint cyan ghost snapshots left behind at n = 1, 5, 20 so the slide & flatten is unmistakable!
      const ghosts = [
        {n: 1, fade: ease(tGrow5)},
        {n: 5, fade: ease(tGrow20)},
        {n: 20, fade: ease(tGrow60)},
      ];
      for (const gh of ghosts) {
        if (gh.fade <= 0.02) continue;
        const mG = gh.n * mu0;
        const sG = Math.sqrt(gh.n) * sig0;
        const fnG = (x: number) => stdGammaPdf((x - mG) / sG, Math.max(2.5, gh.n * 2.5)) / sG;
        drawCurve2D(g, ax, fnG, {
          xMin: Math.max(-3.5, mG - 4 * sG),
          xMax: Math.min(79.5, mG + 4 * sG),
          color: P.cyan,
          st: 1.8,
          a: aC * gh.fade * 0.28,
          dashed: true,
          glow: 0,
        });
      }

      // Live drifting & flattening S_n curve with smooth dual-layer crossfade (cyan/gold -> coral mist)
      const fnLive = (x: number) => stdGammaPdf((x - meanLive) / sigLive, Math.max(2.5, nLive * 2.5)) / sigLive;
      const [normA, coralA] = crossfade(tWarn);
      const xLo = Math.max(-3.8, meanLive - 4.2 * sigLive);
      const xHi = Math.min(79.8, meanLive + 4.2 * sigLive);

      if (normA > 0.01) {
        drawShadedUnder(g, ax, fnLive, xLo, xHi, P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.28,
          a: aC * normA,
          steps: 76,
          lineColor: P.cyan,
          st: 3.4,
          glow: 10,
        });
      }
      if (coralA > 0.01) {
        drawShadedUnder(g, ax, fnLive, xLo, xHi, P.coral, {
          fill2: P.orange,
          fillAlpha: mix(0.28, 0.2, ease(tGrow60)),
          a: aC * coralA,
          steps: 76,
          lineColor: P.coral,
          st: 3.2,
          glow: mix(10, 6, ease(tGrow60)),
        });
      }

      // Live vertical mean beacon sliding rightward at x = n * mu (dashed, arrow=false!)
      const sxMean = ax.px(meanLive);
      const syPeak = ax.py(fnLive(meanLive));
      g.line([sxMean, ax.y0, sxMean, Math.min(ax.y0 - 20, syPeak - 14)], P.gold, 2.0, aC * 0.85, false, false, true);
      drawGlowDot(g, sxMean, ax.y0, 5.5, P.gold, {a: aC, glow: 10});

      // Fixed-slot live n counter cleanly tucked in top-right free sky (zero curve collision!)
      const nInt = Math.round(nLive);
      g.tex(`\\textcolor{${P.gold}}{n = ${nInt}}`, 1712, 370, 32, 'formula', {
        a: aC,
        glow: 10,
      });
    }

    // Moment Divergence Formulas (y = 278, cleanly separated from S_n hero at y = 194 and curve below!)
    if (tMeanEq > 0.008) {
      g.tex(
        `\\mathbb{E}[S_n] = \\textcolor{${P.gold}}{n\\mu} \\to \\infty`,
        1030,
        278,
        30,
        'formula',
        {color: P.white, a: clamp(tMeanEq * 1.4), write: tMeanEq, glow: 8},
      );
    }
    if (tVarEq > 0.008) {
      g.tex(
        `\\operatorname{var}(S_n) = \\textcolor{${P.coral}}{n\\sigma^2} \\to \\infty`,
        1520,
        278,
        30,
        'formula',
        {color: P.white, a: clamp(tVarEq * 1.4), write: tVarEq, glow: 8},
      );
    }

    // Unscaled Drift & No Fixed Limiting Curve Closing Anchor
    if (tWarn > 0.008) {
      safeText(g, 'Unscaled Drift', 1278, 770, 25, 'anchor', {
        color: P.coral,
        a: ease(tWarn),
        weight: 700,
      });
    }
    if (tNoLimit > 0.008) {
      const uNL = ease(tNoLimit);
      // Rightward drift arrow beneath axis from n=5 to n=60
      const xStart = ax.px(5 * mu0);
      const xEndDrift = mix(xStart, ax.px(60 * mu0), uNL);
      g.line([xStart, ax.y0 + 54, xEndDrift, ax.y0 + 54], P.coral, 2.6, uNL * 0.9, true, true, false, 8);
      safeText(g, 'No Fixed Limiting Distribution', 1278, 826, 26, 'anchor', {
        color: P.coral,
        a: uNL,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s02: Standardizing the Sum to Lock Center and Spread
  // frames=3746, speechFrames=3707, holdFrames=0, all anims finish <= 3630
  // --------------------------------------------------------------------------
  s02_standardization_anchor: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3628 << 3686!)
    const tTitle = onAt(b, 163, 64); // "standardize the sum S_n"
    const tStepSub = onAt(b, 490, 60); // "subtract the mean"
    const tStepDiv = onAt(b, 560, 60); // "divide by the standard deviation"
    const tMeanSn = onAt(b, 840, 72); // "mean of S_n equals n times mu"
    const tVarSn = onAt(b, 1298, 72); // "variance n times sigma squared"
    const tSdSn = onAt(b, 1710, 72); // "standard deviation ... sigma square root of n"

    const tSwapDef = onAt(b, 1850, 64); // "Define standardized sum Z_n" (clears top moment ledger)
    const tZnHero = onAt(b, 1952, 132); // "Z_n as (S_n - n mu) / (sigma sqrt n)"

    const tPull = onAt(b, 2466, 136); // "subtracting n mu pins its mean cleanly to zero" (ends 2602)
    const tInvMean = onAt(b, 2566, 72); // "pins its mean cleanly to zero"
    const tCompress = onAt(b, 2715, 148); // "Dividing by sigma sqrt n scales variance to one" (ends 2863)
    const tInvVar = onAt(b, 2839, 72); // "scales its variance permanently to one"
    const tSweepN = onAt(b, 3148, 240); // "still evolves with n, yet cannot drift or flatten" (ends 3388)
    const tPoised = onAt(b, 3532, 96); // "Z_n is poised to settle into a universal shape" (ends 3628!)

    const [topLedgerOut, heroIn] = phaseSwap(tSwapDef);

    // ---- Top Minimalist Header ----
    safeText(g, 'Standardizing the Sum', 960, 54, 36, 'anchor', {
      color: P.white,
      a: Math.max(intro * 0.45, ease(tTitle)),
      weight: 700,
    });

    // ---- PHASE A TOP LEDGER (y = 132..218): Two Steps + Moments of S_n (clears cleanly at tSwapDef) ----
    if (topLedgerOut > 0.008) {
      if (tStepSub > 0.008) {
        safeText(g, 'Subtract Mean', 520, 130, 24, 'anchor', {
          color: P.gold,
          a: ease(tStepSub) * topLedgerOut,
          weight: 700,
        });
      }
      if (tStepDiv > 0.008) {
        safeText(g, 'Divide by Standard Deviation', 1320, 130, 24, 'anchor', {
          color: P.gold,
          a: ease(tStepDiv) * topLedgerOut,
          weight: 700,
        });
      }
      if (tMeanSn > 0.008) {
        g.tex(
          `\\mathbb{E}[S_n] = \\textcolor{${P.gold}}{n\\mu}`,
          520,
          212,
          34,
          'formula',
          {color: P.white, a: clamp(tMeanSn * 1.4) * topLedgerOut, write: tMeanSn, glow: 10},
        );
      }
      if (tVarSn > 0.008) {
        g.tex(
          `\\operatorname{var}(S_n) = \\textcolor{${P.cyan}}{n\\sigma^2}`,
          1010,
          212,
          34,
          'formula',
          {color: P.white, a: clamp(tVarSn * 1.4) * topLedgerOut, write: tVarSn, glow: 10},
        );
      }
      if (tSdSn > 0.008) {
        g.tex(
          `\\sigma_{S_n} = \\textcolor{${P.gold}}{\\sigma\\sqrt{n}}`,
          1490,
          212,
          34,
          'formula',
          {color: P.white, a: clamp(tSdSn * 1.4) * topLedgerOut, write: tSdSn, glow: 10},
        );
      }
    }

    // ---- PHASE B TOP HERO (y = 188): Z_n Formula + Locked Invariants ----
    if (heroIn > 0.008 && tZnHero > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{Z_n} = \\frac{S_n - \\textcolor{${P.gold}}{n\\mu}}{\\textcolor{${P.gold}}{\\sigma\\sqrt{n}}}`,
        960,
        186,
        44,
        'formula',
        {color: P.white, a: clamp(tZnHero * 1.4) * heroIn, write: tZnHero, glow: 14},
      );
    }
    if (tInvMean > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{Z_n}] = \\textcolor{${P.green}}{0}`,
        410,
        186,
        36,
        'formula',
        {color: P.white, a: clamp(tInvMean * 1.4), write: tInvMean, glow: 12},
      );
    }
    if (tInvVar > 0.008) {
      g.tex(
        `\\operatorname{var}(\\textcolor{${P.gold}}{Z_n}) = \\textcolor{${P.green}}{1}`,
        1510,
        186,
        36,
        'formula',
        {color: P.white, a: clamp(tInvVar * 1.4), write: tInvVar, glow: 12},
      );
    }

    // ---- HERO MECHANICAL STANDARDIZATION STAGE ----
    // xRange: [-5.5, 9.8] so 0 sits cleanly near left-center (x ~ 710) and raw S_n sits at +4.8 (x ~ 1210)
    const ax = createAxes2D({
      x0: 145,
      x1: 1745,
      y0: 696,
      y1: 318,
      xRange: [-5.5, 9.8],
      yRange: [0, 0.56],
    });
    drawCleanAxes(g, ax, {
      a: intro,
      xTicks: [-4, -2, 0, 2, 4, 6, 8],
      yTicks: [],
      showY: false,
      axisColor: P.gloss,
      tickOffset: 36,
      xTipExtra: 32,
    });

    const uPull = ease(tPull);
    const uComp = ease(tCompress);
    const uSweep = ease(tSweepN);

    // Live exact curve parameters: starts at center=4.8, sigma=2.05, skewed k=3.2;
    // Stage 1 pulls center 4.8 -> 0.0; Stage 2 squeezes sigma 2.05 -> 1.0;
    // Stage 3 sweeps n: 2 -> 50 (k: 3.2 -> 55) while center=0 and sigma=1 stay immovable!
    const curCenter = mix(4.8, 0.0, uPull);
    const curSigma = mix(2.05, 1.0, uComp);
    const kLive = Math.exp(mix(Math.log(3.2), Math.log(55), uSweep));
    const liveFn = (x: number) => stdGammaPdf((x - curCenter) / curSigma, kLive) / curSigma;

    const xZero = ax.px(0);
    const xRawMean = ax.px(4.8);
    const xCurMean = ax.px(curCenter);

    // Fixed Vertical Anchor Beam at 0 (rises at Stage 1 pull and stays locked!)
    if (uPull > 0.008) {
      g.line([xZero, ax.y0, xZero, ax.y1 - 8], P.gold, 2.8, uPull * 0.88, false, true, true, 10);
      drawFulcrum(g, xZero, ax.y0 + 2, {w: 18, h: 13, color: P.gold, a: uPull, glow: 12});
    }

    // Faint ghost of original drifting S_n curve so the leftward pull & compression stay readable
    if (uPull > 0.02) {
      const ghostFn = (x: number) => stdGammaPdf((x - 4.8) / 2.05, 3.2) / 2.05;
      drawCurve2D(g, ax, ghostFn, {
        xMin: -0.5,
        xMax: 9.7,
        color: P.cyan,
        st: 1.8,
        a: uPull * 0.24,
        dashed: true,
        glow: 0,
      });
    }

    // Live curve with smooth 3-way color transition: cyan (raw S_n) -> gold (standardized) -> emerald (universal limit)
    const [cyanA, goldMixA] = crossfade(tCompress);
    const [preEmeraldA, emeraldA] = crossfade(tPoised);
    const xLo = Math.max(-5.4, curCenter - 4.2 * curSigma);
    const xHi = Math.min(9.7, curCenter + 4.4 * curSigma);

    if (cyanA > 0.01) {
      drawShadedUnder(g, ax, liveFn, xLo, xHi, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.26,
        a: intro * cyanA,
        steps: 90,
        lineColor: P.cyan,
        st: 3.4,
        glow: 10,
      });
    }
    if (goldMixA * preEmeraldA > 0.01) {
      drawShadedUnder(g, ax, liveFn, xLo, xHi, P.gold, {
        fill2: P.orange,
        fillAlpha: 0.24,
        a: intro * goldMixA * preEmeraldA,
        steps: 90,
        lineColor: P.gold,
        st: 3.6,
        glow: 12,
      });
    }
    if (goldMixA * emeraldA > 0.01) {
      drawShadedUnder(g, ax, liveFn, xLo, xHi, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.28,
        a: intro * goldMixA * emeraldA,
        steps: 90,
        lineColor: P.green,
        st: 3.8,
        glow: 14,
      });
    }

    // Initial raw S_n mean marker + spread brace before mechanical pull
    const prePullFade = offAt(b, 2450, 48);
    if (tMeanSn > 0.008 && prePullFade > 0.008) {
      const aM = ease(tMeanSn) * prePullFade;
      g.line([xRawMean, ax.y0, xRawMean, ax.py(0.24)], P.gold, 2.2, aM * 0.85, false, false, true);
      drawGlowDot(g, xRawMean, ax.y0, 6.0, P.gold, {a: aM, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{n\\mu}`, xRawMean, ax.py(0.28), 28, 'formula', {a: aM, glow: 8});
    }
    if (tSdSn > 0.008 && prePullFade > 0.008) {
      const aS = ease(tSdSn) * prePullFade;
      const bx0 = ax.px(4.8 - 2.05);
      const bx1 = ax.px(4.8 + 2.05);
      drawBrace(g, bx0, bx1, ax.y0 + 58, {dir: 'down', depth: 14, color: P.gold, st: 2.2, a: aS, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{2\\sigma\\sqrt{n}}`, xRawMean, ax.y0 + 104, 26, 'formula', {a: aS, glow: 8});
    }

    // ---- MECHANICAL STAGE 1: Golden Tether Pulling Curve Left by -n*mu ----
    const tetherFade = offAt(b, 2675, 48);
    if (uPull > 0.008 && tetherFade > 0.008) {
      const aT = Math.min(1, uPull * 2.2) * tetherFade;
      const tetherY = ax.py(0.14);
      g.line([xZero, tetherY, xCurMean, tetherY], P.gold, 3.2, aT * 0.92, false, true, false, 12);
      drawGlowDot(g, xCurMean, tetherY, 6.5, P.gold, {a: aT, glow: 14});
      drawGlowDot(g, xZero, tetherY, 6.5, P.gold, {a: aT, glow: 14});
      // Curved tension arrow above showing -n*mu displacement
      drawCalloutArc(g, [xRawMean, ax.py(0.29)], [xZero + 20, ax.py(0.29)], {
        bend: 0.13,
        color: P.gold,
        st: 2.4,
        a: aT * 0.9,
        t: uPull,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{-n\\mu}`, (xZero + xRawMean) * 0.5, ax.py(0.45), 32, 'formula', {
        a: aT,
        glow: 10,
      });
    }

    // ---- MECHANICAL STAGE 2: Twin Golden Caliper Jaws Compressing Spread by 1/(sigma sqrt n) ----
    if (uComp > 0.008) {
      const jawL = ax.px(curCenter - curSigma);
      const jawR = ax.px(curCenter + curSigma);
      const jawFade = mix(1.0, 0.55, ease(tPoised));
      drawCaliperJaw(g, jawL, ax.py(0.34), ax.py(0.06), 'left', P.gold, {
        a: uComp * jawFade,
        glow: 10,
      });
      drawCaliperJaw(g, jawR, ax.py(0.34), ax.py(0.06), 'right', P.gold, {
        a: uComp * jawFade,
        glow: 10,
      });

      // Scale factor label neatly above right caliper during compression (fades cleanly when n-sweep begins)
      const compLblFade = offAt(b, 3080, 48);
      if (compLblFade > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\div\\,\\sigma\\sqrt{n}}`,
          jawR + 115,
          ax.py(0.24),
          28,
          'formula',
          {a: uComp * compLblFade, glow: 10},
        );
      }

      // Unit-variance locked brace below [-1, +1] once compressed
      if (tInvVar > 0.008) {
        const aB = ease(tInvVar);
        drawBrace(g, ax.px(-1), ax.px(1), ax.y0 + 58, {
          dir: 'down',
          depth: 13,
          color: P.green,
          st: 2.2,
          a: aB,
          glow: 8,
        });
        g.tex(`\\textcolor{${P.green}}{\\sigma = 1}`, xZero, ax.y0 + 104, 26, 'formula', {a: aB, glow: 8});
      }
    }

    // ---- STAGE 3: Live n Sweep (n = 2 -> 50) Showing Skew Melting While Anchored! ----
    if (tSweepN > 0.008) {
      const aN = ease(tSweepN);
      const nDisp = Math.round(mix(2, 50, uSweep));
      g.tex(`\\textcolor{${P.cyan}}{n = ${nDisp}}`, 1495, 388, 36, 'formula', {a: aN, glow: 10});
      safeText(g, 'Shape Evolves  ·  Anchor Holds', 1495, 444, 22, 'gloss', {
        color: P.gloss,
        a: aN * 0.9,
        weight: 700,
      });
    }

    if (tPoised > 0.008) {
      safeText(g, 'Anchored at Zero  ·  Unit Width Locked', 1495, 512, 24, 'anchor', {
        color: P.green,
        a: ease(tPoised),
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s03: The Formal Central Limit Theorem for CDFs
  // frames=3579, speechFrames=3540, holdFrames=0, all anims finish <= 3500
  // --------------------------------------------------------------------------
  s03_clt_cdf_theorem: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked beats from act1_sheet.txt (all finish <= 3498 << 3519!)
    const tLeftStage = onAt(b, 326, 72); // "As n grows without bound"
    const tMorphN = onAt(b, 462, 230); // "distribution of Z_n settles smoothly into one asymptotic shape" (ends 692)
    const tRightBell = onAt(b, 857, 92); // "standard normal distribution with zero mean and unit variance"
    const tPhiOverlay = onAt(b, 1295, 92); // "links the CDF of Z_n to that of a standard normal Z"
    const tThreshC = onAt(b, 1589, 72); // "Pick any real threshold c"
    const tGlideC = onAt(b, 1658, 180); // "anywhere along the number line" (glides cleanly, ends 1838)

    const tEq1 = onAt(b, 1924, 72); // "the probability that Z_n is at most c"
    const tSwap2 = onAt(b, 2086, 60); // "equals Phi of c"
    const tEq2Write = onAt(b, 2120, 90);
    const tShadeBell = onAt(b, 2148, 84); // right bell shading up to c
    const tSwap3 = onAt(b, 2412, 64); // "In integral form"
    const tEq3Write = onAt(b, 2450, 118); // full CLT integral identity (finishes 2568)
    const tUnderline = onAt(b, 2840, 76); // "This single identity transforms..."
    const tTableNote = onAt(b, 3426, 72); // "Phi of c waits in a normal table" (ends 3498!)

    const [eq1Out, eq2In] = phaseSwap(tSwap2);
    const [eq2Out, eq3In] = phaseSwap(tSwap3);

    // ---- Top Minimalist Header ----
    safeText(g, 'The Central Limit Theorem', 960, 52, 36, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // ---- TOP HERO THEOREM SLOT (cx = 960, y = 166): Strictly Disjoint 3-Phase Handoff ----
    if (tEq1 > 0.008 && eq1Out > 0.008) {
      g.tex(
        `\\lim_{n \\to \\infty} P(\\textcolor{${P.cyan}}{Z_n} \\le \\textcolor{${P.gold}}{c})`,
        960,
        166,
        38,
        'formula',
        {color: P.white, a: clamp(tEq1 * 1.4) * eq1Out, write: tEq1, glow: 12},
      );
    }
    if (eq2In > 0.008 && eq2Out > 0.008 && tEq2Write > 0.008) {
      g.tex(
        `\\lim_{n \\to \\infty} P(\\textcolor{${P.cyan}}{Z_n} \\le \\textcolor{${P.gold}}{c}) = \\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{c}) = P(\\textcolor{${P.green}}{Z} \\le \\textcolor{${P.gold}}{c})`,
        960,
        166,
        36,
        'formula',
        {color: P.white, a: clamp(tEq2Write * 1.4) * eq2In * eq2Out, write: tEq2Write, glow: 12},
      );
    }
    if (eq3In > 0.008 && tEq3Write > 0.008) {
      g.tex(
        `\\lim_{n \\to \\infty} P(\\textcolor{${P.cyan}}{Z_n} \\le \\textcolor{${P.gold}}{c}) = \\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{c}) = \\frac{1}{\\sqrt{2\\pi}} \\int_{-\\infty}^{\\textcolor{${P.gold}}{c}} e^{-t^2/2}\\,dt`,
        960,
        166,
        33,
        'formula',
        {color: P.white, a: clamp(tEq3Write * 1.4) * eq3In, write: tEq3Write, glow: 14},
      );
    }
    if (tUnderline > 0.008) {
      const aU = ease(tUnderline);
      g.line([360, 224, mix(360, 1560, aU), 224], P.green, 2.2, aU * 0.78, false, false, false, 10);
    }

    // ---- TWIN HORIZONTAL STAGE: Left Empirical CDF F_{Z_n}(c) | Right Standard Normal Bell N(0,1) ----
    const axL = createAxes2D({
      x0: 155,
      x1: 855,
      y0: 686,
      y1: 332,
      xRange: [-3.4, 3.4],
      yRange: [0, 1.08],
    });
    const axR = createAxes2D({
      x0: 1075,
      x1: 1775,
      y0: 686,
      y1: 332,
      xRange: [-3.4, 3.4],
      yRange: [0, 0.44],
    });

    // Subtle central hairline divider (ZERO boxes!)
    if (tRightBell > 0.008) {
      g.line([960, 272, 960, 774], P.axis, 1.5, ease(tRightBell) * 0.55);
    }

    // Gliding golden threshold c (smoothly sweeps 0.45 -> -0.55 -> +1.15 and settles at f=1838!)
    const uG = ease(tGlideC);
    const cVal =
      uG < 0.45
        ? mix(0.45, -0.55, ease(uG / 0.45))
        : mix(-0.55, 1.15, ease((uG - 0.45) / 0.55));
    const phiAtC = normalCdf(cVal);

    // ---- LEFT STAGE: Empirical CDF F_{Z_n}(c) tightening onto radiant emerald Phi(c) ----
    if (tLeftStage > 0.008) {
      const aL = ease(tLeftStage);
      drawCleanAxes(g, axL, {
        a: aL,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [0, 0.5, 1],
        yFmt: (v) => (v === 0.5 ? '0.5' : String(v)),
        showY: true,
        gridAlpha: 0.08,
        xTipExtra: 28,
      });

      // Subtle dashed ceiling at y = 1.0
      g.line([axL.x0, axL.py(1), axL.x1, axL.py(1)], P.axis, 1.3, aL * 0.45, false, false, true);

      // Left stage top identity
      g.tex(
        `\\textcolor{${P.cyan}}{F_{Z_n}(c)} = P(Z_n \\le c)`,
        505,
        280,
        28,
        'formula',
        {color: P.white, a: aL, glow: 8},
      );

      // Live empirical CDF curve tightening onto Phi(c) as n climbs (tMorphN + tPhiOverlay)
      const uTight = clamp(ease(tMorphN) * 0.72 + ease(tPhiOverlay) * 0.28);
      drawCurve2D(g, axL, (x) => empiricalCdf(x, uTight), {
        xMin: -3.35,
        xMax: 3.35,
        color: P.cyan,
        st: 3.6,
        a: aL * mix(1.0, 0.72, ease(tPhiOverlay)),
        t: tLeftStage,
        glow: 10,
      });

      // Radiant emerald Phi(c) S-curve overlay locking onto the empirical CDF
      if (tPhiOverlay > 0.008) {
        drawCurve2D(g, axL, normalCdf, {
          xMin: -3.35,
          xMax: 3.35,
          color: P.green,
          st: 3.8,
          a: ease(tPhiOverlay),
          t: tPhiOverlay,
          glow: 12,
        });
      }

      // Golden threshold c cursor & horizontal readout on left CDF
      if (tThreshC > 0.008) {
        const aC = ease(tThreshC);
        const lx = axL.px(cVal);
        const ly = axL.py(phiAtC);
        g.line([lx, axL.y0, lx, ly], P.gold, 2.4, aC * 0.9, false, false, true, 8);
        g.line([lx, ly, axL.x0, ly], P.gold, 2.0, aC * 0.78, false, false, true, 6);
        drawGlowDot(g, lx, ly, 6.8, P.gold, {a: aC, glow: 14});
        drawGlowDot(g, lx, axL.y0, 5.2, P.gold, {a: aC, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{c}`, lx, axL.y0 + 58, 26, 'formula', {a: aC, glow: 8});
      }

      safeText(g, 'Empirical CDF', 505, 796, 23, 'anchor', {
        color: P.lightCyan,
        a: aL * 0.9,
        weight: 700,
      });
    }

    // ---- RIGHT STAGE: Radiant Emerald Standard Normal Bell N(0, 1) ----
    if (tRightBell > 0.008) {
      const aR = ease(tRightBell);
      drawCleanAxes(g, axR, {
        a: aR,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [],
        showY: false,
        gridAlpha: 0,
        xTipExtra: 28,
      });

      // Center vertical symmetry axis at 0 (dashed, arrow=false!)
      g.line([axR.px(0), axR.y0, axR.px(0), axR.y1 + 8], P.axis, 1.5, aR * 0.55, false, false, true);

      // Right stage header N(0, 1)
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, 1425, 280, 30, 'formula', {
        a: aR,
        glow: 10,
      });

      // Shaded emerald cumulative area (-infty, c] when Phi(c) is introduced
      if (tShadeBell > 0.008) {
        const aSh = ease(tShadeBell);
        drawShadedUnder(g, axR, (x) => normalPdf(x, 0, 1), -3.35, cVal, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.34,
          a: aSh,
          steps: 72,
          glow: 8,
        });
        // Crisp Phi(c) label inside/above shaded bulk
        g.tex(
          `\\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{c})`,
          axR.px(-0.2),
          axR.py(0.16),
          32,
          'formula',
          {a: aSh, glow: 12},
        );
      }

      // Crisp emerald bell outline on top
      drawCurve2D(g, axR, (x) => normalPdf(x, 0, 1), {
        xMin: -3.35,
        xMax: 3.35,
        color: P.green,
        st: 3.8,
        a: aR,
        t: tRightBell,
        glow: 12,
      });

      // Synchronized golden threshold c marker on right bell
      if (tThreshC > 0.008) {
        const aC = ease(tThreshC);
        const rx = axR.px(cVal);
        const ry = axR.py(normalPdf(cVal, 0, 1));
        g.line([rx, axR.y0, rx, ry], P.gold, 2.8, aC * 0.94, false, true, false, 10);
        drawGlowDot(g, rx, ry, 6.2, P.gold, {a: aC, glow: 12});
        drawGlowDot(g, rx, axR.y0, 5.2, P.gold, {a: aC, glow: 10});
        g.tex(`\\textcolor{${P.gold}}{c}`, rx, axR.y0 + 58, 26, 'formula', {a: aC, glow: 8});
      }

      // Golden height-to-area bridge arc linking Left (c, Phi(c)) directly to Right shaded bell!
      if (tShadeBell > 0.008) {
        const lx = axL.px(cVal);
        const ly = axL.py(phiAtC);
        drawCalloutArc(g, [lx + 14, ly - 8], [axR.px(-0.65), axR.py(0.24)], {
          bend: -0.18,
          color: P.gold,
          st: 2.2,
          a: ease(tShadeBell) * 0.78,
          t: tShadeBell,
          glow: 8,
        });
      }

      const [densLblOut, tblLblIn] = phaseSwap(tTableNote);
      if (densLblOut > 0.008) {
        safeText(g, 'Standard Normal Density', 1425, 796, 23, 'anchor', {
          color: P.green,
          a: aR * 0.92 * densLblOut,
          weight: 700,
        });
      }
      if (tblLblIn > 0.008) {
        safeText(g, 'Standard Normal Table', 1425, 796, 23, 'anchor', {
          color: P.green,
          a: aR * 0.92 * tblLblIn,
          weight: 700,
        });
      }
    }

    // Clean closing quantifier anchored at center bottom (above y=885!)
    if (tUnderline > 0.008) {
      g.tex(`\\forall\\,\\textcolor{${P.gold}}{c} \\in \\mathbb{R}`, 960, 796, 28, 'formula', {
        color: P.white,
        a: ease(tUnderline),
        glow: 8,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s04: Astonishing Universality and Two Summary Numbers
  // frames=3710, speechFrames=3671, holdFrames=0, all anims finish <= 3570
  // --------------------------------------------------------------------------
  s04_universality_two_numbers: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3561 << 3650!)
    const tTitle = onAt(b, 280, 68); // "sheer universality"
    const tXiCol = onAt(b, 571, 68); // "underlying random variables X_i"
    const tShape1 = onAt(b, 834, 68); // "discrete" / "fair dice"
    const tShape2 = onAt(b, 996, 68); // "skewed" / "waiting times"
    const tShape3 = onAt(b, 1087, 68); // "bimodal"
    const tShape4 = onAt(b, 1336, 68); // "U-shaped densities"
    const tShape5 = onAt(b, 1408, 68); // "quirky custom spinners"

    const tPrism = onAt(b, 1588, 84); // "As long as X_i possesses..."
    const tMuIn = onAt(b, 1649, 64); // "finite mean mu"
    const tSigIn = onAt(b, 1783, 64); // "finite positive variance sigma squared"
    const tStreams = onAt(b, 1904, 120); // "standardized sum Z_n marches inexorably"
    const tPhiOut = onAt(b, 2086, 110); // "toward the exact same standard normal limit"
    const tStdEq = onAt(b, 2668, 120); // "Look directly at the standardization formula"
    const tTwoNums = onAt(b, 3110, 96); // "only two numbers from X_i: mu and sigma squared"
    const tWash = onAt(b, 3421, 140); // "Every finer ripple ... washes away cleanly" (ends 3561!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Sheer Universality', 960, 52, 36, 'anchor', {
      color: P.white,
      a: Math.max(intro * 0.4, ease(tTitle)),
      weight: 700,
    });

    // Standardization formula revealed cleanly at top center when spoken (SEG 08, y=134)
    if (tStdEq > 0.008) {
      g.tex(
        `Z_n = \\frac{S_n - n\\textcolor{${P.gold}}{\\mu}}{\\textcolor{${P.gold}}{\\sigma}\\sqrt{n}}`,
        960,
        142,
        36,
        'formula',
        {color: P.white, a: clamp(tStdEq * 1.4), write: tStdEq, glow: 12},
      );
    }

    // ---- LEFT STAGE: Five Wildly Disparate Cyan Source Shapes ----
    const dimSource = mix(1.0, 0.48, ease(tWash));
    if (tXiCol > 0.008) {
      const aCol = ease(tXiCol);
      g.tex(`\\textcolor{${P.cyan}}{X_i}`, 208, 144, 34, 'formula', {a: aCol, glow: 10});
      safeText(g, 'Any Source Shape', 208, 186, 21, 'gloss', {
        color: P.lightCyan,
        a: aCol * 0.9,
        weight: 700,
      });
    }

    const rowYs = [276, 392, 508, 624, 740];
    const rowTriggers = [tShape1, tShape2, tShape3, tShape4, tShape5];
    const rowNames = ['Fair Die', 'Exponential', 'Bimodal', 'U-Shaped', 'Sawtooth'];
    const plotX0 = 92;
    const plotX1 = 312;
    const plotH = 62;

    rowYs.forEach((baseY, idx) => {
      const tr = rowTriggers[idx];
      if (tr <= 0.008) return;
      const aR = ease(tr) * dimSource;
      // Thin baseline
      g.line([plotX0, baseY, plotX1, baseY], P.axis, 1.5, aR * 0.72);

      if (idx === 0) {
        // 1. Fair Die discrete uniform stems (6 stems with glow dots)
        for (let k = 0; k < 6; k++) {
          const sx = mix(plotX0 + 18, plotX1 - 18, k / 5);
          const sy = baseY - plotH * 0.72 * ease(tr);
          g.line([sx, baseY, sx, sy], P.cyan, 2.8, aR, false, true, false, 6);
          drawGlowDot(g, sx, sy, 4.8, P.cyan, {a: aR, glow: 10});
        }
      } else if (idx === 1) {
        // 2. Skewed exponential decay
        const pts: Point[] = [];
        for (let j = 0; j <= 36; j++) {
          const u = j / 36;
          pts.push([mix(plotX0 + 8, plotX1 - 8, u), baseY - plotH * Math.exp(-u * 4.2) * ease(tr)]);
        }
        g.poly([[plotX0 + 8, baseY], ...pts, [plotX1 - 8, baseY]], {
          fill: P.cyan,
          fillAlpha: 0.22,
          st: 0,
          a: aR,
        });
        g.path(pts, P.cyan, 2.8, aR, true, false, 8);
      } else if (idx === 2) {
        // 3. Twin-peak bimodal density
        const pts: Point[] = [];
        for (let j = 0; j <= 40; j++) {
          const u = j / 40;
          const v =
            0.88 * Math.exp(-(((u - 0.27) / 0.12) ** 2)) + 0.96 * Math.exp(-(((u - 0.75) / 0.11) ** 2));
          pts.push([mix(plotX0 + 8, plotX1 - 8, u), baseY - plotH * v * ease(tr)]);
        }
        g.poly([[plotX0 + 8, baseY], ...pts, [plotX1 - 8, baseY]], {
          fill: P.cyan,
          fillAlpha: 0.22,
          st: 0,
          a: aR,
        });
        g.path(pts, P.cyan, 2.8, aR, true, false, 8);
      } else if (idx === 3) {
        // 4. U-shaped Beta(0.5, 0.5) arc
        const pts: Point[] = [];
        for (let j = 0; j <= 40; j++) {
          const u = j / 40;
          const d = (u - 0.5) * 2; // -1..1
          const v = 0.16 + 0.84 * Math.pow(Math.abs(d), 2.4);
          pts.push([mix(plotX0 + 8, plotX1 - 8, u), baseY - plotH * v * ease(tr)]);
        }
        g.poly([[plotX0 + 8, baseY], ...pts, [plotX1 - 8, baseY]], {
          fill: P.cyan,
          fillAlpha: 0.22,
          st: 0,
          a: aR,
        });
        g.path(pts, P.cyan, 2.8, aR, true, false, 8);
      } else {
        // 5. Sawtooth / quirky custom ramp
        const pts: Point[] = [
          [plotX0 + 10, baseY - plotH * 0.1 * ease(tr)],
          [mix(plotX0, plotX1, 0.42), baseY - plotH * 0.62 * ease(tr)],
          [mix(plotX0, plotX1, 0.44), baseY - plotH * 0.22 * ease(tr)],
          [plotX1 - 12, baseY - plotH * 0.96 * ease(tr)],
          [plotX1 - 10, baseY],
        ];
        g.poly([[plotX0 + 10, baseY], ...pts], {
          fill: P.cyan,
          fillAlpha: 0.22,
          st: 0,
          a: aR,
        });
        g.path(pts, P.cyan, 2.8, aR, true, false, 8);
      }

      // Crisp 1-word label cleanly to the right of each mini-plot (zero overlap with streams!)
      safeText(g, rowNames[idx], 330, baseY - 22, 20, 'gloss', {
        color: P.lightCyan,
        a: aR * 0.92,
        align: 'left',
        weight: 700,
      });
    });

    // ---- CENTER: Glowing Standardization Prism Carrying ONLY (mu, sigma^2) ----
    const prismX = 835;
    const prismY = 492;

    if (tStreams > 0.008) {
      const aSt = ease(tStreams);
      rowYs.forEach((baseY, idx) => {
        const ySrc = baseY - 24;
        const stag = ease(clamp(aSt * 1.4 - idx * 0.08));
        if (stag <= 0.01) return;
        g.bezier(
          [468, ySrc],
          [595, ySrc],
          [645, prismY + (ySrc - prismY) * 0.25],
          [prismX - 88, prismY + (idx - 2) * 18],
          P.cyan,
          {st: 2.4, a: stag * mix(0.82, 0.42, ease(tWash)), t: stag, glow: 8},
        );
      });
    }

    if (tPrism > 0.008) {
      const aPr = ease(tPrism);
      drawOpticalPrism(g, prismX, prismY, 88, 126, P.gold, P.green, {
        a: aPr,
        glow: mix(10, 18, ease(tTwoNums)),
      });
      if (tMuIn > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\mu}`, prismX, prismY - 36, 40, 'formula', {
          a: clamp(tMuIn * 1.4),
          write: tMuIn,
          glow: 12,
        });
      }
      if (tSigIn > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{\\sigma^2}`, prismX, prismY + 38, 40, 'formula', {
          a: clamp(tSigIn * 1.4),
          write: tSigIn,
          glow: 12,
        });
      }
      if (tTwoNums > 0.008) {
        const aTN = ease(tTwoNums);
        drawRing(g, prismX, prismY - 36, 30, P.gold, {st: 2.0, a: aTN * 0.8, glow: 10});
        drawRing(g, prismX, prismY + 38, 30, P.gold, {st: 2.0, a: aTN * 0.8, glow: 10});
        drawBrace(g, prismX - 74, prismX + 74, prismY + 144, {
          dir: 'down',
          depth: 13,
          color: P.gold,
          st: 2.2,
          a: aTN,
          glow: 8,
        });
        g.tex(`(\\textcolor{${P.gold}}{\\mu},\\; \\textcolor{${P.gold}}{\\sigma^2})`, prismX, prismY + 190, 32, 'formula', {
          color: P.white,
          a: aTN,
          glow: 10,
        });
        safeText(g, 'Only Two Numbers', prismX, prismY + 236, 23, 'anchor', {
          color: P.gold,
          a: aTN,
          weight: 700,
        });
      }
    }

    // ---- RIGHT STAGE: Identical Radiant Emerald Standard Normal CDF Phi(c) ----
    const axR = createAxes2D({
      x0: 1145,
      x1: 1805,
      y0: 716,
      y1: 296,
      xRange: [-3.4, 3.4],
      yRange: [0, 1.08],
    });

    if (tPhiOut > 0.008) {
      const aO = ease(tPhiOut);
      // 5 braided emerald threads emerging from the prism and fusing into one unified beam!
      for (let idx = 0; idx < 5; idx++) {
        const yStart = prismY + (idx - 2) * 16;
        g.bezier(
          [prismX + 88, yStart],
          [prismX + 146, yStart],
          [1040, prismY + (idx - 2) * 3],
          [1108, prismY],
          P.green,
          {st: 2.2, a: aO * 0.78, t: aO, glow: 8},
        );
      }
      g.line([1096, prismY, 1134, prismY], P.green, 3.4, aO * 0.95, true, true, false, 12);

      drawCleanAxes(g, axR, {
        a: aO,
        xTicks: [-3, -2, -1, 0, 1, 2, 3],
        yTicks: [0, 0.5, 1],
        yFmt: (v) => (v === 0.5 ? '0.5' : String(v)),
        showY: true,
        gridAlpha: 0.08,
        xTipExtra: 28,
      });
      g.line([axR.x0, axR.py(1), axR.x1, axR.py(1)], P.axis, 1.3, aO * 0.45, false, false, true);

      // Five residual source CDF ripples washing away cleanly onto the exact same Phi(c)!
      const washRem = 1 - ease(tWash);
      if (washRem > 0.015) {
        const ripAmp = 0.055 * washRem;
        for (let idx = 0; idx < 5; idx++) {
          const freq = 1.6 + idx * 0.55;
          const phase = idx * 1.15;
          drawCurve2D(
            g,
            axR,
            (x) => clamp(normalCdf(x) + ripAmp * Math.sin(x * freq + phase) * Math.exp(-0.22 * x * x)),
            {
              xMin: -3.35,
              xMax: 3.35,
              color: P.lightCyan,
              st: 1.6,
              a: aO * washRem * 0.52,
              t: aO,
              glow: 0,
            },
          );
        }
      }

      // Single radiant universal emerald standard normal CDF Phi(c)
      drawCurve2D(g, axR, normalCdf, {
        xMin: -3.35,
        xMax: 3.35,
        color: P.green,
        st: 4.4,
        a: aO,
        t: aO,
        glow: 14,
      });

      g.tex(`\\textcolor{${P.green}}{\\Phi(c)}`, 1475, 240, 38, 'formula', {
        a: aO,
        glow: 12,
      });
      safeText(g, 'Universal Limit', 1475, 188, 24, 'anchor', {
        color: P.green,
        a: aO,
        weight: 700,
      });

      // Curved callout arc connecting Prism directly to Universal Phi(c)
      drawCalloutArc(g, [prismX + 46, prismY - 122], [1395, 240], {
        bend: -0.18,
        color: P.gold,
        st: 2.2,
        a: aO * 0.78,
        t: aO,
        glow: 8,
      });

      safeText(g, 'Identical Standard Normal CDF', 1475, 796, 23, 'anchor', {
        color: P.green,
        a: aO * 0.92,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s05: A Dramatic Computational Shortcut Over Convolution
  // frames=4030, speechFrames=3991, holdFrames=0, all anims finish <= 3945
  // --------------------------------------------------------------------------
  s05_convolution_shortcut: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3942 << 3970!)
    const tTitle = onAt(b, 260, 72); // "computational power"
    const tSpine = onAt(b, 305, 68); // central hairline split
    const tLeftHdr = onAt(b, 564, 68); // "compute the exact distribution"
    const tConv2 = onAt(b, 860, 88); // "Adding two independent variables ... one convolution"
    const tConv2Eq = onAt(b, 989, 72); // "convolution integral"
    const tConv3 = onAt(b, 1211, 84); // "Adding three requires convolving again"
    const tConvN = onAt(b, 1442, 92); // "n-fold chain of convolutions"
    const tExplode = onAt(b, 1746, 180); // "n like twenty or fifty ... explode into tangled monsters" (ends 1926)
    const tGridlock = onAt(b, 2024, 96); // "tangled piecewise monsters ... tedious fast"

    const tRightHdr = onAt(b, 2550, 68); // "Central Limit Theorem slices cleanly"
    const tRay = onAt(b, 2574, 108); // golden ray slicing across to normal lookup grid
    const tMoments = onAt(b, 3043, 84); // "compute n mu and sigma square root of n"
    const tMapZ = onAt(b, 3220, 80); // "standardize your target cutoff"
    const tTableHit = onAt(b, 3361, 96); // "read a single number straight off the standard normal table"
    const tSharp = onAt(b, 3846, 96); // "the CLT is your sharpest shortcut" (ends 3942!)

    const [eq2Out, eqNIn] = phaseSwap(tConvN);

    // ---- Top Minimalist Header ----
    safeText(g, 'Computational Power', 960, 52, 36, 'anchor', {
      color: P.white,
      a: Math.max(intro * 0.4, ease(tTitle)),
      weight: 700,
    });

    // ---- Central Hairline Spine (ZERO boxes!) ----
    if (tSpine > 0.008) {
      const aSp = ease(tSpine);
      const yBot = mix(116, 818, aSp);
      g.line([960, 116, 960, yBot], P.axis, 1.7, aSp * 0.68);
      drawGlowDot(g, 960, 116, 3.6, P.gloss, {a: aSp * 0.85, glow: 6});
      drawGlowDot(g, 960, yBot, 3.6, P.gloss, {a: aSp * 0.85, glow: 6});
    }

    // ---- LEFT STAGE: Exploding Violet n-Fold Convolution Lattice (cx = 480) ----
    const leftDim = mix(1.0, 0.44, ease(tSharp));

    if (tLeftHdr > 0.008) {
      safeText(g, 'Exact Convolution', 480, 128, 28, 'anchor', {
        color: P.purple,
        a: ease(tLeftHdr) * leftDim,
        weight: 700,
      });
    }

    // Disjoint phaseSwap for top-left convolution expression (y = 204)
    if (tConv2Eq > 0.008 && eq2Out > 0.008) {
      g.tex(
        `(\\textcolor{${P.cyan}}{f_X} * \\textcolor{${P.cyan}}{f_X})(s)`,
        480,
        204,
        34,
        'formula',
        {color: P.white, a: clamp(tConv2Eq * 1.4) * eq2Out * leftDim, write: tConv2Eq, glow: 10},
      );
    }
    if (eqNIn > 0.008) {
      g.tex(
        `(\\textcolor{${P.purple}}{f_X * f_X * \\cdots * f_X})(s)`,
        480,
        204,
        34,
        'formula',
        {color: P.white, a: eqNIn * leftDim, glow: 12},
      );
    }

    // Render progressive convolution lattice layers (Layer 0..4)
    const layerAct = [
      ease(tConv2),
      ease(tConv3),
      ease(tConvN),
      ease(clamp(tExplode * 1.4)),
      ease(clamp(tExplode * 1.4 - 0.35)),
    ];
    const [purpA, coralEdgeA] = crossfade(tGridlock);

    for (const e of S05_EDGES) {
      const aE = layerAct[e.layer + 1];
      if (aE <= 0.01) continue;
      const nA = S05_NODES[e.a];
      const nB = S05_NODES[e.b];
      const x1 = mix(nA.x, nB.x, aE);
      const y1 = mix(nA.y, nB.y, aE);
      const baseOp = e.dense ? 0.56 : 0.78;
      if (purpA > 0.01) {
        g.line([nA.x, nA.y, x1, y1], P.purple, e.dense ? 1.4 : 2.2, aE * baseOp * purpA * leftDim, false, false, false, e.dense ? 0 : 6);
      }
      if (coralEdgeA > 0.01) {
        const edgeCol = e.dense ? P.coral : P.purple;
        g.line([nA.x, nA.y, x1, y1], edgeCol, e.dense ? 1.6 : 2.2, aE * baseOp * coralEdgeA * leftDim, false, false, false, e.dense ? 4 : 6);
      }
    }

    S05_NODES.forEach((nd, idx) => {
      const aN = layerAct[nd.layer];
      if (aN <= 0.01) return;
      const isTop = nd.layer === 0;
      const isDeep = nd.layer >= 3;
      const r = isTop ? 8.5 : isDeep ? 4.8 : 6.5;
      if (isDeep) {
        if (purpA > 0.01) drawGlowDot(g, nd.x, nd.y, r, P.purple, {a: aN * purpA * leftDim, glow: 8});
        if (coralEdgeA > 0.01) drawGlowDot(g, nd.x, nd.y, r, P.coral, {a: aN * coralEdgeA * leftDim, glow: 10});
      } else {
        drawGlowDot(g, nd.x, nd.y, r, isTop ? P.cyan : P.purple, {a: aN * leftDim, glow: 10});
      }
      if (isTop && idx < 2) {
        g.tex(`\\textcolor{${P.cyan}}{X_${idx + 1}}`, nd.x, nd.y - 28, 22, 'formula', {
          a: aN * leftDim,
        });
      }
    });

    if (tGridlock > 0.008) {
      const aG = ease(tGridlock) * leftDim;
      g.tex(`\\textcolor{${P.coral}}{n = 50}`, 225, 738, 32, 'formula', {a: aG, glow: 10});
      safeText(g, 'Combinatorial Gridlock', 565, 738, 26, 'anchor', {
        color: P.coral,
        a: aG,
        weight: 700,
      });
    }

    // ---- RIGHT STAGE: Golden Ray -> Minimalist Standard Normal Lookup Grid (ZERO g.rect()!) ----
    if (tRightHdr > 0.008) {
      safeText(g, 'CLT Table Shortcut', 1440, 128, 28, 'anchor', {
        color: P.gold,
        a: ease(tRightHdr),
        weight: 700,
      });
    }

    if (tMoments > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{n\\mu},\\quad \\textcolor{${P.gold}}{\\sigma\\sqrt{n}}`,
        1215,
        212,
        32,
        'formula',
        {color: P.white, a: clamp(tMoments * 1.4), write: tMoments, glow: 10},
      );
    }

    if (tMapZ > 0.008) {
      const aMZ = ease(tMapZ);
      drawCalloutArc(g, [1355, 212], [1468, 212], {
        bend: -0.14,
        color: P.gold,
        st: 2.4,
        a: aMZ * 0.9,
        t: tMapZ,
        glow: 8,
      });
      g.tex(
        `\\textcolor{${P.gold}}{z} \\;\\longmapsto\\; \\textcolor{${P.green}}{\\Phi(z)}`,
        1625,
        212,
        34,
        'formula',
        {color: P.white, a: clamp(tMapZ * 1.4), write: tMapZ, glow: 12},
      );
    }

    // Minimalist Normal Lookup Grid (hairline g.line rules + pure g.poly highlight, ZERO g.rect()!)
    const gx0 = 1230;
    const gx1 = 1810;
    const gy0 = 330;
    const rowH = 56;
    const colW = 114;
    const rowLabelW = 124;

    if (tRay > 0.008) {
      const uRay = ease(tRay);
      // Crisp golden ray entering from left side of right stage straight into lookup grid
      const rayEnd = mix(1015, gx0 - 16, uRay);
      g.line([1015, 472, rayEnd, 472], P.gold, 4.0, uRay, true, true, false, 16);
      drawGlowDot(g, 1015, 472, 7.5, P.gold, {a: uRay, glow: 16});

      const aTbl = ease(clamp((uRay - 0.18) / 0.82));
      if (aTbl > 0.008) {
        // Header corner symbol z
        g.tex(`\\textcolor{${P.gold}}{z}`, gx0 + rowLabelW * 0.45, gy0 - 28, 24, 'formula', {
          a: aTbl,
        });
        // Column headers (.00, .02, .04, .06)
        S05_TABLE_COLS.forEach((colLbl, ci) => {
          const cx = gx0 + rowLabelW + (ci + 0.5) * colW;
          safeText(g, colLbl, cx, gy0 - 28, 21, 'number', {
            color: P.gold,
            a: aTbl * 0.92,
            font: 'mono',
            weight: 700,
          });
        });

        // Clean booktabs-inspired horizontal header rule + vertical z divider (zero outer box!)
        g.line([gx0, gy0, gx1, gy0], P.gloss, 2.0, aTbl * 0.82);
        g.line([gx0 + rowLabelW, gy0 - 46, gx0 + rowLabelW, gy0 + S05_TABLE_ROWS.length * rowH], P.axis, 1.5, aTbl * 0.65);

        // Highlight target cell row=4 ("2.0"), col=0 (".00") -> 0.9772 when tTableHit activates!
        const hitRow = 4;
        const hitCol = 0;
        if (tTableHit > 0.008) {
          const aH = ease(tTableHit);
          const hx0 = gx0 + rowLabelW + hitCol * colW + 4;
          const hx1 = hx0 + colW - 8;
          const hy0 = gy0 + hitRow * rowH + 4;
          const hy1 = hy0 + rowH - 8;
          // Subtle translucent golden column & row highlight bands painted BEHIND digits (zero line-through-text!)
          g.poly(
            [
              [hx0, gy0 + 2],
              [hx1, gy0 + 2],
              [hx1, hy0],
              [hx0, hy0],
            ],
            {fill: P.gold, fillAlpha: 0.08, st: 0, a: aH, main: false},
          );
          g.poly(
            [
              [gx0 + 2, hy0],
              [hx0, hy0],
              [hx0, hy1],
              [gx0 + 2, hy1],
            ],
            {fill: P.gold, fillAlpha: 0.08, st: 0, a: aH, main: false},
          );
          g.poly(
            [
              [hx0, hy0],
              [hx1, hy0],
              [hx1, hy1],
              [hx0, hy1],
            ],
            {
              fill: P.green,
              fillAlpha: 0.28,
              line: P.green,
              st: 2.4,
              a: aH,
              glow: 12,
              main: true,
            },
          );
        }

        // Table rows & numeric entries (pure numbers in safeText!)
        S05_TABLE_ROWS.forEach((rLbl, ri) => {
          const ry = gy0 + (ri + 0.5) * rowH;
          if (ri > 0) {
            g.line([gx0, gy0 + ri * rowH, gx1, gy0 + ri * rowH], P.axis, 1.0, aTbl * 0.28);
          }
          if (ri === hitRow) {
            const [rowBaseA, rowHitA] = crossfade(tTableHit);
            if (rowBaseA > 0.01) {
              safeText(g, rLbl, gx0 + rowLabelW * 0.45, ry, 22, 'number', {
                color: P.lightCyan,
                a: aTbl * 0.95 * rowBaseA,
                font: 'mono',
                weight: 700,
              });
            }
            if (rowHitA > 0.01) {
              safeText(g, rLbl, gx0 + rowLabelW * 0.45, ry, 22, 'number', {
                color: P.gold,
                a: aTbl * 0.95 * rowHitA,
                font: 'mono',
                weight: 700,
              });
            }
          } else {
            safeText(g, rLbl, gx0 + rowLabelW * 0.45, ry, 22, 'number', {
              color: P.lightCyan,
              a: aTbl * 0.95,
              font: 'mono',
              weight: 700,
            });
          }
          S05_TABLE_VALS[ri].forEach((val, ci) => {
            const cx = gx0 + rowLabelW + (ci + 0.5) * colW;
            const isTarget = ri === hitRow && ci === hitCol;
            if (isTarget) {
              // Dual-layer smooth crossfade for highlighted cell text
              const [baseCellA, hitCellA] = crossfade(tTableHit);
              if (baseCellA > 0.01) {
                safeText(g, val, cx, ry, 21, 'number', {
                  color: P.gloss,
                  a: aTbl * baseCellA * 0.85,
                  font: 'mono',
                });
              }
              if (hitCellA > 0.01) {
                safeText(g, val, cx, ry, 23, 'number', {
                  color: P.white,
                  a: aTbl * hitCellA,
                  font: 'mono',
                  weight: 700,
                });
              }
            } else {
              safeText(g, val, cx, ry, 21, 'number', {
                color: P.gloss,
                a: aTbl * mix(0.84, 0.52, ease(tTableHit)),
                font: 'mono',
              });
            }
          });
        });

        // Clean emerald readout below table when cell locks
        if (tTableHit > 0.008) {
          g.tex(
            `\\textcolor{${P.green}}{\\Phi(2.00) = 0.9772}`,
            1520,
            664,
            34,
            'formula',
            {a: clamp(tTableHit * 1.4), write: tTableHit, glow: 14},
          );
        }
      }
    }

    if (tSharp > 0.008) {
      safeText(g, 'Instant Table Lookup', 1440, 742, 26, 'anchor', {
        color: P.green,
        a: ease(tSharp),
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s06: Why Normals Rule Nature: Brownian Motion
  // frames=3869, speechFrames=3830, holdFrames=0, all anims finish <= 3730
  // --------------------------------------------------------------------------
  s06_brownian_motion_noise: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3722 << 3809!)
    const tTitle = onAt(b, 158, 72); // "Central Limit Theorem answers a mystery"
    const tPhys = onAt(b, 562, 56); // "physics"
    const tEng = onAt(b, 625, 56); // "engineering"
    const tMeas = onAt(b, 709, 56); // "noisy measurements"
    const tKicksAbs = onAt(b, 964, 110); // "adding huge numbers of tiny independent pieces"
    const tCumBell = onAt(b, 1343, 108); // "overall cumulative effect behaves like a normal"
    const tPhaseOut = offAt(b, 1835, 64); // cleanly clears abstract intro before fluid chamber at f=1975!

    const tChamber = onAt(b, 1975, 92); // "Imagine a fluid"
    const tDust = onAt(b, 2066, 68); // "tiny suspended speck of dust"
    const tBombard = onAt(b, 2292, 92); // "countless unseen fluid molecules bombard"
    // Bounded Brownian walk & molecular bombardment settles 100% by f=3630 (239f static tail!)
    const tWalk = onAt(b, 2410, 1220);
    const tProjAxis = onAt(b, 2730, 88); // "measure its net horizontal displacement along the x axis"
    const tHistStack = onAt(b, 3072, 260); // "sums millions of tiny independent molecular kicks" (ends 3332)
    const tSumEq = onAt(b, 3098, 76); // "displacement sums..."
    const tNormalEnv = onAt(b, 3330, 96); // "follows a normal distribution remarkably well" (ends 3426)
    const tBrownian = onAt(b, 3626, 96); // "Brownian motion linking probability directly to nature" (ends 3722!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Why Normals Rule Nature', 960, 52, 36, 'anchor', {
      color: P.white,
      a: Math.max(intro * 0.45, ease(tTitle)),
      weight: 700,
    });

    // ---- PHASE A (SEG 02-05): Universal Noise Mystery Intro (clears cleanly at f=1899) ----
    if (tPhaseOut > 0.008) {
      const domainItems = [
        {label: 'Physics', y: 274, tr: tPhys, col: P.cyan},
        {label: 'Engineering', y: 404, tr: tEng, col: P.gold},
        {label: 'Noisy Measurements', y: 534, tr: tMeas, col: P.lightCyan},
      ];
      for (const item of domainItems) {
        if (item.tr <= 0.008) continue;
        const aD = ease(item.tr) * tPhaseOut;
        drawGlowDot(g, 210, item.y, 7.5, item.col, {a: aD, glow: 12});
        safeText(g, item.label, 242, item.y, 27, 'anchor', {
          color: item.col,
          a: aD,
          align: 'left',
          weight: 700,
        });
      }

      if (tKicksAbs > 0.008) {
        const aK = ease(tKicksAbs) * tPhaseOut;
        // Constellation of tiny horizontal independent micro-kicks converging onto an axis
        for (let i = 0; i < 34; i++) {
          const col = i % 2 === 0 ? P.cyan : P.lightCyan;
          const kx = 700 + (i % 17) * 58;
          const ky = 224 + Math.floor(i / 17) * 52 + Math.sin(i * 1.9) * 14;
          const dir = ((i * 7 + 3) % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 4);
          g.line([kx, ky, kx + dir * aK, ky], col, 2.2, aK * 0.85, true, false, false, 6);
        }
        safeText(g, 'Millions of Tiny Independent Kicks', 1170, 166, 24, 'anchor', {
          color: P.lightCyan,
          a: aK,
          weight: 700,
        });
      }

      if (tCumBell > 0.008) {
        const aB = ease(tCumBell) * tPhaseOut;
        const axIntro = createAxes2D({
          x0: 680,
          x1: 1660,
          y0: 660,
          y1: 376,
          xRange: [-3.5, 3.5],
          yRange: [0, 0.44],
        });
        drawCleanAxes(g, axIntro, {a: aB * 0.85, xTicks: [-2, 0, 2], showY: false, xTipExtra: 28});
        drawShadedUnder(g, axIntro, (x) => normalPdf(x, 0, 1) * aB, -3.4, 3.4, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.3,
          a: aB,
          lineColor: P.green,
          st: 3.8,
          glow: 12,
        });
        g.tex(
          `\\sum_{k=1}^{N} \\textcolor{${P.cyan}}{\\Delta X_k} \\;\\approx\\; \\textcolor{${P.green}}{\\mathcal{N}(0, \\sigma^2)}`,
          1170,
          754,
          36,
          'formula',
          {color: P.white, a: clamp(tCumBell * 1.4) * tPhaseOut, write: tCumBell, glow: 12},
        );
      }
    }

    // ---- PHASE B (SEG 06-10): Living Circular Sapphire Brownian Chamber + Gaussian Histogram ----
    const chX = 960;
    const chY = 308;
    const chR = 176;

    if (tChamber > 0.008) {
      const aCh = ease(tChamber);
      // Translucent circular sapphire fluid viewport (pure polygon + concentric rings, ZERO g.rect()!)
      const circlePts: Point[] = [];
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2;
        circlePts.push([chX + Math.cos(th) * chR, chY + Math.sin(th) * chR]);
      }
      g.poly(circlePts, {fill: P.blue, fill2: P.cyan, fillAlpha: 0.11, st: 0, a: aCh, main: true});
      drawRing(g, chX, chY, chR, P.blue, {st: 3.2, a: aCh * 0.92, glow: 12, segs: 64});
      drawRing(g, chX, chY, chR * 0.68, P.blue, {st: 1.0, a: aCh * 0.25, glow: 0, segs: 48});
      drawRing(g, chX, chY, chR * 0.36, P.blue, {st: 1.0, a: aCh * 0.2, glow: 0, segs: 36});
      // Subtle chamber crosshairs
      g.line([chX - chR + 12, chY, chX + chR - 12, chY], P.blue, 1.0, aCh * 0.26, false, false, true);
      g.line([chX, chY - chR + 12, chX, chY + chR - 12], P.blue, 1.0, aCh * 0.26, false, false, true);

      // Compute exact continuous particle position along precomputed 240-step Brownian walk
      // tWalk finishes 100% at f=3630 -> zero shimmer!
      const uW = clamp(tWalk); // smooth linear-eased walk progress
      const fIdx = uW * S06_WALK_STEPS;
      const i0 = Math.min(S06_WALK_STEPS - 1, Math.floor(fIdx));
      const frac = fIdx - i0;
      const partDx = mix(S06_WALK[i0][0], S06_WALK[i0 + 1][0], frac);
      const partDy = mix(S06_WALK[i0][1], S06_WALK[i0 + 1][1], frac);
      const px = chX + partDx;
      const py = chY + partDy;

      // Radial cyan molecular impact streaks bombarding from all directions
      if (tBombard > 0.008) {
        const aBm = ease(tBombard);
        // Smoothly taper bombardment motion as walk settles at uW -> 1 so streaks freeze calmly
        const molCycle = ease(tWalk) * 5.0;
        for (const m of S06_MOLECULES) {
          const loc = (molCycle * m.speed * 0.24 + m.phaseOff) % 1;
          const rHead = mix(m.rOuter, m.rInner, loc);
          const rTail = Math.min(chR - 6, rHead + 22);
          const streakA = Math.sin(loc * Math.PI) * aBm * 0.78;
          if (streakA <= 0.02) continue;
          const cosA = Math.cos(m.ang);
          const sinA = Math.sin(m.ang);
          g.line(
            [chX + cosA * rTail, chY + sinA * rTail, chX + cosA * rHead, chY + sinA * rHead],
            P.cyan,
            1.8,
            streakA,
            false,
            false,
            false,
            5,
          );
          g.dot(chX + cosA * rHead, chY + sinA * rHead, 2.2, P.lightCyan, streakA);
        }
      }

      // Luminous golden Brownian trail tracing the dust speck's jittering path
      if (tWalk > 0.004 && i0 >= 1) {
        const trail: Point[] = [];
        for (let k = 0; k <= i0; k++) {
          trail.push([chX + S06_WALK[k][0], chY + S06_WALK[k][1]]);
        }
        trail.push([px, py]);
        g.path(trail, P.gold, 2.2, 0.74, true, false, 6);
      }

      // Luminous golden dust particle
      if (tDust > 0.008) {
        const aDu = ease(tDust);
        drawRing(g, px, py, 15, P.gold, {st: 1.8, a: aDu * 0.6, glow: 8});
        drawGlowDot(g, px, py, 8.2, P.gold, {a: aDu, glow: 16, coreRatio: 0.42});

        // Dust Particle callout (fades neatly once right ledger equations arrive so zero visual crowding)
        const dustCalloutFade = offAt(b, 3040, 48);
        if (dustCalloutFade > 0.008) {
          safeText(g, 'Suspended Dust Speck', 1425, 210, 24, 'anchor', {
            color: P.gold,
            a: aDu * dustCalloutFade,
            weight: 700,
          });
          drawCalloutArc(g, [1274, 214], [px + 18, py - 12], {
            bend: -0.16,
            color: P.gold,
            st: 2.0,
            a: aDu * dustCalloutFade * 0.8,
            t: tDust,
            glow: 6,
          });
        }
      }

      // ---- LOWER STAGE: Vertical Projection Beam & Stacked Emerald Gaussian Histogram ----
      const axH = createAxes2D({
        x0: 540,
        x1: 1380,
        y0: 786,
        y1: 556,
        xRange: [-3.4, 3.4],
        yRange: [0, 0.48],
      });

      if (tProjAxis > 0.008) {
        const aAx = ease(tProjAxis);
        drawCleanAxes(g, axH, {
          a: aAx,
          xTicks: [-3, -2, -1, 0, 1, 2, 3],
          yTicks: [],
          showY: false,
          xTipExtra: 28,
        });

        // Vertical dashed golden projection beam (arrow: false!) from particle x straight onto horizontal axis
        g.line([px, py + 10, px, axH.y0], P.gold, 2.4, aAx * 0.88, false, false, true, 8);
        drawGlowDot(g, px, axH.y0, 6.2, P.gold, {a: aAx, glow: 12});
        g.tex(`\\textcolor{${P.gold}}{\\Delta x}`, px + 34, 522, 26, 'formula', {
          a: aAx * 0.92,
          glow: 8,
        });

        // Organically stacking 25 pure-g.poly emerald Gaussian histogram bins
        if (tHistStack > 0.008) {
          const uH = ease(tHistStack);
          const binW = (axH.px(0.26) - axH.px(0)) * 0.84;
          S06_HIST_DATA.forEach((bin, bi) => {
            // Center bins rise subtly ahead of wings for organic settling choreography
            const distFromCenter = Math.abs(bi - (S06_HIST_BINS - 1) * 0.5) / (S06_HIST_BINS * 0.5);
            const prog = ease(clamp(uH * 1.45 - distFromCenter * 0.36));
            if (prog <= 0.01) return;
            const bx = axH.px(bin.z);
            const topY = axH.py(bin.density * prog);
            drawPolyBar(g, bx, binW, axH.y0, topY, P.green, {
              fill2: P.cyan,
              fillAlpha: 0.38,
              lineAlpha: 0.9,
              st: 1.5,
              a: aAx * prog,
              glow: 5,
            });
          });
        }

        // Smooth emerald theoretical Gaussian bell N(0, sigma^2) hugging the histogram!
        if (tNormalEnv > 0.008) {
          drawCurve2D(g, axH, (x) => normalPdf(x, 0, 1), {
            xMin: -3.35,
            xMax: 3.35,
            color: P.green,
            st: 4.0,
            a: ease(tNormalEnv),
            t: tNormalEnv,
            glow: 14,
          });
        }
      }

      // Right mathematical summary equations (cleanly outside chamber & histogram!)
      if (tSumEq > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\Delta X} = \\sum_{k=1}^{N} \\textcolor{${P.cyan}}{\\Delta x_k}`,
          1595,
          360,
          34,
          'formula',
          {color: P.white, a: clamp(tSumEq * 1.4), write: tSumEq, glow: 10},
        );
      }
      if (tNormalEnv > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{\\Delta X} \\;\\approx\\; \\textcolor{${P.green}}{\\mathcal{N}(0, \\sigma^2)}`,
          1595,
          470,
          34,
          'formula',
          {color: P.white, a: clamp(tNormalEnv * 1.4), write: tNormalEnv, glow: 12},
        );
      }

      // Left closing landmark anchor: Brownian Motion
      if (tBrownian > 0.008) {
        const aBr = ease(tBrownian);
        safeText(g, 'Brownian Motion', 280, 310, 32, 'anchor', {
          color: P.gold,
          a: aBr,
          weight: 700,
        });
        g.line([150, 344, 410, 344], P.green, 2.0, aBr * 0.72);
        safeText(g, 'Probability in Nature', 280, 380, 23, 'gloss', {
          color: P.green,
          a: aBr * 0.94,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s07: Financial Markets and the Heavy-Tail Warning — cinema3d STAGE #1!
  // frames=3526, speechFrames=3487, holdFrames=0, all anims finish <= 3340
  // --------------------------------------------------------------------------
  s07_financial_markets_heavy_tails: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3335 << 3466!)
    const tTitle = onAt(b, 145, 72); // "Brownian logic could model financial markets"
    const tStage3D = onAt(b, 450, 92); // "Daily movements in stock prices"
    const tNudges = onAt(b, 658, 92); // "countless small decisions ... independent market actors"
    const tGaussSurf = onAt(b, 920, 128); // "Add up all those tiny nudges ... normal model"
    const tFirstModel = onAt(b, 1188, 72); // "look like a normal model"
    const tCaveat = onAt(b, 1444, 76); // "Tsitsiklis delivers a sharp sobering empirical caveat"
    // Silky 3D camera orbit finishes 100% at f = 1957 + 880 = 2837 (689f before 3526 -> 0 shimmer!)
    const tOrbit = onAt(b, 1957, 880);
    const tHeavySurf = onAt(b, 2048, 160); // "Real market data ... noticeably heavier tails"
    const tHdrSwap = onAt(b, 2267, 64); // "noticeably heavier tails"
    const tExtreme = onAt(b, 2412, 84); // "Extreme crashes and wild swings"
    const tStampede = onAt(b, 2855, 110); // "traders stop acting independently and stampede"
    const tSummary = onAt(b, 3239, 96); // "plausible starting sketch ... never infallible law" (ends 3335!)

    const [hdr1Out, hdr2In] = phaseSwap(tHdrSwap);

    // ---- Top Minimalist Header (swaps cleanly with zero spoiler!) ----
    if (hdr1Out > 0.008) {
      safeText(g, 'Brownian Models in Finance', 960, 52, 36, 'anchor', {
        color: P.white,
        a: Math.max(intro * 0.45, ease(tTitle)) * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'Gaussian Bell vs. Heavy Tails', 960, 52, 36, 'anchor', {
        color: P.coral,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- LEFT/CENTER HERO STAGE: cinema3d STAGE #1 (Gaussian Diffusion vs. Heavy-Tail Ridge) ----
    if (tStage3D > 0.008) {
      const a3 = ease(tStage3D);
      const yaw = mix(-0.68, -0.34, ease(tOrbit));
      const pitch = mix(0.42, 0.36, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch,
        dist: 9.0,
        cx: 655,
        cy: 500,
        scale: 1100,
        target: [0.0, 1.25, 0.62],
        lightDir: [0.46, -0.56, 0.72],
      });

      // Floor grid over Return r in [-3.6, 3.6], Time t in [0.5, 2.0]
      drawGrid3D(g, cam, {
        xRange: [-3.6, 3.6],
        yRange: [0.5, 2.0],
        z: 0,
        stepX: 0.9,
        stepY: 0.5,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.28,
        borderAlpha: a3 * 0.66,
        st: 1.1,
      });

      // 3D Coordinate Axes anchored cleanly at (0, 0.5, 0)
      drawAxes3D(g, cam, {
        xRange: [-3.7, 3.8],
        yRange: [0.5, 2.15],
        zRange: [0, 2.28],
        origin: [0, 0.5, 0],
        ticks: 4,
        color: P.gloss,
        a: a3 * 0.84,
        st: 2.0,
      });

      const pREnd = cam.project([4.05, 0.5, 0]);
      const pTEnd = cam.project([0, 2.35, 0]);
      const pZEnd = cam.project([0, 0.5, 2.5]);
      if (pREnd.visible) g.tex(`\\textcolor{${P.cyan}}{r}`, pREnd.x, pREnd.y + 8, 26, 'formula', {a: a3});
      if (pTEnd.visible) g.tex(`\\textcolor{${P.gold}}{t}`, pTEnd.x, pTEnd.y - 8, 26, 'formula', {a: a3});
      if (pZEnd.visible) g.tex(`\\textcolor{${P.green}}{p}`, pZEnd.x - 16, pZEnd.y - 8, 26, 'formula', {a: a3});

      // Early market-actor micro-nudges shimmering on floor before Gaussian surface inflates
      const nudgeFade = offAt(b, 1260, 56);
      if (tNudges > 0.008 && nudgeFade > 0.008) {
        const aN = ease(tNudges) * nudgeFade;
        for (let k = 0; k < 22; k++) {
          const rx = -2.6 + (k / 21) * 5.2;
          const ty = 0.65 + ((k * 7) % 11) * 0.12;
          const p0 = cam.project([rx, ty, 0.02]);
          const dir = k % 2 === 0 ? 0.28 : -0.28;
          const p1 = cam.project([rx + dir * aN, ty, 0.02]);
          if (p0.visible && p1.visible) {
            g.line([p0.x, p0.y, p1.x, p1.y], P.cyan, 2.0, aN * 0.85, true, false, false, 6);
          }
        }
      }

      // Unified Painter-Sorted 3D Surfaces: Emerald Gaussian Bell + Coral Heavy-Tailed Return Ridge!
      const uG = ease(tGaussSurf);
      const uH = ease(tHeavySurf);
      const surfaces: Surface3DSpec[] = [];

      if (uG > 0.008) {
        surfaces.push({
          fn: (r, t): Vec3 => [r, t, s07GaussZ(r, t) * uG],
          uRange: [-3.55, 3.55],
          vRange: [0.55, 2.0],
          opts: {
            nu: 24,
            nv: 12,
            color: P.green,
            color2: P.cyan,
            wireColor: P.green,
            wireSt: 0.65,
            a: 0.44 * uG * mix(1.0, 0.72, uH),
            shadeStrength: 0.46,
            zClip: [0, 2.15],
            yMaxScreen: 845,
          },
        });
      }

      if (uH > 0.008) {
        surfaces.push({
          fn: (r, t): Vec3 => [r, t, s07HeavyZ(r, t) * uH],
          uRange: [-3.55, 3.55],
          vRange: [0.55, 2.0],
          opts: {
            nu: 24,
            nv: 12,
            color: P.coral,
            color2: P.orange,
            wireColor: P.coral,
            wireSt: 0.72,
            a: 0.5 * uH,
            shadeStrength: 0.44,
            zClip: [0, 2.15],
            yMaxScreen: 845,
          },
        });
      }

      if (surfaces.length > 0) {
        drawSurfaces3D(g, cam, surfaces);
      }

      // Crisp Front-Slice Crest Curves (t = 0.55) so the Gaussian vs. Heavy-Tail Wing Gap is razor-sharp!
      if (uG > 0.008) {
        const gaussFront: Vec3[] = [];
        for (let i = 0; i <= 60; i++) {
          const rv = mix(-3.55, 3.55, i / 60);
          gaussFront.push([rv, 0.55, s07GaussZ(rv, 0.55) * uG]);
        }
        drawCurve3D(g, cam, gaussFront, P.green, {st: 3.4, a: uG * 0.95, glow: 10, main: true});
      }

      if (uH > 0.008) {
        // Full front coral ridge + blazing outer heavy-tail wings (|r| >= 1.75)
        const heavyFront: Vec3[] = [];
        const leftWing: Vec3[] = [];
        const rightWing: Vec3[] = [];
        for (let i = 0; i <= 64; i++) {
          const rv = mix(-3.55, 3.55, i / 64);
          const zv = s07HeavyZ(rv, 0.55) * uH;
          heavyFront.push([rv, 0.55, zv]);
          if (rv <= -1.75) leftWing.push([rv, 0.55, zv]);
          if (rv >= 1.75) rightWing.push([rv, 0.55, zv]);
        }
        drawCurve3D(g, cam, heavyFront, P.coral, {st: 3.2, a: uH * 0.92, glow: 10, main: true});
        drawCurve3D(g, cam, leftWing, P.coral, {st: 5.0, a: uH, glow: 16, main: true});
        drawCurve3D(g, cam, rightWing, P.coral, {st: 5.0, a: uH, glow: 16, main: true});

        // Glowing vertical gap ribs showing the excess coral heavy-tail probability above emerald floor!
        for (const rRib of [-3.2, -2.7, -2.2, 2.2, 2.7, 3.2]) {
          const pG = cam.project([rRib, 0.55, s07GaussZ(rRib, 0.55) * uG]);
          const pH = cam.project([rRib, 0.55, s07HeavyZ(rRib, 0.55) * uH]);
          if (pG.visible && pH.visible) {
            g.line([pG.x, pG.y, pH.x, pH.y], P.coral, 2.8, uH * 0.9, false, false, false, 10);
            drawGlowDot(g, pH.x, pH.y, 4.8, P.coral, {a: uH, glow: 12});
          }
        }
      }

      // Synchronized Correlated Panic Stampede Vectors sweeping leftward on the negative crash wing (SEG 09)
      if (tStampede > 0.008) {
        const uSt = ease(tStampede);
        for (let k = 0; k < 5; k++) {
          const ty = 0.72 + k * 0.28;
          const pA = cam.project([-1.55, ty, 0.06]);
          const pB = cam.project([mix(-1.55, -3.45, uSt), ty, 0.06]);
          if (pA.visible && pB.visible) {
            g.line([pA.x, pA.y, pB.x, pB.y], P.coral, 3.2, uSt * 0.94, true, true, false, 12);
          }
        }
      }

      // ---- Floating Callout Arcs: First Model (emerald crest) vs. Extreme Events (coral heavy wing) ----
      if (tFirstModel > 0.008) {
        const aFM = ease(tFirstModel);
        const pCrest = cam.project([0.4, 1.35, s07GaussZ(0.4, 1.35) * uG]);
        if (pCrest.visible) {
          drawCalloutArc(g, [1365, 198], [pCrest.x + 14, pCrest.y - 10], {
            bend: -0.15,
            color: P.green,
            st: 2.2,
            a: aFM * 0.85,
            t: tFirstModel,
            glow: 8,
          });
        }
      }

      if (tExtreme > 0.008) {
        const aEx = ease(tExtreme);
        const pWingR = cam.project([2.85, 0.55, s07HeavyZ(2.85, 0.55) * uH]);
        if (pWingR.visible) {
          drawGlowDot(g, pWingR.x, pWingR.y, 7.2, P.coral, {a: aEx, glow: 16});
          drawCalloutArc(g, [1365, 456], [pWingR.x + 12, pWingR.y - 8], {
            bend: 0.14,
            color: P.coral,
            st: 2.4,
            a: aEx * 0.92,
            t: tExtreme,
            glow: 10,
          });
        }
        const pWingL = cam.project([-2.95, 0.55, s07HeavyZ(-2.95, 0.55) * uH]);
        if (pWingL.visible) {
          drawGlowDot(g, pWingL.x, pWingL.y, 7.2, P.coral, {a: aEx, glow: 16});
          safeText(g, 'Crash Wing', Math.max(150, pWingL.x - 18), Math.min(820, pWingL.y + 42), 22, 'anchor', {
            color: P.coral,
            a: aEx,
            weight: 700,
          });
        }
      }
    }

    // ---- RIGHT FLOATING LEDGER (rx = 1565, ZERO boxes!) ----
    const rx = 1565;

    if (tFirstModel > 0.008) {
      const aFM = ease(tFirstModel);
      safeText(g, 'First Model', rx, 192, 30, 'anchor', {
        color: P.green,
        a: aFM,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0,\\; \\sigma^2 t)}`, rx, 248, 32, 'formula', {
        a: aFM,
        glow: 10,
      });
      safeText(g, 'Thin Gaussian Tails', rx, 294, 21, 'gloss', {
        color: P.gloss,
        a: aFM * 0.88,
      });
    }

    if (tCaveat > 0.008) {
      const aCv = ease(tCaveat);
      g.line([1355, 342, 1775, 342], P.axis, 1.4, aCv * 0.6);
      safeText(g, 'Empirical Reality', rx, 382, 24, 'anchor', {
        color: P.gold,
        a: aCv,
        weight: 700,
      });
    }

    if (tExtreme > 0.008) {
      const aEx = ease(tExtreme);
      safeText(g, 'Extreme Events', rx, 456, 30, 'anchor', {
        color: P.coral,
        a: aEx,
        weight: 700,
      });
      safeText(g, 'Heavy Empirical Tails', rx, 504, 22, 'gloss', {
        color: P.coral,
        a: aEx * 0.92,
        weight: 700,
      });
    }

    if (tStampede > 0.008) {
      const aSt = ease(tStampede);
      safeText(g, 'Correlated Panics', rx, 580, 24, 'anchor', {
        color: P.coral,
        a: aSt,
        weight: 700,
      });
      safeText(g, 'Independence Breaks', rx, 618, 21, 'gloss', {
        color: P.gloss,
        a: aSt * 0.9,
      });
    }

    if (tSummary > 0.008) {
      const aSu = ease(tSummary);
      g.line([1355, 668, 1775, 668], P.gold, 1.5, aSu * 0.58);
      safeText(g, 'Plausible Starting Sketch', rx, 718, 24, 'anchor', {
        color: P.green,
        a: aSu,
        weight: 700,
      });
      safeText(g, 'Never an Infallible Law', rx, 766, 24, 'anchor', {
        color: P.coral,
        a: aSu,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s08: Mastering Standard Normal Table Lookups
  // frames=3914, speechFrames=3818, holdFrames=0, all anims finish <= 3785
  // --------------------------------------------------------------------------
  s08_normal_table_mechanics: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked beats from act1_sheet.txt (all finish <= 3780 << 3854!)
    const tTitle = onAt(b, 175, 68); // "normal table mechanics"
    const tP1Eq = onAt(b, 487, 76); // "Phi of z, cumulative probability P(Z <= z)"
    const tZ0 = onAt(b, 876, 60); // "At z equals zero"
    const tPhi0 = onAt(b, 1104, 60); // "Phi of zero equals 0.5"
    const tToZ1 = onAt(b, 1276, 68); // "At z equals one"
    const tPhi1 = onAt(b, 1367, 60); // "Phi of one is 0.8413"
    const tToZ2 = onAt(b, 1586, 68); // "At z equals two"
    const tPhi2 = onAt(b, 1669, 60); // "Phi of two climbs to 0.9772"
    const tAnchorsOut = offAt(b, 1928, 48); // clear 3 numeric anchors when symmetry discussion starts
    const tSymWin = windowAt(b, 1985, 2230, 48, 44); // "symmetry around zero and total area equal to one"

    // Strictly disjoint phaseSwap transitions across all table maneuvers:
    const tSwapRight = onAt(b, 2234, 60); // Phase 2: Right tail P(Z > z) = 1 - Phi(z)
    const tRightWrite = onAt(b, 2310, 96);
    const tSwapMirror = onAt(b, 2606, 60); // Phase 3: Symmetry Phi(-z) = 1 - Phi(z)
    const tMirrorWrite = onAt(b, 2732, 96);
    const tSwapInt = onAt(b, 3035, 60); // Phase 4: Interval P(a <= Z <= b) = Phi(b) - Phi(a)
    const tIntWrite = onAt(b, 3122, 108);
    const tSwapTwoA = onAt(b, 3416, 56); // Phase 5a: Two-sided tail P(|Z| >= z)
    const tTwoAWrite = onAt(b, 3530, 72);
    const tSwapTwoB = onAt(b, 3670, 56); // Phase 5b: P(|Z| >= z) = 2(1 - Phi(z)) (finishes 3726!)
    const tTwoBWrite = onAt(b, 3704, 76); // finishes 3780 << 3854 (134f before 3914!)

    const [p1Out, p2In] = phaseSwap(tSwapRight);
    const [p2Out, p3In] = phaseSwap(tSwapMirror);
    const [p3Out, p4In] = phaseSwap(tSwapInt);
    const [p4Out, p5AIn] = phaseSwap(tSwapTwoA);
    const [p5AOut, p5BIn] = phaseSwap(tSwapTwoB);

    const aP1 = p1Out;
    const aP2 = p2In * p2Out;
    const aP3 = p3In * p3Out;
    const aP4 = p4In * p4Out;
    const aP5 = p5AIn;

    // ---- Top Minimalist Header ----
    safeText(g, 'Standard Normal Table Mechanics', 960, 52, 36, 'anchor', {
      color: P.white,
      a: Math.max(intro * 0.45, ease(tTitle)),
      weight: 700,
    });

    // ---- HERO FORMULA SLOT (cx = 960, y = 166): Strictly Disjoint phaseSwap Chain ----
    if (tP1Eq > 0.008 && aP1 > 0.008) {
      g.tex(
        `P(\\textcolor{${P.green}}{Z} \\le \\textcolor{${P.gold}}{z}) = \\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{z})`,
        960,
        166,
        42,
        'formula',
        {color: P.white, a: clamp(tP1Eq * 1.4) * aP1, write: tP1Eq, glow: 12},
      );
    }
    if (aP2 > 0.008 && tRightWrite > 0.008) {
      g.tex(
        `P(\\textcolor{${P.coral}}{Z > z}) = 1 - \\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{z})`,
        960,
        166,
        42,
        'formula',
        {color: P.white, a: clamp(tRightWrite * 1.4) * aP2, write: tRightWrite, glow: 12},
      );
    }
    if (aP3 > 0.008 && tMirrorWrite > 0.008) {
      g.tex(
        `\\textcolor{${P.coral}}{\\Phi(-z)} = 1 - \\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{z})`,
        960,
        166,
        42,
        'formula',
        {color: P.white, a: clamp(tMirrorWrite * 1.4) * aP3, write: tMirrorWrite, glow: 12},
      );
    }
    if (aP4 > 0.008 && tIntWrite > 0.008) {
      g.tex(
        `P(\\textcolor{${P.gold}}{a} \\le Z \\le \\textcolor{${P.gold}}{b}) = \\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{b}) - \\textcolor{${P.green}}{\\Phi}(\\textcolor{${P.gold}}{a})`,
        960,
        166,
        40,
        'formula',
        {color: P.white, a: clamp(tIntWrite * 1.4) * aP4, write: tIntWrite, glow: 12},
      );
    }
    if (aP5 > 0.008 && p5AOut > 0.008 && tTwoAWrite > 0.008) {
      g.tex(
        `P(\\textcolor{${P.coral}}{|Z| \\ge z})`,
        960,
        166,
        42,
        'formula',
        {color: P.white, a: clamp(tTwoAWrite * 1.4) * aP5 * p5AOut, write: tTwoAWrite, glow: 12},
      );
    }
    if (p5BIn > 0.008 && tTwoBWrite > 0.008) {
      g.tex(
        `P(\\textcolor{${P.coral}}{|Z| \\ge z}) = \\textcolor{${P.coral}}{2\\bigl(1 - \\Phi(z)\\bigr)}`,
        960,
        166,
        42,
        'formula',
        {color: P.white, a: clamp(tTwoBWrite * 1.4) * p5BIn, write: tTwoBWrite, glow: 14},
      );
      g.line([620, 220, mix(620, 1300, ease(tTwoBWrite)), 220], P.coral, 2.2, p5BIn * 0.78, false, false, false, 8);
    }

    // ---- CENTERED EMERALD STANDARD NORMAL BELL N(0, 1) ----
    const ax = createAxes2D({
      x0: 250,
      x1: 1650,
      y0: 684,
      y1: 274,
      xRange: [-3.5, 3.5],
      yRange: [0, 0.44],
    });
    drawCleanAxes(g, ax, {
      a: intro,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [],
      showY: false,
      xTipExtra: 32,
    });

    // Center symmetry mirror axis at 0 (dashed, arrow=false!)
    const symBoost = Math.max(tSymWin, aP3, aP5);
    g.line(
      [ax.px(0), ax.y0, ax.px(0), ax.y1 - 8],
      P.gloss,
      mix(1.5, 2.4, symBoost),
      intro * mix(0.45, 0.88, symBoost),
      false,
      false,
      true,
      mix(0, 8, symBoost),
    );
    g.tex(`\\textcolor{${P.green}}{\\mathcal{N}(0, 1)}`, 1545, 314, 30, 'formula', {
      a: intro * 0.9,
      glow: 10,
    });

    // ---- PHASE 1 SHADING: Direct Cumulative Lookup P(Z <= z) = Phi(z) with live z = 0 -> 1 -> 2 ----
    if (aP1 > 0.008) {
      const zSlide = mix(mix(0.0, 1.0, ease(tToZ1)), 2.0, ease(tToZ2));
      const aShade = Math.max(ease(tP1Eq) * 0.4, ease(tZ0)) * aP1;
      // Full-bell emerald glow during total-area beat (SEG 06)
      const zRight = mix(zSlide, 3.45, tSymWin);
      if (aShade > 0.008) {
        drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), -3.45, zRight, P.green, {
          fill2: P.cyan,
          fillAlpha: 0.34,
          a: aShade,
          steps: 80,
          glow: 8,
        });
      }
      if (tZ0 > 0.008 && tSymWin < 0.98) {
        const aCur = ease(tZ0) * aP1 * (1 - tSymWin);
        const sx = ax.px(zSlide);
        const sy = ax.py(normalPdf(zSlide, 0, 1));
        g.line([sx, ax.y0, sx, sy], P.gold, 3.0, aCur, false, true, false, 10);
        drawGlowDot(g, sx, sy, 6.5, P.gold, {a: aCur, glow: 14});
        g.tex(`\\textcolor{${P.gold}}{z}`, sx, ax.y0 + 58, 26, 'formula', {a: aCur, glow: 8});
      }

      // Three accumulating numeric anchors below axis (clears cleanly at f=1928)
      if (tAnchorsOut > 0.008) {
        if (tPhi0 > 0.008) {
          g.tex(`\\textcolor{${P.green}}{\\Phi(0) = 0.5}`, 480, 796, 30, 'formula', {
            a: clamp(tPhi0 * 1.4) * tAnchorsOut * aP1,
            write: tPhi0,
            glow: 10,
          });
        }
        if (tPhi1 > 0.008) {
          g.tex(`\\textcolor{${P.green}}{\\Phi(1) = 0.8413}`, 960, 796, 30, 'formula', {
            a: clamp(tPhi1 * 1.4) * tAnchorsOut * aP1,
            write: tPhi1,
            glow: 10,
          });
        }
        if (tPhi2 > 0.008) {
          g.tex(`\\textcolor{${P.green}}{\\Phi(2) = 0.9772}`, 1440, 796, 30, 'formula', {
            a: clamp(tPhi2 * 1.4) * tAnchorsOut * aP1,
            write: tPhi2,
            glow: 10,
          });
        }
      }

      if (tSymWin > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\text{Total Area} = 1}`, 960, 796, 30, 'formula', {
          a: tSymWin * aP1,
          glow: 10,
        });
      }
    }

    // ---- PHASE 2 SHADING: Upper / Right Tail P(Z > z) = 1 - Phi(z) (z = 1.50 halfway between ticks 1 and 2!) ----
    const zRef = 1.5;
    if (aP2 > 0.008) {
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), -3.45, zRef, P.green, {
        fillAlpha: 0.16,
        a: aP2,
        steps: 72,
      });
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), zRef, 3.45, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.44,
        a: aP2,
        steps: 44,
        glow: 10,
      });
      const sx = ax.px(zRef);
      const sy = ax.py(normalPdf(zRef, 0, 1));
      g.line([sx, ax.y0, sx, sy], P.gold, 3.0, aP2, false, true, false, 10);
      drawGlowDot(g, sx, sy, 6.5, P.gold, {a: aP2, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{z}`, sx, ax.y0 + 58, 26, 'formula', {a: aP2, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\Phi(z)}`, ax.px(-0.2), ax.py(0.18), 32, 'formula', {a: aP2 * 0.88});
      g.tex(`\\textcolor{${P.coral}}{1 - \\Phi(z)}`, ax.px(2.45), ax.py(0.18), 28, 'formula', {a: aP2, glow: 10});
      drawCalloutArc(g, [ax.px(2.4), ax.py(0.145)], [ax.px(1.95), ax.py(0.04)], {
        bend: 0.14,
        color: P.coral,
        st: 2.0,
        a: aP2 * 0.85,
        t: aP2,
        glow: 6,
      });
      safeText(g, 'Right Tail Complement', 960, 796, 25, 'anchor', {
        color: P.coral,
        a: aP2,
        weight: 700,
      });
    }

    // ---- PHASE 3 SHADING: Mirror Symmetry Phi(-z) = 1 - Phi(z) ----
    if (aP3 > 0.008) {
      // Ghost right tail + active mirrored left tail
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), zRef, 3.45, P.coral, {
        fillAlpha: 0.24,
        a: aP3,
        steps: 44,
      });
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), -3.45, -zRef, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.46,
        a: aP3,
        steps: 44,
        glow: 12,
      });
      const sxR = ax.px(zRef);
      const sxL = ax.px(-zRef);
      const sy = ax.py(normalPdf(zRef, 0, 1));
      g.line([sxR, ax.y0, sxR, sy], P.gold, 2.4, aP3 * 0.8, false, false, true);
      g.line([sxL, ax.y0, sxL, sy], P.gold, 3.0, aP3, false, true, false, 10);
      drawGlowDot(g, sxL, sy, 6.5, P.gold, {a: aP3, glow: 14});
      drawGlowDot(g, sxR, sy, 5.5, P.gold, {a: aP3 * 0.85, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{-z}`, sxL, ax.y0 + 58, 26, 'formula', {a: aP3, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{z}`, sxR, ax.y0 + 58, 26, 'formula', {a: aP3, glow: 8});

      // Mirror reflection golden arc leaping symmetrically across 0!
      drawCalloutArc(g, [ax.px(1.85), ax.py(0.1)], [ax.px(-1.85), ax.py(0.1)], {
        bend: 0.22,
        color: P.gold,
        st: 2.6,
        a: aP3 * 0.92,
        t: aP3,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.coral}}{\\Phi(-z)}`, ax.px(-2.45), ax.py(0.18), 28, 'formula', {a: aP3, glow: 10});
      g.tex(`\\textcolor{${P.coral}}{1 - \\Phi(z)}`, ax.px(2.45), ax.py(0.18), 28, 'formula', {a: aP3 * 0.85, glow: 8});
      safeText(g, 'Mirror Reflection Across Zero', 960, 796, 25, 'anchor', {
        color: P.gold,
        a: aP3,
        weight: 700,
      });
    }

    // ---- PHASE 4 SHADING: Interval Probability P(a <= Z <= b) = Phi(b) - Phi(a) ----
    if (aP4 > 0.008) {
      const aCut = -0.5;
      const bCut = 1.5;
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), aCut, bCut, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.4,
        a: aP4,
        steps: 56,
        glow: 10,
      });
      const sxA = ax.px(aCut);
      const sxB = ax.px(bCut);
      const syA = ax.py(normalPdf(aCut, 0, 1));
      const syB = ax.py(normalPdf(bCut, 0, 1));
      g.line([sxA, ax.y0, sxA, syA], P.gold, 3.0, aP4, false, true, false, 10);
      g.line([sxB, ax.y0, sxB, syB], P.gold, 3.0, aP4, false, true, false, 10);
      drawGlowDot(g, sxA, syA, 6.2, P.gold, {a: aP4, glow: 12});
      drawGlowDot(g, sxB, syB, 6.2, P.gold, {a: aP4, glow: 12});
      g.tex(`\\textcolor{${P.gold}}{a}`, sxA, ax.y0 + 58, 26, 'formula', {a: aP4, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{b}`, sxB, ax.y0 + 58, 26, 'formula', {a: aP4, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\Phi(b) - \\Phi(a)}`, ax.px(0.35), ax.py(0.16), 28, 'formula', {
        a: aP4,
        glow: 10,
      });
      safeText(g, 'Interval Difference', 960, 796, 25, 'anchor', {
        color: P.green,
        a: aP4,
        weight: 700,
      });
    }

    // ---- PHASE 5 SHADING: Symmetric Two-Sided Tail P(|Z| >= z) = 2(1 - Phi(z)) ----
    if (aP5 > 0.008) {
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), -zRef, zRef, P.green, {
        fillAlpha: 0.12,
        a: aP5,
        steps: 56,
      });
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), -3.45, -zRef, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.48,
        a: aP5,
        steps: 44,
        glow: 12,
      });
      drawShadedUnder(g, ax, (x) => normalPdf(x, 0, 1), zRef, 3.45, P.coral, {
        fill2: P.orange,
        fillAlpha: 0.48,
        a: aP5,
        steps: 44,
        glow: 12,
      });
      const sxL = ax.px(-zRef);
      const sxR = ax.px(zRef);
      const sy = ax.py(normalPdf(zRef, 0, 1));
      g.line([sxL, ax.y0, sxL, sy], P.gold, 3.0, aP5, false, true, false, 10);
      g.line([sxR, ax.y0, sxR, sy], P.gold, 3.0, aP5, false, true, false, 10);
      drawGlowDot(g, sxL, sy, 6.5, P.gold, {a: aP5, glow: 14});
      drawGlowDot(g, sxR, sy, 6.5, P.gold, {a: aP5, glow: 14});
      g.tex(`\\textcolor{${P.gold}}{-z}`, sxL, ax.y0 + 58, 26, 'formula', {a: aP5, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{z}`, sxR, ax.y0 + 58, 26, 'formula', {a: aP5, glow: 8});

      if (p5BIn > 0.008) {
        g.tex(`\\textcolor{${P.coral}}{1 - \\Phi(z)}`, ax.px(-2.45), ax.py(0.18), 28, 'formula', {
          a: p5BIn,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.coral}}{1 - \\Phi(z)}`, ax.px(2.45), ax.py(0.18), 28, 'formula', {
          a: p5BIn,
          glow: 10,
        });
      }
      safeText(g, 'Symmetric Two-Sided Tail', 960, 796, 25, 'anchor', {
        color: P.coral,
        a: aP5,
        weight: 700,
      });
    }

    // Crisp radiant emerald bell curve painted cleanly on top across ALL 5 maneuvers
    drawCurve2D(g, ax, (x) => normalPdf(x, 0, 1), {
      xMin: -3.45,
      xMax: 3.45,
      color: P.green,
      st: 4.0,
      a: intro,
      glow: 12,
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
