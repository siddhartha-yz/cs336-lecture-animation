// Stanford CS229 Lecture 4 · Act 2 (l04_11 .. l04_20)
// Exponential Family Master Equation, 3D Optical Prism, Bernoulli -> Sigmoid & 3D Convex Softplus.
// True 3B1B v4 Pure-English Standard: zero CJK, zero PPT headers/banners, zero idle camera jitter,
// 100% PALETTE compliant, exact Orus word-timing sync, rock-steady maxDelta=0 reading frames.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  BERN_MATCH_COLS,
  BERN_MATCH_MID,
  BERN_MATCH_TOKENS,
  BERN_MATCH_TOP,
  BERN_PHI,
  ETA_VEC_CELLS,
  FOUR_BLOCKS,
  MASTER_EQ,
  MASTER_FRAC_EQ,
  MASTER_SHORT_EQ,
  MASTER_TOKENS,
  NORM_Z,
  PARTITION_Z_EQ,
  POISSON_BARS,
  T_VEC_CELLS,
  drawAreaUnderCurve2D,
  drawHorizontalRibbon,
  drawOpticalCrystal3D,
  expFamilyDensity,
  gaussianPdf,
  sigmoid,
  softplus,
  unnormalizedDensity,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

/** Measure exact horizontal center X of a sub-token inside a centered LaTeX expression. */
function texTokenCenterX(
  fullLatex: string,
  prefixLatex: string,
  tokenLatex: string,
  centerX: number,
  size: number,
): number {
  const fullW = measureTex(fullLatex, size).width;
  const preW = measureTex(prefixLatex, size).width;
  const tokW = measureTex(tokenLatex, size).width;
  return centerX - fullW * 0.5 + preW + tokW * 0.5;
}

/** Single-pass smooth light pulse triggered at a named cue (settles cleanly to alpha=0). */
function cuePulse(b: Clock, cue: string, dur = 76, offset = 0): readonly [u: number, a: number] {
  const raw = (b.frame - (cueFrame(b, cue) + offset)) / Math.max(1, dur);
  if (raw <= 0 || raw >= 1) return [0, 0];
  const u = ease(raw);
  const env = Math.sin(u * Math.PI);
  return [u, env];
}

// ===========================================================================
// s01 · l04_11_exp_family_master_form
// Master equation reveal + continuous PDF & discrete PMF unification on y
// ===========================================================================
function scene11MasterForm(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const famA = on(b, 'family', 54);
  const pdfA = on(b, 'pdf', 48);
  const pmfA = on(b, 'pmf', 48);
  const masterW = on(b, 'master', 56);
  const masterA = on(b, 'master', 24);
  const focusA = on(b, 'focus', 45);
  const whyY = on(b, 'whyY', 48);
  const targetA = on(b, 'target', 42);

  // Ambient distribution silhouettes coalescing smoothly toward center before Master Equation arrives
  // Fades completely to 0 once masterA settles so reading frames stay 100% calm (maxDelta = 0).
  const constellA = famA * (1 - masterA) * 0.78;
  if (constellA > 0.01) {
    const glide = ease(famA);
    const drawMiniBell = (cx: number, cy: number, w: number, h: number, col: string) => {
      const pts: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = mix(-2.6, 2.6, i / 32);
        const yv = Math.exp(-0.5 * u * u);
        pts.push([cx + (u / 2.6) * (w * 0.5), cy - yv * h]);
      }
      g.path(pts, col, 2.4, constellA, false, false, 8);
    };
    const drawMiniExp = (cx: number, cy: number, w: number, h: number, col: string) => {
      const pts: Point[] = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        pts.push([cx - w * 0.5 + u * w, cy - Math.exp(-3.2 * u) * h]);
      }
      g.path(pts, col, 2.4, constellA, false, false, 8);
    };
    drawMiniBell(mix(240, 320, glide), 225, 200, 82, P.cyan);
    drawMiniExp(mix(560, 620, glide), 175, 175, 72, P.gold);
    drawMiniBell(mix(1360, 1300, glide), 175, 185, 72, P.purple);
    drawMiniExp(mix(1680, 1600, glide), 225, 195, 78, P.green);

    g.bezier([425, 198], [585, 198], [680, 185], [775, 185], P.cyan, {st: 1.8, a: constellA * 0.65, glow: 6});
    g.bezier([1495, 198], [1335, 198], [1240, 185], [1145, 185], P.green, {st: 1.8, a: constellA * 0.65, glow: 6});
  }

  // Hero central unified Master Equation
  if (masterA > 0) {
    const barW = 580 * ease(focusA);
    if (barW > 4) {
      g.line([960 - barW, 250, 960 + barW, 250], P.gold, 2.2, focusA * 0.62, false, true, false, 12);
    }
    g.tex(MASTER_EQ.latex, 960, 178, 58, 'formula', {
      a: masterA,
      write: masterW,
      glow: 10 * focusA,
    });
  }

  // Lower-Left: Continuous PDF Stage
  const pdfAx = createAxes2D({
    x0: 165,
    x1: 845,
    y0: 780,
    y1: 440,
    xRange: [-3.2, 3.2],
    yRange: [0, 0.55],
  });
  const pdfPlotA = Math.max(intro * 0.25, pdfA);
  drawAxes2D(g, pdfAx, {
    a: pdfPlotA,
    xTicks: [-2, 0, 2],
    yTicks: [0, 0.2, 0.4],
    gridAlpha: 0.12,
    xGlowColor: P.cyan,
    xGlow: whyY * 0.85,
    main: true,
  });
  const pdfFn = (y: number) => 0.65 * gaussianPdf(y, -0.35, 0.82) + 0.35 * gaussianPdf(y, 1.15, 0.68);
  drawAreaUnderCurve2D(g, pdfAx, pdfFn, {
    fill: P.cyan,
    fill2: P.bg,
    a: pdfPlotA,
    fillAlpha: 0.24,
    t: Math.max(0.2, pdfA),
  });
  drawCurve2D(g, pdfAx, pdfFn, {
    color: P.cyan,
    st: 4.0,
    a: pdfPlotA,
    t: Math.max(0.2, pdfA),
    glow: 12 + 6 * whyY,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{y} \\in \\mathbb{R}`, pdfAx.x1 - 12, pdfAx.y1 + 26, 26, 'formula', {
    a: pdfPlotA,
    align: 'right',
    glow: 8 * whyY,
  });
  g.tex(`p(\\textcolor{${P.cyan}}{y};\\eta)`, pdfAx.x0 + 26, pdfAx.y1 + 26, 26, 'formula', {
    a: pdfPlotA * 0.94,
    align: 'left',
    color: P.lightCyan,
  });
  safeText(g, 'Continuous PDF', 505, 845, 22, 'anchor', {
    color: P.cyan,
    a: pdfPlotA * 0.9,
  });

  // Lower-Right: Discrete PMF Stage
  const pmfAx = createAxes2D({
    x0: 1075,
    x1: 1755,
    y0: 780,
    y1: 440,
    xRange: [-0.7, 5.7],
    yRange: [0, 0.34],
  });
  const pmfPlotA = Math.max(intro * 0.25, pmfA);
  drawAxes2D(g, pmfAx, {
    a: pmfPlotA,
    xTicks: [0, 1, 2, 3, 4, 5],
    yTicks: [0, 0.15, 0.3],
    gridAlpha: 0.12,
    xGlowColor: P.cyan,
    xGlow: whyY * 0.85,
    main: true,
  });
  const barWpx = 58;
  for (let i = 0; i < POISSON_BARS.length; i++) {
    const item = POISSON_BARS[i];
    const grow = ease((pmfA - i * 0.06) / 0.55);
    const bh = Math.max(1, (pmfAx.y0 - pmfAx.py(item.p)) * Math.max(0.15, grow));
    const bx = pmfAx.px(item.y) - barWpx * 0.5;
    g.gradRect([bx, pmfAx.y0 - bh, barWpx, bh], P.green, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.6,
      a: pmfPlotA * 0.92,
      glow: 8 + 6 * whyY,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.cyan}}{y} \\in \\{0,1,2,\\dots\\}`, pmfAx.x1 - 12, pmfAx.y1 + 26, 26, 'formula', {
    a: pmfPlotA,
    align: 'right',
    glow: 8 * whyY,
  });
  g.tex(`P(\\textcolor{${P.cyan}}{Y = y};\\eta)`, pmfAx.x0 + 24, pmfAx.y1 + 26, 26, 'formula', {
    a: pmfPlotA * 0.94,
    align: 'left',
    color: P.green,
  });
  safeText(g, 'Discrete PMF', 1415, 845, 22, 'anchor', {
    color: P.green,
    a: pmfPlotA * 0.9,
  });

  // Luminous convergence bridges from PDF & PMF up to the Master Equation
  if (focusA > 0.01) {
    g.bezier([505, 422], [505, 320], [710, 315], [815, 266], P.cyan, {
      st: 2.4,
      a: focusA * 0.74,
      t: focusA,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.bezier([1415, 422], [1415, 320], [1210, 315], [1105, 266], P.green, {
      st: 2.4,
      a: focusA * 0.74,
      t: focusA,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  // Output target y callout (`whyY` -> `target`)
  if (whyY > 0.01) {
    g.tex(`\\text{Output } \\textcolor{${P.cyan}}{y}\\;\\;(\\text{not } x)`, 960, 330, 28, 'formula', {
      color: P.gloss,
      a: whyY * 0.95,
      glow: 6,
    });
    if (targetA > 0.01) {
      g.tex(`x \\longrightarrow h_\\theta(x) \\longrightarrow \\textcolor{${P.cyan}}{y}`, 960, 384, 27, 'formula', {
        a: targetA * 0.92,
        color: P.gold,
        glow: 8,
      });
    }
  }
}

// ===========================================================================
// s02 · l04_12_four_building_blocks (SHOWCASE #1: 3D Optical Prism Stage)
// Master equation + 3D translucent crystal splitting into 4 building blocks
// ===========================================================================
function scene12FourBuildingBlocks(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const splitA = on(b, 'split', 48);
  const etaOn = on(b, 'eta', 36);
  const tyOn = on(b, 'ty', 36);
  const tyEqOn = on(b, 'tyEq', 42);
  const byOn = on(b, 'by', 36);
  const aetaOn = on(b, 'aeta', 36);
  // Harmonious closing ensemble lift (all 4 shine together, settled well before stableFrames[1]=2660)
  const ensembleOn = on(b, 'aeta', 50, 160);

  // Smooth continuous spotlight weights for each of the 4 blocks (zero hard switches)
  const wEta = clamp(etaOn * (1 - tyOn * 0.68) + ensembleOn * 0.65);
  const wTy = clamp(tyOn * (1 - byOn * 0.68) + ensembleOn * 0.65);
  const wBy = clamp(byOn * (1 - aetaOn * 0.68) + ensembleOn * 0.65);
  const wAeta = clamp(aetaOn + ensembleOn * 0.25);

  const blockAlphas = [
    mix(0.32 * splitA, 1.0, wEta),
    mix(0.32 * splitA, 1.0, wTy),
    mix(0.32 * splitA, 1.0, wBy),
    mix(0.32 * splitA, 1.0, wAeta),
  ];

  // Top unified color-coded Master Equation (always write:1 continuing seamlessly from s01)
  const eqSize = 54;
  g.tex(MASTER_EQ.latex, 960, 122, eqSize, 'formula', {
    a: intro,
    write: 1,
    glow: 10,
  });

  // Active token glow underline beneath the master equation using exact token X
  const tokenOffsets = [4, 6, 0, 14];
  for (let i = 0; i < 4; i++) {
    const tk = MASTER_TOKENS[i];
    const tx = texTokenCenterX(MASTER_EQ.latex, tk.prefix.latex, tk.token.latex, 960, eqSize) + tokenOffsets[i];
    const spot = clamp((blockAlphas[i] - 0.35) / 0.65);
    if (spot > 0.02) {
      g.line(
        [tx - tk.halfW, 168, tx + tk.halfW, 168],
        FOUR_BLOCKS[i].color,
        3.6,
        spot * 0.92,
        false,
        false,
        false,
        14,
      );
    }
  }

  // Center 3D Cinema Optical Crystal Prism Stage (deterministic smooth orbit, settles cleanly before 2550)
  const splitF = cueFrame(b, 'split');
  const settleF = cueFrame(b, 'aeta') + 190;
  const orbitT = ease((b.frame - splitF) / Math.max(1, settleF - splitF));
  const yaw = mix(-0.78, -0.36, orbitT);
  const spin = mix(0.0, Math.PI * 0.72, orbitT);

  const cam = makeCam3D({
    yaw,
    pitch: 0.36,
    dist: 6.6,
    cx: 960,
    cy: 498,
    scale: 940,
    target: [0, 0, 0.05],
  });

  // Perspective floor grid beneath the suspended crystal
  drawGrid3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.75, 1.75],
    z: -1.04,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.26 * splitA,
    borderAlpha: 0.6 * splitA,
    st: 1.1,
    main: true,
  });

  // Incoming master optical ray from the top equation straight into the 3D crystal apex
  const apex = cam.project([0, 0, 0.94]);
  const core = cam.project([0, 0, 0.08]);
  if (splitA > 0.01) {
    g.zoomRibbon([944, 976, 182], [apex.x - 10, apex.x + 10, apex.y], P.gold, {
      fill2: P.white,
      line: P.gold,
      st: 1.6,
      a: splitA * 0.74,
      fillAlpha: 0.22,
      t: splitA,
      glow: 12,
      main: true,
    });
  }

  // Painter-sorted translucent 3D optical crystal
  drawOpticalCrystal3D(g, cam, {
    radius: 0.94,
    height: 1.76,
    zCenter: 0.08,
    spin,
    a: splitA,
    glow: 12,
    main: true,
  });

  // Radiant focal jewel inside the crystal core
  drawGlowDot(g, core.x, core.y, 7.8, P.gold, {a: splitA * 0.92, glow: 18, coreRatio: 0.55});

  // Four spectral refracted optical beams fanning from the 3D crystal out to the 4 borderless stations
  const stationTargets: readonly Point[] = [
    [548, 372], // Top-Left: eta
    [548, 652], // Bottom-Left: T(y)
    [1372, 372], // Top-Right: b(y)
    [1372, 652], // Bottom-Right: a(eta)
  ];
  const crystalExits: readonly Point[] = [
    [core.x - 56, core.y - 44],
    [core.x - 56, core.y + 44],
    [core.x + 56, core.y - 44],
    [core.x + 56, core.y + 44],
  ];

  for (let i = 0; i < 4; i++) {
    const blk = FOUR_BLOCKS[i];
    const ba = blockAlphas[i];
    const spot = clamp((ba - 0.35) / 0.65);
    const [ex, ey] = crystalExits[i];
    const [tx, ty] = stationTargets[i];
    const isLeft = blk.align === 'left';
    const c1: Point = [mix(ex, tx, 0.42), ey];
    const c2: Point = [mix(ex, tx, 0.58), ty];

    // Refracted spectral ray
    g.bezier([ex, ey], c1, c2, [tx, ty], blk.color, {
      st: mix(2.0, 3.8, spot),
      a: ba * 0.92,
      t: splitA,
      arrow: true,
      glow: mix(4, 16, spot),
      main: true,
    });
    drawGlowDot(g, tx, ty, mix(4.4, 7.0, spot), blk.color, {a: ba, glow: 12 * spot});

    // Clean borderless mathematical station (glowing accent hairline + pure LaTeX + 2-word label)
    const xLine0 = isLeft ? 88 : 1388;
    const xLine1 = isLeft ? 532 : 1832;
    const xContent = isLeft ? 96 : 1824;

    g.line([xLine0, ty, xLine1, ty], blk.color, mix(1.6, 3.2, spot), ba * 0.9, false, true, false, 12 * spot);

    // Big colored LaTeX symbol above the accent rule
    g.tex(blk.latex, xContent, ty - 46, 46, 'formula', {
      a: ba,
      align: blk.align,
      glow: 10 * spot,
    });

    // Ultra-sparse 2-word English entity label below the hairline
    safeText(g, blk.en, xContent, ty + 34, 24, 'anchor', {
      color: blk.color,
      a: ba * 0.95,
      align: blk.align,
    });

    // Pure mathematical invariant on third line
    if (blk.key === 'ty') {
      const eqGlow = tyEqOn * (0.4 + 0.6 * spot);
      g.tex(blk.subLatex, xContent, ty + 80, 28, 'formula', {
        color: P.cyan,
        a: ba * Math.max(0.55, tyEqOn),
        align: blk.align,
        glow: 10 * eqGlow,
      });
      if (eqGlow > 0.05) {
        g.line([xLine0, ty + 106, xLine0 + 138, ty + 106], P.gold, 2.2, eqGlow * 0.8, false, false, false, 10);
      }
    } else if (blk.subLatex) {
      g.tex(blk.subLatex, xContent, ty + 80, 26, 'formula', {
        color: P.gloss,
        a: ba * 0.92,
        align: blk.align,
      });
    }
  }
}

// ===========================================================================
// s03 · l04_13_log_partition_normalizer
// Pulling -a(eta) to denominator exp(a(eta)), compressing area Z(eta) -> 1.00
// ===========================================================================
function scene13LogPartitionNormalizer(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const swapT = on(b, 'pullDown', 72);
  const [outA, inA] = phaseSwap(swapT);
  const plotA = on(b, 'focus', 42);
  const compress = on(b, 'areaOne', 130);
  const partA = on(b, 'partition', 42);
  const logZA = on(b, 'logZ', 42);

  // Top phase-swapped equation: Master Form -> Fraction Form (strictly mutually exclusive)
  if (outA > 0.005) {
    g.tex(MASTER_EQ.latex, 960, 134, 52, 'formula', {a: intro * outA, write: 1});
  }
  if (inA > 0.005) {
    g.tex(MASTER_FRAC_EQ.latex, 960, 144, 52, 'formula', {
      a: inA,
      write: 1,
      glow: 10 * partA,
    });
  }

  // Lower-Left: Unnormalized -> Normalized Area Compression Stage
  const ax = createAxes2D({
    x0: 145,
    x1: 995,
    y0: 785,
    y1: 345,
    xRange: [-3.2, 3.6],
    yRange: [0, 1.25],
  });
  const stagePlotA = Math.max(intro * 0.35, inA * 0.75, plotA);
  drawAxes2D(g, ax, {
    a: stagePlotA,
    xTicks: [-2, 0, 2],
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{y}`, ax.x1 + 42, ax.y0 + 4, 26, 'formula', {a: stagePlotA});

  // Ghost outline of original unnormalized curve b(y) exp(eta^T T(y))
  if (compress > 0.02) {
    drawCurve2D(g, ax, unnormalizedDensity, {
      color: P.cyan,
      st: 2.0,
      a: stagePlotA * 0.35 * compress,
      dashed: true,
      glow: 0,
      main: false,
    });
  }

  // Smoothly compressing live curve: scale smoothly goes 1 -> 1 / NORM_Z
  const curScale = mix(1, 1 / NORM_Z, compress);
  const liveFn = (y: number) => unnormalizedDensity(y) * curScale;
  const [aCyan, aGreen] = crossfade(compress);

  // Dual-layer smooth color crossfade for shaded area & curve
  if (aCyan > 0.005) {
    drawAreaUnderCurve2D(g, ax, liveFn, {
      fill: P.cyan,
      fill2: P.bg,
      a: stagePlotA * aCyan,
      fillAlpha: 0.24,
      main: false,
    });
    drawCurve2D(g, ax, liveFn, {
      color: P.cyan,
      st: 4.0,
      a: stagePlotA * aCyan,
      glow: 12,
      main: true,
    });
  }
  if (aGreen > 0.005) {
    drawAreaUnderCurve2D(g, ax, liveFn, {
      fill: P.green,
      fill2: P.bg,
      a: stagePlotA * aGreen,
      fillAlpha: 0.28,
      main: false,
    });
    drawCurve2D(g, ax, liveFn, {
      color: P.green,
      st: 4.2,
      a: stagePlotA * aGreen,
      glow: 14,
      main: true,
    });
  }

  // Downward purple compression arrow showing division by Z(eta) = e^{a(eta)}
  if (compress > 0.05) {
    const arrA = stagePlotA * ease(compress / 0.35) * 0.9;
    const peakY0 = ax.py(unnormalizedDensity(0.25));
    const peakY1 = ax.py(liveFn(0.25));
    const midX = ax.px(0.25);
    if (peakY1 - peakY0 > 24) {
      g.line([midX, peakY0 + 10, midX, peakY1 - 12], P.purple, 3.2, arrA, true, false, false, 12);
      g.tex(`\\div\\,\\textcolor{${P.purple}}{e^{a(\\eta)}}`, midX + 20, (peakY0 + peakY1) * 0.5 + 16, 26, 'formula', {
        a: arrA,
        align: 'left',
        glow: 8,
      });
    }
  }

  // Live floating numeric area readout smoothly morphing 2.64 -> 1.00
  const liveArea = mix(NORM_Z, 1.0, compress);
  const peakCurY = ax.py(liveFn(0.25));
  const areaLabelY = Math.min(peakCurY - 40, ax.y0 - 115);
  if (aCyan > 0.01) {
    safeText(g, `Area = ${liveArea.toFixed(2)}`, ax.px(-1.7), areaLabelY, 27, 'number', {
      color: P.cyan,
      a: stagePlotA * aCyan,
    });
  }
  if (aGreen > 0.01) {
    safeText(g, `Area = ${liveArea.toFixed(2)}`, ax.px(-1.7), areaLabelY, 27, 'number', {
      color: P.green,
      a: stagePlotA * aGreen,
    });
  }

  // Lower-Right: Clean 3-step mathematical ladder (pure equations + sparse 2-word labels)
  const spineX = 1125;
  g.line([spineX, 368, spineX, 770], P.purple, 2.2, stagePlotA * 0.58, false, true, false, 8);

  // Row 1: Integral = 1
  const r1A = Math.max(stagePlotA * 0.45, on(b, 'areaOne', 40));
  drawGlowDot(g, spineX, 415, 6.2, P.green, {a: r1A, glow: 10});
  g.tex(`\\int p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta})\\,dy = \\textcolor{${P.green}}{1}`, 1168, 405, 38, 'formula', {
    a: r1A,
    align: 'left',
  });
  safeText(g, 'Area = 1', 1168, 458, 21, 'anchor', {
    color: P.green,
    a: r1A * 0.85,
    align: 'left',
  });

  // Row 2: Partition Function Z(eta) = e^{a(eta)}
  const r2A = Math.max(stagePlotA * 0.25, partA);
  drawGlowDot(g, spineX, 570, 6.8, P.purple, {a: r2A, glow: 12});
  g.tex(PARTITION_Z_EQ.latex, 1168, 560, 34, 'formula', {a: r2A, align: 'left', glow: 8 * partA});
  safeText(g, 'Partition Function', 1168, 616, 21, 'anchor', {
    color: P.purple,
    a: r2A * 0.9,
    align: 'left',
  });

  // Row 3: log Z(eta) = a(eta)
  if (logZA > 0.01) {
    drawGlowDot(g, spineX, 725, 7.8, P.gold, {a: logZA, glow: 14});
    g.tex(`\\log \\textcolor{${P.purple}}{Z(\\eta)} = \\textcolor{${P.purple}}{a(\\eta)}`, 1168, 715, 44, 'formula', {
      a: logZA,
      align: 'left',
      glow: 12,
    });
    safeText(g, 'Log-Partition', 1168, 774, 22, 'anchor', {
      color: P.gold,
      a: logZA * 0.92,
      align: 'left',
    });
  }
}

// ===========================================================================
// s04 · l04_14_shape_matching_and_families
// Dimension matching (1x1 -> 1xk dot kx1 = R) & Fixed (T,a,b) sliding eta family
// ===========================================================================
function scene14ShapeMatchingAndFamilies(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const scA = on(b, 'scalar', 36);
  const kMorph = on(b, 'vector', 72);
  const innerA = on(b, 'inner', 42);
  const scalarsA = on(b, 'focus', 42);
  const famA = on(b, 'fixedTab', 45);
  const recipeA = on(b, 'recipe', 48);

  // Subtle vertical spine separating Left (Dimension) and Right (Family Wave)
  g.line([948, 96, 948, 830], P.axis, 1.4, intro * 0.42, false, false);

  // -------------------------------------------------------------------------
  // LEFT STAGE: Dimension Match (1x1 -> 1xk dot kx1 -> scalar R)
  // -------------------------------------------------------------------------
  const leftA = Math.max(intro * 0.65, scA);
  const cellW = 74;
  const cellH = 50;
  const gap = 8;

  // Row vector eta^T (expands horizontally from 1 cell to 4 cells smoothly)
  const rowCount = 4;
  const rowTotalW = mix(cellW, rowCount * cellW + (rowCount - 1) * gap, kMorph);
  const rowCx = 310;
  const rowCy = 232;
  const rowX0 = rowCx - rowTotalW * 0.5;
  const rowX1 = rowCx + rowTotalW * 0.5;

  g.tex(`\\textcolor{${P.gold}}{\\eta^T}`, rowCx, rowCy - 58, 34, 'formula', {a: leftA});
  drawBracket(g, rowX0 - 10, rowCy - cellH * 0.5 - 6, rowCy + cellH * 0.5 + 6, 'left', {
    color: P.gold,
    a: leftA,
    glow: 6,
    main: true,
  });
  drawBracket(g, rowX1 + 10, rowCy - cellH * 0.5 - 6, rowCy + cellH * 0.5 + 6, 'right', {
    color: P.gold,
    a: leftA,
    glow: 6,
    main: true,
  });

  const [a1x1, a1xk] = crossfade(kMorph);
  for (let i = 0; i < rowCount; i++) {
    const ca = i === 0 ? leftA : leftA * ease((kMorph - (i - 1) * 0.22) / 0.34);
    if (ca <= 0.01) continue;
    const xSlot = mix(rowCx - cellW * 0.5, rowX0 + i * (cellW + gap), kMorph);
    g.gradRect([xSlot, rowCy - cellH * 0.5, cellW, cellH], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 1.5,
      a: ca * 0.72,
      glow: 6,
      main: true,
    });
    if (i === 0) {
      if (a1x1 > 0.01) {
        g.tex(`\\eta`, xSlot + cellW * 0.5, rowCy, 24, 'formula', {a: ca * a1x1, color: P.white});
      }
      if (a1xk > 0.01) {
        g.tex(ETA_VEC_CELLS[0].latex, xSlot + cellW * 0.5, rowCy, 24, 'formula', {a: ca * a1xk, color: P.white});
      }
    } else {
      g.tex(ETA_VEC_CELLS[i].latex, xSlot + cellW * 0.5, rowCy, 24, 'formula', {a: ca, color: P.white});
    }
  }
  if (a1x1 > 0.01) {
    g.tex(`1 \\times 1`, rowCx, rowCy + 56, 24, 'formula', {color: P.gloss, a: leftA * a1x1});
  }
  if (a1xk > 0.01) {
    g.tex(`1 \\times k`, rowCx, rowCy + 56, 24, 'formula', {color: P.gold, a: leftA * a1xk});
  }

  // Column vector T(y) (expands vertically from 1 cell to 4 cells smoothly)
  const colCx = 615;
  const colCy = 328;
  const colH = 46;
  const colTotalH = mix(colH, rowCount * colH + (rowCount - 1) * gap, kMorph);
  const colY0 = colCy - colTotalH * 0.5;
  const colY1 = colCy + colTotalH * 0.5;

  g.tex(`\\textcolor{${P.cyan}}{T(y)}`, colCx, colY0 - 40, 34, 'formula', {a: leftA});
  drawBracket(g, colCx - cellW * 0.5 - 12, colY0 - 6, colY1 + 6, 'left', {
    color: P.cyan,
    a: leftA,
    glow: 6,
    main: true,
  });
  drawBracket(g, colCx + cellW * 0.5 + 12, colY0 - 6, colY1 + 6, 'right', {
    color: P.cyan,
    a: leftA,
    glow: 6,
    main: true,
  });

  for (let i = 0; i < rowCount; i++) {
    const ca = i === 0 ? leftA : leftA * ease((kMorph - (i - 1) * 0.22) / 0.34);
    if (ca <= 0.01) continue;
    const ySlot = mix(colCy - colH * 0.5, colY0 + i * (colH + gap), kMorph);
    g.gradRect([colCx - cellW * 0.5, ySlot, cellW, colH], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.5,
      a: ca * 0.72,
      glow: 6,
      main: true,
    });
    if (i === 0) {
      if (a1x1 > 0.01) {
        g.tex(`T(y)`, colCx, ySlot + colH * 0.5, 23, 'formula', {a: ca * a1x1, color: P.white});
      }
      if (a1xk > 0.01) {
        g.tex(T_VEC_CELLS[0].latex, colCx, ySlot + colH * 0.5, 23, 'formula', {a: ca * a1xk, color: P.white});
      }
    } else {
      g.tex(T_VEC_CELLS[i].latex, colCx, ySlot + colH * 0.5, 23, 'formula', {a: ca, color: P.white});
    }
  }
  if (a1x1 > 0.01) {
    g.tex(`1 \\times 1`, colCx, colY1 + 38, 24, 'formula', {color: P.gloss, a: leftA * a1x1});
  }
  if (a1xk > 0.01) {
    g.tex(`k \\times 1`, colCx, colY1 + 38, 24, 'formula', {color: P.cyan, a: leftA * a1xk});
  }

  // Inner product scalar convergence node
  const dotNodeA = Math.max(leftA * 0.45, innerA);
  g.bezier([rowCx, rowCy + 82], [rowCx, 540], [420, 560], [468, 560], P.gold, {
    st: 2.2,
    a: dotNodeA * 0.85,
    t: Math.max(0.25, innerA),
    arrow: true,
    glow: 8,
    main: true,
  });
  g.bezier([colCx, colY1 + 62], [colCx, 560], [542, 560], [492, 560], P.cyan, {
    st: 2.2,
    a: dotNodeA * 0.85,
    t: Math.max(0.25, innerA),
    arrow: true,
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\eta}^T\\textcolor{${P.cyan}}{T(y)} \\in \\mathbb{R}`, 480, 622, 38, 'formula', {
    a: dotNodeA,
    glow: 10 * innerA,
  });

  // Always-scalar confirmations b(y) & a(eta)
  if (scalarsA > 0.01) {
    g.line([145, 686, 815, 686], P.axis, 1.4, scalarsA * 0.48, false, false);
    g.tex(`\\textcolor{${P.green}}{b(y)} \\in \\mathbb{R}`, 305, 748, 36, 'formula', {
      a: scalarsA,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} \\in \\mathbb{R}`, 655, 748, 36, 'formula', {
      a: scalarsA,
      glow: 8,
    });
  }

  // -------------------------------------------------------------------------
  // RIGHT STAGE: Fixed (T, a, b) Family Wave & Golden eta Dial
  // -------------------------------------------------------------------------
  const rightA = Math.max(intro * 0.4, famA);
  const famAx = createAxes2D({
    x0: 1040,
    x1: 1815,
    y0: 540,
    y1: 148,
    xRange: [-3.5, 3.5],
    yRange: [0, 0.56],
  });
  drawAxes2D(g, famAx, {
    a: rightA,
    xTicks: [-2, 0, 2],
    yTicks: [0, 0.25, 0.5],
    gridAlpha: 0.12,
    main: true,
  });

  g.tex(`\\text{Fixed } (T, a, b)`, famAx.x1 - 12, famAx.y1 + 26, 25, 'formula', {
    color: P.lightCyan,
    a: rightA * 0.9,
    align: 'right',
  });

  // 5 translucent family member ghost curves for eta = -1.6, -0.8, 0, +0.8, +1.6
  const ghostEtas = [-1.6, -0.8, 0.0, 0.8, 1.6];
  const ghostColors = [P.blue, P.lightCyan, P.cyan, P.green, P.purple];
  for (let i = 0; i < ghostEtas.length; i++) {
    drawCurve2D(g, famAx, y => expFamilyDensity(y, ghostEtas[i]), {
      color: ghostColors[i],
      st: 2.0,
      a: rightA * 0.34,
      glow: 4,
      main: false,
    });
  }

  // Deterministic piecewise eased sweep of natural parameter eta during `slideEta` (settles cleanly at +0.75!)
  const sweepStart = cueFrame(b, 'slideEta');
  const sweepU = clamp((b.frame - sweepStart) / 220);
  let etaVal = 0.0;
  if (sweepU > 0) {
    if (sweepU < 0.32) {
      etaVal = mix(0.0, -1.45, ease(sweepU / 0.32));
    } else if (sweepU < 0.72) {
      etaVal = mix(-1.45, 1.45, ease((sweepU - 0.32) / 0.4));
    } else {
      etaVal = mix(1.45, 0.75, ease((sweepU - 0.72) / 0.28));
    }
  }
  const sweepGlow = ease(sweepU / 0.15);

  drawAreaUnderCurve2D(g, famAx, y => expFamilyDensity(y, etaVal), {
    fill: P.gold,
    fill2: P.bg,
    a: rightA * (0.65 + 0.35 * sweepGlow),
    fillAlpha: 0.22,
    main: false,
  });
  drawCurve2D(g, famAx, y => expFamilyDensity(y, etaVal), {
    color: P.gold,
    st: 4.2,
    a: rightA,
    glow: 14,
    main: true,
  });

  // Golden slider track at y = 640
  const slX0 = 1130;
  const slX1 = 1730;
  const slY = 640;
  const slU = (etaVal + 1.8) / 3.6;
  const knobX = mix(slX0, slX1, clamp(slU));
  g.line([slX0, slY, slX1, slY], P.axis, 3.0, rightA * 0.75, false, true);
  g.line([slX0, slY, knobX, slY], P.gold, 3.8, rightA * 0.94, false, false, false, 10);
  drawGlowDot(g, knobX, slY, 9.5, P.gold, {a: rightA, glow: 16, coreRatio: 0.45});
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, slX0 - 36, slY, 28, 'formula', {a: rightA});
  safeText(g, `${etaVal >= 0 ? '+' : ''}${etaVal.toFixed(2)}`, knobX, slY - 30, 22, 'number', {
    color: P.gold,
    a: rightA,
  });

  // Compact 3-step symbolic proof flow (`recipe`)
  if (recipeA > 0.01) {
    const py = 752;
    const xs = [1125, 1430, 1735];
    const cols = [P.cyan, P.gold, P.green];
    const tags = ['Density', 'Massage', 'Pattern Match'];
    for (let i = 0; i < 3; i++) {
      const sa = ease((recipeA - i * 0.16) / 0.55);
      drawGlowDot(g, xs[i], py, 6.8, cols[i], {a: sa, glow: 12});
      safeText(g, tags[i], xs[i], py + 34, 22, 'anchor', {color: cols[i], a: sa});
      if (i < 2) {
        g.line([xs[i] + 22, py, xs[i + 1] - 22, py], P.gloss, 2.0, sa * 0.82, true, false, false, 6);
      }
    }
  }
}

// ===========================================================================
// s05 · l04_15_bernoulli_if_else_pmf
// Two gradRect Bernoulli PMF bars + compact formula + mathematical if-else
// ===========================================================================
function scene15BernoulliIfElse(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const bernA = on(b, 'bern', 45);
  const phiA = on(b, 'phi', 42);
  const compactA = on(b, 'compact', 26);
  const compactW = on(b, 'compact', 54);
  const ifelseA = on(b, 'ifelse', 42);
  const y1On = on(b, 'y1', 34);
  const y0On = on(b, 'y0', 34);

  // Smooth spotlight weights for y=1 vs y=0 switches
  const spot1 = clamp(y1On * (1 - y0On * 0.72));
  const spot0 = clamp(y0On);
  const bar1A = mix(0.88, 1.0, spot1) * mix(1.0, 0.36, spot0);
  const bar0A = mix(0.88, 1.0, spot0) * mix(1.0, 0.36, spot1);

  // LEFT STAGE: Two glowing gradRect probability columns (y=0 & y=1)
  const ax = createAxes2D({
    x0: 160,
    x1: 795,
    y0: 765,
    y1: 185,
    xRange: [-0.6, 1.6],
    yRange: [0, 1.05],
  });
  const plotA = Math.max(intro * 0.55, bernA);
  drawAxes2D(g, ax, {
    a: plotA,
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.12,
    main: true,
  });

  // Dashed reference at P = 1.0
  g.line([ax.x0, ax.py(1.0), ax.x1, ax.py(1.0)], P.axis, 1.6, plotA * 0.55, false, false, true);

  const grow = Math.max(0.18, bernA);
  const colW = 160;
  const xBar0 = ax.px(0) - colW * 0.5;
  const xBar1 = ax.px(1) - colW * 0.5;
  const h0 = (ax.y0 - ax.py(1 - BERN_PHI)) * grow;
  const h1 = (ax.y0 - ax.py(BERN_PHI)) * grow;

  // Bar y = 0 (height 1 - phi = 0.32)
  g.gradRect([xBar0, ax.y0 - h0, colW, h0], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 2.0,
    a: plotA * bar0A,
    glow: 10 + 10 * spot0,
    main: true,
  });
  // Bar y = 1 (height phi = 0.68)
  g.gradRect([xBar1, ax.y0 - h1, colW, h1], P.green, P.cyan, {
    dir: 'y',
    line: P.green,
    st: 2.0,
    a: plotA * bar1A,
    glow: 10 + 10 * spot1,
    main: true,
  });

  // X-axis discrete labels y=0, y=1
  g.tex(`\\textcolor{${P.cyan}}{y} = 0`, ax.px(0), ax.y0 + 36, 30, 'formula', {a: plotA * bar0A});
  g.tex(`\\textcolor{${P.cyan}}{y} = 1`, ax.px(1), ax.y0 + 36, 30, 'formula', {a: plotA * bar1A});

  // Height value readouts above bars
  const valA = Math.max(plotA * 0.4, phiA);
  g.tex(`1 - \\phi = ${(1 - BERN_PHI).toFixed(2)}`, ax.px(0), ax.y0 - h0 - 44, 26, 'formula', {
    color: P.coral,
    a: valA * bar0A,
    glow: 8 * spot0,
  });
  g.tex(`\\phi = ${BERN_PHI.toFixed(2)}`, ax.px(1), ax.y0 - h1 - 44, 26, 'formula', {
    color: P.green,
    a: valA * bar1A,
    glow: 8 * spot1,
  });

  // Glowing golden highlight accent above the chosen bar
  if (spot1 > 0.05) {
    g.line([ax.px(1) - 60, ax.y0 - h1 - 18, ax.px(1) + 60, ax.y0 - h1 - 18], P.gold, 2.8, spot1 * 0.88, false, false, false, 10);
  }
  if (spot0 > 0.05) {
    g.line([ax.px(0) - 70, ax.y0 - h0 - 18, ax.px(0) + 70, ax.y0 - h0 - 18], P.gold, 2.8, spot0 * 0.88, false, false, false, 10);
  }

  // Sparse entity label beside top of y-axis
  g.tex(`\\text{Bernoulli}(\\textcolor{${P.green}}{\\phi})`, ax.px(0.5), 132, 30, 'formula', {
    color: P.gloss,
    a: plotA * 0.92,
  });

  // RIGHT STAGE: Compact Bernoulli PMF + Mathematical if-else Switch
  if (compactA > 0.01) {
    g.tex(
      `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.green}}{\\phi}) = \\textcolor{${P.green}}{\\phi}^{\\textcolor{${P.cyan}}{y}}\\,\\big(1 - \\textcolor{${P.green}}{\\phi}\\big)^{1 - \\textcolor{${P.cyan}}{y}}`,
      1355,
      235,
      54,
      'formula',
      {a: compactA, write: compactW, glow: 10 * ifelseA},
    );
    g.line([1015, 308, 1695, 308], P.gold, 2.0, compactA * 0.55, false, true, false, 8);
  }

  // Mathematical if-else branches
  if (ifelseA > 0.01) {
    safeText(g, 'Math if-else', 1355, 384, 25, 'anchor', {
      color: P.gold,
      a: ifelseA * 0.92,
    });

    const row1A = ifelseA * mix(0.62, 1.0, spot1) * mix(1.0, 0.5, spot0);
    const row0A = ifelseA * mix(0.62, 1.0, spot0) * mix(1.0, 0.5, spot1);

    // Row y = 1
    g.line([942, 488, 942, 582], P.green, 4.2, row1A, false, true, false, 12 * spot1);
    g.tex(
      `\\textcolor{${P.cyan}}{y = 1} \\;\\implies\\; \\phi^{1}(1-\\phi)^{0} = \\textcolor{${P.green}}{\\phi}`,
      982,
      535,
      40,
      'formula',
      {a: row1A, align: 'left', glow: 10 * spot1},
    );

    // Row y = 0
    g.line([942, 646, 942, 740], P.coral, 4.2, row0A, false, true, false, 12 * spot0);
    g.tex(
      `\\textcolor{${P.cyan}}{y = 0} \\;\\implies\\; \\phi^{0}(1-\\phi)^{1} = \\textcolor{${P.coral}}{1 - \\phi}`,
      982,
      693,
      40,
      'formula',
      {a: row0A, align: 'left', glow: 10 * spot0},
    );
  }
}

// ===========================================================================
// s06 · l04_16_bernoulli_exp_log_massage
// Smooth 4-row algebraic ladder: exp(log(·)) -> split powers -> group y terms
// ===========================================================================
function scene16BernoulliExpLog(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const expLogA = on(b, 'expLog', 26);
  const expLogW = on(b, 'expLog', 52);
  const splitA = on(b, 'split', 26);
  const splitW = on(b, 'split', 52);
  const groupA = on(b, 'group', 26);
  const groupW = on(b, 'group', 56);

  // Left vertical algebraic flow spine
  const spineX = 225;
  const ys = [156, 336, 522, 726];
  const stepColors = [P.cyan, P.gold, P.lightCyan, P.purple];
  const stepAlphas = [intro, expLogA, splitA, groupA];
  const stepTags = ['PMF', 'exp(log)', 'Split', 'Group y'];

  g.line(
    [spineX, ys[0], spineX, mix(ys[0], ys[3], Math.max(0.2, groupA, splitA * 0.72, expLogA * 0.4))],
    P.axis,
    2.2,
    intro * 0.65,
    false,
    true,
  );

  for (let i = 0; i < 4; i++) {
    const sa = stepAlphas[i];
    if (sa <= 0.01) continue;
    drawGlowDot(g, spineX, ys[i], 7.2, stepColors[i], {a: sa, glow: 12});
    safeText(g, stepTags[i], spineX - 24, ys[i], 22, 'anchor', {
      color: stepColors[i],
      a: sa * 0.92,
      align: 'right',
    });
  }

  // Unified single-call aligned LaTeX ladder at x = 330
  const eqX = 330;

  // Row 1: Starting Bernoulli PMF
  g.tex(
    `p(y;\\phi) = \\textcolor{${P.green}}{\\phi}^{\\textcolor{${P.cyan}}{y}}\\,\\big(1 - \\textcolor{${P.green}}{\\phi}\\big)^{1 - \\textcolor{${P.cyan}}{y}}`,
    eqX,
    ys[0],
    46,
    'formula',
    {a: intro, align: 'left', write: 1},
  );

  // Row 2: Wrap with exp(log(·))
  if (expLogA > 0.01) {
    g.tex(
      `\\phantom{p(y;\\phi)} = \\textcolor{${P.gold}}{\\exp}\\!\\Big(\\textcolor{${P.gold}}{\\log}\\big(\\phi^{y}(1-\\phi)^{1-y}\\big)\\Big)`,
      eqX,
      ys[1],
      46,
      'formula',
      {a: expLogA, align: 'left', write: expLogW, glow: 8 * (1 - splitA * 0.6)},
    );
    g.bezier([1315, ys[0] + 10], [1395, ys[0] + 58], [1395, ys[1] - 58], [1315, ys[1] - 10], P.gold, {
      st: 2.4,
      a: expLogA * 0.8,
      t: expLogW,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\exp(\\log u) = u`, 1440, (ys[0] + ys[1]) * 0.5, 25, 'formula', {
      color: P.gold,
      a: expLogA * 0.9,
      align: 'left',
    });
  }

  // Row 3: Product of powers -> sum of logs
  if (splitA > 0.01) {
    g.tex(
      `\\phantom{p(y;\\phi)} = \\exp\\!\\Big(\\textcolor{${P.cyan}}{y}\\log\\phi + (1 - \\textcolor{${P.cyan}}{y})\\log(1 - \\phi)\\Big)`,
      eqX,
      ys[2],
      46,
      'formula',
      {a: splitA, align: 'left', write: splitW, glow: 8 * (1 - groupA * 0.6)},
    );
    g.bezier([1315, ys[1] + 10], [1395, ys[1] + 64], [1395, ys[2] - 64], [1315, ys[2] - 10], P.lightCyan, {
      st: 2.4,
      a: splitA * 0.8,
      t: splitW,
      arrow: true,
      glow: 10,
      main: true,
    });
    safeText(g, 'Split Powers', 1440, (ys[1] + ys[2]) * 0.5, 23, 'anchor', {
      color: P.lightCyan,
      a: splitA * 0.9,
      align: 'left',
    });
  }

  // Row 4: Group y terms into natural-parameter form
  if (groupA > 0.01) {
    g.tex(
      `\\phantom{p(y;\\phi)} = \\exp\\!\\left(\\textcolor{${P.gold}}{\\log\\frac{\\phi}{1 - \\phi}}\\,\\textcolor{${P.cyan}}{y} + \\textcolor{${P.purple}}{\\log(1 - \\phi)}\\right)`,
      eqX,
      ys[3],
      50,
      'formula',
      {a: groupA, align: 'left', write: groupW, glow: 12},
    );
    // Delicate tracking arcs pulling y log(phi) and -y log(1-phi) together
    g.bezier([780, ys[2] + 34], [780, ys[2] + 98], [842, ys[3] - 94], [858, ys[3] - 50], P.cyan, {
      st: 2.2,
      a: groupA * 0.76,
      t: groupW,
      arrow: true,
      glow: 8,
    });
    g.bezier([1130, ys[2] + 34], [1105, ys[2] + 100], [935, ys[3] - 94], [886, ys[3] - 50], P.gold, {
      st: 2.2,
      a: groupA * 0.76,
      t: groupW,
      arrow: true,
      glow: 8,
    });
    // Snug top & bottom luminous accent hairlines framing Row 4
    g.line([525, ys[3] - 76, 1215, ys[3] - 76], P.gold, 2.2, groupA * 0.65, false, true, false, 10);
    g.line([525, ys[3] + 78, 1215, ys[3] + 78], P.gold, 2.2, groupA * 0.65, false, true, false, 10);

    safeText(g, 'Group y', 1440, ys[3], 24, 'anchor', {
      color: P.purple,
      a: groupA * 0.94,
      align: 'left',
    });
  }
}

// ===========================================================================
// s07 · l04_17_bernoulli_pattern_match (SHOWCASE #2: 4 Optical Silk Filaments)
// Parallel Bernoulli & Master equations linked by 4 glowing bezier filaments
// ===========================================================================
function scene17BernoulliPatternMatch(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const alignA = on(b, 'align', 42);
  const bA = on(b, 'matchB', 42);
  const tA = on(b, 'matchT', 42);
  const etaA = on(b, 'matchEta', 44);
  const aA = on(b, 'matchA', 44);

  const topY = 152;
  const midY = 414;
  const topSize = 48;
  const midSize = 50;

  // Parallel Equations (both write:1, zero overlap)
  g.tex(BERN_MATCH_TOP.latex, 960, topY, topSize, 'formula', {a: intro, write: 1, glow: 6});
  g.tex(BERN_MATCH_MID.latex, 960, midY, midSize, 'formula', {a: Math.max(intro * 0.72, alignA), write: 1, glow: 8});

  // Compute EXACT horizontal centers for all 4 matched pairs via measureTex
  const pairAlphas = [bA, tA, etaA, aA];
  const pairs = BERN_MATCH_TOKENS.map((tk, i) => ({
    x0: texTokenCenterX(BERN_MATCH_TOP.latex, tk.topPre.latex, tk.topTok.latex, 960, topSize),
    x1: texTokenCenterX(BERN_MATCH_MID.latex, tk.midPre.latex, tk.midTok.latex, 960, midSize),
    color: tk.color,
    a: pairAlphas[i],
    hw0: tk.hw0,
    hw1: tk.hw1,
  }));

  // Draw the 4 luminous optical silk filaments + soft zoomRibbon light sheets
  const yFil0 = topY + 64;
  const yFil1 = midY - 48;
  const yMid = (yFil0 + yFil1) * 0.5;
  for (const p of pairs) {
    const fa = Math.max(alignA * 0.14, p.a);
    g.zoomRibbon([p.x0 - 12, p.x0 + 12, yFil0], [p.x1 - 12, p.x1 + 12, yFil1], p.color, {
      line: p.color,
      st: 0,
      a: p.a * 0.85,
      fillAlpha: 0.14,
      t: Math.max(0.05, p.a),
      main: false,
    });
    g.bezier([p.x0, yFil0], [p.x0, yMid], [p.x1, yMid], [p.x1, yFil1], p.color, {
      st: mix(1.6, 3.6, p.a),
      a: fa * 0.94,
      t: Math.max(0.25, p.a),
      glow: 14 * p.a,
      main: true,
    });
    if (p.a > 0.02) {
      g.line([p.x0 - p.hw0, yFil0 - 6, p.x0 + p.hw0, yFil0 - 6], p.color, 2.5, p.a * 0.86, false, false, false, 8);
      g.line([p.x1 - p.hw1, yFil1 + 6, p.x1 + p.hw1, yFil1 + 6], p.color, 2.5, p.a * 0.86, false, false, false, 8);
      drawGlowDot(g, p.x0, yFil0, 5.8, p.color, {a: p.a, glow: 12});
      drawGlowDot(g, p.x1, yFil1, 5.8, p.color, {a: p.a, glow: 12});
    }
  }

  // Bottom 4 Borderless Readout Columns (left-to-right visual order: b(y), eta, T(y), a(eta) -> ZERO crossed filaments)
  const colAlphas = [bA, etaA, tA, aA];
  const colFromX = [pairs[0].x1, pairs[2].x1, pairs[1].x1, pairs[3].x1];
  const colY = 612;
  for (let i = 0; i < BERN_MATCH_COLS.length; i++) {
    const col = BERN_MATCH_COLS[i];
    const ca = colAlphas[i];
    const restA = Math.max(alignA * 0.16, ca);

    // Smooth continuous drop filament (no discrete dashed toggle)
    g.bezier([colFromX[i], midY + 48], [colFromX[i], midY + 118], [col.x, colY - 92], [col.x, colY - 30], col.color, {
      st: mix(1.4, 2.2, ca),
      a: restA * 0.72,
      t: Math.max(0.2, ca),
      glow: 8 * ca,
      main: true,
    });

    // Glowing horizontal top accent bar
    g.line([col.x - 165, colY - 20, col.x + 165, colY - 20], col.color, mix(1.5, 3.2, ca), restA * 0.9, false, true, false, 12 * ca);

    // Result LaTeX equation
    g.tex(col.latex, col.x, colY + 56, i === 1 || i === 3 ? 36 : 40, 'formula', {
      a: restA,
      glow: 10 * ca,
    });

    // Ultra-sparse 2-word English entity label below
    safeText(g, col.en, col.x, colY + 140, 22, 'anchor', {
      color: col.color,
      a: restA * 0.92,
    });
  }
}

// ===========================================================================
// s08 · l04_18_sigmoid_emerges_from_bernoulli (SHOWCASE #3: Sigmoid Reveal)
// Inverting eta = log(phi/(1-phi)) -> phi = 1/(1+e^-eta) + Radiant Sigmoid
// ===========================================================================
function scene18SigmoidEmerges(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const startA = on(b, 'start', 36);
  const expA = on(b, 'expStep', 24);
  const expW = on(b, 'expStep', 48);
  const solveA = on(b, 'solve', 26);
  const solveW = on(b, 'solve', 54);
  const curveT = on(b, 'curve', 120);
  const sigA = on(b, 'sigmoid', 46);
  const fpA = on(b, 'fingerprint', 40);

  // LEFT COLUMN: Pure 3-step algebraic inversion
  const lx = 408;

  // Step 1: eta = log(phi / (1 - phi))
  g.tex(
    `\\textcolor{${P.gold}}{\\eta} = \\log\\frac{\\textcolor{${P.green}}{\\phi}}{1 - \\textcolor{${P.green}}{\\phi}}`,
    lx,
    190,
    48,
    'formula',
    {a: Math.max(intro * 0.72, startA), write: 1, glow: 6 * startA},
  );

  // Arrow 1 -> 2
  if (expA > 0.01) {
    g.line([lx, 272, lx, 330], P.gold, 2.5, expA * 0.85, true, true, false, 8);
    g.tex(
      `e^{\\textcolor{${P.gold}}{\\eta}} = \\frac{\\textcolor{${P.green}}{\\phi}}{1 - \\textcolor{${P.green}}{\\phi}}`,
      lx,
      408,
      48,
      'formula',
      {a: expA, write: expW, glow: 6},
    );
  }

  // Arrow 2 -> 3 & Hero Sigmoid Formula
  if (solveA > 0.01) {
    g.line([lx, 492, lx, 550], P.green, 2.8, solveA * 0.9, true, true, false, 10);
    g.tex(
      `\\textcolor{${P.green}}{\\phi} = \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\eta}}}`,
      lx,
      642,
      58,
      'formula',
      {a: solveA, write: solveW, glow: 14 * Math.max(0.35, sigA)},
    );
    const frameW = 248 * ease(solveA);
    g.line([lx - frameW, 566, lx + frameW, 566], P.green, 2.2, solveA * 0.62, false, true, false, 10);
    g.line([lx - frameW, 724, lx + frameW, 724], P.green, 2.2, solveA * 0.62, false, true, false, 10);
  }

  // Flowing golden bridge from solved equation cleanly pointing toward the Sigmoid plot
  if (curveT > 0.01) {
    g.bezier([666, 642], [748, 642], [768, 468], [826, 468], P.gold, {
      st: 2.6,
      a: ease(curveT * 2.2) * 0.85,
      t: clamp(curveT * 2.4),
      arrow: true,
      glow: 12,
      main: true,
    });
  }

  if (fpA > 0.01) {
    safeText(g, 'No Accident', lx, 792, 24, 'anchor', {
      color: P.gold,
      a: fpA * 0.92,
    });
  }

  // RIGHT STAGE: Huge Radiant Sigmoid Curve Plot
  const ax = createAxes2D({
    x0: 895,
    x1: 1805,
    y0: 760,
    y1: 152,
    xRange: [-6, 6],
    yRange: [0, 1.12],
  });
  const plotA = Math.max(intro * 0.45, expA * 0.78, solveA);
  drawAxes2D(g, ax, {
    a: plotA,
    xTicks: [-6, -4, -2, 0, 2, 4, 6],
    yTicks: [0, 0.5, 1.0],
    gridAlpha: 0.13,
    xGlowColor: P.gold,
    xGlow: sigA * 0.5,
    yGlowColor: P.green,
    yGlow: sigA * 0.5,
    main: true,
  });

  // Axis symbol labels
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, ax.x1 + 42, ax.y0 + 4, 28, 'formula', {a: plotA});
  g.tex(`\\textcolor{${P.green}}{\\phi}`, ax.x0 - 4, ax.y1 - 36, 28, 'formula', {a: plotA});

  // Dashed horizontal asymptote at phi = 1.0 and centerline at eta = 0
  g.line([ax.x0, ax.py(1.0), ax.x1, ax.py(1.0)], P.green, 1.8, plotA * 0.48, false, false, true);
  g.line([ax.px(0), ax.y0, ax.px(0), ax.y1], P.axis, 1.5, plotA * 0.5, false, false, true);

  // Smoothly crossfade out preview dashed silhouette as the radiant curve sweeps in (zero 1-frame snap!)
  const previewA = plotA * 0.25 * (1 - ease(curveT / 0.18));
  if (previewA > 0.005) {
    drawCurve2D(g, ax, sigmoid, {
      color: P.green,
      st: 2.0,
      a: previewA,
      dashed: true,
      glow: 4,
      main: true,
    });
  }

  if (curveT > 0.005) {
    drawAreaUnderCurve2D(g, ax, sigmoid, {
      fill: P.green,
      fill2: P.bg,
      a: plotA,
      fillAlpha: 0.16,
      t: curveT,
    });
    drawCurve2D(g, ax, sigmoid, {
      color: P.green,
      st: 5.4,
      a: plotA,
      t: curveT,
      glow: 20,
      main: true,
    });
    drawCurve2D(g, ax, sigmoid, {
      color: P.white,
      st: 1.8,
      a: plotA * 0.84,
      t: curveT,
      glow: 0,
      main: false,
    });
  }

  // Sliding golden inflection jewel gliding along Sigmoid and settling cleanly at (0, 0.5)
  if (curveT > 0.35) {
    const glideStart = cueFrame(b, 'curve') + 36;
    const glideT = ease((b.frame - glideStart) / 140);
    const etaProbe =
      glideT < 0.65
        ? mix(-3.4, 1.8, ease(glideT / 0.65))
        : mix(1.8, 0.0, ease((glideT - 0.65) / 0.35));
    const phiProbe = sigmoid(etaProbe);
    const probeA = ease((curveT - 0.35) / 0.25);

    drawProbe2D(g, ax, etaProbe, phiProbe, {
      a: probeA * 0.92,
      vProgress: 1,
      hProgress: sigA,
      color: P.gold,
      glow: 14,
      dashed: true,
    });

    if (sigA > 0.05) {
      const px0 = ax.px(0);
      const py05 = ax.py(0.5);
      g.tex(`(0,\\;0.5)`, px0 + 98, py05 + 38, 28, 'formula', {
        color: P.gold,
        a: sigA,
        glow: 10,
      });
      g.tex(`g(\\eta) = \\frac{1}{1+e^{-\\eta}}`, ax.px(-3.2), ax.py(0.82), 32, 'formula', {
        color: P.green,
        a: sigA * 0.95,
        glow: 10,
      });
      safeText(g, 'Sigmoid', ax.px(-3.2), ax.py(1.07), 23, 'anchor', {
        color: P.lightCyan,
        a: sigA * 0.9,
      });
    }
  }
}

// ===========================================================================
// s09 · l04_19_bernoulli_log_partition (SHOWCASE #4: 3D Convex Softplus)
// Eliminate phi -> a(eta) = log(1 + e^eta) + cinema3d 3D Convex Softplus Sheet
// ===========================================================================
function scene19BernoulliLogPartition(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const ruleA = on(b, 'rule', 36);
  const subA = on(b, 'subPhi', 24);
  const subW = on(b, 'subPhi', 48);
  const simpA = on(b, 'simplify', 24);
  const simpW = on(b, 'simplify', 48);
  const softA = on(b, 'softplus', 26);
  const softW = on(b, 'softplus', 54);
  const verA = on(b, 'verified', 36);

  // LEFT STAGE: 4-step algebraic elimination of phi
  const spineX = 92;
  const eqX = 128;
  const ys = [165, 340, 515, 695];

  // Left vertical glowing derivation guide
  g.line(
    [spineX, ys[0], spineX, mix(ys[0], ys[3], Math.max(0.2, softA, simpA * 0.7, subA * 0.4))],
    P.purple,
    2.2,
    intro * 0.65,
    false,
    true,
    false,
    8,
  );
  drawGlowDot(g, spineX, ys[0], 6.2, P.coral, {a: Math.max(intro * 0.65, ruleA), glow: 10});

  // Row 1: a(eta) = -log(1 - phi)
  g.tex(
    `\\textcolor{${P.purple}}{a(\\eta)} = -\\log\\big(1 - \\textcolor{${P.coral}}{\\phi}\\big)`,
    eqX,
    ys[0],
    42,
    'formula',
    {a: Math.max(intro * 0.7, ruleA), align: 'left', write: 1},
  );
  // Sparse coral note indicating phi must be eliminated (fades cleanly to 0 once softA rises)
  const phiNoteA = ruleA * (1 - softA);
  if (phiNoteA > 0.01) {
    g.tex(`\\text{Eliminate } \\textcolor{${P.coral}}{\\phi}`, 665, ys[0], 24, 'formula', {
      color: P.coral,
      a: phiNoteA * 0.92,
      align: 'left',
    });
  }

  // Row 2: Substitute phi = 1 / (1 + e^-eta)
  if (subA > 0.01) {
    drawGlowDot(g, spineX, ys[1], 6.2, P.gold, {a: subA, glow: 10});
    g.tex(
      `\\phantom{a(\\eta)} = -\\log\\!\\left(1 - \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\eta}}}\\right)`,
      eqX,
      ys[1],
      40,
      'formula',
      {a: subA, align: 'left', write: subW},
    );
  }

  // Row 3: Simplify 1 - phi = 1 / (1 + e^eta)
  if (simpA > 0.01) {
    drawGlowDot(g, spineX, ys[2], 6.2, P.cyan, {a: simpA, glow: 10});
    g.tex(
      `\\phantom{a(\\eta)} = -\\log\\!\\left(\\frac{1}{1 + e^{\\textcolor{${P.gold}}{\\eta}}}\\right)`,
      eqX,
      ys[2],
      40,
      'formula',
      {a: simpA, align: 'left', write: simpW},
    );
  }

  // Row 4: Clean final Softplus a(eta) = log(1 + e^eta)
  if (softA > 0.01) {
    drawGlowDot(g, spineX, ys[3], 7.8, P.purple, {a: softA, glow: 16});
    g.tex(
      `\\textcolor{${P.purple}}{a(\\eta)} = \\log\\!\\left(1 + e^{\\textcolor{${P.gold}}{\\eta}}\\right)`,
      eqX,
      ys[3],
      50,
      'formula',
      {a: softA, align: 'left', write: softW, glow: 14},
    );
    g.line([eqX, ys[3] + 48, eqX + 455, ys[3] + 48], P.purple, 2.5, softA * 0.8, false, true, false, 12);
  }

  // Minimal green checkmark verification tag
  if (verA > 0.01) {
    g.path(
      [
        [142, 816],
        [154, 828],
        [176, 804],
      ],
      P.green,
      3.5,
      verA,
      false,
      false,
      10,
    );
    safeText(g, 'Bernoulli Verified', 196, 816, 23, 'anchor', {
      color: P.green,
      a: verA * 0.94,
      align: 'left',
    });
  }

  // RIGHT STAGE: cinema3d.ts 3D Convex Softplus Surface Stage (smooth deterministic orbit, settles cleanly!)
  const orbitEnd = cueFrame(b, 'softplus') + 80;
  const orbitT = ease(b.frame / Math.max(1, orbitEnd));
  const yaw = mix(-0.82, -0.52, orbitT);
  const cam = makeCam3D({
    yaw,
    pitch: 0.34,
    dist: 8.8,
    cx: 1365,
    cy: 472,
    scale: 910,
    target: [0, 0, 1.35],
  });

  const stage3dA = Math.max(intro * 0.55, subA * 0.85, softA);
  const surfRise = mix(0.45, 1.0, Math.max(simpA * 0.65, softA));

  // 3D perspective floor grid
  drawGrid3D(g, cam, {
    xRange: [-3.6, 3.6],
    yRange: [-1.4, 1.4],
    z: 0,
    stepX: 1.2,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.25 * stage3dA,
    borderAlpha: 0.58 * stage3dA,
    st: 1.1,
    main: true,
  });

  // 3D coordinate axes
  drawAxes3D(g, cam, {
    xRange: [-3.6, 3.6],
    yRange: [-1.4, 1.4],
    zRange: [0, 4.0],
    origin: [-3.6, -1.4, 0],
    ticks: 4,
    color: P.gloss,
    a: 0.78 * stage3dA,
    st: 2.0,
    main: true,
  });

  // Painter-sorted 3D Convex Softplus Surface: z(eta, v) = surfRise * (log(1 + e^eta) + 0.18 * v^2)
  drawSurface3D(
    g,
    cam,
    (u, v) => surfRise * (softplus(u) + 0.18 * v * v),
    [-3.5, 3.5],
    [-1.25, 1.25],
    {
      nu: 24,
      nv: 10,
      color: P.purple,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.55,
      a: 0.56 * stage3dA,
      shadeStrength: 0.52,
      yMaxScreen: 865,
      main: true,
    },
  );

  // Dashed asymptotic reference lines on center slice v = 0
  const leftAsym: Vec3[] = [
    [-3.5, 0, 0],
    [0, 0, 0],
  ];
  const rightAsym: Vec3[] = [
    [0, 0, 0],
    [3.5, 0, 3.5 * surfRise],
  ];
  drawCurve3D(g, cam, leftAsym, P.gloss, {st: 2.0, a: stage3dA * 0.65, dashed: true});
  drawCurve3D(g, cam, rightAsym, P.gold, {st: 2.2, a: stage3dA * 0.74, dashed: true, glow: 6});

  // Radiant exact Softplus curve on center slice v = 0
  const curvePts: Vec3[] = [];
  for (let i = 0; i <= 60; i++) {
    const eta = mix(-3.5, 3.5, i / 60);
    curvePts.push([eta, 0, surfRise * softplus(eta)]);
  }
  drawCurve3D(g, cam, curvePts, P.purple, {st: 5.2, a: stage3dA, glow: 18, main: true});
  drawCurve3D(g, cam, curvePts, P.white, {st: 1.7, a: stage3dA * 0.86, glow: 0, main: false});

  // Axis end labels projected cleanly in 3D
  const pEtaEnd = cam.project([3.85, -1.4, 0]);
  const pZTop = cam.project([-3.6, -1.4, 4.3]);
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, pEtaEnd.x, pEtaEnd.y + 8, 28, 'formula', {a: stage3dA});
  g.tex(`\\textcolor{${P.purple}}{a(\\eta)}`, pZTop.x, Math.max(76, pZTop.y - 12), 28, 'formula', {a: stage3dA});

  // Golden jewel at (0, 0, log 2 ≈ 0.693) with clean leader callout
  const jewel = cam.project([0, 0, surfRise * Math.LN2]);
  const jBase = cam.project([0, 0, 0]);
  if (jewel.visible && jBase.visible) {
    g.line([jBase.x, jBase.y, jewel.x, jewel.y], P.gold, 2.0, stage3dA * 0.8, false, false, true, 6);
    drawGlowDot(g, jewel.x, jewel.y, 7.8, P.gold, {a: stage3dA, glow: 16, coreRatio: 0.48});

    const calloutA = Math.max(stage3dA * 0.5, softA);
    const lblX = jewel.x - 190;
    const lblY = jewel.y - 102;
    g.bezier([jewel.x - 8, jewel.y - 8], [jewel.x - 56, lblY + 12], [lblX + 95, lblY], [lblX + 75, lblY], P.gold, {
      st: 1.8,
      a: calloutA * 0.8,
      glow: 6,
    });
    g.tex(`a(0) = \\log 2 \\approx 0.693`, lblX - 24, lblY - 26, 26, 'formula', {
      color: P.gold,
      a: calloutA,
      glow: 8,
    });
  }

  // Asymptote label slope 1 in clean pure black space beside the golden asymptote
  const asymTip = cam.project([2.7, 0, 2.7 * surfRise]);
  if (asymTip.visible) {
    g.tex(`\\text{slope } 1`, asymTip.x + 112, asymTip.y + 62, 23, 'formula', {
      color: P.gold,
      a: stage3dA * 0.9,
    });
  }

  safeText(g, 'Convex Softplus', 1365, 822, 22, 'anchor', {
    color: P.purple,
    a: stage3dA * 0.9,
  });
}

// ===========================================================================
// s10 · l04_20_canonical_vs_natural_bridge
// Three-station luminous translation ribbon bridging Bernoulli -> Gaussian
// ===========================================================================
function scene20CanonicalToNaturalBridge(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const pipeA = on(b, 'pipeline', 48);
  const canonA = on(b, 'canon', 36);
  const focusA = on(b, 'focus', 42);
  const twoWayA = on(b, 'twoWay', 42);
  const pureAA = on(b, 'pureA', 42);
  const gaussT = on(b, 'gaussian', 60);
  const [bernOut, gaussIn] = phaseSwap(gaussT);
  const [cBern, cGauss] = crossfade(gaussT);

  // -------------------------------------------------------------------------
  // LUMINOUS HORIZONTAL FLOW RIBBONS (Left -> Center -> Right)
  // -------------------------------------------------------------------------
  const ribA = Math.max(intro * 0.45, pipeA);
  if (cBern > 0.005) {
    drawHorizontalRibbon(g, 485, 405, 510, 775, 428, 488, P.green, {
      fill2: P.gold,
      line: P.green,
      st: 2.2,
      a: ribA * cBern * 0.92,
      fillAlpha: 0.18,
      t: Math.max(0.2, pipeA),
      glow: 10,
      main: true,
    });
  }
  if (cGauss > 0.005) {
    drawHorizontalRibbon(g, 485, 405, 510, 775, 428, 488, P.cyan, {
      fill2: P.gold,
      line: P.cyan,
      st: 2.2,
      a: ribA * cGauss * 0.92,
      fillAlpha: 0.22,
      t: Math.max(0.2, pipeA),
      glow: 12,
      main: true,
    });
  }

  // Center -> Right Upper Ribbon (Gold: Natural Parameter & Two-Way Link)
  drawHorizontalRibbon(g, 1145, 420, 454, 1385, 325, 400, P.gold, {
    fill2: P.green,
    line: P.gold,
    st: 2.2,
    a: Math.max(ribA * 0.55, twoWayA) * 0.92,
    fillAlpha: 0.18,
    t: Math.max(0.2, focusA),
    glow: 10,
    main: true,
  });

  // Center -> Right Lower Ribbon (Purple: Pure Log-Partition a(eta))
  drawHorizontalRibbon(g, 1145, 464, 498, 1385, 525, 600, P.purple, {
    fill2: P.blue,
    line: P.purple,
    st: 2.2,
    a: Math.max(ribA * 0.55, pureAA) * 0.92,
    fillAlpha: 0.18,
    t: Math.max(0.2, pureAA),
    glow: 10,
    main: true,
  });

  // Cue-triggered single-pass light pulses (lively on beats, completely calm at settled frames!)
  const [p1u, p1a] = cuePulse(b, 'canon', 80);
  if (p1a > 0.01) {
    drawGlowDot(g, mix(495, 765, p1u), 458, 6.0, P.gold, {a: p1a * 0.92, glow: 14});
  }
  const [p2u, p2a] = cuePulse(b, 'twoWay', 74);
  if (p2a > 0.01) {
    drawGlowDot(g, mix(1155, 1375, p2u), mix(437, 362, p2u), 5.8, P.gold, {a: p2a * 0.9, glow: 14});
  }
  const [p3u, p3a] = cuePulse(b, 'pureA', 74);
  if (p3a > 0.01) {
    drawGlowDot(g, mix(1155, 1375, p3u), mix(481, 562, p3u), 5.8, P.purple, {a: p3a * 0.9, glow: 14});
  }
  const [p4u, p4a] = cuePulse(b, 'gaussian', 72);
  if (p4a > 0.01) {
    drawGlowDot(g, mix(495, 765, p4u), 458, 6.5, P.cyan, {a: p4a * 0.95, glow: 16});
  }

  // -------------------------------------------------------------------------
  // STATION 1 (LEFT, x = 285): Canonical Parameter (Bernoulli phi -> Gaussian mu)
  // -------------------------------------------------------------------------
  const s1X = 285;
  const s1A = Math.max(intro * 0.7, canonA);
  if (cBern > 0.005) {
    g.line([105, 255, 465, 255], P.green, 2.5, s1A * cBern * 0.88, false, true, false, 10);
    g.line([105, 675, 465, 675], P.green, 1.6, s1A * cBern * 0.58, false, false);
  }
  if (cGauss > 0.005) {
    g.line([105, 255, 465, 255], P.cyan, 2.5, s1A * cGauss * 0.88, false, true, false, 10);
    g.line([105, 675, 465, 675], P.cyan, 1.6, s1A * cGauss * 0.58, false, false);
  }
  safeText(g, 'Canonical Param', s1X, 214, 24, 'anchor', {
    color: P.lightCyan,
    a: s1A * 0.92,
  });

  // Outgoing: Bernoulli mini-bars + phi
  if (bernOut > 0.005) {
    const ba = s1A * bernOut;
    g.tex(`p(y;\\textcolor{${P.green}}{\\phi})`, s1X, 318, 42, 'formula', {a: ba, glow: 8});
    const baseY = 544;
    g.line([165, baseY, 405, baseY], P.gloss, 2.0, ba * 0.8, false, false);
    g.gradRect([204, baseY - 62, 58, 62], P.coral, P.orange, {dir: 'y', line: P.coral, st: 1.5, a: ba * 0.9, glow: 6, main: false});
    g.gradRect([308, baseY - 134, 58, 134], P.green, P.cyan, {dir: 'y', line: P.green, st: 1.5, a: ba * 0.94, glow: 8, main: false});
    g.tex(`\\textcolor{${P.green}}{\\phi} \\in (0, 1)`, s1X, 612, 32, 'formula', {a: ba});
    safeText(g, 'Bernoulli', s1X, 718, 24, 'anchor', {
      color: P.green,
      a: ba * 0.94,
    });
  }

  // Incoming: Gaussian mini-bell + mu
  if (gaussIn > 0.005) {
    const ga = s1A * gaussIn;
    g.tex(`p(y;\\textcolor{${P.cyan}}{\\mu})`, s1X, 318, 42, 'formula', {a: ga, glow: 10});
    const miniAx = createAxes2D({
      x0: 162,
      x1: 408,
      y0: 544,
      y1: 398,
      xRange: [-3, 3],
      yRange: [0, 0.45],
    });
    g.line([miniAx.x0, miniAx.y0, miniAx.x1, miniAx.y0], P.gloss, 2.0, ga * 0.8, false, false);
    drawAreaUnderCurve2D(g, miniAx, y => gaussianPdf(y, 0, 0.95), {
      fill: P.cyan,
      fill2: P.bg,
      a: ga,
      fillAlpha: 0.25,
    });
    drawCurve2D(g, miniAx, y => gaussianPdf(y, 0, 0.95), {
      color: P.cyan,
      st: 3.8,
      a: ga,
      glow: 14,
      main: false,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\mu} \\in \\mathbb{R}`, s1X, 612, 32, 'formula', {a: ga});
    safeText(g, 'Gaussian', s1X, 718, 24, 'anchor', {
      color: P.cyan,
      a: ga * 0.96,
    });
  }

  // -------------------------------------------------------------------------
  // STATION 2 (CENTER, x = 960): 3D Optical Prism & Master Exponential Form
  // -------------------------------------------------------------------------
  const orbitEnd = cueFrame(b, 'gaussian') + 70;
  const orbitT = ease(b.frame / Math.max(1, orbitEnd));
  const cam = makeCam3D({
    yaw: mix(-0.74, -0.38, orbitT),
    pitch: 0.35,
    dist: 6.6,
    cx: 960,
    cy: 450,
    scale: 860,
    target: [0, 0, 0.05],
  });
  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: -0.9,
    stepX: 0.725,
    stepY: 0.725,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * ribA,
    borderAlpha: 0.52 * ribA,
    st: 1.0,
    main: true,
  });
  drawOpticalCrystal3D(g, cam, {
    radius: 0.76,
    height: 1.44,
    zCenter: 0.08,
    spin: mix(0.0, Math.PI * 0.68, orbitT),
    a: Math.max(intro * 0.7, focusA),
    glow: 12,
    main: true,
  });

  // Compact master form floating cleanly above the 3D crystal
  g.tex(MASTER_SHORT_EQ.latex, 960, 212, 40, 'formula', {
    a: Math.max(intro * 0.65, focusA),
    glow: 8 * focusA,
  });
  safeText(g, 'Pattern Match', 960, 718, 24, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.65, focusA) * 0.92,
  });

  // -------------------------------------------------------------------------
  // STATION 3 (RIGHT, x = 1615): Two-Way Link & Pure a(eta)
  // -------------------------------------------------------------------------
  const s3X = 1615;
  const twA = Math.max(ribA * 0.55, twoWayA);
  const paA = Math.max(ribA * 0.55, pureAA);

  // Upper lane: Two-Way Bidirectional Link
  g.line([1405, 255, 1825, 255], P.gold, 2.5, twA * 0.88, false, true, false, 10);
  safeText(g, 'Two-Way Link', s3X, 214, 24, 'anchor', {
    color: P.gold,
    a: twA * 0.92,
  });

  if (bernOut > 0.005) {
    const ba = twA * bernOut;
    g.tex(`\\textcolor{${P.green}}{\\phi} \\;\\longleftrightarrow\\; \\textcolor{${P.gold}}{\\eta}`, s3X, 326, 40, 'formula', {
      a: ba,
      glow: 8,
    });
    g.tex(`\\phi = \\frac{1}{1 + e^{-\\eta}}`, s3X, 412, 34, 'formula', {
      color: P.green,
      a: ba * 0.94,
    });
  }
  if (gaussIn > 0.005) {
    const ga = twA * gaussIn;
    g.tex(`\\textcolor{${P.cyan}}{\\mu} \\;\\longleftrightarrow\\; \\textcolor{${P.gold}}{\\eta}`, s3X, 326, 40, 'formula', {
      a: ga,
      glow: 10,
    });
    g.tex(`\\mathcal{N}(\\mu,\\,1) \\;\\longrightarrow\\; \\text{Exp Family}`, s3X, 412, 27, 'formula', {
      color: P.cyan,
      a: ga * 0.94,
    });
  }

  // Lower lane: Pure a(eta)
  g.line([1405, 496, 1825, 496], P.purple, 2.5, paA * 0.88, false, true, false, 10);
  g.line([1405, 675, 1825, 675], P.purple, 1.6, paA * 0.58, false, false);

  if (bernOut > 0.005) {
    const ba = paA * bernOut;
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} = \\log(1 + e^{\\textcolor{${P.gold}}{\\eta}})`, s3X, 580, 36, 'formula', {
      a: ba,
      glow: 10,
    });
  }
  if (gaussIn > 0.005) {
    const ga = paA * gaussIn;
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} \\;\\text{purely in}\\; \\textcolor{${P.gold}}{\\eta}`, s3X, 580, 33, 'formula', {
      a: ga,
      glow: 10,
    });
  }
  safeText(g, 'Log-Partition', s3X, 718, 24, 'anchor', {
    color: P.purple,
    a: paA * 0.92,
  });
}

const scenes: Record<string, Draw> = {
  l04_11_exp_family_master_form: scene11MasterForm,
  l04_12_four_building_blocks: scene12FourBuildingBlocks,
  l04_13_log_partition_normalizer: scene13LogPartitionNormalizer,
  l04_14_shape_matching_and_families: scene14ShapeMatchingAndFamilies,
  l04_15_bernoulli_if_else_pmf: scene15BernoulliIfElse,
  l04_16_bernoulli_exp_log_massage: scene16BernoulliExpLog,
  l04_17_bernoulli_pattern_match: scene17BernoulliPatternMatch,
  l04_18_sigmoid_emerges_from_bernoulli: scene18SigmoidEmerges,
  l04_19_bernoulli_log_partition: scene19BernoulliLogPartition,
  l04_20_canonical_vs_natural_bridge: scene20CanonicalToNaturalBridge,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
