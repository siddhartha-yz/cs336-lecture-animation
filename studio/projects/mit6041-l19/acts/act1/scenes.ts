import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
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
// Exact Analytical Models & Pure-Geometry Helpers for MIT 6.041 L19 Act 1
// (Pure #000000, ZERO g.rect() box-slop, ZERO CJK, uniform P(...), 100% word-locked)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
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
    w = 32,
    h = 24,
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
  g.poly(pts, {fill: color, fillAlpha, line: color, st: 2.4, a: clamp(a), glow, main: true});
  drawGlowDot(g, apexX, apexY, 4.2, P.white, {a: clamp(a * 0.95), glow: glow * 0.8});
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

/** Pure-poly vertical bar (ZERO g.rect()!) from yBase upward to yTop. */
function drawPolyBar(
  g: Stage,
  cx: number,
  width: number,
  yBase: number,
  yTop: number,
  color: string,
  {
    fill2,
    fillAlpha = 0.36,
    lineAlpha = 0.92,
    st = 2.0,
    a = 1,
    glow = 0,
    main = true,
  }: {
    fill2?: string;
    fillAlpha?: number;
    lineAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || Math.abs(yBase - yTop) < 1 || width < 1) return;
  const x0 = cx - width * 0.5;
  const x1 = cx + width * 0.5;
  const top = Math.min(yBase, yTop);
  const bot = Math.max(yBase, yTop);
  const pts: Point[] = [
    [x0, bot],
    [x0, top],
    [x1, top],
    [x1, bot],
  ];
  g.poly(pts, {fill: color, fill2, fillAlpha, st: 0, a: clamp(a), main});
  if (lineAlpha > 0.01 && st > 0) {
    g.path(
      [
        [x0, bot],
        [x0, top],
        [x1, top],
        [x1, bot],
      ],
      color,
      st,
      clamp(a * lineAlpha),
      main,
      false,
      glow,
    );
  }
}

/** Minimalist geometric penguin height-silhouette standing on baseY with total height hPx. */
function drawPenguinSilhouette(
  g: Stage,
  x: number,
  baseY: number,
  hPx: number,
  color: string,
  {a = 1, glow = 6, bodyFillAlpha = 0.24, stemWidth = 2.4} = {},
): void {
  if (a <= 0.008 || hPx < 10) return;
  const bodyW = clamp(hPx / 120) * 10 + 5.5;
  const headR = bodyW * 0.42;
  const headCy = baseY - hPx + headR;
  const torsoTop = headCy + headR * 0.72;

  // Sleek tapered oval-polygon penguin torso (pure g.poly, ZERO g.rect!)
  const torsoPts: Point[] = [
    [x - bodyW * 0.58, baseY],
    [x - bodyW * 0.88, mix(baseY, torsoTop, 0.34)],
    [x - bodyW * 0.66, mix(baseY, torsoTop, 0.78)],
    [x, torsoTop - headR * 0.2],
    [x + bodyW * 0.66, mix(baseY, torsoTop, 0.78)],
    [x + bodyW * 0.88, mix(baseY, torsoTop, 0.34)],
    [x + bodyW * 0.58, baseY],
  ];
  g.poly(torsoPts, {
    fill: color,
    fillAlpha: bodyFillAlpha,
    line: color,
    st: stemWidth * 0.7,
    a: clamp(a),
    glow: glow * 0.5,
    main: false,
  });
  // Central vertical height stem from feet to crown
  g.line([x, baseY, x, baseY - hPx], color, stemWidth, clamp(a * 0.92), false, false, false, glow * 0.6);
  // Crown head dot + tiny geometric beak tip
  drawGlowDot(g, x, headCy, headR, color, {a: clamp(a), glow, coreRatio: 0.32});
  g.line([x + headR * 0.7, headCy, x + headR * 1.65, headCy + 1.5], color, 1.8, clamp(a * 0.85));
}

// ----------------------------------------------------------------------------
// Exact deterministic South Pole penguin colony for s01 (48 penguins)
// Exact mean height = 1.000m; 6 sampled penguins have exact sample mean = 1.045m
// ----------------------------------------------------------------------------
type PenguinSpec = {x: number; h: number; sampledIdx: number};

const S01_SAMPLED_INDICES = new Map<number, number>([
  [5, 0],
  [13, 1],
  [21, 2],
  [28, 3],
  [36, 4],
  [43, 5],
]);

const S01_PENGUINS: readonly PenguinSpec[] = (() => {
  const count = 48;
  const raw: number[] = [];
  for (let i = 0; i < count; i++) {
    // Deterministic realistic variation around 1.0m
    const h =
      1.0 +
      0.22 * Math.sin(i * 1.73 + 0.4) +
      0.11 * Math.cos(i * 3.11 + 1.1) +
      0.06 * Math.sin(i * 5.27);
    raw.push(clamp((h - 0.62) / 0.78) * 0.72 + 0.64);
  }
  // Normalize exact population mean to 1.0000
  const mean0 = raw.reduce((acc, v) => acc + v, 0) / count;
  const norm = raw.map((v) => v + (1.0 - mean0));
  return norm.map((h, i) => ({
    x: mix(175, 1745, i / (count - 1)),
    h,
    sampledIdx: S01_SAMPLED_INDICES.get(i) ?? -1,
  }));
})();

const S01_TRUE_MEAN = S01_PENGUINS.reduce((acc, p) => acc + p.h, 0) / S01_PENGUINS.length;
const S01_SAMPLE = S01_PENGUINS.filter((p) => p.sampledIdx >= 0);
const S01_SAMPLE_MEAN = S01_SAMPLE.reduce((acc, p) => acc + p.h, 0) / S01_SAMPLE.length;
const S01_HERO_ONE_IDX = 16;

// ----------------------------------------------------------------------------
// Exact Discrete Nonnegative Distribution shared across s05 & s06
// sum p_X(x) = 1.000 exact; E[X] = 3.018 exact; threshold a = 4.0
// Left (0 <= x < 4): sum p = 0.72, sum x*p = 1.400
// Right (x >= 4):    sum p = 0.28, sum x*p = 1.618, a*P(X >= a) = 1.120
// ----------------------------------------------------------------------------
type DiscreteStem = {x: number; p: number};

const MARKOV_STEMS: readonly DiscreteStem[] = [
  {x: 0.5, p: 0.16},
  {x: 1.5, p: 0.22},
  {x: 2.5, p: 0.20},
  {x: 3.5, p: 0.14},
  {x: 4.5, p: 0.10},
  {x: 5.5, p: 0.08},
  {x: 6.8, p: 0.06},
  {x: 8.0, p: 0.04},
];
const MARKOV_A = 4.0;
const MARKOV_EX = MARKOV_STEMS.reduce((acc, s) => acc + s.x * s.p, 0);

// ----------------------------------------------------------------------------
// Analytical Complexity Landscape C(u) for s03 (n=1,2 low -> n=100 peak -> n->inf valley)
// ----------------------------------------------------------------------------
function s03Complexity(u: number): number {
  const peak = 0.82 * Math.exp(-(((u - 0.50) / 0.165) ** 2));
  const shoulder = 0.11 * Math.exp(-(((u - 0.37) / 0.09) ** 2)) + 0.10 * Math.exp(-(((u - 0.62) / 0.09) ** 2));
  const base = mix(0.15, 0.09, ease(u));
  return clamp(base + peak + shoulder);
}

// ----------------------------------------------------------------------------
// Analytical 3D Quadratic Weighting Bowl for s07 (cinema3d Stage #1)
// X ~ N(mu = 0.6, sigma = 1.05): clearly extends into x < 0!
// ----------------------------------------------------------------------------
const S07_MU = 0.6;
const S07_SIGMA = 1.05;

function s07Pdf(x: number): number {
  return normalPdf(x, S07_MU, S07_SIGMA);
}

function s07BowlZ(x: number, y: number): number {
  const dx = x - S07_MU;
  return 0.20 * (dx * dx + 0.62 * y * y);
}

// ============================================================================
// ACT 1 SCENES — s01_l19_opening_penguins .. s08_markov_to_chebyshev
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s01: South Pole Penguins and Limit Theorems
  // frames=3401, speechFrames=3362, holdFrames=0, maxAnimFinish<=3347
  // --------------------------------------------------------------------------
  s01_l19_opening_penguins: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3347)
    const tTitle = onAt(b, 439, 72); // "limit theorems"
    const tPop = onAt(b, 650, 120); // "imagine a vast population of penguins"
    const tSouthPole = onAt(b, 745, 68); // "penguins at the South Pole"
    const tPickOne = onAt(b, 882, 76); // "Pick one penguin uniformly at random"
    const tHeightX = onAt(b, 1043, 60); // "height capital X"
    const tClearOne = offAt(b, 1156, 48); // release single-penguin caliper as population sweep begins
    const tSweep = onAt(b, 1176, 160); // "every penguin is equally likely"
    const tExLine = onAt(b, 1325, 84); // "expected value E of X"
    const tExTex = onAt(b, 1390, 76); // "E of X equals exact average height"
    const tVastAnt = onAt(b, 1968, 120); // "Measuring every single penguin across Antarctica"
    const tSample = onAt(b, 2281, 96); // "Instead you sample n random penguins"
    const tXLabels = onAt(b, 2416, 76); // "measure X_1 through X_n"
    const tMnEq = onAt(b, 2630, 108); // "sample mean M_n = (X_1 + ... + X_n)/n"
    const tMnLine = onAt(b, 2730, 84); // golden sample-mean level line
    const tBridge = onAt(b, 3047, 104); // "prove precisely how and why"
    const tGoal = onAt(b, 3217, 76); // "captures the true mean" (finishes 3293 <= 3347!)

    const baseY = 668;
    const heightScale = 162; // 1.00m -> 162px (penguin tops around y=450..565)
    const meanY = baseY - S01_TRUE_MEAN * heightScale; // ~506
    const sampMeanY = baseY - S01_SAMPLE_MEAN * heightScale;

    // ---- Top Minimalist Header (zero early title spoiler!) ----
    safeText(g, 'MIT 6.041  ·  Lecture 19', 960, 56, 22, 'gloss', {
      color: P.gloss,
      a: intro * 0.9,
      weight: 700,
    });
    if (tTitle > 0.008) {
      safeText(g, 'Limit Theorems', 960, 104, 38, 'anchor', {
        color: P.white,
        a: ease(tTitle),
        weight: 700,
      });
    }

    // ---- South Pole Icy Horizon Arc ----
    const horizonPts: Point[] = [];
    for (let i = 0; i <= 64; i++) {
      const u = i / 64;
      const hx = mix(115, 1805, u);
      const arch = Math.sin(u * Math.PI) * 16;
      horizonPts.push([hx, baseY + 14 - arch]);
    }
    g.path(horizonPts, P.blue, 2.4, intro * 0.72, true, false, 8);
    g.line([145, baseY + 2, 1775, baseY + 2], P.lightCyan, 1.4, intro * 0.35, false, false, false, 4);

    // Subtle distant icy constellation stars evoking Antarctica vastness during SEG 08
    if (tVastAnt > 0.008) {
      const aAnt = ease(tVastAnt) * mix(1.0, 0.35, ease(tSample));
      for (let k = 0; k < 28; k++) {
        const u = (k + 0.5) / 28;
        const dx = mix(140, 1780, u);
        const dy = baseY + 24 + (k % 3) * 11 + Math.sin(k * 2.1) * 4;
        g.dot(dx, dy, 2.0, P.lightCyan, aAnt * 0.55);
      }
    }

    // ---- South Pole Penguin Colony (48 deterministic exact-mean silhouettes) ----
    if (tPop > 0.008) {
      const popU = ease(tPop);
      const dimNonSample = mix(1.0, 0.24, ease(tSample));
      const [cyanSampA, goldSampA] = crossfade(tSample);

      // Soft sweeping uniform spotlight beam across the entire population (SEG 05-06)
      if (tSweep > 0.008) {
        const sw = ease(tSweep);
        const beamFade = offAt(b, 2242, 60);
        if (beamFade > 0.01) {
          const beamX = mix(175, 1745, sw);
          const conePts: Point[] = [
            [960, 160],
            [Math.max(150, beamX - 180), baseY],
            [Math.min(1770, beamX + 180), baseY],
          ];
          g.poly(conePts, {
            fill: P.cyan,
            fillAlpha: 0.08 * beamFade * Math.sin(sw * Math.PI),
            st: 0,
            a: beamFade,
            main: false,
          });
        }
      }

      S01_PENGUINS.forEach((p, idx) => {
        const stag = ease(clamp(popU * 1.45 - (idx / S01_PENGUINS.length) * 0.42));
        if (stag <= 0.01) return;
        const hPx = p.h * heightScale * stag;
        const isHeroOne = idx === S01_HERO_ONE_IDX;
        const isSampled = p.sampledIdx >= 0;

        if (isSampled) {
          // Smooth dual-layer crossfade: cyan population -> radiant gold random sample
          if (cyanSampA > 0.01) {
            drawPenguinSilhouette(g, p.x, baseY, hPx, P.cyan, {
              a: stag * cyanSampA * 0.85,
              glow: 6,
              bodyFillAlpha: 0.20,
              stemWidth: 2.2,
            });
          }
          if (goldSampA > 0.01) {
            drawPenguinSilhouette(g, p.x, baseY, hPx, P.gold, {
              a: stag * goldSampA,
              glow: 14,
              bodyFillAlpha: 0.36,
              stemWidth: 3.2,
            });
          }
        } else {
          const uHero = ease(tPickOne) * tClearOne;
          const isAdjHero = Math.abs(idx - S01_HERO_ONE_IDX) === 1 || Math.abs(idx - S01_HERO_ONE_IDX) === 2;
          const adjDim = isAdjHero ? mix(1.0, 0.32, uHero) : 1.0;
          const boost = isHeroOne ? mix(0.75, 1.0, uHero) : 0.72 * adjDim;
          const baseA = stag * boost * dimNonSample;
          if (isHeroOne) {
            const [cyanHeroA, lightHeroA] = crossfade(uHero);
            const heroGlow = mix(4, 12, uHero);
            if (cyanHeroA > 0.01) {
              drawPenguinSilhouette(g, p.x, baseY, hPx, P.cyan, {
                a: baseA * cyanHeroA,
                glow: heroGlow,
                bodyFillAlpha: 0.16,
                stemWidth: 2.0,
              });
            }
            if (lightHeroA > 0.01) {
              drawPenguinSilhouette(g, p.x, baseY, hPx, P.lightCyan, {
                a: baseA * lightHeroA,
                glow: heroGlow,
                bodyFillAlpha: 0.16,
                stemWidth: 2.0,
              });
            }
          } else {
            drawPenguinSilhouette(g, p.x, baseY, hPx, P.cyan, {
              a: baseA,
              glow: 4,
              bodyFillAlpha: 0.16,
              stemWidth: 2.0,
            });
          }
        }
      });

      if (tSouthPole > 0.008) {
        safeText(g, 'South Pole Population', 960, 718, 22, 'gloss', {
          color: P.lightCyan,
          a: ease(tSouthPole) * mix(0.88, 0.42, ease(tGoal)),
          weight: 700,
        });
      }
    }

    // ---- Single Random Penguin Measurement X (SEG 04, clears cleanly at SEG 05) ----
    if (tPickOne > 0.008 && tClearOne > 0.008) {
      const aOne = ease(tPickOne) * tClearOne;
      const hero = S01_PENGUINS[S01_HERO_ONE_IDX];
      const topY = baseY - hero.h * heightScale;
      drawRing(g, hero.x, (baseY + topY) * 0.5, 42, P.cyan, {st: 2.0, a: aOne * 0.75, glow: 10});
      // Vertical height measurement caliper right beside the penguin
      const cx = hero.x + 28;
      g.line([cx, baseY, cx, topY], P.white, 2.4, aOne * 0.94, false, true, false, 8);
      g.line([cx - 8, baseY, cx + 8, baseY], P.white, 2.2, aOne * 0.94);
      g.line([cx - 8, topY, cx + 8, topY], P.white, 2.2, aOne * 0.94);

      if (tHeightX > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{X}`, cx, topY - 38, 36, 'formula', {
          a: clamp(tHeightX * 1.4) * tClearOne,
          write: tHeightX,
          glow: 12,
        });
      }
    }

    // ---- Exact Population Expected Value Beam E[X] (1:1 exact mean height) ----
    if (tExLine > 0.008) {
      const aEx = ease(tExLine);
      const xEnd = mix(160, 1760, aEx);
      g.line([160, meanY, xEnd, meanY], P.cyan, 2.6, aEx * 0.88, false, true, true, 10);
      drawFulcrum(g, 160, meanY + 2, {w: 22, h: 18, color: P.cyan, a: aEx * 0.92, glow: 10});

      if (tExTex > 0.008) {
        g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, 420, 224, 44, 'formula', {
          a: clamp(tExTex * 1.4),
          write: tExTex,
          glow: 12,
        });
        safeText(g, 'True Population Mean', 420, 286, 23, 'anchor', {
          color: P.lightCyan,
          a: ease(tExTex) * 0.92,
          weight: 700,
        });
        drawCalloutArc(g, [345, 312], [215, meanY - 12], {
          bend: 0.16,
          color: P.cyan,
          st: 2.0,
          a: ease(tExTex) * 0.72,
          t: tExTex,
          glow: 6,
        });
      }
    }

    // ---- Sampled n Penguins Callouts (X_1, X_2, ..., X_n) ----
    if (tXLabels > 0.008) {
      const aXL = ease(tXLabels);
      const tagLatex = ['X_1', 'X_2', 'X_3', '\\cdots', 'X_{n-1}', 'X_n'];
      S01_SAMPLE.forEach((p, k) => {
        const topY = baseY - p.h * heightScale;
        const lblY = Math.min(topY - 40, 412);
        g.line([p.x, topY - 8, p.x, lblY + 22], P.gold, 1.6, aXL * 0.72, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{${tagLatex[k]}}`, p.x, lblY, 26, 'formula', {
          a: aXL,
          glow: 8,
        });
      });
    }

    // ---- Sample Mean Formula M_n & Exact Sample-Mean Level Line ----
    if (tMnEq > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{M_n} = \\frac{\\textcolor{${P.gold}}{X_1} + \\cdots + \\textcolor{${P.gold}}{X_n}}{n}`,
        1405,
        224,
        38,
        'formula',
        {color: P.white, a: clamp(tMnEq * 1.4), write: tMnEq, glow: 12},
      );
      safeText(g, 'Random Sample Mean', 1405, 294, 23, 'anchor', {
        color: P.gold,
        a: ease(tMnEq) * 0.92,
        weight: 700,
      });
    }

    if (tMnLine > 0.008) {
      const aML = ease(tMnLine);
      const xStart = mix(1760, 160, aML);
      g.line([1760, sampMeanY, xStart, sampMeanY], P.gold, 2.8, aML * 0.90, false, true, false, 10);
      drawFulcrum(g, 1760, sampMeanY + 2, {w: 22, h: 18, color: P.gold, a: aML * 0.95, glow: 10});
      drawCalloutArc(g, [1540, 318], [1748, sampMeanY - 12], {
        bend: -0.14,
        color: P.gold,
        st: 2.0,
        a: aML * 0.78,
        t: tMnLine,
        glow: 6,
      });
    }

    // ---- Closing Synthesis: M_n -> E[X] ----
    if (tBridge > 0.008) {
      const aBr = ease(tBridge);
      drawCalloutArc(g, [1135, 224], [545, 224], {
        bend: -0.14,
        color: P.green,
        st: 2.8,
        a: aBr * 0.88,
        t: tBridge,
        glow: 10,
      });
    }
    if (tGoal > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{M_n} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        960,
        792,
        42,
        'formula',
        {color: P.white, a: clamp(tGoal * 1.4), write: tGoal, glow: 14},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s02: Sample Mean Versus Expected Value
  // frames=3631, speechFrames=3592, holdFrames=0, maxAnimFinish<=3577
  // --------------------------------------------------------------------------
  s02_sample_mean_vs_expectation: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3577)
    const tSpine = onAt(b, 119, 80); // "draws a sharp line between two averages"
    const tLeftMu = onAt(b, 475, 76); // "mu equals E of X"
    const tLeftPop = onAt(b, 600, 84); // "mean across the entire population"
    const tRightMn = onAt(b, 864, 76); // "sample mean M_n"
    const tRightAxis = onAt(b, 983, 84); // "smaller sample of n penguins"
    const tDetPin = onAt(b, 1567, 84); // "fixed deterministic number"
    const tRandVar = onAt(b, 1948, 84); // "M_n is a random variable"
    const tTeam1 = onAt(b, 2213, 68); // "Send two teams to Antarctica"
    const tTeam2 = onAt(b, 2342, 68); // "slightly different value of M_n"
    const tClearTeams = offAt(b, 2495, 48); // clear Team A/B pointers before n-growth
    const tGrowN = onAt(b, 2555, 290); // "As sample size n grows toward infinity ... close to mu" (finishes 2845)
    const tConvQ = onAt(b, 2980, 88); // "what does getting close mean for a random variable"
    const tQ1 = onAt(b, 3041, 56); // "getting close"
    const tQ2 = onAt(b, 3202, 56); // "in what sense"
    const tQ3 = onAt(b, 3286, 56); // "is it true"
    const tCh5 = onAt(b, 3440, 84); // "mission of Chapter Five" (finishes 3524 <= 3577!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Two Deceptively Similar Averages', 960, 58, 35, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // ---- Central Hairline Spine (ZERO boxes!) ----
    if (tSpine > 0.008) {
      const aSp = ease(tSpine);
      const yBot = mix(128, 684, aSp);
      g.line([960, 128, 960, yBot], P.axis, 1.8, aSp * 0.72);
      drawGlowDot(g, 960, 128, 3.6, P.gloss, {a: aSp * 0.85, glow: 6});
      drawGlowDot(g, 960, yBot, 3.6, P.gloss, {a: aSp * 0.85, glow: 6});
    }

    // Identical 1:1 coordinate scales on Left and Right stages: height x in [0.6, 1.4], true mu = 1.00
    const axL = createAxes2D({
      x0: 150,
      x1: 850,
      y0: 538,
      y1: 315,
      xRange: [0.6, 1.4],
      yRange: [0, 3.2],
    });
    const axR = createAxes2D({
      x0: 1070,
      x1: 1770,
      y0: 538,
      y1: 315,
      xRange: [0.6, 1.4],
      yRange: [0, 3.2],
    });
    const muTrue = 1.0;

    // ---- LEFT STAGE: Immovable Deterministic Number mu = E[X] ----
    if (tLeftMu > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{\\mu} = \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, 500, 168, 40, 'formula', {
        color: P.white,
        a: clamp(tLeftMu * 1.4),
        write: tLeftMu,
        glow: 12,
      });
    }

    if (tLeftPop > 0.008) {
      const aL = ease(tLeftPop);
      safeText(g, 'Population Mean', 500, 232, 23, 'gloss', {
        color: P.lightCyan,
        a: aL * 0.9,
        weight: 700,
      });

      // Clean horizontal height axis
      g.line([axL.x0, axL.y0, axL.x1 + 22, axL.y0], P.gloss, 2.2, aL * 0.85, true, true);
      for (const xt of [0.6, 0.8, 1.0, 1.2, 1.4]) {
        const sx = axL.px(xt);
        g.line([sx, axL.y0 - 5, sx, axL.y0 + 5], P.gloss, 1.6, aL * 0.72);
        safeText(g, xt.toFixed(1), sx, xt === muTrue ? axL.y0 + 40 : axL.y0 + 26, 20, 'number', {
          color: xt === muTrue ? P.cyan : P.gloss,
          a: aL * 0.88,
          weight: xt === muTrue ? 700 : 400,
        });
      }

      // Smooth population distribution curve centered at exact mu = 1.00
      const popFn = (x: number) => 0.75 * normalPdf(x, muTrue, 0.145);
      drawShadedUnder(g, axL, popFn, 0.62, 1.38, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.24,
        a: aL,
        lineColor: P.cyan,
        st: 3.0,
        glow: 8,
      });

      // Immovable vertical beacon & fulcrum at mu = 1.00
      const pxMu = axL.px(muTrue);
      g.line([pxMu, axL.y0, pxMu, axL.py(popFn(muTrue)) - 22], P.cyan, 2.4, aL * 0.9, false, false, true, 8);
      drawGlowDot(g, pxMu, axL.y0, 7.2, P.cyan, {a: aL, glow: 14});
      drawFulcrum(g, pxMu, axL.y0 + 3, {w: 22, h: 16, color: P.cyan, a: aL, glow: 10});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pxMu, axL.py(popFn(muTrue)) - 42, 30, 'formula', {
        a: aL,
        glow: 10,
      });
    }

    if (tDetPin > 0.008) {
      const aD = ease(tDetPin);
      const pxMu = axL.px(muTrue);
      drawRing(g, pxMu, axL.y0, mix(26, 17, aD), P.cyan, {st: 2.2, a: aD * 0.9, glow: 10});
      safeText(g, 'Fixed Deterministic Number', 500, 622, 26, 'anchor', {
        color: P.cyan,
        a: aD,
        weight: 700,
      });
      safeText(g, 'Single Constant in Nature', 500, 662, 21, 'gloss', {
        color: P.gloss,
        a: aD * 0.88,
      });
    }

    // ---- RIGHT STAGE: Random Variable M_n (Teams -> Contracting Density n = 5 -> 100) ----
    if (tRightMn > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{M_n} = \\frac{1}{n}\\sum_{i=1}^{n} X_i`,
        1420,
        168,
        36,
        'formula',
        {color: P.white, a: clamp(tRightMn * 1.4), write: tRightMn, glow: 12},
      );
    }

    if (tRightAxis > 0.008) {
      const aR = ease(tRightAxis);
      safeText(g, 'Sample Mean', 1420, 232, 23, 'gloss', {
        color: P.gold,
        a: aR * 0.9,
        weight: 700,
      });

      // Identical 1:1 horizontal height axis with faint cyan target beacon at true mu = 1.00
      g.line([axR.x0, axR.y0, axR.x1 + 22, axR.y0], P.gloss, 2.2, aR * 0.85, true, true);
      for (const xt of [0.6, 0.8, 1.0, 1.2, 1.4]) {
        const sx = axR.px(xt);
        g.line([sx, axR.y0 - 5, sx, axR.y0 + 5], P.gloss, 1.6, aR * 0.72);
        safeText(g, xt.toFixed(1), sx, axR.y0 + 26, 20, 'number', {
          color: xt === muTrue ? P.cyan : P.gloss,
          a: aR * 0.88,
          weight: xt === muTrue ? 700 : 400,
        });
      }
      const rxMu = axR.px(muTrue);
      g.line([rxMu, axR.y0, rxMu, axR.y1 + 8], P.cyan, 1.8, aR * 0.55, false, false, true);
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, rxMu, axR.y1 - 12, 26, 'formula', {a: aR * 0.82});

      // Exact live sampling distribution of M_n as n grows 5 -> 100!
      // sigma_Mn = 0.24 / sqrt(n) -> exact 1:1 variance pinch!
      if (tRandVar > 0.008) {
        const aRV = ease(tRandVar);
        const uGrow = ease(tGrowN);
        // Log-smooth n progression from 5 -> 100
        const nCont = Math.exp(mix(Math.log(5), Math.log(100), uGrow));
        const sigMn = 0.24 / Math.sqrt(nCont); // 0.107 at n=5 -> 0.024 at n=100
        // Smooth scaled peak height so the curve rises dramatically as it narrows (preserving clear readability!)
        const mnFn = (x: number) => {
          const z = (x - muTrue) / sigMn;
          const peak = mix(1.05, 2.95, uGrow);
          return peak * Math.exp(-0.5 * z * z);
        };
        drawShadedUnder(g, axR, mnFn, 0.62, 1.38, P.gold, {
          fill2: P.orange,
          fillAlpha: 0.26,
          a: aRV * mix(0.65, 1.0, uGrow),
          steps: 84,
          lineColor: P.gold,
          st: 3.2,
          glow: 10,
        });

        // Subtle ensemble of random sample-mean dots contracting smoothly toward mu
        const zOffsets = [-1.45, -1.02, -0.68, -0.35, -0.11, 0.16, 0.44, 0.78, 1.15, 1.52];
        zOffsets.forEach((zo, i) => {
          const dotA = aRV * ease(clamp(aRV * 1.4 - i * 0.07));
          if (dotA <= 0.01) return;
          const xv = clamp((muTrue + zo * sigMn - 0.62) / 0.76) * 0.76 + 0.62;
          drawGlowDot(g, axR.px(xv), axR.y0 - 6, 4.6, P.gold, {a: dotA * 0.88, glow: 8});
        });

        safeText(g, 'Random Variable', 1420, 622, 26, 'anchor', {
          color: P.gold,
          a: aRV,
          weight: 700,
        });
        safeText(g, 'Fluctuates Across Samples', 1420, 662, 21, 'gloss', {
          color: P.gloss,
          a: aRV * 0.88,
        });

        // Live sample-size badge n = 5 -> 100 during SEG 08+
        if (tGrowN > 0.008) {
          const aN = ease(clamp(tGrowN * 4.0));
          g.tex(`\\textcolor{${P.gold}}{n = ${Math.round(nCont)}}`, 1675, 326, 30, 'formula', {
            a: aN,
            glow: 10,
          });
        }
      }

      // Two Antarctic expedition teams returning slightly different M_n values (SEG 07)
      if (tTeam1 > 0.008 && tClearTeams > 0.008) {
        const aT1 = ease(tTeam1) * tClearTeams;
        const x1 = axR.px(0.91);
        g.line([x1, axR.y0, x1, axR.y0 - 110], P.gold, 2.6, aT1, false, true, false, 10);
        drawGlowDot(g, x1, axR.y0, 7.2, P.gold, {a: aT1, glow: 14});
        safeText(g, 'Team 1', x1 - 14, axR.y0 - 134, 22, 'anchor', {
          color: P.gold,
          a: aT1,
          weight: 700,
        });
      }
      if (tTeam2 > 0.008 && tClearTeams > 0.008) {
        const aT2 = ease(tTeam2) * tClearTeams;
        const x2 = axR.px(1.11);
        g.line([x2, axR.y0, x2, axR.y0 - 110], P.orange, 2.6, aT2, false, true, false, 10);
        drawGlowDot(g, x2, axR.y0, 7.2, P.orange, {a: aT2, glow: 14});
        safeText(g, 'Team 2', x2 + 16, axR.y0 - 134, 22, 'anchor', {
          color: P.orange,
          a: aT2,
          weight: 700,
        });
      }
    }

    // ---- LOWER SYNTHESIS: The Three Guiding Questions of Chapter 5 ----
    if (tConvQ > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{M_n} \\;\\xrightarrow{\\;\\textcolor{${P.coral}}{?}\\;}\\; \\textcolor{${P.cyan}}{\\mu}`,
        960,
        742,
        40,
        'formula',
        {color: P.white, a: clamp(tConvQ * 1.4), write: tConvQ, glow: 12},
      );
    }
    if (tQ1 > 0.008) {
      safeText(g, '1. What Meaning', 520, 822, 23, 'anchor', {
        color: P.gold,
        a: ease(tQ1),
        weight: 700,
      });
    }
    if (tQ2 > 0.008) {
      safeText(g, '2. In What Sense', 960, 822, 23, 'anchor', {
        color: P.cyan,
        a: ease(tQ2),
        weight: 700,
      });
    }
    if (tQ3 > 0.008) {
      safeText(g, '3. Is It True', 1400, 822, 23, 'anchor', {
        color: P.green,
        a: ease(tQ3),
        weight: 700,
      });
    }
    if (tCh5 > 0.008) {
      const aC5 = ease(tCh5);
      g.line([360, 856, 1560, 856], P.gold, 1.8, aC5 * 0.65, false, false, false, 6);
      drawGlowDot(g, 960, 856, 4.0, P.gold, {a: aC5, glow: 8});
    }
  },

  // --------------------------------------------------------------------------
  // s03: Why Limit Theorems Transform Probability
  // frames=4115, speechFrames=4076, holdFrames=0, maxAnimFinish<=4061
  // --------------------------------------------------------------------------
  s03_why_limit_theorems: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 4061)
    const tPrac = onAt(b, 454, 80); // "first reason is purely practical"
    const tFunnel = onAt(b, 713, 120); // "hard mathematical reassurance ... gets close to the answer"
    const tMiracle = onAt(b, 1153, 88); // "second far deeper mathematical miracle" (phaseSwap!)
    const tZone1 = onAt(b, 1434, 96); // "one or two random variables ... tractable"
    const tPmf = onAt(b, 1823, 76); // "PMF or joint PDF"
    const tZone2 = onAt(b, 2186, 120); // "push ... up to one hundred random variables"
    const tTangle = onAt(b, 2569, 108); // "summing over astronomical index combinations"
    const tWall = onAt(b, 2867, 84); // "intractable computational wall"
    const tZone3 = onAt(b, 3164, 120); // "push even further toward infinity and take limits"
    const tCollapse = onAt(b, 3452, 110); // "collapse into clean simple and deeply useful laws"
    const tSummit = onAt(b, 3762, 96); // "grand reason limit theorems sit at the summit" (finishes 3858 <= 4061!)

    const [pracOut, landIn] = phaseSwap(tMiracle);

    // ---- Top Minimalist Header ----
    safeText(g, 'Why Limit Theorems Matter', 960, 58, 35, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });

    // ---- PHASE 1: Reason 1 — Practical Sampling Reassurance (clears cleanly via phaseSwap) ----
    if (tPrac > 0.008 && pracOut > 0.008) {
      const aP = ease(tPrac) * pracOut;
      safeText(g, 'Reason 1  ·  Sampling Reassurance', 960, 146, 26, 'anchor', {
        color: P.gold,
        a: aP,
        weight: 700,
      });

      // Living funnel of golden sample-mean paths converging onto cyan true answer
      const xStart = 280;
      const xEnd = 1640;
      const cy = 448;
      const uF = ease(tFunnel);
      const xTip = mix(xStart + 80, xEnd, uF);

      // True target line
      g.line([xStart, cy, xEnd, cy], P.cyan, 2.4, aP * 0.85, false, true, true, 8);
      drawGlowDot(g, xEnd, cy, 8.5, P.cyan, {a: aP, glow: 14});
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, xEnd + 40, cy, 34, 'formula', {a: aP, glow: 10});

      // Upper & lower emerald error envelopes pinching toward mu
      const upPts: Point[] = [];
      const loPts: Point[] = [];
      for (let i = 0; i <= 56; i++) {
        const u = i / 56;
        const x = mix(xStart, xTip, u);
        const spread = 185 / (1 + 5.2 * u);
        upPts.push([x, cy - spread]);
        loPts.push([x, cy + spread]);
      }
      if (uF > 0.02) {
        g.poly([...upPts, ...[...loPts].reverse()], {
          fill: P.green,
          fillAlpha: 0.14 * uF,
          st: 0,
          a: aP,
          main: false,
        });
        g.path(upPts, P.green, 2.4, aP * uF * 0.88, true, false, 8);
        g.path(loPts, P.green, 2.4, aP * uF * 0.88, true, false, 8);

        // Five golden sample trajectories oscillating inside and funneling tightly to mu
        for (let k = 0; k < 5; k++) {
          const pts: Point[] = [];
          const sign = k % 2 === 0 ? 1 : -1;
          const freq = 2.4 + k * 0.65;
          const amp = 148 * (0.45 + 0.14 * k);
          for (let i = 0; i <= 60; i++) {
            const u = i / 60;
            const x = mix(xStart, xTip, u);
            const y = cy + (sign * amp * Math.sin(u * Math.PI * freq + k * 0.9)) / (1 + 6.5 * u);
            pts.push([x, y]);
          }
          g.path(pts, P.gold, 2.2, aP * uF * 0.72, false, false, 6);
        }

        g.tex(
          `\\textcolor{${P.gold}}{M_n} \\;\\approx\\; \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
          960,
          712,
          40,
          'formula',
          {color: P.white, a: aP * clamp(tFunnel * 1.4), write: tFunnel, glow: 12},
        );
      }
    }

    // ---- PHASE 2: Reason 2 — The Complexity Landscape (n=1,2 -> n=100 Wall -> n->inf Simplicity!) ----
    if (landIn > 0.008) {
      safeText(g, 'Reason 2  ·  The Simplification Miracle', 960, 126, 25, 'anchor', {
        color: P.cyan,
        a: landIn,
        weight: 700,
      });

      const ax = createAxes2D({
        x0: 170,
        x1: 1750,
        y0: 668,
        y1: 210,
        xRange: [0, 1],
        yRange: [0, 1.05],
      });

      // Clean axes
      g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], P.gloss, 2.2, landIn * 0.85, true, true);
      g.line([ax.x0, ax.y0, ax.x0, ax.y1 - 14], P.gloss, 2.2, landIn * 0.85, true, true);
      safeText(g, 'Complexity', ax.x0, ax.y1 - 36, 20, 'gloss', {
        color: P.gloss,
        a: landIn * 0.86,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gloss}}{n}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: landIn * 0.9});

      // Zone 1: n = 1, 2 (calm emerald tractable plain, u in [0, 0.28])
      if (tZone1 > 0.008) {
        const u1 = ease(tZone1);
        const uEnd1 = mix(0.01, 0.28, u1);
        drawShadedUnder(g, ax, s03Complexity, 0, uEnd1, P.green, {
          fillAlpha: 0.24,
          a: landIn * u1,
          steps: 32,
          lineColor: P.green,
          st: 3.6,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.green}}{n = 1, 2}`, ax.px(0.13), 720, 30, 'formula', {a: landIn * u1, glow: 8});
        safeText(g, 'Tractable', ax.px(0.13), 768, 24, 'anchor', {
          color: P.green,
          a: landIn * u1,
          weight: 700,
        });

        // Clean mini discrete PMF + joint contour ellipse hovering above the calm plain
        if (tPmf > 0.008) {
          const aPmf = landIn * ease(tPmf);
          const bx0 = 265;
          const by0 = 496;
          g.line([bx0, by0, bx0 + 185, by0], P.axis, 1.8, aPmf * 0.8);
          const barHs = [42, 78, 102, 68, 34];
          barHs.forEach((h, i) => {
            const x = bx0 + 22 + i * 35;
            drawPolyBar(g, x, 18, by0, by0 - h * aPmf, P.green, {
              fill2: P.cyan,
              fillAlpha: 0.40,
              a: aPmf,
              st: 1.6,
              glow: 6,
            });
          });
          safeText(g, 'Exact PMF / PDF', bx0 + 92, 354, 22, 'anchor', {
            color: P.lightCyan,
            a: aPmf,
            weight: 700,
          });
        }
      }

      // Zone 2: n = 100 (soaring coral intractable mountain, u in [0.28, 0.68])
      if (tZone2 > 0.008) {
        const u2 = ease(tZone2);
        const uEnd2 = mix(0.285, 0.68, u2);
        drawShadedUnder(g, ax, s03Complexity, 0.28, uEnd2, P.coral, {
          fill2: P.orange,
          fillAlpha: 0.26,
          a: landIn * u2,
          steps: 44,
          lineColor: P.coral,
          st: 3.8,
          glow: 12,
        });
        g.tex(`\\textcolor{${P.coral}}{n = 100}`, ax.px(0.50), 720, 30, 'formula', {a: landIn * u2, glow: 8});

        // Combinatorial web of criss-crossing index filaments inside the mountain peak
        if (tTangle > 0.008) {
          const aT = landIn * ease(tTangle);
          const cx = ax.px(0.50);
          const cy = 472;
          const nodes: Point[] = [];
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2 + 0.2;
            const rx = 115 + (k % 2) * 32;
            const ry = 76 + ((k + 1) % 2) * 20;
            nodes.push([cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry]);
          }
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 2; j < nodes.length; j += 2) {
              g.line(
                [nodes[i][0], nodes[i][1], nodes[j][0], nodes[j][1]],
                P.coral,
                1.3,
                aT * 0.42,
                false,
                false,
                false,
                4,
              );
            }
            drawGlowDot(g, nodes[i][0], nodes[i][1], 3.8, P.orange, {a: aT * 0.85, glow: 6});
          }
          g.tex(
            `\\sum_{x_1}\\!\\cdots\\!\\sum_{x_{100}}`,
            cx,
            196,
            30,
            'formula',
            {color: P.coral, a: landIn * clamp(tTangle * 1.4), write: tTangle, glow: 10},
          );
        }

        if (tWall > 0.008) {
          const aW = landIn * ease(tWall);
          safeText(g, 'Computational Wall', ax.px(0.50), 768, 24, 'anchor', {
            color: P.coral,
            a: aW,
            weight: 700,
          });
        }
      }

      // Zone 3: n -> infinity (radiant gold crystalline valley, u in [0.68, 1.0])
      if (tZone3 > 0.008) {
        const u3 = ease(tZone3);
        const uEnd3 = mix(0.685, 1.0, u3);
        drawShadedUnder(g, ax, s03Complexity, 0.68, uEnd3, P.gold, {
          fill2: P.green,
          fillAlpha: 0.26,
          a: landIn * u3,
          steps: 36,
          lineColor: P.gold,
          st: 3.8,
          glow: 12,
        });
        g.tex(`\\textcolor{${P.gold}}{n \\to \\infty}`, ax.px(0.87), 720, 30, 'formula', {
          a: landIn * u3,
          glow: 10,
        });

        // Crystalline limiting law curve blooming effortlessly above the golden valley
        if (tCollapse > 0.008) {
          const aCol = landIn * ease(tCollapse);
          drawCalloutArc(g, [ax.px(0.58), 268], [ax.px(0.85), 392], {
            bend: -0.22,
            color: P.gold,
            st: 2.6,
            a: aCol * 0.88,
            t: tCollapse,
            glow: 10,
          });

          const axBell = createAxes2D({
            x0: 1410,
            x1: 1690,
            y0: 518,
            y1: 378,
            xRange: [-3.2, 3.2],
            yRange: [0, 0.45],
          });
          g.line([axBell.x0, axBell.y0, axBell.x1, axBell.y0], P.axis, 1.6, aCol * 0.72);
          drawShadedUnder(g, axBell, (x) => normalPdf(x, 0, 1), -3.1, 3.1, P.gold, {
            fill2: P.green,
            fillAlpha: 0.30,
            a: aCol,
            lineColor: P.gold,
            st: 3.4,
            glow: 12,
          });
          safeText(g, 'Clean Limit Laws', ax.px(0.87), 768, 24, 'anchor', {
            color: P.gold,
            a: aCol,
            weight: 700,
          });
        }
      }

      if (tSummit > 0.008) {
        const aSum = ease(tSummit);
        g.line([540, 804, 1380, 804], P.gold, 1.6, aSum * 0.58, false, false, false, 6);
        safeText(g, 'Complexity Collapses in the Limit', 960, 842, 26, 'anchor', {
          color: P.gold,
          a: aSum,
          weight: 700,
        });
      }
    }
  },

  // --------------------------------------------------------------------------
  // s04: Roadmap and Weak Versus Strong Laws
  // frames=3035, speechFrames=2996, holdFrames=0, maxAnimFinish<=2981
  // --------------------------------------------------------------------------
  s04_lecture_roadmap_weak_vs_strong: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 2981)
    const tBridge = onAt(b, 211, 88); // "five step bridge across Chapter Five"
    const tDig1 = onAt(b, 426, 76); // "first digression on tail inequalities"
    const tNode1 = onAt(b, 740, 72); // "Markov's inequality"
    const tEdge12 = onAt(b, 850, 64); // "turn it immediately into"
    const tNode2 = onAt(b, 923, 72); // "Chebyshev's inequality"
    const tEdge23 = onAt(b, 1086, 68); // "second digression"
    const tNode3 = onAt(b, 1135, 76); // "defines convergence for random variables"
    const tCombine = onAt(b, 1444, 88); // "Combining Chebyshev with that definition"
    const tNode4 = onAt(b, 1601, 84); // "sample mean M_n converges to mu"
    const tWlln = onAt(b, 1820, 76); // "Weak Law of Large Numbers"
    const tStrong = onAt(b, 2144, 110); // "Strong Law of Large Numbers ... more abstract"
    const tDimStrong = onAt(b, 2544, 92); // "leave the Strong Law aside today and master the Weak Law"
    const tEdge45 = onAt(b, 2809, 64); // "put it to work on a real poll"
    const tNode5 = onAt(b, 2845, 96); // "real poll and gateway to Central Limit Theorem" (finishes 2941 <= 2981!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Lecture 19 Roadmap', 960, 56, 35, 'anchor', {
      color: P.white,
      a: intro,
      weight: 700,
    });
    if (tBridge > 0.008) {
      safeText(g, 'Chapter 5  ·  Five-Step Bridge', 960, 106, 23, 'gloss', {
        color: P.gold,
        a: ease(tBridge) * 0.92,
        weight: 700,
      });
    }

    // Five luminous stepping-stone star-nodes (zero flowchart boxes!)
    const nodes: readonly Point[] = [
      [220, 540], // 1. Markov
      [590, 476], // 2. Chebyshev
      [960, 454], // 3. Conv. in Prob.
      [1330, 476], // 4. WLLN
      [1700, 540], // 5. Polling & CLT
    ];

    // Faint starlight constellation guide arc
    if (tBridge > 0.008) {
      const aBr = ease(tBridge);
      g.bezier(nodes[0], [640, 412], [1280, 412], nodes[4], P.axis, {
        st: 1.8,
        a: aBr * 0.42,
        t: tBridge,
        dashed: true,
      });
      nodes.forEach((pt, idx) => {
        const na = aBr * ease(clamp(tBridge * 1.4 - idx * 0.14));
        if (na > 0.01) drawRing(g, pt[0], pt[1], 11, P.axis, {st: 1.4, a: na * 0.5});
      });
    }

    // Digression 1 brace under nodes 1-2
    if (tDig1 > 0.008) {
      const aD1 = ease(tDig1);
      drawBrace(g, 165, 645, 650, {dir: 'down', depth: 16, color: P.cyan, st: 2.0, a: aD1 * 0.85, glow: 6});
      safeText(g, 'Digression 1  ·  Tail Bounds', 405, 706, 22, 'anchor', {
        color: P.cyan,
        a: aD1,
        weight: 700,
      });
    }

    // Node 1: Markov
    if (tNode1 > 0.008) {
      const a1 = ease(tNode1);
      drawRing(g, nodes[0][0], nodes[0][1], 24, P.gold, {st: 2.4, a: a1 * 0.85, glow: 10});
      drawGlowDot(g, nodes[0][0], nodes[0][1], 9.0, P.gold, {a: a1, glow: 14});
      safeText(g, 'Markov', nodes[0][0], nodes[0][1] + 54, 26, 'anchor', {color: P.gold, a: a1, weight: 700});
      g.tex(`\\frac{\\mathbb{E}[X]}{a}`, nodes[0][0], nodes[0][1] - 66, 26, 'formula', {
        color: P.lightCyan,
        a: a1 * 0.92,
        glow: 6,
      });
    }

    // Arc 1 -> 2 & Node 2: Chebyshev
    if (tEdge12 > 0.008) {
      drawCalloutArc(g, [nodes[0][0] + 28, nodes[0][1] - 8], [nodes[1][0] - 28, nodes[1][1] + 2], {
        bend: -0.18,
        color: P.gold,
        st: 2.8,
        a: ease(tEdge12),
        t: tEdge12,
        glow: 10,
      });
    }
    if (tNode2 > 0.008) {
      const a2 = ease(tNode2);
      drawRing(g, nodes[1][0], nodes[1][1], 24, P.gold, {st: 2.4, a: a2 * 0.85, glow: 10});
      drawGlowDot(g, nodes[1][0], nodes[1][1], 9.0, P.gold, {a: a2, glow: 14});
      safeText(g, 'Chebyshev', nodes[1][0], nodes[1][1] + 66, 26, 'anchor', {color: P.gold, a: a2, weight: 700});
      g.tex(`\\frac{\\sigma^2}{c^2}`, nodes[1][0], nodes[1][1] - 66, 26, 'formula', {
        color: P.lightCyan,
        a: a2 * 0.92,
        glow: 6,
      });
    }

    // Arc 2 -> 3 & Node 3: Convergence in Probability
    if (tEdge23 > 0.008) {
      drawCalloutArc(g, [nodes[1][0] + 28, nodes[1][1] - 4], [nodes[2][0] - 28, nodes[2][1]], {
        bend: -0.16,
        color: P.cyan,
        st: 2.6,
        a: ease(tEdge23),
        t: tEdge23,
        glow: 8,
      });
      drawBrace(g, 835, 1085, 650, {dir: 'down', depth: 16, color: P.cyan, st: 2.0, a: ease(tEdge23) * 0.85, glow: 6});
      safeText(g, 'Digression 2', 960, 706, 22, 'anchor', {color: P.cyan, a: ease(tEdge23), weight: 700});
    }
    if (tNode3 > 0.008) {
      const a3 = ease(tNode3);
      drawRing(g, nodes[2][0], nodes[2][1], 24, P.cyan, {st: 2.4, a: a3 * 0.85, glow: 10});
      drawGlowDot(g, nodes[2][0], nodes[2][1], 9.0, P.cyan, {a: a3, glow: 14});
      safeText(g, 'Conv. in Prob.', nodes[2][0], nodes[2][1] + 54, 25, 'anchor', {
        color: P.cyan,
        a: a3,
        weight: 700,
      });
      g.tex(`Y_n \\xrightarrow{\\;P\\;} a`, nodes[2][0], nodes[2][1] - 64, 26, 'formula', {
        color: P.lightCyan,
        a: a3 * 0.94,
        glow: 8,
      });
    }

    // Combining Chebyshev + Conv. in Prob. -> Node 4 (Weak Law of Large Numbers)
    if (tCombine > 0.008) {
      const aC = ease(tCombine);
      // Lower sweeping synthesis arc from Chebyshev directly into WLLN (clears all labels cleanly!)
      g.bezier(
        [nodes[1][0] + 28, nodes[1][1] + 6],
        [755, 588],
        [1155, 576],
        [nodes[3][0] - 32, nodes[3][1] + 4],
        P.green,
        {
          st: 2.6,
          a: aC * 0.86,
          t: tCombine,
          arrow: true,
          glow: 10,
        },
      );
      // Direct bridge from Conv. in Prob. into WLLN
      drawCalloutArc(g, [nodes[2][0] + 28, nodes[2][1]], [nodes[3][0] - 32, nodes[3][1] - 2], {
        bend: -0.14,
        color: P.green,
        st: 2.8,
        a: aC,
        t: tCombine,
        glow: 10,
      });
    }

    if (tNode4 > 0.008) {
      const a4 = ease(tNode4);
      const focusBoost = ease(tDimStrong);
      drawRing(g, nodes[3][0], nodes[3][1], mix(28, 38, focusBoost), P.green, {
        st: 2.8,
        a: a4 * (0.82 + 0.18 * focusBoost),
        glow: 14,
      });
      drawRing(g, nodes[3][0], nodes[3][1], mix(38, 50, focusBoost), P.gold, {
        st: 1.6,
        a: a4 * (0.45 + 0.45 * focusBoost),
        glow: 8,
      });
      drawGlowDot(g, nodes[3][0], nodes[3][1], 11, P.green, {a: a4, glow: 16});

      g.tex(
        `\\textcolor{${P.gold}}{M_n} \\xrightarrow{\\;P\\;} \\textcolor{${P.cyan}}{\\mu}`,
        nodes[3][0],
        nodes[3][1] + 140,
        30,
        'formula',
        {color: P.white, a: clamp(tNode4 * 1.4), write: tNode4, glow: 10},
      );
      if (tWlln > 0.008) {
        safeText(g, 'Weak Law (WLLN)', nodes[3][0], nodes[3][1] + 88, 27, 'anchor', {
          color: P.green,
          a: ease(tWlln),
          weight: 700,
        });
      }
    }

    // Ghost Upper Trail: Strong Law of Large Numbers (§5.5) -> softens smoothly aside!
    if (tStrong > 0.008) {
      const aS = ease(tStrong) * mix(1.0, 0.28, ease(tDimStrong));
      const strongPt: Point = [1330, 232];
      g.bezier([nodes[2][0] + 28, nodes[2][1] - 12], [1105, 376], [1190, 242], [strongPt[0] - 26, strongPt[1] + 4], P.purple, {
        st: 2.2,
        a: aS * 0.85,
        t: tStrong,
        dashed: true,
        glow: 8,
      });
      drawRing(g, strongPt[0], strongPt[1], 20, P.purple, {st: 2.0, a: aS * 0.82, glow: 8});
      drawGlowDot(g, strongPt[0], strongPt[1], 7.0, P.purple, {a: aS, glow: 10});
      safeText(g, 'Strong Law', strongPt[0], strongPt[1] - 44, 24, 'anchor', {
        color: P.purple,
        a: aS,
        weight: 700,
      });
      safeText(g, '§ 5.5  ·  More Abstract', strongPt[0], strongPt[1] + 44, 20, 'gloss', {
        color: P.purple,
        a: aS * 0.9,
      });
    }

    // Arc 4 -> 5 & Node 5: Polling & Central Limit Theorem
    if (tEdge45 > 0.008) {
      drawCalloutArc(g, [nodes[3][0] + 30, nodes[3][1] + 4], [nodes[4][0] - 28, nodes[4][1] - 8], {
        bend: -0.18,
        color: P.gold,
        st: 2.8,
        a: ease(tEdge45),
        t: tEdge45,
        glow: 10,
      });
    }
    if (tNode5 > 0.008) {
      const a5 = ease(tNode5);
      drawRing(g, nodes[4][0], nodes[4][1], 24, P.gold, {st: 2.4, a: a5 * 0.88, glow: 10});
      drawGlowDot(g, nodes[4][0], nodes[4][1], 9.0, P.gold, {a: a5, glow: 14});
      safeText(g, 'Polling & CLT', nodes[4][0], nodes[4][1] + 54, 26, 'anchor', {
        color: P.gold,
        a: a5,
        weight: 700,
      });

      // Tiny radiant Gaussian bell preview hovering cleanly above node 5
      const axMini = createAxes2D({
        x0: nodes[4][0] - 78,
        x1: nodes[4][0] + 78,
        y0: nodes[4][1] - 48,
        y1: nodes[4][1] - 118,
        xRange: [-3, 3],
        yRange: [0, 0.45],
      });
      drawShadedUnder(g, axMini, (x) => normalPdf(x, 0, 1), -2.9, 2.9, P.gold, {
        fill2: P.green,
        fillAlpha: 0.28,
        a: a5,
        steps: 40,
        lineColor: P.gold,
        st: 2.6,
        glow: 8,
      });
    }

    // Subtle focus summary line cleanly above y = 865
    if (tDimStrong > 0.008) {
      const aBot = ease(tDimStrong);
      g.line([590, 774, 1330, 774], P.green, 1.8, aBot * 0.62, false, false, false, 6);
      safeText(g, "Today's Core Focus  ·  Weak Law of Large Numbers", 960, 818, 25, 'anchor', {
        color: P.green,
        a: aBot,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s05: Setting Up Markov's Inequality
  // frames=3659, speechFrames=3620, holdFrames=0, maxAnimFinish<=3605
  // --------------------------------------------------------------------------
  s05_markov_nonnegative_setup: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3605)
    const tTitle = onAt(b, 192, 68); // "Markov's inequality"
    const tAxis = onAt(b, 404, 80); // "requires one strict non negotiable condition"
    const tNonneg = onAt(b, 722, 92); // "always be nonnegative ... >= 0"
    const tCondTex = onAt(b, 839, 76); // "values greater than or equal to zero"
    const tEx1 = onAt(b, 1001, 48); // "penguin heights"
    const tEx2 = onAt(b, 1067, 48); // "waiting times"
    const tEx3 = onAt(b, 1115, 48); // "squared errors"
    const tClearEx = offAt(b, 1600, 48); // clear examples softly before definition sum
    const tStems = onAt(b, 1391, 96); // "takes X to be discrete"
    const tContGhost = windowAt(b, 1498, 1660, 40, 44); // "integrals give identical continuous proof"
    const tDefEq = onAt(b, 1741, 108); // "definition of expectation E[X] = sum x p_X(x)"
    const tFactors = onAt(b, 2320, 84); // "every term x p_X(x) is nonnegative"
    const tDropA = onAt(b, 2633, 96); // "drop a glowing vertical threshold at positive constant a"
    const tALbl = onAt(b, 2798, 60); // "positive constant a"
    const tSplit = onAt(b, 2956, 96); // "splits the nonnegative axis cleanly into two zones"
    const tZoneLeft = onAt(b, 3150, 64); // "below a"
    const tZoneRight = onAt(b, 3224, 68); // "at or above a"
    const tReady = onAt(b, 3377, 92); // "two elementary bounds" (finishes 3469 <= 3605!)

    // ---- Top Minimalist Header ----
    safeText(g, 'Digression 1  ·  § 5.1', 960, 56, 22, 'gloss', {
      color: P.gloss,
      a: intro * 0.9,
      weight: 700,
    });
    if (tTitle > 0.008) {
      safeText(g, "Markov's Inequality: Setup", 960, 104, 36, 'anchor', {
        color: P.gold,
        a: ease(tTitle),
        weight: 700,
      });
    }

    // ---- Exact 1:1 Nonnegative Half-Line Coordinate Stage (x in [-3, 9]) ----
    const ax = createAxes2D({
      x0: 180,
      x1: 1740,
      y0: 575,
      y1: 350,
      xRange: [-3, 9],
      yRange: [0, 0.25],
    });
    const xZero = ax.px(0); // 570
    const xA = ax.px(MARKOV_A); // 1090

    if (tAxis > 0.008) {
      const aAx = ease(tAxis);
      const uNN = ease(tNonneg);
      // Negative ray dims to muted slate; nonnegative ray glows luminous cyan
      g.line([ax.x0, ax.y0, xZero, ax.y0], P.axis, 2.4, aAx * mix(0.85, 0.40, uNN));
      g.line([xZero, ax.y0, ax.x1 + 16, ax.y0], P.cyan, 2.8, aAx * mix(0.65, 0.96, uNN), true, true, false, 8 * uNN);

      // Integer ticks along the axis
      for (const xt of [-2, -1, 0, 2, 4, 6, 8]) {
        const sx = ax.px(xt);
        const isNeg = xt < 0;
        const tA = aAx * (isNeg ? mix(0.75, 0.34, uNN) : 0.88);
        g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], isNeg ? P.axis : P.gloss, 1.8, tA);
        if (xt !== MARKOV_A || tALbl < 0.15) {
          const hideA = xt === MARKOV_A ? 1 - ease(clamp(tALbl * 2)) : 1;
          if (hideA > 0.02) {
            safeText(g, String(xt), sx, ax.y0 + 28, 21, 'number', {
              color: xt === 0 ? P.white : isNeg ? P.axis : P.gloss,
              a: tA * hideA,
              weight: xt === 0 ? 700 : 400,
            });
          }
        }
      }
      g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: aAx * 0.9});
    }

    // Strict barrier at x = 0 & dimmed forbidden negative half-line
    if (tNonneg > 0.008) {
      const aN = ease(tNonneg);
      const yBarTop = mix(ax.y0, 344, aN);
      g.line([xZero, ax.y0 + 10, xZero, yBarTop], P.white, 2.6, aN * 0.92, false, true, false, 8);
      drawGlowDot(g, xZero, ax.y0, 6.0, P.white, {a: aN, glow: 10});

      // Subtle dark-coral forbidden wash on x < 0
      g.poly(
        [
          [ax.x0, ax.y0],
          [ax.x0, 368],
          [xZero - 2, 368],
          [xZero - 2, ax.y0],
        ],
        {fill: P.coral, fillAlpha: 0.065 * aN, st: 0, a: aN, main: false},
      );
      drawCross(g, (ax.x0 + xZero) * 0.5, 456, 20, P.coral, {st: 3.0, a: aN * 0.72, glow: 8});
      g.tex(`\\textcolor{${P.coral}}{x < 0}`, (ax.x0 + xZero) * 0.5, 510, 26, 'formula', {
        a: aN * 0.80,
      });
    }

    // Condition badge X >= 0 (upper left) + three non-negative examples
    if (tCondTex > 0.008) {
      g.tex(`\\textcolor{${P.cyan}}{X \\ge 0}`, 415, 212, 46, 'formula', {
        a: clamp(tCondTex * 1.4),
        write: tCondTex,
        glow: 12,
      });
    }
    if (tClearEx > 0.008) {
      if (tEx1 > 0.008) {
        safeText(g, 'Heights', 225, 282, 21, 'gloss', {color: P.lightCyan, a: ease(tEx1) * tClearEx});
      }
      if (tEx2 > 0.008) {
        safeText(g, 'Wait Times', 415, 282, 21, 'gloss', {color: P.lightCyan, a: ease(tEx2) * tClearEx});
      }
      if (tEx3 > 0.008) {
        safeText(g, 'Squared Errors', 618, 282, 21, 'gloss', {color: P.lightCyan, a: ease(tEx3) * tClearEx});
      }
    }

    // Discrete Probability Stems p_X(x) on x >= 0 (smooth cyan -> coral crossfade on right tail!)
    if (tStems > 0.008) {
      const uSt = ease(tStems);
      const [cyanTail, coralTail] = crossfade(tSplit);

      // Translucent coral wash behind right tail zone x >= a at SEG 09-10
      if (tSplit > 0.008) {
        const aZone = ease(tSplit) * mix(0.08, 0.14, ease(tReady));
        g.poly(
          [
            [xA, ax.y0],
            [xA, 355],
            [ax.x1, 355],
            [ax.x1, ax.y0],
          ],
          {fill: P.coral, fillAlpha: aZone, st: 0, a: ease(tSplit), main: false},
        );
      }

      MARKOV_STEMS.forEach((s, i) => {
        const prog = ease(clamp(uSt * 1.45 - i * 0.08));
        if (prog <= 0.01) return;
        const sx = ax.px(s.x);
        const sy = ax.py(s.p * prog);
        const isTail = s.x >= MARKOV_A;

        if (!isTail) {
          g.line([sx, ax.y0, sx, sy], P.cyan, 4.4, prog * 0.94, false, true, false, 8);
          drawGlowDot(g, sx, sy, 6.8, P.cyan, {a: prog, glow: 12});
        } else {
          if (cyanTail > 0.01) {
            g.line([sx, ax.y0, sx, sy], P.cyan, 4.4, prog * cyanTail * 0.94, false, true, false, 8);
            drawGlowDot(g, sx, sy, 6.8, P.cyan, {a: prog * cyanTail, glow: 12});
          }
          if (coralTail > 0.01) {
            g.line([sx, ax.y0, sx, sy], P.coral, 4.8, prog * coralTail * 0.98, false, true, false, 12);
            drawGlowDot(g, sx, sy, 7.4, P.coral, {a: prog * coralTail, glow: 14});
          }
        }
      });

      // Continuous integral ghost curve during SEG 05
      if (tContGhost > 0.008) {
        const contFn = (x: number) => (x < 0 ? 0 : 0.215 * (x / 1.8) * Math.exp(1 - x / 1.8));
        drawCurve2D(g, ax, contFn, {
          xMin: 0,
          xMax: 8.8,
          color: P.lightCyan,
          st: 2.4,
          a: tContGhost * 0.72,
          dashed: true,
          glow: 6,
        });
      }
    }

    // Upper-Right Expectation Definition Formula
    if (tDefEq > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathbb{E}[X]} = \\sum_{x \\ge 0} x\\,p_X(x)`,
        1225,
        212,
        40,
        'formula',
        {color: P.white, a: clamp(tDefEq * 1.4), write: tDefEq, glow: 12},
      );
    }
    if (tFactors > 0.008) {
      g.tex(
        `x \\ge 0,\\; p_X(x) \\ge 0 \\;\\Longrightarrow\\; \\textcolor{${P.green}}{x\\,p_X(x) \\ge 0}`,
        1225,
        296,
        27,
        'formula',
        {color: P.gloss, a: clamp(tFactors * 1.4), write: tFactors, glow: 8},
      );
    }

    // Glowing Vertical Golden Threshold Laser at a = 4.0 > 0
    if (tDropA > 0.008) {
      const uA = ease(tDropA);
      const yCur = mix(336, ax.y0 + 12, uA);
      g.line([xA, 336, xA, yCur], P.gold, 3.6, uA, false, true, false, 14);
      if (uA > 0.75) {
        drawGlowDot(g, xA, ax.y0, 7.5, P.gold, {a: ease((uA - 0.75) / 0.25), glow: 14});
      }
    }
    if (tALbl > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{a > 0}`, xA, ax.y0 + 34, 30, 'formula', {
        a: clamp(tALbl * 1.4),
        write: tALbl,
        glow: 10,
      });
    }

    // Two Clean Partition Braces below axis: 0 <= x < a (cyan) & x >= a (coral)
    if (tZoneLeft > 0.008) {
      const aZL = ease(tZoneLeft);
      drawBrace(g, xZero + 8, xA - 18, 650, {dir: 'down', depth: 16, color: P.cyan, st: 2.2, a: aZL, glow: 6});
      g.tex(`\\textcolor{${P.cyan}}{0 \\le x < a}`, (xZero + xA) * 0.5, 710, 28, 'formula', {
        a: aZL,
        glow: 8,
      });
    }
    if (tZoneRight > 0.008) {
      const aZR = ease(tZoneRight);
      drawBrace(g, xA + 18, ax.x1 - 8, 650, {dir: 'down', depth: 16, color: P.coral, st: 2.2, a: aZR, glow: 8});
      g.tex(`\\textcolor{${P.coral}}{x \\ge a}`, (xA + ax.x1) * 0.5, 710, 28, 'formula', {
        a: aZR,
        glow: 10,
      });
    }

    if (tReady > 0.008) {
      const aRd = ease(tReady);
      g.line([620, 774, 1300, 774], P.gold, 1.6, aRd * 0.6, false, false, false, 6);
      safeText(g, 'Two Elementary Bounds  →  Markov Tail Inequality', 960, 818, 25, 'anchor', {
        color: P.gold,
        a: aRd,
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s06: Proof and Meaning of Markov's Inequality (Exact Geometric Area Proof!)
  // frames=3854, speechFrames=3815, holdFrames=0, maxAnimFinish<=3800
  // --------------------------------------------------------------------------
  s06_markov_proof_steps: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3800)
    const tFullSum = onAt(b, 37, 84); // "full expectation sum running across all nonnegative x"
    const tDropLeft = onAt(b, 337, 112); // "Step one: throw away every term strictly below a"
    const tStep1Eq = onAt(b, 503, 96); // "summing only over x >= a"
    const tNegWarn = windowAt(b, 1256, 1565, 48, 52); // "if X could be negative ... breaks the proof"
    const tFloorLine = onAt(b, 1787, 84); // "Step two: every x satisfies x >= a"
    const tTrimTop = onAt(b, 2014, 116); // "Replacing each x with lower floor a"
    const tStep2Eq = onAt(b, 2166, 96); // "sum a times p_X(x) over x >= a"
    const tFactor = onAt(b, 2522, 92); // "Factor constant a outside the summation"
    const tStep3Eq = onAt(b, 2550, 84); // "= a sum_{x >= a} p_X(x)"
    const tProbSwap = onAt(b, 2755, 88); // "= a P(X >= a)" (phaseSwap!)
    const tFinalLock = onAt(b, 3094, 108); // "Dividing by positive a locks Markov's inequality"
    const tTakeaway = onAt(b, 3536, 96); // "small expected value -> small right tail" (finishes 3632 <= 3800!)

    const [sumProbOut, probIn] = phaseSwap(tProbSwap);

    // ---- Top Minimalist Header ----
    safeText(g, "Proof of Markov's Inequality", 960, 56, 36, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // ---- LEFT STAGE: Exact 1:1 Area-Moment Proof (bar width ~ p_X(x), bar height = x!) ----
    // Each bar area = width * height = p_X(x) * x => total area = E[X] = 3.018!
    const ax = createAxes2D({
      x0: 148,
      x1: 990,
      y0: 616,
      y1: 214,
      xRange: [-1.4, 8.8],
      yRange: [0, 8.6],
    });
    const yZero = ax.py(0); // 616
    const yFloorA = ax.py(MARKOV_A); // exact y for height a = 4.0!
    const xZero = ax.px(0);
    const xA = ax.px(MARKOV_A);

    if (tFullSum > 0.008) {
      const aG = ease(tFullSum);
      const uDrop = ease(tDropLeft);
      const uFloor = ease(tFloorLine);
      const uTrim = ease(tTrimTop);
      const uFac = ease(tFactor);

      // Clean 2D axes (horizontal: outcome x, vertical: weight lever height x)
      g.line([ax.x0, yZero, ax.x1 + 16, yZero], P.gloss, 2.2, aG * 0.85, true, true);
      g.line([xZero, yZero + 68 * tNegWarn, xZero, ax.y1 - 14], P.gloss, 2.2, aG * 0.85, true, true);
      g.tex(`\\textcolor{${P.gloss}}{x}`, ax.x1 + 34, yZero, 24, 'formula', {a: aG * 0.9});
      safeText(g, 'Value Height', xZero, ax.y1 - 36, 20, 'gloss', {color: P.gloss, a: aG * 0.85, weight: 700});

      // Threshold vertical guide at x = a
      g.line([xA, yZero + 8, xA, ax.y1 + 10], P.gold, 2.2, aG * 0.72, false, false, true, 6);
      g.tex(`\\textcolor{${P.gold}}{a}`, xA, yZero + 30, 26, 'formula', {a: aG, glow: 8});
      safeText(g, '0', xZero + 18, yZero + 30, 21, 'number', {color: P.gloss, a: aG * 0.88});

      // Bar pixel width scale: p = 0.22 -> ~58px (exact 1:1 proportionality to p_X(x)!)
      const pWidthPx = 285;

      // Compute packed x-centers for the 4 right-tail bars when factoring a outside!
      const tailStems = MARKOV_STEMS.filter((s) => s.x >= MARKOV_A);
      const totalTailW = tailStems.reduce((acc, s) => acc + s.p * pWidthPx, 0);
      const packStartX = xA + 44;
      let cursorX = packStartX;
      const packedCenters: number[] = [];
      for (const ts of tailStems) {
        const w = ts.p * pWidthPx;
        packedCenters.push(cursorX + w * 0.5);
        cursorX += w;
      }

      // Draw all 8 exact moment bars (height = x, width = p_X(x) * pWidthPx => Area = x * p_X(x)!)
      let tailIdx = 0;
      MARKOV_STEMS.forEach((s) => {
        const w = s.p * pWidthPx;
        const isTail = s.x >= MARKOV_A;
        if (!isTail) {
          // Left bars (x < a) collapse smoothly to 0 in Step 1!
          const rem = 1 - uDrop;
          if (rem > 0.01) {
            const curH = s.x * rem;
            drawPolyBar(g, ax.px(s.x), w, yZero, ax.py(curH), P.cyan, {
              fill2: P.blue,
              fillAlpha: 0.34 * rem,
              lineAlpha: 0.90 * rem,
              st: 2.0,
              a: aG * rem,
              glow: 6,
            });
          }
        } else {
          const origCx = ax.px(s.x);
          const curCx = mix(origCx, packedCenters[tailIdx], uFac);
          tailIdx++;

          // Base clamped part: height = min(x, a) = a (stays forever, turns radiant gold-coral!)
          const clampedH = MARKOV_A;
          const excessH = s.x - MARKOV_A; // strictly > 0 since x >= 4.5 > 4.0
          const exRem = 1 - uTrim;
          const curTopY = ax.py(clampedH + excessH * exRem);

          // Fill lower clamped part [0..a] without premature internal seam stroke
          const [coralA, goldA] = crossfade(tTrimTop);
          if (coralA > 0.01) {
            drawPolyBar(g, curCx, w, yZero, yFloorA, P.coral, {
              fill2: P.orange,
              fillAlpha: 0.36,
              lineAlpha: 0,
              st: 0,
              a: aG * coralA,
            });
          }
          if (goldA > 0.01) {
            drawPolyBar(g, curCx, w, yZero, yFloorA, P.gold, {
              fill2: P.coral,
              fillAlpha: 0.34,
              lineAlpha: 0,
              st: 0,
              a: aG * goldA,
            });
          }

          // Upper excess fill above height a: shrinks & fades smoothly away in Step 2!
          if (exRem > 0.01) {
            drawPolyBar(g, curCx, w, yFloorA, curTopY, P.coral, {
              fill2: P.orange,
              fillAlpha: 0.30 * exRem,
              lineAlpha: 0,
              st: 0,
              a: aG * exRem,
            });
          }

          // Single seamless outer outline around the full live bar [0..curTopY] (ZERO premature internal seam!)
          const bx0 = curCx - w * 0.5;
          const bx1 = curCx + w * 0.5;
          if (coralA > 0.01) {
            g.path(
              [
                [bx0, yZero],
                [bx0, curTopY],
                [bx1, curTopY],
                [bx1, yZero],
              ],
              P.coral,
              2.0,
              aG * coralA * 0.92,
              true,
              false,
              8,
            );
          }
          if (goldA > 0.01) {
            g.path(
              [
                [bx0, yZero],
                [bx0, yFloorA],
                [bx1, yFloorA],
                [bx1, yZero],
              ],
              P.gold,
              2.2,
              aG * goldA * 0.96,
              true,
              false,
              10,
            );
          }
        }
      });

      // Brief coral negative bar below axis when warning why X >= 0 is vital (SEG 04)
      if (tNegWarn > 0.008) {
        const negX = ax.px(-0.85);
        const negBot = yZero + 62 * tNegWarn;
        drawPolyBar(g, negX, 38, yZero, negBot, P.coral, {
          fillAlpha: 0.42,
          lineAlpha: 0.95,
          st: 2.4,
          a: tNegWarn,
          glow: 10,
        });
        g.tex(`\\textcolor{${P.coral}}{x < 0 \\text{ breaks } \\ge}`, ax.px(0.5), 734, 24, 'formula', {
          a: tNegWarn,
          glow: 8,
        });
      }

      // Horizontal golden floor line at exact height y = a = 4.0 (Step 2)
      if (uFloor > 0.008) {
        const fx1 = mix(xZero, ax.x1, uFloor);
        g.line([xZero, yFloorA, fx1, yFloorA], P.gold, 2.8, uFloor * 0.92, false, true, true, 10);
        g.tex(`\\textcolor{${P.gold}}{a}`, xZero - 28, yFloorA, 28, 'formula', {a: uFloor, glow: 10});
      }

      // Packed unified rectangle braces (height = a, total width = P(X >= a)) at Step 3!
      if (uFac > 0.008) {
        drawBrace(g, packStartX, packStartX + totalTailW, yZero + 42, {
          dir: 'down',
          depth: 14,
          color: P.coral,
          st: 2.2,
          a: uFac,
          glow: 8,
        });
        g.tex(
          `P(\\textcolor{${P.coral}}{X \\ge a})`,
          packStartX + totalTailW * 0.5,
          yZero + 90,
          26,
          'formula',
          {color: P.white, a: uFac, glow: 8},
        );
        // Vertical height arrow beside packed rectangle showing height = a
        const hx = packStartX + totalTailW + 22;
        g.line([hx, yZero, hx, yFloorA], P.gold, 2.2, uFac * 0.9, false, false, false, 8);
        g.line([hx - 6, yZero, hx + 6, yZero], P.gold, 2.0, uFac * 0.9);
        g.line([hx - 6, yFloorA, hx + 6, yFloorA], P.gold, 2.0, uFac * 0.9);
        g.tex(`\\textcolor{${P.gold}}{a}`, hx + 26, (yZero + yFloorA) * 0.5, 26, 'formula', {
          a: uFac,
          glow: 8,
        });
      }

      // Subtle legend explaining the area proof
      safeText(g, 'Bar Area  =  Value  ×  Probability', 560, 792, 22, 'gloss', {
        color: P.gloss,
        a: aG * mix(0.88, 0.55, uFac),
        weight: 700,
      });
    }

    // ---- RIGHT STAGE: Three-Beat Algebraic Chain (clean floating g.tex, ZERO boxes!) ----
    const rx = 1445;

    // Line 1 (y = 190): Full expectation sum
    if (tFullSum > 0.008) {
      g.tex(
        `\\textcolor{${P.cyan}}{\\mathbb{E}[X]} = \\sum_{x \\ge 0} x\\,p_X(x)`,
        rx,
        190,
        36,
        'formula',
        {color: P.white, a: clamp(tFullSum * 1.4), write: tFullSum, glow: 10},
      );
    }

    // Line 2 (y = 314): Step 1 — Discard nonnegative left terms
    if (tStep1Eq > 0.008) {
      safeText(g, 'Step 1  ·  Drop Nonnegative Left Terms', rx, 260, 20, 'gloss', {
        color: P.cyan,
        a: ease(tStep1Eq) * 0.9,
        weight: 700,
      });
      g.tex(
        `\\ge \\sum_{\\textcolor{${P.coral}}{x \\ge a}} x\\,p_X(x)`,
        rx,
        318,
        36,
        'formula',
        {color: P.white, a: clamp(tStep1Eq * 1.4), write: tStep1Eq, glow: 10},
      );
    }

    // Line 3 (y = 444): Step 2 — Replace each x >= a by lower floor a
    if (tStep2Eq > 0.008) {
      safeText(g, 'Step 2  ·  Clamp Each Value to Floor', rx, 390, 20, 'gloss', {
        color: P.gold,
        a: ease(tStep2Eq) * 0.9,
        weight: 700,
      });
      g.tex(
        `\\ge \\sum_{\\textcolor{${P.coral}}{x \\ge a}} \\textcolor{${P.gold}}{a}\\,p_X(x)`,
        rx,
        448,
        36,
        'formula',
        {color: P.white, a: clamp(tStep2Eq * 1.4), write: tStep2Eq, glow: 10},
      );
    }

    // Line 4 (y = 562): Step 3 — Factor constant a outside -> phaseSwap -> a P(X >= a)
    if (tStep3Eq > 0.008 && sumProbOut > 0.008) {
      g.tex(
        `= \\textcolor{${P.gold}}{a} \\sum_{\\textcolor{${P.coral}}{x \\ge a}} p_X(x)`,
        rx,
        562,
        36,
        'formula',
        {color: P.white, a: clamp(tStep3Eq * 1.4) * sumProbOut, write: tStep3Eq, glow: 10},
      );
    }
    if (probIn > 0.008) {
      g.tex(
        `= \\textcolor{${P.gold}}{a}\\,P(\\textcolor{${P.coral}}{X \\ge a})`,
        rx,
        562,
        38,
        'formula',
        {color: P.white, a: probIn, glow: 12},
      );
    }

    // Final Lock (y = 708): Markov's Inequality (radiant emerald-gold underline, ZERO box!)
    if (tFinalLock > 0.008) {
      const aL = ease(tFinalLock);
      g.line([1145, 626, 1745, 626], P.axis, 1.4, aL * 0.55);
      g.tex(
        `P(\\textcolor{${P.coral}}{X \\ge a}) \\;\\le\\; \\frac{\\textcolor{${P.cyan}}{\\mathbb{E}[X]}}{\\textcolor{${P.gold}}{a}}`,
        rx,
        708,
        44,
        'formula',
        {color: P.white, a: clamp(tFinalLock * 1.4), write: tFinalLock, glow: 14},
      );
      g.line([1215, 768, 1675, 768], P.green, 2.6, aL * 0.85, false, false, false, 10);
    }

    if (tTakeaway > 0.008) {
      safeText(g, 'Small Mean  →  Small Right Tail', rx, 818, 25, 'anchor', {
        color: P.green,
        a: ease(tTakeaway),
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s07: Applying Markov to Squared Deviations — cinema3d STAGE #1!
  // frames=3631, speechFrames=3592, holdFrames=0, maxAnimFinish<=3577
  // --------------------------------------------------------------------------
  s07_markov_squared_deviation: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3577)
    const tMarkovRef = onAt(b, 20, 68); // "Markov's inequality is neat"
    const tBase3D = onAt(b, 420, 92); // "control how far any random variable X strays from its mean mu"
    const tMuArrows = onAt(b, 626, 76); // "from its mean mu, left or right"
    const tNegX = onAt(b, 865, 84); // "raw X itself might take negative values"
    const tCentered = onAt(b, 1148, 84); // "centered deviation X minus mu flips between positive and negative"
    const tCraftSwap = onAt(b, 1502, 84); // "applies Markov to a specially crafted nonnegative variable"
    const tDefY = onAt(b, 1753, 96); // "Define Y = (X - mu)^2"
    const tGeZero = onAt(b, 2254, 88); // "squaring guarantees (X - mu)^2 >= 0"
    const tBowl3D = onAt(b, 2566, 120); // "rising like a luminous three dimensional bowl centered over mu"
    const tOrbit = onAt(b, 2566, 520); // silky camera orbit settling at f=3086 << 3577 (0 static shimmer!)
    const tRibbons = onAt(b, 2922, 110); // "near mu flat at bowl floor; distant tails hoisted high"
    const tVarEq = onAt(b, 3313, 110); // "expected value of squared deviation is variance sigma^2"
    const tVarGloss = onAt(b, 3461, 80); // "variance of X, sigma squared" (finishes 3541 <= 3577!)

    const [hdr1Out, hdr2In] = phaseSwap(tCraftSwap);
    const [negOut, craftIn] = phaseSwap(tCraftSwap);

    // ---- Top Minimalist Header (swaps cleanly with zero spoiler!) ----
    if (hdr1Out > 0.008) {
      safeText(g, 'Beyond Distance From Zero', 960, 56, 35, 'anchor', {
        color: P.white,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, 'The Quadratic Weighting Bowl', 960, 56, 35, 'anchor', {
        color: P.purple,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- LEFT HERO STAGE: 3D Quadratic Weighting Bowl (cinema3d.ts STAGE #1!) ----
    if (tBase3D > 0.008) {
      const a3 = ease(tBase3D);
      const yaw = mix(-0.72, -0.46, ease(tOrbit));
      const cam = makeCam3D({
        yaw,
        pitch: 0.44,
        dist: 8.6,
        cx: 545,
        cy: 472,
        scale: 980,
        target: [S07_MU, 0.0, 0.72],
        lightDir: [0.42, -0.58, 0.72],
      });

      // Floor grid over x in [-2.2, 3.4], y in [-1.8, 1.8]
      drawGrid3D(g, cam, {
        xRange: [-2.2, 3.4],
        yRange: [-1.8, 1.8],
        z: 0,
        stepX: 0.7,
        stepY: 0.9,
        color: P.blue,
        borderColor: P.cyan,
        a: a3 * 0.28,
        borderAlpha: a3 * 0.68,
        st: 1.1,
      });

      // 3D Coordinate Axes anchored at x = 0 so x < 0 is unmistakably visible!
      drawAxes3D(g, cam, {
        xRange: [-2.3, 3.6],
        yRange: [-1.8, 1.9],
        zRange: [0, 2.25],
        origin: [0, 0, 0],
        ticks: 4,
        color: P.gloss,
        a: a3 * 0.85,
        st: 2.0,
      });

      const pXEnd = cam.project([3.85, 0, 0]);
      const pZEnd = cam.project([0, 0, 2.45]);
      if (pXEnd.visible) g.tex(`\\textcolor{${P.cyan}}{x}`, pXEnd.x, pXEnd.y, 26, 'formula', {a: a3});
      if (pZEnd.visible) g.tex(`\\textcolor{${P.purple}}{z}`, pZEnd.x - 12, pZEnd.y - 10, 26, 'formula', {a: a3});

      // Base density profile f_X(x) standing cleanly along the y = 0 slice (x in [-2.2, 3.4])
      const pdfCurve: Vec3[] = [];
      const pdfPoly2: Point[] = [];
      const pPdf0 = cam.project([-2.2, 0, 0]);
      if (pPdf0.visible) pdfPoly2.push([pPdf0.x, pPdf0.y]);
      for (let i = 0; i <= 52; i++) {
        const xv = mix(-2.2, 3.4, i / 52);
        const zv = s07Pdf(xv) * 2.15;
        pdfCurve.push([xv, 0, zv]);
        const pr = cam.project([xv, 0, zv]);
        if (pr.visible) pdfPoly2.push([pr.x, pr.y]);
      }
      const pPdf1 = cam.project([3.4, 0, 0]);
      if (pPdf1.visible) pdfPoly2.push([pPdf1.x, pPdf1.y]);
      if (pdfPoly2.length >= 4) {
        g.poly(pdfPoly2, {
          fill: P.cyan,
          fill2: P.blue,
          fillAlpha: 0.24 * mix(1.0, 0.55, ease(tBowl3D)),
          st: 0,
          a: a3,
          main: true,
        });
      }
      drawCurve3D(g, cam, pdfCurve, P.cyan, {st: 3.2, a: a3 * 0.94, glow: 10, main: true});

      // Mean mu marker on floor + symmetric left/right deviation vectors (SEG 02)
      const pMu = cam.project([S07_MU, 0, 0]);
      if (pMu.visible) {
        drawGlowDot(g, pMu.x, pMu.y, 7.0, P.cyan, {a: a3, glow: 14});
        g.tex(`\\textcolor{${P.cyan}}{\\mu}`, pMu.x, pMu.y + 30, 28, 'formula', {a: a3, glow: 10});
      }
      if (tMuArrows > 0.008 && negOut > 0.008) {
        const aArr = ease(tMuArrows) * negOut;
        const pL = cam.project([S07_MU - 1.5 * aArr, 0, 0.04]);
        const pR = cam.project([S07_MU + 1.5 * aArr, 0, 0.04]);
        if (pMu.visible && pL.visible) g.line([pMu.x, pMu.y, pL.x, pL.y], P.gold, 2.8, aArr, true, false, false, 8);
        if (pMu.visible && pR.visible) g.line([pMu.x, pMu.y, pR.x, pR.y], P.gold, 2.8, aArr, true, false, false, 8);
      }

      // Highlight negative x < 0 tail in coral during SEG 03 (fades cleanly at tCraftSwap)
      if (tNegX > 0.008 && negOut > 0.008) {
        const aNeg = ease(tNegX) * negOut;
        const negCurve: Vec3[] = [];
        for (let i = 0; i <= 24; i++) {
          const xv = mix(-2.2, 0.0, i / 24);
          negCurve.push([xv, 0, s07Pdf(xv) * 2.15]);
        }
        drawCurve3D(g, cam, negCurve, P.coral, {st: 4.4, a: aNeg, glow: 12});
        const pNegFloor = cam.project([-1.25, 0, 0]);
        if (pNegFloor.visible) {
          g.tex(`\\textcolor{${P.coral}}{X < 0}`, pNegFloor.x, pNegFloor.y + 34, 24, 'formula', {
            a: aNeg,
            glow: 8,
          });
        }
      }

      // Tilted centered deviation line z = 0.45(x - mu) dipping below floor during SEG 04!
      if (tCentered > 0.008 && negOut > 0.008) {
        const aCen = ease(tCentered) * negOut;
        const negHalf: Vec3[] = [
          [-2.0, 0, 0.42 * (-2.0 - S07_MU)],
          [S07_MU, 0, 0],
        ];
        const posHalf: Vec3[] = [
          [S07_MU, 0, 0],
          [3.2, 0, 0.42 * (3.2 - S07_MU)],
        ];
        drawCurve3D(g, cam, negHalf, P.coral, {st: 3.6, a: aCen, glow: 10});
        drawCurve3D(g, cam, posHalf, P.gold, {st: 3.6, a: aCen, glow: 10});
      }

      // 2D Parabola Spine z = 0.20 (x - mu)^2 rising strictly >= 0 at SEG 06-07!
      if (tDefY > 0.008) {
        const uPar = ease(tDefY);
        const parPts: Vec3[] = [];
        for (let i = 0; i <= 48; i++) {
          const xv = mix(-2.1, 3.3, i / 48);
          parPts.push([xv, 0, s07BowlZ(xv, 0) * uPar]);
        }
        drawCurve3D(g, cam, parPts, P.purple, {st: 4.2, a: uPar, glow: 14, main: true});
      }

      // 3D Luminous Parabolic Weighting Bowl Surface z = 0.20((x - mu)^2 + 0.62 y^2) (SEG 08-10!)
      if (tBowl3D > 0.008) {
        const uB = ease(tBowl3D);
        const surfaces: Surface3DSpec[] = [
          {
            fn: (u, v): Vec3 => [u, v, s07BowlZ(u, v) * uB],
            uRange: [-2.05, 3.25],
            vRange: [-1.55, 1.55],
            opts: {
              nu: 20,
              nv: 14,
              color: P.purple,
              color2: P.cyan,
              wireColor: P.purple,
              wireSt: 0.65,
              a: 0.44 * uB,
              shadeStrength: 0.46,
              zClip: [0, 2.25],
              yMaxScreen: 855,
            },
          },
        ];
        drawSurfaces3D(g, cam, surfaces);

        // Two luminous elliptical equal-elevation contour rings hugging the 3D bowl!
        for (const rRing of [1.1, 2.0]) {
          const ring3: Vec3[] = [];
          const ry = rRing / Math.sqrt(0.62);
          for (let k = 0; k <= 40; k++) {
            const th = (k / 40) * Math.PI * 2;
            const xv = S07_MU + Math.cos(th) * rRing;
            const yv = Math.sin(th) * Math.min(1.5, ry);
            ring3.push([xv, yv, Math.min(2.2, s07BowlZ(xv, yv) * uB)]);
          }
          drawCurve3D(g, cam, ring3, P.gold, {st: 1.6, a: uB * 0.42, glow: 6});
        }
      }

      // Vertical Weighting Ribbons: near mu flat at floor (emerald), far tails hoisted high (coral)!
      if (tRibbons > 0.008) {
        const uR = ease(tRibbons);
        const sampleXs = [-1.9, -1.45, -1.0, -0.55, -0.05, 0.35, 0.6, 0.85, 1.25, 1.75, 2.2, 2.65, 3.1];
        sampleXs.forEach((xv) => {
          const dist = Math.abs(xv - S07_MU);
          const zTop = Math.min(2.2, s07BowlZ(xv, 0));
          const isTail = dist >= 1.35;
          const isNear = dist <= 0.55;
          const col = isTail ? P.coral : isNear ? P.green : P.gold;
          const pBot = cam.project([xv, 0, 0]);
          const pTop = cam.project([xv, 0, zTop * uR]);
          if (pBot.visible && pTop.visible) {
            if (zTop > 0.06) {
              g.line([pBot.x, pBot.y, pTop.x, pTop.y], col, isTail ? 3.4 : 2.2, uR * 0.88, false, false, false, isTail ? 10 : 4);
            }
            drawGlowDot(g, pTop.x, pTop.y, isTail ? 5.8 : 4.6, col, {a: uR, glow: isTail ? 12 : 8});
          }
        });
      }
    }

    // ---- RIGHT MATHEMATICAL LEDGER (cx = 1465, pure floating g.tex, ZERO boxes!) ----
    const rx = 1465;

    // Row 1 (y = 176): Markov reminder (dims gracefully when crafting Y)
    if (tMarkovRef > 0.008) {
      const aRef = clamp(tMarkovRef * 1.4) * mix(1.0, 0.48, ease(tCraftSwap));
      g.tex(
        `P(X \\ge a) \\le \\frac{\\mathbb{E}[X]}{a} \\quad (X \\ge 0)`,
        rx,
        176,
        28,
        'formula',
        {color: P.gloss, a: aRef, write: tMarkovRef, glow: 6},
      );
    }

    // Phase A (SEG 03-04): Why raw X and centered X - mu cannot directly enter Markov
    if (tNegX > 0.008 && negOut > 0.008) {
      const aNX = ease(tNegX) * negOut;
      drawCross(g, 1292, 322, 14, P.coral, {st: 3.0, a: aNX, glow: 8});
      g.tex(`\\textcolor{${P.cyan}}{X} \\text{ may be } \\textcolor{${P.coral}}{< 0}`, 1490, 322, 32, 'formula', {
        color: P.white,
        a: aNX,
        glow: 8,
      });
    }
    if (tCentered > 0.008 && negOut > 0.008) {
      const aCn = ease(tCentered) * negOut;
      drawCross(g, 1292, 430, 14, P.coral, {st: 3.0, a: aCn, glow: 8});
      g.tex(
        `\\textcolor{${P.cyan}}{X} - \\textcolor{${P.cyan}}{\\mu} \\text{ flips sign}`,
        1490,
        430,
        32,
        'formula',
        {color: P.white, a: aCn, glow: 8},
      );
    }

    // Phase B (SEG 06-10): Craft Y = (X - mu)^2 >= 0 -> Expected Height = Variance sigma^2
    if (tDefY > 0.008 && craftIn > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{Y} = (\\textcolor{${P.cyan}}{X} - \\textcolor{${P.cyan}}{\\mu})^2`,
        rx,
        304,
        44,
        'formula',
        {color: P.white, a: clamp(tDefY * 1.4) * craftIn, write: tDefY, glow: 14},
      );
    }

    if (tGeZero > 0.008) {
      const aGZ = ease(tGeZero);
      drawCheckMark(g, 1288, 412, 16, P.green, {st: 3.4, a: aGZ, glow: 10});
      g.tex(
        `(\\textcolor{${P.cyan}}{X} - \\textcolor{${P.cyan}}{\\mu})^2 \\;\\ge\\; \\textcolor{${P.green}}{0}`,
        1488,
        412,
        36,
        'formula',
        {color: P.white, a: clamp(tGeZero * 1.4), write: tGeZero, glow: 10},
      );
    }

    if (tRibbons > 0.008) {
      const aRb = ease(tRibbons);
      g.line([1175, 480, 1755, 480], P.axis, 1.4, aRb * 0.55);
      drawGlowDot(g, 1295, 526, 5.5, P.green, {a: aRb, glow: 10});
      safeText(g, 'Near Mean  ·  Flat Floor', 1488, 526, 23, 'anchor', {
        color: P.green,
        a: aRb,
        weight: 700,
      });
      drawGlowDot(g, 1295, 574, 5.5, P.coral, {a: aRb, glow: 10});
      safeText(g, 'Distant Tails  ·  Hoisted High', 1488, 574, 23, 'anchor', {
        color: P.coral,
        a: aRb,
        weight: 700,
      });
    }

    if (tVarEq > 0.008) {
      const aV = ease(tVarEq);
      g.line([1175, 628, 1755, 628], P.gold, 1.6, aV * 0.58, false, false, false, 6);
      g.tex(
        `\\mathbb{E}\\!\\left[(\\textcolor{${P.cyan}}{X} - \\mu)^2\\right] = \\operatorname{var}(X) = \\textcolor{${P.gold}}{\\sigma^2}`,
        rx,
        704,
        32,
        'formula',
        {color: P.white, a: clamp(tVarEq * 1.4), write: tVarEq, glow: 14},
      );
    }

    if (tVarGloss > 0.008) {
      safeText(g, 'Expected Bowl Height  =  Variance', rx, 796, 25, 'anchor', {
        color: P.gold,
        a: ease(tVarGloss),
        weight: 700,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s08: Deriving Chebyshev in One Stroke
  // frames=3900, speechFrames=3804, holdFrames=0, maxAnimFinish<=3789
  // --------------------------------------------------------------------------
  s08_markov_to_chebyshev: (g, b) => {
    const intro = b.intro(0.5);

    // Exact word-locked triggers from act1_sheet.txt (all finish <= 3789)
    const tMarkovGen = onAt(b, 109, 84); // "Markov's inequality applies immediately"
    const tSubBadge = onAt(b, 366, 80); // "Feed Y = (X - mu)^2 ... threshold a^2"
    const tParabola = onAt(b, 428, 96); // parabola (x - mu)^2 rising cleanly
    const tThreshA2 = onAt(b, 598, 84); // "positive threshold written as a^2"
    const tRawMarkov = onAt(b, 811, 108); // "E[(X - mu)^2] >= a^2 P((X - mu)^2 >= a^2)"
    const tLhsSimp = onAt(b, 1454, 84); // "left hand side is simply var(X)"
    const tRhsFocus = onAt(b, 1794, 88); // "examine the event (X - mu)^2 >= a^2"
    const tIffEq = onAt(b, 2104, 96); // "iff |X - mu| >= a"
    const tProject = onAt(b, 2533, 108); // "Slicing our parabola at height a^2"
    const tRays = onAt(b, 2671, 96); // "carves out two symmetric rays below mu - a and above mu + a"
    const tChebyLock = onAt(b, 3029, 112); // "Substituting yields var(X) >= a^2 P(|X - mu| >= a)"
    const tChebyHdr = onAt(b, 3499, 80); // "Markov delivers Chebyshev's inequality"
    const tClosing = onAt(b, 3600, 96); // "small variance forces small deviation probabilities" (finishes 3696 <= 3789!)

    const [hdr1Out, hdr2In] = phaseSwap(tChebyHdr);

    // ---- Top Minimalist Header (zero Chebyshev spoiler until f=3499!) ----
    if (hdr1Out > 0.008) {
      safeText(g, 'Markov on Squared Deviations', 960, 56, 35, 'anchor', {
        color: P.white,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.008) {
      safeText(g, "Chebyshev's Inequality", 960, 56, 38, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- LEFT HERO STAGE: Exact 1:1 Parabola Slice -> Two Symmetric Outer Rays ----
    // Centered at mu = 0; x in [-3.1, 3.1], y in [0, 9.6]; exact a = 1.80, a^2 = 3.24!
    const ax = createAxes2D({
      x0: 145,
      x1: 915,
      y0: 662,
      y1: 212,
      xRange: [-3.1, 3.1],
      yRange: [0, 9.6],
    });
    const aVal = 1.8;
    const aSq = aVal * aVal; // 3.24 exact!
    const xMu = ax.px(0);
    const xLeftCut = ax.px(-aVal);
    const xRightCut = ax.px(aVal);
    const yBase = ax.py(0);
    const yCut = ax.py(aSq);

    if (tParabola > 0.008) {
      const aP = ease(tParabola);
      // Clean 2D axes centered at mu
      drawAxes2D(g, ax, {
        a: aP * 0.85,
        gridAlpha: 0.08,
        xAxisAlpha: 1,
        yAxisAlpha: 0,
        axisColor: P.gloss,
      });
      // Center vertical symmetry axis at x = mu (arrow=false on dashed axis!)
      g.line([xMu, yBase, xMu, ax.y1 - 12], P.gloss, 2.0, aP * 0.72, false, false, true);
      g.tex(`\\textcolor{${P.cyan}}{\\mu}`, xMu, yBase + 34, 28, 'formula', {a: aP, glow: 8});
      g.tex(`(x - \\mu)^2`, xMu + 92, ax.y1 + 6, 26, 'formula', {color: P.purple, a: aP * 0.94, glow: 8});

      // Subtle base cyan PDF curve resting along horizontal axis
      const pdfFn = (x: number) => 4.2 * normalPdf(x, 0, 1.05);
      drawShadedUnder(g, ax, pdfFn, -3.05, 3.05, P.cyan, {
        fillAlpha: 0.16,
        a: aP,
        lineColor: P.cyan,
        st: 2.0,
        glow: 4,
      });

      // Exact parabola y = (x - mu)^2
      drawCurve2D(g, ax, (x) => x * x, {
        xMin: -3.05,
        xMax: 3.05,
        color: P.purple,
        st: 3.8,
        a: aP,
        t: tParabola,
        glow: 12,
      });

      // Horizontal golden slice line at exact height y = a^2 = 3.24!
      if (tThreshA2 > 0.008) {
        const uS = ease(tThreshA2);
        const sx0 = mix(xMu, ax.x0 + 8, uS);
        const sx1 = mix(xMu, ax.x1 - 8, uS);
        g.line([sx0, yCut, sx1, yCut], P.gold, 3.0, uS * 0.94, false, true, false, 12);
        g.tex(`\\textcolor{${P.gold}}{a^2}`, ax.x0 - 26, yCut, 28, 'formula', {
          a: uS,
          glow: 10,
        });
      }

      // Highlight the two outer branches (x - mu)^2 >= a^2 in blazing coral!
      if (tRhsFocus > 0.008) {
        const aF = ease(tRhsFocus);
        drawCurve2D(g, ax, (x) => x * x, {
          xMin: -3.05,
          xMax: -aVal,
          color: P.coral,
          st: 5.0,
          a: aF,
          glow: 14,
        });
        drawCurve2D(g, ax, (x) => x * x, {
          xMin: aVal,
          xMax: 3.05,
          color: P.coral,
          st: 5.0,
          a: aF,
          glow: 14,
        });
        drawGlowDot(g, xLeftCut, yCut, 7.5, P.gold, {a: aF, glow: 14});
        drawGlowDot(g, xRightCut, yCut, 7.5, P.gold, {a: aF, glow: 14});
      }

      // Twin exact vertical drop projections from (mu +- a, a^2) onto horizontal axis!
      if (tProject > 0.008) {
        const uPr = ease(tProject);
        const yEnd = mix(yCut, yBase, uPr);
        g.line([xLeftCut, yCut, xLeftCut, yEnd], P.gold, 2.6, uPr * 0.92, false, false, true, 8);
        g.line([xRightCut, yCut, xRightCut, yEnd], P.gold, 2.6, uPr * 0.92, false, false, true, 8);
      }

      // Two blazing symmetric coral outer rays x <= mu - a and x >= mu + a!
      if (tRays > 0.008) {
        const uRy = ease(tRays);
        // Shaded coral outer tails under base PDF
        drawShadedUnder(g, ax, pdfFn, -3.05, -aVal, P.coral, {
          fillAlpha: 0.44,
          a: uRy,
          steps: 32,
          lineColor: P.coral,
          st: 3.0,
          glow: 10,
        });
        drawShadedUnder(g, ax, pdfFn, aVal, 3.05, P.coral, {
          fillAlpha: 0.44,
          a: uRy,
          steps: 32,
          lineColor: P.coral,
          st: 3.0,
          glow: 10,
        });

        // Bold coral outer rays along the axis extending outward cleanly to axis ends
        const rxL = mix(xLeftCut, ax.x0 - 14, uRy);
        const rxR = mix(xRightCut, ax.x1 + 20, uRy);
        g.line([xLeftCut, yBase, rxL, yBase], P.coral, 5.2, uRy, true, true, false, 12);
        g.line([xRightCut, yBase, rxR, yBase], P.coral, 5.2, uRy, true, true, false, 12);
        drawGlowDot(g, xLeftCut, yBase, 7.0, P.coral, {a: uRy, glow: 12});
        drawGlowDot(g, xRightCut, yBase, 7.0, P.coral, {a: uRy, glow: 12});

        // Crisp axis labels mu - a and mu + a (generously spaced from mu at xMu!)
        g.tex(`\\textcolor{${P.coral}}{\\mu - a}`, xLeftCut, yBase + 34, 26, 'formula', {a: uRy, glow: 8});
        g.tex(`\\textcolor{${P.coral}}{\\mu + a}`, xRightCut, yBase + 34, 26, 'formula', {a: uRy, glow: 8});

        // Symmetric distance braces [mu - a, mu] and [mu, mu + a]
        drawBrace(g, xLeftCut + 6, xMu - 6, yBase + 66, {dir: 'down', depth: 12, color: P.gold, st: 2.0, a: uRy * 0.85, glow: 6});
        drawBrace(g, xMu + 6, xRightCut - 6, yBase + 66, {dir: 'down', depth: 12, color: P.gold, st: 2.0, a: uRy * 0.85, glow: 6});
        g.tex(`\\textcolor{${P.gold}}{a}`, (xLeftCut + xMu) * 0.5, yBase + 104, 24, 'formula', {a: uRy});
        g.tex(`\\textcolor{${P.gold}}{a}`, (xMu + xRightCut) * 0.5, yBase + 104, 24, 'formula', {a: uRy});
      }
    }

    // ---- RIGHT MATHEMATICAL STAGE: One-Stroke Substitution Ledger (cx = 1425, ZERO boxes!) ----
    const rx = 1425;

    // Row 1 (y = 176): Markov's Inequality in Y, b
    if (tMarkovGen > 0.008) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.purple}}{Y}] \\;\\ge\\; \\textcolor{${P.gold}}{b}\\,P(\\textcolor{${P.purple}}{Y} \\ge \\textcolor{${P.gold}}{b})`,
        rx,
        176,
        34,
        'formula',
        {color: P.white, a: clamp(tMarkovGen * 1.4), write: tMarkovGen, glow: 10},
      );
    }

    // Row 2 (y = 264): Substitution Y = (X - mu)^2, b = a^2
    if (tSubBadge > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{Y = (X - \\mu)^2}, \\quad \\textcolor{${P.gold}}{b = a^2} \\;(a > 0)`,
        rx,
        264,
        28,
        'formula',
        {color: P.gloss, a: clamp(tSubBadge * 1.4), write: tSubBadge, glow: 8},
      );
    }

    // Row 3 (y = 374): Direct Markov output
    if (tRawMarkov > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[(\\textcolor{${P.cyan}}{X} - \\mu)^2\\right] \\ge \\textcolor{${P.gold}}{a^2}\\,P\\!\\left((\\textcolor{${P.cyan}}{X} - \\mu)^2 \\ge \\textcolor{${P.gold}}{a^2}\\right)`,
        rx,
        374,
        28,
        'formula',
        {color: P.white, a: clamp(tRawMarkov * 1.4), write: tRawMarkov, glow: 10},
      );
    }

    // Row 4 (y = 478): Left-hand side identity E[(X - mu)^2] = var(X)
    if (tLhsSimp > 0.008) {
      g.tex(
        `\\mathbb{E}\\!\\left[(X - \\mu)^2\\right] \\;=\\; \\textcolor{${P.cyan}}{\\operatorname{var}(X)}`,
        rx,
        478,
        30,
        'formula',
        {color: P.white, a: clamp(tLhsSimp * 1.4), write: tLhsSimp, glow: 10},
      );
    }

    // Row 5 (y = 562): Right-hand side event equivalence (X - mu)^2 >= a^2 <=> |X - mu| >= a
    if (tIffEq > 0.008) {
      g.tex(
        `(X - \\mu)^2 \\ge \\textcolor{${P.gold}}{a^2} \\;\\Longleftrightarrow\\; \\textcolor{${P.coral}}{|X - \\mu| \\ge a}`,
        rx,
        562,
        29,
        'formula',
        {color: P.white, a: clamp(tIffEq * 1.4), write: tIffEq, glow: 10},
      );
    }

    // Row 6 (y = 698): Hero Chebyshev Inequality Lock!
    if (tChebyLock > 0.008) {
      const aL = ease(tChebyLock);
      g.line([1065, 626, 1785, 626], P.axis, 1.4, aL * 0.55);
      g.tex(
        `\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;\\ge\\; \\textcolor{${P.gold}}{a^2}\\,P\\!\\left(\\textcolor{${P.coral}}{|X - \\mu| \\ge a}\\right)`,
        rx,
        698,
        38,
        'formula',
        {color: P.white, a: clamp(tChebyLock * 1.4), write: tChebyLock, glow: 14},
      );
      g.line([1110, 754, 1740, 754], P.green, 2.6, aL * 0.88, false, false, false, 10);
    }

    if (tClosing > 0.008) {
      safeText(g, 'Small Variance  →  Small Tail Probability', rx, 804, 25, 'anchor', {
        color: P.green,
        a: ease(tClosing),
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
