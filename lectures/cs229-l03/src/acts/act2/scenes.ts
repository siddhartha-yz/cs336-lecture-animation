// Stanford CS229 Lecture 3 · Act 2 (Scenes 11..20):
// Probabilistic Interpretation of Least Squares & Maximum Likelihood Equivalence.
// 100% VISUAL_CONSTITUTION_v3 compliant Refined 3B1B Cinema v3 implementation.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  SAFE,
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  CLT_FACTORS,
  HERO_HOUSE_IDX,
  HOUSE_INTERCEPT,
  HOUSE_SLOPE,
  PORTLAND_HOUSES,
  SLICE_THETA0,
  SLICE_Y0,
  THETA_STAR,
  TUBE_PEAK,
  TUBE_SAMPLES,
  TUBE_SIGMA,
  TUBE_SLOPE,
  cltMorphPdf,
  gaussianPdf,
  jointSurface,
  leastSquaresCost,
  logLikelihoodCurve,
  sharpLikelihood,
  tubeDensity,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

/** Draw a smooth translucent shaded area beneath a 2D curve on `ax` above baseline `yBase`. */
function fillUnderCurve(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  fn: (x: number) => number,
  {
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
    yBase = ax.yRange[0],
    steps = 64,
    fill = P.purple,
    fill2 = P.cyan,
    a = 0.24,
    t = 1,
    main = false,
  }: {
    xMin?: number;
    xMax?: number;
    yBase?: number;
    steps?: number;
    fill?: string;
    fill2?: string;
    a?: number;
    t?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.004 || u <= 0.01) return;
  const xEnd = mix(xMin, xMax, u);
  const baseSy = Math.min(SAFE.bottom, ax.py(yBase));
  const pts: Point[] = [[ax.px(xMin), baseSy]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const sy = Math.max(SAFE.top, Math.min(SAFE.bottom, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), baseSy]);
  g.poly(pts, {fill, fill2, a, fillAlpha: 1, main});
}

// ===========================================================================
// Scene 11: l03_11_why_squared_error_hook (1873f)
// Three side-by-side residual loss curves |r|, r^2 (hero), r^4 + zoomRibbon
// descending into the two-step Probabilistic Modeling -> MLE engine.
// ===========================================================================
function paintS11WhySquaredError(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.65);

  const sqT = on(b, 'sq', 42);
  const absT = on(b, 'abs', 42);
  const quarticT = on(b, 'quartic', 42);
  const probT = on(b, 'probView', 48);
  const deriveT = on(b, 'derive', 42);
  const engineT = on(b, 'engine', 44);
  const mleT = on(b, 'mle', 44);

  // Smoothly dim side curves once we pivot to the probabilistic engine
  const sideDim = mix(1, 0.34, probT);

  // Three crisp 2D loss panels across top half
  const axAbs = createAxes2D({
    x0: 210, x1: 590, y0: 495, y1: 185,
    xRange: [-2.2, 2.2], yRange: [0, 3.0],
  });
  const axSq = createAxes2D({
    x0: 730, x1: 1190, y0: 495, y1: 165,
    xRange: [-2.2, 2.2], yRange: [0, 4.8],
  });
  const axQuart = createAxes2D({
    x0: 1330, x1: 1710, y0: 495, y1: 185,
    xRange: [-2.2, 2.2], yRange: [0, 12.0],
  });

  // 1) Center hero panel: r^2 (starts present and glows gold on `sq`)
  const sqAxesA = intro;
  drawAxes2D(g, axSq, {
    a: sqAxesA * 0.92,
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.1,
    axisColor: P.gloss,
    main: true,
  });
  // Center vertical r=0 guide
  g.line([axSq.px(0), axSq.y0, axSq.px(0), axSq.y1], P.axis, 1.4, sqAxesA * 0.45, false, false, true);

  fillUnderCurve(g, axSq, r => r * r, {
    xMin: -2.1, xMax: 2.1, yBase: 0,
    fill: P.gold, fill2: P.cyan, a: sqAxesA * mix(0.08, 0.22, sqT), t: onAt(b, 20, 56),
  });
  drawCurve2D(g, axSq, r => r * r, {
    xMin: -2.1, xMax: 2.1,
    color: P.gold, st: 4.2, a: sqAxesA, t: onAt(b, 20, 56), glow: mix(6, 16, sqT), main: true,
  });
  // Vertex spotlight dot & residual ticks
  const rSample = 1.25;
  if (sqT > 0.02) {
    drawProbe2D(g, axSq, rSample, rSample * rSample, {
      a: sqT * 0.85, vProgress: sqT, hProgress: 0, color: P.gold, glow: 10,
    });
    drawProbe2D(g, axSq, -rSample, rSample * rSample, {
      a: sqT * 0.85, vProgress: sqT, hProgress: 0, color: P.gold, glow: 10,
    });
  }
  drawGlowDot(g, axSq.px(0), axSq.py(0), 6.5, P.gold, {a: sqAxesA, glow: 12});
  g.tex(`\\textcolor{${P.gold}}{r^2}`, 960, 118, 42, 'formula', {
    a: sqAxesA, write: onAt(b, 30, 44), glow: mix(0, 10, sqT),
  });
  g.tex(`r`, axSq.x1 + 28, axSq.y0 + 2, 22, 'formula', {color: P.gloss, a: sqAxesA * 0.85});

  // 2) Left panel: |r| (enters softly on intro, brightens at `abs`)
  const absA = mix(intro * 0.28, 1, absT) * sideDim;
  drawAxes2D(g, axAbs, {
    a: absA * 0.85,
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.08,
    axisColor: P.axis,
    main: true,
  });
  g.line([axAbs.px(0), axAbs.y0, axAbs.px(0), axAbs.y1], P.axis, 1.2, absA * 0.4, false, false, true);
  drawCurve2D(g, axAbs, r => Math.abs(r), {
    xMin: -2.1, xMax: 2.1,
    color: P.blue, st: 3.4, a: absA, t: mix(0.25, 1, onAt(b, 180, 60)), glow: mix(4, 12, absT * sideDim), main: true,
  });
  drawGlowDot(g, axAbs.px(0), axAbs.py(0), 5, P.blue, {a: absA, glow: 8});
  g.tex(`\\textcolor{${P.blue}}{|r|}`, 400, 132, 36, 'formula', {a: absA, write: 1});
  g.tex(`r`, axAbs.x1 + 26, axAbs.y0 + 2, 21, 'formula', {color: P.gloss, a: absA * 0.8});

  // 3) Right panel: r^4 (enters softly, brightens at `quartic`)
  const quartA = mix(intro * 0.28, 1, quarticT) * sideDim;
  drawAxes2D(g, axQuart, {
    a: quartA * 0.85,
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.08,
    axisColor: P.axis,
    main: true,
  });
  g.line([axQuart.px(0), axQuart.y0, axQuart.px(0), axQuart.y1], P.axis, 1.2, quartA * 0.4, false, false, true);
  drawCurve2D(g, axQuart, r => Math.pow(r, 4), {
    xMin: -1.86, xMax: 1.86,
    color: P.coral, st: 3.4, a: quartA, t: mix(0.25, 1, onAt(b, 220, 60)), glow: mix(4, 12, quarticT * sideDim), main: true,
  });
  drawGlowDot(g, axQuart.px(0), axQuart.py(0), 5, P.coral, {a: quartA, glow: 8});
  g.tex(`\\textcolor{${P.coral}}{r^4}`, 1520, 132, 36, 'formula', {a: quartA, write: 1});
  g.tex(`r`, axQuart.x1 + 26, axQuart.y0 + 2, 21, 'formula', {color: P.gloss, a: quartA * 0.8});

  // Subtle bilingual question anchor beneath the 3 curves before engine rises, fades out cleanly before ribbon arrives
  const hookLabelA = intro * (1 - ease((b.frame - 960) / 36));
  bilingualAnchor(g, 'Why Squared Error', '为何选平方误差', 960, 560, hookLabelA, {
    size: 23, enColor: P.gold, zhColor: P.gloss,
  });

  // 4) ZoomRibbon descending from r^2 into the 2-step probabilistic framework
  if (probT > 0.01) {
    g.zoomRibbon([840, 1080, 515], [520, 1400, 650], P.purple, {
      fill2: P.gold, line: P.gold, st: 1.6, a: probT * 0.85, fillAlpha: 0.18, t: probT, glow: 8, main: true,
    });
  }

  // Two-step engine capsules: translucent dark-tinted jewel gradient fill + crisp glowing outline for 10:1 text contrast
  const step1A = Math.max(probT * 0.45, engineT);
  const step2A = Math.max(deriveT * 0.45, mleT);
  if (step1A > 0.01) {
    g.gradRect([250, 656, 560, 140], P.purple, P.blue, {
      dir: 'x', line: P.purple, st: 1.5, a: step1A * 0.22, glow: 0, main: false,
    });
    g.rect([250, 656, 560, 140], P.purple, 2.2, step1A * 0.95, true, false, mix(4, 12, engineT));
    g.tex(`p(\\textcolor{${P.green}}{y} \\mid \\textcolor{${P.cyan}}{x};\\, \\textcolor{${P.gold}}{\\theta})`, 530, 704, 34, 'formula', {
      a: step1A, write: on(b, 'engine', 44), glow: 6,
    });
    bilingualAnchor(g, 'Probabilistic Model', '分布假设', 530, 762, step1A, {
      size: 21, enColor: P.lightCyan, zhColor: P.white,
    });
  }

  // Connecting luminous flow arrow
  const bridgeT = Math.max(deriveT, mleT);
  if (bridgeT > 0.01) {
    g.bezier([830, 726], [910, 726], [1010, 726], [1090, 726], P.gold, {
      st: 3.4, a: bridgeT, t: bridgeT, arrow: true, glow: 12, main: true,
    });
    g.tex(`\\text{MLE}`, 960, 694, 24, 'formula', {color: P.gold, a: bridgeT * 0.92});
  }

  if (step2A > 0.01) {
    g.gradRect([1110, 656, 560, 140], P.gold, P.cyan, {
      dir: 'x', line: P.gold, st: 1.5, a: step2A * 0.20, glow: 0, main: false,
    });
    g.rect([1110, 656, 560, 140], P.gold, 2.2, step2A * 0.95, true, false, mix(4, 12, mleT));
    g.tex(`\\arg\\max_{\\theta}\\, \\textcolor{${P.gold}}{L(\\theta)}`, 1390, 704, 34, 'formula', {
      a: step2A, write: on(b, 'mle', 44), glow: 6,
    });
    bilingualAnchor(g, 'Maximum Likelihood', '极大似然估计', 1390, 762, step2A, {
      size: 21, enColor: P.gold, zhColor: P.white,
    });
  }
}

// ===========================================================================
// Scene 12: l03_12_noise_generative_model (2060f)
// Left Portland housing scatter with animated cyan->coral->green generative
// noise push; Right color-coded equation & 2-branch decomposition of epsilon.
// ===========================================================================
function paintS12GenerativeNoise(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.2});
  const intro = b.intro(0.6);

  const eqT = on(b, 'eq', 46);
  const linePtsT = on(b, 'linePts', 44);
  const epsPopT = on(b, 'epsPop', 54);
  const focusT = on(b, 'focus', 44);
  const moodT = on(b, 'mood', 38);
  const schoolT = on(b, 'school', 38);
  const pureT = on(b, 'pureNoise', 42);
  const natureT = on(b, 'nature', 56);

  // Left Portland housing coordinate stage
  const ax = createAxes2D({
    x0: 155, x1: 1010, y0: 780, y1: 165,
    xRange: [900, 3050], yRange: [120, 560],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1000, 1500, 2000, 2500, 3000],
    yTicks: [200, 300, 400, 500],
    xFmt: v => `${v}`,
    yFmt: v => `${v}k`,
    gridAlpha: 0.13,
    main: true,
  });

  // Axis labels cleanly inside SAFE bounds
  texWithGloss(g, '面积', `x\\;(\\text{ft}^2)`, 585, 840, 21, {
    glossColor: P.gloss, texColor: P.cyan, a: intro * 0.9,
  });
  texWithGloss(g, '房价', `y\\;(\\$)`, 155, 118, 21, {
    align: 'left', glossColor: P.gloss, texColor: P.green, a: intro * 0.9,
  });

  // Deterministic cyan regression line y = theta^T x
  const lineDraw = onAt(b, 20, 58);
  drawCurve2D(g, ax, x => HOUSE_INTERCEPT + HOUSE_SLOPE * x, {
    xMin: 950, xMax: 2980,
    color: P.cyan, st: 3.8, a: intro, t: lineDraw, glow: 12, main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\theta^T x}`, ax.px(2965), ax.py(HOUSE_INTERCEPT + HOUSE_SLOPE * 2965) + 34, 28, 'formula', {
    a: intro * lineDraw, align: 'right',
  });

  // Replay wave when narration says "大自然先把房价定在直线...再用随机扰动推开"
  const replayPulse = natureT > 0 ? Math.sin(clamp((b.frame - 1632) / 140) * Math.PI) : 0;

  PORTLAND_HOUSES.forEach((pt, idx) => {
    const sx = ax.px(pt.x);
    const syBase = ax.py(pt.yLine);
    const syObs = ax.py(pt.y);
    const isHero = idx === HERO_HOUSE_IDX;

    // Staggered appearance of ideal points & noise push
    const stagger = idx * 0.055;
    const baseDotT = ease((linePtsT - stagger) / 0.55);
    const pushT = ease((epsPopT - stagger) / 0.58);

    // Smooth dim of non-hero points during focus, re-illuminated on nature replay
    const dimFactor = isHero ? 1 : mix(1, mix(0.36, 0.95, natureT), focusT);
    const ptA = intro * dimFactor;

    // Ideal point on regression line (cyan)
    if (baseDotT > 0.01) {
      const rBase = isHero ? mix(5.5, 7.2, focusT) : 5.2;
      drawGlowDot(g, sx, syBase, rBase, P.cyan, {
        a: ptA * baseDotT * mix(1, 0.72, pushT),
        glow: isHero ? 12 : 7,
      });
    }

    // Coral random perturbation arrow epsilon^(i) pushing point off the line
    if (pushT > 0.01) {
      const curY = mix(syBase, syObs, pushT);
      const arrowSt = isHero ? mix(3.2, 4.4, focusT) : 2.6;
      const arrowGlow = (isHero ? 14 : 6) + replayPulse * 8;
      g.line([sx, syBase, sx, curY], P.coral, arrowSt, ptA * pushT, true, isHero, false, arrowGlow);

      // Observed green price dot y^(i)
      const obsA = ptA * ease((pushT - 0.35) / 0.65);
      if (obsA > 0.01) {
        const rObs = isHero ? mix(6.5, 8.2, focusT) : 6.0;
        drawGlowDot(g, sx, curY, rObs, P.green, {a: obsA, glow: isHero ? 14 : 8, main: isHero});
      }
    }

    // Hero callout tags cleanly offset to avoid any dot/line collision
    if (isHero && focusT > 0.02) {
      const midY = (syBase + syObs) * 0.5;
      g.tex(`\\textcolor{${P.coral}}{\\varepsilon^{(i)}}`, sx + 26, midY, 29, 'formula', {
        a: focusT, align: 'left', glow: 8,
      });
      g.tex(`\\textcolor{${P.green}}{y^{(i)}}`, sx, syObs - 28, 28, 'formula', {
        a: focusT, align: 'center', glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\theta^T x^{(i)}}`, sx - 20, syBase + 34, 25, 'formula', {
        a: focusT * 0.9, align: 'right',
      });
    }
  });

  // Right symbolic equation & noise anatomy panel (x: 1090..1850)
  g.tex(`\\textcolor{${P.green}}{y^{(i)}} = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x^{(i)}} + \\textcolor{${P.coral}}{\\varepsilon^{(i)}}`, 1465, 195, 44, 'formula', {
    a: eqT, write: on(b, 'eq', 48), glow: 8,
  });
  bilingualAnchor(g, 'Generative Model', '生成式分解', 1465, 266, eqT * 0.9, {
    size: 22, enColor: P.gold, zhColor: P.gloss,
  });

  // Subtle horizontal rule separating formula from decomposition
  g.line([1130, 312, 1800, 312], P.axis, 1.4, focusT * 0.6, false, false);

  // Decomposition tree rooted at coral epsilon node
  if (focusT > 0.01) {
    const rootX = 1185;
    const rootY = 530;
    drawRing(g, rootX, rootY, 34, P.coral, {st: 3.0, a: focusT, glow: 12, main: true});
    g.tex(`\\textcolor{${P.coral}}{\\varepsilon^{(i)}}`, rootX, rootY, 34, 'formula', {a: focusT, glow: 8});

    // Upper branch: Unmodeled Effects
    const b1T = ease((focusT - 0.1) / 0.9);
    g.bezier([rootX + 36, rootY - 12], [1265, 445], [1305, 425], [1355, 425], P.orange, {
      st: 2.8, a: b1T, t: b1T, arrow: true, glow: 8, main: true,
    });
    // Vertical glowing accent bar (borderless, no card box!)
    g.line([1375, 378, 1375, 488], P.orange, 4.0, b1T, false, true, false, 8);
    bilingualAnchor(g, 'Unmodeled Effects', '未建模因素', 1396, 404, b1T, {
      align: 'left', size: 24, enColor: P.orange, zhColor: P.white,
    });

    // Sub-factors lighting up with exact narration cues
    const moodA = moodT * b1T;
    const schoolA = schoolT * b1T;
    safeText(g, '卖家心情', 1396, 456, 21, 'gloss', {align: 'left', color: P.gold, a: moodA});
    safeText(g, '·  学区口碑  ·  街道环境', 1492, 456, 21, 'gloss', {align: 'left', color: P.gloss, a: schoolA});

    // Lower branch: Pure Random Noise
    if (pureT > 0.01) {
      g.bezier([rootX + 36, rootY + 14], [1265, 625], [1305, 645], [1355, 645], P.coral, {
        st: 2.8, a: pureT, t: pureT, arrow: true, glow: 8, main: true,
      });
      g.line([1375, 600, 1375, 710], P.coral, 4.0, pureT, false, true, false, 8);
      bilingualAnchor(g, 'Random Noise', '纯粹随机噪声', 1396, 626, pureT, {
        align: 'left', size: 24, enColor: P.coral, zhColor: P.white,
      });

      // Miniature stochastic jitter waveform illustrating irreducible noise
      const wavePts: Point[] = [];
      for (let i = 0; i <= 48; i++) {
        const f = i / 48;
        const wx = mix(1396, 1775, f);
        const wy = 682 + 13 * Math.sin(f * 26 + b.frame * 0.06) * Math.cos(f * 11 - 0.5);
        wavePts.push([wx, wy]);
      }
      g.path(wavePts, P.coral, 2.4, pureT * 0.85, false, false, 6);
    }
  }
}

// ===========================================================================
// Scene 13: l03_13_gaussian_iid_assumption (2354f)
// Left: Live CLT convolution of small uniform perturbations morphing N=1 -> 5
// into a luminous purple Gaussian bell. Right: Exact Gaussian PDF & area = 1.
// ===========================================================================
function paintS13GaussianIID(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.6);

  const iidT = on(b, 'iid', 44);
  const gaussT = on(b, 'gauss', 48);
  const pdfT = on(b, 'pdf', 48);
  const areaT = on(b, 'area', 46);
  const cltT = on(b, 'clt', 48);
  const sumT = on(b, 'sum', 54);
  const approxT = on(b, 'approx', 44);

  // -------------------------------------------------------------------------
  // RIGHT PANEL: Exact Gaussian IID Formula & Normalized Bell Curve (Area = 1)
  // -------------------------------------------------------------------------
  g.tex(`\\textcolor{${P.coral}}{\\varepsilon^{(i)}} \\stackrel{\\text{IID}}{\\sim} \\mathcal{N}\\big(0,\\, \\textcolor{${P.purple}}{\\sigma^2}\\big)`, 1410, 128, 38, 'formula', {
    a: Math.max(intro * 0.5, iidT), write: on(b, 'iid', 46), glow: 6,
  });
  g.tex(`p(\\textcolor{${P.coral}}{\\varepsilon^{(i)}}) = \\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.purple}}{\\sigma}} \\exp\\!\\left(-\\frac{(\\textcolor{${P.coral}}{\\varepsilon^{(i)}})^2}{2\\textcolor{${P.purple}}{\\sigma^2}}\\right)`, 1410, 238, 33, 'formula', {
    a: pdfT, write: on(b, 'pdf', 52), glow: 6,
  });

  const axG = createAxes2D({
    x0: 1025, x1: 1805, y0: 760, y1: 375,
    xRange: [-3.4, 3.4], yRange: [0, 0.46],
  });
  const bellA = Math.max(intro * 0.75, gaussT);
  drawAxes2D(g, axG, {
    a: bellA * 0.9,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [],
    xFmt: v => (v === 0 ? '0' : v > 0 ? `+${v}σ` : `${v}σ`),
    gridAlpha: 0.1,
    main: true,
  });

  // Shaded area = 1 under Gaussian curve
  fillUnderCurve(g, axG, z => gaussianPdf(z, 0, 1), {
    xMin: -3.25, xMax: 3.25, yBase: 0,
    fill: P.purple, fill2: P.cyan,
    a: bellA * mix(0.12, 0.34, areaT),
    t: Math.max(0.25, gaussT),
    main: true,
  });

  // Glowing purple Gaussian density curve
  drawCurve2D(g, axG, z => gaussianPdf(z, 0, 1), {
    xMin: -3.25, xMax: 3.25,
    color: P.purple, st: 4.2, a: bellA, t: Math.max(0.18, gaussT), glow: 14, main: true,
  });

  // Mean 0 vertical axis & +/- sigma golden width bracket
  g.line([axG.px(0), axG.y0, axG.px(0), axG.py(gaussianPdf(0))], P.cyan, 2.0, bellA * 0.8, false, false, true);
  if (gaussT > 0.1) {
    const sigY = axG.py(gaussianPdf(1));
    g.line([axG.px(-1), sigY, axG.px(1), sigY], P.gold, 2.4, gaussT * 0.9, true, false, false, 8);
    g.dot(axG.px(-1), sigY, 4.5, P.gold, gaussT);
    g.dot(axG.px(1), sigY, 4.5, P.gold, gaussT);
    g.tex(`\\textcolor{${P.gold}}{2\\sigma}`, axG.px(0), sigY - 24, 24, 'formula', {a: gaussT});
  }

  // Area = 1 integral callout in clean upper-right space of bell plot (arrow stays cleanly outside 2*sigma bar)
  if (areaT > 0.01) {
    g.tex(`\\int_{-\\infty}^{\\infty} p(\\varepsilon)\\,d\\varepsilon = \\textcolor{${P.green}}{1}`, 1660, 428, 25, 'formula', {
      a: areaT, glow: 8,
    });
    g.bezier([1620, 466], [1615, 575], [1585, 640], [1515, 672], P.green, {
      st: 2.0, a: areaT * 0.85, t: areaT, arrow: true, dashed: true,
    });
  }
  bilingualAnchor(g, 'Gaussian PDF', '高斯概率密度', 1415, 832, bellA, {
    size: 22, enColor: P.purple, zhColor: P.gloss,
  });

  // -------------------------------------------------------------------------
  // LEFT PANEL: Live Central Limit Theorem Convolution Stage (N = 1 -> 5)
  // -------------------------------------------------------------------------
  const cltStageA = mix(intro * 0.35, 1, cltT);

  // Subtle vertical divider between left CLT stage and right PDF stage
  g.line([950, 120, 950, 825], P.axis, 1.2, intro * 0.35, false, false, true);

  // Top 4 tiny uniform perturbation sources feeding downward into the sum histogram
  const factorXs = [215, 395, 575, 755];
  CLT_FACTORS.forEach((fac, idx) => {
    const fT = Math.max(cltStageA * 0.3, on(b, fac.cue, 34));
    const cx = factorXs[idx];
    const boxY = 175;
    // Uniform distribution micro-pulse (flat rectangular pdf bar inside subtle axis)
    g.line([cx - 58, boxY + 46, cx + 58, boxY + 46], P.axis, 1.6, fT * 0.85, false, false);
    g.gradRect([cx - 38, boxY + 6, 76, 40], P.blue, P.cyan, {
      dir: 'y', line: P.cyan, st: 1.6, a: fT * 0.88, glow: mix(0, 8, on(b, fac.cue, 34)), main: true,
    });
    safeText(g, fac.label, cx, boxY - 22, 21, 'anchor', {color: P.lightCyan, a: fT});

    // Smooth curved flow lines merging downward into the CLT histogram summit
    const flowT = on(b, fac.cue, 42);
    if (flowT > 0.01) {
      g.bezier([cx, boxY + 56], [cx, 285], [485, 295], [485, 348], P.cyan, {
        st: 2.0, a: flowT * 0.65, t: flowT, arrow: false, dashed: true,
      });
    }
  });

  // Continuous convolution stage N from 1.0 -> 5.0 driven by exact narration cues
  const nStage =
    1 +
    on(b, 'mood', 42) +
    on(b, 'school', 42) +
    on(b, 'traffic', 42) +
    on(b, 'weather', 48);

  const axClt = createAxes2D({
    x0: 135, x1: 845, y0: 760, y1: 375,
    xRange: [-3.2, 3.2], yRange: [0, 0.46],
  });
  drawAxes2D(g, axClt, {
    a: cltStageA * 0.9,
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });

  // 25 smooth gradient histogram bars morphing continuously via Irwin-Hall PDF!
  const nBins = 25;
  const binSpan = 6.0 / nBins;
  const barW = (axClt.px(-3 + binSpan) - axClt.px(-3)) * 0.82;
  for (let i = 0; i < nBins; i++) {
    const zc = -3.0 + (i + 0.5) * binSpan;
    const hVal = cltMorphPdf(zc, nStage);
    const sx = axClt.px(zc) - barW * 0.5;
    const syTop = axClt.py(hVal);
    const barH = Math.max(0, axClt.y0 - syTop);
    if (barH > 1.2) {
      g.gradRect([sx, syTop, barW, barH], P.purple, P.blue, {
        dir: 'y', line: P.lightCyan, st: 0.8, a: cltStageA * 0.72, main: i === 0 || i === nBins - 1,
      });
    }
  }

  // Exact Gaussian target envelope glowing atop the converged sum
  const envA = Math.max(cltStageA * 0.25, sumT);
  drawCurve2D(g, axClt, z => gaussianPdf(z, 0, 1), {
    xMin: -3.1, xMax: 3.1,
    color: P.gold, st: 3.4, a: envA, t: 1, glow: mix(4, 14, sumT), dashed: false, main: true,
  });

  // Live sum counter readout (natural Arabic numeral)
  const kDisp = Math.min(5, Math.max(1, Math.round(nStage)));
  g.tex(`\\sum_{k=1}^{${kDisp}} \\delta_k \\;\\longrightarrow\\; \\mathcal{N}(0, \\sigma^2)`, 490, 355, 25, 'formula', {
    color: P.gold, a: cltT * 0.95,
  });

  // Subtle IID approximation confirmation pulse at end
  if (approxT > 0.01) {
    bilingualAnchor(g, 'IID Approximation', '独立同分布近似', 490, 108, approxT * 0.9, {
      size: 22, enColor: P.green, zhColor: P.gloss,
    });
  }

  bilingualAnchor(g, 'Central Limit Theorem', '中心极限定理', 490, 832, cltStageA, {
    size: 22, enColor: P.cyan, zhColor: P.gloss,
  });
}

// ===========================================================================
// Scene 14: l03_14_conditional_density_tube (2332f) — FLAGSHIP 3D SHOWCASE!
// 3D Gaussian probability ridge standing vertically along regression line
// y = theta^T x over the (x, y) base plane, with 4 golden vertical bell slices.
// ===========================================================================
function paintS14ConditionalDensityTube(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const condT = on(b, 'cond', 48);
  const focusT = on(b, 'focus', 44);
  const distT = on(b, 'dist', 46);
  const ridgeT = on(b, 'ridge', 56);

  // Top formula area: strict mutually exclusive phaseSwap from substitution -> full conditional density!
  const [subA, condEqA] = phaseSwap(on(b, 'cond', 44, -22));
  if (subA > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\varepsilon^{(i)}} = \\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x^{(i)}}`, 960, 100, 42, 'formula', {
      a: intro * subA, write: onAt(b, 14, 42), glow: 8,
    });
  }
  if (condEqA > 0.01) {
    g.tex(`p(\\textcolor{${P.green}}{y^{(i)}} \\mid \\textcolor{${P.cyan}}{x^{(i)}};\\, \\textcolor{${P.gold}}{\\theta}) = \\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.purple}}{\\sigma}} \\exp\\!\\left(-\\frac{(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x^{(i)}})^2}{2\\textcolor{${P.purple}}{\\sigma^2}}\\right)`, 960, 88, 33, 'formula', {
      a: condEqA, write: on(b, 'cond', 48), glow: 6,
    });
  }

  // Secondary compact distribution shorthand cleanly below top formula (y=172)
  if (distT > 0.01) {
    g.tex(`\\textcolor{${P.green}}{y^{(i)}} \\mid \\textcolor{${P.cyan}}{x^{(i)}};\\, \\textcolor{${P.gold}}{\\theta} \\;\\sim\\; \\mathcal{N}\\!\\left(\\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x^{(i)}},\\; \\textcolor{${P.purple}}{\\sigma^2}\\right)`, 960, 174, 30, 'formula', {
      a: distT, write: on(b, 'dist', 42), glow: 8,
    });
  }

  // Smooth continuous 3D camera orbit showcasing the Gaussian ridge depth at cinema scale
  const orbitPhase = ease(b.frame / 2332);
  const yaw = mix(-0.76, -0.48, orbitPhase);
  const pitch = mix(0.31, 0.26, ridgeT * 0.7 + orbitPhase * 0.3);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.5,
    cx: 960,
    cy: 460,
    scale: 1160,
    target: [0, 0, 0.28],
    lightDir: [0.46, -0.52, 0.72],
  });

  // 1) Base (x, y) grid & crisp 3D coordinate axes
  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.74,
    st: 1.3,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [0, 1.42],
    origin: [-1.8, -1.8, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.9,
    st: 2.3,
    main: true,
  });

  // Projected 3D axis labels cleanly outside tips
  const tipX = cam.project([1.96, -1.8, 0]);
  const tipY = cam.project([-1.8, 1.96, 0]);
  const tipZ = cam.project([-1.8, -1.8, 1.54]);
  if (tipX.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, Math.min(1840, tipX.x), Math.min(845, tipX.y), 28, 'formula', {a: intro});
  if (tipY.visible) g.tex(`\\textcolor{${P.green}}{y}`, Math.max(80, tipY.x), Math.min(845, tipY.y), 28, 'formula', {a: intro});
  if (tipZ.visible) {
    g.tex(`\\textcolor{${P.purple}}{p(y \\mid x;\\, \\theta)}`, Math.max(210, tipZ.x - 10), Math.max(225, tipZ.y - 10), 25, 'formula', {
      a: intro * 0.95, align: 'right',
    });
  }

  // 2) Cyan regression line y = theta^T x running across base plane z = 0
  const regPts: Vec3[] = [];
  for (let i = 0; i <= 40; i++) {
    const xv = mix(-1.68, 1.68, i / 40);
    regPts.push([xv, TUBE_SLOPE * xv, 0.006]);
  }
  drawCurve3D(g, cam, regPts, P.cyan, {st: 4.4, a: intro, glow: 14, main: true});

  // 3) Ridge-aligned parametric 3D Gaussian Probability Tube surface!
  // Smoothly rises from base plane as conditional density forms, full splendor on `ridge`.
  const heightGain = mix(0.32, 1.0, Math.max(condT * 0.65, ridgeT));
  const surfA = intro * mix(0.42, 0.86, Math.max(condT * 0.6, ridgeT));
  drawSurface3D(
    g,
    cam,
    (u, v): Vec3 => {
      const x = u;
      const y = Math.max(-1.76, Math.min(1.76, TUBE_SLOPE * u + v));
      const z = tubeDensity(v) * heightGain;
      return [x, y, z];
    },
    [-1.62, 1.62],
    [-0.92, 0.92],
    {
      nu: 32,
      nv: 24,
      color: P.purple,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: surfA,
      shadeStrength: 0.46,
      yMaxScreen: 862,
      opacityFn: (_u, v, _z, shade) => {
        const tailFade = Math.exp(-(v * v) / (2 * 0.50 * 0.50));
        return surfA * shade * mix(0.14, 0.96, tailFade);
      },
      main: true,
    },
  );

  // Luminous crest spine running along the summit of the Gaussian mountain ridge
  const crestPts: Vec3[] = [];
  for (let i = 0; i <= 40; i++) {
    const xv = mix(-1.62, 1.62, i / 40);
    crestPts.push([xv, TUBE_SLOPE * xv, TUBE_PEAK * heightGain + 0.014]);
  }
  drawCurve3D(g, cam, crestPts, P.lightCyan, {st: 3.0, a: surfA * 0.92, glow: 12, main: false});

  // 4) Four bright golden vertical Gaussian cross-section slices + observed data points
  const sliceA = Math.max(focusT * 0.7, distT, ridgeT);
  if (sliceA > 0.02) {
    TUBE_SAMPLES.forEach((smp, idx) => {
      const sStagger = ease((sliceA - idx * 0.08) / 0.72);
      if (sStagger <= 0.01) return;
      const sx3 = smp.x * 1.18;
      const yMean = TUBE_SLOPE * sx3;
      const slicePts: Vec3[] = [];
      for (let j = 0; j <= 36; j++) {
        const eps = mix(-0.88, 0.88, j / 36);
        const y = Math.max(-1.76, Math.min(1.76, yMean + eps));
        slicePts.push([sx3, y, tubeDensity(eps) * heightGain + 0.016]);
      }
      drawCurve3D(g, cam, slicePts, P.gold, {st: 3.4, a: sStagger * 0.96, glow: 12, main: true});

      // Mean anchor dot on the base regression line
      const pMean = cam.project([sx3, yMean, 0]);
      if (pMean.visible) {
        drawGlowDot(g, pMean.x, pMean.y, 5.2, P.cyan, {a: sStagger * 0.9, glow: 8});
      }

      // Observed sample (x^(i), y^(i), 0) with vertical density bar rising to the slice curve
      const yObs = yMean + smp.eps;
      const zObs = tubeDensity(smp.eps) * heightGain;
      const pBase = cam.project([sx3, yObs, 0]);
      const pTop = cam.project([sx3, yObs, zObs]);
      if (pBase.visible && pTop.visible) {
        g.line([pBase.x, pBase.y, pTop.x, pTop.y], P.gold, 2.4, sStagger * 0.9, false, false, true, 8);
        drawGlowDot(g, pBase.x, pBase.y, 6.5, P.green, {a: sStagger, glow: 12});
        drawGlowDot(g, pTop.x, pTop.y, 5.5, P.gold, {a: sStagger, glow: 12});
      }
    });

    // Clean width annotation +/- sigma on the frontmost slice (idx = 3)
    const frontX = TUBE_SAMPLES[3].x * 1.18;
    const frontMeanY = TUBE_SLOPE * frontX;
    const zSig = tubeDensity(TUBE_SIGMA) * heightGain;
    const pLeft = cam.project([frontX, frontMeanY - TUBE_SIGMA, zSig]);
    const pRight = cam.project([frontX, frontMeanY + TUBE_SIGMA, zSig]);
    if (pLeft.visible && pRight.visible && distT > 0.02) {
      g.line([pLeft.x, pLeft.y, pRight.x, pRight.y], P.gold, 2.6, distT, true, false, false, 10);
      const midX = (pLeft.x + pRight.x) * 0.5;
      const midY = (pLeft.y + pRight.y) * 0.5;
      g.tex(`\\textcolor{${P.gold}}{2\\sigma}`, Math.min(1820, midX + 86), midY - 12, 26, 'formula', {a: distT});
    }
  }

  // Clean regression line callout placed in open velvet black space near front-left tip
  const pRegTag = cam.project([-1.72, TUBE_SLOPE * -1.72, 0]);
  if (pRegTag.visible) {
    g.tex(`\\textcolor{${P.cyan}}{y = \\theta^T x}`, Math.max(185, pRegTag.x - 18), Math.min(820, pRegTag.y + 18), 26, 'formula', {
      a: intro * 0.95, align: 'right',
    });
  }

  bilingualAnchor(g, '3D Conditional Density Ridge', '三维条件高斯概率山脊', 960, 846, intro * 0.92, {
    size: 22, enColor: P.purple, zhColor: P.gloss,
  });
}

// ===========================================================================
// Scene 15: l03_15_semicolon_frequentist_note (1709f)
// Giant single-call g.tex with golden spotlight ring locked precisely on `;`,
// symmetric left/right pointers for x^(i) vs theta, and bottom comma strikeout.
// ===========================================================================
function paintS15SemicolonNote(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.8});
  const intro = b.intro(0.6);

  const semiT = on(b, 'semi', 40);
  const paramT = on(b, 'param', 42);
  const commaT = on(b, 'comma', 42);
  const focusT = on(b, 'focus', 44);
  const detT = on(b, 'det', 44);
  const rigorT = on(b, 'rigor', 44);

  // Hero unified equation centered at (960, 235)
  const heroSize = 68;
  const fullW = measureTex(`p\\big(y^{(i)} \\mid x^{(i)} \\,;\\, \\theta\\big)`, heroSize).width;
  const prefixW = measureTex(`p\\big(y^{(i)} \\mid x^{(i)} \\,`, heroSize).width;
  const semiW = measureTex(`;`, heroSize).width;
  const semiX = 960 - fullW * 0.5 + prefixW + semiW * 0.5;
  const heroY = 235;

  g.tex(`p\\big(\\textcolor{${P.green}}{y^{(i)}} \\mid \\textcolor{${P.cyan}}{x^{(i)}} \\textcolor{${P.gold}}{\\,;\\,} \\textcolor{${P.gold}}{\\theta}\\big)`, 960, heroY, heroSize, 'formula', {
    a: intro, write: onAt(b, 16, 46), glow: 8,
  });

  // Precision golden spotlight ring tightening smoothly onto the semicolon `;`
  if (semiT > 0.01) {
    const ringR = mix(72, 38, semiT);
    const pulseR = ringR + 2.2 * Math.sin(b.frame * 0.09);
    drawRing(g, semiX, heroY + 4, pulseR, P.gold, {st: 3.4, a: semiT, glow: 14, main: true});
  }

  // Descending golden callout directly from the semicolon `;` (lowered cleanly below side anchors)
  if (paramT > 0.01) {
    g.line([semiX, heroY + 48, semiX, 434], P.gold, 2.4, paramT, true, true, false, 10);
    bilingualAnchor(g, 'Parameterized By ;', '以参数化读作分号', semiX, 476, paramT, {
      size: 24, enColor: P.gold, zhColor: P.white,
    });
  }

  // Symmetric left & right semantic pointers (spanning x: 240..1680 for crisp apparatus geometry)
  const sideA = Math.max(intro * 0.35, focusT);
  const xPosX = 960 - fullW * 0.5 + measureTex(`p\\big(y^{(i)} \\mid `, heroSize).width + measureTex(`x^{(i)}`, heroSize).width * 0.5;
  const thPosX = 960 + fullW * 0.5 - measureTex(`\\theta\\big)`, heroSize).width * 0.65;

  // Left pointer -> x^(i): Given Observation
  g.bezier([xPosX, heroY + 44], [xPosX - 60, 345], [520, 365], [420, 392], P.cyan, {
    st: 2.6, a: sideA, t: Math.max(0.2, focusT), arrow: true, glow: 8, main: true,
  });
  g.line([230, 354, 230, 444], P.cyan, 4.0, sideA, false, true, false, 8);
  g.tex(`\\textcolor{${P.cyan}}{x^{(i)}}`, 255, 378, 30, 'formula', {align: 'left', a: sideA});
  bilingualAnchor(g, 'Given Observation', '给定观测特征', 255, 424, sideA, {
    align: 'left', size: 21, enColor: P.lightCyan, zhColor: P.gloss,
  });

  // Right pointer -> theta: Deterministic Parameter (not random variable)
  const rightA = Math.max(sideA, detT);
  g.bezier([thPosX, heroY + 44], [thPosX + 60, 345], [1400, 365], [1480, 392], P.gold, {
    st: 2.6, a: rightA, t: Math.max(0.2, focusT), arrow: true, glow: 10, main: true,
  });
  g.line([1690, 354, 1690, 444], P.gold, 4.0, rightA, false, true, false, 10);
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, 1665, 378, 30, 'formula', {align: 'right', a: rightA});
  bilingualAnchor(g, 'Deterministic Parameter', '确定性待估参数', 1665, 424, rightA, {
    align: 'right', size: 21, enColor: P.gold, zhColor: P.white,
  });

  // Horizontal subtle divider above comparison strip
  g.line([230, 536, 1690, 536], P.axis, 1.4, Math.max(intro * 0.35, commaT) * 0.65, false, true);

  // Bottom minimalist contrast: Valid Semicolon (left) vs Invalid Comma Strikeout (right)
  const compA = Math.max(intro * 0.25, commaT);
  const validGlow = mix(6, 14, rigorT);
  const invalidDim = mix(1, 0.36, rigorT);

  // Left: Valid Frequentist notation (dark-tinted translucent jewel fill + crisp glowing green border for razor contrast!)
  g.gradRect([260, 580, 590, 158], P.green, P.blue, {
    dir: 'x', line: P.green, st: 1.4, a: compA * 0.20, glow: 0, main: false,
  });
  g.rect([260, 580, 590, 158], P.green, 2.2, compA * 0.95, true, false, validGlow);
  g.tex(`p\\big(y^{(i)} \\mid x^{(i)} \\textcolor{${P.gold}}{\\,;\\,} \\theta\\big)`, 555, 636, 38, 'formula', {
    a: compA, glow: 6,
  });
  bilingualAnchor(g, 'Frequentist Convention', '频率学派严谨记号', 555, 704, compA, {
    size: 21, enColor: P.green, zhColor: P.white,
  });

  // Right: Incorrect Comma notation with crisp coral diagonal strikethrough
  g.line([1070, 580, 1660, 580], P.coral, 1.8, compA * 0.55 * invalidDim, false, true, true);
  g.line([1070, 738, 1660, 738], P.coral, 1.8, compA * 0.55 * invalidDim, false, true, true);
  g.tex(`p\\big(y^{(i)} \\mid x^{(i)} \\textcolor{${P.coral}}{\\,,\\,} \\theta\\big)`, 1365, 636, 38, 'formula', {
    a: compA * 0.82 * invalidDim,
  });
  // Crisp diagonal coral strike line over the comma expression
  if (commaT > 0.05) {
    const sx0 = 1235;
    const sy0 = 668;
    const sx1 = mix(sx0, 1495, commaT);
    const sy1 = mix(sy0, 604, commaT);
    g.line([sx0, sy0, sx1, sy1], P.coral, 3.8, commaT * invalidDim, false, false, false, 10);
  }
  bilingualAnchor(g, 'Not a Random Variable', '不对参数取随机条件', 1365, 704, compA * invalidDim, {
    size: 21, enColor: P.coral, zhColor: P.gloss,
  });

  bilingualAnchor(g, 'Semicolon Notation', '参数化分号约定', 960, 822, intro * 0.85, {
    size: 21, enColor: P.gloss, zhColor: P.axis,
  });
}

// ===========================================================================
// Scene 16: l03_16_likelihood_vs_probability (2112f) — SHOWCASE PNG!
// Top unified IID product formula + Center 3D shared surface f(y, theta)
// sliced by orthogonal Blue (Probability of Data) & Gold (Likelihood of theta)
// planes, linked to clean Left & Right 2D cross-section plots!
// ===========================================================================
function paintS16LikelihoodVsProb(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);

  const prodT = on(b, 'prod', 48);
  const focusT = on(b, 'focus', 44);
  const sameT = on(b, 'sameFn', 42);
  const probT = on(b, 'probSlice', 50);
  const likT = on(b, 'likSlice', 50);
  const bigLT = on(b, 'bigL', 42);

  // Top unified joint likelihood product equation
  g.tex(`\\textcolor{${P.gold}}{L(\\theta)} = p(\\vec{y} \\mid X;\\, \\theta) = \\prod_{i=1}^{m} \\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.purple}}{\\sigma}} \\exp\\!\\left(-\\frac{(\\textcolor{${P.green}}{y^{(i)}} - \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x^{(i)}})^2}{2\\textcolor{${P.purple}}{\\sigma^2}}\\right)`, 960, 96, 30, 'formula', {
    a: Math.max(intro * 0.55, prodT), write: onAt(b, 20, 52), glow: mix(4, 10, bigLT),
  });

  // Subtle top-secondary duality callout
  bilingualAnchor(g, 'Same Mathematical Function · Two Perspectives', '同一数学函数 · 两种固定视角', 960, 178, Math.max(focusT * 0.7, sameT), {
    size: 21, enColor: P.lightCyan, zhColor: P.gloss,
  });

  // -------------------------------------------------------------------------
  // CENTER 3D SHARED SURFACE f(y, theta) with orthogonal slicing planes
  // -------------------------------------------------------------------------
  const orbit = ease(b.frame / 2112);
  const cam = makeCam3D({
    yaw: mix(-0.76, -0.58, orbit),
    pitch: 0.44,
    dist: 5.5,
    cx: 960,
    cy: 565,
    scale: 730,
    target: [0, 0, 0.34],
    lightDir: [0.45, -0.55, 0.70],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: 0,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.axis,
    a: intro * 0.3,
    borderAlpha: intro * 0.65,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    zRange: [0, 1.32],
    origin: [-1.4, -1.4, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.88,
    st: 2.0,
    main: true,
  });

  const pAxisY = cam.project([1.58, -1.4, 0]);
  const pAxisTh = cam.project([-1.4, 1.58, 0]);
  const pAxisZ = cam.project([-1.4, -1.4, 1.46]);
  if (pAxisY.visible) g.tex(`\\textcolor{${P.cyan}}{y}`, pAxisY.x, pAxisY.y, 26, 'formula', {a: intro});
  if (pAxisTh.visible) g.tex(`\\textcolor{${P.gold}}{\\theta}`, pAxisTh.x - 16, pAxisTh.y + 22, 26, 'formula', {a: intro});
  if (pAxisZ.visible) g.tex(`\\textcolor{${P.purple}}{f(y, \\theta)}`, pAxisZ.x - 10, pAxisZ.y - 8, 23, 'formula', {a: intro * 0.9, align: 'right'});

  // Painter-sorted 3D surface + optional blue & gold translucent slicing planes!
  const surfaces: Parameters<typeof drawSurfaces3D>[2][number][] = [
    {
      fn: (u, v) => [u, v, jointSurface(u, v)],
      uRange: [-1.35, 1.35],
      vRange: [-1.35, 1.35],
      opts: {
        nu: 24,
        nv: 24,
        color: P.purple,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: intro * 0.62,
        yMaxScreen: 865,
        main: true,
      },
    },
  ];

  // Blue vertical slicing blade at fixed theta = SLICE_THETA0 (varies y -> Probability of Data)
  if (probT > 0.02) {
    const zTop = mix(0.05, 1.24, probT);
    surfaces.push({
      fn: (u, v) => [u, SLICE_THETA0, v],
      uRange: [-1.35, 1.35],
      vRange: [0, zTop],
      opts: {
        nu: 12,
        nv: 6,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.cyan,
        wireSt: 0.7,
        a: probT * 0.24,
        yMaxScreen: 865,
        main: false,
      },
    });
  }

  // Gold orthogonal slicing blade at fixed y = SLICE_Y0 (varies theta -> Likelihood of theta)
  if (likT > 0.02) {
    const zTop = mix(0.05, 1.24, likT);
    surfaces.push({
      fn: (u, v) => [SLICE_Y0, u, v],
      uRange: [-1.35, 1.35],
      vRange: [0, zTop],
      opts: {
        nu: 12,
        nv: 6,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.7,
        a: likT * 0.26,
        yMaxScreen: 865,
        main: false,
      },
    });
  }

  drawSurfaces3D(g, cam, surfaces);

  // Crisp glowing intersection curves painted ON TOP of the 3D surface!
  if (probT > 0.02) {
    const cPts: Vec3[] = [];
    for (let i = 0; i <= 40; i++) {
      const yv = mix(-1.35, 1.35, i / 40);
      cPts.push([yv, SLICE_THETA0, jointSurface(yv, SLICE_THETA0) + 0.018]);
    }
    drawCurve3D(g, cam, cPts, P.cyan, {st: 4.0, a: probT, glow: 14, main: true});
  }
  if (likT > 0.02) {
    const lPts: Vec3[] = [];
    for (let i = 0; i <= 40; i++) {
      const tv = mix(-1.35, 1.35, i / 40);
      lPts.push([SLICE_Y0, tv, jointSurface(SLICE_Y0, tv) + 0.018]);
    }
    drawCurve3D(g, cam, lPts, P.gold, {st: 4.0, a: likT, glow: 14, main: true});
  }

  // Glowing white/gold intersection point where both slices meet!
  if (probT > 0.1 && likT > 0.1) {
    const pInt = cam.project([SLICE_Y0, SLICE_THETA0, jointSurface(SLICE_Y0, SLICE_THETA0) + 0.02]);
    if (pInt.visible) {
      drawGlowDot(g, pInt.x, pInt.y, 7.0, P.white, {a: Math.min(probT, likT), glow: 14});
    }
  }

  // -------------------------------------------------------------------------
  // LEFT 2D READOUT PLOT: Fixed theta -> Probability of Data p(y; theta_0)
  // -------------------------------------------------------------------------
  const leftA = Math.max(intro * 0.18, probT);
  const axLeft = createAxes2D({
    x0: 105, x1: 475, y0: 690, y1: 395,
    xRange: [-1.45, 1.45], yRange: [0, 1.25],
  });
  drawAxes2D(g, axLeft, {
    a: leftA * 0.9,
    xTicks: [-1, 0, 1],
    yTicks: [],
    gridAlpha: 0.09,
    axisColor: P.blue,
    main: true,
  });
  fillUnderCurve(g, axLeft, yv => jointSurface(yv, SLICE_THETA0), {
    xMin: -1.4, xMax: 1.4, yBase: 0,
    fill: P.cyan, fill2: P.blue, a: leftA * 0.28, t: Math.max(0.25, probT),
  });
  drawCurve2D(g, axLeft, yv => jointSurface(yv, SLICE_THETA0), {
    xMin: -1.4, xMax: 1.4,
    color: P.cyan, st: 3.8, a: leftA, t: Math.max(0.25, probT), glow: mix(4, 14, probT), main: true,
  });
  g.tex(`p(\\textcolor{${P.cyan}}{y};\\, \\theta_0)`, 290, 342, 32, 'formula', {a: leftA});
  texWithGloss(g, '固定', `\\theta_0`, 290, 294, 21, {
    glossColor: P.gloss, texColor: P.cyan, a: leftA * 0.9,
  });
  g.tex(`\\textcolor{${P.cyan}}{y}`, axLeft.x1 + 24, axLeft.y0 + 2, 22, 'formula', {a: leftA});
  bilingualAnchor(g, 'Probability of Data', '数据的概率', 290, 762, leftA, {
    size: 21, enColor: P.cyan, zhColor: P.white,
  });

  // Curved cyan link from 3D blue slice to Left 2D plot (sails cleanly above the theta axis label!)
  if (probT > 0.05) {
    const pBlueEdge = cam.project([-1.35, SLICE_THETA0, 0.72]);
    if (pBlueEdge.visible) {
      g.bezier([pBlueEdge.x, pBlueEdge.y], [650, 445], [565, 455], [492, 488], P.cyan, {
        st: 2.4, a: probT * 0.85, t: probT, arrow: true, dashed: true, glow: 8,
      });
    }
  }

  // -------------------------------------------------------------------------
  // RIGHT 2D READOUT PLOT: Fixed y -> Likelihood of Parameters L(theta)
  // -------------------------------------------------------------------------
  const rightA = Math.max(intro * 0.18, likT);
  const axRight = createAxes2D({
    x0: 1445, x1: 1815, y0: 690, y1: 395,
    xRange: [-1.45, 1.45], yRange: [0, 1.25],
  });
  drawAxes2D(g, axRight, {
    a: rightA * 0.9,
    xTicks: [-1, 0, 1],
    yTicks: [],
    gridAlpha: 0.09,
    axisColor: P.gold,
    main: true,
  });
  fillUnderCurve(g, axRight, tv => jointSurface(SLICE_Y0, tv), {
    xMin: -1.4, xMax: 1.4, yBase: 0,
    fill: P.gold, fill2: P.orange, a: rightA * 0.28, t: Math.max(0.25, likT),
  });
  drawCurve2D(g, axRight, tv => jointSurface(SLICE_Y0, tv), {
    xMin: -1.4, xMax: 1.4,
    color: P.gold, st: 3.8, a: rightA, t: Math.max(0.25, likT), glow: mix(4, 14, likT), main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{L(\\theta)}`, 1630, 342, 34, 'formula', {a: rightA, glow: mix(0, 10, bigLT)});
  texWithGloss(g, '固定数据', `(X, \\vec{y})`, 1630, 294, 21, {
    glossColor: P.gloss, texColor: P.gold, a: rightA * 0.9,
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, axRight.x1 + 24, axRight.y0 + 2, 22, 'formula', {a: rightA});
  bilingualAnchor(g, 'Likelihood', '参数的似然', 1630, 762, rightA, {
    size: 21, enColor: P.gold, zhColor: P.white,
  });

  // Curved gold link from 3D gold slice to Right 2D plot
  if (likT > 0.05) {
    const pGoldEdge = cam.project([SLICE_Y0, 1.35, 0.55]);
    if (pGoldEdge.visible) {
      g.bezier([pGoldEdge.x, pGoldEdge.y], [1355, 515], [1395, 520], [1428, 525], P.gold, {
        st: 2.4, a: likT * 0.85, t: likT, arrow: true, dashed: true, glow: 8,
      });
    }
  }
}

// ===========================================================================
// Scene 17: l03_17_mle_and_log_transform (1872f)
// Synchronized Left L(theta) sharp peak <-> Center strictly monotonic log(.)
// <-> Right broad smooth log-likelihood ell(theta) sharing identical theta*.
// ===========================================================================
function paintS17MleAndLog(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.6);

  const mleT = on(b, 'mle', 44);
  const maxLT = on(b, 'maxL', 44);
  const focusT = on(b, 'focus', 44);
  const monoT = on(b, 'mono', 48);
  const sameT = on(b, 'samePeak', 48);
  const logDefT = on(b, 'logDef', 46);

  // Top unified equivalence objective
  g.tex(`\\textcolor{${P.green}}{\\theta^*} = \\arg\\max_{\\theta}\\, \\textcolor{${P.gold}}{L(\\theta)} = \\arg\\max_{\\theta}\\, \\textcolor{${P.purple}}{\\ell(\\theta)}`, 960, 96, 38, 'formula', {
    a: Math.max(intro * 0.5, mleT), write: on(b, 'mle', 48), glow: 6,
  });

  // Left Plot: Sharp narrow Likelihood L(theta)
  const axL = createAxes2D({
    x0: 120, x1: 700, y0: 645, y1: 235,
    xRange: [0.5, 3.9], yRange: [0, 1.15],
  });
  drawAxes2D(g, axL, {
    a: intro * 0.92,
    xTicks: [1, 2, 3],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  fillUnderCurve(g, axL, sharpLikelihood, {
    xMin: 0.6, xMax: 3.8, yBase: 0,
    fill: P.gold, fill2: P.orange, a: intro * 0.24, t: onAt(b, 20, 56),
  });
  drawCurve2D(g, axL, sharpLikelihood, {
    xMin: 0.6, xMax: 3.8,
    color: P.gold, st: 4.0, a: intro, t: onAt(b, 20, 56), glow: 14, main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{L(\\theta)}`, 410, 192, 34, 'formula', {a: intro});
  g.tex(`\\theta`, axL.x1 + 26, axL.y0 + 2, 22, 'formula', {color: P.gloss, a: intro * 0.9});

  // Green peak vertical line on Left Plot
  const peakA = Math.max(maxLT, sameT);
  if (peakA > 0.01) {
    const sx = axL.px(THETA_STAR);
    const syTop = axL.py(sharpLikelihood(THETA_STAR));
    g.line([sx, axL.y0, sx, syTop], P.green, 2.8, peakA, false, true, true, 12);
    drawGlowDot(g, sx, syTop, 7.5, P.green, {a: peakA, glow: 14});
    g.tex(`\\textcolor{${P.green}}{\\theta^*}`, sx, axL.y0 + 42, 28, 'formula', {a: peakA, glow: 8});
  }

  // Center Monotonic log(.) Bridge Plot
  const midA = Math.max(focusT * 0.55, monoT);
  const axLog = createAxes2D({
    x0: 795, x1: 1125, y0: 545, y1: 315,
    xRange: [0.1, 3.4], yRange: [-1.4, 1.4],
  });
  if (midA > 0.01) {
    drawAxes2D(g, axLog, {
      a: midA * 0.78,
      xTicks: [],
      yTicks: [],
      gridAlpha: 0.06,
      axisColor: P.axis,
      main: true,
    });
    drawCurve2D(g, axLog, u => Math.log(u), {
      xMin: 0.28, xMax: 3.3,
      color: P.cyan, st: 3.4, a: midA, t: Math.max(0.25, monoT), glow: 12, main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\log(\\cdot)}`, 960, 278, 30, 'formula', {a: midA});
    bilingualAnchor(g, 'Strictly Monotonic', '严格单调递增', 960, 588, midA, {
      size: 20, enColor: P.cyan, zhColor: P.gloss,
    });
  }

  // Right Plot: Broad smooth Log-Likelihood ell(theta) = log L(theta)
  const rightA = Math.max(intro * 0.25, monoT);
  const axR = createAxes2D({
    x0: 1220, x1: 1800, y0: 645, y1: 235,
    xRange: [0.5, 3.9], yRange: [-18, 2.5],
  });
  drawAxes2D(g, axR, {
    a: rightA * 0.92,
    xTicks: [1, 2, 3],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  const ellFn = (th: number) => -5.2 * (th - THETA_STAR) * (th - THETA_STAR) + 0.6;
  fillUnderCurve(g, axR, ellFn, {
    xMin: 0.6, xMax: 3.8, yBase: -18,
    fill: P.purple, fill2: P.cyan, a: rightA * 0.22, t: Math.max(0.2, monoT),
  });
  drawCurve2D(g, axR, ellFn, {
    xMin: 0.6, xMax: 3.8,
    color: P.purple, st: 4.0, a: rightA, t: Math.max(0.2, monoT), glow: 14, main: true,
  });
  g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)} = \\log L(\\theta)`, 1510, 192, 34, 'formula', {a: rightA});
  g.tex(`\\theta`, axR.x1 + 26, axR.y0 + 2, 22, 'formula', {color: P.gloss, a: rightA * 0.9});

  // Identical green peak vertical line on Right Plot + horizontal golden laser connecting the two summits!
  if (sameT > 0.01) {
    const sxR = axR.px(THETA_STAR);
    const syRTop = axR.py(ellFn(THETA_STAR));
    g.line([sxR, axR.y0, sxR, syRTop], P.green, 2.8, sameT, false, true, true, 12);
    drawGlowDot(g, sxR, syRTop, 7.5, P.green, {a: sameT, glow: 14});
    g.tex(`\\textcolor{${P.green}}{\\theta^*}`, sxR, axR.y0 + 42, 28, 'formula', {a: sameT, glow: 8});

    // Horizontal luminous golden peak-alignment beam spanning left summit -> right summit!
    const sxL = axL.px(THETA_STAR);
    const syLTop = axL.py(sharpLikelihood(THETA_STAR));
    g.bezier([sxL + 12, syLTop], [760, syLTop - 32], [1160, syRTop - 32], [sxR - 12, syRTop], P.gold, {
      st: 2.6, a: sameT * 0.9, t: sameT, arrow: true, dashed: true, glow: 12, main: false,
    });
  }

  // Synchronized live golden probe dot sweeping smoothly and settling on theta*
  if (monoT > 0.1) {
    const sweepU = clamp((b.frame - 1180) / 280);
    const thetaCur = THETA_STAR + 0.95 * Math.sin(sweepU * Math.PI * 1.5) * (1 - ease(sweepU));
    const probeA = monoT * (1 - ease((b.frame - 1540) / 80) * 0.85);
    if (probeA > 0.02) {
      drawGlowDot(g, axL.px(thetaCur), axL.py(sharpLikelihood(thetaCur)), 6.0, P.gold, {a: probeA, glow: 12});
      drawGlowDot(g, axR.px(thetaCur), axR.py(ellFn(thetaCur)), 6.0, P.purple, {a: probeA, glow: 12});
    }
  }

  // Bottom unified log-product-to-sum identity
  g.tex(`\\log\\!\\left(\\prod_{i=1}^{m} a_i\\right) = \\sum_{i=1}^{m} \\log a_i`, 960, 748, 33, 'formula', {
    a: Math.max(focusT * 0.35, logDefT), write: on(b, 'logDef', 46), glow: 6,
  });
  bilingualAnchor(g, 'Log-Likelihood', '对数似然变换', 960, 848, Math.max(intro * 0.5, logDefT), {
    size: 21, enColor: P.purple, zhColor: P.gloss,
  });
}

// ===========================================================================
// Scene 18: l03_18_log_likelihood_algebra (1838f) — SHOWCASE PNG!
// Four-beat color-coded algebraic cascade with glowing spine, pinpoint
// log-exp cancellation slashes, and three color-coded structural brackets.
// ===========================================================================
function paintS18LogLikelihoodAlgebra(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8});
  const intro = b.intro(0.55);

  const sumT = on(b, 'sum', 44);
  const splitT = on(b, 'split', 44);
  const cancelT = on(b, 'cancel', 42);
  const finalT = on(b, 'final', 48);
  const term1T = on(b, 'term1', 38);
  const term2T = on(b, 'term2', 38);
  const rssT = on(b, 'rss', 40);

  // Left vertical derivation progression spine (main: true, nicely balanced horizontally)
  const spineX = 240;
  const ys = [148, 294, 468, 658];
  g.line([spineX, ys[0], spineX, mix(ys[0], ys[3], Math.max(0.32, finalT))], P.axis, 2.0, intro * 0.55, false, true);

  // Row dimming choreography: current step at 1.0, previous steps settle to crisp 0.42
  const r1A = intro * mix(1, 0.42, sumT);
  const r2A = sumT * mix(1, 0.42, splitT);
  const r3A = splitT * mix(1, 0.50, finalT);
  const r4A = finalT;

  // Spine milestone nodes
  drawGlowDot(g, spineX, ys[0], 6.5, P.purple, {a: intro, glow: mix(10, 4, sumT), main: true});
  if (sumT > 0.01) drawGlowDot(g, spineX, ys[1], 6.5, P.cyan, {a: sumT, glow: mix(12, 4, splitT), main: true});
  if (splitT > 0.01) drawGlowDot(g, spineX, ys[2], 6.5, P.gold, {a: splitT, glow: mix(12, 5, finalT), main: true});
  if (finalT > 0.01) drawGlowDot(g, spineX, ys[3], 8.0, P.green, {a: finalT, glow: 16, main: true});

  // Row 1: Log of IID product
  g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)} = \\log \\prod_{i=1}^{m} \\frac{1}{\\sqrt{2\\pi}\\sigma} \\exp\\!\\left(-\\frac{(y^{(i)} - \\theta^T x^{(i)})^2}{2\\sigma^2}\\right)`, 310, ys[0], 33, 'formula', {
    align: 'left', a: r1A, write: onAt(b, 14, 46),
  });

  // Curved transformation connector 1 -> 2
  if (sumT > 0.01) {
    g.bezier([spineX, ys[0] + 12], [spineX - 42, (ys[0] + ys[1]) * 0.5], [spineX - 42, (ys[0] + ys[1]) * 0.5], [spineX - 8, ys[1] - 10], P.cyan, {
      st: 2.2, a: sumT * 0.85, t: sumT, arrow: true, glow: 6,
    });
    g.tex(`= \\sum_{i=1}^{m} \\log\\!\\left[\\frac{1}{\\sqrt{2\\pi}\\sigma} \\exp\\!\\left(-\\frac{(y^{(i)} - \\theta^T x^{(i)})^2}{2\\sigma^2}\\right)\\right]`, 380, ys[1], 33, 'formula', {
      align: 'left', a: r2A, write: on(b, 'sum', 44),
    });
  }

  // Row 3: Split constant + log(exp(...)) with pinpoint cancellation slashes!
  if (splitT > 0.01) {
    g.bezier([spineX, ys[1] + 12], [spineX - 42, (ys[1] + ys[2]) * 0.5], [spineX - 42, (ys[1] + ys[2]) * 0.5], [spineX - 8, ys[2] - 10], P.gold, {
      st: 2.2, a: splitT * 0.85, t: splitT, arrow: true, glow: 6,
    });
    const row3X = 380;
    const row3Size = 33;
    g.tex(`= \\sum_{i=1}^{m} \\left[\\log\\frac{1}{\\sqrt{2\\pi}\\sigma} + \\textcolor{${P.gold}}{\\log\\exp}\\!\\left(-\\frac{(y^{(i)} - \\theta^T x^{(i)})^2}{2\\sigma^2}\\right)\\right]`, row3X, ys[2], row3Size, 'formula', {
      align: 'left', a: r3A, write: on(b, 'split', 44),
    });

    // Exact measured coordinates of `\log\exp` for crisp glowing coral cancellation slashes!
    if (cancelT > 0.01) {
      const preW = measureTex(`= \\sum_{i=1}^{m} \\left[\\log\\frac{1}{\\sqrt{2\\pi}\\sigma} + \\right.`, row3Size).width;
      const tokW = measureTex(`\\log\\exp`, row3Size).width;
      const cx0 = row3X + preW - 4;
      const cx1 = row3X + preW + tokW + 6;
      const slashA = cancelT * mix(1, 0.72, finalT);

      // Diagonal strike slash smoothly drawing across log exp
      g.line(
        [cx0, ys[2] + 22, mix(cx0, cx1, cancelT), mix(ys[2] + 22, ys[2] - 22, cancelT)],
        P.coral, 3.6, slashA, false, true, false, 12,
      );
      // Clean callout floating in open black space well above the cancellation
      bilingualAnchor(g, 'Log Cancels Exp', '对数与指数抵消', (cx0 + cx1) * 0.5, ys[2] - 74, slashA, {
        size: 20, enColor: P.gold, zhColor: P.coral,
      });
    }
  }

  // Wide subtle horizontal luminous stage rule above the triumphant simplified result
  const ruleA = Math.max(intro * 0.35, finalT);
  g.line([290, 568, 1720, 568], P.gold, 1.8, ruleA * 0.55, false, true, false, 6);

  // Row 4: Final simplified color-coded log-likelihood equation!
  if (finalT > 0.01) {
    const r4X = 315;
    const r4Size = 40;
    g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)} = \\textcolor{${P.gloss}}{m\\log\\frac{1}{\\sqrt{2\\pi}\\sigma}} \\;-\\; \\textcolor{${P.gold}}{\\frac{1}{\\sigma^2}} \\cdot \\textcolor{${P.cyan}}{\\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2}`, r4X, ys[3], r4Size, 'formula', {
      align: 'left', a: r4A, write: on(b, 'final', 48), glow: 8,
    });

    // Exact horizontal spans for the 3 semantic under-brackets (measured with measureTex!)
    const wHead = measureTex(`\\ell(\\theta) = `, r4Size).width;
    const wTerm1 = measureTex(`m\\log\\frac{1}{\\sqrt{2\\pi}\\sigma}`, r4Size).width;
    const wMinus = measureTex(`\\;-\\;`, r4Size).width;
    const wTerm2 = measureTex(`\\frac{1}{\\sigma^2}`, r4Size).width;
    const wDot = measureTex(`\\cdot `, r4Size).width;
    const wRss = measureTex(`\\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2`, r4Size).width;

    const xT1a = r4X + wHead;
    const xT1b = xT1a + wTerm1;
    const xT2a = xT1b + wMinus;
    const xT2b = xT2a + wTerm2;
    const xRssa = xT2b + wDot;
    const xRssb = xRssa + wRss;

    const brY = 738;
    // Two-tier staggered stems guarantee > 80px air between adjacent under-bracket labels!
    const drawUnderBar = (
      xa: number,
      xb: number,
      col: string,
      al: number,
      en: string,
      zh: string,
      stemLen = 18,
    ) => {
      if (al <= 0.01) return;
      const cx = (xa + xb) * 0.5;
      g.path([[xa, brY - 10], [xa, brY], [xb, brY], [xb, brY - 10]], col, 2.6, al, true, false, 8);
      g.line([cx, brY, cx, brY + stemLen], col, 2.2, al, false, false);
      bilingualAnchor(g, en, zh, cx, brY + stemLen + 26, al, {
        size: 21, enColor: col, zhColor: P.white,
      });
    };

    drawUnderBar(xT1a, xT1b, P.gloss, Math.max(finalT * 0.4, term1T), 'Constant', '常数项', 18);
    drawUnderBar(xT2a, xT2b, P.gold, Math.max(finalT * 0.4, term2T), 'Positive Scale', '正缩放系数', 76);
    drawUnderBar(xRssa, xRssb, P.cyan, Math.max(finalT * 0.4, rssT), 'Squared Residual', '残差平方和', 18);
  }
}

// ===========================================================================
// Scene 19: l03_19_sigma_role_question (kind='question', 1597f + 180f hold!)
// SHOWCASE PNG! Keeps (960, 831) 100% SPOTLESS (all marks strictly y <= 748!)
// so the #FFD43B golden countdown ring at (960, 831) has lavish black air!
// ===========================================================================
function paintS19SigmaQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);

  const sigT = on(b, 'sig', 42);
  const focusT = on(b, 'focus', 44);
  const thinkT = on(b, 'think', 44);
  const tenXT = on(b, 'tenX', 120);
  const thetaStarT = on(b, 'thetaStar', 44);

  // Top unified log-likelihood equation with glowing coral sigma / sigma^2 (y = 122)
  const eqSize = 37;
  g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)} = m\\log\\frac{1}{\\sqrt{2\\pi}\\,\\textcolor{${P.coral}}{\\sigma}} \\;-\\; \\frac{1}{\\textcolor{${P.coral}}{\\sigma^2}} \\cdot \\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2`, 960, 122, eqSize, 'formula', {
    a: intro, write: 1, glow: 6,
  });

  // Subtle breathing coral aura rings locked dead-center onto both sigma occurrences
  const pulse = 0.5 + 0.5 * Math.sin(b.frame * 0.11);
  if (sigT > 0.02) {
    const eqW = measureTex(`\\ell(\\theta) = m\\log\\frac{1}{\\sqrt{2\\pi}\\,\\sigma} \\;-\\; \\frac{1}{\\sigma^2} \\cdot \\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2`, eqSize).width;
    const xLeft = 960 - eqW * 0.5;
    const xSig1 = xLeft + measureTex(`\\ell(\\theta) = m\\log\\frac{1}{\\sqrt{2\\pi}\\,\\sigma}`, eqSize).width - 14;
    const xSig2 = xLeft + measureTex(`\\ell(\\theta) = m\\log\\frac{1}{\\sqrt{2\\pi}\\,\\sigma} \\;-\\; \\frac{1}{2}`, eqSize).width - 6;
    drawRing(g, xSig1, 146, 17 + 2.2 * pulse, P.coral, {st: 2.2, a: sigT * 0.78, glow: 10});
    drawRing(g, xSig2, 146, 23 + 2.2 * pulse, P.coral, {st: 2.2, a: sigT * 0.78, glow: 10});
  }

  // Inverted parabola plot strictly bounded in y: [255, 695] (x ticks at y=722, ZERO marks below y=742!)
  const ax = createAxes2D({
    x0: 320, x1: 1460, y0: 690, y1: 265,
    xRange: [0.4, 4.0], yRange: [-34, -4],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [1, 2, 3],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)}`, ax.x0 - 24, ax.y1 - 8, 28, 'formula', {
    a: intro, align: 'right',
  });
  g.tex(`\\theta`, ax.x1 + 26, ax.y0 + 2, 24, 'formula', {color: P.gloss, a: intro * 0.9});

  // Ghost reference parabola for sigma^2 = 1.0 (stays gently visible as sigma^2 scales 10x!)
  const ghostA = intro * mix(0.95, 0.28, tenXT);
  drawCurve2D(g, ax, th => logLikelihoodCurve(th, 1.0, 8), {
    xMin: 0.55, xMax: 3.85,
    color: P.purple, st: 3.6, a: ghostA, t: onAt(b, 18, 52), glow: mix(12, 4, tenXT), main: true,
  });

  // Live animated parabola as sigma^2 stretches smoothly from 1.0 -> 10.0!
  const sigma2 = mix(1.0, 10.0, tenXT);
  if (tenXT > 0.01) {
    fillUnderCurve(g, ax, th => logLikelihoodCurve(th, sigma2, 8), {
      xMin: 0.55, xMax: 3.85, yBase: -34,
      fill: P.coral, fill2: P.purple, a: tenXT * 0.18,
    });
    drawCurve2D(g, ax, th => logLikelihoodCurve(th, sigma2, 8), {
      xMin: 0.55, xMax: 3.85,
      color: P.coral, st: 4.2, a: tenXT, t: 1, glow: 14, main: true,
    });
  }

  // Suspenseful floating question marker near peak (NO vertical answer line revealed yet!)
  const curPeakY = ax.py(logLikelihoodCurve(THETA_STAR, sigma2, 8));
  const qMarkA = Math.max(thinkT * 0.5, thetaStarT);
  if (qMarkA > 0.01) {
    drawRing(g, ax.px(THETA_STAR), curPeakY, 13 + 2 * pulse, P.gold, {st: 2.8, a: qMarkA, glow: 12});
    g.tex(`\\textcolor{${P.gold}}{\\theta^*\\,?}`, ax.px(THETA_STAR), curPeakY - 40, 34, 'formula', {
      a: qMarkA, glow: 12,
    });
  }

  // Right-side clean vertical sigma^2 meter (x: 1545..1790, y: 295..685 — zero collision, well above y=755!)
  const meterA = Math.max(focusT * 0.5, sigT);
  g.line([1560, 310, 1560, 675], P.axis, 2.0, meterA * 0.65, false, true);
  // Active fill bar growing upward with log-scaled sigma^2
  const fillFrac = clamp(Math.log10(sigma2)); // 0 at sigma2=1, 1 at sigma2=10
  const barH = mix(36, 320, fillFrac);
  g.gradRect([1582, 675 - barH, 34, barH], P.coral, P.gold, {
    dir: 'y', line: P.coral, st: 1.8, a: meterA * 0.92, glow: mix(6, 14, tenXT), main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{\\sigma^2} = ${sigma2.toFixed(1)}`, 1638, 675 - barH, 28, 'formula', {
    align: 'left', a: meterA, glow: 6,
  });
  // Top & bottom scale anchors
  safeText(g, '10×', 1545, 355, 22, 'number', {align: 'right', color: P.coral, a: meterA * mix(0.4, 1, tenXT)});
  safeText(g, '1×', 1545, 658, 22, 'number', {align: 'right', color: P.gloss, a: meterA * 0.9});
  bilingualAnchor(g, 'Noise Variance', '噪声方差', 1675, 275, meterA, {
    size: 21, enColor: P.coral, zhColor: P.gloss,
  });

  // Left-side subtle prompt anchor well above y=755 (keeps center (960, 831) 100% spotless!)
  if (thinkT > 0.01) {
    bilingualAnchor(g, 'Pause & Think', '思考 3 秒', 320, 222, thinkT * 0.9, {
      align: 'left', size: 22, enColor: P.gold, zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// Scene 20: l03_20_mle_equals_least_squares (2358f)
// Direct visual continuation of Scene 19: Green theta* line locks rock-solid
// while sigma^2 oscillates 10 -> 1 -> 0.5 -> 1; constant drops out, parabola
// flips upside down into cyan convex bowl J(theta), proving MLE == Least Squares!
// ===========================================================================
function paintS20MleEqualsLS(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0038, ampY: 1.8});
  const intro = b.intro(0.45);

  const lockT = on(b, 'lock', 36);
  const dropT = on(b, 'dropConst', 46);
  const flipT = on(b, 'flip', 72);
  const focusT = on(b, 'focus', 44);
  const equivT = on(b, 'equiv', 48);
  const glmT = on(b, 'glm', 46);

  // Top Formula Area: Strict mutually exclusive phaseSwap!
  // Phase A (f < equiv): expanded ell(theta) with constant term smoothly dimming/crossing out & scale factor fading
  // Phase B (f >= equiv): triumphant MLE == Least Squares theorem!
  const [oldEqA, newEqA] = phaseSwap(on(b, 'equiv', 52, -26));

  if (oldEqA > 0.01) {
    const eqSize = 36;
    const totalW = measureTex(`\\ell(\\theta) = m\\log\\frac{1}{\\sqrt{2\\pi}\\sigma} \\;-\\; \\frac{1}{\\sigma^2} \\cdot \\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2`, eqSize).width;
    // Smooth dual-layer crossfade for constant term color dimming (NO 1-frame snap!)
    const [aBright, aDim] = crossfade(dropT);
    if (aBright > 0.01) {
      g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)} = \\textcolor{${P.gloss}}{m\\log\\frac{1}{\\sqrt{2\\pi}\\sigma}} \\;-\\; \\textcolor{${P.gold}}{\\frac{1}{\\sigma^2}} \\cdot \\textcolor{${P.cyan}}{\\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2}`, 960, 118, eqSize, 'formula', {
        a: intro * oldEqA * aBright,
      });
    }
    if (aDim > 0.01) {
      g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)} = \\textcolor{${P.axis}}{m\\log\\frac{1}{\\sqrt{2\\pi}\\sigma}} \\;-\\; \\textcolor{${P.axis}}{\\frac{1}{\\sigma^2}} \\cdot \\textcolor{${P.cyan}}{\\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2}`, 960, 118, eqSize, 'formula', {
        a: intro * oldEqA * aDim,
      });
    }

    // Subtle coral strike through constant term once dropped
    if (dropT > 0.02) {
      const x0 = 960 - totalW * 0.5 + measureTex(`\\ell(\\theta) = `, eqSize).width;
      const wC = measureTex(`m\\log\\frac{1}{\\sqrt{2\\pi}\\sigma}`, eqSize).width;
      g.line([x0, 118, mix(x0, x0 + wC, dropT), 118], P.coral, 3.0, oldEqA * dropT * 0.85, false, false, false, 6);
      safeText(g, '不含 θ · 常数平移', x0 + wC * 0.5, 182, 20, 'gloss', {color: P.axis, a: oldEqA * dropT});
    }

    // Positive scale factor note on focus
    if (focusT > 0.02) {
      const xS = 960 - totalW * 0.5 + measureTex(`\\ell(\\theta) = m\\log\\frac{1}{\\sqrt{2\\pi}\\sigma} \\;-\\; `, eqSize).width;
      const wS = measureTex(`\\frac{1}{\\sigma^2}`, eqSize).width;
      g.line([xS, 118, mix(xS, xS + wS, focusT), 118], P.gold, 2.8, oldEqA * focusT * 0.85, false, false, false, 6);
      safeText(g, '正缩放 · 不移极值', xS + wS * 0.5, 182, 20, 'gloss', {color: P.gold, a: oldEqA * focusT});
    }
  }

  if (newEqA > 0.01) {
    g.tex(`\\arg\\max_{\\theta}\\,\\textcolor{${P.purple}}{\\ell(\\theta)} \\;=\\; \\arg\\min_{\\theta}\\,\\textcolor{${P.cyan}}{J(\\theta)} \\;=\\; \\arg\\min_{\\theta}\\,\\textcolor{${P.cyan}}{\\frac{1}{2}\\sum_{i=1}^{m}\\big(y^{(i)} - \\theta^T x^{(i)}\\big)^2}`, 960, 108, 34, 'formula', {
      a: newEqA, write: on(b, 'equiv', 48), glow: 10,
    });
    bilingualAnchor(g, 'MLE ≡ Least Squares', '极大似然 ≡ 最小二乘', 960, 192, newEqA, {
      size: 24, enColor: P.green, zhColor: P.white,
    });
  }

  // -------------------------------------------------------------------------
  // MAIN STAGE: Animated parabola morphing smoothly from inverted ell(theta)
  // (stretching with sigma^2: 10 -> 1 -> 0.5 -> 1) into upright convex bowl J(theta)!
  // -------------------------------------------------------------------------
  const ax = createAxes2D({
    x0: 290, x1: 1410, y0: 760, y1: 270,
    xRange: [0.4, 4.0], yRange: [-28, 22],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.92,
    xTicks: [1, 2, 3],
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  // Horizontal zero reference line inside the plot
  g.line([ax.x0, ax.py(0), ax.x1, ax.py(0)], P.axis, 1.4, intro * 0.45, false, false, true);
  g.tex(`\\theta`, ax.x1 + 26, ax.y0 + 2, 24, 'formula', {color: P.gloss, a: intro * 0.9});

  // Smooth sigma^2 oscillation before flip: starts at 10 (matching S19 end!) -> 1.0 -> 0.5 -> 1.0
  const sPhase1 = ease(b.frame / 280);
  const sPhase2 = ease((b.frame - 280) / 240);
  const sPhase3 = ease((b.frame - 520) / 220);
  let sigma2 = mix(10.0, 1.0, sPhase1);
  sigma2 = mix(sigma2, 0.5, sPhase2);
  sigma2 = mix(sigma2, 1.0, sPhase3);

  // Morph smoothly from inverted ell(theta) (flipT=0) to upright J(theta) (flipT=1)
  const morphedFn = (th: number) => {
    const ellVal = logLikelihoodCurve(th, sigma2, 6);
    const jVal = leastSquaresCost(th) + 1.2;
    return mix(ellVal, jVal, flipT);
  };

  // Smooth dual-layer color crossfade: purple/coral ell(theta) -> luminous cyan J(theta)
  const [aEll, aCost] = crossfade(flipT);
  if (aEll > 0.01) {
    fillUnderCurve(g, ax, morphedFn, {
      xMin: 0.55, xMax: 3.85, yBase: -28,
      fill: P.purple, fill2: P.coral, a: intro * aEll * 0.22,
    });
    drawCurve2D(g, ax, morphedFn, {
      xMin: 0.55, xMax: 3.85,
      color: P.purple, st: 4.2, a: intro * aEll, t: 1, glow: 14, main: true,
    });
    g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)}`, ax.x0 - 22, ax.py(-4), 28, 'formula', {
      a: intro * aEll, align: 'right',
    });
  }
  if (aCost > 0.01) {
    fillUnderCurve(g, ax, morphedFn, {
      xMin: 0.55, xMax: 3.85, yBase: 0,
      fill: P.cyan, fill2: P.green, a: intro * aCost * 0.20,
    });
    drawCurve2D(g, ax, morphedFn, {
      xMin: 0.55, xMax: 3.85,
      color: P.cyan, st: 4.4, a: intro * aCost, t: 1, glow: 16, main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{J(\\theta)}`, ax.x0 - 22, ax.py(18), 28, 'formula', {
      a: intro * aCost, align: 'right',
    });
  }

  // ROCK-SOLID GLOWING GREEN VERTICAL LINE AT theta* (never moves by a single pixel!)
  const starX = ax.px(THETA_STAR);
  const starY = ax.py(morphedFn(THETA_STAR));
  if (lockT > 0.01) {
    g.line([starX, ax.y0, starX, ax.y1 - 8], P.green, 3.4, lockT, false, true, true, 14);
    drawRing(g, starX, starY, 14, P.green, {st: 3.0, a: lockT, glow: 14});
    drawGlowDot(g, starX, starY, 6.5, P.white, {a: lockT, glow: 10});
    g.tex(`\\textcolor{${P.green}}{\\theta^*}`, starX, ax.y0 + 44, 32, 'formula', {a: lockT, glow: 10});
    bilingualAnchor(g, 'Invariant Optimum', '最优解纹丝不动', starX + 18, ax.y1 + 26, lockT * 0.95, {
      align: 'left', size: 21, enColor: P.green, zhColor: P.white,
    });
  }

  // Right status & GLM horizon panel (x: 1480..1850)
  // Top-right: live sigma^2 status fading gracefully into "sigma^2 Drops Out"
  const [aMeter, aDropBadge] = crossfade(equivT);
  if (aMeter > 0.01) {
    g.line([1495, 340, 1495, 510], P.coral, 3.4, intro * aMeter * 0.85, false, true, false, 6);
    g.tex(`\\textcolor{${P.coral}}{\\sigma^2} = ${sigma2.toFixed(1)}`, 1518, 392, 32, 'formula', {
      align: 'left', a: intro * aMeter,
    });
    safeText(g, '仅做纵向平移与缩放', 1518, 456, 21, 'gloss', {
      align: 'left', color: P.gloss, a: intro * aMeter * 0.9,
    });
  }
  if (aDropBadge > 0.01) {
    g.line([1495, 330, 1495, 470], P.green, 4.0, aDropBadge, false, true, false, 10);
    g.tex(`\\textcolor{${P.green}}{\\sigma^2 \\text{ drops out}}`, 1518, 376, 28, 'formula', {
      align: 'left', a: aDropBadge, glow: 8,
    });
    safeText(g, '噪声方差在优化中彻底消去', 1518, 434, 21, 'gloss', {
      align: 'left', color: P.white, a: aDropBadge * 0.92,
    });
  }

  // Lower-right: Subtle scientific horizon comparing Gaussian -> Least Squares vs Non-Gaussian -> GLM
  if (glmT > 0.01) {
    drawBracket(g, 1495, 555, 735, 'left', {color: P.purple, st: 2.6, a: glmT * 0.9, hook: 14, glow: 8, main: true});
    safeText(g, 'Gaussian  →  Least Squares', 1520, 592, 21, 'anchor', {align: 'left', color: P.cyan, a: glmT});
    safeText(g, '高斯噪声对应最小二乘', 1520, 626, 20, 'gloss', {align: 'left', color: P.gloss, a: glmT * 0.88});
    safeText(g, 'Poisson / Bernoulli  →  GLM', 1520, 678, 21, 'anchor', {align: 'left', color: P.purple, a: glmT});
    safeText(g, '非高斯噪声归入广义线性模型', 1520, 712, 20, 'gloss', {align: 'left', color: P.gloss, a: glmT * 0.88});
  }

  bilingualAnchor(g, 'Probabilistic Foundation', '最小二乘的概率根基', 850, 842, intro * 0.85, {
    size: 21, enColor: P.cyan, zhColor: P.gloss,
  });
}

const scenes: Record<string, Draw> = {
  l03_11_why_squared_error_hook: paintS11WhySquaredError,
  l03_12_noise_generative_model: paintS12GenerativeNoise,
  l03_13_gaussian_iid_assumption: paintS13GaussianIID,
  l03_14_conditional_density_tube: paintS14ConditionalDensityTube,
  l03_15_semicolon_frequentist_note: paintS15SemicolonNote,
  l03_16_likelihood_vs_probability: paintS16LikelihoodVsProb,
  l03_17_mle_and_log_transform: paintS17MleAndLog,
  l03_18_log_likelihood_algebra: paintS18LogLikelihoodAlgebra,
  l03_19_sigma_role_question: paintS19SigmaQuestion,
  l03_20_mle_equals_least_squares: paintS20MleEqualsLS,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
