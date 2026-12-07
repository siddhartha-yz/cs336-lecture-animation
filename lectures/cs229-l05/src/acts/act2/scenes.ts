// Act 2 (l05_11..l05_20): Multivariate Gaussian N(mu, Sigma) — True 3Blue1Brown v4 Pure-English Standard.
// Zero on-screen CJK, zero bilingualAnchor banners, zero idle breatheCam/sin jitter, 60-frame static shimmer = 0.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  drawBracket,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  drawContourPlot2D,
  drawCovMatrix2x2,
  drawCrosshair,
  drawGaussianBell3D,
  eigen2x2,
  ellipsePoints,
  fmtNum,
  gaussian2D,
  type Cov2,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

/** Ultra-sparse 1–3 word pure-English entity label (True 3B1B v4). */
function tag(
  g: Stage,
  text: string,
  x: number,
  y: number,
  a: number,
  color: string = P.gloss,
  {size = 23, align = 'center' as 'left' | 'center' | 'right', weight = 400 as 400 | 700} = {},
) {
  if (a <= 0.005) return;
  g.text(text, x, y, size, 'anchor', {color, a, align, weight});
}

// ---------------------------------------------------------------------------
// s01 (#11): l05_11_multivariate_gaussian_def (2856f)
// 1D Gaussian bell sweeps 360 deg into a 3D Multivariate Gaussian hill + N(mu, Sigma)
// ---------------------------------------------------------------------------
function s11MultivariateGaussianDef(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const sweepT = on(b, 'sweep', 220); // 864..1084 -> settled long before stableFrame 1373
  const orbitT = on(b, 'notation', 150); // 1812..1962 -> finite smooth 3D orbit
  const notationW = on(b, 'notation', 54); // 1812..1866
  const muW = on(b, 'mu', 48); // 2298..2346
  const sigmaW = on(b, 'sigma', 48); // 2544..2592
  const psdW = on(b, 'psd', 48); // 2700..2748 -> settled before stableFrame 2800

  // Smooth bounded camera transition from 1D profile elevation into 3D perspective stage (0 idle drift)
  const cam = makeCam3D({
    yaw: mix(-0.08, -0.58, sweepT) - 0.34 * orbitT,
    pitch: mix(0.06, 0.44, sweepT),
    dist: 10.6,
    cx: 555,
    cy: 470,
    scale: 1040,
    target: [0, 0, 0.72],
  });

  // Base grid fades in as we elevate into 2D domain
  if (sweepT > 0.02) {
    drawGrid3D(g, cam, {
      xRange: [-2.8, 2.8],
      yRange: [-2.8, 2.8],
      z: 0,
      stepX: 0.933,
      stepY: 0.933,
      color: P.blue,
      borderColor: P.cyan,
      a: 0.24 * sweepT * intro,
      borderAlpha: 0.56 * sweepT * intro,
      st: 1.1,
      main: true,
    });
  }

  // 3D axes (x-axis visible from start, y-axis grows with sweep)
  drawAxes3D(g, cam, {
    xRange: [-2.9, 3.1],
    yRange: [-2.9 * Math.max(0.02, sweepT), 3.1 * Math.max(0.02, sweepT)],
    zRange: [0, 2.45],
    origin: [0, 0, 0],
    ticks: 5,
    tickSize: 0.13,
    color: P.gloss,
    a: 0.68 * intro,
    st: 2.0,
    main: true,
  });

  // Sweeping 360-degree surface of revolution (polar coordinates r, theta)
  const thetaSpan = Math.PI * 2 * sweepT;
  if (thetaSpan > 0.04) {
    const zHeight = (r: number) => 2.15 * Math.exp(-0.5 * r * r);
    drawSurface3D(
      g,
      cam,
      (r, th): Vec3 => [r * Math.cos(th), r * Math.sin(th), zHeight(r)],
      [0.06, 2.7],
      [0, thetaSpan],
      {
        nu: 16,
        nv: 28,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.6,
        a: 0.78 * intro * clamp(sweepT * 2.2),
        shadeStrength: 0.52,
        yMaxScreen: 855,
        opacityFn: (r, _th, _z, shade) => {
          const rel = Math.exp(-0.35 * r * r);
          return clamp(0.8 * intro * shade * (0.14 + 0.86 * rel));
        },
        main: true,
      },
    );

    // Sweeping golden base contour rings at r = 1.0 and r = 1.75
    for (const [rRing, col, st, ga] of [
      [1.0, P.gold, 2.3, 0.85],
      [1.75, P.cyan, 1.6, 0.52],
    ] as const) {
      const ringPts: Vec3[] = [];
      const segs = 56;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * thetaSpan;
        ringPts.push([rRing * Math.cos(ang), rRing * Math.sin(ang), 0.015]);
      }
      drawCurve3D(g, cam, ringPts, col, {
        st,
        a: ga * intro * clamp(sweepT * 2),
        glow: col === P.gold ? 8 : 0,
      });
    }
  }

  // Hero 1D cyan bell profile (rotates at the leading edge of the sweep)
  const profileAngle = thetaSpan;
  const bellPts: Vec3[] = [];
  for (let i = 0; i <= 64; i++) {
    const s = mix(-2.75, 2.75, i / 64);
    const z = 2.15 * Math.exp(-0.5 * s * s);
    bellPts.push([s * Math.cos(profileAngle), s * Math.sin(profileAngle), z + 0.02]);
  }
  drawCurve3D(g, cam, bellPts, P.cyan, {st: 3.4, a: 0.96 * intro, glow: 12, main: true});
  if (sweepT < 0.98) {
    const refPts: Vec3[] = [];
    for (let i = 0; i <= 64; i++) {
      const s = mix(-2.75, 2.75, i / 64);
      refPts.push([s, 0, 2.15 * Math.exp(-0.5 * s * s) + 0.02]);
    }
    drawCurve3D(g, cam, refPts, P.lightCyan, {
      st: 2.2,
      a: 0.45 * intro * (1 - sweepT * 0.5),
      dashed: true,
    });
  }

  // Glowing summit beacon
  const peakP = cam.project([0, 0, 2.19]);
  if (peakP.visible) {
    drawGlowDot(g, peakP.x, peakP.y, 5.4, P.gold, {a: 0.92 * intro, glow: 12});
  }

  // Axis labels on 3D stage
  const pZ1 = cam.project([3.28, 0, 0]);
  const pZ2 = cam.project([0, 3.28, 0]);
  const pPz = cam.project([0, 0, 2.66]);
  if (pZ1.visible) g.tex('z_1', pZ1.x, pZ1.y, 26, 'formula', {color: P.gloss, a: 0.9 * intro});
  if (pZ2.visible && sweepT > 0.25) {
    g.tex('z_2', pZ2.x, pZ2.y, 26, 'formula', {
      color: P.gloss,
      a: 0.9 * intro * ease((sweepT - 0.25) / 0.5),
    });
  }
  if (pPz.visible && pPz.y > 54) {
    g.tex('p(z)', pPz.x, pPz.y, 25, 'formula', {color: P.lightCyan, a: 0.9 * intro});
  }

  // Right-side symbolic definition column (clean pure black velvet space, x = 1380)
  const rx = 1380;

  // Before notation cue: calm 1D Gaussian formula preview -> phaseSwap cleanly into n-D notation
  const [oneDA] = phaseSwap(on(b, 'notation', 34, -34));
  if (oneDA > 0.01) {
    g.tex(`z \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu},\\, \\textcolor{${P.gold}}{\\sigma^2})`, rx, 265, 48, 'formula', {
      color: P.white,
      a: intro * oneDA * 0.9,
      glow: 6,
    });
    g.line([rx - 180, 314, rx + 180, 314], P.axis, 1.5, 0.48 * intro * oneDA, false, true);
    tag(g, '1D Gaussian', rx, 352, intro * oneDA * 0.85, P.lightCyan);
  }

  // Main n-D multivariate notation
  if (notationW > 0.005) {
    g.tex(`z \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu},\\, \\textcolor{${P.gold}}{\\Sigma})`, rx, 250, 54, 'formula', {
      color: P.white,
      a: 0.98,
      write: notationW,
      glow: 10,
    });
    g.line([rx - 220, 314, rx + 220, 314], P.axis, 1.5, 0.55 * notationW, false, true);
  }

  // Parameter 1: Mean vector mu in R^n
  if (muW > 0.005) {
    drawGlowDot(g, rx - 210, 418, 6.5, P.cyan, {a: muW, glow: 12, main: true});
    g.tex(`\\textcolor{${P.cyan}}{\\mu} \\in \\mathbb{R}^n`, rx - 175, 418, 42, 'formula', {
      color: P.white,
      a: 0.96,
      align: 'left',
      write: muW,
    });
    tag(g, 'Mean', rx - 175, 472, muW * 0.86, P.cyan, {align: 'left'});
  }

  // Parameter 2: Covariance matrix Sigma in R^(n x n), symmetric PSD
  if (sigmaW > 0.005) {
    drawGlowDot(g, rx - 210, 578, 6.5, P.gold, {a: sigmaW, glow: 12, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\Sigma} \\in \\mathbb{R}^{n \\times n}`, rx - 175, 578, 42, 'formula', {
      color: P.white,
      a: 0.96,
      align: 'left',
      write: sigmaW,
    });
    tag(g, 'Covariance', rx - 175, 632, sigmaW * 0.86, P.gold, {align: 'left'});
  }

  // Symmetric & PSD property
  if (psdW > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\Sigma^T = \\Sigma}, \\quad \\textcolor{${P.gold}}{\\Sigma \\succeq 0}`, rx - 175, 726, 36, 'formula', {
      color: P.white,
      a: 0.96,
      align: 'left',
      write: psdW,
      glow: 8,
    });
    tag(g, 'Symmetric PSD', rx - 175, 778, psdW * 0.84, P.gloss, {align: 'left', size: 22});
  }
}

// ---------------------------------------------------------------------------
// s02 (#12): l05_12_mean_and_covariance_matrix (2440f)
// Expected value E[z]=mu, Cov(z) outer-product definition & expanded form = Sigma
// ---------------------------------------------------------------------------
function s12MeanAndCovarianceMatrix(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const meanW = on(b, 'mean', 48); // 450..498
  const covW = on(b, 'cov', 56); // 942..998
  const outerT = on(b, 'outer', 54); // 1362..1416
  const expandW = on(b, 'expand', 56); // 1896..1952
  const sigmaT = on(b, 'sigmaEq', 48); // 2214..2262 -> settled well before stableFrame 2340

  // Opening distribution anchor at top-left
  g.tex(`z \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu},\\, \\textcolor{${P.gold}}{\\Sigma})`, 300, 128, 36, 'formula', {
    color: P.gloss,
    a: intro * mix(0.92, 0.52, meanW),
  });

  // Row 1: E[z] = mu
  if (meanW > 0.005) {
    g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{z}] = \\textcolor{${P.cyan}}{\\mu}`, 960, 128, 46, 'formula', {
      color: P.white,
      a: 0.98,
      write: meanW,
      glow: 8 * (1 - covW * 0.5),
    });
    tag(g, 'Mean', 1480, 128, meanW * 0.84, P.cyan);
  }

  // Row 2: Standard covariance definition (outer product expectation)
  if (covW > 0.005) {
    g.tex(`\\operatorname{Cov}(z) = \\mathbb{E}\\!\\left[(\\textcolor{${P.cyan}}{z} - \\mathbb{E}[z])(\\textcolor{${P.cyan}}{z} - \\mathbb{E}[z])^T\\right]`, 960, 244, 40, 'formula', {
      color: P.white,
      a: 0.98,
      write: covW,
      glow: 6 * outerT * (1 - expandW * 0.5),
    });
  }

  // Row 3: Expanded equivalent identity = E[zz^T] - (E[z])(E[z])^T = Sigma
  if (expandW > 0.005) {
    g.tex(`= \\mathbb{E}[\\textcolor{${P.cyan}}{z}\\textcolor{${P.cyan}}{z}^T] - (\\mathbb{E}[z])(\\mathbb{E}[z])^T = \\textcolor{${P.gold}}{\\Sigma}`, 960, 348, 40, 'formula', {
      color: P.white,
      a: 0.98,
      write: expandW,
      glow: 10 * sigmaT,
    });
  }

  // Subtle horizontal divider separating symbolic equations from geometric apparatus
  g.line([210, 412, 1710, 412], P.axis, 1.3, 0.36 * intro, false, true);

  // Lower visual apparatus (always present from intro, progressively illuminating)
  const stageY = 612;

  // Left: Outer Product geometry (n x 1) * (1 x n) -> (n x n)
  const colX = 300;
  const vecA = intro * mix(0.68, 1.0, outerT);
  drawBracket(g, colX - 46, stageY - 82, stageY + 82, 'left', {color: P.cyan, st: 2.5, a: vecA, hook: 12, main: true});
  drawBracket(g, colX + 46, stageY - 82, stageY + 82, 'right', {color: P.cyan, st: 2.5, a: vecA, hook: 12, main: true});
  g.gradRect([colX - 32, stageY - 64, 64, 54], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 1.4, a: 0.28 * vecA, glow: 6 * outerT, main: true});
  g.gradRect([colX - 32, stageY + 10, 64, 54], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 1.4, a: 0.28 * vecA, glow: 6 * outerT, main: true});
  g.tex(`\\Delta z_1`, colX, stageY - 37, 24, 'formula', {color: P.white, a: vecA});
  g.tex(`\\Delta z_2`, colX, stageY + 37, 24, 'formula', {color: P.white, a: vecA});

  g.tex('\\cdot', colX + 86, stageY, 34, 'formula', {color: P.gloss, a: vecA});

  const rowX = 528;
  drawBracket(g, rowX - 96, stageY - 40, stageY + 40, 'left', {color: P.lightCyan, st: 2.5, a: vecA, hook: 12, main: true});
  drawBracket(g, rowX + 96, stageY - 40, stageY + 40, 'right', {color: P.lightCyan, st: 2.5, a: vecA, hook: 12, main: true});
  g.gradRect([rowX - 80, stageY - 26, 72, 52], P.lightCyan, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.4, a: 0.24 * vecA, main: true});
  g.gradRect([rowX + 8, stageY - 26, 72, 52], P.lightCyan, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.4, a: 0.24 * vecA, main: true});
  g.tex(`\\Delta z_1`, rowX - 44, stageY, 23, 'formula', {color: P.white, a: vecA});
  g.tex(`\\Delta z_2`, rowX + 44, stageY, 23, 'formula', {color: P.white, a: vecA});

  g.tex(`\\Delta z = z - \\mu`, 415, stageY + 126, 25, 'formula', {color: P.lightCyan, a: vecA * 0.9});
  tag(g, 'Outer Product', 415, 792, vecA * 0.84, P.cyan);

  // Luminous flow arrow from outer product to 2x2 Covariance Matrix heatmap
  const flowA = intro * mix(0.45, 0.95, outerT);
  g.bezier([644, stageY], [700, stageY - 24], [740, stageY - 24], [790, stageY], P.gold, {
    st: 2.8,
    a: flowA,
    t: mix(0.35, 1, clamp(intro * 0.5 + outerT * 0.7)),
    arrow: true,
    glow: 10 * outerT,
  });
  g.tex('\\mathbb{E}[\\cdot]', 716, stageY - 44, 24, 'formula', {color: P.gold, a: flowA});

  // Center: 2x2 Covariance Matrix Heatmap (gradRect cells + math brackets)
  const matCx = 1040;
  const cw = 158;
  const ch = 76;
  const gap = 14;
  const mx0 = matCx - (cw + gap * 0.5);
  const my0 = stageY - (ch + gap * 0.5);
  const matA = intro * mix(0.75, 1.0, covW);

  // Diagonal cells (Var)
  g.gradRect([mx0, my0, cw, ch], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 1.8, a: 0.3 * matA, glow: 10 * sigmaT, main: true});
  g.gradRect([mx0 + cw + gap, my0 + ch + gap, cw, ch], P.cyan, P.blue, {dir: 'y', line: P.cyan, st: 1.8, a: 0.3 * matA, glow: 10 * sigmaT, main: true});
  // Off-diagonal cells (Cov)
  g.gradRect([mx0 + cw + gap, my0, cw, ch], P.gold, P.orange, {dir: 'y', line: P.gold, st: 1.8, a: 0.28 * matA, glow: 10 * sigmaT, main: true});
  g.gradRect([mx0, my0 + ch + gap, cw, ch], P.gold, P.orange, {dir: 'y', line: P.gold, st: 1.8, a: 0.28 * matA, glow: 10 * sigmaT, main: true});

  g.tex(`\\operatorname{Var}(z_1)`, mx0 + cw * 0.5, my0 + ch * 0.5, 25, 'formula', {color: P.white, a: matA});
  g.tex(`\\operatorname{Cov}(z_1, z_2)`, mx0 + cw + gap + cw * 0.5, my0 + ch * 0.5, 22, 'formula', {color: P.gold, a: matA});
  g.tex(`\\operatorname{Cov}(z_2, z_1)`, mx0 + cw * 0.5, my0 + ch + gap + ch * 0.5, 22, 'formula', {color: P.gold, a: matA});
  g.tex(`\\operatorname{Var}(z_2)`, mx0 + cw + gap + cw * 0.5, my0 + ch + gap + ch * 0.5, 25, 'formula', {color: P.white, a: matA});

  drawBracket(g, mx0 - 18, my0 - 10, my0 + ch * 2 + gap + 10, 'left', {color: P.white, st: 2.8, a: matA, hook: 14, main: true});
  drawBracket(g, mx0 + cw * 2 + gap + 18, my0 - 10, my0 + ch * 2 + gap + 10, 'right', {color: P.white, st: 2.8, a: matA, hook: 14, main: true});

  if (sigmaT > 0.02) {
    const sy = my0 + ch * 2 + gap + 24;
    g.line([mx0 + cw * 0.5, sy, mx0 + cw * 1.5 + gap, sy], P.gold, 1.8, 0.52 * sigmaT, false, false, true, 6);
  }
  tag(g, 'Symmetric 2×2', matCx, 792, matA * 0.88, P.gold);

  // Right: 1D Variance -> nD Covariance Matrix generalization visual
  const rx = 1545;
  const genA = intro * mix(0.42, 0.96, sigmaT);
  const bellPts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = mix(-2.6, 2.6, i / 48);
    bellPts.push([rx + u * 44, 540 - 64 * Math.exp(-0.5 * u * u)]);
  }
  g.line([rx - 122, 542, rx + 122, 542], P.axis, 1.4, 0.65 * genA);
  g.path(bellPts, P.cyan, 2.8, genA, true, false, 8 * sigmaT);
  g.tex(`1\\text{D}: \\; \\textcolor{${P.cyan}}{\\sigma^2}`, rx, 456, 26, 'formula', {color: P.white, a: genA});

  g.line([rx, 560, rx, 608], P.gold, 2.4, genA, true, false, false, 8 * sigmaT);

  for (const [r, col, al] of [
    [1.65, P.blue, 0.45],
    [1.1, P.cyan, 0.72],
    [0.6, P.gold, 0.95],
  ] as const) {
    const ePts = ellipsePoints([0, 0], [1.2, 0.55, 0.9], r, 48).map(([x, y]): Point => [
      rx + x * 48,
      705 - y * 32,
    ]);
    g.path(ePts, col, 2.2, al * genA, true, false, col === P.gold ? 8 * sigmaT : 0);
  }
  g.tex(`n\\text{D}: \\; \\textcolor{${P.gold}}{\\Sigma}`, rx + 125, 705, 26, 'formula', {color: P.white, a: genA, align: 'left'});
  tag(g, 'Scalar → Matrix', rx, 792, genA * 0.86, P.lightCyan, {size: 22});
}

// ---------------------------------------------------------------------------
// s03 (#13): l05_13_gaussian_pdf_anatomy (2760f)
// Core 3D Stage #1 Debut: Full PDF formula + 3D Standard Normal Bell N(0, I)
// ---------------------------------------------------------------------------
function s13GaussianPdfAnatomy(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const pdfW = on(b, 'pdf', 64); // 216..280
  const normT = on(b, 'norm', 42); // 522..564
  const detT = on(b, 'det', 44); // 1014..1058
  const quadT = on(b, 'quad', 44); // 1236..1280
  const hillT = on(b, 'hill', 48); // 2490..2538

  // Smooth bounded 3D camera orbits tied to cues (0 idle drift -> maxDelta=0 on stableFrames [1750, 2660])
  const orbit1 = onAt(b, 0, 420);
  const orbit2 = on(b, 'quad', 240); // 1236..1476
  const orbit3 = on(b, 'hill', 130); // 2490..2620
  const yaw = -0.82 + 0.12 * orbit1 + 0.12 * orbit2 + 0.10 * orbit3;
  const pitch = 0.43 + 0.03 * orbit2 - 0.02 * orbit3;

  // Hero unified PDF formula across the top
  if (pdfW > 0.005) {
    g.tex(`p(x;\\, \\textcolor{${P.cyan}}{\\mu},\\, \\textcolor{${P.gold}}{\\Sigma}) = \\frac{1}{(2\\pi)^{n/2}\\textcolor{${P.gold}}{|\\Sigma|^{1/2}}}\\,\\exp\\!\\left(-\\frac{1}{2}(x - \\textcolor{${P.cyan}}{\\mu})^T \\textcolor{${P.gold}}{\\Sigma^{-1}} (x - \\textcolor{${P.cyan}}{\\mu})\\right)`, 960, 128, 40, 'formula', {
      color: P.white,
      a: 0.98,
      write: pdfW,
      glow: 6,
    });
  }

  // Anatomical callout underlines under Normalization vs Quadratic Form
  const normFocus = clamp(normT * mix(1, 0.42, quadT) + detT * 0.45 * (1 - hillT * 0.4));
  if (normT > 0.02) {
    const nx0 = 678;
    const nx1 = 916;
    const ny = 204;
    g.path(
      [
        [nx0, ny - 8],
        [nx0, ny],
        [nx1, ny],
        [nx1, ny - 8],
      ],
      P.gold,
      2.2,
      0.85 * normFocus,
      false,
      false,
      8 * normFocus,
    );
    tag(g, 'Normalization', (nx0 + nx1) * 0.5, 232, 0.9 * normFocus, P.gold, {size: 21});
  }

  const quadFocus = clamp(quadT * mix(1, 0.55, hillT) + hillT * 0.35);
  if (quadT > 0.02) {
    const qx0 = 932;
    const qx1 = 1466;
    const qy = 204;
    g.path(
      [
        [qx0, qy - 8],
        [qx0, qy],
        [qx1, qy],
        [qx1, qy - 8],
      ],
      P.cyan,
      2.2,
      0.85 * quadFocus,
      false,
      false,
      8 * quadFocus,
    );
    tag(g, 'Quadratic Form', (qx0 + qx1) * 0.5, 232, 0.9 * quadFocus, P.cyan, {size: 21});
  }

  // Hero 3D Standard Normal Gaussian Bell N(0, I)
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 11.4,
    cx: 960,
    cy: 498,
    scale: 1040,
    target: [0, 0, 0.78],
  });

  drawGaussianBell3D(g, cam, {
    mu: [0, 0],
    cov: [1, 0, 1],
    domain: [-3.0, 3.0],
    zScale: 13.6,
    zAxisMax: 2.75,
    nu: 24,
    nv: 24,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    contourColor: P.gold,
    ridgeColor: P.gold,
    a: intro,
    surfaceAlpha: 0.84,
    yMaxScreen: 860,
  });

  // At det cue: steady luminous golden footprint halo on z=0 emphasizing |Sigma|^(1/2) (0 idle sin pulse)
  if (detT > 0.02) {
    const haloPts: Vec3[] = ellipsePoints([0, 0], [1, 0, 1], 1.35, 64).map(([x, y]) => [x, y, 0.02]);
    drawCurve3D(g, cam, haloPts, P.gold, {
      st: 3.4,
      a: 0.86 * detT * mix(1, 0.72, quadT),
      glow: 12 * detT,
    });
  }

  // Left flanking mean vector readout + pointer to origin
  const sideA = intro * mix(0.64, 0.96, hillT);
  drawGlowDot(g, 365, 512, 4.5, P.cyan, {a: sideA * 0.85, glow: 8, main: true});
  g.line([375, 512, 560, 512], P.cyan, 1.5, sideA * 0.45, true, true, true);
  g.tex(`\\textcolor{${P.cyan}}{\\mu} = \\begin{bmatrix} 0 \\\\ 0 \\end{bmatrix}`, 235, 512, 36, 'formula', {
    color: P.white,
    a: sideA,
  });
  tag(g, 'Mean Center', 235, 608, sideA * 0.86, P.cyan, {size: 22});

  // Right flanking covariance & determinant readout (smooth phaseSwap between Standard Normal and Determinant)
  drawGlowDot(g, 1515, 492, 4.5, P.gold, {a: sideA * 0.85, glow: 8, main: true});
  g.line([1505, 492, 1345, 492], P.gold, 1.5, sideA * 0.45, true, true, true);
  g.tex(`\\textcolor{${P.gold}}{\\Sigma} = \\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix} = I`, 1675, 492, 34, 'formula', {
    color: P.white,
    a: sideA,
  });

  const [stdA, detLabelA] = phaseSwap(on(b, 'det', 44, -12));
  if (stdA > 0.01) {
    tag(g, 'Standard Normal', 1675, 594, sideA * stdA * 0.86, P.gold, {size: 22});
  }
  if (detLabelA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{|\\Sigma|} = \\det(\\Sigma) = 1`, 1675, 592, 28, 'formula', {
      color: P.gold,
      a: detLabelA * 0.95,
      glow: 8,
    });
    tag(g, 'Determinant', 1675, 642, detLabelA * 0.86, P.gold, {size: 21});
  }
}

// ---------------------------------------------------------------------------
// s04 (#14): l05_14_scaling_covariance_volume (2389f)
// 3D Bell Volume Conservation: Sigma = I -> 0.6I (taller!) -> 2I (wider & flatter)
// ---------------------------------------------------------------------------
function s14ScalingCovarianceVolume(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const shrinkT = on(b, 'shrink', 140); // 1080..1220 -> settled well before stableFrame 1460
  const volT = on(b, 'vol', 48); // 1626..1674
  const expandT = on(b, 'expand', 140); // 1824..1964 -> settled well before stableFrame 2240

  // Smooth scalar c for Sigma = c * I: 1.0 -> 0.6 -> 2.0
  const cMid = mix(1.0, 0.6, shrinkT);
  const scaleC = mix(cMid, 2.0, expandT);
  const cov: Cov2 = [scaleC, 0, scaleC];
  const peakPdf = gaussian2D(0, 0, [0, 0], cov); // 0.159 -> 0.265 -> 0.080

  // Bounded camera turn synchronized exclusively with the shrink/expand morphs (0 idle drift)
  const cam = makeCam3D({
    yaw: -0.62 + 0.16 * shrinkT + 0.18 * expandT,
    pitch: 0.42,
    dist: 12.2,
    cx: 1210,
    cy: 468,
    scale: 1120,
    target: [0, 0, 1.05],
  });

  // Ghost meridian reference of Sigma = I so height surge (0.6I) & flattening (2I) are unmistakable
  const refGhostA = intro * clamp(shrinkT * 0.85 + expandT * 0.85) * 0.42;
  if (refGhostA > 0.01) {
    const zScale = 11.4;
    const refPts: Vec3[] = [];
    for (let i = 0; i <= 56; i++) {
      const s = mix(-3.0, 3.0, i / 56);
      refPts.push([s, 0, gaussian2D(s, 0, [0, 0], [1, 0, 1]) * zScale + 0.02]);
    }
    drawCurve3D(g, cam, refPts, P.gloss, {st: 2.0, a: refGhostA, dashed: true});
  }

  // Hero morphing 3D Gaussian Bell
  drawGaussianBell3D(g, cam, {
    mu: [0, 0],
    cov,
    domain: [-3.2, 3.2],
    zScale: 11.4,
    zAxisMax: 3.35,
    nu: 24,
    nv: 24,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    contourColor: P.gold,
    ridgeColor: P.gold,
    a: intro,
    surfaceAlpha: 0.84,
    yMaxScreen: 862,
  });

  // Left control column (x = 345, clean borderless scientific instrumentation)
  const lx = 345;

  // Phase header using strictly mutually exclusive phaseSwap (ZERO overlap)
  const [aI, a06Raw] = phaseSwap(on(b, 'shrink', 46, -24));
  const [a06Keep, a2] = phaseSwap(on(b, 'expand', 42, -20));
  const a06 = a06Raw * a06Keep;

  if (aI > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\Sigma} = I`, lx, 126, 44, 'formula', {color: P.white, a: intro * aI, glow: 8});
    tag(g, 'Standard Normal', lx, 178, intro * aI * 0.86, P.cyan, {size: 22});
  }
  if (a06 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\Sigma} = 0.6\\, I`, lx, 126, 44, 'formula', {color: P.white, a: intro * a06, glow: 10});
    tag(g, 'Narrower & Taller', lx, 178, intro * a06 * 0.9, P.gold, {size: 22});
  }
  if (a2 > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\Sigma} = 2\\, I`, lx, 126, 44, 'formula', {color: P.white, a: intro * a2, glow: 8});
    tag(g, 'Wider & Flatter', lx, 178, intro * a2 * 0.9, P.lightCyan, {size: 22});
  }

  // Live 2x2 diagonal covariance matrix
  const cStr = fmtNum(scaleC, 2);
  drawCovMatrix2x2(g, {
    cx: lx + 26,
    cy: 300,
    entries: [cStr, '0', '0', cStr],
    cellW: 96,
    cellH: 56,
    gap: 12,
    diagColor: P.cyan,
    offColor: P.axis,
    diagFillAlpha: mix(0.2, 0.36, clamp(Math.abs(scaleC - 1.0))),
    offFillAlpha: 0.08,
    diagGlow: 10 * clamp(Math.abs(scaleC - 1.0)),
    labelLatex: `\\Sigma =`,
    a: intro,
    fontSize: 28,
    main: true,
  });

  // Peak Density Live Meter (shows 1/(2*pi*c) soaring on 0.6I and dropping on 2I)
  const barX = 165;
  const barW = 360;
  const peakY = 474;
  const peakFrac = clamp(peakPdf / 0.3);
  g.tex(`p(0) = \\frac{1}{2\\pi c} = ${fmtNum(peakPdf, 3)}`, lx, peakY - 48, 26, 'formula', {
    color: P.lightCyan,
    a: intro * 0.94,
  });
  g.rect([barX, peakY, barW, 24], P.axis, 1.4, 0.65 * intro, true);
  g.gradRect([barX, peakY, Math.max(8, barW * peakFrac), 24], P.cyan, P.lightCyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.2,
    a: 0.88 * intro,
    glow: 10 * shrinkT * (1 - expandT),
    main: true,
  });
  tag(g, 'Peak Height', lx, peakY + 48, intro * 0.84, P.lightCyan, {size: 21});

  // Volume Conservation Gauge: rock-steady golden bar locked at 1.00
  const volY = 668;
  const volGlow = 8 + 12 * volT;
  g.tex(`\\iint p(z)\\,dz_1\\,dz_2 = \\textcolor{${P.gold}}{1.00}`, lx, volY - 44, 30, 'formula', {
    color: P.white,
    a: intro * 0.98,
    glow: 6 * volT,
  });
  g.rect([barX, volY, barW, 28], P.gold, 1.6, 0.82 * intro, true);
  g.gradRect([barX, volY, barW, 28], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 1.5,
    a: 0.88 * intro,
    glow: volGlow,
    main: true,
  });
  tag(g, 'Volume = 1.00', lx, volY + 54, intro * 0.92, P.gold, {size: 22});

  // Subtle floor footprint readout on the right bottom
  g.tex(`\\textcolor{${P.cyan}}{\\mu} = (0, 0)^T`, 1185, 830, 26, 'formula', {
    color: P.gloss,
    a: intro * 0.84,
  });
}

// ---------------------------------------------------------------------------
// s05 (#15): l05_15_positive_off_diagonals (2733f)
// Dual Linked 3D Tilted Bell + 2D Top-Down Contours: off-diag 0 -> 0.5 -> 0.8 along 45 deg
// ---------------------------------------------------------------------------
function s15PositiveOffDiagonals(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const circleT = on(b, 'circle', 48); // 936..984
  const halfT = on(b, 'half', 120); // 1200..1320
  const diagT = on(b, 'diag45', 48); // 1554..1602 -> settled before stableFrame 1710
  const eightT = on(b, 'eight', 120); // 1824..1944
  const corrT = on(b, 'poscorr', 48); // 2496..2544 -> settled before stableFrame 2640

  // Smooth off-diagonal rho: 0 -> 0.5 -> 0.8
  const rho = mix(mix(0, 0.5, halfT), 0.8, eightT);
  const cov: Cov2 = [1, rho, 1];
  const det = 1 - rho * rho;

  // Top-center live 2x2 Covariance Matrix
  drawCovMatrix2x2(g, {
    cx: 985,
    cy: 146,
    entries: ['1', fmtNum(rho, 2), fmtNum(rho, 2), '1'],
    cellW: 88,
    cellH: 50,
    gap: 10,
    diagColor: P.cyan,
    offColor: P.gold,
    diagFillAlpha: 0.2,
    offFillAlpha: mix(0.14, 0.36, rho / 0.8),
    offGlow: 14 * (rho / 0.8),
    offTint: clamp(rho / 0.5),
    labelLatex: `\\Sigma =`,
    a: intro,
    fontSize: 27,
    main: true,
  });
  g.tex(`|\\Sigma| = ${fmtNum(det, 2)}`, 1205, 146, 26, 'formula', {
    color: P.gloss,
    a: intro * 0.88,
    align: 'left',
  });

  // Left: 3D Tilted Gaussian Bell morphing live (camera bound cleanly to rho morph -> 0 idle drift)
  const cam = makeCam3D({
    yaw: -0.78 + 0.22 * (rho / 0.8),
    pitch: 0.45,
    dist: 12.0,
    cx: 505,
    cy: 472,
    scale: 1040,
    target: [0, 0, 0.95],
  });

  drawGaussianBell3D(g, cam, {
    mu: [0, 0],
    cov,
    domain: [-3.0, 3.0],
    zScale: 11.4,
    zAxisMax: 3.3,
    nu: 24,
    nv: 24,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    contourColor: P.gold,
    ridgeColor: P.gold,
    a: intro,
    surfaceAlpha: 0.84,
    yMaxScreen: 856,
  });

  // Curved projection cue from 3D stage to 2D top-down contours
  const linkA = intro * mix(0.25, 0.72, circleT);
  g.bezier([875, 420], [955, 360], [1035, 360], [1110, 420], P.gold, {
    st: 2.0,
    a: linkA,
    arrow: true,
    dashed: true,
    glow: 6 * circleT,
  });
  tag(g, 'Top View', 992, 352, linkA, P.gold, {size: 20});

  // Right: 2D Top-Down Contour Plot
  const ax = drawContourPlot2D(g, {
    cx: 1410,
    cy: 510,
    halfSize: 245,
    range: [-3.2, 3.2],
    mu: [0, 0],
    cov,
    color: P.cyan,
    innerColor: P.gold,
    a: intro * mix(0.55, 1.0, circleT),
    main: true,
  });

  // 45-degree symmetry axis z1 = z2
  if (diagT > 0.01) {
    g.line(
      [ax.px(-2.95), ax.py(-2.95), ax.px(2.95), ax.py(2.95)],
      P.gold,
      2.4,
      0.85 * diagT,
      false,
      false,
      true,
      10 * diagT,
    );
    g.tex(`z_1 = z_2 \\;(45^\\circ)`, ax.px(2.05), ax.py(2.75), 24, 'formula', {
      color: P.gold,
      a: 0.94 * diagT,
      align: 'right',
    });

    // Inward squeeze arrows perpendicular to the 45-deg ridge
    const sq = diagT * clamp(rho / 0.5);
    const pA1: Point = [ax.px(-1.75), ax.py(1.75)];
    const pA2: Point = [ax.px(-0.92), ax.py(0.92)];
    const pB1: Point = [ax.px(1.75), ax.py(-1.75)];
    const pB2: Point = [ax.px(0.92), ax.py(-0.92)];
    g.line([pA1[0], pA1[1], pA2[0], pA2[1]], P.gold, 2.5, 0.86 * sq, true, false, false, 8);
    g.line([pB1[0], pB1[1], pB2[0], pB2[1]], P.gold, 2.5, 0.86 * sq, true, false, false, 8);
  }

  // Positive correlation sample dots along z1 ~ z2
  if (eightT > 0.25) {
    const sa = ease((eightT - 0.25) / 0.65) * (0.65 + 0.35 * corrT);
    const samples: [number, number][] = [
      [1.45, 1.38],
      [0.82, 0.94],
      [-1.35, -1.22],
      [-0.75, -0.88],
      [1.92, 1.72],
      [-1.85, -1.78],
    ];
    for (const [sx, sy] of samples) {
      drawGlowDot(g, ax.px(sx), ax.py(sy), 5.0, P.gold, {a: 0.88 * sa, glow: 10});
    }
  }

  // Sparse pure-English entity labels (well above y=890)
  tag(g, '3D Density Ridge', 520, 826, intro * 0.9, P.cyan);
  const [uncA, posA] = phaseSwap(on(b, 'half', 44, -18));
  if (uncA > 0.01) {
    tag(g, 'Circular Contours', 1410, 826, intro * uncA * 0.9, P.lightCyan);
  }
  if (posA > 0.01) {
    tag(g, 'Positive Corr', 1410, 826, intro * posA * 0.94, P.gold);
  }
}

// ---------------------------------------------------------------------------
// s06 (#16): l05_16_negative_offdiag_question (2531f + 180f hold)
// QUESTION #1: Negative off-diagonal -0.5 / -0.8 -> Predict contour tilt!
// HARD CLEARANCE: ALL marks strictly y <= 755 so (960, 831) countdown ring is SPOTLESS!
// ZERO idle sin pulse or yaw drift -> maxDelta = 0 across settled reading window & hold!
// ---------------------------------------------------------------------------
function s16NegativeOffdiagQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const recapT = on(b, 'recap', 110); // 336..446 -> settled long before stableFrame 900
  const pauseT = on(b, 'pause', 56); // 1236..1292
  const negT = on(b, 'neg', 54); // 1650..1704
  const askT = on(b, 'ask', 48); // 1944..1992
  const tiltT = on(b, 'tilt', 48); // 2160..2208 -> ALL motion settled 323f before speechEnd!

  // Phase swap between recap (+0.5 / +0.8) and question (-0.5 / -0.8)
  const [recapA, qA] = phaseSwap(on(b, 'neg', 66, -40));

  // Top floating sparse prompt (y = 88)
  if (recapA > 0.01) {
    tag(g, 'Positive Off-Diag (+0.5 → +0.8)', 960, 88, intro * recapA * 0.92, P.cyan, {size: 26});
  }
  if (qA > 0.01) {
    g.text('Which Way Do the Contours Tilt?', 960, 88, 30, 'question', {
      color: P.gold,
      a: intro * qA * 0.98,
      weight: 700,
    });
  }

  // Left Zone (x = 180..820, y = 160..735 — strictly above y = 755!)
  const lx = 500;

  if (recapA > 0.01) {
    const rRecap = mix(0.5, 0.8, recapT);
    drawCovMatrix2x2(g, {
      cx: lx + 26,
      cy: 275,
      entries: ['1', `+${fmtNum(rRecap, 1)}`, `+${fmtNum(rRecap, 1)}`, '1'],
      cellW: 112,
      cellH: 64,
      gap: 14,
      diagColor: P.cyan,
      offColor: P.cyan,
      diagFillAlpha: 0.22,
      offFillAlpha: 0.28,
      offGlow: 8,
      offTint: 0.85,
      labelLatex: `\\Sigma =`,
      a: intro * recapA,
      fontSize: 32,
      main: true,
    });
  }

  if (qA > 0.01) {
    drawCovMatrix2x2(g, {
      cx: lx + 26,
      cy: 275,
      entries: ['1', '−0.5', '−0.5', '1'],
      cellW: 112,
      cellH: 64,
      gap: 14,
      diagColor: P.cyan,
      offColor: P.gold,
      diagFillAlpha: 0.2,
      offFillAlpha: 0.30 + 0.06 * tiltT,
      offGlow: 10 + 4 * tiltT,
      offTint: 1.0,
      labelLatex: `\\Sigma =`,
      a: intro * qA,
      fontSize: 32,
      main: true,
    });
    g.tex(`\\text{or } \\; \\textcolor{${P.gold}}{-0.8}`, lx + 26, 388, 28, 'formula', {
      color: P.gloss,
      a: intro * qA * mix(0.6, 0.96, askT),
    });
  }

  // Lower-left 3D isometric base grid footprint (bounded yaw transition -> 0 shimmer!)
  const camGhost = makeCam3D({
    yaw: -0.64 + 0.14 * pauseT,
    pitch: 0.48,
    dist: 11.2,
    cx: lx,
    cy: 565,
    scale: 880,
    target: [0, 0, 0.3],
  });
  drawGrid3D(g, camGhost, {
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
    z: 0,
    stepX: 0.8,
    stepY: 0.8,
    color: P.blue,
    borderColor: P.gold,
    a: 0.22 * intro,
    borderAlpha: 0.48 * intro,
    st: 1.0,
    main: true,
  });
  const baseRing: Vec3[] = ellipsePoints([0, 0], [1, 0, 1], 1.25, 56).map(([x, y]) => [x, y, 0.02]);
  drawCurve3D(g, camGhost, baseRing, P.gloss, {st: 1.8, a: 0.45 * intro, dashed: true});
  if (qA > 0.01) {
    const qTop = camGhost.project([0, 0, 1.65]);
    g.text('?', qTop.x, qTop.y, 58, 'question', {color: P.gold, a: 0.92 * qA, weight: 700});
  }
  if (recapA > 0.01) {
    const posRing: Vec3[] = ellipsePoints([0, 0], [1, 0.75, 1], 1.25, 56).map(([x, y]) => [x, y, 0.03]);
    drawCurve3D(g, camGhost, posRing, P.cyan, {st: 2.4, a: 0.8 * recapA, glow: 8});
  }

  // Right Zone: 2D (z1, z2) Contour Prediction Plane (cy = 448, halfSize = 230 -> y in [186..710], strictly <= 755!)
  const ax = drawContourPlot2D(g, {
    cx: 1380,
    cy: 448,
    halfSize: 230,
    range: [-3.0, 3.0],
    mu: [0, 0],
    cov: [1, 0, 1],
    color: P.gloss,
    innerColor: P.gloss,
    a: intro,
    showEllipses: false,
    main: true,
  });

  // Neutral dashed isotropic reference circles (rho = 0)
  for (const r of [1.1, 1.9]) {
    const cPts: Point[] = ellipsePoints([0, 0], [1, 0, 1], r, 64).map(([x, y]) => [ax.px(x), ax.py(y)]);
    g.path(cPts, P.gloss, 1.8, 0.42 * intro, false, true);
  }

  // Recap phase: positive 45 deg ellipses fading out cleanly before neg cue
  if (recapA > 0.01) {
    const rRecap = mix(0.5, 0.8, recapT);
    for (const [r, al] of [
      [1.8, 0.48],
      [1.1, 0.86],
    ] as const) {
      const ePts: Point[] = ellipsePoints([0, 0], [1, rRecap, 1], r, 64).map(([x, y]) => [ax.px(x), ax.py(y)]);
      g.path(ePts, P.cyan, 2.6, al * intro * recapA, true, false, 8);
    }
    g.line(
      [ax.px(-2.6), ax.py(-2.6), ax.px(2.6), ax.py(2.6)],
      P.cyan,
      2.0,
      0.65 * intro * recapA,
      false,
      false,
      true,
    );
  }

  // Question phase: two symmetrical candidate dashed axes (45 deg vs 135 deg) + golden ?
  if (qA > 0.01) {
    const axisA = intro * qA * mix(0.65, 1.0, askT);
    // Candidate A: 45 deg dashed line
    g.line(
      [ax.px(-2.6), ax.py(-2.6), ax.px(2.6), ax.py(2.6)],
      P.cyan,
      2.0,
      0.42 * axisA,
      false,
      false,
      true,
    );
    // Candidate B: 135 deg dashed line
    g.line(
      [ax.px(-2.6), ax.py(2.6), ax.px(2.6), ax.py(-2.6)],
      P.gold,
      2.2,
      0.72 * axisA,
      false,
      false,
      true,
      8 * tiltT,
    );

    // Subtle rotation indicator arcs showing "which tilt?"
    const rArc = 82;
    const arc1: Point[] = [];
    const arc2: Point[] = [];
    for (let i = 0; i <= 20; i++) {
      const a1 = mix(0.35, 1.15, i / 20);
      arc1.push([ax.px(0) + Math.cos(a1) * rArc, ax.py(0) - Math.sin(a1) * rArc]);
      const a2 = mix(1.95, 2.75, i / 20);
      arc2.push([ax.px(0) + Math.cos(a2) * rArc, ax.py(0) - Math.sin(a2) * rArc]);
    }
    g.path(arc1, P.cyan, 2.0, 0.45 * axisA, false, true);
    g.path(arc2, P.gold, 2.2, 0.72 * axisA, false, true, 6);

    g.dot(ax.px(0), ax.py(0), 40, P.bg, axisA);
    drawRing(g, ax.px(0), ax.py(0), 42, P.gold, {st: 2.4, a: 0.84 * axisA, glow: 10});
    g.text('?', ax.px(0), ax.py(0) + 2, 46, 'question', {color: P.gold, a: 0.98 * axisA, weight: 700});
  }

  // Sparse cue label strictly at y = 736 (leaving y = 755..890 spotless for the (960, 831) countdown ring!)
  tag(g, 'Pause & Think', 1380, 736, intro * clamp(pauseT * 0.7 + negT * 0.3) * 0.9, P.gold, {size: 22});
}

// ---------------------------------------------------------------------------
// s07 (#17): l05_17_negative_correlation_contours (2474f)
// Reveal: 3D Bell & 2D Contours flip along 135 deg (z1 = -z2) for -0.5 -> -0.8 + Sample Probes
// ---------------------------------------------------------------------------
function s17NegativeCorrelationContours(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const flipT = on(b, 'flip', 140); // 312..452
  const diag135T = on(b, 'diag135', 48); // 864..912 -> settled before stableFrame 1060
  const neg8T = on(b, 'neg8', 120); // 1152..1272
  const sampleT = on(b, 'sample', 54); // 1656..1710
  const summaryT = on(b, 'summary', 48); // 2040..2088 -> settled well before stableFrame 2320

  // Smooth off-diagonal rho: 0 -> -0.5 -> -0.8
  const rho = mix(mix(0, -0.5, flipT), -0.8, neg8T);
  const cov: Cov2 = [1, rho, 1];
  const det = 1 - rho * rho;
  const negAmt = clamp(-rho / 0.8);

  // Top-center live 2x2 Covariance Matrix (coral off-diagonals for negative correlation)
  drawCovMatrix2x2(g, {
    cx: 985,
    cy: 146,
    entries: ['1', fmtNum(rho, 2), fmtNum(rho, 2), '1'],
    cellW: 94,
    cellH: 50,
    gap: 10,
    diagColor: P.cyan,
    offColor: P.coral,
    diagFillAlpha: 0.2,
    offFillAlpha: mix(0.14, 0.36, negAmt),
    offGlow: 14 * negAmt,
    offTint: clamp(-rho / 0.45),
    labelLatex: `\\Sigma =`,
    a: intro,
    fontSize: 27,
    main: true,
  });
  g.tex(`|\\Sigma| = ${fmtNum(det, 2)}`, 1215, 146, 26, 'formula', {
    color: P.gloss,
    a: intro * 0.88,
    align: 'left',
  });

  // Left: 3D Negative-Correlation Tilted Bell (bounded yaw tied to negAmt -> 0 idle drift)
  const cam = makeCam3D({
    yaw: -0.44 - 0.16 * negAmt,
    pitch: 0.45,
    dist: 12.0,
    cx: 505,
    cy: 472,
    scale: 1040,
    target: [0, 0, 0.95],
  });

  drawGaussianBell3D(g, cam, {
    mu: [0, 0],
    cov,
    domain: [-3.0, 3.0],
    zScale: 11.4,
    zAxisMax: 3.3,
    nu: 24,
    nv: 24,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    contourColor: P.coral,
    ridgeColor: P.coral,
    a: intro,
    surfaceAlpha: 0.84,
    yMaxScreen: 856,
  });

  // Link arrow 3D -> 2D
  g.bezier([875, 420], [955, 360], [1035, 360], [1110, 420], P.coral, {
    st: 2.0,
    a: 0.65 * intro,
    arrow: true,
    dashed: true,
    glow: 6 * negAmt,
  });
  tag(g, 'Top View', 992, 352, 0.68 * intro, P.coral, {size: 20});

  // Right: 2D Top-Down Contours compressing tightly along 135 deg (z1 = -z2)
  const ax = drawContourPlot2D(g, {
    cx: 1410,
    cy: 510,
    halfSize: 245,
    range: [-3.2, 3.2],
    mu: [0, 0],
    cov,
    color: P.cyan,
    innerColor: P.coral,
    a: intro,
    main: true,
  });

  // 135-degree negative correlation axis z1 = -z2
  if (diag135T > 0.01) {
    g.line(
      [ax.px(-2.95), ax.py(2.95), ax.px(2.95), ax.py(-2.95)],
      P.coral,
      2.4,
      0.88 * diag135T,
      false,
      false,
      true,
      10 * diag135T,
    );
    g.tex(`z_1 = -z_2 \\;(135^\\circ)`, ax.px(-2.2), ax.py(2.82), 24, 'formula', {
      color: P.coral,
      a: 0.96 * diag135T,
      align: 'left',
    });
  }

  // Negative correlation sample probes: z1 > 0 => z2 < 0
  if (sampleT > 0.01) {
    const p1: [number, number] = [1.65, -1.48];
    const p2: [number, number] = [-1.52, 1.42];
    const sx1 = ax.px(p1[0]);
    const sy1 = ax.py(p1[1]);
    const sx2 = ax.px(p2[0]);
    const sy2 = ax.py(p2[1]);
    const ox = ax.px(0);
    const oy = ax.py(0);

    g.line([sx1, oy, sx1, sy1], P.gold, 1.8, 0.78 * sampleT, false, false, true);
    g.line([ox, sy1, sx1, sy1], P.gold, 1.8, 0.78 * sampleT, false, false, true);
    drawRing(g, sx1, sy1, 12, P.gold, {st: 2.5, a: sampleT, glow: 10});
    drawGlowDot(g, sx1, sy1, 5.2, P.coral, {a: sampleT, glow: 10});

    drawRing(g, sx2, sy2, 11, P.gold, {st: 2.2, a: sampleT * 0.85, glow: 8});
    drawGlowDot(g, sx2, sy2, 4.8, P.coral, {a: sampleT * 0.9, glow: 10});

    g.tex(`z_1 > 0 \\;\\Rightarrow\\; z_2 < 0`, ax.px(1.62), ax.py(1.95), 25, 'formula', {
      color: P.gold,
      a: 0.95 * sampleT,
      glow: 6 * summaryT,
    });
  }

  tag(g, '135° Ridge', 520, 826, intro * 0.9, P.coral);
  tag(g, 'Negative Corr', 1410, 826, intro * 0.92, P.coral);
}

// ---------------------------------------------------------------------------
// s08 (#18): l05_18_symmetry_and_eigenvectors (2508f)
// Symmetry Sigma^T = Sigma + General Ellipse [3, 0.8; 0.8, 1] + Orthogonal Eigenvectors (PCA!)
// ---------------------------------------------------------------------------
function s18SymmetryAndEigenvectors(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const symT = on(b, 'sym', 48); // 348..396
  const covEqW = on(b, 'covEq', 50); // 432..482 -> settled before stableFrame 680
  const matT = on(b, 'mat', 110); // 930..1040 -> settled long before stableFrame 1580
  const eigenT = on(b, 'eigen', 70); // 1944..2014
  const eigWordT = on(b, 'eigword', 42); // 2184..2226
  const pcaW = on(b, 'pca', 46); // 2346..2392 -> settled before stableFrame 2430

  // Smooth morph from [1, 0.8; 0.8, 1] to textbook general ellipse [3, 0.8; 0.8, 1]
  const s11 = mix(1.0, 3.0, matT);
  const s12 = 0.8;
  const s22 = 1.0;
  const cov: Cov2 = [s11, s12, s22];
  const eig = eigen2x2(cov);

  // Left-Top: Sculptural 2x2 Matrix with golden symmetry arc linking 0.8 <-> 0.8
  const matCx = 460;
  const matCy = 195;
  drawCovMatrix2x2(g, {
    cx: matCx + 24,
    cy: matCy,
    entries: [fmtNum(s11, 1), '0.8', '0.8', '1.0'],
    cellW: 102,
    cellH: 58,
    gap: 14,
    diagColor: P.cyan,
    offColor: P.gold,
    diagFillAlpha: mix(0.22, 0.34, matT),
    offFillAlpha: mix(0.2, 0.36, symT),
    offGlow: 14 * symT * (1 - eigenT * 0.45),
    offTint: symT,
    diagGlow: 10 * matT * (1 - eigenT * 0.5),
    labelLatex: `\\Sigma =`,
    a: intro,
    fontSize: 30,
    main: true,
  });

  // Golden curved symmetry bridge linking upper-right 0.8 and lower-left 0.8
  if (symT > 0.02) {
    g.bezier(
      [matCx + 150, matCy - 36],
      [matCx + 206, matCy - 8],
      [matCx + 206, matCy + 82],
      [matCx + 24, matCy + 86],
      P.gold,
      {st: 2.3, a: 0.78 * symT, t: symT, arrow: true, glow: 8 * symT},
    );
    g.tex(`\\textcolor{${P.gold}}{\\Sigma^T = \\Sigma}`, matCx + 208, matCy + 42, 26, 'formula', {
      color: P.gold,
      a: 0.94 * symT,
      align: 'left',
    });
  }

  // Symmetry equation below matrix
  if (covEqW > 0.005) {
    g.tex(`\\operatorname{Cov}(z_1, z_2) = \\operatorname{Cov}(z_2, z_1)`, 455, 324, 28, 'formula', {
      color: P.gloss,
      a: 0.94 * mix(1, 0.55, eigenT),
      write: covEqW,
    });
  }

  // Left-Bottom: 3D General Elongated Gaussian Bell (bounded yaw -> 0 idle shimmer)
  const cam = makeCam3D({
    yaw: -0.58 + 0.14 * matT + 0.08 * eigenT,
    pitch: 0.44,
    dist: 12.8,
    cx: 455,
    cy: 548,
    scale: 920,
    target: [0, 0, 0.65],
  });
  drawGaussianBell3D(g, cam, {
    mu: [0, 0],
    cov,
    domain: [-3.4, 3.4],
    zScale: 15.5,
    zAxisMax: 2.6,
    nu: 22,
    nv: 22,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    contourColor: P.gold,
    ridgeColor: P.gold,
    a: intro,
    surfaceAlpha: 0.82,
    showAxisLabels: false,
    yMaxScreen: 858,
  });
  tag(g, 'Symmetric Covariance', 455, 826, intro * 0.88, P.gold, {size: 22});

  // Right Hero Stage: Large 2D General Ellipse Contours + Exact Orthogonal Eigenvectors
  const ax = drawContourPlot2D(g, {
    cx: 1365,
    cy: 435,
    halfSize: 300,
    range: [-4.0, 4.0],
    mu: [0, 0],
    cov,
    color: P.cyan,
    innerColor: P.lightCyan,
    radii: [2.1, 1.65, 1.2, 0.75],
    a: intro,
    main: true,
  });

  // Eigenvector arrows along exact principal axes v1 (gold, major) & v2 (green, minor)
  if (eigenT > 0.01) {
    const ox = ax.px(0);
    const oy = ax.py(0);
    const len1 = 1.65 * Math.sqrt(eig.l1) * eigenT;
    const len2 = 1.65 * Math.sqrt(eig.l2) * eigenT;

    const p1x = ax.px(eig.v1[0] * len1);
    const p1y = ax.py(eig.v1[1] * len1);
    const p2x = ax.px(eig.v2[0] * len2);
    const p2y = ax.py(eig.v2[1] * len2);

    g.line(
      [ax.px(-eig.v1[0] * 3.6), ax.py(-eig.v1[1] * 3.6), ax.px(eig.v1[0] * 3.6), ax.py(eig.v1[1] * 3.6)],
      P.gold,
      1.5,
      0.38 * eigenT,
      false,
      false,
      true,
    );
    g.line(
      [ax.px(-eig.v2[0] * 3.2), ax.py(-eig.v2[1] * 3.2), ax.px(eig.v2[0] * 3.2), ax.py(eig.v2[1] * 3.2)],
      P.green,
      1.5,
      0.38 * eigenT,
      false,
      false,
      true,
    );

    // Right-angle orthogonality square at the origin
    const sqR = 0.34 * eigenT;
    const c1: Point = [ax.px(eig.v1[0] * sqR), ax.py(eig.v1[1] * sqR)];
    const c2: Point = [ax.px(eig.v2[0] * sqR), ax.py(eig.v2[1] * sqR)];
    const c12: Point = [
      ax.px((eig.v1[0] + eig.v2[0]) * sqR),
      ax.py((eig.v1[1] + eig.v2[1]) * sqR),
    ];
    g.path([c1, c12, c2], P.white, 1.8, 0.72 * eigenT);

    // Major eigenvector v1 (luminous gold) & minor eigenvector v2 (luminous green)
    g.line([ox, oy, p1x, p1y], P.gold, 4.0, 0.98 * eigenT, true, true, false, 12 + 6 * eigWordT);
    g.line([ox, oy, p2x, p2y], P.green, 3.8, 0.98 * eigenT, true, true, false, 10 + 6 * eigWordT);

    const lblA = ease((eigenT - 0.35) / 0.65);
    if (lblA > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{v_1} \\; (\\lambda_1 \\approx 3.28)`, p1x + 18, p1y - 26, 25, 'formula', {
        color: P.gold,
        a: 0.96 * lblA,
        align: 'left',
        glow: 6 * eigWordT,
      });
      g.tex(`\\textcolor{${P.green}}{v_2} \\; (\\lambda_2 \\approx 0.72)`, p2x - 18, p2y - 24, 25, 'formula', {
        color: P.green,
        a: 0.96 * lblA,
        align: 'right',
        glow: 6 * eigWordT,
      });
    }
  }

  // Smooth phaseSwap between General Ellipse label and Eigenvectors (PCA) formula + label
  const [ellA, eigLblA] = phaseSwap(on(b, 'pca', 46, -24));
  if (ellA > 0.01) {
    tag(g, 'General Ellipse', 1365, 818, intro * ellA * 0.88, P.cyan);
  }
  if (pcaW > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\Sigma}\\, v_i = \\lambda_i\\, v_i`, 1220, 818, 32, 'formula', {
      color: P.white,
      a: 0.96,
      write: pcaW,
      glow: 8,
    });
  }
  if (eigLblA > 0.01) {
    tag(g, 'Principal Axes (PCA)', 1520, 818, eigLblA * 0.92, P.gold);
  }
}

// ---------------------------------------------------------------------------
// s09 (#19): l05_19_shifting_mean_vector (2332f)
// Rigid Translation of 3D Gaussian Bell: Sigma=I locked, mu: (0,0) -> (0, 1.5) -> (-1.5, -1)
// ---------------------------------------------------------------------------
function s19ShiftingMeanVector(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const lockT = on(b, 'lockI', 45); // 618..663
  const shift1T = on(b, 'shift1', 150); // 1074..1224 -> settled well before stableFrame 1440
  const shift2T = on(b, 'shift2', 160); // 1554..1714 -> settled well before stableFrame 2240
  const sumT = on(b, 'summary', 48); // 2136..2184 -> settled before stableFrame 2240

  // Smooth mean vector trajectory: (0, 0) -> (0, 1.5) -> (-1.5, -1.0)
  const muX = mix(0, -1.5, shift2T);
  const muY = mix(mix(0, 1.5, shift1T), -1.0, shift2T);
  const mu: readonly [number, number] = [muX, muY];

  // Right Hero 3D Stage (bounded camera angle -> 0 idle shimmer)
  const cam = makeCam3D({
    yaw: -0.66 + 0.08 * shift1T + 0.08 * shift2T,
    pitch: 0.46,
    dist: 13.8,
    cx: 1210,
    cy: 438,
    scale: 1140,
    target: [0, 0, 0.72],
  });

  // Ghost origin reference ring at (0, 0) once mu moves away
  const movedAmt = clamp(shift1T);
  if (movedAmt > 0.02) {
    const origPts: Vec3[] = ellipsePoints([0, 0], [1, 0, 1], 1.15, 56).map(([x, y]) => [x, y, 0.015]);
    drawCurve3D(g, cam, origPts, P.gloss, {st: 1.6, a: 0.36 * movedAmt * intro, dashed: true});

    const seg1Pts: Vec3[] = [];
    for (let i = 0; i <= 24; i++) {
      const f = (i / 24) * shift1T;
      seg1Pts.push([0, mix(0, 1.5, f), 0.025]);
    }
    drawCurve3D(g, cam, seg1Pts, P.gold, {st: 3.0, a: 0.86 * intro, glow: 8});

    if (shift2T > 0.01) {
      const seg2Pts: Vec3[] = [];
      for (let i = 0; i <= 28; i++) {
        const f = (i / 28) * shift2T;
        seg2Pts.push([mix(0, -1.5, f), mix(1.5, -1.0, f), 0.025]);
      }
      drawCurve3D(g, cam, seg2Pts, P.gold, {st: 3.0, a: 0.88 * intro, glow: 10});
    }
  }

  // Hero 3D Rigidly Translating Gaussian Bell (Sigma = I locked)
  drawGaussianBell3D(g, cam, {
    mu,
    cov: [1, 0, 1],
    domain: [-3.8, 3.8],
    zScale: 13.5,
    zAxisMax: 2.75,
    nu: 24,
    nv: 24,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    contourColor: P.gold,
    ridgeColor: P.gold,
    a: intro,
    surfaceAlpha: 0.84,
    yMaxScreen: 860,
  });

  // Golden plumb line connecting peak directly to ground mean dot (mu_1, mu_2, 0)
  const peakZ = gaussian2D(0, 0, [0, 0], [1, 0, 1]) * 13.5;
  const pBase = cam.project([muX, muY, 0.02]);
  const pTop = cam.project([muX, muY, peakZ]);
  if (pBase.visible && pTop.visible) {
    g.line([pBase.x, pBase.y, pTop.x, pTop.y], P.gold, 2.2, 0.72 * intro, false, false, true, 6);
    drawGlowDot(g, pBase.x, pBase.y, 5.8, P.gold, {a: 0.96 * intro, glow: 12});
  }

  // Left Control Column (x = 345)
  const lx = 345;

  g.tex(`\\textcolor{${P.gold}}{\\Sigma} = I`, lx, 122, 36, 'formula', {
    color: P.white,
    a: intro * mix(0.7, 0.98, lockT),
    glow: 6 * lockT,
  });
  tag(g, 'Fixed Shape', lx, 168, intro * 0.84, P.gold, {size: 21});

  // Live dynamic column vector readout for mu
  const vecCy = 278;
  drawBracket(g, lx - 30, vecCy - 60, vecCy + 60, 'left', {color: P.cyan, st: 2.8, a: intro, hook: 13, main: true});
  drawBracket(g, lx + 106, vecCy - 60, vecCy + 60, 'right', {color: P.cyan, st: 2.8, a: intro, hook: 13, main: true});
  g.gradRect([lx - 14, vecCy - 48, 104, 42], P.cyan, P.blue, {dir: 'x', line: P.cyan, st: 1.4, a: 0.28 * intro, glow: 8, main: true});
  g.gradRect([lx - 14, vecCy + 6, 104, 42], P.cyan, P.blue, {dir: 'x', line: P.cyan, st: 1.4, a: 0.28 * intro, glow: 8, main: true});
  g.text(fmtNum(muX, 2), lx + 38, vecCy - 26, 28, 'number', {color: P.white, a: intro, weight: 700});
  g.text(fmtNum(muY, 2), lx + 38, vecCy + 28, 28, 'number', {color: P.white, a: intro, weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{\\mu} =`, lx - 48, vecCy, 36, 'formula', {
    color: P.cyan,
    a: intro,
    align: 'right',
    glow: 8,
  });

  // Lower-left 2D top-down mini-map showing exact coordinates (0,0) -> (0,1.5) -> (-1.5,-1)
  const mapAx = drawContourPlot2D(g, {
    cx: lx,
    cy: 575,
    halfSize: 165,
    range: [-3.2, 3.2],
    mu,
    cov: [1, 0, 1],
    color: P.cyan,
    innerColor: P.gold,
    radii: [1.5, 0.85],
    showTicks: false,
    a: intro * 0.94,
    main: true,
  });

  const s0: Point = [mapAx.px(0), mapAx.py(0)];
  const s1: Point = [mapAx.px(0), mapAx.py(1.5)];
  const s2: Point = [mapAx.px(-1.5), mapAx.py(-1.0)];
  drawGlowDot(g, s0[0], s0[1], 4.2, P.gloss, {a: 0.78 * intro});
  if (shift1T > 0.05) {
    g.line([s0[0], s0[1], mix(s0[0], s1[0], shift1T), mix(s0[1], s1[1], shift1T)], P.gold, 2.4, 0.9 * intro, true, false, false, 6);
    if (shift1T > 0.75) {
      g.tex(`(0,\\, 1.5)`, s1[0] + 16, s1[1] - 12, 21, 'formula', {
        color: P.gold,
        a: ease((shift1T - 0.75) / 0.25) * 0.94,
        align: 'left',
      });
    }
  }
  if (shift2T > 0.05) {
    g.line([s1[0], s1[1], mix(s1[0], s2[0], shift2T), mix(s1[1], s2[1], shift2T)], P.gold, 2.4, 0.92 * intro, true, false, false, 8);
    if (shift2T > 0.75) {
      g.tex(`(-1.5,\\, -1)`, mapAx.px(0.28), mapAx.py(-1.75), 21, 'formula', {
        color: P.gold,
        a: ease((shift2T - 0.75) / 0.25) * 0.96,
        align: 'left',
      });
    }
  }

  tag(g, 'Rigid Translation', lx, 818, intro * 0.9, P.cyan, {size: 22});
  tag(g, 'Position Only', 1210, 826, intro * mix(0.65, 0.96, sumT), P.gold);
}

// ---------------------------------------------------------------------------
// s10 (#20): l05_20_gaussian_ready_for_gda (2569f)
// Twin Parameter Control Dials (mu Crosshair + Sigma Ellipse Sculptor) -> Twin 3D GDA Bells!
// Finite cue-driven sweeps (zero idle sin/cos loops -> maxDelta = 0 on settled reading windows!)
// ---------------------------------------------------------------------------
function s20GaussianReadyForGda(g: Stage, b: Clock) {
  const intro = b.intro(0.45);
  const muT = on(b, 'muDial', 48); // 702..750
  const sigT = on(b, 'sigmaDial', 48); // 1176..1224
  const convT = on(b, 'converge', 90); // 1956..2046
  const gdaW = on(b, 'gda', 54); // 2256..2310 -> settled long before stableFrame 2460

  const dialX = 415;
  const muY = 250;
  const sigY = 636;
  const dialR = 102;

  // --- Dial 1 (Upper-Left): mu Position Crosshair Control ---
  const muGlow = 6 + 10 * muT * (1 - sigT * 0.35);
  const muA = intro * mix(0.75, 1.0, muT);
  drawRing(g, dialX, muY, dialR, P.cyan, {st: 2.6, a: 0.85 * muA, glow: muGlow, main: true});
  drawRing(g, dialX, muY, dialR * 0.65, P.blue, {st: 1.3, a: 0.38 * muA});
  g.line([dialX - dialR + 12, muY, dialX + dialR - 12, muY], P.axis, 1.2, 0.42 * muA);
  g.line([dialX, muY - dialR + 12, dialX, muY + dialR - 12], P.axis, 1.2, 0.42 * muA);

  // Finite cue-driven 3-step crosshair showcase (702..1120 -> settles completely before stableFrame 1520!)
  const m1 = on(b, 'muDial', 110, 10);
  const m2 = on(b, 'muDial', 120, 140);
  const m3 = on(b, 'muDial', 110, 290);
  const mxOff = mix(mix(mix(0, 38, m1), -32, m2), 26, m3);
  const myOff = mix(mix(mix(0, -28, m1), 24, m2), -20, m3);
  drawCrosshair(g, dialX + mxOff, muY + myOff, 17, P.cyan, muA, 10);

  g.tex(`\\textcolor{${P.cyan}}{\\mu} \\in \\mathbb{R}^n`, dialX, muY - dialR - 36, 36, 'formula', {
    color: P.cyan,
    a: muA,
    glow: 6 * muT,
  });
  tag(g, 'Position Anchor', dialX, muY + dialR + 34, muA * 0.9, P.cyan, {size: 22});

  // --- Dial 2 (Lower-Left): Sigma Shape & Correlation Sculptor ---
  const sigGlow = 6 + 10 * sigT;
  const sigA = intro * mix(0.68, 1.0, sigT);
  drawRing(g, dialX, sigY, dialR, P.gold, {st: 2.6, a: 0.85 * sigA, glow: sigGlow, main: true});

  // Finite cue-driven 3-step covariance morph (1176..1470 -> settles completely before stableFrame 1520!)
  const s1 = on(b, 'sigmaDial', 100, 10);
  const s2 = on(b, 'sigmaDial', 100, 120);
  const s3 = on(b, 'sigmaDial', 90, 225);
  const demoRho = mix(mix(mix(0, 0.68, s1), -0.58, s2), 0.48, s3);
  const demoS11 = mix(mix(mix(1.0, 1.35, s1), 0.85, s2), 1.32, s3);
  const demoCov: Cov2 = [demoS11, demoRho, 1.0];
  for (const [r, col, al] of [
    [1.45, P.gold, 0.45],
    [0.95, P.gold, 0.92],
  ] as const) {
    const pts: Point[] = ellipsePoints([0, 0], demoCov, r, 56).map(([x, y]) => [
      dialX + x * 46,
      sigY - y * 46,
    ]);
    g.path(pts, col, 2.4, al * sigA, false, false, 8 * sigT);
  }
  const dEig = eigen2x2(demoCov);
  g.line(
    [dialX, sigY, dialX + dEig.v1[0] * 64 * sigT, sigY - dEig.v1[1] * 64 * sigT],
    P.white,
    2.2,
    0.82 * sigA,
    true,
  );

  g.tex(`\\textcolor{${P.gold}}{\\Sigma} \\succeq 0`, dialX, sigY - dialR - 36, 36, 'formula', {
    color: P.gold,
    a: sigA,
    glow: 6 * sigT,
  });
  tag(g, 'Shape & Tilt', dialX, sigY + dialR + 34, sigA * 0.9, P.gold, {size: 22});

  // --- Center Converging Luminous Light Streams (mu & Sigma -> GDA) ---
  const streamA = intro * mix(0.28, 0.96, convT);
  const streamT = mix(0.25, 1.0, convT);
  g.bezier([dialX + dialR + 18, muY], [740, muY], [800, 445], [965, 445], P.cyan, {
    st: 3.4,
    a: streamA,
    t: streamT,
    arrow: true,
    glow: 12 * convT,
    main: true,
  });
  g.bezier([dialX + dialR + 18, sigY], [740, sigY], [800, 475], [965, 475], P.gold, {
    st: 3.4,
    a: streamA,
    t: streamT,
    arrow: true,
    glow: 12 * convT,
    main: true,
  });

  // --- Right: Twin 3D Class-Conditional Gaussian Bells Previewing GDA ---
  const previewA = intro * mix(0.32, 1.0, onAt(b, 1280, 180));
  const camOrbit = on(b, 'converge', 180); // 1956..2136 -> settled well before stableFrame 2460
  const cam = makeCam3D({
    yaw: -0.62 + 0.24 * camOrbit,
    pitch: 0.43,
    dist: 12.2,
    cx: 1390,
    cy: 485,
    scale: 1120,
    target: [0, 0, 0.72],
  });

  drawGrid3D(g, cam, {
    xRange: [-3.2, 3.2],
    yRange: [-3.2, 3.2],
    z: 0,
    stepX: 1.066,
    stepY: 1.066,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.22 * previewA,
    borderAlpha: 0.48 * previewA,
    st: 1.0,
    main: true,
  });

  const sharedCov: Cov2 = [0.85, 0.25, 0.85];
  const mu0: readonly [number, number] = [-1.25, -0.65];
  const mu1: readonly [number, number] = [1.25, 0.65];

  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => gaussian2D(u, v, mu0, sharedCov) * 11.2,
      uRange: [-3.2, 1.4],
      vRange: [-3.2, 2.2],
      opts: {
        nu: 24,
        nv: 24,
        color: P.coral,
        color2: P.magenta,
        wireColor: P.coral,
        wireSt: 0.55,
        a: 0.82 * previewA,
        shadeStrength: 0.5,
        yMaxScreen: 856,
        opacityFn: (_u, _v, z, shade) =>
          clamp(0.84 * previewA * shade * (0.08 + 0.92 * Math.pow(clamp(z / 2.2), 0.5))),
        main: true,
      },
    },
    {
      fn: (u, v) => gaussian2D(u, v, mu1, sharedCov) * 11.2,
      uRange: [-1.4, 3.2],
      vRange: [-2.2, 3.2],
      opts: {
        nu: 24,
        nv: 24,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: 0.82 * previewA,
        shadeStrength: 0.5,
        yMaxScreen: 856,
        opacityFn: (_u, _v, z, shade) =>
          clamp(0.84 * previewA * shade * (0.08 + 0.92 * Math.pow(clamp(z / 2.2), 0.5))),
        main: true,
      },
    },
  ]);

  // Ground-plane class contours
  for (const [m, col] of [
    [mu0, P.coral],
    [mu1, P.cyan],
  ] as const) {
    const pts: Vec3[] = ellipsePoints(m, sharedCov, 1.2, 52).map(([x, y]) => [x, y, 0.02]);
    drawCurve3D(g, cam, pts, col, {st: 2.2, a: 0.78 * previewA, glow: 6});
  }

  // Class peak labels projected neatly above the two bells
  const p0 = cam.project([mu0[0], mu0[1], 2.55]);
  const p1 = cam.project([mu1[0], mu1[1], 2.55]);
  if (p0.visible) g.tex(`y = 0`, p0.x, p0.y, 26, 'formula', {color: P.coral, a: 0.94 * previewA});
  if (p1.visible) g.tex(`y = 1`, p1.x, p1.y, 26, 'formula', {color: P.cyan, a: 0.94 * previewA});

  // Top-right unified GDA likelihood formula
  if (gdaW > 0.005) {
    g.tex(`p(x \\mid y) = \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_y},\\, \\textcolor{${P.gold}}{\\Sigma})`, 1410, 142, 42, 'formula', {
      color: P.white,
      a: 0.98,
      write: gdaW,
      glow: 10,
    });
  }
  tag(g, 'Enter GDA', 1410, 826, intro * mix(0.55, 0.96, convT), P.green, {size: 24});
}

const scenes: Record<string, Draw> = {
  l05_11_multivariate_gaussian_def: s11MultivariateGaussianDef,
  l05_12_mean_and_covariance_matrix: s12MeanAndCovarianceMatrix,
  l05_13_gaussian_pdf_anatomy: s13GaussianPdfAnatomy,
  l05_14_scaling_covariance_volume: s14ScalingCovarianceVolume,
  l05_15_positive_off_diagonals: s15PositiveOffDiagonals,
  l05_16_negative_offdiag_question: s16NegativeOffdiagQuestion,
  l05_17_negative_correlation_contours: s17NegativeCorrelationContours,
  l05_18_symmetry_and_eigenvectors: s18SymmetryAndEigenvectors,
  l05_19_shifting_mean_vector: s19ShiftingMeanVector,
  l05_20_gaussian_ready_for_gda: s20GaussianReadyForGda,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
