// CS229 L04 Act 1: Perceptron, Hyperplane Geometry & Bridge to Exponential Family
// True 3Blue1Brown v4 Pure-English Standard (VISUAL_CONSTITUTION_v4):
// - ZERO on-screen CJK, ZERO PPT headers, ZERO bottom banners, ZERO g.glass() cards
// - ZERO breatheCam / idle sine jitter (rock-steady 0-shimmer locked 2D camera & settled windows)
// - Unified color-coded g.tex(), phaseSwap handoffs, crossfade color transitions
// - Cinema v3 3D geometry stages + Museum-grade 300gsm archival cotton-paper plate on s03
import {
  type Vec3,
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  makeCam3D,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  off,
  on,
  onAt,
  phaseSwap,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, type Point, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ALPHA_X_S6,
  BG_SAMPLES_S6,
  HYPERPLANE_NORMAL_S5,
  SAMPLES_3D_S5,
  SEPARABLE_2D_S7,
  THETA_NEW_S6,
  THETA_OLD_S6,
  XOR_2D,
  X_NEW_S6,
  cubicPoint,
  drawAngleArc3D,
  drawArrow3D,
  drawHyperplane3D,
  drawOpticalPrism3D,
  drawRightAngle3D,
  drawSimplex3D,
  drawSquareMarker,
  planeBasis,
  sigmoid,
  v3Add,
  v3Dot,
  v3Len,
  v3Mix,
  v3Norm,
  v3Scale,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// S01 · Lecture Roadmap: 3-Pillar 3D Geometric Triptych
// ===========================================================================
const s01Roadmap: Draw = (g, b) => {
  const intro = b.intro(0.6);
  // Smooth deterministic 3D orbit settling calmly 120 frames before scene end (0 shimmer on reading window)
  const orbit = ease(b.frame / (b.row.frames - 120));

  // Subtle top recall of prior lectures, cleanly fading out before Exponential Family formula arrives
  const recapIn = on(b, 'recap', 42);
  const recapOut = off(b, 'focus', 40);
  const recapA = recapIn * recapOut;
  if (recapA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\mathcal{N}(\\mu, \\sigma^2)} \\;\\longleftrightarrow\\; \\text{Linear} \\qquad\\qquad \\textcolor{${P.green}}{\\operatorname{Bernoulli}(\\phi)} \\;\\longleftrightarrow\\; \\text{Logistic}`, 960, 138, 28, 'formula', {color: P.gloss, a: recapA * 0.9});
  }

  // Three-pillar spotlight envelopes synced to exact English Orus words
  const p1On = on(b, 'pillar1', 42);
  const p2On = on(b, 'pillar2', 42);
  const p3On = on(b, 'pillar3', 42);
  const p1A = intro * mix(0.26, 1.0, p1On);
  const p2A = intro * mix(0.26, 1.0, p2On);
  const p3A = intro * mix(0.26, 1.0, p3On);

  // Master Exponential Family formula floating cleanly above Center Pillar once pillar2 arrives
  const expFormA = on(b, 'pillar2', 36);
  const expFormW = on(b, 'pillar2', 48);
  if (expFormA > 0.01) {
    g.tex(`p(y; \\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.cyan}}{b(y)}\\exp\\!\\big(\\textcolor{${P.gold}}{\\eta}^T \\textcolor{${P.green}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\big)`, 960, 138, 36, 'formula', {color: P.white, a: expFormA, write: expFormW, glow: 8});
  }

  // ---- Pillar 1 (Left, cx = 380): 3D Rotating Perceptron Hyperplane ----
  const yaw1 = mix(-0.74, -0.32, orbit);
  const cam1 = makeCam3D({yaw: yaw1, pitch: 0.42, dist: 5.0, cx: 380, cy: 432, scale: 680});
  drawGrid3D(g, cam1, {
    xRange: [-1.18, 1.18],
    yRange: [-1.18, 1.18],
    z: -1.05,
    stepX: 0.59,
    stepY: 0.59,
    color: P.blue,
    borderColor: P.cyan,
    a: p1A * 0.24,
    borderAlpha: p1A * 0.52,
    st: 1.0,
    main: true,
  });
  const tilt1 = mix(-0.18, 0.14, p1On);
  const n1: Vec3 = v3Norm([-0.38 + tilt1 * 0.5, 0.25, 0.88]);
  drawHyperplane3D(g, cam1, n1, 1.05, {
    color: P.gold,
    color2: P.cyan,
    wireColor: P.gold,
    a: p1A * 0.38,
    borderA: p1A * 0.9,
    nu: 8,
    nv: 8,
    main: true,
  });
  drawArrow3D(g, cam1, [0, 0, 0], v3Scale(n1, 1.24), P.gold, {st: 3.6, a: p1A, glow: 12, main: true});
  for (const pt of [
    [-0.55, 0.4, 0.72],
    [0.25, 0.52, 0.82],
    [-0.25, -0.35, 0.78],
  ] as Vec3[]) {
    const pr = cam1.project(pt);
    if (pr.visible) drawSquareMarker(g, pr.x, pr.y, 8, P.cyan, {a: p1A, glow: 8, main: true});
  }
  for (const pt of [
    [0.58, -0.32, -0.52],
    [-0.12, -0.55, -0.62],
    [0.32, 0.42, -0.58],
  ] as Vec3[]) {
    const pr = cam1.project(pt);
    if (pr.visible) drawRing(g, pr.x, pr.y, 8.5, P.coral, {st: 2.6, a: p1A, glow: 8, main: true});
  }
  g.text('Perceptron', 380, 696, 26, 'anchor', {color: P.gold, a: p1A, weight: 700});
  if (p1On > 0.01) {
    g.tex(`g(z) = \\mathbf{1}\\{z \\ge 0\\}`, 380, 756, 26, 'formula', {
      color: P.cyan,
      a: p1On * 0.92,
      write: on(b, 'pillar1', 46),
    });
  }

  // ---- Pillar 2 (Center, cx = 960): 3D Optical Prism of Exponential Family ----
  const cam2 = makeCam3D({yaw: -0.52, pitch: 0.32, dist: 4.8, cx: 960, cy: 432, scale: 700});
  const prismRot = mix(0.35, 1.85, orbit);
  drawOpticalPrism3D(g, cam2, 0.96, 1.08, prismRot, {a: p2A, main: true});
  // Incoming gold ray from left & refracted cyan/purple/green rays to right
  g.line([758, 432, 868, 432], P.gold, 2.8, p2A * 0.85, false, true, false, 10);
  g.bezier([1048, 414], [1088, 392], [1118, 368], [1152, 352], P.cyan, {st: 2.8, a: p2A * 0.9, glow: 8, main: true});
  g.bezier([1052, 432], [1092, 432], [1122, 432], [1156, 432], P.purple, {st: 2.8, a: p2A * 0.9, glow: 8, main: true});
  g.bezier([1048, 450], [1088, 472], [1118, 496], [1152, 512], P.green, {st: 2.8, a: p2A * 0.9, glow: 8, main: true});
  g.text('Exp Family & GLM', 960, 696, 26, 'anchor', {color: P.purple, a: p2A, weight: 700});
  if (p2On > 0.01) {
    g.tex(`\\eta = \\theta^T x, \\quad h_\\theta(x) = \\mathbb{E}[T(y)\\mid x]`, 960, 756, 24, 'formula', {
      color: P.lightCyan,
      a: p2On * 0.9,
      write: on(b, 'pillar2', 46),
    });
  }

  // ---- Pillar 3 (Right, cx = 1540): 3D Softmax Probability Simplex ----
  const cam3 = makeCam3D({
    yaw: mix(-0.68, -0.28, orbit),
    pitch: 0.36,
    dist: 4.8,
    cx: 1540,
    cy: 432,
    scale: 680,
  });
  drawSimplex3D(g, cam3, mix(0.2, 4.4, orbit), 1.12, {a: p3A, main: true});
  g.text('Softmax Regression', 1540, 696, 26, 'anchor', {color: P.green, a: p3A, weight: 700});
  if (p3On > 0.01) {
    g.tex(`\\phi_i = \\frac{e^{\\theta_i^T x}}{\\sum_{j=1}^k e^{\\theta_j^T x}}`, 1540, 762, 25, 'formula', {
      color: P.green,
      a: p3On * 0.95,
      write: on(b, 'pillar3', 48),
    });
  }

  // Delicate luminous Bezier filaments linking Pillar 1 -> Pillar 2 -> Pillar 3
  const link12 = on(b, 'pillar2', 52);
  const link23 = on(b, 'pillar3', 52);
  if (link12 > 0.01) {
    g.bezier([585, 432], [645, 388], [705, 408], [750, 432], P.gold, {
      st: 2.6,
      a: intro * 0.85,
      t: link12,
      arrow: true,
      glow: 10,
      main: true,
    });
  }
  if (link23 > 0.01) {
    g.bezier([1166, 432], [1232, 388], [1292, 408], [1345, 432], P.green, {
      st: 2.6,
      a: intro * 0.85,
      t: link23,
      arrow: true,
      glow: 10,
      main: true,
    });
  }

  // Softly reveal Softmax cross-entropy loss at final beat (well above top green simplex vertex)
  const smPulse = on(b, 'softmax', 36);
  if (smPulse > 0.01) {
    g.tex(`\\ell_{\\mathrm{ce}}(t, y) = -\\log \\phi_y`, 1540, 206, 26, 'formula', {
      color: P.coral,
      a: smPulse * 0.92,
      glow: 6,
    });
  }
};

// ===========================================================================
// S02 · Smooth Sigmoid Morphing into Hard Threshold Step Function
// ===========================================================================
const s02SigmoidToStep: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Huge centered coordinate stage (71.9% width x 49.4% height of safe zone)
  const ax = createAxes2D({
    x0: 270,
    y0: 718,
    x1: 1650,
    y1: 278,
    xRange: [-6, 6],
    yRange: [0, 1],
  });

  const xZero = ax.px(0);
  const yZero = ax.py(0);
  const yHalf = ax.py(0.5);
  const yOne = ax.py(1);

  // Subtle horizontal asymptote dashed lines at g = 1 and g = 0.5
  g.line([ax.x0, yOne, ax.x1, yOne], P.axis, 1.4, intro * 0.55, false, false, true);
  g.line([ax.x0, yHalf, ax.x1, yHalf], P.axis, 1.1, intro * 0.28, false, false, true);

  // Main horizontal z-axis and centered vertical g(z)-axis
  g.line([ax.x0 - 20, yZero, ax.x1 + 26, yZero], P.gloss, 2.5, intro, true, true);
  g.line([xZero, yZero + 18, xZero, yOne - 34], P.gloss, 2.5, intro, true, true);

  // Crisp tick marks and natural Arabic numeral labels
  for (const zv of [-4, -2, 2, 4]) {
    const sx = ax.px(zv);
    g.line([sx, yZero - 6, sx, yZero + 6], P.gloss, 1.8, intro * 0.8);
    g.text(String(zv), sx, yZero + 28, 21, 'number', {color: P.gloss, a: intro * 0.88});
  }
  g.text('0', xZero - 18, yZero + 28, 21, 'number', {color: P.gloss, a: intro * 0.88, align: 'right'});
  g.text('0.5', xZero - 18, yHalf, 21, 'number', {color: P.gloss, a: intro * 0.88, align: 'right'});
  g.text('1', xZero - 18, yOne, 21, 'number', {color: P.gloss, a: intro * 0.88, align: 'right'});
  g.tex(`z`, ax.x1 + 42, yZero, 28, 'formula', {color: P.white, a: intro});
  g.tex(`g(z)`, xZero, yOne - 56, 28, 'formula', {color: P.white, a: intro});

  // Top unified equation zone (y = 128) with strict phaseSwap handoff
  const sigDraw = on(b, 'sigmoid', 64);
  const [sigEqOut, stepEqIn] = phaseSwap(on(b, 'morph', 72));
  const sigEqA = on(b, 'sigmoid', 32) * sigEqOut;
  if (sigEqA > 0.01) {
    g.tex(`g(z) = \\frac{1}{1 + e^{-z}} \\in (0, 1)`, 960, 128, 42, 'formula', {
      color: P.green,
      a: sigEqA,
      write: on(b, 'sigmoid', 46),
      glow: 8,
    });
  }
  if (stepEqIn > 0.01) {
    g.tex(`g(z) = \\mathbf{1}\\{z \\ge 0\\} = \\begin{cases} \\textcolor{${P.cyan}}{1}, & z \\ge 0 \\\\ \\textcolor{${P.coral}}{0}, & z < 0 \\end{cases}`, 960, 132, 34, 'formula', {color: P.white, a: stepEqIn, write: ease(stepEqIn), glow: 8});
  }

  // Smooth morph from Sigmoid (k = 1) -> ultra-steep step (k = 58) with smooth color crossfade
  const morphT = on(b, 'morph', 110);
  const [greenA, cyanA] = crossfade(morphT);
  const k = Math.exp(mix(0, Math.log(58), morphT));

  const curveFade = 1 - ease((morphT - 0.86) / 0.14);
  if (sigDraw > 0.01 && curveFade > 0.01) {
    if (greenA > 0.01) {
      drawCurve2D(g, ax, z => sigmoid(z, k), {
        steps: 140,
        color: P.green,
        st: 4.4,
        a: greenA * curveFade,
        t: sigDraw,
        glow: 12,
        main: true,
      });
    }
    if (cyanA > 0.01) {
      drawCurve2D(g, ax, z => sigmoid(z, k), {
        steps: 140,
        color: P.cyan,
        st: 4.4,
        a: cyanA * curveFade,
        t: 1,
        glow: 12,
        main: true,
      });
    }
  }

  // Sparse in-plot English entity label (phase-exclusive, zero bottom banner)
  if (sigEqA > 0.01) {
    g.text('Smooth Sigmoid', ax.px(-3.6), ax.py(0.84), 25, 'anchor', {
      color: P.green,
      a: sigEqA * 0.9,
      weight: 700,
    });
  }

  // Midpoint (0, 0.5) probe & asymptotic sliding beads during Sigmoid phase
  const midA = on(b, 'midPt', 36) * off(b, 'morph', 36);
  if (midA > 0.01) {
    drawRing(g, xZero, yHalf, 14, P.gold, {st: 2.6, a: midA, glow: 10});
    drawGlowDot(g, xZero, yHalf, 6, P.gold, {a: midA, glow: 12});
    g.tex(`(0,\\; 0.5)`, xZero + 84, yHalf - 28, 25, 'formula', {color: P.gold, a: midA});
  }

  const negSlide = on(b, 'focus', 70);
  const posSlide = on(b, 'posInf', 70);
  const asymOff = off(b, 'morph', 32);
  if (negSlide > 0.01 && asymOff > 0.01) {
    const zn = mix(-0.8, -5.2, negSlide);
    const yn = sigmoid(zn, 1);
    drawGlowDot(g, ax.px(zn), ax.py(yn), 7.5, P.lightCyan, {a: negSlide * asymOff, glow: 12});
    g.tex(`z \\to -\\infty \\Rightarrow 0`, ax.px(-4.1), yZero - 46, 24, 'formula', {
      color: P.lightCyan,
      a: negSlide * asymOff * 0.9,
    });
  }
  if (posSlide > 0.01 && asymOff > 0.01) {
    const zp = mix(0.8, 5.2, posSlide);
    const yp = sigmoid(zp, 1);
    drawGlowDot(g, ax.px(zp), ax.py(yp), 7.5, P.green, {a: posSlide * asymOff, glow: 12});
    g.tex(`z \\to +\\infty \\Rightarrow 1`, ax.px(4.1), yOne + 46, 24, 'formula', {
      color: P.green,
      a: posSlide * asymOff * 0.9,
    });
  }

  // Crisp textbook hard-threshold step pieces emerging seamlessly as morph completes
  const stepSolid = ease((morphT - 0.72) / 0.28);
  const gePulse = on(b, 'geZero', 36);
  const ltPulse = on(b, 'ltZero', 36);
  if (stepSolid > 0.01) {
    g.text('Hard Step', ax.px(-3.6), ax.py(0.84), 25, 'anchor', {
      color: P.cyan,
      a: stepSolid * 0.92,
      weight: 700,
    });
    g.text('0 / 1 Switch', ax.px(3.6), ax.py(0.20), 24, 'anchor', {
      color: P.gold,
      a: stepSolid * 0.88,
    });

    // Vertical dashed discontinuity line at z = 0
    g.line([xZero, yZero - 11, xZero, yOne + 11], P.gold, 2.2, stepSolid * 0.72, false, false, true, 6);
    // Lower ray (z < 0 -> 0) in cyan -> coral crossfade
    const [ltBase, ltHigh] = crossfade(ltPulse);
    if (ltBase > 0.01) {
      g.line([ax.x0, yZero, xZero - 11, yZero], P.cyan, 4.8, stepSolid * ltBase, false, true, false, 10);
    }
    if (ltHigh > 0.01) {
      g.line([ax.x0, yZero, xZero - 11, yZero], P.coral, 5.2, stepSolid * ltHigh, false, true, false, 14);
    }
    // Upper ray (z >= 0 -> 1) in cyan
    g.line([xZero + 10, yOne, ax.x1, yOne], P.cyan, 5.2, stepSolid, false, true, false, mix(10, 16, gePulse));
    // Open hollow circle at (0, 0) for strict z < 0
    g.dot(xZero, yZero, 9.5, P.bg, stepSolid);
    drawRing(g, xZero, yZero, 10, P.coral, {st: 3.2, a: stepSolid, glow: 8});
    // Solid glowing filled dot at (0, 1) for z >= 0
    drawRing(g, xZero, yOne, 15, P.gold, {st: 2.2, a: stepSolid * mix(0.45, 1.0, gePulse), glow: 12});
    drawGlowDot(g, xZero, yOne, 8.5, P.gold, {a: stepSolid, glow: 14});

    if (gePulse > 0.01) {
      g.tex(`z \\ge 0 \\;\\Longrightarrow\\; \\textcolor{${P.cyan}}{1}`, ax.px(3.2), yOne + 62, 28, 'formula', {
        color: P.white,
        a: gePulse,
        glow: 6,
      });
    }
    if (ltPulse > 0.01) {
      g.tex(`z < 0 \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{0}`, ax.px(-3.2), yZero - 62, 28, 'formula', {
        color: P.white,
        a: ltPulse,
        glow: 6,
      });
    }
  }
};

// ===========================================================================
// S03 · Archival Card #1: 300gsm Cotton-Paper Plate — Perceptron Update Rule
// Pure English + Fountain-Pen LaTeX + Watercolor Washes (PAPER_INK only, 0 CJK!)
// ===========================================================================
const s03PerceptronPaper: Draw = (g, b) => {
  const paperA = b.intro(0.55);

  // Museum-grade 300gsm warm cotton rag sheet (83.3% w x 83.6% h of 890, bottom y = 824)
  g.paper([160, 80, 1600, 744], paperA, 403);

  // Delicate archival margin watercolor washes (soft translucent pigment over cotton tooth)
  g.watercolor([182, 108, 12, 688], PAPER_INK.goldWash, {
    a: paperA * 0.34,
    t: onAt(b, 12, 54),
    style: 'bar',
    seed: 31,
  });

  // ---- Section 1: Perceptron Rule (Hypothesis) ----
  const hypA = on(b, 'hyp', 34);
  const hypW = on(b, 'hyp', 48);
  g.text('Perceptron Rule', 960, 124, 24, 'anchor', {
    color: PAPER_INK.sepia,
    a: paperA * mix(0.55, 1.0, hypA),
    weight: 700,
  });

  // Soft watercolor underlines highlighting z >= 0 and z < 0 cases on exact spoken cues
  const posBar = on(b, 'posCase', 32) * off(b, 'update', 36);
  const negBar = on(b, 'negCase', 32) * off(b, 'update', 36);
  if (posBar > 0.01) {
    g.watercolor([995, 198, 286, 18], PAPER_INK.prussianWash, {
      a: posBar * 0.42,
      t: posBar,
      style: 'underline',
      seed: 32,
    });
  }
  if (negBar > 0.01) {
    g.watercolor([995, 254, 286, 18], PAPER_INK.vermilionWash, {
      a: negBar * 0.42,
      t: negBar,
      style: 'underline',
      seed: 33,
    });
  }

  if (hypA > 0.01) {
    g.tex(`h_{\\textcolor{${PAPER_INK.ochre}}{\\theta}}(x) = g(\\textcolor{${PAPER_INK.ochre}}{\\theta}^T \\textcolor{${PAPER_INK.prussian}}{x}) = \\begin{cases} \\textcolor{${PAPER_INK.prussian}}{1}, & \\textcolor{${PAPER_INK.ochre}}{\\theta}^T \\textcolor{${PAPER_INK.prussian}}{x} \\ge 0 \\\\ \\textcolor{${PAPER_INK.vermilion}}{0}, & \\textcolor{${PAPER_INK.ochre}}{\\theta}^T \\textcolor{${PAPER_INK.prussian}}{x} < 0 \\end{cases}`, 960, 220, 36, 'formula', {color: PAPER_INK.carbon, a: hypA, write: hypW, ink: 'fountain'});
  }

  // Classical scholarly booktabs double rule #1
  g.booktabsRule(246, 1674, 314, PAPER_INK.faintRule, {
    a: paperA * 0.85,
    t: onAt(b, 18, 48),
    double: true,
    seed: 301,
  });

  // ---- Section 2: Hero Centerpiece — Update Law ----
  const updA = on(b, 'update', 34);
  const updW = on(b, 'update', 52);
  g.text('Update Law', 960, 356, 24, 'anchor', {
    color: PAPER_INK.ochre,
    a: paperA * mix(0.22, 1.0, updA),
    weight: 700,
  });

  // Warm ochre watercolor wash blooming behind the hero update equation
  if (updA > 0.01) {
    g.watercolor([490, 396, 940, 88], PAPER_INK.ochreWash, {
      a: updA * 0.24,
      t: updA,
      style: 'wash',
      seed: 34,
    });
    g.tex(`\\textcolor{${PAPER_INK.ochre}}{\\theta_j} := \\textcolor{${PAPER_INK.ochre}}{\\theta_j} + \\alpha \\Big(y^{(i)} - \\textcolor{${PAPER_INK.iris}}{h_\\theta(x^{(i)})}\\Big) \\textcolor{${PAPER_INK.prussian}}{x_j^{(i)}}`, 960, 440, 44, 'formula', {color: PAPER_INK.carbon, a: updA, write: updW, ink: 'fountain'});
  }

  // Scholarly single hairline divider #2
  g.booktabsRule(246, 1674, 514, PAPER_INK.faintRule, {
    a: paperA * 0.82,
    t: on(b, 'focus', 48),
    double: false,
    seed: 302,
  });

  // ---- Section 3: Shared Form — Three Minimalist Fountain-Pen Curve Glyphs ----
  const logFocusA = on(b, 'focus', 40);
  const cmpA = on(b, 'compare', 42);
  const midGlyphA = Math.max(logFocusA * 0.92, cmpA);
  const sideGlyphA = cmpA;

  if (midGlyphA > 0.01) {
    g.text('Shared Form', 960, 546, 22, 'anchor', {
      color: PAPER_INK.sepia,
      a: Math.max(logFocusA * 0.55, cmpA),
      weight: 700,
    });
  }

  const miniInkAxes = (cx: number, a: number, seedBase: number) => {
    if (a <= 0.01) return;
    g.inkLine([cx - 86, 654, cx + 86, 654], PAPER_INK.faintRule, {st: 1.5, a: a * 0.8, seed: seedBase, wobble: 0.35});
    g.inkLine([cx, 668, cx, 574], PAPER_INK.faintRule, {st: 1.5, a: a * 0.8, seed: seedBase + 1, wobble: 0.35});
  };

  // Glyph 1 (Left, cx = 440): Linear Regression
  if (sideGlyphA > 0.01) {
    g.watercolor([344, 570, 192, 102], PAPER_INK.prussianWash, {
      a: sideGlyphA * 0.16,
      t: sideGlyphA,
      style: 'wash',
      seed: 41,
    });
    miniInkAxes(440, sideGlyphA, 410);
    g.inkLine([368, 662, 512, 580], PAPER_INK.prussian, {
      st: 3.4,
      a: sideGlyphA,
      t: sideGlyphA,
      seed: 412,
      wobble: 0.45,
    });
    g.tex(`h_\\theta(x) = \\theta^T x`, 440, 710, 24, 'formula', {
      color: PAPER_INK.carbon,
      a: sideGlyphA,
      ink: 'fountain',
    });
    g.text('Linear', 440, 756, 22, 'anchor', {color: PAPER_INK.prussian, a: sideGlyphA, weight: 700});
  }

  // Glyph 2 (Center, cx = 960): Logistic Regression (appears at `focus` cue, full harmony at `compare`)
  if (midGlyphA > 0.01) {
    g.watercolor([864, 570, 192, 102], PAPER_INK.emeraldWash, {
      a: midGlyphA * 0.16,
      t: midGlyphA,
      style: 'wash',
      seed: 42,
    });
    miniInkAxes(960, midGlyphA, 420);
    g.inkBezier([882, 653], [948, 653], [972, 583], [1038, 583], PAPER_INK.emerald, {
      st: 3.4,
      a: midGlyphA,
      t: midGlyphA,
      seed: 422,
      wobble: 0.45,
    });
    g.tex(`h_\\theta(x) = \\frac{1}{1+e^{-\\theta^T x}}`, 960, 710, 23, 'formula', {
      color: PAPER_INK.carbon,
      a: midGlyphA,
      ink: 'fountain',
    });
    g.text('Logistic', 960, 756, 22, 'anchor', {color: PAPER_INK.emerald, a: midGlyphA, weight: 700});
  }

  // Glyph 3 (Right, cx = 1480): Perceptron Hard Step
  if (sideGlyphA > 0.01) {
    g.watercolor([1384, 570, 192, 102], PAPER_INK.ochreWash, {
      a: sideGlyphA * 0.2,
      t: sideGlyphA,
      style: 'wash',
      seed: 43,
    });
    miniInkAxes(1480, sideGlyphA, 430);
    g.inkLine([1402, 654, 1473, 654], PAPER_INK.vermilion, {
      st: 3.4,
      a: sideGlyphA,
      t: sideGlyphA,
      seed: 432,
      wobble: 0.4,
    });
    g.inkLine([1487, 584, 1558, 584], PAPER_INK.ochre, {
      st: 3.4,
      a: sideGlyphA,
      t: sideGlyphA,
      seed: 433,
      wobble: 0.4,
    });
    g.inkLine([1480, 646, 1480, 591], PAPER_INK.faintRule, {
      st: 1.5,
      a: sideGlyphA * 0.72,
      dashed: true,
      seed: 434,
      wobble: 0.3,
    });
    // Hollow ring over cotton rag (never white fill on multiply!) + solid ink dot at (0, 1)
    drawRing(g, 1480, 654, 5.5, PAPER_INK.vermilion, {st: 2.2, a: sideGlyphA, glow: 0});
    g.dot(1480, 584, 5.5, PAPER_INK.ochre, sideGlyphA);
    g.tex(`h_\\theta(x) = \\mathbf{1}\\{\\theta^T x \\ge 0\\}`, 1480, 710, 23, 'formula', {
      color: PAPER_INK.carbon,
      a: sideGlyphA,
      ink: 'fountain',
    });
    g.text('Perceptron', 1480, 756, 22, 'anchor', {color: PAPER_INK.ochre, a: sideGlyphA, weight: 700});
  }

  // Minimal archival provenance citation (bottom right inside cotton paper)
  g.text('Ma & Ng, CS229 Notes §2.2', 1724, 798, 19, 'source', {
    color: PAPER_INK.sepia,
    a: paperA * 0.88,
    align: 'right',
  });
};

// ===========================================================================
// S04 · Three Discrete Error Cases: 0, +1, -1
// ===========================================================================
const s04ThreeErrorCases: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Top focal equation highlighting the scalar difference factor
  const diffHi = on(b, 'diff', 36);
  const eqWrite = onAt(b, 14, 50);
  const eqA = onAt(b, 14, 24);
  if (eqA > 0.01) {
    g.tex(`\\theta := \\theta + \\alpha \\textcolor{${P.gold}}{\\Big(y^{(i)} - h_\\theta(x^{(i)})\\Big)} x^{(i)}`, 960, 128, 46, 'formula', {color: P.white, a: eqA, write: eqWrite, glow: mix(4, 12, diffHi)});
  }

  // Binary domain note
  const domA = on(b, 'domains', 36);
  if (domA > 0.01) {
    g.tex(`y^{(i)} \\in \\{0, 1\\}, \\quad h_\\theta(x^{(i)}) \\in \\{0, 1\\} \\quad\\Longrightarrow\\quad y^{(i)} - h_\\theta(x^{(i)}) \\in \\{0,\\; +1,\\; -1\\}`, 960, 212, 27, 'formula', {color: P.gloss, a: domA * 0.92});
  }

  // Three luminous branches fanning cleanly from center formula to the three open columns
  const fanT = on(b, 'three', 48);
  const c0On = on(b, 'focus', 36);
  const c1On = on(b, 'plusOne', 36);
  const c2On = on(b, 'minusOne', 36);
  const allLift = onAt(b, 2040, 48); // harmonious triad on final reading window

  const colA0 = mix(0.28, 1.0, c0On) * mix(1.0, 0.44, c1On * (1 - allLift));
  const colA1 = mix(0.24, 1.0, c1On) * mix(1.0, 0.48, c2On * (1 - allLift));
  const colA2 = mix(0.24, 1.0, c2On);

  const cols = [
    {cx: 360, a: fanT * colA0, col1: P.axis, col2: P.gloss},
    {cx: 960, a: fanT * colA1, col1: P.cyan, col2: P.green},
    {cx: 1560, a: fanT * colA2, col1: P.orange, col2: P.coral},
  ];

  // Connecting Bezier stems
  if (fanT > 0.01) {
    g.bezier([960, 248], [960, 292], [360, 274], [360, 326], P.gloss, {
      st: 2.2,
      a: fanT * colA0 * 0.72,
      t: fanT,
      main: true,
    });
    g.bezier([960, 248], [960, 286], [960, 300], [960, 326], P.green, {
      st: 2.4,
      a: fanT * colA1 * 0.85,
      t: fanT,
      glow: 8,
      main: true,
    });
    g.bezier([960, 248], [960, 292], [1560, 274], [1560, 326], P.coral, {
      st: 2.4,
      a: fanT * colA2 * 0.85,
      t: fanT,
      glow: 8,
      main: true,
    });
  }

  // Borderless subtle gradient accent bands (NO box borders, NO g.glass)
  for (const c of cols) {
    if (c.a > 0.01) {
      g.gradRect([c.cx - 210, 332, 420, 10], c.col1, c.col2, {
        line: c.col2,
        st: 1,
        a: c.a,
        glow: 10,
        main: true,
      });
    }
  }

  // Column 1: Case 0 (Correct -> No Move)
  const a0 = cols[0].a;
  if (a0 > 0.01) {
    g.tex(`0`, 360, 430, 78, 'number', {color: P.gloss, a: a0});
    g.tex(`y^{(i)} = h_\\theta(x^{(i)})`, 360, 516, 27, 'formula', {color: P.white, a: a0 * 0.9});
    g.line([230, 598, 490, 598], P.axis, 2.2, a0 * 0.65, false, true);
    drawGlowDot(g, 360, 598, 8, P.gloss, {a: a0, glow: 6, main: true});
    g.tex(`\\theta := \\theta`, 360, 686, 34, 'formula', {color: P.gloss, a: a0});
    g.text('0 · No Move', 360, 774, 24, 'anchor', {color: P.gloss, a: a0, weight: 700});
  }

  // Column 2: Case +1 (False Negative -> Add alpha x)
  const a1 = cols[1].a;
  if (a1 > 0.01) {
    const push1 = on(b, 'plusOne', 54);
    g.tex(`+1`, 960, 430, 78, 'number', {color: P.green, a: a1, glow: 12});
    g.tex(`y^{(i)} = 1,\\; h_\\theta(x^{(i)}) = 0`, 960, 516, 27, 'formula', {color: P.white, a: a1 * 0.92});
    g.line([830, 598, 1090, 598], P.axis, 1.6, a1 * 0.45);
    drawGlowDot(g, 895, 598, 6.5, P.gold, {a: a1, glow: 8});
    const tip1 = mix(905, 1075, push1);
    g.line([895, 598, tip1, 598], P.green, 4.6, a1, push1 > 0.15, true, false, 12);
    g.tex(`\\theta := \\theta \\textcolor{${P.green}}{+ \\alpha x^{(i)}}`, 960, 686, 34, 'formula', {
      color: P.white,
      a: a1,
      glow: 6,
    });
    g.text('+1 · Add αx', 960, 774, 24, 'anchor', {color: P.green, a: a1, weight: 700});
  }

  // Column 3: Case -1 (False Positive -> Subtract alpha x)
  const a2 = cols[2].a;
  if (a2 > 0.01) {
    const pull2 = on(b, 'minusOne', 54);
    g.tex(`-1`, 1560, 430, 78, 'number', {color: P.coral, a: a2, glow: 12});
    g.tex(`y^{(i)} = 0,\\; h_\\theta(x^{(i)}) = 1`, 1560, 516, 27, 'formula', {color: P.white, a: a2 * 0.92});
    g.line([1430, 598, 1690, 598], P.axis, 1.6, a2 * 0.45);
    drawGlowDot(g, 1625, 598, 6.5, P.gold, {a: a2, glow: 8});
    const tip2 = mix(1615, 1445, pull2);
    g.line([1625, 598, tip2, 598], P.coral, 4.6, a2, pull2 > 0.15, true, false, 12);
    g.tex(`\\theta := \\theta \\textcolor{${P.coral}}{- \\alpha x^{(i)}}`, 1560, 686, 34, 'formula', {
      color: P.white,
      a: a2,
      glow: 6,
    });
    g.text('−1 · Subtract αx', 1560, 774, 24, 'anchor', {color: P.coral, a: a2, weight: 700});
  }

  // Subtle horizontal anchor band before fanT expands
  if (fanT < 0.05 && intro > 0.01) {
    g.gradRect([750, 332, 420, 4], P.gold, P.cyan, {a: intro * 0.25, main: true});
  }
};

// ===========================================================================
// S05 · 3D Rotating Perceptron Hyperplane & Normal Vector (Flagship 3D #1)
// ===========================================================================
const s05Hyperplane3D: Draw = (g, b) => {
  const intro = b.intro(0.55);

  // Smooth orbital 3D camera settling cleanly 140 frames before end (zero pitch sine wobble)
  const orbitT = ease(b.frame / (b.row.frames - 140));
  const yaw = mix(-0.76, -0.34, orbitT);
  const cam = makeCam3D({yaw, pitch: 0.37, dist: 6.2, cx: 790, cy: 468, scale: 900});

  // Base reference grid & centered 3D feature axes
  drawGrid3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.55, 1.55],
    z: -0.96,
    stepX: 0.583,
    stepY: 0.517,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.22,
    borderAlpha: intro * 0.48,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.55, 1.55],
    zRange: [-0.96, 1.42],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: intro * 0.68,
    st: 1.8,
    main: true,
  });

  // Axis tip labels
  const pxTip = cam.project([1.92, 0, 0]);
  const pyTip = cam.project([0, 1.72, 0]);
  const pzTip = cam.project([0, 0, 1.56]);
  if (pxTip.visible) g.tex(`x_1`, pxTip.x, pxTip.y, 24, 'formula', {color: P.gloss, a: intro * 0.85});
  if (pyTip.visible) g.tex(`x_2`, pyTip.x, pyTip.y, 24, 'formula', {color: P.gloss, a: intro * 0.85});
  if (pzTip.visible) g.tex(`x_3`, pzTip.x, pzTip.y, 24, 'formula', {color: P.gloss, a: intro * 0.85});

  const posA = on(b, 'posSamples', 42);
  const negA = on(b, 'negSamples', 42);
  const planeA = on(b, 'plane', 54);
  const posHalfA = on(b, 'posHalf', 40);
  const negHalfA = on(b, 'negHalf', 40);
  const orthoA = on(b, 'ortho', 42);
  const normA = on(b, 'normal', 48);

  // Depth-sort samples into behind-plane and in-front-of-plane buckets relative to origin depth
  const originDepth = cam.project([0, 0, 0]).depth;
  const projectedSamples = SAMPLES_3D_S5.map(s => ({
    s,
    p: cam.project(s.pos),
  })).filter(it => it.p.visible);

  const drawSample = (item: (typeof projectedSamples)[number]) => {
    const a = item.s.label === 1 ? posA : negA;
    if (a <= 0.01) return;
    const persp = clamp(5.5 / item.p.depth);
    const sz = mix(7.5, 11.5, persp);
    if (item.s.label === 1) {
      drawSquareMarker(g, item.p.x, item.p.y, sz, P.cyan, {
        a,
        glow: mix(8, 15, posHalfA),
        fillAlpha: 0.3,
        main: true,
      });
    } else {
      drawRing(g, item.p.x, item.p.y, sz * 1.05, P.coral, {
        st: 3.2,
        a,
        glow: mix(8, 15, negHalfA),
        main: true,
      });
    }
  };

  for (const it of projectedSamples.filter(x => x.p.depth >= originDepth).sort((a, c) => c.p.depth - a.p.depth)) {
    drawSample(it);
  }

  // Translucent glowing 3D decision hyperplane theta^T x = 0
  if (planeA > 0.01) {
    drawHyperplane3D(g, cam, HYPERPLANE_NORMAL_S5, 1.56, {
      color: P.gold,
      color2: P.cyan,
      wireColor: P.gold,
      a: planeA * 0.42,
      borderA: planeA * 0.94,
      nu: 14,
      nv: 14,
      main: true,
    });
  }

  for (const it of projectedSamples.filter(x => x.p.depth < originDepth).sort((a, c) => c.p.depth - a.p.depth)) {
    drawSample(it);
  }

  // In-plane vector proving orthogonality (theta^T v = 0) + crisp 90-degree 3D bracket
  const {n, u} = planeBasis(HYPERPLANE_NORMAL_S5);
  if (orthoA > 0.01) {
    const vInPlane = v3Scale(u, 1.08);
    drawArrow3D(g, cam, [0, 0, 0], vInPlane, P.lightCyan, {
      st: 3.0,
      a: orthoA * 0.88,
      glow: 8,
      dashed: true,
      t: orthoA,
    });
    drawRightAngle3D(g, cam, [0, 0, 0], u, n, 0.28, P.gold, orthoA * normA);
    const pMid = cam.project(v3Add(v3Scale(u, 0.46), v3Scale(n, 0.24)));
    if (pMid.visible && normA > 0.01) {
      g.tex(`90^\\circ`, pMid.x + 14, pMid.y, 22, 'formula', {color: P.gold, a: orthoA * normA});
    }
  }

  // Luminous gold 3D Normal Vector theta rising perpendicularly from hyperplane
  if (normA > 0.01) {
    const tip3 = v3Scale(n, 1.48);
    drawArrow3D(g, cam, [0, 0, 0], tip3, P.gold, {st: 4.8, a: normA, glow: 16, t: normA, main: true});
    const pTip = cam.project(v3Scale(n, 1.66));
    if (pTip.visible) {
      g.tex(`\\textcolor{${P.gold}}{\\theta}`, pTip.x + 16, pTip.y - 6, 38, 'formula', {
        color: P.gold,
        a: normA,
        glow: 10,
      });
    }
  }

  // Top floating unified equation
  if (planeA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x} = 0 \\qquad (\\textcolor{${P.gold}}{\\theta} \\perp \\text{Hyperplane})`, 960, 92, 36, 'formula', {color: P.white, a: planeA, write: on(b, 'plane', 48), glow: 8});
  }

  // Right-side ultra-sparse borderless key (zero bottom banner)
  if (posHalfA > 0.01) {
    g.text('Half-Spaces', 1585, 224, 24, 'anchor', {color: P.gloss, a: posHalfA * 0.85, weight: 700});
    drawSquareMarker(g, 1468, 306, 10, P.cyan, {a: posHalfA, glow: 10, main: true});
    g.tex(`\\textcolor{${P.cyan}}{\\theta^T x > 0}\\; (y = 1)`, 1498, 306, 27, 'formula', {
      color: P.white,
      a: posHalfA,
      align: 'left',
    });
  }
  if (planeA > 0.01) {
    g.line([1454, 456, 1484, 456], P.gold, 3.4, planeA, false, true, false, 8);
    g.tex(`\\textcolor{${P.gold}}{\\theta^T x = 0}`, 1498, 456, 27, 'formula', {
      color: P.gold,
      a: planeA,
      align: 'left',
    });
  }
  if (negHalfA > 0.01) {
    drawRing(g, 1468, 606, 10.5, P.coral, {st: 3.0, a: negHalfA, glow: 10, main: true});
    g.tex(`\\textcolor{${P.coral}}{\\theta^T x < 0}\\; (y = 0)`, 1498, 606, 27, 'formula', {
      color: P.white,
      a: negHalfA,
      align: 'left',
    });
  }
  if (normA > 0.01) {
    g.text('Normal θ', 1585, 706, 25, 'anchor', {color: P.gold, a: normA, weight: 700});
  }
};

// ===========================================================================
// S06 · 3D Vector Addition theta' = theta + alpha x Pivoting Hyperplane
// ===========================================================================
const s06VectorRotation3D: Draw = (g, b) => {
  const intro = b.intro(0.5);

  // Smooth orbital camera settling cleanly 140 frames before scene end
  const yaw = mix(-0.56, -0.34, ease(b.frame / (b.row.frames - 140)));
  const cam = makeCam3D({yaw, pitch: 0.48, dist: 6.2, cx: 775, cy: 468, scale: 900});

  const newA = on(b, 'newSample', 40);
  const misA = on(b, 'misclass', 36);
  const addA = on(b, 'addVec', 40);
  const alphaGrow = on(b, 'focus', 68);
  const primeGrow = on(b, 'thetaPrime', 58);
  const angleA = on(b, 'angleShrink', 46);
  const rotT = on(b, 'snapAcross', 120);

  // Live interpolated normal & dot product
  const curTheta = v3Mix(THETA_OLD_S6, THETA_NEW_S6, rotT);
  const curNorm = v3Norm(curTheta);
  const oldNorm = v3Norm(THETA_OLD_S6);
  const liveDot = v3Dot(curTheta, X_NEW_S6);
  const cosAng = clamp((v3Dot(curTheta, X_NEW_S6) / (v3Len(curTheta) * v3Len(X_NEW_S6)) + 1) * 0.5);
  const liveDeg = (Math.acos(Math.max(-1, Math.min(1, cosAng * 2 - 1))) * 180) / Math.PI;

  // Base reference grid & 3D axes
  drawGrid3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.5, 1.5],
    z: -0.96,
    stepX: 0.567,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.2,
    borderAlpha: intro * 0.42,
    st: 1.0,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.5, 1.5],
    zRange: [-0.96, 1.44],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: intro * 0.55,
    st: 1.6,
    main: true,
  });

  // Subtle background samples so new misclassified square x commands focus
  for (const s of BG_SAMPLES_S6) {
    const pr = cam.project(s.pos);
    if (!pr.visible) continue;
    if (s.label === 1) {
      drawSquareMarker(g, pr.x, pr.y, 7, P.cyan, {a: intro * 0.42, glow: 4});
    } else {
      drawRing(g, pr.x, pr.y, 7.5, P.coral, {st: 2.2, a: intro * 0.42, glow: 4});
    }
  }

  // Ghost wireframe of old hyperplane once pivot begins
  if (rotT > 0.04) {
    drawHyperplane3D(g, cam, oldNorm, 1.32, {
      color: P.gold,
      wireColor: P.axis,
      a: 0,
      borderA: rotT * 0.38,
      main: false,
    });
  }

  // Live rotating translucent hyperplane smoothly pivoting across xNew (gold -> green crossfade)
  const [goldPlaneA, greenPlaneA] = crossfade(rotT);
  if (goldPlaneA > 0.01) {
    drawHyperplane3D(g, cam, curNorm, 1.34, {
      color: P.gold,
      color2: P.cyan,
      wireColor: P.gold,
      a: intro * 0.36 * goldPlaneA,
      borderA: intro * 0.9 * goldPlaneA,
      nu: 12,
      nv: 12,
      main: true,
    });
  }
  if (greenPlaneA > 0.01) {
    drawHyperplane3D(g, cam, curNorm, 1.34, {
      color: P.green,
      color2: P.cyan,
      wireColor: P.green,
      a: intro * 0.38 * greenPlaneA,
      borderA: intro * 0.94 * greenPlaneA,
      nu: 12,
      nv: 12,
      main: true,
    });
  }

  // New misclassified positive square sample x
  const pxNew = cam.project(X_NEW_S6);
  if (newA > 0.01 && pxNew.visible) {
    drawArrow3D(g, cam, [0, 0, 0], X_NEW_S6, P.cyan, {
      st: 3.0,
      a: newA * 0.85,
      dashed: true,
      glow: 8,
      t: newA,
    });
    drawSquareMarker(g, pxNew.x, pxNew.y, 12, P.cyan, {a: newA, glow: 14, fillAlpha: 0.4, main: true});
    g.tex(`\\textcolor{${P.cyan}}{x}\\;(y=1)`, pxNew.x + 34, pxNew.y + 4, 26, 'formula', {
      color: P.white,
      a: newA,
      align: 'left',
    });

    // Smooth coral error ring -> emerald confirmed halo (deterministic radius, zero idle sine pulse!)
    const fixT = ease((rotT - 0.32) / 0.44);
    const [warnA, okA] = crossfade(fixT);
    const warnR = mix(24, 21, fixT);
    if (misA * warnA > 0.01) {
      drawRing(g, pxNew.x, pxNew.y, warnR, P.coral, {st: 3.2, a: misA * warnA, glow: 14});
    }
    if (misA * okA > 0.01) {
      drawRing(g, pxNew.x, pxNew.y, 21, P.green, {st: 3.4, a: misA * okA, glow: 14});
    }
  }

  // Old normal vector theta (gold, softly dimming once theta' takes over)
  const oldVecA = intro * mix(1.0, 0.48, rotT);
  drawArrow3D(g, cam, [0, 0, 0], THETA_OLD_S6, P.gold, {st: 4.4, a: oldVecA, glow: 12, main: true});
  const pOldTip = cam.project(v3Scale(THETA_OLD_S6, 1.16));
  if (pOldTip.visible) {
    g.tex(`\\textcolor{${P.gold}}{\\theta}`, pOldTip.x - 24, pOldTip.y - 8, 32, 'formula', {
      color: P.gold,
      a: oldVecA,
    });
  }

  // Cyan increment vector +alpha x attached tip-to-tail at THETA_OLD_S6
  if (alphaGrow > 0.01) {
    const tipSum = v3Add(THETA_OLD_S6, ALPHA_X_S6);
    drawArrow3D(g, cam, THETA_OLD_S6, tipSum, P.cyan, {
      st: 4.0,
      a: alphaGrow,
      glow: 12,
      t: alphaGrow,
      main: true,
    });
    const pMidAlpha = cam.project(v3Mix(THETA_OLD_S6, tipSum, 0.5));
    if (pMidAlpha.visible) {
      g.tex(`\\textcolor{${P.cyan}}{+\\alpha x}`, pMidAlpha.x - 18, pMidAlpha.y - 52, 28, 'formula', {
        color: P.cyan,
        a: alphaGrow,
      });
    }
  }

  // Green resultant normal vector theta' = theta + alpha x
  if (primeGrow > 0.01) {
    drawArrow3D(g, cam, [0, 0, 0], THETA_NEW_S6, P.green, {
      st: 4.8,
      a: primeGrow,
      glow: 16,
      t: primeGrow,
      main: true,
    });
    const pNewTip = cam.project(v3Scale(THETA_NEW_S6, 1.13));
    if (pNewTip.visible) {
      g.tex(`\\textcolor{${P.green}}{\\theta'}`, pNewTip.x + 20, pNewTip.y - 10, 34, 'formula', {
        color: P.green,
        a: primeGrow,
        glow: 10,
      });
    }
  }

  // Angle shrinking arcs (obtuse coral -> acute green)
  if (angleA > 0.01) {
    drawAngleArc3D(g, cam, [0, 0, 0], THETA_OLD_S6, X_NEW_S6, 0.55, P.coral, {
      a: angleA * mix(0.85, 0.25, rotT),
      st: 2.4,
      glow: 8,
    });
    drawAngleArc3D(g, cam, [0, 0, 0], THETA_NEW_S6, X_NEW_S6, 0.42, P.green, {
      a: angleA * 0.95,
      st: 3.0,
      glow: 10,
    });
  }

  // Top floating unified update equation
  if (addA > 0.01) {
    g.tex(`\\textcolor{${P.green}}{\\theta'} = \\textcolor{${P.gold}}{\\theta} + \\textcolor{${P.cyan}}{\\alpha x}`, 960, 92, 44, 'formula', {
      color: P.white,
      a: addA,
      write: on(b, 'addVec', 48),
      glow: 8,
    });
  }

  // Right-side clean borderless dot-product & angle gauge
  const gaugeA = newA;
  if (gaugeA > 0.01) {
    const gx = 1585;
    const [stepLblOut, pivotLblIn] = phaseSwap(rotT);
    if (stepLblOut > 0.01) {
      g.text('Online Step', gx, 232, 24, 'anchor', {color: P.gold, a: gaugeA * stepLblOut, weight: 700});
    }
    if (pivotLblIn > 0.01) {
      g.text('Plane Pivots', gx, 232, 24, 'anchor', {color: P.green, a: gaugeA * pivotLblIn, weight: 700});
    }

    g.tex(`\\theta^T x`, gx, 330, 30, 'formula', {color: P.gloss, a: gaugeA});
    const signStr = liveDot >= 0 ? `+${liveDot.toFixed(2)}` : `${liveDot.toFixed(2)}`;
    const signT = ease((liveDot + 0.15) / 0.3);
    const [negC, posC] = crossfade(signT);
    if (negC > 0.01) {
      g.text(signStr, gx, 396, 46, 'number', {color: P.coral, a: gaugeA * negC, weight: 700});
    }
    if (posC > 0.01) {
      g.text(signStr, gx, 396, 46, 'number', {color: P.green, a: gaugeA * posC, weight: 700});
    }

    // Horizontal signed balance bar around zero tick
    g.line([1455, 456, 1715, 456], P.axis, 2.2, gaugeA * 0.7, false, true);
    g.line([1585, 442, 1585, 470], P.white, 2.0, gaugeA * 0.75, false, true);
    const barEnd = 1585 + clamp((liveDot + 0.8) / 1.6) * 240 - 120;
    const xL = Math.min(1585, barEnd);
    const wBar = Math.max(2, Math.abs(barEnd - 1585));
    if (negC > 0.01) {
      g.gradRect([xL, 449, wBar, 14], P.coral, P.orange, {line: P.coral, st: 1, a: gaugeA * negC, glow: 8});
    }
    if (posC > 0.01) {
      g.gradRect([xL, 449, wBar, 14], P.cyan, P.green, {line: P.green, st: 1, a: gaugeA * posC, glow: 8});
    }

    // Live angle readout
    g.tex(`\\angle(\\theta, x)`, gx, 536, 28, 'formula', {color: P.gloss, a: gaugeA});
    const degStr = `${liveDeg.toFixed(0)}°`;
    if (negC > 0.01) {
      g.text(degStr, gx, 594, 38, 'number', {color: P.coral, a: gaugeA * negC});
    }
    if (posC > 0.01) {
      g.text(degStr, gx, 594, 38, 'number', {color: P.green, a: gaugeA * posC});
    }
  }
};

// ===========================================================================
// S07 · Q#1 Question Scene: Angle Intuition -> XOR Non-Separable Puzzle
// CRITICAL: Keep y > 756 COMPLETELY SPOTLESS for 180f #FFD43B ring at (960, 831)!
// Visual settles completely by f = 2240 (0 shimmer during speech end & 180f hold!)
// ===========================================================================
const s07XorQuestion: Draw = (g, b) => {
  const intro = b.intro(0.5);

  const cx = 960;
  const cy = 468;
  const unit = 172;
  const toScreen = (x: number, y: number): Point => [cx + x * unit, cy - y * unit];

  // Clean centered 2D axes strictly bounded in y ∈ [190, 742] -> leaves (960, 831..843) spotless!
  g.line([cx - 500, cy, cx + 500, cy], P.axis, 2.0, intro * 0.72, true, true);
  g.line([cx, cy + 256, cx, cy - 262], P.axis, 2.0, intro * 0.72, true, true);
  g.tex(`x_1`, cx + 526, cy, 24, 'formula', {color: P.gloss, a: intro * 0.85});
  g.tex(`x_2`, cx, cy - 280, 24, 'formula', {color: P.gloss, a: intro * 0.85});

  // Phase A1 (0..focus): Dot product acute/obtuse angle intuition
  // Phase A2 (focus..xor): Linearly separable cloud converges cleanly
  // Phase B (xor..speechEnd + 180f hold): Classic 4-point XOR diagonal puzzle!
  const [angleOut, sepIn] = phaseSwap(on(b, 'focus', 70));
  const [sepOut, xorIn] = phaseSwap(on(b, 'xor', 78));

  const anglePhaseA = intro * angleOut;
  const sepPhaseA = sepIn * sepOut;
  const xorPhaseA = xorIn;

  // ---- Phase A1: Acute vs Obtuse Dot-Product Intuition ----
  if (anglePhaseA > 0.01) {
    g.text('Dot-Product Angle', 500, 128, 26, 'anchor', {color: P.gold, a: anglePhaseA, weight: 700});

    const thetaAng = Math.PI * 0.25;
    const lineAng = thetaAng - Math.PI * 0.5;
    const lx = Math.cos(lineAng) * 280;
    const ly = -Math.sin(lineAng) * 280;
    g.line([cx - lx, cy - ly, cx + lx, cy + ly], P.gold, 3.4, anglePhaseA, false, true, false, 10);

    // Gold normal vector theta
    const tx = cx + Math.cos(thetaAng) * 165;
    const ty = cy - Math.sin(thetaAng) * 165;
    g.line([cx, cy, tx, ty], P.gold, 4.4, anglePhaseA, true, true, false, 12);
    g.tex(`\\textcolor{${P.gold}}{\\theta}`, tx + 22, ty - 14, 30, 'formula', {color: P.gold, a: anglePhaseA});

    // Acute positive sample x+ (< 90 deg -> dot > 0)
    const acuteA = on(b, 'acute', 36) * anglePhaseA;
    if (acuteA > 0.01) {
      const aPlus = Math.PI * 0.08;
      const xp = cx + Math.cos(aPlus) * 205;
      const yp = cy - Math.sin(aPlus) * 205;
      g.line([cx, cy, xp, yp], P.cyan, 3.0, acuteA, true, false, false, 8);
      drawSquareMarker(g, xp, yp, 10, P.cyan, {a: acuteA, glow: 10});
      const arcPts: Point[] = [];
      for (let i = 0; i <= 20; i++) {
        const ang = mix(aPlus, thetaAng, i / 20);
        arcPts.push([cx + Math.cos(ang) * 76, cy - Math.sin(ang) * 76]);
      }
      g.path(arcPts, P.cyan, 2.8, acuteA, false, false, 8);
      g.tex(`\\angle < 90^\\circ \\;\\Rightarrow\\; \\textcolor{${P.cyan}}{\\theta^T x > 0}`, 1440, 320, 28, 'formula', {
        color: P.white,
        a: acuteA,
      });
    }

    // Obtuse negative sample x- (> 90 deg -> dot < 0)
    const obtuseA = on(b, 'obtuse', 36) * anglePhaseA;
    if (obtuseA > 0.01) {
      const aMinus = -Math.PI * 0.56;
      const xm = cx + Math.cos(aMinus) * 195;
      const ym = cy - Math.sin(aMinus) * 195;
      g.line([cx, cy, xm, ym], P.coral, 3.0, obtuseA, true, false, false, 8);
      drawRing(g, xm, ym, 11, P.coral, {st: 3.2, a: obtuseA, glow: 10});
      const arcPts: Point[] = [];
      for (let i = 0; i <= 24; i++) {
        const ang = mix(thetaAng, aMinus, i / 24);
        arcPts.push([cx + Math.cos(ang) * 58, cy - Math.sin(ang) * 58]);
      }
      g.path(arcPts, P.coral, 2.8, obtuseA, false, false, 8);
      g.tex(`\\angle > 90^\\circ \\;\\Rightarrow\\; \\textcolor{${P.coral}}{\\theta^T x < 0}`, 1440, 595, 28, 'formula', {
        color: P.white,
        a: obtuseA,
      });
    }
  }

  // ---- Phase A2: Linearly Separable Cloud (Converges Cleanly) ----
  if (sepPhaseA > 0.01) {
    for (const pt of SEPARABLE_2D_S7) {
      const [sx, sy] = toScreen(pt.x, pt.y);
      if (pt.label === 1) {
        drawSquareMarker(g, sx, sy, 10, P.cyan, {a: sepPhaseA, glow: 10, main: true});
      } else {
        drawRing(g, sx, sy, 10.5, P.coral, {st: 3.2, a: sepPhaseA, glow: 10, main: true});
      }
    }
    const settleT = on(b, 'focus', 170, 36);
    const sepTheta = mix(0.25, Math.PI * 0.25, settleT) + 0.16 * Math.sin(settleT * Math.PI * 3) * (1 - settleT);
    const lineAng = sepTheta - Math.PI * 0.5;
    const lx = Math.cos(lineAng) * 300;
    const ly = -Math.sin(lineAng) * 300;
    const [goldSep, greenSep] = crossfade(ease((settleT - 0.65) / 0.35));
    if (goldSep > 0.01) {
      g.line([cx - lx, cy - ly, cx + lx, cy + ly], P.gold, 3.6, sepPhaseA * goldSep, false, true, false, 10);
    }
    if (greenSep > 0.01) {
      g.line([cx - lx, cy - ly, cx + lx, cy + ly], P.green, 4.0, sepPhaseA * greenSep, false, true, false, 14);
    }
    g.text('Linearly Separable', 960, 122, 26, 'anchor', {color: P.green, a: sepPhaseA, weight: 700});
  }

  // ---- Phase B: Iconic 4-Point XOR Non-Separable Puzzle ----
  if (xorPhaseA > 0.01) {
    // Rocking golden trial line sweeps across XOR points during [1752..2240],
    // settling completely at f = 2240 (125f before speechEnd = 2365) so 180f hold has maxDelta = 0!
    const tSweep = clamp((b.frame - 1752) / (2240 - 1752));
    const trialNormalAng = 2.08 + 0.64 * Math.sin(tSweep * Math.PI * 3.05);
    const lineAng = trialNormalAng - Math.PI * 0.5;
    const lx = Math.cos(lineAng) * 310;
    const ly = -Math.sin(lineAng) * 310;
    const nx = Math.cos(trialNormalAng);
    const ny = Math.sin(trialNormalAng);

    // Subtle shaded positive half-plane wedge strictly clamped above y = 742
    const polyPts: Point[] = [
      [cx - lx, cy - ly],
      [cx + lx, cy + ly],
      [cx + lx + nx * 116, cy + ly - ny * 116],
      [cx - lx + nx * 116, cy - ly - ny * 116],
    ];
    const clampedPoly: Point[] = polyPts.map(([px, py]) => [
      Math.max(540, Math.min(1380, px)),
      Math.max(202, Math.min(742, py)),
    ]);
    g.poly(clampedPoly, {fill: P.gold, a: xorPhaseA * 0.8, fillAlpha: 0.08, main: false});

    // Golden decision line & normal arrow
    g.line([cx - lx, cy - ly, cx + lx, cy + ly], P.gold, 4.0, xorPhaseA, false, true, false, 14);
    g.line([cx, cy, cx + nx * 116, cy - ny * 116], P.gold, 3.6, xorPhaseA, true, true, false, 10);
    g.tex(`\\textcolor{${P.gold}}{\\theta}`, cx + nx * 142 + 14, cy - ny * 142 - 4, 28, 'formula', {
      color: P.gold,
      a: xorPhaseA,
    });

    // Four bold XOR diagonal points with smooth conflict aura whenever misclassified
    for (const pt of XOR_2D) {
      const [sx, sy] = toScreen(pt.x, pt.y);
      const score = nx * pt.x + ny * pt.y;
      const misMargin = pt.label === 1 ? -score : score;
      const errGlow = ease((misMargin + 0.08) / 0.25);

      if (errGlow > 0.01) {
        drawRing(g, sx, sy, 28, P.coral, {st: 3.0, a: xorPhaseA * errGlow * 0.9, glow: 14});
      }
      if (pt.label === 1) {
        drawSquareMarker(g, sx, sy, 14, P.cyan, {a: xorPhaseA, glow: 12, fillAlpha: 0.36, main: true});
      } else {
        drawRing(g, sx, sy, 15, P.coral, {st: 3.8, a: xorPhaseA, glow: 12, main: true});
      }
    }

    // Crisp ultra-minimal pure-English question prompt at top (zero overlap with axes y >= 190)
    const askA = on(b, 'ask', 40);
    if (askA > 0.01) {
      g.text('Will it stop updating?', 960, 92, 38, 'question', {
        color: P.gold,
        a: askA,
        weight: 700,
      });
      g.text('XOR Pattern · Pause & Think', 960, 142, 22, 'anchor', {
        color: P.cyan,
        a: askA * 0.9,
      });
    } else {
      g.text('XOR Pattern', 960, 122, 26, 'anchor', {
        color: P.gold,
        a: xorPhaseA,
        weight: 700,
      });
    }

    // Clean right-side minimal key (y ∈ [415, 478], far from bottom countdown and x1 tip)
    drawSquareMarker(g, 1575, 415, 10, P.cyan, {a: xorPhaseA, glow: 8, main: true});
    g.tex(`y = 1`, 1605, 415, 26, 'formula', {color: P.cyan, a: xorPhaseA, align: 'left'});
    drawRing(g, 1575, 478, 10.5, P.coral, {st: 3.0, a: xorPhaseA, glow: 8, main: true});
    g.tex(`y = 0`, 1605, 478, 26, 'formula', {color: P.coral, a: xorPhaseA, align: 'left'});
  }
  // NOTE: y = 758..890 intentionally 100% pure black velvet for (960, 831) countdown arc!
};

// ===========================================================================
// S08 · 3D Tilted XOR Perpetual Oscillation vs Learning Rate Annealing
// ===========================================================================
const s08MinskyAnnealing: Draw = (g, b) => {
  const intro = b.intro(0.5);

  const minskyA = on(b, 'minsky', 40);
  const oscA = on(b, 'oscillate', 36);
  const stopA = on(b, 'stopRule', 42);
  const annealT = on(b, 'anneal', 170);

  // ---- Left Zone (cx = 520): 3D Tilted XOR Plane with Oscillating Slicer ----
  // Smooth camera rotation settling cleanly before annealing completes (zero idle sine wobble)
  const yaw = mix(-0.68, -0.52, ease(b.frame / 1950));
  const cam = makeCam3D({yaw, pitch: 0.54, dist: 5.5, cx: 520, cy: 486, scale: 690});

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.58,
    stepY: 0.58,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.52,
    st: 1.1,
    main: true,
  });

  // Oscillating hyperplane damps smoothly all the way to 0 as alpha_t -> 0 (0 shimmer on settled end!)
  const damp = mix(1.0, 0.0, annealT);
  const oscPhase = Math.min(b.frame, 2270) * 0.052;
  const sliceAngle = 0.78 + 0.92 * damp * Math.sin(oscPhase);
  const sliceNormal: Vec3 = [Math.cos(sliceAngle), Math.sin(sliceAngle), 0];

  drawHyperplane3D(g, cam, sliceNormal, 1.18, {
    color: P.gold,
    color2: P.coral,
    wireColor: P.gold,
    a: intro * 0.34,
    borderA: intro * 0.9,
    nu: 10,
    nv: 10,
    main: true,
  });

  // Four elevated 3D XOR markers with vertical stems to the z=0 plane
  for (const pt of XOR_2D) {
    const zLift = pt.label === 1 ? 0.52 : -0.34;
    const base3: Vec3 = [pt.x, pt.y, 0];
    const top3: Vec3 = [pt.x, pt.y, zLift];
    const pBase = cam.project(base3);
    const pTop = cam.project(top3);
    if (!pBase.visible || !pTop.visible) continue;
    g.line(
      [pBase.x, pBase.y, pTop.x, pTop.y],
      pt.label === 1 ? P.cyan : P.coral,
      2.0,
      intro * 0.6,
      false,
      false,
      true,
    );
    const side = sliceNormal[0] * pt.x + sliceNormal[1] * pt.y;
    const isErr = pt.label === 1 ? side < 0 : side > 0;
    const errSmooth = ease(((isErr ? 1 : -1) * Math.abs(side) + 0.06) / 0.18);
    if (errSmooth > 0.01) {
      drawRing(g, pTop.x, pTop.y, 22, P.coral, {st: 2.6, a: intro * errSmooth * 0.85, glow: 12});
    }
    if (pt.label === 1) {
      drawSquareMarker(g, pTop.x, pTop.y, 12, P.cyan, {a: intro, glow: 12, main: true});
    } else {
      drawRing(g, pTop.x, pTop.y, 13, P.coral, {st: 3.4, a: intro, glow: 12, main: true});
    }
  }

  // Minimal historical date mark & sparse entity label
  if (minskyA > 0.01) {
    g.text('1950s–60s · Minsky', 520, 114, 24, 'anchor', {color: P.gold, a: minskyA, weight: 700});
  }
  const xorLblA = on(b, 'focus', 36);
  if (xorLblA > 0.01) {
    g.text('Non-Separable XOR', 520, 774, 24, 'anchor', {color: P.coral, a: xorLblA, weight: 700});
  }

  // ---- Right Zone (x ∈ [1095, 1775]): Annealing Step Size & Oscillation Damping ----
  const axAlpha = createAxes2D({
    x0: 1095,
    y0: 446,
    x1: 1775,
    y1: 202,
    xRange: [0, 20],
    yRange: [0, 1.05],
  });
  const rightA = mix(0.28, 1.0, Math.max(oscA, stopA));
  drawAxes2D(g, axAlpha, {
    a: intro * rightA,
    xTicks: [0, 5, 10, 15, 20],
    yTicks: [0, 0.5, 1],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\alpha_t`, 1095, 162, 26, 'formula', {color: P.cyan, a: intro * rightA});
  g.tex(`t`, 1812, 446, 24, 'formula', {color: P.gloss, a: intro * rightA});

  // Constant alpha reference dashed line vs annealed alpha_t = 0.92 / (1 + 0.28 t)
  const constAlphaA = intro * rightA * mix(0.85, 0.3, annealT);
  drawCurve2D(g, axAlpha, () => 0.72, {
    color: P.coral,
    st: 2.6,
    a: constAlphaA,
    dashed: true,
    glow: 6,
    main: false,
  });
  if (stopA > 0.01) {
    const decayTrace = Math.max(on(b, 'stopRule', 64) * 0.45, on(b, 'anneal', 90));
    drawCurve2D(g, axAlpha, t => 0.92 / (1 + 0.28 * t), {
      color: P.cyan,
      st: 3.8,
      a: stopA,
      t: clamp(decayTrace),
      glow: 12,
      main: true,
    });
    g.tex(`\\alpha_t \\downarrow 0`, 1648, 250, 30, 'formula', {
      color: P.cyan,
      a: stopA,
      write: on(b, 'stopRule', 46),
      glow: 8,
    });
    const [designOut, annealIn] = phaseSwap(on(b, 'anneal', 56));
    if (designOut > 0.01) {
      g.text('Design Choice', 1435, 134, 24, 'anchor', {color: P.gloss, a: stopA * designOut, weight: 700});
    }
    if (annealIn > 0.01) {
      g.text('Anneal α', 1435, 134, 24, 'anchor', {color: P.cyan, a: annealIn, weight: 700});
    }
  }

  // Bottom Right Plot: Parameter Update Oscillation ||Delta theta_t||
  const axOsc = createAxes2D({
    x0: 1095,
    y0: 744,
    x1: 1775,
    y1: 530,
    xRange: [0, 20],
    yRange: [-1.1, 1.1],
  });
  drawAxes2D(g, axOsc, {
    a: intro * rightA,
    xTicks: [0, 5, 10, 15, 20],
    yTicks: [-1, 0, 1],
    gridAlpha: 0.12,
    main: true,
  });
  g.line([axOsc.x0, axOsc.py(0), axOsc.x1, axOsc.py(0)], P.axis, 1.4, intro * rightA * 0.55, false, false, true);
  g.tex(`\\Delta\\theta_t`, 1142, 514, 24, 'formula', {color: P.gold, a: intro * rightA});

  // Persistent coral oscillation vs annealed emerald damping via smooth crossfade
  const [coralWaveA, greenWaveA] = crossfade(annealT);
  if (coralWaveA > 0.01) {
    drawCurve2D(g, axOsc, t => 0.82 * Math.sin(2.4 * t), {
      steps: 140,
      color: P.coral,
      st: 3.2,
      a: intro * rightA * coralWaveA,
      t: onAt(b, 80, 90),
      glow: 10,
      main: true,
    });
  }
  if (greenWaveA > 0.01) {
    drawCurve2D(g, axOsc, t => (0.88 / (1 + 0.32 * t)) * Math.sin(2.4 * t), {
      steps: 140,
      color: P.green,
      st: 3.6,
      a: intro * rightA * greenWaveA,
      t: 1,
      glow: 12,
      main: true,
    });
    g.tex(`\\|\\Delta\\theta_t\\| \\to 0`, 1628, 570, 28, 'formula', {
      color: P.green,
      a: greenWaveA,
      glow: 8,
    });
  }
};

// ===========================================================================
// S09 · Why Not Used in Practice: Pure Geometric Cut vs Calibrated Logistic
// ===========================================================================
const s09WhyNotInPractice: Draw = (g, b) => {
  const intro = b.intro(0.5);

  const geomA = on(b, 'geom', 36);
  const noProbA = on(b, 'noProb', 36);
  const noMleA = on(b, 'focus', 36);
  const logA = on(b, 'logistic', 48);
  const theoryA = on(b, 'theory', 42);

  // Delicate central vertical hairline dividing Left (Perceptron) & Right (Logistic)
  g.line([960, 128, 960, 778], P.axis, 1.4, intro * 0.48, false, true);

  // ---- Left Half (cx = 500): Perceptron Hard Step ----
  const leftDim = mix(1.0, 0.56, logA * (1 - theoryA));
  const leftA = intro * leftDim;

  g.tex(`h_\\theta(x) = \\mathbf{1}\\{\\theta^T x \\ge 0\\} \\in \\{0, 1\\}`, 500, 136, 31, 'formula', {
    color: P.gold,
    a: leftA,
    glow: mix(4, 10, geomA),
  });

  const axL = createAxes2D({
    x0: 170,
    y0: 558,
    x1: 830,
    y1: 232,
    xRange: [-4.5, 4.5],
    yRange: [0, 1],
  });
  const xZeroL = axL.px(0);
  g.line([axL.x0, axL.y0, axL.x1 + 16, axL.y0], P.gloss, 2.2, leftA, true, true);
  g.line([xZeroL, axL.y0 + 12, xZeroL, axL.y1 - 24], P.gloss, 2.2, leftA, true, true);
  g.line([axL.x0, axL.y1, axL.x1, axL.y1], P.axis, 1.2, leftA * 0.45, false, false, true);
  g.text('0', xZeroL - 16, axL.y0 + 24, 20, 'number', {color: P.gloss, a: leftA * 0.85, align: 'right'});
  g.text('1', xZeroL - 16, axL.y1, 20, 'number', {color: P.gloss, a: leftA * 0.85, align: 'right'});
  g.tex(`\\theta^T x`, axL.x1 + 24, axL.y0 + 28, 22, 'formula', {color: P.gloss, a: leftA * 0.85});

  // Crisp hard threshold step
  g.line([axL.x0, axL.y0, xZeroL - 9, axL.y0], P.gold, 4.2, leftA, false, true, false, 8);
  g.line([xZeroL + 9, axL.y1, axL.x1, axL.y1], P.gold, 4.2, leftA, false, true, false, 8);
  g.line([xZeroL, axL.y0 - 9, xZeroL, axL.y1 + 9], P.axis, 1.8, leftA * 0.65, false, false, true);
  g.dot(xZeroL, axL.y0, 8, P.bg, leftA);
  drawRing(g, xZeroL, axL.y0, 8.5, P.gold, {st: 2.8, a: leftA, glow: 6});
  drawGlowDot(g, xZeroL, axL.y1, 7.5, P.gold, {a: leftA, glow: 10});

  // Dimmed uncalibrated probability bar & missing probability callout
  if (noProbA > 0.01) {
    for (const [zv, lbl] of [
      [-2.0, '0'],
      [2.0, '1'],
    ] as const) {
      const sx = axL.px(zv);
      const sy = zv < 0 ? axL.y0 : axL.y1;
      g.line([sx, axL.y0, sx, axL.y1], P.axis, 1.2, leftA * noProbA * 0.32, false, false, true);
      g.text(lbl, sx, sy - 26, 22, 'number', {color: P.axis, a: leftA * noProbA * 0.8});
    }
    g.tex(`P(y = 1 \\mid x) \\;\\text{undefined}`, 500, 640, 26, 'formula', {
      color: P.coral,
      a: leftA * noProbA,
    });
    g.text('No Probabilities', 500, 694, 23, 'anchor', {
      color: P.coral,
      a: leftA * noProbA * 0.92,
      weight: 700,
    });
  }
  if (noMleA > 0.01) {
    g.text('No MLE Derivation', 500, 736, 22, 'anchor', {
      color: P.gloss,
      a: leftA * noMleA * 0.86,
    });
  }
  g.text('Pure Geometry', 500, 796, 25, 'anchor', {color: P.gold, a: leftA, weight: 700});

  // ---- Right Half (cx = 1420): Logistic Regression Smooth Calibrated Probability ----
  const rightBase = intro * mix(0.18, 1.0, logA);
  if (logA > 0.01) {
    g.tex(`h_\\theta(x) = \\frac{1}{1 + e^{-\\theta^T x}} = \\textcolor{${P.green}}{P(y = 1 \\mid x)}`, 1420, 136, 30, 'formula', {
      color: P.white,
      a: logA,
      write: on(b, 'logistic', 48),
      glow: 8,
    });
  }

  const axR = createAxes2D({
    x0: 1090,
    y0: 558,
    x1: 1750,
    y1: 232,
    xRange: [-4.5, 4.5],
    yRange: [0, 1],
  });
  const xZeroR = axR.px(0);
  g.line([axR.x0, axR.y0, axR.x1 + 16, axR.y0], P.gloss, 2.2, rightBase, true, true);
  g.line([xZeroR, axR.y0 + 12, xZeroR, axR.y1 - 24], P.gloss, 2.2, rightBase, true, true);
  g.line([axR.x0, axR.y1, axR.x1, axR.y1], P.axis, 1.2, rightBase * 0.45, false, false, true);
  g.text('0', xZeroR - 16, axR.y0 + 24, 20, 'number', {color: P.gloss, a: rightBase * 0.85, align: 'right'});
  g.text('0.5', xZeroR - 16, axR.py(0.5), 20, 'number', {color: P.gloss, a: rightBase * 0.85, align: 'right'});
  g.text('1', xZeroR - 16, axR.y1, 20, 'number', {color: P.gloss, a: rightBase * 0.85, align: 'right'});
  g.tex(`\\theta^T x`, axR.x1 + 24, axR.y0 + 28, 22, 'formula', {color: P.gloss, a: rightBase * 0.85});

  // Soft translucent emerald area under Sigmoid curve
  if (logA > 0.01) {
    const areaPts: Point[] = [[axR.x0, axR.y0]];
    for (let i = 0; i <= 60; i++) {
      const zv = mix(-4.5, 4.5, i / 60);
      areaPts.push([axR.px(zv), axR.py(sigmoid(zv, 1))]);
    }
    areaPts.push([axR.x1, axR.y0]);
    g.poly(areaPts, {fill: P.green, fill2: P.cyan, a: logA, fillAlpha: 0.14, main: false});
  }

  // Luminous green Sigmoid curve
  drawCurve2D(g, axR, z => sigmoid(z, 1), {
    steps: 110,
    color: P.green,
    st: 4.4,
    a: rightBase,
    t: mix(0.35, 1.0, logA),
    glow: 14,
    main: true,
  });

  // Three calibrated probability probes (0.15, 0.50, 0.85) with clean non-grazing offsets
  const probeA = on(b, 'logistic', 56, 36);
  if (probeA > 0.01) {
    for (const [zv, probStr, dxLbl, dyLbl] of [
      [-1.735, '0.15', -18, -32],
      [0.0, '0.50', 54, 18],
      [1.735, '0.85', -18, -34],
    ] as const) {
      const pv = sigmoid(zv, 1);
      drawProbe2D(g, axR, zv, pv, {a: probeA, vProgress: probeA, color: P.cyan, glow: 8});
      g.text(probStr, axR.px(zv) + dxLbl, axR.py(pv) + dyLbl, 24, 'number', {
        color: P.green,
        a: probeA,
        weight: 700,
      });
    }
    g.tex(`\\max_\\theta \\sum_{i=1}^m \\log p\\big(y^{(i)} \\mid x^{(i)};\\, \\theta\\big)`, 1420, 646, 25, 'formula', {
      color: P.cyan,
      a: probeA,
    });
    g.text('Calibrated MLE', 1420, 706, 23, 'anchor', {
      color: P.green,
      a: probeA * 0.92,
      weight: 700,
    });
  }
  g.text('Smooth Logistic', 1420, 796, 25, 'anchor', {color: P.green, a: rightBase, weight: 700});
};

// ===========================================================================
// S10 · Mystery of Shared Updates -> 3D Exponential Family Prism
// ===========================================================================
const s10SharedUpdatesBridge: Draw = (g, b) => {
  const intro = b.intro(0.5);

  const modelsA = on(b, 'models', 36);
  const sharedA = on(b, 'shared', 42);
  const gaussA = on(b, 'gauss', 36);
  const bernA = on(b, 'bernoulli', 36);
  const mleA = on(b, 'mleGrad', 40);
  const sigQA = on(b, 'sigmoidQ', 36) * off(b, 'prism', 36, -16);
  const prismA = on(b, 'prism', 56);

  // ---- Left Column (cx = 280): Three Luminous Source Models ----
  const drawMiniGaussian = (cx: number, cy: number, a: number) => {
    if (a <= 0.01) return;
    g.line([cx - 105, cy + 28, cx + 105, cy + 28], P.axis, 1.4, a * 0.6);
    const pts: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = mix(-3, 3, i / 48);
      pts.push([cx + u * 32, cy + 28 - Math.exp(-0.5 * u * u) * 68]);
    }
    g.poly([[cx - 96, cy + 28], ...pts, [cx + 96, cy + 28]], {
      fill: P.cyan,
      a,
      fillAlpha: 0.16,
      main: false,
    });
    g.path(pts, P.cyan, 3.2, a, true, false, 10);
  };

  const drawMiniBernoulli = (cx: number, cy: number, a: number) => {
    if (a <= 0.01) return;
    g.line([cx - 105, cy + 28, cx + 105, cy + 28], P.axis, 1.4, a * 0.6);
    g.gradRect([cx - 64, cy - 8, 42, 36], P.purple, P.blue, {dir: 'y', line: P.purple, st: 1.5, a, glow: 8, main: true});
    g.gradRect([cx + 22, cy - 42, 42, 70], P.green, P.purple, {dir: 'y', line: P.green, st: 1.5, a, glow: 8, main: true});
    g.text('0', cx - 43, cy + 46, 20, 'number', {color: P.gloss, a: a * 0.85});
    g.text('1', cx + 43, cy + 46, 20, 'number', {color: P.gloss, a: a * 0.85});
  };

  const drawMiniStep = (cx: number, cy: number, a: number) => {
    if (a <= 0.01) return;
    g.line([cx - 105, cy + 28, cx + 105, cy + 28], P.axis, 1.4, a * 0.6);
    g.line([cx - 90, cy + 26, cx - 7, cy + 26], P.gold, 3.4, a, false, true, false, 8);
    g.line([cx + 7, cy - 34, cx + 90, cy - 34], P.gold, 3.4, a, false, true, false, 8);
    g.line([cx, cy + 20, cx, cy - 28], P.axis, 1.4, a * 0.55, false, false, true);
    drawRing(g, cx, cy + 26, 6, P.gold, {st: 2.4, a});
    drawGlowDot(g, cx, cy - 34, 6, P.gold, {a, glow: 8});
  };

  const leftA = intro * mix(0.45, 1.0, modelsA);
  // 1. Top-Left: Gaussian / OLS
  drawMiniGaussian(280, 218, leftA);
  g.text('Gaussian', 280, 144, 24, 'anchor', {color: P.cyan, a: leftA, weight: 700});
  if (gaussA > 0.01) {
    g.tex(`y \\mid x \\sim \\mathcal{N}(\\mu, \\sigma^2)`, 280, 282, 23, 'formula', {
      color: P.lightCyan,
      a: gaussA,
    });
  }

  // 2. Mid-Left: Bernoulli / Logistic
  drawMiniBernoulli(280, 456, leftA);
  g.text('Bernoulli', 280, 382, 24, 'anchor', {color: P.purple, a: leftA, weight: 700});
  if (bernA > 0.01) {
    g.tex(`y \\mid x \\sim \\operatorname{Bernoulli}(\\phi)`, 280, 530, 23, 'formula', {
      color: P.purple,
      a: bernA,
    });
  }

  // 3. Bottom-Left: Perceptron / Hard Step
  drawMiniStep(280, 686, leftA);
  g.text('Perceptron', 280, 618, 24, 'anchor', {color: P.gold, a: leftA, weight: 700});
  g.tex(`h_\\theta(x) = \\mathbf{1}\\{\\theta^T x \\ge 0\\}`, 280, 748, 22, 'formula', {
    color: P.gold,
    a: leftA * 0.88,
  });

  // ---- Center Luminous Converging Bezier Streams -> Prism Entry Nexus (1138, 468) ----
  const nexus: Point = [1138, 468];
  const streams: readonly {p0: Point; c1: Point; c2: Point; col: string}[] = [
    {p0: [412, 228], c1: [690, 228], c2: [860, 434], col: P.cyan},
    {p0: [412, 468], c1: [690, 468], c2: [880, 468], col: P.purple},
    {p0: [412, 682], c1: [690, 682], c2: [860, 502], col: P.gold},
  ];
  // Light beads travel smoothly while converging, then fade cleanly before the final settled reading window
  const beadEnv = off(b, 'prism', 54, 18);
  if (sharedA > 0.01) {
    for (let i = 0; i < streams.length; i++) {
      const s = streams[i];
      g.bezier(s.p0, s.c1, s.c2, nexus, s.col, {
        st: 3.6,
        a: sharedA * 0.9,
        t: sharedA,
        arrow: false,
        glow: 12,
        main: true,
      });
      if (beadEnv > 0.01) {
        const uBead = (b.frame * 0.011 + i * 0.33) % 1;
        if (uBead < sharedA) {
          const [bx, by] = cubicPoint(s.p0, s.c1, s.c2, nexus, uBead);
          const beadFade = Math.sin(uBead * Math.PI) * beadEnv;
          drawGlowDot(g, bx, by, 6.5, s.col, {a: sharedA * beadFade, glow: 14});
        }
      }
    }
    drawGlowDot(g, nexus[0], nexus[1], 7.5, P.gold, {a: sharedA * 0.95, glow: 16});
  }

  // ---- Center-Right Hero: Shared Update Rule + Rotating 3D Optical Prism ----
  if (sharedA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_j} := \\textcolor{${P.gold}}{\\theta_j} + \\alpha \\Big(y^{(i)} - \\textcolor{${P.green}}{h_\\theta(x^{(i)})}\\Big) \\textcolor{${P.cyan}}{x_j^{(i)}}`, 1285, 158, 36, 'formula', {color: P.white, a: sharedA, write: on(b, 'shared', 48), glow: mix(8, 14, mleA)});
  }

  // Brief Sigmoid mystery callout cleanly fading out BEFORE prism blooms
  if (sigQA > 0.01) {
    g.tex(`g(z) = \\frac{1}{1 + e^{-z}}`, 1285, 250, 30, 'formula', {
      color: P.green,
      a: sigQA,
      glow: 10,
    });
  }

  // 3D Rotating Translucent Optical Prism settling cleanly 130f before scene end (0 shimmer!)
  const prismOrbit = ease(b.frame / (b.row.frames - 130));
  const prismBaseA = Math.max(sharedA * 0.34, prismA);
  const camP = makeCam3D({
    yaw: mix(-0.58, -0.24, prismOrbit),
    pitch: 0.34,
    dist: 4.8,
    cx: 1320,
    cy: 468,
    scale: 660,
  });
  drawOpticalPrism3D(g, camP, 1.12, 1.05, mix(0.35, 3.65, prismOrbit), {
    a: prismBaseA,
    main: true,
  });

  // Glowing exit rays fanning gracefully out to the right of the prism
  if (prismA > 0.01) {
    g.bezier([1470, 444], [1560, 412], [1645, 382], [1740, 360], P.cyan, {
      st: 3.2,
      a: prismA * 0.9,
      t: prismA,
      glow: 12,
      main: true,
    });
    g.bezier([1476, 468], [1570, 468], [1655, 468], [1752, 468], P.purple, {
      st: 3.4,
      a: prismA * 0.95,
      t: prismA,
      glow: 12,
      main: true,
    });
    g.bezier([1470, 492], [1560, 524], [1645, 554], [1740, 576], P.green, {
      st: 3.2,
      a: prismA * 0.9,
      t: prismA,
      glow: 12,
      main: true,
    });

    // Exponential Family master formula emerging beneath the prism
    g.tex(`p(y; \\textcolor{${P.gold}}{\\eta}) = \\textcolor{${P.cyan}}{b(y)}\\exp\\!\\big(\\textcolor{${P.gold}}{\\eta}^T \\textcolor{${P.green}}{T(y)} - \\textcolor{${P.purple}}{a(\\eta)}\\big)`, 1320, 708, 30, 'formula', {color: P.white, a: prismA, write: on(b, 'prism', 48), glow: 10});
    g.text('Shared Origin', 1320, 782, 25, 'anchor', {color: P.purple, a: prismA, weight: 700});
  }
};

const scenes: Record<string, Draw> = {
  l04_01_lecture_roadmap: s01Roadmap,
  l04_02_sigmoid_to_step: s02SigmoidToStep,
  l04_03_perceptron_update_rule: s03PerceptronPaper,
  l04_04_three_error_cases: s04ThreeErrorCases,
  l04_05_hyperplane_and_normal: s05Hyperplane3D,
  l04_06_vector_addition_rotation: s06VectorRotation3D,
  l04_07_perceptron_nonseparable_question: s07XorQuestion,
  l04_08_minsky_xor_and_annealing: s08MinskyAnnealing,
  l04_09_why_not_in_practice: s09WhyNotInPractice,
  l04_10_mystery_of_shared_updates: s10SharedUpdatesBridge,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
