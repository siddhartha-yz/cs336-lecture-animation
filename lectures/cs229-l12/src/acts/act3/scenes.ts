// CS229 Spring 2026 Lecture 12 · Act 3 (s21..s30)
// Parameterizing the Reverse Process & Continuous-Time Justification (Ch.14.2 & Ch.14.4)
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero CJK, zero jitter, zero clutter.
import {
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Deterministic Seeded PRNG & Math Helpers (zero Math.random, zero flicker)
// ---------------------------------------------------------------------------

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianPdf(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

function drawFilledCircle(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  opts: {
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
  const {
    fill,
    fill2,
    line,
    st = 2,
    a = 1,
    fillAlpha = 0.16,
    glow = 0,
    segs = 32,
    main = false,
  } = opts;
  if (a <= 0 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawDashedRing(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 2.4, a = 1, glow = 0, segs = 36, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, true, glow);
}

/** Draw a small structured-to-isotropic particle glyph inside a diffusion node. */
function drawStateGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  noiseLevel: number,
  color: string,
  a: number,
  seed: number,
): void {
  if (a <= 0) return;
  const rng = makeRng(seed);
  const count = 16;
  for (let i = 0; i < count; i++) {
    const u1 = Math.max(1e-4, rng());
    const u2 = rng();
    // Box-Muller isotropic Gaussian sample
    const mag = Math.sqrt(-2 * Math.log(u1)) * 0.34;
    const gx = mag * Math.cos(2 * Math.PI * u2);
    const gy = mag * Math.sin(2 * Math.PI * u2);
    // Clean bimodal crescent manifold for noiseLevel = 0
    const mode = i % 2 === 0 ? -1 : 1;
    const phi = ((Math.floor(i / 2) / (count / 2)) - 0.5) * 1.45;
    const cx0 = mode * 0.34 + 0.16 * Math.cos(phi + (mode < 0 ? 0.5 : Math.PI + 0.5));
    const cy0 = mode * 0.14 + 0.28 * Math.sin(phi);
    const px = cx + mix(cx0, gx, noiseLevel) * r * 1.05;
    const py = cy + mix(cy0, gy, noiseLevel) * r * 1.05;
    const pr = mix(3.4, 2.5, noiseLevel);
    g.dot(px, py, pr, color, a * mix(0.92, 0.72, noiseLevel), false, 0);
  }
}

/** Curved arc arrow between two chain nodes (supports smooth forward/reverse crossfade). */
function drawChainEdge(
  g: Stage,
  xA: number,
  xB: number,
  y: number,
  dir: 'fwd' | 'rev',
  color: string,
  {
    a = 1,
    t = 1,
    arcLift = 0,
    st = 3.0,
    dashed = false,
    glow = 8,
    main = true,
  }: {
    a?: number;
    t?: number;
    arcLift?: number;
    st?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || t <= 0) return;
  const startX = dir === 'fwd' ? xA : xB;
  const endX = dir === 'fwd' ? xB : xA;
  const midX = (startX + endX) * 0.5;
  if (Math.abs(arcLift) < 1) {
    const curX = mix(startX, endX, clamp(t));
    g.line([startX, y, curX, y], color, st, a, t > 0.2, main, dashed, glow);
  } else {
    g.bezier(
      [startX, y],
      [mix(startX, midX, 0.7), y - arcLift],
      [mix(endX, midX, 0.7), y - arcLift],
      [endX, y],
      color,
      {st, a, t: clamp(t), arrow: true, dashed, main, glow},
    );
  }
}

/** 3D spherical isotropic Gaussian prior N(0, I) rendered with cinema3d. */
function drawGaussianSphere3D(
  g: Stage,
  cx: number,
  cy: number,
  radiusPx: number,
  a: number,
  color = P.gold,
  seed = 2201,
): void {
  if (a <= 0) return;
  const cam = makeCam3D({
    yaw: -0.48,
    pitch: 0.34,
    dist: 4.8,
    cx,
    cy,
    scale: radiusPx * 3.1,
  });

  // Concentric latitude and longitude rings
  const latAngles = [-0.65, 0, 0.65];
  for (const lat of latAngles) {
    const rLat = Math.cos(lat);
    const zLat = Math.sin(lat);
    const pts: Vec3[] = [];
    for (let i = 0; i <= 36; i++) {
      const th = (i / 36) * Math.PI * 2;
      pts.push([rLat * Math.cos(th), rLat * Math.sin(th), zLat]);
    }
    drawCurve3D(g, cam, pts, color, {st: 1.5, a: a * 0.42, main: false});
  }
  const lonAngles = [0, Math.PI / 3, (2 * Math.PI) / 3];
  for (const lon of lonAngles) {
    const pts: Vec3[] = [];
    for (let i = 0; i <= 36; i++) {
      const th = (i / 36) * Math.PI * 2;
      pts.push([Math.cos(th) * Math.cos(lon), Math.cos(th) * Math.sin(lon), Math.sin(th)]);
    }
    drawCurve3D(g, cam, pts, color, {st: 1.4, a: a * 0.36, main: false});
  }

  // Outer silhouette halo
  drawFilledCircle(g, cx, cy, radiusPx * 0.78, {
    fill: color,
    line: color,
    st: 2.2,
    a: a * 0.85,
    fillAlpha: 0.12,
    glow: 14,
    main: true,
  });

  // 28 deterministic 3D isotropic Gaussian samples
  const rng = makeRng(seed);
  for (let i = 0; i < 28; i++) {
    const u1 = Math.max(1e-4, rng());
    const u2 = rng();
    const u3 = Math.max(1e-4, rng());
    const u4 = rng();
    const gx = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * 0.42;
    const gy = Math.sqrt(-2 * Math.log(u1)) * Math.sin(2 * Math.PI * u2) * 0.42;
    const gz = Math.sqrt(-2 * Math.log(u3)) * Math.cos(2 * Math.PI * u4) * 0.42;
    const pr = cam.project([gx, gy, gz]);
    if (pr.visible) {
      const dist2 = gx * gx + gy * gy + gz * gz;
      const dotA = a * clamp(0.95 - dist2 * 0.42);
      g.dot(pr.x, pr.y, mix(3.8, 2.2, clamp(dist2)), i % 3 === 0 ? P.white : color, dotA, false, 0);
    }
  }
}

// ---------------------------------------------------------------------------
// Precomputed Deterministic Brownian Paths for s26, s27, s29
// ---------------------------------------------------------------------------

type BrownianBundle = {
  steps: number;
  tPinIdx: number;
  tPrevIdx: number;
  xPin: number;
  bgPaths: number[][];
  hitPaths: number[][];
};

const BROWNIAN_S26: BrownianBundle = (() => {
  const steps = 64;
  const tPinIdx = 50; // t = 0.781
  const tPrevIdx = 40; // t - 1 = 0.625
  const xPin = 0.58;
  const rng = makeRng(22926);

  const gauss = () => {
    const u1 = Math.max(1e-5, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  // 20 background unconstrained Brownian paths
  const bgPaths: number[][] = [];
  for (let p = 0; p < 20; p++) {
    const xs = [0];
    const dt = 1 / steps;
    for (let k = 1; k <= steps; k++) {
      const next = xs[k - 1] + gauss() * Math.sqrt(dt) * 1.15;
      xs.push(Math.max(-2.1, Math.min(2.1, next)));
    }
    bgPaths.push(xs);
  }

  // 12 Brownian bridges conditioned to hit xPin at tPinIdx, with natural spread at tPrevIdx
  const hitPaths: number[][] = [];
  const prevOffsets = [-0.72, -0.56, -0.43, -0.31, -0.20, -0.09, 0.03, 0.14, 0.25, 0.37, 0.51, 0.66];
  for (let p = 0; p < 12; p++) {
    // Generate raw path up to tPrevIdx, bridge to targetPrev, then bridge to xPin
    const raw: number[] = [0];
    const dt = 1 / steps;
    for (let k = 1; k <= steps; k++) {
      raw.push(raw[k - 1] + gauss() * Math.sqrt(dt) * 0.92);
    }
    const targetPrev = xPin * 0.84 + prevOffsets[p];
    const xs: number[] = [];
    for (let k = 0; k <= steps; k++) {
      if (k <= tPrevIdx) {
        const u = k / tPrevIdx;
        const val = raw[k] + u * (targetPrev - raw[tPrevIdx]);
        xs.push(Math.max(-2.05, Math.min(2.05, val)));
      } else if (k <= tPinIdx) {
        const u = (k - tPrevIdx) / (tPinIdx - tPrevIdx);
        const bridge = (raw[k] - raw[tPrevIdx]) - u * (raw[tPinIdx] - raw[tPrevIdx]);
        const val = mix(targetPrev, xPin, u) + bridge * 0.55;
        xs.push(Math.max(-2.05, Math.min(2.05, val)));
      } else {
        const val = xPin + (raw[k] - raw[tPinIdx]) * 0.85;
        xs.push(Math.max(-2.05, Math.min(2.05, val)));
      }
    }
    hitPaths.push(xs);
  }
  return {steps, tPinIdx, tPrevIdx, xPin, bgPaths, hitPaths};
})();

/** Precomputed multi-scale fractal Wiener bridge for s27 (N = 8 -> 256 smooth refinement). */
const WIENER_S27 = (() => {
  const N = 256;
  const rng = makeRng(22927);
  const gauss = () => {
    const u1 = Math.max(1e-5, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  // Deterministic drift + multi-octave Brownian bridge harmonics
  const coarseNodes = 8;
  const coarseVal: number[] = [1.15];
  const driftSteps = [-0.22, 0.14, -0.34, -0.18, 0.24, -0.38, -0.12, -0.25];
  for (let i = 0; i < coarseNodes; i++) {
    coarseVal.push(coarseVal[i] + driftSteps[i]);
  }
  // 5 refinement octaves (steps of 32, 16, 8, 4, 2, 1)
  const octaves: number[][] = [];
  const scales = [0.34, 0.24, 0.17, 0.12, 0.085];
  for (let oct = 0; oct < scales.length; oct++) {
    const arr = new Array<number>(N + 1).fill(0);
    const stride = 32 >> oct; // 32, 16, 8, 4, 2
    const half = stride >> 1;
    for (let i = half; i < N; i += stride) {
      arr[i] = gauss() * scales[oct];
    }
    // Linearly interpolate between midpoints so each octave is continuous
    for (let seg = 0; seg < N; seg += half) {
      const a0 = arr[seg];
      const a1 = arr[seg + half] ?? 0;
      for (let k = 1; k < half; k++) {
        arr[seg + k] = mix(a0, a1, k / half);
      }
    }
    octaves.push(arr);
  }
  const baseLine: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * coarseNodes;
    const idx = Math.min(coarseNodes - 1, Math.floor(u));
    const f = u - idx;
    baseLine.push(mix(coarseVal[idx], coarseVal[idx + 1], f));
  }
  return {N, baseLine, octaves};
})();

// ---------------------------------------------------------------------------
// SCENE s21: Bidirectional Markov Chain & Eq. 14.11
// frames=2559, stableFrames=[1198, 2175]
// ---------------------------------------------------------------------------

const drawS21: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // forward@102, q@162, theorem@570, Markov@612, factorizes@1194, reverse@1314,
  // Equation@1404, 14.11@1446, terminal@1656, product@1854, unknown@2340, intractable@2436
  const fwdEqW = onAt(b, 612, 54); // completes 666 (< 1198)
  const [fwdEqOut, revEqIn] = phaseSwap(onAt(b, 1320, 76)); // cleanly off before 1404
  const revEqW = onAt(b, 1404, 60); // completes 1464 (< 2175)

  const tRevArrows = onAt(b, 1210, 90);
  const [fwdA, revA] = crossfade(tRevArrows);
  const termGlow = onAt(b, 1656, 54);
  const prodPulse = onAt(b, 1854, 72);
  const intractA = onAt(b, 2240, 78);

  // Top equation slot (y = 140): phaseSwap from forward Markov to Eq. 14.11
  if (fwdEqW > 0.005 && fwdEqOut > 0.005) {
    g.tex(`q(x_{0:T}) = q(x_0)\\prod_{t=1}^{T} \\textcolor{${P.cyan}}{q(x_t \\mid x_{t-1})}`, 960, 142, 44, 'formula', {
      color: P.white,
      a: intro * fwdEqOut,
      write: fwdEqW,
    });
  }
  if (revEqW > 0.005 && revEqIn > 0.005) {
    g.tex(`q(x_{0:T}) = \\textcolor{${P.gold}}{q(x_T)}\\prod_{t=1}^{T} \\textcolor{${P.purple}}{q(x_{t-1} \\mid x_t)}`, 960, 142, 44, 'formula', {
      color: P.white,
      a: revEqIn,
      write: revEqW,
    });
    safeText(g, 'Eq. 14.11', 1660, 142, 22, 'source', {
      color: P.gloss,
      a: revEqIn * 0.85,
      align: 'right',
    });
  }

  // Main 6-node horizontal Markov chain (x = 220..1700, y = 456)
  const chainY = 456;
  const nodeR = 60;
  const nodes = [
    {x: 230, latex: 'x_0', noise: 0.0, seed: 2101},
    {x: 510, latex: 'x_1', noise: 0.22, seed: 2102},
    {x: 810, latex: 'x_{t-1}', noise: 0.56, seed: 2103},
    {x: 1110, latex: 'x_t', noise: 0.72, seed: 2104},
    {x: 1410, latex: 'x_{T-1}', noise: 0.90, seed: 2105},
    {x: 1690, latex: 'x_T', noise: 1.0, seed: 2106},
  ] as const;

  // Subtle upper & lower stage rails anchoring the Markov chain envelope (y = 280..762 -> h = 54%)
  g.line([170, 276, 1750, 276], P.axis, 1.2, intro * 0.34, false, true);
  g.line([170, 756, 1750, 756], P.axis, 1.5, intro * 0.45, false, true);
  // Time-direction axis arrow underneath
  if (fwdA > 0.01) {
    g.line([230, 756, 1690, 756], P.cyan, 2.8, intro * fwdA * 0.85, true, true, false, 6);
    safeText(g, 'Forward Time', 960, 796, 23, 'anchor', {
      color: P.lightCyan,
      a: intro * fwdA * 0.9,
    });
  }
  if (revA > 0.01) {
    g.line([1690, 756, 230, 756], P.purple, 2.8, revA * 0.9, true, true, false, 8);
    safeText(g, 'Reverse Factorization', 960, 796, 23, 'anchor', {
      color: P.purple,
      a: revA * 0.92,
    });
  }

  // Edges between consecutive nodes (gap indices: 0->1, 1->2 ellipsis, 2->3, 3->4 ellipsis, 4->5)
  const edges = [
    {i: 0, j: 1, dots: false},
    {i: 1, j: 2, dots: true},
    {i: 2, j: 3, dots: false},
    {i: 3, j: 4, dots: true},
    {i: 4, j: 5, dots: false},
  ] as const;

  for (let eIdx = 0; eIdx < edges.length; eIdx++) {
    const e = edges[eIdx];
    const xA = nodes[e.i].x + nodeR + 14;
    const xB = nodes[e.j].x - nodeR - 14;
    const midX = (xA + xB) * 0.5;

    if (e.dots) {
      for (const off of [-24, 0, 24]) {
        g.dot(midX + off, chainY, 3.6, P.gloss, intro * 0.72, false, 0);
      }
      continue;
    }

    const edgeIntro = onAt(b, 60 + eIdx * 36, 42);
    // Forward arrow (blue/cyan, slightly above center when fading)
    if (fwdA > 0.01) {
      drawChainEdge(g, xA, xB, chainY, 'fwd', P.cyan, {
        a: intro * edgeIntro * fwdA,
        t: edgeIntro,
        arcLift: 22,
        st: 3.4,
        glow: 8,
      });
    }
    // Reverse arrow (purple, arching smoothly right-to-left)
    if (revA > 0.01) {
      const seqBoost = onAt(b, 1854 + (4 - eIdx) * 32, 42);
      const col = intractA > 0.01 ? P.purple : P.purple;
      drawChainEdge(g, xA, xB, chainY, 'rev', col, {
        a: revA * mix(0.85, 1.0, seqBoost) * mix(1, 0.52, intractA),
        t: revA,
        arcLift: -28,
        st: mix(3.2, 4.0, seqBoost),
        dashed: intractA > 0.5,
        glow: mix(6, 14, seqBoost) * (1 - intractA * 0.5),
      });

      // Highlight the canonical reverse kernel above the central pair x_t -> x_{t-1}
      if (e.i === 2 && e.j === 3) {
        g.tex(`q(x_{t-1} \\mid x_t)`, midX, 336, 30, 'formula', {
          color: P.purple,
          a: revA * mix(1, 0.78, intractA),
          write: 1,
        });
        // Translucent intractable veil around the reverse kernel
        if (intractA > 0.01) {
          drawDashedRing(g, midX, chainY + 20, 52, P.coral, {
            st: 2.2,
            a: intractA * 0.75,
            glow: 6,
          });
          safeText(g, 'Intractable', midX, 608, 24, 'anchor', {
            color: P.coral,
            a: intractA,
            weight: 700,
          });
        }
      }
    }
  }

  // Draw the 6 Markov chain state nodes with evolving particle distributions
  for (let i = 0; i < nodes.length; i++) {
    const nd = nodes[i];
    const ndA = intro * onAt(b, 20 + i * 28, 36);
    const isClean = i === 0;
    const isTerm = i === nodes.length - 1;
    const baseCol = isClean ? P.green : isTerm ? P.gold : P.lightCyan;

    // Terminal prior glow ring on "terminal marginal q(x_T)"
    if (isTerm && termGlow > 0.01) {
      drawRing(g, nd.x, chainY, nodeR + 18, P.gold, {
        st: 3.0,
        a: termGlow * 0.88,
        glow: 14,
      });
      g.tex(`q(x_T)`, nd.x, 326, 30, 'formula', {
        color: P.gold,
        a: termGlow,
        write: 1,
      });
    }

    // Subtle node ring & interior particle density
    drawFilledCircle(g, nd.x, chainY, nodeR, {
      fill: baseCol,
      line: baseCol,
      st: 2.6,
      a: ndA,
      fillAlpha: 0.10,
      glow: isTerm && termGlow > 0.1 ? 14 : 6,
      main: true,
    });
    drawStateGlyph(g, nd.x, chainY, nodeR - 10, nd.noise, baseCol, ndA, nd.seed);

    // State label cleanly below each node
    g.tex(nd.latex, nd.x, chainY + nodeR + 40, 32, 'formula', {
      color: isClean ? P.green : isTerm ? P.gold : P.white,
      a: ndA,
      write: 1,
    });
  }

  // Minimal left/right manifold tags above outer nodes
  safeText(g, 'Data', nodes[0].x, 344, 23, 'anchor', {
    color: P.green,
    a: intro * 0.88,
  });
  if (termGlow < 0.99) {
    safeText(g, 'Noise', nodes[5].x, 344, 23, 'anchor', {
      color: P.gold,
      a: intro * (1 - termGlow) * 0.88,
    });
  }
  // Keep prodPulse referenced smoothly via glow on central pair nodes
  if (prodPulse > 0.01) {
    drawRing(g, nodes[2].x, chainY, nodeR + 10, P.purple, {
      st: 2.0,
      a: prodPulse * 0.55 * (1 - intractA * 0.35),
      glow: 8,
    });
    drawRing(g, nodes[3].x, chainY, nodeR + 10, P.purple, {
      st: 2.0,
      a: prodPulse * 0.55 * (1 - intractA * 0.35),
      glow: 8,
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s22: Learned Reverse Markov Chain p_theta (Eqs. 14.12-14.13)
// frames=2481, stableFrames=[1144, 2109]
// ---------------------------------------------------------------------------

const drawS22: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // unknown@324, approximate@372, learned@456, p@528, prior@714, spherical@894,
  // Equation@1218, 14.12@1254, mean@1662, covariance@1908, Multiplying@2064, joint@2328
  const [oldQ, newP] = phaseSwap(onAt(b, 390, 80));
  const priorA = onAt(b, 714, 60);
  const priorEqW = onAt(b, 840, 50); // completes 890 (< 1144)
  const eq12W = onAt(b, 1230, 60); // completes 1290 (< 2109)
  const meanA = onAt(b, 1662, 54);
  const covA = onAt(b, 1860, 54);
  const eq13W = onAt(b, 2140, 54); // starts after 2109, completes 2194 (< 2481)

  // Center-top hero Eq. 14.12 (y = 128)
  if (eq12W > 0.005) {
    g.tex(`p_\\theta(x_{t-1} \\mid x_t) = \\mathcal{N}\\!\\left(x_{t-1};\\; \\textcolor{${P.cyan}}{\\mu_\\theta(x_t, t)},\\; \\textcolor{${P.gold}}{\\sigma_t^2 I}\\right)`, 940, 128, 40, 'formula', {
      color: P.white,
      a: clamp(eq12W * 2),
      write: eq12W,
    });
    safeText(g, 'Eq. 14.12', 1760, 128, 22, 'source', {
      color: P.gloss,
      a: eq12W * 0.85,
      align: 'right',
    });
  }

  // Chain nodes across middle band (y = 385)
  const chainY = 385;
  const nodeR = 46;
  const xs = [240, 560, 910, 1260] as const;
  const labelSpecs = [
    {latex: 'x_0'},
    {latex: 'x_{t-1}'},
    {latex: 'x_t'},
    {latex: 'x_{T-1}'},
  ] as const;
  const noises = [0.0, 0.52, 0.72, 0.92] as const;

  // 3D Spherical Gaussian Prior on the right (x = 1620, y = 385)
  const sphereX = 1620;
  drawGaussianSphere3D(g, sphereX, chainY, 108, intro * mix(0.45, 1.0, priorA), P.gold, 2202);
  g.tex(`x_T`, sphereX, chainY + 120, 32, 'formula', {
    color: P.gold,
    a: intro,
    write: 1,
  });
  if (priorEqW > 0.005) {
    g.tex(`p_\\theta(x_T) = \\mathcal{N}(0, I)`, sphereX, 235, 30, 'formula', {
      color: P.gold,
      a: priorA,
      write: priorEqW,
    });
  }

  // Reverse chain arrows (x_T -> x_{T-1} -> ... -> x_t -> x_{t-1} -> ... -> x_0)
  const edgePairs: readonly [number, number, boolean][] = [
    [xs[0] + nodeR + 12, xs[1] - nodeR - 12, true],
    [xs[1] + nodeR + 12, xs[2] - nodeR - 12, false],
    [xs[2] + nodeR + 12, xs[3] - nodeR - 12, true],
    [xs[3] + nodeR + 12, sphereX - 102, false],
  ];

  for (let i = 0; i < edgePairs.length; i++) {
    const [xA, xB, isEllipsis] = edgePairs[i];
    const midX = (xA + xB) * 0.5;
    if (isEllipsis) {
      for (const off of [-24, 0, 24]) {
        g.dot(midX + off, chainY, 3.4, P.gloss, intro * 0.72, false, 0);
      }
      continue;
    }
    // Outgoing intractable purple q arrows
    if (oldQ > 0.01) {
      drawChainEdge(g, xA, xB, chainY, 'rev', P.purple, {
        a: intro * oldQ * 0.65,
        t: 1,
        arcLift: -22,
        st: 2.8,
        dashed: true,
        glow: 4,
      });
    }
    // Incoming learned cyan p_theta arrows
    if (newP > 0.01) {
      drawChainEdge(g, xA, xB, chainY, 'rev', P.cyan, {
        a: intro * newP,
        t: newP,
        arcLift: -24,
        st: 3.6,
        glow: 12,
      });
    }
  }

  // Central transition kernel label between x_t and x_{t-1}
  const midCenter = (xs[1] + xs[2]) * 0.5;
  if (oldQ > 0.01) {
    g.tex(`q(x_{t-1} \\mid x_t)`, midCenter, 290, 27, 'formula', {
      color: P.purple,
      a: intro * oldQ * 0.8,
      write: 1,
    });
  }
  if (newP > 0.01) {
    g.tex(`p_\\theta(x_{t-1} \\mid x_t)`, midCenter, 290, 29, 'formula', {
      color: P.cyan,
      a: intro * newP,
      write: 1,
    });
  }

  // Draw the 4 left/middle chain nodes
  for (let i = 0; i < xs.length; i++) {
    const col = i === 0 ? P.green : P.cyan;
    drawFilledCircle(g, xs[i], chainY, nodeR, {
      fill: col,
      line: col,
      st: 2.4,
      a: intro,
      fillAlpha: 0.11,
      glow: i === 1 || i === 2 ? 10 : 6,
      main: true,
    });
    drawStateGlyph(g, xs[i], chainY, nodeR - 9, noises[i], col, intro, 2210 + i);
    g.tex(labelSpecs[i].latex, xs[i], chainY + nodeR + 36, 30, 'formula', {
      color: i === 0 ? P.green : P.white,
      a: intro,
      write: 1,
    });
  }

  // Lower Gaussian transition lens (y = 560..735): visualizes mean shift + isotropic covariance
  const lensA = intro * mix(0.32, 1.0, onAt(b, 1260, 60));
  if (lensA > 0.01) {
    // Subtle zoom ribbon from the x_t -> x_{t-1} transition down into the Gaussian lens
    g.zoomRibbon([xs[1] + 20, xs[2] - 20, 495], [460, 1140, 565], P.cyan, {
      a: lensA * 0.28,
      fillAlpha: 0.16,
      st: 1.4,
      main: false,
    });

    const pFromX = 1020;
    const pMeanX = 640;
    const lensY = 644;

    // Subtle transition stage rail so the focal lens reads as a cohesive instrument
    g.rect([430, 562, 740, 190], P.axis, 1.4, lensA * 0.45, true, true);

    // Starting noisy sample x_t
    drawGlowDot(g, pFromX, lensY, 10, P.lightCyan, {a: lensA, glow: 10, main: true});
    g.tex(`x_t`, pFromX + 34, lensY, 28, 'formula', {color: P.lightCyan, a: lensA, align: 'left', write: 1});

    // Mean shift vector -> mu_theta(x_t, t)
    const shiftT = mix(0.25, 1, meanA);
    const curX = mix(pFromX, pMeanX, shiftT);
    g.line([pFromX - 16, lensY, curX + 14, lensY], P.cyan, 3.6, lensA, true, true, false, 12);
    if (meanA > 0.05) {
      drawGlowDot(g, pMeanX, lensY, 9, P.cyan, {a: meanA, glow: 12, main: true});
      g.tex(`\\mu_\\theta(x_t, t)`, pMeanX, lensY + 80, 26, 'formula', {
        color: P.cyan,
        a: meanA,
        write: 1,
      });
    }

    // Concentric isotropic Gaussian covariance rings sigma_t^2 I
    if (covA > 0.01) {
      drawFilledCircle(g, pMeanX, lensY, 54 * covA, {
        fill: P.gold,
        line: P.gold,
        st: 2.2,
        a: covA * 0.72,
        fillAlpha: 0.10,
        glow: 10,
        main: true,
      });
      drawDashedRing(g, pMeanX, lensY, 34 * covA, P.gold, {st: 1.8, a: covA * 0.8});
      // Isotropic radius arrow
      g.line([pMeanX, lensY, pMeanX - 38 * covA, lensY - 38 * covA], P.gold, 2.2, covA * 0.9, true);
      g.tex(`\\sigma_t^2 I`, pMeanX - 88, lensY - 46, 26, 'formula', {
        color: P.gold,
        a: covA,
        write: 1,
      });
    }
  }

  // Bottom Eq. 14.13 joint trajectory model (y = 812)
  if (eq13W > 0.005) {
    g.tex(`p_\\theta(x_{0:T}) = \\textcolor{${P.gold}}{p_\\theta(x_T)} \\prod_{t=1}^{T} \\textcolor{${P.cyan}}{p_\\theta(x_{t-1} \\mid x_t)}`, 960, 810, 36, 'formula', {
      color: P.white,
      a: clamp(eq13W * 2),
      write: eq13W,
    });
    safeText(g, 'Eq. 14.13', 1760, 810, 22, 'source', {
      color: P.gloss,
      a: eq13W * 0.85,
      align: 'right',
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s23: Shared Network mu_theta(x_t, t) & Fixed Isotropic Variance
// frames=2315, stableFrames=[1072, 1968]
// ---------------------------------------------------------------------------

const drawS23: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // mean@450, noisy@600, embedding@732, neural@894, shared@948, output@1032,
  // contrast@1236, variance@1302, fixed@1440, Nichol@1872, 2021@1944
  const imgA = onAt(b, 440, 54);
  const timeA = onAt(b, 700, 54);
  const netA = onAt(b, 850, 60);
  const outW = onAt(b, 1000, 48); // completes 1048 (< 1072)
  const varA = onAt(b, 1260, 56);
  const varW = onAt(b, 1320, 48); // completes 1368 (< 1968)
  const pinA = onAt(b, 1440, 54);
  const nicholA = onAt(b, 1872, 54);

  // Top anchor formula (y = 104, write: 1, fades cleanly with intro)
  g.tex(`p_\\theta(x_{t-1} \\mid x_t) = \\mathcal{N}\\!\\left(x_{t-1};\\; \\textcolor{${P.cyan}}{\\mu_\\theta(x_t, t)},\\; \\textcolor{${P.gold}}{\\sigma_t^2 I}\\right)`, 960, 102, 38, 'formula', {
    color: P.white,
    a: intro * 0.94,
    write: 1,
  });

  // --- UPPER STAGE (y = 200..540): Shared Neural Network Dataflow ---
  // Left-Upper: 6x6 noisy pixel lattice x_t
  const gridX = 180;
  const gridY = 225;
  const cell = 24;
  const rng = makeRng(22923);
  const inp1A = intro * mix(0.45, 1.0, imgA);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const v = rng();
      const col = v > 0.62 ? P.cyan : v > 0.30 ? P.blue : P.axis;
      g.data([gridX + c * cell, gridY + r * cell, cell - 4, cell - 4], col, inp1A * mix(0.28, 0.92, v));
    }
  }
  g.tex(`x_t`, gridX + 70, gridY - 28, 30, 'formula', {color: P.cyan, a: inp1A, write: 1});
  safeText(g, 'Noisy Input', gridX + 70, gridY + 174, 21, 'anchor', {
    color: P.gloss,
    a: inp1A * 0.9,
  });

  // Left-Lower: Sinusoidal timestep embedding t
  const waveX0 = 168;
  const waveX1 = 336;
  const waveY = 485;
  const inp2A = intro * mix(0.35, 1.0, timeA);
  const wavePts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const wy = waveY - Math.sin(u * Math.PI * 5) * 26 * (0.45 + 0.55 * Math.sin(u * Math.PI));
    wavePts.push([mix(waveX0, waveX1, u), wy]);
  }
  g.line([waveX0, waveY, waveX1, waveY], P.axis, 1.4, inp2A * 0.6);
  g.path(wavePts, P.gold, 3.0, inp2A, true, false, 8);
  g.tex(`t`, (waveX0 + waveX1) * 0.5, waveY - 50, 30, 'formula', {
    color: P.gold,
    a: inp2A,
    write: 1,
  });
  safeText(g, 'Timestep', (waveX0 + waveX1) * 0.5, waveY + 48, 21, 'anchor', {
    color: P.gloss,
    a: inp2A * 0.9,
  });

  // Central Shared Neural Network Graph (minimal glowing vector nodes + edges, ZERO glass cards)
  const layerXs = [690, 845, 1005, 1160] as const;
  const layerCounts = [5, 6, 6, 4] as const;
  const netMidY = 372;
  const netSpanY = 265;
  const netAlpha = intro * mix(0.45, 1.0, netA);

  const nodePos = (l: number, k: number): Point => {
    const cnt = layerCounts[l];
    const frac = k / (cnt - 1);
    return [layerXs[l], netMidY - netSpanY * 0.5 + frac * netSpanY];
  };

  // Input merge Bezier cables into layer 0
  const flowT = mix(0.35, 1.0, netA);
  for (let k = 0; k < layerCounts[0]; k++) {
    const [tx, ty] = nodePos(0, k);
    if (k < 3) {
      g.bezier([gridX + 148, gridY + 72], [490, gridY + 72], [530, ty], [tx - 12, ty], P.cyan, {
        st: 2.2,
        a: inp1A * 0.72,
        t: flowT,
        glow: 6,
      });
    } else {
      g.bezier([waveX1 + 10, waveY], [490, waveY], [530, ty], [tx - 12, ty], P.gold, {
        st: 2.2,
        a: inp2A * 0.72,
        t: flowT,
        glow: 6,
      });
    }
  }

  // Inter-layer synaptic edges (sparse & crisp for high aesthetic clarity)
  for (let l = 0; l < layerXs.length - 1; l++) {
    for (let k = 0; k < layerCounts[l]; k++) {
      const [x1, y1] = nodePos(l, k);
      for (let j = 0; j < layerCounts[l + 1]; j++) {
        if ((k + j + l) % 2 !== 0 && Math.abs(k - j) > 1) continue;
        const [x2, y2] = nodePos(l + 1, j);
        g.line([x1, y1, x2, y2], P.blue, 1.4, netAlpha * 0.36, false, false);
      }
    }
  }

  // Layer nodes
  for (let l = 0; l < layerXs.length; l++) {
    for (let k = 0; k < layerCounts[l]; k++) {
      const [nx, ny] = nodePos(l, k);
      const col = l === 0 ? P.lightCyan : l === layerXs.length - 1 ? P.cyan : P.blue;
      drawGlowDot(g, nx, ny, 8.5, col, {a: netAlpha, glow: 8, main: true});
    }
  }

  // Minimal dashed contour bracket around shared weights theta (not a glass box!)
  g.rect([636, 206, 578, 330], P.cyan, 1.8, netAlpha * 0.55, true, true);
  g.tex(`\\theta`, 925, 184, 30, 'formula', {color: P.cyan, a: netAlpha, write: 1});
  safeText(g, 'Shared Weights', 925, 562, 22, 'anchor', {
    color: P.lightCyan,
    a: netAlpha * 0.9,
  });

  // Right Output: Denoised mean vector mu_theta(x_t, t) in R^d
  const outX = 1525;
  const outY = 372;
  const outA = intro * mix(0.25, 1.0, outW);
  for (let k = 0; k < layerCounts[3]; k++) {
    const [nx, ny] = nodePos(3, k);
    g.bezier([nx + 12, ny], [1310, ny], [1360, outY], [outX - 96, outY], P.cyan, {
      st: 2.4,
      a: outA * 0.78,
      t: mix(0.25, 1, outW),
      arrow: k === 1,
      glow: 8,
    });
  }

  // Clean denoised grid + vector formula
  const dGridX = outX - 64;
  const dGridY = outY - 72;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const dr = (r - 2.5) / 2.6;
      const dc = (c - 2.5) / 2.6;
      const ring = Math.exp(-Math.pow(Math.hypot(dr, dc) - 0.58, 2) / 0.12);
      const col = ring > 0.55 ? P.green : P.cyan;
      g.data([dGridX + c * cell, dGridY + r * cell, cell - 4, cell - 4], col, outA * mix(0.18, 0.95, ring));
    }
  }
  if (outW > 0.005) {
    g.tex(`\\mu_\\theta(x_t, t) \\in \\mathbb{R}^d`, outX + 10, outY + 114, 31, 'formula', {
      color: P.cyan,
      a: clamp(outW * 2),
      write: outW,
    });
  }

  // --- LOWER STAGE (y = 630..845): Isotropic Variance Dial sigma_t^2 I ---
  const dialX = 560;
  const dialY = 735;
  const dialAlpha = intro * mix(0.28, 1.0, varA);
  g.line([180, 616, 1740, 616], P.axis, 1.4, dialAlpha * 0.5);

  // Concentric isotropic dial rings
  drawFilledCircle(g, dialX, dialY, 76, {
    fill: P.gold,
    line: P.gold,
    st: 2.6,
    a: dialAlpha * 0.85,
    fillAlpha: 0.10,
    glow: 10,
    main: true,
  });
  drawRing(g, dialX, dialY, 46, P.gold, {st: 1.6, a: dialAlpha * 0.6});
  // Locked gold indicator hand at -42 deg
  const handAng = -0.72;
  g.line(
    [dialX, dialY, dialX + Math.cos(handAng) * 62, dialY + Math.sin(handAng) * 62],
    P.gold,
    3.6,
    dialAlpha,
    true,
    true,
    false,
    10,
  );
  drawGlowDot(g, dialX, dialY, 7, P.gold, {a: dialAlpha, glow: 8});

  // Gold lock pin badge right on the dial rim
  if (pinA > 0.01) {
    const px = dialX + Math.cos(handAng) * 76;
    const py = dialY + Math.sin(handAng) * 76;
    drawGlowDot(g, px, py, 8, P.gold, {a: pinA, glow: 14});
  }

  // Variance formula & status text
  if (varW > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\sigma_t^2 I}`, 780, 712, 38, 'formula', {
      color: P.gold,
      a: clamp(varW * 2),
      write: varW,
    });
  }
  safeText(g, 'Fixed Analytical Schedule', 980, 712, 26, 'anchor', {
    color: P.gold,
    a: pinA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Derived from ELBO', 980, 756, 22, 'gloss', {
    color: P.gloss,
    a: onAt(b, 1660, 50) * 0.88,
    align: 'left',
  });

  // Subtle Nichol & Dhariwal (2021) footnote on lower-right
  if (nicholA > 0.01) {
    safeText(g, 'Learnable: Nichol & Dhariwal (2021)', 1740, 818, 21, 'source', {
      color: P.gloss,
      a: nicholA * 0.84,
      align: 'right',
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s24: Isotropic Local Fit vs. Long Horizon (T = 1000 -> 4-step Distill)
// frames=2499, stableFrames=[1156, 2124]
// ---------------------------------------------------------------------------

const drawS24: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // diagonal@270, VAE@618, decisive@930, stretching@1248, tiny@1386,
  // local@1656, isotropic@1764, four@2198, distill@2412
  const leftEqW = onAt(b, 360, 48); // completes 408 (< 1156)
  const mismatchA = onAt(b, 620, 60);
  const zoomT = onAt(b, 1248, 84);
  const rightEqW = onAt(b, 1650, 54); // completes 1704 (< 2124)
  const horizonT = onAt(b, 1380, 96);
  const distillT = onAt(b, 2140, 84); // starts after 2124

  // --- LEFT PANEL: Single Large Step (Banana posterior vs. big isotropic circle) ---
  const lBox: [number, number, number, number] = [120, 148, 700, 520];
  g.rect(lBox, P.axis, 1.8, intro * 0.65, true);
  safeText(g, 'Single Large Step', 470, 114, 26, 'anchor', {
    color: P.coral,
    a: intro,
    weight: 700,
  });

  // Curved multimodal banana posterior contour inside left panel
  const lCx = 470;
  const lCy = 415;
  const bananaOuter: Point[] = [];
  const bananaInner: Point[] = [];
  for (let i = 0; i <= 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    const u = Math.cos(th);
    const v = Math.sin(th);
    // Banana bend: y bends quadratically with x
    const bx = u * 215;
    const by = v * 68 + 0.0031 * bx * bx - 54;
    bananaOuter.push([lCx + bx, lCy + by]);
    const bx2 = u * 135;
    const by2 = v * 36 + 0.0031 * bx2 * bx2 - 54;
    bananaInner.push([lCx + bx2, lCy + by2]);
  }
  g.poly(bananaOuter, {fill: P.green, line: P.green, st: 2.6, a: intro * 0.9, fillAlpha: 0.22, glow: 6, main: true});
  g.poly(bananaInner, {fill: P.green, line: P.lightCyan, st: 1.6, a: intro * 0.85, fillAlpha: 0.28, main: false});

  // Big isotropic circular Gaussian trying (poorly) to cover the curved banana
  drawFilledCircle(g, lCx, lCy - 4, 178, {
    fill: P.coral,
    line: P.coral,
    st: 2.8,
    a: intro * mix(0.5, 0.92, mismatchA),
    fillAlpha: 0.14,
    glow: 8,
    main: true,
  });
  drawDashedRing(g, lCx, lCy - 4, 178, P.coral, {st: 2.6, a: intro * 0.9});

  // Highlight mismatch lobes at top-center and bottom corners
  if (mismatchA > 0.01) {
    safeText(g, 'Large Mismatch', lCx, 272, 23, 'anchor', {
      color: P.coral,
      a: mismatchA * 0.92,
      weight: 700,
    });
  }
  if (leftEqW > 0.005) {
    g.tex(`\\mathcal{N}(\\mu,\\; \\textcolor{${P.coral}}{\\sigma^2 I})`, lCx, 624, 30, 'formula', {
      color: P.white,
      a: clamp(leftEqW * 2),
      write: leftEqW,
    });
  }

  // Tiny patch box on the banana arm that zooms into the right panel
  const patchX = lCx + 126;
  const patchY = lCy - 18;
  const patchS = 44;
  if (zoomT > 0.01) {
    g.rect([patchX - patchS / 2, patchY - patchS / 2, patchS, patchS], P.gold, 2.4, zoomT, false, false, 8);
    // Zoom connecting rays from left patch to right panel
    g.line([patchX + patchS / 2, patchY - patchS / 2, 1080, 148], P.gold, 1.8, zoomT * 0.65, false, false, true);
    g.line([patchX + patchS / 2, patchY + patchS / 2, 1080, 668], P.gold, 1.8, zoomT * 0.65, false, false, true);
  }

  // --- RIGHT PANEL: Local Zoom under Many Tiny Steps (T = 1000) ---
  const rBox: [number, number, number, number] = [1080, 148, 720, 520];
  const rA = intro * mix(0.22, 1.0, zoomT);
  g.rect(rBox, P.cyan, 2.0, rA * 0.78, true, false, zoomT > 0.5 ? 6 : 0);
  safeText(g, 'Many Tiny Steps', 1440, 114, 26, 'anchor', {
    color: P.cyan,
    a: rA,
    weight: 700,
  });

  // Locally flattened smooth contour ribbon inside right zoomed panel
  const rCx = 1440;
  const rCy = 405;
  const flatPts: Point[] = [];
  const flatUpper: Point[] = [];
  const flatLower: Point[] = [];
  // Curvature smoothly flattens as horizonT increases
  const curv = mix(0.0014, 0.00018, horizonT);
  for (let i = 0; i <= 32; i++) {
    const dx = mix(-275, 275, i / 32);
    const dyCenter = dx * 0.24 + curv * dx * dx;
    flatUpper.push([rCx + dx, rCy + dyCenter - 102]);
    flatLower.push([rCx + dx, rCy + dyCenter + 102]);
    flatPts.push([rCx + dx, rCy + dyCenter]);
  }
  const bandPoly: Point[] = [...flatUpper, ...flatLower.slice().reverse()];
  g.poly(bandPoly, {fill: P.green, line: P.green, st: 1.8, a: rA * 0.78, fillAlpha: 0.16, main: true});
  g.path(flatPts, P.lightCyan, 2.0, rA * 0.6, false, true);

  // Tightly fitting small isotropic cyan Gaussian inside local patch!
  drawFilledCircle(g, rCx, rCy, 114, {
    fill: P.cyan,
    line: P.cyan,
    st: 3.2,
    a: rA,
    fillAlpha: 0.22,
    glow: 14,
    main: true,
  });
  drawRing(g, rCx, rCy, 66, P.gold, {st: 2.0, a: rA * 0.85, glow: 8});
  drawGlowDot(g, rCx, rCy, 7, P.white, {a: rA, glow: 8});

  if (rightEqW > 0.005) {
    g.tex(`q(x_{t-1} \\mid x_t) \\approx \\mathcal{N}\\!\\left(\\mu_t,\\; \\textcolor{${P.cyan}}{\\sigma_t^2 I}\\right)`, rCx, 624, 29, 'formula', {
      color: P.white,
      a: clamp(rightEqW * 2),
      write: rightEqW,
    });
  }

  // --- BOTTOM HORIZON RIBBON (y = 740..845): 1000-step Training -> 4-step Distillation ---
  const ribY = 786;
  const ribX0 = 180;
  const ribX1 = 1740;
  const ribA = intro * mix(0.25, 1.0, horizonT);
  g.line([ribX0, ribY, ribX1, ribY], P.axis, 2.0, ribA * 0.7, false, true);

  // Fine many-step dots along the timeline
  const nTicks = 32;
  for (let i = 0; i <= nTicks; i++) {
    const u = i / nTicks;
    if (u > horizonT) break;
    const tx = mix(ribX0, ribX1, u);
    g.dot(tx, ribY, i % 8 === 0 ? 5.2 : 2.8, i % 8 === 0 ? P.cyan : P.lightCyan, ribA * 0.85, false, 0);
  }
  g.tex(`x_T`, ribX0 - 34, ribY, 26, 'formula', {color: P.gold, a: ribA, write: 1});
  g.tex(`x_0`, ribX1 + 34, ribY, 26, 'formula', {color: P.green, a: ribA, write: 1});
  safeText(g, '1000-Step Trajectory', 540, 834, 22, 'anchor', {
    color: P.lightCyan,
    a: ribA * 0.9,
  });

  // 4-step distilled arcs leaping over the 1000-step trajectory
  if (distillT > 0.01) {
    for (let s = 0; s < 4; s++) {
      const segT = clamp(distillT * 4 - s);
      if (segT <= 0) continue;
      const sx = mix(ribX0, ribX1, s / 4);
      const ex = mix(ribX0, ribX1, (s + 1) / 4);
      const mx = (sx + ex) * 0.5;
      g.bezier([sx, ribY - 6], [mx - 60, ribY - 66], [mx + 60, ribY - 66], [ex, ribY - 6], P.gold, {
        st: 3.4,
        a: distillT,
        t: ease(segT),
        arrow: true,
        glow: 10,
      });
    }
    safeText(g, '4-Step Distillation', 1380, 834, 22, 'anchor', {
      color: P.gold,
      a: distillT,
      weight: 700,
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s25: QUESTION #2 — Why Does Reverse Still Inject Noise?
// kind=question, frames=2172, holdFrames=180, stableFrames=[1030, 1846]
// STRICT CLEARANCE: (880..1040, 770..885) spotless for 3.0s #FFD43B countdown arc!
// ---------------------------------------------------------------------------

const drawS25: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // forward@360, beta@582, reverse@744, mean@1068, inject@1158, variance@1302,
  // Wait@1500, why@1770, stochastic@1914, deterministic@2064
  const fwdA = onAt(b, 320, 54);
  const fwdEqW = onAt(b, 440, 54); // completes 494 (< 1030)
  const revA = onAt(b, 710, 58);
  const meanShift = onAt(b, 980, 68);
  const haloA = onAt(b, 1158, 64);
  const heroEqW = onAt(b, 1200, 54); // completes 1254 (< 1846)
  const contrastA = onAt(b, 1770, 64);

  // --- UPPER TRACK (y = 200): Forward Corruption (Add Noise) ---
  const upY = 200;
  const leftX = 270;
  const rightX = 1180;
  const rNode = 50;

  const uA = intro * mix(0.42, 1.0, fwdA);
  // Clean state x_{t-1} on left
  drawFilledCircle(g, leftX, upY, rNode, {
    fill: P.green,
    line: P.green,
    st: 2.6,
    a: uA,
    fillAlpha: 0.14,
    glow: 8,
    main: true,
  });
  drawStateGlyph(g, leftX, upY, rNode - 8, 0.12, P.green, uA, 2501);
  g.tex(`x_{t-1}`, leftX, upY + rNode + 34, 30, 'formula', {color: P.green, a: uA, write: 1});

  // Forward arrow rightward
  g.line([leftX + rNode + 24, upY, rightX - rNode - 28, upY], P.coral, 3.6, uA, true, true, false, 10);
  safeText(g, 'Add Noise', (leftX + rightX) * 0.5, upY - 34, 24, 'anchor', {
    color: P.coral,
    a: uA,
    weight: 700,
  });

  // Noisy state x_t on right with radial coral jitter arrows
  drawFilledCircle(g, rightX, upY, rNode, {
    fill: P.coral,
    line: P.coral,
    st: 2.6,
    a: uA,
    fillAlpha: 0.14,
    glow: 10,
    main: true,
  });
  drawStateGlyph(g, rightX, upY, rNode - 8, 0.82, P.coral, uA, 2502);
  g.tex(`x_t`, rightX, upY + rNode + 54, 30, 'formula', {color: P.coral, a: uA, write: 1});

  // 8 radial coral jitter arrows radiating outward around x_t (rotated 22.5 deg to clear x_t label & shaft)
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r0 = rNode + 8;
    const r1 = rNode + 30 * clamp(fwdA);
    if (r1 > r0 + 4) {
      g.line(
        [rightX + Math.cos(ang) * r0, upY + Math.sin(ang) * r0, rightX + Math.cos(ang) * r1, upY + Math.sin(ang) * r1],
        P.coral,
        2.2,
        uA * 0.85,
        true,
      );
    }
  }

  // Forward equation on the right margin (x = 1555, y = 200)
  if (fwdEqW > 0.005) {
    g.tex(`x_t = \\sqrt{\\alpha_t}\\,x_{t-1} + \\textcolor{${P.coral}}{\\sqrt{\\beta_t}\\,\\epsilon_t}`, 1555, upY, 29, 'formula', {
      color: P.white,
      a: clamp(fwdEqW * 2),
      write: fwdEqW,
    });
  }

  // Subtle horizontal divider between forward and reverse tracks
  g.line([180, 344, 1740, 344], P.axis, 1.4, intro * 0.48, false, true);

  // --- LOWER TRACK (y = 478): Reverse Step (Still Adds Noise!) ---
  const loY = 478;
  const rA = intro * mix(0.28, 1.0, revA);

  // Noisy input x_t on right
  drawFilledCircle(g, rightX, loY, rNode, {
    fill: P.lightCyan,
    line: P.lightCyan,
    st: 2.6,
    a: rA,
    fillAlpha: 0.14,
    glow: 8,
    main: true,
  });
  drawStateGlyph(g, rightX, loY, rNode - 8, 0.82, P.lightCyan, rA, 2503);
  g.tex(`x_t`, rightX, loY + rNode + 34, 30, 'formula', {color: P.lightCyan, a: rA, write: 1});

  // Reverse mean arrow leftward to mu_theta(x_t, t)
  const arrStart = rightX - rNode - 24;
  const arrEnd = leftX + rNode * 0.72 + 12;
  const arrCur = mix(arrStart, arrEnd, mix(0.35, 1.0, meanShift));
  g.line([arrStart, loY, arrCur, loY], P.cyan, 3.8, rA, true, true, false, 12);
  g.tex(`\\mu_\\theta(x_t, t)`, (leftX + rightX) * 0.5, loY - 36, 28, 'formula', {
    color: P.cyan,
    a: rA * mix(0.5, 1, meanShift),
    write: 1,
  });

  // Denoised mean node on left
  drawFilledCircle(g, leftX, loY, rNode * 0.72, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.6,
    a: rA * mix(0.45, 1, meanShift),
    fillAlpha: 0.18,
    glow: 10,
    main: true,
  });
  drawGlowDot(g, leftX, loY, 8, P.white, {a: rA * mix(0.45, 1, meanShift), glow: 8});

  // Blooming golden variance halo + radial noise arrows STILL added around mu_theta!
  if (haloA > 0.01) {
    drawFilledCircle(g, leftX, loY, 88 * haloA, {
      fill: P.gold,
      line: P.gold,
      st: 3.0,
      a: haloA * 0.88,
      fillAlpha: 0.16,
      glow: 18,
      main: true,
    });
    drawDashedRing(g, leftX, loY, 62 * haloA, P.gold, {st: 2.0, a: haloA * 0.85});
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const r0 = 38;
      const r1 = 38 + 46 * haloA;
      g.line(
        [leftX + Math.cos(ang) * r0, loY + Math.sin(ang) * r0, leftX + Math.cos(ang) * r1, loY + Math.sin(ang) * r1],
        P.gold,
        2.4,
        haloA * 0.92,
        true,
      );
    }
    safeText(g, 'Still Adds Noise', leftX, loY - 114, 24, 'anchor', {
      color: P.gold,
      a: haloA,
      weight: 700,
    });
  }

  // Right-side visual contrast on lower track: Stochastic Gaussian vs. Deterministic Point
  if (contrastA > 0.01) {
    const cx = 1555;
    const cy = loY;
    // Left sub-icon: single deterministic dot (dimmed)
    drawGlowDot(g, cx - 105, cy, 7, P.gloss, {a: contrastA * 0.65, glow: 4});
    safeText(g, 'Deterministic', cx - 105, cy + 54, 21, 'gloss', {
      color: P.gloss,
      a: contrastA * 0.72,
    });
    safeText(g, 'vs.', cx, cy, 24, 'gloss', {
      color: P.axis,
      a: contrastA * 0.85,
    });
    // Right sub-icon: glowing Gaussian cloud
    drawFilledCircle(g, cx + 110, cy, 38, {
      fill: P.gold,
      line: P.gold,
      st: 2.4,
      a: contrastA * 0.92,
      fillAlpha: 0.20,
      glow: 14,
    });
    drawGlowDot(g, cx + 110, cy, 6, P.white, {a: contrastA, glow: 6});
    safeText(g, 'Stochastic', cx + 110, cy + 54, 21, 'anchor', {
      color: P.gold,
      a: contrastA,
      weight: 700,
    });
  }

  // --- CENTERED HERO EQUATION (y = 668, safely above y = 770..885 countdown zone!) ---
  if (heroEqW > 0.005) {
    g.tex(`x_{t-1} = \\textcolor{${P.cyan}}{\\mu_\\theta(x_t, t)} + \\textcolor{${P.gold}}{\\sigma_t\\,\\xi}, \\quad \\xi \\sim \\mathcal{N}(0, I)`, 960, 668, 42, 'formula', {
      color: P.white,
      a: clamp(heroEqW * 2),
      write: heroEqW,
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s26: 3D Brownian Trajectory Fan & Predecessor Distribution
// frames=2573, stableFrames=[1192, 2187]
// ---------------------------------------------------------------------------

const drawS26: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // Brownian@90, fanning@492, freeze@684, x@774, earlier@978, paths@1152,
  // uncertain@1746, distribution@2298, positive@2358
  const growT = onAt(b, 80, 260);
  const pinA = onAt(b, 684, 54);
  const prevSliceA = onAt(b, 940, 56);
  const bundleA = onAt(b, 1080, 68);
  const bellA = onAt(b, 1746, 84);
  const eqW = onAt(b, 1920, 54); // completes 1974 (< 2187)

  // Locked 3D perspective camera (zero jitter, gentle oblique 3D depth)
  const cam = makeCam3D({
    yaw: -0.22,
    pitch: 0.24,
    dist: 6.4,
    cx: 950,
    cy: 495,
    scale: 1320,
    target: [0.05, 0, 0],
  });

  // Map (t in [0,1], x in [-2.1,2.1], density z in [0,1.2]) to 3D world coords
  const to3D = (t: number, xVal: number, zVal = 0): Vec3 => [
    mix(-2.35, 2.35, t),
    zVal,
    xVal * 0.62,
  ];

  // Floor & vertical back reference grid (subtle dark-velvet 3D stage)
  drawGrid3D(g, cam, {
    xRange: [-2.35, 2.35],
    yRange: [-0.35, 0.95],
    z: -1.35,
    stepX: 0.94,
    stepY: 0.65,
    color: P.blue,
    borderColor: P.axis,
    a: intro * 0.22,
    borderAlpha: intro * 0.48,
    main: true,
  });

  // Main time axis t and state axis x at t = 0
  const pO = cam.project(to3D(0, 0, 0));
  const pT = cam.project(to3D(1.03, 0, 0));
  const pXTop = cam.project(to3D(0, 2.15, 0));
  const pXBot = cam.project(to3D(0, -2.15, 0));
  if (pO.visible && pT.visible) {
    g.line([pO.x, pO.y, pT.x, pT.y], P.gloss, 2.2, intro * 0.72, true, true);
    g.tex(`t`, pT.x + 24, pT.y, 28, 'formula', {color: P.gloss, a: intro * 0.9, write: 1});
  }
  if (pXTop.visible && pXBot.visible) {
    g.line([pXBot.x, pXBot.y, pXTop.x, pXTop.y], P.gloss, 2.2, intro * 0.72, true, true);
    g.tex(`x`, pXTop.x, pXTop.y - 26, 28, 'formula', {color: P.gloss, a: intro * 0.9, write: 1});
  }

  const {steps, tPinIdx, tPrevIdx, xPin, bgPaths, hitPaths} = BROWNIAN_S26;
  const maxStepFloat = growT * steps;
  const maxIdx = Math.floor(maxStepFloat);
  const frac = maxStepFloat - maxIdx;

  // Helper to project a path smoothly up to maxStepFloat (pure floating endpoint!)
  const slicePath = (xs: number[], depthY: number): Vec3[] => {
    const out: Vec3[] = [];
    for (let k = 0; k <= maxIdx && k < xs.length; k++) {
      out.push(to3D(k / steps, xs[k], depthY));
    }
    if (maxIdx < steps && frac > 0.01) {
      const xInterp = mix(xs[maxIdx], xs[maxIdx + 1], frac);
      out.push(to3D((maxIdx + frac) / steps, xInterp, depthY));
    }
    return out;
  };

  // 1) Background unconstrained Brownian trajectories (dim cleanly once sub-bundle focuses)
  const bgAlpha = intro * mix(0.42, 0.11, bundleA);
  for (let p = 0; p < bgPaths.length; p++) {
    const depthY = mix(-0.28, 0.28, p / (bgPaths.length - 1));
    const pts = slicePath(bgPaths[p], depthY);
    if (pts.length >= 2) {
      drawCurve3D(g, cam, pts, P.blue, {st: 1.5, a: bgAlpha, main: false});
    }
  }

  // 2) Vertical slice plane at t - 1 (cyan) & t (gold)
  const tPin = tPinIdx / steps;
  const tPrev = tPrevIdx / steps;
  if (prevSliceA > 0.01) {
    const a1 = cam.project(to3D(tPrev, -2.05, 0));
    const a2 = cam.project(to3D(tPrev, 2.05, 0));
    if (a1.visible && a2.visible) {
      g.line([a1.x, a1.y, a2.x, a2.y], P.cyan, 2.4, prevSliceA * 0.85, false, true, true, 6);
      g.tex(`t - 1`, a1.x, Math.min(826, a1.y + 30), 27, 'formula', {
        color: P.cyan,
        a: prevSliceA,
        write: 1,
      });
    }
  }
  if (pinA > 0.01) {
    const b1 = cam.project(to3D(tPin, -2.05, 0));
    const b2 = cam.project(to3D(tPin, 2.05, 0));
    if (b1.visible && b2.visible) {
      g.line([b1.x, b1.y, b2.x, b2.y], P.gold, 2.2, pinA * 0.72, false, true, true);
      g.tex(`t`, b1.x, Math.min(826, b1.y + 30), 27, 'formula', {
        color: P.gold,
        a: pinA,
        write: 1,
      });
    }
  }

  // 3) 12 converging paths passing through pinned (t, x_t)
  for (let p = 0; p < hitPaths.length; p++) {
    const depthY = mix(-0.14, 0.14, p / (hitPaths.length - 1));
    const pts = slicePath(hitPaths[p], depthY);
    if (pts.length >= 2) {
      const col = p % 2 === 0 ? P.cyan : P.lightCyan;
      drawCurve3D(g, cam, pts, col, {
        st: mix(1.7, 2.8, bundleA),
        a: intro * mix(0.45, 0.92, bundleA),
        glow: bundleA > 0.3 ? 6 : 0,
        main: true,
      });
    }
    // Luminous predecessor crossing dot on slice t - 1
    if (bundleA > 0.05 && maxIdx >= tPrevIdx) {
      const prPrev = cam.project(to3D(tPrev, hitPaths[p][tPrevIdx], depthY));
      if (prPrev.visible) {
        drawGlowDot(g, prPrev.x, prPrev.y, 5.2, P.gold, {a: bundleA * 0.95, glow: 8});
      }
    }
  }

  // 4) Glowing 3D-extruded Gaussian density bell rising over t - 1 predecessor crossings!
  if (bellA > 0.01) {
    const muPrev = xPin * 0.84;
    const sigPrev = 0.42;
    const bellPts: Point[] = [];
    const basePts: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const xv = mix(-1.45, 2.05, i / 48);
      const dens = gaussianPdf(xv, muPrev, sigPrev) * 0.95 * bellA;
      const pTop = cam.project(to3D(tPrev, xv, dens));
      const pBase = cam.project(to3D(tPrev, xv, 0));
      if (pTop.visible && pBase.visible) {
        bellPts.push([pTop.x, pTop.y]);
        basePts.push([pBase.x, pBase.y]);
      }
    }
    if (bellPts.length >= 3) {
      g.poly([...bellPts, ...basePts.slice().reverse()], {
        fill: P.gold,
        line: P.gold,
        st: 3.4,
        a: bellA * 0.92,
        fillAlpha: 0.24,
        glow: 14,
        main: true,
      });
    }
    const peakProj = cam.project(to3D(tPrev, muPrev, gaussianPdf(muPrev, muPrev, sigPrev) * 0.95));
    const sliceTop = cam.project(to3D(tPrev, 2.05, 0));
    if (peakProj.visible && sliceTop.visible) {
      g.tex(`q(x_{t-1} \\mid x_t)`, sliceTop.x - 16, Math.max(196, sliceTop.y - 26), 30, 'formula', {
        color: P.gold,
        a: bellA,
        write: 1,
      });
    }
  }

  // 5) Pinned noisy state cursor x_t on the right
  if (pinA > 0.01) {
    const prPin = cam.project(to3D(tPin, xPin, 0));
    const pinTop = cam.project(to3D(tPin, 2.05, 0));
    if (prPin.visible && pinTop.visible) {
      drawRing(g, prPin.x, prPin.y, 18, P.gold, {st: 3.0, a: pinA, glow: 14});
      drawGlowDot(g, prPin.x, prPin.y, 9, P.gold, {a: pinA, glow: 14, main: true});
      g.tex(`x_t`, pinTop.x + 8, Math.max(196, pinTop.y - 26), 32, 'formula', {
        color: P.gold,
        a: pinA,
        align: 'center',
        write: 1,
      });
    }
  }

  // Top summary mathematical statement (y = 104)
  if (eqW > 0.005) {
    g.tex(`q(\\textcolor{${P.cyan}}{x_{t-1}} \\mid \\textcolor{${P.gold}}{x_t}) \\;\\approx\\; \\mathcal{N}\\!\\left(\\mu,\\; \\textcolor{${P.gold}}{\\sigma^2}\\right), \\quad \\sigma^2 > 0`, 960, 104, 38, 'formula', {
      color: P.white,
      a: clamp(eqW * 2),
      write: eqW,
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s27: Continuous-Time Limit & Forward SDE (Eq. 14.30)
// frames=2590, stableFrames=[1186, 2202]
// ---------------------------------------------------------------------------

const drawS27: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // discrete@786, continuous@858, stochastic@1146, d@1242, W@1638,
  // Here@2004, f@2016, g@2274, beta@2514
  const refineT = onAt(b, 780, 220); // smooth 0 -> 1 fractal subdivision
  const sdeW = onAt(b, 1240, 60); // starts after 1186, completes 1300 (< 2202)
  const driftGlow = onAt(b, 1350, 60);
  const diffGlow = onAt(b, 1554, 60);
  const corr1W = onAt(b, 2016, 52); // completes 2068 (< 2202)
  const corr2W = onAt(b, 2274, 52); // starts after 2202, completes 2326 (< 2590)

  // Top hero Forward SDE Eq. 14.30 (y = 114)
  if (sdeW > 0.005) {
    g.tex(`dX_t = \\textcolor{${P.cyan}}{f(X_t, t)\\,dt} + \\textcolor{${P.gold}}{g(t)\\,dW_t}`, 960, 114, 44, 'formula', {
      color: P.white,
      a: clamp(sdeW * 2),
      write: sdeW,
    });
    safeText(g, 'Eq. 14.30', 1740, 114, 22, 'source', {
      color: P.gloss,
      a: sdeW * 0.85,
      align: 'right',
    });
  }

  // Main 2D Continuous-Time Coordinate Stage (x = 180..1740, y = 225..665)
  const ax = createAxes2D({
    x0: 190,
    y0: 660,
    x1: 1730,
    y1: 220,
    xRange: [0, 1],
    yRange: [-1.4, 1.8],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.88,
    xTicks: [0, 0.25, 0.5, 0.75, 1],
    xFmt: (v) => (v === 0 ? '0' : v === 1 ? 'T' : `${v}T`),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`X_t`, 144, 232, 30, 'formula', {color: P.gloss, a: intro * 0.9, write: 1});

  // Subdividing step ticks along horizontal axis (Delta t -> dt)
  const subTickCount = 32;
  for (let i = 1; i < subTickCount; i++) {
    const isCoarse = i % 4 === 0;
    const tickA = isCoarse ? intro * 0.8 : intro * refineT * 0.65;
    if (tickA > 0.01) {
      const sx = ax.px(i / subTickCount);
      const len = isCoarse ? 10 : 6;
      g.line([sx, ax.y0 - len, sx, ax.y0 + len], P.cyan, 1.5, tickA);
    }
  }

  // Smooth deterministic drift backbone (cyan curve)
  const {N, baseLine, octaves} = WIENER_S27;
  const driftPts: Point[] = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64;
    const idx = Math.round(u * N);
    driftPts.push([ax.px(u), ax.py(baseLine[idx])]);
  }
  g.path(driftPts, P.cyan, 2.4, intro * mix(0.28, 0.72, driftGlow), false, true, driftGlow * 8);

  // Smooth multi-octave Wiener trajectory refinement (N = 8 -> 256, zero jumps!)
  const pathPts: Point[] = [];
  const octWeights = octaves.map((_, o) => ease(clamp(refineT * 5 - o)));
  for (let i = 0; i <= N; i++) {
    let val = baseLine[i];
    for (let o = 0; o < octaves.length; o++) {
      val += octaves[o][i] * octWeights[o];
    }
    pathPts.push([ax.px(i / N), ax.py(val)]);
  }
  g.path(pathPts, P.gold, mix(3.4, 2.6, refineT), intro * 0.96, true, false, mix(6, 12, diffGlow));

  // Coarse discrete Markov dots fade smoothly as Delta t -> dt
  const coarseDotA = intro * (1 - refineT * 0.85);
  if (coarseDotA > 0.01) {
    for (let k = 0; k <= 8; k++) {
      const idx = k * 32;
      drawGlowDot(g, ax.px(k / 8), ax.py(baseLine[idx]), 7, P.cyan, {a: coarseDotA, glow: 8});
    }
  }

  // Local tangent drift vector & Wiener jitter halo at t = 0.56
  if (driftGlow > 0.01) {
    const i0 = Math.round(0.56 * N);
    const i1 = Math.round(0.68 * N);
    const p0 = pathPts[i0];
    const p1 = [ax.px(0.68), ax.py(baseLine[i1])] as Point;
    drawGlowDot(g, p0[0], p0[1], 7.5, P.white, {a: driftGlow, glow: 10});
    g.line([p0[0], p0[1], p1[0], p1[1]], P.cyan, 3.6, driftGlow, true, false, false, 12);
    g.tex(`f(X_t, t)\\,dt`, p1[0] - 12, p1[1] + 54, 26, 'formula', {
      color: P.cyan,
      a: driftGlow,
      align: 'center',
      write: 1,
    });
  }
  if (diffGlow > 0.01) {
    const i0 = Math.round(0.56 * N);
    const p0 = pathPts[i0];
    drawDashedRing(g, p0[0], p0[1], 44, P.gold, {st: 2.2, a: diffGlow * 0.85, glow: 8});
    g.tex(`g(t)\\,dW_t`, p0[0] - 24, p0[1] - 66, 26, 'formula', {
      color: P.gold,
      a: diffGlow,
      align: 'right',
      write: 1,
    });
  }

  // Limit indicator badge on top-right of plot
  const [dtOut, dtIn] = phaseSwap(onAt(b, 840, 68));
  if (dtOut > 0.01) {
    g.tex(`\\Delta t = 1`, 1620, 265, 28, 'formula', {color: P.lightCyan, a: intro * dtOut, write: 1});
  }
  if (dtIn > 0.01) {
    g.tex(`\\Delta t \\to dt`, 1620, 265, 29, 'formula', {color: P.gold, a: dtIn, write: 1});
  }

  // Bottom Discrete-to-Continuous Correspondence Strip (y = 755..835)
  if (corr1W > 0.005) {
    g.line([260, 728, 860, 728], P.cyan, 1.8, corr1W * 0.55);
    g.tex(`\\textcolor{${P.cyan}}{f(X_t, t)\\,dt} \\;\\longleftrightarrow\\; (\\sqrt{\\alpha_t} - 1)\\,x_{t-1}`, 560, 786, 30, 'formula', {
      color: P.white,
      a: clamp(corr1W * 2),
      write: corr1W,
    });
  }
  if (corr2W > 0.005) {
    g.line([1060, 728, 1660, 728], P.gold, 1.8, corr2W * 0.55);
    g.tex(`\\textcolor{${P.gold}}{g(t)^2\\,dt} \\;\\longleftrightarrow\\; \\beta_t`, 1360, 786, 30, 'formula', {
      color: P.white,
      a: clamp(corr2W * 2),
      write: corr2W,
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s28: ARCHIVAL 300gsm COTTON-PAPER PLATE #2 (Anderson 1982 · Thm 14.4.1)
// frames=2595, stableFrames=[1210, 2206]
// 100% PURE ENGLISH, ZERO CJK, PAPER_INK + g.paper + g.booktabsRule + g.watercolor
// ---------------------------------------------------------------------------

const drawS28: Draw = (g, b) => {
  const intro = b.intro(0.55);

  // Word-synced cues:
  // Section@204, 14.2@216, Theorem@300, Anderson@564, Define@672, time-reversed@714,
  // diffusion@1446, d@1482, score@1752, Brownian@2280
  const eq12W = onAt(b, 210, 54); // completes 264 (< 1210)
  const revTimeW = onAt(b, 714, 50); // completes 764 (< 1210)
  const arrowT = onAt(b, 980, 72);
  const sdeW = onAt(b, 1482, 72); // starts after 1210, completes 1554 (< 2206)
  const scoreWash = onAt(b, 1752, 54);
  const brownWash = onAt(b, 2260, 54);

  // Tactile 300gsm cotton sheet physical settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-8, 0, settle), [960, 466]);
  }

  // 300gsm Archival Cotton Rag Sheet (x = 148..1772, y = 92..838 << 890)
  g.paper([148, 92, 1624, 746], intro, 22928);

  // Delicate archival margin washes
  g.watercolor([154, 100, 48, 730], PAPER_INK.prussianWash, {
    a: intro * 0.16,
    t: ease(clamp(b.frame / 54)),
    style: 'wash',
    seed: 2811,
    pooling: 0.7,
  });
  g.watercolor([1718, 100, 48, 730], PAPER_INK.goldWash, {
    a: intro * 0.16,
    t: ease(clamp(b.frame / 54)),
    style: 'wash',
    seed: 2812,
    pooling: 0.7,
  });

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // --- Masthead & Double Booktabs Rule ---
  safeText(g, 'CS229 · §14.2 & §14.4 · Reverse Diffusion', 216, 130, 21, 'source', {
    color: sepia,
    a: intro * 0.92,
    align: 'left',
  });
  safeText(g, 'Theorem 14.4.1 · Anderson (1982)', 1704, 130, 21, 'source', {
    color: sepia,
    a: intro * 0.92,
    align: 'right',
  });
  g.booktabsRule(216, 1704, 158, ruleInk, {
    a: intro * 0.86,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 2801,
  });

  // --- ROW 1 (y = 228): Discrete Reverse Kernel Eq. (14.12) ---
  const row1Y = 228;
  const row1A = intro * clamp(eq12W * 2 + 0.15);
  g.watercolor([220, row1Y - 26, 7.5, 52], PAPER_INK.prussian, {
    a: 0.92,
    t: row1A,
    style: 'bar',
    seed: 2803,
    pooling: 0.9,
  });
  safeText(g, 'Reverse Kernel', 246, row1Y, 23, 'anchor', {
    color: PAPER_INK.prussian,
    a: row1A,
    align: 'left',
    weight: 700,
  });
  if (eq12W > 0.005) {
    g.tex(`p_\\theta(x_{t-1} \\mid x_t) = \\mathcal{N}\\!\\left(x_{t-1};\\; \\textcolor{${PAPER_INK.prussian}}{\\mu_\\theta(x_t, t)},\\; \\textcolor{${PAPER_INK.ochre}}{\\sigma_t^2 I}\\right)`, 1035, row1Y, 33, 'formula', {
      color: ink,
      a: clamp(eq12W * 2),
      write: eq12W,
      ink: 'fountain',
    });
  }
  safeText(g, '(14.12)', 1704, row1Y, 21, 'source', {
    color: sepia,
    a: row1A * 0.88,
    align: 'right',
  });
  g.booktabsRule(216, 1704, 294, ruleInk, {
    a: intro * 0.65,
    t: ease(clamp(b.frame / 54)),
    double: false,
    seed: 2804,
  });

  // --- ROW 2 (y = 368): Time-Reversal Clock Definition ---
  const row2Y = 368;
  const row2A = intro * onAt(b, 672, 48);
  g.watercolor([220, row2Y - 26, 7.5, 52], PAPER_INK.emerald, {
    a: 0.92,
    t: row2A,
    style: 'bar',
    seed: 2805,
    pooling: 0.9,
  });
  safeText(g, 'Time Reversal', 246, row2Y, 23, 'anchor', {
    color: PAPER_INK.emerald,
    a: row2A,
    align: 'left',
    weight: 700,
  });
  if (revTimeW > 0.005) {
    g.tex(`\\textcolor{${PAPER_INK.emerald}}{Y_\\tau} = X_{T - \\tau}, \\quad \\tau \\in [0, T]`, 755, row2Y, 34, 'formula', {
      color: ink,
      a: clamp(revTimeW * 2),
      write: revTimeW,
      ink: 'fountain',
    });
  }

  // Hand-drawn fountain-pen dual-clock diagram on the right of Row 2
  if (arrowT > 0.01) {
    const ax0 = 1130;
    const ax1 = 1580;
    g.inkLine([ax0, row2Y - 22, ax1, row2Y - 22], sepia, {
      st: 2.2,
      a: arrowT * 0.82,
      t: arrowT,
      arrow: true,
      seed: 2821,
    });
    g.tex(`t: 0 \\to T`, 1648, row2Y - 22, 22, 'formula', {
      color: sepia,
      a: arrowT * 0.9,
      write: 1,
      ink: 'fountain',
    });
    g.inkLine([ax1, row2Y + 22, ax0, row2Y + 22], PAPER_INK.emerald, {
      st: 2.6,
      a: arrowT * 0.95,
      t: arrowT,
      arrow: true,
      seed: 2822,
    });
    g.tex(`\\tau: 0 \\to T`, 1648, row2Y + 22, 22, 'formula', {
      color: PAPER_INK.emerald,
      a: arrowT * 0.95,
      write: 1,
      ink: 'fountain',
    });
  }
  g.booktabsRule(216, 1704, 442, ruleInk, {
    a: intro * 0.65,
    t: ease(clamp(b.frame / 60)),
    double: false,
    seed: 2806,
  });

  // --- ROW 3 (y = 510..735): Anderson's Reverse-Time SDE Eq. (14.32) ---
  const row3HeadY = 496;
  const row3EqY = 588;
  const row3A = onAt(b, 1340, 56);
  if (row3A > 0.01) {
    g.watercolor([220, row3HeadY - 20, 7.5, 42], PAPER_INK.vermilion, {
      a: 0.92,
      t: row3A,
      style: 'bar',
      seed: 2807,
      pooling: 0.9,
    });
    safeText(g, 'Anderson Reverse-Time SDE', 246, row3HeadY, 23, 'anchor', {
      color: PAPER_INK.vermilion,
      a: row3A,
      align: 'left',
      weight: 700,
    });
    safeText(g, '(14.32)', 1704, row3HeadY, 21, 'source', {
      color: sepia,
      a: row3A * 0.88,
      align: 'right',
    });
  }

  const {latex: sdeLatex} = {
    latex: `dY_\\tau = \\Bigl[\\,\\textcolor{${PAPER_INK.prussian}}{-f(Y_\\tau, T\\!-\\!\\tau)} + \\textcolor{${PAPER_INK.vermilion}}{g(T\\!-\\!\\tau)^2\\,\\nabla_x \\log p_{T-\\tau}(Y_\\tau)}\\,\\Bigr]\\,d\\tau + \\textcolor{${PAPER_INK.ochre}}{g(T\\!-\\!\\tau)\\,d\\bar{W}_\\tau}`,
  };
  const sdeSize = 31;
  const sdeMetrics = measureTex(sdeLatex, sdeSize);
  const sdeLeft = 960 - sdeMetrics.width * 0.5;

  // Luminous watercolor washes highlighting the Score & Brownian terms in sync with speech
  if (scoreWash > 0.01) {
    g.watercolor([sdeLeft + sdeMetrics.width * 0.36, row3EqY - 30, sdeMetrics.width * 0.38, 60], PAPER_INK.vermilionWash, {
      a: 0.44,
      t: scoreWash,
      style: 'wash',
      seed: 2831,
      pooling: 0.85,
    });
  }
  if (brownWash > 0.01) {
    g.watercolor([sdeLeft + sdeMetrics.width * 0.78, row3EqY - 28, sdeMetrics.width * 0.23, 56], PAPER_INK.goldWash, {
      a: 0.52,
      t: brownWash,
      style: 'wash',
      seed: 2832,
      pooling: 0.85,
    });
  }

  if (sdeW > 0.005) {
    g.tex(sdeLatex, 960, row3EqY, sdeSize, 'formula', {
      color: ink,
      a: clamp(sdeW * 2),
      write: sdeW,
      ink: 'fountain',
    });
  }

  // Three clean fountain-pen ink annotations underneath the three terms of Eq. (14.32)
  const annY = 708;
  const driftAnnA = onAt(b, 1590, 48);
  if (driftAnnA > 0.01) {
    const x1 = sdeLeft + sdeMetrics.width * 0.24;
    g.inkLine([x1, row3EqY + 38, x1, annY - 26], PAPER_INK.prussian, {
      st: 1.8,
      a: driftAnnA * 0.85,
      t: driftAnnA,
      seed: 2841,
    });
    safeText(g, 'Reversed Drift', x1, annY, 22, 'anchor', {
      color: PAPER_INK.prussian,
      a: driftAnnA,
      weight: 700,
    });
  }
  if (scoreWash > 0.01) {
    const x2 = sdeLeft + sdeMetrics.width * 0.55;
    g.inkLine([x2, row3EqY + 38, x2, annY - 26], PAPER_INK.vermilion, {
      st: 1.8,
      a: scoreWash * 0.9,
      t: scoreWash,
      seed: 2842,
    });
    safeText(g, 'Score Function', x2, annY, 22, 'anchor', {
      color: PAPER_INK.vermilion,
      a: scoreWash,
      weight: 700,
    });
  }
  if (brownWash > 0.01) {
    const x3 = sdeLeft + sdeMetrics.width * 0.89;
    g.inkLine([x3, row3EqY + 38, x3, annY - 26], PAPER_INK.ochre, {
      st: 1.8,
      a: brownWash * 0.9,
      t: brownWash,
      seed: 2843,
    });
    safeText(g, 'Gaussian Noise Survives', x3, annY, 22, 'anchor', {
      color: PAPER_INK.ochre,
      a: brownWash,
      weight: 700,
    });
  }

  // --- Archival Footer & Provenance Signature ---
  g.booktabsRule(216, 1704, 766, ruleInk, {
    a: intro * 0.84,
    t: ease(clamp(b.frame / 54)),
    double: true,
    seed: 2808,
  });
  safeText(g, 'Anderson 1982 · Ma & Ng, CS229 Notes, §14.2 & §14.4, pp. 183–189', 1704, 804, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
};

// ---------------------------------------------------------------------------
// SCENE s29: Score Drift Physical Intuition (nabla_x log p_t(x))
// frames=2518, stableFrames=[1162, 2140]
// ---------------------------------------------------------------------------

const drawS29: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // first@450, second@786, score@840, marginal@1104, high@1392,
  // higher@1674, bulk@1860, pulls@2052, center@2322, vanishes@2460
  const driftEqW = onAt(b, 450, 54); // completes 504 (< 1162)
  const scoreFieldA = onAt(b, 840, 66);
  const scoreLblW = onAt(b, 860, 48); // completes 908 (< 1162)
  const particleA = onAt(b, 1290, 54);
  const pathsA = onAt(b, 1560, 84);
  const pullA = onAt(b, 1990, 62);
  const centerEqW = onAt(b, 2310, 48); // starts after 2140, completes 2358 (< 2518)

  // Top compact drift reminder (y = 102)
  if (driftEqW > 0.005) {
    g.tex(`\\text{Reverse Drift} = \\textcolor{${P.cyan}}{-f} + \\textcolor{${P.gold}}{g^2\\,\\nabla_x \\log p_t(x)}`, 960, 102, 38, 'formula', {
      color: P.white,
      a: clamp(driftEqW * 2),
      write: driftEqW,
    });
  }

  // Coordinate mapping:
  // Left stage (x = 180..1240): incoming trajectory fan reaching vertical slice x = 1240
  // Right stage (x = 1240..1740): rotated vertical 1D marginal Gaussian density bell p_t(x)
  const sliceX = 1240;
  const yCenter = 505;
  const xMinVal = -2.6;
  const xMaxVal = 2.6;
  const toY = (xv: number) => mix(790, 220, (xv - xMinVal) / (xMaxVal - xMinVal));

  // Horizontal centerline x = 0 & vertical slice axis at time t
  g.line([180, yCenter, 1740, yCenter], P.axis, 1.4, intro * 0.55, false, true, true);
  g.line([sliceX, 200, sliceX, 810], P.gloss, 2.4, intro * 0.85, false, true);
  g.tex(`t`, sliceX, 840, 28, 'formula', {color: P.gloss, a: intro * 0.9, write: 1});
  g.tex(`x = 0`, 144, yCenter, 24, 'formula', {color: P.gloss, a: intro * 0.82, align: 'right', write: 1});

  // Rotated vertical marginal Gaussian density bell p_t(x) on the right
  const sigma = 0.95;
  const bellScaleX = 430;
  const bellOutline: Point[] = [];
  const bellBase: Point[] = [];
  for (let i = 0; i <= 64; i++) {
    const xv = mix(xMinVal, xMaxVal, i / 64);
    const pdf = gaussianPdf(xv, 0, sigma);
    const sy = toY(xv);
    bellOutline.push([sliceX + pdf * bellScaleX * 2.35, sy]);
    bellBase.push([sliceX, sy]);
  }
  g.poly([...bellOutline, ...bellBase.slice().reverse()], {
    fill: P.cyan,
    line: P.cyan,
    st: 3.2,
    a: intro * 0.92,
    fillAlpha: 0.20,
    glow: 10,
    main: true,
  });
  g.tex(`p_t(x)`, 1645, 310, 32, 'formula', {color: P.cyan, a: intro * 0.94, write: 1});

  // Glowing gold score-gradient vector field along the vertical slice (nabla_x log p_t(x) = -x / sigma^2)
  if (scoreFieldA > 0.01) {
    const levels = [-2.2, -1.65, -1.1, -0.55, 0.55, 1.1, 1.65, 2.2];
    const fieldX = sliceX + 26;
    for (const lv of levels) {
      const sy = toY(lv);
      const score = -lv / (sigma * sigma); // negative in upper tail -> points DOWN (+y in screen)
      const vecDy = -score * 24 * scoreFieldA; // screen y inverted
      g.line([fieldX, sy, fieldX, sy + vecDy], P.gold, 3.0, scoreFieldA * 0.9, true, false, false, 10);
    }
    if (scoreLblW > 0.005) {
      g.tex(`\\nabla_x \\log p_t(x)`, 1595, 730, 30, 'formula', {
        color: P.gold,
        a: clamp(scoreLblW * 2),
        write: scoreLblW,
      });
    }
  }

  // Left-side trajectory stage: high-altitude particle x_t in the upper tail
  const xHigh = 1.68;
  const yHigh = toY(xHigh);
  const prevX = 560;
  g.line([prevX, 200, prevX, 810], P.axis, 1.6, intro * 0.55, false, true, true);
  g.tex(`t - 1`, prevX, 840, 26, 'formula', {color: P.gloss, a: intro * 0.85, write: 1});

  // Predecessor density bars on left slice (illustrating dense bulk near 0 vs. sparse upper tail)
  for (let i = 0; i <= 24; i++) {
    const xv = mix(-2.2, 2.2, i / 24);
    const pdf = gaussianPdf(xv, 0, sigma);
    const sy = toY(xv);
    const barW = pdf * 280;
    g.line([prevX - barW, sy, prevX, sy], P.blue, 4.5, intro * 0.35);
  }
  safeText(g, 'Dense Bulk', 320, yCenter + 46, 23, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.45, 0.95, pathsA),
  });
  safeText(g, 'Sparse Tail', 320, toY(2.12), 23, 'anchor', {
    color: P.coral,
    a: intro * mix(0.45, 0.92, pathsA),
  });

  // Incoming trajectories to high-altitude x_t:
  // 2 faint sparse paths descending from EVEN HIGHER above (coral)
  // 9 thick luminous paths climbing from the DENSE BULK below (cyan/gold)
  if (pathsA > 0.01) {
    const aboveStarts = [2.08, 2.34];
    for (let i = 0; i < aboveStarts.length; i++) {
      const y0 = toY(aboveStarts[i]);
      g.bezier(
        [prevX, y0],
        [mix(prevX, sliceX, 0.42), mix(y0, yHigh, 0.25) - 18],
        [mix(prevX, sliceX, 0.72), mix(y0, yHigh, 0.78) - 10],
        [sliceX - 14, yHigh],
        P.coral,
        {st: 1.8, a: pathsA * 0.48, t: pathsA, dashed: true, main: false},
      );
      g.dot(prevX, y0, 4.0, P.coral, pathsA * 0.55);
    }

    const belowStarts = [0.22, 0.42, 0.58, 0.74, 0.88, 1.02, 1.15, 1.28, 1.42];
    for (let i = 0; i < belowStarts.length; i++) {
      const y0 = toY(belowStarts[i]);
      const bend = (i % 2 === 0 ? 1 : -1) * 16;
      const col = i < 4 ? P.cyan : P.lightCyan;
      g.bezier(
        [prevX, y0],
        [mix(prevX, sliceX, 0.38), mix(y0, yHigh, 0.32) + bend],
        [mix(prevX, sliceX, 0.70), mix(y0, yHigh, 0.74) - bend * 0.6],
        [sliceX - 14, yHigh],
        col,
        {st: 3.1, a: pathsA * 0.86, t: pathsA, glow: 8, main: true},
      );
      drawGlowDot(g, prevX, y0, 5.2, col, {a: pathsA * 0.9, glow: 6});
    }
  }

  // Highlighted high-altitude particle x_t + strong downward reverse-mean drift arrow
  if (particleA > 0.01) {
    drawRing(g, sliceX, yHigh, 16, P.gold, {st: 2.8, a: particleA, glow: 14});
    drawGlowDot(g, sliceX, yHigh, 8.5, P.gold, {a: particleA, glow: 14, main: true});
    g.tex(`x_t`, sliceX - 24, yHigh - 48, 30, 'formula', {
      color: P.gold,
      a: particleA,
      align: 'right',
      write: 1,
    });
  }
  if (pullA > 0.01) {
    const arrowLen = 136 * pullA;
    g.line([sliceX - 38, yHigh + 8, sliceX - 38, yHigh + 8 + arrowLen], P.gold, 5.0, pullA, true, true, false, 16);
    safeText(g, 'Pulled Inward', sliceX - 165, yHigh + 86, 23, 'anchor', {
      color: P.gold,
      a: pullA,
      weight: 700,
    });
  }

  // Symmetric center equilibrium dot where score drift naturally vanishes
  if (centerEqW > 0.005) {
    drawRing(g, sliceX, yCenter, 14, P.green, {st: 2.6, a: centerEqW, glow: 12});
    drawGlowDot(g, sliceX, yCenter, 6.5, P.green, {a: centerEqW, glow: 10});
    g.tex(`\\nabla_x \\log p_t(0) = 0`, 1590, yCenter, 28, 'formula', {
      color: P.green,
      a: clamp(centerEqW * 2),
      write: centerEqW,
    });
  }
};

// ---------------------------------------------------------------------------
// SCENE s30: Discrete Chains Locked & Golden Variational Bridge to Act 4
// frames=2402, stableFrames=[1108, 2042]
// ---------------------------------------------------------------------------

const drawS30: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Word-synced cues:
  // continuous-time@60, Anderson's@348, discrete@666, Gaussian@1224,
  // both@1728, forward@1890, q@1944, reverse@2070, p@2118, variational@2274
  const discT = onAt(b, 640, 110);
  const topEqW = onAt(b, 840, 54); // completes 894 (< 1108)
  const halvesA = onAt(b, 1720, 72);
  const bridgeA = onAt(b, 2170, 90);
  const elboW = onAt(b, 2240, 50); // starts after 2042, completes 2290 (< 2402)

  // Top justified reverse kernel formula (y = 104)
  if (topEqW > 0.005) {
    g.tex(`p_\\theta(x_{t-1} \\mid x_t) = \\mathcal{N}\\!\\left(x_{t-1};\\; \\textcolor{${P.cyan}}{\\mu_\\theta(x_t, t)},\\; \\textcolor{${P.gold}}{\\sigma_t^2 I}\\right)`, 960, 104, 38, 'formula', {
      color: P.white,
      a: clamp(topEqW * 2) * mix(1, 0.72, bridgeA),
      write: topEqW,
    });
  }

  // Opening continuous SDE curves smoothly morphing into discrete twin Markov chains
  const sdeFade = intro * (1 - discT * 0.82);
  if (sdeFade > 0.01) {
    const {N, baseLine, octaves} = WIENER_S27;
    for (let k = 0; k < 3; k++) {
      const pts: Point[] = [];
      const yShift = (k - 1) * 125;
      for (let i = 0; i <= 128; i++) {
        const idx = i * 2;
        const val = baseLine[idx] + octaves[0][idx] * (k === 1 ? 1 : -0.7) + octaves[1][idx] * 0.6;
        pts.push([mix(200, 1720, i / 128), 490 + yShift - val * 78]);
      }
      g.path(pts, k === 1 ? P.gold : P.cyan, 2.4, sdeFade * (k === 1 ? 0.85 : 0.45), true, false, 6);
    }
  }

  // Twin opposing discrete Markov chains: Top = Fixed Forward q, Bottom = Learned Reverse p_theta
  const chainA = intro * mix(0.22, 1.0, discT);
  const topY = 305;
  const botY = 675;
  const nodeR = 42;
  const nodeXs = [320, 610, 900, 1190, 1480] as const;
  const nodeSpecs = [
    {latex: 'x_0'},
    {latex: 'x_{t-1}'},
    {latex: 'x_t'},
    {latex: 'x_{T-1}'},
    {latex: 'x_T'},
  ] as const;
  const noises = [0.0, 0.42, 0.66, 0.88, 1.0] as const;

  // Golden variational bridge lighting up between the two chains (y = 355..625)
  if (bridgeA > 0.01) {
    g.zoomRibbon([320, 1480, topY + nodeR + 14], [320, 1480, botY - nodeR - 14], P.gold, {
      a: bridgeA * 0.42,
      fillAlpha: 0.14,
      st: 2.0,
      t: bridgeA,
      glow: 14,
      main: true,
    });
    for (let i = 0; i < nodeXs.length; i++) {
      if (i === 2) {
        // Leave clean central window around the ELBO equation
        g.line([nodeXs[i], topY + nodeR + 14, nodeXs[i], 442], P.gold, 2.2, bridgeA * 0.65, false, false, true, 8);
        g.line([nodeXs[i], 538, nodeXs[i], botY - nodeR - 14], P.gold, 2.2, bridgeA * 0.65, false, false, true, 8);
      } else {
        g.line(
          [nodeXs[i], topY + nodeR + 14, nodeXs[i], botY - nodeR - 14],
          P.gold,
          2.2,
          bridgeA * 0.65,
          false,
          false,
          true,
          8,
        );
      }
    }
    if (elboW > 0.005) {
      g.tex(`\\log p_\\theta(x_0) \\ge \\textcolor{${P.gold}}{\\mathcal{L}_{\\mathrm{ELBO}}(q,\\, p_\\theta)}`, 900, 490, 40, 'formula', {
        color: P.white,
        a: clamp(elboW * 2),
        write: elboW,
        glow: 10,
      });
    }
  }

  // Top Forward Chain q (left -> right)
  const qHighlight = mix(0.85, 1.0, halvesA);
  for (let i = 0; i < nodeXs.length - 1; i++) {
    drawChainEdge(g, nodeXs[i] + nodeR + 10, nodeXs[i + 1] - nodeR - 10, topY, 'fwd', P.blue, {
      a: chainA * qHighlight,
      t: discT,
      arcLift: 16,
      st: 3.2,
      glow: 8,
    });
  }
  for (let i = 0; i < nodeXs.length; i++) {
    const col = i === 0 ? P.green : i === 4 ? P.gold : P.lightCyan;
    drawFilledCircle(g, nodeXs[i], topY, nodeR, {
      fill: col,
      line: col,
      st: 2.4,
      a: chainA * qHighlight,
      fillAlpha: 0.12,
      glow: 8,
      main: true,
    });
    drawStateGlyph(g, nodeXs[i], topY, nodeR - 8, noises[i], col, chainA, 3001 + i);
    g.tex(nodeSpecs[i].latex, nodeXs[i], topY - nodeR - 28, 26, 'formula', {
      color: col,
      a: chainA,
      write: 1,
    });
  }
  g.tex(`q(x_{0:T})`, 162, topY, 30, 'formula', {
    color: P.lightCyan,
    a: chainA * qHighlight,
    write: 1,
  });

  // Bottom Learned Reverse Chain p_theta (right -> left)
  const pHighlight = mix(0.85, 1.0, onAt(b, 2040, 60));
  for (let i = 0; i < nodeXs.length - 1; i++) {
    drawChainEdge(g, nodeXs[i] + nodeR + 10, nodeXs[i + 1] - nodeR - 10, botY, 'rev', P.cyan, {
      a: chainA * pHighlight,
      t: discT,
      arcLift: -16,
      st: 3.4,
      glow: 10,
    });
  }
  for (let i = 0; i < nodeXs.length; i++) {
    const col = i === 0 ? P.green : i === 4 ? P.gold : P.cyan;
    drawFilledCircle(g, nodeXs[i], botY, nodeR, {
      fill: col,
      line: col,
      st: 2.4,
      a: chainA * pHighlight,
      fillAlpha: 0.12,
      glow: 10,
      main: true,
    });
    drawStateGlyph(g, nodeXs[i], botY, nodeR - 8, noises[i], col, chainA, 3011 + i);
    g.tex(nodeSpecs[i].latex, nodeXs[i], botY + nodeR + 30, 26, 'formula', {
      color: col,
      a: chainA,
      write: 1,
    });
  }
  g.tex(`p_\\theta(x_{0:T})`, 162, botY, 30, 'formula', {
    color: P.cyan,
    a: chainA * pHighlight,
    write: 1,
  });

  // Minimal side labels on the right margin (x = 1562, 40px right of x_T rim at 1522!)
  safeText(g, 'Fixed Forward', 1564, topY, 22, 'anchor', {
    color: P.lightCyan,
    a: chainA * 0.88,
    align: 'left',
  });
  safeText(g, 'Learned Reverse', 1564, botY, 22, 'anchor', {
    color: P.cyan,
    a: chainA * 0.88,
    align: 'left',
  });
};

const scenes: Record<string, Draw> = {
  s21: drawS21,
  s22: drawS22,
  s23: drawS23,
  s24: drawS24,
  s25: drawS25,
  s26: drawS26,
  s27: drawS27,
  s28: drawS28,
  s29: drawS29,
  s30: drawS30,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
