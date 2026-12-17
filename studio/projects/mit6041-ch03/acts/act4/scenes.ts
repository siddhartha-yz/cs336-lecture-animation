// MIT 6.041 Chapter 3 · Act 4 (s25..s32): Continuous Independence & Buffon's Needle
// True 3B1B v4 Gold Standard — Pure-English canvas, zero box slop, zero camera shimmer,
// 3D tensor-product & correlated manifolds, Buffon's 1777 needle & sine-arch integration,
// 300gsm archival cotton-paper plate #2, and live Monte Carlo pi convergence.
import {
  Clock,
  PAPER_INK as INK,
  PALETTE as P,
  Stage,
  clamp,
  createAxes2D,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  off,
  on,
  onAt,
  phaseSwap,
  safeText,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Deterministic Seeded PRNG & Precomputed Buffon Simulation Data (0 flicker)
// ---------------------------------------------------------------------------
function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function circularArcPts(cx: number, cy: number, r: number, a0: number, a1: number, segs = 28): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return pts;
}

function drawRightAngleMark(
  g: Stage,
  vx: number,
  vy: number,
  dx1: number,
  dy1: number,
  dx2: number,
  dy2: number,
  color: string,
  a: number,
): void {
  if (a <= 0.01) return;
  const p1: Point = [vx + dx1, vy + dy1];
  const p2: Point = [vx + dx1 + dx2, vy + dy1 + dy2];
  const p3: Point = [vx + dx2, vy + dy2];
  g.path([p1, p2, p3], color, 2.0, a, false, false, 0);
}

// Precomputed Monte Carlo simulation for s31 (72 visual needles + 2000-throw trajectory)
type VisualNeedle = {
  cx: number;
  cy: number;
  ang: number;
  crosses: boolean;
  crossPt: Point | null;
};

const MC_BOARD_X0 = 135;
const MC_BOARD_X1 = 845;
const MC_LINE_YS = [165, 305, 445, 585, 725] as const;
const MC_D = 140;
const MC_L = 105; // l / d = 0.75 -> 2l/d = 1.5, true p = 1.5 / pi ≈ 0.477465
const MC_RATIO = MC_L / MC_D;
const MC_NUM_VISUAL = 72;
const MC_TOTAL_THROWS = 2000;

const MC_VISUAL_NEEDLES: VisualNeedle[] = (() => {
  const rng = makeRng(1777041);
  const out: VisualNeedle[] = [];
  const half = MC_L * 0.5;
  for (let i = 0; i < MC_NUM_VISUAL; i++) {
    const cx = mix(MC_BOARD_X0 + 48, MC_BOARD_X1 - 48, rng());
    const cy = mix(MC_LINE_YS[0] + 18, MC_LINE_YS[MC_LINE_YS.length - 1] - 18, rng());
    const ang = (rng() - 0.5) * Math.PI;
    const x1 = cx - Math.cos(ang) * half;
    const y1 = cy - Math.sin(ang) * half;
    const x2 = cx + Math.cos(ang) * half;
    const y2 = cy + Math.sin(ang) * half;
    const yMin = Math.min(y1, y2);
    const yMax = Math.max(y1, y2);
    let crossPt: Point | null = null;
    for (const ly of MC_LINE_YS) {
      if (yMin <= ly && ly <= yMax && Math.abs(y2 - y1) > 1e-4) {
        const u = (ly - y1) / (y2 - y1);
        crossPt = [mix(x1, x2, u), ly];
        break;
      }
    }
    out.push({cx, cy, ang, crosses: crossPt !== null, crossPt});
  }
  return out;
})();

type McSample = {n: number; pHat: number; piHat: number};

const MC_SERIES: McSample[] = (() => {
  const rng = makeRng(406);
  const out: McSample[] = [];
  let hits = 0;
  for (let n = 1; n <= MC_TOTAL_THROWS; n++) {
    const xNorm = rng() * 0.5; // X / d in [0, 0.5]
    const theta = rng() * (Math.PI * 0.5);
    if (xNorm <= 0.5 * MC_RATIO * Math.sin(theta)) hits++;
    if (n >= 10 && (n <= 120 || n % 10 === 0)) {
      const pHat = hits / n;
      const piHat = pHat > 0.05 ? (2 * MC_RATIO) / pHat : 4.2;
      out.push({n, pHat, piHat});
    }
  }
  return out;
})();

// Precomputed 14 landed needles for s26_buffon_setup (4 floor lines y = 205, 355, 505, 655, d = 150, l = 104)
type SetupNeedle = {cx: number; cy: number; ang: number};
const S26_LINES = [205, 355, 505, 655] as const;
const S26_L = 104;
const S26_NEEDLES: readonly SetupNeedle[] = [
  {cx: 740, cy: 280, ang: 0.24},   // safe inside plank 1
  {cx: 985, cy: 342, ang: 1.18},   // crosses y=355
  {cx: 1265, cy: 278, ang: -0.35}, // safe inside plank 1
  {cx: 1520, cy: 222, ang: 0.96},  // crosses y=205
  {cx: 350, cy: 432, ang: -0.18},  // safe inside plank 2
  {cx: 615, cy: 492, ang: 1.08},   // crosses y=505
  {cx: 870, cy: 430, ang: 0.42},   // safe inside plank 2
  {cx: 1145, cy: 368, ang: -1.24}, // crosses y=355
  {cx: 1410, cy: 430, ang: -0.28}, // safe inside plank 2
  {cx: 1615, cy: 518, ang: 0.92},  // crosses y=505
  {cx: 485, cy: 580, ang: 0.22},   // safe inside plank 3 (callout target!)
  {cx: 795, cy: 642, ang: -1.12},  // crosses y=655
  {cx: 1095, cy: 582, ang: -0.31}, // safe inside plank 3
  {cx: 1385, cy: 640, ang: 1.16},  // crosses y=655 (callout target!)
];

// ---------------------------------------------------------------------------
// Scene 25: Continuous Independence & Product Measures
// ---------------------------------------------------------------------------
function drawS25(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tPdf = on(b, 'pdfFactor', 48);
  const tRect = on(b, 'rectEvent', 48);
  const tCdf = on(b, 'cdfFactor', 44);
  const tExp = on(b, 'expFactor', 44);
  const tTensor = on(b, 'tensorLand', 56);
  const tSupp = on(b, 'rectSupport', 48);

  // Smooth deterministic yaw shift only during tensor-product showcase (zero idle drift)
  const cam = makeCam3D({
    cx: 535,
    cy: 525,
    scale: 840,
    yaw: mix(-0.74, -0.54, tTensor),
    pitch: 0.46,
  });

  // Factorizable marginals: f_X(u) and f_Y(v)
  const fx = (u: number) =>
    0.88 * Math.exp(-Math.pow((u + 0.36) / 0.48, 2)) +
    0.58 * Math.exp(-Math.pow((u - 0.56) / 0.44, 2));
  const fy = (v: number) => 1.04 * Math.exp(-Math.pow((v - 0.08) / 0.62, 2));
  const fxy = (u: number, v: number) => fx(u) * fy(v);

  // 3D base floor grid + axes
  drawGrid3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    z: 0,
    stepX: 0.45,
    stepY: 0.45,
    a: intro * 0.24,
    borderAlpha: intro * 0.58,
    color: P.axis,
    borderColor: P.blue,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.35, 1.35],
    yRange: [-1.35, 1.35],
    zRange: [0, 1.42],
    a: intro * 0.88,
    main: true,
  });

  // 3D axis symbols (well clear of right-side formulas)
  const pX = cam.project([1.56, -1.35, 0]);
  const pY = cam.project([-1.35, 1.58, 0]);
  const pZ = cam.project([-1.35, -1.35, 1.6]);
  g.tex(`\\textcolor{${P.cyan}}{x}`, pX.x, pX.y, 26, 'formula', {a: intro * 0.9});
  g.tex(`\\textcolor{${P.green}}{y}`, pY.x, pY.y, 26, 'formula', {a: intro * 0.9});
  g.tex(`\\textcolor{${P.gold}}{f_{X,Y}}`, pZ.x, pZ.y, 24, 'formula', {a: intro * 0.9});

  // Back-wall marginal profile f_X(x) along y = -1.35 and f_Y(y) along x = -1.35
  const wallSteps = 44;
  const fxPts: Vec3[] = [];
  const fyPts: Vec3[] = [];
  for (let i = 0; i <= wallSteps; i++) {
    const s = mix(-1.25, 1.25, i / wallSteps);
    fxPts.push([s, -1.35, fx(s) * 0.82 * intro]);
    fyPts.push([-1.35, s, fy(s) * 0.82 * intro]);
  }
  drawCurve3D(g, cam, fxPts, P.cyan, {st: 3.0, a: intro * 0.9, glow: 8});
  drawCurve3D(g, cam, fyPts, P.green, {st: 3.0, a: intro * 0.9, glow: 8});

  // Glowing Cartesian rectangle A x B on floor z = 0 (at rectEvent)
  const a0 = -0.68;
  const a1 = 0.22;
  const b0 = -0.44;
  const b1 = 0.56;
  if (tRect > 0.01) {
    const floorRect: Vec3[] = [
      [a0, b0, 0.01],
      [a1, b0, 0.01],
      [a1, b1, 0.01],
      [a0, b1, 0.01],
    ];
    const projFloor: Point[] = floorRect.map((p) => {
      const pr = cam.project(p);
      return [pr.x, pr.y];
    });
    g.poly(projFloor, {fill: P.gold, fillAlpha: 0.26, line: P.gold, st: 2.2, a: tRect, glow: 8, main: false});

    // Highlighted 1D intervals A (on x-axis) and B (on y-axis)
    drawCurve3D(g, cam, [[a0, -1.35, 0.02], [a1, -1.35, 0.02]], P.cyan, {st: 5.5, a: tRect, glow: 12});
    drawCurve3D(g, cam, [[-1.35, b0, 0.02], [-1.35, b1, 0.02]], P.green, {st: 5.5, a: tRect, glow: 12});

    // Vertical drop pillars from surface corners down to A x B
    for (const [ux, vy] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]] as const) {
      drawCurve3D(g, cam, [[ux, vy, 0.01], [ux, vy, fxy(ux, vy) * tPdf]], P.gold, {
        st: 1.6,
        a: tRect * 0.72,
        dashed: true,
      });
    }
  }

  // Luminous Cartesian support perimeter at rectSupport
  if (tSupp > 0.01) {
    const suppRing: Vec3[] = [
      [-1.25, -1.25, 0.015],
      [1.25, -1.25, 0.015],
      [1.25, 1.25, 0.015],
      [-1.25, 1.25, 0.015],
      [-1.25, -1.25, 0.015],
    ];
    drawCurve3D(g, cam, suppRing, P.gold, {st: 3.0, a: tSupp * 0.92, glow: 10});
  }

  // 3D factorizable tensor-product surface f_{X,Y}(x,y) = f_X(x) f_Y(y)
  const surfScale = mix(0.28, 1.0, tPdf);
  drawSurface3D(g, cam, (u, v) => fxy(u, v) * surfScale, [-1.25, 1.25], [-1.25, 1.25], {
    nu: 18,
    nv: 18,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.75,
    a: intro * mix(0.38, 0.66, tPdf),
    yMaxScreen: 860,
    main: true,
  });

  // Highlighted golden roof patch directly above A x B
  if (tRect > 0.01) {
    drawSurface3D(g, cam, (u, v) => fxy(u, v) * surfScale + 0.018, [a0, a1], [b0, b1], {
      nu: 8,
      nv: 8,
      color: P.gold,
      color2: P.yellow,
      wireColor: P.gold,
      wireSt: 1.1,
      a: tRect * 0.78,
      yMaxScreen: 860,
      main: false,
    });
  }

  // Tensor-product scaled cross-section ribs at 3 distinct y-slices
  if (tTensor > 0.01) {
    const sliceYs = [-0.62, 0.08, 0.74];
    sliceYs.forEach((sv, idx) => {
      const rib: Vec3[] = [];
      for (let i = 0; i <= 36; i++) {
        const u = mix(-1.25, 1.25, i / 36);
        rib.push([u, sv, fxy(u, sv) + 0.025]);
      }
      drawCurve3D(g, cam, rib, idx === 1 ? P.gold : P.lightCyan, {
        st: idx === 1 ? 3.2 : 2.2,
        a: tTensor * (idx === 1 ? 0.95 : 0.72),
        glow: idx === 1 ? 10 : 4,
      });
    });
  }

  // Floor label A x B cleanly positioned below front corner of A x B
  if (tRect > 0.05) {
    const pAB = cam.project([0.1, -0.78, 0.02]);
    g.tex(`\\textcolor{${P.gold}}{A \\times B}`, pAB.x, Math.min(835, pAB.y + 18), 28, 'formula', {
      a: tRect,
      glow: 8,
    });
  }

  // Right Column: 4 Factorization Laws + Rectangular Support Rule (ZERO boxes, anchored with drawBrace!)
  const rx = 1435;

  // (1) Joint PDF factorization
  if (tPdf > 0.01) {
    safeText(g, 'Independent Continuous RVs', rx, 98, 24, 'anchor', {color: P.gloss, a: tPdf * 0.9, weight: 700});
    g.tex(
      `\\textcolor{${P.gold}}{f_{X,Y}(x,y)} = \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.green}}{f_Y(y)}`,
      rx,
      158,
      40,
      'formula',
      {a: clamp(tPdf * 1.4), write: tPdf, glow: 10},
    );
    drawBrace(g, 1130, 1740, 206, {dir: 'down', depth: 16, color: P.gold, a: tPdf * 0.82, glow: 6});
  }

  // (2) Rectangular event factorization
  if (tRect > 0.01) {
    g.tex(
      `P(\\textcolor{${P.cyan}}{X \\in A},\\,\\textcolor{${P.green}}{Y \\in B}) = P(\\textcolor{${P.cyan}}{X \\in A})\\,P(\\textcolor{${P.green}}{Y \\in B})`,
      rx,
      304,
      29,
      'formula',
      {a: clamp(tRect * 1.4), write: tRect, glow: 6},
    );
  }

  // (3) Joint CDF factorization
  if (tCdf > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{F_{X,Y}(x,y)} = \\textcolor{${P.cyan}}{F_X(x)}\\,\\textcolor{${P.green}}{F_Y(y)}`,
      rx,
      442,
      36,
      'formula',
      {a: clamp(tCdf * 1.4), write: tCdf, glow: 6},
    );
  }

  // (4) Product expectation factorization
  if (tExp > 0.01) {
    g.tex(
      `\\mathbb{E}\\bigl[\\textcolor{${P.cyan}}{g(X)}\\,\\textcolor{${P.green}}{h(Y)}\\bigr] = \\mathbb{E}[\\textcolor{${P.cyan}}{g(X)}]\\,\\mathbb{E}[\\textcolor{${P.green}}{h(Y)}]`,
      rx,
      578,
      30,
      'formula',
      {a: clamp(tExp * 1.4), write: tExp, glow: 6},
    );
  }

  // (5) Rectangular support rule anchored with upward brace
  if (tSupp > 0.01) {
    drawBrace(g, 1165, 1705, 686, {dir: 'up', depth: 16, color: P.gold, a: tSupp * 0.85, glow: 6});
    safeText(g, 'Cartesian Rectangular Support', rx, 738, 25, 'anchor', {
      color: P.gold,
      a: tSupp,
      weight: 700,
    });
    g.tex(
      `\\operatorname{supp}(X,Y) = \\textcolor{${P.cyan}}{\\operatorname{supp}(X)} \\times \\textcolor{${P.green}}{\\operatorname{supp}(Y)}`,
      rx,
      804,
      28,
      'formula',
      {a: clamp(tSupp * 1.4), write: tSupp, glow: 6},
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 26: Buffon's Needle — Parallel Planks on the Floor (1777)
// ---------------------------------------------------------------------------
function drawS26(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tPlanks = on(b, 'planks', 52);
  const tNeedle = on(b, 'needle', 48);
  const tSafe = on(b, 'safeCross', 48);
  const tQ = on(b, 'question', 48);

  // Subtle historical anchor (zero PPT box)
  safeText(g, "Buffon's Needle  ·  1777", 960, 96, 34, 'anchor', {
    color: P.gold,
    a: intro,
    weight: 700,
  });
  safeText(g, 'Georges-Louis Leclerc, Comte de Buffon', 960, 144, 22, 'gloss', {
    color: P.gloss,
    a: intro * (1 - tPlanks * 0.35),
  });

  // Parallel wooden floor planks (4 luminous horizontal lines, subtle alternating plank sheen via g.poly)
  const xL = 220;
  const xR = 1720;
  const span = xR - xL;
  const plankProg = Math.max(intro * 0.12, tPlanks);

  if (plankProg > 0.01) {
    // Subtle translucent plank sheen bands (NO g.rect!)
    for (let k = 0; k < S26_LINES.length - 1; k++) {
      const yTop = S26_LINES[k];
      const yBot = S26_LINES[k + 1];
      const xCur = xL + span * ease(clamp(plankProg * 1.2 - k * 0.08));
      if (xCur > xL + 4) {
        g.poly(
          [
            [xL, yTop],
            [xCur, yTop],
            [xCur, yBot],
            [xL, yBot],
          ],
          {fill: P.blue, fillAlpha: k % 2 === 0 ? 0.055 : 0.025, a: plankProg, st: 0, main: false},
        );
      }
    }

    // Crisp luminous parallel floor lines
    S26_LINES.forEach((ly, idx) => {
      const p = ease(clamp(plankProg * 1.25 - idx * 0.1));
      if (p > 0.01) {
        const xEnd = mix(xL, xR, p);
        g.line([xL, ly, xEnd, ly], P.lightCyan, 2.8, plankProg * 0.88, false, true, false, 6);
      }
    });

    // Plank spacing dimension d on left margin
    if (tPlanks > 0.25) {
      const aDim = ease((tPlanks - 0.25) / 0.55);
      const yA = S26_LINES[0];
      const yB = S26_LINES[1];
      g.line([164, yA + 4, 164, yB - 4], P.lightCyan, 2.2, aDim * 0.9, true, false, false, 4);
      g.line([164, yB - 4, 164, yA + 4], P.lightCyan, 2.2, aDim * 0.9, true, false, false, 4);
      g.line([148, yA, 198, yA], P.axis, 1.4, aDim * 0.65, false, false, true);
      g.line([148, yB, 198, yB], P.axis, 1.4, aDim * 0.65, false, false, true);
      g.tex(`\\textcolor{${P.lightCyan}}{d}`, 124, (yA + yB) * 0.5, 34, 'formula', {a: aDim, glow: 6});
    }
  }

  // Hero demonstration needle (length l < d) cleanly inside upper-left plank with curly brace
  if (tNeedle > 0.01) {
    const hcx = 435;
    const hcy = 258;
    const halfL = S26_L * 0.5 * ease(tNeedle);
    g.line([hcx - halfL, hcy, hcx + halfL, hcy], P.gold, 5.2, tNeedle, false, true, false, 10);
    drawGlowDot(g, hcx - halfL, hcy, 4.2, P.white, {a: tNeedle, glow: 8});
    drawGlowDot(g, hcx + halfL, hcy, 4.2, P.white, {a: tNeedle, glow: 8});
    drawGlowDot(g, hcx, hcy, 4.5, P.gold, {a: tNeedle, glow: 10});

    drawBrace(g, hcx - S26_L * 0.5, hcx + S26_L * 0.5, hcy + 16, {
      dir: 'down',
      depth: 16,
      color: P.gold,
      a: tNeedle * 0.92,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.gold}}{\\ell} < \\textcolor{${P.lightCyan}}{d}`, hcx, hcy + 62, 30, 'formula', {
      a: clamp(tNeedle * 1.4),
      write: tNeedle,
      glow: 6,
    });
  }

  // 14 animated needles landing smoothly across the planks (gold = crosses, cyan = safe)
  const tossStart = b.row.cues.toss;
  const half = S26_L * 0.5;
  S26_NEEDLES.forEach((n, idx) => {
    const spawnF = tossStart + idx * 54;
    const p = onAt(b, spawnF, 32);
    if (p <= 0.01) return;

    // Gentle descent settle with zero hard switch
    const dropOffset = (1 - p) * 26;
    const cx = n.cx;
    const cy = n.cy - dropOffset;
    const x1 = cx - Math.cos(n.ang) * half;
    const y1 = cy - Math.sin(n.ang) * half;
    const x2 = cx + Math.cos(n.ang) * half;
    const y2 = cy + Math.sin(n.ang) * half;

    // Exact line intersection check on final resting position
    const ry1 = n.cy - Math.sin(n.ang) * half;
    const ry2 = n.cy + Math.sin(n.ang) * half;
    const yMin = Math.min(ry1, ry2);
    const yMax = Math.max(ry1, ry2);
    let crossPt: Point | null = null;
    for (const ly of S26_LINES) {
      if (yMin <= ly && ly <= yMax && Math.abs(ry2 - ry1) > 1e-4) {
        const u = (ly - ry1) / (ry2 - ry1);
        crossPt = [mix(cx - Math.cos(n.ang) * half, cx + Math.cos(n.ang) * half, u), ly];
        break;
      }
    }

    const col = crossPt ? P.gold : P.cyan;
    g.line([x1, y1, x2, y2], col, crossPt ? 4.4 : 3.6, p * (crossPt ? 0.98 : 0.86), false, false, false, crossPt ? 10 : 5);
    drawGlowDot(g, cx, cy, 3.6, P.white, {a: p * 0.85, glow: 5});

    if (crossPt && p > 0.55) {
      const aRing = ease((p - 0.55) / 0.45);
      drawRing(g, crossPt[0], crossPt[1], 11 * aRing, P.gold, {st: 2.2, a: aRing * 0.9, glow: 10});
      drawGlowDot(g, crossPt[0], crossPt[1], 4.2, P.yellow, {a: aRing, glow: 12});
    }
  });

  // Curved callout arcs pointing to one clear safe needle and one clear crossing needle
  if (tSafe > 0.05) {
    const aCall = onAt(b, tossStart + 10 * 54 + 10, 36);
    const aCrossCall = onAt(b, tossStart + 13 * 54 + 10, 36);
    if (aCall > 0.01) {
      drawCalloutArc(g, [510, 706], [492, 594], {bend: -0.22, color: P.cyan, st: 2.2, a: aCall * 0.9, t: aCall});
      safeText(g, 'Safe Inside Plank', 510, 732, 24, 'anchor', {color: P.cyan, a: aCall, weight: 700});
    }
    if (aCrossCall > 0.01) {
      drawCalloutArc(g, [1458, 712], [1406, 662], {bend: 0.24, color: P.gold, st: 2.2, a: aCrossCall * 0.9, t: aCrossCall});
      safeText(g, 'Crosses Line', 1465, 738, 24, 'anchor', {color: P.gold, a: aCrossCall, weight: 700});
    }
  }

  // Focal question teaser at bottom (clean clearance above y=865)
  if (tQ > 0.01) {
    g.tex(
      `P(\\textcolor{${P.gold}}{\\text{cross}}) = f(\\ell, d) \\quad\\longleftrightarrow\\quad \\textcolor{${P.gold}}{\\pi = 3.14159\\dots}`,
      960,
      812,
      36,
      'formula',
      {a: clamp(tQ * 1.4), write: tQ, glow: 10},
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 27: Parameterizing a Random Needle — X and Theta
// ---------------------------------------------------------------------------
function drawS27(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tX = on(b, 'coordX', 48);
  const tRangeX = on(b, 'rangeX', 48);
  const tTheta = on(b, 'coordTheta', 48);
  const tUnifX = on(b, 'uniformX', 48);
  const tUnifT = on(b, 'uniformTheta', 48);
  const tIndep = on(b, 'uniformTheta', 48, 200);

  // Left Half: Zoomed Geometric Anatomy of ONE Landed Needle
  const xL = 115;
  const xR = 985;
  const yTop = 205;
  const yMidPlank = 445; // d/2 = 240 px from yTop
  const yBot = 685;

  // Subtle plank fill (g.poly)
  g.poly(
    [
      [xL, yTop],
      [xR, yTop],
      [xR, yBot],
      [xL, yBot],
    ],
    {fill: P.blue, fillAlpha: 0.045, a: intro, st: 0, main: false},
  );

  // Parallel plank lines & dashed mid-plank symmetry line
  g.line([xL, yTop, xR, yTop], P.lightCyan, 3.4, intro * 0.94, false, true, false, 8);
  g.line([xL, yBot, xR, yBot], P.axis, 2.2, intro * 0.65, false, false, false, 0);
  g.line([xL, yMidPlank, xR, yMidPlank], P.axis, 1.8, intro * 0.62, false, false, true, 0);
  safeText(g, 'Nearest Line', 880, yTop - 28, 21, 'gloss', {color: P.lightCyan, a: intro * 0.85, align: 'right'});

  // Smooth deterministic angle sweep during coordTheta narration (0 -> pi/2 -> 0.68 rad), then settled!
  const sweep1 = onAt(b, 2195, 110); // parallel (0) -> perpendicular (pi/2)
  const sweep2 = onAt(b, 2450, 95);  // perpendicular -> clean resting angle 0.66 rad
  const baseAng = 0.66;
  const theta =
    sweep1 <= 0.001
      ? baseAng
      : sweep2 <= 0.001
        ? mix(0.05, Math.PI * 0.49, sweep1)
        : mix(Math.PI * 0.49, baseAng, sweep2);

  // Hero needle centered at M = (590, 365) (X = 160 px < 240 px = d/2)
  const mx = 590;
  const my = 365;
  const halfLen = 148;
  const nx1 = mx - Math.cos(theta) * halfLen;
  const ny1 = my + Math.sin(theta) * halfLen;
  const nx2 = mx + Math.cos(theta) * halfLen;
  const ny2 = my - Math.sin(theta) * halfLen;

  g.line([nx1, ny1, nx2, ny2], P.cyan, 5.2, intro, false, true, false, 10);
  drawGlowDot(g, nx1, ny1, 4.2, P.lightCyan, {a: intro, glow: 6});
  drawGlowDot(g, nx2, ny2, 4.2, P.lightCyan, {a: intro, glow: 6});
  drawGlowDot(g, mx, my, 7.5, P.white, {a: intro, glow: 14, main: true});

  // Coordinate X: Emerald perpendicular segment from midpoint to nearest line
  if (tX > 0.01) {
    const yEnd = mix(my, yTop, tX);
    g.line([mx, my, mx, yEnd], P.green, 3.8, tX, true, true, false, 10);
    drawGlowDot(g, mx, yTop, 5.0, P.green, {a: tX, glow: 10});
    drawRightAngleMark(g, mx, yTop, 16, 0, 0, 16, P.green, tX * 0.85);
    g.tex(`\\textcolor{${P.green}}{X}`, mx - 38, (my + yTop) * 0.5, 36, 'formula', {
      a: clamp(tX * 1.4),
      write: tX,
      glow: 8,
    });
  }

  // Range of X: 0 <= X <= d/2 bracket on left side of plank
  if (tRangeX > 0.01) {
    const bx = 185;
    g.line([bx, yTop + 4, bx, yMidPlank - 4], P.green, 2.4, tRangeX * 0.88, true, false, false, 6);
    g.line([bx, yMidPlank - 4, bx, yTop + 4], P.green, 2.4, tRangeX * 0.88, true, false, false, 6);
    g.tex(`\\frac{d}{2}`, 142, (yTop + yMidPlank) * 0.5, 28, 'formula', {color: P.green, a: tRangeX});
    g.tex(`0 \\le \\textcolor{${P.green}}{X} \\le \\frac{d}{2}`, 332, 330, 28, 'formula', {
      a: clamp(tRangeX * 1.4),
      write: tRangeX,
      glow: 6,
    });
  }

  // Coordinate Theta: Dashed horizontal reference + luminous golden acute angle arc
  if (tTheta > 0.01) {
    g.line([mx - 125, my, mx + 175, my], P.gloss, 2.0, tTheta * 0.78, false, false, true);
    const arcR = 78;
    const arcPts = circularArcPts(mx, my, arcR, 0, -theta, 28);
    const wedge: Point[] = [[mx, my], ...arcPts];
    g.poly(wedge, {fill: P.gold, fillAlpha: 0.18, a: tTheta, st: 0, main: false});
    g.path(arcPts, P.gold, 3.4, tTheta, true, false, 10);
    g.tex(`\\textcolor{${P.gold}}{\\Theta}`, mx + 110, my - 34, 34, 'formula', {
      a: clamp(tTheta * 1.4),
      write: tTheta,
      glow: 8,
    });
    g.tex(`0 \\le \\textcolor{${P.gold}}{\\Theta} \\le \\frac{\\pi}{2}`, 545, 768, 30, 'formula', {
      a: clamp(tTheta * 1.4),
      write: tTheta,
      glow: 6,
    });
  }

  // Right Half: Two Uniform Marginal PDF Plots (X on top, Theta below)
  const axX = createAxes2D({x0: 1175, y0: 365, x1: 1755, y1: 190, xRange: [0, 1.2], yRange: [0, 1.32]});
  if (tUnifX > 0.01) {
    drawAxes2D(g, axX, {a: tUnifX, gridAlpha: 0.12, axisColor: P.gloss, main: true});
    const xEnd = axX.px(1.0);
    const yVal = axX.py(1.0);
    const xCur = mix(axX.x0, xEnd, tUnifX);
    g.poly(
      [
        [axX.x0, axX.y0],
        [xCur, axX.y0],
        [xCur, yVal],
        [axX.x0, yVal],
      ],
      {fill: P.green, fillAlpha: 0.24, a: tUnifX, st: 0, main: false},
    );
    g.line([axX.x0, yVal, xCur, yVal], P.green, 4.0, tUnifX, false, true, false, 10);
    g.line([xEnd, axX.y0, xEnd, yVal], P.green, 2.0, tUnifX * 0.78, false, false, true);

    g.tex(`\\textcolor{${P.green}}{f_X(x) = \\frac{2}{d}}`, 1465, 134, 32, 'formula', {
      a: clamp(tUnifX * 1.4),
      write: tUnifX,
      glow: 8,
    });
    g.tex(`0`, axX.x0, axX.y0 + 30, 22, 'formula', {color: P.gloss, a: tUnifX});
    g.tex(`\\frac{d}{2}`, xEnd, axX.y0 + 36, 24, 'formula', {color: P.green, a: tUnifX});
    g.tex(`\\frac{2}{d}`, axX.x0 - 38, yVal, 24, 'formula', {color: P.green, a: tUnifX});
  }

  const axT = createAxes2D({x0: 1175, y0: 695, x1: 1755, y1: 520, xRange: [0, 1.2], yRange: [0, 1.32]});
  if (tUnifT > 0.01) {
    drawAxes2D(g, axT, {a: tUnifT, gridAlpha: 0.12, axisColor: P.gloss, main: true});
    const xEnd = axT.px(1.0);
    const yVal = axT.py(1.0);
    const xCur = mix(axT.x0, xEnd, tUnifT);
    g.poly(
      [
        [axT.x0, axT.y0],
        [xCur, axT.y0],
        [xCur, yVal],
        [axT.x0, yVal],
      ],
      {fill: P.gold, fillAlpha: 0.24, a: tUnifT, st: 0, main: false},
    );
    g.line([axT.x0, yVal, xCur, yVal], P.gold, 4.0, tUnifT, false, true, false, 10);
    g.line([xEnd, axT.y0, xEnd, yVal], P.gold, 2.0, tUnifT * 0.78, false, false, true);

    g.tex(`\\textcolor{${P.gold}}{f_\\Theta(\\theta) = \\frac{2}{\\pi}}`, 1465, 464, 32, 'formula', {
      a: clamp(tUnifT * 1.4),
      write: tUnifT,
      glow: 8,
    });
    g.tex(`0`, axT.x0, axT.y0 + 30, 22, 'formula', {color: P.gloss, a: tUnifT});
    g.tex(`\\frac{\\pi}{2}`, xEnd, axT.y0 + 36, 24, 'formula', {color: P.gold, a: tUnifT});
    g.tex(`\\frac{2}{\\pi}`, axT.x0 - 38, yVal, 24, 'formula', {color: P.gold, a: tUnifT});
  }

  // Independence summary badge below plots (strictly y <= 820)
  if (tIndep > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{X} \\perp \\textcolor{${P.gold}}{\\Theta} \\quad\\text{(Independent Uniform)}`,
      1465,
      812,
      28,
      'formula',
      {a: clamp(tIndep * 1.4), write: tIndep, glow: 6},
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 28: The Sine-Arch Crossing Geometry
// ---------------------------------------------------------------------------
function drawS28(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tHyp = on(b, 'hypotenuse', 48);
  const tReach = on(b, 'vertReach', 48);
  const tCross = on(b, 'crossCond', 52);
  const tRect = on(b, 'paramRect', 48);
  const tArch = on(b, 'sineArch', 64);
  const tReg = on(b, 'regions', 48);

  // Left Half: Zoomed Right Triangle of the Half-Needle
  const yLine = 235;
  g.line([100, yLine, 855, yLine], P.lightCyan, 3.4, intro * 0.94, false, true, false, 8);
  safeText(g, 'Nearest Parallel Line', 475, yLine - 30, 22, 'gloss', {color: P.lightCyan, a: intro * 0.85});

  // Smoothly slide midpoint upward at crossCond so the tip visibly crosses yLine!
  const mx = 265;
  const my = mix(512, 446, tCross);
  const halfLen = 308;
  const theta = 0.80;
  const dx = Math.cos(theta) * halfLen; // ~214.6
  const dy = Math.sin(theta) * halfLen; // ~220.9
  const tx = mx + dx;
  const ty = my - dy; // starts at 291 (miss), slides to 225 (crosses yLine=235!)
  const cx = tx;
  const cy = my;

  // Faint lower half-needle continuation so midpoint M is unmistakable
  g.line([mx, my, mx - dx * 0.36, my + dy * 0.36], P.cyan, 3.4, intro * 0.35, false, false, true);

  // Shaded right triangle M - C - T
  g.poly(
    [
      [mx, my],
      [cx, cy],
      [tx, ty],
    ],
    {fill: P.blue, fillAlpha: 0.14, a: intro, st: 0, main: false},
  );

  // Horizontal leg M -> C + right-angle square at C
  g.line([mx, my, cx, cy], P.gloss, 2.2, intro * 0.82, false, false, true);
  drawRightAngleMark(g, cx, cy, -18, 0, 0, -18, P.gloss, intro * 0.85);

  // Hypotenuse (half-needle) M -> T
  g.line([mx, my, tx, ty], P.cyan, 5.2, intro, false, true, false, 10);
  drawGlowDot(g, mx, my, 7.5, P.white, {a: intro, glow: 14, main: true});
  drawGlowDot(g, tx, ty, 5.5, tCross > 0.5 ? P.gold : P.cyan, {a: intro, glow: 12});

  // Angle arc Theta at midpoint M
  const arcPts = circularArcPts(mx, my, 66, 0, -theta, 24);
  g.poly([[mx, my], ...arcPts], {fill: P.gold, fillAlpha: 0.18, a: Math.max(intro * 0.5, tHyp), st: 0, main: false});
  g.path(arcPts, P.gold, 3.0, Math.max(intro * 0.5, tHyp), false, false, 8);
  g.tex(`\\textcolor{${P.gold}}{\\Theta}`, mx + 88, my - 26, 30, 'formula', {a: Math.max(intro * 0.5, tHyp)});

  // Hypotenuse label l/2
  if (tHyp > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\frac{\\ell}{2}}`, mx + dx * 0.38 - 32, my - dy * 0.56 - 14, 34, 'formula', {
      a: clamp(tHyp * 1.4),
      write: tHyp,
      glow: 8,
    });
  }

  // Vertical reach leg C -> T in radiant gold
  if (tReach > 0.01) {
    const yCur = mix(cy, ty, tReach);
    g.line([cx, cy, cx, yCur], P.gold, 4.4, tReach, true, true, false, 12);
    g.tex(`\\textcolor{${P.gold}}{\\frac{\\ell}{2}\\sin\\Theta}`, cx + 98, (cy + ty) * 0.5, 32, 'formula', {
      a: clamp(tReach * 1.4),
      write: tReach,
      glow: 8,
    });
  }

  // Midpoint perpendicular distance X on the left (emerald)
  const xBar = 185;
  g.line([xBar, yLine + 3, xBar, my - 3], P.green, 3.2, intro * 0.92, true, false, false, 8);
  g.line([xBar, my - 3, xBar, yLine + 3], P.green, 3.2, intro * 0.92, true, false, false, 8);
  g.line([xBar, my, mx - 8, my], P.green, 1.5, intro * 0.55, false, false, true);
  g.tex(`\\textcolor{${P.green}}{X}`, xBar - 34, (yLine + my) * 0.5, 34, 'formula', {a: intro, glow: 8});

  // Glowing golden intersection ring once the tip crosses yLine
  if (ty < yLine) {
    const uHit = (yLine - my) / (ty - my);
    const hx = mix(mx, tx, uHit);
    const aHit = clamp((yLine - ty) / 8);
    drawRing(g, hx, yLine, 14 * aHit, P.gold, {st: 2.8, a: aHit, glow: 12});
    drawGlowDot(g, hx, yLine, 5.2, P.yellow, {a: aHit, glow: 14});
  }

  // Hero crossing inequality at bottom-left
  if (tCross > 0.01) {
    safeText(g, 'Crossing Condition', 475, 706, 23, 'anchor', {color: P.gloss, a: tCross * 0.9, weight: 700});
    g.tex(
      `\\textcolor{${P.green}}{X} \\;\\le\\; \\textcolor{${P.gold}}{\\frac{\\ell}{2}\\sin\\Theta}`,
      475,
      780,
      44,
      'formula',
      {a: clamp(tCross * 1.4), write: tCross, glow: 12},
    );
  }

  // Right Half: 2D Parameter Plane (Theta in [0, pi/2], X in [0, d/2]) + Sine Arch
  const ax = createAxes2D({
    x0: 1065,
    y0: 675,
    x1: 1785,
    y1: 195,
    xRange: [0, Math.PI * 0.5],
    yRange: [0, 1.0],
  });
  const ratio = 0.72; // l/d = 0.72 < 1 so peak l/2 sits visibly below ceiling d/2

  if (tRect > 0.01) {
    drawAxes2D(g, ax, {a: tRect, gridAlpha: 0.12, axisColor: P.gloss, main: true});

    // Parameter rectangle boundary (g.path, NO g.rect!)
    const xMaxPx = ax.px(Math.PI * 0.5);
    const yCeilPx = ax.py(1.0);
    const yPeakPx = ax.py(ratio);
    g.path(
      [
        [ax.x0, yCeilPx],
        [xMaxPx, yCeilPx],
        [xMaxPx, ax.y0],
      ],
      P.lightCyan,
      2.2,
      tRect * 0.85,
      false,
      true,
      4,
    );

    // Subtle peak guide at l/2
    if (tArch > 0.2) {
      const aGuide = ease((tArch - 0.2) / 0.5);
      g.line([ax.x0, yPeakPx, xMaxPx, yPeakPx], P.gold, 1.5, aGuide * 0.5, false, false, true);
      g.tex(`\\textcolor{${P.gold}}{\\frac{\\ell}{2}}`, ax.x0 - 38, yPeakPx, 26, 'formula', {a: aGuide});
    }

    // Crisp parameter axis labels (single origin 0)
    g.tex(`\\textcolor{${P.green}}{X}`, ax.x0, 146, 30, 'formula', {a: tRect});
    g.tex(`\\textcolor{${P.lightCyan}}{\\frac{d}{2}}`, ax.x0 - 38, yCeilPx, 26, 'formula', {a: tRect});
    g.tex(`0`, ax.x0 - 26, ax.y0 + 28, 22, 'formula', {color: P.gloss, a: tRect});
    g.tex(`\\frac{\\pi}{2}`, xMaxPx, ax.y0 + 38, 26, 'formula', {color: P.gold, a: tRect});
    g.tex(`\\textcolor{${P.gold}}{\\Theta}`, (ax.x0 + xMaxPx) * 0.5, ax.y0 + 46, 30, 'formula', {a: tRect});
  }

  // Shaded Crossing Region (under sine arch) & Safe Miss Region (above sine arch)
  if (tReg > 0.01) {
    const segs = 48;
    const underPts: Point[] = [[ax.x0, ax.y0]];
    const overPts: Point[] = [[ax.x0, ax.py(1.0)]];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 0.5;
      underPts.push([ax.px(th), ax.py(ratio * Math.sin(th))]);
    }
    underPts.push([ax.px(Math.PI * 0.5), ax.y0]);

    for (let i = segs; i >= 0; i--) {
      const th = (i / segs) * Math.PI * 0.5;
      overPts.push([ax.px(th), ax.py(ratio * Math.sin(th))]);
    }
    overPts.push([ax.x0, ax.py(1.0)]);

    g.poly(underPts, {fill: P.gold, fillAlpha: 0.28, a: tReg, st: 0, main: false});
    g.poly(
      [[ax.x0, ax.py(1.0)], [ax.px(Math.PI * 0.5), ax.py(1.0)], ...overPts.slice(1)],
      {fill: P.cyan, fillAlpha: 0.09, a: tReg, st: 0, main: false},
    );

    safeText(g, 'Crossing', 1585, 558, 28, 'anchor', {color: P.gold, a: tReg, weight: 700});
    safeText(g, 'Safe Miss', 1230, 385, 25, 'anchor', {color: P.cyan, a: tReg, weight: 700});
  }

  // Luminous Gold Sine Arch x = (l/2) sin(theta)
  if (tArch > 0.01) {
    drawCurve2D(g, ax, (th) => ratio * Math.sin(th), {
      steps: 80,
      color: P.gold,
      st: 4.8,
      a: 1,
      t: tArch,
      glow: 14,
      main: true,
    });
    const thHead = mix(0, Math.PI * 0.5, tArch);
    const hx = ax.px(thHead);
    const hy = ax.py(ratio * Math.sin(thHead));
    drawGlowDot(g, hx, hy, 6.5, P.yellow, {a: clamp(tArch * 2), glow: 14});

    const aCurveLbl = ease((tArch - 0.35) / 0.55);
    if (aCurveLbl > 0.01) {
      g.tex(`x = \\textcolor{${P.gold}}{\\frac{\\ell}{2}\\sin\\theta}`, 1445, 256, 30, 'formula', {
        a: aCurveLbl,
        glow: 8,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 29: Integrating Under the Sine Arch — 2l / (pi d)
// ---------------------------------------------------------------------------
function drawS29(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tJoint = on(b, 'jointPdf', 48);
  const tSetup = on(b, 'setupInt', 48);
  const tInner = on(b, 'innerInt', 52);
  const tOuter = on(b, 'outerSweep', 52);
  const tFinal = on(b, 'finalResult', 52);

  // Left Half: Animated Vertical Ribbon Sweep Under the Sine Arch
  const ax = createAxes2D({
    x0: 155,
    y0: 700,
    x1: 860,
    y1: 210,
    xRange: [0, Math.PI * 0.5],
    yRange: [0, 1.0],
  });
  const ratio = 0.72;
  const xMaxPx = ax.px(Math.PI * 0.5);
  const yCeilPx = ax.py(1.0);
  const yPeakPx = ax.py(ratio);

  // Constant plateau tint across full parameter rectangle
  g.poly(
    [
      [ax.x0, yCeilPx],
      [xMaxPx, yCeilPx],
      [xMaxPx, ax.y0],
      [ax.x0, ax.y0],
    ],
    {fill: P.blue, fillAlpha: 0.08, a: intro, st: 0, main: false},
  );
  drawAxes2D(g, ax, {a: intro, gridAlpha: 0.1, axisColor: P.gloss, main: true});
  g.path(
    [
      [ax.x0, yCeilPx],
      [xMaxPx, yCeilPx],
      [xMaxPx, ax.y0],
    ],
    P.lightCyan,
    2.0,
    intro * 0.8,
    false,
    true,
  );
  g.line([ax.x0, yPeakPx, xMaxPx, yPeakPx], P.gold, 1.4, intro * 0.45, false, false, true);

  // Axis labels
  g.tex(`\\textcolor{${P.green}}{X}`, ax.x0, 162, 28, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.lightCyan}}{\\frac{d}{2}}`, ax.x0 - 38, yCeilPx, 24, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.gold}}{\\frac{\\ell}{2}}`, ax.x0 - 38, yPeakPx, 24, 'formula', {a: intro});
  g.tex(`0`, ax.x0 - 26, ax.y0 + 28, 22, 'formula', {color: P.gloss, a: intro});
  g.tex(`\\frac{\\pi}{2}`, xMaxPx, ax.y0 + 38, 24, 'formula', {color: P.gold, a: intro});
  g.tex(`\\textcolor{${P.gold}}{\\Theta}`, (ax.x0 + xMaxPx) * 0.5, ax.y0 + 46, 28, 'formula', {a: intro});

  // Subtle constant-density tag in upper-left open plateau
  if (tJoint > 0.01) {
    g.tex(`f_{X,\\Theta} = \\textcolor{${P.cyan}}{\\frac{4}{\\pi d}}`, 345, 312, 26, 'formula', {
      a: tJoint * 0.92,
      glow: 6,
    });
  }

  // Step 1: Single fixed-angle vertical dx ribbon growing upward (innerInt -> fades cleanly at outerSweep)
  const aSingleRibbon = tInner * off(b, 'outerSweep', 28);
  if (aSingleRibbon > 0.01) {
    const th0 = 0.96;
    const hVal = ratio * Math.sin(th0) * ease(clamp(tInner * 1.15));
    const sx = ax.px(th0);
    const rw = 24;
    const syTop = ax.py(hVal);
    g.poly(
      [
        [sx - rw * 0.5, ax.y0],
        [sx + rw * 0.5, ax.y0],
        [sx + rw * 0.5, syTop],
        [sx - rw * 0.5, syTop],
      ],
      {fill: P.green, fillAlpha: 0.44, line: P.gold, st: 2.2, a: aSingleRibbon, glow: 10, main: false},
    );
    drawGlowDot(g, sx, syTop, 5.5, P.gold, {a: aSingleRibbon, glow: 12});
    g.tex(`\\textcolor{${P.green}}{dx}`, sx + 38, (ax.y0 + syTop) * 0.5, 28, 'formula', {
      a: aSingleRibbon,
      glow: 6,
    });
  }

  // Step 2: Animated 32-ribbon sweep from theta = 0 to pi/2
  const sweepProg = onAt(b, b.row.cues.outerSweep, 540);
  if (sweepProg > 0.005) {
    const N = 32;
    const dTh = (Math.PI * 0.5) / N;
    for (let i = 0; i < N; i++) {
      const uStrip = ease(clamp((sweepProg * (N + 3) - i) / 3));
      if (uStrip <= 0.01) continue;
      const thL = i * dTh;
      const thR = (i + 1) * dTh;
      const thM = (thL + thR) * 0.5;
      const sy = ax.py(ratio * Math.sin(thM) * uStrip);
      const x0 = ax.px(thL) + 1;
      const x1 = ax.px(thR) - 1;
      const isFront = uStrip > 0.05 && uStrip < 0.98;
      g.poly(
        [
          [x0, ax.y0],
          [x1, ax.y0],
          [x1, sy],
          [x0, sy],
        ],
        {
          fill: isFront ? P.yellow : P.gold,
          fillAlpha: isFront ? 0.52 : 0.32,
          line: P.gold,
          st: 0.9,
          a: uStrip,
          main: false,
        },
      );
    }
  }

  // Always draw luminous gold sine arch on top of ribbons
  drawCurve2D(g, ax, (th) => ratio * Math.sin(th), {
    steps: 80,
    color: P.gold,
    st: 4.4,
    a: intro,
    t: Math.max(intro, 0),
    glow: 12,
    main: true,
  });

  // Right Half: Step-by-Step Algebraic Evaluation with Strictly Non-Overlapping phaseSwap!
  const rx = 1410;

  // Persistent top joint-density equation
  if (tJoint > 0.01) {
    g.tex(
      `f_{X,\\Theta}(x,\\theta) = \\frac{2}{d}\\cdot\\frac{2}{\\pi} = \\textcolor{${P.cyan}}{\\frac{4}{\\pi d}}`,
      rx,
      142,
      36,
      'formula',
      {a: clamp(tJoint * 1.4), write: tJoint, glow: 8},
    );
    g.line([1060, 212, 1760, 212], P.axis, 1.5, tJoint * 0.55);
  }

  // Strictly mutually exclusive 3-phase chain at center (rx, 412)
  const [phaseAOut, phaseBIn] = phaseSwap(tInner);
  const [phaseBOut, phaseCIn] = phaseSwap(tOuter);
  const aPhaseA = tSetup * phaseAOut;
  const aPhaseB = phaseBIn * phaseBOut;
  const aPhaseC = phaseCIn;

  // Phase A: Double integral setup
  if (aPhaseA > 0.005) {
    safeText(g, 'Double Integral', rx, 294, 24, 'anchor', {color: P.lightCyan, a: aPhaseA, weight: 700});
    g.tex(
      `P(\\text{cross}) = \\int_0^{\\pi/2}\\!\\int_0^{\\frac{\\ell}{2}\\sin\\theta} \\textcolor{${P.cyan}}{\\frac{4}{\\pi d}}\\,dx\\,d\\theta`,
      rx,
      412,
      34,
      'formula',
      {a: clamp(tSetup * 1.4) * phaseAOut, write: tSetup, glow: 8},
    );
  }

  // Phase B: Inner x-integral evaluated
  if (aPhaseB > 0.005) {
    safeText(g, 'Inner x-Integral', rx, 294, 24, 'anchor', {color: P.green, a: aPhaseB, weight: 700});
    g.tex(
      `= \\int_0^{\\pi/2} \\textcolor{${P.cyan}}{\\frac{4}{\\pi d}}\\cdot\\textcolor{${P.gold}}{\\frac{\\ell}{2}\\sin\\theta}\\,d\\theta = \\frac{2\\ell}{\\pi d}\\int_0^{\\pi/2}\\textcolor{${P.gold}}{\\sin\\theta}\\,d\\theta`,
      rx,
      412,
      28,
      'formula',
      {a: aPhaseB, glow: 8},
    );
  }

  // Phase C: Outer theta antiderivative evaluation
  if (aPhaseC > 0.005) {
    safeText(g, 'Sweep Theta from 0 to pi/2', rx, 294, 24, 'anchor', {color: P.gold, a: aPhaseC, weight: 700});
    g.tex(
      `= \\frac{2\\ell}{\\pi d}\\Bigl[\\textcolor{${P.green}}{-\\cos\\theta}\\Bigr]_0^{\\pi/2} = \\frac{2\\ell}{\\pi d}\\cdot\\textcolor{${P.green}}{1}`,
      rx,
      412,
      34,
      'formula',
      {a: aPhaseC, glow: 8},
    );
  }

  // Bottom Climax: Zoom Ribbon -> Immortal Buffon Formula 2l / (pi d)
  if (tFinal > 0.01) {
    g.zoomRibbon([1185, 1635, 474], [1105, 1715, 586], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      a: tFinal * 0.78,
      fillAlpha: 0.16,
      st: 1.5,
      t: tFinal,
      main: false,
    });
    g.tex(
      `P(\\text{cross}) = \\textcolor{${P.gold}}{\\frac{2\\ell}{\\pi d}}`,
      rx,
      664,
      56,
      'formula',
      {a: clamp(tFinal * 1.4), write: tFinal, glow: 14},
    );
    drawBrace(g, 1145, 1675, 742, {dir: 'down', depth: 18, color: P.gold, a: tFinal * 0.9, glow: 8});
    safeText(g, "Buffon's Formula (1777)", rx, 796, 25, 'anchor', {
      color: P.gold,
      a: tFinal,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 30: 300gsm Archival Cotton-Paper Plate #2 — Buffon's Needle & Pi
// CRITICAL: PAPER_INK ONLY inside g.paper(), ZERO idle motion (60f shimmer = 0)
// ---------------------------------------------------------------------------
function drawS30(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const t1 = on(b, 'step1', 46);
  const t2 = on(b, 'step2', 46);
  const t3 = on(b, 'step3', 46);
  const t4 = on(b, 'step4', 46); // settles cleanly at frame 2958 (359f before shimmer window!)

  // Full 300gsm archival cotton-paper plate strictly inside y <= 860
  const px = 128;
  const py = 82;
  const pw = 1664;
  const ph = 778;
  g.paper([px, py, pw, ph], intro, 30517);

  // Header & double booktabs rule
  safeText(g, "Theorem  ·  Buffon's Needle & Transcendental Pi", px + 52, py + 60, 30, 'anchor', {
    color: INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Geometric Probability (1777)', px + pw - 52, py + 60, 22, 'gloss', {
    color: INK.prussian,
    a: intro * 0.88,
    align: 'right',
  });
  g.booktabsRule(px + 48, px + pw - 48, py + 92, INK.carbon, {a: intro * 0.92, t: intro, double: true});

  // Left Column (x = 180..1115): 4 Archival Steps
  const lx = px + 56;
  const fx = px + 638;

  // Step 1: Joint Uniform Density 4 / (pi d)
  if (t1 > 0.01) {
    g.watercolor([px + 265, py + 124, 710, 96], INK.prussianWash, {a: t1 * 0.22, t: t1, seed: 41});
    safeText(g, '(1) Joint Density', lx, py + 174, 22, 'gloss', {
      color: INK.prussian,
      a: t1,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `f_{X,\\Theta}(x,\\theta) = \\textcolor{${INK.prussian}}{\\frac{4}{\\pi d}}, \\quad (x,\\theta)\\in\\bigl[0,\\tfrac{d}{2}\\bigr]\\!\\times\\!\\bigl[0,\\tfrac{\\pi}{2}\\bigr]`,
      fx,
      py + 174,
      32,
      'formula',
      {color: INK.carbon, a: clamp(t1 * 1.4), write: t1, ink: 'fountain'},
    );
  }

  g.booktabsRule(lx, px + 986, py + 242, INK.faintRule, {a: t2 * 0.65, t: t2, double: false});

  // Step 2: Crossing Probability = 2l / (pi d)
  if (t2 > 0.01) {
    safeText(g, '(2) Crossing Prob.', lx, py + 318, 22, 'gloss', {
      color: INK.emerald,
      a: t2,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `P(\\text{cross}) = \\frac{\\ell / 2}{\\pi d / 4} = \\textcolor{${INK.emerald}}{\\frac{2\\ell}{\\pi d}} \\qquad (\\ell < d)`,
      fx,
      py + 318,
      34,
      'formula',
      {color: INK.carbon, a: clamp(t2 * 1.4), write: t2, ink: 'fountain'},
    );
  }

  g.booktabsRule(lx, px + 986, py + 390, INK.faintRule, {a: t3 * 0.65, t: t3, double: false});

  // Step 3: Solving Directly for Pi (warm gold watercolor highlight)
  if (t3 > 0.01) {
    g.watercolor([px + 265, py + 418, 710, 102], INK.goldWash, {a: t3 * 0.28, t: t3, seed: 73});
    safeText(g, '(3) Solving for Pi', lx, py + 470, 22, 'gloss', {
      color: INK.vermilion,
      a: t3,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `\\textcolor{${INK.vermilion}}{\\pi} = \\frac{2\\ell}{d \\cdot P(\\text{cross})}`,
      fx,
      py + 470,
      44,
      'formula',
      {color: INK.carbon, a: clamp(t3 * 1.4), write: t3, ink: 'fountain'},
    );
  }

  g.booktabsRule(lx, px + 986, py + 544, INK.faintRule, {a: t4 * 0.65, t: t4, double: false});

  // Step 4: Special Case l = d / 2 => P(cross) = 1 / pi
  if (t4 > 0.01) {
    g.watercolor([px + 265, py + 572, 710, 92], INK.emeraldWash, {a: t4 * 0.18, t: t4, seed: 97});
    safeText(g, '(4) Half-Spacing', lx, py + 620, 22, 'gloss', {
      color: INK.ochre,
      a: t4,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `\\ell = \\frac{d}{2} \\;\\implies\\; P(\\text{cross}) = \\textcolor{${INK.vermilion}}{\\frac{1}{\\pi}}`,
      fx,
      py + 620,
      36,
      'formula',
      {color: INK.carbon, a: clamp(t4 * 1.4), write: t4, ink: 'fountain'},
    );
  }

  // Right Column (x = 1142..1740): Hand-Inked Sine-Arch Watercolor Sketch
  const divX = px + 1014; // 1142
  g.inkLine([divX, py + 120, divX, py + ph - 98], INK.faintRule, {
    st: 1.4,
    a: intro * 0.58,
    t: intro,
    seed: 19,
  });

  const ox = 1235;
  const oy = 648;
  const xEnd = 1665;
  const yCeil = 288;
  const yPeak = 396; // 0.70 of [288..648]

  if (t1 > 0.01) {
    // Hand-inked axes & parameter rectangle boundary
    g.inkLine([ox, oy, xEnd + 34, oy], INK.carbon, {st: 2.2, a: t1 * 0.9, t: t1, arrow: true, seed: 21});
    g.inkLine([ox, oy, ox, yCeil - 34], INK.carbon, {st: 2.2, a: t1 * 0.9, t: t1, arrow: true, seed: 22});
    g.inkLine([ox, yCeil, xEnd, yCeil], INK.faintRule, {st: 1.6, a: t1 * 0.78, t: t1, dashed: true, seed: 23});
    g.inkLine([xEnd, oy, xEnd, yCeil], INK.faintRule, {st: 1.6, a: t1 * 0.78, t: t1, dashed: true, seed: 24});

    g.tex(`x`, ox, yCeil - 58, 24, 'formula', {color: INK.carbon, a: t1, ink: 'fountain'});
    g.tex(`\\tfrac{d}{2}`, ox - 40, yCeil, 22, 'formula', {color: INK.sepia, a: t1, ink: 'fountain'});
    g.tex(`0`, ox - 24, oy + 26, 20, 'formula', {color: INK.sepia, a: t1, ink: 'fountain'});
    g.tex(`\\theta`, (ox + xEnd) * 0.5, oy + 38, 24, 'formula', {color: INK.carbon, a: t1, ink: 'fountain'});
    g.tex(`\\tfrac{\\pi}{2}`, xEnd, oy + 38, 22, 'formula', {color: INK.sepia, a: t1, ink: 'fountain'});
    safeText(g, 'Sine-Arch Geometry', (ox + xEnd) * 0.5, oy + 82, 21, 'gloss', {
      color: INK.sepia,
      a: t1 * 0.9,
    });
  }

  // Hand-inked vermilion sine arch + translucent gold watercolor fill under the arch
  if (t2 > 0.01) {
    const segs = 36;
    const archPoly: Point[] = [[ox, oy]];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const sx = mix(ox, xEnd, u);
      const sy = mix(oy, yPeak, Math.sin(u * Math.PI * 0.5));
      archPoly.push([sx, sy]);
    }
    archPoly.push([xEnd, oy]);

    g.poly(archPoly, {fill: INK.goldWash, fillAlpha: 0.34, a: t2, st: 0, main: false});
    const innerArchPoly: Point[] = [[ox + 10, oy - 6]];
    for (let i = 1; i <= segs; i++) {
      const u = i / segs;
      const sx = mix(ox + 10, xEnd - 6, u);
      const sy = mix(oy - 6, yPeak + 10, Math.sin(u * Math.PI * 0.5));
      innerArchPoly.push([sx, sy]);
    }
    innerArchPoly.push([xEnd - 6, oy - 6]);
    g.poly(innerArchPoly, {fill: INK.goldWash, fillAlpha: 0.16, a: t2, st: 0, main: false});

    // Peak guide line at l/2
    g.inkLine([ox, yPeak, xEnd, yPeak], INK.vermilion, {st: 1.4, a: t2 * 0.58, t: t2, dashed: true, seed: 25});
    g.tex(`\\tfrac{\\ell}{2}`, ox - 40, yPeak, 22, 'formula', {color: INK.vermilion, a: t2, ink: 'fountain'});

    // Fountain-pen cubic Bezier sine arch
    g.inkBezier(
      [ox, oy],
      [ox + (xEnd - ox) * 0.32, oy - (oy - yPeak) * 0.68],
      [ox + (xEnd - ox) * 0.66, yPeak],
      [xEnd, yPeak],
      INK.vermilion,
      {st: 3.4, a: t2, t: t2, seed: 29, wobble: 0.55},
    );

    g.tex(`x = \\tfrac{\\ell}{2}\\sin\\theta`, (ox + xEnd) * 0.5 + 10, yPeak - 52, 24, 'formula', {
      color: INK.prussian,
      a: t2,
      ink: 'fountain',
    });
    g.tex(`\\text{Area} = \\tfrac{\\ell}{2}`, ox + (xEnd - ox) * 0.64, oy - 86, 24, 'formula', {
      color: INK.vermilion,
      a: t2,
      ink: 'fountain',
    });
  }

  // Footer double booktabs rule & pure-English textbook citation
  g.booktabsRule(px + 48, px + pw - 48, py + ph - 72, INK.carbon, {a: intro * 0.88, t: intro, double: true});
  safeText(
    g,
    'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.5 (Buffon, 1777)',
    px + pw - 52,
    py + ph - 36,
    20,
    'source',
    {color: INK.sepia, a: intro * 0.88, align: 'right'},
  );
}

// ---------------------------------------------------------------------------
// Scene 31: Live Monte Carlo Simulation & Estimating Pi
// ---------------------------------------------------------------------------
function drawS31(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tDrop = on(b, 'dropNeedles', 42);
  const tPi = on(b, 'piTrace', 48);
  const tSlow = on(b, 'slowRate', 48);
  const tMC = on(b, 'monteCarlo', 48);

  // Left Half: Parallel Floor Planks Accumulating 72 Deterministic Needles
  const x0 = MC_BOARD_X0;
  const x1 = MC_BOARD_X1;
  for (let k = 0; k < MC_LINE_YS.length - 1; k++) {
    g.poly(
      [
        [x0, MC_LINE_YS[k]],
        [x1, MC_LINE_YS[k]],
        [x1, MC_LINE_YS[k + 1]],
        [x0, MC_LINE_YS[k + 1]],
      ],
      {fill: P.blue, fillAlpha: k % 2 === 0 ? 0.05 : 0.02, a: intro, st: 0, main: false},
    );
  }
  for (const ly of MC_LINE_YS) {
    g.line([x0, ly, x1, ly], P.lightCyan, 2.4, intro * 0.86, false, true, false, 5);
  }
  safeText(g, 'Buffon Floor Simulation', (x0 + x1) * 0.5, 118, 26, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.92,
    weight: 700,
  });

  // Progressively fade in 72 needles smoothly from dropNeedles (f=273) to f=2380 (18f fade each, 0 hard cuts!)
  const dropStart = b.row.cues.dropNeedles;
  const dropSpan = 2060;
  const half = MC_L * 0.5;
  MC_VISUAL_NEEDLES.forEach((n, idx) => {
    const spawnF = dropStart + (idx / MC_NUM_VISUAL) * dropSpan;
    const p = onAt(b, spawnF, 18);
    if (p <= 0.01) return;
    const nx1 = n.cx - Math.cos(n.ang) * half;
    const ny1 = n.cy - Math.sin(n.ang) * half;
    const nx2 = n.cx + Math.cos(n.ang) * half;
    const ny2 = n.cy + Math.sin(n.ang) * half;
    const col = n.crosses ? P.gold : P.cyan;
    g.line([nx1, ny1, nx2, ny2], col, n.crosses ? 3.2 : 2.3, p * (n.crosses ? 0.96 : 0.78), false, false, false, n.crosses ? 6 : 2);
    if (n.crossPt && p > 0.4) {
      drawGlowDot(g, n.crossPt[0], n.crossPt[1], 3.2, P.yellow, {a: p * 0.9, glow: 8});
    }
  });

  // Synchronized throw count & empirical convergence readout from MC_SERIES
  const traceProg = onAt(b, b.row.cues.piTrace, 1340);
  const simU = clamp(Math.max(onAt(b, dropStart, 2120) * 0.35, traceProg));
  const seriesIdx = Math.min(MC_SERIES.length - 1, Math.floor(simU * (MC_SERIES.length - 1)));
  const curSample = MC_SERIES[seriesIdx];

  if (tDrop > 0.01) {
    safeText(g, 'Throws', 210, 774, 21, 'gloss', {color: P.gloss, a: tDrop * 0.9});
    safeText(g, String(curSample.n), 210, 818, 28, 'number', {
      color: P.white,
      a: tDrop,
      font: 'mono',
      weight: 700,
    });

    g.tex(`\\textcolor{${P.gold}}{\\hat{p}_n} =`, 470, 804, 28, 'formula', {a: tDrop, align: 'right'});
    safeText(g, curSample.pHat.toFixed(3), 482, 804, 28, 'number', {
      color: P.gold,
      a: tDrop,
      align: 'left',
      font: 'mono',
      weight: 700,
    });

    g.tex(`\\textcolor{${P.cyan}}{\\hat{\\pi}_n} \\approx`, 728, 804, 28, 'formula', {a: tDrop, align: 'right'});
    safeText(g, curSample.piHat.toFixed(3), 740, 804, 30, 'number', {
      color: P.white,
      a: tDrop,
      align: 'left',
      font: 'mono',
      weight: 700,
    });
  }

  // Right Half: Live Convergence Trajectory pi_hat_n -> pi = 3.14159
  const rx = 1425;
  if (tPi > 0.01) {
    g.tex(
      `\\textcolor{${P.cyan}}{\\hat{\\pi}_n} = \\frac{2\\ell}{d\\,\\textcolor{${P.gold}}{\\hat{p}_n}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\pi \\approx 3.14159}`,
      rx,
      118,
      34,
      'formula',
      {a: clamp(tPi * 1.4), write: tPi, glow: 10},
    );
  }

  const ax = createAxes2D({
    x0: 1045,
    y0: 650,
    x1: 1805,
    y1: 205,
    xRange: [0, 1.0],
    yRange: [2.2, 4.2],
  });
  const mapX = (n: number) => (Math.sqrt(n) - Math.sqrt(10)) / (Math.sqrt(MC_TOTAL_THROWS) - Math.sqrt(10));

  if (tPi > 0.01) {
    drawAxes2D(g, ax, {
      a: tPi,
      yTicks: [2.5, 3.0, 3.5, 4.0],
      yFmt: (v) => v.toFixed(1),
      gridAlpha: 0.14,
      axisColor: P.gloss,
      main: true,
    });

    // Custom square-root-spaced x-ticks so early wobble and late settling are both crisp
    for (const nt of [10, 100, 500, 2000]) {
      const sx = ax.px(mapX(nt));
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], P.gloss, 1.8, tPi * 0.85);
      safeText(g, String(nt), sx, ax.y0 + 28, 21, 'number', {color: P.gloss, a: tPi * 0.9});
    }
    safeText(g, 'Throws (n)', rx, ax.y0 + 58, 21, 'gloss', {color: P.gloss, a: tPi * 0.85});

    // Dashed golden truth line at pi = 3.14159
    const yPi = ax.py(Math.PI);
    g.line([ax.x0, yPi, ax.x1, yPi], P.gold, 2.6, tPi * 0.94, false, true, true, 8);
    g.tex(`\\textcolor{${P.gold}}{\\pi}`, ax.x1 + 26, yPi, 28, 'formula', {a: tPi, glow: 8});

    // 1 / sqrt(n) error envelope appearing at slowRate
    if (tSlow > 0.01) {
      const envUp: Point[] = [];
      const envLo: Point[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const sqrtN = mix(Math.sqrt(30), Math.sqrt(MC_TOTAL_THROWS), u);
        const nVal = sqrtN * sqrtN;
        const err = 2.65 / Math.sqrt(nVal);
        const sx = ax.px(mapX(nVal));
        envUp.push([sx, ax.py(Math.min(4.15, Math.PI + err))]);
        envLo.push([sx, ax.py(Math.max(2.25, Math.PI - err))]);
      }
      g.path(envUp, P.purple, 2.0, tSlow * 0.62, false, true, 4);
      g.path(envLo, P.purple, 2.0, tSlow * 0.62, false, true, 4);
      g.tex(`\\mathcal{O}\\!\\left(\\frac{1}{\\sqrt{n}}\\right)`, 1645, 290, 28, 'formula', {
        color: P.purple,
        a: clamp(tSlow * 1.4),
        write: tSlow,
        glow: 6,
      });
    }

    // Live cyan convergence trajectory up to current seriesIdx
    const pts: Point[] = [];
    for (let i = 0; i <= seriesIdx; i++) {
      const s = MC_SERIES[i];
      const vy = Math.max(2.25, Math.min(4.15, s.piHat));
      pts.push([ax.px(mapX(s.n)), ax.py(vy)]);
    }
    if (pts.length >= 2) {
      g.path(pts, P.cyan, 3.2, tPi, true, false, 10);
      const tip = pts[pts.length - 1];
      drawGlowDot(g, tip[0], tip[1], 6.5, P.cyan, {a: tPi, glow: 14, main: true});
    }
  }

  // Bottom-right Monte Carlo payoff (strictly y <= 845)
  if (tMC > 0.01) {
    drawBrace(g, 1135, 1715, 742, {dir: 'up', depth: 16, color: P.green, a: tMC * 0.88, glow: 6});
    safeText(g, 'Monte Carlo Method', rx, 790, 28, 'anchor', {
      color: P.green,
      a: tMC,
      weight: 700,
    });
    safeText(g, 'Random Sampling  ·  High-Dimensional Integrals', rx, 834, 21, 'gloss', {
      color: P.gloss,
      a: tMC * 0.9,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 32: Act 4 -> Act 5 Bridge — Flat Independent Roof vs Tilted 3D Ridge
// ---------------------------------------------------------------------------
function drawS32(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tReal = on(b, 'realWorld', 52);
  const tReshape = on(b, 'reshape', 52);
  const tBridge = on(b, 'condBridge', 52);

  // Left 3D Stage: Independent Flat Rectangular Roof (dims gently once correlated ridge enters)
  const leftAlpha = intro * mix(1.0, 0.56, tReal);
  const camL = makeCam3D({
    cx: 470,
    cy: 515,
    scale: 720,
    yaw: -0.68,
    pitch: 0.48,
  });

  safeText(g, 'Independent', 470, 114, 30, 'anchor', {color: P.cyan, a: leftAlpha, weight: 700});
  g.tex(`f_{X,\\Theta}(x,\\theta) = \\textcolor{${P.lightCyan}}{\\frac{4}{\\pi d}}`, 470, 174, 30, 'formula', {
    a: leftAlpha * 0.95,
    glow: 6,
  });

  drawGrid3D(g, camL, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    a: leftAlpha * 0.24,
    borderAlpha: leftAlpha * 0.62,
    color: P.axis,
    borderColor: P.cyan,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zRange: [0, 1.32],
    a: leftAlpha * 0.85,
    main: true,
  });

  // Flat constant roof over rectangular support [-0.92, 0.92]^2
  const roofH = 0.74;
  drawSurface3D(g, camL, () => roofH, [-0.92, 0.92], [-0.92, 0.92], {
    nu: 10,
    nv: 10,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.9,
    a: leftAlpha * 0.64,
    yMaxScreen: 750,
    main: true,
  });
  for (const [ux, vy] of [[-0.92, -0.92], [0.92, -0.92], [0.92, 0.92], [-0.92, 0.92]] as const) {
    drawCurve3D(g, camL, [[ux, vy, 0], [ux, vy, roofH]], P.lightCyan, {st: 1.8, a: leftAlpha * 0.72, dashed: true});
  }

  // Center Curved Bridge Arrow
  if (tReal > 0.01) {
    drawCalloutArc(g, [880, 470], [1035, 470], {
      bend: -0.2,
      color: P.gold,
      st: 3.0,
      a: tReal * 0.92,
      t: tReal,
      glow: 10,
    });
  }

  // Right 3D Stage: Tilted Correlated 3D Ridge (noisy sensor Y given transmitted signal X)
  if (tReal > 0.01) {
    const camR = makeCam3D({
      cx: 1435,
      cy: 515,
      scale: 760,
      yaw: mix(-0.76, -0.56, tReshape),
      pitch: 0.48,
    });

    safeText(g, 'Correlated Landscape', 1435, 114, 30, 'anchor', {color: P.gold, a: tReal, weight: 700});
    g.tex(`\\textcolor{${P.coral}}{Y} = \\textcolor{${P.cyan}}{X} + \\text{Noise}`, 1435, 174, 30, 'formula', {
      a: clamp(tReal * 1.4),
      write: tReal,
      glow: 8,
    });

    drawGrid3D(g, camR, {
      xRange: [-1.25, 1.25],
      yRange: [-1.25, 1.25],
      z: 0,
      stepX: 0.5,
      stepY: 0.5,
      a: tReal * 0.24,
      borderAlpha: tReal * 0.62,
      color: P.axis,
      borderColor: P.coral,
    });
    drawAxes3D(g, camR, {
      xRange: [-1.25, 1.25],
      yRange: [-1.25, 1.25],
      zRange: [0, 1.38],
      a: tReal * 0.88,
      main: true,
    });

    const pRx = camR.project([1.48, -1.25, 0]);
    const pRy = camR.project([-1.25, 1.48, 0]);
    g.tex(`\\textcolor{${P.cyan}}{x}`, pRx.x, pRx.y, 24, 'formula', {a: tReal * 0.9});
    g.tex(`\\textcolor{${P.coral}}{y}`, pRy.x, pRy.y, 24, 'formula', {a: tReal * 0.9});

    // Correlated bivariate Gaussian ridge (rho = 0.82 along diagonal y = x)
    const ridge = (u: number, v: number) => {
      const q = (u * u - 1.64 * u * v + v * v) / (2 * (1 - 0.6724) * 0.46);
      return 1.22 * Math.exp(-q);
    };

    // Tilted elliptical floor contours on z = 0.01
    const cLevels = [0.35, 0.72];
    cLevels.forEach((lv, idx) => {
      const pts: Vec3[] = [];
      const rad = Math.sqrt(Math.max(0.05, -Math.log(lv / 1.22) * 2 * (1 - 0.6724) * 0.46));
      for (let i = 0; i <= 48; i++) {
        const phi = (i / 48) * Math.PI * 2;
        const aMaj = rad * 1.72;
        const aMin = rad * 0.54;
        const u = (aMaj * Math.cos(phi) - aMin * Math.sin(phi)) * 0.707;
        const v = (aMaj * Math.cos(phi) + aMin * Math.sin(phi)) * 0.707;
        pts.push([u, v, 0.015]);
      }
      drawCurve3D(g, camR, pts, idx === 0 ? P.coral : P.gold, {
        st: 2.0,
        a: tReal * (idx === 0 ? 0.68 : 0.88),
        glow: 6,
      });
    });

    // Tilted 3D correlated surface
    drawSurface3D(g, camR, (u, v) => ridge(u, v) * tReal, [-1.2, 1.2], [-1.2, 1.2], {
      nu: 20,
      nv: 20,
      color: P.coral,
      color2: P.gold,
      wireColor: P.orange,
      wireSt: 0.75,
      a: tReal * 0.72,
      yMaxScreen: 750,
      main: true,
    });

    // Luminous green slicing plane at Y = y0 carving a conditional 1D profile (foreshadowing Act 5!)
    if (tReshape > 0.01) {
      const ySlice = 0.42;
      const planeCorners: Vec3[] = [
        [-1.2, ySlice, 0],
        [1.2, ySlice, 0],
        [1.2, ySlice, 1.25],
        [-1.2, ySlice, 1.25],
      ];
      const projPlane: Point[] = planeCorners.map((p) => {
        const pr = camR.project(p);
        return [pr.x, pr.y];
      });
      g.poly(projPlane, {
        fill: P.green,
        fillAlpha: 0.14,
        line: P.green,
        st: 2.0,
        a: tReshape * 0.9,
        glow: 8,
        main: false,
      });

      const sliceCurve: Vec3[] = [];
      for (let i = 0; i <= 44; i++) {
        const u = mix(-1.2, 1.2, i / 44);
        sliceCurve.push([u, ySlice, ridge(u, ySlice) + 0.025]);
      }
      drawCurve3D(g, camR, sliceCurve, P.green, {st: 4.4, a: tReshape, glow: 14});
    }
  }

  // Bottom Bridge Teaser Formula for Act 5 Conditional PDFs (strictly y <= 840)
  if (tBridge > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)} = \\frac{\\textcolor{${P.gold}}{f_{X,Y}(x,y)}}{\\textcolor{${P.coral}}{f_Y(y)}} \\qquad \\bigl(P(Y = y) = 0\\bigr)`,
      960,
      808,
      38,
      'formula',
      {a: clamp(tBridge * 1.4), write: tBridge, glow: 10},
    );
  }
}

const SCENES: Record<string, Draw> = {
  s25_independence_product: drawS25,
  s26_buffon_setup: drawS26,
  s27_buffon_coordinates: drawS27,
  s28_buffon_crossing_sine: drawS28,
  s29_buffon_integral: drawS29,
  s30_buffon_plate: drawS30,
  s31_buffon_monte_carlo: drawS31,
  s32_act4_to_act5_bridge: drawS32,
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
