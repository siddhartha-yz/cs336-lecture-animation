// Stanford CS229 L03 · Act 4 (Bernoulli Likelihood, 3D Concave Dome & Remark 2.1.1 Logistic Loss)
// 10 True 3Blue1Brown v4 Pure-English Cinema v3 scenes (l03_31..l03_40) — 100% VISUAL_CONSTITUTION_v4 compliant.
// Zero on-screen CJK, zero bottom banners, zero PPT headers, zero idle camera/sine jitter, 60-frame static shimmer = 0.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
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
import {PALETTE as P} from '../../theme/palette';
import {
  BOWL_DESCENT_TRAJ,
  CLINICAL_SCATTER,
  DOME_ASCENT_TRAJ,
  FOUR_ASCENT_TRAJS,
  LIKELIHOOD_SAMPLES,
  NEW_PATIENT,
  concaveDomeZ,
  convexBowlZ,
  negLogLikBowlZ,
  prefixPath3D,
  samplePath3D,
  sigmoid,
  softplus,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Vector Helper Primitives (100% PALETTE compliant, zero glass)
// ---------------------------------------------------------------------------

/** Elliptical iso-level contour ring on horizontal plane z in 3D space. */
function drawIsoRing3D(
  g: Stage,
  cam: Cam3D,
  rx: number,
  ry: number,
  z: number,
  color: string,
  {st = 1.4, a = 0.4, dashed = false, segs = 48}: {st?: number; a?: number; dashed?: boolean; segs?: number} = {},
): void {
  if (a <= 0.005) return;
  const pts: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([Math.cos(th) * rx, Math.sin(th) * ry, z]);
  }
  drawCurve3D(g, cam, pts, color, {st, a, dashed});
}

/** Crisp horizontal curly-like dimension bracket spanning [x0, x1] at y, opening up or down. */
function drawHBracket(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 'up' | 'down',
  color: string,
  {a = 1, st = 2.0, tick = 10, glow = 0, main = false}: {a?: number; st?: number; tick?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || x1 - x0 < 6) return;
  const s = dir === 'down' ? 1 : -1;
  const xm = (x0 + x1) * 0.5;
  g.path(
    [
      [x0, y - s * tick],
      [x0, y],
      [xm - 8, y],
      [xm, y + s * tick * 0.85],
      [xm + 8, y],
      [x1, y],
      [x1, y - s * tick],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
}

/** Smooth circular arc path (from angle a0 to a1 radians) for dials and indicators. */
function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  {st = 8, a = 1, glow = 0, segs = 56, main = false}: {st?: number; a?: number; glow?: number; segs?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || Math.abs(a1 - a0) < 0.005) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const ang = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

// ===========================================================================
// s01 · l03_31_bernoulli_prob_assumptions (2870f)
// Left: Sigmoid probe + complementary probability bar (10% malignant / 90% benign).
// Right: Unified single-call g.tex conditional probability equations + sum-to-1 axiom.
// ===========================================================================
const S31_AX = createAxes2D({
  x0: 145,
  y0: 410,
  x1: 880,
  y1: 130,
  xRange: [-4.5, 4.5],
  yRange: [0, 1.05],
});

function bernoulliProbAssumptions(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tPipe = on(b, 'pipeline', 42);
  const tCancer = on(b, 'cancer', 44);
  const tPos = on(b, 'posProb', 44);
  const wEq1 = on(b, 'posProb', 48);
  const tBinary = on(b, 'binary', 40);
  const tNeg = on(b, 'negProb', 44);
  const wEq2 = on(b, 'negProb', 48);
  const tEx10 = on(b, 'example10', 64);
  const tSum1 = on(b, 'sumOne', 42);
  const wSum1 = on(b, 'sumOne', 42);

  // Smooth deterministic slide from p = 0.36 to exact 0.10 at `example10` (0 idle oscillation!)
  const pVal = mix(0.36, 0.10, tEx10);
  const qVal = 1 - pVal;
  const zVal = Math.log(pVal / Math.max(1e-4, qVal));

  // --- Upper-Left: Sigmoid Output Curve x -> h_theta(x) ---
  const sigA = intro * mix(0.72, 1, tCancer);
  drawAxes2D(g, S31_AX, {
    a: sigA,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1],
    yFmt: v => (v === 0.5 ? '0.5' : String(v)),
    gridAlpha: 0.10,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\theta^T x}`, S31_AX.x1 + 24, S31_AX.y0, 24, 'formula', {a: sigA * 0.92, align: 'left'});
  g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)}`, S31_AX.x0, S31_AX.y1 - 32, 25, 'formula', {a: sigA * 0.95});
  drawCurve2D(g, S31_AX, z => sigmoid(z), {
    color: P.cyan,
    st: 3.6,
    a: sigA * 0.96,
    t: ease((b.frame + 12) / 56),
    glow: 10,
    main: true,
  });
  drawProbe2D(g, S31_AX, zVal, pVal, {
    a: sigA * mix(0.45, 1, tCancer),
    vProgress: 1,
    hProgress: tCancer,
    color: P.gold,
    glow: 10,
  });

  // --- Lower-Left: Complementary Probability Bar (locked 100% total width) ---
  const barX = 145;
  const barY = 562;
  const barW = 735;
  const barH = 96;
  const splitX = barX + barW * pVal;
  const barA = intro * mix(0.35, 1, tPipe);

  // Curved golden conduit from Sigmoid probe down to the bar split divider (clear of -2 tick and 10% label!)
  const probeSx = S31_AX.px(zVal);
  const probeSy = S31_AX.py(pVal);
  g.bezier([probeSx, probeSy + 14], [probeSx - 12, 466], [splitX + 18, 496], [splitX + 2, barY - 12], P.gold, {
    st: 2.0,
    a: barA * mix(0.35, 0.85, tPos),
    dashed: true,
    arrow: true,
    glow: 6,
  });

  // Malignant green segment (left)
  g.gradRect([barX, barY, Math.max(4, splitX - barX), barH], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 2.0,
    a: barA * mix(0.72, 1, tPos),
    glow: 10 * tPos,
    main: true,
  });

  // Benign coral segment (right)
  g.gradRect([splitX, barY, Math.max(4, barX + barW - splitX), barH], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.0,
    a: barA * mix(0.45, 0.96, tNeg),
    glow: 10 * tNeg,
    main: true,
  });

  // Crisp golden split marker
  g.line([splitX, barY - 10, splitX, barY + barH + 10], P.gold, 3.0, barA, false, true, false, 10);
  drawGlowDot(g, splitX, barY + barH * 0.5, 6.2, P.gold, {a: barA, glow: 12});

  // Sparse percentage entity readouts above each bar segment (cleanly separated from golden conduit!)
  const pctP = Math.round(pVal * 100);
  const pctQ = 100 - pctP;
  const greenLblX = (barX + splitX) * 0.5;
  const coralLblX = (splitX + barX + barW) * 0.5;
  safeText(g, `${pctP}%`, greenLblX, barY - 40, 24, 'number', {
    color: P.green,
    a: barA * mix(0.5, 1, tPos),
    weight: 700,
  });
  safeText(g, `${pctQ}%`, coralLblX, barY - 40, 24, 'number', {
    color: P.coral,
    a: barA * mix(0.35, 1, tNeg),
    weight: 700,
  });

  // Symbolic probabilities beneath each segment
  g.tex(`\\textcolor{${P.green}}{h_\\theta(x)}`, Math.max(barX + 48, (barX + splitX) * 0.5), barY + barH + 34, 24, 'formula', {
    a: barA * mix(0.4, 1, tPos),
  });
  g.tex(`\\textcolor{${P.coral}}{1 - h_\\theta(x)}`, coralLblX, barY + barH + 34, 24, 'formula', {
    a: barA * mix(0.3, 1, tNeg),
  });

  // Full 100% bracket underneath at `sumOne`
  if (tSum1 > 0.01) {
    drawHBracket(g, barX, barX + barW, barY + barH + 76, 'down', P.gold, {
      a: tSum1 * 0.92,
      st: 2.2,
      glow: 8,
      main: true,
    });
    safeText(g, '100%', barX + barW * 0.5, barY + barH + 114, 24, 'number', {
      color: P.gold,
      a: tSum1 * 0.95,
      weight: 700,
    });
  }

  // --- Center Flowing Connectors from Bar Segments to Right Equations ---
  if (tPos > 0.02) {
    g.bezier([barX + barW + 14, barY + 28], [965, barY + 28], [985, 290], [1055, 290], P.green, {
      st: 2.2,
      a: tPos * 0.65,
      t: tPos,
      arrow: true,
      glow: 6,
      main: true,
    });
  }
  if (tNeg > 0.02) {
    g.bezier([barX + barW + 14, barY + 68], [965, barY + 68], [985, 518], [1055, 518], P.coral, {
      st: 2.2,
      a: tNeg * 0.65,
      t: tNeg,
      arrow: true,
      glow: 6,
      main: true,
    });
  }

  // --- Right Pure-Black Mathematical Stage (x = 1445) ---
  const rx = 1445;

  // Equation 1: P(y=1 | x; theta) = h_theta(x)
  if (wEq1 > 0.005) {
    safeText(g, 'Malignant', rx, 218, 22, 'anchor', {
      color: P.green,
      a: tPos * 0.92,
    });
    g.tex(
      `P(\\textcolor{${P.green}}{y = 1} \\mid \\textcolor{${P.cyan}}{x}; \\textcolor{${P.gold}}{\\theta}) = \\textcolor{${P.green}}{h_\\theta(x)}`,
      rx,
      290,
      42,
      'formula',
      {a: clamp(wEq1 * 1.5), write: wEq1, glow: 10},
    );
    g.gradRect([rx - 280, 330, 560 * tPos, 3.5], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 0,
      a: tPos * 0.72,
      glow: 6,
      main: true,
    });
  }

  // Binary domain badge
  if (tBinary > 0.02) {
    g.tex(`y \\in \\{\\textcolor{${P.coral}}{0},\\, \\textcolor{${P.green}}{1}\\}`, rx, 396, 28, 'formula', {
      a: tBinary * 0.88,
      color: P.gloss,
    });
  }

  // Equation 2: P(y=0 | x; theta) = 1 - h_theta(x)
  if (wEq2 > 0.005) {
    safeText(g, 'Benign', rx, 456, 22, 'anchor', {
      color: P.coral,
      a: tNeg * 0.92,
    });
    g.tex(
      `P(\\textcolor{${P.coral}}{y = 0} \\mid \\textcolor{${P.cyan}}{x}; \\textcolor{${P.gold}}{\\theta}) = \\textcolor{${P.coral}}{1 - h_\\theta(x)}`,
      rx,
      526,
      42,
      'formula',
      {a: clamp(wEq2 * 1.5), write: wEq2, glow: 10},
    );
    g.gradRect([rx - 280, 566, 560 * tNeg, 3.5], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 0,
      a: tNeg * 0.72,
      glow: 6,
      main: true,
    });
  }

  // Axiom Sum = 1
  if (wSum1 > 0.005) {
    g.line([rx - 280, 616, rx + 280, 616], P.axis, 1.4, tSum1 * 0.55, false, true);
    g.tex(
      `\\textcolor{${P.green}}{P(y=1 \\mid x;\\theta)} + \\textcolor{${P.coral}}{P(y=0 \\mid x;\\theta)} = \\textcolor{${P.gold}}{1}`,
      rx,
      692,
      33,
      'formula',
      {a: clamp(wSum1 * 1.5), write: wSum1, glow: 10},
    );
  }
}

// ===========================================================================
// s02 · l03_32_compact_exponent_trick (2748f) — SHOWCASE PNG #1
// Top hero unified Bernoulli PMF equation + central glowing mechanical exponent switch rail
// branching cleanly to left (y = 1) and right (y = 0) collapse chambers.
// ===========================================================================
function compactExponentTrick(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tIntroSwitch = on(b, 'switchIntro', 44);
  const tCompact = on(b, 'compact', 42);
  const wCompact = on(b, 'compact', 52);
  const tCase1 = on(b, 'case1', 42);
  const wCase1 = on(b, 'case1', 48);
  const tC1Col = on(b, 'case1Collapse', 44);
  const tCase0 = on(b, 'case0', 42);
  const wCase0 = on(b, 'case0', 48);
  const tC0Col = on(b, 'case0Collapse', 44);
  const tBern = on(b, 'bernoulli', 40);

  // Strict mutually-exclusive handoff: two separate equations collapse into the single compact PMF
  const [splitOutA, compactInA] = phaseSwap(tCompact);

  if (splitOutA > 0.005) {
    const aSep = intro * splitOutA;
    g.tex(
      `P(\\textcolor{${P.green}}{y=1}\\mid x;\\theta) = \\textcolor{${P.green}}{h_\\theta(x)}`,
      560,
      178,
      38,
      'formula',
      {a: aSep * 0.92},
    );
    g.tex(
      `P(\\textcolor{${P.coral}}{y=0}\\mid x;\\theta) = \\textcolor{${P.coral}}{1 - h_\\theta(x)}`,
      1360,
      178,
      38,
      'formula',
      {a: aSep * 0.92},
    );
    if (tIntroSwitch > 0.02) {
      g.bezier([760, 218], [860, 276], [920, 276], [960, 276], P.gold, {st: 2.4, a: tIntroSwitch * aSep, arrow: true, glow: 8});
      g.bezier([1160, 218], [1060, 276], [1000, 276], [960, 276], P.gold, {st: 2.4, a: tIntroSwitch * aSep, arrow: true, glow: 8});
    }
  }

  // Hero Unified Bernoulli PMF (single-call g.tex!)
  if (compactInA > 0.005 && wCompact > 0.005) {
    g.tex(
      `p(y \\mid \\textcolor{${P.cyan}}{x}; \\textcolor{${P.gold}}{\\theta}) = \\textcolor{${P.green}}{\\left(h_\\theta(x)\\right)^{\\textcolor{${P.gold}}{y}}} \\textcolor{${P.coral}}{\\left(1 - h_\\theta(x)\\right)^{\\textcolor{${P.gold}}{1-y}}}`,
      960,
      178,
      52,
      'formula',
      {
        a: compactInA * clamp(wCompact * 1.4),
        write: wCompact,
        glow: 12,
      },
    );
    // Crisp luminous factor brackets aligned under (h_theta(x))^y and (1-h_theta(x))^{1-y}
    drawHBracket(g, 850, 1028, 242, 'down', P.green, {a: compactInA * 0.80, st: 2.0, tick: 8, glow: 6, main: true});
    drawHBracket(g, 1036, 1356, 242, 'down', P.coral, {a: compactInA * 0.80, st: 2.0, tick: 8, glow: 6, main: true});
  }

  // --- Mechanical Exponent Switch Track & Conduits ---
  const railA = intro * mix(0.28, 1, tIntroSwitch);
  const railX0 = 760;
  const railX1 = 1160;
  const railY = 330;

  // Selector glides smoothly: center (0.5) -> left (0.0) at case1 -> right (1.0) at case0 -> balanced (0.5) at bernoulli
  const knobU = 0.5 - 0.5 * tCase1 + 1.0 * tCase0 - 0.5 * tBern;
  const knobX = mix(railX0, railX1, knobU);

  g.line([railX0, railY, railX1, railY], P.axis, 4.0, railA * 0.8, false, true);
  g.gradRect([railX0, railY - 4, railX1 - railX0, 8], P.green, P.coral, {
    dir: 'x',
    line: P.axis,
    st: 1,
    a: railA * 0.65,
    main: true,
  });
  drawGlowDot(g, railX0, railY, 9.5, P.green, {a: railA * mix(0.55, 1, tCase1), glow: 12});
  drawGlowDot(g, railX1, railY, 9.5, P.coral, {a: railA * mix(0.55, 1, tCase0), glow: 12});
  g.tex(`\\textcolor{${P.green}}{y = 1}`, railX0 - 24, railY, 28, 'formula', {a: railA, align: 'right', glow: 8 * tCase1});
  g.tex(`\\textcolor{${P.coral}}{y = 0}`, railX1 + 24, railY, 28, 'formula', {a: railA, align: 'left', glow: 8 * tCase0});

  drawRing(g, knobX, railY, 18, P.gold, {st: 3.4, a: railA, glow: 14, main: true});
  drawGlowDot(g, knobX, railY, 7.5, P.gold, {a: railA, glow: 14});

  // Left & Right branch smooth crossfades (zero hard cuts!)
  const leftFocus = tCase1 * mix(1, 0.36, tCase0 * (1 - tBern * 0.72));
  const rightFocus = tCase0 * mix(1, 0.88, tBern);
  const leftBranchA = mix(railA * 0.35, 1, tCase1) * mix(1, 0.42, tCase0 * (1 - tBern * 0.78));
  const rightBranchA = mix(railA * 0.30, 1, tCase0);

  g.bezier([railX0, railY + 14], [railX0 - 40, 405], [475, 392], [475, 456], P.green, {
    st: mix(2.0, 3.4, leftFocus),
    a: leftBranchA * 0.92,
    t: clamp(tIntroSwitch * 0.35 + tCase1 * 0.65),
    arrow: true,
    glow: 12 * leftFocus,
    main: true,
  });
  g.bezier([railX1, railY + 14], [railX1 + 40, 405], [1445, 392], [1445, 456], P.coral, {
    st: mix(2.0, 3.4, rightFocus),
    a: rightBranchA * 0.92,
    t: clamp(tIntroSwitch * 0.35 + tCase0 * 0.65),
    arrow: true,
    glow: 12 * rightFocus,
    main: true,
  });

  // --- LEFT CHAMBER (x = 475): Case y = 1 ---
  const lx = 475;
  g.gradRect([145, 476, 300, 14], P.green, P.cyan, {
    dir: 'x',
    line: P.green,
    st: 1.2,
    a: leftBranchA * 0.92,
    glow: 10 * leftFocus,
    main: true,
  });
  g.gradRect([495, 476, 310, 14], P.axis, P.axis, {
    dir: 'x',
    line: P.axis,
    st: 1.0,
    a: leftBranchA * mix(0.65, 0.25, tC1Col),
    main: true,
  });
  safeText(g, 'Active', 295, 514, 20, 'gloss', {color: P.green, a: leftBranchA * 0.92});
  safeText(g, 'Off', 650, 514, 20, 'gloss', {color: P.gold, a: leftBranchA * mix(0.4, 0.95, tC1Col)});

  if (wCase1 > 0.005) {
    g.tex(
      `\\textcolor{${P.green}}{\\left(h_\\theta(x)\\right)^{\\textcolor{${P.gold}}{1}}} \\cdot \\textcolor{${P.axis}}{\\left(1 - h_\\theta(x)\\right)^{\\textcolor{${P.gold}}{0}}}`,
      lx,
      598,
      38,
      'formula',
      {a: leftBranchA * clamp(wCase1 * 1.4), write: wCase1, glow: 8 * leftFocus},
    );
    if (tC1Col > 0.02) {
      g.line([lx, 644, lx, 696], P.gold, 2.6, leftBranchA * tC1Col, true, true, false, 8);
      g.tex(`= \\;\\textcolor{${P.green}}{h_\\theta(x)}`, lx, 750, 44, 'formula', {
        a: leftBranchA * tC1Col,
        glow: 12 * leftFocus,
      });
    }
  }

  // --- RIGHT CHAMBER (x = 1445): Case y = 0 ---
  const rx = 1445;
  g.gradRect([1115, 476, 300, 14], P.axis, P.axis, {
    dir: 'x',
    line: P.axis,
    st: 1.0,
    a: rightBranchA * mix(0.65, 0.25, tC0Col),
    main: true,
  });
  g.gradRect([1465, 476, 310, 14], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 1.2,
    a: rightBranchA * 0.92,
    glow: 10 * rightFocus,
    main: true,
  });
  safeText(g, 'Off', 1265, 514, 20, 'gloss', {color: P.gold, a: rightBranchA * mix(0.4, 0.95, tC0Col)});
  safeText(g, 'Active', 1620, 514, 20, 'gloss', {color: P.coral, a: rightBranchA * 0.92});

  if (wCase0 > 0.005) {
    g.tex(
      `\\textcolor{${P.axis}}{\\left(h_\\theta(x)\\right)^{\\textcolor{${P.gold}}{0}}} \\cdot \\textcolor{${P.coral}}{\\left(1 - h_\\theta(x)\\right)^{\\textcolor{${P.gold}}{1}}}`,
      rx,
      598,
      38,
      'formula',
      {a: rightBranchA * clamp(wCase0 * 1.4), write: wCase0, glow: 8 * rightFocus},
    );
    if (tC0Col > 0.02) {
      g.line([rx, 644, rx, 696], P.gold, 2.6, rightBranchA * tC0Col, true, true, false, 8);
      g.tex(`= \\;\\textcolor{${P.coral}}{1 - h_\\theta(x)}`, rx, 750, 44, 'formula', {
        a: rightBranchA * tC0Col,
        glow: 12 * rightFocus,
      });
    }
  }

  // Center separator + luminous floor rails + sparse Bernoulli entity label at reveal
  g.line([960, 468, 960, 796], P.axis, 1.2, railA * 0.35, false, true, true);
  g.gradRect([185, 796, 580, 3], P.green, P.cyan, {dir: 'x', line: P.green, st: 0, a: leftBranchA * 0.55, main: true});
  g.gradRect([1155, 796, 580, 3], P.coral, P.orange, {dir: 'x', line: P.coral, st: 0, a: rightBranchA * 0.55, main: true});
  if (tBern > 0.02) {
    safeText(g, 'Bernoulli', 960, 838, 24, 'anchor', {
      color: P.purple,
      a: tBern * 0.92,
      weight: 700,
    });
  }
}

// ===========================================================================
// s03 · l03_33_logistic_likelihood_product (2978f)
// Top: 6 clinical samples (y=1 green, y=0 coral) with probability bars streaming into
// a luminous purple multiplication hub -> Bottom: unified L(theta) product formula.
// ===========================================================================
function logisticLikelihoodProduct(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tIid = on(b, 'iid', 46);
  const tLikeDef = on(b, 'likeDef', 44);
  const wLikeDef = on(b, 'likeDef', 48);
  const tFocus = on(b, 'focus', 42);
  const tSubst = on(b, 'subst', 44);
  const wSubst = on(b, 'subst', 52);
  const tF2 = on(b, 'factor2', 36);

  // Top clinical sample gallery (x in [210, 1650])
  const xStarts = [210, 480, 750, 1020, 1290, 1650];
  const nodeY = 205;
  const hubX = 960;
  const hubY = 468;

  // Horizontal ellipsis between sample 5 and sample m
  for (let k = 0; k < 3; k++) {
    g.dot(1450 + k * 22, nodeY, 3.6, P.gloss, intro * tIid * 0.75);
  }

  LIKELIHOOD_SAMPLES.forEach((s, idx) => {
    const sx = xStarts[idx];
    const delay = idx * 0.08;
    const sa = intro * ease((tIid - delay) / 0.55);
    const col = s.y === 1 ? P.green : P.coral;
    const col2 = s.y === 1 ? P.cyan : P.orange;
    const prob = s.y === 1 ? s.h : 1 - s.h;

    if (sa <= 0.005) return;

    g.tex(`x^{(${s.idx})}`, sx, 130, 24, 'formula', {color: P.cyan, a: sa * 0.94});
    if (s.y === 1) {
      drawGlowDot(g, sx, nodeY, 13, P.green, {a: sa, glow: 12, main: true});
    } else {
      drawRing(g, sx, nodeY, 12, P.coral, {st: 3.4, a: sa, glow: 10, main: true});
    }
    g.tex(`\\textcolor{${col}}{y^{(${s.idx})}=${s.y}}`, sx, 254, 23, 'formula', {a: sa * 0.94});

    // Miniature luminous probability bar beneath each sample
    const barW = 114;
    g.line([sx - barW * 0.5, 296, sx + barW * 0.5, 296], P.axis, 2, sa * 0.65);
    g.gradRect([sx - barW * 0.5, 288, barW * prob, 16], col, col2, {
      dir: 'x',
      line: col,
      st: 1.0,
      a: sa * 0.92,
      glow: 6,
      main: true,
    });
    safeText(g, prob.toFixed(2), sx, 330, 20, 'number', {color: col, a: sa * 0.90});

    // Flowing multiplication conduit down into central purple product hub
    const streamT = ease((tLikeDef - delay * 0.7) / 0.75);
    if (streamT > 0.01) {
      g.bezier([sx, 350], [sx, 418], [mix(sx, hubX, 0.55), 416], [hubX, hubY - 40], col, {
        st: 2.3,
        a: streamT * mix(0.62, 0.92, tFocus),
        t: streamT,
        glow: 8 * tFocus,
        main: true,
      });
    }
  });

  // Central luminous purple multiplication hub
  const hubA = intro * mix(0.3, 1, tLikeDef);
  drawRing(g, hubX, hubY, 46, P.purple, {st: 3.2, a: hubA, glow: 14 * mix(0.5, 1, tFocus), main: true});
  drawRing(g, hubX, hubY, 35, P.gold, {st: 1.5, a: hubA * 0.55});
  g.tex(`\\textcolor{${P.purple}}{\\prod}`, hubX, hubY, 35, 'formula', {a: hubA, glow: 10});
  safeText(g, 'i.i.d.', hubX + 70, hubY, 21, 'gloss', {color: P.gloss, a: hubA * tIid * 0.85, align: 'left'});

  // Vertical emission stem from hub down into unified Likelihood equation
  g.line([hubX, hubY + 50, hubX, 588], P.purple, 2.8, hubA * mix(0.4, 1, tLikeDef), true, true, false, 10);

  // --- Lower Hero Likelihood Formula (strict phaseSwap between generic product and expanded Bernoulli product) ---
  const [defOutA, substInA] = phaseSwap(tSubst);

  if (wLikeDef > 0.005 && defOutA > 0.005) {
    g.tex(
      `\\textcolor{${P.purple}}{L(\\theta)} = \\prod_{i=1}^{m} p\\!\\left(y^{(i)} \\mid \\textcolor{${P.cyan}}{x^{(i)}}; \\textcolor{${P.gold}}{\\theta}\\right)`,
      960,
      676,
      48,
      'formula',
      {a: clamp(wLikeDef * 1.4) * defOutA, write: wLikeDef, glow: 10},
    );
  }

  if (wSubst > 0.005 && substInA > 0.005) {
    g.tex(
      `\\textcolor{${P.purple}}{L(\\theta)} = \\prod_{i=1}^{m} \\textcolor{${P.green}}{\\left(h_\\theta(x^{(i)})\\right)^{y^{(i)}}} \\textcolor{${P.coral}}{\\left(1 - h_\\theta(x^{(i)})\\right)^{1 - y^{(i)}}}`,
      960,
      676,
      46,
      'formula',
      {a: clamp(wSubst * 1.4) * substInA, write: wSubst, glow: mix(8, 14, tF2)},
    );
  }
  g.gradRect([420, 766, 1080 * hubA, 3.5], P.green, P.coral, {
    dir: 'x',
    line: P.purple,
    st: 0,
    a: hubA * 0.65,
    glow: 6,
    main: true,
  });
}

// ===========================================================================
// s04 · l03_34_logistic_log_likelihood (3072f)
// Top-left: Strictly monotonic log(u) lens. Top-right: 3 algebraic log rules.
// Bottom: 3-stage phaseSwap derivation with golden arcs dropping exponents in front of log.
// ===========================================================================
const LOG_LENS_AX = createAxes2D({
  x0: 145,
  y0: 386,
  x1: 605,
  y1: 120,
  xRange: [0.05, 4.2],
  yRange: [-2.4, 1.6],
});

function logisticLogLikelihood(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLog = on(b, 'logCurve', 46);
  const wDefEll = on(b, 'defEll', 48);
  const tProdSum = on(b, 'prodToSum', 44);
  const wMid = on(b, 'prodToSum', 48);
  const tDrop = on(b, 'dropExp', 54);
  const tFinal = on(b, 'finalObj', 44);
  const wFinal = on(b, 'finalObj', 52);

  // --- Upper-Left: Strictly Monotonic Natural Logarithm Lens ---
  const lensA = intro * mix(0.55, 1, tLog);
  drawAxes2D(g, LOG_LENS_AX, {
    a: lensA,
    xTicks: [1, 2, 3, 4],
    yTicks: [-2, -1, 0, 1],
    gridAlpha: 0.10,
    main: true,
  });
  const yZeroPx = LOG_LENS_AX.py(0);
  g.line([LOG_LENS_AX.x0, yZeroPx, LOG_LENS_AX.x1, yZeroPx], P.axis, 1.2, lensA * 0.45, false, false, true);
  drawCurve2D(g, LOG_LENS_AX, u => Math.log(u), {
    color: P.purple,
    st: 3.6,
    a: lensA * 0.96,
    t: ease((b.frame + 15) / 56),
    xMin: 0.1,
    xMax: 4.15,
    glow: 12,
    main: true,
  });
  g.tex(`\\textcolor{${P.purple}}{\\log u}`, LOG_LENS_AX.px(3.55), LOG_LENS_AX.py(Math.log(3.55)) - 34, 26, 'formula', {
    a: lensA,
    glow: 8,
  });
  drawProbe2D(g, LOG_LENS_AX, 1.35, Math.log(1.35), {a: lensA * tLog, color: P.cyan, glow: 8});
  drawProbe2D(g, LOG_LENS_AX, 3.15, Math.log(3.15), {a: lensA * tLog, color: P.gold, glow: 10});
  safeText(g, 'Monotonic', 375, 454, 21, 'gloss', {color: P.gloss, a: lensA * mix(0.5, 1, tLog)});

  // --- Upper-Right: Three Log Algebra Rules (pure floating LaTeX, zero cards!) ---
  const ruleY = [158, 258, 358];
  const ruleX = 1310;
  const r1A = intro * mix(0.32, 1, tProdSum);
  const r2A = intro * mix(0.28, 1, tProdSum);
  const r3A = intro * mix(0.28, 1, tDrop);

  g.gradRect([760, 126, 8, 264], P.purple, P.gold, {
    dir: 'y',
    line: P.purple,
    st: 0.8,
    a: intro * mix(0.45, 0.95, tProdSum),
    glow: 8,
    main: true,
  });

  safeText(g, 'Product', 880, ruleY[0], 22, 'anchor', {color: P.gold, a: r1A, align: 'left'});
  g.tex(`\\log \\prod_{i=1}^{m} a_i \\;=\\; \\sum_{i=1}^{m} \\log a_i`, ruleX, ruleY[0], 31, 'formula', {
    color: P.white,
    a: r1A,
    glow: 6 * tProdSum,
  });

  safeText(g, 'Split', 880, ruleY[1], 22, 'anchor', {color: P.cyan, a: r2A, align: 'left'});
  g.tex(`\\log(A \\cdot B) \\;=\\; \\log A + \\log B`, ruleX, ruleY[1], 31, 'formula', {
    color: P.white,
    a: r2A,
    glow: 6 * tProdSum,
  });

  safeText(g, 'Exponent', 880, ruleY[2], 22, 'anchor', {color: P.gold, a: r3A, align: 'left'});
  g.tex(`\\log\\!\\left(a^{\\textcolor{${P.gold}}{k}}\\right) \\;=\\; \\textcolor{${P.gold}}{k}\\,\\log a`, ruleX, ruleY[2], 31, 'formula', {
    color: P.white,
    a: r3A,
    glow: 8 * tDrop,
  });
  g.line([880, 408, 1690, 408], P.purple, 1.8, intro * 0.48, false, true);

  // --- Lower Main Stage (y = 656): Strictly Mutually Exclusive 3-Stage Formula Evolution ---
  const [st1Out, st2In] = phaseSwap(tProdSum);
  const [st2Out, st3In] = phaseSwap(tFinal);

  const stageA = intro * st1Out;
  const stageB = st2In * st2Out;
  const stageC = st3In;

  g.gradRect([290, 748, 1340 * intro, 4], P.green, P.coral, {
    dir: 'x',
    line: P.purple,
    st: 0,
    a: intro * mix(0.42, 0.88, stageC),
    glow: 8 * mix(0.4, 1, stageC),
    main: true,
  });

  // Stage A: L(theta) -> ell(theta) = log L(theta)
  if (stageA > 0.005) {
    if (wDefEll > 0.005) {
      g.tex(
        `\\textcolor{${P.purple}}{\\ell(\\theta)} = \\log \\textcolor{${P.purple}}{L(\\theta)} = \\log \\prod_{i=1}^{m} \\textcolor{${P.green}}{\\left(h_\\theta(x^{(i)})\\right)^{y^{(i)}}} \\textcolor{${P.coral}}{\\left(1 - h_\\theta(x^{(i)})\\right)^{1 - y^{(i)}}}`,
        960,
        656,
        36,
        'formula',
        {a: stageA * clamp(wDefEll * 1.4), write: wDefEll, glow: 8},
      );
    } else {
      g.tex(
        `\\textcolor{${P.purple}}{L(\\theta)} = \\prod_{i=1}^{m} \\textcolor{${P.green}}{\\left(h_\\theta(x^{(i)})\\right)^{y^{(i)}}} \\textcolor{${P.coral}}{\\left(1 - h_\\theta(x^{(i)})\\right)^{1 - y^{(i)}}}`,
        960,
        656,
        39,
        'formula',
        {a: stageA * 0.92},
      );
    }
  }

  // Stage B: Sum of logs with elevated exponents + golden sweeping drop arcs
  if (stageB > 0.005 && wMid > 0.005) {
    g.tex(
      `\\textcolor{${P.purple}}{\\ell(\\theta)} = \\sum_{i=1}^{m} \\left[\\,\\log \\textcolor{${P.green}}{\\left(h_\\theta(x^{(i)})\\right)^{\\textcolor{${P.gold}}{y^{(i)}}}} + \\log \\textcolor{${P.coral}}{\\left(1 - h_\\theta(x^{(i)})\\right)^{\\textcolor{${P.gold}}{1 - y^{(i)}}}}\\,\\right]`,
      960,
      656,
      36,
      'formula',
      {a: stageB * clamp(wMid * 1.4), write: wMid, glow: 8},
    );

    if (tDrop > 0.02) {
      g.bezier([945, 608], [885, 534], [785, 534], [732, 616], P.gold, {
        st: 3.0,
        a: stageB * tDrop * 0.95,
        t: tDrop,
        arrow: true,
        glow: 12,
        main: true,
      });
      g.bezier([1325, 608], [1255, 530], [1110, 530], [1045, 616], P.gold, {
        st: 3.0,
        a: stageB * tDrop * 0.95,
        t: tDrop,
        arrow: true,
        glow: 12,
        main: true,
      });
    }
  }

  // Stage C: Final Log-Likelihood Objective Function (Eq. 2.1)
  if (stageC > 0.005 && wFinal > 0.005) {
    g.tex(
      `\\textcolor{${P.purple}}{\\ell(\\theta)} = \\sum_{i=1}^{m} \\left[\\,\\textcolor{${P.green}}{y^{(i)} \\log h_\\theta(x^{(i)})} + \\textcolor{${P.coral}}{(1 - y^{(i)}) \\log\\!\\left(1 - h_\\theta(x^{(i)})\\right)}\\,\\right]`,
      960,
      656,
      39,
      'formula',
      {a: stageC * clamp(wFinal * 1.4), write: wFinal, glow: 12},
    );
    safeText(g, 'Eq. 2.1', 1650, 788, 21, 'gloss', {color: P.gloss, a: stageC * tFinal * 0.82, align: 'right'});
  }
}

// ===========================================================================
// s05 · l03_35_log_loss_penalty_geometry (2567f) — SHOWCASE PNG #2
// Dual symmetric log-likelihood curves: Left y=1 (log h) plunging to -inf at h->0;
// Right y=0 (log(1-h)) plunging to -inf at h->1. Top axis at y=0 so penalty drops downward!
// ===========================================================================
const PEN_LEFT_AX = createAxes2D({
  x0: 150,
  y0: 785, // -5.0 bottom
  x1: 875,
  y1: 230, // 0.0 top
  xRange: [0, 1],
  yRange: [-5.0, 0.0],
});

const PEN_RIGHT_AX = createAxes2D({
  x0: 1075,
  y0: 785,
  x1: 1800,
  y1: 230,
  xRange: [0, 1],
  yRange: [-5.0, 0.0],
});

function drawTopZeroAxes(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  a: number,
  {accent = P.green, main = true}: {accent?: string; main?: boolean} = {},
) {
  if (a <= 0.005) return;
  const yTop = ax.py(0);
  for (const xt of [0.25, 0.5, 0.75, 1.0]) {
    const sx = ax.px(xt);
    g.line([sx, yTop, sx, ax.y0], P.axis, 1, a * 0.14);
  }
  for (const yt of [-1, -2, -3, -4, -5]) {
    const sy = ax.py(yt);
    g.line([ax.x0, sy, ax.x1, sy], P.axis, 1, a * 0.14);
  }
  g.line([ax.x0, yTop, ax.x1 + 18, yTop], P.gloss, 2.4, a, true, main);
  g.line([ax.x0, yTop, ax.x0, ax.y0 + 16], P.gloss, 2.4, a, true, main);
  for (const xt of [0, 0.25, 0.5, 0.75, 1]) {
    const sx = ax.px(xt);
    g.line([sx, yTop - 6, sx, yTop + 5], P.gloss, 1.8, a * 0.85);
    g.text(xt === 0 || xt === 1 ? String(xt) : xt.toFixed(2), sx, yTop - 24, 20, 'number', {
      color: P.gloss,
      a: a * 0.9,
    });
  }
  for (const yt of [0, -1, -2, -3, -4, -5]) {
    const sy = ax.py(yt);
    g.line([ax.x0 - 6, sy, ax.x0 + 5, sy], P.gloss, 1.8, a * 0.85);
    g.text(String(yt), ax.x0 - 16, sy, 20, 'number', {color: P.gloss, a: a * 0.9, align: 'right'});
  }
  g.dot(ax.x0, yTop, 4.5, accent, a * 0.9);
}

function logLossPenaltyGeometry(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tY1 = on(b, 'y1Start', 44);
  const tY1Good = on(b, 'y1Good', 52);
  const tY1Crash = on(b, 'y1Crash', 76);
  const tY0 = on(b, 'y0Start', 48);
  const tY0Crash = on(b, 'y0Crash', 78);
  const tCal = on(b, 'calibrate', 44);

  // Top unified formula (single-call g.tex!)
  g.tex(
    `\\ell^{(i)}(\\theta) = \\textcolor{${P.green}}{y\\log h_\\theta(x)} + \\textcolor{${P.coral}}{(1 - y)\\log\\!\\left(1 - h_\\theta(x)\\right)}`,
    960,
    92,
    38,
    'formula',
    {a: intro * 0.96, glow: 8},
  );

  // --- LEFT PLOT: True y = 1 => log(h_theta(x)) ---
  const leftA = intro * mix(0.45, 1, tY1);
  drawTopZeroAxes(g, PEN_LEFT_AX, leftA, {accent: P.green, main: true});
  g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)}`, PEN_LEFT_AX.x1 + 26, PEN_LEFT_AX.py(0), 22, 'formula', {
    a: leftA * 0.9,
    align: 'left',
  });

  if (tY1Crash > 0.02) {
    g.poly(
      [
        [PEN_LEFT_AX.x0 + 2, PEN_LEFT_AX.y1 + 2],
        [PEN_LEFT_AX.x0 + 116, PEN_LEFT_AX.y1 + 2],
        [PEN_LEFT_AX.x0 + 116, PEN_LEFT_AX.y0 - 2],
        [PEN_LEFT_AX.x0 + 2, PEN_LEFT_AX.y0 - 2],
      ],
      {fill: P.coral, fill2: P.bg, a: leftA * tY1Crash * 0.22, fillAlpha: 1, main: false},
    );
    g.line([PEN_LEFT_AX.x0 + 3, PEN_LEFT_AX.y1, PEN_LEFT_AX.x0 + 3, PEN_LEFT_AX.y0], P.coral, 2.2, leftA * tY1Crash * 0.85, false, false, true, 8);
  }

  drawCurve2D(g, PEN_LEFT_AX, h => Math.log(h), {
    color: P.green,
    st: 4.0,
    a: leftA * 0.96,
    t: ease((b.frame - 120) / 72),
    xMin: 0.0068,
    xMax: 1.0,
    steps: 110,
    glow: 12,
    main: true,
  });
  g.tex(`\\textcolor{${P.green}}{y = 1:\\; \\log h_\\theta(x)}`, 575, 372, 30, 'formula', {
    a: leftA * 0.96,
    glow: 8,
  });

  const h1Probe = mix(0.65, 0.96, tY1Good) + mix(0, 0.02 - 0.96, tY1Crash);
  const y1Val = Math.log(h1Probe);
  const p1x = PEN_LEFT_AX.px(h1Probe);
  const p1y = PEN_LEFT_AX.py(y1Val);
  const [p1SafeA, p1WarnA] = crossfade(tY1Crash);

  if (tY1Good > 0.02) {
    g.line([p1x, PEN_LEFT_AX.py(0), p1x, p1y], P.green, 2.0, leftA * tY1Good * p1SafeA * 0.85, false, false, true);
    g.line([p1x, PEN_LEFT_AX.py(0), p1x, p1y], P.coral, 2.4, leftA * p1WarnA * 0.92, false, false, true, 8);

    drawGlowDot(g, p1x, p1y, 8.5, P.green, {a: leftA * tY1Good * p1SafeA, glow: 14});
    drawGlowDot(g, p1x, p1y, 9.5, P.coral, {a: leftA * p1WarnA, glow: 18});
    drawRing(g, p1x, p1y, 17, P.coral, {st: 2.6, a: leftA * p1WarnA * 0.9, glow: 12});

    if (p1SafeA > 0.02) {
      g.tex(`\\log(1) = \\textcolor{${P.green}}{0}`, PEN_LEFT_AX.px(0.84), PEN_LEFT_AX.py(-0.65), 25, 'formula', {
        a: leftA * tY1Good * p1SafeA,
      });
    }
    if (p1WarnA > 0.02) {
      g.line([p1x + 12, p1y + 14, p1x + 12, PEN_LEFT_AX.y0 - 8], P.coral, 3.0, leftA * p1WarnA, true, false, false, 10);
      g.tex(`h \\to 0 \\;\\Rightarrow\\; \\textcolor{${P.coral}}{-\\infty}`, PEN_LEFT_AX.px(0.42), PEN_LEFT_AX.py(-3.85), 28, 'formula', {
        a: leftA * p1WarnA,
        glow: 10,
      });
      safeText(g, 'False Negative', PEN_LEFT_AX.px(0.44), PEN_LEFT_AX.py(-4.50), 21, 'gloss', {
        color: P.coral,
        a: leftA * p1WarnA * 0.92,
      });
    }
  }

  // --- RIGHT PLOT: True y = 0 => log(1 - h_theta(x)) ---
  const rightA = intro * mix(0.28, 1, tY0);
  drawTopZeroAxes(g, PEN_RIGHT_AX, rightA, {accent: P.coral, main: true});
  g.tex(`\\textcolor{${P.cyan}}{h_\\theta(x)}`, PEN_RIGHT_AX.x1 + 26, PEN_RIGHT_AX.py(0), 22, 'formula', {
    a: rightA * 0.9,
    align: 'left',
  });

  if (tY0Crash > 0.02) {
    g.poly(
      [
        [PEN_RIGHT_AX.x1 - 118, PEN_RIGHT_AX.y1 + 2],
        [PEN_RIGHT_AX.x1 - 2, PEN_RIGHT_AX.y1 + 2],
        [PEN_RIGHT_AX.x1 - 2, PEN_RIGHT_AX.y0 - 2],
        [PEN_RIGHT_AX.x1 - 118, PEN_RIGHT_AX.y0 - 2],
      ],
      {fill: P.bg, fill2: P.coral, a: rightA * tY0Crash * 0.22, fillAlpha: 1, main: false},
    );
    g.line([PEN_RIGHT_AX.x1 - 3, PEN_RIGHT_AX.y1, PEN_RIGHT_AX.x1 - 3, PEN_RIGHT_AX.y0], P.coral, 2.2, rightA * tY0Crash * 0.85, false, false, true, 8);
  }

  drawCurve2D(g, PEN_RIGHT_AX, h => Math.log(1 - h), {
    color: P.coral,
    st: 4.0,
    a: rightA * 0.96,
    t: clamp(intro * 0.25 + tY0 * 0.75),
    xMin: 0.0,
    xMax: 0.9932,
    steps: 110,
    glow: 12,
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{y = 0:\\; \\log(1 - h_\\theta(x))}`, 1365, 372, 30, 'formula', {
    a: rightA * 0.96,
    glow: 8,
  });

  const h0Probe = mix(0.04, 0.98, tY0Crash);
  const y0Val = Math.log(1 - h0Probe);
  const p0x = PEN_RIGHT_AX.px(h0Probe);
  const p0y = PEN_RIGHT_AX.py(y0Val);
  const [p0SafeA, p0WarnA] = crossfade(tY0Crash);

  if (tY0 > 0.05) {
    g.line([p0x, PEN_RIGHT_AX.py(0), p0x, p0y], P.cyan, 2.0, rightA * p0SafeA * 0.85, false, false, true);
    g.line([p0x, PEN_RIGHT_AX.py(0), p0x, p0y], P.coral, 2.4, rightA * p0WarnA * 0.92, false, false, true, 8);
    drawGlowDot(g, p0x, p0y, 8.5, P.cyan, {a: rightA * p0SafeA, glow: 14});
    drawGlowDot(g, p0x, p0y, 9.5, P.coral, {a: rightA * p0WarnA, glow: 18});
    drawRing(g, p0x, p0y, 17, P.coral, {st: 2.6, a: rightA * p0WarnA * 0.9, glow: 12});

    if (p0WarnA > 0.02) {
      g.line([p0x - 12, p0y + 14, p0x - 12, PEN_RIGHT_AX.y0 - 8], P.coral, 3.0, rightA * p0WarnA, true, false, false, 10);
      g.tex(`h \\to 1 \\;\\Rightarrow\\; \\textcolor{${P.coral}}{-\\infty}`, PEN_RIGHT_AX.px(0.56), PEN_RIGHT_AX.py(-3.85), 28, 'formula', {
        a: rightA * p0WarnA,
        glow: 10,
      });
      safeText(g, 'False Positive', PEN_RIGHT_AX.px(0.54), PEN_RIGHT_AX.py(-4.50), 21, 'gloss', {
        color: P.coral,
        a: rightA * p0WarnA * mix(0.88, 1, tCal),
      });
    }
  }
}

// ===========================================================================
// s06 · l03_36_predicting_new_patient (2183f)
// Seamless pure-black clinical loop: Left 2D tumor scatter + boundary ->
// Center glowing argmax operator producing theta* + new patient x_new -> Right probability dial.
// ===========================================================================
const CLIN_AX = createAxes2D({
  x0: 118,
  y0: 680,
  x1: 585,
  y1: 215,
  xRange: [0.5, 5.8],
  yRange: [0.5, 5.8],
});

function predictingNewPatient(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tHist = on(b, 'history', 44);
  const tEll = on(b, 'writeEll', 44);
  const wEll = on(b, 'writeEll', 48);
  const tOpt = on(b, 'optTheta', 48);
  const tNew = on(b, 'newPatient', 48);
  const tRisk = on(b, 'riskOut', 62);

  // --- LEFT STAGE: 2D Clinical Tumor Feature Space ---
  const leftA = intro * mix(0.6, 1, tHist);
  drawAxes2D(g, CLIN_AX, {
    a: leftA,
    xTicks: [1, 2, 3, 4, 5],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x_1}`, CLIN_AX.x1 + 26, CLIN_AX.y0, 24, 'formula', {a: leftA, align: 'left'});
  g.tex(`\\textcolor{${P.cyan}}{x_2}`, CLIN_AX.x0, CLIN_AX.y1 - 32, 24, 'formula', {a: leftA});

  CLINICAL_SCATTER.forEach((pt, i) => {
    const pa = leftA * ease((tHist - i * 0.03) / 0.45 + 0.35);
    const sx = CLIN_AX.px(pt.x1);
    const sy = CLIN_AX.py(pt.x2);
    if (pt.y === 1) {
      drawCross(g, sx, sy, 8.5, P.green, {st: 3.0, a: pa, glow: 8, main: true});
    } else {
      drawRing(g, sx, sy, 8.5, P.coral, {st: 2.8, a: pa, glow: 8, main: true});
    }
  });

  // Optimal linear decision boundary theta*^T x = 0 (x1 + x2 = 6.2) sweeping in at `optTheta`
  if (tOpt > 0.01) {
    drawCurve2D(g, CLIN_AX, x1 => 6.2 - x1, {
      color: P.gold,
      st: 3.2,
      a: tOpt * 0.92,
      t: tOpt,
      xMin: 0.7,
      xMax: 5.5,
      dashed: true,
      glow: 10,
      main: true,
    });
  }

  // New patient golden beacon arriving smoothly with one-shot settling ring (0 idle oscillation!)
  const npx = CLIN_AX.px(NEW_PATIENT.x1);
  const npy = CLIN_AX.py(NEW_PATIENT.x2);
  if (tNew > 0.01) {
    const ringR = mix(28, 16, tNew);
    drawRing(g, npx, npy, ringR, P.gold, {st: 2.4, a: tNew * 0.88, glow: 12});
    drawGlowDot(g, npx, npy, 7.5, P.gold, {a: tNew, glow: 16, main: true});
    g.tex(`\\textcolor{${P.gold}}{x_{\\text{new}}}`, npx + 18, npy - 28, 25, 'formula', {
      a: tNew,
      align: 'left',
      glow: 8,
    });
  }

  safeText(g, 'Training Set', 352, 748, 22, 'anchor', {color: P.cyan, a: leftA * 0.90});

  // --- CENTER STAGE: Pure-Black Training & Inference Conduits ---
  const cx = 965;

  if (tEll > 0.02) {
    g.bezier([602, 340], [678, 340], [692, 295], [768, 295], P.purple, {
      st: 2.8,
      a: tEll * 0.88,
      t: tEll,
      arrow: true,
      glow: 8,
      main: true,
    });
  }
  if (wEll > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\theta^*} = \\arg\\max_{\\theta}\\; \\textcolor{${P.purple}}{\\ell(\\theta)}`,
      cx,
      295,
      36,
      'formula',
      {a: clamp(wEll * 1.4), write: wEll, glow: 10},
    );
    safeText(g, 'MLE Fit', cx, 226, 22, 'anchor', {color: P.purple, a: tEll * 0.92});
  }

  if (tOpt > 0.02) {
    g.line([cx, 346, cx, 502], P.gold, 3.0, tOpt * 0.92, true, true, false, 12);
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, cx + 32, 424, 30, 'formula', {a: tOpt, glow: 10});
  }

  if (tNew > 0.02) {
    g.bezier([602, 560], [678, 560], [705, 560], [772, 560], P.cyan, {
      st: 2.8,
      a: tNew * 0.92,
      t: tNew,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(
      `\\textcolor{${P.green}}{h_{\\theta^*}(x_{\\text{new}})} = g\\!\\left(\\textcolor{${P.gold}}{\\theta^{*T}} \\textcolor{${P.cyan}}{x_{\\text{new}}}\\right)`,
      cx,
      562,
      33,
      'formula',
      {a: tNew, glow: 10},
    );
    safeText(g, 'Inference', cx, 628, 22, 'anchor', {color: P.cyan, a: tNew * 0.92});
  }

  if (tRisk > 0.02) {
    g.bezier([1166, 560], [1238, 560], [1268, 470], [1345, 470], P.green, {
      st: 3.2,
      a: tRisk * 0.95,
      t: tRisk,
      arrow: true,
      glow: 12,
      main: true,
    });
  }

  // --- RIGHT STAGE: Sculpted 3B1B Probability Dial (0.0 -> 1.0, lands at 78.4%) ---
  const dialCx = 1565;
  const dialCy = 468;
  const dialR = 162;
  const dialA = intro * mix(0.38, 1, tNew * 0.4 + tRisk * 0.6);
  const startAng = Math.PI * 0.75;
  const sweepMax = Math.PI * 1.5;

  drawArcPath(g, dialCx, dialCy, dialR, startAng, startAng + sweepMax, P.axis, {
    st: 12,
    a: dialA * 0.56,
    main: true,
  });
  for (let k = 0; k <= 4; k++) {
    const f = k / 4;
    const ang = startAng + sweepMax * f;
    const xIn = dialCx + Math.cos(ang) * (dialR - 18);
    const yIn = dialCy + Math.sin(ang) * (dialR - 18);
    const xOut = dialCx + Math.cos(ang) * (dialR + 12);
    const yOut = dialCy + Math.sin(ang) * (dialR + 12);
    g.line([xIn, yIn, xOut, yOut], P.gloss, 2.0, dialA * 0.8);
    const tx = dialCx + Math.cos(ang) * (dialR + 38);
    const ty = dialCy + Math.sin(ang) * (dialR + 34);
    safeText(g, f === 0 || f === 1 ? String(f) : f.toFixed(2), tx, ty, 20, 'number', {color: P.gloss, a: dialA * 0.85});
  }

  const curProb = NEW_PATIENT.prob * tRisk;
  if (curProb > 0.005) {
    const endAng = startAng + sweepMax * curProb;
    drawArcPath(g, dialCx, dialCy, dialR, startAng, endAng, P.green, {
      st: 14,
      a: dialA * 0.96,
      glow: 14,
      main: true,
    });
    const tipX = dialCx + Math.cos(endAng) * dialR;
    const tipY = dialCy + Math.sin(endAng) * dialR;
    drawGlowDot(g, tipX, tipY, 10, P.gold, {a: dialA, glow: 16});
    g.line(
      [dialCx, dialCy, dialCx + Math.cos(endAng) * (dialR - 36), dialCy + Math.sin(endAng) * (dialR - 36)],
      P.gold,
      3.0,
      dialA * 0.92,
      true,
      false,
      false,
      10,
    );
  }
  drawGlowDot(g, dialCx, dialCy, 7, P.white, {a: dialA * 0.9});

  safeText(g, `${(curProb * 100).toFixed(1)}%`, dialCx, dialCy + 78, 36, 'number', {
    color: P.green,
    a: dialA * mix(0.35, 1, tRisk),
    weight: 700,
  });
  safeText(g, 'Malignant Risk', dialCx, 748, 22, 'anchor', {color: P.green, a: dialA * 0.92});
}

// ===========================================================================
// s07 · l03_37_ascent_vs_descent_sign (2118f)
// Dramatic mirror comparison: L02 Gradient Descent (- , J) vs L03 Gradient Ascent (+ , l),
// flanked by crisp 1D valley/hill profiles & glowing golden flip connectors.
// ===========================================================================
function ascentVsDescentSign(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTwo = on(b, 'twoFlips', 42);
  const tScalar = on(b, 'scalarAsc', 44);
  const wScalar = on(b, 'scalarAsc', 48);
  const tVec = on(b, 'vecForm', 44);
  const wVec = on(b, 'vecForm', 48);
  const tComp = on(b, 'compare', 44);
  const tFlipObj = on(b, 'flipObj', 46);
  const tFlipSign = on(b, 'flipSign', 48);

  const topY = 232;
  const botY = 542;
  const eqX = 1135;

  // --- LEFT 1D GEOMETRIC MINI-PROFILES (deterministic one-shot glides, 0 modulo snaps!) ---
  const topA = intro * mix(0.85, 0.56, tScalar * (1 - tComp * 0.65));
  const valPts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = mix(-1, 1, i / 48);
    valPts.push([290 + u * 165, topY + 62 - u * u * 110]);
  }
  g.path(valPts, P.coral, 3.6, topA, true, false, 8);
  const dGlide = onAt(b, 80, 260);
  const dU = mix(-0.80, -0.06, dGlide);
  const dPx = 290 + dU * 165;
  const dPy = topY + 62 - dU * dU * 110;
  drawGlowDot(g, 290, topY + 62, 5.5, P.green, {a: topA * 0.85, glow: 10});
  drawGlowDot(g, dPx, dPy, 7.5, P.gold, {a: topA, glow: 12});
  if (dGlide < 0.96) {
    const arrowA = topA * 0.9 * (1 - ease((dGlide - 0.82) / 0.14));
    g.line([dPx + 10, dPy + 12, dPx + 42, dPy + 34], P.coral, 2.8, arrowA, true, false, false, 6);
  }
  safeText(g, 'Minimize', 290, topY + 106, 22, 'anchor', {color: P.coral, a: topA});

  // Bottom-left: L03 Concave Hill (uphill ascent)
  const botA = intro * mix(0.25, 1, tTwo * 0.35 + tScalar * 0.65);
  const hillPts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = mix(-1, 1, i / 48);
    hillPts.push([290 + u * 165, botY - 56 + u * u * 110]);
  }
  g.path(hillPts, P.purple, 4.0, botA, true, false, 12);
  const aGlide = on(b, 'scalarAsc', 280);
  const aU = mix(-0.80, -0.04, aGlide);
  const aPx = 290 + aU * 165;
  const aPy = botY - 56 + aU * aU * 110;
  drawGlowDot(g, 290, botY - 56, 6.2, P.gold, {a: botA, glow: 14});
  drawGlowDot(g, aPx, aPy, 8.2, P.cyan, {a: botA, glow: 14});
  if (aGlide < 0.96) {
    const arrowA = botA * 0.96 * (1 - ease((aGlide - 0.82) / 0.14));
    g.line([aPx + 10, aPy - 12, aPx + 44, aPy - 34], P.cyan, 3.0, arrowA, true, false, false, 10);
  }
  safeText(g, 'Maximize', 290, botY + 98, 22, 'anchor', {color: P.cyan, a: botA});

  // --- RIGHT UNIFIED SINGLE-CALL g.tex MIRROR EQUATIONS ---
  g.tex(
    `\\theta_j \\;:=\\; \\theta_j \\;\\textcolor{${P.coral}}{-}\\; \\alpha\\,\\frac{\\partial}{\\partial \\theta_j}\\,\\textcolor{${P.coral}}{J(\\theta)}`,
    eqX,
    topY,
    46,
    'formula',
    {a: topA, glow: 6 * tComp},
  );

  g.line([545, 388, 1740, 388], P.axis, 1.4, intro * mix(0.28, 0.62, tComp), false, true, true);

  if (wScalar > 0.005) {
    g.tex(
      `\\theta_j \\;:=\\; \\theta_j \\;\\textcolor{${P.cyan}}{+}\\; \\alpha\\,\\frac{\\partial}{\\partial \\theta_j}\\,\\textcolor{${P.purple}}{\\ell(\\theta)}`,
      eqX,
      botY,
      48,
      'formula',
      {a: clamp(wScalar * 1.4), write: wScalar, glow: 12},
    );
  }

  // Vector form cleanly below scalar update
  if (wVec > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\theta} \\;:=\\; \\textcolor{${P.gold}}{\\theta} \\;\\textcolor{${P.cyan}}{+}\\; \\alpha\\,\\nabla_\\theta\\,\\textcolor{${P.purple}}{\\ell(\\theta)}`,
      eqX,
      728,
      44,
      'formula',
      {a: clamp(wVec * 1.4), write: wVec, glow: 12},
    );
    g.gradRect([865, 780, 540 * tVec, 3.5], P.cyan, P.purple, {
      dir: 'x',
      line: P.cyan,
      st: 0,
      a: tVec * 0.72,
      glow: 8,
      main: true,
    });
    safeText(g, 'Vector', 740, 728, 22, 'gloss', {color: P.gloss, a: tVec * 0.9, align: 'right'});
  }

  // --- DUAL GLOWING FLIP CONNECTORS ALIGNING (- -> +) AND (J -> l) ---
  const signX = 1118;
  const objX = 1334;

  if (tFlipSign > 0.02) {
    drawRing(g, signX, topY + 2, 24, P.coral, {st: 2.6, a: tFlipSign * 0.9, glow: 10});
    drawRing(g, signX, botY + 2, 26, P.cyan, {st: 3.0, a: tFlipSign, glow: 14, main: true});
    g.bezier([signX, topY + 30], [signX - 38, 388], [signX - 38, 388], [signX, botY - 30], P.gold, {
      st: 3.0,
      a: tFlipSign * 0.95,
      t: tFlipSign,
      arrow: true,
      glow: 12,
      main: true,
    });
    safeText(g, 'Sign Flip', signX - 92, 360, 22, 'anchor', {color: P.gold, a: tFlipSign, align: 'right'});
  }

  if (tFlipObj > 0.02) {
    drawRing(g, objX, topY + 2, 42, P.coral, {st: 2.4, a: tFlipObj * 0.85, glow: 10});
    drawRing(g, objX, botY + 2, 42, P.purple, {st: 3.0, a: tFlipObj, glow: 14, main: true});
    g.bezier([objX, topY + 46], [objX + 46, 388], [objX + 46, 388], [objX, botY - 46], P.gold, {
      st: 3.0,
      a: tFlipObj * 0.95,
      t: tFlipObj,
      arrow: true,
      glow: 12,
      main: true,
    });
    safeText(g, 'Objective', objX + 94, 360, 22, 'anchor', {color: P.gold, a: tFlipObj, align: 'left'});
  }
}

// ===========================================================================
// s08 · l03_38_3d_concave_likelihood_hill (2780f) — FLAGSHIP 3D SHOWCASE PNG #3
// 50/50 Dual 3D Perspective Stage:
// Left: L02 Convex Quadratic Bowl J(theta) with golden particle descending to green bottom.
// Right: L03 Concave Log-Likelihood Dome l(theta) with cyan particle climbing to golden peak.
// ===========================================================================
function concaveLikelihoodHill3D(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLeft = on(b, 'leftBowl', 48);
  const tDesc = on(b, 'goldDesc', 320);
  const tRight = on(b, 'rightHill', 52);
  const tAsc = on(b, 'cyanAsc', 414);

  // Smooth orbital glide that settles cleanly at f=2640 (140 frames static maxDelta = 0!)
  const orbit = 0.68 * ease(b.frame / 2640);

  g.line([960, 128, 960, 815], P.axis, 1.2, intro * 0.30, false, false, true);

  // =========================================================================
  // LEFT 3D STAGE: L02 Convex Quadratic Bowl J(theta_0, theta_1)
  // =========================================================================
  const leftA = intro * mix(0.55, 1, tLeft);
  const camL = makeCam3D({
    yaw: -0.68 + orbit,
    pitch: 0.42,
    dist: 5.45,
    cx: 486,
    cy: 492,
    scale: 810,
    target: [0, 0, 0.85],
    lightDir: [0.46, -0.54, 0.70],
  });

  g.tex(`\\min_{\\theta}\\; \\textcolor{${P.coral}}{J(\\theta_0, \\theta_1)}`, 486, 100, 38, 'formula', {
    a: leftA,
    glow: 8,
  });

  drawGrid3D(g, camL, {
    xRange: [-1.36, 1.36],
    yRange: [-1.36, 1.36],
    z: 0,
    stepX: 0.68,
    stepY: 0.68,
    color: P.blue,
    borderColor: P.orange,
    a: leftA * 0.24,
    borderAlpha: leftA * 0.72,
    main: true,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.36, 1.36],
    yRange: [-1.36, 1.36],
    zRange: [0, 2.08],
    origin: [-1.36, -1.36, 0],
    ticks: 4,
    color: P.gloss,
    a: leftA * 0.88,
    main: true,
  });

  drawIsoRing3D(g, camL, 0.46, 0.50, 0.01, P.green, {st: 1.5, a: leftA * 0.44});
  drawIsoRing3D(g, camL, 0.86, 0.94, 0.01, P.gold, {st: 1.4, a: leftA * 0.36});
  drawIsoRing3D(g, camL, 1.22, 1.30, 0.01, P.coral, {st: 1.3, a: leftA * 0.30});

  drawSurface3D(g, camL, convexBowlZ, [-1.30, 1.30], [-1.30, 1.30], {
    nu: 20,
    nv: 20,
    color: P.orange,
    color2: P.coral,
    wireColor: P.gold,
    wireSt: 0.60,
    a: leftA * 0.42,
    shadeStrength: 0.52,
    zClip: [0, 2.04],
    yMaxScreen: 795,
    opacityFn: (u, v, _z, shade) => {
      const r = Math.hypot(u, v);
      if (r > 1.38) return 0;
      const rim = 1 - ease((r - 1.15) / 0.23);
      return leftA * 0.44 * shade * rim;
    },
    main: true,
  });

  const lX = camL.project([1.60, -1.36, 0]);
  const lY = camL.project([-1.78, 1.78, 0]);
  const lZ = camL.project([-1.36, -1.36, 2.26]);
  if (lX.visible && lX.y < 795) g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, lX.x, lX.y, 23, 'formula', {a: leftA * 0.9});
  if (lY.visible && lY.y < 795) g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, lY.x, lY.y, 23, 'formula', {a: leftA * 0.9});
  if (lZ.visible && lZ.y > 70) g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, lZ.x, lZ.y - 6, 24, 'formula', {a: leftA * 0.95});

  const pMin = camL.project([0, 0, convexBowlZ(0, 0)]);
  if (pMin.visible) {
    drawRing(g, pMin.x, pMin.y, 14, P.green, {st: 2.6, a: leftA * 0.95, glow: 14});
    drawGlowDot(g, pMin.x, pMin.y, 6.4, P.green, {a: leftA, glow: 16});
  }

  if (tDesc > 0.005) {
    const trail = prefixPath3D(BOWL_DESCENT_TRAJ, tDesc);
    const floorTrail: Vec3[] = trail.map(p => [p[0], p[1], 0.015]);
    drawCurve3D(g, camL, floorTrail, P.gold, {st: 1.5, a: leftA * 0.35, dashed: true});
    drawCurve3D(g, camL, trail, P.gold, {st: 3.6, a: leftA * 0.95, glow: 12, main: true});
    const cur = samplePath3D(BOWL_DESCENT_TRAJ, tDesc);
    const pr = camL.project(cur);
    if (pr.visible) {
      drawRing(g, pr.x, pr.y, 13, P.gold, {st: 2.4, a: leftA * 0.9, glow: 12});
      drawGlowDot(g, pr.x, pr.y, 7.2, P.gold, {a: leftA, glow: 16});
    }
  }

  safeText(g, 'Convex Bowl', 486, 828, 23, 'anchor', {color: P.coral, a: leftA * 0.92});

  // =========================================================================
  // RIGHT 3D STAGE: L03 Concave Log-Likelihood Dome l(theta_0, theta_1)
  // =========================================================================
  const rightA = intro * mix(0.28, 1, tRight);
  const camR = makeCam3D({
    yaw: -0.58 + orbit,
    pitch: 0.41,
    dist: 5.45,
    cx: 1434,
    cy: 492,
    scale: 810,
    target: [0, 0, 0.85],
    lightDir: [0.46, -0.54, 0.70],
  });

  g.tex(`\\max_{\\theta}\\; \\textcolor{${P.purple}}{\\ell(\\theta_0, \\theta_1)}`, 1434, 100, 38, 'formula', {
    a: rightA,
    glow: 10,
  });

  drawGrid3D(g, camR, {
    xRange: [-1.36, 1.36],
    yRange: [-1.36, 1.36],
    z: 0,
    stepX: 0.68,
    stepY: 0.68,
    color: P.blue,
    borderColor: P.cyan,
    a: rightA * 0.26,
    borderAlpha: rightA * 0.78,
    main: true,
  });
  drawAxes3D(g, camR, {
    xRange: [-1.36, 1.36],
    yRange: [-1.36, 1.36],
    zRange: [0, 2.08],
    origin: [-1.36, -1.36, 0],
    ticks: 4,
    color: P.gloss,
    a: rightA * 0.90,
    main: true,
  });

  drawIsoRing3D(g, camR, 0.44, 0.46, 0.01, P.gold, {st: 1.5, a: rightA * 0.46});
  drawIsoRing3D(g, camR, 0.84, 0.88, 0.01, P.cyan, {st: 1.4, a: rightA * 0.38});
  drawIsoRing3D(g, camR, 1.22, 1.26, 0.01, P.purple, {st: 1.3, a: rightA * 0.32});

  drawSurface3D(g, camR, concaveDomeZ, [-1.30, 1.30], [-1.30, 1.30], {
    nu: 22,
    nv: 22,
    color: P.cyan,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.62,
    a: rightA * 0.46,
    shadeStrength: 0.54,
    zClip: [0.05, 2.04],
    yMaxScreen: 795,
    opacityFn: (u, v, _z, shade) => {
      const r = Math.hypot(u, v);
      if (r > 1.38) return 0;
      const rim = 1 - ease((r - 1.15) / 0.23);
      return rightA * 0.46 * shade * rim;
    },
    main: true,
  });

  const rX = camR.project([1.60, -1.36, 0]);
  const rY = camR.project([-1.78, 1.78, 0]);
  const rZ = camR.project([-1.36, -1.36, 2.26]);
  if (rX.visible && rX.y < 795) g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, rX.x, rX.y, 23, 'formula', {a: rightA * 0.9});
  if (rY.visible && rY.y < 795) g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, rY.x, rY.y, 23, 'formula', {a: rightA * 0.9});
  if (rZ.visible && rZ.y > 70) g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)}`, rZ.x, rZ.y - 6, 24, 'formula', {a: rightA * 0.95});

  const pPeak = camR.project([0, 0, concaveDomeZ(0, 0) + 0.03]);
  const pFloorPeak = camR.project([0, 0, 0]);
  if (pPeak.visible && pFloorPeak.visible) {
    g.line([pFloorPeak.x, pFloorPeak.y, pPeak.x, pPeak.y], P.gold, 1.6, rightA * 0.55, false, false, true);
    drawRing(g, pPeak.x, pPeak.y, mix(12, 18, tAsc), P.gold, {st: 2.8, a: rightA, glow: 16});
    drawGlowDot(g, pPeak.x, pPeak.y, 6.8, P.gold, {a: rightA, glow: 18});
  }

  if (tAsc > 0.005) {
    const trail = prefixPath3D(DOME_ASCENT_TRAJ, tAsc);
    const floorTrail: Vec3[] = trail.map(p => [p[0], p[1], 0.015]);
    drawCurve3D(g, camR, floorTrail, P.cyan, {st: 1.5, a: rightA * 0.35, dashed: true});
    drawCurve3D(g, camR, trail, P.cyan, {st: 3.8, a: rightA * 0.98, glow: 14, main: true});
    const cur = samplePath3D(DOME_ASCENT_TRAJ, tAsc);
    const pr = camR.project(cur);
    if (pr.visible) {
      drawRing(g, pr.x, pr.y, 13, P.cyan, {st: 2.6, a: rightA * 0.95, glow: 14});
      drawGlowDot(g, pr.x, pr.y, 7.5, P.cyan, {a: rightA, glow: 18});
    }
  }

  safeText(g, 'Concave Hill', 1434, 828, 23, 'anchor', {color: P.cyan, a: rightA * 0.94});
}

// ===========================================================================
// s09 · l03_39_no_local_maxima_concavity (2600f) — SHOWCASE PNG #4
// Left-Center: Grand 3D concave log-likelihood dome with 4 opposite foothill ascents.
// Right: Synchronized 2D top-down iso-likelihood contour map proving radial convergence to theta*.
// ===========================================================================
const CONTOUR_AX = createAxes2D({
  x0: 1345,
  y0: 710,
  x1: 1785,
  y1: 270,
  xRange: [-1.45, 1.45],
  yRange: [-1.45, 1.45],
});

function noLocalMaximaConcavity(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tWorry = on(b, 'questionWorry', 46);
  const tNo = on(b, 'answerNo', 42);
  const tFocus = on(b, 'focus', 44);
  const wConcave = on(b, 'focus', 48);
  const tUnique = on(b, 'uniquePeak', 48);
  const tFour = on(b, 'fourStarts', 340);

  // Smooth orbital glide settling at f=2380 (220 frames static maxDelta = 0!)
  const yaw = -0.62 + 0.78 * ease(b.frame / 2380);
  const cam = makeCam3D({
    yaw,
    pitch: 0.40,
    dist: 5.25,
    cx: 650,
    cy: 492,
    scale: 880,
    target: [0, 0, 0.78],
    lightDir: [0.46, -0.54, 0.70],
  });

  if (wConcave > 0.005) {
    g.tex(`\\nabla^2 \\textcolor{${P.purple}}{\\ell(\\theta)} \\preceq 0 \\quad\\Longrightarrow\\quad \\text{Unique Global Max } \\textcolor{${P.gold}}{\\theta^*}`, 960, 96, 37, 'formula', {
      a: clamp(wConcave * 1.4),
      write: wConcave,
      glow: 10,
    });
  }

  drawGrid3D(g, cam, {
    xRange: [-1.40, 1.40],
    yRange: [-1.40, 1.40],
    z: 0,
    stepX: 0.70,
    stepY: 0.70,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.26,
    borderAlpha: intro * 0.78,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.40, 1.40],
    yRange: [-1.40, 1.40],
    zRange: [0, 2.08],
    origin: [-1.40, -1.40, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.88,
    main: true,
  });

  drawIsoRing3D(g, cam, 0.44, 0.46, 0.01, P.gold, {st: 1.5, a: intro * 0.44});
  drawIsoRing3D(g, cam, 0.86, 0.90, 0.01, P.cyan, {st: 1.4, a: intro * 0.38});
  drawIsoRing3D(g, cam, 1.24, 1.28, 0.01, P.purple, {st: 1.3, a: intro * 0.30});

  drawSurface3D(g, cam, concaveDomeZ, [-1.32, 1.32], [-1.32, 1.32], {
    nu: 24,
    nv: 24,
    color: P.cyan,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.64,
    a: intro * 0.48,
    shadeStrength: 0.54,
    zClip: [0.06, 2.06],
    yMaxScreen: 810,
    opacityFn: (u, v, _z, shade) => {
      const r = Math.hypot(u, v);
      if (r > 1.40) return 0;
      const rim = 1 - ease((r - 1.18) / 0.22);
      return intro * 0.48 * shade * rim;
    },
    main: true,
  });

  const pX = cam.project([1.62, -1.40, 0]);
  const pY = cam.project([-1.72, 1.66, 0]);
  const pZ = cam.project([-1.40, -1.40, 2.24]);
  if (pX.visible && pX.y < 810) g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, pX.x, pX.y, 24, 'formula', {a: intro * 0.9});
  if (pY.visible && pY.y < 810) g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, pY.x, pY.y, 24, 'formula', {a: intro * 0.9});
  if (pZ.visible && pZ.y > 70) g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)}`, pZ.x, pZ.y - 6, 25, 'formula', {a: intro * 0.95});

  // Brief hypothetical local-peak worry dismissed cleanly at `answerNo` (0 question marks!)
  const worryA = tWorry * (1 - ease((tNo - 0.15) / 0.75));
  if (worryA > 0.01) {
    const trapPos = cam.project([0.85, -0.58, concaveDomeZ(0.85, -0.58) + 0.18]);
    if (trapPos.visible) {
      drawRing(g, trapPos.x, trapPos.y, 24, P.coral, {st: 2.4, a: worryA * 0.85, glow: 8});
      if (tNo > 0.02) {
        drawCross(g, trapPos.x, trapPos.y, 18, P.coral, {st: 3.6, a: worryA * tNo, glow: 10});
      }
      safeText(g, 'No Local Peak', trapPos.x + 120, trapPos.y - 24, 21, 'gloss', {
        color: P.coral,
        a: worryA * 0.94,
      });
    }
  }

  // Single Unique Global Summit Beacon (zero idle sine pulse!)
  const pPeak = cam.project([0, 0, concaveDomeZ(0, 0) + 0.03]);
  const pBase = cam.project([0, 0, 0]);
  if (pPeak.visible && pBase.visible) {
    g.line([pBase.x, pBase.y, pPeak.x, pPeak.y], P.gold, 1.8, intro * mix(0.4, 0.85, tUnique), false, false, true);
    const ringR = mix(12, 18, tUnique);
    drawRing(g, pPeak.x, pPeak.y, ringR, P.gold, {st: 3.0, a: intro * mix(0.7, 1, tUnique), glow: 18});
    drawGlowDot(g, pPeak.x, pPeak.y, mix(6, 8.2, tUnique), P.gold, {a: intro, glow: 20});
    if (tUnique > 0.1) {
      g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, pPeak.x + 28, pPeak.y - 24, 27, 'formula', {
        a: ease((tUnique - 0.1) / 0.6),
        glow: 12,
      });
    }
  }

  // --- RIGHT PANEL: Synchronized 2D Top-Down Iso-Likelihood Contour Map ---
  const mapA = intro * mix(0.45, 1, tFocus);
  drawAxes2D(g, CONTOUR_AX, {
    a: mapA,
    xTicks: [-1, 0, 1],
    yTicks: [-1, 0, 1],
    gridAlpha: 0.10,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, CONTOUR_AX.x1 + 26, CONTOUR_AX.y0, 23, 'formula', {a: mapA, align: 'left'});
  g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, CONTOUR_AX.x0, CONTOUR_AX.y1 - 30, 23, 'formula', {a: mapA});
  safeText(g, 'Level Contours', 1565, 224, 21, 'gloss', {color: P.gloss, a: mapA * 0.90});

  const cx2 = CONTOUR_AX.px(0);
  const cy2 = CONTOUR_AX.py(0);
  const ringRadii = [
    [0.38, P.gold, 0.72],
    [0.74, P.cyan, 0.56],
    [1.10, P.blue, 0.44],
    [1.38, P.purple, 0.34],
  ] as const;
  for (const [rr, rcol, ra] of ringRadii) {
    const pxR = Math.abs(CONTOUR_AX.px(rr) - cx2);
    drawRing(g, cx2, cy2, pxR, rcol, {st: 1.8, a: mapA * ra, glow: 4, main: true});
  }
  drawRing(g, cx2, cy2, 13, P.gold, {st: 2.6, a: mapA * mix(0.6, 1, tUnique), glow: 14});
  drawGlowDot(g, cx2, cy2, 6.2, P.gold, {a: mapA, glow: 16});

  const trailColors = [P.cyan, P.gold, P.green, P.purple];
  if (tUnique > 0.05) {
    const startA = ease((tUnique - 0.05) / 0.55);
    FOUR_ASCENT_TRAJS.forEach((traj, idx) => {
      const col = trailColors[idx];
      const p0 = cam.project(traj[0]);
      if (p0.visible) {
        drawRing(g, p0.x, p0.y, 9, col, {st: 2.2, a: startA * 0.85, glow: 8});
      }
      const m0x = CONTOUR_AX.px(traj[0][0]);
      const m0y = CONTOUR_AX.py(traj[0][1]);
      drawRing(g, m0x, m0y, 7.5, col, {st: 2.2, a: mapA * startA * 0.9, glow: 6});

      if (tFour > 0.005) {
        const sub = prefixPath3D(traj, tFour);
        const floorSub: Vec3[] = sub.map(p => [p[0], p[1], 0.015]);
        drawCurve3D(g, cam, floorSub, col, {st: 1.5, a: 0.34, dashed: true});
        drawCurve3D(g, cam, sub, col, {st: 3.6, a: 0.96, glow: 12, main: true});
        const head = samplePath3D(traj, tFour);
        const ph = cam.project(head);
        if (ph.visible) {
          drawGlowDot(g, ph.x, ph.y, 7.6, col, {a: 1, glow: 16});
        }

        const pts2: Point[] = sub.map(p => [CONTOUR_AX.px(p[0]), CONTOUR_AX.py(p[1])]);
        if (pts2.length >= 2) {
          g.path(pts2, col, 3.0, mapA * 0.94, true, false, 10);
        }
        drawGlowDot(g, CONTOUR_AX.px(head[0]), CONTOUR_AX.py(head[1]), 6.5, col, {a: mapA, glow: 12});
      }
    });
  }
}

// ===========================================================================
// s10 · l03_40_negative_log_loss_logit_view (2799f) — SHOWCASE PNG #5
// Left: 3D concave dome l(theta) smoothly inverting 180 deg into convex bowl -l(theta).
// Right: 2D Remark 2.1.1 logistic / cross-entropy loss curves in logit t = theta^T x.
// Top: Unified Remark 2.1.1 cross-entropy identity.
// ===========================================================================
const LOGIT_AX = createAxes2D({
  x0: 1175,
  y0: 750,
  x1: 1805,
  y1: 318,
  xRange: [-4.0, 4.0],
  yRange: [0.0, 4.4],
});

function negativeLogLossLogitView(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tStat = on(b, 'statView', 42);
  const tDl = on(b, 'dlView', 44);
  const wEqNeg = on(b, 'negSign', 46);
  const tFlip = on(b, 'flip3d', 180);
  const tFocus = on(b, 'focus', 44);
  const tCross = on(b, 'crossEnt', 46);
  const wCross = on(b, 'crossEnt', 50);

  // --- TOP HERO EQUATION STAGE (strict phaseSwap between equivalence & Remark 2.1.1) ---
  const [eq1Out, eq2In] = phaseSwap(tCross);

  if (eq1Out > 0.005) {
    if (wEqNeg > 0.005) {
      g.tex(
        `\\max_{\\theta}\\; \\textcolor{${P.purple}}{\\ell(\\theta)} \\quad\\Longleftrightarrow\\quad \\min_{\\theta}\\; \\textcolor{${P.coral}}{-\\ell(\\theta)}`,
        960,
        112,
        45,
        'formula',
        {a: eq1Out * clamp(wEqNeg * 1.4), write: wEqNeg, glow: 10},
      );
    } else {
      g.tex(`\\max_{\\theta}\\; \\textcolor{${P.purple}}{\\ell(\\theta)}`, 960, 112, 45, 'formula', {
        a: intro * eq1Out * mix(0.7, 1, tStat),
        glow: 8,
      });
    }
  }

  if (eq2In > 0.005 && wCross > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\ell_{\\text{logistic}}(t, y)} = \\textcolor{${P.green}}{y\\log\\!\\left(1 + e^{-t}\\right)} + \\textcolor{${P.coral}}{(1 - y)\\log\\!\\left(1 + e^{t}\\right)},\\quad \\textcolor{${P.cyan}}{t = \\theta^T x}`, 960, 112, 35, 'formula', {
      a: eq2In * clamp(wCross * 1.4),
      write: wCross,
      glow: 10,
    });
  }

  // --- LEFT STAGE: 3D Concave Dome l(theta) Smoothly Flipping 180 deg into Convex Bowl -l(theta) ---
  // Smooth orbit settling cleanly at f=2520 (279 frames static maxDelta = 0!)
  const yaw = -0.62 + 0.64 * ease(b.frame / 2520);
  const cam = makeCam3D({
    yaw,
    pitch: 0.40,
    dist: 5.45,
    cx: 545,
    cy: 544,
    scale: 810,
    target: [0, 0, 1.02],
    lightDir: [0.46, -0.54, 0.70],
  });

  const flipU = ease(tFlip);
  const [domeColA, bowlColA] = crossfade(tFlip);
  const morphZ = (u: number, v: number) => mix(concaveDomeZ(u, v), negLogLikBowlZ(u, v), flipU);

  drawGrid3D(g, cam, {
    xRange: [-1.34, 1.34],
    yRange: [-1.34, 1.34],
    z: 0,
    stepX: 0.67,
    stepY: 0.67,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.74,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.34, 1.34],
    yRange: [-1.34, 1.34],
    zRange: [0, 2.15],
    origin: [-1.34, -1.34, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.88,
    main: true,
  });

  drawIsoRing3D(g, cam, 0.45, 0.47, 0.01, P.gold, {st: 1.5, a: intro * 0.44});
  drawIsoRing3D(g, cam, 0.86, 0.90, 0.01, P.cyan, {st: 1.4, a: intro * 0.34});
  drawIsoRing3D(g, cam, 1.22, 1.26, 0.01, P.purple, {st: 1.3, a: intro * 0.28});

  if (domeColA > 0.01) {
    drawSurface3D(g, cam, morphZ, [-1.28, 1.28], [-1.28, 1.28], {
      nu: 20,
      nv: 20,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.60,
      a: intro * domeColA * 0.46,
      shadeStrength: 0.52,
      zClip: [0.06, 2.08],
      yMaxScreen: 810,
      opacityFn: (u, v, _z, shade) => {
        const r = Math.hypot(u, v);
        if (r > 1.36) return 0;
        const rim = 1 - ease((r - 1.14) / 0.22);
        return intro * domeColA * 0.46 * shade * rim;
      },
      main: true,
    });
  }
  if (bowlColA > 0.01) {
    drawSurface3D(g, cam, morphZ, [-1.28, 1.28], [-1.28, 1.28], {
      nu: 20,
      nv: 20,
      color: P.coral,
      color2: P.orange,
      wireColor: P.gold,
      wireSt: 0.60,
      a: intro * bowlColA * 0.46,
      shadeStrength: 0.52,
      zClip: [0.06, 2.08],
      yMaxScreen: 810,
      opacityFn: (u, v, _z, shade) => {
        const r = Math.hypot(u, v);
        if (r > 1.36) return 0;
        const rim = 1 - ease((r - 1.14) / 0.22);
        return intro * bowlColA * 0.46 * shade * rim;
      },
      main: true,
    });
  }

  const zOpt = morphZ(0, 0);
  const pOpt = cam.project([0, 0, zOpt + 0.03]);
  const pOptFloor = cam.project([0, 0, 0]);
  if (pOpt.visible && pOptFloor.visible) {
    g.line([pOptFloor.x, pOptFloor.y, pOpt.x, pOpt.y], P.gold, 2.0, intro * 0.72, false, false, true, 6);
    drawRing(g, pOpt.x, pOpt.y, 15, P.gold, {st: 2.8, a: intro * domeColA, glow: 14});
    drawGlowDot(g, pOpt.x, pOpt.y, 7.0, P.gold, {a: intro * domeColA, glow: 16});
    drawRing(g, pOpt.x, pOpt.y, 15, P.green, {st: 2.8, a: intro * bowlColA, glow: 14});
    drawGlowDot(g, pOpt.x, pOpt.y, 7.0, P.green, {a: intro * bowlColA, glow: 16});
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, pOptFloor.x + 28, pOptFloor.y + 8, 25, 'formula', {
      a: intro * 0.95,
      glow: 8,
    });
  }

  const mX = cam.project([1.58, -1.34, 0]);
  const mY = cam.project([-1.78, 1.78, 0]);
  if (mX.visible && mX.y < 810) g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, mX.x, mX.y, 23, 'formula', {a: intro * 0.9});
  if (mY.visible && mY.y < 810) g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, mY.x, mY.y, 23, 'formula', {a: intro * 0.9});

  const [lblDomeA, lblBowlA] = phaseSwap(tFlip);
  if (lblDomeA > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\ell(\\theta)}`, 545, 252, 31, 'formula', {a: intro * lblDomeA, glow: 8});
  }
  if (lblBowlA > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{-\\ell(\\theta)}`, 545, 252, 31, 'formula', {a: intro * lblBowlA, glow: 10});
  }

  // --- RIGHT STAGE: 2D Logit Cross-Entropy / Softplus Loss Curves (Remark 2.1.1) ---
  const rightA = intro * mix(0.28, 1, tDl * 0.35 + tFocus * 0.65);
  drawAxes2D(g, LOGIT_AX, {
    a: rightA,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 1, 2, 3, 4],
    gridAlpha: 0.11,
    main: true,
  });
  const xZero = LOGIT_AX.px(0);
  g.line([xZero, LOGIT_AX.y0, xZero, LOGIT_AX.y1], P.gloss, 1.8, rightA * 0.55, false, false, true);
  g.tex(`\\textcolor{${P.cyan}}{t = \\theta^T x}`, LOGIT_AX.x1 + 16, LOGIT_AX.y0 + 62, 23, 'formula', {
    a: rightA * 0.95,
    align: 'right',
  });
  g.tex(`\\textcolor{${P.coral}}{\\text{Loss}}`, LOGIT_AX.x0, LOGIT_AX.y1 - 30, 23, 'formula', {a: rightA * 0.92});

  drawCurve2D(g, LOGIT_AX, t => softplus(-t), {
    color: P.green,
    st: 3.8,
    a: rightA * 0.96,
    t: clamp(intro * 0.2 + tFocus * 0.8),
    glow: 12,
    main: true,
  });
  g.tex(`\\textcolor{${P.green}}{y=1:\\; \\log(1+e^{-t})}`, LOGIT_AX.px(-1.55), LOGIT_AX.py(3.98), 24, 'formula', {
    a: rightA * mix(0.55, 1, tCross),
    glow: 6,
  });

  drawCurve2D(g, LOGIT_AX, t => softplus(t), {
    color: P.coral,
    st: 3.8,
    a: rightA * 0.96,
    t: clamp(intro * 0.2 + tFocus * 0.8),
    glow: 12,
    main: true,
  });
  g.tex(`\\textcolor{${P.coral}}{y=0:\\; \\log(1+e^{t})}`, LOGIT_AX.px(1.55), LOGIT_AX.py(3.98), 24, 'formula', {
    a: rightA * mix(0.55, 1, tCross),
    glow: 6,
  });

  // Intersection beacon at (t = 0, log 2 = 0.693) centered cleanly inside open upper V pocket
  const pLog2X = LOGIT_AX.px(0);
  const pLog2Y = LOGIT_AX.py(Math.log(2));
  drawGlowDot(g, pLog2X, pLog2Y, 6.8, P.gold, {a: rightA * mix(0.5, 1, tCross), glow: 12});
  safeText(g, '0.693', pLog2X, pLog2Y - 56, 20, 'number', {
    color: P.gold,
    a: rightA * mix(0.5, 1, tCross),
    align: 'center',
  });
  safeText(g, 'Remark 2.1.1', 1805, 256, 20, 'gloss', {color: P.gloss, a: rightA * tCross * 0.82, align: 'right'});
}

// ---------------------------------------------------------------------------
// Export Act 4 Painter Table
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l03_31_bernoulli_prob_assumptions: bernoulliProbAssumptions,
  l03_32_compact_exponent_trick: compactExponentTrick,
  l03_33_logistic_likelihood_product: logisticLikelihoodProduct,
  l03_34_logistic_log_likelihood: logisticLogLikelihood,
  l03_35_log_loss_penalty_geometry: logLossPenaltyGeometry,
  l03_36_predicting_new_patient: predictingNewPatient,
  l03_37_ascent_vs_descent_sign: ascentVsDescentSign,
  l03_38_3d_concave_likelihood_hill: concaveLikelihoodHill3D,
  l03_39_no_local_maxima_concavity: noLocalMaximaConcavity,
  l03_40_negative_log_loss_logit_view: negativeLogLossLogitView,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
