// Stanford CS229 Spring 2026 · Lecture 11 · Act 3 (Scenes 21–30)
// Unsupervised Learning II: GMM M-Step, Variational Inference, VAEs & Bridge to PCA.
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   - ZERO CJK on canvas (100% pure English + single-call g.tex equations)
//   - ZERO idle camera jitter (locked 2D camera; 60-frame static-shimmer = 0)
//   - ZERO clutter (no top headers/pills, no bottom banners, no g.glass(), no bilingualAnchor())
//   - Archival 300gsm cotton-paper plate #2 on s24_gmm_mstep_plate
//   - Socratic question #2 on s28_reparameterization_question (clean space around (960, 831))
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  PCA_U1,
  PCA_U2,
  S21_MU1,
  S21_MU2,
  S21_POINTS,
  S21_QUERY,
  S23_OLD_MU,
  S23_POINTS,
  S23_WEIGHTED_STATS,
  S25_LATENT_DOTS,
  S25_MANIFOLD_ANCHORS,
  S29_NOISE_DOTS,
  S30_PCA_CLOUD,
  decoderManifold3D,
  gaussianPdf,
  pcaPlanePoint,
  rotatedEllipsePoints,
  variationalFamilyBoundary,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometric v4 Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawStar(
  g: Stage,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  color: string,
  a: number,
  glow = 12,
  main = false,
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  for (let i = 0; i < 10; i++) {
    const th = -Math.PI * 0.5 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill: color, line: P.white, st: 1.4, a, fillAlpha: 0.92, glow, main});
}

function drawNeuralLayers(
  g: Stage,
  layerXs: readonly number[],
  layerCounts: readonly number[],
  cy: number,
  vSpan: readonly number[],
  {
    edgeColor = P.blue,
    nodeColor = P.cyan,
    activeColor = P.lightCyan,
    a = 1,
    pulse = 0,
    main = true,
  }: {
    edgeColor?: string;
    nodeColor?: string;
    activeColor?: string;
    a?: number;
    pulse?: number;
    main?: boolean;
  } = {},
): Point[][] {
  const layers: Point[][] = [];
  for (let l = 0; l < layerXs.length; l++) {
    const cnt = layerCounts[l];
    const span = vSpan[l];
    const pts: Point[] = [];
    for (let i = 0; i < cnt; i++) {
      const f = cnt === 1 ? 0.5 : i / (cnt - 1);
      pts.push([layerXs[l], cy + mix(-span * 0.5, span * 0.5, f)]);
    }
    layers.push(pts);
  }
  if (a <= 0.005) return layers;

  // Draw curved layered edges
  for (let l = 0; l < layers.length - 1; l++) {
    const src = layers[l];
    const dst = layers[l + 1];
    const segT = clamp(pulse * (layers.length - 1) - l);
    for (let i = 0; i < src.length; i++) {
      for (let j = 0; j < dst.length; j++) {
        g.line([src[i][0], src[i][1], dst[j][0], dst[j][1]], edgeColor, 1.35, a * 0.36, false, false);
        if (segT > 0.01) {
          const ex = mix(src[i][0], dst[j][0], segT);
          const ey = mix(src[i][1], dst[j][1], segT);
          g.line([src[i][0], src[i][1], ex, ey], activeColor, 1.8, a * 0.42 * segT, false, false, false, 4);
        }
      }
    }
  }

  // Draw luminous neuron nodes
  for (let l = 0; l < layers.length; l++) {
    const lit = clamp(pulse * layers.length - l + 0.35);
    for (const [nx, ny] of layers[l]) {
      drawGlowDot(g, nx, ny, 7.5, nodeColor, {a: a * 0.95, glow: 6 + 6 * lit, main});
    }
  }
  return layers;
}

// ===========================================================================
// s21 · s21_gmm_estep_bayes (3082f)
// Live 2D GMM density-ratio posterior balance with 1000x prior shift.
// ===========================================================================
function s21GmmEstepBayes(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tGmm = on(b, 'gmm', 48);
  const tEstep = on(b, 'estep', 48);
  const tWeight = on(b, 'weight', 48);
  const tPost = on(b, 'posterior', 54);
  const tBayes = on(b, 'bayes', 48);
  const tDensity = on(b, 'density', 48);
  const tPrior = on(b, 'prior', 48);
  const tNorm = on(b, 'normalize', 48);
  const tThousand = on(b, 'thousand', 120);
  const tShifts = on(b, 'shifts', 60);

  // --- Top Single-Call Bayes Posterior Equation (y = 84) ---
  const wEq = on(b, 'posterior', 60);
  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.magenta}}{w_j^{(i)}} = p(z^{(i)} = j \\mid \\textcolor{${P.white}}{x^{(i)}}; \\textcolor{${P.gold}}{\\phi}, \\textcolor{${P.cyan}}{\\mu}, \\textcolor{${P.cyan}}{\\Sigma}) = \\frac{p(x^{(i)} \\mid z^{(i)} = j)\\,\\textcolor{${P.gold}}{\\phi_j}}{\\sum_{\\ell=1}^{k} p(x^{(i)} \\mid z^{(i)} = \\ell)\\,\\textcolor{${P.gold}}{\\phi_\\ell}}`,
      960,
      86,
      36,
      'formula',
      {a: clamp(wEq * 1.8), write: wEq, glow: 8},
    );
  }

  // --- Left: 2D Gaussian Mixture Contour Stage (x: 112..1068, y: 175..810) ---
  const ax = createAxes2D({
    x0: 118,
    y0: 804,
    x1: 1054,
    y1: 192,
    xRange: [-3.9, 3.9],
    yRange: [-2.4, 2.4],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.72,
    xTicks: [-3, -2, -1, 0, 1, 2, 3],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.11,
    axisColor: P.axis,
    main: true,
  });

  // Helper to map data ellipse to screen coordinates
  const scaleX = (ax.x1 - ax.x0) / (ax.xRange[1] - ax.xRange[0]);
  const scaleY = (ax.y0 - ax.y1) / (ax.yRange[1] - ax.yRange[0]);

  const drawClusterContours = (
    mu: readonly [number, number],
    rxBase: number,
    ryBase: number,
    ang: number,
    colOuter: string,
    colInner: string,
    alpha: number,
    priorBoost: number,
  ) => {
    if (alpha <= 0.005) return;
    const cx = ax.px(mu[0]);
    const cy = ax.py(mu[1]);
    const radii = [2.25, 1.55, 0.92];
    const alphas = [0.22, 0.42, 0.72];
    for (let k = 0; k < radii.length; k++) {
      const rScale = radii[k] * mix(1, 1.12, priorBoost);
      const pts = rotatedEllipsePoints(cx, cy, rxBase * rScale * scaleX, ryBase * rScale * scaleY, -ang, 72);
      g.poly(pts, {
        fill: k === 2 ? colInner : colOuter,
        line: k === 2 ? colInner : colOuter,
        st: k === 2 ? 2.6 : 1.7,
        a: alpha * (alphas[k] + 0.16 * priorBoost),
        fillAlpha: (0.07 + 0.05 * k) * (1 + 0.55 * priorBoost),
        glow: k === 2 ? 8 + 10 * priorBoost : 4,
        main: true,
      });
    }
    drawGlowDot(g, cx, cy, 6.5 + 2.5 * priorBoost, colInner, {a: alpha, glow: 12});
  };

  const c1A = Math.max(intro * 0.55, tGmm);
  const c2A = Math.max(intro * 0.55, tGmm);
  drawClusterContours(S21_MU1, 0.80, 0.48, 0.38, P.blue, P.cyan, c1A, 0);
  drawClusterContours(S21_MU2, 0.86, 0.52, -0.48, P.orange, P.gold, c2A, tThousand * 0.85);

  // Subtle scatter points around both clusters
  const dotsA = Math.max(intro * 0.45, tGmm * 0.88);
  for (const pt of S21_POINTS) {
    const sx = ax.px(pt.x);
    const sy = ax.py(pt.y);
    const col = pt.c === 1 ? P.lightCyan : P.gold;
    const boost = pt.c === 2 ? mix(1, 1.25, tThousand) : mix(1, 0.65, tThousand);
    g.dot(sx, sy, 3.6 * boost, col, dotsA * (pt.c === 2 ? mix(0.65, 0.95, tThousand) : 0.65));
  }

  // Cluster parameter labels
  const mu1X = ax.px(S21_MU1[0]);
  const mu1Y = ax.py(S21_MU1[1]);
  const mu2X = ax.px(S21_MU2[0]);
  const mu2Y = ax.py(S21_MU2[1]);
  if (c1A > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1, \\Sigma_1}`, mu1X - 18, mu1Y - 122, 28, 'formula', {a: c1A * 0.95});
    g.tex(`\\textcolor{${P.gold}}{\\mu_2, \\Sigma_2}`, mu2X + 26, mu2Y + 132, 28, 'formula', {a: c2A * 0.95});
  }

  // Query point x^(i) and distance rays to both cluster centers
  const qx = ax.px(S21_QUERY[0]);
  const qy = ax.py(S21_QUERY[1]);
  const qA = Math.max(intro * 0.35, tEstep);
  if (qA > 0.01) {
    g.line([qx, qy, mu1X, mu1Y], P.cyan, 2.2, qA * mix(0.85, 0.35, tThousand), false, false, true, 6);
    g.line([qx, qy, mu2X, mu2Y], P.gold, 2.2, qA * mix(0.72, 0.98, tThousand), false, false, true, 8);
    drawRing(g, qx, qy, 17, P.magenta, {st: 2.6, a: qA * 0.92, glow: 10});
    drawGlowDot(g, qx, qy, 7.5, P.magenta, {a: qA, glow: 14, main: true});
    g.tex(`\\textcolor{${P.magenta}}{x^{(i)}}`, qx, qy - 36, 30, 'formula', {a: qA});
  }

  // --- Right: Bayes E-Step Posterior Balance Instrument (x: 1148..1842, y: 185..815) ---
  const panelA = Math.max(tWeight * 0.8, tBayes);
  const bx0 = 1166;
  const bx1 = 1830;
  const bCx = (bx0 + bx1) * 0.5;

  if (panelA > 0.01) {
    safeText(g, 'Bayes E-Step', bCx, 198, 25, 'anchor', {color: P.lightCyan, a: panelA * 0.95, weight: 700});

    // 1) Likelihood Density Bars: p(x^(i)|z=1) = 0.60 vs p(x^(i)|z=2) = 0.40
    const baseY = 432;
    const maxBarH = 158;
    const barW = 86;
    const c1BarX = 1286;
    const c2BarX = 1618;
    const dGrow = Math.max(tWeight * 0.45, tDensity);
    const h1 = maxBarH * 0.84 * dGrow;
    const h2 = maxBarH * 0.56 * dGrow;

    g.line([bx0 + 36, baseY, bx1 - 36, baseY], P.axis, 1.8, panelA * 0.8, false, true);
    if (h1 > 1) {
      g.gradRect([c1BarX - barW * 0.5, baseY - h1, barW, h1], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.5,
        a: panelA * 0.92,
        glow: 8,
        main: true,
      });
      safeText(g, '0.60', c1BarX, baseY - h1 - 24, 23, 'number', {color: P.cyan, a: panelA * dGrow, weight: 700});
    }
    if (h2 > 1) {
      g.gradRect([c2BarX - barW * 0.5, baseY - h2, barW, h2], P.orange, P.gold, {
        dir: 'y',
        line: P.gold,
        st: 1.5,
        a: panelA * 0.92,
        glow: 8,
        main: true,
      });
      safeText(g, '0.40', c2BarX, baseY - h2 - 24, 23, 'number', {color: P.gold, a: panelA * dGrow, weight: 700});
    }
    g.tex(`p(x^{(i)} \\mid z^{(i)} = 1)`, c1BarX, baseY + 34, 22, 'formula', {color: P.cyan, a: panelA * 0.92});
    g.tex(`p(x^{(i)} \\mid z^{(i)} = 2)`, c2BarX, baseY + 34, 22, 'formula', {color: P.gold, a: panelA * 0.92});

    // 2) Prior Weight Multiplier Dial: phi_2 / phi_1 from 1x -> 1000x
    const dialA = Math.max(tPrior, tThousand);
    if (dialA > 0.01) {
      const dialY = 552;
      const trackX0 = bx0 + 54;
      const trackX1 = bx1 - 54;
      const trackW = trackX1 - trackX0;

      safeText(g, 'Prior Scaling', trackX0, dialY - 34, 22, 'anchor', {
        color: P.gold,
        a: dialA * 0.92,
        align: 'left',
        weight: 700,
      });

      // Log10 ratio from 0 (1x) to 3 (1000x)
      const logRatio = mix(0, 3, tThousand);
      const ratio = Math.pow(10, logRatio);
      const ratioLabel = ratio < 10 ? `${ratio.toFixed(1)}x` : `${Math.round(ratio)}x`;
      safeText(g, ratioLabel, trackX1, dialY - 34, 24, 'number', {
        color: P.gold,
        a: dialA,
        align: 'right',
        weight: 700,
      });

      g.line([trackX0, dialY, trackX1, dialY], P.axis, 4.0, dialA * 0.72, false, true);
      const knobX = mix(trackX0, trackX1, tThousand);
      if (knobX > trackX0 + 2) {
        g.line([trackX0, dialY, knobX, dialY], P.gold, 5.0, dialA * 0.95, false, false, false, 10);
      }
      drawGlowDot(g, knobX, dialY, 9.5, P.gold, {a: dialA, glow: 14, main: true});
      g.tex(`\\textcolor{${P.gold}}{\\phi_2 / \\phi_1}`, bCx, dialY + 32, 24, 'formula', {a: dialA * 0.92});
    }

    // 3) Normalized Posterior Odds Split Bar: w_1^(i) vs w_2^(i)
    const normA = Math.max(tNorm, tThousand, tShifts);
    if (normA > 0.01) {
      const ratio = Math.pow(10, mix(0, 3, tThousand));
      const num1 = 0.60 * 1.0;
      const num2 = 0.40 * ratio;
      const w1 = num1 / (num1 + num2);
      const w2 = num2 / (num1 + num2);

      const barX0 = bx0 + 36;
      const barTotalW = bx1 - bx0 - 72;
      const barY = 678;
      const barH = 44;
      const splitX = barX0 + Math.max(8, barTotalW * w1);

      g.gradRect([barX0, barY, splitX - barX0, barH], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.4,
        a: normA * 0.92,
        glow: 6,
        main: true,
      });
      g.gradRect([splitX, barY, barX0 + barTotalW - splitX, barH], P.orange, P.gold, {
        dir: 'x',
        line: P.gold,
        st: 1.4,
        a: normA * 0.94,
        glow: 10 * tThousand,
        main: true,
      });

      const pct1 = w1 < 0.01 ? `${(w1 * 100).toFixed(2)}%` : `${(w1 * 100).toFixed(0)}%`;
      const pct2 = w2 > 0.99 ? `${(w2 * 100).toFixed(2)}%` : `${(w2 * 100).toFixed(0)}%`;
      g.tex(`\\textcolor{${P.cyan}}{w_1^{(i)}}`, barX0 + 46, barY + 78, 26, 'formula', {a: normA});
      safeText(g, pct1, barX0 + 126, barY + 78, 24, 'number', {color: P.cyan, a: normA, align: 'left', weight: 700});
      g.tex(`\\textcolor{${P.gold}}{w_2^{(i)}}`, barX0 + barTotalW - 146, barY + 78, 26, 'formula', {a: normA});
      safeText(g, pct2, barX0 + barTotalW - 18, barY + 78, 24, 'number', {
        color: P.gold,
        a: normA,
        align: 'right',
        weight: 700,
      });
    }
  }
}

// ===========================================================================
// s22 · s22_multivariate_gaussian_mstep (2839f)
// Pure black equation decomposition: log N(x; mu, Sigma) splits into 3 additive layers.
// ===========================================================================
function s22MultivariateGaussianMstep(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFrozen = on(b, 'frozen', 42);
  const tMstep = on(b, 'mstep', 48);
  const tMeans = on(b, 'means', 42);
  const tCov = on(b, 'cov', 42);
  const tMix = on(b, 'mixing', 42);
  const tPlug = on(b, 'plugging', 54);
  const tSplit = on(b, 'splits', 64);
  const tNorm = on(b, 'norm', 52);
  const tMahal = on(b, 'mahal', 52);
  const tLogPhi = on(b, 'logphi', 52);
  const tDecouple = on(b, 'decouples', 54);

  // --- Top: Summed M-Step ELBO Objective (y = 112) ---
  const topA = Math.max(intro * 0.85, tMstep);
  g.tex(`\\max_{\\textcolor{${P.gold}}{\\phi},\\,\\textcolor{${P.cyan}}{\\mu},\\,\\textcolor{${P.green}}{\\Sigma}} \\sum_{i=1}^{n} \\sum_{j=1}^{k} \\textcolor{${P.purple}}{w_j^{(i)}} \\log \\frac{\\mathcal{N}(x^{(i)};\\,\\textcolor{${P.cyan}}{\\mu_j},\\,\\textcolor{${P.green}}{\\Sigma_j})\\,\\textcolor{${P.gold}}{\\phi_j}}{\\textcolor{${P.purple}}{w_j^{(i)}}}`,
    960,
    112,
    40,
    'formula',
    {a: topA, glow: 6},
  );

  // Three minimalist parameter tokens (no cards/boxes!) below top equation, fading out cleanly when split begins
  const tokenOut = offAt(b, cueFrame(b, 'plugging') - 36, 32);
  const tokA = Math.max(tFrozen * 0.4, tMeans) * tokenOut;
  if (tokA > 0.005) {
    const tokens: readonly {tx: number; latex: string; col: string; ta: number}[] = [
      {tx: 430, latex: `\\textcolor{${P.cyan}}{\\mu_j \\in \\mathbb{R}^d}`, col: P.cyan, ta: tMeans},
      {tx: 960, latex: `\\textcolor{${P.green}}{\\Sigma_j \\in \\mathbb{S}_{++}^{d\\times d}}`, col: P.green, ta: tCov},
      {tx: 1490, latex: `\\textcolor{${P.gold}}{\\phi_j \\ge 0,\\; \\sum_j \\phi_j = 1}`, col: P.gold, ta: tMix},
    ];
    for (const {tx, latex, col, ta} of tokens) {
      const a = ta * tokenOut;
      if (a <= 0.005) continue;
      drawRing(g, tx, 276, 16, col, {st: 2.4, a: a * 0.9, glow: 10, main: true});
      g.line([tx, 168, tx, 252], col, 2.0, a * 0.72, true, true, false, 6);
      g.tex(latex, tx, 340, 32, 'formula', {a});
    }
  }

  // Keep strong main visual frame even on early stableFrame (f = 1180)
  const earlyFrameA = Math.max(intro * 0.65, tMstep) * tokenOut;
  if (earlyFrameA > 0.005) {
    // Clean minimalist horizontal optimization rail across the stage
    g.line([260, 442, 1660, 442], P.axis, 1.8, earlyFrameA * 0.55, false, true);
    drawGlowDot(g, 430, 442, 7, P.cyan, {a: tMeans * tokenOut, glow: 10, main: true});
    drawGlowDot(g, 960, 442, 7, P.green, {a: tCov * tokenOut, glow: 10, main: true});
    drawGlowDot(g, 1490, 442, 7, P.gold, {a: tMix * tokenOut, glow: 10, main: true});
    // Frozen weight anchor below rail
    g.tex(`\\textcolor{${P.purple}}{w_j^{(i)}} \\;\\text{frozen from E-step}`,
      960,
      540,
      30,
      'formula',
      {a: tFrozen * tokenOut * 0.92},
    );
    // Subtle preview Gaussian curve silhouette on lower stage so apparatus height is well-balanced
    const prevAx = createAxes2D({
      x0: 460,
      y0: 760,
      x1: 1460,
      y1: 600,
      xRange: [-3.2, 3.2],
      yRange: [0, 0.45],
    });
    drawCurve2D(g, prevAx, (x) => gaussianPdf(x, -0.7, 0.75), {
      color: P.cyan,
      st: 2.6,
      a: earlyFrameA * 0.55,
      glow: 6,
      main: true,
    });
    drawCurve2D(g, prevAx, (x) => gaussianPdf(x, 0.85, 0.95), {
      color: P.gold,
      st: 2.6,
      a: earlyFrameA * 0.55,
      glow: 6,
      main: true,
    });
  }

  // --- Phase 2: Log-Gaussian Split into 3 Additive Layers (y = 225..815) ---
  if (tPlug > 0.005) {
    safeText(g, 'Log-Gaussian Split', 240, 232, 23, 'anchor', {
      color: P.lightCyan,
      a: tPlug * 0.9,
      align: 'left',
      weight: 700,
    });

    // Source density node being passed into log(...)
    const srcX = 960;
    const srcY = 248;
    g.tex(`\\log\\!\\left[\\frac{1}{(2\\pi)^{d/2}|\\textcolor{${P.green}}{\\Sigma_j}|^{1/2}} \\exp\\!\\left(-\\tfrac{1}{2}(x^{(i)}-\\textcolor{${P.cyan}}{\\mu_j})^T\\textcolor{${P.green}}{\\Sigma_j}^{-1}(x^{(i)}-\\textcolor{${P.cyan}}{\\mu_j})\\right) \\frac{\\textcolor{${P.gold}}{\\phi_j}}{\\textcolor{${P.purple}}{w_j^{(i)}}}\\right]`,
      srcX,
      srcY,
      28,
      'formula',
      {a: tPlug * mix(1, 0.78, tSplit), glow: 6},
    );

    // Smooth non-crossing decomposition trunk cleanly down the left gutter into the 3 additive layers
    const y1 = 430;
    const y2 = 588;
    const y3 = 746;
    const leftBrkX = 496;
    const trunkX = 438;

    if (tSplit > 0.005) {
      // Drop smoothly from the left bracket of log[...] into the gutter trunk (zero text crossing!)
      g.bezier([586, 292], [500, 316], [trunkX, 344], [trunkX, y1], P.gloss, {
        st: 2.2,
        a: tSplit * 0.78,
        t: tSplit,
        glow: 4,
        main: true,
      });
      g.line([trunkX, y1, leftBrkX - 18, y1], P.gloss, 2.2, tSplit * 0.8, true, false);

      g.line([trunkX, y1, trunkX, mix(y1, y2, tSplit)], P.cyan, 2.8, tSplit * 0.9, false, true, false, 8);
      g.line([trunkX, y2, mix(trunkX, leftBrkX - 18, tSplit), y2], P.cyan, 2.8, tSplit * 0.94, true, false, false, 8);

      g.line([trunkX, y2, trunkX, mix(y2, y3, tSplit)], P.gold, 2.4, tSplit * 0.88, false, true, false, 6);
      g.line([trunkX, y3, mix(trunkX, leftBrkX - 18, tSplit), y3], P.gold, 2.4, tSplit * 0.9, true, false, false, 6);
    }

    // Layer 1: Normalization constant (dim slate + emerald Sigma)
    const l1A = Math.max(tSplit * 0.32, tNorm);
    if (l1A > 0.005) {
      drawBracket(g, leftBrkX, y1 - 44, y1 + 44, 'left', {color: P.gloss, a: l1A * 0.85, st: 2.4, main: true});
      safeText(g, 'Normalization', trunkX - 24, y1, 22, 'anchor', {
        color: P.gloss,
        a: l1A * 0.86,
        align: 'right',
      });
      g.tex(`-\\frac{d}{2}\\log(2\\pi) - \\frac{1}{2}\\log|\\textcolor{${P.green}}{\\Sigma_j}|`,
        546,
        y1,
        36,
        'formula',
        {color: P.gloss, a: l1A, align: 'left', write: tNorm > 0.005 ? tNorm : 1},
      );
      if (tDecouple > 0.01) {
        g.tex(`\\textcolor{${P.green}}{\\Sigma_j}`, 1656, y1, 30, 'formula', {a: tDecouple, glow: 8});
        drawRing(g, 1656, y1, 34, P.green, {st: 2.0, a: tDecouple * 0.8, glow: 8, main: true});
      }
    }

    // Layer 2: Quadratic Mahalanobis distance term (bright cyan hero!)
    const l2A = Math.max(tSplit * 0.32, tMahal);
    if (l2A > 0.005) {
      drawBracket(g, leftBrkX, y2 - 48, y2 + 48, 'left', {color: P.cyan, a: l2A, st: 3.0, glow: 8, main: true});
      safeText(g, 'Mahalanobis Term', trunkX - 24, y2, 23, 'anchor', {
        color: P.cyan,
        a: l2A * 0.96,
        align: 'right',
        weight: 700,
      });
      g.tex(`-\\frac{1}{2}\\left(x^{(i)} - \\textcolor{${P.cyan}}{\\mu_j}\\right)^T \\textcolor{${P.green}}{\\Sigma_j}^{-1} \\left(x^{(i)} - \\textcolor{${P.cyan}}{\\mu_j}\\right)`,
        546,
        y2,
        38,
        'formula',
        {color: P.white, a: l2A, align: 'left', write: tMahal > 0.005 ? tMahal : 1, glow: 10},
      );
      if (tDecouple > 0.01) {
        g.tex(`\\textcolor{${P.cyan}}{\\mu_j},\\;\\textcolor{${P.green}}{\\Sigma_j}`, 1656, y2, 28, 'formula', {
          a: tDecouple,
          glow: 8,
        });
        drawRing(g, 1656, y2, 54, P.cyan, {st: 2.2, a: tDecouple * 0.85, glow: 8, main: true});
      }
    }

    // Layer 3: Warm gold mixing weight term
    const l3A = Math.max(tSplit * 0.32, tLogPhi);
    if (l3A > 0.005) {
      drawBracket(g, leftBrkX, y3 - 42, y3 + 42, 'left', {color: P.gold, a: l3A, st: 2.6, glow: 6, main: true});
      safeText(g, 'Mixing Term', trunkX - 24, y3, 22, 'anchor', {
        color: P.gold,
        a: l3A * 0.94,
        align: 'right',
        weight: 700,
      });
      g.tex(`+ \\log \\textcolor{${P.gold}}{\\phi_j} - \\log \\textcolor{${P.purple}}{w_j^{(i)}}`,
        546,
        y3,
        36,
        'formula',
        {color: P.white, a: l3A, align: 'left', write: tLogPhi > 0.005 ? tLogPhi : 1, glow: 6},
      );
      if (tDecouple > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{\\phi_j}`, 1656, y3, 30, 'formula', {a: tDecouple, glow: 8});
        drawRing(g, 1656, y3, 34, P.gold, {st: 2.2, a: tDecouple * 0.85, glow: 8, main: true});
      }
    }
  }
}

// ===========================================================================
// s23 · s23_mean_and_covariance_updates (2661f)
// Left: gradient collapse & full-rank Sigma_l cancel; Right: weighted barycenter & covariance morph.
// ===========================================================================
function s23MeanAndCovarianceUpdates(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tVan = on(b, 'vanishes', 54);
  const tGrad = on(b, 'grad', 56);
  const tDeriv = on(b, 'deriv', 58);
  const tFull = on(b, 'fullRank', 52);
  const tCancel = on(b, 'cancels', 58);
  const tMean = on(b, 'mean', 64);
  const tCov = on(b, 'cov', 64);

  // --- Left Column (x: 96..1015): 4-Row Algebraic Cascade ---
  const lx = 112;

  // Row 1 (y = 148): Non-mu_l terms vanish smoothly
  const keepA = intro;
  const deadA = intro * mix(0.82, 0.16, tVan);
  g.tex(`\\nabla_{\\textcolor{${P.cyan}}{\\mu_\\ell}} \\sum_{i=1}^{n} w_\\ell^{(i)} \\Big[ \\textcolor{${P.gloss}}{\\text{const}} - \\tfrac{1}{2}(x^{(i)}-\\textcolor{${P.cyan}}{\\mu_\\ell})^T \\textcolor{${P.green}}{\\Sigma_\\ell}^{-1}(x^{(i)}-\\textcolor{${P.cyan}}{\\mu_\\ell}) + \\textcolor{${P.gold}}{\\log\\phi_\\ell} \\Big]`,
    lx,
    146,
    27,
    'formula',
    {a: keepA * mix(1, 0.58, tGrad), align: 'left'},
  );
  // Crisp diagonal cancel slashes over constant & log phi terms when vanishes triggers
  if (tVan > 0.01) {
    const slashA = tVan * mix(0.88, 0.52, tGrad);
    g.line([256, 166, 326, 126], P.coral, 2.4, slashA, false, false, false, 6);
    g.line([704, 166, 782, 126], P.coral, 2.4, slashA, false, false, false, 6);
    g.tex(`\\textcolor{${P.coral}}{0}`, 291, 108, 22, 'formula', {a: slashA});
    g.tex(`\\textcolor{${P.coral}}{0}`, 743, 108, 22, 'formula', {a: slashA});
  }
  void deadA;

  // Row 2 (y = 304): Isolated quadratic gradient
  if (tGrad > 0.005) {
    g.line([144, 194, 144, 246], P.cyan, 2.2, tGrad * 0.72, true, true);
    g.tex(`\\sum_{i=1}^{n} w_\\ell^{(i)} \\nabla_{\\textcolor{${P.cyan}}{\\mu_\\ell}}\\!\\left[ -\\tfrac{1}{2}(x^{(i)}-\\textcolor{${P.cyan}}{\\mu_\\ell})^T \\textcolor{${P.green}}{\\Sigma_\\ell}^{-1}(x^{(i)}-\\textcolor{${P.cyan}}{\\mu_\\ell}) \\right] = 0`,
      lx,
      300,
      28,
      'formula',
      {a: clamp(tGrad * 1.6), align: 'left', write: tGrad, glow: 6},
    );
  }

  // Row 3 (y = 468): Derivative equals zero + glowing emerald Sigma_l left-multiplier cancellation!
  if (tDeriv > 0.005) {
    g.line([144, 348, 144, 408], P.cyan, 2.2, tDeriv * 0.78, true, true);
    const eqX = 248;
    const eqY = 466;
    g.tex(`\\sum_{i=1}^{n} w_\\ell^{(i)} \\textcolor{${P.green}}{\\Sigma_\\ell}^{-1} \\left(x^{(i)} - \\textcolor{${P.cyan}}{\\mu_\\ell}\\right) = 0`,
      eqX,
      eqY,
      34,
      'formula',
      {a: clamp(tDeriv * 1.6), align: 'left', write: tDeriv, glow: 8},
    );

    // Sweeping emerald Sigma_l multiplier from left edge
    if (tFull > 0.005) {
      const sweepX = mix(106, 178, tFull);
      g.tex(`\\textcolor{${P.green}}{\\Sigma_\\ell}\\,\\cdot`, sweepX, eqY, 34, 'formula', {
        a: tFull,
        glow: 14,
      });
      safeText(g, 'Full-Rank Cancel', 562, eqY - 62, 22, 'anchor', {
        color: P.green,
        a: tFull * 0.94,
        weight: 700,
      });
    }
    // Crisp emerald cancellation slashes across Sigma_l and Sigma_l^{-1}
    if (tCancel > 0.005) {
      g.line([152, eqY + 26, 200, eqY - 26], P.green, 3.0, tCancel * 0.92, false, false, false, 10);
      g.line([362, eqY + 26, 424, eqY - 26], P.green, 3.0, tCancel * 0.92, false, false, false, 10);
      g.tex(`\\textcolor{${P.green}}{I}`, 394, eqY - 54, 24, 'formula', {a: tCancel, glow: 8});
    }
  }

  // Row 4 (y = 640 & 782): Closed-form weighted mean & weighted outer-product covariance
  if (tMean > 0.005) {
    g.line([144, 524, 144, 586], P.green, 2.4, tMean * 0.85, true, true, false, 6);
    g.tex(`\\textcolor{${P.cyan}}{\\mu_\\ell} := \\frac{\\sum_{i=1}^{n} w_\\ell^{(i)} x^{(i)}}{\\sum_{i=1}^{n} w_\\ell^{(i)}}`,
      lx + 24,
      646,
      36,
      'formula',
      {a: clamp(tMean * 1.6), align: 'left', write: tMean, glow: 10},
    );
  }
  if (tCov > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\Sigma_j} := \\frac{\\sum_{i=1}^{n} w_j^{(i)} (x^{(i)} - \\mu_j)(x^{(i)} - \\mu_j)^T}{\\sum_{i=1}^{n} w_j^{(i)}}`,
      lx + 24,
      786,
      30,
      'formula',
      {a: clamp(tCov * 1.6), align: 'left', write: tCov, glow: 8},
    );
  }

  // --- Right Column (x: 1126..1846, y: 150..806): Weighted Barycenter & Covariance Morph ---
  const ax = createAxes2D({
    x0: 1138,
    y0: 792,
    x1: 1834,
    y1: 188,
    xRange: [-2.8, 2.8],
    yRange: [-2.2, 2.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.72,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.12,
    axisColor: P.axis,
    main: true,
  });

  safeText(g, 'Weighted Mean', 1486, 152, 24, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.65, tMean),
    weight: 700,
  });

  // Current animated centroid gliding smoothly from S23_OLD_MU to exact weighted barycenter
  const curMx = mix(S23_OLD_MU[0], S23_WEIGHTED_STATS.mx, tMean);
  const curMy = mix(S23_OLD_MU[1], S23_WEIGHTED_STATS.my, tMean);
  const curSx = ax.px(curMx);
  const curSy = ax.py(curMy);

  const scaleX = (ax.x1 - ax.x0) / (ax.xRange[1] - ax.xRange[0]);
  const scaleY = (ax.y0 - ax.y1) / (ax.yRange[1] - ax.yRange[0]);

  // Covariance ellipse smoothly morphing from isotropic circle to exact tilted outer-product ellipse
  const rx = mix(0.88, S23_WEIGHTED_STATS.rx * 1.65, tCov);
  const ry = mix(0.88, S23_WEIGHTED_STATS.ry * 1.65, tCov);
  const ang = mix(0, S23_WEIGHTED_STATS.angle, tCov);
  const ellOuter = rotatedEllipsePoints(curSx, curSy, rx * 1.35 * scaleX, ry * 1.35 * scaleY, -ang, 72);
  const ellInner = rotatedEllipsePoints(curSx, curSy, rx * scaleX, ry * scaleY, -ang, 72);

  g.poly(ellOuter, {
    fill: P.green,
    line: P.green,
    st: 1.8,
    a: intro * mix(0.32, 0.72, tCov),
    fillAlpha: 0.08,
    glow: 8 * tCov,
    main: true,
  });
  g.poly(ellInner, {
    fill: P.cyan,
    line: P.green,
    st: 2.8,
    a: intro * mix(0.45, 0.94, tCov),
    fillAlpha: 0.12,
    glow: 10 * tCov,
    main: true,
  });

  // Soft-weighted points + weighted tether lines to centroid
  for (const pt of S23_POINTS) {
    const px = ax.px(pt.x);
    const py = ax.py(pt.y);
    const high = pt.w > 0.3;
    if (high) {
      g.line([px, py, curSx, curSy], P.cyan, 1.3, intro * pt.w * 0.35, false, false, true);
    }
    const r = mix(3.4, 7.2, pt.w);
    drawGlowDot(g, px, py, r, high ? P.cyan : P.axis, {
      a: intro * mix(0.38, 0.96, pt.w),
      glow: high ? 8 : 0,
      coreRatio: high ? 0.34 : 0,
    });
  }

  // Ghost old centroid ring + arrow to new weighted mean
  const oldSx = ax.px(S23_OLD_MU[0]);
  const oldSy = ax.py(S23_OLD_MU[1]);
  if (tMean > 0.02) {
    drawRing(g, oldSx, oldSy, 10, P.gold, {st: 2.0, a: tMean * 0.55});
    g.line([oldSx, oldSy, curSx, curSy], P.gold, 2.4, tMean * 0.85, true, false, true, 6);
  }
  drawRing(g, curSx, curSy, 14, P.cyan, {st: 2.8, a: intro, glow: 12, main: true});
  drawGlowDot(g, curSx, curSy, 6.5, P.white, {a: intro, glow: 12});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_\\ell}`, curSx + 26, curSy - 26, 30, 'formula', {a: intro});
}

// ===========================================================================
// s24 · s24_gmm_mstep_plate (2387f) — ARCHIVAL COTTON-PAPER PLATE #2
// Constrained Lagrangian derivation for phi_j (Ma & Ng Notes Ch. 11.4, pp. 161–162).
// ZERO CJK anywhere on plate!
// ===========================================================================
function s24GmmMstepPlate(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tGroup = on(b, 'grouping', 54);
  const tSimp = on(b, 'simplex', 54);
  const tLag = on(b, 'lagrangian', 58);
  const tDeriv = on(b, 'deriv', 58);
  const tSum = on(b, 'summing', 58);
  const tRec = on(b, 'recovering', 56);

  // Tactile 300gsm sheet physical settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.014, 1.0, settle), 0, mix(-7, 0, settle), [960, 475]);
  }

  // 300gsm Arches archival cotton rag sheet (x: 130..1790, y: 95..855, strictly < 890)
  const px = 130;
  const py = 95;
  const pw = 1660;
  const ph = 760;
  g.paper([px, py, pw, ph], intro, 22911);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const colPhi = PAPER_INK.ochre;
  const colPrus = PAPER_INK.prussian;
  const colEmer = PAPER_INK.emerald;
  const colVerm = PAPER_INK.vermilion;

  // --- Scholarly Masthead + Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'Lagrangian Derivation', 960, 144, 30, 'anchor', {
    color: ink,
    a: intro * 0.94,
    weight: 700,
  });
  g.booktabsRule(196, 1724, 178, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 301,
  });

  // Vertical hand-ruled archival margin separating derivation (left) & simplex geometry (right)
  g.inkLine([1142, 206, 1142, 796], ruleInk, {
    st: 1.2,
    a: intro * 0.56,
    t: ease(clamp((b.frame - 24) / 56)),
    wobble: 0.45,
    wetTip: false,
    seed: 307,
  });

  // --- Left Column (x: 204..1112): Clean 4-Line Constrained Lagrangian Derivation ---
  const leftX = 212;

  // Row 1 (y = 264): Strictly mutually exclusive phaseSwap from unconstrained sum -> full Lagrangian
  const lagStart = cueFrame(b, 'lagrangian');
  const [rawOut, lagIn] = phaseSwap(clamp((b.frame - (lagStart - 36)) / 68));
  const rawA = Math.max(intro * 0.4, tGroup) * rawOut;
  if (rawA > 0.005) {
    g.watercolor([leftX - 10, 232, 460, 62], PAPER_INK.prussianWash, {
      a: rawA * 0.36,
      t: Math.max(intro * 0.5, tGroup),
      style: 'wash',
      seed: 311,
      pooling: 0.72,
    });
    g.tex(`\\max_{\\textcolor{${colPhi}}{\\phi}} \\sum_{i=1}^{n} \\sum_{j=1}^{k} w_j^{(i)} \\log \\textcolor{${colPhi}}{\\phi_j}`,
      leftX + 12,
      264,
      35,
      'formula',
      {color: ink, a: rawA, align: 'left', ink: 'fountain'},
    );
  }

  if (lagIn > 0.005) {
    // Highlight the Lagrange multiplier constraint term with warm ochre wash
    g.watercolor([leftX - 10, 232, 886, 66], PAPER_INK.ochreWash, {
      a: lagIn * 0.34,
      t: tLag,
      style: 'wash',
      seed: 313,
      pooling: 0.75,
    });
    g.tex(`\\mathcal{L}(\\textcolor{${colPhi}}{\\phi}) = \\sum_{i=1}^{n} \\sum_{j=1}^{k} w_j^{(i)} \\log \\textcolor{${colPhi}}{\\phi_j} + \\textcolor{${colVerm}}{\\beta}\\!\\left(\\sum_{j=1}^{k} \\textcolor{${colPhi}}{\\phi_j} - 1\\right)`,
      leftX + 8,
      264,
      31,
      'formula',
      {color: ink, a: clamp(lagIn * 1.4), align: 'left', write: tLag > 0.005 ? tLag : 1, ink: 'fountain'},
    );
  }

  // Row 2 (y = 412): Partial derivative set to zero
  if (tDeriv > 0.005) {
    g.watercolor([leftX - 10, 384, 7, 56], colPrus, {
      a: tDeriv * 0.9,
      t: tDeriv,
      style: 'bar',
      seed: 317,
      pooling: 0.85,
    });
    g.tex(`\\frac{\\partial \\mathcal{L}}{\\partial \\textcolor{${colPhi}}{\\phi_j}} = \\frac{\\sum_{i=1}^{n} w_j^{(i)}}{\\textcolor{${colPhi}}{\\phi_j}} + \\textcolor{${colVerm}}{\\beta} = 0 \\;\\Longrightarrow\\; \\textcolor{${colPhi}}{\\phi_j} = \\frac{\\sum_{i=1}^{n} w_j^{(i)}}{-\\textcolor{${colVerm}}{\\beta}}`,
      leftX + 16,
      412,
      30,
      'formula',
      {color: ink, a: clamp(tDeriv * 1.6), align: 'left', write: tDeriv, ink: 'fountain'},
    );
  }

  // Row 3 (y = 556): Summing over j determines -beta = n
  if (tSum > 0.005) {
    g.watercolor([leftX - 10, 528, 7, 56], colEmer, {
      a: tSum * 0.9,
      t: tSum,
      style: 'bar',
      seed: 331,
      pooling: 0.85,
    });
    g.tex(`1 = \\sum_{j=1}^{k} \\textcolor{${colPhi}}{\\phi_j} = \\frac{\\sum_{i=1}^{n} \\sum_{j=1}^{k} w_j^{(i)}}{-\\textcolor{${colVerm}}{\\beta}} = \\frac{n}{-\\textcolor{${colVerm}}{\\beta}} \\;\\Longrightarrow\\; -\\textcolor{${colVerm}}{\\beta} = n`,
      leftX + 16,
      556,
      29,
      'formula',
      {color: ink, a: clamp(tSum * 1.6), align: 'left', write: tSum, ink: 'fountain'},
    );
  }

  // Row 4 (y = 708): Final boxed watercolor highlight theorem phi_j := (1/n) sum w_j^(i)
  if (tRec > 0.005) {
    g.watercolor([leftX - 10, 668, 8.5, 80], colPhi, {
      a: tRec * 0.96,
      t: tRec,
      style: 'bar',
      seed: 337,
      pooling: 0.92,
    });
    g.watercolor([leftX + 6, 666, 610, 84], PAPER_INK.goldWash, {
      a: tRec * 0.56,
      t: tRec,
      style: 'wash',
      seed: 347,
      pooling: 0.78,
    });
    g.tex(`\\textcolor{${colPhi}}{\\phi_j} := \\frac{1}{n} \\sum_{i=1}^{n} \\textcolor{${colPrus}}{w_j^{(i)}}`,
      leftX + 42,
      708,
      44,
      'formula',
      {color: ink, a: clamp(tRec * 1.6), align: 'left', write: tRec, ink: 'fountain'},
    );
  }

  // --- Right Column (x: 1188..1735): Ochre Watercolor Probability Simplex Triangle ---
  const rCx = 1456;
  safeText(g, 'Simplex Constraint', rCx, 234, 24, 'anchor', {
    color: colPhi,
    a: Math.max(intro * 0.7, tSimp),
    weight: 700,
  });

  // Isometric simplex axes origin and triangle vertices e1, e2, e3
  const orig: Point = [1456, 518];
  const vTop: Point = [1456, 308]; // phi_3 = 1
  const vLeft: Point = [1246, 650]; // phi_1 = 1
  const vRight: Point = [1666, 650]; // phi_2 = 1

  // Subtle coordinate axes from origin through vertices
  const axisA = intro * 0.52;
  g.inkLine([orig[0], orig[1], vTop[0], vTop[1] - 26], ruleInk, {
    st: 1.5,
    a: axisA,
    t: intro,
    arrow: true,
    wobble: 0.4,
    wetTip: false,
    seed: 353,
  });
  g.inkLine([orig[0], orig[1], vLeft[0] - 26, vLeft[1] + 18], ruleInk, {
    st: 1.5,
    a: axisA,
    t: intro,
    arrow: true,
    wobble: 0.4,
    wetTip: false,
    seed: 359,
  });
  g.inkLine([orig[0], orig[1], vRight[0] + 26, vRight[1] + 18], ruleInk, {
    st: 1.5,
    a: axisA,
    t: intro,
    arrow: true,
    wobble: 0.4,
    wetTip: false,
    seed: 367,
  });

  // Soft ochre watercolor wash fill strictly inside simplex triangle
  const simpA = Math.max(intro * 0.65, tSimp);
  g.poly([vTop, vRight, vLeft], {
    fill: PAPER_INK.ochreWash,
    a: simpA * 0.36,
    fillAlpha: 1,
    main: true,
  });
  g.watercolor([1386, 514, 140, 104], PAPER_INK.ochreWash, {
    a: simpA * 0.28,
    t: Math.max(intro * 0.75, tSimp),
    style: 'wash',
    seed: 373,
    pooling: 0.75,
  });

  // Hand-drawn fountain-pen simplex triangle edges
  g.inkLine([vTop[0], vTop[1], vLeft[0], vLeft[1]], colPhi, {
    st: 2.8,
    a: simpA * 0.94,
    t: Math.max(intro * 0.8, tSimp),
    wobble: 0.8,
    seed: 379,
  });
  g.inkLine([vLeft[0], vLeft[1], vRight[0], vRight[1]], colPhi, {
    st: 2.8,
    a: simpA * 0.94,
    t: Math.max(intro * 0.8, tSimp),
    wobble: 0.8,
    seed: 383,
  });
  g.inkLine([vRight[0], vRight[1], vTop[0], vTop[1]], colPhi, {
    st: 2.8,
    a: simpA * 0.94,
    t: Math.max(intro * 0.8, tSimp),
    wobble: 0.8,
    seed: 389,
  });

  // Vertex labels e1, e2, e3 cleanly separated from coordinate axis arrowheads
  g.tex(`\\textcolor{${ink}}{e_3}`, vTop[0] + 28, vTop[1] - 12, 24, 'formula', {a: simpA * 0.92, ink: 'fountain'});
  g.tex(`\\textcolor{${ink}}{e_1}`, vLeft[0] - 42, vLeft[1] + 24, 24, 'formula', {a: simpA * 0.92, ink: 'fountain'});
  g.tex(`\\textcolor{${ink}}{e_2}`, vRight[0] + 42, vRight[1] + 24, 24, 'formula', {a: simpA * 0.92, ink: 'fountain'});

  // Optimal point phi* on simplex with Lagrange normal vector
  const optX = 1488;
  const optY = 532;
  const optA = Math.max(tSimp * 0.65, tLag);
  if (optA > 0.01) {
    // Soft iso-contour curve tangent to simplex plane
    g.inkBezier([1372, 566], [1428, 492], [1518, 496], [1578, 564], colPrus, {
      st: 2.1,
      a: optA * 0.78,
      t: optA,
      dashed: true,
      seed: 397,
      wetTip: false,
    });
    // Lagrange multiplier normal arrow at phi*
    g.inkLine([optX, optY, optX + 54, optY - 58], colVerm, {
      st: 2.6,
      a: Math.max(tLag, tDeriv) * 0.94,
      t: Math.max(tLag, tDeriv),
      arrow: true,
      seed: 401,
    });
    g.dot(optX, optY, 6.5, colVerm, optA, false, 0);
    g.tex(`\\textcolor{${colVerm}}{\\phi^*}`, optX - 24, optY + 26, 26, 'formula', {a: optA, ink: 'fountain'});
  }

  // Simplex constraint equation below triangle
  g.tex(`\\sum_{j=1}^{k} \\textcolor{${colPhi}}{\\phi_j} = 1, \\quad \\textcolor{${colPhi}}{\\phi_j} \\ge 0`,
    rCx,
    732,
    29,
    'formula',
    {color: ink, a: Math.max(intro * 0.6, tSimp), ink: 'fountain'},
  );

  // Archival footer citation (y = 826 <= 855)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 11.4, pp. 161-162', px + pw - 52, py + ph - 26, 19, 'source', {
    color: sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ===========================================================================
// s25 · s25_when_exact_posterior_breaks (2355f)
// Latent sphere -> Neural decoder g(z; theta) -> Cinema3D warped nonlinear manifold + Coral integral barrier.
// ===========================================================================
function s25WhenExactPosteriorBreaks(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tNeural = on(b, 'neural', 54);
  const tPriorZ = on(b, 'priorZ', 52);
  const tGenX = on(b, 'genX', 68);
  const tNonlin = on(b, 'nonlinear', 56);
  const tIntract = on(b, 'intractable', 26);

  // --- Left (cx = 278, cy = 420): Standard Gaussian Sphere z ~ N(0, I_k) ---
  const lCx = 278;
  const lCy = 418;
  const zA = Math.max(intro * 0.72, tPriorZ);
  for (const [r, al] of [
    [142, 0.24],
    [98, 0.44],
    [54, 0.72],
  ] as const) {
    drawRing(g, lCx, lCy, r, P.cyan, {st: 2.2, a: zA * al, glow: 6, main: true});
  }
  for (const [dx, dy] of S25_LATENT_DOTS) {
    drawGlowDot(g, lCx + dx * 66, lCy + dy * 66, 3.8, P.lightCyan, {a: zA * 0.85, glow: 6});
  }
  g.tex(`\\textcolor{${P.cyan}}{z} \\sim \\mathcal{N}(0, I_k)`, lCx, 610, 28, 'formula', {a: zA});
  g.tex(`\\mathbb{R}^k`, lCx, 224, 28, 'formula', {color: P.lightCyan, a: zA * 0.86});

  // --- Center-Left (x: 472..836): Multi-layer Neural Decoder g(z; theta) ---
  const nnA = Math.max(intro * 0.45, tNeural);
  const pulse = Math.max(tNeural * 0.45, tGenX);
  drawNeuralLayers(g, [500, 616, 732, 846], [3, 5, 5, 4], 418, [160, 290, 260, 210], {
    edgeColor: P.blue,
    nodeColor: P.cyan,
    activeColor: P.lightCyan,
    a: nnA,
    pulse,
    main: true,
  });
  // Connecting forward arrow z -> network -> manifold
  g.line([426, 418, 480, 418], P.cyan, 2.6, nnA * 0.9, true, true, false, 8);
  g.line([868, 418, 956, 418], P.lightCyan, 2.8, nnA * 0.92, true, true, false, 10);

  safeText(g, 'Neural Decoder', 673, 186, 24, 'anchor', {color: P.cyan, a: nnA * 0.95, weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{g(z; \\theta)}`, 673, 228, 30, 'formula', {a: nnA});

  // --- Right (cx = 1405, cy = 410): Cinema 3D Nonlinear Warped Manifold in R^d ---
  const mA = Math.max(intro * 0.55, tNeural * 0.8, tGenX);
  const warpT = clamp(0.18 + 0.82 * Math.max(tGenX * 0.65, tNonlin));
  const yaw = mix(-0.72, -0.46, ease(clamp((b.frame - 240) / 1400)));
  const cam = makeCam3D({
    yaw,
    pitch: 0.42,
    dist: 5.4,
    cx: 1412,
    cy: 430,
    scale: 880,
    target: [0, 0, 0.35],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: -0.35,
    stepX: 0.725,
    stepY: 0.725,
    color: P.blue,
    borderColor: P.axis,
    a: mA * 0.22,
    borderAlpha: mA * 0.48,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [-0.35, 1.35],
    origin: [-1.45, -1.45, -0.35],
    ticks: 3,
    color: P.axis,
    a: mA * 0.68,
    main: true,
  });

  const surfSpecs: Surface3DSpec[] = [
    {
      fn: (u, v) => decoderManifold3D(u, v, warpT),
      uRange: [-1.15, 1.15],
      vRange: [-1.15, 1.15],
      opts: {
        nu: 18,
        nv: 18,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.75,
        a: mA * 0.78,
        shadeStrength: 0.45,
        yMaxScreen: 700,
        main: true,
      },
    },
  ];
  drawSurfaces3D(g, cam, surfSpecs);

  // Isotropic Gaussian noise halos x | z ~ N(g(z; theta), sigma^2 I_d) around manifold samples
  if (tGenX > 0.01) {
    for (const [u, v] of S25_MANIFOLD_ANCHORS) {
      const p3 = decoderManifold3D(u, v, warpT);
      const pr = cam.project(p3);
      if (pr.visible && pr.y < 680) {
        drawRing(g, pr.x, pr.y, 22 * tGenX, P.gold, {st: 1.8, a: tGenX * 0.56, glow: 6});
        drawGlowDot(g, pr.x, pr.y, 5.5, P.gold, {a: tGenX * 0.96, glow: 10});
      }
    }
    g.tex(`x \\mid z \\sim \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{g(z;\\theta)},\\; \\textcolor{${P.gold}}{\\sigma^2 I_d}\\right)`,
      1472,
      646,
      27,
      'formula',
      {a: tGenX},
    );
  }
  g.tex(`\\mathbb{R}^d`, 1764, 198, 28, 'formula', {color: P.purple, a: mA * 0.9});

  // --- Bottom Reverse Inference Path Colliding with Coral Integral Barrier (y = 668..845) ---
  const revA = Math.max(tNonlin * 0.7, tIntract);
  if (revA > 0.01) {
    const revY = 718;
    const barX = 954;
    // Reverse arrow sweeping right -> left until hitting coral barrier
    const arrowTipX = mix(1320, barX + 18, Math.max(tNonlin, tIntract));
    g.bezier([1340, 676], [1260, revY], [1110, revY], [arrowTipX, revY], P.coral, {
      st: 3.4,
      a: revA * 0.95,
      t: Math.max(tNonlin, tIntract),
      arrow: true,
      glow: 12,
      main: true,
    });
    // Dimmed blocked continuation leftward toward z
    g.bezier([barX - 18, revY], [680, revY], [420, revY], [312, 650], P.axis, {
      st: 2.0,
      a: revA * 0.42,
      dashed: true,
      arrow: true,
    });

    // Blazing coral vertical barrier wall + cross (cleanly separated above bottom fraction!)
    g.line([barX, 668, barX, 766], P.coral, 5.0, revA, false, true, false, 18);
    drawCross(g, barX, revY, 16, P.coral, {st: 3.4, a: tIntract, glow: 14});

    safeText(g, 'Intractable Posterior', 636, 682, 24, 'anchor', {
      color: P.coral,
      a: revA,
      weight: 700,
    });
    g.tex(`p(z \\mid x; \\theta) = \\frac{p(x \\mid z; \\theta)\\,p(z)}{\\textcolor{${P.coral}}{\\int p(x \\mid z; \\theta)\\,p(z)\\,dz}}`, 960, 826, 30, 'formula', {
      a: clamp(revA * 1.5),
      write: tNonlin,
      glow: 8,
    });
  }
}

// ===========================================================================
// s26 · s26_variational_family_and_mean_field (2687f)
// Distribution-space KL projection onto tractable family Q + Mean-Field factorization.
// ===========================================================================
function s26VariationalFamilyAndMeanField(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tElbo = on(b, 'elbo', 48);
  const tAnyQ = on(b, 'anyQ', 48);
  const tVarFam = on(b, 'varFam', 56);
  const tMaxElbo = on(b, 'maxElbo', 56);
  const tMeanF = on(b, 'meanField', 56);
  const tFact = on(b, 'factorizes', 56);
  const tBlei = on(b, 'blei', 48);

  // --- Top Eq. (11.20) (y = 92) ---
  if (tMaxElbo > 0.005) {
    g.tex(`\\max_{\\textcolor{${P.green}}{Q \\in \\mathcal{Q}}} \\max_{\\textcolor{${P.cyan}}{\\theta}} \\; \\mathrm{ELBO}(\\textcolor{${P.green}}{Q}, \\textcolor{${P.cyan}}{\\theta})`,
      960,
      94,
      42,
      'formula',
      {a: clamp(tMaxElbo * 1.6), write: tMaxElbo, glow: 10},
    );
  } else if (tElbo > 0.005) {
    // Before Eq 11.20 arrives, wait — use phaseSwap to ensure ZERO overlap!
  }
  const maxStart = cueFrame(b, 'maxElbo');
  const elboIntroOut = offAt(b, maxStart - 34, 28);
  const elboIntroA = Math.max(intro * 0.55, tElbo) * elboIntroOut;
  if (elboIntroA > 0.005) {
    g.tex(`\\ell(\\theta) \\ge \\mathrm{ELBO}(\\textcolor{${P.green}}{Q}, \\theta) \\quad \\forall\\, \\textcolor{${P.green}}{Q}`,
      960,
      94,
      38,
      'formula',
      {a: elboIntroA, glow: 6},
    );
  }

  // --- Left/Center (x: 112..1068, y: 176..820): Distribution-Space Projection onto Q ---
  const mCx = 568;
  const mCy = 556;
  const famA = Math.max(intro * 0.65, tVarFam);

  // Outer translucent emerald variational family manifold Q
  const famPts = variationalFamilyBoundary(mCx, mCy, 368, 198, 96);
  g.poly(famPts, {
    fill: P.green,
    fill2: P.blue,
    line: P.green,
    st: 3.0,
    a: famA * 0.9,
    fillAlpha: 0.16,
    glow: 12,
    main: true,
  });

  // Subtle internal coordinate contours inside Q
  for (const s of [0.72, 0.44]) {
    const innerPts = variationalFamilyBoundary(mCx, mCy, 368 * s, 198 * s, 72);
    g.path([...innerPts, innerPts[0]], P.green, 1.2, famA * 0.28, false, true);
  }

  safeText(g, 'Variational Family', 312, 782, 24, 'anchor', {
    color: P.green,
    a: famA * 0.95,
    weight: 700,
  });
  g.tex(`\\textcolor{${P.green}}{\\mathcal{Q}}`, 288, 636, 44, 'formula', {a: famA, glow: 8});

  // Glowing coral star marking intractable true posterior p_{z|x} outside Q
  const pStarX = 774;
  const pStarY = 250;
  drawStar(g, pStarX, pStarY, 20, 9, P.coral, intro, 16, true);
  g.tex(`\\textcolor{${P.coral}}{p_{z \\mid x}}`, pStarX + 54, pStarY - 4, 34, 'formula', {a: intro, glow: 8});

  // Closest point Q* on upper-right boundary of Q + projection ray
  const qStarX = 716;
  const qStarY = 398;
  const projT = Math.max(tAnyQ * 0.35, tVarFam);
  if (projT > 0.01) {
    const rayEndX = mix(pStarX, qStarX, projT);
    const rayEndY = mix(pStarY, qStarY, projT);
    g.line([pStarX, pStarY, rayEndX, rayEndY], P.gold, 3.0, projT * 0.95, true, true, true, 10);
    g.tex(`D_{\\mathrm{KL}}(\\textcolor{${P.green}}{Q} \\,\\|\\, \\textcolor{${P.coral}}{p_{z \\mid x}})`, 872, 326, 26, 'formula', {
      color: P.gold,
      a: projT * 0.95,
    });
  }

  // Candidate distribution Q gliding smoothly along Q manifold toward Q* (settles completely before meanField!)
  const glideT = ease(clamp((b.frame - cueFrame(b, 'anyQ')) / 620));
  const curQx = mix(404, qStarX, glideT);
  const curQy = mix(574, qStarY, glideT);
  if (glideT > 0.01) {
    g.bezier([404, 574], [516, 480], [622, 434], [qStarX, qStarY], P.lightCyan, {
      st: 2.2,
      a: clamp(glideT * 1.4) * 0.72,
      t: glideT,
      dashed: true,
    });
  }
  drawRing(g, qStarX, qStarY, 15, P.gold, {st: 2.6, a: projT * 0.9, glow: 10});
  drawGlowDot(g, curQx, curQy, 8.5, P.cyan, {a: Math.max(intro * 0.7, tAnyQ), glow: 14, main: true});
  if (glideT > 0.85) {
    g.tex(`\\textcolor{${P.gold}}{Q^*}`, qStarX - 38, qStarY + 34, 32, 'formula', {
      a: ease((glideT - 0.85) / 0.15),
      glow: 8,
    });
  }

  // --- Right (x: 1138..1846, y: 190..826): Mean-Field Factorization ---
  const mfA = Math.max(intro * 0.25, tMeanF);
  const mfCx = 1492;
  safeText(g, 'Mean-Field', mfCx, 206, 25, 'anchor', {
    color: P.lightCyan,
    a: mfA * 0.95,
    weight: 700,
  });

  // Upper: Entangled joint contours fading gently as they decouple into 3 independent 1D marginals
  const jointA = mfA * mix(0.82, 0.34, tFact);
  const jx = mfCx;
  const jy = 336;
  for (const [rx, ry, ang, al] of [
    [130, 56, 0.42, 0.45],
    [82, 34, 0.42, 0.72],
  ] as const) {
    const pts = rotatedEllipsePoints(jx, jy, rx, ry, ang, 64);
    g.poly(pts, {fill: P.purple, line: P.purple, st: 2.0, a: jointA * al, fillAlpha: 0.14, main: true});
  }
  g.tex(`\\textcolor{${P.purple}}{Q_i(z_1, \\dots, z_k)}`, jx, 248, 26, 'formula', {a: mfA * 0.88});

  // Splitting arrows down into independent 1D coordinate Gaussians
  if (tFact > 0.005) {
    const subSpecs: readonly {x: number; col: string; mu: number; sig: number; latex: string}[] = [
      {x: 1252, col: P.cyan, mu: -0.25, sig: 0.62, latex: `\\textcolor{${P.cyan}}{Q_i^1(z_1)}`},
      {x: 1492, col: P.gold, mu: 0.18, sig: 0.72, latex: `\\textcolor{${P.gold}}{Q_i^2(z_2)}`},
      {x: 1732, col: P.green, mu: -0.05, sig: 0.56, latex: `\\textcolor{${P.green}}{Q_i^k(z_k)}`},
    ];

    for (const sp of subSpecs) {
      g.bezier([jx, 396], [jx, 434], [sp.x, 438], [sp.x, 486], sp.col, {
        st: 2.2,
        a: tFact * 0.85,
        t: tFact,
        arrow: true,
        glow: 6,
      });

      const subAx = createAxes2D({
        x0: sp.x - 88,
        y0: 620,
        x1: sp.x + 88,
        y1: 496,
        xRange: [-2.4, 2.4],
        yRange: [0, 0.8],
      });
      g.line([subAx.x0, subAx.y0, subAx.x1, subAx.y0], P.axis, 1.6, tFact * 0.82, false, true);
      drawCurve2D(g, subAx, (x) => gaussianPdf(x, sp.mu, sp.sig), {
        color: sp.col,
        st: 3.2,
        a: tFact * 0.96,
        t: tFact,
        glow: 8,
        main: true,
      });
      g.tex(sp.latex, sp.x, 656, 23, 'formula', {a: tFact});
    }
    // Crisp multiplication dots between independent factors
    g.tex(`\\times`, 1372, 560, 28, 'formula', {color: P.gloss, a: tFact * 0.9});
    g.tex(`\\cdots\\times`, 1612, 560, 24, 'formula', {color: P.gloss, a: tFact * 0.9});

    // Mean-field factorization equation
    g.tex(`Q_i(z) = \\prod_{m=1}^{k} \\textcolor{${P.cyan}}{Q_i^m(z_m)}`,
      mfCx,
      746,
      34,
      'formula',
      {a: clamp(tFact * 1.6), write: tFact, glow: 8},
    );
  }

  // Subtle scholarly citation on Blei et al.
  if (tBlei > 0.01) {
    safeText(g, 'Blei, Kucukelbir & McAuliffe (2017)', 1824, 836, 19, 'source', {
      color: P.gloss,
      a: tBlei * 0.82,
      align: 'right',
    });
  }
}

// ===========================================================================
// s27 · s27_vae_encoder_decoder (2625f)
// Pure geometric vector VAE architecture with g.zoomRibbon streams (ZERO boxes/cards!).
// ===========================================================================
function s27VaeEncoderDecoder(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tVae = on(b, 'vae', 48);
  const tAmort = on(b, 'amortize', 48);
  const tMean = on(b, 'meanNet', 52);
  const tStd = on(b, 'stdNet', 52);
  const tDiag = on(b, 'diagG', 56);
  const tEnc = on(b, 'encoder', 48);
  const tDec = on(b, 'decoder', 56);
  const tSga = on(b, 'jointSga', 60);

  const midY = 412;

  // --- 1. Input Data Vector x^(i) (x = 166) ---
  const inA = Math.max(intro * 0.85, tVae);
  const inYs = [228, 300, 372, 444, 516, 588];
  g.line([166, 210, 166, 606], P.axis, 1.6, inA * 0.5, false, true);
  for (const ny of inYs) {
    drawGlowDot(g, 166, ny, 7.2, P.lightCyan, {a: inA, glow: 8, main: true});
  }
  g.tex(`x^{(i)} \\in \\mathbb{R}^d`, 166, 650, 28, 'formula', {color: P.white, a: inA});

  // --- 2. Twin Amortized Encoder Networks q(x; phi) & v(x; psi) (x: 272..636) ---
  const encA = Math.max(intro * 0.35, tAmort, tMean);
  const stdA = Math.max(intro * 0.35, tAmort * 0.7, tStd);

  // Upper branch: q(x^(i); phi) cyan converging geometric trapezoid stream
  if (encA > 0.01) {
    // Pure geometric trapezoid stream for encoder q(x; phi)
    g.poly(
      [
        [272, 224],
        [636, 260],
        [636, 360],
        [272, 392],
      ],
      {
        fill: P.blue,
        fill2: P.cyan,
        line: P.cyan,
        st: 2.4,
        a: encA * 0.92,
        fillAlpha: 0.16,
        glow: 10,
        main: true,
      },
    );
    drawNeuralLayers(g, [332, 454, 576], [4, 3, 2], 310, [112, 82, 48], {
      edgeColor: P.blue,
      nodeColor: P.cyan,
      activeColor: P.lightCyan,
      a: encA,
      pulse: Math.max(tMean, tEnc),
      main: false,
    });
    g.bezier([184, 326], [228, 318], [244, 312], [272, 310], P.cyan, {
      st: 2.6,
      a: encA * 0.88,
      t: encA,
      arrow: true,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.cyan}}{q(x^{(i)};\\,\\phi)}`, 454, 194, 28, 'formula', {a: encA});
  }

  // Lower branch: v(x^(i); psi) gold converging trapezoid stream
  if (stdA > 0.01) {
    g.poly(
      [
        [272, 434],
        [636, 466],
        [636, 566],
        [272, 602],
      ],
      {
        fill: P.orange,
        fill2: P.gold,
        line: P.gold,
        st: 2.4,
        a: stdA * 0.92,
        fillAlpha: 0.15,
        glow: 10,
        main: true,
      },
    );
    drawNeuralLayers(g, [332, 454, 576], [4, 3, 2], 516, [112, 82, 48], {
      edgeColor: P.orange,
      nodeColor: P.gold,
      activeColor: P.gold,
      a: stdA,
      pulse: Math.max(tStd, tEnc),
      main: false,
    });
    g.bezier([184, 498], [228, 506], [244, 514], [272, 516], P.gold, {
      st: 2.6,
      a: stdA * 0.88,
      t: stdA,
      arrow: true,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.gold}}{v(x^{(i)};\\,\\psi)}`, 454, 636, 28, 'formula', {a: stdA});
  }

  safeText(g, 'Encoder (q, v)', 454, 148, 24, 'anchor', {
    color: P.lightCyan,
    a: Math.max(encA * 0.7, tEnc),
    weight: 700,
  });

  // --- 3. Diagonal Gaussian Latent Bottleneck Q_i & Sample z^(i) (cx = 924) ---
  const latCx = 924;
  const latCy = midY;
  const latA = Math.max(intro * 0.35, tDiag);
  if (latA > 0.01) {
    // Connecting flows from q and v into latent ellipse
    g.bezier([638, 310], [728, 310], [760, latCy - 38], [latCx - 118, latCy - 22], P.cyan, {
      st: 2.6,
      a: latA * 0.9,
      t: latA,
      arrow: true,
      glow: 8,
    });
    g.bezier([638, 516], [728, 516], [760, latCy + 38], [latCx - 118, latCy + 22], P.gold, {
      st: 2.6,
      a: latA * 0.9,
      t: latA,
      arrow: true,
      glow: 8,
    });

    // Axis-aligned diagonal covariance ellipses (diagonal = aligned with coordinate axes!)
    for (const [rx, ry, al] of [
      [112, 78, 0.34],
      [74, 50, 0.68],
    ] as const) {
      const pts = rotatedEllipsePoints(latCx, latCy, rx, ry, 0, 64);
      g.poly(pts, {fill: P.cyan, line: P.gold, st: 2.2, a: latA * al, fillAlpha: 0.14, glow: 8, main: true});
    }
    // Crosshair principal axes showing mean q (cyan) and diagonal std v (gold)
    g.line([latCx - 112, latCy, latCx + 112, latCy], P.gold, 1.8, latA * 0.72, false, false, true);
    g.line([latCx, latCy - 78, latCx, latCy + 78], P.gold, 1.8, latA * 0.72, false, false, true);
    drawGlowDot(g, latCx, latCy, 7.0, P.cyan, {a: latA, glow: 12});
    // Sampled latent code z^(i)
    drawGlowDot(g, latCx + 38, latCy - 22, 6.2, P.white, {a: latA, glow: 12});
    g.tex(`\\textcolor{${P.white}}{z^{(i)}}`, latCx + 68, latCy - 40, 26, 'formula', {a: latA});

    // Top diagonal Gaussian equation
    g.tex(`Q_i = \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{q(x^{(i)};\\phi)},\\; \\mathrm{diag}(\\textcolor{${P.gold}}{v(x^{(i)};\\psi)})^2\\right)`,
      960,
      88,
      34,
      'formula',
      {a: clamp(tDiag * 1.6), write: tDiag > 0.005 ? tDiag : 1, glow: 8},
    );
  }

  // --- 4. Expanding Neural Decoder g(z^(i); theta) (x: 1188..1560) ---
  const decA = Math.max(intro * 0.35, tDec);
  if (decA > 0.01) {
    g.line([latCx + 116, latCy, 1180, latCy], P.green, 2.8, decA * 0.92, true, true, false, 8);
    g.poly(
      [
        [1188, 336],
        [1556, 224],
        [1556, 602],
        [1188, 488],
      ],
      {
        fill: P.blue,
        fill2: P.green,
        line: P.green,
        st: 2.6,
        a: decA * 0.92,
        fillAlpha: 0.16,
        glow: 10,
        main: true,
      },
    );
    drawNeuralLayers(g, [1248, 1372, 1496], [2, 4, 5], midY, [82, 198, 286], {
      edgeColor: P.blue,
      nodeColor: P.green,
      activeColor: P.lightCyan,
      a: decA,
      pulse: tDec,
      main: false,
    });
    safeText(g, 'Decoder g', 1372, 148, 24, 'anchor', {color: P.green, a: decA * 0.95, weight: 700});
    g.tex(`\\textcolor{${P.green}}{g(z^{(i)};\\,\\theta)}`, 1372, 636, 28, 'formula', {a: decA});

    // --- 5. Reconstruction Output x_hat^(i) (x = 1736) ---
    g.line([1562, midY, 1708, midY], P.green, 2.6, decA * 0.9, true, true, false, 8);
    g.line([1736, 210, 1736, 606], P.axis, 1.6, decA * 0.5, false, true);
    for (const ny of inYs) {
      drawGlowDot(g, 1736, ny, 7.2, P.green, {a: decA, glow: 8, main: true});
    }
    g.tex(`\\hat{x}^{(i)}`, 1736, 650, 28, 'formula', {color: P.green, a: decA});
  }

  // --- Bottom Band (y = 700..836): Parallel Joint Stochastic Gradient Ascent on (phi, psi, theta) ---
  if (tSga > 0.005) {
    const railY = 766;
    g.line([360, railY, 1460, railY], P.green, 2.4, tSga * 0.72, false, true, false, 6);
    const ascents: readonly {x: number; latex: string; col: string}[] = [
      {x: 412, latex: `\\textcolor{${P.cyan}}{\\nabla_{\\phi}}`, col: P.cyan},
      {x: 626, latex: `\\textcolor{${P.gold}}{\\nabla_{\\psi}}`, col: P.gold},
      {x: 1372, latex: `\\textcolor{${P.green}}{\\nabla_{\\theta}}`, col: P.green},
    ];
    for (const {x: axX, latex, col} of ascents) {
      const tipY = mix(railY - 12, 672, tSga);
      g.line([axX, railY, axX, tipY], col, 3.2, tSga * 0.95, true, true, false, 10);
      g.tex(latex, axX + 38, 718, 27, 'formula', {a: tSga});
    }
    safeText(g, 'Joint SGA', 960, 722, 24, 'anchor', {color: P.green, a: tSga * 0.96, weight: 700});
    g.tex(`\\max_{\\textcolor{${P.green}}{\\theta},\\,\\textcolor{${P.cyan}}{\\phi},\\,\\textcolor{${P.gold}}{\\psi}} \\; \\mathrm{ELBO}(\\textcolor{${P.green}}{\\theta}, \\textcolor{${P.cyan}}{\\phi}, \\textcolor{${P.gold}}{\\psi})`,
      960,
      822,
      34,
      'formula',
      {a: clamp(tSga * 1.6), write: tSga, glow: 8},
    );
  } else if (tVae > 0.01) {
    safeText(g, 'Kingma & Welling (2013)', 1824, 836, 19, 'source', {
      color: P.gloss,
      a: tVae * 0.76 * offAt(b, cueFrame(b, 'jointSga') - 24, 24),
      align: 'right',
    });
  }
}

// ===========================================================================
// s28 · s28_reparameterization_question (2466f + 180f hold) — QUESTION #2
// Focused VAE backprop graph: theta flows unobstructed; phi, psi hit stochastic wall.
// STRICTLY keep y = 780..1080 clear for (960, 831) 3s golden countdown ring!
// ===========================================================================
function s28ReparameterizationQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tThree = on(b, 'threeGrads', 44);
  const tThetaOk = on(b, 'thetaOk', 52);
  const tPass = on(b, 'passesIn', 62);
  const tPhiWall = on(b, 'phiWall', 52);
  const tWall = on(b, 'wall', 58);
  const tMoves = on(b, 'moves', 50);
  const tQuest = on(b, 'question', 54);

  const midY = 398;

  // --- Forward Computational Graph (y: 196..608, strictly above y = 760!) ---
  const xEnc = 344;
  const yPhi = 256;
  const yPsi = 542;
  const xSample = 890;
  const xDec = 1316;
  const xElbo = 1666;

  // Encoder parameter nodes phi (cyan) & psi (gold)
  const encA = Math.max(intro * 0.85, tThree);
  drawRing(g, xEnc, yPhi, 54, P.cyan, {st: 3.0, a: encA, glow: 10, main: true});
  g.tex(`\\textcolor{${P.cyan}}{q(x;\\phi)}`, xEnc, yPhi, 28, 'formula', {a: encA});
  drawRing(g, xEnc, yPsi, 54, P.gold, {st: 3.0, a: encA, glow: 10, main: true});
  g.tex(`\\textcolor{${P.gold}}{v(x;\\psi)}`, xEnc, yPsi, 28, 'formula', {a: encA});

  // Forward links (q, v) -> stochastic sampling node
  g.bezier([xEnc + 56, yPhi], [570, yPhi], [680, midY - 26], [xSample - 78, midY - 14], P.cyan, {
    st: 2.6,
    a: encA * 0.8,
    arrow: true,
    main: true,
  });
  g.bezier([xEnc + 56, yPsi], [570, yPsi], [680, midY + 26], [xSample - 78, midY + 14], P.gold, {
    st: 2.6,
    a: encA * 0.8,
    arrow: true,
    main: true,
  });

  // Stochastic Sampling Node z^(i) ~ N(q, diag(v)^2) — shifts smoothly from purple to glowing coral wall!
  const [normS, warnS] = crossfade(tPhiWall);
  const sampleR = mix(66, 74, tMoves);
  drawRing(g, xSample, midY, sampleR, P.purple, {st: 3.0, a: intro * normS, glow: 10, main: true});
  drawRing(g, xSample, midY, sampleR, P.coral, {st: 3.8, a: intro * warnS, glow: 18, main: true});
  drawRing(g, xSample, midY, sampleR + 12, P.coral, {st: 2.0, a: tWall * 0.72, glow: 12});

  // Subtle geometric die / stochastic cloud dots inside sampling node
  for (const [dx, dy] of [
    [-22, -22],
    [22, -22],
    [0, 0],
    [-22, 22],
    [22, 22],
  ] as const) {
    g.dot(xSample + dx, midY + dy, 3.2, P.coral, intro * 0.45 * warnS);
  }
  g.tex(`z^{(i)} \\sim Q_i`, xSample, midY, 26, 'formula', {color: P.white, a: intro, glow: 6});

  // Forward links sampling -> decoder -> ELBO
  g.line([xSample + 78, midY, xDec - 62, midY], P.lightCyan, 2.8, intro * 0.85, true, true);
  drawRing(g, xDec, midY, 58, P.green, {st: 3.0, a: intro, glow: 10, main: true});
  g.tex(`\\textcolor{${P.green}}{g(z;\\theta)}`, xDec, midY, 28, 'formula', {a: intro});

  g.line([xDec + 62, midY, xElbo - 62, midY], P.gold, 2.8, intro * 0.85, true, true);
  drawRing(g, xElbo, midY, 58, P.gold, {st: 3.2, a: intro, glow: 14, main: true});
  g.tex(`\\textcolor{${P.gold}}{\\mathrm{ELBO}}`, xElbo, midY, 26, 'formula', {a: intro});

  // --- Top-Right: Unobstructed Emerald Backprop into Decoder theta ---
  if (tThetaOk > 0.005) {
    const bpT = Math.max(tThetaOk * 0.35, tPass);
    g.bezier([xElbo - 18, midY - 68], [1540, 214], [1426, 214], [xDec + 14, midY - 68], P.green, {
      st: 4.0,
      a: tThetaOk,
      t: bpT,
      arrow: true,
      glow: 14,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\nabla_\\theta} \\mathbb{E}_{Q_i}[\\log p(x, z; \\theta)] = \\mathbb{E}_{Q_i}[\\textcolor{${P.green}}{\\nabla_\\theta} \\log p(x, z; \\theta)]`,
      1380,
      128,
      28,
      'formula',
      {a: clamp(tPass * 1.6), write: tPass > 0.005 ? tPass : 1, glow: 8},
    );
  }

  // --- Lower Backprop Path: Coral Gradient Collides with Stochastic Bottleneck Wall ---
  if (tPhiWall > 0.005) {
    const wallX = xSample + 96;
    const hitT = Math.max(tPhiWall * 0.4, tWall);
    g.bezier([xElbo - 18, midY + 68], [1460, 582], [1160, 582], [wallX + 14, 536], P.coral, {
      st: 4.2,
      a: tPhiWall,
      t: hitT,
      arrow: true,
      glow: 16,
      main: true,
    });
    g.tex(`\\textcolor{${P.coral}}{\\nabla_{\\phi,\\psi}}`, 1324, 608, 30, 'formula', {a: tPhiWall, glow: 8});

    // Vertical blazing coral stop-wall + bold X right at stochastic boundary
    g.line([wallX, 296, wallX, 568], P.coral, 5.4, tWall, false, true, false, 18);
    drawCross(g, wallX, 536, 18, P.coral, {st: 3.8, a: tWall, glow: 14});

    // Dead dashed unreachable gradient trails into phi and psi
    g.bezier([xSample - 78, midY + 46], [640, 610], [490, 610], [xEnc + 34, yPsi + 48], P.axis, {
      st: 2.0,
      a: tWall * 0.44,
      dashed: true,
      arrow: true,
    });
    g.bezier([xSample - 78, midY - 46], [640, 186], [490, 186], [xEnc + 34, yPhi - 48], P.axis, {
      st: 2.0,
      a: tWall * 0.44,
      dashed: true,
      arrow: true,
    });

    safeText(g, 'Stochastic Bottleneck', xSample, 224, 24, 'anchor', {
      color: P.coral,
      a: tWall * 0.96,
      weight: 700,
    });
    safeText(g, 'Blocked Gradient', 604, 594, 22, 'anchor', {
      color: P.coral,
      a: tWall * 0.92,
      weight: 700,
    });
  }

  // --- Key Question Inequality cleanly positioned at y = 696 (> 95px above countdown ring at y = 831!) ---
  const ineqA = Math.max(tWall * 0.65, tQuest);
  if (ineqA > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\nabla_{\\phi,\\psi}} \\mathbb{E}_{z \\sim Q_{\\phi,\\psi}}[f(z)] \\;\\textcolor{${P.coral}}{\\neq}\\; \\mathbb{E}_{z \\sim Q_{\\phi,\\psi}}[\\textcolor{${P.coral}}{\\nabla_{\\phi,\\psi}} f(z)]`,
      960,
      700,
      36,
      'formula',
      {a: clamp(ineqA * 1.5), write: tQuest > 0.005 ? tQuest : 1, glow: 10},
    );
  }
}

// ===========================================================================
// s29 · s29_reparameterization_trick_reveal (2868f)
// Stochastic node splits into side-branch xi ~ N(0, I_k) + deterministic +, o -> emerald backprop!
// ===========================================================================
function s29ReparameterizationTrickReveal(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTrick = on(b, 'trick', 48);
  const tId = on(b, 'identity', 48);
  const tMuPlus = on(b, 'muPlus', 52);
  const tRewrite = on(b, 'rewrite', 64);
  const tFixed = on(b, 'fixedNoise', 54);
  const tGrad = on(b, 'gradInside', 74);

  // --- Top Equation (y = 104): Strictly mutually exclusive phaseSwap from 1D Gaussian identity -> Eq. (11.24) ---
  const rwStart = cueFrame(b, 'rewrite');
  const [idOut, rwIn] = phaseSwap(clamp((b.frame - (rwStart - 34)) / 68));
  const idA = Math.max(intro * 0.55, tId, tMuPlus) * idOut;
  if (idA > 0.005) {
    g.tex(`z \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu}, \\textcolor{${P.gold}}{\\sigma}^2) \\;\\Longleftrightarrow\\; z = \\textcolor{${P.cyan}}{\\mu} + \\textcolor{${P.gold}}{\\sigma}\\,\\textcolor{${P.gold}}{\\xi}, \\quad \\textcolor{${P.gold}}{\\xi} \\sim \\mathcal{N}(0, 1)`,
      960,
      104,
      36,
      'formula',
      {a: idA, write: tMuPlus > 0.005 ? tMuPlus : 1, glow: 8},
    );
  }
  if (rwIn > 0.005) {
    g.tex(`z^{(i)} = \\textcolor{${P.cyan}}{q(x^{(i)};\\,\\phi)} + \\textcolor{${P.gold}}{v(x^{(i)};\\,\\psi)} \\odot \\textcolor{${P.gold}}{\\xi^{(i)}}, \\quad \\textcolor{${P.gold}}{\\xi^{(i)}} \\sim \\mathcal{N}(0, I_k)`,
      960,
      104,
      36,
      'formula',
      {a: clamp(rwIn * 1.4), write: tRewrite > 0.005 ? tRewrite : 1, glow: 10},
    );
  }

  // --- Center Computational Graph (x: 150..1760, y: 210..670) ---
  const xEnc = 312;
  const yPhi = 408;
  const yPsi = 594;
  const xMul = 772;
  const yMul = 556;
  const xAdd = 1018;
  const yAdd = 456;
  const xNoise = 772;
  const yNoise = 278;
  const xDec = 1344;
  const xElbo = 1664;

  // Encoder nodes q(x; phi) and v(x; psi)
  drawRing(g, xEnc, yPhi, 54, P.cyan, {st: 3.0, a: intro, glow: 10, main: true});
  g.tex(`\\textcolor{${P.cyan}}{q(x^{(i)};\\phi)}`, xEnc, yPhi, 24, 'formula', {a: intro});
  drawRing(g, xEnc, yPsi, 54, P.gold, {st: 3.0, a: intro, glow: 10, main: true});
  g.tex(`\\textcolor{${P.gold}}{v(x^{(i)};\\psi)}`, xEnc, yPsi, 24, 'formula', {a: intro});

  // Side-branch parameter-free gold noise cloud xi^(i) ~ N(0, I_k) entering from above!
  const noiseA = Math.max(intro * 0.4, tTrick * 0.7, tRewrite, tFixed);
  for (const [r, al] of [
    [68, 0.32],
    [44, 0.72],
  ] as const) {
    drawRing(g, xNoise, yNoise, r, P.gold, {st: 2.2, a: noiseA * al, glow: 10, main: true});
  }
  for (const [dx, dy] of S29_NOISE_DOTS) {
    drawGlowDot(g, xNoise + dx * 32, yNoise + dy * 32, 3.2, P.gold, {a: noiseA * 0.85, glow: 6});
  }
  g.tex(`\\textcolor{${P.gold}}{\\xi^{(i)}} \\sim \\mathcal{N}(0, I_k)`, xNoise + 196, yNoise, 28, 'formula', {
    a: noiseA,
    glow: 6,
  });
  safeText(g, 'Re-Parameterization', 312, 232, 24, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.65, tTrick),
    weight: 700,
  });

  // Deterministic arithmetic nodes: elementwise multiply (odot) & add (+)
  const detA = Math.max(intro * 0.45, tRewrite);
  drawRing(g, xMul, yMul, 38, P.green, {st: 3.2, a: detA, glow: 12, main: true});
  g.tex(`\\textcolor{${P.green}}{\\odot}`, xMul, yMul, 38, 'formula', {a: detA});

  drawRing(g, xAdd, yAdd, 38, P.green, {st: 3.2, a: detA, glow: 12, main: true});
  g.tex(`\\textcolor{${P.green}}{+}`, xAdd, yAdd, 38, 'formula', {a: detA});

  // Forward deterministic data wires
  g.line([xNoise, yNoise + 70, xMul, yMul - 42], P.gold, 2.8, noiseA * 0.9, true, true, false, 8);
  g.bezier([xEnc + 56, yPsi], [520, yPsi], [610, yMul + 10], [xMul - 42, yMul + 6], P.gold, {
    st: 2.8,
    a: detA * 0.9,
    arrow: true,
    glow: 6,
  });
  g.bezier([xMul + 40, yMul - 12], [876, yMul - 22], [932, yAdd + 32], [xAdd - 38, yAdd + 14], P.lightCyan, {
    st: 2.8,
    a: detA * 0.9,
    arrow: true,
    glow: 6,
  });
  g.bezier([xEnc + 56, yPhi], [620, yPhi], [810, yAdd - 16], [xAdd - 42, yAdd - 8], P.cyan, {
    st: 2.8,
    a: detA * 0.9,
    arrow: true,
    glow: 6,
  });

  // Decoder & ELBO nodes on right
  g.line([xAdd + 42, yAdd, xDec - 62, yAdd], P.lightCyan, 3.0, intro * 0.92, true, true, false, 8);
  g.tex(`z^{(i)}`, 1176, yAdd - 30, 26, 'formula', {color: P.white, a: detA});

  drawRing(g, xDec, yAdd, 58, P.green, {st: 3.0, a: intro, glow: 10, main: true});
  g.tex(`\\textcolor{${P.green}}{g(z;\\theta)}`, xDec, yAdd, 28, 'formula', {a: intro});

  g.line([xDec + 62, yAdd, xElbo - 62, yAdd], P.gold, 2.8, intro * 0.9, true, true);
  drawRing(g, xElbo, yAdd, 58, P.gold, {st: 3.2, a: intro, glow: 14, main: true});
  g.tex(`\\textcolor{${P.gold}}{\\mathrm{ELBO}}`, xElbo, yAdd, 26, 'formula', {a: intro});

  // --- UNBLOCKED Luminous Emerald Backpropagation Flowing Straight Through + and o into phi and psi! ---
  if (tGrad > 0.005) {
    const seg1 = ease(clamp(tGrad * 2.2));
    const seg2 = ease(clamp((tGrad - 0.36) * 2.0));
    const seg3 = ease(clamp((tGrad - 0.52) * 2.1));

    // ELBO -> Decoder -> (+)
    g.bezier([xElbo - 24, yAdd + 62], [1486, 616], [1200, 616], [xAdd + 28, yAdd + 44], P.green, {
      st: 4.4,
      a: tGrad,
      t: seg1,
      arrow: true,
      glow: 16,
      main: true,
    });
    // (+) -> q(x; phi) directly (upper smooth emerald arc)
    g.bezier([xAdd - 24, yAdd - 40], [820, 356], [560, 356], [xEnc + 44, yPhi - 34], P.green, {
      st: 4.2,
      a: tGrad,
      t: seg2,
      arrow: true,
      glow: 16,
      main: true,
    });
    // (+) -> (odot) -> v(x; psi) directly (lower smooth emerald arc, bypassing xi!)
    g.bezier([xAdd - 24, yAdd + 44], [912, 650], [600, 676], [xEnc + 48, yPsi + 36], P.green, {
      st: 4.2,
      a: tGrad,
      t: seg3,
      arrow: true,
      glow: 16,
      main: true,
    });

    safeText(g, 'Differentiable Path', 1344, 652, 24, 'anchor', {
      color: P.green,
      a: seg2 * 0.96,
      weight: 700,
    });

    // Bottom Unbiased Gradient Estimator Eq. (11.25) (y = 790)
    g.tex(`\\textcolor{${P.green}}{\\nabla_{\\phi,\\psi}} \\mathbb{E}_{\\xi \\sim \\mathcal{N}(0,I_k)}[f(q + v \\odot \\xi)] = \\mathbb{E}_{\\xi \\sim \\mathcal{N}(0,I_k)}[\\textcolor{${P.green}}{\\nabla_{\\phi,\\psi}} f(q + v \\odot \\xi)]`,
      960,
      792,
      32,
      'formula',
      {a: clamp(seg2 * 1.6), write: seg2 > 0.005 ? seg2 : 1, glow: 10},
    );
  }
}

// ===========================================================================
// s30 · s30_bridge_probabilistic_to_pca (2798f)
// Geometric pivot: left probabilistic density lineage dims -> light beam sweeps right -> 3D PCA plane!
// ===========================================================================
function s30BridgeProbabilisticToPca(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tJensen = on(b, 'jensen', 48);
  const tEm = on(b, 'em', 48);
  const tGmm = on(b, 'gmm', 48);
  const tVae = on(b, 'vae', 52);
  const tProb = on(b, 'probModel', 48);
  const tDrop = on(b, 'dropProb', 66);
  const tGeom = on(b, 'geometric', 78);
  const tSub = on(b, 'subspace', 74);

  // --- Left Half (x: 108..856, y: 150..800): Probabilistic Density Lineage (ELBO -> EM -> GMM -> VAE) ---
  const leftDim = mix(1, 0.28, tDrop);
  safeText(g, 'Probabilistic Models', 468, 152, 25, 'anchor', {
    color: P.gold,
    a: intro * leftDim * 0.95,
    weight: 700,
  });

  // Smooth ascending spine connecting the 4 probabilistic milestones
  const nodes: readonly [number, number, string, string, number][] = [
    [224, 650, 'ELBO', P.cyan, Math.max(intro * 0.65, tJensen)],
    [388, 514, 'EM', P.blue, Math.max(intro * 0.45, tEm)],
    [556, 396, 'GMM', P.gold, Math.max(intro * 0.4, tGmm)],
    [728, 286, 'VAE', P.purple, Math.max(intro * 0.35, tVae)],
  ];

  // Spine curves
  for (let i = 0; i < nodes.length - 1; i++) {
    const [x0, y0, , col0, a0] = nodes[i];
    const [x1, y1, , , a1] = nodes[i + 1];
    const segA = Math.min(a0, a1) * leftDim;
    if (segA > 0.01) {
      g.line([x0 + 46, y0 - 28, x1 - 46, y1 + 28], col0, 2.6, segA * 0.85, true, true, false, 6);
    }
  }

  // Milestone density-ring emblems
  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny, name, col, na] = nodes[i];
    const a = na * leftDim;
    if (a <= 0.005) continue;
    const pts = rotatedEllipsePoints(nx, ny, 56, 38, -0.32, 48);
    g.poly(pts, {fill: col, line: col, st: 2.2, a: a * 0.9, fillAlpha: 0.14, glow: 8, main: true});
    safeText(g, name, nx, ny, 23, 'anchor', {color: P.white, a, weight: 700});
  }

  // Probabilistic joint density signature below left arc
  const probA = Math.max(intro * 0.35, tProb) * leftDim;
  if (probA > 0.005) {
    g.tex(`p(x, z; \\theta)`, 468, 766, 34, 'formula', {color: P.gold, a: probA, glow: 6});
  }

  // --- Right Half (x: 960..1846, y: 140..816): Cinema 3D Correlated Cloud -> Razor-Sharp 2D Linear Subspace ---
  const rightA = Math.max(intro * 0.45, tGmm * 0.55, tDrop * 0.85, tGeom);
  const yaw = mix(-0.78, -0.44, ease(clamp((b.frame - 1800) / 820)));
  const cam = makeCam3D({
    yaw,
    pitch: 0.38,
    dist: 5.4,
    cx: 1396,
    cy: 452,
    scale: 810,
    target: [0, 0, 0.18],
  });

  safeText(g, 'Linear Subspace', 1396, 152, 25, 'anchor', {
    color: P.cyan,
    a: Math.max(tGeom * 0.85, tSub) * 0.96,
    weight: 700,
  });

  // Subtle 3D reference axes
  drawAxes3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    zRange: [-0.65, 1.15],
    origin: [-1.35, -1.35, -0.65],
    ticks: 3,
    color: P.axis,
    a: rightA * 0.55,
    main: true,
  });

  // Soft probabilistic density halos around cloud that get stripped away as geometric beam sweeps right
  const haloA = rightA * mix(0.42, 0, tGeom);
  if (haloA > 0.01) {
    const hPts1 = rotatedEllipsePoints(1396, 468, 250, 148, -0.35, 64);
    const hPts2 = rotatedEllipsePoints(1396, 468, 160, 92, -0.35, 64);
    g.poly(hPts1, {fill: P.gold, line: P.gold, st: 1.6, a: haloA * 0.55, fillAlpha: 0.1, main: false});
    g.poly(hPts2, {fill: P.gold, line: P.gold, st: 1.8, a: haloA * 0.85, fillAlpha: 0.14, main: false});
  }

  // Razor-sharp 2D linear principal subspace slicing through the 3D cloud
  const planeReveal = Math.max(tGeom * 0.45, tSub);
  if (planeReveal > 0.01) {
    const uSpan = mix(0.25, 1.48, planeReveal);
    const vSpan = mix(0.25, 1.12, planeReveal);
    const surf: Surface3DSpec[] = [
      {
        fn: (u, v) => pcaPlanePoint(u, v),
        uRange: [-uSpan, uSpan],
        vRange: [-vSpan, vSpan],
        opts: {
          nu: 10,
          nv: 10,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.9,
          a: planeReveal * 0.46,
          shadeStrength: 0.28,
          yMaxScreen: 760,
          main: true,
        },
      },
    ];
    drawSurfaces3D(g, cam, surf);

    // Crisp luminous plane perimeter frame
    const corners: Vec3[] = [
      pcaPlanePoint(-uSpan, -vSpan),
      pcaPlanePoint(uSpan, -vSpan),
      pcaPlanePoint(uSpan, vSpan),
      pcaPlanePoint(-uSpan, vSpan),
      pcaPlanePoint(-uSpan, -vSpan),
    ];
    drawCurve3D(g, cam, corners, P.cyan, {st: 2.8, a: planeReveal * 0.95, glow: 12, main: true});

    // Principal basis vectors u_1 (gold) & u_2 (emerald)
    const o3 = cam.project(pcaPlanePoint(0, 0));
    const u1Tip = cam.project([
      PCA_U1[0] * 1.25 * planeReveal,
      PCA_U1[1] * 1.25 * planeReveal,
      0.18 + PCA_U1[2] * 1.25 * planeReveal,
    ]);
    const u2Tip = cam.project([
      PCA_U2[0] * 0.95 * planeReveal,
      PCA_U2[1] * 0.95 * planeReveal,
      0.18 + PCA_U2[2] * 0.95 * planeReveal,
    ]);
    if (o3.visible && u1Tip.visible) {
      g.line([o3.x, o3.y, u1Tip.x, u1Tip.y], P.gold, 3.8, planeReveal, true, true, false, 12);
      g.tex(`\\textcolor{${P.gold}}{u_1}`, u1Tip.x + 24, u1Tip.y - 12, 28, 'formula', {a: planeReveal});
    }
    if (o3.visible && u2Tip.visible) {
      g.line([o3.x, o3.y, u2Tip.x, u2Tip.y], P.green, 3.4, planeReveal, true, true, false, 10);
      g.tex(`\\textcolor{${P.green}}{u_2}`, u2Tip.x - 26, u2Tip.y - 14, 28, 'formula', {a: planeReveal});
    }
  }

  // 3D correlated point cloud + orthogonal projection lines onto the subspace
  for (const pt of S30_PCA_CLOUD) {
    const pr = cam.project(pt.p3);
    const pj = cam.project(pt.proj3);
    if (!pr.visible || pr.y > 760) continue;
    if (tSub > 0.01 && pj.visible && pj.y <= 760) {
      g.line([pr.x, pr.y, pj.x, pj.y], P.gold, 1.35, tSub * 0.62, false, false, true);
      g.dot(pj.x, pj.y, 2.8, P.cyan, tSub * 0.85);
    }
    drawGlowDot(g, pr.x, pr.y, 4.4, P.lightCyan, {a: rightA * 0.92, glow: 8, main: true});
  }

  // Sweeping vertical luminous light beam pivoting across the divide (fades cleanly to 0 before settled window!)
  const beamWindow = on(b, 'geometric', 32) * offAt(b, cueFrame(b, 'subspace') + 15, 42);
  if (beamWindow > 0.005) {
    const beamX = mix(920, 1780, ease(clamp((b.frame - cueFrame(b, 'geometric')) / 340)));
    g.line([beamX, 176, beamX, 768], P.lightCyan, 4.0, beamWindow * 0.88, false, false, false, 22);
  }

  // Subspace formula below right 3D stage (y = 796)
  if (tSub > 0.005) {
    g.tex(`\\mathrm{span}(\\textcolor{${P.gold}}{u_1}, \\textcolor{${P.green}}{u_2}) \\subset \\mathbb{R}^d`,
      1396,
      798,
      32,
      'formula',
      {a: clamp(tSub * 1.6), write: tSub, glow: 8},
    );
  }
}

// ===========================================================================
// Scene Dispatch Table for Act 3 (s21..s30)
// ===========================================================================
const scenes: Record<string, Draw> = {
  s21_gmm_estep_bayes: s21GmmEstepBayes,
  s22_multivariate_gaussian_mstep: s22MultivariateGaussianMstep,
  s23_mean_and_covariance_updates: s23MeanAndCovarianceUpdates,
  s24_gmm_mstep_plate: s24GmmMstepPlate,
  s25_when_exact_posterior_breaks: s25WhenExactPosteriorBreaks,
  s26_variational_family_and_mean_field: s26VariationalFamilyAndMeanField,
  s27_vae_encoder_decoder: s27VaeEncoderDecoder,
  s28_reparameterization_question: s28ReparameterizationQuestion,
  s29_reparameterization_trick_reveal: s29ReparameterizationTrickReveal,
  s30_bridge_probabilistic_to_pca: s30BridgeProbabilisticToPca,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
