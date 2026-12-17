// CS229-L12 Act 1 Scenes s06..s10 (True 3B1B v4 Gold Standard · 100% Pure English · Zero CJK).
// Includes Archival 300gsm Cotton-Paper Plate #1 in s07.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  onAt,
  phaseSwap,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  drawEllipsoid3D,
  gauss1D,
  makeBimodalCloud,
  makeEllipsoidFn,
} from './helpers';

// ---------------------------------------------------------------------------
// Precomputed deterministic point cloud for s10 (exact sample Cov(x_0) = I)
// ---------------------------------------------------------------------------
const S10_CLOUD = makeBimodalCloud(64, 22910);

// ---------------------------------------------------------------------------
// s06: Two Notation Conventions — Variance beta_t & Density vs Law_q
// ---------------------------------------------------------------------------
export function paintS06(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  // Top headline equation: clean phaseSwap from conditional density to Law_q (done before stableFrame 2031)
  const swapT = onAt(b, 1825, 95);
  const [outA, inA] = phaseSwap(swapT);

  if (outA > 0) {
    g.tex(`q(x_t \\mid x_{t-1}) = \\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{x_t;}\\; \\sqrt{1 - \\beta_t}\\,x_{t-1},\\; \\textcolor{${P.gold}}{\\beta_t I}\\right)`, 960, 128, 40, 'formula', {
      color: P.white,
      a: intro * outA * onAt(b, 290, 36),
      write: onAt(b, 305, 62),
      glow: 6,
    });
  }
  if (inA > 0) {
    g.tex(`\\mathrm{Law}_q(x_t \\mid x_{t-1}) = \\mathcal{N}\\!\\left(\\sqrt{1 - \\beta_t}\\,x_{t-1},\\; \\textcolor{${P.gold}}{\\beta_t I}\\right)`, 960, 128, 40, 'formula', {
      color: P.white,
      a: intro * inA,
      write: 1,
      glow: 6,
    });
  }

  // Thin vertical hairline divider between Convention 1 (left) and Convention 2 (right)
  g.line([960, 228, 960, 815], P.axis, 1.4, intro * 0.48, false, false);

  // ---------------- Left Zone: Variance beta_t vs Std sqrt(beta_t) ----------------
  const leftFocus = mix(1.0, 0.45, onAt(b, 1140, 60));
  const leftA = intro * onAt(b, 310, 48) * leftFocus;
  if (leftA > 0) {
    const axL = createAxes2D({
      x0: 135,
      y0: 610,
      x1: 880,
      y1: 280,
      xRange: [-3.2, 3.2],
      yRange: [0, 0.5],
    });
    drawAxes2D(g, axL, {
      a: leftA,
      xTicks: [-2, 0, 2],
      yTicks: [],
      xFmt: v => (v === 0 ? '0' : String(v)),
      gridAlpha: 0.14,
      main: true,
    });

    // Shaded variance core [-sigma, +sigma]
    const sigma = 1.0;
    const areaPts: Point[] = [[axL.px(-sigma), axL.y0]];
    for (let i = 0; i <= 28; i++) {
      const xv = mix(-sigma, sigma, i / 28);
      areaPts.push([axL.px(xv), axL.py(gauss1D(xv, 0, sigma))]);
    }
    areaPts.push([axL.px(sigma), axL.y0]);
    g.poly(areaPts, {
      fill: P.gold,
      fill2: P.orange,
      a: leftA * 0.28,
      fillAlpha: 1,
      main: false,
    });

    drawCurve2D(g, axL, x => gauss1D(x, 0, sigma), {
      color: P.gold,
      st: 3.6,
      a: leftA,
      t: onAt(b, 340, 64),
      glow: 10,
      main: true,
    });

    // Horizontal width arrow marking standard deviation sqrt(beta_t)
    const yHalf = axL.py(gauss1D(sigma, 0, sigma));
    const stdA = leftA * onAt(b, 560, 42);
    g.line([axL.px(0), yHalf, axL.px(sigma), yHalf], P.lightCyan, 2.8, stdA, true, false, false, 8);
    g.line([axL.px(sigma), axL.y0, axL.px(sigma), yHalf], P.lightCyan, 1.6, stdA * 0.65, false, false, true);
    g.tex(`\\sigma = \\textcolor{${P.gold}}{\\sqrt{\\beta_t}}`, axL.px(1.62), yHalf - 44, 28, 'formula', {
      color: P.white,
      a: stdA,
      write: 1,
    });

    // Clean variance confirmation vs rejected beta_t^2 below the curve
    const eqA = leftA * onAt(b, 770, 42);
    g.tex(`\\textcolor{${P.green}}{\\mathrm{Var}\\!\\left(\\sqrt{\\beta_t}\\,\\epsilon_t\\right) = \\beta_t I}`, 508, 705, 30, 'formula', {
      color: P.green,
      a: eqA,
      write: onAt(b, 780, 56),
    });

    const noA = leftA * onAt(b, 935, 36);
    if (noA > 0) {
      g.tex(`\\text{not } \\beta_t^2`, 508, 778, 26, 'formula', {
        color: P.coral,
        a: noA * 0.85,
        write: 1,
      });
      g.line([452, 778, 564, 778], P.coral, 2.2, noA * 0.78, false, false);
    }
  }

  // ---------------- Right Zone: Point Density Evaluation vs Full Distribution Law ----------------
  const rightA = intro * onAt(b, 1030, 55);
  if (rightA > 0) {
    const axR = createAxes2D({
      x0: 1045,
      y0: 610,
      x1: 1790,
      y1: 280,
      xRange: [-3.2, 3.2],
      yRange: [0, 0.5],
    });
    drawAxes2D(g, axR, {
      a: rightA,
      xTicks: [-2, 0, 2],
      yTicks: [],
      xFmt: v => (v === 0 ? '0' : String(v)),
      gridAlpha: 0.14,
      main: true,
    });

    // Morph from single-point evaluation (cyan probe) to full shaded distribution Law_q (purple/cyan measure)
    const morphT = onAt(b, 2140, 85);
    const [ptA, lawA] = crossfade(morphT);

    // Full distribution fill illuminates when morphing to Law_q
    if (lawA > 0.01) {
      const fullPts: Point[] = [[axR.px(-3.1), axR.y0]];
      for (let i = 0; i <= 48; i++) {
        const xv = mix(-3.1, 3.1, i / 48);
        fullPts.push([axR.px(xv), axR.py(gauss1D(xv, 0.25, 0.95))]);
      }
      fullPts.push([axR.px(3.1), axR.y0]);
      g.poly(fullPts, {
        fill: P.purple,
        fill2: P.cyan,
        a: rightA * lawA * 0.42,
        fillAlpha: 1,
        main: false,
      });
    }

    drawCurve2D(g, axR, x => gauss1D(x, 0.25, 0.95), {
      color: P.cyan,
      st: 3.6,
      a: rightA,
      t: onAt(b, 1050, 62),
      glow: 10,
      main: true,
    });

    // Point-evaluation probe at a realized value x_t
    const probeProg = onAt(b, 1340, 65);
    if (ptA > 0.01 && probeProg > 0) {
      const xEval = 0.85;
      const yEval = gauss1D(xEval, 0.25, 0.95);
      drawProbe2D(g, axR, xEval, yEval, {
        a: rightA * ptA,
        vProgress: probeProg,
        hProgress: onAt(b, 1410, 50),
        color: P.cyan,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.cyan}}{x_t}`, axR.px(xEval), axR.y0 + 36, 26, 'formula', {
        color: P.cyan,
        a: rightA * ptA * probeProg,
        write: 1,
      });
    }

    // Mutually exclusive lower caption under right bell curve
    const [lblPtA, lblLawA] = phaseSwap(morphT);
    if (lblPtA > 0) {
      g.tex(`\\textcolor{${P.cyan}}{\\mathcal{N}(x_t;\\,\\mu,\\,\\Sigma)} \\;\\in\\; \\mathbb{R}_{\\ge 0}`, 1418, 724, 30, 'formula', {
        color: P.white,
        a: rightA * lblPtA * onAt(b, 1890, 36),
        write: onAt(b, 1900, 58),
      });
      g.text('Point density', 1418, 782, 22, 'gloss', {
        color: P.gloss,
        a: rightA * lblPtA * onAt(b, 1680, 40),
      });
    }
    if (lblLawA > 0) {
      g.tex(`\\textcolor{${P.purple}}{\\mathrm{Law}_q} \\;: \\; \\text{distribution}`, 1418, 724, 30, 'formula', {
        color: P.white,
        a: rightA * lblLawA,
        write: 1,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// s07: ARCHIVAL 300gsm COTTON-PAPER PLATE #1 — §14.1 Forward Diffusion (Eqs. 14.1–14.4)
// 100% Pure English, ZERO CJK, PAPER_INK + g.watercolor + g.booktabsRule + g.inkLine
// ---------------------------------------------------------------------------
export function paintS07(g: Stage, b: Clock): void {
  const paperA = b.intro(0.6);
  if (paperA <= 0) return;

  // 300gsm Archival Cotton-Paper Sheet (85.4% width x 84.0% height, strictly y <= 830 < 890)
  const px = 140;
  const py = 82;
  const pw = 1640;
  const ph = 748;
  g.paper([px, py, pw, ph], paperA, 1401);

  // ALL marks below use PAPER_INK and are emitted strictly after g.paper(...) while paperA > 0.

  // Subtle archival watercolor washes
  g.watercolor([px + 48, py + 24, 460, 44], PAPER_INK.ochreWash, {
    a: paperA * 0.22,
    t: onAt(b, 35, 55),
    style: 'wash',
    seed: 701,
  });

  // Top plate header & double booktabs rule
  g.text('Forward Diffusion Process', px + 68, py + 52, 34, 'anchor', {
    color: PAPER_INK.carbon,
    a: paperA * onAt(b, 20, 40),
    align: 'left',
    weight: 700,
  });
  g.text('CS229 Notes · §14.1', px + pw - 68, py + 52, 24, 'gloss', {
    color: PAPER_INK.sepia,
    a: paperA * onAt(b, 60, 40),
    align: 'right',
  });
  g.booktabsRule(px + 65, px + pw - 65, py + 84, PAPER_INK.carbon, {
    a: paperA * 0.86,
    t: onAt(b, 30, 50),
    double: true,
    seed: 702,
  });

  // Hand-drawn fountain-pen Markov chain miniature below header (f=560..840)
  const chainA = paperA * onAt(b, 560, 45);
  if (chainA > 0) {
    const cy = py + 132;
    g.tex('x_0 \\sim p_{\\text{data}}', 560, cy, 26, 'formula', {
      color: PAPER_INK.emerald,
      a: chainA,
      write: onAt(b, 580, 48),
      ink: 'fountain',
    });
    g.inkLine([692, cy, 836, cy], PAPER_INK.prussian, {
      st: 2.2,
      a: chainA * 0.9,
      t: onAt(b, 740, 45),
      arrow: true,
      seed: 710,
    });
    g.tex('q', 764, cy - 22, 22, 'formula', {color: PAPER_INK.prussian, a: chainA * onAt(b, 760, 30), write: 1, ink: 'fountain'});
    g.tex('x_1', 885, cy, 26, 'formula', {color: PAPER_INK.carbon, a: chainA * onAt(b, 770, 30), write: 1, ink: 'fountain'});
    g.inkLine([932, cy, 1082, cy], PAPER_INK.prussian, {
      st: 2.2,
      a: chainA * 0.9,
      t: onAt(b, 790, 45),
      arrow: true,
      seed: 711,
    });
    g.tex('\\cdots', 1135, cy, 26, 'formula', {color: PAPER_INK.sepia, a: chainA * onAt(b, 810, 30), write: 1, ink: 'fountain'});
    g.inkLine([1188, cy, 1340, cy], PAPER_INK.prussian, {
      st: 2.2,
      a: chainA * 0.9,
      t: onAt(b, 830, 45),
      arrow: true,
      seed: 712,
    });
    g.tex('x_T', 1390, cy, 26, 'formula', {color: PAPER_INK.vermilion, a: chainA * onAt(b, 850, 30), write: 1, ink: 'fountain'});
  }

  g.booktabsRule(px + 65, px + pw - 65, py + 172, PAPER_INK.faintRule, {
    a: paperA * 0.65,
    t: onAt(b, 540, 45),
    double: false,
    seed: 703,
  });

  // -------- Eq. (14.1): Conditional Forward Gaussian Density (written f=880..940, done before stableFrame 1186) --------
  const eq1A = paperA * onAt(b, 870, 36);
  if (eq1A > 0) {
    g.watercolor([455, py + 216, 1010, 88], PAPER_INK.prussianWash, {
      a: eq1A * 0.14,
      t: onAt(b, 920, 50),
      style: 'wash',
      seed: 720,
    });
    g.text('(14.1)', px + 74, py + 260, 24, 'number', {
      color: PAPER_INK.sepia,
      a: eq1A,
      align: 'left',
    });
    g.tex(`q(x_t \\mid x_{t-1}) = \\mathcal{N}\\!\\left(x_t;\\; \\textcolor{${PAPER_INK.prussian}}{\\sqrt{1 - \\beta_t}\\,x_{t-1}},\\; \\textcolor{${PAPER_INK.vermilion}}{\\beta_t I}\\right)`, 985, py + 260, 40, 'formula', {
      color: PAPER_INK.carbon,
      a: eq1A,
      write: onAt(b, 880, 60),
      ink: 'fountain',
    });
  }

  g.booktabsRule(px + 65, px + pw - 65, py + 345, PAPER_INK.faintRule, {
    a: paperA * 0.6 * onAt(b, 1720, 40),
    t: onAt(b, 1720, 45),
    double: false,
    seed: 704,
  });

  // -------- Eq. (14.3): Compact Reparameterized Recursion with alpha_t := 1 - beta_t --------
  const alphaA = paperA * onAt(b, 1755, 36);
  if (alphaA > 0) {
    g.tex(`\\textcolor{${PAPER_INK.ochre}}{\\alpha_t := 1 - \\beta_t}`, px + pw - 175, py + 422, 30, 'formula', {
      color: PAPER_INK.ochre,
      a: alphaA,
      write: onAt(b, 1765, 50),
      ink: 'fountain',
    });
  }

  const eq3A = paperA * onAt(b, 1975, 36);
  if (eq3A > 0) {
    g.watercolor([365, py + 382, 1020, 82], PAPER_INK.ochreWash, {
      a: eq3A * 0.14,
      t: onAt(b, 2010, 48),
      style: 'wash',
      seed: 721,
    });
    g.text('(14.3)', px + 74, py + 422, 24, 'number', {
      color: PAPER_INK.sepia,
      a: eq3A,
      align: 'left',
    });
    g.tex(`x_t = \\textcolor{${PAPER_INK.ochre}}{\\sqrt{\\alpha_t}\\,x_{t-1}} + \\textcolor{${PAPER_INK.prussian}}{\\sqrt{\\beta_t}\\,\\epsilon_t}, \\quad \\epsilon_t \\sim \\mathcal{N}(0, I)`, 870, py + 422, 38, 'formula', {
      color: PAPER_INK.carbon,
      a: eq3A,
      write: onAt(b, 1985, 58),
      ink: 'fountain',
    });
  }

  g.booktabsRule(px + 65, px + pw - 65, py + 506, PAPER_INK.faintRule, {
    a: paperA * 0.6 * onAt(b, 2040, 36),
    t: onAt(b, 2040, 42),
    double: false,
    seed: 705,
  });

  // -------- Eq. (14.4): Covariance Recursion (finished before stableFrame 2160) --------
  const eq4A = paperA * onAt(b, 2055, 34);
  if (eq4A > 0) {
    g.watercolor([500, py + 544, 920, 82], PAPER_INK.emeraldWash, {
      a: eq4A * 0.14,
      t: onAt(b, 2090, 45),
      style: 'wash',
      seed: 722,
    });
    g.text('(14.4)', px + 74, py + 584, 24, 'number', {
      color: PAPER_INK.sepia,
      a: eq4A,
      align: 'left',
    });
    g.tex(`\\mathrm{Cov}(x_t) = \\textcolor{${PAPER_INK.ochre}}{\\alpha_t}\\,\\mathrm{Cov}(x_{t-1}) + \\textcolor{${PAPER_INK.emerald}}{\\beta_t I}`, 985, py + 584, 40, 'formula', {
      color: PAPER_INK.carbon,
      a: eq4A,
      write: onAt(b, 2065, 56),
      ink: 'fountain',
    });
  }

  // Bottom booktabs rule & archival citation signature
  g.booktabsRule(px + 65, px + pw - 65, py + ph - 74, PAPER_INK.carbon, {
    a: paperA * 0.8,
    t: onAt(b, 50, 50),
    double: false,
    seed: 706,
  });
  g.text('Ma & Ng, CS229 Notes, §14.1, pp. 180–182', px + pw - 68, py + ph - 36, 20, 'source', {
    color: PAPER_INK.sepia,
    a: paperA * 0.9,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// s08: 3D Unit Covariance Sphere Fixed Point & Variance-Preserving Derivation
// ---------------------------------------------------------------------------
export function paintS08(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  // ---------------- Left Half: 3D Unit Covariance Sphere with Shrink + Noise Shell ----------------
  const yaw = mix(-0.72, 0.25, ease(b.frame / 2280));
  const cam = makeCam3D({
    yaw,
    pitch: 0.38,
    dist: 5.8,
    cx: 465,
    cy: 435,
    scale: 880,
    target: [0, 0, 0],
  });

  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [-1.45, 1.45],
    origin: [0, 0, 0],
    ticks: 2,
    color: P.axis,
    a: intro * 0.7,
    main: true,
  });

  // Two smooth deterministic shrink-and-restore episodes (settling at exact unit radius before stableFrame 1977)
  const pulse1 = onAt(b, 140, 80) * (1 - onAt(b, 920, 90));
  const pulse2 = onAt(b, 1280, 85) * (1 - onAt(b, 1820, 90));
  const shrinkAmt = clamp(Math.max(pulse1, pulse2));
  const innerR = mix(1.0, 0.76, shrinkAmt);
  const fixedGlow = onAt(b, 1740, 65);

  // Unified painter-sorted inner shrunk signal shell + outer cyan noise shell restoring R = 1.0
  const innerFn = makeEllipsoidFn(innerR, innerR, innerR, 0, 0);
  const outerFn = makeEllipsoidFn(1.0, 1.0, 1.0, 0, 0);
  const surfaces = [
    {
      fn: innerFn,
      uRange: [0, Math.PI * 2] as const,
      vRange: [0.06, Math.PI - 0.06] as const,
      opts: {
        nu: 16,
        nv: 10,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.6,
        a: intro * mix(0.28, 0.62, shrinkAmt),
        shadeStrength: 0.5,
        yMaxScreen: 760,
        main: true,
      },
    },
    {
      fn: outerFn,
      uRange: [0, Math.PI * 2] as const,
      vRange: [0.06, Math.PI - 0.06] as const,
      opts: {
        nu: 16,
        nv: 10,
        color: P.cyan,
        color2: P.green,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: intro * mix(0.45, 0.32, shrinkAmt),
        shadeStrength: 0.45,
        yMaxScreen: 760,
        main: true,
      },
    },
  ];
  drawSurfaces3D(g, cam, surfaces);

  // Crisp unit equator & meridian rings locking exact radius 1.0
  const eqPts: Vec3[] = [];
  const merPts: Vec3[] = [];
  for (let i = 0; i <= 44; i++) {
    const th = (i / 44) * Math.PI * 2;
    eqPts.push([Math.cos(th), Math.sin(th), 0]);
    merPts.push([Math.cos(th), 0, Math.sin(th)]);
  }
  const [eqBaseA, eqGreenA] = crossfade(fixedGlow);
  if (eqBaseA > 0.01) {
    drawCurve3D(g, cam, eqPts, P.lightCyan, {st: 2.2, a: intro * eqBaseA * 0.85, glow: 8, main: false});
  }
  if (eqGreenA > 0.01) {
    drawCurve3D(g, cam, eqPts, P.green, {st: 3.0, a: intro * eqGreenA * 0.98, glow: 14, main: false});
    drawCurve3D(g, cam, merPts, P.green, {st: 2.2, a: intro * eqGreenA * 0.72, glow: 10, main: false});
  }

  // Labels under 3D covariance sphere
  g.tex(`\\mathrm{Cov}(x_t) = \\textcolor{${P.green}}{I}`, 465, 760, 34, 'formula', {
    color: P.white,
    a: intro * onAt(b, 440, 40),
    write: 1,
  });
  if (shrinkAmt > 0.05) {
    g.tex(`\\textcolor{${P.gold}}{\\alpha_t} + \\textcolor{${P.cyan}}{\\beta_t} = 1`, 465, 816, 28, 'formula', {
      color: P.white,
      a: intro * shrinkAmt * 0.92,
      write: 1,
    });
  }

  // ---------------- Right Half: Step-by-Step Covariance Fixed-Point Derivation ----------------
  g.line([885, 130, 885, 795], P.axis, 1.4, intro * 0.45, false, true);

  // Line 1 (f=450..512, finished before stableFrame 1114)
  const l1A = intro * onAt(b, 445, 36);
  g.tex(`\\mathrm{Cov}(x_t) = \\mathrm{Cov}\\!\\left(\\sqrt{1 - \\beta_t}\\,x_{t-1} + \\sqrt{\\beta_t}\\,\\epsilon_t\\right)`, 1365, 198, 34, 'formula', {
    color: P.white,
    a: l1A,
    write: onAt(b, 455, 58),
  });
  // Subtle structural rule on right half so width spans ~85% cleanly at both stableFrames
  g.line([950, 258, 1785, 258], P.axis, 1.2, l1A * 0.32, false, true);

  // Independence note & Line 2 (f=760..840, finished before stableFrame 1114)
  const indA = intro * onAt(b, 710, 36);
  g.tex(`\\epsilon_t \\perp x_{t-1}`, 1365, 294, 24, 'formula', {
    color: P.gloss,
    a: indA * 0.88,
    write: 1,
  });

  const l2A = intro * onAt(b, 775, 36);
  g.tex(`= \\mathrm{Cov}\\!\\left(\\textcolor{${P.gold}}{\\sqrt{1 - \\beta_t}}\\,x_{t-1}\\right) + \\mathrm{Cov}\\!\\left(\\textcolor{${P.cyan}}{\\sqrt{\\beta_t}}\\,\\epsilon_t\\right)`, 1365, 368, 34, 'formula', {
    color: P.white,
    a: l2A,
    write: onAt(b, 785, 58),
  });

  // Line 3: Quadratic scaling removes the square roots (between stableFrames 1114 and 1977)
  const l3A = intro * onAt(b, 1280, 36);
  g.tex(`= \\textcolor{${P.gold}}{(1 - \\beta_t)}\\,\\mathrm{Cov}(x_{t-1}) + \\textcolor{${P.cyan}}{\\beta_t I}`, 1365, 502, 38, 'formula', {
    color: P.white,
    a: l3A,
    write: onAt(b, 1290, 58),
    glow: 6,
  });

  // Line 4: Fixed Point I -> (1-beta_t)I + beta_t I = I (finishes before stableFrame 1977)
  const l4A = intro * onAt(b, 1775, 36);
  g.tex(`\\textcolor{${P.green}}{I \\;\\longmapsto\\; (1 - \\beta_t)I + \\beta_t I = I}`, 1365, 654, 38, 'formula', {
    color: P.green,
    a: l4A,
    write: onAt(b, 1785, 58),
    glow: 10,
  });
  g.line([1015, 712, 1715, 712], P.green, 2.4, l4A * 0.82, false, true, false, 10);
  g.text('Fixed Point · Variance-Preserving', 1365, 756, 24, 'anchor', {
    color: P.green,
    a: l4A * 0.92,
  });
}

// ---------------------------------------------------------------------------
// s09: General Covariance — 3D Ellipsoid Morphing to Sphere + Convex Chord
// ---------------------------------------------------------------------------
export function paintS09(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  // Top convex combination equation (written f=805..868, done BEFORE stableFrame 1264)
  g.tex(`\\mathrm{Cov}(x_t) = \\textcolor{${P.gold}}{\\alpha_t}\\,\\mathrm{Cov}(x_{t-1}) + \\textcolor{${P.cyan}}{\\beta_t}\\,I, \\qquad \\textcolor{${P.gold}}{\\alpha_t} + \\textcolor{${P.cyan}}{\\beta_t} = 1`, 960, 102, 38, 'formula', {
    color: P.white,
    a: intro * onAt(b, 795, 36),
    write: onAt(b, 805, 62),
    glow: 6,
  });

  // Shared 3D camera angle sweeping smoothly across the scene
  const yaw = mix(-0.74, -0.22, ease(b.frame / 2650));

  // Left 3D Ellipsoid: Strongly correlated initial pixel covariance Cov(x_0) != I
  const camL = makeCam3D({yaw, pitch: 0.40, dist: 5.8, cx: 380, cy: 380, scale: 760});
  drawAxes3D(g, camL, {
    xRange: [-1.7, 1.7],
    yRange: [-1.4, 1.4],
    zRange: [-1.4, 1.4],
    origin: [0, 0, 0],
    ticks: 2,
    color: P.axis,
    a: intro * 0.55,
    main: true,
  });
  drawEllipsoid3D(g, camL, 1.62, 0.54, 0.72, {
    rotZ: 0.52,
    rotY: -0.42,
    color: P.coral,
    color2: P.orange,
    wireColor: P.gold,
    ringColor: P.coral,
    a: intro * 0.68,
    ringAlpha: intro * 0.86,
    nu: 14,
    nv: 9,
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{\\mathrm{Cov}(x_0) \\neq I}`, 380, 568, 28, 'formula', {
    color: P.coral,
    a: intro * onAt(b, 110, 40),
    write: 1,
  });

  // Center 3D Morphing Ellipsoid: smoothly interpolates from Cov(x_0) toward unit sphere I
  const midA = intro * onAt(b, 1120, 55);
  const morphS = ease((b.frame - 1340) / 1180);
  if (midA > 0) {
    const camM = makeCam3D({yaw: yaw + 0.15, pitch: 0.40, dist: 5.8, cx: 960, cy: 380, scale: 760});
    const rx = mix(1.62, 1.0, morphS);
    const ry = mix(0.54, 1.0, morphS);
    const rz = mix(0.72, 1.0, morphS);
    const rZ = mix(0.52, 0.0, morphS);
    const rY = mix(-0.42, 0.0, morphS);

    const [aWarm, aCool] = crossfade(morphS);
    if (aWarm > 0.01) {
      drawEllipsoid3D(g, camM, rx, ry, rz, {
        rotZ: rZ,
        rotY: rY,
        color: P.gold,
        color2: P.coral,
        wireColor: P.gold,
        ringColor: P.gold,
        a: midA * aWarm * 0.68,
        ringAlpha: midA * aWarm * 0.85,
        nu: 14,
        nv: 9,
        main: true,
      });
    }
    if (aCool > 0.01) {
      drawEllipsoid3D(g, camM, rx, ry, rz, {
        rotZ: rZ,
        rotY: rY,
        color: P.cyan,
        color2: P.green,
        wireColor: P.lightCyan,
        ringColor: P.green,
        a: midA * aCool * 0.68,
        ringAlpha: midA * aCool * 0.85,
        nu: 14,
        nv: 9,
        main: true,
      });
    }
    g.tex(`\\mathrm{Cov}(x_t)`, 960, 568, 28, 'formula', {
      color: P.white,
      a: midA,
      write: 1,
    });
  }

  // Right 3D Target Unit Sphere: I
  const rightA = intro * onAt(b, 510, 55);
  if (rightA > 0) {
    const camR = makeCam3D({yaw, pitch: 0.40, dist: 5.8, cx: 1540, cy: 380, scale: 760});
    drawAxes3D(g, camR, {
      xRange: [-1.45, 1.45],
      yRange: [-1.45, 1.45],
      zRange: [-1.45, 1.45],
      origin: [0, 0, 0],
      ticks: 2,
      color: P.axis,
      a: rightA * 0.55,
      main: true,
    });
    drawEllipsoid3D(g, camR, 1.0, 1.0, 1.0, {
      color: P.green,
      color2: P.cyan,
      wireColor: P.lightCyan,
      ringColor: P.green,
      a: rightA * 0.66,
      ringAlpha: rightA * 0.9,
      nu: 14,
      nv: 9,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{I}`, 1540, 568, 30, 'formula', {
      color: P.green,
      a: rightA,
      write: 1,
    });
  }

  // Subtle connecting horizontal arrows between 3D stages
  if (midA > 0) {
    g.bezier([585, 380], [645, 355], [705, 355], [765, 380], P.gold, {
      st: 2.6,
      a: midA * 0.8,
      t: onAt(b, 1220, 50),
      arrow: true,
      glow: 6,
    });
    g.bezier([1155, 380], [1215, 355], [1275, 355], [1335, 380], P.cyan, {
      st: 2.6,
      a: midA * 0.8,
      t: onAt(b, 1340, 50),
      arrow: true,
      glow: 6,
    });
  }

  // ---------------- Lower Geometric Convex Chord: Cov(x_0) --------> I ----------------
  const chordA = intro * onAt(b, 1140, 55);
  if (chordA > 0) {
    const cy = 715;
    const x0 = 260;
    const x1 = 1660;
    g.line([x0, cy, x1, cy], P.axis, 2.6, chordA * 0.72, false, true);

    // Highlighted traveled segment along chord
    const marchT = ease((b.frame - 1930) / 620);
    const xCur = mix(x0, x1, marchT * 0.88);
    if (marchT > 0.01) {
      g.line([x0, cy, xCur, cy], P.gold, 4.2, chordA * 0.95, true, false, false, 12);
    }

    // Endpoints
    drawGlowDot(g, x0, cy, 9, P.coral, {a: chordA, glow: 12});
    drawGlowDot(g, x1, cy, 9, P.green, {a: chordA, glow: 12});
    g.tex(`\\textcolor{${P.coral}}{\\mathrm{Cov}(x_0)}`, x0, cy + 48, 28, 'formula', {
      color: P.coral,
      a: chordA,
      write: 1,
    });
    g.tex(`\\textcolor{${P.green}}{I}`, x1, cy + 48, 30, 'formula', {
      color: P.green,
      a: chordA,
      write: 1,
    });

    // Strict geometric convex step ticks Cov(x_1), Cov(x_2), Cov(x_3), Cov(x_4), ...
    const stepFracs = [0.24, 0.43, 0.58, 0.70, 0.80, 0.87];
    const stepLabels: {latex: string}[] = [
      {latex: '\\mathrm{Cov}(x_1)'},
      {latex: '\\mathrm{Cov}(x_2)'},
      {latex: '\\mathrm{Cov}(x_3)'},
    ];
    for (let i = 0; i < stepFracs.length; i++) {
      const f = stepFracs[i];
      const ta = chordA * ease((marchT * 0.95 - f + 0.14) / 0.14);
      if (ta <= 0) continue;
      const sx = mix(x0, x1, f);
      g.line([sx, cy - 11, sx, cy + 11], P.lightCyan, 2.2, ta * 0.9, false, false);
      drawGlowDot(g, sx, cy, 5.5, P.gold, {a: ta, glow: 8});
      if (i < stepLabels.length) {
        g.tex(stepLabels[i].latex, sx, cy - 36, 22, 'formula', {
          color: P.lightCyan,
          a: ta * 0.92,
          write: 1,
        });
      }
    }

    g.text('Convex Interpolation', 960, cy + 52, 24, 'anchor', {
      color: P.gloss,
      a: chordA * onAt(b, 1460, 45),
    });
  }
}

// ---------------------------------------------------------------------------
// s10: Full Distributional Convergence (Non-Gaussian Cloud -> N(0,I)) + Gold Direct Arc
// ---------------------------------------------------------------------------
export function paintS10(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  if (intro <= 0) return;

  // Four synchronized 3D tilted coordinate plates showing t = 0, 50, 200, 1000
  // Note: S10_CLOUD is whitened to exact Cov(x_0) = I, so all four have IDENTICAL identity covariance
  // while the full distribution dissolves from a sharp twin-crescent manifold into spherical N(0, I).
  const stages: readonly {
    cx: number;
    label: string;
    alphaBar: number;
    enterAt: number;
  }[] = [
    {cx: 330, label: 't = 0', alphaBar: 1.0, enterAt: 60},
    {cx: 750, label: 't = 50', alphaBar: 0.68, enterAt: 220},
    {cx: 1170, label: 't = 200', alphaBar: 0.25, enterAt: 380},
    {cx: 1590, label: 't = 1000', alphaBar: 0.008, enterAt: 540},
  ];

  const cy = 495;
  const yaw = mix(-0.62, -0.34, ease(b.frame / 2100));

  for (let sIdx = 0; sIdx < stages.length; sIdx++) {
    const st = stages[sIdx];
    const sa = intro * onAt(b, st.enterAt, 55);
    if (sa <= 0) continue;

    const cam = makeCam3D({
      yaw,
      pitch: 0.56,
      dist: 6.4,
      cx: st.cx,
      cy,
      scale: 430,
      target: [0, 0, 0],
    });

    // Tilted 3D coordinate plane
    drawGrid3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-2.1, 2.1],
      z: 0,
      stepX: 1.05,
      stepY: 1.05,
      color: P.blue,
      borderColor: P.axis,
      a: sa * 0.24,
      borderAlpha: sa * 0.55,
      main: true,
    });

    // Invariant dashed green unit-covariance ring (r = 1.4 in plane) — IDENTICAL across all 4 panels!
    const ringPts: Vec3[] = [];
    for (let k = 0; k <= 36; k++) {
      const th = (k / 36) * Math.PI * 2;
      ringPts.push([Math.cos(th) * 1.4, Math.sin(th) * 1.4, 0.02]);
    }
    drawCurve3D(g, cam, ringPts, P.green, {
      st: 2.0,
      a: sa * 0.78,
      dashed: true,
      glow: 6,
      main: true,
    });

    // Exact variance-preserving forward cloud: x_t = sqrt(alphaBar) x_0 + sqrt(1 - alphaBar) eps
    const cSig = Math.sqrt(st.alphaBar);
    const cNoi = Math.sqrt(1 - st.alphaBar);
    const [aWarm, aCool] = crossfade(1 - st.alphaBar);

    for (const pt of S10_CLOUD) {
      const x = cSig * pt.x0 + cNoi * pt.ex;
      const y = cSig * pt.y0 + cNoi * pt.ey;
      // Lift point slightly by local radial density for crisp 3D depth feel
      const z = 0.65 * Math.exp(-0.28 * (x * x + y * y));
      const pr = cam.project([x, y, z]);
      if (!pr.visible || pr.y > 725 || pr.y < 290) continue;
      const warmCol = pt.side === 0 ? P.coral : P.gold;
      if (aWarm > 0.04) {
        g.dot(pr.x, pr.y, 4.0, warmCol, sa * aWarm * 0.88, false, 4);
      }
      if (aCool > 0.04) {
        g.dot(pr.x, pr.y, 4.0, P.cyan, sa * aCool * 0.86, false, 4);
      }
    }

    // Timestamp & distribution badge beneath each stage
    g.tex(st.label, st.cx, 692, 28, 'formula', {
      color: sIdx === 0 ? P.coral : sIdx === 3 ? P.cyan : P.lightCyan,
      a: sa,
      write: 1,
    });
  }

  // Sequential small step arrows along the bottom (dim when the direct gold jump takes over)
  const seqDim = mix(1.0, 0.25, onAt(b, 1580, 60));
  for (let k = 0; k < 3; k++) {
    const xL = stages[k].cx + 148;
    const xR = stages[k + 1].cx - 148;
    const aArr = intro * onAt(b, 260 + k * 140, 42) * seqDim;
    if (aArr > 0) {
      g.line([xL, cy, xR, cy], P.gloss, 2.2, aArr * 0.72, true, false);
    }
  }

  // Convergence formula below stages (between stableFrames 1006 and 1817)
  const convA = intro * onAt(b, 1110, 40);
  g.tex(`\\mathrm{Law}_q(x_t) \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\mathcal{N}(0, I)} \\qquad \\text{while } \\textcolor{${P.green}}{\\mathrm{Cov}(x_t) = I}`, 960, 784, 34, 'formula', {
    color: P.white,
    a: convA,
    write: onAt(b, 1120, 62),
    glow: 6,
  });

  // Subtle top & bottom structural anchor lines for early balance, top replaced by radiant gold direct jump arc
  const arcT = onAt(b, 1550, 120);
  g.line([330, 278, 1590, 278], P.axis, 1.2, intro * 0.22 * (1 - arcT), false, true);
  g.line([330, 736, 1590, 736], P.axis, 1.2, intro * 0.28, false, true);

  // Radiant Gold Direct Jump Arc leaping from x_0 directly to x_t (finishes BEFORE stableFrame 1817!)
  if (arcT > 0) {
    g.bezier([330, 340], [620, 134], [1300, 134], [1590, 340], P.gold, {
      st: 4.6,
      a: intro * 0.96,
      t: arcT,
      arrow: arcT > 0.92,
      glow: 16,
      main: true,
    });
    drawGlowDot(g, 330, 340, 7.5 * arcT, P.gold, {a: intro, glow: 12});
    if (arcT > 0.9) {
      drawGlowDot(g, 1590, 340, 8 * ease((arcT - 0.9) / 0.1), P.gold, {a: intro, glow: 14});
    }

    // Closed-form foreshadowing callout above the golden arc apex
    g.tex(`\\textcolor{${P.gold}}{q(x_t \\mid x_0)} \\;: \\; x_0 \\;\\Longrightarrow\\; x_t`, 960, 128, 40, 'formula', {
      color: P.white,
      a: intro * onAt(b, 1630, 36),
      write: onAt(b, 1640, 60),
      glow: 10,
    });
  }
}
