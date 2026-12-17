import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  drawBrace,
  drawCalloutArc,
  drawGlowDot,
  drawRing,
  ease,
  mix,
  onAt,
  phaseSwap,
  safeText,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ============================================================================
// Pure-Geometry Visual Helpers for MIT 6.041 L12 Act 6
// (Pure #000000 on s41..s46 & s48, 300gsm Plate III on s47, ZERO g.rect(),
//  ZERO CJK, ZERO b.t, uniform P(...), 100% word-locked timing!)
// ============================================================================

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Closed circle/ellipse polyline points. */
function ellipsePoints(cx: number, cy: number, rx: number, ry: number, segs = 56): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Crisp single or double typographic rule on pure #000000 velvet stages. */
function drawVelvetRule(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {a = 1, double = false, glow = 6}: {a?: number; double?: boolean; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  g.line([x0, y, x1, y], color, double ? 1.8 : 1.4, a, false, false, false, glow);
  if (double) {
    g.line([x0, y + 4.5, x1, y + 4.5], color, 0.95, a * 0.72, false, false, false, glow * 0.5);
  }
}

/** Axis-aligned translucent strip drawn strictly via g.poly (ZERO g.rect() box-slop). */
function drawPolyStrip(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  {
    fill,
    line,
    fillAlpha = 0.12,
    st = 0,
    a = 1,
    glow = 0,
    main = false,
  }: {
    fill?: string;
    line?: string;
    fillAlpha?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.008 || x1 <= x0 || y1 <= y0) return;
  g.poly(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {fill, line, fillAlpha, st, a, glow, main},
  );
}

/** Horizontal variance caliper with crisp vertical end-ticks (pure lines, zero dashed arrows). */
function drawCaliper(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  {a = 1, st = 2.4, cap = 8, glow = 8}: {a?: number; st?: number; cap?: number; glow?: number} = {},
): void {
  if (a <= 0.008 || Math.abs(x1 - x0) < 4) return;
  g.line([x0, y, x1, y], color, st, a, false, false, false, glow);
  g.line([x0, y - cap, x0, y + cap], color, st * 0.9, a, false, false, false, glow * 0.6);
  g.line([x1, y - cap, x1, y + cap], color, st * 0.9, a, false, false, false, glow * 0.6);
}

/** Minimalist geometric open-book emblem (bookstore spree visual motif; pure Bezier + poly). */
function drawOpenBookGlyph(
  g: Stage,
  cx: number,
  cy: number,
  scale: number,
  color: string,
  {a = 1, glow = 8, fillAlpha = 0.14}: {a?: number; glow?: number; fillAlpha?: number} = {},
): void {
  if (a <= 0.008) return;
  const w = 24 * scale;
  const h = 15 * scale;
  const lift = 5 * scale;
  // Soft translucent page fills (left & right wing)
  g.poly(
    [
      [cx, cy + h * 0.5],
      [cx, cy - h * 0.5],
      [cx - w * 0.55, cy - h * 0.68],
      [cx - w, cy - h * 0.36],
      [cx - w, cy + h * 0.58],
      [cx - w * 0.45, cy + h * 0.36],
    ],
    {fill: color, fillAlpha: fillAlpha * a, a, st: 0, main: false},
  );
  g.poly(
    [
      [cx, cy + h * 0.5],
      [cx, cy - h * 0.5],
      [cx + w * 0.55, cy - h * 0.68],
      [cx + w, cy - h * 0.36],
      [cx + w, cy + h * 0.58],
      [cx + w * 0.45, cy + h * 0.36],
    ],
    {fill: color, fillAlpha: fillAlpha * a, a, st: 0, main: false},
  );
  // Crisp curved upper & lower book page rims
  g.bezier([cx, cy - h * 0.5], [cx - w * 0.38, cy - h * 0.72 - lift * 0.25], [cx - w * 0.76, cy - h * 0.58], [cx - w, cy - h * 0.36], color, {st: 2.0, a, glow});
  g.bezier([cx, cy - h * 0.5], [cx + w * 0.38, cy - h * 0.72 - lift * 0.25], [cx + w * 0.76, cy - h * 0.58], [cx + w, cy - h * 0.36], color, {st: 2.0, a, glow});
  g.bezier([cx, cy + h * 0.5], [cx - w * 0.42, cy + h * 0.28], [cx - w * 0.76, cy + h * 0.44], [cx - w, cy + h * 0.58], color, {st: 2.0, a, glow});
  g.bezier([cx, cy + h * 0.5], [cx + w * 0.42, cy + h * 0.28], [cx + w * 0.76, cy + h * 0.44], [cx + w, cy + h * 0.58], color, {st: 2.0, a, glow});
  // Left, spine, and right edges
  g.line([cx, cy - h * 0.5, cx, cy + h * 0.5], color, 1.8, a * 0.9, false, false, false, glow * 0.5);
  g.line([cx - w, cy - h * 0.36, cx - w, cy + h * 0.58], color, 1.9, a * 0.9, false, false, false, glow * 0.5);
  g.line([cx + w, cy - h * 0.36, cx + w, cy + h * 0.58], color, 1.9, a * 0.9, false, false, false, glow * 0.5);
}

/** Miniature analytical Gaussian bell sitting on baseline baseY (pure g.poly + g.path). */
function drawMiniBell(
  g: Stage,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  color: string,
  {
    a = 1,
    fillAlpha = 0.22,
    st = 2.4,
    glow = 8,
    sigmaFrac = 0.34,
    steps = 36,
  }: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    sigmaFrac?: number;
    steps?: number;
  } = {},
): void {
  if (a <= 0.008) return;
  const pts: Point[] = [];
  const peak = normalPdf(0, 0, sigmaFrac);
  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * 2 - 1;
    const h = (normalPdf(u, 0, sigmaFrac) / peak) * height;
    pts.push([cx + u * halfW, baseY - h]);
  }
  g.poly([[cx - halfW, baseY], ...pts, [cx + halfW, baseY]], {fill: color, fillAlpha: fillAlpha * a, a, st: 0, main: false});
  g.path(pts, color, st, a, false, false, glow);
}

/** Archival fountain-pen open-book miniature for 300gsm Cotton-Paper Plate III. */
function drawInkedBookGlyph(
  g: Stage,
  cx: number,
  cy: number,
  scale: number,
  inkColor: string,
  washColor: string,
  {a = 1, t = 1, seed = 900}: {a?: number; t?: number; seed?: number} = {},
): void {
  if (a <= 0.008 || t <= 0.008) return;
  const w = 18 * scale;
  const h = 11 * scale;
  g.poly(
    [
      [cx, cy + h * 0.5],
      [cx, cy - h * 0.5],
      [cx - w, cy - h * 0.35],
      [cx - w, cy + h * 0.55],
    ],
    {fill: washColor, fillAlpha: 0.26 * a, a, st: 0, main: false},
  );
  g.poly(
    [
      [cx, cy + h * 0.5],
      [cx, cy - h * 0.5],
      [cx + w, cy - h * 0.35],
      [cx + w, cy + h * 0.55],
    ],
    {fill: washColor, fillAlpha: 0.26 * a, a, st: 0, main: false},
  );
  g.inkBezier([cx, cy - h * 0.5], [cx - w * 0.45, cy - h * 0.72], [cx - w * 0.78, cy - h * 0.52], [cx - w, cy - h * 0.35], inkColor, {st: 1.7, a, t, wobble: 0.14, wetTip: false, seed});
  g.inkBezier([cx, cy - h * 0.5], [cx + w * 0.45, cy - h * 0.72], [cx + w * 0.78, cy - h * 0.52], [cx + w, cy - h * 0.35], inkColor, {st: 1.7, a, t, wobble: 0.14, wetTip: false, seed: seed + 1});
  g.inkBezier([cx, cy + h * 0.5], [cx - w * 0.45, cy + h * 0.3], [cx - w * 0.78, cy + h * 0.45], [cx - w, cy + h * 0.55], inkColor, {st: 1.7, a, t, wobble: 0.14, wetTip: false, seed: seed + 2});
  g.inkBezier([cx, cy + h * 0.5], [cx + w * 0.45, cy + h * 0.3], [cx + w * 0.78, cy + h * 0.45], [cx + w, cy + h * 0.55], inkColor, {st: 1.7, a, t, wobble: 0.14, wetTip: false, seed: seed + 3});
  g.inkLine([cx, cy - h * 0.5, cx, cy + h * 0.5], inkColor, {st: 1.5, a, t, wobble: 0.1, wetTip: false, seed: seed + 4});
  g.inkLine([cx - w, cy - h * 0.35, cx - w, cy + h * 0.55], inkColor, {st: 1.6, a, t, wobble: 0.1, wetTip: false, seed: seed + 5});
  g.inkLine([cx + w, cy - h * 0.35, cx + w, cy + h * 0.55], inkColor, {st: 1.6, a, t, wobble: 0.1, wetTip: false, seed: seed + 6});
}

// ============================================================================
// ACT 6 SCENES — RANDOM-SUM VARIANCE, QUESTION HOLD #4, DUAL LIMITS,
// ARCHIVAL PLATE III (§4.5) & LECTURE 12 GRAND CONSTELLATION
// ============================================================================

const SCENES: Record<string, Draw> = {
  // --------------------------------------------------------------------------
  // s41: Law of Total Variance Blueprint for Total Spending Y
  // frames=3380 | speechFrames=3341 | maxAnimFinish<=3326
  // --------------------------------------------------------------------------
  s41_random_sum_ltv_blueprint: (g, b) => {
    const intro = b.intro(0.5);
    const tCondN = onAt(b, 470, 72); // SEG 02: "condition[470] on random store count N ... Law[680] of Total Variance"
    const tBlueprint = onAt(b, 934, 112); // SEG 04: "var(Y) = E[var(Y|N)] + var(E[Y|N])" (934..1256)
    const tChannels = onAt(b, 1476, 82); // SEG 05-06: "two[1487] channels[1500] ... Two distinct sources"
    const tLeftChan = onAt(b, 1776, 86); // SEG 07: "left[1776] violet[1811] channel[1830] E[var(Y|N)]"
    const tLeftSpread = onAt(b, 1988, 116); // SEG 07: "spending[1988] variation[2015] inside individual stores once N is fixed"
    const tRightChan = onAt(b, 2267, 86); // SEG 08: "right[2267] emerald[2303] channel[2316] var(E[Y|N])"
    const tRightSwing = onAt(b, 2498, 118); // SEG 08: "spending[2498] swings[2520] caused by visiting more or fewer stores"
    const tTypeSort = onAt(b, 2842, 76); // SEG 09: "sorting[2842] which symbols are random[2911] and which are constants[2971]"
    const tCrackRight = onAt(b, 3077, 92); // SEG 10: "crack[3077] the right[3102] channel[3114] first ... E[Y|N]" (settles 3169 <= 3326!)

    // Top Hero Header (y = 58)
    g.tex(
      `\\text{Random-Sum Variance Blueprint:} \\quad \\textcolor{${P.gold}}{\\operatorname{var}(Y)}`,
      960,
      58,
      34,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );
    drawVelvetRule(g, 360, 1560, 92, P.gold, {a: intro * 0.5, glow: 6});

    // Subtle initial bookstore random-sum context before LTV blueprint lands
    const [preOut, bpIn] = phaseSwap(onAt(b, 860, 74));
    if (intro > 0.008 && preOut > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{Y} = \\textcolor{${P.cyan}}{X_1 + X_2 + \\dots + X_{\\textcolor{${P.gold}}{N}}}`,
        960,
        170,
        38,
        'formula',
        {color: P.white, a: intro * preOut, glow: 10},
      );
      if (tCondN > 0.008) {
        safeText(g, 'Condition on Store Count', 960, 232, 22, 'anchor', {
          color: P.gold,
          a: tCondN * preOut,
          weight: 700,
        });
      }
    }

    // TOP MASTER BLUEPRINT EQUATION (y = 166)
    if (tBlueprint > 0.008 && bpIn > 0.008) {
      drawPolyStrip(g, 280, 118, 1640, 214, {fill: P.gold, fillAlpha: 0.08 * tBlueprint, a: tBlueprint});
      drawVelvetRule(g, 280, 1640, 118, P.gold, {a: tBlueprint * 0.68, glow: 8});
      drawVelvetRule(g, 280, 1640, 214, P.gold, {a: tBlueprint * 0.68, double: true, glow: 8});
      g.tex(
        `\\textcolor{${P.gold}}{\\operatorname{var}(Y)} \\;=\\; \\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(Y \\mid N)\\bigr]} \\;+\\; \\textcolor{${P.green}}{\\operatorname{var}\\bigl(\\mathbb{E}[Y \\mid N]\\bigr)}`,
        960,
        166,
        38,
        'formula',
        {color: P.white, a: clamp(tBlueprint * 1.4) * bpIn, write: tBlueprint, glow: 12},
      );
    }

    // TWIN LUMINOUS BEZIER CHANNELS BRANCHING DOWNWARD
    const leftDim = mix(1.0, 0.42, ease(tCrackRight));
    if (tChannels > 0.008) {
      drawCalloutArc(g, [820, 222], [490, 314], {
        bend: 0.16,
        color: P.purple,
        st: 2.8,
        a: tChannels * 0.92 * leftDim,
        t: tChannels,
        arrow: true,
        glow: 10,
      });
      drawCalloutArc(g, [1205, 222], [1430, 314], {
        bend: -0.16,
        color: P.green,
        st: 2.8,
        a: tChannels * 0.96,
        t: tChannels,
        arrow: true,
        glow: mix(10, 16, tCrackRight),
      });
      // Center vertical dashed divider (arrow = false!)
      g.line([960, 258, 960, 766], P.axis, 1.3, tChannels * 0.44, false, false, true);
    }

    // =========================================================================
    // LEFT VIOLET CHANNEL (cx = 490): Within-Store Spending Spread
    // =========================================================================
    if (tLeftChan > 0.008) {
      const lCx = 490;
      const aL = tLeftChan * leftDim;
      g.tex(`\\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(Y \\mid N)\\bigr]}`, lCx, 352, 31, 'formula', {
        a: clamp(tLeftChan * 1.4) * leftDim,
        write: tLeftChan,
        glow: 10 * leftDim,
      });
      safeText(g, 'Within-Store Spending Spread', lCx, 404, 22, 'anchor', {
        color: P.purple,
        a: aL * 0.94,
        weight: 700,
      });

      // Living Geometry: Fixed n = 4 Bookstores, each with varying cyan spend & purple variance caliper!
      const xs = [215, 398, 582, 765];
      const spU = ease(tLeftSpread);
      const baseH = [52, 108, 68, 92];
      const curH = baseH.map((h, i) => mix(76, h, spU * clamp(1.3 - i * 0.08)));

      // Fixed N = n brace along top of store row (y = 446)
      drawBrace(g, xs[0] - 32, xs[3] + 32, 464, {
        dir: 'up',
        depth: 12,
        color: P.gold,
        st: 2.0,
        a: aL * 0.85,
        glow: 6 * leftDim,
      });
      g.tex(`\\textcolor{${P.gold}}{N = n}\\; (\\text{fixed count})`, lCx, 434, 20, 'formula', {
        color: P.gloss,
        a: aL * 0.9,
      });

      const barBaseY = 674;
      g.line([145, barBaseY, 835, barBaseY], P.gloss, 1.8, aL * 0.82);

      xs.forEach((sx, idx) => {
        drawOpenBookGlyph(g, sx, 496, 1.05, P.gold, {a: aL * 0.92, glow: 6 * leftDim});
        // Cyan spending bar rising beneath each store (pure g.poly, zero g.rect!)
        const h = curH[idx];
        drawPolyStrip(g, sx - 24, barBaseY - h, sx + 24, barBaseY, {
          fill: P.cyan,
          line: P.lightCyan,
          fillAlpha: 0.28 * aL,
          st: 1.8,
          a: aL,
          glow: 6 * leftDim,
        });
        // Subtle purple spread caliper & bell overlay once spending variation cues
        if (tLeftSpread > 0.008) {
          drawMiniBell(g, sx, barBaseY, 52, h * 0.62, P.purple, {
            a: tLeftSpread * 0.56 * leftDim,
            fillAlpha: 0.16,
            st: 1.8,
            glow: 5 * leftDim,
          });
          drawCaliper(g, sx - 32 * spU, sx + 32 * spU, barBaseY + 18, P.purple, {
            a: tLeftSpread * 0.9 * leftDim,
            st: 2.1,
            cap: 5,
            glow: 6 * leftDim,
          });
        }
        g.tex(`X_${idx + 1}`, sx, barBaseY + 46, 20, 'formula', {color: P.cyan, a: aL * 0.92});
      });
    }

    // =========================================================================
    // RIGHT EMERALD CHANNEL (cx = 1430): Store-Count Fluctuation
    // =========================================================================
    if (tRightChan > 0.008) {
      const rCx = 1430;
      const aR = tRightChan;
      // Subtle focus wash when SEG 10 targets the right channel first
      if (tCrackRight > 0.008) {
        drawPolyStrip(g, 1018, 304, 1842, 766, {
          fill: P.green,
          fillAlpha: 0.065 * tCrackRight,
          a: tCrackRight,
        });
      }

      g.tex(`\\textcolor{${P.green}}{\\operatorname{var}\\bigl(\\mathbb{E}[Y \\mid N]\\bigr)}`, rCx, 352, 31, 'formula', {
        a: clamp(tRightChan * 1.4),
        write: tRightChan,
        glow: mix(10, 16, tCrackRight),
      });
      safeText(g, 'Store-Count Fluctuation', rCx, 404, 22, 'anchor', {
        color: P.green,
        a: aR * 0.96,
        weight: 700,
      });

      // Living Geometry: Three realizations N = 2, 4, 6 with IDENTICAL average store spend blocks!
      const swU = ease(tRightSwing);
      const rows = [
        {n: 2, y: 486, label: 'N = 2'},
        {n: 4, y: 558, label: 'N = 4'},
        {n: 6, y: 630, label: 'N = 6'},
      ];
      const segStart = 1142;
      const segW = 92;
      g.line([segStart, 446, segStart, 672], P.gloss, 1.8, aR * 0.82);

      rows.forEach((r, ri) => {
        const uRow = ease(clamp(aR * 1.35 - ri * 0.16));
        if (uRow <= 0.01) return;
        g.tex(`\\textcolor{${P.gold}}{${r.label}}`, 1078, r.y, 21, 'formula', {a: uRow * 0.95});
        const shownCount = mix(3, r.n, swU);
        const totalW = shownCount * segW;
        // Draw uniform average-spend segments (zero internal jitter!)
        for (let k = 0; k < r.n; k++) {
          const x0 = segStart + k * segW + 4;
          const x1 = Math.min(segStart + totalW, segStart + (k + 1) * segW - 4);
          if (x1 <= x0 + 2) continue;
          drawPolyStrip(g, x0, r.y - 18, x1, r.y + 18, {
            fill: P.green,
            line: P.lightCyan,
            fillAlpha: 0.24 * uRow,
            st: 1.6,
            a: uRow,
            glow: 5,
          });
          if (x1 - x0 > 44) {
            drawOpenBookGlyph(g, (x0 + x1) * 0.5, r.y, 0.56, P.gold, {a: uRow * 0.88, glow: 3});
          }
        }
        drawGlowDot(g, segStart + totalW, r.y, 5.0, P.green, {a: uRow, glow: 10});
      });

      // Emerald swing caliper spanning between N = 2 tip and N = 6 tip (y = 684)
      if (tRightSwing > 0.008) {
        const tipMin = segStart + mix(3, 2, swU) * segW;
        const tipMax = segStart + mix(3, 6, swU) * segW;
        drawCaliper(g, tipMin, tipMax, 684, P.green, {a: tRightSwing * 0.94, st: 2.6, cap: 8, glow: 10});
        // Smooth handoff below caliper: "Swings driven by N" -> "E[Y | N] = N E[X]"
        const [swOut, crackIn] = phaseSwap(tCrackRight);
        if (swOut > 0.008) {
          safeText(g, 'Swings Driven by Random Count', (tipMin + tipMax) * 0.5, 728, 20, 'anchor', {
            color: P.green,
            a: tRightSwing * swOut,
            weight: 700,
          });
        }
        if (crackIn > 0.008) {
          g.tex(
            `\\text{Known:}\\quad \\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]} = \\textcolor{${P.gold}}{N}\\,\\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
            rCx,
            732,
            26,
            'formula',
            {color: P.white, a: crackIn, glow: 12},
          );
        }
      }
    }

    // BOTTOM SYMBOL-TYPE COMPASS (y = 820, strictly clear above y = 885!)
    if (tTypeSort > 0.008) {
      drawVelvetRule(g, 240, 1680, 782, P.axis, {a: tTypeSort * 0.48, glow: 0});
      // Left soft ellipse halo: Random Variables
      g.path(ellipsePoints(610, 824, 215, 28, 44), P.gold, 1.8, tTypeSort * 0.72, false, false, 6);
      g.tex(`\\textcolor{${P.gold}}{N,\\; Y} \\;\\;\\text{random variables}`, 610, 824, 22, 'formula', {
        color: P.white,
        a: clamp(tTypeSort * 1.4),
        write: tTypeSort,
      });
      // Right soft ellipse halo: Deterministic Constants
      g.path(ellipsePoints(1310, 824, 245, 28, 44), P.cyan, 1.8, tTypeSort * 0.72, false, false, 6);
      g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[X],\\; \\operatorname{var}(X)} \\;\\;\\text{fixed constants}`, 1310, 824, 22, 'formula', {
        color: P.white,
        a: clamp(tTypeSort * 1.4),
        write: tTypeSort,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s42: QUESTION HOLD #4 — Scaling Variance by the Constant E[X]
  // kind="question" | frames=3262 | speechFrames=3262 | holdFrames=180
  // - STRICTLY frozen via bLock at freezeF = row.frames - 15 (3247) -> 0 shimmer!
  // - Timer zone (860..1060, 760..895) & subtitle band (y>=885) 100% SPOTLESS #000000!
  // - NEVER draws custom countdown circle! ALL 3 options 100% neutral with uniform P.gold rings!
  // --------------------------------------------------------------------------
  s42_bookstore_variance_question: (g, b, row) => {
    const freezeF = row.frames - 15; // 3247: 100% frozen before speechEnd & across all 180f hold!
    const bLock = b.frame > freezeF ? new Clock(row, freezeF) : b;

    const intro = bLock.intro(0.5);
    const tKnown = onAt(bLock, 521, 76); // SEG 02: "E[Y | N] = N * E[X]" (521..784)
    const tAskVar = onAt(bLock, 1054, 82); // SEG 03: "var(N * E[X])" (1054..1186)
    const tCyanBadge = onAt(bLock, 1265, 76); // SEG 04: "steady[1265] cyan[1294] badge[1322] beneath E[X]"
    const tConstC = onAt(bLock, 1518, 76); // SEG 05: "E[X] is NOT random ... constant c[1748] like $100"
    const tHundred = onAt(bLock, 1748, 72); // SEG 05: "c like one hundred dollars"
    const tVarCN = onAt(bLock, 1975, 86); // SEG 06: "var(c * N)" (1975..2206)
    const tPullCue = onAt(bLock, 2304, 68); // SEG 07: "how any deterministic constant pulls out of variance"
    const tOptA = onAt(bLock, 2595, 58); // SEG 08: "E[X] var(N)" (finishes 2653)
    const tOptB = onAt(bLock, 2708, 58); // SEG 08: "(E[X])^2 var(N)" (finishes 2766)
    const tOptC = onAt(bLock, 2860, 58); // SEG 08: "var(X) var(N)" (finishes 2918)
    const tAskFinal = onAt(bLock, 2992, 66); // SEG 09: "Which exact expression equals var(N E[X])?" (finishes 3058 << 3247!)

    // Top Neutral Question Header (y = 58)
    safeText(g, 'Checkpoint  ·  Scaling Variance by a Constant', 960, 58, 32, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });
    drawVelvetRule(g, 360, 1560, 92, P.gold, {a: intro * 0.52, glow: 6});

    // Upper-Center Shared Formula Strip (y = 148..236)
    if (tKnown > 0.008) {
      g.tex(
        `\\text{Conditional Mean:}\\quad \\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]} = \\textcolor{${P.gold}}{N} \\cdot \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`,
        960,
        146,
        30,
        'formula',
        {color: P.white, a: clamp(tKnown * 1.4), write: tKnown, glow: 8},
      );
    }
    if (tAskVar > 0.008) {
      g.tex(
        `\\operatorname{var}\\bigl(\\textcolor{${P.green}}{\\mathbb{E}[Y \\mid N]}\\bigr) \\;=\\; \\operatorname{var}\\bigl(\\textcolor{${P.gold}}{N} \\cdot \\textcolor{${P.cyan}}{\\mathbb{E}[X]}\\bigr) \\;=\\; \\textcolor{${P.gold}}{?}`,
        960,
        222,
        36,
        'formula',
        {color: P.white, a: clamp(tAskVar * 1.4), write: tAskVar, glow: 10},
      );
    }

    // Center Vertical Dashed Divider (y = 286..726, strictly above y = 760 so timer zone stays spotless!)
    g.line([960, 286, 960, 726], P.axis, 1.3, intro * 0.42, false, false, true);

    // =========================================================================
    // LEFT VISUAL STAGE (x in [105..885], y in [290..735]):
    // Steady Cyan Constant Badge + Random Count N -> Scaled c*N Geometry
    // (Leaves (860..1060, 760..895) 100% SPOTLESS #000000!)
    // =========================================================================
    const lCx = 490;

    // Steady Cyan Badge beneath E[X] (soft elliptical badge — ZERO g.rect!)
    if (tCyanBadge > 0.008) {
      const aB = ease(tCyanBadge);
      g.poly(ellipsePoints(lCx, 356, 250, 42, 52), {
        fill: P.cyan,
        fillAlpha: 0.10 * aB,
        a: aB,
        st: 0,
        main: false,
      });
      g.path(ellipsePoints(lCx, 356, 250, 42, 52), P.cyan, 2.2, aB * 0.92, false, false, 10);
      drawCalloutArc(g, [lCx + 216, 332], [1132, 250], {
        bend: 0.14,
        color: P.cyan,
        st: 2.0,
        a: aB * 0.82,
        t: aB,
        arrow: true,
        glow: 6,
      });

      const [cRawOut, cValIn] = phaseSwap(tHundred);
      if (cRawOut > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{\\mathbb{E}[X]} \\;\\text{— steady constant } \\textcolor{${P.cyan}}{c}`,
          lCx,
          356,
          24,
          'formula',
          {color: P.white, a: aB * cRawOut, glow: 6},
        );
      }
      if (cValIn > 0.008) {
        g.tex(
          `\\textcolor{${P.cyan}}{c = \\mathbb{E}[X] = \\$100} \\quad (\\text{not random})`,
          lCx,
          356,
          24,
          'formula',
          {color: P.white, a: cValIn, glow: 6},
        );
      }
    }

    // Random Store Count N Distribution Axis (y = 516)
    if (tConstC > 0.008) {
      const aN = ease(tConstC);
      const axX0 = 156;
      const axX1 = 816;
      const yN = 518;
      g.line([axX0, yN, axX1, yN], P.gloss, 2.0, aN * 0.85, true);
      g.tex(`\\textcolor{${P.gold}}{N}`, axX1 + 26, yN, 24, 'formula', {a: aN});

      const stems: readonly [number, number][] = [
        [2, 28],
        [4, 52],
        [6, 74],
        [8, 52],
        [10, 28],
      ];
      stems.forEach(([val, h]) => {
        const sx = mix(axX0 + 60, axX1 - 60, (val - 2) / 8);
        g.line([sx, yN, sx, yN - h * aN], P.gold, 3.0, aN * 0.9, false, false, false, 8);
        drawGlowDot(g, sx, yN - h * aN, 4.8, P.gold, {a: aN, glow: 8});
      });
      safeText(g, 'Random Count', 228, 444, 20, 'anchor', {color: P.gold, a: aN * 0.9, weight: 700});
      drawCaliper(g, mix(axX0 + 60, axX1 - 60, 0.25), mix(axX0 + 60, axX1 - 60, 0.75), yN + 22, P.gold, {
        a: aN * 0.86,
        st: 2.0,
        cap: 5,
        glow: 6,
      });
      g.tex(`\\operatorname{var}(N)`, lCx, yN + 46, 20, 'formula', {color: P.gold, a: aN * 0.92});
    }

    // Scaled Random Variable c * N Axis (y = 668, cleanly above y = 760!)
    if (tVarCN > 0.008) {
      const aCN = ease(tVarCN);
      const axX0 = 136;
      const axX1 = 836;
      const yCN = 670;
      g.line([axX0, yCN, axX1, yCN], P.gloss, 2.0, aCN * 0.85, true);
      g.tex(`\\textcolor{${P.cyan}}{c}\\textcolor{${P.gold}}{N}`, axX1 + 30, yCN, 24, 'formula', {a: aCN});

      const stems: readonly [number, number][] = [
        [2, 24],
        [4, 44],
        [6, 62],
        [8, 44],
        [10, 24],
      ];
      stems.forEach(([val, h]) => {
        const sx = mix(axX0 + 48, axX1 - 48, (val - 2) / 8);
        g.line([sx, yCN, sx, yCN - h * aCN], P.lightCyan, 3.0, aCN * 0.9, false, false, false, 8);
        drawGlowDot(g, sx, yCN - h * aCN, 4.8, P.lightCyan, {a: aCN, glow: 8});
      });
      // Neutral question brace beneath cN (ZERO spoiler of c^2!)
      drawCaliper(g, mix(axX0 + 48, axX1 - 48, 0.18), mix(axX0 + 48, axX1 - 48, 0.82), yCN + 22, P.white, {
        a: aCN * 0.88,
        st: 2.0,
        cap: 5,
        glow: 6,
      });
      g.tex(`\\operatorname{var}(\\textcolor{${P.cyan}}{c}\\textcolor{${P.gold}}{N}) = \\textcolor{${P.gold}}{?}`, lCx, yCN + 48, 22, 'formula', {
        color: P.white,
        a: aCN,
      });
    }

    // =========================================================================
    // RIGHT PANEL (x in [1035..1845], y in [295..720]):
    // Three 100% NEUTRAL, UNIFORM P.gold-RINGED CANDIDATES (ZERO SPOILERS!)
    // Strictly x >= 1060 and y <= 730 -> (860..1060, 760..895) SPOTLESS #000000!
    // =========================================================================
    const rCx = 1440;
    if (tPullCue > 0.008) {
      g.tex(
        `\\text{Pull constant } \\textcolor{${P.cyan}}{c = \\mathbb{E}[X]} \\text{ outside } \\operatorname{var}(\\cdot):`,
        rCx,
        336,
        24,
        'formula',
        {color: P.gloss, a: clamp(tPullCue * 1.4), write: tPullCue},
      );
      drawVelvetRule(g, 1085, 1795, 376, P.axis, {a: tPullCue * 0.5, glow: 0});
    }

    const ringGlow = mix(8, 13, ease(tAskFinal));
    const optXRing = 1152;
    const optXEq = 1216;

    const options: readonly {t: number; letter: string; latex: string; y: number}[] = [
      {t: tOptA, letter: 'A', latex: `\\mathbb{E}[X]\\,\\operatorname{var}(N)`, y: 452},
      {t: tOptB, letter: 'B', latex: `\\bigl(\\mathbb{E}[X]\\bigr)^2\\,\\operatorname{var}(N)`, y: 556},
      {t: tOptC, letter: 'C', latex: `\\operatorname{var}(X)\\,\\operatorname{var}(N)`, y: 660},
    ];

    for (const opt of options) {
      if (opt.t <= 0.008) continue;
      const aO = ease(opt.t);
      // Uniform neutral P.gold ring for EVERY option (100% unbiased!)
      g.poly(ellipsePoints(optXRing, opt.y, 24, 24, 36), {
        fill: P.gold,
        fillAlpha: 0.11 * aO,
        a: aO,
        st: 0,
        main: false,
      });
      drawRing(g, optXRing, opt.y, 24, P.gold, {st: 2.5, a: aO, glow: ringGlow});
      safeText(g, opt.letter, optXRing, opt.y, 24, 'anchor', {
        color: P.gold,
        a: aO,
        weight: 700,
      });
      g.tex(opt.latex, optXEq, opt.y, 34, 'formula', {
        color: P.white,
        align: 'left',
        a: clamp(opt.t * 1.4),
        write: opt.t,
        glow: 6,
      });
    }
  },

  // --------------------------------------------------------------------------
  // s43: Between-Store-Count Term: (E[X])² var(N)
  // frames=3673 | speechFrames=3634 | maxAnimFinish<=3619
  // --------------------------------------------------------------------------
  s43_between_store_count_term: (g, b) => {
    const intro = b.intro(0.5);
    const tSquareLock = onAt(b, 36, 76); // SEG 01: "constant squares[36] as it leaves variance"
    const tHeroEq = onAt(b, 432, 86); // SEG 02: "square[450] of E[X] multiplied by var(N)"
    const tVarCN = onAt(b, 943, 98); // SEG 04: "For any constant c, var(cN) = c^2 var(N)"
    const tSubEX = onAt(b, 1316, 78); // SEG 05: "Setting c = E[X] pulls out (E[X])^2"
    const tUnits = onAt(b, 1555, 82); // SEG 06: "Units agree too ... dollars squared"
    const tDimMatch = onAt(b, 1948, 86); // SEG 07: "Dimensionless var(N) times dollars squared (E[X])^2"
    const tBundleSwap = onAt(b, 2298, 84); // SEG 08: "fixed hundred dollar bundle with zero internal spread"
    const tBundleSwing = onAt(b, 2676, 102); // SEG 09: "random store visits N still swing ... 100^2 var(N)"
    const tHalfPuzzle = onAt(b, 3312, 92); // SEG 11: "one half of our variance puzzle glows finished" (settles 3404 <= 3619!)

    const [geomOut, bundleIn] = phaseSwap(tBundleSwap);

    // Top Hero Header (y = 62)
    g.tex(
      `\\textcolor{${P.green}}{\\operatorname{var}\\bigl(\\mathbb{E}[Y \\mid N]\\bigr)} \\;=\\; \\textcolor{${P.cyan}}{\\bigl(\\mathbb{E}[X]\\bigr)^2}\\,\\textcolor{${P.gold}}{\\operatorname{var}(N)}`,
      960,
      62,
      36,
      'formula',
      {color: P.white, a: intro * clamp(0.65 + 0.35 * tSquareLock), glow: 12},
    );
    drawVelvetRule(g, 310, 1610, 100, P.green, {a: intro * 0.62, glow: 8});

    // Vertical Dashed Divider (arrow = false!)
    g.line([995, 136, 995, 830], P.axis, 1.3, intro * 0.44, false, false, true);

    // =========================================================================
    // LEFT STAGE (x in [95..955]):
    // Phase A: Exact 1:1 Quadratic Area Scaling (d -> c*d => Area d^2 -> c^2 d^2)
    // Phase B: Fixed $100 Bookstore Bundle World (var(X) = 0, var(Y) = 100^2 var(N))
    // =========================================================================
    const lCx = 525;

    if (geomOut > 0.008) {
      const aG = intro * geomOut;
      const scaleU = ease(tVarCN);
      const [cLblOut, exLblIn] = phaseSwap(tSubEX);

      // Left-Top Reference Square: 1x1 unit deviation square for N (side = 94px, EXACT 1:1!)
      const side1 = 94;
      const sq1X = 212;
      const sq1Y = 398;
      drawPolyStrip(g, sq1X, sq1Y - side1, sq1X + side1, sq1Y, {
        fill: P.gold,
        line: P.gold,
        fillAlpha: 0.22 * aG,
        st: 2.4,
        a: aG,
        glow: 10,
      });
      drawBrace(g, sq1X, sq1X + side1, sq1Y + 10, {dir: 'down', depth: 11, color: P.gold, st: 2.0, a: aG});
      g.tex(`\\Delta N`, sq1X + side1 * 0.5, sq1Y + 46, 22, 'formula', {color: P.gold, a: aG});
      g.tex(`(\\Delta N)^2`, sq1X + side1 * 0.5, sq1Y - side1 * 0.5, 20, 'formula', {color: P.white, a: aG});
      safeText(g, 'Count Deviation', sq1X + side1 * 0.5, 256, 20, 'anchor', {color: P.gold, a: aG * 0.9, weight: 700});

      // Curved Scaling Arrow from 1x1 square to c x c square
      if (tVarCN > 0.008) {
        drawCalloutArc(g, [sq1X + side1 + 20, sq1Y - side1 * 0.5], [472, 352], {
          bend: -0.22,
          color: P.cyan,
          st: 2.4,
          a: scaleU * aG,
          t: scaleU,
          arrow: true,
          glow: 8,
        });
        if (cLblOut > 0.008) {
          g.tex(`\\times\\, \\textcolor{${P.cyan}}{c}`, 392, 294, 24, 'formula', {color: P.white, a: scaleU * aG * cLblOut});
        }
        if (exLblIn > 0.008) {
          g.tex(`\\times\\, \\textcolor{${P.cyan}}{\\mathbb{E}[X]}`, 392, 294, 24, 'formula', {color: P.white, a: aG * exLblIn});
        }
      }

      // Scaled 3x3 exact 1:1 square representing c = 3 (side = 3 * 94 = 282px -> 9 sub-squares = c^2!)
      const mult = mix(1.0, 3.0, scaleU);
      const side2 = side1 * mult;
      const sq2X = 502;
      const sq2Y = 556;
      drawPolyStrip(g, sq2X, sq2Y - side2, sq2X + side2, sq2Y, {
        fill: P.green,
        line: P.green,
        fillAlpha: 0.17 * aG * clamp(0.4 + 0.6 * scaleU),
        st: 2.6,
        a: aG * clamp(0.35 + 0.65 * scaleU),
        glow: 12,
      });
      // Exact 3x3 internal dashed grid showing c^2 = 9 unit squares, split cleanly around center label (arrow = false!)
      if (scaleU > 0.15) {
        const gA = ease((scaleU - 0.15) / 0.85) * aG * 0.58;
        const sqCy = sq2Y - side2 * 0.5;
        const sqTop = sq2Y - side2;
        const gapY = 28 * ease(scaleU);
        for (let k = 1; k <= 2; k++) {
          const gx = sq2X + (side2 * k) / 3;
          const gy = sq2Y - (side2 * k) / 3;
          if (sqCy - gapY > sqTop + 3) {
            g.line([gx, sqTop, gx, sqCy - gapY], P.cyan, 1.4, gA, false, false, true);
          }
          if (sqCy + gapY < sq2Y - 3) {
            g.line([gx, sqCy + gapY, gx, sq2Y], P.cyan, 1.4, gA, false, false, true);
          }
          g.line([sq2X, gy, sq2X + side2, gy], P.cyan, 1.4, gA, false, false, true);
        }
      }
      // Side length braces & centered area formula
      if (scaleU > 0.05) {
        drawBrace(g, sq2X, sq2X + side2, sq2Y + 12, {dir: 'down', depth: 12, color: P.cyan, st: 2.0, a: scaleU * aG});
        if (cLblOut > 0.008) {
          g.tex(`\\textcolor{${P.cyan}}{c}\\,\\Delta N`, sq2X + side2 * 0.5, sq2Y + 48, 23, 'formula', {
            color: P.gold,
            a: scaleU * aG * cLblOut,
          });
          g.tex(`\\textcolor{${P.cyan}}{c^2}\\,(\\Delta N)^2`, sq2X + side2 * 0.5, sq2Y - side2 * 0.5, 28, 'formula', {
            color: P.white,
            a: scaleU * aG * cLblOut,
            glow: 10,
          });
        }
        if (exLblIn > 0.008) {
          g.tex(`\\textcolor{${P.cyan}}{\\mathbb{E}[X]}\\,\\Delta N`, sq2X + side2 * 0.5, sq2Y + 48, 23, 'formula', {
            color: P.gold,
            a: aG * exLblIn,
          });
          g.tex(`\\textcolor{${P.cyan}}{(\\mathbb{E}[X])^2}\\,(\\Delta N)^2`, sq2X + side2 * 0.5, sq2Y - side2 * 0.5, 26, 'formula', {
            color: P.white,
            a: aG * exLblIn,
            glow: 10,
          });
        }
      }

      // Bottom Geometric Caption (y = 752)
      if (tHeroEq > 0.008) {
        g.tex(
          `\\text{Scaling length by } \\textcolor{${P.cyan}}{c} \\text{ scales squared area by } \\textcolor{${P.cyan}}{c^2}`,
          lCx,
          756,
          22,
          'formula',
          {color: P.gloss, a: tHeroEq * aG * 0.94},
        );
      }
    }

    // PHASE B: Fixed $100 Bookstore Bundle World (SEG 08-10)
    if (bundleIn > 0.008) {
      const aB = bundleIn;
      safeText(g, 'Zero Within-Store Spread  ·  Fixed $100 Bundle', lCx, 174, 22, 'anchor', {
        color: P.cyan,
        a: aB,
        weight: 700,
      });
      g.tex(`X_i \\equiv \\$100 \\qquad (\\operatorname{var}(X) = 0)`, lCx, 224, 26, 'formula', {
        color: P.white,
        a: aB,
      });

      const baseY = 632;
      g.line([150, baseY, 900, baseY], P.gloss, 2.0, aB * 0.85, true);
      const swU = ease(tBundleSwing);

      const cols = [1, 2, 3, 4, 5];
      const blockH = 56; // Exact 1:1 uniform $100 bundle height!
      cols.forEach((nVal, ci) => {
        const cx = mix(220, 820, ci / 4);
        const colA = ease(clamp(aB * 1.4 - ci * 0.1));
        for (let k = 0; k < nVal; k++) {
          const yBot = baseY - k * (blockH + 4);
          const yTop = yBot - blockH;
          drawPolyStrip(g, cx - 34, yTop, cx + 34, yBot, {
            fill: P.cyan,
            line: P.lightCyan,
            fillAlpha: 0.24 * colA,
            st: 1.6,
            a: colA,
            glow: 5,
          });
          drawOpenBookGlyph(g, cx, (yTop + yBot) * 0.5, 0.54, P.gold, {a: colA * 0.86, glow: 3});
        }
        g.tex(`N=${nVal}`, cx, baseY + 28, 20, 'formula', {color: P.gold, a: colA});
        g.tex(`\\$${nVal * 100}`, cx, baseY - nVal * (blockH + 4) - 20, 19, 'formula', {
          color: P.green,
          a: colA * clamp(0.45 + 0.55 * swU),
        });
      });

      if (tBundleSwing > 0.008) {
        drawCaliper(g, 220, 820, 706, P.green, {a: swU * aB, st: 2.6, cap: 8, glow: 10});
        g.tex(
          `\\operatorname{var}(Y) \\;=\\; \\textcolor{${P.cyan}}{100^2}\\,\\textcolor{${P.gold}}{\\operatorname{var}(N)}`,
          lCx,
          762,
          30,
          'formula',
          {color: P.white, a: clamp(tBundleSwing * 1.4) * aB, write: tBundleSwing, glow: 12},
        );
      }
    }

    // =========================================================================
    // RIGHT ANALYTICAL & DIMENSIONAL COLUMN (x in [1035..1860], rCx = 1448)
    // =========================================================================
    const rCx = 1448;

    // Row 1 (y = 186): Constant scaling rule
    if (tVarCN > 0.008) {
      g.tex(
        `\\operatorname{var}(\\textcolor{${P.cyan}}{c}\\,\\textcolor{${P.gold}}{N}) \\;=\\; \\textcolor{${P.cyan}}{c^2}\\,\\textcolor{${P.gold}}{\\operatorname{var}(N)}`,
        rCx,
        186,
        32,
        'formula',
        {color: P.white, a: clamp(tVarCN * 1.4), write: tVarCN, glow: 8},
      );
    }

    // Row 2 (y = 286): Substituting c = E[X]
    if (tSubEX > 0.008) {
      drawPolyStrip(g, 1055, 240, 1842, 336, {fill: P.green, fillAlpha: 0.10 * tSubEX, a: tSubEX});
      drawVelvetRule(g, 1055, 1842, 240, P.green, {a: tSubEX * 0.72, glow: 6});
      drawVelvetRule(g, 1055, 1842, 336, P.green, {a: tSubEX * 0.72, glow: 6});
      g.tex(
        `\\textcolor{${P.cyan}}{c = \\mathbb{E}[X]} \\;\\Longrightarrow\\; \\textcolor{${P.green}}{\\bigl(\\mathbb{E}[X]\\bigr)^2\\,\\operatorname{var}(N)}`,
        rCx,
        288,
        29,
        'formula',
        {color: P.white, a: clamp(tSubEX * 1.4), write: tSubEX, glow: 12},
      );
    }

    // Row 3 & 4 (y = 398..582): Dimensional Units Verification
    if (tUnits > 0.008) {
      safeText(g, 'Dimensional Verification', rCx, 396, 22, 'anchor', {
        color: P.gold,
        a: tUnits,
        weight: 700,
      });
      g.tex(
        `Y \\text{ in } \\$ \\;\\Longrightarrow\\; \\operatorname{var}(Y) \\text{ in } \\textcolor{${P.gold}}{\\$^2}`,
        rCx,
        456,
        26,
        'formula',
        {color: P.white, a: clamp(tUnits * 1.4), write: tUnits},
      );
    }
    if (tDimMatch > 0.008) {
      const aD = ease(tDimMatch);
      g.tex(
        `\\textcolor{${P.cyan}}{\\bigl(\\mathbb{E}[X]\\bigr)^2} \\;\\cdot\\; \\textcolor{${P.gold}}{\\operatorname{var}(N)} \\;=\\; \\textcolor{${P.green}}{\\$^2} \\quad \\checkmark`,
        rCx,
        536,
        29,
        'formula',
        {color: P.white, a: clamp(tDimMatch * 1.4), write: tDimMatch, glow: 8},
      );
      drawBrace(g, 1266, 1372, 566, {dir: 'down', depth: 11, color: P.cyan, st: 1.9, a: aD, glow: 4});
      g.tex(`\\$^2`, 1319, 604, 21, 'formula', {color: P.cyan, a: aD});
      drawBrace(g, 1404, 1510, 566, {dir: 'down', depth: 11, color: P.gold, st: 1.9, a: aD, glow: 4});
      g.tex(`1\\;(\\text{count})`, 1457, 604, 19, 'formula', {color: P.gold, a: aD});
    }

    // Row 5 (y = 668..818): Half-Puzzle Progress Tracker
    if (tHalfPuzzle > 0.008) {
      const aH = ease(tHalfPuzzle);
      drawVelvetRule(g, 1055, 1842, 650, P.axis, {a: aH * 0.55, glow: 0});
      safeText(g, 'Variance Puzzle  ·  One Half Locked', rCx, 688, 21, 'anchor', {
        color: P.gloss,
        a: aH,
        weight: 700,
      });
      g.tex(
        `\\operatorname{var}(Y) = \\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(Y \\mid N)]} \\;+\\; \\textcolor{${P.green}}{\\bigl(\\mathbb{E}[X]\\bigr)^2\\operatorname{var}(N)}`,
        rCx,
        748,
        26,
        'formula',
        {color: P.white, a: clamp(tHalfPuzzle * 1.4), write: tHalfPuzzle, glow: 10},
      );
      drawBrace(g, 1312, 1474, 774, {dir: 'down', depth: 10, color: P.purple, st: 1.8, a: aH, glow: 4});
      g.tex(`\\text{to solve}`, 1393, 810, 19, 'formula', {color: P.purple, a: aH * 0.94});
      drawBrace(g, 1520, 1712, 774, {dir: 'down', depth: 10, color: P.green, st: 1.8, a: aH, glow: 6});
      g.tex(`\\checkmark`, 1616, 810, 21, 'formula', {color: P.green, a: aH});
    }
  },

  // --------------------------------------------------------------------------
  // s44: Within-Store Conditional Variance: var(Y | N) = N var(X)
  // frames=3868 | speechFrames=3829 | maxAnimFinish<=3814
  // --------------------------------------------------------------------------
  s44_within_store_cond_variance: (g, b) => {
    const intro = b.intro(0.5);
    const tFreeze = onAt(b, 458, 86); // SEG 02: "frozen conditional universe ... exactly little n bookstores"
    const tReplaceN = onAt(b, 782, 74); // SEG 03: "Replace capital N with fixed integer little n"
    const tStep1 = onAt(b, 1072, 96); // SEG 04: "var(X_1 + ... + X_n | N = n)"
    const tDropBar = onAt(b, 1562, 82); // SEG 05: "N independent of every X_i, drop conditioning bar"
    const tSlashCond = onAt(b, 1724, 78); // SEG 05: "drop[1724] the conditioning bar N = n cleanly"
    const tMutIndep = onAt(b, 2144, 78); // SEG 06: "mutually independent random variables"
    const tSumVars = onAt(b, 2321, 92); // SEG 07: "variance of sum equals sum of individual variances"
    const tNVarX = onAt(b, 2692, 92); // SEG 08: "all little n stores share variance var(X) -> n var(X)"
    const tEveryReal = onAt(b, 3068, 74); // SEG 09: "both sides equal n var(X) for every N = n"
    const tPromote = onAt(b, 3440, 108); // SEG 10: "promoting[3440] to random variables locks var(Y | N) = N var(X)" (settles 3548 <= 3814!)

    const [nFixedOut, rvPromoIn] = phaseSwap(tPromote);

    // Top Hero Header (y = 60)
    g.tex(
      `\\text{Within-Store Channel:} \\quad \\textcolor{${P.purple}}{\\operatorname{var}(Y \\mid N)}`,
      960,
      60,
      36,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );
    drawVelvetRule(g, 380, 1540, 96, P.purple, {a: intro * 0.58, glow: 8});

    // Vertical Dashed Divider (arrow = false!)
    g.line([970, 134, 970, 836], P.axis, 1.3, intro * 0.44, false, false, true);

    // =========================================================================
    // LEFT FROZEN CONDITIONAL UNIVERSE STAGE (x in [88..938], lCx = 513)
    // =========================================================================
    const lCx = 513;

    // Universe Header Banner (phaseSwap at RV promotion)
    if (tFreeze > 0.008 && nFixedOut > 0.008) {
      g.path(ellipsePoints(lCx, 176, 224, 32, 48), P.gold, 2.0, tFreeze * nFixedOut * 0.85, false, false, 8);
      g.tex(`\\text{Frozen Universe:}\\quad \\textcolor{${P.gold}}{N = n}\\; (n = 4)`, lCx, 176, 24, 'formula', {
        color: P.white,
        a: tFreeze * nFixedOut,
      });
    }
    if (rvPromoIn > 0.008) {
      g.path(ellipsePoints(lCx, 176, 240, 32, 48), P.purple, 2.2, rvPromoIn * 0.94, false, false, 12);
      g.tex(`\\text{All Realizations } N = n \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{\\text{RV Identity}}`, lCx, 176, 23, 'formula', {
        color: P.white,
        a: rvPromoIn,
        glow: 8,
      });
    }

    // Decoupling Shield (N ⊥ {X_i}) separating N = n from the n bookstores (split cleanly around label!)
    if (tDropBar > 0.008) {
      const aD = ease(tDropBar);
      g.line([138, 242, 404, 242], P.green, 1.8, aD * 0.76, false, false, true);
      g.line([622, 242, 888, 242], P.green, 1.8, aD * 0.76, false, false, true);
      g.tex(`\\textcolor{${P.green}}{N \\perp \\{X_1, \\dots, X_n\\}}`, lCx, 242, 20, 'formula', {
        a: aD * 0.96,
        glow: 6,
      });
    }

    // Row of n = 4 Identical Bookstores + Cyan Spending Distributions + Purple Variance Calipers
    if (tFreeze > 0.008) {
      const aF = ease(tFreeze);
      const storeXs = [208, 411, 615, 818];
      const bellBaseY = 514;
      g.line([124, bellBaseY, 902, bellBaseY], P.gloss, 1.8, aF * 0.84);

      // Mutual independence dashed vertical shields between stores (split cleanly around ⊥; arrow = false!)
      if (tMutIndep > 0.008) {
        const aM = ease(tMutIndep);
        for (const divX of [310, 513, 716]) {
          g.line([divX, 294, divX, 372], P.cyan, 1.5, aM * 0.58, false, false, true);
          g.line([divX, 420, divX, 558], P.cyan, 1.5, aM * 0.58, false, false, true);
          g.tex(`\\perp`, divX, 396, 21, 'formula', {color: P.cyan, a: aM * 0.88});
        }
      }

      storeXs.forEach((sx, idx) => {
        const uS = ease(clamp(aF * 1.4 - idx * 0.12));
        if (uS <= 0.01) return;
        drawOpenBookGlyph(g, sx, 336, 1.0, P.gold, {a: uS * 0.94, glow: 6});
        g.tex(`X_${idx + 1}`, sx, 388, 22, 'formula', {color: P.cyan, a: uS});

        // Identical spending bell curve for each store
        drawMiniBell(g, sx, bellBaseY, 72, 74, P.cyan, {
          a: uS * 0.88,
          fillAlpha: 0.2,
          st: 2.3,
          glow: 6,
        });

        // Identical variance caliper beneath each bell once sum-of-variances cues
        if (tSumVars > 0.008) {
          const aV = ease(tSumVars);
          drawCaliper(g, sx - 42, sx + 42, bellBaseY + 20, P.purple, {a: aV, st: 2.3, cap: 6, glow: 8});
          const [vIdxOut, vSameIn] = phaseSwap(tNVarX);
          if (vIdxOut > 0.008) {
            g.tex(`\\operatorname{var}(X_${idx + 1})`, sx, bellBaseY + 52, 18, 'formula', {
              color: P.purple,
              a: aV * vIdxOut,
            });
          }
          if (vSameIn > 0.008) {
            g.tex(`\\operatorname{var}(X)`, sx, bellBaseY + 52, 19, 'formula', {
              color: P.purple,
              a: vSameIn,
              glow: 6,
            });
          }
        }
      });

      // Concatenated Horizontal Variance Accumulation Bar (y = 656..704) showing n identical var(X) blocks!
      if (tNVarX > 0.008) {
        const aBar = ease(tNVarX);
        const bStart = 173;
        const blockW = 170; // 4 * 170 = 680px -> x = 173..853
        const bY0 = 652;
        const bY1 = 702;

        for (let i = 0; i < 4; i++) {
          const uBlk = ease(clamp(aBar * 1.4 - i * 0.14));
          if (uBlk <= 0.01) continue;
          const x0 = bStart + i * blockW + 3;
          const x1 = bStart + (i + 1) * blockW - 3;
          drawPolyStrip(g, x0, bY0, x1, bY1, {
            fill: P.purple,
            line: P.purple,
            fillAlpha: 0.22 * uBlk,
            st: 2.0,
            a: uBlk,
            glow: 8,
          });
          g.tex(`\\operatorname{var}(X)`, (x0 + x1) * 0.5, (bY0 + bY1) * 0.5, 19, 'formula', {
            color: P.white,
            a: uBlk * 0.94,
          });
        }
        drawBrace(g, bStart + 3, bStart + 4 * blockW - 3, bY1 + 12, {
          dir: 'down',
          depth: 14,
          color: P.gold,
          st: 2.2,
          a: aBar,
          glow: 8,
        });
        if (nFixedOut > 0.008) {
          g.tex(`\\textcolor{${P.gold}}{n}\\,\\textcolor{${P.cyan}}{\\operatorname{var}(X)}`, lCx, 766, 28, 'formula', {
            a: aBar * nFixedOut,
            glow: 8,
          });
        }
        if (rvPromoIn > 0.008) {
          g.tex(`\\textcolor{${P.gold}}{N}\\,\\textcolor{${P.cyan}}{\\operatorname{var}(X)}`, lCx, 766, 28, 'formula', {
            a: rvPromoIn,
            glow: 12,
          });
        }
      }
    }

    // =========================================================================
    // RIGHT ALGEBRAIC PROOF LADDER (x in [1010..1865], rCx = 1438)
    // =========================================================================
    const rCx = 1438;

    // Step 0 -> Step 1: Replace N with fixed n in sum
    if (tReplaceN > 0.008) {
      g.tex(
        `\\text{Fix } \\textcolor{${P.gold}}{N = n}: \\qquad Y = X_1 + \\dots + X_{\\textcolor{${P.gold}}{n}}`,
        rCx,
        164,
        24,
        'formula',
        {color: P.gloss, a: clamp(tReplaceN * 1.4), write: tReplaceN},
      );
    }

    // Step 1 (y = 248): var(X_1 + ... + X_n | N = n) with smooth coral drop-slash!
    if (tStep1 > 0.008) {
      g.tex(
        `\\operatorname{var}(Y \\mid N = n) = \\operatorname{var}\\bigl(\\textcolor{${P.cyan}}{X_1 + \\dots + X_n} \\;\\mid\\; \\textcolor{${P.coral}}{N = n}\\bigr)`,
        rCx,
        250,
        25,
        'formula',
        {color: P.white, a: clamp(tStep1 * 1.4), write: tStep1, glow: 6},
      );
      // Coral slash cleanly across "| N = n" inside parentheses when dropped
      if (tSlashCond > 0.008) {
        const uS = ease(tSlashCond);
        g.line([1590, 269, mix(1590, 1682, uS), mix(269, 231, uS)], P.coral, 2.8, uS, false, false, false, 10);
      }
    }

    // Step 2 (y = 350): Conditioning dropped via N ⊥ X_i
    if (tSlashCond > 0.008) {
      g.tex(
        `= \\operatorname{var}\\bigl(\\textcolor{${P.cyan}}{X_1 + \\dots + X_n}\\bigr) \\qquad (\\textcolor{${P.green}}{N \\perp X_i})`,
        rCx,
        350,
        26,
        'formula',
        {color: P.white, a: clamp(tSlashCond * 1.4), write: tSlashCond, glow: 6},
      );
    }

    // Step 3 (y = 446): Sum of variances via mutual independence
    if (tSumVars > 0.008) {
      g.tex(
        `= \\operatorname{var}(X_1) + \\dots + \\operatorname{var}(X_n) \\qquad (\\textcolor{${P.cyan}}{\\text{indep.}})`,
        rCx,
        446,
        25,
        'formula',
        {color: P.white, a: clamp(tSumVars * 1.4), write: tSumVars, glow: 6},
      );
    }

    // Step 4 (y = 542): Identically distributed -> n * var(X)
    if (tNVarX > 0.008) {
      g.tex(
        `= \\textcolor{${P.gold}}{n}\\,\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\qquad (\\text{all } \\textcolor{${P.gold}}{N = n})`,
        rCx,
        542,
        29,
        'formula',
        {color: P.white, a: clamp(tNVarX * 1.4), write: tNVarX, glow: 8},
      );
    }

    // Promotion Arrow & Hero RV Equality Band (y = 664..796)
    if (tEveryReal > 0.008) {
      drawCalloutArc(g, [rCx, 580], [rCx, 650], {
        bend: 0.0,
        color: P.gold,
        st: 2.6,
        a: ease(tEveryReal),
        t: ease(tEveryReal),
        arrow: true,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{n \\mapsto N}`, rCx + 68, 614, 21, 'formula', {
        a: ease(tEveryReal),
        glow: 6,
      });
    }

    if (tPromote > 0.008) {
      drawPolyStrip(g, 1034, 668, 1842, 796, {fill: P.purple, fillAlpha: 0.14 * tPromote, a: tPromote});
      drawVelvetRule(g, 1034, 1842, 668, P.purple, {a: tPromote * 0.92, double: true, glow: 10});
      drawVelvetRule(g, 1034, 1842, 796, P.purple, {a: tPromote * 0.92, glow: 10});
      g.tex(
        `\\textcolor{${P.purple}}{\\operatorname{var}(Y \\mid N)} \\;=\\; \\textcolor{${P.gold}}{N}\\,\\textcolor{${P.cyan}}{\\operatorname{var}(X)}`,
        rCx,
        732,
        40,
        'formula',
        {color: P.white, a: clamp(tPromote * 1.4), write: tPromote, glow: 14},
      );
    }
  },

  // --------------------------------------------------------------------------
  // s45: Taking the Outer Expectation: Pulling Constant var(X) Outside
  // frames=3692 | speechFrames=3653 | maxAnimFinish<=3638
  // --------------------------------------------------------------------------
  s45_expected_cond_var_constant: (g, b) => {
    const intro = b.intro(0.5);
    const tRecall = onAt(b, 412, 76); // SEG 02: "var(Y | N) = N * var(X)"
    const tWrapE = onAt(b, 826, 72); // SEG 03: "unconditional expectation of both sides"
    const tWriteWrap = onAt(b, 1172, 92); // SEG 04: "E[var(Y | N)] = E[N * var(X)]"
    const tCheckType = onAt(b, 1924, 72); // SEG 06: "check the type of each symbol inside those brackets"
    const tTypeN = onAt(b, 2141, 68); // SEG 07: "Capital N is a random variable"
    const tTypeVarX = onAt(b, 2281, 84); // SEG 08: "Unconditional var(X) is NOT random, fixed constant number"
    const tSlideOut = onAt(b, 2675, 112); // SEG 09: "By linearity, var(X) slides right outside expectation"
    const tLockFinal = onAt(b, 2929, 96); // SEG 10: "locking E[var(Y | N)] = E[N] * var(X)"
    const tUnits = onAt(b, 3289, 92); // SEG 11: "Units check cleanly ... dimensionless E[N] * $^2 var(X)" (settles 3381 <= 3638!)

    const [lensOut, heroIn] = phaseSwap(tLockFinal);

    // Top Hero Header (y = 58)
    g.tex(
      `\\text{Final Gentle Step:} \\quad \\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(Y \\mid N)\\bigr]}`,
      960,
      58,
      36,
      'formula',
      {color: P.white, a: intro, glow: 10},
    );
    drawVelvetRule(g, 360, 1560, 94, P.purple, {a: intro * 0.56, glow: 8});

    // Row 1 (y = 166): Recalled RV Identity
    if (tRecall > 0.008) {
      const aR = mix(1.0, 0.55, ease(tWriteWrap));
      g.tex(
        `\\textcolor{${P.purple}}{\\operatorname{var}(Y \\mid N)} \\;=\\; \\textcolor{${P.gold}}{N} \\cdot \\textcolor{${P.cyan}}{\\operatorname{var}(X)}`,
        960,
        166,
        34,
        'formula',
        {color: P.white, a: clamp(tRecall * 1.4) * aR, write: tRecall, glow: 8 * aR},
      );
    }

    // Golden Expectation Wrapper Indicator (y = 224)
    if (tWrapE > 0.008) {
      drawCalloutArc(g, [960, 198], [960, 256], {
        bend: 0,
        color: P.gold,
        st: 2.4,
        a: ease(tWrapE),
        t: ease(tWrapE),
        arrow: true,
        glow: 8,
      });
      g.tex(`\\text{Apply } \\textcolor{${P.gold}}{\\mathbb{E}[\\,\\cdot\\,]}`, 1076, 224, 21, 'formula', {
        color: P.gloss,
        a: ease(tWrapE),
      });
    }

    // Row 2 (y = 304): Wrapped Expectation Equation E[var(Y|N)] = E[N * var(X)]
    if (tWriteWrap > 0.008) {
      g.tex(
        `\\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(Y \\mid N)\\bigr]} \\;=\\; \\textcolor{${P.gold}}{\\mathbb{E}}\\bigl[\\,\\textcolor{${P.gold}}{N} \\cdot \\textcolor{${P.cyan}}{\\operatorname{var}(X)}\\,\\bigr]`,
        960,
        304,
        40,
        'formula',
        {color: P.white, a: clamp(tWriteWrap * 1.4), write: tWriteWrap, glow: 12},
      );

      // Luminous Linearity Slide-Out Arc lifting var(X) outside E[...] (label sits cleanly ABOVE arc peak!)
      if (tSlideOut > 0.008) {
        const uSl = ease(tSlideOut);
        drawCalloutArc(g, [1174, 268], [1338, 268], {
          bend: -0.3,
          color: P.cyan,
          st: 2.8,
          a: uSl,
          t: uSl,
          arrow: true,
          glow: 14,
        });
        safeText(g, 'Linearity Pull-Out', 1256, 198, 20, 'anchor', {
          color: P.cyan,
          a: uSl,
          weight: 700,
        });
      }
    }

    // =========================================================================
    // LOWER STAGE PHASE A (y = 390..770): Living Symbol-Type Inspector Lens
    // =========================================================================
    if (tCheckType > 0.008 && lensOut > 0.008) {
      const aL = lensOut;
      drawVelvetRule(g, 280, 1640, 372, P.axis, {a: tCheckType * aL * 0.45, glow: 0});
      safeText(g, 'Random vs. Constant', 960, 588, 22, 'anchor', {
        color: P.gloss,
        a: tCheckType * aL * 0.92,
        weight: 700,
      });

      // LEFT ORBITAL LENS: Capital N = Random Variable (cx = 560, cy = 588)
      if (tTypeN > 0.008) {
        const aN = ease(tTypeN) * aL;
        drawCalloutArc(g, [1054, 336], [646, 488], {
          bend: 0.14,
          color: P.gold,
          st: 2.2,
          a: aN * 0.85,
          t: ease(tTypeN),
          arrow: true,
          glow: 8,
        });
        g.poly(ellipsePoints(560, 588, 240, 112, 56), {fill: P.gold, fillAlpha: 0.08 * aN, a: aN, st: 0, main: false});
        g.path(ellipsePoints(560, 588, 240, 112, 56), P.gold, 2.4, aN * 0.92, false, false, 10);

        // Mini discrete PMF stems for random store count N
        const axY = 616;
        g.line([416, axY, 704, axY], P.gloss, 1.6, aN * 0.8);
        const heights = [26, 56, 82, 62, 34];
        heights.forEach((h, i) => {
          const sx = mix(456, 664, i / 4);
          g.line([sx, axY, sx, axY - h], P.gold, 3.2, aN * 0.94, false, false, false, 8);
          drawGlowDot(g, sx, axY - h, 4.5, P.gold, {a: aN, glow: 8});
        });
        g.tex(`\\textcolor{${P.gold}}{N} \\;\\text{— Random Variable}`, 560, 656, 23, 'formula', {
          color: P.white,
          a: aN,
          glow: 6,
        });
        safeText(g, 'Stays Inside Expectation', 560, 744, 21, 'anchor', {
          color: P.gold,
          a: aN * 0.9,
          weight: 700,
        });
      }

      // RIGHT STEADY ANCHOR: var(X) = Fixed Constant Number (cx = 1360, cy = 588)
      if (tTypeVarX > 0.008) {
        const aV = ease(tTypeVarX) * aL;
        drawCalloutArc(g, [1174, 336], [1310, 482], {
          bend: -0.14,
          color: P.cyan,
          st: 2.2,
          a: aV * 0.88,
          t: ease(tTypeVarX),
          arrow: true,
          glow: 8,
        });
        g.poly(ellipsePoints(1360, 588, 240, 112, 56), {fill: P.cyan, fillAlpha: 0.09 * aV, a: aV, st: 0, main: false});
        g.path(ellipsePoints(1360, 588, 240, 112, 56), P.cyan, 2.4, aV * 0.94, false, false, 10);
        g.path(ellipsePoints(1360, 588, 252, 122, 56), P.cyan, 1.2, aV * 0.45, false, false, 4);

        // Fixed single-store distribution bell with locked horizontal variance caliper
        const bY = 604;
        g.line([1226, bY, 1494, bY], P.gloss, 1.6, aV * 0.8);
        drawMiniBell(g, 1360, bY, 106, 74, P.cyan, {a: aV * 0.9, fillAlpha: 0.22, st: 2.4, glow: 8});
        drawCaliper(g, 1312, 1408, bY + 14, P.lightCyan, {a: aV, st: 2.2, cap: 5, glow: 8});

        g.tex(`\\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;\\text{— Fixed Constant}`, 1360, 656, 23, 'formula', {
          color: P.white,
          a: aV,
          glow: 6,
        });
        safeText(g, 'Slides Right Outside', 1360, 744, 21, 'anchor', {
          color: P.cyan,
          a: aV * 0.94,
          weight: 700,
        });
      }
    }

    // =========================================================================
    // LOWER STAGE PHASE B (y = 430..810): Hero Locked Term & Unit Verification
    // =========================================================================
    if (heroIn > 0.008) {
      drawPolyStrip(g, 330, 446, 1590, 594, {fill: P.purple, fillAlpha: 0.14 * heroIn, a: heroIn});
      drawVelvetRule(g, 330, 1590, 446, P.purple, {a: heroIn * 0.94, double: true, glow: 12});
      drawVelvetRule(g, 330, 1590, 594, P.purple, {a: heroIn * 0.94, glow: 12});
      g.tex(
        `\\textcolor{${P.purple}}{\\mathbb{E}\\bigl[\\operatorname{var}(Y \\mid N)\\bigr]} \\;=\\; \\textcolor{${P.gold}}{\\mathbb{E}[N]} \\cdot \\textcolor{${P.cyan}}{\\operatorname{var}(X)}`,
        960,
        520,
        46,
        'formula',
        {color: P.white, a: heroIn, glow: 16},
      );

      // Dimensional Units Check (y = 716, strictly above y = 885!)
      if (tUnits > 0.008) {
        const aU = ease(tUnits) * heroIn;
        safeText(g, 'Dimensional Verification', 960, 646, 21, 'anchor', {
          color: P.gloss,
          a: aU,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.gold}}{\\mathbb{E}[N]} \\;\\cdot\\; \\textcolor{${P.cyan}}{\\operatorname{var}(X)} \\;=\\; \\textcolor{${P.purple}}{\\$^2} \\quad \\checkmark`,
          960,
          712,
          32,
          'formula',
          {color: P.white, a: clamp(tUnits * 1.4) * heroIn, write: tUnits, glow: 10},
        );
        drawBrace(g, 796, 868, 742, {dir: 'down', depth: 11, color: P.gold, st: 1.9, a: aU, glow: 4});
        g.tex(`1\\;(\\text{dimensionless})`, 832, 780, 19, 'formula', {color: P.gold, a: aU});
        drawBrace(g, 916, 1022, 742, {dir: 'down', depth: 11, color: P.cyan, st: 1.9, a: aU, glow: 4});
        g.tex(`\\$^2`, 969, 780, 21, 'formula', {color: P.cyan, a: aU});
      }
    }
  },

  // --------------------------------------------------------------------------
  // s46: The Crown Jewel Formula & Dual Deterministic Sanity Limits
  // frames=4178 | speechFrames=4139 | maxAnimFinish<=4124
  // --------------------------------------------------------------------------
  s46_master_random_sum_variance: (g, b) => {
    const intro = b.intro(0.5);
    const tModel = onAt(b, 440, 78); // SEG 02: "For random sum Y = X_1 + ... + X_N"
    const tCrown = onAt(b, 805, 114); // SEG 03: "var(Y) = E[N] var(X) + (E[X])^2 var(N)"
    const tPhys1 = onAt(b, 1451, 88); // SEG 05: "E[N] var(X) reflects expected stores * within-store uncertainty"
    const tPhys2 = onAt(b, 1946, 88); // SEG 06: "(E[X])^2 var(N) reflects squared mean * count uncertainty"
    const tStressSwap = onAt(b, 2416, 82); // SEG 07: "Stress test both extreme deterministic boundaries"
    const tCheck1 = onAt(b, 2648, 86); // SEG 08: "Check one: fix deterministic N = n -> var(N) = 0"
    const tCheck1Vanish = onAt(b, 3071, 96); // SEG 09: "second term vanishes -> var(Y) = n var(X)"
    const tCheck2 = onAt(b, 3438, 86); // SEG 10: "Check two: fix every store spend at c -> var(X) = 0"
    const tCheck2Vanish = onAt(b, 3763, 98); // SEG 11: "first term vanishes -> var(cN) = c^2 var(N)" (settles 3861 <= 4124!)

    const [preCrownOut, crownIn] = phaseSwap(onAt(b, 710, 88));
    const [physOut, checksIn] = phaseSwap(tStressSwap);

    // Top Context Line (y = 58)
    g.tex(
      `\\text{Random Sum:} \\quad \\textcolor{${P.gold}}{Y} = \\textcolor{${P.cyan}}{X_1 + X_2 + \\dots + X_{\\textcolor{${P.gold}}{N}}}`,
      960,
      58,
      30,
      'formula',
      {color: P.white, a: intro * clamp(0.55 + 0.45 * tModel), glow: 8},
    );

    // Pre-assembly converging channels gliding gracefully toward center (f = 0..760)
    if (intro > 0.008 && preCrownOut > 0.008) {
      const mergeU = ease(onAt(b, 180, 420));
      const lx = mix(460, 780, mergeU);
      const rx = mix(1460, 1140, mergeU);
      g.tex(`\\textcolor{${P.purple}}{\\mathbb{E}[N]\\,\\operatorname{var}(X)}`, lx, 204, 34, 'formula', {
        a: intro * preCrownOut,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.green}}{\\bigl(\\mathbb{E}[X]\\bigr)^2\\,\\operatorname{var}(N)}`, rx, 204, 34, 'formula', {
        a: intro * preCrownOut,
        glow: 10,
      });
    }

    // CROWN JEWEL HERO EQUATION BAND (y = 128..272) — Anchored throughout the entire scene!
    if (tCrown > 0.008 && crownIn > 0.008) {
      drawPolyStrip(g, 210, 128, 1710, 272, {fill: P.gold, fillAlpha: 0.11 * tCrown, a: tCrown});
      drawVelvetRule(g, 210, 1710, 128, P.gold, {a: tCrown * 0.94, double: true, glow: 14});
      drawVelvetRule(g, 210, 1710, 272, P.gold, {a: tCrown * 0.94, glow: 14});
      g.tex(
        `\\textcolor{${P.gold}}{\\operatorname{var}(Y)} \\;=\\; \\textcolor{${P.purple}}{\\mathbb{E}[N]\\,\\operatorname{var}(X)} \\;+\\; \\textcolor{${P.green}}{\\bigl(\\mathbb{E}[X]\\bigr)^2\\,\\operatorname{var}(N)}`,
        960,
        200,
        46,
        'formula',
        {color: P.white, a: clamp(tCrown * 1.4) * crownIn, write: tCrown, glow: 16},
      );
    }

    // =========================================================================
    // PHASE 1 (y = 300..820): PHYSICAL CLARITY & PROPORTIONAL TWO-TONE BAR
    // =========================================================================
    if (physOut > 0.008) {
      // Term 1 Brace & Physical Callout (Left — exact alignment beneath E[N] var(X)!)
      if (tPhys1 > 0.008) {
        const a1 = ease(tPhys1) * physOut;
        drawBrace(g, 742, 1002, 290, {dir: 'down', depth: 15, color: P.purple, st: 2.3, a: a1, glow: 8});
        drawCalloutArc(g, [872, 316], [560, 412], {
          bend: 0.14,
          color: P.purple,
          st: 2.2,
          a: a1 * 0.9,
          t: ease(tPhys1),
          arrow: true,
          glow: 8,
        });
        safeText(g, 'Within-Store Spending Uncertainty', 530, 444, 24, 'anchor', {
          color: P.purple,
          a: a1,
          weight: 700,
        });
        g.tex(`\\text{expected stores } \\textcolor{${P.gold}}{\\mathbb{E}[N]} \\times \\text{spread per store } \\textcolor{${P.cyan}}{\\operatorname{var}(X)}`, 530, 496, 21, 'formula', {
          color: P.gloss,
          a: a1 * 0.94,
        });
      }

      // Term 2 Brace & Physical Callout (Right — exact alignment beneath (E[X])^2 var(N)!)
      if (tPhys2 > 0.008) {
        const a2 = ease(tPhys2) * physOut;
        drawBrace(g, 1084, 1404, 290, {dir: 'down', depth: 15, color: P.green, st: 2.3, a: a2, glow: 8});
        drawCalloutArc(g, [1244, 316], [1390, 412], {
          bend: -0.14,
          color: P.green,
          st: 2.2,
          a: a2 * 0.9,
          t: ease(tPhys2),
          arrow: true,
          glow: 8,
        });
        safeText(g, 'Store-Count Fluctuation Swing', 1390, 444, 24, 'anchor', {
          color: P.green,
          a: a2,
          weight: 700,
        });
        g.tex(`\\text{mean spend}^2\\; \\textcolor{${P.cyan}}{(\\mathbb{E}[X])^2} \\times \\text{count spread } \\textcolor{${P.gold}}{\\operatorname{var}(N)}`, 1390, 496, 21, 'formula', {
          color: P.gloss,
          a: a2 * 0.94,
        });
      }

      // Proportional Two-Tone Total Variance Bar (y = 602..674)
      if (tPhys1 > 0.008) {
        const barX0 = 260;
        const barSplit = 840; // 580px within-store
        const barX1 = 1660; // 820px store-count
        const bY0 = 602;
        const bY1 = 674;
        const u1 = ease(tPhys1);
        const u2 = ease(tPhys2);

        const xMid = mix(barX0, barSplit, u1);
        drawPolyStrip(g, barX0, bY0, xMid, bY1, {
          fill: P.purple,
          line: P.purple,
          fillAlpha: 0.28 * physOut,
          st: 2.4,
          a: u1 * physOut,
          glow: 10,
        });
        if (u1 > 0.5) {
          g.tex(`\\mathbb{E}[N]\\,\\operatorname{var}(X)`, (barX0 + barSplit) * 0.5, (bY0 + bY1) * 0.5, 24, 'formula', {
            color: P.white,
            a: ease((u1 - 0.5) * 2) * physOut,
          });
        }
        if (u2 > 0.01) {
          const xEnd = mix(barSplit, barX1, u2);
          drawPolyStrip(g, barSplit, bY0, xEnd, bY1, {
            fill: P.green,
            line: P.green,
            fillAlpha: 0.28 * physOut,
            st: 2.4,
            a: u2 * physOut,
            glow: 10,
          });
          if (u2 > 0.5) {
            g.tex(`\\bigl(\\mathbb{E}[X]\\bigr)^2\\,\\operatorname{var}(N)`, (barSplit + barX1) * 0.5, (bY0 + bY1) * 0.5, 24, 'formula', {
              color: P.white,
              a: ease((u2 - 0.5) * 2) * physOut,
            });
          }
          // Total brace spanning full variance bar (y = 690..754)
          drawBrace(g, barX0, xEnd, bY1 + 14, {dir: 'down', depth: 16, color: P.gold, st: 2.4, a: u2 * physOut, glow: 8});
          g.tex(`\\text{Total Variance } \\textcolor{${P.gold}}{\\operatorname{var}(Y)}`, 960, 746, 26, 'formula', {
            color: P.white,
            a: u2 * physOut,
            glow: 8,
          });
        }
      }
    }

    // =========================================================================
    // PHASE 2 (y = 310..836): DUAL DETERMINISTIC BOUNDARY STRESS TESTS!
    // =========================================================================
    if (checksIn > 0.008) {
      // Center vertical dashed divider (arrow = false!)
      g.line([960, 316, 960, 828], P.axis, 1.4, checksIn * 0.48, false, false, true);

      // ---- LEFT LAB (cx = 490): CHECK 1 — Deterministic N = n (var(N) = 0) ----
      const lCx = 490;
      if (tCheck1 > 0.008) {
        const a1 = ease(tCheck1) * checksIn;
        const v1 = ease(tCheck1Vanish);

        safeText(g, 'Check 1  ·  Deterministic Store Count', lCx, 342, 23, 'anchor', {
          color: P.purple,
          a: a1,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.gold}}{N \\equiv n} \\;\\Longrightarrow\\; \\mathbb{E}[N] = n,\\quad \\textcolor{${P.coral}}{\\operatorname{var}(N) = 0}`,
          lCx,
          404,
          25,
          'formula',
          {color: P.white, a: clamp(tCheck1 * 1.4) * checksIn, write: tCheck1},
        );

        // Live collapsing two-tone bar: emerald segment shrinks smoothly to 0!
        const bX0 = 170;
        const bSplit = 470; // 300px purple (survives)
        const bRightW = 340 * (1 - v1); // emerald collapses cleanly to 0!
        const bY0 = 468;
        const bY1 = 524;
        drawPolyStrip(g, bX0, bY0, bSplit, bY1, {
          fill: P.purple,
          line: P.purple,
          fillAlpha: 0.3 * a1,
          st: 2.2,
          a: a1,
          glow: 10,
        });
        g.tex(`n\\,\\operatorname{var}(X)`, (bX0 + bSplit) * 0.5, (bY0 + bY1) * 0.5, 22, 'formula', {
          color: P.white,
          a: a1,
        });
        if (bRightW > 3) {
          drawPolyStrip(g, bSplit, bY0, bSplit + bRightW, bY1, {
            fill: P.green,
            line: P.coral,
            fillAlpha: 0.24 * a1 * (1 - v1),
            st: 2.0,
            a: a1 * (1 - v1),
          });
        }
        // Vanished zero callout where emerald bar collapsed
        if (tCheck1Vanish > 0.008) {
          g.tex(`\\textcolor{${P.coral}}{+\\; 0 \\;(\\text{vanishes})}`, 652, (bY0 + bY1) * 0.5, 22, 'formula', {
            a: v1 * checksIn,
            glow: 6,
          });
        }

        // Intermediate substitution & exact recovery lock
        if (tCheck1Vanish > 0.008) {
          g.tex(
            `\\operatorname{var}(Y) = \\textcolor{${P.purple}}{n\\,\\operatorname{var}(X)} + (\\mathbb{E}[X])^2 \\cdot \\textcolor{${P.coral}}{0}`,
            lCx,
            614,
            25,
            'formula',
            {color: P.gloss, a: clamp(tCheck1Vanish * 1.4) * checksIn, write: tCheck1Vanish},
          );
          drawPolyStrip(g, 195, 678, 785, 774, {fill: P.purple, fillAlpha: 0.14 * v1, a: v1 * checksIn});
          drawVelvetRule(g, 195, 785, 678, P.purple, {a: v1 * checksIn * 0.9, glow: 8});
          drawVelvetRule(g, 195, 785, 774, P.purple, {a: v1 * checksIn * 0.9, glow: 8});
          g.tex(
            `\\operatorname{var}(Y) \\;=\\; \\textcolor{${P.purple}}{n\\,\\operatorname{var}(X)} \\quad \\checkmark`,
            lCx,
            726,
            34,
            'formula',
            {color: P.white, a: v1 * checksIn, glow: 12},
          );
        }
      }

      // ---- RIGHT LAB (cx = 1430): CHECK 2 — Deterministic X_i = c (var(X) = 0) ----
      const rCx = 1430;
      if (tCheck2 > 0.008) {
        const a2 = ease(tCheck2) * checksIn;
        const v2 = ease(tCheck2Vanish);

        safeText(g, 'Check 2  ·  Deterministic Store Spend', rCx, 342, 23, 'anchor', {
          color: P.green,
          a: a2,
          weight: 700,
        });
        g.tex(
          `\\textcolor{${P.cyan}}{X_i \\equiv c} \\;\\Longrightarrow\\; \\mathbb{E}[X] = c,\\quad \\textcolor{${P.coral}}{\\operatorname{var}(X) = 0}`,
          rCx,
          404,
          25,
          'formula',
          {color: P.white, a: clamp(tCheck2 * 1.4) * checksIn, write: tCheck2},
        );

        // Live collapsing two-tone bar: purple segment shrinks smoothly to 0!
        const bSplit = 1410;
        const bLeftW = 300 * (1 - v2); // purple collapses cleanly to 0!
        const bX1 = 1750; // 340px emerald (survives)
        const bY0 = 468;
        const bY1 = 524;
        if (bLeftW > 3) {
          drawPolyStrip(g, bSplit - bLeftW, bY0, bSplit, bY1, {
            fill: P.purple,
            line: P.coral,
            fillAlpha: 0.24 * a2 * (1 - v2),
            st: 2.0,
            a: a2 * (1 - v2),
          });
        }
        drawPolyStrip(g, bSplit, bY0, bX1, bY1, {
          fill: P.green,
          line: P.green,
          fillAlpha: 0.3 * a2,
          st: 2.2,
          a: a2,
          glow: 10,
        });
        g.tex(`c^2\\,\\operatorname{var}(N)`, (bSplit + bX1) * 0.5, (bY0 + bY1) * 0.5, 22, 'formula', {
          color: P.white,
          a: a2,
        });
        if (tCheck2Vanish > 0.008) {
          g.tex(`\\textcolor{${P.coral}}{0 \\;(\\text{vanishes})\\; +}`, 1244, (bY0 + bY1) * 0.5, 22, 'formula', {
            a: v2 * checksIn,
            glow: 6,
          });
        }

        // Intermediate substitution & exact recovery lock
        if (tCheck2Vanish > 0.008) {
          g.tex(
            `\\operatorname{var}(cN) = \\mathbb{E}[N] \\cdot \\textcolor{${P.coral}}{0} + \\textcolor{${P.green}}{c^2\\,\\operatorname{var}(N)}`,
            rCx,
            614,
            25,
            'formula',
            {color: P.gloss, a: clamp(tCheck2Vanish * 1.4) * checksIn, write: tCheck2Vanish},
          );
          drawPolyStrip(g, 1135, 678, 1725, 774, {fill: P.green, fillAlpha: 0.14 * v2, a: v2 * checksIn});
          drawVelvetRule(g, 1135, 1725, 678, P.green, {a: v2 * checksIn * 0.9, glow: 8});
          drawVelvetRule(g, 1135, 1725, 774, P.green, {a: v2 * checksIn * 0.9, glow: 8});
          g.tex(
            `\\operatorname{var}(cN) \\;=\\; \\textcolor{${P.green}}{c^2\\,\\operatorname{var}(N)} \\quad \\checkmark`,
            rCx,
            726,
            34,
            'formula',
            {color: P.white, a: v2 * checksIn, glow: 12},
          );
        }
      }
    }
  },

  // --------------------------------------------------------------------------
  // s47: ARCHIVAL 300gsm COTTON-PAPER PLATE #3 (§ 4.5)
  // "Plate III · Random-Sum Master Codex · § 4.5"
  // frames=3713 | speechFrames=3674 | floor(0.65 * 3713) = 2413
  // - EXCLUSIVELY PAPER_INK as INK inside g.paper([104, 64, 1712, 790], intro, 129)
  // - ZERO g.rect(), ZERO CJK, ZERO raw ASCII math in safeText!
  // - ALL animations settle STRICTLY BEFORE f = 2413 (last settles f = 2402 < 2413!)
  //   -> 60-frame static-shimmer = 0 from 0.67 * frames (2488) to end (3712)!
  // --------------------------------------------------------------------------
  s47_random_sum_master_plate: (g, b) => {
    const intro = b.intro(0.45); // settles f = 27
    if (intro <= 0.004) return;

    const tLeftModel = onAt(b, 396, 68); // SEG 02: bookstore random sum model Y = X_1 + ... + X_N (settles 464)
    const tPillars = onAt(b, 796, 72); // SEG 03: three independence pillars (settles 868)
    const tLeftMean = onAt(b, 1316, 72); // SEG 04: conditioning & dropping proof locking E[Y] = E[N]E[X] (settles 1388)
    const tLeftExample = onAt(b, 1693, 66); // SEG 05: 10 stores * $100 = $1,000 annotation (settles 1759)
    const tRightLtv = onAt(b, 1987, 72); // SEG 06: right column full Law of Total Variance proof (settles 2059)
    const tRightHero = onAt(b, 2227, 78); // SEG 07: var(Y) = E[N]var(X) + (E[X])^2 var(N) (settles 2305)
    const tBarAndLimits = onAt(b, 2324, 78); // Two-tone watercolor bar + deterministic limits (settles 2402 < 2413!)

    // 300gsm Archival Cotton-Paper Sheet: x in [104..1816], y in [64..854] (y = 885..1080 spotless #000000!)
    const px = 104;
    const py = 64;
    const pw = 1712;
    const ph = 790;
    g.paper([px, py, pw, ph], intro, 129);

    // Top Header & Double Booktabs Rule
    safeText(g, 'Plate III  ·  Random-Sum Master Codex', px + 46, py + 40, 27, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 12  ·  § 4.5', px + pw - 46, py + 40, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.9,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 68, INK.carbon, {a: intro * 0.92, double: true, seed: 801});

    // Center Hand-Inked Archival Vertical Spine (x = 960)
    if (tLeftModel > 0.005) {
      g.inkLine([960, py + 82, 960, py + 616], INK.faintRule, {
        st: 1.4,
        a: tLeftModel * 0.65,
        t: tLeftModel,
        wobble: 0.22,
        wetTip: false,
        seed: 803,
      });
    }

    // =========================================================================
    // LEFT COLUMN (x = 152..940, lCx = 546): Model, Independence Pillars & Mean
    // =========================================================================
    const lCx = 546;
    if (tLeftModel > 0.005) {
      g.watercolor([px + 48, py + 82, 790, 532], INK.prussianWash, {a: tLeftModel * 0.08, t: tLeftModel, seed: 807});
      safeText(g, '(I)  Bookstore Random Sum & Mean', px + 64, py + 112, 22, 'gloss', {
        color: INK.prussian,
        a: tLeftModel,
        align: 'left',
        weight: 700,
      });

      // Random sum model formula (left) + hand-inked miniature bookstore chain (right)
      g.tex(
        `\\textcolor{${INK.ochre}}{Y} = \\textcolor{${INK.prussian}}{X_1 + X_2 + \\dots + X_{\\textcolor{${INK.ochre}}{N}}}`,
        px + 286,
        py + 168,
        28,
        'formula',
        {color: INK.carbon, a: clamp(tLeftModel * 1.3), write: tLeftModel, ink: 'fountain'},
      );

      // Hand-inked miniature bookstore chain (3 open books + dots + Nth book)
      const bkY = py + 168;
      const bkXs = [696, 756, 816, 882];
      bkXs.forEach((bx, bi) => {
        if (bi === 2) {
          g.tex(`\\cdots`, bx, bkY, 20, 'formula', {color: INK.sepia, a: tLeftModel, ink: 'fountain'});
          return;
        }
        drawInkedBookGlyph(g, bx, bkY - 4, 0.88, INK.prussian, INK.goldWash, {
          a: tLeftModel,
          t: tLeftModel,
          seed: 811 + bi * 11,
        });
        const lbl = bi === 0 ? `X_1` : bi === 1 ? `X_2` : `X_N`;
        g.tex(lbl, bx, bkY + 26, 17, 'formula', {color: INK.prussian, a: tLeftModel, ink: 'fountain'});
      });

      // Three Independence Pillars (SEG 03)
      if (tPillars > 0.005) {
        g.booktabsRule(px + 66, 928, py + 216, INK.faintRule, {a: tPillars * 0.65, t: tPillars, double: false, seed: 851});
        g.tex(
          `\\textcolor{${INK.prussian}}{\\text{1.}}\\quad X_i \\text{ identically distributed } \\bigl(\\mathbb{E}[X],\\; \\operatorname{var}(X)\\bigr)`,
          px + 72,
          py + 252,
          20,
          'formula',
          {color: INK.carbon, align: 'left', a: clamp(tPillars * 1.3), write: tPillars, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.emerald}}{\\text{2.}}\\quad X_1, X_2, \\dots \\text{ mutually independent}`,
          px + 72,
          py + 298,
          20,
          'formula',
          {color: INK.carbon, align: 'left', a: clamp(tPillars * 1.3), write: tPillars, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.vermilion}}{\\text{3.}}\\quad N \\perp \\{X_i\\} \\qquad (\\text{count independent of spend})`,
          px + 72,
          py + 344,
          20,
          'formula',
          {color: INK.carbon, align: 'left', a: clamp(tPillars * 1.3), write: tPillars, ink: 'fountain'},
        );
      }

      // Conditioning & Dropping Proof + Hero Mean Formula (SEG 04)
      if (tLeftMean > 0.005) {
        g.booktabsRule(px + 66, 928, py + 378, INK.faintRule, {a: tLeftMean * 0.65, t: tLeftMean, double: false, seed: 857});
        g.watercolor([px + 68, py + 392, 756, 206], INK.emeraldWash, {a: tLeftMean * 0.14, t: tLeftMean, seed: 863});

        g.tex(
          `\\mathbb{E}[Y \\mid N = n] = \\mathbb{E}[X_1 + \\dots + X_n] = n\\,\\mathbb{E}[X]`,
          lCx,
          py + 426,
          21,
          'formula',
          {color: INK.sepia, a: clamp(tLeftMean * 1.3), write: tLeftMean, ink: 'fountain'},
        );
        g.tex(
          `\\textcolor{${INK.emerald}}{\\mathbb{E}[Y \\mid N] = N\\,\\mathbb{E}[X]} \\;\\Longrightarrow\\; \\textcolor{${INK.ochre}}{\\mathbb{E}[Y]} = \\textcolor{${INK.ochre}}{\\mathbb{E}[N]}\\,\\textcolor{${INK.prussian}}{\\mathbb{E}[X]}`,
          lCx,
          py + 496,
          26,
          'formula',
          {color: INK.carbon, a: clamp(tLeftMean * 1.3), write: tLeftMean, ink: 'fountain'},
        );
      }

      // Concrete $100 x 10 = $1,000 Bookstore Check (SEG 05)
      if (tLeftExample > 0.005) {
        g.tex(
          `\\textcolor{${INK.sepia}}{\\text{Bookstore Check:}}\\quad 10 \\text{ stores} \\times \\$100 = \\textcolor{${INK.emerald}}{\\$1{,}000}`,
          lCx,
          py + 566,
          21,
          'formula',
          {color: INK.carbon, a: clamp(tLeftExample * 1.3), write: tLeftExample, ink: 'fountain'},
        );
      }
    }

    // =========================================================================
    // RIGHT COLUMN (x = 976..1764, rCx = 1370): Full LTV Proof & Watercolor Bar
    // =========================================================================
    const rCx = 1370;
    if (tRightLtv > 0.005) {
      g.watercolor([976, py + 82, 788, 532], INK.irisWash, {a: tRightLtv * 0.08, t: tRightLtv, seed: 877});
      safeText(g, '(II)  Law of Total Variance Proof', 992, py + 112, 22, 'gloss', {
        color: INK.iris,
        a: tRightLtv,
        align: 'left',
        weight: 700,
      });

      // Step 1: Between-Store-Count Term
      g.tex(
        `\\textcolor{${INK.emerald}}{\\operatorname{var}(\\mathbb{E}[Y \\mid N])} = \\operatorname{var}(N\\,\\mathbb{E}[X]) = \\textcolor{${INK.prussian}}{(\\mathbb{E}[X])^2}\\,\\textcolor{${INK.ochre}}{\\operatorname{var}(N)}`,
        rCx,
        py + 162,
        21,
        'formula',
        {color: INK.carbon, a: clamp(tRightLtv * 1.3), write: tRightLtv, ink: 'fountain'},
      );
      // Step 2: Within-Store Term
      g.tex(
        `\\textcolor{${INK.iris}}{\\operatorname{var}(Y \\mid N)} = N\\,\\operatorname{var}(X) \\;\\Rightarrow\\; \\textcolor{${INK.iris}}{\\mathbb{E}[\\operatorname{var}(Y \\mid N)]} = \\textcolor{${INK.ochre}}{\\mathbb{E}[N]}\\,\\textcolor{${INK.prussian}}{\\operatorname{var}(X)}`,
        rCx,
        py + 224,
        20,
        'formula',
        {color: INK.carbon, a: clamp(tRightLtv * 1.3), write: tRightLtv, ink: 'fountain'},
      );
    }

    // Hero Random-Sum Variance Formula (SEG 07)
    if (tRightHero > 0.005) {
      g.booktabsRule(992, px + pw - 64, py + 264, INK.faintRule, {a: tRightHero * 0.65, t: tRightHero, double: false, seed: 881});
      g.watercolor([994, py + 280, 748, 108], INK.goldWash, {a: tRightHero * 0.24, t: tRightHero, seed: 883});
      g.tex(
        `\\textcolor{${INK.ochre}}{\\operatorname{var}(Y)} = \\textcolor{${INK.iris}}{\\mathbb{E}[N]\\,\\operatorname{var}(X)} + \\textcolor{${INK.emerald}}{\\bigl(\\mathbb{E}[X]\\bigr)^2\\,\\operatorname{var}(N)}`,
        rCx,
        py + 334,
        29,
        'formula',
        {color: INK.carbon, a: clamp(tRightHero * 1.3), write: tRightHero, ink: 'fountain'},
      );
    }

    // Two-Tone Watercolor Bar + Bottom Deterministic Limits Band (settles f = 2402 < 2413!)
    if (tBarAndLimits > 0.005) {
      const aBL = ease(tBarAndLimits);
      g.booktabsRule(992, px + pw - 64, py + 406, INK.faintRule, {a: aBL * 0.65, t: aBL, double: false, seed: 887});

      // Two-Tone Watercolor Bar (x = 1018..1722, split at 1308: 290px Iris + 414px Emerald)
      const bX0 = 1018;
      const bSplit = 1308;
      const bX1 = 1722;
      const bY0 = py + 434;
      const bH = 58;

      g.watercolor([bX0, bY0, bSplit - bX0, bH], INK.irisWash, {a: aBL * 0.44, t: aBL, seed: 907});
      g.watercolor([bSplit, bY0, bX1 - bSplit, bH], INK.emeraldWash, {a: aBL * 0.44, t: aBL, seed: 911});

      // Hand-inked crisp archival bar frame & vertical partition seam
      g.inkLine([bX0, bY0, bX1, bY0], INK.carbon, {st: 1.7, a: aBL * 0.85, t: aBL, wobble: 0.14, wetTip: false, seed: 919});
      g.inkLine([bX0, bY0 + bH, bX1, bY0 + bH], INK.carbon, {st: 1.7, a: aBL * 0.85, t: aBL, wobble: 0.14, wetTip: false, seed: 929});
      g.inkLine([bX0, bY0, bX0, bY0 + bH], INK.iris, {st: 2.0, a: aBL * 0.9, t: aBL, wobble: 0.1, wetTip: false, seed: 937});
      g.inkLine([bSplit, bY0 - 4, bSplit, bY0 + bH + 4], INK.carbon, {st: 2.0, a: aBL * 0.9, t: aBL, wobble: 0.1, wetTip: false, seed: 941});
      g.inkLine([bX1, bY0, bX1, bY0 + bH], INK.emerald, {st: 2.0, a: aBL * 0.9, t: aBL, wobble: 0.1, wetTip: false, seed: 947});

      // Crisp fountain-pen term labels inside each watercolor bar
      g.tex(`\\mathbb{E}[N]\\,\\operatorname{var}(X)`, (bX0 + bSplit) * 0.5, bY0 + bH * 0.5, 20, 'formula', {
        color: INK.iris,
        a: aBL,
        ink: 'fountain',
      });
      g.tex(`(\\mathbb{E}[X])^2\\,\\operatorname{var}(N)`, (bSplit + bX1) * 0.5, bY0 + bH * 0.5, 20, 'formula', {
        color: INK.emerald,
        a: aBL,
        ink: 'fountain',
      });

      // Plain-English watercolor split captions beneath bar (y = py + 526)
      safeText(g, 'Within-Store Noise', (bX0 + bSplit) * 0.5, py + 528, 20, 'gloss', {
        color: INK.iris,
        a: aBL,
        weight: 700,
      });
      safeText(g, 'Store-Count Fluctuation', (bSplit + bX1) * 0.5, py + 528, 20, 'gloss', {
        color: INK.emerald,
        a: aBL,
        weight: 700,
      });

      // Total span ink bar & caption (y = py + 572..594)
      g.inkLine([bX0, py + 564, bX1, py + 564], INK.sepia, {st: 1.4, a: aBL * 0.72, t: aBL, wobble: 0.14, wetTip: false, seed: 953});
      g.tex(`\\text{Total Spend Variance } \\operatorname{var}(Y)`, rCx, py + 592, 19, 'formula', {
        color: INK.sepia,
        a: aBL,
        ink: 'fountain',
      });

      // BOTTOM FULL-WIDTH DETERMINISTIC LIMITS BAND (y = py + 626..704 = 690..768)
      g.booktabsRule(px + 48, px + pw - 48, py + 626, INK.faintRule, {a: aBL * 0.72, t: aBL, double: false, seed: 967});
      g.watercolor([px + 78, py + 640, pw - 156, 62], INK.goldWash, {a: aBL * 0.19, t: aBL, seed: 971});
      g.inkLine([960, py + 648, 960, py + 694], INK.faintRule, {st: 1.4, a: aBL * 0.7, t: aBL, wobble: 0.12, wetTip: false, seed: 977});

      g.tex(
        `\\textcolor{${INK.vermilion}}{\\operatorname{var}(N) = 0}\\; (N = n) \\;\\Longrightarrow\\; \\textcolor{${INK.iris}}{\\operatorname{var}(Y) = n\\,\\operatorname{var}(X)}`,
        548,
        py + 672,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tBarAndLimits * 1.3), write: tBarAndLimits, ink: 'fountain'},
      );
      g.tex(
        `\\textcolor{${INK.vermilion}}{\\operatorname{var}(X) = 0}\\; (X = c) \\;\\Longrightarrow\\; \\textcolor{${INK.emerald}}{\\operatorname{var}(cN) = c^2\\,\\operatorname{var}(N)}`,
        1370,
        py + 672,
        22,
        'formula',
        {color: INK.carbon, a: clamp(tBarAndLimits * 1.3), write: tBarAndLimits, ink: 'fountain'},
      );
    }

    // Bottom Archival Double Booktabs Rule & Pure-English Textbook Citation (y = 824 << 885!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 62, INK.carbon, {a: intro * 0.9, double: true, seed: 983});
    safeText(g, 'Random-Sum Expectation, Variance & Deterministic Limits', px + 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 4.5', px + pw - 46, py + ph - 30, 19, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },

  // --------------------------------------------------------------------------
  // s48: Chapter 4 Complete — The Lecture 12 Grand Constellation
  // frames=4436 | speechFrames=4346 | maxAnimFinish<=4331
  // - Pure #000000 obsidian star-field, ZERO g.rect(), uniform P(...), 0 shimmer!
  // --------------------------------------------------------------------------
  s48_l12_grand_constellation: (g, b) => {
    const intro = b.intro(0.55);
    const tWestLift = onAt(b, 536, 88); // SEG 02: "West glows ... lifting conditional E & var into RVs"
    const tWestLie = onAt(b, 1007, 94); // SEG 03: "Law of Iterated Expectations ... broken stick l/4"
    const tCenterLtv = onAt(b, 1476, 94); // SEG 04: "At center shines Law of Total Variance, 4.5 lines"
    const tQuiz = onAt(b, 1916, 86); // SEG 05: "Classroom quiz scores split into 50/3 + 200"
    const tStair = onAt(b, 2263, 86); // SEG 06: "staircase density yielded 11/36 with zero integrals"
    const tEastHub = onAt(b, 2678, 88); // SEG 07: "East blazes Section 4.5's twin random sum laws"
    const tEastMean = onAt(b, 2946, 78); // SEG 08a: "mean E[N] E[X]"
    const tEastVar = onAt(b, 3101, 96); // SEG 08b: "variance E[N] var(X) + (E[X])^2 var(N)"
    const tComplete = onAt(b, 3440, 96); // SEG 09: "constellation complete ... closes core probability Chapter 4"
    const tAhead = onAt(b, 4057, 108); // SEG 10: "launching into Bernoulli, Poisson, statistical inference" (settles 4165 <= 4331!)

    // Deterministic static obsidian background starfield (0 shimmer!)
    const stars: readonly [number, number, number][] = [
      [112, 128, 1.8], [186, 376, 1.4], [134, 678, 1.7], [588, 174, 1.5],
      [626, 424, 1.4], [552, 718, 1.5], [1328, 174, 1.5], [1292, 424, 1.4],
      [1366, 718, 1.5], [1808, 128, 1.8], [1748, 376, 1.4], [1786, 678, 1.7],
      [818, 152, 1.3], [1102, 152, 1.3], [464, 466, 1.4], [1456, 466, 1.4],
    ];
    for (const [sx, sy, sr] of stars) {
      g.dot(sx, sy, sr, P.gloss, intro * 0.42);
    }

    // Top Serene Header (y = 52)
    safeText(g, 'MIT 6.041  ·  Lecture 12 Grand Constellation', 960, 52, 32, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });
    drawVelvetRule(g, 520, 1400, 82, P.gold, {a: intro * 0.56, glow: 8});

    // Three Celestial Hemisphere Titles (y = 126)
    if (tWestLift > 0.008) {
      safeText(g, '§ 4.3  ·  Conditional RVs & LIE', 340, 126, 21, 'anchor', {
        color: P.cyan,
        a: tWestLift,
        weight: 700,
      });
    }
    if (tCenterLtv > 0.008) {
      safeText(g, '§ 4.3  ·  Law of Total Variance', 960, 126, 22, 'anchor', {
        color: P.gold,
        a: tCenterLtv,
        weight: 700,
      });
    }
    if (tEastHub > 0.008) {
      safeText(g, '§ 4.5  ·  Random-Sum Laws', 1580, 126, 21, 'anchor', {
        color: P.green,
        a: tEastHub,
        weight: 700,
      });
    }

    // Grand Unifying Celestial Orbital Filaments (arch gracefully UPWARD as golden crown arcs!)
    if (tComplete > 0.008) {
      drawCalloutArc(g, [440, 212], [852, 212], {
        bend: -0.15,
        color: P.gold,
        st: 1.9,
        a: tComplete * 0.62,
        t: tComplete,
        arrow: false,
        glow: 10,
      });
      drawCalloutArc(g, [1068, 212], [1480, 212], {
        bend: -0.15,
        color: P.gold,
        st: 1.9,
        a: tComplete * 0.62,
        t: tComplete,
        arrow: false,
        glow: 10,
      });
      drawCalloutArc(g, [420, 614], [684, 608], {
        bend: -0.14,
        color: P.cyan,
        st: 1.6,
        a: tComplete * 0.48,
        t: tComplete,
        arrow: false,
        dashed: true,
        glow: 6,
      });
      drawCalloutArc(g, [1236, 608], [1500, 614], {
        bend: -0.14,
        color: P.green,
        st: 1.6,
        a: tComplete * 0.48,
        t: tComplete,
        arrow: false,
        dashed: true,
        glow: 6,
      });
    }

    // =========================================================================
    // WEST CONSTELLATION (x = 340): RV Elevation & Law of Iterated Expectations
    // =========================================================================
    if (tWestLift > 0.008) {
      const wx = 340;
      const wy = 270;
      drawRing(g, wx, wy, 78, P.cyan, {st: 2.2, a: tWestLift * 0.84, glow: 12});
      drawRing(g, wx, wy, 90, P.purple, {st: 1.2, a: tWestLift * 0.48, glow: 6});
      g.poly(ellipsePoints(wx, wy, 78, 78, 48), {fill: P.cyan, fillAlpha: 0.07 * tWestLift, a: tWestLift, st: 0, main: false});

      // Miniature Number -> RV elevation curve inside ring
      g.line([wx - 46, wy + 26, wx + 46, wy + 26], P.gloss, 1.4, tWestLift * 0.78);
      const liftPts: Point[] = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24;
        liftPts.push([mix(wx - 42, wx + 42, u), mix(wy + 20, wy - 28, Math.pow(u, 0.85))]);
      }
      g.path(liftPts, P.green, 2.8, tWestLift * 0.96, false, false, 10);
      drawGlowDot(g, wx - 18, wy + 5, 4.6, P.gold, {a: tWestLift, glow: 8});
      drawGlowDot(g, wx + 22, wy - 16, 4.6, P.purple, {a: tWestLift, glow: 8});

      g.tex(`\\textcolor{${P.green}}{\\mathbb{E}[X \\mid Y]},\\;\\; \\textcolor{${P.purple}}{\\operatorname{var}(X \\mid Y)}`, wx, 392, 23, 'formula', {
        a: clamp(tWestLift * 1.4),
        write: tWestLift,
        glow: 8,
      });
    }

    if (tWestLie > 0.008) {
      const wx = 340;
      const wy = 568;
      drawCalloutArc(g, [wx, 422], [wx, 492], {
        bend: 0,
        color: P.green,
        st: 2.2,
        a: tWestLie * 0.86,
        t: tWestLie,
        arrow: true,
        glow: 8,
      });
      drawRing(g, wx, wy, 68, P.green, {st: 2.2, a: tWestLie * 0.82, glow: 10});
      g.poly(ellipsePoints(wx, wy, 68, 68, 44), {fill: P.green, fillAlpha: 0.07 * tWestLie, a: tWestLie, st: 0, main: false});

      // Miniature Broken-Stick Triangle (0 <= x <= y <= l) + midpoint ridge x = y/2 + l/4 dot!
      const tx0 = wx - 32;
      const tyB = wy + 30;
      const ts = 64;
      g.poly(
        [
          [tx0, tyB],
          [tx0, tyB - ts],
          [tx0 + ts, tyB - ts],
        ],
        {fill: P.cyan, fillAlpha: 0.24, a: tWestLie, st: 0},
      );
      g.path([[tx0, tyB], [tx0, tyB - ts], [tx0 + ts, tyB - ts], [tx0, tyB]], P.cyan, 1.9, tWestLie * 0.92, false, false, 6);
      g.line([tx0, tyB, tx0 + ts * 0.5, tyB - ts], P.green, 2.4, tWestLie * 0.95, false, false, true, 8);
      drawGlowDot(g, tx0 + ts * 0.25, tyB - ts * 0.5, 4.6, P.gold, {a: tWestLie, glow: 10});

      g.tex(`\\mathbb{E}\\bigl[\\mathbb{E}[X \\mid Y]\\bigr] = \\mathbb{E}[X] = \\textcolor{${P.gold}}{\\tfrac{l}{4}}`, wx, 672, 22, 'formula', {
        color: P.white,
        a: clamp(tWestLie * 1.4),
        write: tWestLie,
        glow: 8,
      });
    }

    // =========================================================================
    // CENTER CONSTELLATION (x = 960): Law of Total Variance + Two Playgrounds
    // =========================================================================
    if (tCenterLtv > 0.008) {
      const cX = 960;
      const cY = 276;
      // Orbital bridge from West Lift -> Center Core
      drawCalloutArc(g, [434, 274], [854, 274], {
        bend: 0,
        color: P.gold,
        st: 2.2,
        a: tCenterLtv * 0.82,
        t: tCenterLtv,
        arrow: true,
        glow: 10,
      });

      g.poly(ellipsePoints(cX, cY, 96, 96, 56), {
        fill: P.purple,
        fillAlpha: mix(0.10, 0.17, tComplete),
        a: tCenterLtv,
        st: 0,
        main: false,
      });
      drawRing(g, cX, cY, 96, P.gold, {st: 2.8, a: tCenterLtv * 0.94, glow: 14});
      drawRing(g, cX, cY, 110, P.purple, {st: 1.3, a: tCenterLtv * mix(0.45, 0.82, tComplete), glow: 8});

      g.tex(`\\textcolor{${P.gold}}{\\operatorname{var}(X)}`, cX, cY - 22, 34, 'formula', {
        a: tCenterLtv,
        glow: 12,
      });
      safeText(g, '4.5-Line Proof', cX, cY + 26, 20, 'anchor', {
        color: P.lightCyan,
        a: tCenterLtv * 0.94,
        weight: 700,
      });

      g.tex(
        `\\textcolor{${P.purple}}{\\mathbb{E}[\\operatorname{var}(X \\mid Y)]} + \\textcolor{${P.green}}{\\operatorname{var}(\\mathbb{E}[X \\mid Y])}`,
        cX,
        416,
        24,
        'formula',
        {color: P.white, a: clamp(tCenterLtv * 1.4), write: tCenterLtv, glow: 10},
      );
    }

    // Center Satellite Left (755, 578): Classroom Quiz Scores (50/3 + 200)
    if (tQuiz > 0.008) {
      const qX = 755;
      const qY = 578;
      drawCalloutArc(g, [920, 444], [qX + 58, qY - 28], {
        bend: -0.12,
        color: P.purple,
        st: 2.0,
        a: tQuiz * 0.84,
        t: tQuiz,
        arrow: true,
        glow: 8,
      });
      drawRing(g, qX, qY, 58, P.purple, {st: 2.0, a: tQuiz * 0.8, glow: 10});
      g.poly(ellipsePoints(qX, qY, 58, 58, 40), {fill: P.purple, fillAlpha: 0.07 * tQuiz, a: tQuiz, st: 0, main: false});

      // Miniature three-section bells inside ring
      g.line([qX - 42, qY + 22, qX + 42, qY + 22], P.gloss, 1.3, tQuiz * 0.78);
      drawMiniBell(g, qX - 24, qY + 22, 16, 28, P.cyan, {a: tQuiz * 0.9, fillAlpha: 0.28, st: 1.8, glow: 4, steps: 20});
      drawMiniBell(g, qX, qY + 22, 16, 22, P.gold, {a: tQuiz * 0.9, fillAlpha: 0.28, st: 1.8, glow: 4, steps: 20});
      drawMiniBell(g, qX + 24, qY + 22, 16, 34, P.green, {a: tQuiz * 0.9, fillAlpha: 0.28, st: 1.8, glow: 4, steps: 20});

      safeText(g, 'Quiz Sections', qX, 496, 20, 'anchor', {color: P.purple, a: tQuiz, weight: 700});
      g.tex(`\\textcolor{${P.purple}}{\\tfrac{50}{3}} + \\textcolor{${P.green}}{200} = \\tfrac{650}{3}`, qX, 672, 22, 'formula', {
        color: P.white,
        a: clamp(tQuiz * 1.4),
        write: tQuiz,
        glow: 6,
      });
    }

    // Center Satellite Right (1165, 578): Staircase Density (11/36, Zero Integrals)
    if (tStair > 0.008) {
      const sX = 1165;
      const sY = 578;
      drawCalloutArc(g, [1000, 444], [sX - 58, sY - 28], {
        bend: 0.12,
        color: P.cyan,
        st: 2.0,
        a: tStair * 0.84,
        t: tStair,
        arrow: true,
        glow: 8,
      });
      drawRing(g, sX, sY, 58, P.cyan, {st: 2.0, a: tStair * 0.8, glow: 10});
      g.poly(ellipsePoints(sX, sY, 58, 58, 40), {fill: P.cyan, fillAlpha: 0.07 * tStair, a: tStair, st: 0, main: false});

      // Miniature exact 2:1 staircase PDF inside ring
      const stB = sY + 22;
      drawPolyStrip(g, sX - 34, stB - 20, sX, stB, {fill: P.cyan, line: P.cyan, fillAlpha: 0.3, st: 1.8, a: tStair});
      drawPolyStrip(g, sX, stB - 40, sX + 34, stB, {fill: P.gold, line: P.gold, fillAlpha: 0.3, st: 1.8, a: tStair});
      g.line([sX - 42, stB, sX + 42, stB], P.gloss, 1.3, tStair * 0.8);

      safeText(g, 'Staircase PDF', sX, 496, 20, 'anchor', {color: P.cyan, a: tStair, weight: 700});
      g.tex(`\\tfrac{1}{12} + \\tfrac{2}{9} = \\textcolor{${P.gold}}{\\tfrac{11}{36}}`, sX, 672, 22, 'formula', {
        color: P.white,
        a: clamp(tStair * 1.4),
        write: tStair,
        glow: 6,
      });
    }

    // =========================================================================
    // EAST CONSTELLATION (x = 1580): Section 4.5 Twin Random-Sum Laws
    // =========================================================================
    if (tEastHub > 0.008) {
      const ex = 1580;
      const ey = 270;
      drawCalloutArc(g, [1066, 274], [1486, 274], {
        bend: 0,
        color: P.green,
        st: 2.2,
        a: tEastHub * 0.82,
        t: tEastHub,
        arrow: true,
        glow: 10,
      });

      drawRing(g, ex, ey, 78, P.gold, {st: 2.2, a: tEastHub * 0.86, glow: 12});
      drawRing(g, ex, ey, 90, P.green, {st: 1.2, a: tEastHub * 0.48, glow: 6});
      g.poly(ellipsePoints(ex, ey, 78, 78, 48), {fill: P.gold, fillAlpha: 0.07 * tEastHub, a: tEastHub, st: 0, main: false});

      // Miniature bookstore open-book chain inside ring
      drawOpenBookGlyph(g, ex - 34, ey - 10, 0.56, P.cyan, {a: tEastHub * 0.92, glow: 5});
      drawOpenBookGlyph(g, ex, ey - 10, 0.56, P.gold, {a: tEastHub * 0.92, glow: 5});
      drawOpenBookGlyph(g, ex + 34, ey - 10, 0.56, P.green, {a: tEastHub * 0.92, glow: 5});
      g.tex(`X_1 + \\dots + X_N`, ex, ey + 28, 18, 'formula', {color: P.white, a: tEastHub});
    }

    if (tEastMean > 0.008) {
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[Y]} = \\mathbb{E}[N]\\,\\mathbb{E}[X]`, 1580, 392, 24, 'formula', {
        color: P.white,
        a: clamp(tEastMean * 1.4),
        write: tEastMean,
        glow: 8,
      });
    }

    if (tEastVar > 0.008) {
      const ex = 1580;
      const ey = 568;
      drawCalloutArc(g, [ex, 422], [ex, 492], {
        bend: 0,
        color: P.gold,
        st: 2.2,
        a: tEastVar * 0.86,
        t: tEastVar,
        arrow: true,
        glow: 8,
      });
      drawRing(g, ex, ey, 68, P.green, {st: 2.2, a: tEastVar * 0.82, glow: 10});
      g.poly(ellipsePoints(ex, ey, 68, 68, 44), {fill: P.green, fillAlpha: 0.07 * tEastVar, a: tEastVar, st: 0, main: false});

      // Miniature two-tone variance bar inside ring
      drawPolyStrip(g, ex - 44, ey - 14, ex - 4, ey + 14, {fill: P.purple, line: P.purple, fillAlpha: 0.36, st: 1.8, a: tEastVar});
      drawPolyStrip(g, ex - 4, ey - 14, ex + 44, ey + 14, {fill: P.green, line: P.green, fillAlpha: 0.36, st: 1.8, a: tEastVar});

      g.tex(
        `\\textcolor{${P.purple}}{\\mathbb{E}[N]\\operatorname{var}(X)} + \\textcolor{${P.green}}{(\\mathbb{E}[X])^2\\operatorname{var}(N)}`,
        ex,
        672,
        21,
        'formula',
        {color: P.white, a: clamp(tEastVar * 1.4), write: tEastVar, glow: 8},
      );
    }

    // =========================================================================
    // CHAPTER 4 COMPLETE & EASTERN HORIZON RAY (y = 736..836, strictly < 885!)
    // =========================================================================
    if (tComplete > 0.008) {
      const hw = 680 * ease(tComplete);
      drawVelvetRule(g, 960 - hw, 960 + hw, 736, P.gold, {a: tComplete * 0.72, glow: 10});
      safeText(g, 'Chapter 4 Core Foundations Complete', 960, 770, 22, 'anchor', {
        color: P.gold,
        a: tComplete,
        weight: 700,
      });
    }

    if (tAhead > 0.008) {
      g.tex(
        `\\textcolor{${P.gold}}{\\text{Beyond Chapter 4}} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\text{Bernoulli Processes}} \\;\\cdot\\; \\textcolor{${P.green}}{\\text{Poisson Processes}} \\;\\cdot\\; \\textcolor{${P.purple}}{\\text{Statistical Inference}}`,
        960,
        826,
        23,
        'formula',
        {color: P.white, a: clamp(tAhead * 1.4), write: tAhead, glow: 10},
      );
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
