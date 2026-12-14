import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  ease,
  mix,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Abramowitz & Stegun 7.1.26 error function approximation (max err < 1.5e-7). */
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(x: number, mu = 0, sigma = 1): number {
  return 0.5 * (1 + erfApprox((x - mu) / (sigma * Math.SQRT2)));
}

/** Smooth bimodal continuous density (total area = 1.0) for universal CDF visuals. */
function wavePdf(x: number): number {
  return 0.58 * normalPdf(x, -0.75, 0.72) + 0.42 * normalPdf(x, 0.95, 0.65);
}

function waveCdf(x: number): number {
  return 0.58 * normalCdf(x, -0.75, 0.72) + 0.42 * normalCdf(x, 0.95, 0.65);
}

/** Uniform[a, b] CDF helper. */
function uniformCdf(x: number, a: number, b: number): number {
  if (x <= a) return 0;
  if (x >= b) return 1;
  return (x - a) / (b - a);
}

/** Smooth filled region beneath a 2D curve using g.poly (zero g.rect() boxes). */
function drawShadedUnderCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xStart: number,
  xEnd: number,
  color: string,
  {fillAlpha = 0.26, a = 1, steps = 64, lineColor}: {fillAlpha?: number; a?: number; steps?: number; lineColor?: string} = {},
): void {
  if (a <= 0.01 || xEnd <= xStart + 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xStart), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xStart, xEnd, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xEnd), yBase]);
  g.poly(pts, {fill: color, fillAlpha, a, line: lineColor, st: lineColor ? 1.2 : 0, main: false});
}

/** Shaded Uniform plateau polygon from xStart to xEnd at height h (uses g.poly, zero g.rect()). */
function drawShadedSlab(
  g: Stage,
  ax: Axes2D,
  xStart: number,
  xEnd: number,
  h: number,
  color: string,
  {fillAlpha = 0.28, a = 1}: {fillAlpha?: number; a?: number} = {},
): void {
  if (a <= 0.01 || xEnd <= xStart + 1e-4) return;
  const xL = ax.px(xStart);
  const xR = ax.px(xEnd);
  const yB = ax.py(0);
  const yT = ax.py(h);
  g.poly(
    [
      [xL, yB],
      [xL, yT],
      [xR, yT],
      [xR, yB],
    ],
    {fill: color, fillAlpha, a, st: 0, main: false},
  );
}

function circlePoints(cx: number, cy: number, rx: number, ry: number, segs = 48, a0 = 0, a1 = Math.PI * 2): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Evaluate a cubic Bezier point at parameter u in [0, 1]. */
function evalBezier(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const s = 1 - t;
  const x = s * s * s * p0[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * p1[0];
  const y = s * s * s * p0[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * p1[1];
  return [x, y];
}

/** Crisp vertical 3B1B vector curly brace spanning yTop..yBot at baseline x (zero boxes). */
function drawVerticalBrace(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  {
    dir = 'right' as 'right' | 'left',
    depth = 16,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  const span = Math.abs(yBot - yTop);
  if (a <= 0.01 || span < 14) return;
  const y0 = Math.min(yTop, yBot);
  const y1 = Math.max(yTop, yBot);
  const ym = (y0 + y1) * 0.5;
  const s = dir === 'right' ? 1 : -1;
  const r = Math.min(depth, span * 0.18);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  // Upper half: outer curl -> vertical -> center cusp
  g.bezier([x, y0], [xMid, y0], [xMid, y0 + r * 0.4], [xMid, y0 + r], color, {st, a, glow});
  if (ym - r > y0 + r + 1) {
    g.line([xMid, y0 + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

  // Lower half: center cusp -> vertical -> outer curl
  g.bezier([xTip, ym], [xMid + s * depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (y1 - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, y1 - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, y1 - r], [xMid, y1 - r * 0.4], [xMid, y1], [x, y1], color, {st, a, glow});
}

/** Smooth ramp helper for arbitrary numeric frame (allows freezing clock cleanly on question holds). */
function rampAt(frame: number, startFrame: number, dur = 36): number {
  return ease((frame - startFrame) / Math.max(1, dur));
}

// ============================================================================
// ACT 3 SCENES — THE UNIFYING CUMULATIVE DISTRIBUTION FUNCTION (s17 .. s24)
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s17: Unifying Discrete and Continuous RVs
  // Split theater: Discrete stems (sum p_X) left + Continuous wave (int f_X) right
  // converging via luminous golden flow ribbons into one unifying crest F_X(x).
  // --------------------------------------------------------------------------
  s17_why_unify_discrete_cont: (g, b) => {
    const intro = b.intro(0.5);
    const tDisc = onAt(b, 482, 64); // 485:discrete
    const tCont = onAt(b, 912, 64); // 916:continuous
    const tDivide = onAt(b, 1745, 56); // 1748:two 1770:separate 1792:proofs
    const tProofA = onAt(b, 1852, 54); // 1852:one 1864:proof 1880:with 1898:sigmas
    const tProofB = onAt(b, 2038, 54); // 2038:a 2045:twin 2062:proof 2081:with 2095:integrals
    const tQuestion = onAt(b, 2410, 58); // 2407:is 2417:there 2431:one 2459:universal
    const tRibbons = onAt(b, 2610, 120); // 2610:describes 2638:discrete 2672:and 2700:continuous
    const tReveal = onAt(b, 3364, 64); // 3356:name 3370:is -> h3In/cdfIn enters 3396 on 3394:Cumulative
    const tCdfTag = onAt(b, 3510, 32); // 3515:or 3517:CDF (finishes 3542 <= 3545)

    const [h1Out, h2In] = phaseSwap(tQuestion);
    const [h2Out, h3In] = phaseSwap(tReveal);

    // Top floating header (strictly mutually exclusive via phaseSwap)
    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'Two Parallel Worlds of Probability', 960, 80, 32, 'anchor', {
        color: P.lightCyan,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      safeText(g, 'One Universal Mathematical Object?', 960, 80, 32, 'anchor', {
        color: P.gold,
        a: h2In * h2Out,
        weight: 700,
      });
    }
    if (h3In > 0.005) {
      safeText(g, 'Cumulative Distribution Function', 960, 80, 34, 'anchor', {
        color: P.gold,
        a: h3In,
        weight: 700,
      });
    }

    // Left Theater: Discrete PMF Stems
    const axL = createAxes2D({
      x0: 120,
      x1: 770,
      y0: 700,
      y1: 425,
      xRange: [0, 6],
      yRange: [0, 0.42],
    });
    const aL = Math.max(intro * 0.25, tDisc);
    drawAxes2D(g, axL, {
      a: aL * 0.88,
      xTicks: [1, 2, 3, 4, 5],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.09,
    });
    safeText(g, 'Discrete PMF', 445, 376, 24, 'anchor', {color: P.cyan, a: tDisc, weight: 700});

    const discData = [
      {x: 1, p: 0.12},
      {x: 2, p: 0.26},
      {x: 3, p: 0.34},
      {x: 4, p: 0.19},
      {x: 5, p: 0.09},
    ];
    discData.forEach((d, idx) => {
      const st = onAt(b, 520 + idx * 36, 46); // 517:random 544:variables .. 698:functions
      if (st <= 0.01) return;
      const sx = axL.px(d.x);
      const sy = mix(axL.y0, axL.py(d.p), st);
      g.line([sx, axL.y0, sx, sy], P.cyan, 4.2, st * 0.96, false, true, false, 8);
      drawGlowDot(g, sx, sy, 8.5 * st, P.cyan, {a: st, glow: 12, main: true});
    });

    if (tDisc > 0.05) {
      const eqL = onAt(b, 752, 58); // 754:summation 785:formulas
      g.tex(`\\sum_{x} \\textcolor{${P.cyan}}{p_X(x)} = 1`, 445, 796, 34, 'formula', {
        color: P.white,
        a: clamp(eqL * 1.4),
        write: eqL,
        glow: 8,
      });
    }

    // Right Theater: Continuous PDF Density Wave
    const axR = createAxes2D({
      x0: 1150,
      x1: 1800,
      y0: 700,
      y1: 425,
      xRange: [-3.2, 3.2],
      yRange: [0, 0.44],
    });
    const aR = Math.max(intro * 0.25, tCont);
    drawAxes2D(g, axR, {
      a: aR * 0.88,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.09,
    });
    safeText(g, 'Continuous PDF', 1475, 376, 24, 'anchor', {color: P.green, a: tCont, weight: 700});

    if (tCont > 0.01) {
      const waveT = onAt(b, 950, 108); // 952:random 977:variables .. 1055:probability 1088:density
      const xEnd = mix(-3.2, 3.2, waveT);
      drawShadedUnderCurve(g, axR, wavePdf, -3.2, xEnd, P.green, {
        fillAlpha: 0.24,
        a: tCont,
        steps: 64,
      });
      drawCurve2D(g, axR, wavePdf, {
        color: P.green,
        st: 3.8,
        a: tCont,
        t: waveT,
        glow: 10,
        steps: 100,
      });
      const eqR = onAt(b, 1170, 58); // 1171:integral 1194:formulas
      g.tex(`\\int_{-\\infty}^{\\infty} \\textcolor{${P.green}}{f_X(x)}\\,dx = 1`, 1475, 796, 34, 'formula', {
        color: P.white,
        a: clamp(eqR * 1.4),
        write: eqR,
        glow: 8,
      });
    }

    // Center Coral Divide & Parallel-Proof Burden (fades out cleanly before golden unification!)
    const divideA = tDivide * h1Out;
    if (divideA > 0.01) {
      g.line([960, 210, 960, 750], P.coral, 2.4, divideA * 0.78, false, false, true, 8);
      safeText(g, 'Separate Worlds', 960, 178, 22, 'anchor', {color: P.coral, a: divideA * 0.9, weight: 700});
    }

    const proofAA = tProofA * h1Out;
    if (proofAA > 0.01) {
      g.tex(`\\text{Proof A: } \\textcolor{${P.cyan}}{\\sum}`, 445, 250, 30, 'formula', {
        color: P.gloss,
        a: proofAA,
        glow: 4,
      });
      drawCalloutArc(g, [445, 282], [445, 345], {bend: 0.0, color: P.cyan, st: 2.0, a: proofAA * 0.7, t: proofAA});
    }
    const proofBA = tProofB * h1Out;
    if (proofBA > 0.01) {
      g.tex(`\\text{Proof B: } \\textcolor{${P.green}}{\\int}`, 1475, 250, 30, 'formula', {
        color: P.gloss,
        a: proofBA,
        glow: 4,
      });
      drawCalloutArc(g, [1475, 282], [1475, 345], {bend: 0.0, color: P.green, st: 2.0, a: proofBA * 0.7, t: proofBA});
    }

    // Converging Golden Flow Ribbons into One Unifying Crest F_X(x)
    if (tRibbons > 0.01) {
      const cx = 960;
      const cy = 248;
      const rCrest = 86;

      // Multi-strand left & right Bezier streamlines rising from both worlds to the golden crest
      const leftStrands: [Point, Point, Point, Point][] = [
        [[460, 445], [560, 265], [730, 225], [cx - rCrest - 6, cy - 12]],
        [[555, 500], [670, 330], [775, 260], [cx - rCrest - 6, cy + 4]],
        [[640, 560], [755, 395], [810, 295], [cx - rCrest - 2, cy + 22]],
      ];
      const rightStrands: [Point, Point, Point, Point][] = [
        [[1460, 445], [1360, 265], [1190, 225], [cx + rCrest + 6, cy - 12]],
        [[1365, 500], [1250, 330], [1145, 260], [cx + rCrest + 6, cy + 4]],
        [[1280, 560], [1165, 395], [1110, 295], [cx + rCrest + 2, cy + 22]],
      ];

      leftStrands.forEach(([p0, c1, c2, p1], idx) => {
        const strandCol = idx === 1 ? P.gold : P.cyan;
        g.bezier(p0, c1, c2, p1, strandCol, {
          st: idx === 1 ? 3.4 : 2.1,
          a: tRibbons * (idx === 1 ? 0.94 : 0.64),
          t: tRibbons,
          arrow: idx === 1,
          glow: idx === 1 ? 12 : 6,
        });
      });
      rightStrands.forEach(([p0, c1, c2, p1], idx) => {
        const strandCol = idx === 1 ? P.gold : P.green;
        g.bezier(p0, c1, c2, p1, strandCol, {
          st: idx === 1 ? 3.4 : 2.1,
          a: tRibbons * (idx === 1 ? 0.94 : 0.64),
          t: tRibbons,
          arrow: idx === 1,
          glow: idx === 1 ? 12 : 6,
        });
      });

      // Flowing energy beads traveling along central streamlines during unification
      const beadProg = clamp((b.frame - 2700) / 760); // 2700..3460 <= 3545
      if (beadProg > 0.01 && beadProg < 0.99) {
        const bA = Math.sin(beadProg * Math.PI) * tRibbons;
        for (let k = 0; k < 3; k++) {
          const u = (beadProg * 2.2 + k * 0.33) % 1;
          const ptL = evalBezier(leftStrands[1][0], leftStrands[1][1], leftStrands[1][2], leftStrands[1][3], u);
          const ptR = evalBezier(rightStrands[1][0], rightStrands[1][1], rightStrands[1][2], rightStrands[1][3], u);
          drawGlowDot(g, ptL[0], ptL[1], 5.5, P.gold, {a: bA, glow: 12});
          drawGlowDot(g, ptR[0], ptR[1], 5.5, P.gold, {a: bA, glow: 12});
        }
      }

      // Central Radiant Golden Crest (zero boxes — luminous nested rings!)
      const crestPts = circlePoints(cx, cy, rCrest, rCrest, 64);
      g.poly(crestPts, {fill: P.bg, fillAlpha: 0.94, a: tRibbons, st: 0, main: false});
      g.poly(crestPts, {fill: P.gold, fillAlpha: mix(0.06, 0.14, tReveal), a: tRibbons, st: 0, main: false});
      drawRing(g, cx, cy, rCrest, P.gold, {st: 3.4, a: tRibbons * 0.96, glow: 14, segs: 64, main: true});
      drawRing(g, cx, cy, rCrest + 16, P.gold, {st: 1.4, a: tReveal * 0.55, glow: 8, segs: 64});

      // Inside crest: '?' cleanly phaseSwaps into F_X(x)
      const [qOut, cdfIn] = phaseSwap(tReveal);
      if (qOut > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{?}`, cx, cy, 56, 'formula', {a: tRibbons * qOut, glow: 12});
      }
      if (cdfIn > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{F_X(x)}`, cx, cy, 48, 'formula', {a: cdfIn, glow: 14});
      }
      if (tCdfTag > 0.01) {
        safeText(g, 'CDF', cx, cy + rCrest + 44, 26, 'anchor', {color: P.gold, a: tCdfTag, weight: 700});
      }
    }
  },

  // --------------------------------------------------------------------------
  // s18: The Universal Definition: F_X(x) = P(X <= x)
  // Dual synchronized scan: vertical cursor sweeping across a continuous PDF
  // (shading left tail) and a discrete PMF (accumulating left stems).
  // --------------------------------------------------------------------------
  s18_cdf_universal_def: (g, b) => {
    const intro = b.intro(0.5);
    const tDef = onAt(b, 420, 66); // 427:F 446:sub 474:X 494:of 516:x
    const tScan = onAt(b, 1140, 960); // 1147:at 1170:any 1184:point .. 2100 (discrete/continuous)
    const tSettle = onAt(b, 2200, 130); // 2194:Only 2209:the 2225:computational 2261:recipe
    const tContEq = onAt(b, 2565, 125); // 2570:F sub X of x by 2683:integrating (dur=125 < 155)
    const tDiscEq = onAt(b, 3115, 115); // 3116:add up the PMF values p sub X (dur=115 < 155)
    const tUnify = onAt(b, 3826, 68); // 3832:universally 3860:defined (finishes 3894 <= 4020)

    // Top hero universal formula
    const [preOut, defIn] = phaseSwap(onAt(b, 376, 60)); // 379:written -> defIn enters 408 on 394:capital 427:F
    if (intro > 0.005 && preOut > 0.005) {
      safeText(g, 'Universal Definition of the CDF', 960, 86, 34, 'anchor', {
        color: P.gold,
        a: intro * preOut,
        weight: 700,
      });
    }
    if (defIn > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\mathbb{P}\\bigl(X \\le \\textcolor{${P.gold}}{x}\\bigr)`,
        960,
        88,
        48,
        'formula',
        {color: P.white, a: defIn, glow: 12},
      );
    }

    // Synchronized scan parameter u in [0, 1]: sweeps across [-2.6, 2.5], then settles at illustrative 0.62
    const uSweep = mix(0.18, 0.92, tScan);
    const uLive = mix(uSweep, 0.59, tSettle);

    // Left Stage: Continuous PDF Scan
    const axL = createAxes2D({
      x0: 130,
      x1: 865,
      y0: 595,
      y1: 265,
      xRange: [-3.2, 3.2],
      yRange: [0, 0.45],
    });
    drawAxes2D(g, axL, {
      a: intro * 0.9,
      xTicks: [-3, -2, -1, 0, 1, 2, 3],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });
    safeText(g, 'Continuous PDF', 140, 214, 24, 'anchor', {color: P.cyan, a: intro * 0.94, align: 'left', weight: 700});

    const xCont = mix(-2.75, 2.75, uLive);
    const contArea = waveCdf(xCont);

    drawShadedUnderCurve(g, axL, wavePdf, -3.2, xCont, P.cyan, {
      fillAlpha: 0.3,
      a: intro * clamp(0.45 + 0.55 * tDef),
      steps: 72,
    });
    drawCurve2D(g, axL, wavePdf, {
      color: P.cyan,
      st: 3.8,
      a: intro,
      t: clamp(intro * 1.4),
      glow: 10,
      steps: 110,
    });

    // Golden vertical cursor on continuous axis
    const sxC = axL.px(xCont);
    const syC = axL.py(wavePdf(xCont));
    const aCur = onAt(b, 1075, 48); // 1081:a 1096:scanning 1120:cursor
    const aArrow = onAt(b, 1555, 44); // 1562:at 1585:or 1612:to 1621:the 1628:left
    if (aCur > 0.01) {
      g.line([sxC, axL.y0, sxC, axL.y1 - 8], P.gold, 2.6, aCur * 0.92, false, true, true, 10);
      drawGlowDot(g, sxC, syC, 7, P.gold, {a: aCur, glow: 14, main: true});
      drawGlowDot(g, sxC, axL.y0, 5.5, P.gold, {a: aCur, glow: 8});
      // Leftward accumulation arrow showing "at or to the left of x"
      if (aArrow > 0.01 && sxC > axL.x0 + 90) {
        g.line([sxC - 12, axL.y1 + 26, Math.max(axL.x0 + 26, sxC - 115), axL.y1 + 26], P.gold, 2.4, aCur * aArrow * 0.85, true, false, false, 6);
      }
      g.tex(`\\textcolor{${P.gold}}{F_X(x) = ${contArea.toFixed(2)}}`, 860, 214, 26, 'formula', {
        a: aCur,
        align: 'right',
        glow: 6,
      });
    }

    // Center subtle divider
    g.line([960, 215, 960, 640], P.axis, 1.3, intro * 0.42, false, false, true);

    // Right Stage: Discrete PMF Scan
    const axR = createAxes2D({
      x0: 1055,
      x1: 1790,
      y0: 595,
      y1: 265,
      xRange: [0, 6],
      yRange: [0, 0.45],
    });
    drawAxes2D(g, axR, {
      a: intro * 0.9,
      xTicks: [1, 2, 3, 4, 5],
      yTicks: [0, 0.2, 0.4],
      gridAlpha: 0.1,
    });
    safeText(g, 'Discrete PMF', 1065, 214, 24, 'anchor', {color: P.green, a: intro * 0.94, align: 'left', weight: 700});

    const discPts = [
      {k: 1, p: 0.12},
      {k: 2, p: 0.24},
      {k: 3, p: 0.30},
      {k: 4, p: 0.22},
      {k: 5, p: 0.12},
    ];
    const xDisc = mix(0.25, 5.65, uLive);
    let discSum = 0;
    for (const d of discPts) {
      if (d.k <= xDisc) discSum += d.p;
    }

    // Soft left-region floor glow on discrete stage up to xDisc
    if (aCur > 0.01 && xDisc > 0.1) {
      g.poly(
        [
          [axR.x0, axR.y0],
          [axR.x0, axR.y1 + 20],
          [axR.px(xDisc), axR.y1 + 20],
          [axR.px(xDisc), axR.y0],
        ],
        {fill: P.green, fillAlpha: 0.08, a: aCur, st: 0, main: false},
      );
    }

    // Draw each stem with smooth crossfade (ZERO 1-frame color snap!)
    for (const d of discPts) {
      const sx = axR.px(d.k);
      const sy = axR.py(d.p);
      const activeT = clamp((xDisc - (d.k - 0.18)) / 0.28);
      const [aIdle, aAct] = crossfade(activeT);

      if (aIdle > 0.01) {
        g.line([sx, axR.y0, sx, sy], P.axis, 3.6, intro * aIdle * 0.85, false, false);
        drawGlowDot(g, sx, sy, 7.5, P.axis, {a: intro * aIdle * 0.85, glow: 0, coreRatio: 0.2});
      }
      if (aAct > 0.01) {
        g.line([sx, axR.y0, sx, sy], P.green, 4.6, intro * aAct * 0.98, false, true, false, 10);
        drawGlowDot(g, sx, sy, 9.0, P.gold, {a: intro * aAct, glow: 14, main: true});
      }
    }

    // Golden vertical cursor on discrete axis
    if (aCur > 0.01) {
      const sxD = axR.px(xDisc);
      g.line([sxD, axR.y0, sxD, axR.y1 - 8], P.gold, 2.6, aCur * 0.92, false, true, true, 10);
      drawGlowDot(g, sxD, axR.y0, 5.5, P.gold, {a: aCur, glow: 8});
      if (aArrow > 0.01 && sxD > axR.x0 + 90) {
        g.line([sxD - 12, axR.y1 + 26, Math.max(axR.x0 + 26, sxD - 115), axR.y1 + 26], P.gold, 2.4, aCur * aArrow * 0.85, true, false, false, 6);
      }
      g.tex(`\\textcolor{${P.gold}}{F_X(x) = ${discSum.toFixed(2)}}`, 1785, 214, 26, 'formula', {
        a: aCur,
        align: 'right',
        glow: 6,
      });
    }

    // Computational Recipes Below Each Stage (well below tick labels y = 622)
    if (tContEq > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\int_{-\\infty}^{x} \\textcolor{${P.cyan}}{f_X(t)}\\,dt`,
        498,
        718,
        34,
        'formula',
        {color: P.white, a: clamp(tContEq * 1.4), write: tContEq, glow: 8},
      );
    }
    if (tDiscEq > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\sum_{k \\le x} \\textcolor{${P.green}}{p_X(k)}`,
        1422,
        718,
        34,
        'formula',
        {color: P.white, a: clamp(tDiscEq * 1.4), write: tDiscEq, glow: 8},
      );
    }

    // Bottom unifying curly brace gathering both recipes under one universal object
    if (tUnify > 0.01) {
      drawBrace(g, 290, 1630, 782, {dir: 'down', depth: 18, color: P.gold, st: 2.4, a: tUnify, glow: 8});
      safeText(g, 'One Universal CDF', 960, 834, 26, 'anchor', {color: P.gold, a: tUnify, weight: 700});
    }
  },

  // --------------------------------------------------------------------------
  // s19: Tracing the Continuous Uniform CDF Ramp
  // Stacked top/bottom axes: top shades Uniform[a, b] up to moving cursor x;
  // bottom traces exact linear ramp (x - a) / (b - a) locking flat at 1 beyond b.
  // --------------------------------------------------------------------------
  s19_uniform_cdf_ramp: (g, b) => {
    const intro = b.intro(0.5);
    const tLeft = onAt(b, 920, 310); // 926:starts flat at zero -> reaches a at 1230 (1186:touches 1212:a)
    const tRamp = onAt(b, 1356, 1590); // 1356:crosses a -> reaches b at 2946 (2936:endpoint 2992:b)
    const tRight = onAt(b, 3362, 430); // 3362:Moving x further to the right -> finishes 3792 <= 3841

    const tEq1 = onAt(b, 935, 68); // 926:starts 954:flat 980:at 998:zero
    const tEq2 = onAt(b, 2550, 84); // 2549:given 2575:by 2592:x minus a divided by b minus a
    const tEq3 = onAt(b, 3600, 80); // 3599:capital F sub X of x locks permanently flat at height one

    const aVal = 1.5;
    const bVal = 4.5;
    const pdfH = 1 / (bVal - aVal); // 1/3

    // Cursor position piecewise smooth along real line [0.25 .. 5.75]
    const xCur = 0.25 + (aVal - 0.25) * tLeft + (bVal - aVal) * tRamp + (5.75 - bVal) * tRight;
    const fCur = uniformCdf(xCur, aVal, bVal);

    // Top Hero Header
    g.tex(
      `\\textcolor{${P.cyan}}{X \\sim \\mathrm{Unif}[a,\\, b]} \\qquad\\Longrightarrow\\qquad \\textcolor{${P.gold}}{F_X(x)}`,
      960,
      82,
      40,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );

    // Stacked Top (PDF) and Bottom (CDF) Axes
    const topAx = createAxes2D({
      x0: 180,
      x1: 1180,
      y0: 410,
      y1: 205,
      xRange: [0, 6],
      yRange: [0, 0.48],
    });
    const botAx = createAxes2D({
      x0: 180,
      x1: 1180,
      y0: 805,
      y1: 525,
      xRange: [0, 6],
      yRange: [0, 1.15],
    });

    const xFmtAB = (v: number) => (Math.abs(v - aVal) < 0.05 ? 'a' : Math.abs(v - bVal) < 0.05 ? 'b' : '');

    // --- TOP AXIS: Uniform[a, b] PDF ---
    drawAxes2D(g, topAx, {
      a: intro * 0.9,
      xTicks: [aVal, bVal],
      xFmt: xFmtAB,
      yTicks: [0, pdfH],
      yFmt: (v) => (v < 0.05 ? '0' : '1/(b-a)'),
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(t)}`, 112, 200, 26, 'formula', {a: intro * 0.92});
    safeText(g, 'Uniform PDF', 1170, 198, 22, 'anchor', {color: P.cyan, a: intro * 0.9, align: 'right', weight: 700});

    // Shaded area from a up to clamp(xCur, a, b)
    const shadeEnd = Math.min(bVal, Math.max(aVal, xCur));
    if (shadeEnd > aVal + 0.01) {
      drawShadedSlab(g, topAx, aVal, shadeEnd, pdfH, P.cyan, {fillAlpha: 0.34, a: intro});
    }

    // PDF roof and zero tails
    const xa = topAx.px(aVal);
    const xb = topAx.px(bVal);
    const yPdfTop = topAx.py(pdfH);
    g.line([topAx.x0, topAx.y0, xa, topAx.y0], P.cyan, 3.0, intro * 0.72, false, false);
    g.line([xa, yPdfTop, xb, yPdfTop], P.cyan, 4.0, intro * 0.96, false, true, false, 10);
    g.line([xb, topAx.y0, topAx.x1, topAx.y0], P.cyan, 3.0, intro * 0.72, false, false);
    g.line([xa, topAx.y0, xa, yPdfTop], P.cyan, 1.8, intro * 0.55, false, false, true);
    g.line([xb, topAx.y0, xb, yPdfTop], P.cyan, 1.8, intro * 0.55, false, false, true);

    // Growing width curly brace (x - a) inside [a, b] when width is wide enough for zero clutter
    const curPx = topAx.px(xCur);
    const braceA = clamp((shadeEnd - aVal - 0.55) / 0.35) * (1 - clamp((tRight - 0.05) / 0.25));
    if (braceA > 0.01) {
      const endPx = topAx.px(shadeEnd);
      drawBrace(g, xa, endPx, yPdfTop - 6, {dir: 'up', depth: 14, color: P.gold, st: 2.0, a: braceA, glow: 6});
      g.tex(`\\textcolor{${P.gold}}{x - a}`, (xa + endPx) * 0.5, yPdfTop - 42, 24, 'formula', {
        a: braceA,
        glow: 6,
      });
    }

    // --- BOTTOM AXIS: Uniform CDF Ramp ---
    drawAxes2D(g, botAx, {
      a: intro * 0.9,
      xTicks: [aVal, bVal],
      xFmt: xFmtAB,
      yTicks: [0, 0.5, 1],
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.gold}}{F_X(x)}`, 112, 520, 26, 'formula', {a: intro * 0.92});
    safeText(g, 'Uniform CDF', 210, 520, 22, 'anchor', {color: P.gold, a: intro * 0.9, align: 'left', weight: 700});

    // Horizontal asymptote at F_X = 1
    const yOne = botAx.py(1);
    g.line([botAx.x0, yOne, botAx.x1, yOne], P.green, 1.8, intro * 0.55, false, false, true);

    // Subtle faint guide for full ramp
    g.line([botAx.x0, botAx.y0, xa, botAx.y0], P.axis, 1.6, intro * 0.32, false, false, true);
    g.line([xa, botAx.y0, xb, yOne], P.axis, 1.6, intro * 0.32, false, false, true);
    g.line([xb, yOne, botAx.x1, yOne], P.axis, 1.6, intro * 0.32, false, false, true);

    // Traced luminous CDF up to xCur
    const pLeftEnd = Math.min(xCur, aVal);
    if (pLeftEnd > 0.02) {
      g.line([botAx.x0, botAx.y0, botAx.px(pLeftEnd), botAx.y0], P.gold, 4.2, intro * 0.96, false, true, false, 10);
    }
    if (xCur > aVal + 0.01) {
      const pRampEnd = Math.min(xCur, bVal);
      const yRampEnd = botAx.py(uniformCdf(pRampEnd, aVal, bVal));
      g.line([xa, botAx.y0, botAx.px(pRampEnd), yRampEnd], P.gold, 4.4, intro * 0.98, false, true, false, 12);
    }
    if (xCur > bVal + 0.01) {
      g.line([xb, yOne, botAx.px(xCur), yOne], P.green, 4.4, intro * 0.98, false, true, false, 12);
    }

    // Corner milestone dots at (a, 0) and (b, 1)
    if (xCur >= aVal - 0.05) {
      const da = clamp((xCur - (aVal - 0.05)) / 0.25);
      drawGlowDot(g, xa, botAx.y0, 6.5, P.gold, {a: da, glow: 10});
    }
    if (xCur >= bVal - 0.05) {
      const db = clamp((xCur - (bVal - 0.05)) / 0.25);
      drawGlowDot(g, xb, yOne, 7.0, P.green, {a: db, glow: 12});
    }

    // Vertical golden tracking laser linking PDF cursor -> CDF curve
    const topCursorY = xCur >= aVal && xCur <= bVal ? yPdfTop : topAx.y0;
    const botCursorY = botAx.py(fCur);
    const aBeam = onAt(b, 435, 48); // 439:scanning 466:cursor
    if (aBeam > 0.01) {
      g.line([curPx, topCursorY, curPx, botAx.y0], P.gold, 2.2, aBeam * 0.84, false, false, true, 8);
      g.line([botAx.x0, botCursorY, curPx, botCursorY], P.gold, 1.8, aBeam * 0.65, false, false, true);
      drawGlowDot(g, curPx, topCursorY, 6.5, P.cyan, {a: aBeam, glow: 10});
      drawGlowDot(g, curPx, botCursorY, 8.0, P.gold, {a: aBeam, glow: 14, main: true});
    }

    // --- RIGHT COLUMN: Piecewise Formula Building Synchronized to the 3 Regions ---
    g.line([1262, 190, 1262, 825], P.axis, 1.3, intro * 0.4, false, false, true);
    safeText(g, 'Piecewise CDF', 1560, 210, 25, 'anchor', {color: P.gold, a: intro * 0.92, weight: 700});

    // Active branch highlights (smooth continuous weights, zero snaps)
    const w1 = clamp(1 - tRamp * 5);
    const w2 = clamp(tRamp * 5) * clamp(1 - tRight * 5);
    const w3 = clamp(tRight * 5);

    // Branch 1: x < a
    if (tEq1 > 0.01) {
      drawGlowDot(g, 1308, 315, 7, P.gold, {a: tEq1 * (0.25 + 0.75 * w1), glow: 10 * w1});
      g.tex(`x < a : \\quad \\textcolor{${P.gold}}{F_X(x) = 0}`, 1340, 315, 30, 'formula', {
        color: P.white,
        a: clamp(tEq1 * 1.4) * mix(0.62, 1.0, w1),
        align: 'left',
        write: tEq1,
        glow: 6 * w1,
      });
    }

    // Branch 2: a <= x <= b (with live area factor beneath)
    if (tEq2 > 0.01) {
      drawGlowDot(g, 1308, 470, 7, P.gold, {a: tEq2 * (0.25 + 0.75 * w2), glow: 12 * w2});
      g.tex(`a \\le x \\le b : \\quad \\textcolor{${P.gold}}{\\frac{x - a}{b - a}}`, 1340, 470, 32, 'formula', {
        color: P.white,
        a: clamp(tEq2 * 1.4) * mix(0.68, 1.0, w2),
        align: 'left',
        write: tEq2,
        glow: 8 * w2,
      });
    }

    // Area = width * height insight during ramp climb
    const tAreaNote = onAt(b, 1900, 68); // 1901:height 1909:one over b minus a and width x minus a
    if (tAreaNote > 0.01) {
      g.tex(
        `\\text{Area} = (x - a) \\cdot \\frac{1}{b - a}`,
        1560,
        565,
        24,
        'formula',
        {color: P.lightCyan, a: tAreaNote * 0.88},
      );
    }

    // Branch 3: x > b
    if (tEq3 > 0.01) {
      drawGlowDot(g, 1308, 675, 7, P.green, {a: tEq3 * (0.25 + 0.75 * w3), glow: 12 * w3});
      g.tex(`x > b : \\quad \\textcolor{${P.green}}{F_X(x) = 1}`, 1340, 675, 30, 'formula', {
        color: P.white,
        a: clamp(tEq3 * 1.4) * mix(0.68, 1.0, w3),
        align: 'left',
        write: tEq3,
        glow: 8 * w3,
      });
    }

    // Live numeric readout at bottom right
    if (aBeam > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{F_X(x) = ${fCur.toFixed(2)}}`, 1560, 785, 30, 'formula', {
        a: aBeam * 0.94,
        glow: 6,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s20: Differentiating CDFs & Sharp Corners
  // Tangent slope gauge gliding along Uniform CDF reading slope 0 -> 1/(b-a) -> 0,
  // pausing with glowing rings at sharp corners x = a, b showing single-point
  // ambiguity changes zero area.
  // --------------------------------------------------------------------------
  s20_derivative_and_corners: (g, b) => {
    const intro = b.intro(0.5);
    const tFtc = onAt(b, 1150, 64); // 1154:f sub X of x -> h2In enters 1185 on 1219:equals 1274:derivative
    const tSweep1 = onAt(b, 1676, 130); // 1678:slope is zero to the left of a (finishes 1806)
    const tSweep2 = onAt(b, 1812, 185); // 1811:constant at 1/(b-a) between a and b (finishes 1997)
    const tSweep3 = onAt(b, 2012, 190); // 2011:zero again beyond b (finishes 2202)
    const tCorners = onAt(b, 2584, 64); // 2586:endpoints 2616:a 2633:and 2641:b
    const tUndef = onAt(b, 2862, 62); // 2868:derivative 2886:does 2908:not 2920:exist
    const tAmbig = onAt(b, 3010, 56); // 3013:density 3029:at 3044:x 3061:equals 3079:a
    const tZeroArea = onAt(b, 3530, 64); // 3535:isolated 3572:individual 3605:points
    const tInvariant = onAt(b, 3664, 56); // 3664:changes 3686:any 3704:integral (finishes 3720 <= 3935)

    const aVal = 1.5;
    const bVal = 4.5;
    const pdfH = 1 / (bVal - aVal);

    // Mutually exclusive top hero header
    const [h1Out, h2In] = phaseSwap(tFtc);
    const [h2Out, h3In] = phaseSwap(tZeroArea);

    if (intro > 0.005 && h1Out > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} \\quad\\xrightarrow{\\;\\text{recover}\\;}\\quad \\textcolor{${P.cyan}}{f_X(x)}`,
        960,
        84,
        40,
        'formula',
        {color: P.white, a: intro * h1Out, glow: 8},
      );
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} = \\frac{d}{dx}\\,\\textcolor{${P.gold}}{F_X(x)}`,
        960,
        84,
        44,
        'formula',
        {color: P.white, a: h2In * h2Out, glow: 12},
      );
    }
    if (h3In > 0.005) {
      g.tex(
        `\\text{Isolated point } \\{a\\} \\implies \\int_{a}^{a} \\textcolor{${P.cyan}}{f_X(x)}\\,dx = \\textcolor{${P.green}}{0}`,
        960,
        84,
        36,
        'formula',
        {color: P.white, a: h3In, glow: 10},
      );
    }

    // Stacked Axes: GIVEN CDF on top, RECONSTRUCTED PDF on bottom
    const topAx = createAxes2D({
      x0: 175,
      x1: 1185,
      y0: 420,
      y1: 205,
      xRange: [0, 6],
      yRange: [0, 1.15],
    });
    const botAx = createAxes2D({
      x0: 175,
      x1: 1185,
      y0: 805,
      y1: 565,
      xRange: [0, 6],
      yRange: [0, 0.48],
    });
    const xFmtAB = (v: number) => (Math.abs(v - aVal) < 0.05 ? 'a' : Math.abs(v - bVal) < 0.05 ? 'b' : '');

    // --- TOP AXIS: Given Uniform CDF ---
    drawAxes2D(g, topAx, {
      a: intro * 0.9,
      xTicks: [aVal, bVal],
      xFmt: xFmtAB,
      yTicks: [0, 0.5, 1],
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.gold}}{F_X(x)}`, 108, 205, 26, 'formula', {a: intro * 0.92});
    safeText(g, 'Given CDF', 210, 198, 22, 'anchor', {color: P.gold, a: intro * 0.9, align: 'left', weight: 700});

    const xa = topAx.px(aVal);
    const xb = topAx.px(bVal);
    const yTop1 = topAx.py(1);
    g.line([topAx.x0, topAx.y0, xa, topAx.y0], P.gold, 4.0, intro * 0.95, false, true, false, 8);
    g.line([xa, topAx.y0, xb, yTop1], P.gold, 4.2, intro * 0.98, false, true, false, 10);
    g.line([xb, yTop1, topAx.x1, yTop1], P.gold, 4.0, intro * 0.95, false, true, false, 8);

    // Gliding Tangent Slope Gauge across the 3 smooth segments (fades cleanly across corners)
    const drawTangentGauge = (xPos: number, slope: number, aGauge: number, slopeLatex: string) => {
      if (aGauge <= 0.01) return;
      const yVal = uniformCdf(xPos, aVal, bVal);
      const dx = 0.55;
      const pA: Point = [topAx.px(xPos - dx), topAx.py(yVal - slope * dx)];
      const pB: Point = [topAx.px(xPos + dx), topAx.py(yVal + slope * dx)];
      const cx = topAx.px(xPos);
      const cy = topAx.py(yVal);
      g.line([pA[0], pA[1], pB[0], pB[1]], P.green, 3.8, aGauge * 0.98, false, true, false, 12);
      drawGlowDot(g, cx, cy, 7.5, P.green, {a: aGauge, glow: 14, main: true});
      // Vertical drop beam connecting slope gauge directly to bottom PDF trace
      g.line([cx, cy, cx, botAx.py(slope)], P.green, 2.0, aGauge * 0.72, false, false, true, 6);
      drawGlowDot(g, cx, botAx.py(slope), 6.5, P.cyan, {a: aGauge, glow: 12});
      // Crisp floating slope readout well above curve
      g.tex(slopeLatex, cx, Math.max(195, cy - 42), 24, 'formula', {color: P.green, a: aGauge, glow: 6});
    };

    const g1A = Math.sin(clamp(tSweep1) * Math.PI);
    const g2A = Math.sin(clamp(tSweep2) * Math.PI);
    const g3A = Math.sin(clamp(tSweep3) * Math.PI);
    drawTangentGauge(mix(0.45, 1.25, tSweep1), 0, g1A, `\\text{slope} = 0`);
    drawTangentGauge(mix(1.85, 4.15, tSweep2), pdfH, g2A, `\\text{slope} = \\tfrac{1}{b-a}`);
    drawTangentGauge(mix(4.78, 5.55, tSweep3), 0, g3A, `\\text{slope} = 0`);

    // Glowing coral inspection rings at the sharp corners x = a and x = b
    if (tCorners > 0.01) {
      drawRing(g, xa, topAx.y0, 28 * tCorners, P.coral, {st: 3.0, a: tCorners * 0.95, glow: 12});
      drawRing(g, xb, yTop1, 28 * tCorners, P.coral, {st: 3.0, a: tCorners * 0.95, glow: 12});
      safeText(g, 'Corner', xa, topAx.y0 - 46, 21, 'anchor', {color: P.coral, a: tCorners, weight: 700});
      safeText(g, 'Corner', xb, yTop1 - 46, 21, 'anchor', {color: P.coral, a: tCorners, weight: 700});
    }

    // --- BOTTOM AXIS: Reconstructed PDF f_X(x) = F'_X(x) ---
    drawAxes2D(g, botAx, {
      a: intro * 0.9,
      xTicks: [aVal, bVal],
      xFmt: xFmtAB,
      yTicks: [0, pdfH],
      yFmt: (v) => (v < 0.05 ? '0' : '1/(b-a)'),
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 108, 562, 26, 'formula', {a: intro * 0.92});
    if (tFtc > 0.01) {
      safeText(g, 'Derivative = PDF', 1175, 560, 22, 'anchor', {
        color: P.cyan,
        a: tFtc,
        align: 'right',
        weight: 700,
      });
    }

    const yBotTop = botAx.py(pdfH);
    // Piece 1: x < a -> 0
    if (tSweep1 > 0.01) {
      const end1 = mix(botAx.x0, xa, tSweep1);
      g.line([botAx.x0, botAx.y0, end1, botAx.y0], P.cyan, 4.0, 0.96, false, true, false, 8);
    }
    // Piece 2: a < x < b -> 1/(b-a)
    if (tSweep2 > 0.01) {
      const xEnd2 = mix(aVal, bVal, tSweep2);
      drawShadedSlab(g, botAx, aVal, xEnd2, pdfH, P.cyan, {fillAlpha: 0.24, a: 1});
      g.line([xa, yBotTop, botAx.px(xEnd2), yBotTop], P.cyan, 4.2, 0.98, false, true, false, 10);
      g.line([xa, botAx.y0, xa, yBotTop], P.axis, 1.5, tSweep2 * 0.55, false, false, true);
    }
    // Piece 3: x > b -> 0
    if (tSweep3 > 0.01) {
      const end3 = mix(xb, botAx.x1, tSweep3);
      g.line([xb, botAx.y0, xb, yBotTop], P.axis, 1.5, tSweep3 * 0.55, false, false, true);
      g.line([xb, botAx.y0, end3, botAx.y0], P.cyan, 4.0, 0.96, false, true, false, 8);
    }

    // Endpoint ambiguity test at x = a on the bottom PDF: candidate dots at 0 vs 1/(b-a)
    if (tAmbig > 0.01) {
      g.line([xa, botAx.y0, xa, yBotTop], P.coral, 2.2, tAmbig * 0.85, false, false, true, 6);
      g.dot(xa, botAx.y0, 8.5, P.bg, tAmbig);
      drawRing(g, xa, botAx.y0, 8.5, P.coral, {st: 2.8, a: tAmbig, glow: 8});
      g.dot(xa, yBotTop, 8.5, P.bg, tAmbig);
      drawRing(g, xa, yBotTop, 8.5, P.green, {st: 2.8, a: tAmbig, glow: 8});

      // Vertical glowing probe dot gliding cleanly from 0 to 1/(b-a) then resting cleanly
      const tBounce = onAt(b, 3112, 125); // 3110:zero -> 3168:one over b minus a (finishes 3237)
      const yProbe = mix(botAx.y0, yBotTop, Math.sin(tBounce * Math.PI * 0.5));
      drawGlowDot(g, xa, yProbe, 6.0, P.gold, {a: tAmbig * (1 - tZeroArea * 0.5), glow: 12});
    }

    // Visual proof that area across [1.0, 3.2] is invariant to the single vertical line at x = a
    if (tZeroArea > 0.01) {
      drawShadedSlab(g, botAx, aVal, 3.3, pdfH, P.green, {fillAlpha: 0.34, a: tZeroArea});
      g.line([xa, botAx.y0, xa, yBotTop], P.gold, 3.0, tZeroArea * 0.92, false, true, false, 10);
      safeText(g, 'Width = 0', xa - 68, (botAx.y0 + yBotTop) * 0.5, 21, 'anchor', {
        color: P.gold,
        a: tZeroArea,
        weight: 700,
      });
    }

    // --- RIGHT COLUMN: Slope Readout & Endpoint Invariance ---
    g.line([1262, 190, 1262, 825], P.axis, 1.3, intro * 0.4, false, false, true);

    if (tFtc > 0.01) {
      safeText(g, 'Slope Recovers PDF', 1560, 218, 24, 'anchor', {color: P.cyan, a: tFtc, weight: 700});
      g.tex(`x < a : \\quad f_X(x) = 0`, 1560, 294, 26, 'formula', {
        color: P.gloss,
        a: clamp(tSweep1 * 1.6),
      });
      g.tex(`a < x < b : \\quad \\textcolor{${P.cyan}}{f_X(x) = \\tfrac{1}{b-a}}`, 1560, 366, 28, 'formula', {
        color: P.white,
        a: clamp(tSweep2 * 1.6),
        glow: 6,
      });
      g.tex(`x > b : \\quad f_X(x) = 0`, 1560, 438, 26, 'formula', {
        color: P.gloss,
        a: clamp(tSweep3 * 1.6),
      });
    }

    if (tCorners > 0.01) {
      g.line([1315, 505, 1805, 505], P.axis, 1.2, tCorners * 0.45, false, false, true);
      safeText(g, 'Sharp Corners x = a, b', 1560, 558, 24, 'anchor', {color: P.coral, a: tCorners, weight: 700});
    }
    if (tUndef > 0.01) {
      g.tex(`F'_X(a),\\; F'_X(b) \\;\\text{ undefined}`, 1560, 622, 26, 'formula', {
        color: P.white,
        a: clamp(tUndef * 1.4),
        write: tUndef,
      });
    }

    if (tZeroArea > 0.01) {
      g.tex(`\\text{Zero width} \\implies \\textcolor{${P.green}}{\\text{Zero area}}`, 1560, 725, 28, 'formula', {
        color: P.gold,
        a: clamp(tZeroArea * 1.4),
        write: tZeroArea,
        glow: 8,
      });
    }
    if (tInvariant > 0.01) {
      safeText(g, 'All Integrals Unchanged', 1560, 792, 22, 'anchor', {color: P.green, a: tInvariant, weight: 700});
    }
  },

  // --------------------------------------------------------------------------
  // s21: Tsitsiklis's Exact 3-Point Discrete PMF Board Example
  // PMF (1/6 at x=1, 3/6 at x=2, 2/6 at x=3) above and cumulative trace below
  // approaching and leaping across the cliff at x = 1.
  // --------------------------------------------------------------------------
  s21_discrete_pmf_board_example: (g, b) => {
    const intro = b.intro(0.5);
    const tM1 = onAt(b, 1175, 68); // 1177:one 1195:sixth at x=1
    const tM2 = onAt(b, 1390, 68); // 1392:three 1416:sixths at x=2
    const tM3 = onAt(b, 1605, 68); // 1607:two 1625:sixths at x=3
    const tSum = onAt(b, 1762, 64); // 1762:summing cleanly to 1824:six sixths = 1
    const tScanIntro = onAt(b, 2062, 56); // 2063:slide our 2077:scanning 2106:cursor
    const tApproach = onAt(b, 2110, 820); // glides -0.52 -> 0.90 across x < 1 (finishes 2930)
    const tCross1 = onAt(b, 2996, 125); // 2998:cross 3014:x 3034:equals 3047:one (0.90 -> 1.00)
    const tSweepMass1 = onAt(b, 3118, 90); // 3119:suddenly 3142:sweep up the 3215:one sixth chunk
    const leapT = onAt(b, 3432, 115); // 3439:leap 3452:vertically 3482:upward (finishes 3547)
    const tLedge = onAt(b, 3545, 80); // glides 1.00 -> 1.62 on upper ledge (finishes 3625 <= 3628)

    // Top Hero Header (mutually exclusive)
    const [h1Out, h2In] = phaseSwap(tSum);
    const [h2Out, h3In] = phaseSwap(tScanIntro);

    if (intro > 0.005 && h1Out > 0.005) {
      safeText(g, 'Tsitsiklis Blackboard Example', 960, 82, 34, 'anchor', {
        color: P.lightCyan,
        a: intro * h1Out,
        weight: 700,
      });
    }
    if (h2In > 0.005 && h2Out > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\tfrac{1}{6}} + \\textcolor{${P.cyan}}{\\tfrac{3}{6}} + \\textcolor{${P.cyan}}{\\tfrac{2}{6}} = \\textcolor{${P.green}}{\\tfrac{6}{6} = 1}`,
        960,
        84,
        42,
        'formula',
        {color: P.white, a: h2In * h2Out, glow: 10},
      );
    }
    if (h3In > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\sum_{k \\le x} \\textcolor{${P.cyan}}{p_X(k)}`,
        960,
        84,
        42,
        'formula',
        {color: P.white, a: h3In, glow: 10},
      );
    }

    // Stacked Top (PMF) and Bottom (CDF) Axes
    const topAx = createAxes2D({
      x0: 190,
      x1: 1310,
      y0: 410,
      y1: 195,
      xRange: [-0.6, 4.1],
      yRange: [0, 0.62],
    });
    const botAx = createAxes2D({
      x0: 190,
      x1: 1310,
      y0: 805,
      y1: 525,
      xRange: [-0.6, 4.1],
      yRange: [0, 1.12],
    });

    const frac6Fmt = (v: number) => {
      const k = Math.round(v * 6);
      if (k === 0) return '0';
      if (k === 6) return '1';
      return `${k}/6`;
    };

    // --- TOP AXIS: Exact 3-Point PMF ---
    drawAxes2D(g, topAx, {
      a: intro * 0.9,
      xTicks: [0, 1, 2, 3, 4],
      yTicks: [0, 1 / 6, 2 / 6, 3 / 6],
      yFmt: frac6Fmt,
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.cyan}}{p_X(k)}`, 115, 196, 26, 'formula', {a: intro * 0.92});
    safeText(g, 'Discrete PMF', 1300, 196, 22, 'anchor', {color: P.cyan, a: intro * 0.9, align: 'right', weight: 700});

    const xCur = -0.52 + (0.90 - -0.52) * tApproach + (1.0 - 0.90) * tCross1 + (1.62 - 1.0) * tLedge;
    const [m1Cyan, m1Gold] = crossfade(tSweepMass1);

    const stems: {x: number; p: number; t: number; label: string; goldMix: number}[] = [
      {x: 1, p: 1 / 6, t: tM1, label: `\\tfrac{1}{6}`, goldMix: tSweepMass1},
      {x: 2, p: 3 / 6, t: tM2, label: `\\tfrac{3}{6}`, goldMix: 0},
      {x: 3, p: 2 / 6, t: tM3, label: `\\tfrac{2}{6}`, goldMix: 0},
    ];

    for (const s of stems) {
      if (s.t <= 0.01) continue;
      const sx = topAx.px(s.x);
      const sy = mix(topAx.y0, topAx.py(s.p), s.t);
      const [aC, aG] = crossfade(s.goldMix);
      if (aC > 0.01) {
        g.line([sx, topAx.y0, sx, sy], P.cyan, 4.8, s.t * aC * 0.96, false, true, false, 10);
        drawGlowDot(g, sx, sy, 9.5 * s.t, P.cyan, {a: s.t * aC, glow: 14, main: true});
        g.tex(s.label, sx, topAx.py(s.p) - 34, 28, 'formula', {
          color: P.lightCyan,
          a: s.t * aC,
          glow: 6,
        });
      }
      if (aG > 0.01) {
        g.line([sx, topAx.y0, sx, sy], P.gold, 5.2, s.t * aG, false, true, false, 14);
        drawGlowDot(g, sx, sy, 10.5 * s.t, P.gold, {a: s.t * aG, glow: 16, main: true});
        g.tex(s.label, sx, topAx.py(s.p) - 34, 28, 'formula', {
          color: P.gold,
          a: s.t * aG,
          glow: 8,
        });
      }
    }

    // --- BOTTOM AXIS: Cumulative Scan Approaching Cliff at x = 1 ---
    drawAxes2D(g, botAx, {
      a: intro * 0.9,
      xTicks: [0, 1, 2, 3, 4],
      yTicks: [0, 1 / 6, 4 / 6, 1],
      yFmt: frac6Fmt,
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.gold}}{F_X(x)}`, 115, 522, 26, 'formula', {a: intro * 0.92});
    safeText(g, 'Cumulative Scan', 220, 522, 22, 'anchor', {color: P.gold, a: intro * 0.9, align: 'left', weight: 700});
    g.line([botAx.x0, botAx.py(1), botAx.x1, botAx.py(1)], P.green, 1.6, intro * 0.45, false, false, true);

    const x1Px = botAx.px(1);
    const y0Px = botAx.py(0);
    const y16Px = botAx.py(1 / 6);

    // Flat zero segment traced up to min(xCur, 1)
    const curPx = botAx.px(xCur);
    if (tScanIntro > 0.01) {
      const xZeroEnd = botAx.px(Math.min(xCur, 1));
      g.line([botAx.x0, y0Px, xZeroEnd, y0Px], P.gold, 4.2, tScanIntro * 0.96, false, true, false, 10);

      // Scanning vertical cursor beam
      g.line([curPx, topAx.y1, curPx, botAx.y0], P.gold, 2.2, tScanIntro * 0.8, false, false, true, 8);
      drawGlowDot(g, curPx, topAx.y0, 5.5, P.gold, {a: tScanIntro, glow: 8});
    }

    // Vertical leap at x = 1 triggered strictly on "leap vertically upward"
    if (leapT > 0.01) {
      const ringA = clamp(leapT * 2.2);
      const yLeap = mix(y0Px - 8, y16Px + 4, leapT);
      g.line([x1Px, y0Px - 8, x1Px, yLeap], P.gold, 3.2, clamp(leapT * 2.5) * 0.95, leapT > 0.4, true, true, 12);

      // Upper ledge traced rightward beyond x = 1 after vertical leap
      if (tLedge > 0.01 && curPx > x1Px + 10) {
        g.line(
          [x1Px + 9, y16Px, curPx, y16Px],
          P.gold,
          4.2,
          clamp((curPx - (x1Px + 10)) / 24) * 0.96,
          false,
          true,
          false,
          10,
        );
      }

      // Neutral mystery rings at (1, 0) and (1, 1/6) so s22 question is not spoiled!
      g.dot(x1Px, y0Px, 7.5, P.bg, ringA);
      drawRing(g, x1Px, y0Px, 7.5, P.coral, {st: 2.6, a: ringA, glow: 8});
      g.dot(x1Px, y16Px, 7.5, P.bg, ringA);
      drawRing(g, x1Px, y16Px, 7.5, P.green, {st: 2.6, a: ringA, glow: 8});

      // Vertical jump brace on the left side of the jump
      if (leapT > 0.45) {
        const bA = ease((leapT - 0.45) / 0.55);
        drawVerticalBrace(g, x1Px - 14, y16Px, y0Px, {dir: 'left', depth: 15, color: P.gold, st: 2.2, a: bA, glow: 8});
        g.tex(`+\\tfrac{1}{6}`, x1Px - 64, (y0Px + y16Px) * 0.5, 26, 'formula', {color: P.gold, a: bA, glow: 8});
      }
    }

    // Continuous tracking dot along y = 0 -> leaps up to y = 1/6 -> glides along upper ledge
    if (tScanIntro > 0.01) {
      drawGlowDot(g, curPx, mix(y0Px, y16Px, leapT), 7.5, P.gold, {a: tScanIntro, glow: 14, main: true});
    }

    // --- RIGHT LEDGER COLUMN ---
    g.line([1375, 190, 1375, 825], P.axis, 1.3, intro * 0.4, false, false, true);
    safeText(g, 'Point Masses', 1615, 212, 24, 'anchor', {color: P.cyan, a: tM1, weight: 700});

    if (tM1 > 0.01) {
      g.tex(`p_X(1) = \\tfrac{1}{6}`, 1615, 282, 28, 'formula', {
        color: P.cyan,
        a: tM1 * m1Cyan,
      });
      g.tex(`p_X(1) = \\tfrac{1}{6}`, 1615, 282, 28, 'formula', {
        color: P.gold,
        a: tM1 * m1Gold,
        glow: 10,
      });
    }
    if (tM2 > 0.01) {
      g.tex(`p_X(2) = \\tfrac{3}{6}`, 1615, 348, 28, 'formula', {color: P.cyan, a: tM2});
    }
    if (tM3 > 0.01) {
      g.tex(`p_X(3) = \\tfrac{2}{6}`, 1615, 414, 28, 'formula', {color: P.cyan, a: tM3});
    }
    if (tSum > 0.01) {
      g.line([1455, 456, 1775, 456], P.axis, 1.4, tSum * 0.65);
      g.tex(`\\text{Sum} = \\tfrac{6}{6} = 1`, 1615, 496, 26, 'formula', {color: P.green, a: tSum, glow: 6});
    }

    // Cumulative readout below
    const tZeroNote = onAt(b, 2780, 60); // 2785:CDF 2813:runs 2827:completely 2861:flat 2882:at 2893:zero
    if (tZeroNote > 0.01) {
      g.tex(`x < 1 \\implies F_X(x) = 0`, 1615, 620, 26, 'formula', {
        color: P.gloss,
        a: tZeroNote,
      });
    }
    const tJumpNote = onAt(b, 3542, 68); // 3546:jump 3557:of 3572:height 3584:one 3605:sixth (finishes 3610 <= 3628)
    if (tJumpNote > 0.01) {
      g.tex(`\\text{Jump at } x = 1: +\\tfrac{1}{6}`, 1615, 712, 26, 'formula', {
        color: P.gold,
        a: clamp(tJumpNote * 1.4),
        write: tJumpNote,
        glow: 8,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s22: QUESTION HOLD #1 — Right-Continuity at the Jump Point x = 1
  // holdFrames: 180.
  // - Countdown zone x in [810, 1110], y in [700, 960] stays 100% SPOTLESS #000000!
  // - All visual motion freezes cleanly at freezeF = row.frames - (row.holdFrames || 0)
  //   so there is ZERO shimmer during the 180f hold!
  // --------------------------------------------------------------------------
  s22_cdf_jump_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3307 - 15 = 3292 (100% settled before speechEnd & frozen through 180f hold!)
    const f = Math.min(b.frame, freezeF);

    const intro = ease(f / 27);
    const tZoom = rampAt(f, 590, 64); // 587:Zoom all the way into that very first vertical cliff
    const tLower = rampAt(f, 1242, 56); // 1244:lower 1259:horizontal 1285:segment
    const tUpper = rampAt(f, 1500, 56); // 1500:upper 1513:horizontal 1538:step
    const tDots = rampAt(f, 1996, 60); // 1998:endpoint must be a 2058:filled 2093:solid 2108:dot
    const tPrompt = rampAt(f, 2970, 64); // 2983:is the correct value of F_X(1) (finishes 3034 << freezeF 3292!)

    const [defOut, promptIn] = phaseSwap(tPrompt);

    // Top Hero Slot (y = 84, completely above y = 700)
    if (intro > 0.005 && defOut > 0.005) {
      g.tex(
        `\\textcolor{${P.gold}}{F_X(x)} = \\mathbb{P}(X \\le x), \\qquad p_X(1) = \\tfrac{1}{6}`,
        960,
        84,
        38,
        'formula',
        {color: P.white, a: clamp(intro * 1.4) * defOut, write: intro, glow: 8},
      );
    }
    if (promptIn > 0.005) {
      g.tex(
        `\\text{At } x = 1,\\;\\; \\text{is } \\textcolor{${P.gold}}{F_X(1)} = \\textcolor{${P.coral}}{0} \\text{ or } \\textcolor{${P.green}}{\\tfrac{1}{6}}\\text{?}`,
        960,
        84,
        40,
        'formula',
        {color: P.white, a: promptIn, glow: 12},
      );
    }

    // LEFT STAGE: Tsitsiklis 3-Point CDF Overview
    // Strictly inside x in [135, 765] (< 810) and y in [200, 665] (< 700)!
    const ax = createAxes2D({
      x0: 165,
      x1: 755,
      y0: 625,
      y1: 230,
      xRange: [-0.45, 3.65],
      yRange: [0, 1.12],
    });
    const frac6Fmt = (v: number) => {
      const k = Math.round(v * 6);
      if (k === 0) return '0';
      if (k === 6) return '1';
      return `${k}/6`;
    };
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [0, 1, 2, 3],
      yTicks: [0, 1 / 6, 4 / 6, 1],
      yFmt: frac6Fmt,
      gridAlpha: 0.1,
    });
    g.tex(`\\textcolor{${P.cyan}}{F_X(x)}`, 102, 224, 25, 'formula', {a: intro * 0.92});
    safeText(g, 'Discrete CDF Overview', 460, 186, 23, 'anchor', {color: P.lightCyan, a: intro, weight: 700});

    const x0L = ax.px(-0.45);
    const x1L = ax.px(1);
    const x2L = ax.px(2);
    const x3L = ax.px(3);
    const x4L = ax.px(3.65);
    const y0L = ax.py(0);
    const y16L = ax.py(1 / 6);
    const y46L = ax.py(4 / 6);
    const y1L = ax.py(1);

    // Drawn steps around x = 1 (bold) and faint upcoming steps at 2, 3 for context
    g.line([x0L, y0L, x1L, y0L], P.cyan, 4.0, intro * 0.95, false, true, false, 8);
    g.line([x1L, y0L, x1L, y16L], P.gold, 2.0, intro * 0.78, false, false, true);
    g.line([x1L, y16L, x2L, y16L], P.cyan, 4.0, intro * 0.95, false, true, false, 8);

    // Subtle dashed preview of upper steps (x >= 2)
    g.line([x2L, y16L, x2L, y46L], P.axis, 1.4, intro * 0.35, false, false, true);
    g.line([x2L, y46L, x3L, y46L], P.axis, 2.2, intro * 0.38, false, false, true);
    g.line([x3L, y46L, x3L, y1L], P.axis, 1.4, intro * 0.35, false, false, true);
    g.line([x3L, y1L, x4L, y1L], P.axis, 2.2, intro * 0.38, false, false, true);

    // Ambiguous rings on overview cliff at x = 1
    g.dot(x1L, y0L, 6.5, P.bg, intro);
    drawRing(g, x1L, y0L, 6.5, P.coral, {st: 2.4, a: intro, glow: 6});
    g.dot(x1L, y16L, 6.5, P.bg, intro);
    drawRing(g, x1L, y16L, 6.5, P.green, {st: 2.4, a: intro, glow: 6});

    // Mass tag above cliff on overview
    g.tex(`\\textcolor{${P.gold}}{p_X(1) = \\tfrac{1}{6}}`, x1L + 64, ax.py(0.36), 24, 'formula', {
      a: intro * 0.92,
      glow: 6,
    });

    // Definition anchor strictly left of x = 810 (x = 450, y = 748)
    if (promptIn > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{F_X(x)} = \\mathbb{P}(X \\le x)`, 450, 748, 30, 'formula', {
        color: P.white,
        a: promptIn,
        glow: 8,
      });
    }

    // RIGHT STAGE: Magnified Circular Optical Lens at (1475, 435), r = 212
    // Left edge = 1263 >> 1110; Bottom edge = 647 << 700! 100% clear of countdown zone!
    const cliffMidY = ax.py(1 / 12);
    if (tZoom > 0.01) {
      drawRing(g, x1L, cliffMidY, 44, P.gold, {st: 2.6, a: tZoom * 0.92, glow: 10});

      const lCx = 1475;
      const lCy = 435;
      const lR = 212;

      // Magnifying rays from overview target to lens (strictly y <= 605 << 700!)
      g.line([x1L + 34, cliffMidY - 28, lCx - lR * 0.8, lCy - lR * 0.6], P.gold, 1.6, tZoom * 0.45, false, false, true);
      g.line([x1L + 34, cliffMidY + 28, lCx - lR * 0.8, lCy + lR * 0.56], P.gold, 1.6, tZoom * 0.45, false, false, true);

      // Lens dark velvet interior + glowing golden bezel
      const lensDisc = circlePoints(lCx, lCy, lR, lR, 64);
      g.poly(lensDisc, {fill: P.bg, fillAlpha: 0.96, a: tZoom, st: 0, main: false});
      g.poly(lensDisc, {fill: P.gold, fillAlpha: 0.05, a: tZoom, st: 0, main: false});
      drawRing(g, lCx, lCy, lR, P.gold, {st: 3.4, a: tZoom * 0.96, glow: 12, segs: 64, main: true});

      safeText(g, 'Magnified Cliff at x = 1', lCx, 186, 24, 'anchor', {color: P.gold, a: tZoom, weight: 700});

      // Vertical reference line x = 1 inside lens
      g.line([lCx, lCy - 165, lCx, lCy + 158], P.axis, 1.8, tZoom * 0.65, false, false, true);

      const yLow = lCy + 86;
      const yHigh = lCy - 86;

      // Lower horizontal segment approaching from left (height 0)
      g.line([lCx - 170, yLow, lCx - 15, yLow], P.cyan, mix(4.0, 5.2, tLower), tZoom * 0.96, false, true, false, mix(6, 12, tLower));
      // Upper horizontal step stretching right (height 1/6)
      g.line([lCx + 15, yHigh, lCx + 170, yHigh], P.cyan, mix(4.0, 5.2, tUpper), tZoom * 0.96, false, true, false, mix(6, 12, tUpper));

      // Vertical jump arrow inside lens
      g.line([lCx, yLow - 18, lCx, yHigh + 20], P.gold, 2.8, tZoom * 0.9, true, false, true, 8);

      // Candidate lower dot at (1, 0) — coral hollow ring (unspoiled!)
      const rDot = mix(11, 13.5, tDots);
      g.dot(lCx, yLow, rDot, P.bg, tZoom);
      drawRing(g, lCx, yLow, rDot, P.coral, {st: 3.4, a: tZoom, glow: mix(8, 14, tDots)});
      g.tex(`\\textcolor{${P.coral}}{0\\,?}`, lCx + 62, yLow, 30, 'formula', {a: tZoom, glow: 6});

      // Candidate upper dot at (1, 1/6) — emerald hollow ring (unspoiled!)
      g.dot(lCx, yHigh, rDot, P.bg, tZoom);
      drawRing(g, lCx, yHigh, rDot, P.green, {st: 3.4, a: tZoom, glow: mix(8, 14, tDots)});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{6}\\,?}`, lCx - 68, yHigh, 30, 'formula', {a: tZoom, glow: 6});

      // x = 1 anchor cleanly inside lower rim of lens
      g.tex(`\\textcolor{${P.gold}}{x = 1}`, lCx, lCy + 174, 23, 'formula', {a: tZoom});

      // Candidate prompt cleanly below lens at (1475, 748) — strictly right of x = 1110!
      if (promptIn > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{F_X(1) = \\;?}`, lCx, 748, 34, 'formula', {
          a: promptIn,
          glow: 10,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s23: Completing the Discrete Staircase
  // Phase 1: Locks solid dot at (1, 1/6) and hollow ring at (1, 0) via inclusive
  // inequality P(X <= 1) (right-continuity).
  // Phase 2: Sweeps through x=2 (+3/6 jump to 4/6) and x=3 (+2/6 jump to 1)
  // with vertical curly jump braces.
  // --------------------------------------------------------------------------
  s23_staircase_complete: (g, b) => {
    const intro = b.intro(0.45);
    const tLock = onAt(b, 336, 60); // 338:the 350:solid 373:filled 402:dot
    const tHollow = onAt(b, 476, 56); // 478:endpoint 508:stays 535:hollow
    const tIneq = onAt(b, 756, 72); // 758:inequality inside the definition
    const tIncl = onAt(b, 1475, 64); // 1478:includes the event that X equals one
    const tSweepIn = onAt(b, 1605, 68); // 1607:sweeping in the full 1697:one sixth mass
    const tRightCont = onAt(b, 2000, 64); // 2006:called -> r2In enters 2036 on 2026:right 2050:continuity
    const tApproachRight = onAt(b, 2146, 175); // 2146:approaching from the right -> lands 2321 (2318:filled dot)
    const tPhase2 = onAt(b, 2438, 72); // 2438:Now -> p2In enters 2478 on 2474:keep 2490:tracing

    const [p1Out, p2In] = phaseSwap(tPhase2);

    // ========================================================================
    // PHASE 1 (0 .. 2438): Right-Continuity Resolution at x = 1
    // ========================================================================
    if (intro > 0.005 && p1Out > 0.005) {
      const a1 = intro * p1Out;

      const [r1Out, r2In] = phaseSwap(tRightCont);
      if (r1Out > 0.005) {
        g.tex(
          `\\textcolor{${P.gold}}{F_X(1)} = \\mathbb{P}(X \\le 1) = \\textcolor{${P.green}}{\\tfrac{1}{6}}`,
          960,
          84,
          44,
          'formula',
          {color: P.white, a: a1 * r1Out, glow: 12},
        );
      }
      if (r2In > 0.005) {
        g.tex(
          `\\text{Right-Continuous: }\\; \\lim_{x \\to 1^+} F_X(x) = \\textcolor{${P.green}}{F_X(1) = \\tfrac{1}{6}}`,
          960,
          84,
          38,
          'formula',
          {color: P.white, a: a1 * r2In, glow: 12},
        );
      }

      // Left stage: Resolved Cliff Lens at (535, 470), r = 232
      const cx = 535;
      const cy = 470;
      const rL = 232;
      const yLow = cy + 96;
      const yHigh = cy - 96;

      const disc = circlePoints(cx, cy, rL, rL, 64);
      g.poly(disc, {fill: P.green, fillAlpha: 0.04, a: a1, st: 0, main: false});
      drawRing(g, cx, cy, rL, P.green, {st: 3.2, a: a1 * 0.85, glow: 12, segs: 64, main: true});

      g.line([cx, cy - 180, cx, cy + 178], P.axis, 1.8, a1 * 0.6, false, false, true);
      g.line([cx - 185, yLow, cx - 15, yLow], P.cyan, 4.6, a1 * 0.94, false, true, false, 8);
      g.line([cx + 15, yHigh, cx + 185, yHigh], P.cyan, 4.6, a1 * 0.96, false, true, false, 8);
      g.line([cx, yLow - 18, cx, yHigh + 20], P.gold, 2.8, a1 * 0.85, true, false, true, 8);

      // Lower endpoint stays HOLLOW
      g.dot(cx, yLow, 12.5, P.bg, a1);
      drawRing(g, cx, yLow, 12.5, P.axis, {st: 3.0, a: a1 * 0.92, glow: 0});
      g.tex(`\\textcolor{${P.axis}}{0}`, cx + 52, yLow, 28, 'formula', {a: a1 * 0.85});
      safeText(g, 'Hollow', cx + 114, yLow, 21, 'anchor', {color: P.axis, a: a1 * tHollow});

      // Upper endpoint LOCKS SOLID EMERALD
      drawGlowDot(g, cx, yHigh, 13.5 * mix(0.55, 1.0, tLock), P.green, {a: a1, glow: 16, main: true});
      drawRing(g, cx, yHigh, 24 * tLock, P.green, {st: 1.8, a: a1 * tLock * 0.55, glow: 8});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{1}{6}}`, cx - 64, yHigh, 34, 'formula', {a: a1, glow: 10});
      safeText(g, 'Solid Dot', cx - 132, yHigh - 46, 21, 'anchor', {color: P.green, a: a1 * tLock, weight: 700});

      // Right-hand limit bead approaching from the right and landing squarely on the filled dot!
      if (tApproachRight > 0.01) {
        const bx = mix(cx + 172, cx, tApproachRight);
        const aApp = a1 * r2In * clamp(tApproachRight * 4);
        drawGlowDot(g, bx, yHigh, 8.5, P.gold, {a: a1 * clamp(tApproachRight * 4), glow: 14});
        g.line([cx + 165, yHigh - 28, cx + 34, yHigh - 28], P.gold, 2.4, aApp * 0.9, true, false, false, 8);
        g.tex(`x \\to 1^+`, cx + 104, yHigh - 54, 24, 'formula', {color: P.gold, a: aApp});
      }
      g.tex(`\\textcolor{${P.gold}}{x = 1}`, cx, cy + 190, 24, 'formula', {a: a1});

      // Right stage: Inclusive Inequality Proof
      g.line([865, 200, 865, 760], P.axis, 1.2, a1 * 0.4, false, false, true);

      if (tIneq > 0.01) {
        safeText(g, 'Inclusive Inequality', 1350, 244, 25, 'anchor', {color: P.gold, a: a1 * tIneq, weight: 700});
        g.tex(
          `\\mathbb{P}(X \\textcolor{${P.gold}}{\\le} 1) = \\mathbb{P}(X < 1) + \\mathbb{P}(\\textcolor{${P.green}}{X = 1})`,
          1350,
          324,
          32,
          'formula',
          {color: P.white, a: a1 * clamp(tIneq * 1.4), write: tIneq, glow: 6},
        );
      }
      if (tSweepIn > 0.01) {
        g.tex(
          `= 0 + \\textcolor{${P.green}}{\\tfrac{1}{6}} = \\textcolor{${P.green}}{\\tfrac{1}{6}}`,
          1350,
          412,
          36,
          'formula',
          {color: P.white, a: a1 * clamp(tSweepIn * 1.4), write: tSweepIn, glow: 10},
        );
      }
      if (tIncl > 0.01) {
        // Mini real-line illustration showing mass at x = 1 swept inside (-inf, 1]
        const miniAx = createAxes2D({
          x0: 1010,
          x1: 1690,
          y0: 625,
          y1: 500,
          xRange: [-0.4, 3.6],
          yRange: [0, 0.6],
        });
        drawAxes2D(g, miniAx, {a: a1 * tIncl * 0.85, xTicks: [0, 1, 2, 3], yTicks: [], gridAlpha: 0});
        // Shaded inclusive region (-inf, 1]
        g.poly(
          [
            [miniAx.x0, miniAx.y0],
            [miniAx.x0, miniAx.y1 + 14],
            [miniAx.px(1), miniAx.y1 + 14],
            [miniAx.px(1), miniAx.y0],
          ],
          {fill: P.green, fillAlpha: 0.16, a: a1 * tIncl, st: 0, main: false},
        );
        g.line([miniAx.px(1), miniAx.y0, miniAx.px(1), miniAx.y1 + 10], P.gold, 2.4, a1 * tIncl * 0.9, false, false, true);
        // Stems: x=1 smoothly crossfades to glowing green on tSweepIn; x=2,3 stay muted
        const [a1Muted, a1Lit] = crossfade(tSweepIn);
        if (a1Muted > 0.01) {
          g.line([miniAx.px(1), miniAx.y0, miniAx.px(1), miniAx.py(1 / 6)], P.axis, 3.6, a1 * tIncl * a1Muted * 0.75);
          drawGlowDot(g, miniAx.px(1), miniAx.py(1 / 6), 7.0, P.axis, {a: a1 * tIncl * a1Muted * 0.75, glow: 0, coreRatio: 0.2});
        }
        if (a1Lit > 0.01) {
          g.line([miniAx.px(1), miniAx.y0, miniAx.px(1), miniAx.py(1 / 6)], P.green, 4.8, a1 * tIncl * a1Lit, false, true, false, 12);
          drawGlowDot(g, miniAx.px(1), miniAx.py(1 / 6), 8.5, P.green, {a: a1 * tIncl * a1Lit, glow: 14});
        }
        g.line([miniAx.px(2), miniAx.y0, miniAx.px(2), miniAx.py(3 / 6)], P.axis, 3.4, a1 * tIncl * 0.65);
        drawGlowDot(g, miniAx.px(2), miniAx.py(3 / 6), 6.5, P.axis, {a: a1 * tIncl * 0.65, glow: 0, coreRatio: 0.2});
        g.line([miniAx.px(3), miniAx.y0, miniAx.px(3), miniAx.py(2 / 6)], P.axis, 3.4, a1 * tIncl * 0.65);
        drawGlowDot(g, miniAx.px(3), miniAx.py(2 / 6), 6.5, P.axis, {a: a1 * tIncl * 0.65, glow: 0, coreRatio: 0.2});
        safeText(g, 'Included in X <= 1', miniAx.px(0.35), miniAx.y1 + 42, 21, 'anchor', {
          color: P.green,
          a: a1 * tIncl,
          weight: 700,
        });
      }
      if (r2In > 0.01) {
        safeText(g, 'Right-Continuity Locked', 1350, 740, 26, 'anchor', {
          color: P.green,
          a: a1 * r2In,
          weight: 700,
        });
      }
    }

    // ========================================================================
    // PHASE 2 (2438 .. 3886): Sweeping & Completing Tsitsiklis's Full Staircase
    // ========================================================================
    if (p2In > 0.005) {
      g.tex(
        `\\text{Complete Discrete Staircase: }\\; \\textcolor{${P.gold}}{F_X(x)} = \\sum_{k \\le x} \\textcolor{${P.cyan}}{p_X(k)}`,
        960,
        82,
        38,
        'formula',
        {color: P.white, a: p2In, glow: 10},
      );

      // Step-by-step sweep progression locked to faster-whisper word clock
      const tFlat12 = onAt(b, 2742, 265); // 2736:Between 2748:one and two .. 2980:one 2995:sixth (finishes 3007)
      const tPmf2 = onAt(b, 3128, 72); // 3131:sweeps in the 3186:three 3200:sixths chunk
      const tJump2 = onAt(b, 3258, 105); // 3262:jumping vertically up to 3329:four 3342:sixths (finishes 3363)
      const tFlat23 = onAt(b, 3395, 115); // 3414:stays flat until x equals 3488:three (finishes 3510)
      const tPmf3 = onAt(b, 3562, 70); // 3563:final 3581:two 3600:sixths 3610:mass
      const tJump3 = onAt(b, 3632, 110); // 3636:lifts the staircase up to 3724:height 3733:one (finishes 3742)
      const tFlat3Inf = onAt(b, 3775, 90); // 3781:where it 3806:remains 3827:forever (finishes 3865 <= 3871)

      const frac6Fmt = (v: number) => {
        const k = Math.round(v * 6);
        if (k === 0) return '0';
        if (k === 6) return '1';
        return `${k}/6`;
      };

      // Top compact PMF axis
      const pmfAx = createAxes2D({
        x0: 185,
        x1: 1320,
        y0: 325,
        y1: 185,
        xRange: [-0.5, 4.2],
        yRange: [0, 0.62],
      });
      drawAxes2D(g, pmfAx, {
        a: p2In * 0.85,
        xTicks: [0, 1, 2, 3, 4],
        yTicks: [0, 3 / 6],
        yFmt: frac6Fmt,
        gridAlpha: 0.08,
      });
      g.tex(`\\textcolor{${P.cyan}}{p_X(k)}`, 112, 188, 24, 'formula', {a: p2In * 0.9});

      const pmfStems = [
        {k: 1, p: 1 / 6, hit: 1, col: P.cyan, lbl: `\\tfrac{1}{6}`},
        {k: 2, p: 3 / 6, hit: tPmf2, col: P.gold, lbl: `\\tfrac{3}{6}`},
        {k: 3, p: 2 / 6, hit: tPmf3, col: P.green, lbl: `\\tfrac{2}{6}`},
      ];
      for (const s of pmfStems) {
        const sx = pmfAx.px(s.k);
        const sy = pmfAx.py(s.p);
        const [aMuted, aLit] = crossfade(s.hit);
        if (aMuted > 0.01) {
          g.line([sx, pmfAx.y0, sx, sy], P.axis, 3.6, p2In * aMuted * 0.8);
          drawGlowDot(g, sx, sy, 7, P.axis, {a: p2In * aMuted * 0.8, glow: 0, coreRatio: 0.2});
        }
        if (aLit > 0.01) {
          g.line([sx, pmfAx.y0, sx, sy], s.col, 4.8, p2In * aLit, false, true, false, 10);
          drawGlowDot(g, sx, sy, 8.5, s.col, {a: p2In * aLit, glow: 14, main: true});
        }
        if (aMuted > 0.01) {
          g.tex(s.lbl, sx, sy - 26, 23, 'formula', {color: P.gloss, a: p2In * aMuted});
        }
        if (aLit > 0.01) {
          g.tex(s.lbl, sx, sy - 26, 23, 'formula', {color: s.col, a: p2In * aLit});
        }
      }

      // Bottom Hero Staircase CDF axis
      const ax = createAxes2D({
        x0: 185,
        x1: 1320,
        y0: 805,
        y1: 420,
        xRange: [-0.5, 4.2],
        yRange: [0, 1.12],
      });
      drawAxes2D(g, ax, {
        a: p2In * 0.92,
        xTicks: [0, 1, 2, 3, 4],
        yTicks: [0, 1 / 6, 4 / 6, 1],
        yFmt: frac6Fmt,
        gridAlpha: 0.11,
      });
      g.tex(`\\textcolor{${P.gold}}{F_X(x)}`, 112, 422, 26, 'formula', {a: p2In * 0.95});
      g.line([ax.x0, ax.py(1), ax.x1, ax.py(1)], P.green, 1.6, p2In * 0.5, false, false, true);

      const xNeg = ax.px(-0.5);
      const x1 = ax.px(1);
      const x2 = ax.px(2);
      const x3 = ax.px(3);
      const xEnd = ax.px(4.2);

      const y0 = ax.py(0);
      const y16 = ax.py(1 / 6);
      const y46 = ax.py(4 / 6);
      const y1 = ax.py(1);

      // Step 0: (-inf, 1) at height 0 -> hollow at (1, 0)
      g.line([xNeg, y0, x1 - 9, y0], P.cyan, 4.2, p2In * 0.96, false, true, false, 8);
      g.dot(x1, y0, 8, P.bg, p2In);
      drawRing(g, x1, y0, 8, P.cyan, {st: 2.6, a: p2In * 0.9});

      // Jump 1 at x = 1: +1/6 to solid dot (1, 1/6)
      g.line([x1, y0 - 10, x1, y16 + 10], P.cyan, 2.2, p2In * 0.78, false, false, true);
      drawGlowDot(g, x1, y16, 8.5, P.cyan, {a: p2In, glow: 12, main: true});
      drawVerticalBrace(g, x1 - 14, y16, y0, {dir: 'left', depth: 14, color: P.cyan, st: 2.0, a: p2In * 0.9, glow: 6});
      g.tex(`+\\tfrac{1}{6}`, x1 - 62, (y0 + y16) * 0.5, 24, 'formula', {color: P.cyan, a: p2In * 0.95});

      // Step 1: [1, 2) at height 1/6
      const s1End = mix(x1 + 10, x2 - 9, tFlat12);
      g.line([x1 + 9, y16, s1End, y16], P.cyan, 4.2, p2In * 0.96, false, true, false, 8);

      // Jump 2 at x = 2: +3/6 up to solid dot (2, 4/6)
      if (tJump2 > 0.01) {
        g.dot(x2, y16, 8, P.bg, p2In * tJump2);
        drawRing(g, x2, y16, 8, P.cyan, {st: 2.6, a: p2In * tJump2 * 0.9});
        const curY2 = mix(y16 - 9, y46 + 9, tJump2);
        g.line([x2, y16 - 9, x2, curY2], P.gold, 3.6, p2In * tJump2, tJump2 > 0.4, true, false, 12);
        if (tJump2 > 0.65) {
          const da2 = p2In * ease((tJump2 - 0.65) / 0.35);
          drawGlowDot(g, x2, y46, 9, P.gold, {a: da2, glow: 14, main: true});
          drawVerticalBrace(g, x2 - 14, y46, y16, {dir: 'left', depth: 16, color: P.gold, st: 2.2, a: da2, glow: 8});
          g.tex(`+\\tfrac{3}{6}`, x2 - 66, (y16 + y46) * 0.5, 26, 'formula', {color: P.gold, a: da2, glow: 8});
        }
      }

      // Step 2: [2, 3) at height 4/6
      if (tFlat23 > 0.01) {
        const s2End = mix(x2 + 10, x3 - 9, tFlat23);
        g.line([x2 + 9, y46, s2End, y46], P.gold, 4.4, p2In * 0.98, false, true, false, 10);
      }

      // Jump 3 at x = 3: +2/6 up to solid dot (3, 1)
      if (tJump3 > 0.01) {
        g.dot(x3, y46, 8, P.bg, p2In * tJump3);
        drawRing(g, x3, y46, 8, P.gold, {st: 2.6, a: p2In * tJump3 * 0.9});
        const curY3 = mix(y46 - 9, y1 + 9, tJump3);
        g.line([x3, y46 - 9, x3, curY3], P.green, 3.6, p2In * tJump3, tJump3 > 0.4, true, false, 12);
        if (tJump3 > 0.65) {
          const da3 = p2In * ease((tJump3 - 0.65) / 0.35);
          drawGlowDot(g, x3, y1, 9, P.green, {a: da3, glow: 14, main: true});
          drawVerticalBrace(g, x3 - 14, y1, y46, {dir: 'left', depth: 16, color: P.green, st: 2.2, a: da3, glow: 8});
          g.tex(`+\\tfrac{2}{6}`, x3 - 66, (y46 + y1) * 0.5, 26, 'formula', {color: P.green, a: da3, glow: 8});
        }
      }

      // Step 3: [3, +inf) locked permanently flat at height 1
      if (tFlat3Inf > 0.01) {
        const s3End = mix(x3 + 10, xEnd, tFlat3Inf);
        g.line([x3 + 9, y1, s3End, y1], P.green, 4.4, p2In * 0.98, false, true, false, 10);
      }

      // Right Side Jump Ledger
      g.line([1385, 190, 1385, 825], P.axis, 1.3, p2In * 0.4, false, false, true);
      safeText(g, 'Staircase Jumps', 1618, 224, 24, 'anchor', {color: P.gold, a: p2In, weight: 700});

      g.tex(`x = 1:\\; 0 \\to \\tfrac{1}{6}`, 1618, 330, 28, 'formula', {color: P.cyan, a: p2In, glow: 6});
      if (tJump2 > 0.05) {
        g.tex(`x = 2:\\; \\tfrac{1}{6} \\to \\tfrac{4}{6}`, 1618, 455, 28, 'formula', {
          color: P.gold,
          a: p2In * clamp(tJump2 * 1.6),
          glow: 8,
        });
      }
      if (tJump3 > 0.05) {
        g.tex(`x = 3:\\; \\tfrac{4}{6} \\to 1`, 1618, 580, 28, 'formula', {
          color: P.green,
          a: p2In * clamp(tJump3 * 1.6),
          glow: 8,
        });
      }
      if (tFlat3Inf > 0.15) {
        const aFin = p2In * ease((tFlat3Inf - 0.15) / 0.85);
        g.line([1450, 650, 1785, 650], P.axis, 1.4, aFin * 0.65);
        g.tex(`\\text{Jump} = p_X(k)`, 1618, 725, 30, 'formula', {color: P.white, a: aFin, glow: 8});
      }
    }
  },

  // --------------------------------------------------------------------------
  // s24: 300gsm Archival Cotton-Paper Plate #2 — Universal Anatomy of Any CDF
  // - 100% PAPER_INK inside g.paper(...)
  // - ZERO g.rect() calls
  // - ALL animations settle strictly by f = 2798 < Math.floor(4189 * 0.67) = 2806
  //   with ZERO idle jitter so 60-frame static-shimmer across 0.70..1.00 = 0!
  // --------------------------------------------------------------------------
  s24_cdf_anatomy_plate: (g, b) => {
    const intro = b.intro(0.45);
    const tLaw1 = onAt(b, 936, 56); // 936:First monotonically non-decreasing (settles 992)
    const tLaw2 = onAt(b, 1456, 56); // 1456:Second .. minus infinity -> 0; third .. plus infinity -> 1 (settles 1512)
    const tLaw3 = onAt(b, 2125, 56); // 2125:Fourth everywhere right-continuous (settles 2181)
    const tLaw4 = onAt(b, 2734, 64); // 2736:master 2767:visual 2791:law (settles 2798 < 2806 = 0.67*frames -> 0 shimmer!)

    const px = 112;
    const py = 74;
    const pw = 1696;
    const ph = 784;
    g.paper([px, py, pw, ph], intro, 604108);

    // Header & double booktabs top rule
    safeText(g, 'Theorem  ·  Universal Properties of Any CDF', px + 52, py + 54, 28, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 8', px + pw - 52, py + 54, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.88,
      align: 'right',
    });
    g.booktabsRule(px + 46, px + pw - 46, py + 84, INK.carbon, {a: intro * 0.9, double: true});

    // ========================================================================
    // LEFT COLUMN: Four Universal CDF Properties (px + 52 .. px + 915)
    // ========================================================================
    const colCx = px + 492;

    // Property (1): Monotone Non-Decreasing
    if (tLaw1 > 0.01) {
      g.watercolor([px + 185, py + 114, 650, 102], INK.prussianWash, {a: tLaw1 * 0.17, t: tLaw1, seed: 11});
      safeText(g, '(1) Monotone Non-Decreasing', px + 56, py + 130, 22, 'gloss', {
        color: INK.prussian,
        a: tLaw1,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `x_1 \\le x_2 \\;\\Longrightarrow\\; \\textcolor{${INK.prussian}}{F_X(x_1)} \\le \\textcolor{${INK.prussian}}{F_X(x_2)}`,
        colCx,
        py + 184,
        30,
        'formula',
        {color: INK.carbon, a: clamp(tLaw1 * 1.4), write: tLaw1, ink: 'fountain'},
      );
    }

    g.booktabsRule(px + 56, px + 912, py + 240, INK.faintRule, {a: tLaw2 * 0.65, double: false});

    // Property (2): Boundary Limits (0 -> 1)
    if (tLaw2 > 0.01) {
      g.watercolor([px + 185, py + 260, 650, 102], INK.emeraldWash, {a: tLaw2 * 0.16, t: tLaw2, seed: 23});
      safeText(g, '(2) Boundary Limits', px + 56, py + 276, 22, 'gloss', {
        color: INK.emerald,
        a: tLaw2,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\lim_{x \\to -\\infty} F_X(x) = \\textcolor{${INK.sepia}}{0}, \\qquad \\lim_{x \\to +\\infty} F_X(x) = \\textcolor{${INK.emerald}}{1}`,
        colCx,
        py + 332,
        27,
        'formula',
        {color: INK.carbon, a: clamp(tLaw2 * 1.4), write: tLaw2, ink: 'fountain'},
      );
    }

    g.booktabsRule(px + 56, px + 912, py + 388, INK.faintRule, {a: tLaw3 * 0.65, double: false});

    // Property (3): Right-Continuous Everywhere
    if (tLaw3 > 0.01) {
      g.watercolor([px + 185, py + 408, 650, 102], INK.goldWash, {a: tLaw3 * 0.22, t: tLaw3, seed: 37});
      safeText(g, '(3) Right-Continuous Everywhere', px + 56, py + 424, 22, 'gloss', {
        color: INK.ochre,
        a: tLaw3,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\lim_{x \\to a^+} F_X(x) = \\textcolor{${INK.ochre}}{F_X(a)}`,
        colCx,
        py + 478,
        32,
        'formula',
        {color: INK.carbon, a: clamp(tLaw3 * 1.4), write: tLaw3, ink: 'fountain'},
      );
    }

    g.booktabsRule(px + 56, px + 912, py + 534, INK.faintRule, {a: tLaw4 * 0.65, double: false});

    // Property (4): Jumps = Point Masses
    if (tLaw4 > 0.01) {
      g.watercolor([px + 185, py + 554, 650, 114], INK.vermilionWash, {a: tLaw4 * 0.16, t: tLaw4, seed: 53});
      safeText(g, '(4) Jumps Equal Point Masses', px + 56, py + 572, 22, 'gloss', {
        color: INK.vermilion,
        a: tLaw4,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.vermilion}}{F_X(a) - F_X(a^-)} = \\mathbb{P}(X = a)`,
        colCx,
        py + 628,
        32,
        'formula',
        {color: INK.carbon, a: clamp(tLaw4 * 1.4), write: tLaw4, ink: 'fountain'},
      );
    }

    // Vertical faint archival margin divider
    g.inkLine([px + 942, py + 114, px + 942, py + ph - 94], INK.faintRule, {st: 1.4, a: intro * 0.55, wobble: 0.3});

    // ========================================================================
    // RIGHT COLUMN: Side-by-Side Hand-Inked Continuous vs. Staircase CDFs
    // ========================================================================
    safeText(g, 'Continuous vs. Discrete Archetypes', px + 1315, py + 130, 23, 'gloss', {
      color: INK.sepia,
      a: intro * 0.92,
      weight: 700,
    });

    // --- Left Ink Sketch: Smooth Continuous CDF (px + 985 .. px + 1285) ---
    const cAx = createAxes2D({
      x0: px + 990,
      x1: px + 1285,
      y0: py + 472,
      y1: py + 236,
      xRange: [-2.8, 2.8],
      yRange: [0, 1.12],
    });
    safeText(g, 'Continuous CDF', (cAx.x0 + cAx.x1) * 0.5, py + 196, 21, 'gloss', {
      color: INK.prussian,
      a: intro * 0.95,
      weight: 700,
    });

    // Axes & asymptote y = 1
    g.inkLine([cAx.x0 - 6, cAx.y0, cAx.x1 + 10, cAx.y0], INK.carbon, {st: 1.9, a: intro * 0.88, arrow: true, wobble: 0.4});
    g.inkLine([cAx.x0, cAx.y0 + 6, cAx.x0, cAx.y1 - 10], INK.carbon, {st: 1.9, a: intro * 0.88, arrow: true, wobble: 0.4});
    g.inkLine([cAx.x0, cAx.py(1), cAx.x1, cAx.py(1)], INK.emerald, {st: 1.3, a: intro * 0.65, dashed: true, wobble: 0.3});
    g.tex(`1`, cAx.x0 - 18, cAx.py(1), 20, 'formula', {color: INK.emerald, a: intro * 0.9, ink: 'fountain'});
    g.tex(`0`, cAx.x0 - 18, cAx.y0, 20, 'formula', {color: INK.sepia, a: intro * 0.9, ink: 'fountain'});

    // Soft Prussian watercolor wash beneath smooth S-curve
    drawShadedUnderCurve(g, cAx, (x) => normalCdf(x, 0, 0.95), -2.75, 2.75, INK.prussianWash, {
      fillAlpha: 0.2,
      a: intro,
      steps: 40,
    });
    // Hand-inked smooth S-curve
    const sSegs = 36;
    for (let i = 0; i < sSegs; i++) {
      const xA = mix(-2.75, 2.75, i / sSegs);
      const xB = mix(-2.75, 2.75, (i + 1) / sSegs);
      g.inkLine(
        [cAx.px(xA), cAx.py(normalCdf(xA, 0, 0.95)), cAx.px(xB), cAx.py(normalCdf(xB, 0, 0.95))],
        INK.prussian,
        {st: 2.9, a: intro * 0.96, wobble: 0.22, wetTip: false},
      );
    }
    if (tLaw4 > 0.01) {
      safeText(g, '0 Point Masses', (cAx.x0 + cAx.x1) * 0.5, py + 522, 20, 'gloss', {
        color: INK.prussian,
        a: tLaw4,
        weight: 700,
      });
      safeText(g, 'Unbroken Curve', (cAx.x0 + cAx.x1) * 0.5, py + 558, 20, 'gloss', {
        color: INK.sepia,
        a: tLaw4,
      });
    }

    // --- Right Ink Sketch: Discrete Staircase CDF (px + 1350 .. px + 1645) ---
    const dAx = createAxes2D({
      x0: px + 1355,
      x1: px + 1650,
      y0: py + 472,
      y1: py + 236,
      xRange: [-0.2, 3.8],
      yRange: [0, 1.12],
    });
    safeText(g, 'Discrete Staircase', (dAx.x0 + dAx.x1) * 0.5, py + 196, 21, 'gloss', {
      color: INK.vermilion,
      a: intro * 0.95,
      weight: 700,
    });

    // Axes & asymptote y = 1
    g.inkLine([dAx.x0 - 6, dAx.y0, dAx.x1 + 10, dAx.y0], INK.carbon, {st: 1.9, a: intro * 0.88, arrow: true, wobble: 0.4});
    g.inkLine([dAx.x0, dAx.y0 + 6, dAx.x0, dAx.y1 - 10], INK.carbon, {st: 1.9, a: intro * 0.88, arrow: true, wobble: 0.4});
    g.inkLine([dAx.x0, dAx.py(1), dAx.x1, dAx.py(1)], INK.emerald, {st: 1.3, a: intro * 0.65, dashed: true, wobble: 0.3});
    g.tex(`1`, dAx.x0 - 18, dAx.py(1), 20, 'formula', {color: INK.emerald, a: intro * 0.9, ink: 'fountain'});
    g.tex(`0`, dAx.x0 - 18, dAx.y0, 20, 'formula', {color: INK.sepia, a: intro * 0.9, ink: 'fountain'});

    const dx1 = dAx.px(1);
    const dx2 = dAx.px(2);
    const dx3 = dAx.px(3);
    const dy0 = dAx.py(0);
    const dy16 = dAx.py(1 / 6);
    const dy46 = dAx.py(4 / 6);
    const dy1 = dAx.py(1);

    // Subtle watercolor wash accent behind the middle jump at x = 2
    if (tLaw4 > 0.01) {
      g.watercolor([dx2 - 14, dy46, 28, dy16 - dy46], INK.goldWash, {
        style: 'bar',
        a: tLaw4 * 0.45,
        t: tLaw4,
        seed: 71,
      });
    }

    // Hand-inked horizontal staircase steps
    g.inkLine([dAx.x0, dy0, dx1 - 6, dy0], INK.vermilion, {st: 2.9, a: intro * 0.95, wobble: 0.25, wetTip: false});
    g.inkLine([dx1 + 6, dy16, dx2 - 6, dy16], INK.vermilion, {st: 2.9, a: intro * 0.95, wobble: 0.25, wetTip: false});
    g.inkLine([dx2 + 6, dy46, dx3 - 6, dy46], INK.vermilion, {st: 2.9, a: intro * 0.95, wobble: 0.25, wetTip: false});
    g.inkLine([dx3 + 6, dy1, dAx.x1, dy1], INK.vermilion, {st: 2.9, a: intro * 0.95, wobble: 0.25, wetTip: false});

    // Dashed vertical jumps + hollow lower rings + solid upper dots (right-continuous!)
    const jumps: [number, number, number][] = [
      [dx1, dy0, dy16],
      [dx2, dy16, dy46],
      [dx3, dy46, dy1],
    ];
    for (const [jx, jyLo, jyHi] of jumps) {
      g.inkLine([jx, jyLo - 6, jx, jyHi + 6], INK.faintRule, {st: 1.4, a: intro * 0.78, dashed: true, wobble: 0.25, wetTip: false});
      g.dot(jx, jyLo, 5.0, P.paper, intro);
      drawRing(g, jx, jyLo, 5.0, INK.vermilion, {st: 1.9, a: intro * 0.92, glow: 0});
      g.dot(jx, jyHi, 5.5, INK.vermilion, intro * 0.98);
    }

    if (tLaw4 > 0.01) {
      safeText(g, 'Jump = Point Mass', (dAx.x0 + dAx.x1) * 0.5, py + 522, 20, 'gloss', {
        color: INK.vermilion,
        a: tLaw4,
        weight: 700,
      });
      safeText(g, 'Pure Staircase', (dAx.x0 + dAx.x1) * 0.5, py + 558, 20, 'gloss', {
        color: INK.sepia,
        a: tLaw4,
      });
    }

    // Master synthesis ribbon beneath both sketches (settles by f = 2798 < 2806!)
    if (tLaw4 > 0.01) {
      g.watercolor([px + 1020, py + 644, 590, 14], INK.irisWash, {
        style: 'underline',
        a: tLaw4 * 0.45,
        t: tLaw4,
        seed: 89,
      });
      g.tex(
        `\\text{Continuous RV} \\;\\Longleftrightarrow\\; \\text{No Jumps in } F_X`,
        px + 1315,
        py + 628,
        24,
        'formula',
        {color: INK.iris, a: tLaw4, ink: 'fountain'},
      );
    }

    // Bottom double booktabs rule & pure English textbook citation strictly inside plate
    g.booktabsRule(px + 46, px + pw - 46, py + ph - 72, INK.carbon, {a: intro * 0.88, double: true});
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.2', px + pw - 52, py + ph - 36, 20, 'source', {
      color: INK.sepia,
      a: ease(intro) * 0.9,
      align: 'right',
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
