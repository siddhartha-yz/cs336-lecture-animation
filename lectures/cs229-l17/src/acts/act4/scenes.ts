// Stanford CS229 Spring 2026 Lecture 17 · Act 4 (s31..s40)
// Stochastic Policies & The Direct Policy Optimization Setup — True 3B1B v4 Pure-English Gold Standard.
// Rules enforced:
//   1) ZERO CJK characters anywhere on canvas (pure math symbols + ultra-sparse 1-3 word English labels).
//   2) ZERO camera jitter (identity 2D camera, zero sine-wave micro-oscillation, 60-frame static-shimmer = 0).
//   3) ZERO cotton-paper plates in Act 4 (all 10 scenes pure #000000 velvet black).
//   4) ZERO g.glass(), ZERO bottom banners, ZERO PPT headers, ZERO raw ASCII math in g.text().
//   5) Question #3 (s37) keeps (880..1040, 770..885) spotless pure black for the 180f gold countdown ring.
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
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  phaseSwap,
  safeText,
  type Axes2D,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Helpers (100% PALETTE compliant, zero g.glass)
// ---------------------------------------------------------------------------

/** Minimal 3B1B open architectural corner frame (never a heavy PPT card). */
function drawCornerFrame(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  a: number,
  {arm = 28, st = 2.4, glow = 6, main = true}: {arm?: number; st?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.004) return;
  const x1 = x + w;
  const y1 = y + h;
  g.path([[x, y + arm], [x, y], [x + arm, y]], color, st, a, main, false, glow);
  g.path([[x1 - arm, y], [x1, y], [x1, y + arm]], color, st, a, main, false, glow);
  g.path([[x, y1 - arm], [x, y1], [x + arm, y1]], color, st, a, main, false, glow);
  g.path([[x1 - arm, y1], [x1, y1], [x1, y1 - arm]], color, st, a, main, false, glow);
}

/** Luminous 4-point diamond for action nodes. */
function drawDiamond(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  line: string,
  a: number,
  {fillAlpha = 0.28, glow = 8, st = 2.2, main = false}: {fillAlpha?: number; glow?: number; st?: number; main?: boolean} = {},
): void {
  if (a <= 0.004 || r <= 0.5) return;
  const pts: Point[] = [
    [cx, cy - r],
    [cx + r, cy],
    [cx, cy + r],
    [cx - r, cy],
  ];
  g.poly(pts, {fill, line, st, a, fillAlpha, glow, main});
}

/** Evaluate cubic Bezier point at u in [0, 1] for traveling luminous pulses. */
function evalBezier(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const k = 1 - t;
  return [
    k * k * k * p0[0] + 3 * k * k * t * c1[0] + 3 * k * t * t * c2[0] + t * t * t * p1[0],
    k * k * k * p0[1] + 3 * k * k * t * c1[1] + 3 * k * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Filled + stroked smooth density curve inside Axes2D. */
function drawDensityArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  {
    color = P.cyan,
    fill2 = P.blue,
    a = 1,
    fillAlpha = 0.28,
    st = 3.2,
    glow = 8,
    steps = 80,
    t = 1,
    main = true,
  }: {
    color?: string;
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    steps?: number;
    t?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.004 || u <= 0.01) return;
  const [xMin, xMax] = ax.xRange;
  const xEnd = mix(xMin, xMax, u);
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xEnd, i / steps);
    const yv = Math.max(ax.yRange[0], Math.min(ax.yRange[1], fn(xv)));
    curvePts.push([ax.px(xv), ax.py(yv)]);
  }
  const polyPts: Point[] = [
    [ax.px(xMin), ax.y0],
    ...curvePts,
    [ax.px(xEnd), ax.y0],
  ];
  g.poly(polyPts, {fill: color, fill2, a, fillAlpha, main});
  g.path(curvePts, color, st, a, main, false, glow);
}

/** Clean multi-layer neural network schematic used in s33 and s34. */
function drawNeuralNet(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  layers: readonly number[],
  {
    a = 1,
    pulse = 0, // 0..1 forward wave position across layers; <=0 or >=1 means calm
    nodeColor = P.cyan,
    accentColor = P.gold,
    edgeColor = P.blue,
    main = true,
  }: {
    a?: number;
    pulse?: number;
    nodeColor?: string;
    accentColor?: string;
    edgeColor?: string;
    main?: boolean;
  } = {},
): {inNodes: Point[]; outNodes: Point[]} {
  const coords: Point[][] = [];
  const L = layers.length;
  for (let li = 0; li < L; li++) {
    const cnt = layers[li];
    const x = L === 1 ? cx : mix(cx - w * 0.5, cx + w * 0.5, li / (L - 1));
    const col: Point[] = [];
    for (let ni = 0; ni < cnt; ni++) {
      const span = h * Math.min(1, (cnt - 1) / Math.max(1, Math.max(...layers) - 1));
      const y = cnt === 1 ? cy : mix(cy - span * 0.5, cy + span * 0.5, ni / (cnt - 1));
      col.push([x, y]);
    }
    coords.push(col);
  }
  if (a <= 0.004) return {inNodes: coords[0], outNodes: coords[L - 1]};

  // Edges first
  for (let li = 0; li < L - 1; li++) {
    const segPos = (li + 0.5) / (L - 1);
    const wave = pulse > 0 && pulse < 1 ? Math.max(0, 1 - Math.abs(pulse - segPos) * 3.8) : 0;
    for (let i = 0; i < coords[li].length; i++) {
      for (let j = 0; j < coords[li + 1].length; j++) {
        const pA = coords[li][i];
        const pB = coords[li + 1][j];
        const parity = ((i * 5 + j * 3 + li) % 4) / 4;
        const baseA = a * mix(0.18, 0.38, parity);
        g.line([pA[0], pA[1], pB[0], pB[1]], edgeColor, 1.35, baseA, false, false);
        if (wave > 0.03) {
          g.line([pA[0], pA[1], pB[0], pB[1]], accentColor, 2.2, a * wave * 0.72, false, false, false, 6);
        }
      }
    }
  }

  // Nodes on top
  for (let li = 0; li < L; li++) {
    const layerPos = li / Math.max(1, L - 1);
    const wave = pulse > 0 && pulse < 1 ? Math.max(0, 1 - Math.abs(pulse - layerPos) * 4.2) : 0;
    const isOuter = li === 0 || li === L - 1;
    const col = li === L - 1 ? accentColor : nodeColor;
    for (const [nx, ny] of coords[li]) {
      const r = isOuter ? 11.5 : 9.5;
      drawGlowDot(g, nx, ny, r, col, {
        a: a * mix(0.84, 1, wave),
        glow: 6 + wave * 12,
        coreRatio: 0.36,
        main,
      });
      if (wave > 0.05) {
        drawRing(g, nx, ny, r + 6, accentColor, {st: 2.0, a: a * wave * 0.75, glow: 6});
      }
    }
  }

  return {inNodes: coords[0], outNodes: coords[L - 1]};
}

// ===========================================================================
// s31 · Deterministic Optimum vs. Hedging (3081f)
// Payoff bars a_1 = 1.0 (cyan), a_2 = 2.0 (green), 0.9/0.1 mix = 1.1 (coral)
// ===========================================================================
function paintS31(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tDet = on(b, 'detPolicy', 42);
  const tStoch = on(b, 'stochPolicy', 42);
  const tMap = on(b, 'detMap', 42);
  const tOpt = on(b, 'existsOpt', 44);
  const tMix = on(b, 'mixInit', 42);
  const tP09 = on(b, 'prob09', 36);
  const tP01 = on(b, 'prob01', 36);
  const tPay1 = on(b, 'pay1', 36);
  const tPay2 = on(b, 'pay2', 36);
  const tHedge = on(b, 'hedge', 42);
  const tBeats = on(b, 'beats', 48);

  // Left conceptual schematic: state s -> deterministic vs. stochastic fan
  const sx = 235;
  const sy = 485;
  const fanSpread = mix(0.0, 1.0, tStoch) * (1 - 0.85 * tOpt) + 0.85 * tMix * (1 - tBeats);

  // Deterministic rigid arrow s -> a*
  const detArrowX = 480;
  const detArrowY = 485;
  g.line([sx + 34, sy, detArrowX, detArrowY], P.cyan, 3.6, intro * mix(0.55, 1, tDet) * (1 - 0.55 * fanSpread), true, true, false, 10);

  // Stochastic branching fan rays (smoothly appear during stochastic / mixing beats)
  if (fanSpread > 0.01) {
    const a1Tip: Point = [476, 365];
    const a2Tip: Point = [476, 605];
    g.bezier([sx + 28, sy - 10], [340, 420], [400, 365], a1Tip, P.cyan, {
      st: 3.0,
      a: intro * fanSpread * 0.9,
      arrow: true,
      glow: 8,
    });
    g.bezier([sx + 28, sy + 10], [340, 550], [400, 605], a2Tip, P.green, {
      st: 3.0,
      a: intro * fanSpread * 0.9,
      arrow: true,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.cyan}}{a_1}`, a1Tip[0] + 30, a1Tip[1], 30, 'formula', {a: intro * fanSpread, align: 'left'});
    g.tex(`\\textcolor{${P.green}}{a_2}`, a2Tip[0] + 30, a2Tip[1], 30, 'formula', {a: intro * fanSpread, align: 'left'});
  }
  const starA = intro * tDet * (1 - fanSpread);
  if (starA > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{a^*}`, detArrowX + 30, detArrowY, 32, 'formula', {a: starA, align: 'left'});
  }

  // State node s
  drawRing(g, sx, sy, 34, P.cyan, {st: 2.8, a: intro, glow: 8, main: true});
  drawGlowDot(g, sx, sy, 10, P.lightCyan, {a: intro * 0.45, glow: 6, coreRatio: 0});
  g.tex(`\\textcolor{${P.white}}{s}`, sx, sy - 1, 34, 'formula', {a: intro});
  safeText(g, 'State', sx, sy + 56, 22, 'gloss', {color: P.gloss, a: intro * 0.85});

  // Main Right Stage: Payoff Bar Apparatus (a_1 = 1.0, a_2 = 2.0, convex mixture slider)
  const ax = createAxes2D({
    x0: 710,
    y0: 760,
    x1: 1750,
    y1: 230,
    xRange: [0, 3],
    yRange: [0, 2.4],
  });

  drawAxes2D(g, ax, {
    a: intro,
    yTicks: [0.5, 1.0, 1.5, 2.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'Expected Payoff', ax.x0 + 14, ax.y1 - 38, 24, 'gloss', {
    color: P.gloss,
    a: intro * 0.92,
    align: 'left',
  });

  const barW = 190;
  const xA1 = ax.px(0.85);
  const xA2 = ax.px(2.15);
  const h1 = ax.y0 - ax.py(1.0);
  const h2 = ax.y0 - ax.py(2.0);
  const grow1 = mix(0.35, 1.0, ease(intro * 0.65 + tPay1 * 0.35));
  const grow2 = mix(0.35, 1.0, ease(intro * 0.65 + tPay2 * 0.35));

  // Action 1 bar (1.0, cyan/blue)
  const yTop1 = ax.y0 - h1 * grow1;
  g.gradRect([xA1 - barW * 0.5, yTop1, barW, h1 * grow1], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.0,
    a: intro * mix(0.88, 0.52, tBeats),
    glow: tPay1 * (1 - tBeats) * 10,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{a_1}`, xA1, ax.y0 + 36, 32, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.lightCyan}}{1.0}`, xA1, yTop1 - 28, 30, 'number', {a: intro * mix(0.75, 1, tPay1)});

  // Action 2 bar (2.0, green -> gold highlight at beats)
  const yTop2 = ax.y0 - h2 * grow2;
  const [gA, goldA] = crossfade(tBeats);
  g.gradRect([xA2 - barW * 0.5, yTop2, barW, h2 * grow2], P.green, P.blue, {
    dir: 'y',
    line: P.green,
    st: 2.2,
    a: intro * gA * mix(0.88, 1, tPay2),
    glow: 8 + tPay2 * 8,
    main: true,
  });
  g.gradRect([xA2 - barW * 0.5, yTop2, barW, h2 * grow2], P.gold, P.green, {
    dir: 'y',
    line: P.gold,
    st: 2.8,
    a: intro * goldA,
    glow: 18,
    main: true,
  });
  g.tex(`\\textcolor{${P.green}}{a_2}`, xA2, ax.y0 + 36, 32, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.gold}}{2.0}`, xA2, yTop2 - 28, 32, 'number', {a: intro * mix(0.75, 1, tPay2)});

  // Probability mixture parameter p2 in [0, 1] (starts at 0.1 for 0.9/0.1 split, glides during hedge, locks to 1.0 at beats)
  const sweep1 = ease((b.frame - 2580) / 140); // glides 0.1 -> 0.55
  const sweep2 = ease((b.frame - 2780) / 120); // glides 0.55 -> 0.10
  const p2Base = 0.1 + 0.45 * sweep1 - 0.45 * sweep2;
  const p2 = mix(p2Base, 1.0, tBeats);
  const p1 = 1 - p2;
  const mixVal = p1 * 1.0 + p2 * 2.0; // strictly in [1.0, 2.0]

  // Top probability mixture track & convex combination chord
  const trackY = 188;
  const trackA = intro * tMix;
  if (trackA > 0.005) {
    g.line([xA1, trackY, xA2, trackY], P.axis, 3.0, trackA * 0.85);
    const knobX = mix(xA1, xA2, p2);
    g.line([xA1, trackY, knobX, trackY], P.cyan, 4.5, trackA * 0.9);
    g.line([knobX, trackY, xA2, trackY], P.green, 4.5, trackA * 0.9);
    const [coralDotA, goldDotA] = crossfade(tBeats);
    drawGlowDot(g, knobX, trackY, 10, P.coral, {a: trackA * coralDotA, glow: 12});
    drawGlowDot(g, knobX, trackY, 10, P.gold, {a: trackA * goldDotA, glow: 14});

    // Weight readouts above track ends (dynamic digits via g.text so hard-cut tracker stays smooth)
    if (tP09 > 0.01) {
      g.tex(`p_1 =`, xA1 - 14, trackY - 26, 26, 'formula', {color: P.cyan, a: trackA * tP09, align: 'right'});
      g.text(p1.toFixed(1), xA1 - 4, trackY - 26, 26, 'number', {color: P.cyan, a: trackA * tP09, align: 'left'});
    }
    if (tP01 > 0.01) {
      g.tex(`p_2 =`, xA2 - 14, trackY - 26, 26, 'formula', {color: P.green, a: trackA * tP01, align: 'right'});
      g.text(p2.toFixed(1), xA2 - 4, trackY - 26, 26, 'number', {color: P.green, a: trackA * tP01, align: 'left'});
    }
  }

  // Convex chord connecting top of a_1 (1.0) to top of a_2 (2.0) + hedged coral level
  const hedgeA = intro * tHedge;
  if (hedgeA > 0.005) {
    const mx = mix(xA1, xA2, p2);
    const my = ax.py(mixVal);
    g.line([xA1, ax.py(1.0), xA2, ax.py(2.0)], P.gold, 2.4, hedgeA * 0.72, false, false, true);

    // Horizontal ceiling line at 2.0 (optimum)
    g.line([ax.x0, ax.py(2.0), ax.x1, ax.py(2.0)], P.green, 1.8, hedgeA * 0.62, false, false, true);

    // Coral dashed mixture level line (fades out cleanly as p2 reaches 1.0)
    const lossA = hedgeA * (1 - tBeats);
    if (lossA > 0.005) {
      g.line([ax.x0, my, mx, my], P.coral, 2.8, lossA * 0.92, false, false, true, 6);
      g.line([mx, trackY + 12, mx, my], P.coral, 1.8, lossA * 0.55, false, false, true);
      drawGlowDot(g, mx, my, 9.5, P.coral, {a: lossA, glow: 12});
      g.text(mixVal.toFixed(2), mx + 18, my - 24, 28, 'number', {
        color: P.coral,
        a: lossA,
        align: 'left',
      });

      // Shortfall gap bracket between mixture and 2.0 ceiling
      const gapX = mx + 115;
      if (ax.py(2.0) < my - 24) {
        g.line([gapX, my, gapX, ax.py(2.0)], P.coral, 2.2, lossA * 0.85, true, false);
        safeText(g, 'Hedging Loss', gapX + 16, (my + ax.py(2.0)) * 0.5, 22, 'gloss', {
          color: P.coral,
          a: lossA * 0.92,
          align: 'left',
        });
      }
    }
  }

  // Top hero formula with strict phaseSwap (zero overlap)
  const [eq1Out, eq2In] = phaseSwap(on(b, 'hedge', 44));
  if (intro * tMap * eq1Out > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\pi^*(s)} = \\arg\\max_{a} Q^*(s, a)`,
      960,
      92,
      40,
      'formula',
      {a: intro * eq1Out, write: on(b, 'detMap', 42)},
    );
  }
  if (intro * eq2In > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{0.9}(1.0) + \\textcolor{${P.green}}{0.1}(2.0) = \\textcolor{${P.coral}}{1.1} < \\textcolor{${P.gold}}{2.0}`,
      960,
      92,
      40,
      'formula',
      {a: intro * eq2In, write: on(b, 'hedge', 42)},
    );
  }
}

// ===========================================================================
// s32 · Deterministic Arrow Expanding to Stochastic Distribution (2681f)
// ===========================================================================
function paintS32(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tTie = on(b, 'tie', 40);
  const tExpand = on(b, 'expand', 48);
  const tPi = on(b, 'piDist', 44);
  const tActSet = on(b, 'actionSet', 40);
  const tSample = on(b, 'sample', 42);
  const tSmooth = on(b, 'smoothW', 42);

  // Left Stage: Rigid Deterministic Policy (Dirac spike over action space)
  const leftAx = createAxes2D({
    x0: 110,
    y0: 745,
    x1: 590,
    y1: 290,
    xRange: [0, 6],
    yRange: [0, 1.15],
  });
  drawAxes2D(g, leftAx, {
    a: intro * mix(1, 0.62, tExpand),
    yTicks: [0.5, 1.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.1,
    main: true,
  });
  safeText(g, 'Deterministic', 350, 232, 26, 'anchor', {
    color: P.gloss,
    a: intro * mix(1, 0.68, tExpand),
  });
  g.tex(`\\mathcal{A}`, leftAx.x1 + 26, leftAx.y0, 28, 'formula', {color: P.gloss, a: intro * 0.85, align: 'left'});

  // Single hard spike (with brief tied neighbor pulse at `tie` that fades out on `expand`)
  const spikeX = leftAx.px(3.6);
  const tiePulse = tTie * (1 - tExpand);
  const spikeH = leftAx.y0 - leftAx.py(1.0);
  g.gradRect([spikeX - 22, leftAx.y0 - spikeH, 44, spikeH], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 2.2,
    a: intro * mix(1, 0.55, tExpand),
    glow: 10 * (1 - 0.6 * tExpand),
    main: true,
  });
  g.tex(`1.0`, spikeX, leftAx.py(1.0) - 24, 24, 'number', {color: P.lightCyan, a: intro * mix(0.95, 0.55, tExpand)});

  if (tiePulse > 0.01) {
    const tieX = leftAx.px(1.8);
    g.gradRect([tieX - 22, leftAx.y0 - spikeH, 44, spikeH], P.green, P.blue, {
      dir: 'y',
      line: P.green,
      st: 2.0,
      a: intro * tiePulse * 0.85,
      glow: 8,
      main: false,
    });
    safeText(g, 'Tie', (tieX + spikeX) * 0.5, leftAx.py(1.0) - 26, 22, 'gloss', {color: P.gold, a: intro * tiePulse});
  }

  // State s node feeding left arrow
  const sNodeL: Point = [215, 290];
  drawRing(g, sNodeL[0], sNodeL[1], 24, P.cyan, {st: 2.4, a: intro * mix(1, 0.6, tExpand), glow: 6});
  g.tex(`s`, sNodeL[0], sNodeL[1], 28, 'formula', {color: P.white, a: intro * mix(1, 0.6, tExpand)});
  g.bezier([sNodeL[0] + 24, sNodeL[1] + 6], [295, 300], [340, 320], [spikeX - 16, leftAx.py(1.0) + 12], P.cyan, {
    st: 2.8,
    a: intro * mix(0.92, 0.5, tExpand),
    arrow: true,
    glow: 6,
  });

  // Center Morph Ribbon (expands smoothly at `expand`)
  const ribA = intro * tExpand;
  if (ribA > 0.005) {
    g.zoomRibbon([615, 622, 480], [790, 798, 520], P.cyan, {
      fill2: P.purple,
      line: P.lightCyan,
      st: 2.0,
      a: ribA * 0.78,
      fillAlpha: 0.25,
      t: tExpand,
      glow: 8,
    });
    g.bezier([622, 515], [685, 515], [730, 515], [786, 515], P.gold, {
      st: 3.2,
      a: ribA * 0.92,
      t: tExpand,
      arrow: true,
      glow: 8,
    });
  }

  // Right Stage: Smooth Stochastic Policy Distribution \pi(a | s)
  const rightAx = createAxes2D({
    x0: 845,
    y0: 745,
    x1: 1805,
    y1: 270,
    xRange: [0, 10],
    yRange: [0, 1.0],
  });
  const rightA = intro * mix(0.28, 1.0, tExpand);
  drawAxes2D(g, rightAx, {
    a: rightA,
    yTicks: [0.25, 0.5, 0.75],
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.13,
    xGlowColor: P.lightCyan,
    xGlow: tActSet * 0.7,
    main: true,
  });
  safeText(g, 'Stochastic Policy', 1325, 232, 26, 'anchor', {color: P.lightCyan, a: rightA});
  g.tex(`\\textcolor{${P.lightCyan}}{\\mathcal{A}}`, rightAx.x1 + 26, rightAx.y0, 30, 'formula', {
    a: rightA,
    align: 'left',
  });

  // Smooth bimodal-ish probability density morphing from sharp spike into smooth distribution
  const sigma = mix(0.38, 1.35, ease(tExpand * 0.6 + tPi * 0.4));
  const secPeak = mix(0.0, 0.42, ease(tPi * 0.7 + tSmooth * 0.3));
  const density = (x: number): number => {
    const g1 = 0.78 * Math.exp(-0.5 * ((x - 4.2) / sigma) ** 2);
    const g2 = secPeak * Math.exp(-0.5 * ((x - 7.3) / 1.05) ** 2);
    return Math.min(0.92, g1 + g2);
  };

  // Translucent discrete probability bars inside the density envelope
  const nBars = 18;
  for (let i = 0; i < nBars; i++) {
    const xc = mix(0.6, 9.4, i / (nBars - 1));
    const val = density(xc);
    const bh = rightAx.y0 - rightAx.py(val);
    if (bh < 2) continue;
    const bw = ((rightAx.x1 - rightAx.x0) / nBars) * 0.64;
    const bx = rightAx.px(xc) - bw * 0.5;
    g.gradRect([bx, rightAx.y0 - bh, bw, bh], P.cyan, P.purple, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.0,
      a: rightA * 0.45,
      main: false,
    });
  }

  // Smooth continuous density curve + shaded area
  drawDensityArea(g, rightAx, density, {
    color: P.cyan,
    fill2: P.purple,
    a: rightA,
    fillAlpha: 0.24,
    st: 3.6,
    glow: 10,
    main: true,
  });

  // Conditioning state node s above right distribution
  const sNodeR: Point = [940, 295];
  drawRing(g, sNodeR[0], sNodeR[1], 24, P.gold, {st: 2.6, a: rightA, glow: 8});
  g.tex(`\\textcolor{${P.gold}}{s}`, sNodeR[0], sNodeR[1], 28, 'formula', {a: rightA});
  g.tex(`\\textcolor{${P.lightCyan}}{\\pi(a \\mid s)}`, 1440, 320, 34, 'formula', {a: rightA * tPi});

  // Sampling particles leaping out of distribution at `sample`
  if (tSample > 0.01) {
    const sampleTargets = [4.4, 7.1, 3.85];
    const fSince = Math.max(0, b.frame - 2244);
    sampleTargets.forEach((axVal, idx) => {
      const startF = idx * 115;
      const u = ease((fSince - startF) / 72);
      if (u <= 0.005) return;
      const sxTarget = rightAx.px(axVal);
      const peakY = rightAx.py(density(axVal));
      const p0: Point = [sNodeR[0] + 22, sNodeR[1] + 6];
      const c1: Point = [mix(p0[0], sxTarget, 0.45), 220];
      const c2: Point = [sxTarget, peakY - 90];
      const p1: Point = [sxTarget, rightAx.y0];
      const isLatest = idx === sampleTargets.length - 1;
      const fadeOld = isLatest ? 1 : mix(1, 0.28, ease((fSince - (startF + 100)) / 40));

      g.bezier(p0, c1, c2, [sxTarget, peakY], P.gold, {
        st: isLatest ? 3.0 : 2.0,
        a: rightA * u * fadeOld * 0.85,
        t: clamp(u * 1.4),
        glow: isLatest ? 10 : 4,
      });
      if (u > 0.55) {
        const dropU = ease((u - 0.55) / 0.45);
        const curY = mix(peakY, p1[1], dropU);
        g.line([sxTarget, peakY, sxTarget, curY], P.gold, isLatest ? 3.2 : 2.0, rightA * fadeOld, false, false, false, isLatest ? 10 : 4);
        drawGlowDot(g, sxTarget, curY, isLatest ? 9.5 : 6.5, P.gold, {a: rightA * fadeOld, glow: isLatest ? 14 : 6});
        if (isLatest && dropU > 0.85) {
          const la = ease((dropU - 0.85) / 0.15);
          drawRing(g, sxTarget, rightAx.y0, 15, P.gold, {st: 2.6, a: rightA * la, glow: 10});
          g.tex(`\\textcolor{${P.gold}}{a}`, sxTarget, rightAx.y0 + 36, 32, 'formula', {a: rightA * la});
        }
      }
    });
  }

  // Hero top formula
  g.tex(
    `\\textcolor{${P.gold}}{a} \\sim \\textcolor{${P.cyan}}{\\pi}(\\cdot \\mid \\textcolor{${P.gold}}{s})`,
    960,
    94,
    46,
    'formula',
    {a: intro * tPi, write: on(b, 'piDist', 42)},
  );
}

// ===========================================================================
// s33 · Neural Network Policy \pi_\theta & Two-Port Interface (2415f)
// ===========================================================================
function paintS33(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tNN = on(b, 'nnParam', 42);
  const tPi = on(b, 'piTheta', 42);
  const tTok = on(b, 'tokens', 38);
  const tTorq = on(b, 'torques', 38);
  const tTwo = on(b, 'twoCap', 42);
  const tEval = on(b, 'evalCap', 42);
  const tSamp = on(b, 'sampCap', 42);

  // Top hero formula
  g.tex(
    `\\textcolor{${P.cyan}}{\\pi_{\\theta}}(a \\mid s)`,
    960,
    92,
    46,
    'formula',
    {a: intro * tPi, write: on(b, 'piTheta', 42)},
  );

  // Left State Vector Input s
  const vx = 210;
  const vy0 = 335;
  const vy1 = 625;
  drawBracket(g, vx - 56, vy0, vy1, 'left', {color: P.cyan, st: 2.8, a: intro, glow: 6, main: true});
  drawBracket(g, vx + 56, vy0, vy1, 'right', {color: P.cyan, st: 2.8, a: intro, glow: 6, main: true});
  const vecVals = [0.42, -0.18, 0.87, 0.11];
  vecVals.forEach((v, idx) => {
    const y = mix(vy0 + 44, vy1 - 44, idx / (vecVals.length - 1));
    g.tex(v.toFixed(2), vx, y, 26, 'number', {color: P.lightCyan, a: intro * 0.92});
  });
  g.tex(`\\textcolor{${P.cyan}}{s}`, vx, vy0 - 44, 38, 'formula', {a: intro});
  safeText(g, 'State Input', vx, vy1 + 42, 22, 'gloss', {color: P.gloss, a: intro * 0.88});

  // Center Neural Policy Network \pi_\theta
  const netCx = 785;
  const netCy = 480;
  const netW = 470;
  const netH = 420;
  drawCornerFrame(g, netCx - 285, netCy - 255, 570, 510, P.blue, intro * mix(0.45, 0.85, tNN), {
    arm: 32,
    st: 2.2,
    glow: 6,
    main: true,
  });

  // Deterministic forward pass pulses triggered on key spoken beats (no infinite loop jitter)
  const pEval = ease((b.frame - 1872) / 90);
  const pSamp = ease((b.frame - 2250) / 84);
  const activePulse = pSamp > 0 && pSamp < 1 ? pSamp : pEval > 0 && pEval < 1 ? pEval : 0;

  const {inNodes, outNodes} = drawNeuralNet(g, netCx, netCy, netW, netH, [4, 6, 6, 4], {
    a: intro * mix(0.65, 1, tNN),
    pulse: activePulse,
    nodeColor: P.cyan,
    accentColor: P.gold,
    edgeColor: P.blue,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, netCx, netCy + 286, 36, 'formula', {a: intro * tNN});
  safeText(g, 'Neural Policy', netCx, netCy - 284, 25, 'anchor', {color: P.lightCyan, a: intro * tNN});

  // Input cables from state vector s to layer 1
  inNodes.forEach(([nx, ny], idx) => {
    const sy = mix(vy0 + 44, vy1 - 44, idx / (inNodes.length - 1));
    g.bezier([vx + 68, sy], [vx + 170, sy], [nx - 110, ny], [nx - 15, ny], P.cyan, {
      st: 2.2,
      a: intro * 0.72,
      arrow: true,
    });
  });

  // Right Stage Phase 1 (standby action space -> tokens -> torques) swaps cleanly into the 2 ports at `twoCap`
  const [ambOut, portsIn] = phaseSwap(tTwo);

  if (intro * ambOut > 0.005) {
    const [preOut, tokIn] = phaseSwap(tTok);
    const aPre = intro * ambOut * preOut;
    if (aPre > 0.005) {
      drawCornerFrame(g, 1210, 235, 600, 480, P.blue, aPre * 0.65, {arm: 26, main: true});
      safeText(g, 'Action Distribution', 1510, 282, 24, 'anchor', {color: P.lightCyan, a: aPre * 0.85});
      const pAx = createAxes2D({x0: 1270, y0: 635, x1: 1755, y1: 365, xRange: [-3, 3], yRange: [0, 1]});
      drawAxes2D(g, pAx, {a: aPre * 0.72, gridAlpha: 0.1, main: false});
      drawDensityArea(g, pAx, x => 0.78 * Math.exp(-0.5 * x * x / 1.1), {
        color: P.cyan,
        fill2: P.blue,
        a: aPre * 0.85,
        fillAlpha: 0.24,
        main: false,
      });
      g.tex(`\\textcolor{${P.lightCyan}}{\\mathcal{A}}`, 1510, 682, 28, 'formula', {a: aPre * 0.85});
      for (const [ox, oy] of outNodes) {
        g.bezier([ox + 16, oy], [ox + 100, oy], [1140, 475], [1206, 475], P.blue, {
          st: 2.0,
          a: aPre * 0.52,
        });
      }
    }

    const [tokOut, torqIn] = phaseSwap(tTorq);
    const aTok = intro * tokIn * ambOut * tokOut;
    if (aTok > 0.005) {
      drawCornerFrame(g, 1210, 235, 600, 480, P.purple, aTok * 0.85, {arm: 26, main: true});
      safeText(g, '50,000+ Language Tokens', 1510, 282, 24, 'anchor', {color: P.purple, a: aTok});
      const tokenH = [0.22, 0.82, 0.14, 0.56, 0.94, 0.31, 0.45, 0.18, 0.67, 0.25, 0.39, 0.15];
      tokenH.forEach((hv, i) => {
        const bx = 1255 + i * 42;
        const bh = hv * 270;
        g.gradRect([bx, 645 - bh, 26, bh], P.purple, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.2,
          a: aTok * 0.85,
          main: false,
        });
      });
      safeText(g, 'Discrete Huge Vocabulary', 1510, 682, 22, 'gloss', {color: P.gloss, a: aTok * 0.9});
    }

    const aTorq = intro * ambOut * torqIn;
    if (aTorq > 0.005) {
      drawCornerFrame(g, 1210, 235, 600, 480, P.green, aTorq * 0.85, {arm: 26, main: true});
      safeText(g, 'Continuous Joint Torques', 1510, 282, 24, 'anchor', {color: P.green, a: aTorq});
      const tAx = createAxes2D({x0: 1270, y0: 635, x1: 1755, y1: 365, xRange: [-3, 3], yRange: [0, 1]});
      drawAxes2D(g, tAx, {a: aTorq, gridAlpha: 0.12, main: false});
      drawDensityArea(g, tAx, x => 0.86 * Math.exp(-0.5 * (x - 0.4) ** 2 / 0.85), {
        color: P.green,
        fill2: P.cyan,
        a: aTorq,
        fillAlpha: 0.28,
        main: false,
      });
      g.tex(`\\mathbb{R}^d`, 1510, 682, 28, 'formula', {color: P.green, a: aTorq});
    }
  }

  // Right Stage Phase 2: Two Clean Interface Ports (Evaluate Density & Sample Action)
  const portA = intro * portsIn;
  if (portA > 0.005) {
    // Port 1 (Top): Evaluate Density \pi_\theta(a | s)
    const p1Focus = mix(0.48, 1.0, tEval) * mix(1.0, 0.72, tSamp);
    drawCornerFrame(g, 1220, 200, 600, 235, P.gold, portA * p1Focus, {arm: 26, st: 2.6, glow: 8 * tEval, main: true});
    safeText(g, '1. Evaluate Density', 1254, 240, 25, 'anchor', {
      color: P.gold,
      a: portA * p1Focus,
      align: 'left',
    });
    g.tex(`(s, a) \\longmapsto \\textcolor{${P.gold}}{\\pi_{\\theta}(a \\mid s)}`, 1520, 322, 34, 'formula', {
      a: portA * p1Focus,
      write: on(b, 'evalCap', 40),
    });
    // Scalar meter bar
    const meterW = 360 * mix(0.25, 0.78, tEval);
    g.rect([1320, 376, 360, 24], P.axis, 1.6, portA * p1Focus * 0.8);
    g.gradRect([1322, 378, meterW, 20], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1,
      a: portA * p1Focus,
      glow: 8 * tEval,
      main: false,
    });
    g.tex(`0.78`, 1705, 388, 24, 'number', {color: P.gold, a: portA * p1Focus, align: 'left'});

    // Connect top 2 output nodes to Port 1
    for (let i = 0; i < 2; i++) {
      const [ox, oy] = outNodes[i];
      g.bezier([ox + 16, oy], [ox + 110, oy], [1135, 315], [1214, 315], P.gold, {
        st: 2.6,
        a: portA * p1Focus * 0.85,
        arrow: i === 0,
        glow: 6 * tEval,
      });
    }

    // Port 2 (Bottom): Sample Action a ~ \pi_\theta(\cdot | s)
    const p2Focus = mix(0.45, 1.0, tSamp);
    drawCornerFrame(g, 1220, 495, 600, 235, P.green, portA * p2Focus, {arm: 26, st: 2.6, glow: 8 * tSamp, main: true});
    safeText(g, '2. Sample Action', 1254, 535, 25, 'anchor', {
      color: P.green,
      a: portA * p2Focus,
      align: 'left',
    });
    g.tex(`s \\longmapsto \\textcolor{${P.green}}{a} \\sim \\pi_{\\theta}(\\cdot \\mid s)`, 1520, 616, 34, 'formula', {
      a: portA * p2Focus,
      write: on(b, 'sampCap', 40),
    });
    // Sampled action orb
    const orbX = mix(1320, 1650, ease(tSamp));
    g.line([1320, 682, 1650, 682], P.axis, 2.0, portA * p2Focus * 0.75, true);
    drawGlowDot(g, orbX, 682, 10, P.green, {a: portA * p2Focus, glow: 14});
    g.tex(`\\textcolor{${P.green}}{a}`, orbX, 682 - 26, 26, 'formula', {a: portA * p2Focus});

    // Connect bottom 2 output nodes to Port 2
    for (let i = 2; i < 4; i++) {
      const [ox, oy] = outNodes[i];
      g.bezier([ox + 16, oy], [ox + 110, oy], [1135, 610], [1214, 610], P.green, {
        st: 2.6,
        a: portA * p2Focus * 0.85,
        arrow: i === 3,
        glow: 6 * tSamp,
      });
    }
  }
}

// ===========================================================================
// s34 · Model-Free RL: Unknown Black-Box Environment Loop (2287f)
// ===========================================================================
function paintS34(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tMF = on(b, 'modelFree', 40);
  const tNoVQ = on(b, 'noVQ', 42);
  const tNoForm = on(b, 'noFormula', 42);
  const tExec = on(b, 'execPol', 44);
  const tQuery = on(b, 'queryR', 44);
  const tLLM = on(b, 'llmScale', 38);

  // Hero top formula
  g.tex(`\\textcolor{${P.cyan}}{a_t} \\sim \\pi_{\\theta}(\\cdot \\mid s_t) \\;\\longrightarrow\\; \\big(\\textcolor{${P.green}}{s_{t+1}},\\; \\textcolor{${P.gold}}{r_t}\\big)`, 960, 92, 40, 'formula', {
    a: intro * mix(0.2, 1, tMF),
    write: on(b, 'modelFree', 42),
  });

  // Left: Neural Policy Module \pi_\theta
  const polX = 110;
  const polY = 275;
  const polW = 470;
  const polH = 425;
  drawCornerFrame(g, polX, polY, polW, polH, P.cyan, intro, {arm: 30, st: 2.6, glow: 8, main: true});
  drawNeuralNet(g, polX + polW * 0.5, polY + polH * 0.5 + 14, 340, 270, [3, 5, 3], {
    a: intro * 0.92,
    pulse: tExec > 0 && tExec < 1 ? tExec : 0,
    nodeColor: P.cyan,
    accentColor: P.gold,
    edgeColor: P.blue,
    main: true,
  });
  safeText(g, 'Policy Network', polX + polW * 0.5, polY + 34, 24, 'anchor', {color: P.lightCyan, a: intro});
  g.tex(`\\textcolor{${P.gold}}{\\pi_{\\theta}}`, polX + polW * 0.5, polY + polH + 34, 38, 'formula', {a: intro});

  // Top-center crossed-out V(s) and Q(s, a) ghost tables (never required!)
  if (tNoVQ > 0.01) {
    const vqA = intro * tNoVQ;
    const vx = 755;
    const qx = 975;
    const ty = 196;
    g.rect([vx - 72, ty - 34, 144, 68], P.axis, 1.8, vqA * 0.65, false, true);
    g.tex(`V(s)`, vx, ty, 28, 'formula', {color: P.gloss, a: vqA * 0.55});
    drawCross(g, vx, ty, 30, P.coral, {st: 3.4, a: vqA * 0.95, glow: 8});

    g.rect([qx - 82, ty - 34, 164, 68], P.axis, 1.8, vqA * 0.65, false, true);
    g.tex(`Q(s, a)`, qx, ty, 28, 'formula', {color: P.gloss, a: vqA * 0.55});
    drawCross(g, qx, ty, 30, P.coral, {st: 3.4, a: vqA * 0.95, glow: 8});

    safeText(g, 'Not Required', 865, ty + 54, 21, 'gloss', {color: P.coral, a: vqA * 0.9});
  }

  // Right: Unknown Black-Box Environment
  const envX = 1170;
  const envY = 250;
  const envW = 640;
  const envH = 470;
  g.rect([envX, envY, envW, envH], P.axis, 2.6, intro * 0.9, true, true);
  drawCornerFrame(g, envX - 8, envY - 8, envW + 16, envH + 16, P.purple, intro * 0.55, {arm: 28, st: 2.0, main: true});

  // Subtle diagonal dark mist hatch lines inside Black-Box
  for (let i = 0; i < 9; i++) {
    const hx0 = envX + 36 + i * 66;
    const hy0 = envY + 60;
    const hx1 = Math.min(envX + envW - 24, hx0 + 110);
    const hy1 = Math.min(envY + envH - 36, hy0 + 340);
    g.line([hx0, hy0, hx1, hy1], P.axis, 1.0, intro * 0.18);
  }

  safeText(g, 'Unknown Black-Box', envX + envW * 0.5, envY + 42, 26, 'anchor', {
    color: P.gloss,
    a: intro * 0.95,
  });

  // Dimmed internal P_{sa} and R silhouettes behind fog
  const fogA = intro * mix(0.42, 0.24, tNoForm);
  g.tex(`P_{sa}(s')`, envX + 200, envY + 235, 36, 'formula', {color: P.gloss, a: fogA});
  g.tex(`R(s, a)`, envX + 445, envY + 235, 36, 'formula', {color: P.gloss, a: fogA});
  if (tNoForm > 0.01) {
    drawCross(g, envX + 200, envY + 235, 42, P.coral, {st: 2.6, a: intro * tNoForm * 0.65});
    drawCross(g, envX + 445, envY + 235, 42, P.coral, {st: 2.6, a: intro * tNoForm * 0.65});
    safeText(g, 'No Analytical Formula', envX + envW * 0.5, envY + 345, 22, 'gloss', {
      color: P.coral,
      a: intro * tNoForm * 0.88,
    });
  }

  // LLM rollout pulse tag inside bottom of Black-Box at `llmScale`
  if (tLLM > 0.01) {
    const aL = intro * tLLM;
    for (let k = 0; k < 6; k++) {
      g.gradRect([envX + 120 + k * 68, envY + 392, 52, 26], P.purple, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.2,
        a: aL * 0.82,
        main: false,
      });
    }
    safeText(g, 'Scales to LLMs', envX + envW * 0.5, envY + 442, 22, 'anchor', {color: P.gold, a: aL});
  }

  // External Interaction Arcs: Policy -> Env (action a_t) and Env -> Policy (s_{t+1}, R)
  const actP0: Point = [polX + polW + 12, 395];
  const actC1: Point = [760, 325];
  const actC2: Point = [985, 325];
  const actP1: Point = [envX - 14, 395];

  const actA = intro * mix(0.32, 1.0, tExec);
  g.bezier(actP0, actC1, actC2, actP1, P.cyan, {
    st: 3.8,
    a: actA,
    t: mix(0.4, 1.0, tExec),
    arrow: true,
    glow: 10 * tExec,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{a_t}`, 875, 314, 34, 'formula', {
    a: actA,
    write: on(b, 'execPol', 40),
  });

  // Return arc 1: next state s_{t+1} (green)
  const stP0: Point = [envX - 14, 545];
  const stC1: Point = [985, 575];
  const stC2: Point = [760, 575];
  const stP1: Point = [polX + polW + 12, 545];
  const stA = intro * mix(0.28, 1.0, tExec);
  g.bezier(stP0, stC1, stC2, stP1, P.green, {
    st: 3.4,
    a: stA,
    t: mix(0.35, 1.0, tExec),
    arrow: true,
    glow: 8 * tExec,
  });
  g.tex(`\\textcolor{${P.green}}{s_{t+1}}`, 875, 594, 32, 'formula', {a: stA});

  // Return arc 2: scalar reward R(s_t, a_t) (gold)
  const rwP0: Point = [envX - 14, 650];
  const rwC1: Point = [995, 748];
  const rwC2: Point = [755, 748];
  const rwP1: Point = [polX + polW + 12, 650];
  const rwA = intro * mix(0.22, 1.0, tQuery);
  g.bezier(rwP0, rwC1, rwC2, rwP1, P.gold, {
    st: 3.6,
    a: rwA,
    t: mix(0.3, 1.0, tQuery),
    arrow: true,
    glow: 10 * tQuery,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{R(s_t, a_t)}`, 875, 756, 32, 'formula', {a: rwA});

  // Traveling luminous rollout pulses synced deterministically to speech frames
  const pulseA = ease((b.frame - 1540) / 140);
  if (pulseA > 0.01 && pulseA < 0.99) {
    const pt = evalBezier(actP0, actC1, actC2, actP1, pulseA);
    drawGlowDot(g, pt[0], pt[1], 8.5, P.cyan, {a: intro, glow: 14});
  }
  const pulseR = ease((b.frame - 1840) / 140);
  if (pulseR > 0.01 && pulseR < 0.99) {
    const ptS = evalBezier(stP0, stC1, stC2, stP1, pulseR);
    const ptR = evalBezier(rwP0, rwC1, rwC2, rwP1, pulseR);
    drawGlowDot(g, ptS[0], ptS[1], 8.0, P.green, {a: intro, glow: 12});
    drawGlowDot(g, ptR[0], ptR[1], 8.5, P.gold, {a: intro, glow: 14});
  }
}

// ===========================================================================
// s35 · Finite-Horizon Trajectory \tau & Objective \eta(\theta) (2189f)
// ===========================================================================
function paintS35(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tTau = on(b, 'trajTau', 44);
  const tMu = on(b, 's0Mu', 40);
  const tPi = on(b, 'actPi', 42);
  const tP = on(b, 'nextP', 42);
  const tEta = on(b, 'etaDef', 44);
  const tSum = on(b, 'expSum', 46);

  // Top Hero Equation with strict phaseSwap (trajectory definition -> objective \eta(\theta))
  const [tauOut, etaIn] = phaseSwap(tEta);
  if (intro * tTau * tauOut > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\tau} = (\\textcolor{${P.cyan}}{s_0}, \\textcolor{${P.gold}}{a_0}, \\textcolor{${P.cyan}}{s_1}, \\textcolor{${P.gold}}{a_1}, \\dots, \\textcolor{${P.cyan}}{s_{T-1}}, \\textcolor{${P.gold}}{a_{T-1}}, \\textcolor{${P.cyan}}{s_T})`, 960, 104, 36, 'formula', {
      a: intro * tauOut,
      write: on(b, 'trajTau', 42),
    });
  }
  if (intro * etaIn > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\eta(\\theta)} = \\mathbb{E}\\!\\left[\\sum_{t=0}^{T-1} \\textcolor{${P.purple}}{\\gamma^t}\\,\\textcolor{${P.green}}{R(s_t, a_t)}\\right]`, 960, 110, 44, 'formula', {
      a: intro * etaIn,
      write: on(b, 'etaDef', 42),
    });
  }

  // Far-left Starting Distribution \mu (D_0)
  const muAx = createAxes2D({x0: 76, y0: 490, x1: 230, y1: 355, xRange: [-3, 3], yRange: [0, 1]});
  const muA = intro * mix(0.45, 1.0, tMu);
  drawDensityArea(g, muAx, x => 0.92 * Math.exp(-0.5 * x * x / 0.8), {
    color: P.purple,
    fill2: P.cyan,
    a: muA,
    fillAlpha: 0.34,
    st: 2.8,
    glow: 10 * tMu,
    main: true,
  });
  g.line([muAx.x0, muAx.y0, muAx.x1, muAx.y0], P.axis, 1.8, muA);
  g.tex(`\\textcolor{${P.purple}}{\\mu}`, 153, 330, 34, 'formula', {a: muA});
  safeText(g, 'Start', 153, 524, 21, 'gloss', {color: P.gloss, a: muA * 0.88});

  // Arrow from \mu into s_0
  g.line([236, 435, 316, 435], P.purple, 3.0, muA, true, false, false, 8 * tMu);

  // Horizontal Trajectory Ribbon: s_0 -> a_0 -> s_1 -> a_1 -> s_2 -> a_2 ... s_{T-1} -> a_{T-1} -> s_T
  const chainY = 435;
  const steps: {sx: number; ax?: number; sub: string; rVal?: number; pow?: string}[] = [
    {sx: 356, ax: 500, sub: '0', rVal: 1.0, pow: '0'},
    {sx: 644, ax: 788, sub: '1', rVal: 0.85, pow: '1'},
    {sx: 932, ax: 1076, sub: '2', rVal: 0.68, pow: '2'},
    {sx: 1410, ax: 1560, sub: 'T-1', rVal: 0.38, pow: 'T-1'},
    {sx: 1745, sub: 'T'},
  ];

  // Spine line
  g.line([356, chainY, 1170, chainY], P.axis, 2.0, intro * 0.65, false, true);
  g.line([1320, chainY, 1745, chainY], P.axis, 2.0, intro * 0.65, false, true);

  // Ellipsis dots between step 2 and step T-1
  for (let d = 0; d < 3; d++) {
    drawGlowDot(g, 1218 + d * 28, chainY, 4.5, P.gloss, {a: intro * 0.85, glow: 0, coreRatio: 0});
  }

  steps.forEach((st, idx) => {
    const stepDelay = idx * 0.11;
    const sa = intro * ease((tTau + 0.35 - stepDelay) / 0.4);
    if (sa <= 0.005) return;

    // State node s_t
    const sHighlight = idx === 0 ? mix(0.85, 1.0, tMu) : 1.0;
    drawRing(g, st.sx, chainY, 30, P.cyan, {st: 2.8, a: sa * sHighlight, glow: 8, main: true});
    g.tex(`\\textcolor{${P.cyan}}{s_{${st.sub}}}`, st.sx, chainY, 26, 'formula', {a: sa});

    if (st.ax !== undefined) {
      // Policy arc s_t -> a_t above line (\pi_\theta)
      const piGlow = 10 * tPi;
      g.bezier([st.sx + 24, chainY - 22], [st.sx + 56, chainY - 82], [st.ax - 56, chainY - 82], [st.ax - 22, chainY - 22], P.gold, {
        st: mix(2.2, 3.2, tPi),
        a: sa * mix(0.55, 1.0, tPi),
        arrow: true,
        glow: piGlow,
      });
      if (idx === 0 || idx === 1) {
        g.tex(`\\textcolor{${P.gold}}{\\pi_{\\theta}}`, (st.sx + st.ax) * 0.5, chainY - 86, 24, 'formula', {
          a: sa * mix(0.45, 1.0, tPi),
        });
      }

      // Action diamond a_t
      drawDiamond(g, st.ax, chainY, 27, P.gold, P.gold, sa, {
        fillAlpha: 0.24,
        glow: 6 + 6 * tPi,
        main: true,
      });
      g.tex(`\\textcolor{${P.gold}}{a_{${st.sub}}}`, st.ax, chainY, 24, 'formula', {a: sa});

      // Transition arc a_t -> s_{t+1} below line (P)
      const nextSx = idx < 2 ? steps[idx + 1].sx : idx === 3 ? steps[4].sx : st.ax + 120;
      if (idx !== 2) {
        g.bezier([st.ax + 22, chainY + 22], [st.ax + 56, chainY + 80], [nextSx - 56, chainY + 80], [nextSx - 24, chainY + 22], P.green, {
          st: mix(2.2, 3.2, tP),
          a: sa * mix(0.55, 1.0, tP),
          arrow: true,
          glow: 10 * tP,
        });
        if (idx === 0 || idx === 1) {
          g.tex(`\\textcolor{${P.green}}{P}`, (st.ax + nextSx) * 0.5, chainY + 86, 24, 'formula', {
            a: sa * mix(0.45, 1.0, tP),
          });
        }
      }

      // Discounted reward bars below each (s_t, a_t) pair
      if (st.rVal !== undefined && st.pow !== undefined) {
        const barTopBase = 570;
        const maxBarH = 165;
        const barH = maxBarH * st.rVal * mix(0.25, 1.0, tSum);
        const rx = (st.sx + st.ax) * 0.5;
        const rA = intro * mix(0.22, 1.0, tSum);
        g.gradRect([rx - 28, barTopBase + (maxBarH - barH), 56, barH], P.green, P.purple, {
          dir: 'y',
          line: P.green,
          st: 1.6,
          a: rA,
          glow: 8 * tSum,
          main: true,
        });
        const gCoeff = st.pow === '0' ? '1' : st.pow === '1' ? '\\gamma' : `\\gamma^{${st.pow}}`;
        g.tex(`\\textcolor{${P.purple}}{${gCoeff}} \\textcolor{${P.green}}{R_{${st.sub}}}`, rx, 766, 23, 'formula', {
          a: rA,
        });
        // Summation arc converging toward total return node
        if (tSum > 0.05) {
          g.bezier([rx, 790], [rx, 838], [960, 838], [960, 840], P.gold, {
            st: 2.0,
            a: intro * tSum * 0.65,
            t: tSum,
          });
        }
      }
    }
  });

  // Converging Return Sum Badge at bottom center
  if (tSum > 0.05) {
    drawGlowDot(g, 960, 842, 8, P.gold, {a: intro * tSum, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{\\eta(\\theta)}`, 960, 814, 30, 'formula', {a: intro * tSum});
  }
}

// ===========================================================================
// s36 · 3D Policy Landscape \eta(\theta) & Gradient Ascent (2759f)
// Cinema3D HERO SCENE!
// ===========================================================================
function etaLandscape(u: number, v: number): number {
  const peak1 = 1.48 * Math.exp(-0.55 * ((u - 0.55) ** 2 + (v - 0.45) ** 2));
  const peak2 = 0.88 * Math.exp(-0.75 * ((u + 0.95) ** 2 + (v + 0.75) ** 2));
  const ridge = 0.22 * Math.exp(-0.35 * (u - v) ** 2) * Math.exp(-0.18 * (u * u + v * v));
  return 0.14 + peak1 + peak2 + ridge;
}

function etaLandscapeGrad(u: number, v: number): readonly [number, number] {
  const eps = 1e-4;
  const du = (etaLandscape(u + eps, v) - etaLandscape(u - eps, v)) / (2 * eps);
  const dv = (etaLandscape(u, v + eps) - etaLandscape(u, v - eps)) / (2 * eps);
  return [du, dv];
}

// Precompute exact gradient ascent trajectory from starting point (-0.35, -0.75) toward summit (0.55, 0.45)
const ASCENT_TRAIL: Vec3[] = (() => {
  const pts: Vec3[] = [];
  let u = -0.35;
  let v = -0.72;
  for (let i = 0; i <= 64; i++) {
    pts.push([u, v, etaLandscape(u, v) + 0.03]);
    const [du, dv] = etaLandscapeGrad(u, v);
    const step = 0.036;
    u += step * du;
    v += step * dv;
  }
  return pts;
})();

function paintS36(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tVal = on(b, 'valFunc', 40);
  const tFixed = on(b, 'fixedS0', 40);
  const tAvg = on(b, 'avgMu', 44);
  const tDirect = on(b, 'directOpt', 44);
  const tGrad = on(b, 'gradNabla', 44);
  const tClimb = on(b, 'climb', 95);

  // Top Hero Equation
  g.tex(`\\textcolor{${P.gold}}{\\eta(\\theta)} = \\mathbb{E}_{s_0 \\sim \\textcolor{${P.purple}}{\\mu}}\\!\\left[\\textcolor{${P.cyan}}{V^{\\pi_{\\theta}}(s_0)}\\right]`, 960, 92, 44, 'formula', {
    a: intro * mix(0.25, 1, tAvg),
    write: on(b, 'avgMu', 42),
  });

  // Left Sidebar: Averaging V^{\pi_\theta}(s_0) over \mu(s_0)
  const leftA = intro * mix(1.0, 0.68, tDirect);
  drawCornerFrame(g, 66, 200, 420, 560, P.purple, leftA * 0.72, {arm: 26, st: 2.0, main: true});
  safeText(g, 'Initial State Average', 276, 236, 23, 'anchor', {color: P.purple, a: leftA});

  // Top mini \mu(s_0) bell curve
  const mAx = createAxes2D({x0: 106, y0: 410, x1: 446, y1: 280, xRange: [-2.5, 2.5], yRange: [0, 1]});
  drawDensityArea(g, mAx, x => 0.9 * Math.exp(-0.5 * x * x / 0.9), {
    color: P.purple,
    fill2: P.cyan,
    a: leftA,
    fillAlpha: 0.3,
    st: 2.4,
    main: false,
  });
  g.line([mAx.x0, mAx.y0, mAx.x1, mAx.y0], P.axis, 1.5, leftA);
  g.tex(`\\textcolor{${P.purple}}{\\mu(s_0)}`, 405, 304, 24, 'formula', {a: leftA});

  // 5 sample starting states s_0 -> V^{\pi_\theta}(s_0) vertical value bars
  const s0Samples = [-1.5, -0.75, 0.0, 0.75, 1.5];
  const vHeights = [0.46, 0.72, 0.88, 0.64, 0.52];
  s0Samples.forEach((sv, idx) => {
    const sx = mAx.px(sv);
    const isFixed = idx === 2;
    const focusSingle = isFixed ? mix(0.7, 1, tFixed) : mix(0.22, 0.95, tAvg);
    const barMax = 210;
    const bh = barMax * vHeights[idx];
    const barY = 670 - bh;
    g.line([sx, mAx.y0 + 4, sx, barY - 8], P.purple, 1.4, leftA * focusSingle * 0.6, false, false, true);
    g.gradRect([sx - 18, barY, 36, bh], isFixed ? P.gold : P.cyan, P.blue, {
      dir: 'y',
      line: isFixed ? P.gold : P.lightCyan,
      st: 1.5,
      a: leftA * focusSingle * tVal,
      glow: isFixed ? 8 * tFixed : 0,
      main: false,
    });
  });
  g.tex(`\\textcolor{${P.cyan}}{V^{\\pi_{\\theta}}(s_0)}`, 276, 712, 28, 'formula', {a: leftA * tVal});

  // Monotonic gentle camera angle that settles completely rock-steady before `gradNabla`
  const yawSettled = mix(-0.74, -0.56, ease(Math.min(b.frame, 1950) / 1950));
  const cam = makeCam3D({
    yaw: yawSettled,
    pitch: 0.43,
    dist: 6.5,
    cx: 1215,
    cy: 472,
    scale: 910,
    target: [0, 0, 0.65],
    lightDir: [0.42, -0.58, 0.70],
  });

  // 3D Floor Grid & Axes (\theta_1, \theta_2, \eta(\theta))
  const landA = intro * mix(0.32, 1.0, tAvg);
  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: landA * 0.34,
    borderAlpha: landA * 0.85,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zRange: [0, 1.95],
    origin: [-1.8, -1.8, 0],
    ticks: 4,
    color: P.white,
    a: landA * 0.88,
    st: 2.2,
    main: true,
  });

  // 3D Axis labels
  const pTh1 = cam.project([1.98, -1.8, 0]);
  const pTh2 = cam.project([-1.8, 1.98, 0]);
  const pEtaZ = cam.project([-1.8, -1.8, 2.08]);
  if (pTh1.visible) g.tex(`\\theta_1`, pTh1.x + 12, pTh1.y + 8, 28, 'formula', {color: P.gloss, a: landA});
  if (pTh2.visible) g.tex(`\\theta_2`, pTh2.x - 16, pTh2.y + 10, 28, 'formula', {color: P.gloss, a: landA});
  if (pEtaZ.visible) g.tex(`\\textcolor{${P.gold}}{\\eta(\\theta)}`, pEtaZ.x, pEtaZ.y - 24, 30, 'formula', {a: landA});

  // Smooth Painter-Sorted 3D Landscape Surface \eta(\theta_1, \theta_2)
  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => etaLandscape(u, v),
      uRange: [-1.75, 1.75],
      vRange: [-1.75, 1.75],
      opts: {
        nu: 24,
        nv: 24,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.72,
        a: landA * 0.78,
        shadeStrength: 0.52,
        yMaxScreen: 876,
        main: true,
      },
    },
  ]);

  // Parameter orb \theta climbing along exact analytic gradient ascent trajectory
  const trailIdxF = clamp(tClimb) * (ASCENT_TRAIL.length - 1);
  const idx0 = Math.floor(trailIdxF);
  const idx1 = Math.min(ASCENT_TRAIL.length - 1, idx0 + 1);
  const frac = trailIdxF - idx0;
  const cur3: Vec3 = [
    mix(ASCENT_TRAIL[idx0][0], ASCENT_TRAIL[idx1][0], frac),
    mix(ASCENT_TRAIL[idx0][1], ASCENT_TRAIL[idx1][1], frac),
    mix(ASCENT_TRAIL[idx0][2], ASCENT_TRAIL[idx1][2], frac),
  ];

  // Glowing ascent trail behind orb
  if (idx0 >= 1) {
    const partial = [...ASCENT_TRAIL.slice(0, idx0 + 1), cur3];
    drawCurve3D(g, cam, partial, P.gold, {st: 4.0, a: landA * 0.95, glow: 12});
  }

  // Projection stem from 3D floor (\theta_1, \theta_2, 0) up to orb
  const pFloor = cam.project([cur3[0], cur3[1], 0]);
  const pOrb = cam.project(cur3);
  if (pFloor.visible && pOrb.visible) {
    g.line([pFloor.x, pFloor.y, pOrb.x, pOrb.y], P.gold, 2.0, landA * 0.75, false, false, true);
    drawGlowDot(g, pFloor.x, pFloor.y, 5.5, P.gold, {a: landA * 0.85, glow: 6});
    drawGlowDot(g, pOrb.x, pOrb.y, 11.5, P.gold, {a: landA, glow: 18, coreRatio: 0.45});
    drawRing(g, pOrb.x, pOrb.y, 18, P.gold, {st: 2.2, a: landA * 0.8, glow: 8});

    // Connecting beam from left average box into orb height when `avgMu` active
    const beamA = leftA * tAvg * (1 - 0.65 * tGrad);
    if (beamA > 0.01) {
      g.bezier([488, 520], [640, 510], [pOrb.x - 160, pOrb.y], [pOrb.x - 20, pOrb.y], P.gold, {
        st: 2.2,
        a: beamA * 0.65,
        dashed: true,
      });
    }

    // Exact 3D tangent gradient arrow \nabla_\theta \eta(\theta)
    if (tGrad > 0.01) {
      const [gu, gv] = etaLandscapeGrad(cur3[0], cur3[1]);
      const gn = Math.hypot(gu, gv) || 1;
      const len = 0.68 * mix(1.0, 0.42, tClimb);
      const u2 = cur3[0] + (gu / gn) * len;
      const v2 = cur3[1] + (gv / gn) * len;
      const dz = (gu * (gu / gn) + gv * (gv / gn)) * len;
      const pTip = cam.project([u2, v2, cur3[2] + Math.max(0.08, dz * 0.65)]);
      if (pTip.visible) {
        g.line([pOrb.x, pOrb.y, pTip.x, pTip.y], P.yellow, 4.2, landA * tGrad, true, false, false, 14);
        g.tex(
          `\\textcolor{${P.yellow}}{\\nabla_{\\theta}\\eta(\\theta)}`,
          Math.min(1760, pTip.x + 22),
          Math.max(158, pTip.y - 52),
          32,
          'formula',
          {a: landA * tGrad, align: 'left', write: on(b, 'gradNabla', 40)},
        );
      }
    }
  }
}

// ===========================================================================
// s37 · QUESTION #3: Deterministic Suffices vs. Stochastic Required (2232f + 180f hold)
// CRITICAL: Keep (880..1040, 770..885) SPOTLESS PURE BLACK for the 180f gold countdown ring!
// ===========================================================================
function paintS37(g: Stage, b: Clock): void {
  // Freeze all animation cleanly at speechEnd so the 180f question hold has 0 static shimmer!
  const bf = Math.min(b.frame, b.row.frames);
  const frozenClock = new Clock(b.row, bf);
  const intro = frozenClock.intro(0.55);
  const tTwo = on(frozenClock, 'twoFacts', 40);
  const tDet = on(frozenClock, 'factDet', 44);
  const tNoBeat = on(frozenClock, 'noBeat', 40);
  const tStoch = on(frozenClock, 'factStoch', 44);
  const tNever = on(frozenClock, 'neverDet', 40);
  const tWhy = on(frozenClock, 'whyQ', 42);

  // Top crisp question prompt (30 chars, strictly y <= 92)
  safeText(g, 'Why randomize during training?', 960, 88, 38, 'question', {
    color: P.gold,
    a: intro * tWhy,
    weight: 700,
  });

  // Left Arena (x = 96..826, y = 160..710): Deterministic Suffices
  const leftA = intro * mix(0.35, 1.0, tTwo);
  drawCornerFrame(g, 96, 160, 730, 550, P.green, leftA * mix(0.6, 1.0, tDet), {
    arm: 32,
    st: 2.6,
    glow: 8 * tDet,
    main: true,
  });
  safeText(g, 'Deterministic Suffices', 461, 206, 28, 'anchor', {color: P.green, a: leftA});

  // Compact payoff bars inside Left Arena (all y <= 650)
  const lAx = createAxes2D({x0: 190, y0: 610, x1: 740, y1: 280, xRange: [0, 3], yRange: [0, 2.3]});
  drawAxes2D(g, lAx, {a: leftA * 0.85, yTicks: [1.0, 2.0], yFmt: v => v.toFixed(1), gridAlpha: 0.1, main: false});
  const x1 = lAx.px(0.75);
  const x2 = lAx.px(2.15);
  g.gradRect([x1 - 50, lAx.py(1.0), 100, lAx.y0 - lAx.py(1.0)], P.cyan, P.blue, {
    dir: 'y',
    line: P.lightCyan,
    st: 1.6,
    a: leftA * 0.58,
    main: false,
  });
  g.gradRect([x2 - 50, lAx.py(2.0), 100, lAx.y0 - lAx.py(2.0)], P.green, P.blue, {
    dir: 'y',
    line: P.green,
    st: 2.2,
    a: leftA,
    glow: 12 * tDet,
    main: false,
  });
  g.tex(`1.0`, x1, lAx.py(0.55), 24, 'number', {color: P.white, a: leftA * 0.9});
  g.tex(`2.0`, x2, lAx.py(2.0) - 26, 28, 'number', {color: P.green, a: leftA});
  if (tNoBeat > 0.01) {
    g.line([lAx.x0, lAx.py(1.15), lAx.x1, lAx.py(1.15)], P.coral, 2.4, leftA * tNoBeat * 0.88, false, false, true);
    g.tex(`1.1 < 2.0`, lAx.px(1.45), lAx.py(1.15) - 28, 24, 'number', {color: P.coral, a: leftA * tNoBeat});
  }
  g.tex(`\\textcolor{${P.green}}{\\pi^*(s) = a_2}`, 461, 666, 34, 'formula', {
    a: leftA * tDet,
    write: on(frozenClock, 'factDet', 42),
  });

  // Right Arena (x = 1094..1824, y = 160..710): Stochastic Required
  const rightA = intro * mix(0.28, 1.0, tStoch);
  drawCornerFrame(g, 1094, 160, 730, 550, P.gold, rightA, {
    arm: 32,
    st: 2.6,
    glow: 10 * tStoch,
    main: true,
  });
  safeText(g, 'Stochastic Required', 1459, 206, 28, 'anchor', {color: P.gold, a: rightA});

  // Smooth policy density inside Right Arena (all y <= 650)
  const rAx = createAxes2D({x0: 1170, y0: 610, x1: 1750, y1: 280, xRange: [0, 10], yRange: [0, 1.0]});
  drawAxes2D(g, rAx, {a: rightA * 0.85, gridAlpha: 0.1, main: false});
  drawDensityArea(
    g,
    rAx,
    x => 0.82 * Math.exp(-0.5 * ((x - 4.3) / 1.3) ** 2) + 0.44 * Math.exp(-0.5 * ((x - 7.4) / 1.0) ** 2),
    {color: P.gold, fill2: P.magenta, a: rightA, fillAlpha: 0.28, st: 3.2, glow: 10, main: false},
  );
  // Subtle REINFORCE badge inside top right of arena
  safeText(g, 'REINFORCE', 1650, 310, 24, 'anchor', {color: P.magenta, a: rightA * tStoch});
  if (tNever > 0.01) {
    const detX = 1265;
    g.line([detX, 340, detX, 608], P.axis, 2.0, rightA * tNever * 0.6, false, false, true);
    drawCross(g, detX, 445, 22, P.coral, {st: 3.0, a: rightA * tNever, glow: 6});
  }
  g.tex(`\\textcolor{${P.gold}}{a \\sim \\pi_{\\theta}(\\cdot \\mid s)}`, 1459, 666, 34, 'formula', {
    a: rightA * tStoch,
    write: on(frozenClock, 'factStoch', 42),
  });

  // Center Tension Bridge (strictly y = 340..530, miles above the 770..885 timer zone!)
  const bridgeA = intro * mix(0.25, 1.0, tStoch);
  g.bezier([834, 370], [900, 330], [1020, 330], [1086, 370], P.coral, {
    st: 3.0,
    a: bridgeA * 0.85,
    glow: 10,
  });
  g.bezier([834, 500], [900, 540], [1020, 540], [1086, 500], P.coral, {
    st: 3.0,
    a: bridgeA * 0.85,
    glow: 10,
  });
  drawRing(g, 960, 435, 58, P.gold, {st: 3.0, a: intro * tWhy, glow: 14});
  g.tex(`\\textcolor{${P.gold}}{?}`, 960, 435, 76, 'question', {
    a: intro * tWhy,
    write: on(frozenClock, 'whyQ', 40),
  });
}

// ===========================================================================
// s38 · Reveal: Discontinuous Step Cliff vs. Smooth Differentiable Spectrum (2562f)
// ===========================================================================
function paintS38(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tDet = on(b, 'detCliff', 42);
  const tZero = on(b, 'zeroSlope', 44);
  const tCliff = on(b, 'cliffSnap', 42);
  const tNoCalc = on(b, 'noCalc', 40);
  const tStoch = on(b, 'stochSpec', 44);
  const t50 = on(b, 'split50', 40);
  const t40 = on(b, 'split40', 38);
  const t30 = on(b, 'split30', 38);
  const t10 = on(b, 'split10', 38);
  const tDiff = on(b, 'diffPath', 42);

  // Subtle central vertical divider
  g.line([960, 145, 960, 815], P.axis, 1.5, intro * 0.45, false, false, true);

  // -------------------------------------------------------------------------
  // LEFT PANEL: Deterministic Step Cliff (zero slope -> jump discontinuity)
  // -------------------------------------------------------------------------
  const axL = createAxes2D({
    x0: 145,
    y0: 735,
    x1: 875,
    y1: 255,
    xRange: [-2.5, 2.5],
    yRange: [0.6, 2.3],
  });
  const leftA = intro * mix(1.0, 0.65, tStoch);
  drawAxes2D(g, axL, {
    a: leftA,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [1.0, 1.5, 2.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\theta`, axL.x1 + 24, axL.y0, 28, 'formula', {color: P.gloss, a: leftA, align: 'left'});
  g.tex(`\\eta(\\theta)`, axL.x0, axL.y1 - 36, 28, 'formula', {color: P.gloss, a: leftA});
  safeText(g, 'Deterministic Step', 510, 165, 27, 'anchor', {color: P.coral, a: leftA});
  g.tex(`\\textcolor{${P.coral}}{\\nabla_{\\theta}\\eta \\in \\{0, \\text{undef}\\}}`, 510, 102, 34, 'formula', {
    a: leftA * tDet,
    write: on(b, 'detCliff', 42),
  });

  // Step function segments: y = 1.0 for theta < 0, y = 2.0 for theta >= 0
  const x0L = axL.px(-2.5);
  const xMidL = axL.px(0);
  const x1L = axL.px(2.5);
  const y1L = axL.py(1.0);
  const y2L = axL.py(2.0);
  g.line([x0L, y1L, xMidL - 9, y1L], P.coral, 4.0, leftA * tDet, false, true, false, 8);
  g.line([xMidL + 9, y2L, x1L, y2L], P.coral, 4.0, leftA * tDet, false, true, false, 8);
  // Vertical dashed cliff at theta = 0
  g.line([xMidL, y1L - 9, xMidL, y2L + 9], P.coral, 2.2, leftA * tCliff * 0.85, false, false, true);
  // Open circle at (0, 1.0), filled dot at (0, 2.0)
  drawRing(g, xMidL, y1L, 8.5, P.coral, {st: 2.8, a: leftA * tDet, glow: 6});
  drawGlowDot(g, xMidL, y2L, 8.5, P.coral, {a: leftA * tDet, glow: 8});

  // Left probe sliding slightly along flat plateau -> zero slope -> cliff cross
  const thetaL = mix(-1.85, -0.55, tZero) + 0.55 * tCliff;
  const pxL = axL.px(thetaL);
  const pyL = thetaL < -0.02 ? y1L : y2L;
  if (tZero > 0.01) {
    drawGlowDot(g, pxL, pyL, 9.5, P.gold, {a: leftA * tZero, glow: 12});
    // Flat zero-slope tangent bar while on plateau
    const flatA = leftA * tZero * (1 - tCliff);
    if (flatA > 0.01) {
      g.line([pxL - 70, y1L, pxL + 70, y1L], P.gold, 3.0, flatA, false, false, false, 8);
      g.tex(`\\textcolor{${P.gold}}{\\text{slope} = 0}`, pxL, y1L - 36, 26, 'formula', {a: flatA});
    }
  }
  if (tCliff > 0.01) {
    drawCross(g, xMidL, (y1L + y2L) * 0.5, 28, P.coral, {st: 3.6, a: leftA * tCliff, glow: 12});
    safeText(g, 'Sharp Cliff', xMidL + 108, (y1L + y2L) * 0.5, 24, 'anchor', {
      color: P.coral,
      a: leftA * tCliff,
    });
  }
  if (tNoCalc > 0.01) {
    safeText(g, 'No Useful Gradient', 510, 804, 24, 'gloss', {color: P.coral, a: leftA * tNoCalc});
  }

  // -------------------------------------------------------------------------
  // RIGHT PANEL: Stochastic Smooth Differentiable Spectrum (50/50 -> 10/90)
  // -------------------------------------------------------------------------
  const axR = createAxes2D({
    x0: 1085,
    y0: 735,
    x1: 1815,
    y1: 255,
    xRange: [-2.5, 2.5],
    yRange: [0.6, 2.3],
  });
  const rightA = intro * mix(0.24, 1.0, tStoch);
  drawAxes2D(g, axR, {
    a: rightA,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [1.0, 1.5, 2.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.13,
    main: true,
  });
  g.tex(`\\theta`, axR.x1 + 24, axR.y0, 28, 'formula', {color: P.gloss, a: rightA, align: 'left'});
  g.tex(`\\eta(\\theta)`, axR.x0, axR.y1 - 36, 28, 'formula', {color: P.gloss, a: rightA});
  safeText(g, 'Stochastic Spectrum', 1450, 165, 27, 'anchor', {color: P.green, a: rightA});
  g.tex(`\\textcolor{${P.green}}{\\nabla_{\\theta}\\eta(\\theta) > 0}`, 1450, 102, 34, 'formula', {
    a: rightA * tStoch,
    write: on(b, 'stochSpec', 42),
  });

  // Smooth sigmoid payoff curve: \eta(\theta) = 1.0 + \sigma(1.2 * \theta)
  const kSig = 1.15;
  const sig = (th: number) => 1 / (1 + Math.exp(-kSig * th));
  const etaR = (th: number) => 1.0 + sig(th);
  const detaR = (th: number) => {
    const s = sig(th);
    return kSig * s * (1 - s);
  };

  drawCurve2D(g, axR, etaR, {
    color: P.green,
    st: 4.2,
    a: rightA,
    t: mix(0.25, 1.0, tStoch),
    glow: 12,
    main: true,
  });

  // Continuous progression of p(a_2): 0.50 -> 0.60 -> 0.70 -> 0.90 synced exactly to speech beats!
  const p2Cur = 0.5 + 0.1 * t40 + 0.1 * t30 + 0.2 * t10;
  const p1Cur = 1 - p2Cur;
  const thetaCur = Math.log(p2Cur / p1Cur) / kSig;
  const etaCur = etaR(thetaCur);
  const slopeCur = detaR(thetaCur);

  if (t50 > 0.01) {
    const ox = axR.px(thetaCur);
    const oy = axR.py(etaCur);

    // Dotted projection probe
    drawProbe2D(g, axR, thetaCur, etaCur, {
      a: rightA * t50 * 0.85,
      vProgress: t50,
      hProgress: t50,
      color: P.gold,
      glow: 8,
    });

    // Exact analytic tangent line & uphill gradient arrow
    const dTh = 0.62;
    const tx0 = axR.px(thetaCur - dTh * 0.65);
    const ty0 = axR.py(etaCur - slopeCur * dTh * 0.65);
    const tx1 = axR.px(thetaCur + dTh);
    const ty1 = axR.py(etaCur + slopeCur * dTh);
    g.line([tx0, ty0, tx1, ty1], P.yellow, 3.6, rightA * t50, true, false, false, 12);
    drawGlowDot(g, ox, oy, 10.5, P.gold, {a: rightA * t50, glow: 16});

    // Live Stacked Split Meter Bar below plot (50/50 -> 40/60 -> 30/70 -> 10/90)
    const barX = 1230;
    const barY = 790;
    const barTotW = 440;
    const w1 = barTotW * p1Cur;
    const w2 = barTotW * p2Cur;
    g.gradRect([barX, barY, w1, 28], P.cyan, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.4,
      a: rightA * t50,
      main: false,
    });
    g.gradRect([barX + w1, barY, w2, 28], P.green, P.gold, {
      dir: 'x',
      line: P.green,
      st: 1.4,
      a: rightA * t50,
      glow: 8 * tDiff,
      main: false,
    });
    const pct1 = Math.round(p1Cur * 100);
    const pct2 = 100 - pct1;
    g.text(`${pct1}%`, 1428, 845, 28, 'number', {color: P.cyan, a: rightA * t50, align: 'right'});
    g.text('/', 1450, 845, 28, 'gloss', {color: P.axis, a: rightA * t50, align: 'center'});
    g.text(`${pct2}%`, 1472, 845, 28, 'number', {color: P.green, a: rightA * t50, align: 'left'});
  }
}

// ===========================================================================
// s39 · Fixed Distribution (W ~ N) vs. Shifting RL Distribution (\tau ~ P_\theta) (2457f)
// ===========================================================================
function paintS39(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tP = on(b, 'pTheta', 42);
  const tF = on(b, 'fTau', 42);
  const tEta = on(b, 'etaExp', 44);
  const tCon = on(b, 'contrast', 44);
  const tFix = on(b, 'fixedInd', 42);
  const tMove = on(b, 'moveIn', 46);

  // Smooth deterministic \theta sweep during contrast/fixedInd so viewer literally sees:
  //   Left Gaussian W ~ N stays 100% LOCKED, while Right P_\theta(\tau) SHIFTS horizontally!
  const thetaShift = mix(-0.9, 0.95, ease((b.frame - 1540) / 560));

  // Center vertical divider
  g.line([960, 120, 960, 835], P.axis, 1.6, intro * mix(0.25, 0.72, tCon), false, false, true);

  // -------------------------------------------------------------------------
  // LEFT SIDE: Standard Fixed Noise Expectation W ~ N(0, I)
  // -------------------------------------------------------------------------
  const leftA = intro * mix(0.24, 1.0, tCon);
  drawCornerFrame(g, 108, 132, 800, 700, P.cyan, leftA * 0.72, {arm: 28, st: 2.2, main: true});
  safeText(g, 'Fixed Distribution', 508, 172, 26, 'anchor', {color: P.cyan, a: leftA});

  const axL = createAxes2D({x0: 172, y0: 470, x1: 844, y1: 238, xRange: [-3.5, 3.5], yRange: [0, 1.0]});
  drawAxes2D(g, axL, {a: leftA * 0.85, gridAlpha: 0.1, main: false});

  // Stationary fixed Gaussian bell curve W ~ N(0, 1) (NEVER moves with \theta!)
  drawDensityArea(g, axL, x => 0.88 * Math.exp(-0.5 * x * x / 0.85), {
    color: P.cyan,
    fill2: P.blue,
    a: leftA,
    fillAlpha: 0.28,
    st: 3.4,
    glow: 8 * tFix,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{W \\sim \\mathcal{N}}`, 762, 278, 28, 'formula', {a: leftA});
  safeText(g, 'Independent of theta', 508, 508, 22, 'gloss', {color: P.lightCyan, a: leftA * tFix});

  // Equation stack showing \nabla_\theta passing smoothly inside \mathbb{E}
  g.tex(
    `\\textcolor{${P.green}}{\\nabla_{\\theta}}\\,\\mathbb{E}_{\\textcolor{${P.cyan}}{W \\sim \\mathcal{N}}}\\!\\left[f(\\textcolor{${P.gold}}{\\theta}, W)\\right]`,
    508,
    608,
    36,
    'formula',
    {a: leftA, write: on(b, 'contrast', 42)},
  );

  if (tMove > 0.01) {
    // Sweeping green arrow showing gradient gliding cleanly inside
    g.bezier([272, 636], [322, 676], [438, 676], [480, 706], P.green, {
      st: 3.0,
      a: leftA * tMove * 0.9,
      t: tMove,
      arrow: true,
      glow: 10,
    });
    g.tex(
      `= \\; \\mathbb{E}_{\\textcolor{${P.cyan}}{W \\sim \\mathcal{N}}}\\!\\left[\\textcolor{${P.green}}{\\nabla_{\\theta}}\\,f(\\textcolor{${P.gold}}{\\theta}, W)\\right]`,
      508,
      750,
      36,
      'formula',
      {a: leftA * tMove, write: on(b, 'moveIn', 42)},
    );
  }

  // -------------------------------------------------------------------------
  // RIGHT SIDE: RL Shifting Trajectory Distribution \tau ~ P_\theta
  // -------------------------------------------------------------------------
  const rightA = intro;
  drawCornerFrame(g, 1012, 132, 800, 700, P.gold, rightA * mix(0.65, 1.0, tP), {
    arm: 28,
    st: 2.4,
    glow: 8 * tP,
    main: true,
  });
  safeText(g, 'Shifting Distribution', 1412, 172, 26, 'anchor', {color: P.gold, a: rightA});

  const axR = createAxes2D({x0: 1076, y0: 470, x1: 1748, y1: 238, xRange: [-3.5, 3.5], yRange: [0, 1.0]});
  drawAxes2D(g, axR, {a: rightA * 0.85, gridAlpha: 0.1, main: false});

  // Neutral gray static payoff curve f(\tau) (ZERO \theta dependence)
  drawCurve2D(g, axR, x => 0.25 + 0.34 * Math.sin(0.95 * x + 0.4) + 0.14 * Math.cos(1.7 * x), {
    color: P.gloss,
    st: 2.6,
    a: rightA * mix(0.3, 0.88, tF),
    dashed: true,
    main: false,
  });
  g.tex(`\\textcolor{${P.gloss}}{f(\\tau)}`, 1158, 278, 28, 'formula', {a: rightA * tF});

  // Shifting golden trajectory distribution P_\theta(\tau) moving live with \theta!
  const muR = thetaShift;
  drawDensityArea(g, axR, x => 0.86 * Math.exp(-0.5 * ((x - muR) / 0.82) ** 2), {
    color: P.gold,
    fill2: P.orange,
    a: rightA * mix(0.45, 1.0, tP),
    fillAlpha: 0.3,
    st: 3.6,
    glow: 12 * tP,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{P_{\\theta}(\\tau)}`, axR.px(muR), axR.py(0.86) - 28, 28, 'formula', {
    a: rightA * tP,
  });

  // Compact \theta dial slider under right plot showing \theta changing P_\theta
  const dialX0 = 1212;
  const dialX1 = 1612;
  const dialY = 510;
  g.line([dialX0, dialY, dialX1, dialY], P.axis, 2.4, rightA * tP * 0.85);
  const knobX = mix(dialX0, dialX1, (thetaShift + 0.9) / 1.85);
  drawGlowDot(g, knobX, dialY, 8.5, P.gold, {a: rightA * tP, glow: 12});
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, dialX0 - 30, dialY, 26, 'formula', {a: rightA * tP});

  // Hero RL Objective Equation: \theta locked in gold subscript P_\theta, f(\tau) calm gray
  g.tex(
    `\\eta(\\theta) = \\mathbb{E}_{\\tau \\sim \\textcolor{${P.gold}}{P_{\\theta}}}\\!\\left[\\textcolor{${P.gloss}}{f(\\tau)}\\right]`,
    1412,
    622,
    44,
    'formula',
    {a: rightA * tEta, write: on(b, 'etaExp', 42)},
  );

  // Gold highlight underline strictly beneath P_\theta subscript + calm gray underline under f(\tau)
  if (tEta > 0.25) {
    const hlA = rightA * ease((tEta - 0.25) / 0.75);
    g.line([1370, 668, 1484, 668], P.gold, 3.4, hlA, false, false, false, 10);
    safeText(g, 'Depends on theta', 1427, 698, 21, 'gloss', {color: P.gold, a: hlA});
    g.line([1518, 668, 1606, 668], P.axis, 2.4, hlA * 0.8);
    safeText(g, 'No theta', 1562, 742, 21, 'gloss', {color: P.gloss, a: hlA * 0.9});
  }
}

// ===========================================================================
// s40 · Naive Push-In Collapses to 0 & VAE Reparameterization Blocked by Wall (2717f)
// ===========================================================================
function paintS40(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tNaive = on(b, 'naiveIn', 42);
  const tZero = on(b, 'collapse0', 42);
  const tLook = on(b, 'lookIn', 42);
  const tZeroDep = on(b, 'zeroDep', 40);
  const tAllP = on(b, 'allInP', 44);
  const tVae = on(b, 'vaeRecall', 46);
  const tFail = on(b, 'reparamFail', 44);
  const tWall = on(b, 'blackWall', 44);

  // -------------------------------------------------------------------------
  // UPPER STAGE (y = 88..430): Naive Push-In Collapses to 0
  // -------------------------------------------------------------------------
  drawCornerFrame(g, 112, 88, 1696, 342, P.coral, intro * mix(0.45, 0.85, tZero), {
    arm: 30,
    st: 2.2,
    glow: 6 * tZero,
    main: true,
  });

  // Left: True gradient \nabla_\theta E_{\tau ~ P_\theta}[f(\tau)]
  g.tex(
    `\\nabla_{\\theta}\\,\\mathbb{E}_{\\tau \\sim \\textcolor{${P.gold}}{P_{\\theta}}}\\!\\left[\\textcolor{${P.gloss}}{f(\\tau)}\\right]`,
    455,
    180,
    44,
    'formula',
    {a: intro},
  );

  // Gold spotlight underline + pointer cleanly beneath P_\theta at `allInP` (zero glyph overlap)
  if (tAllP > 0.01) {
    g.line([406, 224, 488, 224], P.gold, 3.6, intro * tAllP, false, false, false, 12);
    g.line([447, 258, 447, 232], P.gold, 2.8, intro * tAllP, true, false, false, 8);
    safeText(g, 'All theta lives here', 447, 282, 22, 'anchor', {color: P.gold, a: intro * tAllP});
  }

  // Center \neq sign & naive attempt arrow
  if (tNaive > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\neq}`, 825, 180, 52, 'formula', {a: intro * tZero});
    g.bezier([302, 134], [520, 82], [935, 82], [1165, 134], P.coral, {
      st: 3.0,
      a: intro * tNaive * 0.85,
      t: tNaive,
      arrow: true,
      dashed: true,
      glow: 8,
    });
    // Right: Naive pushed-in expression = 0
    g.tex(
      `\\mathbb{E}_{\\tau \\sim P_{\\theta}}\\!\\left[\\textcolor{${P.coral}}{\\nabla_{\\theta}\\,f(\\tau)}\\right]`,
      1155,
      180,
      44,
      'formula',
      {a: intro * tNaive, write: on(b, 'naiveIn', 42)},
    );
  }

  if (tZero > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{= 0}`, 1525, 180, 56, 'formula', {a: intro * tZero, glow: 12});
    drawCross(g, 1660, 180, 28, P.coral, {st: 3.8, a: intro * tZero, glow: 12});
  }

  // Breakdown of f(\tau) inside upper box at `lookIn` / `zeroDep`
  if (tLook > 0.01) {
    g.tex(`\\textcolor{${P.gloss}}{f(\\tau)} = \\sum_{t=0}^{T-1} \\gamma^t R(s_t, a_t) \\quad\\Longrightarrow\\quad \\textcolor{${P.coral}}{\\frac{\\partial f(\\tau)}{\\partial \\theta} = 0}`, 1130, 316, 32, 'formula', {
      a: intro * tLook,
      write: on(b, 'lookIn', 42),
    });
    if (tZeroDep > 0.01) {
      safeText(g, 'Zero explicit theta dependence', 1130, 396, 22, 'gloss', {
        color: P.coral,
        a: intro * tZeroDep,
      });
    }
  }

  // -------------------------------------------------------------------------
  // LOWER STAGE (y = 468..838): VAE Reparameterization Blocked by Black-Box Wall
  // -------------------------------------------------------------------------
  const lowA = intro * mix(0.2, 1.0, tVae);
  drawCornerFrame(g, 112, 468, 1696, 370, P.purple, lowA * 0.78, {arm: 30, st: 2.2, main: true});
  safeText(g, 'VAE Reparameterization Attempt', 345, 508, 24, 'anchor', {color: P.purple, a: lowA});

  // Left: Noise node \epsilon ~ N(0, I) -> deterministic map g(\theta, \epsilon)
  const epsX = 215;
  const mapX = 560;
  const rowY = 655;
  drawRing(g, epsX, rowY, 44, P.cyan, {st: 2.8, a: lowA, glow: 8, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\epsilon}`, epsX, rowY, 36, 'formula', {a: lowA});
  g.tex(`\\mathcal{N}(0, I)`, epsX, rowY + 68, 24, 'formula', {color: P.gloss, a: lowA});

  // Forward arrow \epsilon -> g(\theta, \epsilon)
  g.line([epsX + 52, rowY, mapX - 118, rowY], P.cyan, 3.2, lowA, true, false, false, 8);

  // Map box g(\theta, \epsilon)
  g.rect([mapX - 108, rowY - 46, 216, 92], P.purple, 2.6, lowA, true, false, 8);
  g.tex(`\\textcolor{${P.purple}}{g(\\theta, \\epsilon)}`, mapX, rowY, 34, 'formula', {
    a: lowA,
    write: on(b, 'vaeRecall', 42),
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, mapX, rowY - 82, 30, 'formula', {a: lowA});
  g.line([mapX, rowY - 62, mapX, rowY - 48], P.gold, 2.6, lowA, true);

  // Chain-rule backprop ray traveling rightward from g(\theta, \epsilon) toward Black-Box Wall
  const wallX = 1045;
  const rayProgress = mix(0.25, 1.0, ease(tVae * 0.4 + tFail * 0.6));
  const rayEnd = mix(mapX + 120, wallX - 14, rayProgress);
  g.line([mapX + 118, rowY, rayEnd, rowY], P.cyan, 4.0, lowA, true, true, false, 10);
  g.tex(`\\nabla_{\\tau} f(\\tau)`, 792, rowY - 40, 28, 'formula', {
    color: P.lightCyan,
    a: lowA,
  });

  // Architectural Black-Box Wall (x = 1045..1760, y = 515..795)
  const wallA = lowA * mix(0.55, 1.0, tFail);
  g.gradRect([wallX, 520, 28, 275], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 2.6,
    a: wallA,
    glow: 14 * tFail,
    main: true,
  });
  g.rect([wallX + 28, 520, 685, 275], P.axis, 2.4, wallA * 0.85, true, true);
  // Diagonal dark hatch inside unknown wall
  for (let i = 0; i < 10; i++) {
    const hx = wallX + 60 + i * 64;
    g.line([hx, 535, Math.min(1745, hx + 85), 780], P.axis, 1.2, wallA * 0.22);
  }

  safeText(g, 'Unknown Environment Wall', wallX + 370, 566, 26, 'anchor', {color: P.coral, a: wallA});
  g.tex(
    `\\text{Unknown } \\textcolor{${P.coral}}{P_{sa}} \\text{ and } \\textcolor{${P.coral}}{R(s, a)}`,
    wallX + 370,
    655,
    34,
    'formula',
    {a: wallA},
  );
  safeText(g, 'Non-differentiable Black-Box', wallX + 370, 742, 23, 'gloss', {
    color: P.gloss,
    a: wallA * tWall,
  });

  // Refraction / Shatter rays at the impact point (wallX, rowY) when `reparamFail` triggers
  if (tFail > 0.01) {
    const fA = lowA * tFail;
    const rays: readonly Point[] = [
      [wallX - 115, rowY - 92],
      [wallX - 135, rowY - 38],
      [wallX - 130, rowY + 46],
      [wallX - 108, rowY + 96],
    ];
    for (const [rx, ry] of rays) {
      g.line([wallX - 4, rowY, mix(wallX - 4, rx, tFail), mix(rowY, ry, tFail)], P.coral, 3.0, fA * 0.92, true, false, false, 10);
    }
    drawCross(g, wallX + 14, rowY, 30, P.yellow, {st: 4.0, a: fA, glow: 14});
  }

  // Forward cliffhanger note (41 chars <= 48, no question mark!)
  if (tWall > 0.01) {
    safeText(g, 'Need a gradient without differentiating f', 1398, 822, 23, 'anchor', {
      color: P.gold,
      a: lowA * tWall,
    });
  }
}

// ===========================================================================
// Export Act 4 Painter Registry
// ===========================================================================
const scenes: Record<string, Draw> = {
  s31: paintS31,
  s32: paintS32,
  s33: paintS33,
  s34: paintS34,
  s35: paintS35,
  s36: paintS36,
  s37: paintS37,
  s38: paintS38,
  s39: paintS39,
  s40: paintS40,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
