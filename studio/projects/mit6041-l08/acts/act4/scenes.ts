import {
  Clock,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  ease,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Geometric Helpers (True 3B1B v4 — ZERO g.rect(), 100% pure geometry)
// ---------------------------------------------------------------------------

/** Smooth elliptical arc polyline points. */
function ellipsePts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0 = 0,
  a1 = Math.PI * 2,
  segs = 56,
): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

/** Exact CDF of Tsitsiklis's coin-and-wheel mixed random variable. */
function mixedCdf(x: number): number {
  if (x < 0) return 0;
  if (x < 0.5) return 0.5 * x;
  if (x < 1) return 0.5 + 0.5 * x;
  return 1;
}

/** Smooth Gaussian PDF scaled by weight (used for Dirac delta narrowing limit). */
function gaussianSpire(x: number, mu: number, sigma: number, weight: number): number {
  const z = (x - mu) / sigma;
  return (weight / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
}

/** Filled glowing integral polygon beneath fn(x) over [xFrom, xTo] on Axes2D. */
function drawShadedArea(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.8,
    glow = 8,
    fill2,
    yBaseVal,
  }: {
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    fill2?: string;
    yBaseVal?: number;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(yBaseVal ?? ax.yRange[0]);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(yBase, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, a * 0.96, true, false, glow);
    }
  }
}

/** Shaded quadrilateral slab on Axes2D built purely from g.poly (0 g.rect()). */
function drawShadedSlab(
  g: Stage,
  ax: Axes2D,
  x0: number,
  x1: number,
  yTop: number,
  color: string,
  {
    fillAlpha = 0.30,
    a = 1,
    lineColor = color,
    st = 2.8,
    glow = 8,
    fill2,
  }: {
    fillAlpha?: number;
    a?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    fill2?: string;
  } = {},
): void {
  if (a <= 0.008 || x1 <= x0 || yTop <= 0) return;
  const sx0 = ax.px(x0);
  const sx1 = ax.px(x1);
  const yBase = ax.py(ax.yRange[0]);
  const sy = Math.max(ax.y1 - 6, ax.py(yTop));
  const quad: Point[] = [
    [sx0, yBase],
    [sx0, sy],
    [sx1, sy],
    [sx1, yBase],
  ];
  g.poly(quad, {fill: color, fill2, fillAlpha, line: lineColor, st, a, glow, main: true});
}

/** Crisp 3B1B vertical curly brace spanning from yTop to yBot at baseline x. */
function drawVerticalBrace(
  g: Stage,
  x: number,
  yTop: number,
  yBot: number,
  {
    side = 'right' as 'left' | 'right',
    depth = 18,
    color = P.gold as string,
    st = 2.4,
    a = 1,
    glow = 6,
  } = {},
): void {
  const top = Math.min(yTop, yBot);
  const bot = Math.max(yTop, yBot);
  const span = bot - top;
  if (a <= 0.01 || span < 14) return;
  const s = side === 'right' ? 1 : -1;
  const ym = (top + bot) * 0.5;
  const r = Math.min(depth, span * 0.16);
  const xMid = x + s * depth * 0.55;
  const xTip = x + s * depth;

  // Upper half: top curl -> flat -> center cusp
  g.bezier([x, top], [xMid, top], [xMid, top + r * 0.4], [xMid, top + r], color, {st, a, glow});
  if (ym - r > top + r + 1) {
    g.line([xMid, top + r, xMid, ym - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, ym - r], [xMid, ym - r * 0.35], [xMid + s * depth * 0.15, ym], [xTip, ym], color, {st, a, glow});

  // Lower half: center cusp -> flat -> bottom curl
  g.bezier([xTip, ym], [xMid + s * depth * 0.15, ym], [xMid, ym + r * 0.35], [xMid, ym + r], color, {st, a, glow});
  if (bot - r > ym + r + 1) {
    g.line([xMid, ym + r, xMid, bot - r], color, st, a, false, false, false, glow);
  }
  g.bezier([xMid, bot - r], [xMid, bot - r * 0.4], [xMid, bot], [x, bot], color, {st, a, glow});
}

/** Glowing golden triangular fulcrum pivot for center-of-gravity visual proofs. */
function drawFulcrumTriangle(
  g: Stage,
  tipX: number,
  tipY: number,
  baseW: number,
  h: number,
  color: string,
  {a = 1, glow = 10}: {a?: number; glow?: number} = {},
): void {
  if (a <= 0.008) return;
  const half = baseW * 0.5;
  const pts: Point[] = [
    [tipX, tipY],
    [tipX + half, tipY + h],
    [tipX - half, tipY + h],
  ];
  g.poly(pts, {fill: color, fillAlpha: 0.28, line: color, st: 2.8, a, glow, main: true});
  g.line([tipX - half - 14, tipY + h, tipX + half + 14, tipY + h], P.gloss, 2.0, a * 0.72);
  drawGlowDot(g, tipX, tipY, 5.5, color, {a, glow: glow + 2});
}

/** Metallic 2.5D spinning fair coin (pure ellipses + specular rim, zero boxes). */
function drawLuminousCoin(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    flipPhase = 0,
    color = P.gold as string,
    label = 'H / T',
    a = 1,
    glow = 10,
  } = {},
): void {
  if (a <= 0.01) return;
  const squeeze = Math.max(0.18, Math.abs(Math.cos(flipPhase)));
  const rx = r * squeeze;
  const ry = r;
  const rim = ellipsePts(cx, cy, rx, ry, 0, Math.PI * 2, 48);
  const inner = ellipsePts(cx, cy, rx * 0.80, ry * 0.80, 0, Math.PI * 2, 44);
  // 3D metallic edge thickness when tilted
  const thick = (1 - squeeze) * 10 + 3;
  const sideRim = ellipsePts(cx + thick, cy, rx, ry, -Math.PI * 0.5, Math.PI * 0.5, 24);
  g.path(sideRim, color, 2.4, a * 0.58, false, false, glow * 0.5);

  g.poly(rim, {fill: color, fillAlpha: 0.16, a, st: 0, main: true});
  g.path(rim, color, 3.2, a * 0.96, true, false, glow);
  g.path(inner, P.white, 1.5, a * 0.55, false, true, 3);

  const labelA = a * clamp((squeeze - 0.28) / 0.42);
  if (labelA > 0.02 && label) {
    safeText(g, label, cx, cy, Math.max(20, Math.round(r * 0.42)), 'anchor', {
      color: P.white,
      a: labelA,
      weight: 700,
    });
  }
}

/** Tsitsiklis's balanced dark-room Uniform[0,1] Wheel of Fortune with live pointer needle. */
function drawWheelOfFortune(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    angleRad = 0,
    a = 1,
    glow = 10,
  } = {},
): void {
  if (a <= 0.01) return;
  // Soft ambient dark-room outer aura
  const aura = ellipsePts(cx, cy, r * 1.15, r * 1.15, 0, Math.PI * 2, 56);
  g.poly(aura, {fill: P.cyan, fillAlpha: 0.06, a, st: 0, main: false});
  g.path(aura, P.blue, 1.5, a * 0.42, false, true, 4);

  // Wheel body & glowing rim
  const rim = ellipsePts(cx, cy, r, r, 0, Math.PI * 2, 64);
  g.poly(rim, {fill: P.cyan, fill2: P.blue, fillAlpha: 0.13, a, st: 0, main: true});
  g.path(rim, P.cyan, 3.2, a * 0.96, true, false, glow);

  // Subtle concentric calibration track
  g.path(ellipsePts(cx, cy, r * 0.78, r * 0.78, 0, Math.PI * 2, 48), P.axis, 1.2, a * 0.45);

  // 10 Uniform [0, 1) sector ticks clockwise from top (-pi/2)
  for (let k = 0; k < 10; k++) {
    const th = -Math.PI * 0.5 + (k / 10) * Math.PI * 2;
    const isMajor = k === 0 || k === 5;
    const r0 = r * (isMajor ? 0.72 : 0.82);
    const x0 = cx + Math.cos(th) * r0;
    const y0 = cy + Math.sin(th) * r0;
    const x1 = cx + Math.cos(th) * r;
    const y1 = cy + Math.sin(th) * r;
    g.line(
      [x0, y0, x1, y1],
      isMajor ? P.gold : P.lightCyan,
      isMajor ? 2.6 : 1.6,
      a * (isMajor ? 0.94 : 0.65),
      false,
      false,
      false,
      isMajor ? 6 : 0,
    );
  }

  // Cardinal numeric anchors (0 at top, 0.5 at bottom)
  safeText(g, '0', cx, cy - r - 20, 20, 'number', {color: P.gold, a: a * 0.92, weight: 700});
  safeText(g, '0.5', cx, cy + r + 22, 20, 'number', {color: P.gold, a: a * 0.92, weight: 700});
  safeText(g, '0.25', cx + r + 32, cy, 20, 'number', {color: P.gloss, a: a * 0.8});
  safeText(g, '0.75', cx - r - 32, cy, 20, 'number', {color: P.gloss, a: a * 0.8});

  // Spinning pointer needle (0 at top = -pi/2, clockwise)
  const ptrTh = -Math.PI * 0.5 + angleRad;
  const tipX = cx + Math.cos(ptrTh) * (r * 0.88);
  const tipY = cy + Math.sin(ptrTh) * (r * 0.88);
  const tailX = cx - Math.cos(ptrTh) * (r * 0.22);
  const tailY = cy - Math.sin(ptrTh) * (r * 0.22);
  g.line([tailX, tailY, tipX, tipY], P.green, 3.8, a, true, true, false, 12);
  drawGlowDot(g, tipX, tipY, 6.2, P.green, {a, glow: 14});
  drawGlowDot(g, cx, cy, 7.5, P.white, {a, glow: 8, core: P.cyan, coreRatio: 0.45});
}

/** Tactile 2.5D physical tabletop bevel directly beneath an Axes2D baseline. */
function drawTabletopBevel(g: Stage, ax: Axes2D, a: number): void {
  if (a <= 0.01) return;
  const pad = 26;
  const poly: Point[] = [
    [ax.x0 - pad, ax.y0 + 1],
    [ax.x1 + pad, ax.y0 + 1],
    [ax.x1 + pad + 18, ax.y0 + 15],
    [ax.x0 - pad - 18, ax.y0 + 15],
  ];
  g.poly(poly, {fill: P.gloss, fill2: P.axis, fillAlpha: 0.22, line: P.gloss, st: 1.4, a: a * 0.85, main: false});
}

/** Animated glowing vertical impulse arrow representing a point mass on a tabletop. */
function drawImpulseSpike(
  g: Stage,
  ax: Axes2D,
  xVal: number,
  heightVal: number,
  color: string,
  {a = 1, grow = 1, glow = 14, st = 4.6}: {a?: number; grow?: number; glow?: number; st?: number} = {},
): void {
  const u = ease(grow);
  if (a <= 0.01 || u <= 0.01) return;
  const sx = ax.px(xVal);
  const y0 = ax.py(ax.yRange[0]);
  const y1 = mix(y0, ax.py(heightVal), u);
  // Subtle halo beam behind spike
  g.line([sx, y0, sx, y1], color, st + 6, a * 0.16, false, false, false, glow + 6);
  g.line([sx, y0, sx, y1], color, st, a, true, true, false, glow);
  drawGlowDot(g, sx, y1, 7.5 * u, color, {a, glow: glow + 2});
}

/** Draws the complete or partial mixed CDF curve up to xLim (smoothly handling the jump at x = 0.5). */
function drawMixedCdfCurve(
  g: Stage,
  ax: Axes2D,
  {
    xLim = 1.25,
    jumpProg = 1,
    a = 1,
    rampColor = P.cyan as string,
    jumpColor = P.gold as string,
    plateauColor = P.green as string,
    st = 3.8,
    glow = 10,
  } = {},
): void {
  if (a <= 0.01) return;
  const xMin = ax.xRange[0];
  const xMax = Math.min(ax.xRange[1], xLim);

  // Segment 1: x in [xMin, 0] flat at 0
  if (xMax > xMin) {
    const xEnd1 = Math.min(0, xMax);
    if (xEnd1 > xMin) {
      g.line([ax.px(xMin), ax.py(0), ax.px(xEnd1), ax.py(0)], rampColor, st, a, false, true, false, glow * 0.7);
    }
  }

  // Segment 2: x in [0, 0.5) linear ramp slope 1/2
  if (xMax > 0) {
    const xEnd2 = Math.min(0.5, xMax);
    g.line(
      [ax.px(0), ax.py(0), ax.px(xEnd2), ax.py(0.5 * xEnd2)],
      rampColor,
      st,
      a,
      false,
      true,
      false,
      glow,
    );
  }

  // Jump discontinuity at x = 0.5: hollow ring (0.5, 0.25) -> filled right-continuous dot (0.5, 0.75)
  const reachedHalf = xLim >= 0.495;
  if (reachedHalf) {
    const sx = ax.px(0.5);
    const yLo = ax.py(0.25);
    const yHi = ax.py(0.75);
    const jp = ease(jumpProg);

    if (jp > 0.02) {
      const yCur = mix(yLo, yHi, jp);
      g.line([sx, yLo - 8, sx, yCur], jumpColor, 2.8, a * 0.92, jp > 0.75, false, true, glow);
    }

    // Hollow lower circle at (0.5, 0.25)
    g.dot(sx, yLo, 7.2, P.bg, a, false, 0);
    drawRing(g, sx, yLo, 8.0, rampColor, {st: 2.8, a, glow: 8, main: true});

    // Filled upper right-continuous dot at (0.5, 0.75)
    if (jp > 0.55) {
      const dotA = a * ease((jp - 0.55) / 0.45);
      drawGlowDot(g, sx, yHi, 8.2, jumpColor, {a: dotA, glow: 14, main: true});
    }
  }

  // Segment 3: x in [0.5, 1] linear ramp slope 1/2 starting from (0.5, 0.75)
  if (xMax > 0.502 && jumpProg >= 0.95) {
    const xEnd3 = Math.min(1.0, xMax);
    g.line(
      [ax.px(0.5), ax.py(0.75), ax.px(xEnd3), ax.py(0.5 + 0.5 * xEnd3)],
      rampColor,
      st,
      a,
      false,
      true,
      false,
      glow,
    );
  }

  // Segment 4: x >= 1 flat at 1
  if (xMax > 1.0 && jumpProg >= 0.95) {
    g.line(
      [ax.px(1.0), ax.py(1.0), ax.px(xMax), ax.py(1.0)],
      plateauColor,
      st,
      a,
      false,
      true,
      false,
      glow,
    );
    drawGlowDot(g, ax.px(1.0), ax.py(1.0), 5.5, plateauColor, {a, glow: 10});
  }
}

// ---------------------------------------------------------------------------
// Act 4 Scenes (s25_beyond_discrete_continuous .. s32_mixed_expectation_bridge)
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // =========================================================================
  // s25: Beyond Discrete & Continuous — Hybrid Frontier (3529f = 58.8s)
  // =========================================================================
  s25_beyond_discrete_continuous: (g, b) => {
    const intro = b.intro(0.55);
    const tPmfEq = onAt(b, 524, 52);
    const tPdfEq = onAt(b, 592, 52);
    const tMerge = ease(onAt(b, 1720, 110));
    const tHybridReveal = onAt(b, 1747, 56);
    const tRealmsDim = onAt(b, 1890, 56);
    const tQueue = onAt(b, 1950, 56);
    const tQueueAtom = onAt(b, 2348, 56);
    const tQueueTail = onAt(b, 2560, 88);
    const tSensor = onAt(b, 2873, 52);
    const tSensorClip = onAt(b, 2934, 52);
    const tUnify = onAt(b, 3167, 72);
    const tUnifyTag = onAt(b, 3375, 52);

    // Phase 1-2: Two Luminous Realms (Discrete Left + Continuous Right) overlapping into Hybrid Zone
    const realmsA = intro * (1 - tRealmsDim);
    const realmLabelA = intro * offAt(b, 1890, 48);

    const cxL = mix(460, 725, tMerge);
    const cxR = mix(1460, 1195, tMerge);
    const cyR = 405;
    const rad = 248;

    if (realmsA > 0.01) {
      // Discrete Realm (left)
      const discPts = ellipsePts(cxL, cyR, rad, rad, 0, Math.PI * 2, 64);
      g.poly(discPts, {fill: P.cyan, fillAlpha: 0.09, a: realmsA, st: 0, main: false});
      g.path(discPts, P.cyan, 2.8, realmsA * 0.92, true, false, 10);

      // Mini discrete PMF stems living inside the left realm
      const stemBaseY = cyR + 82;
      const stems: [number, number][] = [
        [-115, 62],
        [-58, 128],
        [0, 165],
        [58, 98],
        [115, 50],
      ];
      const stemShift = mix(0, -68, tMerge);
      g.line([cxL + stemShift - 140, stemBaseY, cxL + stemShift + 140, stemBaseY], P.gloss, 1.8, realmsA * 0.72);
      for (const [dx, h] of stems) {
        const sx = cxL + stemShift + dx * 0.82;
        g.line([sx, stemBaseY, sx, stemBaseY - h * 0.85], P.cyan, 3.6, realmsA * 0.9, false, true, false, 8);
        drawGlowDot(g, sx, stemBaseY - h * 0.85, 6.2, P.gold, {a: realmsA, glow: 10});
      }

      // Continuous Realm (right)
      const contPts = ellipsePts(cxR, cyR, rad, rad, 0, Math.PI * 2, 64);
      g.poly(contPts, {fill: P.green, fillAlpha: 0.09, a: realmsA, st: 0, main: false});
      g.path(contPts, P.green, 2.8, realmsA * 0.92, true, false, 10);

      // Mini continuous density wave living inside the right realm
      const waveShift = mix(0, 68, tMerge);
      const waveBaseY = cyR + 82;
      g.line([cxR + waveShift - 140, waveBaseY, cxR + waveShift + 140, waveBaseY], P.gloss, 1.8, realmsA * 0.72);
      const wavePts: Point[] = [];
      const wavePoly: Point[] = [[cxR + waveShift - 130, waveBaseY]];
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const z = mix(-2.6, 2.6, u);
        const px = cxR + waveShift + mix(-130, 130, u);
        const py = waveBaseY - 142 * Math.exp(-0.55 * z * z);
        wavePts.push([px, py]);
        wavePoly.push([px, py]);
      }
      wavePoly.push([cxR + waveShift + 130, waveBaseY]);
      g.poly(wavePoly, {fill: P.green, fill2: P.cyan, fillAlpha: 0.25, a: realmsA, st: 0, main: false});
      g.path(wavePts, P.green, 3.2, realmsA * 0.95, true, false, 10);
    }

    // Realm titles & early PMF/PDF labels (fade cleanly before Phase 3 plots enter)
    if (realmLabelA > 0.01) {
      safeText(g, 'Discrete', cxL, 118, 30, 'anchor', {color: P.cyan, a: realmLabelA, weight: 700});
      safeText(g, 'Continuous', cxR, 118, 30, 'anchor', {color: P.green, a: realmLabelA, weight: 700});

      if (tPmfEq > 0.01) {
        g.tex(`\\textcolor{${P.cyan}}{p_X(x)}`, cxL, 700, 32, 'formula', {
          a: realmLabelA * tPmfEq,
          write: tPmfEq,
          glow: 6,
        });
      }
      if (tPdfEq > 0.01) {
        g.tex(`\\textcolor{${P.green}}{f_X(x)}`, cxR, 700, 32, 'formula', {
          a: realmLabelA * tPdfEq,
          write: tPdfEq,
          glow: 6,
        });
      }
    }

    // Radiant Central Hybrid Overlap Zone + Curved Energy Arcs
    if (tHybridReveal > 0.01) {
      const zoneA = tHybridReveal * (1 - tRealmsDim);
      // Glowing lens overlap silhouette centered at (960, 405)
      const lensPts: Point[] = [];
      const lensW = 92;
      const lensH = 212;
      for (let i = 0; i <= 40; i++) {
        const th = mix(-Math.PI * 0.5, Math.PI * 0.5, i / 40);
        lensPts.push([960 + Math.cos(th) * lensW, cyR + Math.sin(th) * lensH]);
      }
      for (let i = 0; i <= 40; i++) {
        const th = mix(Math.PI * 0.5, Math.PI * 1.5, i / 40);
        lensPts.push([960 + Math.cos(th) * lensW, cyR + Math.sin(th) * lensH]);
      }
      g.poly(lensPts, {fill: P.gold, fillAlpha: 0.18, line: P.gold, st: 2.6, a: zoneA, glow: 14, main: true});

      // Curved energy arcs feeding from both worlds into the central Hybrid Zone
      drawCalloutArc(g, [615, 255], [910, 290], {
        bend: -0.22,
        color: P.cyan,
        st: 2.6,
        a: zoneA * 0.9,
        t: tHybridReveal,
        glow: 8,
      });
      drawCalloutArc(g, [1305, 255], [1010, 290], {
        bend: 0.22,
        color: P.green,
        st: 2.6,
        a: zoneA * 0.9,
        t: tHybridReveal,
        glow: 8,
      });

      safeText(g, 'Hybrid Zone', 960, 94, 34, 'anchor', {
        color: P.gold,
        a: tHybridReveal,
        weight: 700,
      });
    }

    // Phase 3A (Left Wing): Queue Waiting Time — Discrete Atom at 0 + Continuous Positive Tail
    if (tQueue > 0.01) {
      const axQ = createAxes2D({
        x0: 150,
        x1: 865,
        y0: 575,
        y1: 255,
        xRange: [-0.3, 4.5],
        yRange: [0, 1.05],
      });
      safeText(g, 'Queue Waiting Time', 508, 195, 26, 'anchor', {
        color: P.gold,
        a: tQueue,
        weight: 700,
      });
      drawAxes2D(g, axQ, {
        a: tQueue * 0.9,
        xTicks: [0, 1, 2, 3, 4],
        yTicks: [],
        gridAlpha: 0.08,
      });

      // Continuous exponential tail for w > 0
      if (tQueueTail > 0.01) {
        const expTail = (w: number) => (w > 0 ? 0.65 * Math.exp(-0.72 * w) : 0);
        drawShadedArea(g, axQ, expTail, 0.02, mix(0.04, 4.4, tQueueTail), P.cyan, {
          fill2: P.blue,
          fillAlpha: 0.30,
          lineColor: P.cyan,
          st: 3.4,
          a: tQueueTail,
          glow: 10,
        });
        safeText(g, 'Busy Tail', axQ.px(2.4), axQ.py(0.56), 22, 'anchor', {
          color: P.cyan,
          a: tQueueTail,
          weight: 700,
        });
      }

      // Sharp discrete atom at w = 0 ("server idle: W = 0")
      if (tQueueAtom > 0.01) {
        drawImpulseSpike(g, axQ, 0, 0.88, P.gold, {a: tQueueAtom, grow: tQueueAtom, glow: 14});
        safeText(g, 'Idle Atom', axQ.px(0.95), axQ.py(0.92), 22, 'anchor', {
          color: P.gold,
          a: tQueueAtom,
          weight: 700,
        });
        drawCalloutArc(g, [axQ.px(0.55), axQ.py(0.90)], [axQ.px(0.06), axQ.py(0.84)], {
          bend: -0.18,
          color: P.gold,
          st: 2.2,
          a: tQueueAtom * 0.9,
          t: tQueueAtom,
          glow: 6,
        });
      }
    }

    // Phase 3B (Right Wing): Clipped Voltage Sensor — Smooth Body + Ceiling Point Mass
    if (tSensor > 0.01) {
      const axS = createAxes2D({
        x0: 1055,
        x1: 1770,
        y0: 575,
        y1: 255,
        xRange: [0, 5.4],
        yRange: [0, 1.05],
      });
      safeText(g, 'Clipped Voltage Sensor', 1412, 195, 26, 'anchor', {
        color: P.coral,
        a: tSensor,
        weight: 700,
      });
      drawAxes2D(g, axS, {
        a: tSensor * 0.9,
        xTicks: [0, 1, 2, 3, 4],
        yTicks: [],
        gridAlpha: 0.08,
      });

      const bell = (v: number) => 0.72 * Math.exp(-0.5 * Math.pow((v - 2.9) / 1.05, 2));
      // Smooth sensor voltage body up to ceiling v = 4
      drawShadedArea(g, axS, bell, 0.2, 4.0, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.28,
        lineColor: P.green,
        st: 3.4,
        a: tSensor,
        glow: 10,
      });
      // Faint ghost clipped tail beyond ceiling v = 4
      if (tSensorClip > 0.01) {
        drawCurve2D(g, axS, bell, {
          xMin: 4.0,
          xMax: 5.3,
          color: P.coral,
          st: 2.2,
          a: tSensorClip * 0.45,
          dashed: true,
          glow: 4,
        });
        // Curved fold-back arc piling clipped tail mass onto the ceiling atom at v = 4
        drawCalloutArc(g, [axS.px(4.75), axS.py(0.32)], [axS.px(4.08), axS.py(0.76)], {
          bend: 0.32,
          color: P.coral,
          st: 2.4,
          a: tSensorClip * 0.92,
          t: tSensorClip,
          glow: 8,
        });
        drawImpulseSpike(g, axS, 4.0, 0.86, P.coral, {a: tSensorClip, grow: tSensorClip, glow: 14});
        safeText(g, 'Ceiling Clip', axS.px(4.48), axS.py(0.95), 22, 'anchor', {
          color: P.coral,
          a: tSensorClip,
          weight: 700,
        });
      }
    }

    // Phase 4: Unifying CDF Equation Below Both Hybrid Examples
    if (tUnify > 0.01) {
      drawCalloutArc(g, [508, 635], [780, 728], {
        bend: 0.16,
        color: P.gold,
        st: 2.4,
        a: tUnify * 0.85,
        t: tUnify,
        glow: 8,
      });
      drawCalloutArc(g, [1412, 635], [1140, 728], {
        bend: -0.16,
        color: P.gold,
        st: 2.4,
        a: tUnify * 0.85,
        t: tUnify,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.gold}}{F_X(x)} = P(X \\le x)`, 960, 742, 40, 'formula', {
        a: clamp(tUnify * 1.4),
        write: tUnify,
        glow: 12,
      });
      if (tUnifyTag > 0.01) {
        safeText(g, 'Unified Without Exception', 960, 816, 23, 'anchor', {
          color: P.lightCyan,
          a: tUnifyTag,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s26: Tsitsiklis's Coin & Dark-Room Wheel Game (3401f = 56.7s)
  // =========================================================================
  s26_coin_and_dark_room: (g, b) => {
    const intro = b.intro(0.5);
    const tCoin = onAt(b, 930, 48);
    const tHeadsArc = onAt(b, 1086, 56);
    const tHeadsProb = onAt(b, 1166, 52);
    const tHeadsPay = onAt(b, 1325, 56);
    const tHeadsPin = onAt(b, 1425, 56);
    const tTailsArc = onAt(b, 1785, 56);
    const tTailsProb = onAt(b, 1868, 52);
    const tWheel = onAt(b, 2005, 64);
    const tWheelLabel = onAt(b, 2165, 48);
    const tUnifBar = onAt(b, 2438, 60);
    const tRecapH = onAt(b, 3010, 40) * offAt(b, 3145, 34);
    const tRecapT = onAt(b, 3172, 44);

    // Stage Header Equation (subtle, open black canvas)
    g.tex(`\\text{Two-Stage Payout } \\textcolor{${P.gold}}{X}`, 960, 96, 36, 'formula', {
      a: intro,
      glow: 8,
    });

    // Left Origin: Spinning Fair Coin
    const coinCx = 245;
    const coinCy = 445;
    // Spin dynamically during coin toss (f=958..1078), then settle face-forward (zero idle shimmer)
    const tossSpin = ease(onAt(b, 958, 120)) * Math.PI * 2;
    drawLuminousCoin(g, coinCx, coinCy, 74, {
      flipPhase: tossSpin,
      color: P.gold,
      label: 'H / T',
      a: clamp(intro * 0.4 + tCoin * 0.6),
      glow: 12,
    });
    safeText(g, 'Fair Coin', coinCx, coinCy + 114, 24, 'anchor', {
      color: P.gold,
      a: clamp(intro * 0.35 + tCoin * 0.65),
      weight: 700,
    });

    // Upper Branch: Heads (1/2) -> Exact Deterministic $0.50 Coin + Point at x = 0.5
    if (tHeadsArc > 0.01) {
      g.bezier([328, 420], [500, 380], [640, 248], [868, 248], P.gold, {
        st: mix(3.4, 5.0, tRecapH),
        a: tHeadsArc,
        t: tHeadsArc,
        arrow: true,
        main: true,
        glow: mix(8, 16, tRecapH),
      });
      safeText(g, 'Heads', 530, 232, 25, 'anchor', {color: P.gold, a: tHeadsArc, weight: 700});
    }
    if (tHeadsProb > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{1}{2}}`, 608, 366, 34, 'formula', {
        a: clamp(tHeadsProb * 1.4),
        write: tHeadsProb,
        glow: 8,
      });
    }

    if (tHeadsPay > 0.01) {
      // Gleaming golden $0.50 coin
      drawLuminousCoin(g, 990, 248, 66, {
        flipPhase: 0,
        color: P.gold,
        label: '$0.50',
        a: tHeadsPay,
        glow: mix(12, 18, tRecapH),
      });
    }

    if (tHeadsPin > 0.01) {
      // Curved connector to deterministic number-line pin
      drawCalloutArc(g, [1068, 248], [1225, 248], {
        bend: -0.14,
        color: P.gold,
        st: 2.6,
        a: tHeadsPin * 0.9,
        t: tHeadsPin,
        glow: 8,
      });

      // Deterministic [0, 1] mini-axis highlighting exact atom at 0.5
      const axH = createAxes2D({
        x0: 1265,
        x1: 1775,
        y0: 292,
        y1: 185,
        xRange: [0, 1],
        yRange: [0, 1],
      });
      drawAxes2D(g, axH, {
        a: tHeadsPin * 0.85,
        yAxisAlpha: 0,
        xTicks: [0, 0.5, 1],
        gridAlpha: 0,
      });
      drawImpulseSpike(g, axH, 0.5, 0.92, P.gold, {a: tHeadsPin, grow: tHeadsPin, glow: mix(12, 18, tRecapH)});
      safeText(g, 'Exact Fixed Payout', 1520, 152, 23, 'anchor', {
        color: P.gold,
        a: tHeadsPin,
        weight: 700,
      });
    }

    // Lower Branch: Tails (1/2) -> Dark-Room Balanced Wheel of Fortune -> Uniform [0, 1]
    if (tTailsArc > 0.01) {
      g.bezier([328, 470], [500, 515], [640, 635], [820, 635], P.cyan, {
        st: mix(3.4, 5.0, tRecapT),
        a: tTailsArc,
        t: tTailsArc,
        arrow: true,
        main: true,
        glow: mix(8, 16, tRecapT),
      });
      safeText(g, 'Tails', 565, 588, 25, 'anchor', {color: P.cyan, a: tTailsArc, weight: 700});
    }
    if (tTailsProb > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{\\tfrac{1}{2}}`, 565, 648, 34, 'formula', {
        a: clamp(tTailsProb * 1.4),
        write: tTailsProb,
        glow: 8,
      });
    }

    if (tWheel > 0.01) {
      // Two smooth wheel spins: first stops cleanly at u1 = 0.73 (f=2081..2306), second spins smoothly to u2 = 0.28 (f=3200..3370)
      const spin1 = ease(onAt(b, 2081, 225));
      const spin2 = ease(onAt(b, 3200, 170));
      const turns = spin1 * 3.73 + spin2 * 1.55; // lands at 0.73, then 0.28
      const wheelVal = ((turns % 1) + 1) % 1;

      drawWheelOfFortune(g, 1005, 635, 114, {
        angleRad: turns * Math.PI * 2,
        a: tWheel,
        glow: mix(10, 16, tRecapT),
      });
      if (tWheelLabel > 0.01) {
        safeText(g, 'Wheel of Fortune', 1005, 804, 22, 'anchor', {
          color: P.lightCyan,
          a: tWheelLabel,
          weight: 700,
        });
      }

      if (tUnifBar > 0.01) {
        drawCalloutArc(g, [1180, 635], [1248, 635], {
          bend: 0.14,
          color: P.cyan,
          st: 2.6,
          a: tUnifBar * 0.9,
          t: tUnifBar,
          glow: 8,
        });

        const axT = createAxes2D({
          x0: 1265,
          x1: 1775,
          y0: 678,
          y1: 575,
          xRange: [0, 1],
          yRange: [0, 1],
        });
        drawAxes2D(g, axT, {
          a: tUnifBar * 0.85,
          yAxisAlpha: 0,
          xTicks: [0, 0.5, 1],
          gridAlpha: 0,
        });
        // Luminous Uniform [0, 1] continuum slab
        drawShadedSlab(g, axT, 0, 1, 0.62, P.cyan, {
          fill2: P.green,
          fillAlpha: 0.28,
          lineColor: P.cyan,
          st: 3.0,
          a: tUnifBar,
          glow: mix(8, 14, tRecapT),
        });

        // Live tracking beacon mirroring the wheel's exact continuous landing point
        const bx = axT.px(wheelVal);
        g.line([bx, axT.y0, bx, axT.py(0.84)], P.green, 3.0, tUnifBar, false, true, false, 10);
        drawGlowDot(g, bx, axT.py(0.84), 7.0, P.green, {a: tUnifBar, glow: 14});

        safeText(g, 'Uniform Continuum', 1520, 520, 23, 'anchor', {
          color: P.cyan,
          a: tUnifBar,
          weight: 700,
        });
        g.tex(`\\textcolor{${P.green}}{U \\sim \\text{Unif}[0,1]}`, 1520, 756, 28, 'formula', {
          a: clamp(tUnifBar * 1.4),
          write: tUnifBar,
          glow: 6,
        });
      }
    }
  },

  // =========================================================================
  // s27: Testing Both Definitions — Neither Continuous Nor Discrete (3622f = 60.4s)
  // =========================================================================
  s27_testing_both_definitions: (g, b) => {
    const intro = b.intro(0.5);
    const tContReq = onAt(b, 863, 72);
    const tSpike = onAt(b, 1458, 56);
    const tSpikeEq = onAt(b, 1650, 96);
    const tContFail = onAt(b, 2033, 52);
    const tNoPdf = onAt(b, 2135, 50);
    const tDiscReq = onAt(b, 2430, 56);
    const tDiscSlash = onAt(b, 2599, 48);
    const tContinuum = onAt(b, 2830, 88);
    const tNotCountable = onAt(b, 2885, 48);
    const tBlendArcs = onAt(b, 3343, 60);
    const tBlendSub = onAt(b, 3373, 56);
    const tMixed = onAt(b, 3550, 48);

    // Subtle vertical meridian separating the two formal litmus tests
    g.line([960, 110, 960, 650], P.axis, 1.4, intro * 0.42, false, false, true);

    // -----------------------------------------------------------------------
    // LEFT LITMUS TEST: Is X Continuous?
    // -----------------------------------------------------------------------
    const [contCyanA, contDimA] = crossfade(tContFail);
    safeText(g, 'Continuous', 485, 112, 34, 'anchor', {color: P.cyan, a: intro * contCyanA, weight: 700});
    safeText(g, 'Continuous', 485, 112, 34, 'anchor', {color: P.gloss, a: intro * contDimA * 0.65, weight: 700});

    if (tContReq > 0.01) {
      g.tex(`\\text{Requires: } P(X = x) = 0 \\;\\; \\forall x`, 485, 192, 30, 'formula', {
        color: P.lightCyan,
        a: clamp(tContReq * 1.4) * mix(1, 0.52, tContFail),
        write: tContReq,
        glow: 6,
      });
    }

    // Left coordinate evidence stage
    const axL = createAxes2D({
      x0: 155,
      x1: 815,
      y0: 495,
      y1: 270,
      xRange: [-0.1, 1.1],
      yRange: [0, 0.65],
    });
    drawAxes2D(g, axL, {
      a: intro * 0.88,
      xTicks: [0, 0.5, 1],
      yTicks: [0.5],
      gridAlpha: 0.08,
    });

    // Zero-line baseline ghost before the gold atom erupts
    g.line([axL.px(0), axL.y0, axL.px(1), axL.y0], P.cyan, 2.6, intro * (1 - tSpike * 0.45), false, false, false, 6);

    if (tSpike > 0.01) {
      drawImpulseSpike(g, axL, 0.5, 0.5, P.gold, {a: tSpike, grow: tSpike, glow: 16});
    }
    if (tSpikeEq > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{P(X = 0.5) = \\tfrac{1}{2} > 0}`, 485, 578, 32, 'formula', {
        a: clamp(tSpikeEq * 2.2),
        write: tSpikeEq,
        glow: 10,
      });
    }

    // Coral strike-through across "Continuous" + verdict
    if (tContFail > 0.01) {
      const sx0 = 365;
      const sx1 = mix(sx0, 605, tContFail);
      g.line([sx0, 128, sx1, 96], P.coral, 4.4, tContFail, false, true, false, 12);
      drawCross(g, 646, 112, 16, P.coral, {st: 3.8, a: tContFail, glow: 12});
    }
    if (tNoPdf > 0.01) {
      safeText(g, 'No Ordinary PDF', 485, 645, 24, 'anchor', {
        color: P.coral,
        a: tNoPdf,
        weight: 700,
      });
    }

    // -----------------------------------------------------------------------
    // RIGHT LITMUS TEST: Is X Discrete?
    // -----------------------------------------------------------------------
    if (tDiscReq > 0.01) {
      const [discPurpA, discDimA] = crossfade(tDiscSlash);
      safeText(g, 'Discrete', 1435, 112, 34, 'anchor', {color: P.purple, a: tDiscReq * discPurpA, weight: 700});
      safeText(g, 'Discrete', 1435, 112, 34, 'anchor', {color: P.gloss, a: tDiscReq * discDimA * 0.65, weight: 700});

      g.tex(`\\text{Requires: } X \\in \\{x_1, x_2, \\dots\\}`, 1435, 192, 30, 'formula', {
        color: P.purple,
        a: clamp(tDiscReq * 1.4) * mix(1, 0.52, tDiscSlash),
        write: tDiscReq,
        glow: 6,
      });

      const axR = createAxes2D({
        x0: 1105,
        x1: 1765,
        y0: 495,
        y1: 270,
        xRange: [-0.1, 1.1],
        yRange: [0, 0.65],
      });
      drawAxes2D(g, axR, {
        a: tDiscReq * 0.88,
        xTicks: [0, 0.5, 1],
        yTicks: [],
        gridAlpha: 0.08,
      });

      // Isolated countable dots dissolve smoothly into an unbroken uncountable continuum beam
      const dotsA = tDiscReq * (1 - tContinuum * 0.78);
      if (dotsA > 0.01) {
        for (const xv of [0.1, 0.3, 0.5, 0.7, 0.9]) {
          drawGlowDot(g, axR.px(xv), axR.y0, 6.5, P.purple, {a: dotsA, glow: 8});
        }
      }

      if (tContinuum > 0.01) {
        const xSpreadL = mix(0.5, 0.0, tContinuum);
        const xSpreadR = mix(0.5, 1.0, tContinuum);
        drawShadedSlab(g, axR, xSpreadL, xSpreadR, 0.42, P.cyan, {
          fill2: P.green,
          fillAlpha: 0.28,
          lineColor: P.cyan,
          st: 3.2,
          a: tContinuum,
          glow: 12,
        });
        // Shimmering dense real-number sparks inside [0, 1]
        const reals = [0.141, 0.271, 0.382, 0.618, 0.732, 0.866];
        for (let i = 0; i < reals.length; i++) {
          const rx = axR.px(reals[i]);
          const ry = axR.py(0.14 + (i % 3) * 0.10);
          drawGlowDot(g, rx, ry, 4.0, P.lightCyan, {a: tContinuum * 0.85, glow: 8});
        }
        g.tex(`\\textcolor{${P.cyan}}{[0, 1]} \\text{ is Uncountable}`, 1435, 578, 32, 'formula', {
          a: clamp(tContinuum * 2.0),
          write: tContinuum,
          glow: 10,
        });
      }

      // Coral strike-through across "Discrete" + verdict
      if (tDiscSlash > 0.01) {
        const sx0 = 1335;
        const sx1 = mix(sx0, 1535, tDiscSlash);
        g.line([sx0, 128, sx1, 96], P.coral, 4.4, tDiscSlash, false, true, false, 12);
        drawCross(g, 1572, 112, 16, P.coral, {st: 3.8, a: tDiscSlash, glow: 12});
      }
      if (tNotCountable > 0.01) {
        safeText(g, 'Not Countable', 1435, 645, 24, 'anchor', {
          color: P.coral,
          a: tNotCountable,
          weight: 700,
        });
      }
    }

    // -----------------------------------------------------------------------
    // CENTRAL LUMINOUS REVEAL: Mixed Random Variable
    // -----------------------------------------------------------------------
    if (tBlendArcs > 0.01) {
      drawCalloutArc(g, [575, 445], [790, 742], {
        bend: 0.22,
        color: P.gold,
        st: 2.8,
        a: tBlendArcs * 0.9,
        t: tBlendArcs,
        glow: 10,
      });
      drawCalloutArc(g, [1345, 445], [1130, 742], {
        bend: -0.22,
        color: P.cyan,
        st: 2.8,
        a: tBlendArcs * 0.9,
        t: tBlendArcs,
        glow: 10,
      });

      const ruleHalf = mix(0, 270, tBlendArcs);
      g.line([960 - ruleHalf, 718, 960 + ruleHalf, 718], P.green, 2.2, tBlendArcs * 0.72, false, false, false, 8);
    }
    if (tBlendSub > 0.01) {
      safeText(g, 'Point Mass + Continuous Density', 960, 822, 23, 'anchor', {
        color: P.gold,
        a: tBlendSub * 0.94,
      });
    }
    if (tMixed > 0.01) {
      safeText(g, 'Mixed Random Variable', 960, 762, 42, 'anchor', {
        color: P.green,
        a: tMixed,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s28: Tsitsiklis's Physical Tabletop of Masses (3578f = 59.6s)
  // =========================================================================
  s28_table_of_masses_picture: (g, b) => {
    const intro = b.intro(0.5);
    const tOrb = onAt(b, 825, 56);
    const tSplit = ease(onAt(b, 1068, 96));
    const tCrush = ease(onAt(b, 1331, 140));
    const tSpikeDone = onAt(b, 1535, 56);
    const tSpikeAtHalf = onAt(b, 1660, 56);
    const tSpread = ease(onAt(b, 1955, 175));
    const tCarpetDone = onAt(b, 2192, 52);
    const tHeightBrace = onAt(b, 2317, 52);
    const tCarpetArea = onAt(b, 2443, 64);
    const tWidthBrace = onAt(b, 2465, 52);
    const tSum = onAt(b, 3010, 64);
    const tPmfTag = onAt(b, 3280, 52);
    const tPdfTag = onAt(b, 3412, 52);

    // Hero Tabletop Coordinate Stage
    const ax = createAxes2D({
      x0: 195,
      x1: 1275,
      y0: 590,
      y1: 215,
      xRange: [-0.25, 1.25],
      yRange: [0, 1.05],
    });
    drawTabletopBevel(g, ax, intro);
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [0, 0.5, 1],
      yTicks: [0.5, 1],
      gridAlpha: 0.09,
    });

    // Phase 1: 1 lb Probability Mass Orb splitting cleanly into two 0.5 lb halves
    if (tOrb > 0.01) {
      const orbCx = ax.px(0.5);
      const orbCy = 112;
      const [wholeLabelA, halfLabelA] = phaseSwap(tSplit);
      const wholeA = tOrb * (1 - tSplit);
      if (wholeA > 0.01) {
        drawRing(g, orbCx, orbCy, 42, P.gold, {st: 2.8, a: wholeA, glow: 14});
        g.poly(ellipsePts(orbCx, orbCy, 42, 42, 0, Math.PI * 2, 40), {
          fill: P.gold,
          fill2: P.cyan,
          fillAlpha: 0.24,
          a: wholeA,
          st: 0,
          main: true,
        });
        safeText(g, '1 lb Mass', orbCx, orbCy, 21, 'anchor', {color: P.white, a: tOrb * wholeLabelA, weight: 700});
      }

      // Gold half traveling from split orb -> crushing into zero-width needle at x = 0.5
      const halfGoldA = tSplit * (1 - tCrush);
      if (halfGoldA > 0.01) {
        const gx = mix(orbCx, orbCx - 110, tSplit) * (1 - tCrush) + ax.px(0.5) * tCrush;
        const gy = mix(orbCy, ax.py(0.85), tCrush);
        const rx = mix(30, 5, tCrush);
        const ry = mix(30, 44, tCrush);
        const pts = ellipsePts(gx, gy, rx, ry, 0, Math.PI * 2, 32);
        g.poly(pts, {fill: P.gold, fillAlpha: 0.34, line: P.gold, st: 2.4, a: halfGoldA, glow: 12});
        safeText(g, '0.5 lb', gx, gy, 20, 'anchor', {
          color: P.white,
          a: halfLabelA * (1 - clamp(tCrush * 2)),
          weight: 700,
        });
      }

      // Cyan half traveling from split orb -> pouring flat across [0, 1]
      const halfCyanA = tSplit * (1 - tSpread);
      if (halfCyanA > 0.01) {
        const cx = mix(orbCx, orbCx + 115, tSplit) * (1 - tSpread) + ax.px(0.5) * tSpread;
        const cy = mix(orbCy, ax.py(0.32), tSpread);
        const rx = mix(30, 160, tSpread);
        const ry = mix(30, 18, tSpread);
        const pts = ellipsePts(cx, cy, rx, ry, 0, Math.PI * 2, 32);
        g.poly(pts, {fill: P.cyan, fillAlpha: 0.30, line: P.cyan, st: 2.4, a: halfCyanA, glow: 12});
        safeText(g, '0.5 lb', cx, cy, 20, 'anchor', {
          color: P.white,
          a: halfLabelA * (1 - clamp(tSpread * 2)),
          weight: 700,
        });
      }
    }

    // Uniform 1/2-height Density Carpet across [0, 1] (expands smoothly outward from center)
    if (tSpread > 0.01) {
      const halfW = mix(0.05, 0.5, tSpread);
      const carpetH = mix(0.82, 0.5, tSpread);
      drawShadedSlab(g, ax, 0.5 - halfW, 0.5 + halfW, carpetH, P.cyan, {
        fill2: P.blue,
        fillAlpha: 0.30,
        lineColor: P.cyan,
        st: 3.2,
        a: clamp(tSpread * 1.4),
        glow: 10,
      });
    }

    // Tall Golden Point-Mass Spike of Mass 1/2 rising at x = 0.5
    if (tCrush > 0.05) {
      const spikeGrow = clamp((tCrush - 0.12) / 0.88);
      drawImpulseSpike(g, ax, 0.5, 0.96, P.gold, {a: 1, grow: spikeGrow, glow: 16, st: 5.0});
    }

    // Spike & Carpet Curly Braces + Direct Geometric Annotations
    if (tSpikeDone > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\text{Mass } = \\tfrac{1}{2}}`, ax.px(0.79), ax.py(0.92), 30, 'formula', {
        a: clamp(tSpikeDone * 1.4),
        write: tSpikeDone,
        glow: 10,
      });
      drawCalloutArc(g, [ax.px(0.64), ax.py(0.92)], [ax.px(0.52), ax.py(0.92)], {
        bend: -0.15,
        color: P.gold,
        st: 2.2,
        a: tSpikeDone * 0.9,
        t: tSpikeDone,
        glow: 6,
      });
    }

    if (tWidthBrace > 0.01) {
      // Bottom horizontal curly brace verifying Base = 1
      drawBrace(g, ax.px(0), ax.px(1), 656, {
        dir: 'down',
        depth: 22,
        color: P.cyan,
        st: 2.4,
        a: tWidthBrace,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.cyan}}{\\text{Width } = 1}`, ax.px(0.5), 720, 28, 'formula', {
        a: clamp(tWidthBrace * 1.4),
        write: tWidthBrace,
        glow: 6,
      });
    }

    if (tHeightBrace > 0.01) {
      // Left vertical curly brace verifying Height = 1/2
      drawVerticalBrace(g, ax.px(0) - 18, ax.py(0.5), ax.py(0), {
        side: 'left',
        depth: 18,
        color: P.lightCyan,
        st: 2.4,
        a: tHeightBrace,
        glow: 8,
      });
      g.tex(`\\textcolor{${P.lightCyan}}{\\tfrac{1}{2}}`, ax.px(-0.14), ax.py(0.25), 28, 'formula', {
        a: tHeightBrace,
        glow: 6,
      });
    }

    // PMF-like & PDF-like comparison callouts at climax
    if (tPmfTag > 0.01) {
      safeText(g, 'PMF-like Spike', ax.px(0.20), ax.py(0.90), 22, 'anchor', {
        color: P.gold,
        a: tPmfTag,
        weight: 700,
      });
      drawCalloutArc(g, [ax.px(0.35), ax.py(0.88)], [ax.px(0.48), ax.py(0.82)], {
        bend: -0.18,
        color: P.gold,
        st: 2.0,
        a: tPmfTag * 0.85,
        t: tPmfTag,
        glow: 6,
      });
    }

    if (tPdfTag > 0.01) {
      safeText(g, 'PDF-like Carpet', ax.px(0.85), ax.py(0.64), 22, 'anchor', {
        color: P.cyan,
        a: tPdfTag,
        weight: 700,
      });
      drawCalloutArc(g, [ax.px(0.85), ax.py(0.58)], [ax.px(0.80), ax.py(0.42)], {
        bend: 0.16,
        color: P.cyan,
        st: 2.0,
        a: tPdfTag * 0.85,
        t: tPdfTag,
        glow: 6,
      });
    }

    // Right Mass Conservation Ledger (x = 1585, zero overlap with tabletop)
    if (tSpikeDone > 0.01) {
      safeText(g, 'Point Atom', 1585, 210, 24, 'anchor', {color: P.gold, a: tSpikeDone, weight: 700});
    }
    if (tSpikeAtHalf > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\tfrac{1}{2}} \\text{ at } x = 0.5`, 1585, 270, 30, 'formula', {
        a: clamp(tSpikeAtHalf * 1.4),
        write: tSpikeAtHalf,
        glow: 8,
      });
    }

    if (tCarpetDone > 0.01) {
      safeText(g, 'Flat Density Carpet', 1585, 378, 24, 'anchor', {color: P.cyan, a: tCarpetDone, weight: 700});
    }
    if (tCarpetArea > 0.01) {
      g.tex(`1 \\times \\textcolor{${P.cyan}}{\\tfrac{1}{2}} = \\textcolor{${P.cyan}}{\\tfrac{1}{2}}`, 1585, 438, 30, 'formula', {
        a: clamp(tCarpetArea * 1.4),
        write: tCarpetArea,
        glow: 8,
      });
    }

    if (tSum > 0.01) {
      const wHalf = mix(0, 175, tSum);
      g.line([1585 - wHalf, 518, 1585 + wHalf, 518], P.gloss, 1.8, tSum * 0.72);
      g.tex(
        `\\textcolor{${P.gold}}{\\tfrac{1}{2}} + \\textcolor{${P.cyan}}{\\tfrac{1}{2}} = \\textcolor{${P.green}}{1}`,
        1585,
        594,
        42,
        'formula',
        {a: clamp(tSum * 1.4), write: tSum, glow: 12},
      );
      safeText(g, 'Total Probability = 1', 1585, 676, 23, 'anchor', {
        color: P.green,
        a: tSum,
        weight: 700,
      });
    }
  },

  // =========================================================================
  // s29: Dirac Impulse Aside vs Elementary Rigor of the CDF (3703f = 61.7s)
  // =========================================================================
  s29_impulse_function_aside: (g, b) => {
    const intro = b.intro(0.5);
    const tSqueeze = ease(onAt(b, 959, 980));
    const tDiracEq = onAt(b, 1086, 110);
    const tGenNote = onAt(b, 1600, 56);
    const tInfArrow = onAt(b, 1790, 56);
    const tLeftDim = onAt(b, 2350, 64);
    const tRightStage = onAt(b, 2625, 60);
    const tCdfPre = ease(onAt(b, 2685, 180));
    const tCdfJump = ease(onAt(b, 2865, 100));
    const tCdfPost = ease(onAt(b, 2965, 180));
    const tOrdinary = onAt(b, 2882, 56);
    const tFiniteEq = onAt(b, 3150, 64);
    const tNoDelta = onAt(b, 3500, 56);

    // Subtle central curtain divider
    g.line([960, 100, 960, 815], P.axis, 1.4, intro * 0.42, false, false, true);

    // -----------------------------------------------------------------------
    // LEFT STAGE: Narrowing Gaussian Spires -> Dirac Impulse (1/2) delta(x - 0.5)
    // -----------------------------------------------------------------------
    const leftFocus = intro * mix(1, 0.45, tLeftDim);
    const tDiracHdr = onAt(b, 959, 56);
    if (tDiracHdr > 0.01) {
      safeText(g, 'Dirac Impulse Idealization', 490, 96, 26, 'anchor', {
        color: P.gold,
        a: tDiracHdr * mix(1, 0.45, tLeftDim),
        weight: 700,
      });
    }

    const axL = createAxes2D({
      x0: 135,
      x1: 845,
      y0: 540,
      y1: 165,
      xRange: [-0.15, 1.15],
      yRange: [0, 4.2],
    });
    drawAxes2D(g, axL, {
      a: leftFocus * 0.88,
      xTicks: [0, 0.5, 1],
      yTicks: [0.5, 2, 4],
      gridAlpha: 0.08,
    });

    // Base flat carpet height 0.5 across [0, 1]
    drawShadedSlab(g, axL, 0, 1, 0.5, P.cyan, {
      fill2: P.blue,
      fillAlpha: 0.25,
      lineColor: P.cyan,
      st: 2.6,
      a: leftFocus,
      glow: 6,
    });

    // Ghost snapshots of wider Gaussians showing the limiting sequence
    const ghostSigmas = [0.22, 0.11];
    ghostSigmas.forEach((sg, idx) => {
      const showGhost = clamp((tSqueeze - idx * 0.34) / 0.22);
      if (showGhost > 0.01) {
        drawCurve2D(g, axL, x => 0.5 + gaussianSpire(x, 0.5, sg, 0.5), {
          xMin: 0,
          xMax: 1,
          color: P.purple,
          st: 1.8,
          a: leftFocus * showGhost * 0.38,
          dashed: true,
          glow: 3,
        });
      }
    });

    // Live narrowing Gaussian spire: sigma 0.22 -> 0.044 (area locked at 0.5!)
    const sigma = mix(0.22, 0.044, tSqueeze);
    const spireFn = (x: number) => 0.5 + gaussianSpire(x, 0.5, sigma, 0.5);
    drawShadedArea(g, axL, spireFn, 0, 1, P.gold, {
      fill2: P.orange,
      fillAlpha: 0.32,
      lineColor: P.gold,
      st: 3.4,
      a: leftFocus,
      steps: 110,
      glow: 12,
      yBaseVal: 0.5,
    });

    // Upward infinity arrow on "infinitely tall"
    const infA = leftFocus * tInfArrow;
    if (infA > 0.01) {
      const sx = axL.px(0.5);
      g.line([sx, axL.py(3.75), sx, axL.y1 - 8], P.gold, 3.6, infA, true, true, false, 12);
      g.tex(`\\textcolor{${P.gold}}{\\to \\infty}`, axL.px(0.68), axL.y1 + 12, 28, 'formula', {
        a: infA,
        glow: 8,
      });
    }

    // Live sigma badge on left plot
    g.tex(`\\sigma = ${sigma.toFixed(2)}`, axL.px(0.18), axL.py(3.55), 26, 'formula', {
      color: P.lightCyan,
      a: leftFocus * 0.92,
    });
    g.tex(`\\text{Area} = \\tfrac{1}{2}`, axL.px(0.84), axL.py(2.85), 26, 'formula', {
      color: P.gold,
      a: leftFocus * 0.94,
      glow: 6,
    });

    if (tDiracEq > 0.01) {
      g.tex(
        `\\textcolor{${P.gold}}{\\tfrac{1}{2}\\delta(x - 0.5)} + \\textcolor{${P.cyan}}{\\tfrac{1}{2}} \\;\\; (0 \\le x \\le 1)`,
        490,
        642,
        29,
        'formula',
        {a: leftFocus * clamp(tDiracEq * 2.2), write: tDiracEq, glow: 8},
      );
    }
    if (tGenNote > 0.01) {
      safeText(g, 'Generalized Function', 490, 722, 23, 'anchor', {
        color: P.purple,
        a: leftFocus * tGenNote,
        weight: 700,
      });
    }

    // -----------------------------------------------------------------------
    // RIGHT STAGE: Clean, Finite, Elementary CDF F_X(x) in [0, 1]
    // -----------------------------------------------------------------------
    if (tRightStage > 0.01) {
      safeText(g, 'Elementary CDF Rigor', 1435, 96, 26, 'anchor', {
        color: P.green,
        a: tRightStage,
        weight: 700,
      });

      const axR = createAxes2D({
        x0: 1095,
        x1: 1790,
        y0: 540,
        y1: 185,
        xRange: [-0.2, 1.2],
        yRange: [0, 1.12],
      });
      drawAxes2D(g, axR, {
        a: tRightStage * 0.92,
        xTicks: [0, 0.5, 1],
        yTicks: [0.25, 0.5, 0.75, 1],
        gridAlpha: 0.09,
      });

      // Calm finite ceiling line at y = 1
      g.line([axR.x0, axR.py(1), axR.x1, axR.py(1)], P.green, 1.8, tRightStage * 0.55, false, false, true, 4);

      const xLim =
        b.frame < 2865 ? mix(-0.2, 0.5, tCdfPre) : b.frame < 2965 ? 0.5 : mix(0.5, 1.2, tCdfPost);
      drawMixedCdfCurve(g, axR, {
        xLim,
        jumpProg: tCdfJump,
        a: tRightStage,
        st: 4.0,
        glow: 12,
      });

      if (tFiniteEq > 0.01) {
        g.tex(`0 \\le \\textcolor{${P.cyan}}{F_X(x)} \\le 1`, 1435, 642, 38, 'formula', {
          a: clamp(tFiniteEq * 1.4),
          write: tFiniteEq,
          glow: 10,
        });
      }
      if (tOrdinary > 0.01) {
        safeText(g, 'Ordinary & Everywhere Finite', 1435, 722, 24, 'anchor', {
          color: P.green,
          a: tOrdinary,
          weight: 700,
        });
      }

      if (tNoDelta > 0.01) {
        safeText(g, 'No Impulse Machinery Needed', 1435, 792, 23, 'anchor', {
          color: P.gold,
          a: tNoDelta,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s30: Live Construction of the Mixed CDF — Ramp & Jump (3867f = 64.5s)
  // =========================================================================
  s30_mixed_cdf_construction: (g, b) => {
    const intro = b.intro(0.5);

    // Piecewise continuous scan cursor synced to Tsitsiklis's exact spoken words:
    //  f=695..1165:  x sweeps -0.22 -> 0.0   (zero zone)
    //  f=1194..2244: x sweeps  0.0  -> 0.50  (slope 1/2 ramp up to 0.25)
    //  f=2244..3445: x pauses at 0.50 while spike flares (f=2569) & jump rises 0.25 -> 0.75 (f=2766..3126)
    //  f=3445..3830: x sweeps  0.50 -> 1.22  (slope 1/2 ramp to 1.0 at f=3689, then flat 1)
    const p1 = ease(onAt(b, 695, 470));
    const p2 = ease(onAt(b, 1194, 1050));
    const tSpikeLit = ease(onAt(b, 2569, 96));
    const pJump = ease(onAt(b, 2766, 360));
    const p3 = ease(onAt(b, 3445, 385));

    let scanX = -0.22;
    if (b.frame < 1194) {
      scanX = mix(-0.22, 0.0, p1);
    } else if (b.frame < 2244) {
      scanX = mix(0.0, 0.5, p2);
    } else if (b.frame < 3445) {
      scanX = 0.5;
    } else {
      scanX = mix(0.5, 1.22, p3);
    }

    // Current cumulative CDF height following cursor smoothly (including smooth vertical rise during jump!)
    let scanY = 0;
    if (scanX < 0) scanY = 0;
    else if (scanX < 0.5) scanY = 0.5 * scanX;
    else if (b.frame < 3445) scanY = mix(0.25, 0.75, pJump);
    else if (scanX < 1.0) scanY = 0.5 + 0.5 * scanX;
    else scanY = 1.0;

    // Shared x-range for synchronized top tabletop + bottom CDF
    const axTop = createAxes2D({
      x0: 185,
      x1: 1185,
      y0: 305,
      y1: 112,
      xRange: [-0.25, 1.25],
      yRange: [0, 1.05],
    });
    const axBot = createAxes2D({
      x0: 185,
      x1: 1185,
      y0: 762,
      y1: 405,
      xRange: [-0.25, 1.25],
      yRange: [0, 1.08],
    });

    // TOP PANEL: Physical Tabletop Schematic with Live Accumulated Mass Shading
    drawTabletopBevel(g, axTop, intro * 0.85);
    drawAxes2D(g, axTop, {
      a: intro * 0.88,
      xTicks: [0, 0.5, 1],
      yTicks: [0.5],
      gridAlpha: 0.08,
    });
    // Base translucent carpet
    drawShadedSlab(g, axTop, 0, 1, 0.5, P.cyan, {
      fillAlpha: 0.14,
      lineColor: P.cyan,
      st: 2.0,
      a: intro * 0.75,
      glow: 4,
    });
    // Accumulated left-tail carpet glow up to scanX
    if (scanX > 0.004) {
      drawShadedSlab(g, axTop, 0, Math.min(1, scanX), 0.5, P.cyan, {
        fill2: P.green,
        fillAlpha: 0.42,
        lineColor: P.lightCyan,
        st: 2.8,
        a: intro,
        glow: 12,
      });
    }
    // Atom spike at x = 0.5 (flares radiant gold once swept in!)
    const spikeLit = tSpikeLit;
    drawImpulseSpike(g, axTop, 0.5, 0.94, P.gold, {
      a: intro * mix(0.62, 1.0, spikeLit),
      grow: 1,
      glow: mix(8, 20, spikeLit),
      st: mix(4.0, 5.6, spikeLit),
    });
    safeText(g, 'Mass Schematic', 185, 86, 22, 'anchor', {
      color: P.gloss,
      a: intro * 0.88,
      align: 'left',
      weight: 700,
    });

    // BOTTOM PANEL: Live Traced Mixed CDF
    drawAxes2D(g, axBot, {
      a: intro * 0.92,
      xTicks: [0, 0.5, 1],
      yTicks: [0.25, 0.5, 0.75, 1],
      gridAlpha: 0.10,
    });
    safeText(g, 'Cumulative Distribution', 185, 376, 22, 'anchor', {
      color: P.cyan,
      a: intro * 0.92,
      align: 'left',
      weight: 700,
    });

    // Draw exact mixed CDF traced up to scanX
    drawMixedCdfCurve(g, axBot, {
      xLim: scanX,
      jumpProg: pJump,
      a: intro,
      st: 4.2,
      glow: 12,
    });

    // Unified vertical scanning laser linking tabletop above to CDF point below
    const curPx = axBot.px(scanX);
    const curPy = axBot.py(scanY);
    const cursorA = intro * onAt(b, 685, 48);
    const cursorGold = onAt(b, 2418, 42) * offAt(b, 3365, 42);
    if (cursorA > 0.01) {
      const [cyanCurA, goldCurA] = crossfade(cursorGold);
      if (cyanCurA > 0.01) {
        g.line([curPx, axTop.y1 + 6, curPx, axBot.y0], P.lightCyan, 2.0, cursorA * cyanCurA * 0.68, false, false, true, 6);
        drawGlowDot(g, curPx, curPy, 7.5, P.lightCyan, {a: cursorA * cyanCurA, glow: 14});
      }
      if (goldCurA > 0.01) {
        g.line([curPx, axTop.y1 + 6, curPx, axBot.y0], P.gold, 2.0, cursorA * goldCurA * 0.68, false, false, true, 6);
        drawGlowDot(g, curPx, curPy, 7.5, P.gold, {a: cursorA * goldCurA, glow: 14});
      }
    }

    // Golden vertical jump brace at x = 0.5 on "vertical jump of one half"
    const tJumpBrace = onAt(b, 2894, 52);
    if (tJumpBrace > 0.01) {
      drawVerticalBrace(g, axBot.px(0.5) + 16, axBot.py(0.75), axBot.py(0.25), {
        side: 'right',
        depth: 18,
        color: P.gold,
        st: 2.6,
        a: tJumpBrace,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.gold}}{+0.50}`, axBot.px(0.65), axBot.py(0.50), 28, 'formula', {
        a: tJumpBrace,
        glow: 10,
      });
    }

    // Slope 1/2 callout on lower ramp
    const tSlopeTag = onAt(b, 1820, 52);
    if (tSlopeTag > 0.01) {
      g.tex(`\\text{slope } = \\textcolor{${P.cyan}}{\\tfrac{1}{2}}`, axBot.px(0.22), axBot.py(0.32), 25, 'formula', {
        a: tSlopeTag,
        glow: 6,
      });
    }

    // RIGHT PANEL: Piecewise Formula Building Synchronously with Cursor (x = 1565, >300px gutter)
    const eqX = 1565;
    g.tex(`\\textcolor{${P.cyan}}{F_X(x)} = P(X \\le x)`, eqX, 130, 34, 'formula', {
      a: intro,
      glow: 8,
    });

    const tRow1 = onAt(b, 952, 56);
    const tRow2 = onAt(b, 1747, 64);
    const tRow3 = onAt(b, 3045, 110);
    const tRow4 = onAt(b, 3450, 60);
    const tRow5 = onAt(b, 3775, 56);

    if (tRow1 > 0.01) {
      g.tex(`x < 0 :\\quad 0`, eqX, 240, 30, 'formula', {
        color: P.gloss,
        a: clamp(tRow1 * 1.4),
        write: tRow1,
      });
    }
    if (tRow2 > 0.01) {
      g.tex(`0 \\le x < 0.5 :\\quad \\textcolor{${P.cyan}}{\\tfrac{1}{2}x}`, eqX, 345, 30, 'formula', {
        a: clamp(tRow2 * 1.4),
        write: tRow2,
        glow: 6,
      });
    }
    if (tRow3 > 0.01) {
      g.tex(`x = 0.5 :\\quad \\textcolor{${P.gold}}{0.25 \\to 0.75}`, eqX, 455, 32, 'formula', {
        a: clamp(tRow3 * 2.2),
        write: tRow3,
        glow: 10,
      });
    }
    if (tRow4 > 0.01) {
      g.tex(`0.5 \\le x < 1 :\\quad \\textcolor{${P.cyan}}{\\tfrac{1}{2} + \\tfrac{1}{2}x}`, eqX, 565, 30, 'formula', {
        a: clamp(tRow4 * 1.4),
        write: tRow4,
        glow: 6,
      });
    }
    if (tRow5 > 0.01) {
      g.tex(`x \\ge 1 :\\quad \\textcolor{${P.green}}{1}`, eqX, 675, 30, 'formula', {
        a: clamp(tRow5 * 1.4),
        write: tRow5,
        glow: 8,
      });
    }
  },

  // =========================================================================
  // s31: Precision Probability Readouts Directly off the Mixed CDF (4023f = 67.1s)
  // =========================================================================
  s31_reading_mixed_probabilities: (g, b) => {
    const intro = b.intro(0.5);

    // Phase 1: Jump-point inequality comparison at x = 0.5 (f=642..2750)
    const tJumpTitle = onAt(b, 642, 48);
    const tUpper = onAt(b, 845, 56);
    const tUpperEq = onAt(b, 1190, 110);
    const tUpperVal = onAt(b, 1316, 44);
    const tLower = onAt(b, 1553, 56);
    const tLowerEq = onAt(b, 1798, 110);
    const tLowerVal = onAt(b, 1958, 44);
    const tAtomBrace = onAt(b, 2220, 56);
    const tAtomEq = onAt(b, 2330, 115);
    const tAtomLabel = onAt(b, 2630, 44);

    // Strictly exclusive phase handoff between Part 1 (Atom) and Part 2 (Interval [0.2, 0.8])
    const [part1A, part2A] = phaseSwap(onAt(b, 2750, 62));

    // Phase 2: Interval [0.2, 0.8] readout + 0.30 continuous + 0.50 atom decomposition
    const tIntProbes = onAt(b, 2832, 64);
    const tIntFormula = onAt(b, 3053, 100);
    const tIntCalc = onAt(b, 3368, 108);
    const tIntAns = onAt(b, 3538, 48);
    const tDecompCont = onAt(b, 3705, 56);
    const tDecompEq = onAt(b, 3768, 104);
    const tDecompAtom = onAt(b, 3885, 56);

    // Left Hero Stage: Large Precision Mixed CDF
    const ax = createAxes2D({
      x0: 155,
      x1: 1085,
      y0: 695,
      y1: 135,
      xRange: [-0.15, 1.18],
      yRange: [0, 1.08],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.92,
      xTicks: [0, 0.2, 0.5, 0.8, 1],
      yTicks: [0.1, 0.25, 0.5, 0.75, 0.9, 1],
      gridAlpha: 0.09,
    });
    drawMixedCdfCurve(g, ax, {xLim: 1.18, jumpProg: 1, a: intro, st: 4.2, glow: 12});

    // -----------------------------------------------------------------------
    // PART 1 VISUALS ON PLOT: F_X(0.5) = 0.75 vs F_X(0.5^-) = 0.25
    // -----------------------------------------------------------------------
    if (part1A > 0.01) {
      if (tUpper > 0.01) {
        const aU = part1A * tUpper;
        drawProbe2D(g, ax, 0.5, 0.75, {
          a: aU,
          vProgress: tUpper,
          hProgress: tUpper,
          color: P.gold,
          glow: 12,
        });
        drawCalloutArc(g, [ax.px(0.28), ax.py(0.86)], [ax.px(0.48), ax.py(0.77)], {
          bend: -0.22,
          color: P.gold,
          st: 2.4,
          a: aU,
          t: tUpper,
          glow: 8,
        });
      }
      if (tUpperVal > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{0.75}`, ax.px(0.20), ax.py(0.88), 30, 'formula', {
          a: part1A * tUpperVal,
          glow: 8,
        });
      }

      if (tLower > 0.01) {
        const aL = part1A * tLower;
        const sx = ax.px(0.5);
        const sy = ax.py(0.25);
        g.line([sx, sy, mix(sx, ax.x0, tLower), sy], P.lightCyan, 2.4, aL * 0.9, false, false, true, 6);
        drawRing(g, sx, sy, 13, P.lightCyan, {st: 2.6, a: aL, glow: 10});
        drawCalloutArc(g, [ax.px(0.75), ax.py(0.20)], [ax.px(0.53), ax.py(0.25)], {
          bend: 0.18,
          color: P.lightCyan,
          st: 2.4,
          a: aL,
          t: tLower,
          glow: 8,
        });
      }
      if (tLowerVal > 0.01) {
        g.tex(`\\textcolor{${P.lightCyan}}{0.25}`, ax.px(0.84), ax.py(0.20), 30, 'formula', {
          a: part1A * tLowerVal,
          glow: 8,
        });
      }

      if (tAtomBrace > 0.01) {
        const aD = part1A * tAtomBrace;
        drawVerticalBrace(g, ax.px(0.5) + 18, ax.py(0.75), ax.py(0.25), {
          side: 'right',
          depth: 22,
          color: P.green,
          st: 2.8,
          a: aD,
          glow: 12,
        });
      }
      if (tAtomLabel > 0.01) {
        g.tex(`\\textcolor{${P.green}}{\\Delta = 0.50}`, ax.px(0.73), ax.py(0.50), 30, 'formula', {
          a: part1A * tAtomLabel,
          glow: 10,
        });
      }
    }

    // -----------------------------------------------------------------------
    // PART 2 VISUALS ON PLOT: Interval [0.2, 0.8] -> 0.9 - 0.1 = 0.8
    // -----------------------------------------------------------------------
    if (part2A > 0.01 && tIntProbes > 0.01) {
      const aI = part2A * tIntProbes;

      // Highlighted CDF segments over [0.2, 0.5) and [0.5, 0.8]
      g.line([ax.px(0.2), ax.py(0.1), ax.px(0.5), ax.py(0.25)], P.green, 5.2, aI, false, true, false, 14);
      g.line([ax.px(0.5), ax.py(0.75), ax.px(0.8), ax.py(0.9)], P.green, 5.2, aI, false, true, false, 14);

      // Precision probes at x = 0.2 (y = 0.1) and x = 0.8 (y = 0.9)
      drawProbe2D(g, ax, 0.2, 0.1, {a: aI, vProgress: tIntProbes, hProgress: tIntProbes, color: P.cyan, glow: 10});
      drawProbe2D(g, ax, 0.8, 0.9, {a: aI, vProgress: tIntProbes, hProgress: tIntProbes, color: P.green, glow: 12});

      // Bottom horizontal curly brace spanning [0.2, 0.8]
      drawBrace(g, ax.px(0.2), ax.px(0.8), 758, {
        dir: 'down',
        depth: 20,
        color: P.green,
        st: 2.6,
        a: aI,
        glow: 10,
      });
      g.tex(`\\textcolor{${P.green}}{0.2 < X \\le 0.8}`, ax.px(0.5), 818, 28, 'formula', {
        a: aI,
        glow: 8,
      });

      // Right vertical curly brace spanning total change 0.1 -> 0.9 = 0.80
      if (tIntAns > 0.01) {
        const aAns = part2A * tIntAns;
        drawVerticalBrace(g, ax.px(0.8) + 22, ax.py(0.9), ax.py(0.1), {
          side: 'right',
          depth: 22,
          color: P.green,
          st: 2.8,
          a: aAns,
          glow: 12,
        });
        g.tex(`\\textcolor{${P.green}}{0.80}`, ax.px(0.98), ax.py(0.50), 32, 'formula', {
          a: aAns,
          glow: 10,
        });
      }

      // Decomposition bars along vertical span (0.15 + 0.50 atom + 0.15 = 0.80)
      if (tDecompCont > 0.01) {
        const aDecC = part2A * tDecompCont;
        const barX = ax.px(0.8) + 8;
        g.line([barX, ax.py(0.1), barX, ax.py(0.25)], P.cyan, 6.0, aDecC, false, true, false, 10);
        g.line([barX, ax.py(0.75), barX, ax.py(0.90)], P.cyan, 6.0, aDecC, false, true, false, 10);

        g.tex(`\\textcolor{${P.cyan}}{0.15}`, ax.px(0.73), ax.py(0.175), 22, 'formula', {a: aDecC});
        g.tex(`\\textcolor{${P.cyan}}{0.15}`, ax.px(0.73), ax.py(0.825), 22, 'formula', {a: aDecC});
      }
      if (tDecompAtom > 0.01) {
        const aDecA = part2A * tDecompAtom;
        const barX = ax.px(0.8) + 8;
        g.line([barX, ax.py(0.25), barX, ax.py(0.75)], P.gold, 6.0, aDecA, false, true, false, 12);
        g.tex(`\\textcolor{${P.gold}}{0.50}`, ax.px(0.73), ax.py(0.50), 24, 'formula', {a: aDecA, glow: 8});
      }
    }

    // -----------------------------------------------------------------------
    // RIGHT FORMULA STAGE (x = 1520, clean phaseSwap between Part 1 & Part 2)
    // -----------------------------------------------------------------------
    const eqX = 1520;
    if (part1A > 0.01) {
      if (tJumpTitle > 0.01) {
        safeText(g, 'At the Jump x = 0.5', eqX, 128, 26, 'anchor', {
          color: P.gold,
          a: part1A * tJumpTitle,
          weight: 700,
        });
      }

      if (tUpperEq > 0.01) {
        g.tex(
          `P(X \\le 0.5) = \\textcolor{${P.gold}}{F_X(0.5)} = \\textcolor{${P.gold}}{0.75}`,
          eqX,
          255,
          31,
          'formula',
          {a: part1A * clamp(tUpperEq * 2.2), write: tUpperEq, glow: 8},
        );
      }
      if (tLowerEq > 0.01) {
        g.tex(
          `P(X < 0.5) = \\textcolor{${P.lightCyan}}{F_X(0.5^-)} = \\textcolor{${P.lightCyan}}{0.25}`,
          eqX,
          380,
          31,
          'formula',
          {a: part1A * clamp(tLowerEq * 2.2), write: tLowerEq, glow: 8},
        );
      }
      if (tAtomBrace > 0.01) {
        const wHalf = mix(0, 220, tAtomBrace);
        g.line([eqX - wHalf, 468, eqX + wHalf, 468], P.gloss, 1.8, part1A * tAtomBrace * 0.72);
      }
      if (tAtomEq > 0.01) {
        g.tex(
          `P(X = 0.5) = \\textcolor{${P.gold}}{0.75} - \\textcolor{${P.lightCyan}}{0.25} = \\textcolor{${P.green}}{0.50}`,
          eqX,
          558,
          33,
          'formula',
          {a: part1A * clamp(tAtomEq * 2.2), write: tAtomEq, glow: 12},
        );
      }
      if (tAtomLabel > 0.01) {
        safeText(g, 'Jump Height = Atom Mass', eqX, 652, 24, 'anchor', {
          color: P.green,
          a: part1A * tAtomLabel,
          weight: 700,
        });
      }
    }

    if (part2A > 0.01) {
      safeText(g, 'Interval Probability', eqX, 128, 26, 'anchor', {
        color: P.green,
        a: part2A,
        weight: 700,
      });

      if (tIntProbes > 0.01) {
        g.tex(`P(0.2 < X \\le 0.8)`, eqX, 232, 32, 'formula', {
          color: P.white,
          a: part2A * clamp(tIntProbes * 1.4),
          write: tIntProbes,
        });
      }
      if (tIntFormula > 0.01) {
        g.tex(`= F_X(0.8) - F_X(0.2)`, eqX, 326, 34, 'formula', {
          color: P.lightCyan,
          a: part2A * clamp(tIntFormula * 2.0),
          write: tIntFormula,
          glow: 6,
        });
      }
      if (tIntCalc > 0.01) {
        g.tex(
          `= \\textcolor{${P.green}}{0.90} - \\textcolor{${P.cyan}}{0.10} = \\textcolor{${P.green}}{0.80}`,
          eqX,
          432,
          38,
          'formula',
          {a: part2A * clamp(tIntCalc * 2.2), write: tIntCalc, glow: 12},
        );
      }
      if (tDecompCont > 0.01) {
        const wHalf = mix(0, 220, tDecompCont);
        g.line([eqX - wHalf, 514, eqX + wHalf, 514], P.gloss, 1.8, part2A * tDecompCont * 0.72);
        safeText(g, 'Continuous Area', eqX - 105, 682, 22, 'anchor', {
          color: P.cyan,
          a: part2A * tDecompCont,
          weight: 700,
        });
      }
      if (tDecompEq > 0.01) {
        g.tex(
          `\\textcolor{${P.green}}{0.80} = \\textcolor{${P.cyan}}{0.30} + \\textcolor{${P.gold}}{0.50}`,
          eqX,
          598,
          38,
          'formula',
          {a: part2A * clamp(tDecompEq * 2.2), write: tDecompEq, glow: 10},
        );
      }
      if (tDecompAtom > 0.01) {
        safeText(g, 'Captured Atom', eqX + 125, 682, 22, 'anchor', {
          color: P.gold,
          a: part2A * tDecompAtom,
          weight: 700,
        });
      }
    }
  },

  // =========================================================================
  // s32: Mixed Expectation Bridge — Total Expectation & Symmetric Fulcrum (3923f = 65.4s)
  // =========================================================================
  s32_mixed_expectation_bridge: (g, b) => {
    const intro = b.intro(0.5);
    const tTotalTitle = onAt(b, 955, 52);
    const tTotalEq = onAt(b, 1025, 80);
    const tCoin = onAt(b, 1291, 48);
    const tHeads = onAt(b, 1456, 56);
    const tHeadsProb = onAt(b, 1547, 56);
    const tHeadsDet = onAt(b, 1685, 52);
    const tHeadsExp = onAt(b, 1842, 72);
    const tTails = onAt(b, 2055, 56);
    const tTailsProb = onAt(b, 2173, 56);
    const tTailsUnif = onAt(b, 2311, 52);
    const tTailsExp = onAt(b, 2495, 115);
    const tCombineArcs = onAt(b, 2890, 64);
    const tCombine = onAt(b, 3030, 110);
    const tTable = onAt(b, 3412, 56);
    const tTableSpike = onAt(b, 3480, 48);
    const tTableCarpet = onAt(b, 3596, 52);
    const tSettle = ease(onAt(b, 3705, 155));
    const tSym = onAt(b, 3733, 56);
    const tFulcrumEq = onAt(b, 3845, 52);

    // -----------------------------------------------------------------------
    // LEFT STAGE: Total Expectation Conditioning Tree (zero boxes!)
    // -----------------------------------------------------------------------
    if (tTotalTitle > 0.01) {
      safeText(g, 'Total Expectation Theorem', 495, 96, 28, 'anchor', {
        color: P.gold,
        a: tTotalTitle,
        weight: 700,
      });
    }

    // Opening Coin Pivot
    const coinX = 168;
    const coinY = 445;
    drawLuminousCoin(g, coinX, coinY, 56, {
      flipPhase: ease(onAt(b, 1345, 110)) * Math.PI * 2,
      color: P.gold,
      label: 'Coin',
      a: clamp(intro * 0.65 + tCoin * 0.35),
      glow: 10,
    });

    // Upper Conditioning Branch: Heads -> E[X | H] = 0.5
    if (tHeads > 0.01) {
      g.bezier([232, 424], [355, 390], [420, 256], [535, 256], P.gold, {
        st: 3.4,
        a: tHeads,
        t: tHeads,
        arrow: true,
        main: true,
        glow: 10,
      });
    }
    if (tHeadsProb > 0.01) {
      g.tex(`P(H) = \\textcolor{${P.gold}}{\\tfrac{1}{2}}`, 348, 282, 26, 'formula', {
        a: clamp(tHeadsProb * 1.4),
        write: tHeadsProb,
        glow: 6,
      });
    }
    if (tHeadsDet > 0.01) {
      safeText(g, 'Deterministic Coin', 725, 200, 22, 'anchor', {
        color: P.gold,
        a: tHeadsDet,
        weight: 700,
      });
    }
    if (tHeadsExp > 0.01) {
      g.tex(`\\mathbb{E}[X \\mid H] = \\textcolor{${P.gold}}{0.5}`, 725, 262, 32, 'formula', {
        a: clamp(tHeadsExp * 1.6),
        write: tHeadsExp,
        glow: 10,
      });
    }

    // Lower Conditioning Branch: Tails -> E[X | T] = int_0^1 x dx = 0.5
    if (tTails > 0.01) {
      g.bezier([232, 466], [355, 500], [420, 634], [535, 634], P.cyan, {
        st: 3.4,
        a: tTails,
        t: tTails,
        arrow: true,
        main: true,
        glow: 10,
      });
    }
    if (tTailsProb > 0.01) {
      g.tex(`P(T) = \\textcolor{${P.cyan}}{\\tfrac{1}{2}}`, 348, 608, 26, 'formula', {
        a: clamp(tTailsProb * 1.4),
        write: tTailsProb,
        glow: 6,
      });
    }
    if (tTailsUnif > 0.01) {
      safeText(g, 'Uniform [0, 1] Wheel', 725, 574, 22, 'anchor', {
        color: P.cyan,
        a: tTailsUnif,
        weight: 700,
      });
    }
    if (tTailsExp > 0.01) {
      g.tex(
        `\\mathbb{E}[X \\mid T] = \\int_0^1 x\\,dx = \\textcolor{${P.cyan}}{0.5}`,
        725,
        640,
        29,
        'formula',
        {a: clamp(tTailsExp * 2.2), write: tTailsExp, glow: 10},
      );
    }

    // Subtle converging energy arcs from both branches into the Total Expectation sum
    if (tCombineArcs > 0.01) {
      drawCalloutArc(g, [905, 262], [1075, 232], {
        bend: -0.14,
        color: P.gold,
        st: 2.6,
        a: tCombineArcs * 0.88,
        t: tCombineArcs,
        glow: 8,
      });
      drawCalloutArc(g, [940, 630], [1095, 285], {
        bend: 0.20,
        color: P.cyan,
        st: 2.6,
        a: tCombineArcs * 0.88,
        t: tCombineArcs,
        glow: 8,
      });
    }

    // -----------------------------------------------------------------------
    // RIGHT UPPER STAGE: Total Expectation Algebraic Bridge
    // -----------------------------------------------------------------------
    const rx = 1435;
    if (tTotalEq > 0.01) {
      g.tex(
        `\\mathbb{E}[X] = \\textcolor{${P.gold}}{\\tfrac{1}{2}}\\mathbb{E}[X\\mid H] + \\textcolor{${P.cyan}}{\\tfrac{1}{2}}\\mathbb{E}[X\\mid T]`,
        rx,
        134,
        30,
        'formula',
        {a: clamp(tTotalEq * 1.8) * mix(1, 0.72, tCombine), write: tTotalEq, glow: 6},
      );
    }

    if (tCombine > 0.01) {
      g.tex(
        `\\mathbb{E}[X] = \\textcolor{${P.gold}}{\\tfrac{1}{2}(0.5)} + \\textcolor{${P.cyan}}{\\tfrac{1}{2}(0.5)} = \\textcolor{${P.green}}{0.5}`,
        rx,
        244,
        34,
        'formula',
        {a: clamp(tCombine * 2.2), write: tCombine, glow: 12},
      );
    }

    // -----------------------------------------------------------------------
    // RIGHT LOWER STAGE: Balanced Tabletop Fulcrum at E[X] = 0.5
    // -----------------------------------------------------------------------
    if (tTable > 0.01) {
      const ax = createAxes2D({
        x0: 1095,
        x1: 1775,
        y0: 610,
        y1: 350,
        xRange: [-0.15, 1.15],
        yRange: [0, 1.05],
      });

      const pivX = ax.px(0.5);
      const pivY = ax.y0;
      // Gentle physical settling rock (+0.048 rad -> dead-level 0 rad, zero idle oscillation!)
      const tilt = 0.048 * (1 - tSettle);
      const cT = Math.cos(tilt);
      const sT = Math.sin(tilt);
      const rot = (x: number, y: number): Point => {
        const dx = x - pivX;
        const dy = y - pivY;
        return [pivX + dx * cT - dy * sT, pivY + dx * sT + dy * cT];
      };

      // Rotating rigid tabletop plank
      const plankL = rot(ax.px(-0.12), ax.y0);
      const plankR = rot(ax.px(1.12), ax.y0);
      g.line([plankL[0], plankL[1], plankR[0], plankR[1]], P.gloss, 4.2, tTable * 0.94, false, true, false, 6);

      // Uniform 1/2-height cyan density carpet resting symmetrically on [0, 1]
      if (tTableCarpet > 0.01) {
        const carpetPts: Point[] = [
          rot(ax.px(0), ax.py(0)),
          rot(ax.px(0), ax.py(0.5)),
          rot(ax.px(1), ax.py(0.5)),
          rot(ax.px(1), ax.py(0)),
        ];
        g.poly(carpetPts, {
          fill: P.cyan,
          fill2: P.blue,
          fillAlpha: 0.30,
          line: P.cyan,
          st: 3.0,
          a: tTable * tTableCarpet,
          glow: 10,
          main: true,
        });
      }

      // Tall golden point-mass spike rising squarely above the fulcrum at x = 0.5
      if (tTableSpike > 0.01) {
        const spBase = rot(ax.px(0.5), ax.py(0));
        const spTop = rot(ax.px(0.5), ax.py(0.96));
        g.line([spBase[0], spBase[1], spTop[0], spTop[1]], P.gold, 5.0, tTable * tTableSpike, true, true, false, 16);
        drawGlowDot(g, spTop[0], spTop[1], 7.5, P.gold, {a: tTable * tTableSpike, glow: 16});
      }

      // Endpoint ticks 0 and 1
      safeText(g, '0', ax.px(0), ax.y0 + 32, 21, 'number', {color: P.gloss, a: tTable * 0.88});
      safeText(g, '1', ax.px(1), ax.y0 + 32, 21, 'number', {color: P.gloss, a: tTable * 0.88});

      // Golden Fulcrum Triangle anchored directly beneath x = 0.5
      drawFulcrumTriangle(g, pivX, pivY + 3, 76, 68, P.gold, {a: tTable, glow: 14});

      // Symmetric equilibrium callout arcs once settled dead-level
      if (tSym > 0.01) {
        drawCalloutArc(g, [ax.px(0.18), ax.py(0.72)], [ax.px(0.42), ax.py(0.62)], {
          bend: -0.22,
          color: P.lightCyan,
          st: 2.4,
          a: tSym * 0.9,
          t: tSym,
          glow: 8,
        });
        drawCalloutArc(g, [ax.px(0.82), ax.py(0.72)], [ax.px(0.58), ax.py(0.62)], {
          bend: 0.22,
          color: P.lightCyan,
          st: 2.4,
          a: tSym * 0.9,
          t: tSym,
          glow: 8,
        });
        drawRing(g, pivX, pivY, 13, P.green, {st: 2.6, a: tSym, glow: 12});
      }

      // Final Balanced Expectation Anchor beneath fulcrum
      if (tFulcrumEq > 0.01) {
        g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[X] = 0.5}`, pivX, 742, 36, 'formula', {
          a: tFulcrumEq,
          glow: 12,
        });
        safeText(g, 'Symmetric Balance Point', pivX, 808, 24, 'anchor', {
          color: P.green,
          a: tFulcrumEq,
          weight: 700,
        });
      }
    }
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
