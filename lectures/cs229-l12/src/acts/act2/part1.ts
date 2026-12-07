// CS229-L12 Act 2 Part 1: Scenes s11..s15 (True 3B1B v4 · Pure English Canvas).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  drawCross,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {PALETTE as P} from '../../theme/palette';
import {
  drawGaussianBell,
  drawHBracket,
  mulberry32,
  randnPair,
} from './helpers';

// ---------------------------------------------------------------------------
// Precomputed deterministic point clouds for s15 i.i.d. noise discs
// ---------------------------------------------------------------------------
const NOISE_DISC_COUNT = 8;
const NOISE_DISC_CLOUDS: Point[][] = (() => {
  const out: Point[][] = [];
  for (let k = 0; k < NOISE_DISC_COUNT; k++) {
    const rng = mulberry32(22912 + k * 997);
    const pts: Point[] = [];
    for (let i = 0; i < 28; i++) {
      const [gx, gy] = randnPair(rng);
      const r = Math.hypot(gx, gy);
      const scale = r > 2.2 ? 2.2 / r : 1;
      pts.push([gx * scale, gy * scale]);
    }
    out.push(pts);
  }
  return out;
})();

// ===========================================================================
// s11: Unrolling the Forward Update Recursion (Eqs. 14.6 -> 14.7 -> 14.8)
// frames = 2706, stableFrames = [1264, 2300]
// ===========================================================================
export function drawS11(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const f = b.frame;

  // Top-right shorthand gauge: alpha_t = 1 - beta_t < 1 (words@84..420)
  const shortA = onAt(b, 48, 36);
  const shortW = onAt(b, 80, 52);
  if (shortA > 0) {
    g.tex(`\\textcolor{${P.cyan}}{\\alpha_t} = 1 - \\textcolor{${P.coral}}{\\beta_t} < 1`, 1520, 96, 30, 'formula', {a: shortA, write: shortW});
    // Crisp visual unit segment showing alpha_t just below 1
    const barX = 1350;
    const barY = 136;
    const barW = 340;
    const barH = 14;
    const alphaFrac = 0.94;
    g.gradRect([barX, barY, barW * alphaFrac, barH], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.2,
      a: shortA * 0.92,
      main: true,
    });
    g.data([barX + barW * alphaFrac + 2, barY, barW * (1 - alphaFrac) - 2, barH], P.coral, shortA * 0.92);
    g.text('0', barX, barY + 26, 20, 'number', {color: P.gloss, a: shortA * 0.8, align: 'left'});
    g.text('1', barX + barW, barY + 26, 20, 'number', {color: P.gloss, a: shortA * 0.8, align: 'right'});
  }

  // Left vertical recursion spine & Markov unrolling nodes (main apparatus geometry)
  const railA = intro * onAt(b, 420, 48);
  const rx = 188;
  const y1 = 248;
  const y2 = 456;
  const y3 = 662;

  const t1A = onAt(b, 680, 38);
  const t1W = onAt(b, 710, 56); // finishes at 766 < 1264
  const subHi = onAt(b, 1340, 44);
  const t2A = onAt(b, 1520, 40);
  const t2W = onAt(b, 1550, 56); // finishes at 1606 < 2300
  const subHi2 = onAt(b, 2310, 36);
  const t3A = onAt(b, 2310, 42);
  const t3W = onAt(b, 2320, 54); // starts > 2300, finishes at 2374

  // Spine geometry (always keeps main bounding box broad & balanced at stableFrames)
  if (railA > 0) {
    // Baseline full-width energy decomposition rail at bottom (y=792..828)
    const bx0 = 180;
    const bx1 = 1740;
    const bw = bx1 - bx0;
    const by = 790;
    const bh = 34;

    // Smooth signal retention shrinks as we unroll 1 -> 2 -> 3 steps
    const stepProg = onAt(b, 740, 60) + onAt(b, 1580, 60) + onAt(b, 2340, 60);
    const sigFrac = mix(0.86, 0.52, clamp(stepProg / 3));
    const n1Frac = mix(0.14, 0.16, clamp(stepProg / 3));
    const n2Frac = 0.16 * onAt(b, 1980, 56);
    const n3Frac = 0.16 * onAt(b, 2480, 56);
    const totalN = n1Frac + n2Frac + n3Frac;
    const cleanW = bw * (1 - totalN);

    g.rect([bx0, by, bw, bh], P.axis, 1.5, railA * 0.65, true);
    g.gradRect([bx0, by, cleanW, bh], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: railA * 0.88,
      main: true,
    });
    // Noise segments accumulating on the right of the variance bar
    let curX = bx0 + cleanW;
    if (n3Frac > 0.005) {
      const w3 = bw * n3Frac;
      g.data([curX, by, w3, bh], P.gold, railA * 0.85);
      curX += w3;
    }
    if (n2Frac > 0.005) {
      const w2 = bw * n2Frac;
      g.data([curX, by, w2, bh], P.orange, railA * 0.85);
      curX += w2;
    }
    const w1 = Math.max(2, bx1 - curX);
    g.data([curX, by, w1, bh], P.coral, railA * 0.9);

    g.text('Signal', bx0 + Math.max(44, cleanW * 0.5), by - 20, 22, 'anchor', {
      color: P.cyan,
      a: railA * 0.9,
    });
    g.text('Injected Noise', bx0 + cleanW + (bx1 - (bx0 + cleanW)) * 0.5, by - 20, 22, 'anchor', {
      color: P.coral,
      a: railA * 0.9,
    });
    void sigFrac;
  }

  // Tier 1: Eq. (14.6)
  if (t1A > 0) {
    drawGlowDot(g, rx, y1, 13, P.cyan, {a: t1A, glow: 10, main: true});
    g.tex(`\\text{(14.6)}`, 112, y1, 24, 'source', {color: P.gloss, a: t1A * 0.85, align: 'center'});
    g.tex(`x_t \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\alpha_t}}\\,\\textcolor{${P.gold}}{x_{t-1}} \\;+\\; \\textcolor{${P.coral}}{\\sqrt{1-\\alpha_t}\\,\\epsilon_t}`, 1015, y1, 40, 'formula', {a: t1A, write: t1W});
  }

  // Substitution connector Tier 1 -> Tier 2
  if (subHi > 0) {
    // Gold underline highlighting x_{t-1} inside Tier 1
    g.line([928, y1 + 38, 1024, y1 + 38], P.gold, 3.2, subHi * 0.9, false, false, false, 10);
    g.bezier([rx, y1 + 16], [rx, y1 + 100], [rx, y2 - 100], [rx, y2 - 16], P.gold, {
      st: 2.6,
      a: subHi * 0.88,
      t: subHi,
      arrow: true,
      main: true,
      glow: 8,
    });
    // Curved dashed substitution arrow from x_{t-1} down to Tier 2 expanded factor
    g.bezier([976, y1 + 42], [976, y1 + 112], [790, y2 - 102], [790, y2 - 48], P.gold, {
      st: 2.2,
      a: subHi * 0.72,
      t: subHi,
      arrow: true,
      dashed: true,
      main: false,
    });
  }

  // Tier 2: Eq. (14.7)
  if (t2A > 0) {
    drawGlowDot(g, rx, y2, 13, P.cyan, {a: t2A, glow: 10, main: true});
    g.tex(`\\text{(14.7)}`, 112, y2, 24, 'source', {color: P.gloss, a: t2A * 0.85, align: 'center'});
    g.tex(`x_t \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\alpha_t\\alpha_{t-1}}}\\,\\textcolor{${P.gold}}{x_{t-2}} \\;+\\; \\textcolor{${P.orange}}{\\sqrt{\\alpha_t(1-\\alpha_{t-1})}\\,\\epsilon_{t-1}} \\;+\\; \\textcolor{${P.coral}}{\\sqrt{1-\\alpha_t}\\,\\epsilon_t}`, 1025, y2, 34, 'formula', {a: t2A, write: t2W});
  }

  // Substitution connector Tier 2 -> Tier 3
  if (subHi2 > 0) {
    g.bezier([rx, y2 + 16], [rx, y2 + 95], [rx, y3 - 95], [rx, y3 - 16], P.gold, {
      st: 2.6,
      a: subHi2 * 0.88,
      t: subHi2,
      arrow: true,
      main: true,
      glow: 8,
    });
  }

  // Tier 3: Eq. (14.8)
  if (t3A > 0) {
    drawGlowDot(g, rx, y3, 13, P.cyan, {a: t3A, glow: 10, main: true});
    g.tex(`\\text{(14.8)}`, 112, y3, 24, 'source', {color: P.gloss, a: t3A * 0.85, align: 'center'});
    g.tex(`x_t \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\alpha_t\\alpha_{t-1}\\alpha_{t-2}}}\\,x_{t-3} \\;+\\; \\textcolor{${P.gold}}{\\sqrt{\\alpha_t\\alpha_{t-1}(1-\\alpha_{t-2})}\\,\\epsilon_{t-2}} \\;+\\; \\textcolor{${P.orange}}{\\sqrt{\\alpha_t(1-\\alpha_{t-1})}\\,\\epsilon_{t-1}} \\;+\\; \\textcolor{${P.coral}}{\\sqrt{1-\\alpha_t}\\,\\epsilon_t}`, 1045, y3, 28, 'formula', {a: t3A, write: t3W});
  }
}

// ===========================================================================
// s12: Cumulative Product \bar{\alpha}_t & Gaussian Fan Convolution Merge
// frames = 2859, stableFrames = [1336, 2430]
// ===========================================================================
export function drawS12(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Top cumulative product definition (words@732..1188)
  const defA = onAt(b, 710, 38);
  const defW = onAt(b, 740, 56); // finishes at 796 < 1336
  if (defA > 0) {
    g.tex(`\\textcolor{${P.cyan}}{\\bar{\\alpha}_t} \\;=\\; \\alpha_1 \\alpha_2 \\cdots \\alpha_t \\;=\\; \\prod_{s=1}^{t} \\alpha_s`, 960, 112, 36, 'formula', {a: defA, write: defW});
  }

  // Main Equation slot (y = 228) with strictly mutually exclusive phaseSwap after stableFrame 2430
  const eq1A = onAt(b, 1185, 36);
  const eq1W = onAt(b, 1210, 56); // finishes at 1266 < 1336
  const [swapOut, swapIn] = phaseSwap(onAt(b, 2445, 72));

  if (eq1A * swapOut > 0) {
    g.tex(`x_t \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}\\,x_0 \\;+\\; \\sum_{s=1}^{t} \\textcolor{${P.coral}}{w_s\\,\\epsilon_s}`, 960, 226, 40, 'formula', {a: eq1A * swapOut, write: eq1W});
  }
  if (swapIn > 0) {
    g.tex(`x_t \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}\\,x_0 \\;+\\; \\textcolor{${P.gold}}{\\kappa}\\,\\textcolor{${P.coral}}{\\hat{\\epsilon}_t}, \\qquad \\hat{\\epsilon}_t \\sim \\mathcal{N}(0, I)`, 960, 226, 40, 'formula', {a: swapIn, write: 1});
  }

  // Lower Split Geometric Stage (y = 335..835, x = 110..1810, main: true)
  const stageA = intro;

  // Center vertical divider & glowing '+' sign
  g.line([835, 345, 835, 815], P.axis, 1.5, stageA * 0.45, false, false, true);
  g.tex('+', 835, 575, 42, 'formula', {color: P.white, a: stageA * 0.85});

  // --- LEFT CHAMBER: Telescoping Shrinkage Product into \sqrt{\bar{\alpha}_t} x_0 ---
  const leftNodes: readonly [number, string][] = [
    [165, '\\alpha_1'],
    [295, '\\alpha_2'],
    [425, '\\cdots'],
    [555, '\\alpha_t'],
  ];
  const chainA = intro * onAt(b, 120, 48);
  const yChain = 425;
  for (let i = 0; i < leftNodes.length; i++) {
    const [nx, tex] = leftNodes[i];
    const nodeA = chainA * onAt(b, 180 + i * 110, 38);
    if (nodeA <= 0) continue;
    drawRing(g, nx, yChain, 32, P.cyan, {st: 2.6, a: nodeA, glow: 8, main: true});
    g.tex(tex, nx, yChain, 24, 'formula', {color: P.lightCyan, a: nodeA});
    if (i < leftNodes.length - 1) {
      g.line([nx + 36, yChain, leftNodes[i + 1][0] - 36, yChain], P.blue, 2.2, nodeA * 0.85, true, true);
    }
  }

  // Curved convergence arcs down into single cumulative node (360, 640)
  const prodMerge = onAt(b, 740, 72);
  const cxLeft = 360;
  const cyLeft = 650;
  if (prodMerge > 0) {
    for (const [nx] of leftNodes) {
      g.bezier([nx, yChain + 36], [nx, yChain + 120], [cxLeft, cyLeft - 125], [cxLeft, cyLeft - 82], P.cyan, {
        st: 2.0,
        a: prodMerge * 0.65,
        t: prodMerge,
        main: false,
      });
    }
    // Outer reference unit diamond (x_0) and shrunk signal diamond (\sqrt{\bar{\alpha}_t} x_0)
    const R = 98;
    const shrink = mix(0.95, 0.58, onAt(b, 1250, 90));
    const diamond = (rad: number): Point[] => [
      [cxLeft, cyLeft - rad],
      [cxLeft + rad, cyLeft],
      [cxLeft, cyLeft + rad],
      [cxLeft - rad, cyLeft],
      [cxLeft, cyLeft - rad],
    ];
    g.path(diamond(R), P.axis, 2.0, prodMerge * 0.65, true, true);
    g.poly(diamond(R * shrink), {
      fill: P.cyan,
      line: P.lightCyan,
      st: 2.8,
      a: prodMerge * 0.88,
      fillAlpha: 0.24,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}\\,x_0`, cxLeft, cyLeft + R + 42, 30, 'formula', {
      a: prodMerge,
    });
    g.tex('x_0', cxLeft + R + 32, cyLeft - R * 0.55, 24, 'formula', {color: P.gloss, a: prodMerge * 0.8});
  }

  // --- RIGHT CHAMBER: Horizontal Fan of t Weighted Gaussians Merging into One Bell ---
  const rightX0 = 910;
  const rightX1 = 1795;
  const rightCx = (rightX0 + rightX1) * 0.5; // 1352.5
  const baseY = 768;

  // Baseline axis for Gaussian convolution
  g.line([rightX0, baseY, rightX1, baseY], P.axis, 2.0, stageA * 0.8, false, true);

  const fanA = onAt(b, 1380, 56);
  const mergeT = onAt(b, 2000, 390); // smooth convolution merge across 2000..2390

  const fanSpecs: readonly {x0: number; sigma: number; h: number; color: string; latex: string}[] = [
    {x0: 1015, sigma: 34, h: 112, color: P.purple, latex: 'w_1\\epsilon_1'},
    {x0: 1185, sigma: 38, h: 138, color: P.blue, latex: 'w_2\\epsilon_2'},
    {x0: 1352, sigma: 42, h: 164, color: P.gold, latex: '\\cdots'},
    {x0: 1520, sigma: 46, h: 194, color: P.orange, latex: 'w_{t-1}\\epsilon_{t-1}'},
    {x0: 1685, sigma: 52, h: 224, color: P.coral, latex: 'w_t\\epsilon_t'},
  ];

  // Individual weighted Gaussians fan out, then slide & fade into the merged bell
  const fanFadeOut = 1 - ease((mergeT - 0.55) / 0.45);
  if (fanA * fanFadeOut > 0.01) {
    for (let i = 0; i < fanSpecs.length; i++) {
      const sp = fanSpecs[i];
      const itemA = fanA * onAt(b, 1400 + i * 75, 42) * fanFadeOut;
      if (itemA <= 0.01) continue;
      const curX = mix(sp.x0, rightCx, ease(mergeT));
      const curSig = mix(sp.sigma, 118, ease(mergeT));
      const curH = mix(sp.h, 290, ease(mergeT));
      drawGaussianBell(g, curX, baseY, curSig, curH, sp.color, {
        a: itemA * 0.9,
        st: 2.8,
        fillAlpha: 0.16,
        glow: 6,
        main: true,
      });
      if (mergeT < 0.35) {
        const lblA = itemA * (1 - ease(mergeT / 0.35));
        g.tex(sp.latex, curX, baseY + 38, 22, 'formula', {color: sp.color, a: lblA});
      }
    }
  }

  // Merged single isotropic Gaussian bell \kappa \hat{\epsilon}_t
  const mergedA = ease((mergeT - 0.35) / 0.65);
  if (mergedA > 0.01) {
    const mSig = 122;
    const mPeak = 310;
    drawGaussianBell(g, rightCx, baseY, mSig, mPeak, P.coral, {
      a: mergedA,
      st: 4.0,
      fillAlpha: 0.24,
      glow: 14,
      main: true,
    });
    // Standard deviation width callout \kappa in warm gold
    const stdY = baseY - mPeak * Math.exp(-0.5); // inflection height
    g.line([rightCx, baseY, rightCx, baseY - mPeak], P.axis, 1.5, mergedA * 0.65, false, false, true);
    g.line([rightCx, stdY, rightCx + mSig, stdY], P.gold, 3.2, mergedA, true, true, false, 10);
    g.tex(`\\textcolor{${P.gold}}{\\kappa}`, rightCx + mSig * 0.5, stdY - 26, 32, 'formula', {a: mergedA});
    g.tex(`\\textcolor{${P.gold}}{\\kappa}\\,\\textcolor{${P.coral}}{\\hat{\\epsilon}_t}`, rightCx, baseY + 42, 30, 'formula', {
      a: mergedA,
    });

    // Small isotropic concentric contour rings in upper-right corner of chamber
    const isoX = 1695;
    const isoY = 452;
    for (let r = 1; r <= 3; r++) {
      drawRing(g, isoX, isoY, r * 24, P.coral, {st: 1.8, a: mergedA * (0.9 - r * 0.22), glow: 4});
    }
    g.text('Isotropic', isoX, isoY + 94, 21, 'gloss', {color: P.gloss, a: mergedA * 0.85});
  }
}

// ===========================================================================
// s13: QUESTION #1 — Determining \kappa^2 via Covariance Invariance
// kind = question, frames = 2257, holdFrames = 180, stableFrames = [1066, 1918]
// CRITICAL: Keep (880..1040, 770..885) spotless black for #FFD43B countdown arc!
// ===========================================================================
export function drawS13(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Top centerpiece equation (y = 185, clean above y = 745)
  const eqW = onAt(b, 150, 56); // finishes at 206 < 1066
  g.tex(`x_t \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}\\,x_0 \\;+\\; \\textcolor{${P.gold}}{\\kappa}\\,\\textcolor{${P.coral}}{\\hat{\\epsilon}_t}, \\qquad \\hat{\\epsilon}_t \\sim \\mathcal{N}(0, I)`, 960, 185, 44, 'formula', {a: intro, write: eqW});

  // Gold spotlight bracket beneath \kappa (words@540..654)
  const kappaHi = onAt(b, 560, 48);
  if (kappaHi > 0) {
    drawHBracket(g, 916, 974, 232, 'down', P.gold, {depth: 16, st: 2.8, a: kappaHi, glow: 12, main: false});
    g.text('Unknown scale', 945, 272, 22, 'anchor', {color: P.gold, a: kappaHi});
  }

  // Independence badge (words@870..950)
  const indepA = onAt(b, 850, 40);
  if (indepA > 0) {
    g.tex(`\\hat{\\epsilon}_t \\perp x_0`, 1565, 258, 28, 'formula', {color: P.lightCyan, a: indepA * 0.9});
  }

  // Two Contrasting Paths (y = 340..725, STRICTLY above y = 745!)
  // --- LEFT PATH: Explicit Telescoping Sum (crossed out later) ---
  const leftIn = onAt(b, 950, 48); // done at 998 < 1066
  const strikeT = onAt(b, 1780, 46); // done at 1826 < 1918
  const leftDim = mix(1, 0.34, strikeT);

  if (leftIn > 0) {
    // Structural left panel border (subtle hairline, main: true for balanced width)
    g.rect([120, 340, 770, 365], P.axis, 1.5, leftIn * leftDim * 0.7, true, true);
    g.text('Explicit Telescoping Sum', 505, 384, 24, 'anchor', {color: P.gloss, a: leftIn * leftDim});

    g.tex(`\\kappa^2 = (1-\\alpha_t) + \\alpha_t(1-\\alpha_{t-1}) + \\alpha_t\\alpha_{t-1}(1-\\alpha_{t-2}) + \\cdots`, 505, 485, 24, 'formula', {color: P.white, a: leftIn * leftDim});

    // Visual telescoping cancel arcs underneath the terms
    const cancelPairs: readonly [number, number][] = [
      [352, 434],
      [518, 608],
      [698, 782],
    ];
    for (let i = 0; i < cancelPairs.length; i++) {
      const [ax, bx] = cancelPairs[i];
      const ca = leftIn * onAt(b, 1180 + i * 70, 38) * leftDim;
      if (ca <= 0) continue;
      g.bezier([ax, 535], [ax, 588], [bx, 588], [bx, 535], P.orange, {
        st: 2.0,
        a: ca * 0.78,
        t: ca,
        dashed: true,
        main: false,
      });
    }
    g.tex(`+\\, \\alpha_t\\cdots\\alpha_2(1-\\alpha_1)`, 505, 640, 26, 'formula', {
      color: P.gloss,
      a: leftIn * leftDim * 0.85,
    });

    // Clean coral strike-through sweep across the tedious path
    if (strikeT > 0.01) {
      g.line(
        [150, 680, mix(150, 860, strikeT), mix(680, 370, strikeT)],
        P.coral,
        3.6,
        strikeT * 0.92,
        false,
        true,
        false,
        10,
      );
    }
  }

  // --- RIGHT PATH: Covariance Invariance Fixed-Point Shortcut ---
  const rightIn = onAt(b, 1410, 48); // done at 1458 < 1918
  const rightW = onAt(b, 1520, 54); // done at 1574 < 1918
  const qPromptA = onAt(b, 2020, 48);

  // Subtle placeholder footprint on right before 1410 so stableFrame 1066 has full symmetry
  const rightBaseA = onAt(b, 260, 48);
  g.rect([1030, 340, 770, 365], P.cyan, 1.8, mix(rightBaseA * 0.22, rightIn * 0.82, rightIn), true, false, rightIn * 10);

  if (rightIn > 0) {
    g.text('Covariance Invariance', 1415, 384, 24, 'anchor', {color: P.cyan, a: rightIn});

    // Two identical unit covariance circles connected by forward-chain arrow
    const c1x = 1235;
    const c2x = 1595;
    const cy = 498;
    const rad = 66;

    // Circle 1: Cov(x_0) = I
    drawRing(g, c1x, cy, rad, P.cyan, {st: 3.0, a: rightIn, glow: 10, main: true});
    g.line([c1x - rad - 10, cy, c1x + rad + 10, cy], P.axis, 1.4, rightIn * 0.7);
    g.line([c1x, cy - rad - 10, c1x, cy + rad + 10], P.axis, 1.4, rightIn * 0.7);
    g.tex('x_0', c1x, cy, 26, 'formula', {color: P.lightCyan, a: rightIn});

    // Forward arrow between circles
    g.bezier([c1x + rad + 22, cy], [1375, cy - 34], [1455, cy - 34], [c2x - rad - 22, cy], P.cyan, {
      st: 2.8,
      a: rightIn,
      t: rightIn,
      arrow: true,
      glow: 8,
      main: true,
    });
    g.tex('q', 1415, cy - 42, 26, 'formula', {color: P.lightCyan, a: rightIn});

    // Circle 2: Cov(x_t) = I
    drawRing(g, c2x, cy, rad, P.gold, {st: 3.2, a: rightIn, glow: 12, main: true});
    g.line([c2x - rad - 10, cy, c2x + rad + 10, cy], P.axis, 1.4, rightIn * 0.7);
    g.line([c2x, cy - rad - 10, c2x, cy + rad + 10], P.axis, 1.4, rightIn * 0.7);
    g.tex('x_t', c2x, cy, 26, 'formula', {color: P.gold, a: rightIn});

    // Key invariance identity
    g.tex(`\\mathrm{Cov}(x_0) = I \\;\\Longrightarrow\\; \\mathrm{Cov}(x_t) = I`, 1415, 628, 30, 'formula', {color: P.cyan, a: rightIn, write: rightW});
  }

  // Final gold question prompt positioned cleanly inside the right panel (y = 682, far clear of (960, 831)!)
  if (qPromptA > 0) {
    g.tex(`\\textcolor{${P.gold}}{\\kappa^2 = \\,?}`, 1415, 682, 34, 'question', {a: qPromptA});
  }
}

// ===========================================================================
// s14: One-Line Covariance Proof -> \kappa^2 = 1 - \bar{\alpha}_t & Eq. (14.5)
// frames = 2877, stableFrames = [1330, 2445]
// ===========================================================================
export function drawS14(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // --- LEFT/CENTER 3-LINE DERIVATION CASCADE (x = 120..1210, y = 135..665) ---
  const l1A = onAt(b, 220, 38);
  const l1W = onAt(b, 250, 52); // done at 302 < 1330
  if (l1A > 0) {
    g.tex(`\\mathrm{Cov}(x_0) = I \\quad\\Longrightarrow\\quad \\mathrm{Cov}(x_t) = I`, 665, 152, 36, 'formula', {color: P.lightCyan, a: l1A, write: l1W});
  }

  const l2A = onAt(b, 1140, 38);
  const l2W = onAt(b, 1165, 56); // done at 1221 < 1330
  if (l2A > 0) {
    g.tex(`I \\;=\\; \\mathrm{Cov}\\!\\left(\\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}\\,x_0 + \\textcolor{${P.gold}}{\\kappa}\\,\\hat{\\epsilon}_t\\right) \\;=\\; \\textcolor{${P.cyan}}{\\bar{\\alpha}_t}\\,I + \\textcolor{${P.gold}}{\\kappa^2}\\,I`, 665, 274, 34, 'formula', {a: l2A, write: l2W});
  }

  const l3A = onAt(b, 1540, 38);
  const l3W = onAt(b, 1560, 54); // done at 1614 < 2445
  if (l3A > 0) {
    g.tex(`1 = \\textcolor{${P.cyan}}{\\bar{\\alpha}_t} + \\textcolor{${P.gold}}{\\kappa^2} \\quad\\Longrightarrow\\quad \\textcolor{${P.gold}}{\\kappa^2} = \\textcolor{${P.coral}}{1 - \\bar{\\alpha}_t}`, 665, 398, 38, 'formula', {a: l3A, write: l3W});
  }

  // Centerpiece Boxed Eq. (14.5) (words@2118..2830)
  const boxA = onAt(b, 2130, 42);
  const boxW = onAt(b, 2160, 58); // done at 2218 < 2445
  if (boxA > 0) {
    g.rect([140, 498, 1050, 148], P.gold, 2.8, boxA, true, false, 14);
    g.text('Eq. (14.5)', 1185, 474, 22, 'anchor', {color: P.gold, a: boxA, align: 'right'});
    g.tex(`x_t \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}\\,x_0 \\;+\\; \\textcolor{${P.coral}}{\\sqrt{1 - \\bar{\\alpha}_t}}\\,\\hat{\\epsilon}_t`, 665, 572, 44, 'formula', {a: boxA, write: boxW});
  }

  // --- RIGHT PYTHAGOREAN UNIT-CIRCLE VARIANCE GEOMETRY (x = 1320..1800, y = 165..635) ---
  // Smooth monotonic evolution of \bar{\alpha}_t from 0.80 -> 0.36 (locked after f=2350)
  const sweepT = onAt(b, 520, 1800);
  const alphaBar = mix(0.80, 0.36, sweepT);
  const sSig = Math.sqrt(alphaBar);
  const sNoi = Math.sqrt(1 - alphaBar);

  const cx = 1525;
  const cy = 380;
  const R = 170;
  const geomA = intro;

  // Unit circle r = 1
  drawRing(g, cx, cy, R, P.axis, {st: 2.2, a: geomA * 0.8, glow: 0, main: true});
  g.line([cx - R - 20, cy, cx + R + 20, cy], P.axis, 1.2, geomA * 0.45);
  g.line([cx, cy - R - 20, cx, cy + R + 20], P.axis, 1.2, geomA * 0.45);

  const px = cx + sSig * R;
  const py = cy - sNoi * R;

  // Shaded right triangle
  g.poly(
    [
      [cx, cy],
      [px, cy],
      [px, py],
    ],
    {fill: P.gold, a: geomA * 0.14, fillAlpha: 1, main: false},
  );
  // Orthogonal cyan signal leg + coral noise leg + gold unit hypotenuse
  g.line([cx, cy, px, cy], P.cyan, 4.0, geomA, false, true, false, 10);
  g.line([px, cy, px, py], P.coral, 4.0, geomA, false, true, false, 10);
  g.line([cx, cy, px, py], P.gold, 3.2, geomA, true, true, false, 12);
  // Right-angle corner tick
  const sq = 14;
  g.path(
    [
      [px - sq, cy],
      [px - sq, cy - sq],
      [px, cy - sq],
    ],
    P.white,
    1.8,
    geomA * 0.75,
  );
  drawGlowDot(g, px, py, 7.5, P.gold, {a: geomA, glow: 12});

  g.tex(`\\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}`, (cx + px) * 0.5, cy + 32, 26, 'formula', {a: geomA});
  // Place coral leg label cleanly outside the unit circle with a crisp leader line
  const lblY = (cy + py) * 0.5;
  g.line([px + 10, lblY, cx + R + 18, lblY], P.coral, 1.4, geomA * 0.55, false, false, true);
  g.tex(`\\textcolor{${P.coral}}{\\sqrt{1-\\bar{\\alpha}_t}}`, cx + R + 26, lblY, 24, 'formula', {a: geomA, align: 'left'});
  g.tex('1', (cx + px) * 0.5 - 24, (cy + py) * 0.5 - 18, 26, 'formula', {color: P.gold, a: geomA});
  g.text('Unit Covariance', cx, cy + R + 42, 22, 'gloss', {color: P.gloss, a: geomA * 0.85});

  // --- BOTTOM RIGID COMPLEMENTARY ENERGY BAR (y = 745..810, x = 140..1780, main: true) ---
  const barX = 140;
  const barW = 1640;
  const barY = 755;
  const barH = 44;
  const splitW = barW * alphaBar;

  g.gradRect([barX, barY, splitW, barH], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.8,
    a: geomA * 0.92,
    glow: 8,
    main: true,
  });
  g.gradRect([barX + splitW, barY, barW - splitW, barH], P.orange, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.8,
    a: geomA * 0.92,
    glow: 8,
    main: true,
  });
  g.line([barX + splitW, barY - 10, barX + splitW, barY + barH + 10], P.white, 2.4, geomA * 0.9);

  g.text(`Signal ${alphaBar.toFixed(2)}`, barX + splitW * 0.5, barY - 22, 23, 'number', {
    color: P.cyan,
    a: geomA,
  });
  g.text(`Noise ${(1 - alphaBar).toFixed(2)}`, barX + splitW + (barW - splitW) * 0.5, barY - 22, 23, 'number', {
    color: P.coral,
    a: geomA,
  });
  g.text('Sum = 1.00', barX + barW, barY + barH + 26, 22, 'number', {
    color: P.gold,
    a: geomA * 0.92,
    align: 'right',
  });
}

// ===========================================================================
// s15: Independent Step Noises \epsilon_s vs Correlated Cumulative \hat{\epsilon}_t
// frames = 2583, stableFrames = [1198, 2196]
// ===========================================================================
export function drawS15(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // --- TOP TRACK: Independent per-step noises \epsilon_1 .. \epsilon_T ---
  const topA = intro * onAt(b, 260, 48);
  const discX0 = 200;
  const discStep = 148;
  const discY = 198;
  const discR = 44;

  const discLabels = [
    '\\epsilon_1',
    '\\epsilon_2',
    '\\epsilon_3',
    '\\cdots',
    '\\epsilon_{t-1}',
    '\\epsilon_t',
    '\\epsilon_{t+1}',
    '\\epsilon_T',
  ];

  // Subtle horizontal track guide behind top discs
  g.line([discX0 - 60, discY, discX0 + (NOISE_DISC_COUNT - 1) * discStep + 60, discY], P.axis, 1.2, topA * 0.35, false, true, true);

  for (let k = 0; k < NOISE_DISC_COUNT; k++) {
    const cx = discX0 + k * discStep;
    const dA = topA * onAt(b, 380 + k * 42, 34);
    if (dA <= 0) continue;
    const isEllipsis = k === 3;
    const isShared = k <= 5;
    const isNext = k === 6;

    // Highlight color crossfade when bottom brackets appear (zero 1-frame color flip)
    const shareHi = isShared ? onAt(b, 1280, 48) : 0;
    const nextHi = isNext ? onAt(b, 1420, 48) : 0;

    if (isEllipsis) {
      g.tex('\\cdots', cx, discY, 34, 'formula', {color: P.gloss, a: dA});
    } else {
      drawRing(g, cx, discY, discR, P.cyan, {st: 2.2, a: dA * (1 - shareHi * 0.65), glow: 4, main: true});
      if (shareHi > 0.01) {
        drawRing(g, cx, discY, discR, P.gold, {st: 2.8, a: dA * shareHi, glow: 10, main: false});
      }
      if (nextHi > 0.01) {
        drawRing(g, cx, discY, discR, P.orange, {st: 2.8, a: dA * nextHi, glow: 10, main: false});
      }
      const cloud = NOISE_DISC_CLOUDS[k];
      for (let i = 0; i < cloud.length; i++) {
        const [gx, gy] = cloud[i];
        const px = cx + gx * (discR * 0.36);
        const py = discY + gy * (discR * 0.36);
        g.dot(px, py, 2.3, P.lightCyan, dA * 0.85 * (1 - shareHi * 0.5));
        if (shareHi > 0.01) {
          g.dot(px, py, 2.5, P.gold, dA * shareHi * 0.85);
        }
      }
    }
    g.tex(discLabels[k], cx, discY + discR + 32, 24, 'formula', {
      color: isEllipsis ? P.gloss : P.lightCyan,
      a: dA * 0.92,
    });
  }

  // Right-side i.i.d. badge on top track
  const iidA = onAt(b, 540, 40);
  const iidW = onAt(b, 560, 52); // done at 612 < 1198
  if (iidA > 0) {
    g.tex(`\\epsilon_s \\;\\stackrel{\\text{i.i.d.}}{\\sim}\\; \\mathcal{N}(0, I)`, 1620, 212, 30, 'formula', {
      color: P.cyan,
      a: iidA,
      write: iidW,
    });
    g.text('Independent', 1620, 266, 23, 'anchor', {color: P.cyan, a: iidA * 0.9});
  }

  // Horizontal divider between independent track and cumulative track
  g.line([120, 344, 1800, 344], P.axis, 1.4, intro * 0.4, false, true);

  // --- BOTTOM TRACK: Overlapping Cumulative Noise Spans \hat{\epsilon}_t & \hat{\epsilon}_{t+1} ---
  const botA = onAt(b, 870, 52);
  const xSpanStart = discX0 - discR; // 156
  const xSpanT = discX0 + 5 * discStep + discR; // 984 (covers \epsilon_1..\epsilon_t)
  const xSpanT1 = discX0 + 6 * discStep + discR; // 1132 (covers \epsilon_1..\epsilon_{t+1})

  // Subtle baseline guide for the marginal bell slot so both stableFrames have clean balanced framing
  g.line([1420, 735, 1800, 735], P.axis, 1.8, intro * 0.38, false, true);

  if (botA > 0) {
    // Vertical feeder lines dropping from each \epsilon_s down into cumulative brackets
    for (let k = 0; k <= 6; k++) {
      if (k === 3) continue;
      const cx = discX0 + k * discStep;
      const feedA = botA * onAt(b, 930 + k * 28, 34);
      const col = k <= 5 ? P.gold : P.orange;
      g.line([cx, 294, cx, k <= 5 ? 458 : 548], col, 1.7, feedA * 0.55, false, false, true);
    }

    // Shared 99% overlap glowing amber band
    const overlapA = onAt(b, 1340, 54);
    if (overlapA > 0) {
      g.gradRect([xSpanStart, 458, xSpanT - xSpanStart, 142], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.5,
        a: overlapA * 0.24,
        glow: 6,
        main: true,
      });
    }

    // Upper bar: \hat{\epsilon}_t
    g.gradRect([xSpanStart, 458, xSpanT - xSpanStart, 52], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.2,
      a: botA * 0.85,
      glow: 8,
      main: true,
    });
    g.tex(`\\hat{\\epsilon}_t`, xSpanT + 46, 484, 30, 'formula', {color: P.gold, a: botA});

    // Lower bar: \hat{\epsilon}_{t+1}
    const bar2A = onAt(b, 1320, 48);
    if (bar2A > 0) {
      g.gradRect([xSpanStart, 548, xSpanT1 - xSpanStart, 52], P.orange, P.coral, {
        dir: 'x',
        line: P.orange,
        st: 2.2,
        a: bar2A * 0.85,
        glow: 8,
        main: true,
      });
      g.tex(`\\hat{\\epsilon}_{t+1}`, xSpanT1 + 58, 574, 30, 'formula', {color: P.orange, a: bar2A});

      // Overlap bracket + correlation formula
      drawHBracket(g, xSpanStart, xSpanT, 616, 'down', P.gold, {depth: 18, st: 2.6, a: bar2A, glow: 8, main: true});
      const corrW = onAt(b, 1540, 52); // done at 1592 < 2196
      g.tex(`\\mathrm{Corr}(\\hat{\\epsilon}_t,\\, \\hat{\\epsilon}_{t+1}) \\approx 0.99`, (xSpanStart + xSpanT) * 0.5, 686, 32, 'formula', {color: P.gold, a: bar2A, write: corrW});
      g.text('Correlated across t', (xSpanStart + xSpanT) * 0.5, 742, 23, 'anchor', {
        color: P.orange,
        a: onAt(b, 1740, 40),
      });
    }
  }

  // --- RIGHT MARGINAL PROJECTION: Exact \mathcal{N}(0, I) Marginal Bell ---
  const margA = onAt(b, 1930, 46);
  const margW = onAt(b, 1980, 52); // done at 2032 < 2196
  if (margA > 0) {
    // Projection arrows from both bars into single marginal bell
    g.bezier([xSpanT + 86, 484], [1260, 484], [1310, 560], [1405, 595], P.gold, {
      st: 2.2,
      a: margA * 0.8,
      t: margA,
      arrow: true,
      main: false,
    });
    g.bezier([xSpanT1 + 108, 574], [1310, 574], [1340, 615], [1405, 625], P.orange, {
      st: 2.2,
      a: margA * 0.8,
      t: margA,
      arrow: true,
      main: false,
    });

    const bellCx = 1610;
    const bellBaseY = 735;
    g.line([1420, bellBaseY, 1800, bellBaseY], P.axis, 1.8, margA * 0.85, false, true);
    drawGaussianBell(g, bellCx, bellBaseY, 64, 195, P.green, {
      a: margA,
      st: 3.6,
      fillAlpha: 0.22,
      glow: 12,
      main: true,
    });
    g.tex(`\\hat{\\epsilon}_t \\sim \\mathcal{N}(0, I)`, bellCx, 468, 30, 'formula', {
      color: P.green,
      a: margA,
      write: margW,
    });

    // Single-timestep training highlight (words@2238..2532)
    const trainA = onAt(b, 2240, 46);
    if (trainA > 0) {
      g.text('1 timestep per update', bellCx, 788, 23, 'anchor', {color: P.green, a: trainA});
      // Soft green focus ring around single disc \epsilon_t to show single-t sampling
      drawRing(g, discX0 + 5 * discStep, discY, discR + 10, P.green, {st: 2.6, a: trainA * 0.9, glow: 10});
    }
  }
  // Keep unused helper import cleanly used if needed
  void drawCross;
}
