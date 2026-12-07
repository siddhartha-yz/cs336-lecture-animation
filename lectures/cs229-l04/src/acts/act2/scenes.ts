// Stanford CS229 Lecture 4 · Act 2 (l04_11 .. l04_20)
// Exponential Family Master Equation, 3D Optical Prism, Bernoulli -> Sigmoid & Softplus Convex 3D Surface.
// Refined 3B1B Cinema v3: 100% PALETTE compliant, zero glass cards, zero PPT headers, zero hard cuts.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  on,
  onAt,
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

// ===========================================================================
// s01 · l04_11_exp_family_master_form
// Master equation reveal + continuous PDF & discrete PMF unification on y
// ===========================================================================
function scene11MasterForm(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8, periodSec: 15});

  const intro = b.intro(0.5);
  const famA = on(b, 'family', 48);
  const pdfA = on(b, 'pdf', 45);
  const pmfA = on(b, 'pmf', 45);
  const masterW = on(b, 'master', 52); // 744..796, finished well before stableFrame 960
  const masterA = on(b, 'master', 24);
  const focusA = on(b, 'focus', 45);
  const whyY = on(b, 'whyY', 48);
  const targetA = on(b, 'target', 42);

  // Subtle top anchor (no PPT header bar, just understated floating bilingual anchor)
  bilingualAnchor(g, 'Exponential Family', '指数族母式', 960, 88, intro * 0.92, {
    size: 24,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // Ambient constellation of distribution family silhouettes coalescing before master equation arrives
  const constellFade = famA * mix(0.72, 0.16, masterA);
  if (constellFade > 0.01) {
    const drawMiniBell = (cx: number, cy: number, w: number, h: number, col: string, phase: number) => {
      const drift = Math.sin(b.frame / 55 + phase) * 5;
      const pts: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = mix(-2.6, 2.6, i / 32);
        const yv = Math.exp(-0.5 * u * u);
        pts.push([cx + (u / 2.6) * (w * 0.5), cy + drift - yv * h]);
      }
      g.path(pts, col, 2.2, constellFade, false, false, 8);
    };
    const drawMiniExp = (cx: number, cy: number, w: number, h: number, col: string, phase: number) => {
      const drift = Math.cos(b.frame / 60 + phase) * 5;
      const pts: Point[] = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        pts.push([cx - w * 0.5 + u * w, cy + drift - Math.exp(-3.2 * u) * h]);
      }
      g.path(pts, col, 2.2, constellFade, false, false, 8);
    };
    drawMiniBell(310, 250, 190, 74, P.cyan, 0);
    drawMiniExp(610, 195, 165, 68, P.gold, 1.3);
    drawMiniBell(1310, 195, 175, 68, P.purple, 2.5);
    drawMiniExp(1610, 250, 185, 72, P.green, 3.8);

    // Soft convergence filaments toward central master formula
    const rayA = famA * mix(0.45, 0.14, masterA);
    g.bezier([410, 228], [580, 228], [670, 225], [760, 225], P.cyan, {st: 1.6, a: rayA, glow: 6});
    g.bezier([1510, 228], [1340, 228], [1250, 225], [1160, 225], P.green, {st: 1.6, a: rayA, glow: 6});
  }

  // Hero central unified Master Equation
  if (masterA > 0) {
    // Subtle luminous accent underline beneath the master equation
    const barW = 540 * ease(focusA);
    if (barW > 4) {
      g.line([960 - barW, 286, 960 + barW, 286], P.gold, 2.0, focusA * 0.55, false, true, false, 12);
    }
    g.tex(MASTER_EQ.latex, 960, 222, 54, 'formula', {
      a: masterA,
      write: masterW,
      glow: 10 * focusA,
    });
  }

  // Lower-Left: Continuous PDF Stage
  const pdfAx = createAxes2D({
    x0: 175,
    x1: 830,
    y0: 750,
    y1: 455,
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
    fillAlpha: 0.22,
    t: Math.max(0.2, pdfA),
  });
  drawCurve2D(g, pdfAx, pdfFn, {
    color: P.cyan,
    st: 3.8,
    a: pdfPlotA,
    t: Math.max(0.2, pdfA),
    glow: 12 + 6 * whyY,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{y} \\in \\mathbb{R}`, pdfAx.x1 - 12, pdfAx.y1 + 26, 24, 'formula', {
    a: pdfPlotA,
    align: 'right',
    glow: 8 * whyY,
  });
  g.tex(`p(\\textcolor{${P.cyan}}{y};\\eta)`, pdfAx.x0 + 82, pdfAx.y1 + 26, 24, 'formula', {
    a: pdfPlotA * 0.92,
    align: 'left',
    color: P.lightCyan,
  });
  bilingualAnchor(g, 'PDF', '连续概率密度', 502, 828, pdfPlotA, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
  });

  // Lower-Right: Discrete PMF Stage
  const pmfAx = createAxes2D({
    x0: 1090,
    x1: 1745,
    y0: 750,
    y1: 455,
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
  const barWpx = 54;
  for (let i = 0; i < POISSON_BARS.length; i++) {
    const item = POISSON_BARS[i];
    const grow = ease((pmfA - i * 0.06) / 0.55);
    const bh = Math.max(1, (pmfAx.y0 - pmfAx.py(item.p)) * Math.max(0.15, grow));
    const bx = pmfAx.px(item.y) - barWpx * 0.5;
    g.gradRect([bx, pmfAx.y0 - bh, barWpx, bh], P.green, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.5,
      a: pmfPlotA * 0.9,
      glow: 8 + 6 * whyY,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.cyan}}{y} \\in \\{0,1,2,\\dots\\}`, pmfAx.x1 - 12, pmfAx.y1 + 26, 24, 'formula', {
    a: pmfPlotA,
    align: 'right',
    glow: 8 * whyY,
  });
  g.tex(`P(\\textcolor{${P.cyan}}{Y = y};\\eta)`, pmfAx.x0 + 22, pmfAx.y1 + 26, 24, 'formula', {
    a: pmfPlotA * 0.92,
    align: 'left',
    color: P.green,
  });
  bilingualAnchor(g, 'PMF', '离散概率质量', 1418, 828, pmfPlotA, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });

  // Luminous convergence bridges from PDF & PMF up to the central Master Equation
  if (focusA > 0.01) {
    g.bezier([502, 438], [502, 345], [720, 340], [820, 300], P.cyan, {
      st: 2.2,
      a: focusA * 0.72,
      t: focusA,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.bezier([1418, 438], [1418, 345], [1200, 340], [1100, 300], P.green, {
      st: 2.2,
      a: focusA * 0.72,
      t: focusA,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  // Output target y callout shimmer (`whyY` -> `target`)
  if (whyY > 0.01) {
    const yTagA = whyY * 0.95;
    texWithGloss(
      g,
      '输出目标',
      `\\textcolor{${P.cyan}}{y}\\;\\;(\\text{not } x)`,
      960,
      368,
      25,
      {
        texSize: 27,
        glossColor: P.gloss,
        texColor: P.cyan,
        a: yTagA,
        gap: 14,
      },
    );
    if (targetA > 0.01) {
      g.tex(`x \\longrightarrow h_\\theta(x) \\longrightarrow \\textcolor{${P.cyan}}{y}`, 960, 412, 24, 'formula', {
        a: targetA * 0.88,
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
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6, periodSec: 16});

  const intro = b.intro(0.45);
  const splitA = on(b, 'split', 48);
  const etaOn = on(b, 'eta', 36);
  const tyOn = on(b, 'ty', 36);
  const tyEqOn = on(b, 'tyEq', 42);
  const byOn = on(b, 'by', 36);
  const aetaOn = on(b, 'aeta', 36);
  // Final harmonious ensemble lift in the closing 140 frames so all 4 shine together
  const ensembleOn = onAt(b, 1620, 60);

  // Smooth continuous spotlight weights for each of the 4 blocks (no hard switches!)
  const wEta = clamp(etaOn * (1 - tyOn * 0.68) + ensembleOn * 0.65);
  const wTy = clamp(tyOn * (1 - byOn * 0.68) + ensembleOn * 0.65);
  const wBy = clamp(byOn * (1 - aetaOn * 0.68) + ensembleOn * 0.65);
  const wAeta = clamp(aetaOn + ensembleOn * 0.25);

  // Ensure smooth resting presence once revealed (0.30 dimmed standby -> 1.00 spotlight)
  const blockAlphas = [
    mix(0.32 * splitA, 1.0, wEta),
    mix(0.32 * splitA, 1.0, wTy),
    mix(0.32 * splitA, 1.0, wBy),
    mix(0.32 * splitA, 1.0, wAeta),
  ];

  // Top unified color-coded Master Equation (always write:1 continuing seamlessly from s01)
  g.tex(MASTER_EQ.latex, 960, 128, 52, 'formula', {
    a: intro,
    write: 1,
    glow: 10,
  });

  // Active token glow underline beneath the master equation using exact token X
  const eqSize = 52;
  for (let i = 0; i < 4; i++) {
    const tk = MASTER_TOKENS[i];
    const tx = texTokenCenterX(MASTER_EQ.latex, tk.prefix.latex, tk.token.latex, 960, eqSize);
    const spot = clamp((blockAlphas[i] - 0.35) / 0.65);
    if (spot > 0.02) {
      g.line(
        [tx - tk.halfW, 172, tx + tk.halfW, 172],
        FOUR_BLOCKS[i].color,
        3.4,
        spot * 0.92,
        false,
        false,
        false,
        14,
      );
    }
  }

  // Center 3D Cinema Optical Crystal Prism Stage (cinema3d.ts)
  const yaw = -0.54 + 0.24 * Math.sin(b.frame / 220);
  const cam = makeCam3D({
    yaw,
    pitch: 0.36,
    dist: 6.8,
    cx: 960,
    cy: 472,
    scale: 900,
    target: [0, 0, 0.05],
  });

  // Perspective floor grid beneath the suspended crystal
  drawGrid3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.7, 1.7],
    z: -1.02,
    stepX: 0.68,
    stepY: 0.68,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.26 * splitA,
    borderAlpha: 0.58 * splitA,
    st: 1.1,
    main: true,
  });

  // Incoming master optical ray from the top equation straight into the 3D crystal apex
  const apex = cam.project([0, 0, 0.92]);
  const core = cam.project([0, 0, 0.08]);
  if (splitA > 0.01) {
    g.zoomRibbon([944, 976, 184], [apex.x - 10, apex.x + 10, apex.y], P.gold, {
      fill2: P.white,
      line: P.gold,
      st: 1.6,
      a: splitA * 0.72,
      fillAlpha: 0.22,
      t: splitA,
      glow: 12,
      main: true,
    });
  }

  // Painter-sorted translucent 3D optical crystal
  drawOpticalCrystal3D(g, cam, {
    radius: 0.92,
    height: 1.72,
    zCenter: 0.08,
    spin: b.frame * 0.0045,
    a: splitA,
    glow: 12,
    main: true,
  });

  // Radiant focal jewel inside the crystal core
  drawGlowDot(g, core.x, core.y, 7.5, P.gold, {a: splitA * 0.9, glow: 18, coreRatio: 0.55});

  // Four spectral refracted optical beams fanning from the 3D crystal out to the 4 borderless stations
  const stationTargets: readonly Point[] = [
    [548, 368], // Top-Left: eta
    [548, 638], // Bottom-Left: T(y)
    [1372, 368], // Top-Right: b(y)
    [1372, 638], // Bottom-Right: a(eta)
  ];
  const crystalExits: readonly Point[] = [
    [core.x - 54, core.y - 42],
    [core.x - 54, core.y + 42],
    [core.x + 54, core.y - 42],
    [core.x + 54, core.y + 42],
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
      st: mix(2.0, 3.6, spot),
      a: ba * 0.92,
      t: splitA,
      arrow: true,
      glow: mix(4, 16, spot),
      main: true,
    });
    drawGlowDot(g, tx, ty, mix(4.2, 6.8, spot), blk.color, {a: ba, glow: 12 * spot});

    // Clean borderless mathematical station (NO glass box, NO grey rect — glowing horizontal hairline + typography!)
    const xLine0 = isLeft ? 88 : 1388;
    const xLine1 = isLeft ? 532 : 1832;
    const xContent = isLeft ? 96 : 1824;

    g.line([xLine0, ty, xLine1, ty], blk.color, mix(1.6, 3.0, spot), ba * 0.88, false, true, false, 12 * spot);

    // Big colored LaTeX symbol above the accent rule
    g.tex(blk.latex, xContent, ty - 44, 42, 'formula', {
      a: ba,
      align: blk.align,
      glow: 10 * spot,
    });

    // Bilingual anchor right below the accent rule
    bilingualAnchor(g, blk.en, blk.zh, xContent, ty + 34, ba, {
      size: 22,
      enColor: blk.color,
      zhColor: P.white,
      align: blk.align,
      gap: 10,
    });

    // Math firewall / property tag on third line
    if (blk.key === 'ty') {
      // T(y) = y spotlight highlight when tyEq hits
      const eqGlow = tyEqOn * (0.4 + 0.6 * spot);
      texWithGloss(g, blk.noteZh, blk.subLatex, xContent, ty + 78, 20, {
        texSize: 24,
        align: blk.align,
        glossColor: P.gloss,
        texColor: P.cyan,
        a: ba * Math.max(0.55, tyEqOn),
        order: 'tex-first',
        gap: 14,
      });
      if (eqGlow > 0.05) {
        g.line([xLine0, ty + 104, xLine0 + 132, ty + 104], P.gold, 2.0, eqGlow * 0.75, false, false, false, 10);
      }
    } else if (blk.key === 'eta') {
      safeText(g, blk.noteZh, xContent, ty + 76, 21, 'gloss', {
        color: P.gloss,
        a: ba * 0.9,
        align: blk.align,
      });
    } else {
      texWithGloss(g, blk.noteZh, blk.subLatex, xContent, ty + 78, 20, {
        texSize: 22,
        align: blk.align,
        glossColor: P.gloss,
        texColor: blk.color,
        a: ba * 0.92,
        order: isLeft ? 'tex-first' : 'gloss-first',
        gap: 14,
      });
    }
  }

  // Understated bottom cue anchor above subtitle zone
  bilingualAnchor(g, 'Four Building Blocks', '指数族四大核心构件', 960, 836, splitA * 0.9, {
    size: 23,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s03 · l04_13_log_partition_normalizer
// Pulling -a(eta) to denominator exp(a(eta)), compressing area Z(eta) -> 1.00
// ===========================================================================
function scene13LogPartitionNormalizer(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8, periodSec: 15});

  const intro = b.intro(0.45);
  const swapT = on(b, 'pullDown', 72);
  const [outA, inA] = phaseSwap(swapT);
  const plotA = on(b, 'focus', 42);
  const compress = on(b, 'areaOne', 130); // smooth float compression from Z=2.64 down to 1.00
  const partA = on(b, 'partition', 42);
  const logZA = on(b, 'logZ', 46);

  // Top phase-swapped equation: Master Form -> Fraction Form (STRICT mutually exclusive!)
  if (outA > 0.005) {
    g.tex(MASTER_EQ.latex, 960, 146, 48, 'formula', {a: intro * outA, write: 1});
  }
  if (inA > 0.005) {
    g.tex(MASTER_FRAC_EQ.latex, 960, 152, 48, 'formula', {
      a: inA,
      write: 1,
      glow: 10 * partA,
    });
  }

  // Lower-Left: Unnormalized -> Normalized Area Compression Stage
  const ax = createAxes2D({
    x0: 155,
    x1: 985,
    y0: 755,
    y1: 350,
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
  g.tex(`\\textcolor{${P.cyan}}{y}`, ax.x1 + 42, ax.y0 + 4, 24, 'formula', {a: stagePlotA});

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

  // Dual-layer smooth color crossfade for shaded area & curve (ZERO hard cut!)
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
      st: 3.8,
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
      fillAlpha: 0.26,
      main: false,
    });
    drawCurve2D(g, ax, liveFn, {
      color: P.green,
      st: 4.0,
      a: stagePlotA * aGreen,
      glow: 14,
      main: true,
    });
  }

  // Downward purple compression arrows showing division by Z(eta) = e^{a(eta)}
  if (compress > 0.05) {
    const arrA = stagePlotA * ease(compress / 0.35) * 0.88;
    const peakY0 = ax.py(unnormalizedDensity(0.25));
    const peakY1 = ax.py(liveFn(0.25));
    const midX = ax.px(0.25);
    if (peakY1 - peakY0 > 24) {
      g.line([midX, peakY0 + 10, midX, peakY1 - 12], P.purple, 3.0, arrA, true, false, false, 12);
      g.tex(`\\div\\,\\textcolor{${P.purple}}{e^{a(\\eta)}}`, midX + 20, (peakY0 + peakY1) * 0.5 + 22, 24, 'formula', {
        a: arrA,
        align: 'left',
        glow: 8,
      });
    }
  }

  // Live floating numeric area readout smoothly morphing 2.64 -> 1.00
  const liveArea = mix(NORM_Z, 1.0, compress);
  const peakCurY = ax.py(liveFn(0.25));
  const areaLabelY = Math.min(peakCurY - 40, ax.y0 - 110);
  if (aCyan > 0.01) {
    safeText(g, `Area = ${liveArea.toFixed(2)}`, ax.px(-1.7), areaLabelY, 26, 'number', {
      color: P.cyan,
      a: stagePlotA * aCyan,
      align: 'center',
    });
  }
  if (aGreen > 0.01) {
    safeText(g, `Area = ${liveArea.toFixed(2)}`, ax.px(-1.7), areaLabelY, 26, 'number', {
      color: P.green,
      a: stagePlotA * aGreen,
      align: 'center',
    });
  }

  bilingualAnchor(g, 'Integrates to 1', '概率面积严格归一', 570, 826, stagePlotA, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });

  // Lower-Right: Three-step Normalization -> Partition Function -> Log-Partition Ladder
  const spineX = 1120;
  g.line([spineX, 365, spineX, 765], P.purple, 2.2, stagePlotA * 0.55, false, true, false, 8);

  // Row 1: Integral = 1
  const r1A = Math.max(stagePlotA * 0.45, on(b, 'areaOne', 40));
  drawGlowDot(g, spineX, 415, 6, P.green, {a: r1A, glow: 10});
  g.tex(`\\int p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.gold}}{\\eta})\\,dy = \\textcolor{${P.green}}{1}`, 1165, 405, 36, 'formula', {
    a: r1A,
    align: 'left',
  });
  bilingualAnchor(g, 'Valid Probability', '合法概率分布约束', 1165, 456, r1A * 0.9, {
    size: 21,
    enColor: P.green,
    zhColor: P.gloss,
    align: 'left',
  });

  // Row 2: Partition Function Z(eta) = e^{a(eta)}
  const r2A = Math.max(stagePlotA * 0.25, partA);
  drawGlowDot(g, spineX, 565, 6.5, P.purple, {a: r2A, glow: 12});
  g.tex(PARTITION_Z_EQ.latex, 1165, 555, 33, 'formula', {a: r2A, align: 'left', glow: 8 * partA});
  bilingualAnchor(g, 'Partition Function', '归一化常数 · 配分函数', 1165, 608, r2A * 0.92, {
    size: 21,
    enColor: P.purple,
    zhColor: P.gloss,
    align: 'left',
  });

  // Row 3: log Z(eta) = a(eta)
  if (logZA > 0.01) {
    drawGlowDot(g, spineX, 718, 7.5, P.gold, {a: logZA, glow: 14});
    g.tex(`\\log \\textcolor{${P.purple}}{Z(\\eta)} = \\textcolor{${P.purple}}{a(\\eta)}`, 1165, 708, 42, 'formula', {
      a: logZA,
      align: 'left',
      glow: 12,
    });
    bilingualAnchor(g, 'Log-Partition', '对数配分函数', 1165, 764, logZA * 0.95, {
      size: 22,
      enColor: P.gold,
      zhColor: P.gloss,
      align: 'left',
    });
  }
}

// ===========================================================================
// s04 · l04_14_shape_matching_and_families
// Dimension matching (1x1 -> 1xk dot kx1 = R) & Fixed (T,a,b) sliding eta family
// ===========================================================================
function scene14ShapeMatchingAndFamilies(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8, periodSec: 15});

  const intro = b.intro(0.45);
  const scA = on(b, 'scalar', 36);
  const kMorph = on(b, 'vector', 72); // smooth float 0 -> 1 expanding 1 -> 4 vector cells
  const innerA = on(b, 'inner', 42);
  const scalarsA = on(b, 'focus', 42);
  const famA = on(b, 'fixedTab', 45);
  const slideOn = on(b, 'slideEta', 48);
  const recipeA = on(b, 'recipe', 48);

  // Subtle vertical spine separating Left (Dimension) and Right (Family Wave)
  g.line([952, 118, 952, 815], P.axis, 1.4, intro * 0.42, false, false);

  // -------------------------------------------------------------------------
  // LEFT STAGE: Dimension Match (1x1 -> 1xk dot kx1 -> scalar R)
  // -------------------------------------------------------------------------
  bilingualAnchor(g, 'Dimension Match', '构件维度约定', 475, 102, intro, {
    size: 24,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  const leftA = Math.max(intro * 0.65, scA);
  const cellW = 72;
  const cellH = 48;
  const gap = 8;

  // Row vector eta^T (expands horizontally from 1 cell to 4 cells smoothly)
  const rowCount = 4;
  const rowTotalW = mix(cellW, rowCount * cellW + (rowCount - 1) * gap, kMorph);
  const rowCx = 315;
  const rowCy = 265;
  const rowX0 = rowCx - rowTotalW * 0.5;
  const rowX1 = rowCx + rowTotalW * 0.5;

  g.tex(`\\textcolor{${P.gold}}{\\eta^T}`, rowCx, rowCy - 56, 32, 'formula', {a: leftA});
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
    g.tex(i === 0 && kMorph < 0.08 ? `\\eta` : ETA_VEC_CELLS[i].latex, xSlot + cellW * 0.5, rowCy, 23, 'formula', {
      a: ca,
      color: P.white,
    });
  }
  const [a1x1, a1xk] = crossfade(kMorph);
  if (a1x1 > 0.01) {
    g.tex(`1 \\times 1`, rowCx, rowCy + 52, 22, 'formula', {color: P.gloss, a: leftA * a1x1});
  }
  if (a1xk > 0.01) {
    g.tex(`1 \\times k`, rowCx, rowCy + 52, 22, 'formula', {color: P.gold, a: leftA * a1xk});
  }

  // Column vector T(y) (expands vertically from 1 cell to 4 cells smoothly)
  const colCx = 605;
  const colCy = 355;
  const colH = 44;
  const colTotalH = mix(colH, rowCount * colH + (rowCount - 1) * gap, kMorph);
  const colY0 = colCy - colTotalH * 0.5;
  const colY1 = colCy + colTotalH * 0.5;

  g.tex(`\\textcolor{${P.cyan}}{T(y)}`, colCx, colY0 - 38, 32, 'formula', {a: leftA});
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
    g.tex(i === 0 && kMorph < 0.08 ? `T(y)` : T_VEC_CELLS[i].latex, colCx, ySlot + colH * 0.5, 22, 'formula', {
      a: ca,
      color: P.white,
    });
  }
  if (a1x1 > 0.01) {
    g.tex(`1 \\times 1`, colCx, colY1 + 36, 22, 'formula', {color: P.gloss, a: leftA * a1x1});
  }
  if (a1xk > 0.01) {
    g.tex(`k \\times 1`, colCx, colY1 + 36, 22, 'formula', {color: P.cyan, a: leftA * a1xk});
  }

  // Inner product scalar convergence node
  const dotNodeA = Math.max(leftA * 0.45, innerA);
  g.bezier([rowCx, rowCy + 76], [rowCx, 540], [420, 565], [475, 565], P.gold, {
    st: 2.2,
    a: dotNodeA * 0.85,
    t: Math.max(0.25, innerA),
    arrow: true,
    glow: 8,
    main: true,
  });
  g.bezier([colCx, colY1 + 58], [colCx, 565], [535, 565], [495, 565], P.cyan, {
    st: 2.2,
    a: dotNodeA * 0.85,
    t: Math.max(0.25, innerA),
    arrow: true,
    glow: 8,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\eta}^T\\textcolor{${P.cyan}}{T(y)} \\in \\mathbb{R}`, 485, 622, 36, 'formula', {
    a: dotNodeA,
    glow: 10 * innerA,
  });

  // Always-scalar confirmations b(y) & a(eta)
  if (scalarsA > 0.01) {
    g.line([150, 682, 810, 682], P.axis, 1.4, scalarsA * 0.45, false, false);
    g.tex(`\\textcolor{${P.green}}{b(y)} \\in \\mathbb{R}`, 310, 738, 34, 'formula', {
      a: scalarsA,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} \\in \\mathbb{R}`, 650, 738, 34, 'formula', {
      a: scalarsA,
      glow: 8,
    });
    bilingualAnchor(g, 'Always Scalar', '永远为标量', 480, 818, scalarsA, {
      size: 22,
      enColor: P.lightCyan,
      zhColor: P.gloss,
    });
  }

  // -------------------------------------------------------------------------
  // RIGHT STAGE: Fixed (T, a, b) Family Wave & Golden eta Slider
  // -------------------------------------------------------------------------
  const rightA = Math.max(intro * 0.4, famA);
  bilingualAnchor(g, 'Fixed (T, a, b)', '锁定函数骨架 · 遍历家族', 1430, 102, rightA, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.gloss,
  });

  const famAx = createAxes2D({
    x0: 1045,
    x1: 1810,
    y0: 545,
    y1: 190,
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

  // 5 translucent family member ghost curves for eta = -1.6, -0.8, 0, +0.8, +1.6
  const ghostEtas = [-1.6, -0.8, 0.0, 0.8, 1.6];
  const ghostColors = [P.blue, P.lightCyan, P.cyan, P.green, P.purple];
  for (let i = 0; i < ghostEtas.length; i++) {
    const ga = rightA * 0.34;
    drawCurve2D(g, famAx, y => expFamilyDensity(y, ghostEtas[i]), {
      color: ghostColors[i],
      st: 2.0,
      a: ga,
      glow: 4,
      main: false,
    });
  }

  // Continuously gliding natural parameter eta (pure float sinusoidal glide, ZERO snap!)
  const etaVal = slideOn > 0.01 ? 1.55 * Math.sin((b.frame - 1308) / 78) * slideOn : 0.0;
  drawAreaUnderCurve2D(g, famAx, y => expFamilyDensity(y, etaVal), {
    fill: P.gold,
    fill2: P.bg,
    a: rightA * (0.65 + 0.35 * slideOn),
    fillAlpha: 0.2,
    main: false,
  });
  drawCurve2D(g, famAx, y => expFamilyDensity(y, etaVal), {
    color: P.gold,
    st: 4.0,
    a: rightA,
    glow: 14,
    main: true,
  });

  // Golden slider track at y = 635
  const slX0 = 1135;
  const slX1 = 1725;
  const slY = 635;
  const slU = (etaVal + 1.8) / 3.6;
  const knobX = mix(slX0, slX1, clamp(slU));
  g.line([slX0, slY, slX1, slY], P.axis, 3.0, rightA * 0.75, false, true);
  g.line([slX0, slY, knobX, slY], P.gold, 3.6, rightA * 0.92, false, false, false, 10);
  drawGlowDot(g, knobX, slY, 9.5, P.gold, {a: rightA, glow: 16, coreRatio: 0.45});
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, slX0 - 34, slY, 28, 'formula', {a: rightA});
  safeText(g, `${etaVal >= 0 ? '+' : ''}${etaVal.toFixed(2)}`, knobX, slY - 28, 22, 'number', {
    color: P.gold,
    a: rightA,
  });

  // 3-step proof workflow pipeline at bottom right (`recipe`)
  if (recipeA > 0.01) {
    const py = 742;
    const xs = [1125, 1430, 1735];
    const cols = [P.cyan, P.gold, P.green];
    const tags = ['Write p(y)', 'Algebra', 'Match (b, η, T, a)'];
    for (let i = 0; i < 3; i++) {
      const sa = ease((recipeA - i * 0.16) / 0.55);
      drawGlowDot(g, xs[i], py, 6.5, cols[i], {a: sa, glow: 12});
      safeText(g, tags[i], xs[i], py + 32, 21, 'anchor', {color: cols[i], a: sa});
      if (i < 2) {
        g.line([xs[i] + 22, py, xs[i + 1] - 22, py], P.gloss, 2.0, sa * 0.8, true, false, false, 6);
      }
    }
    bilingualAnchor(g, 'Pattern Matching', '逐项模式匹配', 1430, 822, recipeA * 0.92, {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }
}

// ===========================================================================
// s05 · l04_15_bernoulli_if_else_pmf
// Two gradRect Bernoulli PMF bars + compact formula + mathematical if-else
// ===========================================================================
function scene15BernoulliIfElse(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8, periodSec: 15});

  const intro = b.intro(0.45);
  const bernA = on(b, 'bern', 45);
  const phiA = on(b, 'phi', 42);
  const compactA = on(b, 'compact', 26);
  const compactW = on(b, 'compact', 52); // 906..958, complete well before stableFrame 1060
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
    x0: 170,
    x1: 790,
    y0: 740,
    y1: 215,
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
  const colW = 152;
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
  g.tex(`\\textcolor{${P.cyan}}{y} = 0`, ax.px(0), ax.y0 + 34, 28, 'formula', {a: plotA * bar0A});
  g.tex(`\\textcolor{${P.cyan}}{y} = 1`, ax.px(1), ax.y0 + 34, 28, 'formula', {a: plotA * bar1A});

  // Height value readouts above bars
  const valA = Math.max(plotA * 0.4, phiA);
  g.tex(`1 - \\phi = ${(1 - BERN_PHI).toFixed(2)}`, ax.px(0), ax.y0 - h0 - 40, 25, 'formula', {
    color: P.coral,
    a: valA * bar0A,
    glow: 8 * spot0,
  });
  g.tex(`\\phi = ${BERN_PHI.toFixed(2)}`, ax.px(1), ax.y0 - h1 - 40, 25, 'formula', {
    color: P.green,
    a: valA * bar1A,
    glow: 8 * spot1,
  });

  // Clean glowing horizontal golden highlight accent above the chosen bar (zero overlap with bar top!)
  if (spot1 > 0.05) {
    g.line([ax.px(1) - 56, ax.y0 - h1 - 16, ax.px(1) + 56, ax.y0 - h1 - 16], P.gold, 2.6, spot1 * 0.85, false, false, false, 10);
  }
  if (spot0 > 0.05) {
    g.line([ax.px(0) - 68, ax.y0 - h0 - 16, ax.px(0) + 68, ax.y0 - h0 - 16], P.gold, 2.6, spot0 * 0.85, false, false, false, 10);
  }

  bilingualAnchor(g, 'Binary Output', '二值输出 y ∈ {0, 1}', 480, 826, plotA, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });

  // RIGHT STAGE: Compact Bernoulli PMF + Mathematical if-else Switch
  bilingualAnchor(g, 'Bernoulli(φ)', '伯努利分布', 1355, 118, plotA, {
    size: 25,
    enColor: P.green,
    zhColor: P.gloss,
  });

  if (compactA > 0.01) {
    g.tex(
      `p(\\textcolor{${P.cyan}}{y};\\textcolor{${P.green}}{\\phi}) = \\textcolor{${P.green}}{\\phi}^{\\textcolor{${P.cyan}}{y}}\\,\\big(1 - \\textcolor{${P.green}}{\\phi}\\big)^{1 - \\textcolor{${P.cyan}}{y}}`,
      1355,
      258,
      50,
      'formula',
      {a: compactA, write: compactW, glow: 10 * ifelseA},
    );
    g.line([1030, 326, 1680, 326], P.gold, 1.8, compactA * 0.5, false, true, false, 8);
  }

  // Mathematical if-else branches
  if (ifelseA > 0.01) {
    bilingualAnchor(g, 'Compact if-else', '数学版条件分支', 1355, 392, ifelseA, {
      size: 24,
      enColor: P.gold,
      zhColor: P.gloss,
    });

    // Branching curves from center down to y=1 and y=0 evaluation rows
    const row1A = ifelseA * mix(0.62, 1.0, spot1) * mix(1.0, 0.52, spot0);
    const row0A = ifelseA * mix(0.62, 1.0, spot0) * mix(1.0, 0.52, spot1);

    // Row y = 1
    g.line([950, 488, 950, 578], P.green, 4.0, row1A, false, true, false, 12 * spot1);
    g.tex(
      `\\textcolor{${P.cyan}}{y = 1} \\;\\implies\\; \\phi^{1}(1-\\phi)^{0} = \\textcolor{${P.green}}{\\phi}`,
      988,
      534,
      38,
      'formula',
      {a: row1A, align: 'left', glow: 10 * spot1},
    );

    // Row y = 0
    g.line([950, 636, 950, 726], P.coral, 4.0, row0A, false, true, false, 12 * spot0);
    g.tex(
      `\\textcolor{${P.cyan}}{y = 0} \\;\\implies\\; \\phi^{0}(1-\\phi)^{1} = \\textcolor{${P.coral}}{1 - \\phi}`,
      988,
      682,
      38,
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
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6, periodSec: 16});

  const intro = b.intro(0.45);
  const expLogA = on(b, 'expLog', 26);
  const expLogW = on(b, 'expLog', 52); // 456..508
  const splitA = on(b, 'split', 26);
  const splitW = on(b, 'split', 52); // 852..904 (well before stableFrame 1020)
  const groupA = on(b, 'group', 26, 44);
  const groupW = on(b, 'group', 56, 44); // 1280..1336 (well before stableFrame 1520)

  // Left vertical algebraic flow spine (anchors apparatus geometry & rhythm)
  const spineX = 215;
  const ys = [168, 336, 512, 704];
  const stepColors = [P.cyan, P.gold, P.lightCyan, P.purple];
  const stepAlphas = [intro, expLogA, splitA, groupA];
  const stepTags = ['PMF', 'exp(log)', 'Split Log', 'Group y'];

  g.line([spineX, ys[0], spineX, mix(ys[0], ys[3], Math.max(0.2, groupA, splitA * 0.72, expLogA * 0.4))], P.axis, 2.2, intro * 0.65, false, true);

  for (let i = 0; i < 4; i++) {
    const sa = stepAlphas[i];
    if (sa <= 0.01) continue;
    drawGlowDot(g, spineX, ys[i], 7.0, stepColors[i], {a: sa, glow: 12});
    safeText(g, stepTags[i], spineX - 24, ys[i], 21, 'anchor', {
      color: stepColors[i],
      a: sa * 0.92,
      align: 'right',
    });
  }

  // Unified single-call aligned LaTeX ladder at x = 325
  const eqX = 325;

  // Row 1: Starting Bernoulli PMF (always write:1)
  g.tex(
    `p(y;\\phi) = \\textcolor{${P.green}}{\\phi}^{\\textcolor{${P.cyan}}{y}}\\,\\big(1 - \\textcolor{${P.green}}{\\phi}\\big)^{1 - \\textcolor{${P.cyan}}{y}}`,
    eqX,
    ys[0],
    44,
    'formula',
    {a: intro, align: 'left', write: 1},
  );

  // Row 2: Wrap with exp(log(·))
  if (expLogA > 0.01) {
    g.tex(
      `\\phantom{p(y;\\phi)} = \\textcolor{${P.gold}}{\\exp}\\!\\Big(\\textcolor{${P.gold}}{\\log}\\big(\\phi^{y}(1-\\phi)^{1-y}\\big)\\Big)`,
      eqX,
      ys[1],
      44,
      'formula',
      {a: expLogA, align: 'left', write: expLogW, glow: 8 * (1 - splitA * 0.6)},
    );
    // Right-side glowing gold identity annotation & arc (clean clearance from label!)
    g.bezier([1290, ys[0] + 10], [1365, ys[0] + 55], [1365, ys[1] - 55], [1290, ys[1] - 10], P.gold, {
      st: 2.2,
      a: expLogA * 0.78,
      t: expLogW,
      arrow: true,
      glow: 10,
      main: true,
    });
    bilingualAnchor(g, 'exp(log u) = u', '指数对数恒等', 1425, (ys[0] + ys[1]) * 0.5, expLogA * 0.9, {
      size: 21,
      enColor: P.gold,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // Row 3: Product of powers -> sum of logs
  if (splitA > 0.01) {
    g.tex(
      `\\phantom{p(y;\\phi)} = \\exp\\!\\Big(\\textcolor{${P.cyan}}{y}\\log\\phi + (1 - \\textcolor{${P.cyan}}{y})\\log(1 - \\phi)\\Big)`,
      eqX,
      ys[2],
      44,
      'formula',
      {a: splitA, align: 'left', write: splitW, glow: 8 * (1 - groupA * 0.6)},
    );
    // Flowing visual tracking arc from Row 2 exponents down into Row 3 coefficients
    g.bezier([1290, ys[1] + 10], [1365, ys[1] + 62], [1365, ys[2] - 62], [1290, ys[2] - 10], P.lightCyan, {
      st: 2.2,
      a: splitA * 0.78,
      t: splitW,
      arrow: true,
      glow: 10,
      main: true,
    });
    bilingualAnchor(g, 'Product to Sum', '拆幂为对数和', 1425, (ys[1] + ys[2]) * 0.5, splitA * 0.9, {
      size: 21,
      enColor: P.lightCyan,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // Row 4: Group y terms into natural-parameter form
  if (groupA > 0.01) {
    g.tex(
      `\\phantom{p(y;\\phi)} = \\exp\\!\\left(\\textcolor{${P.gold}}{\\log\\frac{\\phi}{1 - \\phi}}\\,\\textcolor{${P.cyan}}{y} + \\textcolor{${P.purple}}{\\log(1 - \\phi)}\\right)`,
      eqX,
      ys[3],
      48,
      'formula',
      {a: groupA, align: 'left', write: groupW, glow: 12},
    );
    // Delicate tracking arcs pulling y log(phi) and -y log(1-phi) together
    g.bezier([760, ys[2] + 32], [760, ys[2] + 95], [820, ys[3] - 90], [835, ys[3] - 46], P.cyan, {
      st: 2.0,
      a: groupA * 0.75,
      t: groupW,
      arrow: true,
      glow: 8,
    });
    g.bezier([1100, ys[2] + 32], [1075, ys[2] + 98], [910, ys[3] - 90], [860, ys[3] - 46], P.gold, {
      st: 2.0,
      a: groupA * 0.75,
      t: groupW,
      arrow: true,
      glow: 8,
    });
    // Sleek snug top & bottom luminous accent hairlines framing Row 4 (zero boxy excess!)
    g.line([512, ys[3] - 72, 1175, ys[3] - 72], P.gold, 2.0, groupA * 0.62, false, true, false, 10);
    g.line([512, ys[3] + 74, 1175, ys[3] + 74], P.gold, 2.0, groupA * 0.62, false, true, false, 10);

    bilingualAnchor(g, 'Group y Terms', '合并同类项', 1425, ys[3], groupA * 0.95, {
      size: 22,
      enColor: P.purple,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // Subtle bottom anchor
  bilingualAnchor(g, 'Algebraic Massage', '化为指数族标准形态', 960, 842, intro * 0.9, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s07 · l04_17_bernoulli_pattern_match (SHOWCASE #2: 4 Optical Silk Filaments)
// Parallel Bernoulli & Master equations linked by 4 glowing bezier filaments
// ===========================================================================
function scene17BernoulliPatternMatch(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6, periodSec: 16});

  const intro = b.intro(0.45);
  const alignA = on(b, 'align', 42);
  const bA = on(b, 'matchB', 42);
  const tA = on(b, 'matchT', 42);
  const etaA = on(b, 'matchEta', 44);
  const aA = on(b, 'matchA', 44);

  const topY = 158;
  const midY = 408;
  const topSize = 46;
  const midSize = 48;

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
  const yFil0 = topY + 62;
  const yFil1 = midY - 46;
  const yMid = (yFil0 + yFil1) * 0.5;
  for (const p of pairs) {
    const fa = Math.max(alignA * 0.14, p.a);
    // Subtle translucent ribbon sheet
    g.zoomRibbon([p.x0 - 12, p.x0 + 12, yFil0], [p.x1 - 12, p.x1 + 12, yFil1], p.color, {
      line: p.color,
      st: 0,
      a: p.a * 0.85,
      fillAlpha: 0.14,
      t: Math.max(0.05, p.a),
      main: false,
    });
    // Crisp glowing bezier silk filament
    g.bezier([p.x0, yFil0], [p.x0, yMid], [p.x1, yMid], [p.x1, yFil1], p.color, {
      st: mix(1.6, 3.4, p.a),
      a: fa * 0.94,
      t: Math.max(0.25, p.a),
      glow: 14 * p.a,
      main: true,
    });
    // Subtle underline on top token & overline on middle token
    if (p.a > 0.02) {
      g.line([p.x0 - p.hw0, yFil0 - 6, p.x0 + p.hw0, yFil0 - 6], p.color, 2.4, p.a * 0.85, false, false, false, 8);
      g.line([p.x1 - p.hw1, yFil1 + 6, p.x1 + p.hw1, yFil1 + 6], p.color, 2.4, p.a * 0.85, false, false, false, 8);
      drawGlowDot(g, p.x0, yFil0, 5.5, p.color, {a: p.a, glow: 12});
      drawGlowDot(g, p.x1, yFil1, 5.5, p.color, {a: p.a, glow: 12});
    }
  }

  // Bottom 4 Borderless Readout Columns (left-to-right visual order: b(y), eta, T(y), a(eta) -> ZERO crossed filaments!)
  const colAlphas = [bA, etaA, tA, aA];
  const colFromX = [pairs[0].x1, pairs[2].x1, pairs[1].x1, pairs[3].x1];
  const colY = 588;
  for (let i = 0; i < BERN_MATCH_COLS.length; i++) {
    const col = BERN_MATCH_COLS[i];
    const ca = colAlphas[i];
    const restA = Math.max(alignA * 0.16, ca);

    // Delicate drop filament from middle equation down to readout column
    g.bezier([colFromX[i], midY + 46], [colFromX[i], midY + 115], [col.x, colY - 90], [col.x, colY - 30], col.color, {
      st: 1.8,
      a: restA * 0.65,
      t: Math.max(0.2, ca),
      dashed: ca < 0.15,
      glow: 8 * ca,
      main: true,
    });

    // Glowing horizontal top accent bar (NO box!)
    g.line([col.x - 165, colY - 20, col.x + 165, colY - 20], col.color, mix(1.5, 3.0, ca), restA * 0.88, false, true, false, 12 * ca);

    // Result LaTeX equation
    g.tex(col.latex, col.x, colY + 52, i === 1 || i === 3 ? 34 : 38, 'formula', {
      a: restA,
      glow: 10 * ca,
    });

    // Bilingual subtitle cleanly below
    bilingualAnchor(g, col.en, col.zh, col.x, colY + 132, restA * 0.94, {
      size: 21,
      enColor: col.color,
      zhColor: P.gloss,
      gap: 10,
    });
  }

  bilingualAnchor(g, 'Exact Pattern Match', '伯努利与指数族精确配对', 960, 830, intro * 0.9, {
    size: 23,
    enColor: P.gold,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s08 · l04_18_sigmoid_emerges_from_bernoulli (SHOWCASE #3: Sigmoid Reveal!)
// Inverting eta = log(phi/(1-phi)) -> phi = 1/(1+e^-eta) + Radiant Sigmoid
// ===========================================================================
function scene18SigmoidEmerges(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.8, periodSec: 15});

  const intro = b.intro(0.45);
  const startA = on(b, 'start', 36);
  const expA = on(b, 'expStep', 24);
  const expW = on(b, 'expStep', 48); // 696..744 (well before stableFrame 880)
  const solveA = on(b, 'solve', 26);
  const solveW = on(b, 'solve', 54); // 996..1050 (well before stableFrame 1600)
  const curveT = on(b, 'curve', 150); // 1182..1332 smooth glowing sweep across (-6, 6)
  const sigA = on(b, 'sigmoid', 48);
  const fpA = on(b, 'fingerprint', 48);

  // LEFT COLUMN: 3-step algebraic inversion
  const lx = 418;
  bilingualAnchor(g, 'Invert η → φ', '反解自然参数', lx, 108, intro, {
    size: 24,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // Step 1: eta = log(phi / (1 - phi))
  g.tex(
    `\\textcolor{${P.gold}}{\\eta} = \\log\\frac{\\textcolor{${P.green}}{\\phi}}{1 - \\textcolor{${P.green}}{\\phi}}`,
    lx,
    218,
    46,
    'formula',
    {a: Math.max(intro * 0.7, startA), write: 1, glow: 6 * startA},
  );

  // Arrow 1 -> 2
  if (expA > 0.01) {
    g.line([lx, 294, lx, 344], P.gold, 2.4, expA * 0.82, true, true, false, 8);
    g.tex(
      `e^{\\textcolor{${P.gold}}{\\eta}} = \\frac{\\textcolor{${P.green}}{\\phi}}{1 - \\textcolor{${P.green}}{\\phi}}`,
      lx,
      414,
      46,
      'formula',
      {a: expA, write: expW, glow: 6},
    );
  }

  // Arrow 2 -> 3 & Hero Sigmoid Formula
  if (solveA > 0.01) {
    g.line([lx, 492, lx, 542], P.green, 2.6, solveA * 0.88, true, true, false, 10);
    g.tex(
      `\\textcolor{${P.green}}{\\phi} = \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\eta}}}`,
      lx,
      628,
      54,
      'formula',
      {a: solveA, write: solveW, glow: 14 * Math.max(0.3, sigA)},
    );
    // Clean minimal top/bottom luminous framing rules around the emerged Sigmoid equation
    const frameW = 240 * ease(solveA);
    g.line([lx - frameW, 558, lx + frameW, 558], P.green, 2.0, solveA * 0.6, false, true, false, 10);
    g.line([lx - frameW, 704, lx + frameW, 704], P.green, 2.0, solveA * 0.6, false, true, false, 10);
  }

  // Flowing golden bridge from solved equation cleanly pointing toward the Sigmoid plot (zero overlap with 0.5 tick!)
  if (curveT > 0.01) {
    g.bezier([668, 628], [750, 628], [770, 465], [834, 465], P.gold, {
      st: 2.6,
      a: ease(curveT * 2.2) * 0.85,
      t: clamp(curveT * 2.5),
      arrow: true,
      glow: 12,
      main: true,
    });
  }

  if (fpA > 0.01) {
    bilingualAnchor(g, 'No Accident', '绝非巧合 · 天生指纹', lx, 822, fpA, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }

  // RIGHT STAGE: Radiant Sigmoid Curve Plot
  const ax = createAxes2D({
    x0: 915,
    x1: 1795,
    y0: 720,
    y1: 178,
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
  g.line([ax.x0, ax.py(1.0), ax.x1, ax.py(1.0)], P.green, 1.8, plotA * 0.45, false, false, true);
  g.line([ax.px(0), ax.y0, ax.px(0), ax.y1], P.axis, 1.5, plotA * 0.5, false, false, true);

  // Subtle ghost reference curve before curveT draws the radiant Sigmoid
  const drawProg = Math.max(0.0, curveT);
  if (drawProg > 0.005) {
    drawAreaUnderCurve2D(g, ax, sigmoid, {
      fill: P.green,
      fill2: P.bg,
      a: plotA,
      fillAlpha: 0.16,
      t: drawProg,
    });
    // Outer luminous emerald glow stroke
    drawCurve2D(g, ax, sigmoid, {
      color: P.green,
      st: 5.2,
      a: plotA,
      t: drawProg,
      glow: 20,
      main: true,
    });
    // Crisp crystalline white core
    drawCurve2D(g, ax, sigmoid, {
      color: P.white,
      st: 1.7,
      a: plotA * 0.82,
      t: drawProg,
      glow: 0,
      main: false,
    });
  } else {
    // Gentle anticipatory preview silhouette so the plot feels alive at stableFrame 880
    drawCurve2D(g, ax, sigmoid, {
      color: P.green,
      st: 2.0,
      a: plotA * 0.24,
      dashed: true,
      glow: 4,
      main: true,
    });
  }

  // Sliding golden inflection jewel gliding along Sigmoid and settling smoothly at (0, 0.5)
  if (curveT > 0.35) {
    const glideT = ease((b.frame - 1250) / 140);
    // Sweeps gently from eta = -3.4 across +1.8 and settles at 0.0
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

    // Crisp (0, 0.5) inflection callout once settled
    if (sigA > 0.05) {
      const px0 = ax.px(0);
      const py05 = ax.py(0.5);
      g.tex(`(0,\\;0.5)`, px0 + 96, py05 + 36, 26, 'formula', {
        color: P.gold,
        a: sigA,
        glow: 10,
      });
      g.tex(`g(\\eta) = \\frac{1}{1+e^{-\\eta}}`, ax.px(-3.3), ax.py(0.84), 30, 'formula', {
        color: P.green,
        a: sigA * 0.95,
        glow: 10,
      });
    }
  }

  bilingualAnchor(g, 'Sigmoid Emerges', '逻辑回归 Sigmoid 自然涌现', 1355, 822, plotA, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s09 · l04_19_bernoulli_log_partition (SHOWCASE #4: 3D Convex Softplus!)
// Eliminate phi -> a(eta) = log(1 + e^eta) + cinema3d 3D Convex Softplus Sheet
// ===========================================================================
function scene19BernoulliLogPartition(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6, periodSec: 16});

  const intro = b.intro(0.45);
  const ruleA = on(b, 'rule', 36);
  const subA = on(b, 'subPhi', 24);
  const subW = on(b, 'subPhi', 48); // 630..678 (well before stableFrame 976)
  const simpA = on(b, 'simplify', 24);
  const simpW = on(b, 'simplify', 48); // 1098..1146 (well before stableFrame 1780)
  const softA = on(b, 'softplus', 26);
  const softW = on(b, 'softplus', 54); // 1524..1578 (well before stableFrame 1780)
  const verA = on(b, 'verified', 45);

  // LEFT STAGE: 4-step algebraic elimination of phi
  const spineX = 96;
  const eqX = 132;
  const ys = [196, 356, 518, 678];

  bilingualAnchor(g, 'Pure Function of η', '消去规范参数 φ', 445, 98, intro, {
    size: 24,
    enColor: P.purple,
    zhColor: P.gloss,
  });

  // Left vertical glowing derivation guide
  g.line([spineX, ys[0], spineX, mix(ys[0], ys[3], Math.max(0.2, softA, simpA * 0.7, subA * 0.4))], P.purple, 2.2, intro * 0.62, false, true, false, 8);
  drawGlowDot(g, spineX, ys[0], 6, P.coral, {a: Math.max(intro * 0.65, ruleA), glow: 10});

  // Row 1: a(eta) = -log(1 - phi)
  g.tex(
    `\\textcolor{${P.purple}}{a(\\eta)} = -\\log\\big(1 - \\textcolor{${P.coral}}{\\phi}\\big)`,
    eqX,
    ys[0],
    40,
    'formula',
    {a: Math.max(intro * 0.7, ruleA), align: 'left', write: 1},
  );
  // Subtle coral note indicating phi must be replaced (fades cleanly to 0 once phi is eliminated!)
  const phiNoteA = ruleA * (1 - softA);
  if (phiNoteA > 0.01) {
    texWithGloss(g, '须消去', `\\textcolor{${P.coral}}{\\phi}`, 665, ys[0], 21, {
      texSize: 26,
      align: 'left',
      glossColor: P.coral,
      texColor: P.coral,
      a: phiNoteA,
      gap: 8,
    });
  }

  // Row 2: Substitute phi = 1 / (1 + e^-eta)
  if (subA > 0.01) {
    drawGlowDot(g, spineX, ys[1], 6, P.gold, {a: subA, glow: 10});
    g.tex(
      `\\phantom{a(\\eta)} = -\\log\\!\\left(1 - \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\eta}}}\\right)`,
      eqX,
      ys[1],
      39,
      'formula',
      {a: subA, align: 'left', write: subW},
    );
  }

  // Row 3: Simplify 1 - phi = 1 / (1 + e^eta)
  if (simpA > 0.01) {
    drawGlowDot(g, spineX, ys[2], 6, P.cyan, {a: simpA, glow: 10});
    g.tex(
      `\\phantom{a(\\eta)} = -\\log\\!\\left(\\frac{1}{1 + e^{\\textcolor{${P.gold}}{\\eta}}}\\right)`,
      eqX,
      ys[2],
      39,
      'formula',
      {a: simpA, align: 'left', write: simpW},
    );
  }

  // Row 4: Clean final Softplus a(eta) = log(1 + e^eta)
  if (softA > 0.01) {
    drawGlowDot(g, spineX, ys[3], 7.5, P.purple, {a: softA, glow: 16});
    g.tex(
      `\\textcolor{${P.purple}}{a(\\eta)} = \\log\\!\\left(1 + e^{\\textcolor{${P.gold}}{\\eta}}\\right)`,
      eqX,
      ys[3],
      48,
      'formula',
      {a: softA, align: 'left', write: softW, glow: 14},
    );
    g.line([eqX, ys[3] + 46, eqX + 440, ys[3] + 46], P.purple, 2.4, softA * 0.78, false, true, false, 12);
  }

  // Bottom-left Bernoulli verification badge
  if (verA > 0.01) {
    // Crisp vector green checkmark
    g.path(
      [
        [152, 816],
        [164, 828],
        [186, 804],
      ],
      P.green,
      3.4,
      verA,
      false,
      false,
      10,
    );
    bilingualAnchor(g, 'Bernoulli Verified', '伯努利分布完证', 210, 818, verA, {
      size: 23,
      enColor: P.green,
      zhColor: P.gloss,
      align: 'left',
    });
  }

  // RIGHT STAGE: cinema3d.ts 3D Convex Softplus Surface Stage!
  const yaw = -0.66 + 0.16 * Math.sin(b.frame / 260);
  const cam = makeCam3D({
    yaw,
    pitch: 0.34,
    dist: 9.0,
    cx: 1365,
    cy: 478,
    scale: 880,
    target: [0, 0, 1.35],
  });

  const stage3dA = Math.max(intro * 0.55, subA * 0.85, softA);
  // Surface rises gracefully from 0.35 -> 1.00 as we complete the derivation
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
    borderAlpha: 0.55 * stage3dA,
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
    a: 0.75 * stage3dA,
    st: 1.9,
    main: true,
  });

  // Painter-sorted 3D Convex Softplus Bowl Surface: z(eta, v) = surfRise * (log(1 + e^eta) + 0.18 * v^2)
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
      a: 0.54 * stage3dA,
      shadeStrength: 0.52,
      yMaxScreen: 865,
      main: true,
    },
  );

  // Dashed asymptotic reference lines on the center slice v = 0
  const leftAsym: Vec3[] = [
    [-3.5, 0, 0],
    [0, 0, 0],
  ];
  const rightAsym: Vec3[] = [
    [0, 0, 0],
    [3.5, 0, 3.5 * surfRise],
  ];
  drawCurve3D(g, cam, leftAsym, P.gloss, {st: 2.0, a: stage3dA * 0.65, dashed: true});
  drawCurve3D(g, cam, rightAsym, P.gold, {st: 2.2, a: stage3dA * 0.72, dashed: true, glow: 6});

  // Radiant exact Softplus curve on center slice v = 0
  const curvePts: Vec3[] = [];
  for (let i = 0; i <= 60; i++) {
    const eta = mix(-3.5, 3.5, i / 60);
    curvePts.push([eta, 0, surfRise * softplus(eta)]);
  }
  drawCurve3D(g, cam, curvePts, P.purple, {st: 5.0, a: stage3dA, glow: 18, main: true});
  drawCurve3D(g, cam, curvePts, P.white, {st: 1.6, a: stage3dA * 0.85, glow: 0, main: false});

  // Axis end labels projected cleanly in 3D
  const pEtaEnd = cam.project([3.85, -1.4, 0]);
  const pZTop = cam.project([-3.6, -1.4, 4.3]);
  g.tex(`\\textcolor{${P.gold}}{\\eta}`, pEtaEnd.x, pEtaEnd.y + 8, 26, 'formula', {a: stage3dA});
  g.tex(`\\textcolor{${P.purple}}{a(\\eta)}`, pZTop.x, Math.max(76, pZTop.y - 12), 26, 'formula', {a: stage3dA});

  // Golden jewel at (0, 0, log 2 ≈ 0.693) with clean leader callout
  const jewel = cam.project([0, 0, surfRise * Math.LN2]);
  const jBase = cam.project([0, 0, 0]);
  if (jewel.visible && jBase.visible) {
    g.line([jBase.x, jBase.y, jewel.x, jewel.y], P.gold, 2.0, stage3dA * 0.78, false, false, true, 6);
    drawGlowDot(g, jewel.x, jewel.y, 7.5, P.gold, {a: stage3dA, glow: 16, coreRatio: 0.48});

    const calloutA = Math.max(stage3dA * 0.5, softA);
    const lblX = jewel.x - 185;
    const lblY = jewel.y - 98;
    g.bezier([jewel.x - 8, jewel.y - 8], [jewel.x - 56, lblY + 12], [lblX + 95, lblY], [lblX + 75, lblY], P.gold, {
      st: 1.8,
      a: calloutA * 0.78,
      glow: 6,
    });
    g.tex(`a(0) = \\log 2 \\approx 0.693`, lblX - 24, lblY - 26, 25, 'formula', {
      color: P.gold,
      a: calloutA,
      glow: 8,
    });
  }

  // Asymptote label slope 1 in clean pure black space beside the golden asymptote
  const asymTip = cam.project([2.7, 0, 2.7 * surfRise]);
  if (asymTip.visible) {
    g.tex(`\\text{slope } 1`, asymTip.x + 112, asymTip.y + 62, 22, 'formula', {
      color: P.gold,
      a: stage3dA * 0.9,
    });
  }

  bilingualAnchor(g, 'Convex Softplus', '严格上凸对数配分曲面', 1365, 818, stage3dA, {
    size: 23,
    enColor: P.purple,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// s10 · l04_20_canonical_vs_natural_bridge
// Three-station luminous translation ribbon bridging Bernoulli -> Gaussian
// ===========================================================================
function scene20CanonicalToNaturalBridge(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.6, periodSec: 16});

  const intro = b.intro(0.45);
  const pipeA = on(b, 'pipeline', 48);
  const canonA = on(b, 'canon', 36);
  const focusA = on(b, 'focus', 42);
  const twoWayA = on(b, 'twoWay', 42);
  const pureAA = on(b, 'pureA', 42);
  const gaussT = on(b, 'gaussian', 72);
  const [bernOut, gaussIn] = phaseSwap(gaussT);
  const [cBern, cGauss] = crossfade(gaussT);

  // Understated top title anchor
  bilingualAnchor(g, 'Translation Pipeline', '指数族标准翻译流水线', 960, 96, intro * 0.94, {
    size: 25,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // -------------------------------------------------------------------------
  // LUMINOUS HORIZONTAL FLOW RIBBONS (Left -> Center -> Right)
  // -------------------------------------------------------------------------
  const ribA = Math.max(intro * 0.45, pipeA);
  // Left -> Center ribbon (crossfades green -> cyan when switching Bernoulli -> Gaussian!)
  if (cBern > 0.005) {
    drawHorizontalRibbon(g, 485, 420, 520, 775, 442, 498, P.green, {
      fill2: P.gold,
      line: P.green,
      st: 2.2,
      a: ribA * cBern * 0.9,
      fillAlpha: 0.18,
      t: Math.max(0.2, pipeA),
      glow: 10,
      main: true,
    });
  }
  if (cGauss > 0.005) {
    drawHorizontalRibbon(g, 485, 420, 520, 775, 442, 498, P.cyan, {
      fill2: P.gold,
      line: P.cyan,
      st: 2.2,
      a: ribA * cGauss * 0.9,
      fillAlpha: 0.2,
      t: Math.max(0.2, pipeA),
      glow: 12,
      main: true,
    });
  }

  // Center -> Right Upper Ribbon (Gold: Natural Parameter & Two-Way Link)
  drawHorizontalRibbon(g, 1145, 434, 466, 1385, 345, 415, P.gold, {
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
  drawHorizontalRibbon(g, 1145, 474, 506, 1385, 535, 605, P.purple, {
    fill2: P.blue,
    line: P.purple,
    st: 2.2,
    a: Math.max(ribA * 0.55, pureAA) * 0.92,
    fillAlpha: 0.18,
    t: Math.max(0.2, pureAA),
    glow: 10,
    main: true,
  });

  // Animated traveling light pulses along the flow rails (pure continuous float phase!)
  const pulseU = (b.frame / 110) % 1;
  const pxLeft = mix(495, 765, pulseU);
  drawGlowDot(g, pxLeft, 470, 5.5, P.gold, {a: ribA * Math.sin(pulseU * Math.PI) * 0.9, glow: 14});
  const pxRight = mix(1155, 1375, (pulseU + 0.5) % 1);
  const pRPhase = (pulseU + 0.5) % 1;
  drawGlowDot(g, pxRight, mix(450, 380, pRPhase), 5.0, P.gold, {
    a: Math.max(ribA * 0.4, twoWayA) * Math.sin(pRPhase * Math.PI) * 0.85,
    glow: 12,
  });
  drawGlowDot(g, pxRight, mix(490, 570, pRPhase), 5.0, P.purple, {
    a: Math.max(ribA * 0.4, pureAA) * Math.sin(pRPhase * Math.PI) * 0.85,
    glow: 12,
  });

  // -------------------------------------------------------------------------
  // STATION 1 (LEFT, x = 285): Canonical Parameter (Bernoulli phi -> Gaussian mu)
  // -------------------------------------------------------------------------
  const s1X = 285;
  const s1A = Math.max(intro * 0.7, canonA);
  // Subtle accent rail above & below Station 1
  if (cBern > 0.005) {
    g.line([110, 278, 460, 278], P.green, 2.4, s1A * cBern * 0.85, false, true, false, 10);
    g.line([110, 668, 460, 668], P.green, 1.6, s1A * cBern * 0.55, false, false);
  }
  if (cGauss > 0.005) {
    g.line([110, 278, 460, 278], P.cyan, 2.4, s1A * cGauss * 0.85, false, true, false, 10);
    g.line([110, 668, 460, 668], P.cyan, 1.6, s1A * cGauss * 0.55, false, false);
  }
  bilingualAnchor(g, 'Canonical', '常规参数', s1X, 240, s1A, {
    size: 22,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });

  // Outgoing: Bernoulli mini-bars + phi
  if (bernOut > 0.005) {
    const ba = s1A * bernOut;
    g.tex(`p(y;\\textcolor{${P.green}}{\\phi})`, s1X, 336, 40, 'formula', {a: ba, glow: 8});
    // Mini 2-bar PMF
    const baseY = 548;
    g.line([170, baseY, 400, baseY], P.gloss, 2.0, ba * 0.8, false, false);
    g.gradRect([206, baseY - 58, 56, 58], P.coral, P.orange, {dir: 'y', line: P.coral, st: 1.5, a: ba * 0.9, glow: 6, main: false});
    g.gradRect([308, baseY - 126, 56, 126], P.green, P.cyan, {dir: 'y', line: P.green, st: 1.5, a: ba * 0.92, glow: 8, main: false});
    g.tex(`\\textcolor{${P.green}}{\\phi} \\in (0, 1)`, s1X, 610, 30, 'formula', {a: ba});
    bilingualAnchor(g, 'Bernoulli', '伯努利分布', s1X, 706, ba, {
      size: 22,
      enColor: P.green,
      zhColor: P.gloss,
    });
  }

  // Incoming: Gaussian mini-bell + mu
  if (gaussIn > 0.005) {
    const ga = s1A * gaussIn;
    g.tex(`p(y;\\textcolor{${P.cyan}}{\\mu})`, s1X, 336, 40, 'formula', {a: ga, glow: 10});
    const miniAx = createAxes2D({
      x0: 165,
      x1: 405,
      y0: 548,
      y1: 408,
      xRange: [-3, 3],
      yRange: [0, 0.45],
    });
    g.line([miniAx.x0, miniAx.y0, miniAx.x1, miniAx.y0], P.gloss, 2.0, ga * 0.8, false, false);
    drawAreaUnderCurve2D(g, miniAx, y => gaussianPdf(y, 0, 0.95), {
      fill: P.cyan,
      fill2: P.bg,
      a: ga,
      fillAlpha: 0.24,
    });
    drawCurve2D(g, miniAx, y => gaussianPdf(y, 0, 0.95), {
      color: P.cyan,
      st: 3.6,
      a: ga,
      glow: 14,
      main: false,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\mu} \\in \\mathbb{R}`, s1X, 610, 30, 'formula', {a: ga});
    bilingualAnchor(g, 'Gaussian', '高斯分布', s1X, 706, ga, {
      size: 22,
      enColor: P.cyan,
      zhColor: P.gloss,
    });
  }

  // -------------------------------------------------------------------------
  // STATION 2 (CENTER, x = 960): 3D Optical Prism & Master Exponential Form
  // -------------------------------------------------------------------------
  const cam = makeCam3D({
    yaw: -0.52 + 0.22 * Math.sin(b.frame / 210),
    pitch: 0.35,
    dist: 6.8,
    cx: 960,
    cy: 438,
    scale: 820,
    target: [0, 0, 0.05],
  });
  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -0.88,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.22 * ribA,
    borderAlpha: 0.48 * ribA,
    st: 1.0,
    main: true,
  });
  drawOpticalCrystal3D(g, cam, {
    radius: 0.72,
    height: 1.38,
    zCenter: 0.08,
    spin: b.frame * 0.005,
    a: Math.max(intro * 0.7, focusA),
    glow: 12,
    main: true,
  });

  // Compact master form floating cleanly above the 3D crystal
  g.tex(MASTER_SHORT_EQ.latex, 960, 244, 36, 'formula', {
    a: Math.max(intro * 0.65, focusA),
    glow: 8 * focusA,
  });
  bilingualAnchor(g, 'Algebra & Match', '代数变形与模式匹配', 960, 706, Math.max(intro * 0.65, focusA), {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // -------------------------------------------------------------------------
  // STATION 3 (RIGHT, x = 1615): Two-Way Link & Pure a(eta)
  // -------------------------------------------------------------------------
  const s3X = 1615;
  const twA = Math.max(ribA * 0.55, twoWayA);
  const paA = Math.max(ribA * 0.55, pureAA);

  // Upper lane: Two-Way Bidirectional Link
  g.line([1410, 278, 1820, 278], P.gold, 2.4, twA * 0.85, false, true, false, 10);
  bilingualAnchor(g, 'Two-Way Link', '双向映射', s3X, 240, twA, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  if (bernOut > 0.005) {
    const ba = twA * bernOut;
    g.tex(`\\textcolor{${P.green}}{\\phi} \\;\\longleftrightarrow\\; \\textcolor{${P.gold}}{\\eta}`, s3X, 344, 38, 'formula', {
      a: ba,
      glow: 8,
    });
    g.tex(`\\phi = \\frac{1}{1 + e^{-\\eta}}`, s3X, 422, 32, 'formula', {
      color: P.green,
      a: ba * 0.92,
    });
  }
  if (gaussIn > 0.005) {
    const ga = twA * gaussIn;
    g.tex(`\\textcolor{${P.cyan}}{\\mu} \\;\\longleftrightarrow\\; \\textcolor{${P.gold}}{\\eta}`, s3X, 344, 38, 'formula', {
      a: ga,
      glow: 10,
    });
    g.tex(`\\mathcal{N}(\\mu,\\,1) \\;\\longrightarrow\\; \\text{Exp Family}`, s3X, 422, 26, 'formula', {
      color: P.cyan,
      a: ga * 0.92,
    });
  }

  // Lower lane: Pure a(eta)
  g.line([1410, 502, 1820, 502], P.purple, 2.4, paA * 0.85, false, true, false, 10);
  g.line([1410, 668, 1820, 668], P.purple, 1.6, paA * 0.55, false, false);

  if (bernOut > 0.005) {
    const ba = paA * bernOut;
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} = \\log(1 + e^{\\textcolor{${P.gold}}{\\eta}})`, s3X, 578, 34, 'formula', {
      a: ba,
      glow: 10,
    });
  }
  if (gaussIn > 0.005) {
    const ga = paA * gaussIn;
    g.tex(`\\textcolor{${P.purple}}{a(\\eta)} \\;\\text{purely in}\\; \\textcolor{${P.gold}}{\\eta}`, s3X, 578, 32, 'formula', {
      a: ga,
      glow: 10,
    });
  }
  bilingualAnchor(g, 'Pure Log-Partition', '纯 η 对数配分函数', s3X, 706, paA, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });

  // Bottom bridge anchor smoothly crossfading into Gaussian verification
  if (bernOut > 0.005) {
    bilingualAnchor(g, 'Universal Recipe', '放之四海而皆准的推导心法', 960, 826, intro * bernOut, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
    });
  }
  if (gaussIn > 0.005) {
    bilingualAnchor(g, 'Verify Gaussian', '同一套流水线 · 检验高斯分布', 960, 826, gaussIn, {
      size: 24,
      enColor: P.cyan,
      zhColor: P.white,
    });
  }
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
