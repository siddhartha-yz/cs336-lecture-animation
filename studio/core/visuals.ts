// True 3B1B v4 Living Visual Metaphor & Geometric Primitives Library.
// Replaces monotonous flowchart rectangles with authentic 3Blue1Brown visual math:
// spinning magnetic platters, turbulent noise streams, 3D binary hypercubes & Hamming shells,
// geometric Bayes area-slicing squares, live binary pixel mosaics, probability histograms,
// perfect sphere-packing constellations, vector curly braces, and curved callout arcs.

import {type Cam3D, drawCurve3D, type Vec3} from './cinema3d';
import {type Axes2D, drawGlowDot, drawRing, safeText} from './kit';
import {PALETTE as P} from './palette';
import {Stage, clamp, ease, mix, type Point} from './stage';

function ellipsePts(cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = Math.PI * 2, segs = 48): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// 1. Vector Curly Brace & Curved Callout Arc (replaces equation/label boxes!)
// ---------------------------------------------------------------------------

/** Crisp 3B1B vector curly brace spanning horizontally from x0 to x1 at baseline y. */
export function drawBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  {
    dir = 'down' as 'down' | 'up',
    depth = 18,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    glow = 6,
  } = {},
): void {
  if (a <= 0.01 || Math.abs(x1 - x0) < 12) return;
  const s = dir === 'down' ? 1 : -1;
  const xm = (x0 + x1) * 0.5;
  const span = Math.abs(x1 - x0);
  const r = Math.min(depth, span * 0.14);
  const yMid = y + s * depth * 0.55;
  const yTip = y + s * depth;

  // Left half: outer curl -> flat -> center cusp
  g.bezier([x0, y], [x0, yMid], [x0 + r * 0.4, yMid], [x0 + r, yMid], color, {st, a, glow});
  if (xm - r > x0 + r + 1) {
    g.line([x0 + r, yMid, xm - r, yMid], color, st, a, false, false, false, glow);
  }
  g.bezier([xm - r, yMid], [xm - r * 0.35, yMid], [xm, yMid + s * depth * 0.15], [xm, yTip], color, {st, a, glow});

  // Right half: center cusp -> flat -> outer curl
  g.bezier([xm, yTip], [xm, yMid + s * depth * 0.15], [xm + r * 0.35, yMid], [xm + r, yMid], color, {st, a, glow});
  if (x1 - r > xm + r + 1) {
    g.line([xm + r, yMid, x1 - r, yMid], color, st, a, false, false, false, glow);
  }
  g.bezier([x1 - r, yMid], [x1 - r * 0.4, yMid], [x1, yMid], [x1, y], color, {st, a, glow});
}

/** Graceful curved 3B1B Bezier pointer arc connecting a formula term directly to a geometric feature. */
export function drawCalloutArc(
  g: Stage,
  p0: Point,
  p1: Point,
  {
    bend = 0.28,
    color = P.gold as string,
    st = 2.2,
    a = 1,
    t = 1,
    arrow = true,
    dashed = false,
    glow = 6,
  } = {},
): void {
  if (a <= 0.01 || t <= 0.01) return;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const nx = -dy;
  const ny = dx;
  const c1: Point = [p0[0] + dx * 0.33 + nx * bend, p0[1] + dy * 0.33 + ny * bend];
  const c2: Point = [p0[0] + dx * 0.67 + nx * bend, p0[1] + dy * 0.67 + ny * bend];
  g.bezier(p0, c1, c2, p1, color, {st, a, t, arrow, dashed, glow});
}

// ---------------------------------------------------------------------------
// 2. 2.5D Spinning Magnetic Disk Platter & Luminous Platter Stack
// ---------------------------------------------------------------------------

/** Detailed 2.5D foreshortened magnetic disk platter with concentric bit tracks & read/write actuator arm. */
export function drawMagneticPlatter(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  {
    ry = rx * 0.56,
    color = P.cyan as string,
    accent = P.gold as string,
    spin = 0,
    flipProb = 0,
    a = 1,
    glow = 10,
    showArm = true,
    thickness = 14,
  } = {},
): void {
  if (a <= 0.01) return;

  // Lower 3D edge thickness rim (metallic depth illusion)
  const lowerRim = ellipsePts(cx, cy + thickness, rx, ry, 0, Math.PI, 36);
  g.path(lowerRim, color, 2.2, a * 0.52, false, false, glow * 0.4);
  g.line([cx - rx, cy, cx - rx, cy + thickness], color, 2.0, a * 0.55);
  g.line([cx + rx, cy, cx + rx, cy + thickness], color, 2.0, a * 0.55);

  // Subtle translucent platter surface disc (filled polygon)
  const rim = ellipsePts(cx, cy, rx, ry, 0, Math.PI * 2, 56);
  g.poly(rim, {fill: color, fillAlpha: 0.09, a, main: false});
  g.path(rim, color, 2.6, a * 0.94, true, false, glow);

  // Concentric magnetic bit-tracks with live individual magnetic bit-arc sectors!
  const trackFracs = [0.42, 0.62, 0.82];
  const sectors = 12;
  trackFracs.forEach((tf, ti) => {
    const trx = rx * tf;
    const tryy = ry * tf;
    g.path(ellipsePts(cx, cy, trx, tryy, 0, Math.PI * 2, 44), P.axis, 1.0, a * 0.35);

    for (let s = 0; s < sectors; s++) {
      const a0 = spin * (1 + ti * 0.12) + (s / sectors) * Math.PI * 2 + 0.07;
      const a1 = a0 + (Math.PI * 2) / sectors - 0.16;
      const hash = ((ti * 17 + s * 31 + 7) % 19) / 19;
      const isFlipped = flipProb > 0 && hash < flipProb;
      const isOne = (ti * 7 + s * 5) % 2 === 0;
      const segCol = isFlipped ? P.coral : isOne ? accent : color;
      const segPts = ellipsePts(cx, cy, trx, tryy, a0, a1, 8);
      g.path(segPts, segCol, isFlipped ? 4.0 : 2.6, a * (isFlipped ? 0.98 : 0.72), false, false, isFlipped ? 12 : 4);
    }
  });

  // Central spindle hub
  const hub = ellipsePts(cx, cy, rx * 0.17, ry * 0.17, 0, Math.PI * 2, 28);
  g.poly(hub, {fill: P.bg, fillAlpha: 0.92, a, main: false});
  g.path(hub, P.white, 2.0, a * 0.82, false, false, 4);
  drawGlowDot(g, cx, cy, 4.5, accent, {a: a * 0.9, glow: 8});

  // Articulated metallic read/write actuator arm sweeping onto active track
  if (showArm) {
    const pivX = cx + rx * 0.98;
    const pivY = cy + ry * 0.78;
    const tipX = cx + rx * 0.44;
    const tipY = cy + ry * 0.12;
    drawRing(g, pivX, pivY, 11, P.gloss, {st: 2.2, a: a * 0.85, glow: 4});
    g.line([pivX, pivY, tipX, tipY], P.white, 3.2, a * 0.88, false, false, false, 6);
    drawGlowDot(g, tipX, tipY, 5.5, flipProb > 0 ? P.coral : P.green, {a, glow: 14});
  }
}

/** Towering 3D stacks of glowing platter discs (replaces boring grids of flat rectangles). */
export function drawPlatterStack(
  g: Stage,
  cx: number,
  bottomY: number,
  {
    columns = 6,
    perCol = 10,
    rx = 34,
    ry = 13,
    colGap = 86,
    discStep = 28,
    color = P.coral as string,
    a = 1,
    glow = 5,
  } = {},
): void {
  if (a <= 0.01) return;
  const totalW = (columns - 1) * colGap;
  const startX = cx - totalW * 0.5;
  for (let c = 0; c < columns; c++) {
    const x = startX + c * colGap;
    for (let d = 0; d < perCol; d++) {
      const y = bottomY - d * discStep;
      const pts = ellipsePts(x, y, rx, ry, 0, Math.PI * 2, 26);
      const isTop = d === perCol - 1;
      g.poly(pts, {fill: color, fillAlpha: isTop ? 0.24 : 0.11, a, main: false});
      g.path(pts, color, isTop ? 2.0 : 1.3, a * (isTop ? 0.96 : 0.66), false, false, isTop ? glow : 0);
      if (isTop) {
        g.path(ellipsePts(x, y, rx * 0.26, ry * 0.26, 0, Math.PI * 2, 16), P.white, 1.2, a * 0.65);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Living Turbulent Channel Field & Radio Signal Waveform (replaces "Channel" boxes!)
// ---------------------------------------------------------------------------

/** Organic oscillating carrier wave + thermal jitter (Galileo radio / noisy channel). */
export function drawSignalWave(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  {
    amp = 32,
    cycles = 5,
    phase = 0,
    noiseAmp = 0,
    color = P.cyan as string,
    st = 2.6,
    a = 1,
    glow = 8,
    steps = 110,
  } = {},
): void {
  if (a <= 0.01) return;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = mix(x0, x1, u);
    const env = Math.sin(u * Math.PI);
    const base = Math.sin(u * cycles * Math.PI * 2 + phase) * amp * (0.35 + 0.65 * env);
    const jitter =
      noiseAmp > 0
        ? (Math.sin(i * 19.3 + phase * 3.1) * 0.55 + Math.cos(i * 37.7 - phase * 2.3) * 0.45) * noiseAmp * env
        : 0;
    pts.push([x, cy + base + jitter]);
  }
  g.path(pts, color, st, a, true, false, glow);
}

/** Turbulent translucent noise cloud with traveling bit orbs that visibly spark coral and flip mid-flight. */
export function drawChannelStream(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  {
    height = 140,
    phase = 0,
    a = 1,
    flipIndices = [1, 4] as readonly number[],
  } = {},
): void {
  if (a <= 0.01) return;
  const midX = (x0 + x1) * 0.5;
  const span = x1 - x0;

  // Translucent multi-strand noise waves (NO rectangular channel box!)
  drawSignalWave(g, x0 + span * 0.24, x0 + span * 0.76, cy - height * 0.22, {
    amp: 16,
    cycles: 4,
    phase: phase * 1.4,
    noiseAmp: 12,
    color: P.coral,
    st: 1.6,
    a: a * 0.48,
    glow: 6,
  });
  drawSignalWave(g, x0 + span * 0.24, x0 + span * 0.76, cy + height * 0.22, {
    amp: 16,
    cycles: 4.5,
    phase: -phase * 1.2 + 1.1,
    noiseAmp: 12,
    color: P.coral,
    st: 1.6,
    a: a * 0.48,
    glow: 6,
  });

  // Soft elliptical interference aura in center
  const aura = ellipsePts(midX, cy, span * 0.24, height * 0.54, 0, Math.PI * 2, 44);
  g.poly(aura, {fill: P.coral, fillAlpha: 0.08, a, main: false});
  g.path(aura, P.coral, 1.8, a * 0.55, false, true, 8);

  // Traveling glowing bit orbs along curved lanes
  const flipSet = new Set(flipIndices);
  const lanes = [-0.34, -0.17, 0, 0.17, 0.34];
  lanes.forEach((lf, idx) => {
    const u = ((phase * 0.16 + idx * 0.21) % 1 + 1) % 1;
    const x = mix(x0, x1, u);
    const y = cy + lf * height + Math.sin(u * Math.PI * 2 + idx) * 8;
    const flipped = flipSet.has(idx) && u > 0.52;
    const origBit = idx % 2 === 0 ? '0' : '1';
    const curBit = flipped ? (origBit === '0' ? '1' : '0') : origBit;
    const col = flipped ? P.coral : origBit === '0' ? P.cyan : P.gold;
    drawGlowDot(g, x, y, 13, col, {a: a * 0.3, glow: 12, coreRatio: 0});
    drawRing(g, x, y, 15, col, {st: 2.0, a: a * 0.9, glow: 6});
    safeText(g, curBit, x, y, 20, 'number', {color: P.white, a, font: 'mono', weight: 700});
  });
}

// ---------------------------------------------------------------------------
// 4. Rotating 3D Binary Hypercube {0,1}^3 with Hamming-1 Decoding Shells
// ---------------------------------------------------------------------------

/** Genuine 3B1B 3D geometry of Repetition Code R3: opposite codewords 000 & 111 inside Hamming-1 shells. */
export function drawHypercubeR3(
  g: Stage,
  cam: Cam3D,
  {
    a = 1,
    tShell = 1,
    tHeal = 0,
    tFail = 0,
    size = 0.85,
  } = {},
): void {
  if (a <= 0.01) return;
  const s = size;
  const verts: {bits: string; p: Vec3; weight: number}[] = [];
  for (let b0 = 0; b0 <= 1; b0++) {
    for (let b1 = 0; b1 <= 1; b1++) {
      for (let b2 = 0; b2 <= 1; b2++) {
        verts.push({
          bits: `${b0}${b1}${b2}`,
          p: [(b0 ? 1 : -1) * s, (b1 ? 1 : -1) * s, (b2 ? 1 : -1) * s],
          weight: b0 + b1 + b2,
        });
      }
    }
  }

  // Draw all 12 cube edges (subtle indigo-axis lattice)
  for (let i = 0; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) {
      const diff = (i ^ j);
      if (diff === 1 || diff === 2 || diff === 4) {
        const isZeroShell = verts[i].weight === 0 || verts[j].weight === 0;
        const isOneShell = verts[i].weight === 3 || verts[j].weight === 3;
        const col = isZeroShell ? P.cyan : isOneShell ? P.gold : P.axis;
        const edgeA = isZeroShell || isOneShell ? a * (0.28 + 0.58 * tShell) : a * 0.34;
        drawCurve3D(g, cam, [verts[i].p, verts[j].p], col, {
          st: isZeroShell || isOneShell ? 2.4 : 1.4,
          a: edgeA,
          glow: isZeroShell || isOneShell ? 6 : 0,
        });
      }
    }
  }

  // Separating Voronoi midplane triangle (connecting weight-1/2 boundary in translucent violet)
  if (tShell > 0.05) {
    const midRing: Vec3[] = [
      [s, -s * 0.05, -s],
      [s, s, -s * 0.05],
      [-s * 0.05, s, s],
      [-s, s * 0.05, s],
      [-s, -s, s * 0.05],
      [s * 0.05, -s, -s],
      [s, -s * 0.05, -s],
    ];
    drawCurve3D(g, cam, midRing, P.purple, {st: 1.8, a: a * tShell * 0.62, dashed: true, glow: 4});
  }

  // Translucent 2D projected Hamming-1 decoding halos around 000 and 111
  const p000 = cam.project(verts[0].p);
  const p111 = cam.project(verts[7].p);
  if (tShell > 0.05) {
    drawRing(g, p000.x, p000.y, 118 * ease(tShell), P.cyan, {st: 2.0, a: a * tShell * 0.42, glow: 8});
    drawRing(g, p111.x, p111.y, 118 * ease(tShell), P.gold, {st: 2.0, a: a * tShell * 0.42, glow: 8});
  }

  // Animated single-flip healing arc (000 -> 001 -> snaps back to 000 in emerald)
  if (tHeal > 0.01) {
    const v001 = verts[1].p;
    drawCurve3D(g, cam, [verts[0].p, v001], P.green, {st: 4.0, a: a * tHeal, glow: 12});
    const pt = cam.project(v001);
    drawRing(g, pt.x, pt.y, 16, P.green, {st: 2.6, a: a * tHeal, glow: 10});
  }

  // Animated double-flip trap (111 -> 010 jumps across Voronoi plane into 000's basin!)
  if (tFail > 0.01) {
    const v010 = verts[2].p; // 010 is weight-1 -> inside 000's basin!
    drawCurve3D(g, cam, [verts[7].p, v010], P.coral, {st: 4.0, a: a * tFail, dashed: true, glow: 12});
    const pt = cam.project(v010);
    drawRing(g, pt.x, pt.y, 16, P.coral, {st: 2.8, a: a * tFail, glow: 12});
  }

  // Vertices & crisp labels for the key corners (000, 111, plus 001/010 when highlighted)
  verts.forEach((v, idx) => {
    const pr = cam.project(v.p);
    const isCode = idx === 0 || idx === 7;
    const col = idx === 0 ? P.cyan : idx === 7 ? P.gold : v.weight === 1 ? P.lightCyan : P.yellow;
    drawGlowDot(g, pr.x, pr.y, isCode ? 9.5 : 5.5, col, {a: a * (isCode ? 1 : 0.82), glow: isCode ? 14 : 6});
    if (isCode) {
      const dx = idx === 0 ? -42 : 42;
      const dy = idx === 0 ? 22 : -22;
      safeText(g, v.bits, pr.x + dx, pr.y + dy, 24, 'number', {color: col, a, font: 'mono', weight: 700});
    } else if (idx === 1 && tHeal > 0.2) {
      safeText(g, '001', pr.x + 36, pr.y + 6, 20, 'number', {color: P.green, a: a * tHeal, font: 'mono', weight: 700});
    } else if (idx === 2 && tFail > 0.2) {
      safeText(g, '010', pr.x - 38, pr.y - 6, 20, 'number', {color: P.coral, a: a * tFail, font: 'mono', weight: 700});
    }
  });
}

function fillBox(g: Stage, x: number, y: number, w: number, h: number, color: string, fillAlpha: number, a = 1): void {
  if (a <= 0.01 || fillAlpha <= 0.005 || w <= 0 || h <= 0) return;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {fill: color, fillAlpha, a, st: 0, main: false},
  );
}

// ---------------------------------------------------------------------------
// 5. Genuine 3B1B Geometric Bayes Area-Slicing Square
// ---------------------------------------------------------------------------

/** Unit probability square sliced vertically by prior and horizontally by likelihood (3B1B Bayes visual proof). */
export function drawBayesAreaSquare(
  g: Stage,
  x: number,
  y: number,
  size: number,
  {
    prior1 = 0.5,
    lik0 = 0.009,
    lik1 = 0.081,
    tPrior = 1,
    tSlice = 1,
    tZoom = 0,
    a = 1,
  } = {},
): void {
  if (a <= 0.01) return;
  const w0 = size * (1 - prior1);
  const w1 = size * prior1;

  // Outer unit probability square frame
  g.rect([x, y, size, size], P.gloss, 2.0, a * 0.78, true, false, 4);

  // Subtle vertical prior split
  if (tPrior > 0.01) {
    const dimBg = mix(0.14, 0.04, ease(tSlice));
    fillBox(g, x, y, w0, size, P.coral, dimBg, a * tPrior);
    fillBox(g, x + w0, y, w1, size, P.green, dimBg, a * tPrior);
    g.line([x + w0, y, x + w0, y + size], P.white, 2.0, a * tPrior * 0.75, false, false, true);

    safeText(g, 's = 0', x + w0 * 0.5, y - 28, 22, 'anchor', {color: P.coral, a: a * tPrior, weight: 700});
    safeText(g, 's = 1', x + w0 + w1 * 0.5, y - 28, 22, 'anchor', {color: P.green, a: a * tPrior, weight: 700});
  }

  // Horizontal likelihood strips at bottom of each column (scaled up visibly by zoom so 9:1 pops!)
  if (tSlice > 0.01) {
    const scaleBoost = mix(5.5, 9.2, ease(tZoom));
    const h0 = Math.min(size * 0.92, size * lik0 * scaleBoost) * ease(tSlice);
    const h1 = Math.min(size * 0.92, size * lik1 * scaleBoost) * ease(tSlice);

    // Surviving posterior area for s=0 (small coral strip)
    fillBox(g, x + 2, y + size - h0, w0 - 4, h0, P.coral, 0.42, a);
    g.rect([x + 2, y + size - h0, w0 - 4, h0], P.coral, 2.4, a * 0.96, true, false, 8);

    // Surviving posterior area for s=1 (9x taller glowing emerald tower!)
    fillBox(g, x + w0 + 2, y + size - h1, w1 - 4, h1, P.green, 0.36, a);
    g.rect([x + w0 + 2, y + size - h1, w1 - 4, h1], P.green, 2.6, a * 0.98, true, false, 10);

    // Clean interior labels once settled
    if (h1 > 60) {
      safeText(g, '90%', x + w0 + w1 * 0.5, y + size - h1 * 0.5, 34, 'anchor', {
        color: P.white,
        a: a * tSlice,
        weight: 700,
      });
    }
    safeText(g, '10%', x + w0 * 0.5, y + size - h0 - 26, 24, 'anchor', {
      color: P.coral,
      a: a * tSlice,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// 6. Live Binary Image Noise Mosaic (MacKay Fig. 1.5 & Fig. 1.17!)
// ---------------------------------------------------------------------------

/** Deterministic 20x20 recognizable mathematical Sigma glyph transmitted through a noisy BSC. */
export function drawBitMosaic(
  g: Stage,
  x: number,
  y: number,
  cell: number,
  {
    noiseRate = 0.1,
    correlated = false,
    a = 1,
    seed = 7,
  } = {},
): void {
  if (a <= 0.01) return;
  const N = 20;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const inTop = r >= 2 && r <= 4 && c >= 3 && c <= 16;
      const inBot = r >= 15 && r <= 17 && c >= 3 && c <= 16;
      const diag1 = r >= 4 && r <= 10 && Math.abs(c - (3 + (r - 4) * 1.15)) <= 1.25;
      const diag2 = r >= 10 && r <= 16 && Math.abs(c - (3 + (16 - r) * 1.15)) <= 1.25;
      const orig = inTop || inBot || diag1 || diag2 ? 1 : 0;

      const idx = r * N + c;
      const key = correlated ? Math.floor(idx / 3) * 37 + seed * 13 : idx * 73 + seed * 29;
      const h = ((Math.sin(key * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const flipped = noiseRate > 0 && h < noiseRate;
      const val = flipped ? 1 - orig : orig;

      const px = x + c * cell;
      const py = y + r * cell;
      if (flipped) {
        fillBox(g, px, py, cell - 1.5, cell - 1.5, P.coral, 0.92, a);
      } else if (val === 1) {
        fillBox(g, px, py, cell - 1.5, cell - 1.5, P.cyan, 0.85, a);
      } else {
        fillBox(g, px, py, cell - 1.5, cell - 1.5, P.axis, 0.16, a);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 7. Glowing Probability-Mass Histogram (Binomial Distributions)
// ---------------------------------------------------------------------------

/** Smooth vertical bar histogram on a 2D Axes2D with glowing threshold tail shading. */
export function drawHistogram(
  g: Stage,
  ax: Axes2D,
  bars: readonly {x: number; h: number; color: string; glow?: number}[],
  {a = 1, widthFrac = 0.72, t = 1} = {},
): void {
  if (a <= 0.01 || bars.length === 0) return;
  const stepPx = bars.length > 1 ? Math.abs(ax.px(bars[1].x) - ax.px(bars[0].x)) : 14;
  const bw = Math.max(2.5, stepPx * widthFrac);
  const yBase = ax.py(ax.yRange[0]);

  bars.forEach((bar, i) => {
    const prog = ease(clamp(t * 1.4 - (i / Math.max(1, bars.length)) * 0.35));
    if (prog <= 0.01) return;
    const sx = ax.px(bar.x) - bw * 0.5;
    const sy = ax.py(bar.h * prog);
    const bh = Math.max(1.5, yBase - sy);
    fillBox(g, sx, sy, bw, bh, bar.color, 0.72, a);
    if ((bar.glow ?? 0) > 0) {
      g.rect([sx, sy, bw, bh], bar.color, 1.2, a * 0.95, true, false, bar.glow);
    }
  });
}

// ---------------------------------------------------------------------------
// 8. Hamming (7,4) 16-Codeword Perfect Sphere-Packing Constellation
// ---------------------------------------------------------------------------

/** 16 golden codeword stars each surrounded by its 7-neighbor Voronoi Hamming-1 halo (16 x 8 = 128 = 2^7). */
export function drawCodewordConstellation(
  g: Stage,
  cx: number,
  cy: number,
  radius: number,
  {a = 1, t = 1, activeIdx = 0} = {},
): void {
  if (a <= 0.01) return;
  // Subtle outer ambient 7D projection circle
  drawRing(g, cx, cy, radius * 1.18, P.axis, {st: 1.2, a: a * 0.35, glow: 0});

  const count = 16;
  for (let i = 0; i < count; i++) {
    const prog = ease(clamp(t * 1.5 - (i / count) * 0.45));
    if (prog <= 0.01) continue;
    const ringR = i < 4 ? radius * 0.42 : radius * 0.94;
    const ang = (i < 4 ? (i / 4) * Math.PI * 2 + 0.4 : ((i - 4) / 12) * Math.PI * 2) - Math.PI * 0.5;
    const px = cx + Math.cos(ang) * ringR;
    const py = cy + Math.sin(ang) * ringR;
    const isAct = i === activeIdx;
    const haloR = (isAct ? 30 : 22) * prog;
    const col = isAct ? P.gold : P.cyan;

    // Translucent Hamming-1 Voronoi sphere halo + 7 tiny 1-flip neighbor satellites
    drawRing(g, px, py, haloR, col, {st: isAct ? 2.2 : 1.3, a: a * (isAct ? 0.85 : 0.4), glow: isAct ? 8 : 3});
    for (let k = 0; k < 7; k++) {
      const ka = (k / 7) * Math.PI * 2 + i * 0.3;
      const sx = px + Math.cos(ka) * haloR * 0.68;
      const sy = py + Math.sin(ka) * haloR * 0.68;
      g.dot(sx, sy, isAct ? 2.6 : 1.7, isAct ? P.lightCyan : P.gloss, a * prog * (isAct ? 0.85 : 0.42));
    }
    drawGlowDot(g, px, py, isAct ? 6.5 : 4.2, isAct ? P.gold : P.green, {a: a * prog, glow: isAct ? 14 : 6});
  }
}
