import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurfaces3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
  type Axes2D,
  type Point,
  type Shot,
  type Surface3DSpec,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L12 Act 1
// (Pure #000000, ZERO g.rect() box-slop, ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Exact analytical bivariate joint density for s02 cinema3d Stage #1.
 *  Y ~ N(2.0, 0.95^2), X | Y=y ~ N(mu(y), 0.62^2) with exact linear conditional mean mu(y) = 1.15 + 0.45*y.
 */
function s02CondMean(y: number): number {
  return 1.15 + 0.45 * y;
}

function s02CondPdf(x: number, y: number): number {
  return normalPdf(x, s02CondMean(y), 0.62);
}

function s02JointDensity3D(x: number, y: number): number {
  // Scaled cleanly for dramatic 3D mountain height z in [0, 1.48]
  return 5.4 * normalPdf(y, 2.0, 0.95) * s02CondPdf(x, y);
}

/** Discrete 4x4 joint PMF table for s02 Phase A (exact normalized probabilities). */
const S02_XS = [0.6, 1.55, 2.5, 3.45] as const;
const S02_YS = [0.6, 1.55, 2.5, 3.45] as const;
const S02_JOINT_PMF: readonly (readonly number[])[] = (() => {
  const raw: number[][] = [];
  let sum = 0;
  for (let j = 0; j < S02_YS.length; j++) {
    const row: number[] = [];
    for (let i = 0; i < S02_XS.length; i++) {
      const v = s02JointDensity3D(S02_XS[i], S02_YS[j]);
      row.push(v);
      sum += v;
    }
    raw.push(row);
  }
  return raw.map((row) => row.map((v) => v / sum));
})();

/** Exact conditional PMF and conditional mean for row j = 1 (y = 1.55). */
const S02_ROW_J = 1;
const S02_COND_ROW: readonly number[] = (() => {
  const row = S02_JOINT_PMF[S02_ROW_J];
  const s = row.reduce((acc, v) => acc + v, 0);
  return row.map((v) => v / s);
})();
const S02_DISC_MEAN = S02_XS.reduce((acc, xv, i) => acc + xv * S02_COND_ROW[i], 0);

/** Smooth elliptical/circular arc polyline. */
function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  segs = 44,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Pure g.poly translucent filled region beneath fn(x) over [xFrom, xTo]. */
function drawShadedUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.28,
    a = 1,
    steps = 64,
    lineColor,
    st = 3.0,
    glow = 8,
  }: {
    fill2?: string;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
  } = {},
): void {
  if (a <= 0.006 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(0);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0 + 2, ax.py(Math.max(0, fn(xv)))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a: clamp(a), st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, clamp(a * 0.96), true, false, glow);
    }
  }
}

/** Crisp 3B1B luminous triangular fulcrum balancing at apex (apexX, apexY). */
function drawFulcrum(
  g: Stage,
  apexX: number,
  apexY: number,
  {
    w = 34,
    h = 28,
    color = P.green as string,
    fillAlpha = 0.36,
    a = 1,
    glow = 10,
  } = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [
    [apexX, apexY],
    [apexX - w * 0.5, apexY + h],
    [apexX + w * 0.5, apexY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.6, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 4.5, P.white, {a: clamp(a * 0.95), glow: glow * 0.8});
}

/** Crisp geometric checkmark path. */
function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 8} = {},
): void {
  if (a <= 0.01) return;
  g.path(
    [
      [cx - r * 0.72, cy + r * 0.05],
      [cx - r * 0.16, cy + r * 0.58],
      [cx + r * 0.84, cy - r * 0.58],
    ],
    color,
    st,
    clamp(a),
    true,
    false,
    glow,
  );
}

/** Smooth luminous rod segment built strictly from g.poly + subtle wood/gold grain lines (ZERO g.rect()). */
function drawStickSegment(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  halfH: number,
  {
    fill = P.gold as string,
    fill2 = P.orange as string,
    line = P.gold as string,
    fillAlpha = 0.28,
    a = 1,
    glow = 8,
    cutLeft = false,
    cutRight = false,
    cutSlant = 5,
    leftCapAlpha = 1,
    rightCapAlpha = 1,
  } = {},
): void {
  if (a <= 0.008 || x1 - x0 < 4) return;
  const slant = cutSlant;
  const tl: Point = [x0 + (cutLeft ? slant : 0), cy - halfH];
  const tr: Point = [x1 - (cutRight ? slant : 0), cy - halfH];
  const br: Point = [x1 + (cutRight ? slant : 0), cy + halfH];
  const bl: Point = [x0 - (cutLeft ? slant : 0), cy + halfH];
  // Fill polygon cleanly without hard internal seam stroke
  g.poly([tl, tr, br, bl], {fill, fill2, fillAlpha, st: 0, a: clamp(a), glow: 0, main: true});
  // Crisp top & bottom rod borders
  g.line([tl[0], tl[1], tr[0], tr[1]], line, 2.4, clamp(a), false, true, false, glow);
  g.line([bl[0], bl[1], br[0], br[1]], line, 2.4, clamp(a), false, true, false, glow);
  // Left & right end-caps (can fade smoothly to 0 when seam heals!)
  if (leftCapAlpha > 0.01) {
    g.line([tl[0], tl[1], bl[0], bl[1]], line, 2.4, clamp(a * leftCapAlpha), false, true, false, glow * 0.7);
  }
  if (rightCapAlpha > 0.01) {
    g.line([tr[0], tr[1], br[0], br[1]], line, 2.4, clamp(a * rightCapAlpha), false, true, false, glow * 0.7);
  }
  // Subtle glowing inner sheen grain line
  if (x1 - x0 > 24) {
    g.line(
      [x0 + 8, cy - halfH * 0.35, x1 - 8, cy - halfH * 0.35],
      P.white,
      1.2,
      clamp(a * 0.28),
      false,
      false,
      false,
      0,
    );
  }
}

/** Crisp cutting blade indicator (tapered vertical diamond + glow tip). */
function drawBlade(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  color: string,
  {a = 1, glow = 12} = {},
): void {
  if (a <= 0.008) return;
  g.line([x, yTop, x, yBot], color, 3.2, clamp(a), false, true, false, glow);
  const tipPts: Point[] = [
    [x, yTop - 10],
    [x - 7, yTop - 22],
    [x + 7, yTop - 22],
  ];
  g.poly(tipPts, {fill: color, fillAlpha: 0.85, line: P.white, st: 1.2, a: clamp(a), glow: glow * 0.6});
  drawGlowDot(g, x, (yTop + yBot) * 0.5, 4.5, P.white, {a: clamp(a * 0.9), glow: glow * 0.8});
}

/** Smooth circular rewind glyph (two concentric curved arrows). */
function drawRewindGlyph(g: Stage, cx: number, cy: number, r: number, a: number): void {
  if (a <= 0.01) return;
  const pts = arcPts(cx, cy, r, r, -Math.PI * 0.78, Math.PI * 0.75, 32);
  g.path(pts, P.gold, 2.8, a * 0.9, false, false, 8);
  // Arrowhead pointing counter-clockwise at top-left
  const tip = pts[0];
  g.path(
    [
      [tip[0] - 8, tip[1] - 4],
      [tip[0], tip[1]],
      [tip[0] + 6, tip[1] - 9],
    ],
    P.gold,
    2.6,
    a * 0.95,
    false,
    false,
    6,
  );
}

/** Living vertical probability wave attached to a vertical axis (for s05 optical lens). */
function drawVerticalWave(
  g: Stage,
  axisX: number,
  yTop: number,
  yBot: number,
  side: 'left' | 'right',
  ampPx: number,
  fn: (u: number) => number,
  color: string,
  {a = 1, fillAlpha = 0.24, glow = 8} = {},
): void {
  if (a <= 0.008) return;
  const dir = side === 'left' ? -1 : 1;
  const steps = 56;
  const pts: Point[] = [[axisX, yBot]];
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const py = mix(yBot, yTop, u);
    const px = axisX + dir * Math.max(0, fn(u)) * ampPx;
    pts.push([px, py]);
    curvePts.push([px, py]);
  }
  pts.push([axisX, yTop]);
  g.poly(pts, {fill: color, fillAlpha, a: clamp(a), st: 0, main: true});
  g.path(curvePts, color, 3.0, clamp(a * 0.95), true, false, glow);
}

/** Exact broken-stick nonlinear curve g(y) for s05 optical lens (linear -> intricate morph). */
function s05LensMap(u: number, intricate: number): number {
  const lin = 0.14 + 0.72 * u;
  const rich = clamp(0.14 + 0.72 * u + 0.14 * Math.sin(u * Math.PI * 2.15) - 0.06 * Math.sin(u * Math.PI));
  return mix(lin, rich, intricate);
}

// ============================================================================
// ACT 1 SCENES — s01_l12_opening_agenda .. s08_act1_abstraction_bridge
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s01: Finishing Core Probability: Three Pillars of Lecture Twelve
  // frames=4129, speechFrames=4090, holdFrames=0, maxAnimFinish<=4075
  // --------------------------------------------------------------------------
  s01_l12_opening_agenda: (g, b) => {
    const intro = b.intro(0.5);

    // Prologue: Chapter 4 closing & semester pivot (f=280..1460)
    const tCloseCh4 = onAt(b, 329, 76); // "closes the core general theory of Chapter Four"
    const tShift = onAt(b, 625, 84); // "shifts toward stochastic models and statistical inference"
    const tStoch = onAt(b, 692, 64); // "stochastic models"
    const tInfer = onAt(b, 811, 64); // "statistical inference"
    const tSmallMod = onAt(b, 968, 68); // "One small core module will still arrive later"
    const tFinCh4 = onAt(b, 1181, 68); // "today essentially finishes Chapter Four"

    // Main stage handoff: Three Interlocking Tools (§§4.3–4.5)
    const tToolsSwap = onAt(b, 1465, 84); // "three interlocking tools from Sections 4.3 through 4.5"
    const tP1 = onAt(b, 1826, 72); // "First we revisit conditional expectation"
    const tP1Eq = onAt(b, 1909, 64); // "conditional expectation"
    const tP1Lift = onAt(b, 2094, 120); // "lifting it from a plain number into a genuine random variable"
    const tP1Law = onAt(b, 2447, 72); // "Law of Iterated Expectations"
    const tP2 = onAt(b, 2790, 72); // "Second we define conditional variance"
    const tP2Eq = onAt(b, 2855, 64); // "conditional variance"
    const tP2Law = onAt(b, 2962, 76); // "prove the two term Law of Total Variance"
    const tP3 = onAt(b, 3133, 72); // "Finally we apply both engines to sum"
    const tP3Sum = onAt(b, 3256, 68); // "sum a random number N"
    const tP3Beads = onAt(b, 3288, 120); // flexible chain of N glowing beads flexing smoothly
    const tP3Law = onAt(b, 3378, 68); // "independent random variables"
    const tInterlock = onAt(b, 3542, 84); // "one subtle shift in abstraction makes multi stage randomness effortless"
    const tFooterSwap = onAt(b, 3948, 76); // "Tsitsiklis's Fall Twenty Ten lecture" (finishes 4024 <= 4075!)

    const [prologueOut, toolsIn] = phaseSwap(tToolsSwap);
    const [abstractOut, sourceIn] = phaseSwap(tFooterSwap);

    // ---- Top Minimalist Header ----
    safeText(g, 'MIT 6.041  ·  Lecture 12', 960, 56, 22, 'gloss', {
      color: P.gloss,
      a: intro * 0.9,
      weight: 700,
    });
    safeText(g, 'Iterated Expectations & Random Sums', 960, 100, 35, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // ---- PROLOGUE: Semester Horizon & Chapter 4 Finale (exits cleanly before 3 tools) ----
    if (tCloseCh4 > 0.008 && prologueOut > 0.008) {
      const aP = ease(tCloseCh4) * prologueOut;
      const pivotX = 960;
      const baseY = 470;

      // Left completed arc: Chapters 1–4 General Probability
      const leftLen = mix(0, 690, ease(tCloseCh4));
      g.line([pivotX - leftLen, baseY, pivotX, baseY], P.cyan, 4.0, aP * 0.92, false, true, false, 10);

      // Chapter milestone nodes along left arc
      const chXs = [360, 560, 760, pivotX];
      const chNames = ['Ch. 1', 'Ch. 2', 'Ch. 3', 'Ch. 4'];
      chXs.forEach((cx, idx) => {
        const nodeA = aP * ease(clamp(tCloseCh4 * 1.5 - idx * 0.16));
        if (nodeA <= 0.01) return;
        const isCh4 = idx === 3;
        const r = isCh4 ? mix(9, 13, ease(tFinCh4)) : 6.5;
        const col = isCh4 ? P.gold : P.cyan;
        drawGlowDot(g, cx, baseY, r, col, {a: nodeA, glow: isCh4 ? 16 : 8});
        if (isCh4) {
          drawRing(g, cx, baseY, mix(20, 32, ease(tFinCh4)), P.gold, {
            st: 2.2,
            a: nodeA * (0.55 + 0.4 * ease(tFinCh4)),
            glow: 10,
          });
        }
        safeText(g, chNames[idx], cx, baseY + 42, isCh4 ? 25 : 21, isCh4 ? 'anchor' : 'gloss', {
          color: isCh4 ? P.gold : P.gloss,
          a: nodeA,
          weight: isCh4 ? 700 : 400,
        });
      });

      drawBrace(g, 330, pivotX - 18, baseY - 38, {
        dir: 'up',
        depth: 18,
        color: P.cyan,
        st: 2.2,
        a: aP * 0.85,
        glow: 6,
      });
      safeText(g, 'Core General Probability Theory', 636, baseY - 88, 25, 'anchor', {
        color: P.lightCyan,
        a: aP,
        weight: 700,
      });

      // Right branching horizon: Stochastic Models & Statistical Inference
      if (tShift > 0.008) {
        const aS = ease(tShift) * prologueOut;
        drawCalloutArc(g, [pivotX + 18, baseY - 6], [1560, 340], {
          bend: -0.14,
          color: P.purple,
          st: 3.4,
          a: aS,
          t: tShift,
          glow: 10,
        });
        drawCalloutArc(g, [pivotX + 18, baseY + 6], [1560, 600], {
          bend: 0.14,
          color: P.green,
          st: 3.4,
          a: aS,
          t: tShift,
          glow: 10,
        });
      }
      if (tStoch > 0.008) {
        const aSt = ease(tStoch) * prologueOut;
        drawGlowDot(g, 1580, 340, 8, P.purple, {a: aSt, glow: 12});
        safeText(g, 'Stochastic Models', 1425, 290, 26, 'anchor', {
          color: P.purple,
          a: aSt,
          weight: 700,
        });
      }
      if (tInfer > 0.008) {
        const aIn = ease(tInfer) * prologueOut;
        drawGlowDot(g, 1580, 600, 8, P.green, {a: aIn, glow: 12});
        safeText(g, 'Statistical Inference', 1425, 654, 26, 'anchor', {
          color: P.green,
          a: aIn,
          weight: 700,
        });
      }
      if (tSmallMod > 0.008) {
        const aSm = ease(tSmallMod) * prologueOut;
        g.line([pivotX + 34, baseY, 1340, baseY], P.axis, 1.8, aSm * 0.65, false, false, true);
        drawRing(g, 1365, baseY, 10, P.gold, {st: 2.0, a: aSm * 0.85, glow: 6});
        drawGlowDot(g, 1365, baseY, 4, P.gold, {a: aSm, glow: 8});
        safeText(g, 'One Later Core Module', 1365, baseY + 40, 20, 'gloss', {
          color: P.gloss,
          a: aSm * 0.88,
        });
      }
      if (tFinCh4 > 0.008) {
        safeText(g, 'Chapter 4 Finale', pivotX, baseY - 148, 28, 'anchor', {
          color: P.gold,
          a: ease(tFinCh4) * prologueOut,
          weight: 700,
        });
      }
    }

    // ---- MAIN STAGE: Three Interlocking Tools (§§4.3–4.5) ----
    if (toolsIn > 0.008) {
      safeText(g, 'Sections 4.3 – 4.5  ·  Three Interlocking Tools', 960, 152, 23, 'gloss', {
        color: P.gold,
        a: toolsIn * 0.92,
        weight: 700,
      });

      // Subtle interlocking golden filaments uniting all three orbits at SEG 11
      if (tInterlock > 0.008) {
        const aInt = ease(tInterlock) * toolsIn;
        drawCalloutArc(g, [478, 412], [818, 412], {
          bend: -0.20,
          color: P.gold,
          st: 2.4,
          a: aInt * 0.85,
          t: tInterlock,
          glow: 10,
        });
        drawCalloutArc(g, [1102, 412], [1442, 412], {
          bend: -0.20,
          color: P.gold,
          st: 2.4,
          a: aInt * 0.85,
          t: tInterlock,
          glow: 10,
        });
        // Sweeping lower unification ribbon from Orbit 1 all the way to Orbit 3
        g.bezier([450, 515], [760, 588], [1160, 588], [1470, 515], P.gold, {
          st: 1.8,
          a: aInt * 0.42,
          t: tInterlock,
          dashed: true,
          glow: 6,
        });
      }

      // ---- ORBIT 1 (Left, cx = 340): Conditional Expectation RV & LIE ----
      if (tP1 > 0.008) {
        const a1 = ease(tP1) * toolsIn;
        const cx = 340;
        const cy = 442;
        drawRing(g, cx, cy, 124, P.green, {st: 2.2, a: a1 * 0.45, glow: 8, segs: 56});
        drawRing(g, cx, cy, 134, P.gold, {st: 1.2, a: a1 * 0.22, glow: 0, segs: 56});

        // Baseline & pinned number dot lifting smoothly into a glowing random curve!
        const lift = ease(tP1Lift);
        g.line([cx - 92, cy + 44, cx + 92, cy + 44], P.axis, 1.8, a1 * 0.7);
        const dotY = mix(cy + 44, cy - 22, lift);
        drawGlowDot(g, cx, dotY, mix(6.5, 5.0, lift), P.gold, {a: a1, glow: 12});

        // Lifting golden arrow (fades in smoothly during lift)
        if (lift > 0.06) {
          g.line([cx, cy + 34, cx, mix(cy + 34, cy - 8, lift)], P.gold, 2.6, a1 * lift * 0.85, true, false, false, 8);
          // Luminous emerald random curve cresting cleanly at the lifted point
          const wavePts: Point[] = [];
          for (let i = 0; i <= 40; i++) {
            const u = i / 40;
            const xw = mix(cx - 88, cx + 88, u);
            const bell = Math.exp(-(((u - 0.5) / 0.26) ** 2));
            const yw = cy + 44 - lift * 66 * bell;
            wavePts.push([xw, yw]);
          }
          g.path(wavePts, P.green, 3.6, a1 * lift, true, false, 12);
          const fillPts: Point[] = [[cx - 88, cy + 44], ...wavePts, [cx + 88, cy + 44]];
          g.poly(fillPts, {fill: P.green, fillAlpha: 0.22 * lift, a: a1, st: 0, main: false});
        }

        if (tP1Eq > 0.008) {
          g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}`, cx, 232, 34, 'formula', {
            a: clamp(tP1Eq * 1.4) * toolsIn,
            write: tP1Eq,
            glow: 10,
          });
        }
        if (tP1Law > 0.008) {
          g.tex(
            `\\mathbb{E}\\!\\left[\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}\\right] = \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
            cx,
            632,
            25,
            'formula',
            {color: P.white, a: clamp(tP1Law * 1.4) * toolsIn, write: tP1Law, glow: 8},
          );
        }

        safeText(g, 'Iterated Expectation', cx, 700, 25, 'anchor', {color: P.green, a: a1, weight: 700});
        safeText(g, '§ 4.3', cx, 738, 21, 'gloss', {color: P.gloss, a: a1 * 0.85, weight: 700});
      }

      // ---- ORBIT 2 (Center, cx = 960): Conditional Variance & LTV ----
      if (tP2 > 0.008) {
        const a2 = ease(tP2) * toolsIn;
        const cx = 960;
        const cy = 442;
        drawRing(g, cx, cy, 124, P.purple, {st: 2.2, a: a2 * 0.45, glow: 8, segs: 56});
        drawRing(g, cx, cy, 134, P.green, {st: 1.2, a: a2 * 0.22, glow: 0, segs: 56});

        // Twin bimodal peaks: violet within-spread + emerald between-spread
        const axMini = createAxes2D({
          x0: cx - 94,
          x1: cx + 94,
          y0: cy + 52,
          y1: cy - 58,
          xRange: [-2.6, 2.6],
          yRange: [0, 1.0],
        });
        g.line([axMini.x0, axMini.y0, axMini.x1, axMini.y0], P.axis, 1.8, a2 * 0.72);
        const twinFn = (x: number) => 0.78 * Math.exp(-((x + 1.15) ** 2) / 0.22) + 0.78 * Math.exp(-((x - 1.15) ** 2) / 0.22);
        drawShadedUnder(g, axMini, twinFn, -2.5, 2.5, P.purple, {fill2: P.cyan, fillAlpha: 0.26, a: a2});
        drawCurve2D(g, axMini, twinFn, {color: P.purple, st: 3.2, a: a2, t: tP2, glow: 10});

        // Within-peak violet spread braces + between-peak emerald arch
        if (tP2Law > 0.008) {
          const aL2 = ease(tP2Law) * toolsIn;
          drawBrace(g, axMini.px(-1.65), axMini.px(-0.65), axMini.y0 + 10, {
            dir: 'down',
            depth: 10,
            color: P.purple,
            st: 2.0,
            a: aL2,
            glow: 6,
          });
          drawBrace(g, axMini.px(0.65), axMini.px(1.65), axMini.y0 + 10, {
            dir: 'down',
            depth: 10,
            color: P.purple,
            st: 2.0,
            a: aL2,
            glow: 6,
          });
          drawCalloutArc(g, [axMini.px(-1.15), axMini.py(0.84)], [axMini.px(1.15), axMini.py(0.84)], {
            bend: -0.26,
            color: P.green,
            st: 2.4,
            a: aL2,
            t: tP2Law,
            arrow: false,
            glow: 8,
          });
          drawGlowDot(g, axMini.px(-1.15), axMini.py(0.82), 4.2, P.green, {a: aL2, glow: 8});
          drawGlowDot(g, axMini.px(1.15), axMini.py(0.82), 4.2, P.green, {a: aL2, glow: 8});
        }

        if (tP2Eq > 0.008) {
          g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y})}`, cx, 232, 32, 'formula', {
            a: clamp(tP2Eq * 1.4) * toolsIn,
            write: tP2Eq,
            glow: 10,
          });
        }
        if (tP2Law > 0.008) {
          g.tex(
            `\\operatorname{var}(X) = \\mathbb{E}[\\textcolor{${P.purple}}{\\operatorname{var}(X\\mid Y)}] + \\operatorname{var}(\\textcolor{${P.green}}{\\mathbb{E}[X\\mid Y]})`,
            cx,
            632,
            21,
            'formula',
            {color: P.white, a: clamp(tP2Law * 1.4) * toolsIn, write: tP2Law, glow: 8},
          );
        }

        safeText(g, 'Total Variance', cx, 700, 25, 'anchor', {color: P.purple, a: a2, weight: 700});
        safeText(g, '§ 4.3', cx, 738, 21, 'gloss', {color: P.gloss, a: a2 * 0.85, weight: 700});
      }

      // ---- ORBIT 3 (Right, cx = 1580): Sum of a Random Number N of RVs ----
      if (tP3 > 0.008) {
        const a3 = ease(tP3) * toolsIn;
        const cx = 1580;
        const cy = 442;
        drawRing(g, cx, cy, 124, P.cyan, {st: 2.2, a: a3 * 0.45, glow: 8, segs: 56});
        drawRing(g, cx, cy, 134, P.gold, {st: 1.2, a: a3 * 0.22, glow: 0, segs: 56});

        // Flexible glowing chain of 5 beads smoothly expanding/flexing with random N
        const flex = ease(tP3Beads);
        const beadCount = 5;
        const spanW = mix(116, 174, flex);
        const beadY = cy + 8;
        g.line([cx - spanW * 0.5, beadY, cx + spanW * 0.5, beadY], P.gold, 2.2, a3 * 0.65, false, false, false, 6);

        for (let k = 0; k < beadCount; k++) {
          const u = k / (beadCount - 1);
          const bx = mix(cx - spanW * 0.5, cx + spanW * 0.5, u);
          const by = beadY - Math.sin(u * Math.PI) * 26;
          // Last 2 beads bloom in smoothly as N grows
          const bA = k < 3 ? a3 : a3 * ease(clamp((flex - (k - 3) * 0.28) / 0.45));
          if (bA <= 0.01) continue;
          const isLast = k === beadCount - 1;
          drawRing(g, bx, by, 14, isLast ? P.gold : P.cyan, {st: 2.2, a: bA * 0.88, glow: 8});
          drawGlowDot(g, bx, by, 6.2, isLast ? P.gold : P.cyan, {a: bA, glow: 10});
        }
        // Golden random-count badge N sitting smoothly above the chain
        g.tex(`\\textcolor{${P.gold}}{N}`, cx, cy - 60, 28, 'formula', {
          a: a3 * ease(clamp(tP3Sum * 1.4)),
          glow: 10,
        });
        drawBrace(g, cx - spanW * 0.5, cx + spanW * 0.5, beadY + 26, {
          dir: 'down',
          depth: 12,
          color: P.gold,
          st: 2.0,
          a: a3 * ease(tP3Sum),
          glow: 6,
        });

        if (tP3Sum > 0.008) {
          g.tex(
            `\\textcolor{${P.gold}}{Y} = \\sum_{i=1}^{\\textcolor{${P.gold}}{N}} \\textcolor{${P.cyan}}{X_i}`,
            cx,
            232,
            32,
            'formula',
            {color: P.white, a: clamp(tP3Sum * 1.4) * toolsIn, write: tP3Sum, glow: 10},
          );
        }
        if (tP3Law > 0.008) {
          g.tex(
            `\\mathbb{E}[\\textcolor{${P.gold}}{Y}] = \\mathbb{E}[\\textcolor{${P.gold}}{N}]\\,\\mathbb{E}[\\textcolor{${P.cyan}}{X}]`,
            cx,
            632,
            25,
            'formula',
            {color: P.white, a: clamp(tP3Law * 1.4) * toolsIn, write: tP3Law, glow: 8},
          );
        }

        safeText(g, 'Random Sums', cx, 700, 25, 'anchor', {color: P.cyan, a: a3, weight: 700});
        safeText(g, '§ 4.5', cx, 738, 21, 'gloss', {color: P.gloss, a: a3 * 0.85, weight: 700});
      }
    }

    // ---- Bottom Accent Line (y = 776..828 << 885) ----
    if (tInterlock > 0.008) {
      const aBot = ease(tInterlock);
      const halfW = 540 * aBot;
      g.line([960 - halfW, 778, 960 + halfW, 778], P.gold, 1.8, aBot * 0.62, false, false, false, 6);
      drawGlowDot(g, 960, 778, 4.2, P.gold, {a: aBot, glow: 10});

      if (abstractOut > 0.008) {
        safeText(g, 'Subtle Abstraction, Effortless Randomness', 960, 822, 25, 'anchor', {
          color: P.gloss,
          a: aBot * abstractOut,
          weight: 700,
        });
      }
      if (sourceIn > 0.008) {
        safeText(g, 'Prof. John Tsitsiklis  ·  MIT 6.041 Fall 2010', 960, 822, 25, 'anchor', {
          color: P.gold,
          a: sourceIn,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s02: Familiar Conditional Expectation as a Fixed Number — cinema3d STAGE #1!
  // frames=3843, speechFrames=3804, holdFrames=0, maxAnimFinish<=3789
  // --------------------------------------------------------------------------
  s02_cond_exp_familiar_number: (g, b) => {
    const intro = b.intro(0.5);
    const tGrid3D = onAt(b, 302, 78); // "Suppose X and Y are discrete random variables"
    const tPinSlice = onAt(b, 576, 76); // "capital Y took a specific value little y"
    const tTargetEq = onAt(b, 828, 68); // "expected value of X given Y equals little y"
    const tOrdExp = onAt(b, 1120, 68); // "mirrors ordinary expectation exactly"
    const tCondUniv = onAt(b, 1428, 76); // "conditional universe where Y equals little y"
    const tDiscSum = onAt(b, 1726, 72); // "In the discrete world we sum x times conditional PMF"
    const tToCont = onAt(b, 2113, 96); // "In the continuous world the sum glides into an integral"
    const tSurface3D = onAt(b, 2551, 96); // "three dimensional joint surface sliced vertically at little y"
    const tSliceGlow = onAt(b, 2664, 78); // "sliced vertically at fixed coordinate little y"
    const tFulcrum = onAt(b, 2886, 76); // "emerald fulcrum balances that sliced curve right at its center of mass"
    const tConcrete = onAt(b, 3191, 72); // "Once little y is fixed ... simply one concrete number"
    const tSlideSlice = onAt(b, 3484, 240); // "Change little y to a new slice ... slides smoothly" (finishes 3724 <= 3789!)
    const tOrbit = onAt(b, 2551, 560); // silky camera turn settling at f=3111 << 3789 (0 shimmer on lock & finale!)

    const [discA, contA] = crossfade(tToCont);
    const [ordOut, condIn] = phaseSwap(tCondUniv);
    const [sumOut, intIn] = phaseSwap(tToCont);

    // Exact active y-slice coordinate (continuous smoothly from 1.55 -> 3.05 at SEG 12!)
    const ySlice = mix(1.55, 3.05, ease(tSlideSlice));
    const muCont = s02CondMean(ySlice);

    // Top Minimalist Header
    safeText(g, 'Conditional Expectation as a Number', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT HERO STAGE: 3D Bivariate Landscape (cinema3d.ts!) ----
    if (tGrid3D > 0.008) {
      const aG = ease(tGrid3D);
      const yaw = mix(-0.76, -0.58, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch: 0.44,
        dist: 7.4,
        cx: 535,
        cy: 462,
        scale: 1080,
        target: [2.0, 2.0, 0.56],
        lightDir: [0.44, -0.56, 0.70],
      });

      // Floor (x, y) grid over [0, 4] x [0, 4]
      drawGrid3D(g, cam, {
        xRange: [0, 4],
        yRange: [0, 4],
        z: 0,
        stepX: 1,
        stepY: 1,
        color: P.blue,
        borderColor: P.cyan,
        a: aG * 0.30,
        borderAlpha: aG * 0.72,
        st: 1.15,
      });

      drawAxes3D(g, cam, {
        xRange: [0, 4.35],
        yRange: [0, 4.35],
        zRange: [0, 1.85],
        origin: [0, 0, 0],
        ticks: 4,
        color: P.gloss,
        a: aG * 0.88,
        st: 2.1,
      });

      // 3D Axis labels
      const pX = cam.project([4.58, 0, 0]);
      const pY = cam.project([0, 4.68, 0]);
      const pZ = cam.project([0, 0, 2.04]);
      if (pX.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, pX.x, pX.y, 26, 'formula', {a: aG});
      if (pY.visible) g.tex(`\\textcolor{${P.gold}}{y}`, pY.x, pY.y, 26, 'formula', {a: aG});
      if (pZ.visible) {
        const zLblA1 = aG * sumOut;
        const zLblA2 = aG * intIn;
        if (zLblA1 > 0.02) g.tex(`\\textcolor{${P.lightCyan}}{p_{X,Y}}`, pZ.x - 16, pZ.y - 14, 23, 'formula', {a: zLblA1});
        if (zLblA2 > 0.02) g.tex(`\\textcolor{${P.lightCyan}}{f_{X,Y}}`, pZ.x - 16, pZ.y - 14, 23, 'formula', {a: zLblA2});
      }

      // ---- PHASE A: 3D Discrete Joint PMF Stems -> Conditional Slice Renormalization ----
      if (discA > 0.008) {
        const aD = aG * discA;
        const pin = ease(tPinSlice);
        const renorm = ease(tCondUniv);

        // Translucent golden vertical slice plane at y = S02_YS[1] = 1.55
        if (pin > 0.01) {
          const yP = S02_YS[S02_ROW_J];
          const pl3: readonly Vec3[] = [
            [0, yP, 0],
            [4, yP, 0],
            [4, yP, 1.58],
            [0, yP, 1.58],
          ];
          const pl2 = pl3.map((v) => cam.project(v)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
          if (pl2.length === 4) {
            g.poly(pl2, {fill: P.gold, fillAlpha: 0.14 * pin, line: P.gold, st: 1.8, a: aD * pin, main: true});
          }
        }

        // Draw all 16 PMF stems (painter back-to-front by j descending)
        for (let j = S02_YS.length - 1; j >= 0; j--) {
          const yv = S02_YS[j];
          const isSliceRow = j === S02_ROW_J;
          for (let i = 0; i < S02_XS.length; i++) {
            const xv = S02_XS[i];
            const baseH = S02_JOINT_PMF[j][i] * 7.2;
            const condH = S02_COND_ROW[i] * 2.4;
            const h = isSliceRow ? mix(baseH, condH, renorm) : baseH;
            const stemA = isSliceRow ? aD : aD * mix(0.86, 0.20, pin);
            const p0 = cam.project([xv, yv, 0]);
            const p1 = cam.project([xv, yv, h]);
            if (p0.visible && p1.visible) {
              g.line([p0.x, p0.y, p1.x, p1.y], isSliceRow ? P.cyan : P.blue, isSliceRow ? 4.2 : 2.6, stemA, false, isSliceRow, false, isSliceRow ? 10 : 3);
              drawGlowDot(g, p1.x, p1.y, isSliceRow ? 6.5 : 4.2, isSliceRow ? P.cyan : P.lightCyan, {
                a: stemA,
                glow: isSliceRow ? 12 : 4,
              });
            }
          }
        }

        // Emerald fulcrum balancing the discrete conditional slice at exact S02_DISC_MEAN!
        if (tDiscSum > 0.008) {
          const aF = aD * ease(tDiscSum);
          const pFul = cam.project([S02_DISC_MEAN, S02_YS[S02_ROW_J], 0]);
          if (pFul.visible) {
            drawFulcrum(g, pFul.x, pFul.y + 2, {w: 30, h: 24, color: P.green, a: aF, glow: 10});
          }
        }
      }

      // ---- PHASE B: Continuous 3D Bivariate Joint Density Surface + Live Slice + Emerald Fulcrum ----
      if (contA > 0.008) {
        const aC = aG * contA;
        const surfRaise = mix(0.35, 1.0, ease(tSurface3D));
        const surfDim = mix(0.58, 0.36, ease(tSliceGlow));

        // Glowing translucent 3D joint surface f_{X,Y}(x, y)
        const surfaces: Surface3DSpec[] = [
          {
            fn: (u, v): Vec3 => [u, v, s02JointDensity3D(u, v) * surfRaise],
            uRange: [0.1, 3.9],
            vRange: [0.1, 3.9],
            opts: {
              nu: 18,
              nv: 18,
              color: P.cyan,
              color2: P.purple,
              wireColor: P.lightCyan,
              wireSt: 0.6,
              a: aC * surfDim,
              shadeStrength: 0.45,
              yMaxScreen: 865,
            },
          },
        ];
        drawSurfaces3D(g, cam, surfaces);

        // Glowing diagonal floor ridge x = mu(y) faintly guiding the slice slide
        if (tFulcrum > 0.008) {
          const ridgePts: Vec3[] = [];
          for (let k = 0; k <= 24; k++) {
            const yr = mix(0.3, 3.7, k / 24);
            ridgePts.push([s02CondMean(yr), yr, 0.015]);
          }
          drawCurve3D(g, cam, ridgePts, P.green, {
            st: 2.2,
            a: aC * ease(tFulcrum) * 0.58,
            dashed: true,
            glow: 6,
          });
        }

        // Translucent golden vertical slice plane at fixed y = ySlice
        const sliceA = aC * ease(tSliceGlow);
        if (sliceA > 0.008) {
          const plane3: readonly Vec3[] = [
            [0.08, ySlice, 0],
            [3.92, ySlice, 0],
            [3.92, ySlice, 1.62],
            [0.08, ySlice, 1.62],
          ];
          const plane2 = plane3.map((v) => cam.project(v)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
          if (plane2.length === 4) {
            g.poly(plane2, {fill: P.gold, fillAlpha: 0.13, line: P.gold, st: 1.8, a: sliceA, main: true});
          }

          // Exact 3D conditional density curve sliced cleanly out of the joint surface
          const curve3: Vec3[] = [];
          const under2: Point[] = [];
          const pBase0 = cam.project([0.1, ySlice, 0]);
          if (pBase0.visible) under2.push([pBase0.x, pBase0.y]);
          for (let k = 0; k <= 44; k++) {
            const xk = mix(0.1, 3.9, k / 44);
            // Boost slice amplitude gently so conditional density profile pops crisply
            const zk = Math.min(1.56, s02CondPdf(xk, ySlice) * 2.15 * surfRaise);
            curve3.push([xk, ySlice, zk]);
            const pk = cam.project([xk, ySlice, zk]);
            if (pk.visible) under2.push([pk.x, pk.y]);
          }
          const pBase1 = cam.project([3.9, ySlice, 0]);
          if (pBase1.visible) under2.push([pBase1.x, pBase1.y]);

          if (under2.length >= 4) {
            g.poly(under2, {fill: P.cyan, fill2: P.green, fillAlpha: 0.34, a: sliceA, st: 0, main: true});
          }
          drawCurve3D(g, cam, curve3, P.cyan, {st: 4.0, a: sliceA, glow: 12, main: true});

          // Golden y-axis tick marker for y = ySlice
          const pYTick = cam.project([0, ySlice, 0]);
          if (pYTick.visible) {
            drawGlowDot(g, pYTick.x, pYTick.y, 6.0, P.gold, {a: sliceA, glow: 12});
            g.tex(`\\textcolor{${P.gold}}{y}`, pYTick.x - 32, pYTick.y + 4, 24, 'formula', {a: sliceA, glow: 8});
          }
        }

        // Emerald fulcrum balancing the sliced curve right at its EXACT center of mass mu(ySlice)!
        if (tFulcrum > 0.008) {
          const aFul = aC * ease(tFulcrum);
          const zPeak = Math.min(1.56, s02CondPdf(muCont, ySlice) * 2.15 * surfRaise);
          drawCurve3D(
            g,
            cam,
            [
              [muCont, ySlice, 0],
              [muCont, ySlice, zPeak],
            ],
            P.green,
            {st: 2.4, a: aFul * 0.85, dashed: true, glow: 8},
          );
          // Projection line from (mu, ySlice, 0) to x-axis (mu, 0, 0)
          drawCurve3D(
            g,
            cam,
            [
              [muCont, ySlice, 0.015],
              [muCont, 0, 0.015],
            ],
            P.green,
            {st: 2.0, a: aFul * 0.65, dashed: true},
          );
          const pFul = cam.project([muCont, ySlice, 0]);
          if (pFul.visible) {
            drawFulcrum(g, pFul.x, pFul.y + 2, {w: 34, h: 28, color: P.green, a: aFul, glow: 12});
          }
          const pXDrop = cam.project([muCont, 0, 0]);
          if (pXDrop.visible) {
            drawGlowDot(g, pXDrop.x, pXDrop.y, 6.2, P.green, {a: aFul, glow: 12});
            if (tConcrete > 0.008) {
              drawRing(g, pXDrop.x, pXDrop.y, 13, P.green, {st: 2.2, a: aFul * ease(tConcrete), glow: 8});
            }
          }
        }
      }
    }

    // ---- RIGHT MATHEMATICAL LEDGER (cx = 1465, pure floating g.tex, ZERO boxes!) ----
    const rx = 1465;

    // Row 1 (y = 188): Target symbol E[X | Y = y]
    if (tTargetEq > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = y}]`,
        rx,
        188,
        42,
        'formula',
        {color: P.white, a: clamp(tTargetEq * 1.4), write: tTargetEq, glow: 10},
      );
    }

    // Row 2 (y = 292): Ordinary expectation -> Conditional PMF -> Conditional PDF (100% consistent!)
    if (tOrdExp > 0.008 && ordOut > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X}] = \\sum_{x} x\\,p_X(x)`,
        rx,
        292,
        29,
        'formula',
        {color: P.gloss, a: clamp(tOrdExp * 1.4) * ordOut, write: tOrdExp, glow: 6},
      );
    }
    if (condIn > 0.008 && sumOut > 0.008) {
      g.tex(
        `p_X(x) \\;\\longrightarrow\\; \\textcolor{${P.gold}}{p_{X|Y}(x \\mid y)}`,
        rx,
        292,
        30,
        'formula',
        {color: P.white, a: condIn * sumOut, glow: 8},
      );
    }
    if (condIn > 0.008 && intIn > 0.008) {
      g.tex(
        `f_X(x) \\;\\longrightarrow\\; \\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}`,
        rx,
        292,
        30,
        'formula',
        {color: P.white, a: condIn * intIn, glow: 8},
      );
    }

    // Row 3 (y = 434): Discrete Sum -> phaseSwap -> Continuous Integral!
    if (tDiscSum > 0.008 && sumOut > 0.008) {
      safeText(g, 'Discrete Conditional Universe', rx, 376, 21, 'gloss', {
        color: P.cyan,
        a: ease(tDiscSum) * sumOut * 0.9,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = y}] = \\sum_{x} x\\,\\textcolor{${P.gold}}{p_{X|Y}(x \\mid y)}`,
        rx,
        440,
        31,
        'formula',
        {color: P.white, a: clamp(tDiscSum * 1.4) * sumOut, write: tDiscSum, glow: 10},
      );
    }
    if (intIn > 0.008) {
      safeText(g, 'Continuous Conditional Universe', rx, 376, 21, 'gloss', {
        color: P.cyan,
        a: intIn * 0.9,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = y}] = \\int_{-\\infty}^{\\infty} x\\,\\textcolor{${P.gold}}{f_{X|Y}(x \\mid y)}\\,dx`,
        rx,
        440,
        28,
        'formula',
        {color: P.white, a: intIn, glow: 10},
      );
    }

    // Row 4 (y = 588): Center of Mass Fulcrum anchor
    if (tFulcrum > 0.008) {
      const aF = ease(tFulcrum);
      g.line([1145, 526, 1785, 526], P.axis, 1.4, aF * 0.55);
      drawFulcrum(g, 1215, 574, {w: 26, h: 20, color: P.green, a: aF, glow: 8});
      safeText(g, 'Center of Mass of the Slice', 1485, 586, 26, 'anchor', {
        color: P.green,
        a: aF,
        weight: 700,
      });
    }

    // Row 5 (y = 710..816): Live Concrete Number Readout tracking ySlice smoothly!
    if (tConcrete > 0.008) {
      const aC = ease(tConcrete);
      const yStr = ySlice.toFixed(2);
      const muStr = muCont.toFixed(2);
      g.tex(
        `\\textcolor{${P.gold}}{y = ${yStr}} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y = y] = ${muStr}}`,
        rx,
        706,
        30,
        'formula',
        {color: P.white, a: aC, glow: 10},
      );
      g.line([1180, 756, 1750, 756], P.green, 2.0, aC * 0.65, false, false, false, 6);
      safeText(g, 'Fixed Slice  →  One Concrete Number', rx, 804, 25, 'anchor', {
        color: P.gold,
        a: aC,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s03: The Broken Stick: Equality Between Two Numbers
  // frames=3461, speechFrames=3422, holdFrames=0, maxAnimFinish<=3407
  // --------------------------------------------------------------------------
  s03_broken_stick_setup: (g, b) => {
    const intro = b.intro(0.5);
    const tStick = onAt(b, 353, 92); // "Take a straight wooden stick of total length l stretching from zero to l"
    const tBraceL = onAt(b, 460, 64); // "length l"
    const tFirstBreak = onAt(b, 666, 86); // "First break the stick at a point capital Y chosen uniformly"
    const tDiscard = onAt(b, 947, 84); // "leaving a surviving segment from zero to capital Y"
    const tSecondUnif = onAt(b, 1196, 84); // "Second break that remaining piece once more at a point capital X"
    const tProbeX = onAt(b, 1343, 150); // gentle probe of X across [0, Y]
    const tAnnounceY = onAt(b, 1740, 72); // "exact numerical value little y"
    const tCondDens = onAt(b, 1963, 72); // "Inside that conditional universe X is uniform on [0, y]"
    const tMidpoint = onAt(b, 2329, 78); // "exact midpoint E[X | Y = y] = y / 2"
    const tSymEq = onAt(b, 2446, 72); // "E[X | Y = y] = y / 2"
    const tConcreteY = onAt(b, 2852, 72); // "if Y equals three point five"
    const tConcreteVal = onAt(b, 2970, 72); // "conditional mean is one point seven five"
    const tNumCallout = onAt(b, 3227, 78); // "both sides are plain real numbers forming an equality between numbers" (finishes 3305 <= 3407!)

    const [capYOut, lowYIn] = phaseSwap(tAnnounceY);
    const [lowYOut, num35In] = phaseSwap(tConcreteY);

    // Exact 1:1 linear scale: l = 5.0 mapped onto [210, 1710] (300 px/unit exact!)
    const xLeft = 210;
    const xRight = 1710;
    const pxPerUnit = 300;
    const stickX = (val: number) => xLeft + val * pxPerUnit;
    const yStick = 362;

    const xY = stickX(3.5); // 1260 exact!
    const xMid = stickX(1.75); // 735 exact midpoint of [210, 1260]!

    // Top Minimalist Header
    safeText(g, 'The Broken Stick: Number to Number', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- EXACT 1:1 BROKEN STICK STAGE ----
    if (tStick > 0.008) {
      const uSt = ease(tStick);
      const curRight = mix(xLeft + 10, xRight, uSt);
      const uDisc = ease(tDiscard);
      const splitGap = 24 * uDisc;
      const aDiscard = mix(1.0, 0.22, uDisc);
      const seamSlant = 5 * uDisc;

      // Always keep continuous 2-segment topology once stick passes xY so fracture has ZERO hard-cut pop!
      const leftEnd = Math.min(curRight, xY - 1.5 * uDisc);
      drawStickSegment(g, xLeft, leftEnd, yStick, 15, {
        fill: P.gold,
        fill2: P.orange,
        line: P.gold,
        fillAlpha: mix(0.30, 0.34, uDisc),
        a: uSt,
        glow: 10,
        cutRight: true,
        cutSlant: seamSlant,
        rightCapAlpha: curRight > xY + 4 ? uDisc : 1,
      });

      if (curRight > xY + 4) {
        const rightEnd = curRight + splitGap;
        const [goldTail, coralTail] = crossfade(tDiscard);
        if (goldTail > 0.01) {
          drawStickSegment(g, xY + splitGap, rightEnd, yStick, 15, {
            fill: P.gold,
            fill2: P.orange,
            line: P.gold,
            fillAlpha: 0.30,
            a: uSt * goldTail,
            glow: 10 * goldTail,
            cutLeft: true,
            cutSlant: seamSlant,
            leftCapAlpha: uDisc,
          });
        }
        if (coralTail > 0.01) {
          drawStickSegment(g, xY + splitGap, rightEnd, yStick, 15, {
            fill: P.coral,
            fill2: P.axis,
            line: P.coral,
            fillAlpha: 0.14,
            a: uSt * aDiscard * coralTail,
            glow: 0,
            cutLeft: true,
            cutSlant: seamSlant,
            leftCapAlpha: uDisc,
          });
        }
      }

      // Exact coordinate baseline ticks at 0 and l
      g.line([xLeft, yStick + 24, xLeft, yStick + 38], P.gloss, 2.2, uSt * 0.9);
      safeText(g, '0', xLeft, yStick + 60, 22, 'number', {color: P.gloss, a: uSt * 0.92, weight: 700});

      if (uSt > 0.8) {
        const aEnd = ease((uSt - 0.8) / 0.2);
        const endX = xRight + splitGap;
        g.line([endX, yStick + 24, endX, yStick + 38], P.gloss, 2.2, aEnd * aDiscard);
        g.tex(`\\textcolor{${P.gloss}}{l}`, endX, yStick + 60, 25, 'formula', {a: aEnd * aDiscard});
      }

      // Total length l brace above stick (dims softly when conditional density rises over [0, y])
      if (tBraceL > 0.008) {
        const aBL = ease(tBraceL) * mix(1.0, 0.28, ease(tSecondUnif));
        drawBrace(g, xLeft, xRight, yStick - 134, {
          dir: 'up',
          depth: 16,
          color: P.gold,
          st: 2.0,
          a: aBL,
          glow: 6,
        });
        g.tex(`\\text{length } \\textcolor{${P.gold}}{l}`, (xLeft + xRight) * 0.5, yStick - 178, 25, 'formula', {
          color: P.white,
          a: aBL,
        });
      }
    }

    // First Break Blade at Y = 3.5 (x = 1260)
    if (tFirstBreak > 0.008) {
      const uB1 = ease(tFirstBreak);
      const bladeTop = mix(yStick - 115, yStick - 38, uB1);
      drawBlade(g, xY, bladeTop, yStick + 26, P.gold, {a: uB1, glow: 12});

      // Break label cleanly swaps: Y -> Y = y -> Y = 3.5 (cleanly ABOVE uniform density plateau!)
      const lblY = yStick - 124;
      if (capYOut > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{Y}`, xY, lblY, 32, 'formula', {a: uB1 * capYOut, glow: 10});
      }
      if (lowYIn > 0.008 && lowYOut > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{Y = y}`, xY, lblY, 30, 'formula', {a: lowYIn * lowYOut, glow: 10});
      }
      if (num35In > 0.008) {
        g.tex(`\\textcolor{${P.gold}}{Y = 3.5}`, xY, lblY, 30, 'formula', {a: num35In, glow: 12});
      }
    }

    // Second Break: Conditional Uniform Density Plateau over [0, y] + Cyan Probe Blade
    if (tSecondUnif > 0.008) {
      const aU = ease(tSecondUnif);
      const hDens = 76 * aU;
      const plateauPts: Point[] = [
        [xLeft, yStick - 18],
        [xLeft, yStick - 18 - hDens],
        [xY, yStick - 18 - hDens],
        [xY, yStick - 18],
      ];
      g.poly(plateauPts, {fill: P.cyan, fillAlpha: 0.20, a: aU, st: 0, main: true});
      g.path(
        [
          [xLeft, yStick - 18],
          [xLeft, yStick - 18 - hDens],
          [xY, yStick - 18 - hDens],
          [xY, yStick - 18],
        ],
        P.cyan,
        2.8,
        aU * 0.92,
        true,
        false,
        8,
      );

      // Conditional Uniform density label inside/above plateau
      if (tCondDens > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{X} \\mid (\\textcolor{${P.gold}}{Y = y}) \\sim \\mathrm{Unif}[0, \\textcolor{${P.gold}}{y}]`,
          xMid,
          yStick - 124,
          26,
          'formula',
          {color: P.white, a: ease(tCondDens), glow: 8},
        );
      }

      // Second cyan blade exploring [0, Y] then settling smoothly onto the exact midpoint xMid!
      const uPr = ease(tProbeX);
      const uToMid = ease(tMidpoint);
      const xExplore = mix(stickX(0.95), stickX(2.45), Math.sin(uPr * Math.PI * 0.85));
      const xCurBlade = mix(xExplore, xMid, uToMid);
      drawBlade(g, xCurBlade, yStick - 54, yStick + 18, P.cyan, {a: aU * mix(0.95, 0.48, uToMid), glow: 10});

      const aXTag = aU * offAt(b, 2290, 44);
      if (aXTag > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{X}`, xCurBlade, yStick - 76, 26, 'formula', {a: aXTag, glow: 8});
      }
    }

    // Exact Midpoint Emerald Fulcrum & Equal-Half Symmetry Braces at xMid = 735!
    if (tMidpoint > 0.008) {
      const aM = ease(tMidpoint);
      drawFulcrum(g, xMid, yStick + 17, {w: 36, h: 30, color: P.green, a: aM, glow: 12});

      // Exact half-span braces [0, y/2] and [y/2, y] (clear of tick '0' and fulcrum apex)
      drawBrace(g, xLeft + 18, xMid - 18, yStick + 50, {dir: 'down', depth: 12, color: P.green, st: 2.0, a: aM * 0.82, glow: 4});
      drawBrace(g, xMid + 18, xY - 6, yStick + 50, {dir: 'down', depth: 12, color: P.green, st: 2.0, a: aM * 0.82, glow: 4});

      // Fulcrum tick label swaps cleanly: y/2 -> 1.75 (clean breathing gap below braces!)
      const [midSymOut, midNumIn] = phaseSwap(tConcreteVal);
      if (midSymOut > 0.008) {
        g.tex(`\\textcolor{${P.green}}{\\frac{y}{2}}`, xMid, yStick + 96, 27, 'formula', {a: aM * midSymOut, glow: 8});
      }
      if (midNumIn > 0.008) {
        g.tex(`\\textcolor{${P.green}}{1.75}`, xMid, yStick + 96, 27, 'formula', {a: midNumIn, glow: 10});
      }
    }

    // ---- LOWER MATHEMATICAL STAGE (y = 515..838 << 885) ----
    if (tSymEq > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = y}] \\;=\\; \\textcolor{${P.green}}{\\frac{y}{2}}`,
        960,
        542,
        44,
        'formula',
        {color: P.white, a: clamp(tSymEq * 1.4), write: tSymEq, glow: 12},
      );
    }

    if (tConcreteY > 0.008) {
      const [lhsOnlyOut, fullNumIn] = phaseSwap(tConcreteVal);
      if (lhsOnlyOut > 0.008) {
        g.tex(
          `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = 3.5}] \\;=\\; \\frac{3.5}{2}`,
          960,
          658,
          38,
          'formula',
          {color: P.white, a: clamp(tConcreteY * 1.4) * lhsOnlyOut, write: tConcreteY, glow: 8},
        );
      }
      if (fullNumIn > 0.008) {
        g.tex(
          `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = 3.5}] \\;=\\; \\textcolor{${P.green}}{1.75}`,
          960,
          658,
          40,
          'formula',
          {color: P.white, a: fullNumIn, glow: 12},
        );
      }
    }

    if (tNumCallout > 0.008) {
      const aN = ease(tNumCallout);
      drawCalloutArc(g, [675, 766], [835, 694], {
        bend: -0.18,
        color: P.gloss,
        st: 2.2,
        a: aN,
        t: tNumCallout,
        glow: 6,
      });
      drawCalloutArc(g, [1245, 766], [1110, 694], {
        bend: 0.18,
        color: P.green,
        st: 2.2,
        a: aN,
        t: tNumCallout,
        glow: 6,
      });
      safeText(g, 'Real Number', 650, 788, 24, 'anchor', {color: P.gloss, a: aN, weight: 700});
      safeText(g, 'Real Number', 1270, 788, 24, 'anchor', {color: P.green, a: aN, weight: 700});
      safeText(g, 'Equality Between Two Numbers', 960, 834, 26, 'anchor', {
        color: P.gold,
        a: aN,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s04: Unfreezing Y: Lifting Numbers Into Random Variables
  // frames=3895, speechFrames=3856, holdFrames=0, maxAnimFinish<=3841
  // --------------------------------------------------------------------------
  s04_numbers_to_random_variables: (g, b) => {
    const intro = b.intro(0.5);
    const tRewind = onAt(b, 43, 140); // "rewind the clock to the moment before we ever touch the stick"
    const tWaveY = onAt(b, 395, 86); // "nobody knows where that first break capital Y will land"
    const tAskNow = onAt(b, 745, 72); // "ask you right now for conditional expectation of X given Y"
    const tDepends = onAt(b, 1115, 68); // "depends on whatever capital Y turns out to be"
    const tCase4 = onAt(b, 1357, 92); // "If capital Y turns out to be four ... becomes two"
    const tCase4Ans = onAt(b, 1523, 56); // "becomes two"
    const tCase1 = onAt(b, 1649, 96); // "If capital Y turns out to be one ... shrinks to one half"
    const tCase1Ans = onAt(b, 1824, 58); // "shrinks to one half"
    const tFluct = onAt(b, 2030, 260); // "unknown beforehand and fluctuates with capital Y, it is random itself"
    const tClearCases = offAt(b, 2320, 56); // clear realization rows smoothly before grand typographic elevation
    const tUnfreeze = onAt(b, 2406, 76); // "Watch lowercase y unfreeze"
    const tElevate = onAt(b, 2544, 88); // "and elevate cleanly into uppercase capital Y"
    const tRvEq = onAt(b, 3193, 84); // "We write E of X given capital Y equals capital Y over two"
    const tShadow = onAt(b, 3510, 300); // "No matter where Y lands E[X|Y] shadows it at exact half distance" (finishes 3810 <= 3841!)

    const [askOut, ruleIn] = phaseSwap(tUnfreeze);

    // Exact 1:1 linear stick scale: l = 5.0 over [210, 1710] (300 px/unit exact!)
    const xLeft = 210;
    const xRight = 1710;
    const stickX = (v: number) => xLeft + v * 300;
    const yStick = 316;

    // Continuous smooth piecewise trajectory for capital Y(t) (ZERO snaps, exact values at spoken words!)
    let yVal = 3.5;
    yVal = mix(yVal, 2.75, ease(tWaveY));
    yVal = mix(yVal, 4.0, ease(tCase4));
    yVal = mix(yVal, 1.0, ease(tCase1));
    // Smooth fluctuation sweep 1.0 -> 4.1 -> 2.8
    const fl = ease(tFluct);
    yVal = mix(yVal, 2.8 + 1.35 * Math.sin(fl * Math.PI), fl);
    // Final shadow showcase 2.8 -> 4.3 -> 3.0
    const sh = ease(tShadow);
    yVal = mix(yVal, 3.0 + 1.30 * Math.sin(sh * Math.PI), sh);

    const xY = stickX(yVal);
    const xMid = stickX(yVal * 0.5); // EXACT 1:1 linear half distance!

    // Top Minimalist Header
    safeText(g, 'From Numbers to Random Variables', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- STICK REWIND & LIVE UNLOCKED TRACKING (continuous 2-segment heal, ZERO seam & ZERO hard-cut pop!) ----
    const fracture = 1 - ease(tRewind);
    const splitGap = 24 * fracture;
    const seamSlant = 5 * fracture;
    const xSeam = stickX(3.5);
    drawStickSegment(g, xLeft, xSeam - 1.5 * fracture, yStick, 15, {
      fill: P.gold,
      fill2: P.orange,
      line: P.gold,
      fillAlpha: mix(0.30, 0.34, fracture),
      a: intro,
      glow: 10,
      cutRight: true,
      cutSlant: seamSlant,
      rightCapAlpha: fracture,
    });
    drawStickSegment(g, xSeam + splitGap, xRight + splitGap, yStick, 15, {
      fill: P.gold,
      fill2: P.orange,
      line: P.gold,
      fillAlpha: mix(0.30, 0.16, fracture),
      a: intro * mix(1.0, 0.35, fracture),
      glow: mix(10, 2, fracture),
      cutLeft: true,
      cutSlant: seamSlant,
      leftCapAlpha: fracture,
    });

    // Brief golden rewind glyph during SEG 01
    const aRew = windowAt(b, 43, 218, 28, 34);
    if (aRew > 0.01) {
      drawRewindGlyph(g, 960, yStick - 76, 28, aRew);
      safeText(g, 'Before the Experiment', 960, yStick - 122, 23, 'anchor', {
        color: P.gold,
        a: aRew,
        weight: 700,
      });
    }

    // Crisp integer scale ticks 0, 1, 2, 3, 4, l along the stick
    g.line([xLeft, yStick + 22, xLeft, yStick + 34], P.gloss, 2.0, intro * 0.9);
    safeText(g, '0', xLeft, yStick + 54, 21, 'number', {color: P.gloss, a: intro * 0.9, weight: 700});
    for (const k of [1, 2, 3, 4]) {
      const sx = stickX(k);
      g.line([sx, yStick + 22, sx, yStick + 31], P.axis, 1.5, intro * 0.65);
      safeText(g, String(k), sx, yStick + 52, 20, 'number', {color: P.axis, a: intro * 0.72});
    }
    g.line([xRight + splitGap, yStick + 22, xRight + splitGap, yStick + 34], P.gloss, 2.0, intro * 0.9);
    g.tex(`\\textcolor{${P.gloss}}{l}`, xRight + splitGap, yStick + 54, 24, 'formula', {a: intro * 0.9});

    // Shimmering Uniform[0, l] golden uncertainty wave hovering above the stick
    if (tWaveY > 0.008) {
      const aW = ease(tWaveY);
      const wavePts: Point[] = [];
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        const wx = mix(xLeft, xRight, u);
        const ripple = 6 * Math.sin(u * Math.PI * 6 + yVal * 2.4) * Math.sin(u * Math.PI);
        wavePts.push([wx, yStick - 64 + ripple]);
      }
      g.poly([[xLeft, yStick - 18], ...wavePts, [xRight, yStick - 18]], {
        fill: P.gold,
        fillAlpha: 0.12 * aW,
        a: aW,
        st: 0,
        main: false,
      });
      g.path(wavePts, P.gold, 2.2, aW * 0.68, false, false, 6);

      // Live gliding golden marker capital Y (clean 18px air gap above blade tip!)
      drawBlade(g, xY, yStick - 76, yStick + 20, P.gold, {a: aW, glow: 14});
      drawRing(g, xY, yStick, 15, P.gold, {st: 2.2, a: aW * 0.8, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{Y = ${yVal.toFixed(1)}}`, Math.max(290, Math.min(1620, xY)), yStick - 124, 27, 'formula', {
        a: aW,
        glow: 10,
      });

      // Live emerald midpoint fulcrum instantaneously shadowing Y at exact half distance Y/2!
      const aMid = ease(onAt(b, 768, 72));
      if (aMid > 0.008) {
        // Taut glowing emerald half-distance tether from 0 -> Y/2 -> Y
        g.line([xLeft, yStick, xMid, yStick], P.green, 4.2, aMid * 0.85, false, false, false, 8);
        drawFulcrum(g, xMid, yStick + 17, {w: 32, h: 26, color: P.green, a: aMid, glow: 12});

        // Clean exact-bisection indicator braces above/below when showcasing shadow
        if (tShadow > 0.008) {
          const aSh = ease(tShadow);
          drawBrace(g, xLeft, xMid - 10, yStick - 24, {dir: 'up', depth: 11, color: P.green, st: 2.0, a: aSh * 0.85, glow: 6});
          drawBrace(g, xMid + 10, xY, yStick - 24, {dir: 'up', depth: 11, color: P.green, st: 2.0, a: aSh * 0.85, glow: 6});
        }

        g.tex(
          `\\textcolor{${P.green}}{\\tfrac{Y}{2} = ${(yVal * 0.5).toFixed(2)}}`,
          Math.max(300, Math.min(1610, xMid)),
          yStick + 90,
          25,
          'formula',
          {a: aMid, glow: 8},
        );
      }
    }

    // ---- LOWER MATHEMATICAL STAGE (y = 475..840) ----
    // Phase 1 (f = 745..2406): "I do not know yet — depends on Y" + concrete Y=4, Y=1 realizations
    if (tAskNow > 0.008 && askOut > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}] \\;=\\; \\textcolor{${P.gold}}{?}`,
        960,
        526,
        44,
        'formula',
        {color: P.white, a: clamp(tAskNow * 1.4) * askOut, write: tAskNow, glow: 12},
      );
      if (tDepends > 0.008) {
        safeText(g, 'Unknown Beforehand  ·  Random Outcome', 960, 590, 24, 'anchor', {
          color: P.gloss,
          a: ease(tDepends) * askOut,
          weight: 700,
        });
      }
    }

    // Concrete realizations (f = 1357..2376, cleared cleanly via tClearCases!)
    if (tCase4 > 0.008 && tClearCases > 0.008) {
      const aC4 = ease(tCase4Ans) * tClearCases;
      if (aC4 > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{Y = 4} \\;\\Longrightarrow\\; \\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = 4}] = \\textcolor{${P.green}}{2}`,
          960,
          676,
          34,
          'formula',
          {color: P.white, a: aC4, glow: 8},
        );
      }
    }
    if (tCase1 > 0.008 && tClearCases > 0.008) {
      const aC1 = ease(tCase1Ans) * tClearCases;
      if (aC1 > 0.008) {
        g.tex(
          `\\textcolor{${P.gold}}{Y = 1} \\;\\Longrightarrow\\; \\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = 1}] = \\textcolor{${P.green}}{\\tfrac{1}{2}}`,
          960,
          762,
          34,
          'formula',
          {color: P.white, a: aC1, glow: 8},
        );
      }
    }

    // Phase 2 (f = 2440..3841): GRAND TYPOGRAPHIC ELEVATION (y -> Y, numbers -> random variables!)
    if (ruleIn > 0.008) {
      // Top row (y = 526): Numerical Equality
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = y}] \\;=\\; \\textcolor{${P.green}}{\\frac{y}{2}}`,
        960,
        526,
        40,
        'formula',
        {color: P.white, a: ruleIn * mix(1.0, 0.62, ease(tRvEq)), glow: 8},
      );
      drawCalloutArc(g, [560, 526], [705, 526], {
        bend: 0,
        color: P.gloss,
        st: 2.0,
        a: ruleIn * 0.85,
        t: ruleIn,
        glow: 4,
      });
      safeText(g, 'Numbers', 450, 526, 25, 'anchor', {color: P.gloss, a: ruleIn * 0.9, weight: 700});
    }

    if (tElevate > 0.008) {
      const aEl = ease(tElevate);
      // Glowing vertical elevation arrow from numerical rule down to random variable identity
      const arrowY1 = mix(576, 672, aEl);
      g.line([960, 576, 960, arrowY1], P.gold, 3.6, aEl, true, true, false, 12);
      g.tex(`\\textcolor{${P.gloss}}{y} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{Y}`, 1096, 624, 29, 'formula', {
        color: P.white,
        a: aEl,
        glow: 10,
      });
    }

    if (tRvEq > 0.008) {
      const aRv = ease(tRvEq);
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]} \\;=\\; \\textcolor{${P.green}}{\\frac{\\textcolor{${P.gold}}{Y}}{2}}`,
        960,
        742,
        50,
        'formula',
        {color: P.white, a: clamp(tRvEq * 1.4), write: tRvEq, glow: 14},
      );
      g.line([715, 814, 1205, 814], P.gold, 2.2, aRv * 0.72, false, false, false, 8);

      drawCalloutArc(g, [1375, 742], [1200, 742], {
        bend: 0,
        color: P.gold,
        st: 2.4,
        a: aRv,
        t: tRvEq,
        glow: 8,
      });
      safeText(g, 'Random Variables', 1538, 742, 26, 'anchor', {color: P.gold, a: aRv, weight: 700});
    }
  },

  // --------------------------------------------------------------------------
  // s05: Formal Definition of E[X | Y] as a Function g(Y)
  // frames=4057, speechFrames=4018, holdFrames=0, maxAnimFinish<=4003
  // --------------------------------------------------------------------------
  s05_formal_rv_definition: (g, b) => {
    const intro = b.intro(0.5);
    const tNameRv = onAt(b, 348, 72); // "When we write E[X|Y] without fixing a number we are naming a random variable"
    const tTakesVal = onAt(b, 1098, 78); // "takes the numerical value E[X | Y = y] whenever Y realizes little y"
    const tLensIn = onAt(b, 1703, 88); // "deterministic function g of the random variable capital Y"
    const tDefSwap = onAt(b, 1816, 76); // reveal E[X | Y] = g(Y) right on "deterministic function g"
    const tStickLin = onAt(b, 2221, 72); // "For our broken stick g(y) = y / 2"
    const tIntricate = onAt(b, 2539, 108); // "In richer models g(y) may be far more intricate"
    const tBeforeMode = onAt(b, 2830, 80); // "Before observing Y ... uncertain distribution driven entirely by Y"
    const tCollapse = onAt(b, 3224, 112); // "Once Y is revealed as little y it collapses cleanly into one realized number g(y)"
    const tPayoff = onAt(b, 3824, 72); // "indispensable and its payoff arrives right now" (finishes 3896 <= 4003!)

    const [def1Out, def2In] = phaseSwap(tDefSwap);
    const [linOut, richIn] = phaseSwap(tIntricate);
    const [mode1Out, mode2In] = phaseSwap(tCollapse);

    const intr = ease(tIntricate);
    const coll = ease(tCollapse);

    // Top Minimalist Header
    safeText(g, 'Formal Definition of Conditional Expectation', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- UPPER FORMAL DEFINITION STAGE (y = 140..236) ----
    if (tNameRv > 0.008 && def1Out > 0.008) {
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}`,
        960,
        154,
        44,
        'formula',
        {a: clamp(tNameRv * 1.4) * def1Out, write: tNameRv, glow: 12},
      );
      if (tTakesVal > 0.008) {
        g.tex(
          `\\text{takes value }\\; \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y = y]} \\;\\text{ whenever }\\; \\textcolor{${P.gold}}{Y = y}`,
          960,
          224,
          28,
          'formula',
          {color: P.white, a: clamp(tTakesVal * 1.4) * def1Out, write: tTakesVal, glow: 8},
        );
      }
    }
    if (def2In > 0.008) {
      const payoffGlow = mix(12, 20, ease(tPayoff));
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]} \\;=\\; \\textcolor{${P.purple}}{g}(\\textcolor{${P.gold}}{Y}) \\qquad\\text{where}\\qquad \\textcolor{${P.purple}}{g(y)} = \\mathbb{E}[X \\mid Y = y]`,
        960,
        166,
        32,
        'formula',
        {color: P.white, a: def2In, glow: payoffGlow},
      );
      g.line([360, 214, 1560, 214], P.purple, 1.8, def2In * mix(0.45, 0.85, ease(tPayoff)), false, false, false, 6);
    }

    // ---- HERO CENTER STAGE: LIVING OPTICAL LENS MACHINE (ZERO BOXES!) ----
    const xIn = 340;
    const xLens = 960;
    const xOut = 1580;
    const yTop = 328;
    const yBot = 678;
    const yMid = (yTop + yBot) * 0.5;

    // Input Y axis & probability wave (enters early with tNameRv / intensifies with tLensIn)
    const aAxes = ease(onAt(b, 920, 76));
    if (aAxes > 0.008) {
      // Left axis: outcomes of capital Y
      g.line([xIn, yBot + 10, xIn, yTop - 16], P.gold, 2.8, aAxes * 0.92, true, true, false, 6);
      g.tex(`\\textcolor{${P.gold}}{Y}`, xIn, yTop - 42, 30, 'formula', {a: aAxes, glow: 8});

      // Shimmering input probability wave f_Y(y) billowing left of xIn (dims cleanly on collapse!)
      const waveA = aAxes * mix(0.92, 0.16, coll);
      drawVerticalWave(
        g,
        xIn,
        yTop + 12,
        yBot - 12,
        'left',
        150,
        (u) => 0.82 * Math.exp(-((u - 0.52) ** 2) / 0.065) + 0.32 * Math.exp(-((u - 0.24) ** 2) / 0.028),
        P.gold,
        {a: waveA, fillAlpha: 0.24, glow: 8},
      );

      // Right axis: outcomes of E[X | Y] = g(Y)
      g.line([xOut, yBot + 10, xOut, yTop - 16], P.green, 2.8, aAxes * 0.92, true, true, false, 6);
      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}`, xOut, yTop - 42, 28, 'formula', {a: aAxes, glow: 8});

      // Induced output probability wave billowing right of xOut (reacts live to lens morph!)
      if (tLensIn > 0.008) {
        const outWaveA = ease(tLensIn) * mix(0.92, 0.16, coll);
        drawVerticalWave(
          g,
          xOut,
          yTop + 12,
          yBot - 12,
          'right',
          150,
          (u) => {
            const p1 = 0.78 * Math.exp(-((u - mix(0.51, 0.62, intr)) ** 2) / 0.055);
            const p2 = 0.38 * Math.exp(-((u - mix(0.30, 0.26, intr)) ** 2) / 0.032);
            return p1 + p2;
          },
          P.green,
          {a: outWaveA, fillAlpha: 0.24, glow: 8},
        );
      }
    }

    // Center Optical Lens g(·) (two graceful convex Bezier arcs + translucent violet glass, ZERO rectangles!)
    if (tLensIn > 0.008) {
      const aL = ease(tLensIn);
      const lensH = 166;
      const lensW = 78;
      // Biconvex lens polygon fill
      const lensPoly: Point[] = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        const th = mix(-Math.PI * 0.5, Math.PI * 0.5, u);
        lensPoly.push([xLens + Math.cos(th) * lensW, yMid + Math.sin(th) * lensH]);
      }
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        const th = mix(Math.PI * 0.5, -Math.PI * 0.5, u);
        lensPoly.push([xLens - Math.cos(th) * lensW, yMid + Math.sin(th) * lensH]);
      }
      g.poly(lensPoly, {fill: P.purple, fill2: P.cyan, fillAlpha: 0.15, line: P.purple, st: 2.8, a: aL, glow: 12, main: true});

      // Internal live graph curve of y -> g(y) inside the optical lens!
      const innerPts: Point[] = [];
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const ix = mix(xLens - 46, xLens + 46, u);
        const iy = mix(yMid + 82, yMid - 82, s05LensMap(u, intr));
        innerPts.push([ix, iy]);
      }
      g.path(innerPts, P.white, 3.0, aL * 0.92, true, false, 10);

      // Lens emblem g above the optical glass
      g.tex(`\\textcolor{${P.purple}}{g}`, xLens, yMid - lensH - 36, 36, 'formula', {a: aL, glow: 12});

      // 7 luminous golden-to-emerald refracted streamlines through the lens!
      const uSamples = [0.14, 0.27, 0.40, 0.54, 0.67, 0.79, 0.90];
      const activeIdx = 4; // u = 0.67 stays blazing bright when Y collapses to realized y!
      uSamples.forEach((u, idx) => {
        const isHero = idx === activeIdx;
        const rayA = aL * (isHero ? 1.0 : mix(0.76, 0.12, coll));
        const y0 = mix(yBot - 16, yTop + 16, u);
        const uMapped = s05LensMap(u, intr);
        const y1 = mix(yBot - 16, yTop + 16, uMapped);
        const yLensIn = mix(y0, yMid, 0.22);
        const yLensOut = mix(y1, yMid, 0.22);
        const stRay = isHero ? mix(2.4, 4.2, coll) : 1.9;
        const glowRay = isHero ? mix(6, 14, coll) : 4;

        // Incoming golden streamline: xIn -> left surface of lens
        g.bezier(
          [xIn, y0],
          [mix(xIn, xLens - lensW, 0.45), y0],
          [mix(xIn, xLens - lensW, 0.65), yLensIn],
          [xLens - lensW * 0.85, yLensIn],
          P.gold,
          {st: stRay, a: rayA, t: tLensIn, glow: glowRay},
        );
        // Internal refraction chord across lens
        g.line(
          [xLens - lensW * 0.85, yLensIn, xLens + lensW * 0.85, yLensOut],
          P.purple,
          stRay * 0.9,
          rayA * 0.9,
          false,
          false,
          false,
          glowRay * 0.6,
        );
        // Outgoing emerald streamline: right surface of lens -> xOut
        g.bezier(
          [xLens + lensW * 0.85, yLensOut],
          [mix(xLens + lensW, xOut, 0.35), yLensOut],
          [mix(xLens + lensW, xOut, 0.65), y1],
          [xOut, y1],
          P.green,
          {st: stRay, a: rayA, t: tLensIn, arrow: isHero && coll > 0.2, glow: glowRay},
        );

        // Endpoint glowing dots
        drawGlowDot(g, xIn, y0, isHero ? mix(5.0, 8.5, coll) : 4.2, P.gold, {a: rayA, glow: isHero ? 14 : 5});
        drawGlowDot(g, xOut, y1, isHero ? mix(5.0, 8.5, coll) : 4.2, P.green, {a: rayA, glow: isHero ? 14 : 5});

        // Collapsed realization tags on the pinned ray (f = 3224..4003)
        if (isHero && coll > 0.02) {
          drawRing(g, xIn, y0, 15, P.gold, {st: 2.4, a: coll, glow: 10});
          drawRing(g, xOut, y1, 15, P.green, {st: 2.4, a: coll, glow: 10});
          g.tex(`\\textcolor{${P.gold}}{Y = y}`, xIn - 96, y0, 27, 'formula', {a: coll, glow: 10});
          g.tex(`\\textcolor{${P.green}}{g(y)}`, xOut + 90, y1, 28, 'formula', {a: coll, glow: 10});
        }
      });
    }

    // Lens formula anchor directly underneath lens (y = 736): g(y) = y/2 -> phaseSwap -> general g(y)
    if (tStickLin > 0.008 && linOut > 0.008) {
      g.tex(
        `\\text{Broken Stick:}\\quad \\textcolor{${P.purple}}{g(y)} = \\frac{y}{2}`,
        xLens,
        734,
        29,
        'formula',
        {color: P.white, a: clamp(tStickLin * 1.4) * linOut, write: tStickLin, glow: 8},
      );
    }
    if (richIn > 0.008) {
      g.tex(
        `\\text{General Model:}\\quad \\textcolor{${P.purple}}{g(y)} = \\mathbb{E}[X \\mid Y = y]`,
        xLens,
        734,
        29,
        'formula',
        {color: P.white, a: richIn, glow: 8},
      );
    }

    // ---- BOTTOM TWO MODES OF REALITY BAR (y = 788..834 << 885) ----
    if (tBeforeMode > 0.008) {
      const aM = ease(tBeforeMode);
      g.line([500, 784, 1420, 784], P.axis, 1.5, aM * 0.55);
      if (mode1Out > 0.008) {
        safeText(g, 'Before Observation  ·  Uncertain Distribution', 960, 824, 25, 'anchor', {
          color: P.gold,
          a: aM * mode1Out,
          weight: 700,
        });
      }
      if (mode2In > 0.008) {
        safeText(g, 'After Observation  ·  Single Realized Number', 960, 824, 25, 'anchor', {
          color: P.green,
          a: mode2In,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s06: Deriving the Law of Iterated Expectations
  // frames=4662, speechFrames=4623, holdFrames=0, maxAnimFinish<=4608
  // --------------------------------------------------------------------------
  s06_iterated_expectation_proof: (g, b) => {
    const intro = b.intro(0.5);
    const tWorlds = onAt(b, 373, 84); // "Because E[X|Y] is a genuine random variable..."
    const tNested = onAt(b, 1061, 72); // "E of E of X given Y"
    const tWriteG = onAt(b, 1412, 72); // "Write the inner random variable cleanly as g of capital Y"
    const tLotusTag = onAt(b, 1902, 64); // "Expected Value Rule directly"
    const tLotusSum = onAt(b, 2125, 80); // "E[g(Y)] sums g(y) times p_Y(y) over all y"
    const tWeightSweep = onAt(b, 2198, 180); // golden weight wave sweeping across conditional worlds
    const tSubNote = onAt(b, 2621, 72); // "substitute g(y) = E[X | Y = y] straight back in"
    const tSubSum = onAt(b, 3071, 80); // "sum over all y of E[X | Y = y] times p_Y(y)"
    const tTotExp = onAt(b, 3648, 76); // "old friend the Total Expectation Theorem"
    const tAvgDrop = onAt(b, 3826, 120); // weighted projection beams dropping to overall fulcrum E[X]!
    const tRecoverEx = onAt(b, 4016, 68); // "recover E of X"
    const tContAnalog = onAt(b, 4136, 84); // "In continuous worlds the matching integral"
    const tHeroLaw = onAt(b, 4404, 88); // "E[E[X | Y]] = E[X]" (finishes 4492 <= 4608!)

    const [nestedOut, gOutIn] = phaseSwap(tWriteG);
    const [discTotOut, contTotIn] = phaseSwap(tContAnalog);

    // Top Minimalist Header
    safeText(g, 'Law of Iterated Expectations', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT GEOMETRIC STAGE: Conditional Worlds Averaging Their Fulcrums ----
    const worlds = [
      {lbl: 'y_1', cy: 230, muX: 300, sig: 56, w: 0.20},
      {lbl: 'y_2', cy: 355, muX: 440, sig: 66, w: 0.35},
      {lbl: 'y_3', cy: 480, muX: 595, sig: 52, w: 0.30},
      {lbl: 'y_4', cy: 605, muX: 720, sig: 58, w: 0.15},
    ] as const;
    // Exact weighted center of mass: 0.2*300 + 0.35*440 + 0.3*595 + 0.15*720 = 60 + 154 + 178.5 + 108 = 500.5!
    const exactMeanX = 500.5;
    const xW0 = 195;
    const xW1 = 835;

    if (tWorlds > 0.008) {
      const aW = ease(tWorlds);
      safeText(g, 'Conditional Universes', 515, 134, 23, 'gloss', {
        color: P.lightCyan,
        a: aW * 0.92,
        weight: 700,
      });

      // Continuous golden density envelope along left margin linking weights smoothly when integral arrives!
      if (tContAnalog > 0.008) {
        const aEnv = ease(tContAnalog);
        drawVerticalWave(
          g,
          xW0 - 16,
          205,
          625,
          'left',
          72,
          (u) => 0.85 * Math.exp(-((u - 0.56) ** 2) / 0.12),
          P.gold,
          {a: aEnv * 0.85, fillAlpha: 0.22, glow: 8},
        );
      }

      const sweep = ease(tWeightSweep);
      worlds.forEach((wd, idx) => {
        const rowA = aW * ease(clamp(tWorlds * 1.5 - idx * 0.18));
        if (rowA <= 0.01) return;

        // Clean horizontal slice baseline
        g.line([xW0, wd.cy, xW1, wd.cy], P.axis, 1.8, rowA * 0.72);

        // Conditional density curve f_{X|Y}(x|y_k) above baseline
        const pts: Point[] = [[xW0, wd.cy]];
        const topPts: Point[] = [];
        for (let i = 0; i <= 54; i++) {
          const px = mix(xW0, xW1, i / 54);
          const h = 64 * Math.exp(-(((px - wd.muX) / wd.sig) ** 2) * 0.5);
          pts.push([px, wd.cy - h]);
          topPts.push([px, wd.cy - h]);
        }
        pts.push([xW1, wd.cy]);
        g.poly(pts, {fill: P.cyan, fillAlpha: 0.20, a: rowA, st: 0, main: false});
        g.path(topPts, P.cyan, 2.6, rowA * 0.9, true, false, 6);

        // Emerald fulcrum balancing this conditional slice at exact muX!
        drawFulcrum(g, wd.muX, wd.cy + 2, {w: 22, h: 18, color: P.green, a: rowA, glow: 8});

        // Left golden weight indicator p_Y(y_k)
        const wPulse = clamp(1 - Math.abs(sweep - (idx + 0.35) / worlds.length) * 3.2);
        const wGlow = mix(4, 14, wPulse * Math.sin(tWeightSweep * Math.PI));
        const barLen = wd.w * 175 * ease(tLotusSum);
        if (barLen > 2) {
          g.line([xW0 - 16 - barLen, wd.cy - 18, xW0 - 16, wd.cy - 18], P.gold, 8.0, rowA * 0.85, false, true, false, wGlow);
        }
        g.tex(`\\textcolor{${P.gold}}{${wd.lbl}}`, xW0 - 44, wd.cy + 6, 22, 'formula', {a: rowA, glow: wGlow * 0.5});

        // Weighted projection beam dropping down onto overall beam at y = 735!
        if (tAvgDrop > 0.008) {
          const dropProg = ease(clamp(tAvgDrop * 1.35 - idx * 0.12));
          if (dropProg > 0.01) {
            const yEnd = mix(wd.cy + 22, 735, dropProg);
            g.line([wd.muX, wd.cy + 22, wd.muX, yEnd], P.green, 1.5 + wd.w * 7.5, dropProg * 0.72, false, false, true, 6);
            if (dropProg > 0.85) {
              drawGlowDot(g, wd.muX, 735, 3.5 + wd.w * 11, P.green, {a: ease((dropProg - 0.85) / 0.15), glow: 10});
            }
          }
        }
      });

      // Overall bottom balance beam & exact overall fulcrum E[X] at x = 500.5!
      if (tAvgDrop > 0.008) {
        const aBeam = ease(tAvgDrop);
        g.line([xW0, 735, xW1, 735], P.gloss, 2.8, aBeam * 0.9, false, true, false, 6);
      }
      if (tRecoverEx > 0.008) {
        const aEx = ease(tRecoverEx);
        drawFulcrum(g, exactMeanX, 738, {w: 38, h: 32, color: P.gold, a: aEx, glow: 14});
        g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, exactMeanX, 810, 32, 'formula', {a: aEx, glow: 12});
      }
    }

    // Subtle vertical separator between geometric stage and algebraic proof ledger
    g.line([905, 130, 905, 835], P.axis, 1.3, intro * 0.34, false, false, true);

    // ---- RIGHT ALGEBRAIC PROOF LADDER (cx = 1395, pure single-call g.tex, ZERO collisions!) ----
    const rx = 1395;

    // Step 1 (y = 178): E[E[X|Y]] -> phaseSwap -> E[E[X|Y]] = E[g(Y)]
    if (tNested > 0.008 && nestedOut > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[\\,\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}\\,\\right]`,
        rx,
        178,
        38,
        'formula',
        {color: P.white, a: clamp(tNested * 1.4) * nestedOut, write: tNested, glow: 10},
      );
    }
    if (gOutIn > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[\\,\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}\\,\\right] \\;=\\; \\mathbb{E}[\\textcolor{${P.purple}}{g}(\\textcolor{${P.gold}}{Y})]`,
        rx,
        178,
        35,
        'formula',
        {color: P.white, a: gOutIn, glow: 10},
      );
    }

    // Step 2 (y = 258..314): Expected Value Rule (LOTUS)
    if (tLotusTag > 0.008) {
      safeText(g, 'Expected Value Rule', rx, 248, 22, 'anchor', {
        color: P.gold,
        a: ease(tLotusTag) * 0.92,
        weight: 700,
      });
    }
    if (tLotusSum > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.purple}}{g}(\\textcolor{${P.gold}}{Y})] \\;=\\; \\sum_{y} \\textcolor{${P.purple}}{g(y)}\\,\\textcolor{${P.gold}}{p_Y(y)}`,
        rx,
        306,
        34,
        'formula',
        {color: P.white, a: clamp(tLotusSum * 1.4), write: tLotusSum, glow: 10},
      );
    }

    // Step 3 (y = 382..454): Substitute g(y) = E[X | Y = y]
    if (tSubNote > 0.008) {
      g.tex(
        `\\text{Substitute }\\; \\textcolor{${P.purple}}{g(y)} = \\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y = y]}`,
        rx,
        382,
        24,
        'formula',
        {color: P.gloss, a: clamp(tSubNote * 1.4), write: tSubNote, glow: 6},
      );
    }
    if (tSubSum > 0.008) {
      g.tex(
        `=\\; \\sum_{y} \\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = y}]}\\,\\textcolor{${P.gold}}{p_Y(y)}`,
        rx,
        454,
        34,
        'formula',
        {color: P.white, a: clamp(tSubSum * 1.4), write: tSubSum, glow: 10},
      );
    }

    // Step 4 (y = 532..600): Total Expectation Theorem -> phaseSwap -> Continuous Integral Analog!
    if (tTotExp > 0.008 && discTotOut > 0.008) {
      const aT = ease(tTotExp) * discTotOut;
      drawBrace(g, 1170, 1630, 496, {dir: 'down', depth: 14, color: P.green, st: 2.2, a: aT, glow: 8});
      safeText(g, 'Total Expectation Theorem', rx, 540, 24, 'anchor', {
        color: P.green,
        a: aT,
        weight: 700,
      });
      if (tRecoverEx > 0.008) {
        g.tex(`=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, rx, 598, 38, 'formula', {
          color: P.white,
          a: clamp(tRecoverEx * 1.4) * discTotOut,
          write: tRecoverEx,
          glow: 12,
        });
      }
    }
    if (contTotIn > 0.008) {
      safeText(g, 'Continuous Analog', rx, 534, 22, 'anchor', {
        color: P.lightCyan,
        a: contTotIn * 0.92,
        weight: 700,
      });
      g.tex(
        `\\int_{-\\infty}^{\\infty} \\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y = y}]}\\,\\textcolor{${P.gold}}{f_Y(y)}\\,dy \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        rx,
        594,
        27,
        'formula',
        {color: P.white, a: contTotIn, glow: 10},
      );
    }

    // HERO PUNCHLINE (y = 678..838 << 885)
    if (tHeroLaw > 0.008) {
      const aH = ease(tHeroLaw);
      g.line([1045, 676, 1745, 676], P.gold, 2.2, aH * 0.78, false, false, false, 8);
      g.tex(
        `\\mathbb{E}\\!\\left[\\,\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}\\,\\right] \\;=\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        rx,
        742,
        44,
        'formula',
        {color: P.white, a: clamp(tHeroLaw * 1.4), write: tHeroLaw, glow: 14},
      );
      g.line([1045, 804, 1745, 804], P.gold, 2.2, aH * 0.78, false, false, false, 8);
      safeText(g, 'Law of Iterated Expectations', rx, 836, 23, 'anchor', {
        color: P.gold,
        a: aH,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s07: Two-Line Victory on the Broken Stick — cinema3d STAGE #2!
  // frames=3659, speechFrames=3620, holdFrames=0, maxAnimFinish<=3605
  // --------------------------------------------------------------------------
  s07_broken_stick_two_line_win: (g, b) => {
    const intro = b.intro(0.5);
    const tOldInt = onAt(b, 478, 76); // "long joint density integration across a triangle"
    const tTri3D = onAt(b, 587, 84); // "across a triangle"
    const tSurf3D = onAt(b, 730, 96); // "three dimensional joint surface hovering above 0..y, 0..l"
    const tOrbit = onAt(b, 730, 860); // smooth camera settle by f=1590
    const tSliceSweep = onAt(b, 1045, 340); // "Every vertical slice at height y balances at midpoint x = y/2"
    const tSpine = onAt(b, 1436, 96); // "tracing a glowing diagonal spine across the triangle"
    const tCrush = onAt(b, 1762, 76); // "crush the whole problem in two lines"
    const tLine1 = onAt(b, 2152, 72); // "E[X] = E[E[X | Y]]"
    const tLine2 = onAt(b, 2539, 72); // "Substitute E[X | Y] = Y / 2"
    const tLine3 = onAt(b, 2768, 72); // "Pulling one half outside yields (1/2) E[Y]"
    const tLine4 = onAt(b, 3062, 76); // "Y is uniform on [0, l], E[Y] = l / 2"
    const tLock = onAt(b, 3428, 88); // "lock E[X] = l / 4 in two heartbeats" (finishes 3516 <= 3605!)

    const [oldOut, twoLineIn] = phaseSwap(tCrush);

    // Top Minimalist Header
    safeText(g, 'Broken Stick: Two-Line Victory', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT HERO STAGE: 3D Triangular Joint Density f_{X,Y}(x,y) = 1/(l*y) (cinema3d.ts!) ----
    if (tTri3D > 0.008) {
      const a3D = ease(tTri3D);
      const yaw = mix(-0.82, -0.58, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch: 0.46,
        dist: 4.5,
        cx: 505,
        cy: 500,
        scale: 1320,
        target: [0.46, 0.54, 0.44],
        lightDir: [0.42, -0.54, 0.72],
      });

      // Floor coordinate grid over [0, 1]^2 (subtle reference)
      drawGrid3D(g, cam, {
        xRange: [0, 1],
        yRange: [0, 1],
        z: 0,
        stepX: 0.25,
        stepY: 0.25,
        color: P.axis,
        borderColor: P.axis,
        a: a3D * 0.18,
        borderAlpha: a3D * 0.35,
        st: 1.0,
      });

      // Exact triangular support 0 <= x <= y <= l on floor z = 0
      const triFloor3: readonly Vec3[] = [
        [0, 0, 0.005],
        [0, 1, 0.005],
        [1, 1, 0.005],
      ];
      const triFloor2 = triFloor3.map((v) => cam.project(v)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
      if (triFloor2.length === 3) {
        g.poly(triFloor2, {fill: P.cyan, fill2: P.blue, fillAlpha: 0.20, line: P.cyan, st: 2.2, a: a3D, main: true});
      }

      drawAxes3D(g, cam, {
        xRange: [0, 1.28],
        yRange: [0, 1.28],
        zRange: [0, 1.48],
        origin: [0, 0, 0],
        ticks: 4,
        color: P.gloss,
        a: a3D * 0.9,
        st: 2.1,
      });

      // Axis labels (x, y, f_{X,Y}, l ticks)
      const pX = cam.project([1.39, 0, 0]);
      const pY = cam.project([0, 1.39, 0]);
      const pZ = cam.project([0, 0, 1.60]);
      const pLx = cam.project([1, -0.10, 0]);
      const pLy = cam.project([-0.10, 1, 0]);
      if (pX.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, pX.x, pX.y, 26, 'formula', {a: a3D});
      if (pY.visible) g.tex(`\\textcolor{${P.gold}}{y}`, pY.x, pY.y, 26, 'formula', {a: a3D});
      if (pZ.visible) g.tex(`\\textcolor{${P.lightCyan}}{f_{X,Y}}`, pZ.x + 14, pZ.y, 23, 'formula', {a: a3D});
      if (pLx.visible) g.tex(`\\textcolor{${P.cyan}}{l}`, pLx.x, pLx.y + 8, 22, 'formula', {a: a3D * 0.9});
      if (pLy.visible) g.tex(`\\textcolor{${P.gold}}{l}`, pLy.x - 8, pLy.y + 4, 22, 'formula', {a: a3D * 0.9});

      // Exact triangular 3D surface z = c / y parameterized cleanly over (u, v) -> (u*y, y, z)!
      const yMinSurf = 0.22;
      const zHeight = (y: number) => Math.min(1.36, 0.30 / y);
      if (tSurf3D > 0.008) {
        const aS = ease(tSurf3D);
        const surfAlpha = mix(0.62, 0.38, ease(tSpine));
        const surfaces: Surface3DSpec[] = [
          // Top hyperbolic sheet 1 / (l * y) over exact right triangle
          {
            fn: (u, v): Vec3 => {
              const y = mix(yMinSurf, 1.0, v);
              const x = u * y;
              return [x, y, zHeight(y) * aS];
            },
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {
              nu: 12,
              nv: 16,
              color: P.cyan,
              color2: P.purple,
              wireColor: P.lightCyan,
              wireSt: 0.65,
              a: aS * surfAlpha,
              shadeStrength: 0.42,
              yMaxScreen: 865,
            },
          },
          // Back wall curtain at y = l (x in [0, 1])
          {
            fn: (u, v): Vec3 => [u, 1.0, v * zHeight(1.0) * aS],
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {nu: 8, nv: 4, color: P.blue, a: aS * surfAlpha * 0.42, shadeStrength: 0.25, yMaxScreen: 865},
          },
          // Hypotenuse curtain along x = y
          {
            fn: (u, v): Vec3 => {
              const y = mix(yMinSurf, 1.0, u);
              return [y, y, v * zHeight(y) * aS];
            },
            uRange: [0, 1],
            vRange: [0, 1],
            opts: {nu: 12, nv: 4, color: P.purple, a: aS * surfAlpha * 0.32, shadeStrength: 0.25, yMaxScreen: 865},
          },
        ];
        drawSurfaces3D(g, cam, surfaces);

        // Luminous diagonal boundary curve x = y on surface
        const hypPts: Vec3[] = [];
        for (let k = 0; k <= 24; k++) {
          const yk = mix(yMinSurf, 1.0, k / 24);
          hypPts.push([yk, yk, zHeight(yk) * aS]);
        }
        drawCurve3D(g, cam, hypPts, P.lightCyan, {st: 2.2, a: aS * 0.82, glow: 6});
      }

      // Sweeping vertical slice at fixed height y = ySlice, balancing at x = y / 2!
      if (tSliceSweep > 0.008) {
        const aSl = ease(tSliceSweep);
        // Sweeps across triangle [0.30 -> 0.92] then settles gently onto E[Y] = 0.50 at tLine4!
        const ySweep = mix(0.30, 0.92, ease(tSliceSweep));
        const yNow = mix(ySweep, 0.50, ease(tLine4));
        const zNow = zHeight(yNow);

        // Golden translucent slice rectangle from x=0 to x=yNow at height yNow
        const sl3: readonly Vec3[] = [
          [0, yNow, 0],
          [yNow, yNow, 0],
          [yNow, yNow, zNow],
          [0, yNow, zNow],
        ];
        const sl2 = sl3.map((v) => cam.project(v)).filter((p) => p.visible).map((p): Point => [p.x, p.y]);
        if (sl2.length === 4) {
          g.poly(sl2, {fill: P.gold, fillAlpha: 0.26, line: P.gold, st: 2.4, a: aSl, glow: 8, main: true});
        }

        // Exact conditional midpoint (yNow/2, yNow) on floor and ridge!
        drawCurve3D(
          g,
          cam,
          [
            [yNow * 0.5, yNow, 0],
            [yNow * 0.5, yNow, zNow],
          ],
          P.green,
          {st: 2.6, a: aSl, dashed: true, glow: 8},
        );
        const pMidFloor = cam.project([yNow * 0.5, yNow, 0]);
        if (pMidFloor.visible) {
          drawGlowDot(g, pMidFloor.x, pMidFloor.y, 5.8, P.green, {a: aSl, glow: 12});
        }
      }

      // Glowing Diagonal Spine x = y / 2 across the triangle & surface ridge!
      if (tSpine > 0.008) {
        const uSp = ease(tSpine);
        // Floor spine (0,0,0.01) -> (0.5*uSp, 1.0*uSp, 0.01)
        drawCurve3D(
          g,
          cam,
          [
            [0, 0, 0.012],
            [0.5 * uSp, 1.0 * uSp, 0.012],
          ],
          P.green,
          {st: 4.0, a: uSp, glow: 14, main: true},
        );
        // Surface ridge spine along x = y / 2
        const ridge3: Vec3[] = [];
        for (let k = 0; k <= 28; k++) {
          const yk = mix(yMinSurf, mix(yMinSurf, 1.0, uSp), k / 28);
          ridge3.push([yk * 0.5, yk, zHeight(yk) + 0.01]);
        }
        drawCurve3D(g, cam, ridge3, P.green, {st: 3.4, a: uSp * 0.95, glow: 12, main: true});

        const pSpTip = cam.project([0.50, 1.0, zHeight(1.0) + 0.02]);
        if (pSpTip.visible) {
          const lx = pSpTip.x + 148;
          const ly = pSpTip.y - 38;
          drawCalloutArc(g, [lx - 44, ly + 8], [pSpTip.x + 6, pSpTip.y - 2], {
            bend: -0.18,
            color: P.green,
            st: 2.0,
            a: uSp * 0.9,
            t: uSp,
            glow: 6,
          });
          g.tex(`\\textcolor{${P.green}}{x = \\tfrac{y}{2}}`, lx, ly, 26, 'formula', {
            a: uSp,
            glow: 8,
          });
        }
      }

      // Exact geometric projection: E[Y] = l/2 -> spine (l/4, l/2) -> x-axis fulcrum at exact l/4!
      if (tLine4 > 0.008) {
        const aYHalf = ease(tLine4);
        drawCurve3D(
          g,
          cam,
          [
            [0, 0.5, 0.015],
            [0.25, 0.5, 0.015],
          ],
          P.gold,
          {st: 3.0, a: aYHalf, glow: 10},
        );
        const pYH = cam.project([-0.13, 0.5, 0]);
        if (pYH.visible) {
          g.tex(`\\textcolor{${P.gold}}{\\tfrac{l}{2}}`, pYH.x - 10, pYH.y, 24, 'formula', {a: aYHalf, glow: 8});
        }
      }
      if (tLock > 0.008) {
        const aLk = ease(tLock);
        drawCurve3D(
          g,
          cam,
          [
            [0.25, 0.5, 0.015],
            [0.25, 0, 0.015],
          ],
          P.gold,
          {st: 3.4, a: aLk, glow: 12},
        );
        const pQtr = cam.project([0.25, 0, 0]);
        if (pQtr.visible) {
          drawFulcrum(g, pQtr.x, pQtr.y + 3, {w: 32, h: 26, color: P.gold, a: aLk, glow: 14});
          g.tex(`\\textcolor{${P.gold}}{\\tfrac{l}{4}}`, pQtr.x, pQtr.y + 54, 28, 'formula', {a: aLk, glow: 10});
        }
      }
    }

    // ---- RIGHT MATHEMATICAL STAGE (cx = 1435, ZERO boxes, ZERO early answer spoiler!) ----
    const rx = 1435;

    // Phase 1: Ghost of Lecture 11's Double Integral -> Slashed & Replaced by Two-Line Proof!
    if (tOldInt > 0.008 && oldOut > 0.008) {
      const aOld = ease(tOldInt) * oldOut;
      safeText(g, 'Lecture 11  ·  Double Integral', rx, 260, 24, 'anchor', {
        color: P.coral,
        a: aOld,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X}] = \\int_{0}^{l} \\!\\int_{0}^{y} x \\cdot \\frac{1}{l\\,y}\\,dx\\,dy`,
        rx,
        344,
        34,
        'formula',
        {color: P.gloss, a: clamp(tOldInt * 1.4) * oldOut, write: tOldInt, glow: 6},
      );
      g.tex(`f_{X,Y}(x,y) = \\frac{1}{l\\,y} \\quad (0 \\le x \\le y \\le l)`, rx, 444, 26, 'formula', {
        color: P.lightCyan,
        a: aOld * 0.88,
      });

      // Coral diagonal slash as "crush" begins
      if (tCrush > 0.01) {
        const uSl = ease(clamp(tCrush * 2.2));
        g.line(
          [1160, 386, mix(1160, 1710, uSl), mix(386, 302, uSl)],
          P.coral,
          4.2,
          uSl * oldOut,
          false,
          true,
          false,
          12,
        );
      }
    }

    // Phase 2: Sleek Two-Line Proof Victory!
    if (twoLineIn > 0.008) {
      safeText(g, 'Two-Line Iterated Expectation Proof', rx, 152, 24, 'anchor', {
        color: P.gold,
        a: twoLineIn,
        weight: 700,
      });
      g.line([1135, 182, 1735, 182], P.gold, 1.6, twoLineIn * 0.55);
    }

    if (tLine1 > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X}] \\;=\\; \\mathbb{E}\\!\\left[\\,\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}\\,\\right]`,
        rx,
        246,
        35,
        'formula',
        {color: P.white, a: clamp(tLine1 * 1.4), write: tLine1, glow: 10},
      );
    }

    if (tLine2 > 0.008) {
      g.tex(
        `=\\; \\mathbb{E}\\!\\left[\\,\\textcolor{${P.green}}{\\frac{\\textcolor{${P.gold}}{Y}}{2}}\\,\\right]`,
        rx,
        356,
        38,
        'formula',
        {color: P.white, a: clamp(tLine2 * 1.4), write: tLine2, glow: 10},
      );
    }

    if (tLine3 > 0.008) {
      g.tex(
        `=\\; \\frac{1}{2}\\,\\mathbb{E}[\\textcolor{${P.gold}}{Y}]`,
        rx,
        466,
        38,
        'formula',
        {color: P.white, a: clamp(tLine3 * 1.4), write: tLine3, glow: 10},
      );
    }

    if (tLine4 > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{Y} \\sim \\mathrm{Unif}[0, l] \\;\\Longrightarrow\\; \\mathbb{E}[\\textcolor{${P.gold}}{Y}] = \\textcolor{${P.gold}}{\\frac{l}{2}}`,
        rx,
        572,
        29,
        'formula',
        {color: P.gloss, a: clamp(tLine4 * 1.4), write: tLine4, glow: 8},
      );
    }

    // Final Radiant Lock E[X] = l / 4 + Exact 1:1 Linear Stick Ratio Bar (l -> l/2 -> l/4)
    if (tLock > 0.008) {
      const aL = ease(tLock);
      g.line([1125, 634, 1745, 634], P.gold, 2.0, aL * 0.72, false, false, false, 8);
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.cyan}}{X}] \\;=\\; \\frac{1}{2} \\cdot \\frac{\\textcolor{${P.gold}}{l}}{2} \\;=\\; \\textcolor{${P.gold}}{\\frac{l}{4}}`,
        rx,
        702,
        42,
        'formula',
        {color: P.white, a: clamp(tLock * 1.4), write: tLock, glow: 14},
      );

      // Exact 1:1 proportional miniature linear stick bar [0, l] = 480px (l/4 = +120px, l/2 = +240px!)
      const bX0 = 1195;
      const bW = 480;
      const bY = 788;
      g.line([bX0, bY, bX0 + bW, bY], P.axis, 3.0, aL * 0.75);
      g.line([bX0, bY, bX0 + bW * 0.5, bY], P.gold, 4.2, aL * 0.85, false, false, false, 6);
      g.line([bX0, bY, bX0 + bW * 0.25, bY], P.green, 5.2, aL, false, true, false, 10);
      drawGlowDot(g, bX0, bY, 4.5, P.gloss, {a: aL});
      drawGlowDot(g, bX0 + bW * 0.25, bY, 7.0, P.green, {a: aL, glow: 12});
      drawGlowDot(g, bX0 + bW * 0.5, bY, 6.0, P.gold, {a: aL, glow: 10});
      drawGlowDot(g, bX0 + bW, bY, 4.5, P.gloss, {a: aL});
      safeText(g, '0', bX0, bY + 32, 20, 'number', {color: P.gloss, a: aL});
      g.tex(`\\textcolor{${P.green}}{\\tfrac{l}{4}}`, bX0 + bW * 0.25, bY + 36, 22, 'formula', {a: aL, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{l}{2}}`, bX0 + bW * 0.5, bY + 36, 22, 'formula', {a: aL, glow: 8});
      g.tex(`\\textcolor{${P.gloss}}{l}`, bX0 + bW, bY + 34, 22, 'formula', {a: aL});
    }
  },

  // --------------------------------------------------------------------------
  // s08: Why Treating Conditional Quantities as RVs Unlocks Variance
  // frames=3760, speechFrames=3664, holdFrames=0, maxAnimFinish<=3649
  // --------------------------------------------------------------------------
  s08_act1_abstraction_bridge: (g, b) => {
    const intro = b.intro(0.5);
    const tHub = onAt(b, 114, 72); // "E[E[X|Y]] = E[X]"
    const tLeftBranch = onAt(b, 481, 78); // "For a first moment alone ... compact repackaging of Total Expectation"
    const tRvGlow = onAt(b, 913, 76); // "viewing E[X|Y] as a bona fide random variable unlocks far deeper power"
    const tWhatElse = onAt(b, 1343, 68); // "what else can we compute for any random variable besides its mean"
    const tDoor1 = onAt(b, 1601, 80); // "compute its variance measuring how wildly E[X|Y] swings"
    const tSwingDemo = onAt(b, 1740, 260); // live swing oscillation settling smoothly by f=2000 (0 final shimmer!)
    const tSliceBell = onAt(b, 2045, 84); // "inside each conditional universe where Y equals little y"
    const tCenterSpread = onAt(b, 2378, 84); // "has both a center and a spread"
    const tDoor2 = onAt(b, 2659, 84); // "spawns a brand new sister random variable conditional variance var(X|Y)"
    const tUnite = onAt(b, 3108, 92); // "unites both random variables to govern total variance"
    const tHoldShift = onAt(b, 3400, 80); // "mental shift from numbers to random variables" (finishes 3480 <= 3649!)

    const [askOut, door1In] = phaseSwap(tDoor1);

    // Top Minimalist Header
    safeText(g, 'Why Abstraction Unlocks Higher Moments', 960, 58, 35, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- CENTER HERO RV HUB (cx = 960, cy = 248) ----
    const hubX = 960;
    const hubY = 248;
    if (tHub > 0.008) {
      const aH = ease(tHub);
      const glowBoost = mix(8, 16, ease(tRvGlow));
      drawRing(g, hubX, hubY, 94, P.green, {st: 2.6, a: aH * mix(0.55, 0.92, ease(tRvGlow)), glow: glowBoost, segs: 56});
      drawRing(g, hubX, hubY, 106, P.gold, {st: 1.4, a: aH * mix(0.20, 0.58, ease(tRvGlow)), glow: 6, segs: 56});
      g.tex(
        `\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}`,
        hubX,
        hubY,
        36,
        'formula',
        {a: clamp(tHub * 1.4), write: tHub, glow: glowBoost},
      );
      if (tRvGlow > 0.008) {
        safeText(g, 'Genuine Random Variable', hubX, 128, 22, 'anchor', {
          color: P.green,
          a: ease(tRvGlow),
          weight: 700,
        });
      }
    }

    // ---- LEFT BRANCH: Conquered First Moment (cx = 395) ----
    if (tLeftBranch > 0.008) {
      const aL = ease(tLeftBranch);
      const leftX = 395;
      drawCalloutArc(g, [hubX - 96, hubY + 26], [leftX + 18, 430], {
        bend: -0.22,
        color: P.green,
        st: 3.0,
        a: aL * 0.9,
        t: tLeftBranch,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[\\,\\cdot\\,]}`, 610, 314, 27, 'formula', {a: aL, glow: 8});

      g.tex(
        `\\mathbb{E}\\!\\left[\\,\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]}\\,\\right] = \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        leftX,
        490,
        32,
        'formula',
        {color: P.white, a: clamp(tLeftBranch * 1.4), write: tLeftBranch, glow: 10},
      );
      drawCheckMark(g, leftX - 134, 578, 16, P.green, {st: 3.2, a: aL, glow: 8});
      safeText(g, 'Total Expectation', leftX + 12, 578, 25, 'anchor', {color: P.green, a: aL, weight: 700});
      safeText(g, 'First Moment Conquered', leftX, 624, 21, 'gloss', {color: P.gloss, a: aL * 0.85});
    }

    // ---- RIGHT BRANCH: Unlocking Variance & Sister RV var(X|Y) (cx = 1500) ----
    const rightX = 1500;

    // Brief question cue before Door 1 opens (exits cleanly via phaseSwap!)
    if (tWhatElse > 0.008 && askOut > 0.008) {
      drawCalloutArc(g, [hubX + 96, hubY + 26], [1345, 396], {
        bend: 0.18,
        color: P.purple,
        st: 2.8,
        a: ease(tWhatElse) * askOut * 0.85,
        t: tWhatElse,
        glow: 8,
      });
      safeText(g, 'Beyond the Mean?', rightX, 412, 28, 'anchor', {
        color: P.purple,
        a: ease(tWhatElse) * askOut,
        weight: 700,
      });
    }

    // DOOR 1 (Upper Right, y = 370..525): var(E[X|Y]) — Between-Slice Swing!
    if (door1In > 0.008) {
      drawCalloutArc(g, [hubX + 96, hubY + 22], [1310, 388], {
        bend: 0.18,
        color: P.purple,
        st: 3.0,
        a: door1In * 0.9,
        t: door1In,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.purple}}{\\operatorname{var}(\\,\\cdot\\,)}`, 1228, 296, 25, 'formula', {
        a: door1In,
        glow: 8,
      });

      g.tex(
        `\\textcolor{${P.purple}}{\\operatorname{var}}\\bigl(\\textcolor{${P.green}}{\\mathbb{E}[\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y}]}\\bigr)`,
        rightX,
        396,
        35,
        'formula',
        {color: P.white, a: door1In, glow: 12},
      );

      // Live swinging mean gauge underneath (oscillates smoothly during SEG 05 and settles cleanly!)
      const sw = ease(tSwingDemo);
      const swingOffset = 104 * Math.sin(sw * Math.PI * 2.5) * (1 - 0.35 * sw);
      const gaugeY = 468;
      g.line([rightX - 150, gaugeY, rightX + 150, gaugeY], P.axis, 2.0, door1In * 0.72);
      g.line([rightX, gaugeY - 8, rightX, gaugeY + 8], P.gloss, 2.0, door1In * 0.8);
      g.line([rightX, gaugeY, rightX + swingOffset, gaugeY], P.purple, 4.0, door1In * 0.85, false, false, false, 8);
      drawGlowDot(g, rightX + swingOffset, gaugeY, 7.5, P.green, {a: door1In, glow: 12});
      drawBrace(g, rightX - 108, rightX + 108, gaugeY + 14, {
        dir: 'down',
        depth: 11,
        color: P.purple,
        st: 2.0,
        a: door1In * 0.85,
        glow: 6,
      });
      safeText(g, 'Between-Slice Swing', rightX, 514, 21, 'anchor', {color: P.purple, a: door1In * 0.92, weight: 700});
    }

    // DOOR 2 (Lower Right, y = 570..788): Conditional Slice Center + Spread -> Sister RV var(X|Y)!
    if (tSliceBell > 0.008) {
      const aB = ease(tSliceBell);
      const axBell = createAxes2D({
        x0: rightX - 175,
        x1: rightX + 175,
        y0: 662,
        y1: 566,
        xRange: [-2.8, 2.8],
        yRange: [0, 0.50],
      });
      g.line([axBell.x0, axBell.y0, axBell.x1, axBell.y0], P.axis, 1.8, aB * 0.75);
      drawShadedUnder(g, axBell, (x) => normalPdf(x, 0, 0.92), -2.7, 2.7, P.cyan, {
        fill2: P.purple,
        fillAlpha: 0.25,
        a: aB,
      });
      drawCurve2D(g, axBell, (x) => normalPdf(x, 0, 0.92), {color: P.cyan, st: 3.0, a: aB, t: tSliceBell, glow: 8});

      // Center fulcrum + violet spread caliper
      if (tCenterSpread > 0.008) {
        const aCS = ease(tCenterSpread);
        drawFulcrum(g, axBell.px(0), axBell.y0 + 2, {w: 22, h: 17, color: P.green, a: aCS, glow: 8});
        drawBrace(g, axBell.px(-1.25), axBell.px(1.25), axBell.py(0.24), {
          dir: 'up',
          depth: 10,
          color: P.purple,
          st: 2.2,
          a: aCS,
          glow: 8,
        });
      }
    }

    if (tDoor2 > 0.008) {
      const aD2 = ease(tDoor2);
      g.tex(
        `\\textcolor{${P.purple}}{\\operatorname{var}(\\textcolor{${P.cyan}}{X} \\mid \\textcolor{${P.gold}}{Y})}`,
        rightX,
        724,
        36,
        'formula',
        {color: P.white, a: clamp(tDoor2 * 1.4), write: tDoor2, glow: 12},
      );
      safeText(g, 'Sister RV  ·  Conditional Variance', rightX, 774, 22, 'anchor', {
        color: P.purple,
        a: aD2,
        weight: 700,
      });
    }

    // ---- UNITING CONVERGENCE HUB (cx = 960, y = 668): Unites Both RVs -> Total Variance! ----
    if (tUnite > 0.008) {
      const aU = ease(tUnite);
      drawCalloutArc(g, [1305, 446], [1048, 636], {
        bend: -0.16,
        color: P.purple,
        st: 2.6,
        a: aU * 0.88,
        t: tUnite,
        glow: 10,
      });
      drawCalloutArc(g, [1310, 720], [1058, 676], {
        bend: 0.14,
        color: P.purple,
        st: 2.6,
        a: aU * 0.88,
        t: tUnite,
        glow: 10,
      });
      drawRing(g, 960, 668, 72, P.gold, {st: 2.4, a: aU * 0.85, glow: 12, segs: 48});
      drawRing(g, 960, 668, 82, P.purple, {st: 1.5, a: aU * 0.45, glow: 8, segs: 48});
      g.tex(`\\textcolor{${P.gold}}{\\operatorname{var}(\\textcolor{${P.cyan}}{X})}`, 960, 668, 32, 'formula', {
        a: aU,
        glow: 12,
      });
      safeText(g, 'Total Variance Ahead', 960, 768, 22, 'anchor', {
        color: P.gold,
        a: aU,
        weight: 700,
      });
    }

    // ---- BOTTOM MENTAL SHIFT ANCHOR (y = 828 << 885) ----
    if (tHoldShift > 0.008) {
      const aS = ease(tHoldShift);
      g.line([540, 828, 730, 828], P.gold, 1.8, aS * 0.65, false, false, false, 6);
      g.line([1190, 828, 1380, 828], P.gold, 1.8, aS * 0.65, false, false, false, 6);
      safeText(g, 'Numbers  →  Random Variables', 960, 828, 26, 'anchor', {
        color: P.gold,
        a: aS,
        weight: 700,
      });
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
