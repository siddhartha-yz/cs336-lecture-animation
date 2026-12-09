// Stanford CS229 L10 · Act 2 (Convergence, NP-Hardness, Local Minima & K-Means++)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO Chinese characters on canvas; pure math notation + ultra-sparse 1-3 word EN labels.
//   2) ZERO jitter: locked 2D camera, zero idle sine wobble in settled windows (60-frame maxDelta = 0).
//   3) ZERO clutter: no PPT headers, no bottom banners, no g.glass(), no bilingualAnchor(), no paper plates in Act 2.
//   4) Strict y <= 855 safe zone (y = 890..1080 clear for subtitles; s14 (960, 831) clear for 180f gold countdown).
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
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
  drawRing,
  on,
  onAt,
  safeText,
  windowAt,
} from '../../kit';
import {type Bounds, Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  S11_AMBIGUOUS,
  S11_SCATTERED,
  S12_CENTROIDS,
  S12_CLUSTERS,
  S13_POINTS,
  S14_DESCENT_PATH,
  S16_BAD,
  S16_DATA,
  S16_GOOD,
  S17_INIT_A_PATH,
  S17_INIT_B_PATH,
  S17_STREAMLINES_A,
  S17_STREAMLINES_B,
  S18_RUNS,
  S19_CLOUDS,
  S19_SEED_INDICES,
  S20_INNER_RING,
  S20_OUTER_RING,
  basinSurface,
  distortionSurface,
  minDistSqToSeeds,
  type Pt2,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

const CLUSTER_COLORS = [P.cyan, P.coral, P.green, P.purple] as const;

// ---------------------------------------------------------------------------
// Local Pure-Geometry Helpers (100% PALETTE compliant, floating-point smooth)
// ---------------------------------------------------------------------------

/** Smoothly sample a partial polyline from `pts` up to continuous fraction `u` in [0, 1]. */
function samplePolyline3D(pts: readonly Vec3[], u: number): Vec3[] {
  const f = clamp(u);
  if (f <= 0.002 || pts.length < 2) return [];
  const exact = f * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(exact));
  const rem = exact - idx;
  const out: Vec3[] = pts.slice(0, idx + 1);
  const a = pts[idx];
  const b = pts[idx + 1];
  out.push([mix(a[0], b[0], rem), mix(a[1], b[1], rem), mix(a[2], b[2], rem)]);
  return out;
}

function pointOnPolyline3D(pts: readonly Vec3[], u: number): Vec3 {
  const f = clamp(u);
  const exact = f * (pts.length - 1);
  const idx = Math.min(pts.length - 2, Math.floor(exact));
  const rem = exact - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return [mix(a[0], b[0], rem), mix(a[1], b[1], rem), mix(a[2], b[2], rem)];
}

/** Smoothly draw a glowing centroid marker (cross + crisp outer ring). */
function drawCentroid(
  g: Stage,
  x: number,
  y: number,
  color: string,
  a: number,
  {r = 12, glow = 10, locked = 0, main = false}: {r?: number; glow?: number; locked?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  drawRing(g, x, y, r, color, {st: 2.8, a, glow, main});
  drawCross(g, x, y, r * 0.68, P.white, {st: 2.6, a: a * 0.96, glow: glow * 0.5});
  if (locked > 0.01) {
    drawRing(g, x, y, r + 9, P.gold, {st: 2.2, a: a * locked * 0.92, glow: 8 * locked});
    drawRing(g, x, y, r + 15, P.gold, {st: 1.4, a: a * locked * 0.55, glow: 0});
  }
}

/** Smoothly draw a translucent filled circle polygon (e.g., radial probability halo). */
function drawDisc(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {fillAlpha = 0.22, line, st = 1.4, a = 1, glow = 0, segs = 28, main = false}: {
    fillAlpha?: number;
    line?: string;
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.6) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill: color, line, st, a, fillAlpha, glow, main});
}

/** Smoothly clip a line perpendicular bisector between two points to a rectangle. */
function drawBisectorInBox(
  g: Stage,
  p1: Point,
  p2: Point,
  box: Bounds,
  color: string,
  a: number,
  st = 2.0,
  dashed = true,
): void {
  if (a <= 0.005) return;
  const mx = (p1[0] + p2[0]) * 0.5;
  const my = (p1[1] + p2[1]) * 0.5;
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return;
  // Direction perpendicular to (dx, dy)
  const vx = -dy / len;
  const vy = dx / len;
  const [x0, y0, w, h] = box;
  const x1 = x0 + w;
  const y1 = y0 + h;

  // Parametric clip t in [tMin, tMax]
  let tMin = -1e5;
  let tMax = 1e5;
  const clipAxis = (origin: number, dir: number, lo: number, hi: number) => {
    if (Math.abs(dir) < 1e-6) {
      if (origin < lo || origin > hi) {
        tMin = 1;
        tMax = -1;
      }
      return;
    }
    const ta = (lo - origin) / dir;
    const tb = (hi - origin) / dir;
    tMin = Math.max(tMin, Math.min(ta, tb));
    tMax = Math.min(tMax, Math.max(ta, tb));
  };
  clipAxis(mx, vx, x0, x1);
  clipAxis(my, vy, y0, y1);
  if (tMax <= tMin + 2) return;
  g.line([mx + vx * tMin, my + vy * tMin, mx + vx * tMax, my + vy * tMax], color, st, a, false, false, dashed);
}

/** Draw an open 3B1B L-shaped 2D coordinate stage (zero closed wireframe box). */
function drawOpenAxesBox(
  g: Stage,
  box: Bounds,
  a: number,
  {color = P.axis, st = 1.8, arrow = true, main = true}: {color?: string; st?: number; arrow?: boolean; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const [x, y, w, h] = box;
  g.line([x, y + h, x + w, y + h], color, st, a, arrow, main);
  g.line([x, y + h, x, y], color, st, a, arrow, main);
}

/** Map normalized [-1, 1] x [-1, 1] coordinates into a screen box (y-up -> screen y-down). */
function boxMap(box: Bounds, p: Pt2): Point {
  const [x, y, w, h] = box;
  return [x + (p[0] * 0.5 + 0.5) * w, y + (0.5 - p[1] * 0.5) * h];
}

/** Interpolate centroid trajectory across steps smoothly. */
function interpCentroids(
  initMus: readonly Pt2[],
  history: readonly {mus: readonly Pt2[]; assigns: number[]; J: number}[],
  progress: number,
): Pt2[] {
  const u = clamp(progress);
  const stages = [initMus, ...history.map((h) => h.mus)];
  const exact = u * (stages.length - 1);
  const idx = Math.min(stages.length - 2, Math.floor(exact));
  const rem = ease(exact - idx);
  return stages[idx].map((m0, j) => {
    const m1 = stages[idx + 1][j];
    return [mix(m0[0], m1[0], rem), mix(m0[1], m1[1], rem)] as const;
  });
}

// ===========================================================================
// s11 (2943f): Finite Partition Cycle Worry vs Scattered Cloud Boundary Tug
// ===========================================================================
function s11(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTheory = on(b, 'theory', 44);
  const tFinite = on(b, 'finite', 48);
  const tCycle = on(b, 'cycle', 48);
  const tScat = on(b, 'scattered', 48);
  const tTug = on(b, 'tugging', 48);
  const tBeneath = on(b, 'beneath', 44);

  // Subtle vertical stage divider (always rock-solid)
  const divA = intro * mix(0.2, 0.45, Math.max(tFinite, tScat));
  g.line([960, 128, 960, 772], P.axis, 1.5, divA, false, false, true);

  // -------------------------------------------------------------------------
  // LEFT STAGE: Finite Partition State Ring + Oscillation Cycle Loop
  // -------------------------------------------------------------------------
  const lcx = 490;
  const lcy = 448;
  const ringR = 224;
  const leftA = intro * mix(0.45, 1.0, Math.max(tTheory * 0.5, tFinite));

  // Main outer subtle ring guide (contributes to balanced main apparatus width/height)
  drawRing(g, lcx, lcy, ringR, P.axis, {st: 1.8, a: leftA * 0.55, glow: 0, main: true});

  const N_STATES = 8;
  const statePts: Point[] = Array.from({length: N_STATES}, (_, i) => {
    const ang = -Math.PI * 0.5 + (i / N_STATES) * Math.PI * 2;
    return [lcx + Math.cos(ang) * ringR, lcy + Math.sin(ang) * ringR];
  });

  // Subtle directed transitions around the finite state ring
  for (let i = 0; i < N_STATES; i++) {
    const p0 = statePts[i];
    const p1 = statePts[(i + 1) % N_STATES];
    const nodeT = ease((tFinite * 1.35 - i * 0.08) / 0.45);
    const segA = leftA * mix(0.22, 0.55, nodeT);
    g.line([p0[0], p0[1], p1[0], p1[1]], P.blue, 1.6, segA, false, false);
  }

  // Draw the 8 discrete partition nodes (nodes 2 and 6 become the oscillating pair A <-> B)
  for (let i = 0; i < N_STATES; i++) {
    const [sx, sy] = statePts[i];
    const isPair = i === 2 || i === 6;
    const baseA = leftA * mix(0.35, 0.92, tFinite);
    const [cBase, cHot] = crossfade(isPair ? tCycle : 0);
    if (cBase > 0.01) {
      drawDisc(g, sx, sy, 22, P.blue, {fillAlpha: 0.16, line: P.cyan, st: 2.0, a: baseA * cBase, main: i === 0 || i === 4});
      drawGlowDot(g, sx, sy, 5.5, P.lightCyan, {a: baseA * cBase, glow: 6});
    }
    if (cHot > 0.01) {
      const hotColor = i === 6 ? P.cyan : P.coral;
      drawDisc(g, sx, sy, 28, hotColor, {fillAlpha: 0.24, line: hotColor, st: 2.8, a: baseA * cHot, glow: 10, main: true});
      drawGlowDot(g, sx, sy, 7.5, P.white, {a: baseA * cHot, glow: 10});
    }
  }

  // Twin curved dashed oscillation cycle loop between State A (index 6, left) and State B (index 2, right)
  if (tCycle > 0.005) {
    const pA = statePts[6];
    const pB = statePts[2];
    const topC1: Point = [lcx - 110, lcy - 122];
    const topC2: Point = [lcx + 110, lcy - 122];
    const botC1: Point = [lcx + 110, lcy + 122];
    const botC2: Point = [lcx - 110, lcy + 122];

    g.bezier([pA[0] + 28, pA[1] - 10], topC1, topC2, [pB[0] - 28, pB[1] - 10], P.gold, {
      st: 3.0,
      a: tCycle * 0.92,
      t: tCycle,
      arrow: true,
      dashed: true,
      glow: 10,
      main: true,
    });
    g.bezier([pB[0] - 28, pB[1] + 10], botC1, botC2, [pA[0] + 28, pA[1] + 10], P.coral, {
      st: 3.0,
      a: tCycle * 0.92,
      t: ease((tCycle - 0.15) / 0.85),
      arrow: true,
      dashed: true,
      glow: 10,
      main: true,
    });

    // Smooth finite-window traveling cycle bead (runs during [1390..1920], then settles cleanly at apex!)
    const travelU = ease((b.frame - 1400) / 480);
    const theta = travelU * Math.PI * 4.5; // 2.25 loops -> settles cleanly at top apex (sin=-1, cos=0)
    const bx = lcx + Math.cos(theta) * 145;
    const by = lcy + Math.sin(theta) * 86;
    drawGlowDot(g, bx, by, 7.2, P.gold, {a: tCycle * 0.95, glow: 12});

    safeText(g, 'Cycle', lcx, lcy, 25, 'anchor', {
      color: P.gold,
      a: tCycle * 0.95,
      weight: 700,
    });
  }

  // Left top formula & bottom sparse label
  const wKn = on(b, 'finite', 48);
  if (wKn > 0.005) {
    g.tex(`|\\mathcal{P}| \\le \\textcolor{${P.cyan}}{k^n}`, lcx, 108, 36, 'formula', {
      a: clamp(wKn * 1.4),
      write: wKn,
      glow: 8,
    });
  }
  safeText(g, 'Finite States', lcx, 796, 26, 'anchor', {
    color: P.cyan,
    a: leftA * 0.95,
    weight: 700,
  });

  // -------------------------------------------------------------------------
  // RIGHT STAGE: Wildly Scattered Cloud + Centroids Tugging over Edge Points
  // -------------------------------------------------------------------------
  const rBox: Bounds = [1045, 190, 745, 520];
  const rightA = intro * mix(0.32, 1.0, tScat);

  // Subtle coordinate frame for the right stage (main: true guarantees balanced full-canvas framing)
  g.line([rBox[0], rBox[1] + rBox[3], rBox[0] + rBox[2], rBox[1] + rBox[3]], P.axis, 1.8, rightA * 0.55, false, true);
  g.line([rBox[0], rBox[1], rBox[0], rBox[1] + rBox[3]], P.axis, 1.8, rightA * 0.55, false, true);

  // Smooth finite-window tug oscillation: rocks during [2232..2620], settles cleanly at 0 for [2640..2943] (maxDelta=0!)
  const tugEnv = windowAt(b, 2232, 2640, 48, 84);
  const tugPhase = Math.sin(((b.frame - 2232) / 105) * Math.PI * 2) * tugEnv;

  const mu1Norm: Pt2 = [-0.46 + 0.08 * tugPhase, 0.05 + 0.04 * tugPhase];
  const mu2Norm: Pt2 = [0.46 + 0.08 * tugPhase, -0.05 - 0.04 * tugPhase];
  const pMu1 = boxMap(rBox, mu1Norm);
  const pMu2 = boxMap(rBox, mu2Norm);

  // Dashed moving perpendicular bisector
  drawBisectorInBox(g, pMu1, pMu2, rBox, P.gold, rightA * mix(0.35, 0.85, tTug), 2.2, true);

  // 42 background scattered points colored by nearest centroid
  for (const pt of S11_SCATTERED) {
    const [sx, sy] = boxMap(rBox, pt);
    const isLeft = pt[0] < 0;
    const col = isLeft ? P.cyan : P.coral;
    drawGlowDot(g, sx, sy, 5.0, col, {a: rightA * 0.82, glow: 5});
  }

  // 3 ambiguous central boundary points tugged back and forth
  const tugHighlight = rightA * mix(0.45, 1.0, tTug);
  for (let i = 0; i < S11_AMBIGUOUS.length; i++) {
    const pt = S11_AMBIGUOUS[i];
    const [sx, sy] = boxMap(rBox, pt);
    const pullRight = clamp(0.5 + 0.5 * Math.sin(((b.frame - 2232) / 105) * Math.PI * 2 + i * 1.1) * tugEnv);
    const [aL, aR] = crossfade(pullRight);
    // Dual glowing tethers showing ambiguous tug between mu1 and mu2
    g.line([sx, sy, pMu1[0], pMu1[1]], P.cyan, 2.4, tugHighlight * (0.3 + 0.65 * aL), false, false, true, 6 * aL);
    g.line([sx, sy, pMu2[0], pMu2[1]], P.coral, 2.4, tugHighlight * (0.3 + 0.65 * aR), false, false, true, 6 * aR);
    drawRing(g, sx, sy, 14, P.gold, {st: 2.2, a: tugHighlight * 0.9, glow: 10});
    drawGlowDot(g, sx, sy, 6.4, P.gold, {a: tugHighlight, glow: 10});
  }

  // Two centroids mu_1 and mu_2
  drawCentroid(g, pMu1[0], pMu1[1], P.cyan, rightA, {r: 13, glow: 12, main: true});
  drawCentroid(g, pMu2[0], pMu2[1], P.coral, rightA, {r: 13, glow: 12, main: true});

  // Right top formula & bottom sparse label
  const wMu = on(b, 'scattered', 44);
  if (wMu > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1} \\leftrightarrow \\textcolor{${P.coral}}{\\mu_2}`, 1418, 108, 36, 'formula', {
      a: clamp(wMu * 1.4),
      write: wMu,
      glow: 8,
    });
  }
  safeText(g, 'Scattered Cloud', 1418, 796, 26, 'anchor', {
    color: P.coral,
    a: rightA * 0.95,
    weight: 700,
  });

  // Subtle golden "beneath the surface" base beam at end of scene (settles by f=2852)
  if (tBeneath > 0.005) {
    g.line([240, 842, 1680, 842], P.gold, 2.2, tBeneath * 0.55, false, false, false, 8);
  }
}

// ===========================================================================
// s12 (2879f): Distortion Function J(c, mu) + Luminous Residuals & Scalar Meter
// ===========================================================================
function s12(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wEq = on(b, 'writeJ', 54);
  const tSq = on(b, 'squared', 48);
  const tFocus = on(b, 'focus', 44);
  const tTotal = on(b, 'totalError', 52);
  const tBlocks = on(b, 'twoBlocks', 48);
  const tCent = on(b, 'centroids', 48);
  const tOpt = on(b, 'optimizing', 30);

  // Top centerpiece single-call g.tex equation
  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{J}(\\textcolor{${P.cyan}}{c}, \\textcolor{${P.coral}}{\\mu}) = \\sum_{i=1}^{n} \\left\\| x^{(i)} - \\textcolor{${P.coral}}{\\mu}_{\\textcolor{${P.cyan}}{c^{(i)}}} \\right\\|^2`, 960, 104, 40, 'formula', {
      a: clamp(wEq * 1.5),
      write: wEq,
      glow: 10,
    });
  }

  // Left-center 2D Cluster Stage
  const box: Bounds = [130, 210, 1080, 560];
  g.line([box[0], box[1] + box[3], box[0] + box[2], box[1] + box[3]], P.axis, 2.0, intro * 0.65, true, true);
  g.line([box[0], box[1] + box[3], box[0], box[1]], P.axis, 2.0, intro * 0.65, true, true);

  // Subtle centroid refinement at the end ("secretly optimizing it")
  const shrink = 1 - 0.14 * tOpt;
  const centScreen: Point[] = S12_CENTROIDS.map((c) => boxMap(box, c));

  // Highlight weights for discrete c vs continuous mu blocks
  const cBlockBoost = tBlocks * (1 - tCent * 0.55);
  const muBlockBoost = tCent;

  // Draw residual lines, squared-length glow halos, and data points
  const focusIdx = 3; // One clean point in cluster 0 for x^(i) -> mu_c^(i) spotlight
  S12_CLUSTERS.forEach((pt, idx) => {
    const c = S12_CENTROIDS[pt.cluster];
    const pCur: Pt2 = [mix(c[0], pt.x, shrink), mix(c[1], pt.y, shrink)];
    const [sx, sy] = boxMap(box, pCur);
    const [mx, my] = centScreen[pt.cluster];
    const col = CLUSTER_COLORS[pt.cluster];
    const isFocus = idx === focusIdx;

    // Residual segment
    const segA = intro * mix(0.28, 0.85, tSq) * (1 + 0.15 * cBlockBoost);
    g.line(
      [sx, sy, mx, my],
      isFocus && tFocus > 0.2 ? P.gold : col,
      isFocus && tFocus > 0.2 ? 3.2 : 1.7,
      clamp(segA),
      false,
      false,
      false,
      isFocus ? 10 * tFocus : 4 * tSq,
    );

    // Subtle squared-length halo (area proportional to ||x - mu||^2)
    if (tSq > 0.01) {
      const distPx = Math.hypot(sx - mx, sy - my);
      const haloR = clamp(distPx / 180) * 26 + 5;
      drawDisc(g, (sx + mx) * 0.5, (sy + my) * 0.5, haloR, isFocus ? P.gold : col, {
        fillAlpha: isFocus ? 0.22 * tFocus + 0.08 : 0.08,
        a: tSq * 0.85,
      });
    }

    drawGlowDot(g, sx, sy, isFocus ? 7.2 : 5.4, isFocus && tFocus > 0.3 ? P.gold : col, {
      a: intro * 0.96,
      glow: isFocus ? 12 * tFocus + 4 : 6,
    });
  });

  // Exemplary x^(i) label at focus
  if (tFocus > 0.01) {
    const fpt = S12_CLUSTERS[focusIdx];
    const fc = S12_CENTROIDS[fpt.cluster];
    const [fx, fy] = boxMap(box, [mix(fc[0], fpt.x, shrink), mix(fc[1], fpt.y, shrink)]);
    g.tex(`x^{(i)}`, fx - 34, fy - 24, 24, 'formula', {
      color: P.gold,
      a: tFocus * (1 - tBlocks * 0.65),
    });
  }

  // Three cluster centroids
  centScreen.forEach(([mx, my], j) => {
    const col = CLUSTER_COLORS[j];
    drawCentroid(g, mx, my, col, intro, {
      r: 13 + 3 * muBlockBoost,
      glow: 10 + 8 * muBlockBoost,
      locked: muBlockBoost,
      main: true,
    });
    g.tex(`\\mu_${j + 1}`, mx + 34, my - 28, 24, 'formula', {
      color: muBlockBoost > 0.3 ? P.gold : col,
      a: intro * 0.92,
    });
  });

  // -------------------------------------------------------------------------
  // RIGHT STAGE: Streaming Ribbons -> Glowing Vertical Distortion Meter J(c, mu)
  // -------------------------------------------------------------------------
  const meterX = 1525;
  const meterW = 112;
  const meterTop = 250;
  const meterBot = 740;
  const meterH = meterBot - meterTop;
  const meterA = intro * mix(0.35, 1.0, tTotal);

  // Converging luminous bezier streams sorted top-to-bottom (zero crossing ribbons!)
  const meterTargetY = [meterBot - 95, (meterTop + meterBot) * 0.5, meterTop + 95] as const;
  if (tTotal > 0.01) {
    centScreen.forEach(([mx, my], j) => {
      const col = CLUSTER_COLORS[j];
      const ty = meterTargetY[j];
      g.bezier([mx + 24, my], [mix(mx, meterX, 0.52), my], [meterX - 115, ty], [meterX - 12, ty], col, {
        st: 2.2,
        a: tTotal * 0.72,
        t: tTotal,
        arrow: true,
        glow: 6,
        main: false,
      });
    });
  }

  // Meter frame & glowing fill bar
  g.rect([meterX, meterTop, meterW, meterH], P.axis, 2.0, meterA * 0.85, true);
  const fillFrac = mix(0.18, 0.76, tTotal) * mix(1.0, 0.82, tOpt);
  const barH = meterH * fillFrac;
  g.gradRect([meterX + 8, meterBot - barH, meterW - 16, barH], P.coral, P.gold, {
    dir: 'y',
    line: P.gold,
    st: 1.8,
    a: meterA * 0.94,
    glow: 12 * tTotal,
    main: true,
  });

  // Meter top math label & bottom sparse EN label
  g.tex(`\\textcolor{${P.gold}}{J(c, \\mu)}`, meterX + meterW * 0.5, 212, 28, 'formula', {
    a: meterA * 0.96,
  });
  safeText(g, 'Distortion', meterX + meterW * 0.5, 796, 26, 'anchor', {
    color: P.gold,
    a: meterA * 0.96,
    weight: 700,
  });

  // Two-block indicator formulas cleanly spaced below the 2D stage (y = 815)
  if (tBlocks > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{c} \\in \\{1,\\dots,k\\}^n`, 430, 818, 25, 'formula', {
      a: tBlocks * 0.95,
    });
  }
  if (tCent > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\mu_1, \\dots, \\mu_k} \\in \\mathbb{R}^d`, 910, 818, 25, 'formula', {
      a: tCent * 0.95,
    });
  }
}

// ===========================================================================
// s13 (2855f): Split-Phase Coordinate Descent (Fix mu -> Fix c -> nabla J = 0)
// ===========================================================================
function s13(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAssign = on(b, 'assignStep', 46);
  const tDecouple = on(b, 'decouples', 56);
  const tFocus = on(b, 'focus', 44);
  const tFixC = on(b, 'fixC', 48);
  const tDiff = on(b, 'diffJ', 64);
  const wGrad = on(b, 'gradZero', 52);
  const tMean = on(b, 'meanSol', 48);

  // Subtle vertical split line
  g.line([960, 118, 960, 804], P.axis, 1.5, intro * 0.42, false, false, true);

  // -------------------------------------------------------------------------
  // LEFT HALF: Fix mu (Lock rings) + Flipping Points + Step-Function J Plot
  // -------------------------------------------------------------------------
  const lA = intro * mix(0.45, 1.0, tAssign);
  g.tex(`\\text{Fix } \\textcolor{${P.gold}}{\\mu}`, 495, 92, 34, 'formula', {
    a: lA * 0.96,
    write: on(b, 'assignStep', 40),
  });

  const cBox: Bounds = [110, 148, 770, 355];
  drawOpenAxesBox(g, cBox, lA * 0.58, {st: 1.8, arrow: true, main: true});

  const mu0 = boxMap(cBox, [-0.54, 0.02]);
  const mu1 = boxMap(cBox, [0.54, -0.02]);

  // Draw points & flipping residual segments (smooth crossfade!)
  S13_POINTS.forEach((pt, idx) => {
    const [sx, sy] = boxMap(cBox, [pt.x, pt.y]);
    const flips = pt.initC !== pt.optC;
    const flipT = flips ? ease((tDecouple * 1.3 - (idx % 6) * 0.08) / 0.55) : 0;
    const [aOld, aNew] = crossfade(flipT);

    const oldCol = pt.initC === 0 ? P.cyan : P.coral;
    const newCol = pt.optC === 0 ? P.cyan : P.coral;
    const oldMu = pt.initC === 0 ? mu0 : mu1;
    const newMu = pt.optC === 0 ? mu0 : mu1;

    if (aOld > 0.01) {
      g.line([sx, sy, oldMu[0], oldMu[1]], oldCol, flips ? 2.4 : 1.5, lA * aOld * (flips ? 0.85 : 0.48), false, false, flips);
      drawGlowDot(g, sx, sy, flips ? 6.2 : 4.8, oldCol, {a: lA * aOld, glow: flips ? 9 : 4});
    }
    if (flips && aNew > 0.01) {
      g.line([sx, sy, newMu[0], newMu[1]], newCol, 2.6, lA * aNew * 0.92, false, false, false, 8 * aNew);
      drawGlowDot(g, sx, sy, 6.4, newCol, {a: lA * aNew, glow: 10});
    }
  });

  // Frozen centroids with crisp golden lock rings
  drawCentroid(g, mu0[0], mu0[1], P.cyan, lA, {r: 12, glow: 10, locked: tAssign, main: true});
  drawCentroid(g, mu1[0], mu1[1], P.coral, lA, {r: 12, glow: 10, locked: tAssign, main: true});

  // Lower-left Step-Function Plot of J dropping monotonically
  const jAx = createAxes2D({
    x0: 148,
    y0: 760,
    x1: 855,
    y1: 556,
    xRange: [0, 3],
    yRange: [0, 10],
  });
  drawAxes2D(g, jAx, {
    a: lA * 0.9,
    xTicks: [0, 1, 2, 3],
    yTicks: [0, 5, 10],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`J`, 148, 526, 24, 'formula', {color: P.gold, a: lA * 0.95});

  // Progressive 2-stair drop: step 1 drops on focus (Fix mu), step 2 drops on meanSol (Fix c)
  const drop1 = tFocus;
  const drop2 = tMean;
  const sPts: Point[] = [
    [jAx.px(0), jAx.py(8.6)],
    [jAx.px(0.95), jAx.py(8.6)],
  ];
  if (drop1 > 0.01) {
    sPts.push([jAx.px(0.95), jAx.py(mix(8.6, 5.4, drop1))]);
    sPts.push([jAx.px(mix(0.95, 1.95, drop1)), jAx.py(mix(8.6, 5.4, drop1))]);
  }
  if (drop2 > 0.01) {
    sPts.push([jAx.px(1.95), jAx.py(mix(5.4, 2.8, drop2))]);
    sPts.push([jAx.px(mix(1.95, 2.85, drop2)), jAx.py(mix(5.4, 2.8, drop2))]);
  }
  g.path(sPts, P.gold, 3.4, lA, true, false, 10);
  drawGlowDot(g, sPts[sPts.length - 1][0], sPts[sPts.length - 1][1], 6.4, P.white, {a: lA, glow: 10});

  // -------------------------------------------------------------------------
  // RIGHT HALF: Fix c + 1D Quadratic Parabola J(mu_j) -> Zero-Gradient Vertex
  // -------------------------------------------------------------------------
  const rA = intro * mix(0.28, 1.0, tFixC);
  g.tex(`\\text{Fix } \\textcolor{${P.cyan}}{c}`, 1425, 92, 34, 'formula', {
    a: rA * 0.96,
    write: on(b, 'fixC', 40),
  });

  const pAx = createAxes2D({
    x0: 1065,
    y0: 610,
    x1: 1800,
    y1: 188,
    xRange: [-2.4, 2.4],
    yRange: [0, 6.2],
  });
  drawAxes2D(g, pAx, {
    a: rA * 0.92,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [0, 2, 4, 6],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`\\mu_j`, 1812, 646, 24, 'formula', {color: P.cyan, a: rA * 0.92});
  g.tex(`J(\\mu_j)`, 1118, 174, 24, 'formula', {color: P.gold, a: rA * 0.92});

  // Convex quadratic parabola: J(mu) = 0.85 * (mu - 0.15)^2 + 1.15
  const muStar = 0.15;
  const quadFn = (u: number) => 0.85 * (u - muStar) ** 2 + 1.15;
  const quadDeriv = (u: number) => 1.7 * (u - muStar);

  drawCurve2D(g, pAx, quadFn, {
    color: P.cyan,
    st: 3.8,
    a: rA,
    t: mix(0.35, 1.0, tFixC),
    glow: 12,
    main: true,
  });

  // Sliding centroid bead + tangent beam descending from mu_old = -1.65 straight to vertex muStar
  const slideT = clamp(0.68 * tDiff + 0.32 * tMean);
  const curMu = mix(-1.65, muStar, slideT);
  const curJ = quadFn(curMu);
  const slope = quadDeriv(curMu);

  const bx = pAx.px(curMu);
  const by = pAx.py(curJ);

  // Tangent line segment in data coordinates
  const du = 0.88;
  const tx0 = pAx.px(curMu - du);
  const ty0 = pAx.py(curJ - slope * du);
  const tx1 = pAx.px(curMu + du);
  const ty1 = pAx.py(curJ + slope * du);

  const [tCoral, tGreen] = crossfade(ease((slideT - 0.72) / 0.28));
  if (tCoral > 0.01) {
    g.line([tx0, ty0, tx1, ty1], P.coral, 3.0, rA * tCoral * 0.92, false, false, false, 8 * tCoral);
  }
  if (tGreen > 0.01) {
    g.line([tx0, ty0, tx1, ty1], P.green, 3.4, rA * tGreen, false, false, false, 12 * tGreen);
  }

  // Vertical dashed drop to x-axis at vertex
  g.line([bx, by, bx, pAx.y0], P.gold, 2.0, rA * 0.78, false, false, true);
  drawRing(g, bx, by, 13, P.gold, {st: 2.8, a: rA, glow: 12});
  drawGlowDot(g, bx, by, 6.2, P.white, {a: rA, glow: 10});

  if (tMean > 0.01) {
    g.tex(`\\mu_j^*`, pAx.px(muStar), pAx.y0 + 52, 26, 'formula', {
      color: P.green,
      a: tMean,
    });
  }

  // Zero-gradient equation cleanly placed below the parabola
  if (wGrad > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_{\\mu_j} J} = 2\\sum_{i:\\, c^{(i)}=j}(\\mu_j - x^{(i)}) = 0`, 1425, 746, 30, 'formula', {
      a: clamp(wGrad * 1.5),
      write: wGrad,
      glow: 10,
    });
  }
}

// ===========================================================================
// s14 (2490f + 180f hold, QUESTION #1): Monotone Convergence vs Hidden Global Valley
// STRICT CLEARANCE AT (960, 831) r=34 FOR #FFD43B COUNTDOWN RING!
// ===========================================================================
function s14(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tNonNeg = on(b, 'nonNeg', 44);
  const wMono = on(b, 'monotone', 48);
  const tFocus = on(b, 'focus', 44);
  const tDeep = on(b, 'deeperQ', 52);
  const tDown = on(b, 'downhill', 88);
  const tGlobal = on(b, 'globalQ', 52);

  // -------------------------------------------------------------------------
  // LEFT HALF: Monotone Staircase J^(0) >= J^(1) >= ... >= 0 (strictly y <= 768)
  // -------------------------------------------------------------------------
  if (wMono > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{J^{(0)}} \\ge \\textcolor{${P.cyan}}{J^{(1)}} \\ge \\textcolor{${P.cyan}}{J^{(2)}} \\ge \\dots \\ge \\textcolor{${P.green}}{0}`, 485, 104, 32, 'formula', {
      a: clamp(wMono * 1.5),
      write: wMono,
      glow: 8,
    });
  }

  const ax = createAxes2D({
    x0: 135,
    y0: 678,
    x1: 830,
    y1: 196,
    xRange: [0, 6],
    yRange: [0, 10],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.94,
    xTicks: [0, 1, 2, 3, 4, 5, 6],
    yTicks: [0, 2, 4, 6, 8, 10],
    gridAlpha: 0.14,
    main: true,
  });

  // Glowing J = 0 lower bound floor
  const floorA = intro * mix(0.35, 1.0, tNonNeg);
  g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.green, 3.2, floorA, false, true, false, 10 * tNonNeg);
  g.tex(`J \\ge 0`, 235, 646, 26, 'formula', {color: P.green, a: floorA * 0.96});

  // 6-step monotone staircase settling cleanly above J = 0
  const levels = [8.9, 6.6, 4.9, 3.85, 3.35, 3.15, 3.12];
  const prog = clamp(0.18 * intro + 0.52 * wMono + 0.30 * tFocus);
  const totalSegs = levels.length - 1;
  const stairPts: Point[] = [[ax.px(0), ax.py(levels[0])]];
  for (let i = 0; i < totalSegs; i++) {
    const segT = clamp(prog * totalSegs - i);
    if (segT <= 0.002) break;
    const hT = clamp(segT * 2);
    const vT = clamp((segT - 0.5) * 2);
    stairPts.push([ax.px(mix(i, i + 1, hT)), ax.py(levels[i])]);
    if (vT > 0.002) {
      stairPts.push([ax.px(i + 1), ax.py(mix(levels[i], levels[i + 1], vT))]);
    }
  }
  g.path(stairPts, P.cyan, 3.6, intro, true, false, 10);

  // Glowing step vertices
  for (let i = 0; i < levels.length; i++) {
    const vA = ease((prog * totalSegs - (i - 0.4)) / 0.45);
    if (vA > 0.01) {
      drawGlowDot(g, ax.px(i), ax.py(levels[i]), i === levels.length - 1 ? 7.2 : 5.0, i === levels.length - 1 ? P.gold : P.lightCyan, {
        a: intro * vA,
        glow: i === levels.length - 1 ? 14 : 6,
      });
    }
  }

  // Converged plateau dashed line
  if (tFocus > 0.01) {
    g.line([ax.x0, ax.py(3.12), ax.x1, ax.py(3.12)], P.gold, 1.8, tFocus * 0.7, false, false, true);
  }

  // Strictly left of x=850 and y=755 (zero intrusion into (960, 831) countdown zone!)
  safeText(g, 'Monotone Descent', 485, 748, 25, 'anchor', {
    color: P.cyan,
    a: intro * 0.95,
    weight: 700,
  });

  // -------------------------------------------------------------------------
  // RIGHT HALF: cinema3d.ts Misty Multi-Valley 3D Distortion Surface
  // Strictly positioned at cx=1410, cy=455, yMaxScreen=735 -> huge margin above (960, 831)!
  // -------------------------------------------------------------------------
  const rA = intro * mix(0.28, 1.0, tDeep);
  const cam = makeCam3D({
    yaw: -0.68,
    pitch: 0.44,
    dist: 6.1,
    cx: 1415,
    cy: 438,
    scale: 860,
    target: [0.0, 0.0, 0.52],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.75, 1.75],
    yRange: [-1.6, 1.6],
    z: 0.04,
    stepX: 0.7,
    stepY: 0.64,
    color: P.blue,
    borderColor: P.cyan,
    a: rA * 0.28,
    borderAlpha: rA * 0.65,
    main: true,
  });

  drawSurface3D(g, cam, distortionSurface, [-1.7, 1.7], [-1.55, 1.55], {
    nu: 24,
    nv: 22,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: rA * 0.72,
    yMaxScreen: 735,
    main: true,
  });

  // Downhill trajectory halting in the shallower local valley (-0.82, 0.52)
  if (tDown > 0.01) {
    const partial = samplePolyline3D(S14_DESCENT_PATH, tDown);
    drawCurve3D(g, cam, partial, P.gold, {st: 3.6, a: rA, glow: 12, main: false});
    const tip = pointOnPolyline3D(S14_DESCENT_PATH, tDown);
    const pTip = cam.project(tip);
    if (pTip.visible && pTip.y < 735) {
      drawRing(g, pTip.x, pTip.y, 13, P.gold, {st: 2.6, a: rA, glow: 12});
      drawGlowDot(g, pTip.x, pTip.y, 6.2, P.white, {a: rA, glow: 12});
    }
  }

  // Hidden deeper emerald global trough behind the ridge at (0.85, -0.55)
  if (tGlobal > 0.01) {
    const gPos: Vec3 = [0.85, -0.55, distortionSurface(0.85, -0.55) + 0.04];
    const pGlob = cam.project(gPos);
    const pBeamTop = cam.project([0.85, -0.55, 1.55]);
    if (pGlob.visible && pBeamTop.visible) {
      g.line([pGlob.x, pGlob.y, pBeamTop.x, pBeamTop.y], P.green, 2.4, tGlobal * 0.85, false, false, true, 10);
      drawRing(g, pGlob.x, pGlob.y, 16, P.green, {st: 2.8, a: tGlobal, glow: 14});
      drawGlowDot(g, pGlob.x, pGlob.y, 7.0, P.green, {a: tGlobal, glow: 14});
      g.tex(`J^*`, pBeamTop.x, Math.max(84, pBeamTop.y - 26), 30, 'formula', {
        color: P.green,
        a: tGlobal,
      });
    }
    safeText(g, 'Global Minimum', 1425, 782, 25, 'anchor', {
      color: P.green,
      a: tGlobal * 0.96,
      weight: 700,
    });
  }
}

// ===========================================================================
// s15 (2599f): Full-Width 3D Non-Convex Distortion Surface vs Verify vs k^n NP-Hard
// ===========================================================================
function s15(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tNp = on(b, 'npHard', 48);
  const tVerify = on(b, 'verifyFast', 48);
  const tFocus = on(b, 'focus', 52);
  const tTwo = on(b, 'twoThings', 46);
  const tNonConv = on(b, 'nonConvex', 48);

  // Full-width dramatic 3D non-convex distortion stage (rock-solid deterministic framing, zero oscillation)
  const yaw = mix(-0.78, -0.60, tNp);
  const cam = makeCam3D({
    yaw,
    pitch: 0.42,
    dist: 6.1,
    cx: 960,
    cy: 468,
    scale: 880,
    target: [0, 0, 0.52],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.6, 1.6],
    z: 0.04,
    stepX: 0.6,
    stepY: 0.64,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.30,
    borderAlpha: intro * 0.72,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.8, 1.8],
    yRange: [-1.6, 1.6],
    zRange: [0.04, 1.65],
    origin: [-1.8, -1.6, 0.04],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.65,
    main: true,
  });

  drawSurface3D(g, cam, distortionSurface, [-1.75, 1.75], [-1.55, 1.55], {
    nu: 28,
    nv: 24,
    color: P.blue,
    color2: P.purple,
    wireColor: P.cyan,
    wireSt: 0.72,
    a: intro * 0.76,
    yMaxScreen: 830,
    main: true,
  });

  // Mid-elevation gold Local Optimum marker & deeper emerald Global Minimum trough
  const localPt: Vec3 = [-0.82, 0.52, distortionSurface(-0.82, 0.52) + 0.045];
  const globalPt: Vec3 = [0.85, -0.55, distortionSurface(0.85, -0.55) + 0.045];
  const pLoc = cam.project(localPt);
  const pGlob = cam.project(globalPt);

  // Descent curve into local basin
  const pathProg = clamp(0.45 * intro + 0.55 * tNonConv);
  drawCurve3D(g, cam, samplePolyline3D(S14_DESCENT_PATH, pathProg), P.gold, {
    st: 3.6,
    a: intro * 0.94,
    glow: 12,
  });

  if (pLoc.visible) {
    drawRing(g, pLoc.x, pLoc.y, 15, P.gold, {st: 3.0, a: intro, glow: 14});
    drawGlowDot(g, pLoc.x, pLoc.y, 6.8, P.white, {a: intro, glow: 12});
    const lx = pLoc.x - 195;
    const ly = pLoc.y + 44;
    g.line([pLoc.x - 16, pLoc.y + 6, lx + 88, ly - 4], P.gold, 2.0, intro * 0.85, false, false, true);
    safeText(g, 'Local Optimum', lx - 14, ly, 24, 'anchor', {
      color: P.gold,
      a: intro * 0.96,
      weight: 700,
    });
  }

  if (pGlob.visible) {
    const gA = intro * mix(0.55, 1.0, Math.max(tNp, tNonConv));
    drawRing(g, pGlob.x, pGlob.y, 17, P.green, {st: 3.0, a: gA, glow: 14});
    drawGlowDot(g, pGlob.x, pGlob.y, 7.2, P.green, {a: gA, glow: 14});
    const gx = pGlob.x + 110;
    const gy = pGlob.y + 42;
    g.line([pGlob.x + 14, pGlob.y + 8, gx - 42, gy - 6], P.green, 2.0, gA * 0.85, false, false, true);
    g.tex(`J^*`, gx, gy, 30, 'formula', {color: P.green, a: gA});
  }

  // Top-left fast verification callout: Verify J(c, mu) in polynomial time
  if (tVerify > 0.005) {
    const vx = 290;
    const vy = 128;
    g.line([vx - 155, vy + 36, vx + 155, vy + 36], P.green, 2.6, tVerify * 0.88, true, true, false, 8);
    drawGlowDot(g, vx - 155, vy + 36, 5.5, P.lightCyan, {a: tVerify, glow: 8});
    drawGlowDot(g, vx + 155, vy + 36, 6.2, P.green, {a: tVerify, glow: 10});
    g.tex(`\\text{Verify } J(c, \\mu)`, vx, vy, 28, 'formula', {color: P.green, a: tVerify});
    g.tex(`O(nd)`, vx, vy + 74, 24, 'formula', {color: P.lightCyan, a: tVerify * 0.92});
  }

  // Top-right exploding combinatorial partition tree: k^n (NP-Hard)
  if (tFocus > 0.005 || tNp > 0.25) {
    const treeA = Math.max(tNp * 0.45, tFocus);
    const rx = 1615;
    const rootY = 90;
    const lvl1: Point[] = [
      [rx - 108, 152],
      [rx, 152],
      [rx + 108, 152],
    ];
    const lvl2: Point[] = [];
    for (const [px] of lvl1) {
      lvl2.push([px - 34, 214], [px, 214], [px + 34, 214]);
    }
    const g1 = ease(treeA / 0.55);
    const g2 = ease((treeA - 0.30) / 0.70);
    for (const p of lvl1) {
      g.line([rx, rootY, mix(rx, p[0], g1), mix(rootY, p[1], g1)], P.coral, 2.2, treeA * 0.9, false, true, false, 6);
      drawGlowDot(g, mix(rx, p[0], g1), mix(rootY, p[1], g1), 4.6 * g1, P.orange, {a: treeA, glow: 8});
    }
    lvl2.forEach((p, idx) => {
      const pr = lvl1[Math.floor(idx / 3)];
      if (g2 > 0.02) {
        g.line([pr[0], pr[1], mix(pr[0], p[0], g2), mix(pr[1], p[1], g2)], P.coral, 1.6, treeA * 0.8, false, false, false, 4);
        drawGlowDot(g, mix(pr[0], p[0], g2), mix(pr[1], p[1], g2), 3.6 * g2, P.coral, {a: treeA, glow: 6});
      }
    });
    drawGlowDot(g, rx, rootY, 6.2, P.white, {a: treeA, glow: 10});

    const wKn = on(b, 'focus', 44);
    if (wKn > 0.005) {
      g.tex(`\\textcolor{${P.coral}}{k^n}`, rx, 256, 32, 'formula', {
        a: clamp(wKn * 1.5),
        write: wKn,
        glow: 8,
      });
    }
    safeText(g, 'NP-Hard', rx, 298, 25, 'anchor', {
      color: P.coral,
      a: Math.max(tNp, tTwo) * 0.96,
      weight: 700,
    });
  }

  // Bottom sparse label
  safeText(g, 'Non-Convex', 960, 822, 27, 'anchor', {
    color: P.lightCyan,
    a: intro * mix(0.65, 1.0, tNonConv),
    weight: 700,
  });
}

// ===========================================================================
// s16 (2725f): 2D Side-by-Side Comparison — Global Minimum vs Trapped Local Minimum
// ===========================================================================
function s16(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFav = on(b, 'favorable', 96);
  const tFocus = on(b, 'focus', 44);
  const tUnlucky = on(b, 'unlucky', 96);
  const tCheck = on(b, 'checkSteps', 52);
  const tTrap = on(b, 'trapped', 30);

  // Vertical divider
  g.line([960, 118, 960, 810], P.axis, 1.5, intro * 0.45, false, false, true);

  const lBox: Bounds = [115, 148, 760, 520];
  const rBox: Bounds = [1045, 148, 760, 520];

  const drawPanel = (
    box: Bounds,
    traj: typeof S16_GOOD,
    progress: number,
    panelA: number,
    lockRingA: number,
    accent: string,
  ) => {
    // Crisp open 3B1B coordinate axes (zero wireframe box)
    drawOpenAxesBox(g, box, panelA * 0.65, {st: 1.8, arrow: true, main: true});

    const mus = interpCentroids(traj.initMus, traj.history, progress);
    const musScreen = mus.map((m) => boxMap(box, m));
    const finalAssigns = traj.history[traj.history.length - 1].assigns;

    // Pairwise Voronoi bisectors clipped to box
    if (progress > 0.15) {
      const bA = panelA * ease((progress - 0.15) / 0.5) * 0.52;
      drawBisectorInBox(g, musScreen[0], musScreen[1], box, P.axis, bA, 1.8, true);
      drawBisectorInBox(g, musScreen[1], musScreen[2], box, P.axis, bA, 1.8, true);
      drawBisectorInBox(g, musScreen[0], musScreen[2], box, P.axis, bA, 1.8, true);
    }

    // Data points + residual segments to assigned centroids
    S16_DATA.forEach((pt, idx) => {
      const [sx, sy] = boxMap(box, pt);
      const cIdx = finalAssigns[idx];
      const [mx, my] = musScreen[cIdx];
      const col = CLUSTER_COLORS[cIdx];
      const [aNeutral, aCol] = crossfade(ease(progress / 0.45));
      if (aNeutral > 0.01) {
        drawGlowDot(g, sx, sy, 5.2, P.gloss, {a: panelA * aNeutral * 0.85, glow: 4});
      }
      if (aCol > 0.01) {
        g.line([sx, sy, mx, my], col, 1.6, panelA * aCol * 0.58, false, false);
        drawGlowDot(g, sx, sy, 5.4, col, {a: panelA * aCol * 0.94, glow: 6});
      }
    });

    // Centroids (with stationary verification lock rings on right panel)
    musScreen.forEach(([mx, my], j) => {
      drawCentroid(g, mx, my, CLUSTER_COLORS[j], panelA * ease(progress * 2.5 + 0.2), {
        r: 12,
        glow: 10,
        locked: lockRingA,
        main: true,
      });
    });

    // Subtle glowing accent underline when settled
    if (lockRingA > 0.05) {
      g.line([box[0], box[1] + box[3], box[0] + box[2], box[1] + box[3]], accent, 2.4, panelA * lockRingA * 0.78, false, false, false, 8 * lockRingA);
    }
  };

  // Left: Global Minimum
  const leftA = intro * mix(0.65, 1.0, tFav);
  drawPanel(lBox, S16_GOOD, tFav, leftA, tFocus * 0.75, P.green);

  // Right: Trapped Local Minimum
  const rightA = intro * mix(0.42, 1.0, tUnlucky);
  drawPanel(rBox, S16_BAD, tUnlucky, rightA, Math.max(tCheck * 0.85, tTrap), P.coral);

  // Top sparse English labels
  safeText(g, 'Global Minimum', 495, 96, 28, 'anchor', {
    color: P.green,
    a: leftA * 0.96,
    weight: 700,
  });
  safeText(g, 'Local Trap', 1425, 96, 28, 'anchor', {
    color: P.coral,
    a: rightA * 0.96,
    weight: 700,
  });

  // Bottom horizontal distortion comparison bars (y = 720..765)
  const barY = 724;
  const barH = 30;
  const maxW = 520;

  // Left bar: Low J (1.86)
  const lBarW = maxW * 0.25 * ease(tFav);
  g.rect([lBox[0] + 150, barY, maxW, barH], P.axis, 1.4, leftA * 0.55, false);
  if (lBarW > 2) {
    g.gradRect([lBox[0] + 150, barY + 3, lBarW, barH - 6], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.5,
      a: leftA * 0.95,
      glow: 10 * tFocus,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.green}}{J = 1.86}`, lBox[0] + 68, barY + 15, 25, 'formula', {
    a: leftA * ease(tFav * 1.4),
  });
  safeText(g, 'Low J', 495, 796, 24, 'anchor', {
    color: P.green,
    a: leftA * ease(tFav * 1.4),
    weight: 700,
  });

  // Right bar: High J (6.84)
  const rBarW = maxW * 0.90 * ease(tUnlucky);
  g.rect([rBox[0] + 150, barY, maxW, barH], P.axis, 1.4, rightA * 0.55, false);
  if (rBarW > 2) {
    g.gradRect([rBox[0] + 150, barY + 3, rBarW, barH - 6], P.orange, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 1.5,
      a: rightA * 0.95,
      glow: 10 * tCheck,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.coral}}{J = 6.84}`, rBox[0] + 68, barY + 15, 25, 'formula', {
    a: rightA * ease(tUnlucky * 1.4),
  });
  safeText(g, 'High J', 1425, 796, 24, 'anchor', {
    color: P.coral,
    a: rightA * ease(tUnlucky * 1.4),
    weight: 700,
  });
}

// ===========================================================================
// s17 (2503f): Deterministic Flow Field & Basin-of-Attraction Map (Init A vs Init B)
// ===========================================================================
function s17(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tDet = on(b, 'deterministic', 64);
  const tRand = on(b, 'randomInit', 48);
  const tSole = on(b, 'solePoint', 44);
  const tBasin = on(b, 'basin', 110);

  // Elevated widescreen 3D basin-of-attraction surface (zero oscillation, rock-solid)
  const cam = makeCam3D({
    yaw: -0.22,
    pitch: 0.54,
    dist: 6.0,
    cx: 960,
    cy: 454,
    scale: 940,
    target: [0, 0, 0.46],
  });
  const sx = 1.65;
  const wide = (p: Vec3): Vec3 => [p[0] * sx, p[1], p[2]];

  drawGrid3D(g, cam, {
    xRange: [-1.75 * sx, 1.75 * sx],
    yRange: [-1.5, 1.5],
    z: 0.04,
    stepX: 0.7 * sx,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.26,
    borderAlpha: intro * 0.65,
    main: true,
  });

  drawSurface3D(
    g,
    cam,
    (u, v) => [u * sx, v, basinSurface(u, v)],
    [-1.7, 1.7],
    [-1.45, 1.45],
    {
      nu: 26,
      nv: 22,
      color: P.blue,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.62,
      a: intro * 0.66,
      yMaxScreen: 825,
      main: true,
    },
  );

  // Glowing watershed separatrix ridge along u = 0.08 * v
  const ridgePts: Vec3[] = Array.from({length: 32}, (_, i) => {
    const v = mix(-1.42, 1.42, i / 31);
    const u = 0.08 * v;
    return wide([u, v, basinSurface(u, v) + 0.04]);
  });
  drawCurve3D(g, cam, ridgePts, P.purple, {
    st: 3.0,
    a: intro * mix(0.4, 0.92, tSole),
    dashed: true,
    glow: 10 * tSole,
  });

  // Deterministic vector-field streamlines in Basin A (cyan/emerald) & Basin B (coral/orange)
  const streamT = clamp(0.18 * intro + 0.82 * tDet);
  for (const line of S17_STREAMLINES_A) {
    drawCurve3D(g, cam, samplePolyline3D(line, streamT).map(wide), P.cyan, {
      st: 1.8,
      a: intro * 0.54 * streamT,
      glow: 4,
    });
  }
  for (const line of S17_STREAMLINES_B) {
    drawCurve3D(g, cam, samplePolyline3D(line, streamT).map(wide), P.coral, {
      st: 1.8,
      a: intro * 0.54 * streamT,
      glow: 4,
    });
  }

  // Two contrasting random initializations (Init A vs Init B) straddling the ridge
  if (tRand > 0.005) {
    const startA = cam.project(wide(S17_INIT_A_PATH[0]));
    const startB = cam.project(wide(S17_INIT_B_PATH[0]));
    const forkX = (startA.x + startB.x) * 0.5;
    const forkY = Math.min(startA.y, startB.y);

    // Golden spotlight ring on the initialization ridge (sole source of randomness)
    if (tSole > 0.01) {
      drawRing(g, forkX, forkY + 6, 74, P.gold, {st: 2.2, a: tSole * 0.85, glow: 10});
    }

    // Progressive deterministic trajectories into the two separate basins
    const pathA = samplePolyline3D(S17_INIT_A_PATH, tBasin).map(wide);
    const pathB = samplePolyline3D(S17_INIT_B_PATH, tBasin).map(wide);
    if (pathA.length >= 2) {
      drawCurve3D(g, cam, pathA, P.green, {st: 4.2, a: tRand, glow: 14});
    }
    if (pathB.length >= 2) {
      drawCurve3D(g, cam, pathB, P.gold, {st: 4.2, a: tRand, glow: 14});
    }

    // Start seed markers
    if (startA.visible) {
      drawRing(g, startA.x, startA.y, 11, P.green, {st: 2.4, a: tRand, glow: 10});
      safeText(g, 'Init A', startA.x - 96, startA.y - 26, 24, 'anchor', {
        color: P.green,
        a: tRand,
        weight: 700,
      });
    }
    if (startB.visible) {
      drawRing(g, startB.x, startB.y, 11, P.gold, {st: 2.4, a: tRand, glow: 10});
      safeText(g, 'Init B', startB.x + 96, startB.y - 26, 24, 'anchor', {
        color: P.gold,
        a: tRand,
        weight: 700,
      });
    }

    // Moving / settled attractor balls at end of trajectories
    const curA = cam.project(wide(pointOnPolyline3D(S17_INIT_A_PATH, tBasin)));
    const curB = cam.project(wide(pointOnPolyline3D(S17_INIT_B_PATH, tBasin)));
    if (curA.visible) {
      drawRing(g, curA.x, curA.y, 15, P.green, {st: 3.0, a: tRand, glow: 14});
      drawGlowDot(g, curA.x, curA.y, 7.0, P.white, {a: tRand, glow: 12});
    }
    if (curB.visible) {
      drawRing(g, curB.x, curB.y, 15, P.gold, {st: 3.0, a: tRand, glow: 14});
      drawGlowDot(g, curB.x, curB.y, 7.0, P.white, {a: tRand, glow: 12});
    }

    const wInit = on(b, 'randomInit', 44);
    if (wInit > 0.005) {
      g.tex(`\\textcolor{${P.gold}}{\\mu_1^{(0)}, \\dots, \\mu_k^{(0)}}`, forkX, Math.max(122, forkY - 102), 28, 'formula', {
        a: clamp(wInit * 1.5),
        write: wInit,
        glow: 8,
      });
    }
  }

  // Sparse top label
  safeText(g, 'Deterministic Loop', 960, 76, 28, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.7, 1.0, tDet),
    weight: 700,
  });
}

// ===========================================================================
// s18 (2517f): 5 Synchronized Random Restarts Ribbon + Glowing J Bars + min J Bracket
// ===========================================================================
function s18(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tDef = on(b, 'defense', 44);
  const tIndep = on(b, 'independent', 48);
  const tRun = on(b, 'focus', 110);
  const tCompJ = on(b, 'computeJ', 64);
  const tKeep = on(b, 'keepLowest', 56);
  const wMin = on(b, 'keepLowest', 48);

  safeText(g, 'Random Restarts', 960, 78, 28, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.75, 1.0, tDef),
    weight: 700,
  });

  const cardW = 310;
  const cardH = 250;
  const gap = 36;
  const totalW = 5 * cardW + 4 * gap; // 1694px -> x in [113, 1807] (88.2% width)
  const startX = (1920 - totalW) * 0.5;
  const topY = 128;

  const barBaseY = 740;
  const barMaxH = 260;

  // Baseline axis under the 5 vertical distortion bars
  g.line([startX - 18, barBaseY, startX + totalW + 18, barBaseY], P.axis, 2.0, intro * mix(0.35, 0.85, tCompJ), false, true);

  S18_RUNS.forEach((item, idx) => {
    const cx0 = startX + idx * (cardW + gap);
    const box: Bounds = [cx0, topY, cardW, cardH];
    const dimOther = item.winner ? 1.0 : mix(1.0, 0.36, tKeep);
    const cardA = intro * dimOther;

    // Open L-shaped coordinate stage for each mini-run
    const [aAxis, aWin] = crossfade(item.winner ? tKeep : 0);
    if (aAxis > 0.01) {
      drawOpenAxesBox(g, box, cardA * 0.62 * aAxis, {st: 1.6, arrow: false, main: true});
    }
    if (aWin > 0.01) {
      drawOpenAxesBox(g, box, cardA * aWin, {color: P.gold, st: 2.6, arrow: false, main: true});
    }

    const mus = interpCentroids(item.run.initMus, item.run.history, tRun);
    const musScreen = mus.map((m) => boxMap(box, m));
    const finalAssigns = item.run.history[item.run.history.length - 1].assigns;

    // Data cloud + residual lines
    S16_DATA.forEach((pt, pIdx) => {
      const [sx, sy] = boxMap(box, pt);
      const cIdx = finalAssigns[pIdx];
      const col = CLUSTER_COLORS[cIdx];
      const [mx, my] = musScreen[cIdx];
      if (tIndep > 0.05) {
        g.line([sx, sy, mx, my], col, 1.1, cardA * tIndep * 0.45, false, false);
      }
      drawGlowDot(g, sx, sy, 3.6, tIndep > 0.2 ? col : P.gloss, {a: cardA * 0.9, glow: 3});
    });

    // Centroids inside mini-run
    if (tIndep > 0.01) {
      musScreen.forEach(([mx, my], j) => {
        drawCentroid(g, mx, my, CLUSTER_COLORS[j], cardA * tIndep, {r: 8.5, glow: 7});
      });
    }

    // Run label
    safeText(g, item.label, cx0 + cardW * 0.5, topY + cardH + 26, 21, 'anchor', {
      color: item.winner && tKeep > 0.4 ? P.gold : P.gloss,
      a: cardA * 0.95,
      weight: item.winner ? 700 : 400,
    });

    // Vertical distortion bar (g.gradRect) directly below each mini-run
    const barW = 108;
    const barX = cx0 + (cardW - barW) * 0.5;
    const h = barMaxH * item.jNorm * clamp(0.15 * intro + 0.85 * tCompJ);
    if (h > 2) {
      const barA = intro * mix(0.28, 0.96, tCompJ) * dimOther;
      const [aStd, aBest] = crossfade(item.winner ? tKeep : 0);
      if (aStd > 0.01) {
        g.gradRect([barX, barBaseY - h, barW, h], P.blue, item.winner ? P.green : P.coral, {
          dir: 'y',
          line: item.winner ? P.green : P.coral,
          st: 1.6,
          a: barA * aStd,
          glow: 6 * tCompJ,
          main: true,
        });
      }
      if (aBest > 0.01) {
        g.gradRect([barX, barBaseY - h, barW, h], P.green, P.gold, {
          dir: 'y',
          line: P.gold,
          st: 2.6,
          a: barA * aBest,
          glow: 14 * aBest,
          main: true,
        });
      }
    }

    // Numeric J readout above bar
    if (tCompJ > 0.25) {
      const numA = ease((tCompJ - 0.25) / 0.5) * dimOther;
      safeText(g, item.jDisplay, cx0 + cardW * 0.5, barBaseY - h - 22, 22, 'number', {
        color: item.winner && tKeep > 0.4 ? P.gold : P.white,
        a: numA,
        weight: item.winner ? 700 : 400,
      });
    }
  });

  // Sweeping golden selection bracket landing cleanly on Run 3 (index 2)
  if (tKeep > 0.01) {
    const sweepIdx = mix(0, 2, ease(tKeep));
    const bx0 = startX + sweepIdx * (cardW + gap) - 10;
    const bx1 = bx0 + cardW + 20;
    drawBracket(g, bx0, topY - 12, barBaseY + 10, 'left', {color: P.gold, st: 3.0, a: tKeep, hook: 20, glow: 12});
    drawBracket(g, bx1, topY - 12, barBaseY + 10, 'right', {color: P.gold, st: 3.0, a: tKeep, hook: 20, glow: 12});
  }

  // Bottom centerpiece formula
  if (wMin > 0.005) {
    g.tex(`\\min_{r} \\textcolor{${P.gold}}{J}(c^{(r)}, \\mu^{(r)})`, 960, 810, 34, 'formula', {
      a: clamp(wMin * 1.5),
      write: wMin,
      glow: 10,
    });
  }
}

// ===========================================================================
// s19 (2544f): k-means++ D(x)^2 Probability Heatmap & Sequential Spread Seeding
// ===========================================================================
function s19(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tPP = on(b, 'kmeansPP', 46);
  const tSeed1 = on(b, 'focus', 44);
  const wProb = on(b, 'squaredDist', 48);
  const tSpreads = on(b, 'spreads', 44);
  const tSeed2 = onAt(b, 1960, 44);
  const tSeed3 = onAt(b, 2110, 44);
  const tSeed4 = onAt(b, 2260, 44);
  const tFinal = on(b, 'sklearn', 48);

  // Top-left sparse label + top-center formula
  safeText(g, 'k-means++', 235, 92, 30, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.65, 1.0, tPP),
    weight: 700,
  });
  if (wProb > 0.005) {
    g.tex(`P(x) \\propto \\textcolor{${P.gold}}{D(x)^2}`, 960, 94, 38, 'formula', {
      a: clamp(wProb * 1.5),
      write: wProb,
      glow: 10,
    });
  }
  safeText(g, 'Distance Weighting', 1650, 92, 24, 'anchor', {
    color: P.gold,
    a: wProb * 0.92,
    weight: 700,
  });

  // Wide open 2D coordinate field (zero closed wireframe box)
  const box: Bounds = [145, 162, 1630, 628];
  drawOpenAxesBox(g, box, intro * 0.62, {st: 2.0, arrow: true, main: true});

  const seedPts: Pt2[] = S19_SEED_INDICES.map((idx) => S19_CLOUDS[idx]);
  const seedScreen: Point[] = seedPts.map((p) => boxMap(box, p));

  // Smoothly interpolate squared-distance probability heat D(x)^2 across stages:
  // Stage 1 (after mu1): clouds 1, 2, 3 glow brightly, cloud 0 darkens
  // Stage 2 (after mu2): clouds 1, 2 glow brightly, clouds 0 & 3 darken
  // Stage 3 (after mu3): cloud 2 blazes gold, others darken
  // Stage 4 (after mu4): all 4 clouds cleanly seeded, heatmap gently fades into 4 Voronoi capture rings
  const heatA = wProb * (1 - 0.72 * tFinal);

  S19_CLOUDS.forEach((pt, idx) => {
    const [sx, sy] = boxMap(box, pt);
    const d1 = minDistSqToSeeds(pt, seedPts.slice(0, 1));
    const d2 = minDistSqToSeeds(pt, seedPts.slice(0, 2));
    const d3 = minDistSqToSeeds(pt, seedPts.slice(0, 3));
    const d4 = minDistSqToSeeds(pt, seedPts.slice(0, 4));

    let curD = mix(d1, d2, tSeed2);
    curD = mix(curD, d3, tSeed3);
    curD = mix(curD, d4, tSeed4);

    // Normalize D(x)^2 into [0, 1] for luminous golden radial heatmap
    const heat = clamp(curD / 2.2);
    if (heatA > 0.01 && heat > 0.03) {
      drawDisc(g, sx, sy, 12 + heat * 36, P.gold, {
        fillAlpha: 0.06 + heat * 0.24,
        a: heatA * clamp(heat * 1.4),
      });
    }

    // Point color smoothly transitions from neutral gloss to its cloud's seed hue once seeded
    const cloudId = Math.floor(idx / 15);
    const seedArrival =
      cloudId === 0 ? tSeed1 : cloudId === 3 ? tSeed2 : cloudId === 1 ? tSeed3 : tSeed4;
    const col = CLUSTER_COLORS[cloudId];
    const [aN, aC] = crossfade(seedArrival);
    if (aN > 0.01) {
      drawGlowDot(g, sx, sy, 5.4, heatA > 0.2 && heat > 0.35 ? P.gold : P.gloss, {
        a: intro * aN * 0.88,
        glow: 5 + 7 * heat * heatA,
      });
    }
    if (aC > 0.01) {
      drawGlowDot(g, sx, sy, 5.8, col, {a: intro * aC * 0.95, glow: 7});
    }
  });

  // Radial probability wave arcs emanating from mu_1 into the upper-right field (strictly clipped inside box!)
  if (wProb > 0.02 && tSpreads < 0.98) {
    const waveA = wProb * (1 - tSpreads);
    const [m1x, m1y] = seedScreen[0];
    const [bx0, by0, bw, bh] = box;
    for (let k = 1; k <= 3; k++) {
      const r = k * 145 * wProb;
      const arcPts: Point[] = [];
      for (let i = 0; i <= 48; i++) {
        const th = mix(-Math.PI * 0.56, 0.24, i / 48);
        const px = m1x + Math.cos(th) * r;
        const py = m1y + Math.sin(th) * r;
        if (px >= bx0 + 4 && px <= bx0 + bw - 4 && py >= by0 + 4 && py <= by0 + bh - 4) {
          arcPts.push([px, py]);
        }
      }
      if (arcPts.length >= 2) {
        g.path(arcPts, P.gold, 1.8, waveA * (0.48 - k * 0.1), false, true, 4);
      }
    }
  }

  // Distance rays connecting newly sampled seed to nearest prior seed
  const rayPairs: readonly [number, number, number][] = [
    [1, 0, tSeed2 * (1 - tFinal * 0.65)],
    [2, 0, tSeed3 * (1 - tFinal * 0.65)],
    [3, 1, tSeed4 * (1 - tFinal * 0.65)],
  ];
  for (const [toIdx, fromIdx, ra] of rayPairs) {
    if (ra > 0.01) {
      const p0 = seedScreen[fromIdx];
      const p1 = seedScreen[toIdx];
      g.line([p0[0], p0[1], mix(p0[0], p1[0], clamp(ra * 1.4)), mix(p0[1], p1[1], clamp(ra * 1.4))], P.gold, 2.2, ra * 0.72, false, false, true, 6);
    }
  }

  // Render the 4 chosen k-means++ seeds mu_1..mu_4 with crisp labels & capture halos
  const seedAlphas = [tSeed1, tSeed2, tSeed3, tSeed4];
  const seedColors = [P.cyan, P.purple, P.coral, P.green];
  seedScreen.forEach(([mx, my], j) => {
    const sa = seedAlphas[j];
    if (sa > 0.005) {
      drawCentroid(g, mx, my, seedColors[j], sa, {r: 15, glow: 14, locked: tFinal, main: true});
      g.tex(`\\mu_${j + 1}`, mx + 32, my - 28, 26, 'formula', {
        color: seedColors[j],
        a: sa,
      });
      if (tFinal > 0.01) {
        drawRing(g, mx, my, 128 * tFinal, seedColors[j], {
          st: 1.8,
          a: tFinal * 0.42,
          glow: 4,
        });
      }
    }
  });
}

// ===========================================================================
// s20 (2533f): Approximation Ratio E[J] <= alpha J* vs Concentric Rings Caveat
// ===========================================================================
function s20(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tRatio = on(b, 'approxRatio', 52);
  const wEq = on(b, 'focus', 48);
  const tCaveat = on(b, 'caveat', 48);
  const tSlice = on(b, 'globalMin', 64);
  const wCost = on(b, 'globalMin', 48);
  const tAssump = on(b, 'assumptions', 28);

  // Subtle vertical divider
  g.line([960, 120, 960, 815], P.axis, 1.5, intro * 0.45, false, false, true);

  // -------------------------------------------------------------------------
  // LEFT HALF: Theoretical Approximation Ratio Gauge (E[J] <= alpha J*)
  // -------------------------------------------------------------------------
  const lA = intro * mix(0.55, 1.0, tRatio);
  if (wEq > 0.005) {
    g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{J}] \\le \\textcolor{${P.gold}}{\\alpha}\\,\\textcolor{${P.green}}{J^*}`, 495, 142, 40, 'formula', {
      a: clamp(wEq * 1.5),
      write: wEq,
      glow: 10,
    });
  }

  const gX0 = 210;
  const gX1 = 835;
  const gW = gX1 - gX0;
  const barOptY = 310;
  const barExpY = 468;
  const barH = 54;

  // Baseline vertical axis + golden upper bound fence at alpha * J*
  g.line([gX0, 245, gX0, 620], P.gloss, 2.2, lA * 0.85, false, true);
  g.line([gX0, 620, gX1 + 20, 620], P.gloss, 2.2, lA * 0.85, true, true);

  const optW = gW * 0.30 * tRatio;
  const expW = gW * 0.64 * ease((tRatio - 0.12) / 0.88);
  const boundX = gX0 + gW * 0.86;

  // Optimal J* bar (emerald)
  if (optW > 2) {
    g.gradRect([gX0 + 2, barOptY, optW, barH], P.green, P.lightCyan, {
      dir: 'x',
      line: P.green,
      st: 1.8,
      a: lA * 0.95,
      glow: 10,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.green}}{J^*}`, gX0 - 44, barOptY + barH * 0.5, 28, 'formula', {a: lA});

  // Expected E[J] bar (cyan)
  if (expW > 2) {
    g.gradRect([gX0 + 2, barExpY, expW, barH], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.8,
      a: lA * 0.95,
      glow: 10,
      main: true,
    });
  }
  g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{J}]`, gX0 - 54, barExpY + barH * 0.5, 26, 'formula', {a: lA});

  // Golden upper bound vertical fence at alpha * J*
  const boundA = lA * ease(wEq);
  if (boundA > 0.01) {
    g.line([boundX, 245, boundX, 620], P.gold, 3.0, boundA, false, true, true, 12);
    g.tex(`\\textcolor{${P.gold}}{\\alpha\\,J^*}`, boundX, 224, 28, 'formula', {a: boundA});
    // Horizontal brace arrow from J* to alpha * J*
    g.line([gX0 + optW, 396, boundX, 396], P.gold, 2.0, boundA * 0.85, true, false, false, 6);
  }

  safeText(g, 'Approximation Ratio', 495, 778, 27, 'anchor', {
    color: P.cyan,
    a: lA * 0.96,
    weight: 700,
  });

  // -------------------------------------------------------------------------
  // RIGHT HALF: Concentric Ring Clusters — Global Min Squared Distance Slices Both!
  // -------------------------------------------------------------------------
  const rA = intro * mix(0.32, 1.0, tCaveat);
  const rcx = 1435;
  const rcy = 448;
  const rScale = 232;

  // Subtle concentric ring guides (fade cleanly as k-means slices them)
  const guideA = rA * mix(0.45, 0.14, tSlice);
  drawRing(g, rcx, rcy, 0.40 * rScale, P.green, {st: 1.8, a: guideA, main: true});
  drawRing(g, rcx, rcy, 0.90 * rScale, P.gold, {st: 1.8, a: guideA, main: true});

  // Optimal 2-means centroids for concentric rings: left semicircle vs right semicircle
  const muL: Point = [rcx - 108, rcy];
  const muR: Point = [rcx + 108, rcy];

  // Vertical dashed linear Voronoi slice cutting BOTH rings straight down the middle!
  if (tSlice > 0.01) {
    const ySpan = 250 * tSlice;
    g.line([rcx, rcy - ySpan, rcx, rcy + ySpan], P.coral, 3.0, rA * tSlice * 0.95, false, true, true, 10);
  }

  // Draw inner & outer concentric ring points with smooth dual-layer crossfade!
  const drawRingPts = (pts: readonly Pt2[], trueColor: string) => {
    for (const [nx, ny] of pts) {
      const sx = rcx + nx * rScale;
      const sy = rcy - ny * rScale;
      const isLeft = nx < 0;
      const kmColor = isLeft ? P.cyan : P.coral;
      const targetMu = isLeft ? muL : muR;
      const [aTrue, aKm] = crossfade(tSlice);

      if (aKm > 0.01) {
        g.line([sx, sy, targetMu[0], targetMu[1]], kmColor, 1.3, rA * aKm * 0.36, false, false);
        drawGlowDot(g, sx, sy, 5.6, kmColor, {a: rA * aKm * 0.96, glow: 7});
      }
      if (aTrue > 0.01) {
        drawGlowDot(g, sx, sy, 5.6, trueColor, {a: rA * aTrue * 0.96, glow: 7});
      }
    }
  };
  drawRingPts(S20_INNER_RING, P.green);
  drawRingPts(S20_OUTER_RING, P.gold);

  // Two optimal 2-means centroids slicing the rings
  if (tSlice > 0.01) {
    drawCentroid(g, muL[0], muL[1], P.cyan, rA * tSlice, {r: 13, glow: 12, main: true});
    drawCentroid(g, muR[0], muR[1], P.coral, rA * tSlice, {r: 13, glow: 12, main: true});
    g.tex(`\\mu_1`, muL[0] - 28, muL[1] - 28, 25, 'formula', {color: P.cyan, a: rA * tSlice});
    g.tex(`\\mu_2`, muR[0] + 28, muR[1] - 28, 25, 'formula', {color: P.coral, a: rA * tSlice});
  }

  // Bottom-right modeling caveat equation: Cost != Meaning
  if (wCost > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{\\text{Cost}} \\neq \\textcolor{${P.green}}{\\text{Meaning}}`, rcx, 778, 32, 'formula', {
      a: clamp(wCost * 1.5),
      write: wCost,
      glow: 8 + 4 * tAssump,
    });
  }
}

const scenes: Record<string, Draw> = {
  s11,
  s12,
  s13,
  s14,
  s15,
  s16,
  s17,
  s18,
  s19,
  s20,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
