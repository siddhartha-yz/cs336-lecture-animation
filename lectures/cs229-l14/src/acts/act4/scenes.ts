// Stanford CS229 L14 · Act 4 (Hard Negatives, Same-Source Batches & Multimodal Pairs, s31..s40)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   - 100% Pure English canvas (ZERO on-screen CJK)
//   - ZERO text clutter (no headers, no banners, no g.glass(), no bilingualAnchor())
//   - ZERO camera jitter (locked 2D camera, zero sinusoidal oscillation, 60-frame static-shimmer = 0)
//   - NO cotton-paper plate in Act 4 (Plate #2 is Act 3 s25, Plate #3 is Act 6 s54)
//   - Question Scene #3 in s34 leaves (880..1040, 770..885) pure black for 180f gold countdown arc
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
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  S31_B,
  S31_NEG_VECTORS,
  S32_CLUSTERS,
  S35_HARD_NEG_CLUSTER,
  S35_POS_CLUSTER,
  S36_HARD_RING,
  S36_RANDOM_DOTS,
  S37_MIXED_SIM,
  S37_SAME_SIM,
  S38_CODE_STREAMS,
  S38_REPO_FILES,
  S39_CONCEPTS,
  S40_DOCS,
  SPECTRUM_DOTS,
  falsePosRiskCurve,
  hardNegSignalCurve,
  lossFunnelZ,
  mixedCodeLoss,
  sameRepoLoss,
  softmaxContrib,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Cinema Helpers (100% PALETTE compliant)
// ---------------------------------------------------------------------------

function drawCirclePoly(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  {
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0,
    glow = 0,
    segs = 56,
    main = false,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawQuad3D(
  g: Stage,
  cam: Cam3D,
  p0: Vec3,
  p1: Vec3,
  p2: Vec3,
  p3: Vec3,
  {
    fill,
    fill2,
    line,
    st = 1.4,
    a = 1,
    fillAlpha = 0.85,
    glow = 0,
    main = true,
  }: {
    fill?: string;
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    main?: boolean;
  },
): void {
  if (a <= 0.005) return;
  const s0 = cam.project(p0);
  const s1 = cam.project(p1);
  const s2 = cam.project(p2);
  const s3 = cam.project(p3);
  if (!s0.visible || !s1.visible || !s2.visible || !s3.visible) return;
  g.poly(
    [
      [s0.x, s0.y],
      [s1.x, s1.y],
      [s2.x, s2.y],
      [s3.x, s3.y],
    ],
    {fill, fill2, line, st, a, fillAlpha, glow, main},
  );
}

// Minimalist geometric vector icons (pure 3B1B line/poly geometry, zero emojis)
function drawAirplaneIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number): void {
  if (a <= 0.01) return;
  const pts: Point[] = [
    [cx + s * 1.15, cy],
    [cx + s * 0.25, cy - s * 0.18],
    [cx - s * 0.35, cy - s * 0.95],
    [cx - s * 0.58, cy - s * 0.92],
    [cx - s * 0.22, cy - s * 0.16],
    [cx - s * 0.85, cy - s * 0.14],
    [cx - s * 1.08, cy - s * 0.48],
    [cx - s * 1.22, cy - s * 0.45],
    [cx - s * 1.02, cy],
    [cx - s * 1.22, cy + s * 0.45],
    [cx - s * 1.08, cy + s * 0.48],
    [cx - s * 0.85, cy + s * 0.14],
    [cx - s * 0.22, cy + s * 0.16],
    [cx - s * 0.58, cy + s * 0.92],
    [cx - s * 0.35, cy + s * 0.95],
    [cx + s * 0.25, cy + s * 0.18],
  ];
  g.poly(pts, {fill: color, line: P.white, st: 1.5, a, fillAlpha: 0.28, main: false});
}

function drawChairIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number): void {
  if (a <= 0.01) return;
  // Backrest + seat + legs
  g.line([cx - s * 0.52, cy - s * 0.95, cx - s * 0.52, cy + s * 0.9], color, 3.0, a, false, false);
  g.line([cx - s * 0.52, cy + s * 0.05, cx + s * 0.58, cy + s * 0.05], color, 3.2, a, false, false);
  g.line([cx + s * 0.52, cy + s * 0.05, cx + s * 0.52, cy + s * 0.9], color, 3.0, a, false, false);
  g.line([cx - s * 0.52, cy - s * 0.85, cx + s * 0.12, cy - s * 0.85], color, 2.4, a, false, false);
  g.line([cx - s * 0.52, cy - s * 0.42, cx + s * 0.08, cy - s * 0.42], color, 2.0, a * 0.8, false, false);
}

function drawBuildingIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number, variant = 0): void {
  if (a <= 0.01) return;
  const h = variant === 1 ? s * 1.15 : variant === 2 ? s * 0.82 : s * 0.98;
  const w = variant === 2 ? s * 0.92 : s * 0.64;
  g.rect([cx - w, cy + s * 0.9 - h * 1.6, w * 2, h * 1.6], color, 2.2, a, false);
  // Roof accent
  if (variant === 1) {
    g.line([cx, cy + s * 0.9 - h * 1.6, cx, cy + s * 0.9 - h * 2.05], color, 2.2, a, false, false);
  } else if (variant === 2) {
    g.path(
      [
        [cx - w, cy + s * 0.9 - h * 1.6],
        [cx, cy + s * 0.9 - h * 2.02],
        [cx + w, cy + s * 0.9 - h * 1.6],
      ],
      color,
      2.2,
      a,
      false,
    );
  }
  // Windows
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const wx = cx - w * 0.56 + c * w * 0.72;
      const wy = cy + s * 0.9 - h * 1.38 + r * h * 0.42;
      g.data([wx, wy, w * 0.4, h * 0.22], color, a * 0.55);
    }
  }
}

function drawCatIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number): void {
  if (a <= 0.01) return;
  const pts: Point[] = [
    [cx - s * 0.72, cy - s * 0.28],
    [cx - s * 0.65, cy - s * 0.95],
    [cx - s * 0.18, cy - s * 0.55],
    [cx + s * 0.18, cy - s * 0.55],
    [cx + s * 0.65, cy - s * 0.95],
    [cx + s * 0.72, cy - s * 0.28],
    [cx + s * 0.78, cy + s * 0.32],
    [cx + s * 0.36, cy + s * 0.78],
    [cx - s * 0.36, cy + s * 0.78],
    [cx - s * 0.78, cy + s * 0.32],
  ];
  g.poly(pts, {fill: color, line: P.white, st: 1.8, a, fillAlpha: 0.25, main: false});
  // Crisp eyes
  g.dot(cx - s * 0.26, cy - s * 0.04, s * 0.11, P.white, a * 0.9);
  g.dot(cx + s * 0.26, cy - s * 0.04, s * 0.11, P.white, a * 0.9);
  // Whiskers
  g.line([cx - s * 0.98, cy + s * 0.18, cx - s * 0.48, cy + s * 0.22], color, 1.5, a * 0.85);
  g.line([cx + s * 0.48, cy + s * 0.22, cx + s * 0.98, cy + s * 0.18], color, 1.5, a * 0.85);
}

function drawDogIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number): void {
  if (a <= 0.01) return;
  drawCirclePoly(g, cx, cy + s * 0.06, s * 0.66, s * 0.58, {
    fill: color,
    line: P.white,
    st: 1.8,
    a,
    fillAlpha: 0.22,
  });
  // Floppy ears
  g.poly(
    [
      [cx - s * 0.56, cy - s * 0.35],
      [cx - s * 0.95, cy + s * 0.28],
      [cx - s * 0.62, cy + s * 0.44],
      [cx - s * 0.44, cy - s * 0.08],
    ],
    {fill: color, line: P.white, st: 1.4, a, fillAlpha: 0.32, main: false},
  );
  g.poly(
    [
      [cx + s * 0.56, cy - s * 0.35],
      [cx + s * 0.95, cy + s * 0.28],
      [cx + s * 0.62, cy + s * 0.44],
      [cx + s * 0.44, cy - s * 0.08],
    ],
    {fill: color, line: P.white, st: 1.4, a, fillAlpha: 0.32, main: false},
  );
  g.dot(cx - s * 0.22, cy - s * 0.08, s * 0.1, P.white, a * 0.9);
  g.dot(cx + s * 0.22, cy - s * 0.08, s * 0.1, P.white, a * 0.9);
  g.dot(cx, cy + s * 0.24, s * 0.13, P.white, a * 0.85);
}

function drawSoccerBallIcon(g: Stage, cx: number, cy: number, r: number, color: string, a: number): void {
  if (a <= 0.01) return;
  drawCirclePoly(g, cx, cy, r, r, {fill: color, line: P.white, st: 2.0, a, fillAlpha: 0.22});
  const pent: Point[] = [];
  for (let i = 0; i < 5; i++) {
    const th = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const px = cx + Math.cos(th) * r * 0.42;
    const py = cy + Math.sin(th) * r * 0.42;
    pent.push([px, py]);
    const ox = cx + Math.cos(th) * r * 0.94;
    const oy = cy + Math.sin(th) * r * 0.94;
    g.line([px, py, ox, oy], P.white, 1.4, a * 0.75);
  }
  g.poly(pent, {fill: P.white, line: P.white, st: 1.2, a, fillAlpha: 0.62, main: false});
}

function drawTrophyIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number): void {
  if (a <= 0.01) return;
  // Cup body
  g.poly(
    [
      [cx - s * 0.62, cy - s * 0.72],
      [cx + s * 0.62, cy - s * 0.72],
      [cx + s * 0.42, cy + s * 0.18],
      [cx - s * 0.42, cy + s * 0.18],
    ],
    {fill: color, line: P.white, st: 1.8, a, fillAlpha: 0.28, main: false},
  );
  // Stem and base
  g.line([cx, cy + s * 0.18, cx, cy + s * 0.68], color, 3.0, a);
  g.line([cx - s * 0.48, cy + s * 0.72, cx + s * 0.48, cy + s * 0.72], color, 3.4, a);
}

function drawHouseIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number): void {
  if (a <= 0.01) return;
  g.poly(
    [
      [cx - s * 0.85, cy - s * 0.1],
      [cx, cy - s * 0.92],
      [cx + s * 0.85, cy - s * 0.1],
    ],
    {fill: color, line: P.white, st: 1.8, a, fillAlpha: 0.25, main: false},
  );
  g.rect([cx - s * 0.64, cy - s * 0.1, s * 1.28, s * 0.92], color, 2.0, a, false);
  g.rect([cx - s * 0.18, cy + s * 0.24, s * 0.36, s * 0.58], P.white, 1.5, a * 0.8, false);
}

function drawTreeIcon(g: Stage, cx: number, cy: number, s: number, color: string, a: number): void {
  if (a <= 0.01) return;
  g.line([cx, cy + s * 0.1, cx, cy + s * 0.88], color, 3.2, a);
  g.poly(
    [
      [cx, cy - s * 0.92],
      [cx + s * 0.68, cy + s * 0.22],
      [cx - s * 0.68, cy + s * 0.22],
    ],
    {fill: color, line: P.white, st: 1.6, a, fillAlpha: 0.26, main: false},
  );
}

// ===========================================================================
// s31 · Positive vs Negative Matrix Ratio (3D Lifted Diagonal + Force Balance)
// ===========================================================================
function paintS31(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tMat = on(b, 'matrix', 42);
  const tDiag = on(b, 'diag', 48);
  const tOff = on(b, 'offdiag', 48);
  const tImb = on(b, 'imbalance', 42);
  const tYes = on(b, 'yes', 48);
  const tWeak = on(b, 'weak', 48);
  const tBal = on(b, 'balance', 48);

  // Smooth monotone 3D camera tilt (zero idle oscillation!)
  const cam = makeCam3D({
    yaw: mix(-0.56, -0.74, tDiag * 0.55 + tImb * 0.45),
    pitch: mix(0.68, 0.46, tDiag * 0.65 + tYes * 0.35),
    dist: 6.4,
    cx: 505,
    cy: 430,
    scale: 1020,
    target: [0, 0, 0.18],
  });

  // Base 3D subtle coordinate plane under the B x B matrix
  const matA = intro * (0.28 + 0.72 * tMat);
  const half = 1.65;
  const step = (half * 2) / S31_B;
  const pad = step * 0.08;

  // 1) Draw off-diagonal field first (back layer, z = 0)
  for (let r = 0; r < S31_B; r++) {
    for (let c = 0; c < S31_B; c++) {
      if (r === c) continue;
      const x0 = -half + c * step + pad;
      const x1 = -half + (c + 1) * step - pad;
      const y0 = half - (r + 1) * step + pad;
      const y1 = half - r * step - pad;

      // Crossfade from neutral slate outline to vivid coral field at offdiag
      const [baseA, coralA] = crossfade(tOff);
      if (baseA * matA > 0.01) {
        drawQuad3D(
          g,
          cam,
          [x0, y0, 0],
          [x1, y0, 0],
          [x1, y1, 0],
          [x0, y1, 0],
          {fill: P.axis, line: P.gloss, st: 1.0, a: matA * baseA * 0.42, fillAlpha: 0.22, main: true},
        );
      }
      if (coralA * matA > 0.01) {
        drawQuad3D(
          g,
          cam,
          [x0, y0, 0],
          [x1, y0, 0],
          [x1, y1, 0],
          [x0, y1, 0],
          {fill: P.coral, line: P.coral, st: 1.2, a: matA * coralA * 0.85, fillAlpha: 0.36, main: true},
        );
      }
    }
  }

  // 2) Draw lifted golden diagonal spine (z = 0 -> 0.56)
  const liftZ = mix(0.02, 0.56, tDiag);
  for (let i = 0; i < S31_B; i++) {
    const x0 = -half + i * step + pad;
    const x1 = -half + (i + 1) * step - pad;
    const y0 = half - (i + 1) * step + pad;
    const y1 = half - i * step - pad;

    // Vertical light drop stems connecting lifted diagonal back to base
    if (tDiag > 0.05) {
      const pTop = cam.project([(x0 + x1) * 0.5, (y0 + y1) * 0.5, liftZ]);
      const pBot = cam.project([(x0 + x1) * 0.5, (y0 + y1) * 0.5, 0]);
      if (pTop.visible && pBot.visible) {
        g.line([pBot.x, pBot.y, pTop.x, pTop.y], P.gold, 1.5, matA * tDiag * 0.52, false, false, true);
      }
    }

    const [baseA, goldA] = crossfade(tDiag);
    if (baseA * matA > 0.01) {
      drawQuad3D(
        g,
        cam,
        [x0, y0, liftZ],
        [x1, y0, liftZ],
        [x1, y1, liftZ],
        [x0, y1, liftZ],
        {fill: P.gloss, line: P.white, st: 1.4, a: matA * baseA * 0.65, fillAlpha: 0.35, main: true},
      );
    }
    if (goldA * matA > 0.01) {
      drawQuad3D(
        g,
        cam,
        [x0, y0, liftZ],
        [x1, y0, liftZ],
        [x1, y1, liftZ],
        [x0, y1, liftZ],
        {
          fill: P.gold,
          fill2: P.yellow,
          line: P.white,
          st: 1.8,
          a: matA * goldA,
          fillAlpha: 0.78,
          glow: 10 * goldA,
          main: true,
        },
      );
    }
  }

  // Matrix callout labels & LaTeX ratio beneath the 3D matrix
  g.tex('B \\times B', 505, 118, 34, 'formula', {
    color: P.white,
    a: intro,
    write: on(b, 'matrix', 42),
  });

  if (tDiag > 0.01) {
    safeText(g, 'B Positives', 255, 678, 25, 'anchor', {color: P.gold, a: tDiag, align: 'center', weight: 700});
    g.tex(`\\textcolor{${P.gold}}{B}`, 255, 725, 32, 'formula', {
      color: P.gold,
      a: tDiag,
      write: on(b, 'diag', 42),
    });
  }
  if (tOff > 0.01) {
    safeText(g, 'B(B - 1) Negatives', 715, 678, 25, 'anchor', {color: P.coral, a: tOff, align: 'center', weight: 700});
    g.tex(`\\textcolor{${P.coral}}{B(B-1)}`, 715, 725, 32, 'formula', {
      color: P.coral,
      a: tOff,
      write: on(b, 'offdiag', 42),
    });
  }

  // Proportion bar comparing B vs B(B-1)
  if (tImb > 0.01) {
    const bx = 135;
    const by = 782;
    const bw = 740;
    const bh = 28;
    const posW = bw * (1 / S31_B);
    g.gradRect([bx, by, posW * tImb, bh], P.gold, P.yellow, {
      a: tImb,
      line: P.white,
      st: 1.5,
      glow: 8,
      main: true,
    });
    g.gradRect([bx + posW + 6, by, (bw - posW - 6) * tImb, bh], P.coral, P.orange, {
      a: tImb * 0.9,
      line: P.coral,
      st: 1.4,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{B} \\ll \\textcolor{${P.coral}}{B(B-1)}`, 505, 845, 30, 'formula', {
      color: P.white,
      a: tImb,
      write: on(b, 'imbalance', 42),
    });
  }

  // -------------------------------------------------------------------------
  // Right Arena: Vector Force Balance (x in [1030, 1810], y in [155, 815])
  // -------------------------------------------------------------------------
  const arenaA = intro * (0.22 + 0.78 * tYes);
  const acx = 1415;
  const acy = 438;

  // Subtle concentric guide rings (anchor neighborhood)
  drawCirclePoly(g, acx, acy, 248, 248, {line: P.axis, st: 1.2, a: arenaA * 0.45, main: true});
  drawCirclePoly(g, acx, acy, 138, 138, {line: P.axis, st: 1.2, a: arenaA * 0.35, main: false});

  // Positive match node (right of anchor) + strong golden attraction arrow
  const posX = acx + 178;
  const posY = acy;
  const pullLen = mix(0, 138, tYes);
  if (pullLen > 2) {
    g.line([acx + 22, acy, acx + 22 + pullLen, acy], P.gold, 6.2, arenaA * tYes, true, true, false, 14);
  }
  drawGlowDot(g, posX, posY, 13, P.gold, {a: arenaA, glow: 14, main: true});
  safeText(g, 'Positive', posX + 26, posY - 40, 22, 'anchor', {color: P.gold, a: arenaA * tYes});

  // 10 distributed random negatives exerting gentle weak coral pushes
  for (let i = 0; i < S31_NEG_VECTORS.length; i++) {
    const nv = S31_NEG_VECTORS[i];
    const nx = acx + Math.cos(nv.ang) * nv.dist;
    const ny = acy + Math.sin(nv.ang) * nv.dist;
    const dotA = arenaA * (0.35 + 0.65 * tWeak);
    drawGlowDot(g, nx, ny, 7.5, P.coral, {a: dotA, glow: 6 * tWeak, main: false});

    // Gentle outward repulsion arrow from anchor away from each random negative (weak individual push)
    if (tWeak > 0.02) {
      const fLen = 46 * nv.pull * 3.1 * tWeak;
      const sx = nx - Math.cos(nv.ang) * 16;
      const sy = ny - Math.sin(nv.ang) * 16;
      const ex = sx - Math.cos(nv.ang) * fLen;
      const ey = sy - Math.sin(nv.ang) * fLen;
      g.line([sx, sy, ex, ey], P.coral, 2.2, arenaA * tWeak * 0.78, true, false);
    }
  }

  // Summed resultant coral balance vector pointing left to balance the golden right pull
  if (tBal > 0.02) {
    const sumLen = 138 * tBal;
    g.line([acx - 22, acy, acx - 22 - sumLen, acy], P.coral, 5.4, tBal, true, true, false, 12);
    safeText(g, 'Many Weak', acx - 102, acy + 44, 22, 'anchor', {color: P.coral, a: tBal, weight: 700});
    safeText(g, 'Strong Pull', acx + 102, acy + 44, 22, 'anchor', {color: P.gold, a: tBal, weight: 700});
  }

  // Central anchor dot on top
  drawGlowDot(g, acx, acy, 15, P.cyan, {a: arenaA, glow: 16, main: true});
  g.tex('\\phi_\\theta(\\hat{x}^{(i)})', acx, acy - 52, 25, 'formula', {color: P.cyan, a: arenaA});

  // Balance equation beneath right arena
  if (tBal > 0.01) {
    g.tex(
      `\\|\\textcolor{${P.gold}}{\\vec{f}_+\\!}\\| \\;\\approx\\; \\Big\\|\\sum_{j\\neq i} \\textcolor{${P.coral}}{\\vec{f}_j}\\Big\\|`,
      acx,
      785,
      30,
      'formula',
      {color: P.white, a: tBal, write: on(b, 'balance', 42)},
    );
  } else if (tYes > 0.01) {
    safeText(g, 'Gradient Balance', acx, 785, 25, 'anchor', {
      color: P.gloss,
      a: tYes * (1 - tBal),
    });
  }
}

// ===========================================================================
// s32 · Why Easy Negatives Stop Teaching (2D Embedding + Softmax & Grad Gauge)
// ===========================================================================
function paintS32(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tWarm = on(b, 'warmup', 48);
  const tAir = on(b, 'airplane', 48);
  const tZero = on(b, 'focus', 48);
  const tGrad = on(b, 'gradient', 48);
  const tBlur = on(b, 'blurry', 48);

  // Left: 2D Embedding Slice (x in [115, 1085], y in [120, 815])
  const axEmb = createAxes2D({
    x0: 120,
    y0: 795,
    x1: 1065,
    y1: 135,
    xRange: [-1.15, 1.15],
    yRange: [-1.0, 1.05],
  });
  drawAxes2D(g, axEmb, {
    a: intro * 0.72,
    xTicks: [-1, 0, 1],
    yTicks: [-1, 0, 1],
    gridAlpha: 0.12,
    main: true,
  });

  // Separation factor: clusters begin mildly mixed near center, separate cleanly on warmup -> airplane
  const sep = mix(0.28, 1.0, ease(tWarm * 0.55 + tAir * 0.45));

  // Blurry wide decision boundary halos around each cluster (grow & soften at blurry)
  const haloA = intro * (0.14 + 0.44 * tBlur);
  const haloR = mix(72, 165, tBlur);
  const airC: Point = [axEmb.px(-0.72 * sep), axEmb.py(0.60 * sep)];
  const chrC: Point = [axEmb.px(0.67 * sep), axEmb.py(-0.56 * sep)];
  const bldC: Point = [axEmb.px(0.66 * sep), axEmb.py(0.62 * sep)];

  for (let ring = 0; ring < 3; ring++) {
    const rr = haloR * (0.68 + ring * 0.22);
    const ra = haloA * (0.45 - ring * 0.12);
    drawCirclePoly(g, airC[0], airC[1], rr, rr * 0.85, {fill: P.cyan, line: P.cyan, st: 1.2, a: ra, fillAlpha: 0.14});
    drawCirclePoly(g, chrC[0], chrC[1], rr, rr * 0.85, {fill: P.coral, line: P.coral, st: 1.2, a: ra, fillAlpha: 0.14});
    drawCirclePoly(g, bldC[0], bldC[1], rr, rr * 0.85, {fill: P.orange, line: P.orange, st: 1.2, a: ra, fillAlpha: 0.14});
  }

  // Draw cluster points
  for (const [ux, uy] of S32_CLUSTERS.airplane) {
    drawGlowDot(g, axEmb.px(ux * sep), axEmb.py(uy * sep), 6.5, P.cyan, {a: intro * 0.9, glow: 6});
  }
  for (const [ux, uy] of S32_CLUSTERS.chair) {
    drawGlowDot(g, axEmb.px(ux * sep), axEmb.py(uy * sep), 6.5, P.coral, {a: intro * 0.9, glow: 6});
  }
  for (const [ux, uy] of S32_CLUSTERS.building) {
    drawGlowDot(g, axEmb.px(ux * sep), axEmb.py(uy * sep), 6.5, P.orange, {a: intro * 0.9, glow: 6});
  }

  // Minimal geometric icons at cluster centers
  drawAirplaneIcon(g, airC[0], airC[1], 24, P.cyan, intro);
  drawChairIcon(g, chrC[0], chrC[1], 22, P.coral, intro);
  drawBuildingIcon(g, bldC[0], bldC[1], 21, P.orange, intro, 0);

  safeText(g, 'Airplane', airC[0], airC[1] - 72, 22, 'anchor', {color: P.cyan, a: intro * (0.45 + 0.55 * tAir), weight: 700});
  safeText(g, 'Chair', chrC[0], chrC[1] + 68, 22, 'anchor', {color: P.coral, a: intro * (0.45 + 0.55 * tAir), weight: 700});
  safeText(g, 'Building', bldC[0], bldC[1] - 72, 22, 'anchor', {color: P.orange, a: intro * (0.45 + 0.55 * tAir), weight: 700});

  // Dashed connecting vector between Airplane & Chair showing S_ij -> 0
  if (tAir > 0.02) {
    g.line([airC[0] + 34, airC[1] + 24, chrC[0] - 34, chrC[1] - 24], P.gloss, 2.2, tAir * 0.82, false, false, true);
    const midX = (airC[0] + chrC[0]) * 0.5;
    const midY = (airC[1] + chrC[1]) * 0.5;
    g.tex(`\\textcolor{${P.gold}}{S_{ij} \\approx 0}`, midX + 54, midY - 26, 30, 'formula', {
      color: P.gold,
      a: tZero,
      write: on(b, 'focus', 42),
    });
  }

  safeText(g, 'Easy Negatives', 592, 100, 26, 'anchor', {color: P.lightCyan, a: intro * (0.5 + 0.5 * tZero), weight: 700});

  // -------------------------------------------------------------------------
  // Right Top: Softmax Exponential Contribution Curve e^{S_ij}
  // -------------------------------------------------------------------------
  const axSoft = createAxes2D({
    x0: 1215,
    y0: 420,
    x1: 1800,
    y1: 145,
    xRange: [-0.15, 1.0],
    yRange: [0, 0.6],
  });
  drawAxes2D(g, axSoft, {
    a: intro * 0.88,
    xTicks: [0, 0.5, 1.0],
    yTicks: [0, 0.25, 0.5],
    xFmt: v => v.toFixed(1),
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.12,
    main: true,
  });
  drawCurve2D(g, axSoft, x => softmaxContrib(x), {
    color: P.cyan,
    st: 3.4,
    a: intro * 0.95,
    t: ease(intro * 0.4 + tWarm * 0.6),
    glow: 8,
    main: true,
  });

  // Sliding probe dot moving from S=0.68 down to S=0.04 as easy negatives separate
  const sNow = mix(0.68, 0.04, tZero);
  const wNow = softmaxContrib(sNow);
  const pxDot = axSoft.px(sNow);
  const pyDot = axSoft.py(wNow);
  g.line([pxDot, axSoft.y0, pxDot, pyDot], P.coral, 2.0, intro * 0.85, false, false, true);
  drawGlowDot(g, pxDot, pyDot, 10, P.coral, {a: intro, glow: 12});

  g.tex('S_{ij}', 1828, 420, 24, 'formula', {color: P.gloss, a: intro, align: 'left'});
  g.tex('\\frac{e^{S_{ij}}}{\\sum_k e^{S_{ik}}}', 1480, 122, 26, 'formula', {
    color: P.lightCyan,
    a: intro,
  });

  // -------------------------------------------------------------------------
  // Right Bottom: Live Gradient Magnitude Gauge (drops to ~0!)
  // -------------------------------------------------------------------------
  const gx = 1240;
  const gy = 540;
  const gw = 540;
  const gh = 54;
  const gradLevel = mix(0.84, 0.045, tGrad);

  safeText(g, 'Weak Gradient', gx + gw * 0.5, gy - 34, 25, 'anchor', {
    color: P.coral,
    a: intro * (0.4 + 0.6 * tGrad),
    weight: 700,
  });
  // Meter track
  g.rect([gx, gy, gw, gh], P.axis, 2.0, intro * 0.85, true);
  // Smooth crossfaded bar fill (cyan -> coral as gradient vanishes)
  const [hiA, loA] = crossfade(tGrad);
  if (hiA > 0.01) {
    g.gradRect([gx + 4, gy + 4, Math.max(8, (gw - 8) * gradLevel), gh - 8], P.cyan, P.gold, {
      a: intro * hiA,
      line: P.white,
      st: 1.2,
      glow: 8 * hiA,
      main: true,
    });
  }
  if (loA > 0.01) {
    g.gradRect([gx + 4, gy + 4, Math.max(10, (gw - 8) * gradLevel), gh - 8], P.coral, P.orange, {
      a: intro * loA,
      line: P.coral,
      st: 1.2,
      main: true,
    });
  }

  g.tex(`\\|\\nabla_\\theta L\\| \\approx \\textcolor{${P.coral}}{0}`, gx + gw * 0.5, gy + 115, 34, 'formula', {
    color: P.white,
    a: tGrad,
    write: on(b, 'gradient', 42),
  });

  if (tBlur > 0.02) {
    safeText(g, 'Blurry Boundary', gx + gw * 0.5, gy + 195, 24, 'anchor', {
      color: P.gloss,
      a: tBlur,
    });
  }
}

// ===========================================================================
// s33 · Hard Negative Mining (Semantic Venn + 3D Loss Funnel + Gradient Spike)
// ===========================================================================
function paintS33(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tMine = on(b, 'mining', 44);
  const tOver = on(b, 'overlap', 48);
  const tAnc = on(b, 'anchor', 44);
  const tFifa = on(b, 'fifa', 54);
  const tDist = on(b, 'distraction', 48);
  const tDem = on(b, 'demanding', 42);

  // -------------------------------------------------------------------------
  // Left Stage: Semantic Venn Overlap (Cat ∩ Soccer) + FIFA World Cup Hard Neg
  // -------------------------------------------------------------------------
  const catCx = 390;
  const socCx = 740;
  const vennCy = 460;
  const vennR = 258;

  // Cat domain circle (cyan)
  drawCirclePoly(g, catCx, vennCy, vennR, vennR, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.6,
    a: intro * (0.45 + 0.55 * tOver),
    fillAlpha: 0.11,
    glow: 6,
    main: true,
  });
  safeText(g, 'Cat', catCx - 170, vennCy - 252, 26, 'anchor', {color: P.cyan, a: intro * (0.5 + 0.5 * tOver), weight: 700});

  // Soccer domain circle (green)
  drawCirclePoly(g, socCx, vennCy, vennR, vennR, {
    fill: P.green,
    line: P.green,
    st: 2.6,
    a: intro * (0.45 + 0.55 * tOver),
    fillAlpha: 0.11,
    glow: 6,
    main: true,
  });
  safeText(g, 'Soccer', socCx + 170, vennCy - 252, 26, 'anchor', {color: P.green, a: intro * (0.5 + 0.5 * tOver), weight: 700});

  // Anchor node inside Cat ∩ Soccer intersection
  const ancX = 555;
  const ancY = 445;
  // Inner semantic halo around anchor
  drawCirclePoly(g, ancX, ancY, 178, 178, {
    line: P.gold,
    st: 2.0,
    a: intro * tMine * 0.55,
    main: false,
  });

  // Positive match pulls tightly toward anchor inside the intersection
  const posX = mix(462, 514, tAnc);
  const posY = mix(552, 502, tAnc);
  g.line([ancX, ancY, posX, posY], P.gold, 3.2, intro * (0.4 + 0.6 * tAnc), false, false, false, 8);
  drawGlowDot(g, posX, posY, 11, P.gold, {a: intro, glow: 12});
  safeText(g, 'Positive', posX - 24, posY + 42, 21, 'anchor', {color: P.gold, a: intro * tAnc});

  // Anchor emblem: Cat + Soccer
  drawGlowDot(g, ancX, ancY, 15, P.cyan, {a: intro, glow: 16, main: true});
  drawCatIcon(g, ancX - 36, ancY - 56, 17, P.cyan, intro);
  drawSoccerBallIcon(g, ancX + 34, ancY - 56, 15, P.green, intro);
  safeText(g, 'Cat + Soccer', ancX, ancY - 102, 24, 'anchor', {color: P.white, a: intro * (0.5 + 0.5 * tAnc), weight: 700});

  // Coral distractor: FIFA World Cup slides from right edge INTO the Soccer overlap & inner halo!
  const fifaX = mix(1015, 744, tFifa);
  const fifaY = mix(510, 456, tFifa);
  if (tFifa > 0.01) {
    // Tempting high-similarity link between Anchor and FIFA World Cup
    g.line([ancX + 18, ancY + 4, fifaX - 18, fifaY], P.coral, 3.2, tFifa * 0.9, false, false, true, 10 * tDist);
    drawGlowDot(g, fifaX, fifaY, 14, P.coral, {a: tFifa, glow: 14 + 6 * tDist, main: true});
    drawTrophyIcon(g, fifaX + 2, fifaY - 52, 18, P.coral, tFifa);
    safeText(g, 'FIFA World Cup', fifaX + 34, fifaY + 48, 24, 'anchor', {color: P.coral, a: tFifa, weight: 700});
    safeText(g, 'Hard Negative', fifaX + 34, fifaY + 80, 21, 'anchor', {color: P.orange, a: tDist});
  }

  // Sharp golden decision boundary slicing right between Cat+Soccer and FIFA World Cup!
  if (tDist > 0.02) {
    const cutA = ease(tDist * 0.65 + tDem * 0.35);
    const cutX = mix(648, 636, tDem);
    g.bezier(
      [cutX + 26, 232],
      [cutX - 18, 360],
      [cutX + 12, 540],
      [cutX - 24, 678],
      P.gold,
      {st: 4.0, a: cutA, t: cutA, glow: 14 * tDem, main: true},
    );
    safeText(g, 'Sharp Boundary', cutX, 725, 22, 'anchor', {color: P.gold, a: cutA, weight: 700});
  }

  // -------------------------------------------------------------------------
  // Right Top: 3D InfoNCE Loss Funnel (cinema3d.ts)
  // -------------------------------------------------------------------------
  const cam3d = makeCam3D({
    yaw: mix(-0.52, -0.72, tFifa),
    pitch: 0.44,
    dist: 5.8,
    cx: 1475,
    cy: 345,
    scale: 860,
    target: [0, 0, 0.32],
  });

  drawGrid3D(g, cam3d, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -0.14,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.55,
    main: true,
  });

  drawSurface3D(g, cam3d, lossFunnelZ, [-1.35, 1.35], [-1.35, 1.35], {
    nu: 20,
    nv: 20,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: intro * 0.68,
    yMaxScreen: 615,
    main: true,
  });

  // Easy negative sitting on flat outer plateau vs Hard negative climbing steep glowing canyon wall!
  const easyP = cam3d.project([-1.18, -0.95, lossFunnelZ(-1.18, -0.95)]);
  if (easyP.visible) {
    drawGlowDot(g, easyP.x, easyP.y, 7.5, P.gloss, {a: intro * 0.85, glow: 4});
    safeText(g, 'Easy', easyP.x - 58, easyP.y + 18, 20, 'anchor', {color: P.gloss, a: intro * 0.85});
  }

  const hnR = mix(1.12, 0.44, tFifa);
  const hnU = hnR * 0.78;
  const hnV = -hnR * 0.62;
  const hnZ = lossFunnelZ(hnU, hnV);
  const hardP = cam3d.project([hnU, hnV, hnZ]);
  if (hardP.visible && tMine > 0.02) {
    // Draw steep trajectory trail along funnel wall
    const trail: Vec3[] = [];
    for (let k = 0; k <= 16; k++) {
      const r = mix(1.12, hnR, k / 16);
      const u = r * 0.78;
      const v = -r * 0.62;
      trail.push([u, v, lossFunnelZ(u, v) + 0.04]);
    }
    drawCurve3D(g, cam3d, trail, P.coral, {st: 3.0, a: tFifa * 0.9, glow: 10});
    drawGlowDot(g, hardP.x, hardP.y, 11, P.coral, {a: tMine, glow: 14});
    safeText(g, 'Hard', hardP.x + 54, hardP.y - 16, 22, 'anchor', {color: P.coral, a: tFifa, weight: 700});
  }

  safeText(g, 'InfoNCE Loss Surface', 1475, 96, 24, 'anchor', {color: P.lightCyan, a: intro});

  // -------------------------------------------------------------------------
  // Right Bottom: Gradient Spike Meter (spikes sharply when FIFA enters!)
  // -------------------------------------------------------------------------
  const mx = 1175;
  const my = 665;
  const mw = 605;
  const mh = 50;
  const spike = mix(0.06, 0.92, ease(tFifa * 0.55 + tDist * 0.45));

  g.rect([mx, my, mw, mh], P.axis, 2.0, intro * 0.85, true);
  g.gradRect([mx + 4, my + 4, (mw - 8) * spike, mh - 8], P.coral, P.gold, {
    a: intro * (0.4 + 0.6 * tFifa),
    line: P.white,
    st: 1.4,
    glow: 14 * tDist,
    main: true,
  });

  // Write equation at distraction (1968..2010) so it is 100% settled before stableFrame 2490!
  g.tex(`\\|\\nabla_\\theta L\\| \\;\\gg\\; 0`, mx + mw * 0.5, my + 106, 34, 'formula', {
    color: P.gold,
    a: tDist,
    write: on(b, 'distraction', 42),
    glow: 10 * tDem,
  });
}

// ===========================================================================
// s34 · The Hard-Negative Boundary Dilemma (QUESTION #3 · 180f Hold at (960, 831))
// CRITICAL: Keep (880..1040, 770..885) — in fact ALL y > 735 — 100% PURE BLACK!
// ===========================================================================
function paintS34(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tClose = on(b, 'closer', 48);
  const tCrank = on(b, 'focus', 56);
  const tMax = on(b, 'maximum', 52);
  const tIter = on(b, 'iteratively', 72);
  const tFail = on(b, 'failure', 54);
  const tBnd = on(b, 'boundary', 36);

  // Upper 2D Signal vs Collision-Risk Curves (x in [170, 1740], y in [125, 420])
  const ax = createAxes2D({
    x0: 175,
    y0: 420,
    x1: 1735,
    y1: 135,
    xRange: [0, 1],
    yRange: [0, 1.05],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.78,
    xTicks: [0, 0.25, 0.5, 0.75, 1.0],
    yTicks: [0.5, 1.0],
    xFmt: v => v.toFixed(2),
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });

  // Useful gradient signal curve (cyan -> gold up to the cliff at S = 0.84)
  drawCurve2D(g, ax, hardNegSignalCurve, {
    color: P.cyan,
    st: 3.6,
    a: intro * 0.95,
    t: ease(intro * 0.35 + tClose * 0.65),
    xMin: 0.02,
    xMax: 0.84,
    glow: 8,
    main: true,
  });

  // Ominous danger zone shaded band past the cliff (S in [0.84, 1.0])
  const cliffX = ax.px(0.84);
  if (tMax > 0.02) {
    g.gradRect([cliffX, ax.y1, ax.x1 - cliffX, ax.y0 - ax.y1], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.0,
      a: tMax * 0.24,
      main: false,
    });
    drawCurve2D(g, ax, falsePosRiskCurve, {
      color: P.coral,
      st: 3.4,
      dashed: true,
      a: tMax * 0.95,
      t: tMax,
      xMin: 0.72,
      xMax: 0.99,
      glow: 10 * tFail,
      main: true,
    });
  }

  // Glowing vertical dotted CLIFF line spanning plot + spectrum + candidate strip (top y=125 -> bottom y=700)
  g.line([cliffX, 125, cliffX, 700], P.gold, 3.0, intro * (0.45 + 0.55 * tMax), false, true, true, 12 * tFail);

  // Horizontal Similarity Spectrum Bar at y = 485
  const specY = 485;
  const specH = 18;
  const s1 = ax.px(0.35);
  const s2 = ax.px(0.84);
  g.gradRect([ax.x0, specY, s1 - ax.x0, specH], P.axis, P.cyan, {a: intro * 0.88, line: P.axis, st: 1, main: true});
  g.gradRect([s1, specY, s2 - s1, specH], P.cyan, P.gold, {a: intro * 0.92, line: P.cyan, st: 1, main: true});
  g.gradRect([s2, specY, ax.x1 - s2, specH], P.orange, P.coral, {
    a: intro * (0.45 + 0.55 * tMax),
    line: P.coral,
    st: 1,
    glow: 10 * tFail,
    main: true,
  });

  // Landmark Labels strictly cleanly spaced: Easy | Hard | Too Hard
  safeText(g, 'Easy', ax.px(0.16), 530, 25, 'anchor', {color: P.gloss, a: intro, weight: 700});
  safeText(g, 'Chair', ax.px(0.16), 560, 20, 'anchor', {color: P.axis, a: intro * 0.9});

  safeText(g, 'Hard', ax.px(0.62), 530, 25, 'anchor', {color: P.gold, a: intro, weight: 700});
  safeText(g, 'FIFA World Cup', ax.px(0.62), 560, 20, 'anchor', {color: P.lightCyan, a: intro * 0.9});

  safeText(g, 'Too Hard', ax.px(0.92), 530, 25, 'anchor', {color: P.coral, a: intro * (0.4 + 0.6 * tMax), weight: 700});
  g.tex(`S_{ij} \\to 1.0`, ax.px(0.92), 104, 28, 'formula', {
    color: P.coral,
    a: tMax,
    write: on(b, 'maximum', 42),
  });

  // Anchor node at far right edge of spectrum
  drawGlowDot(g, ax.x1, specY + specH * 0.5, 13, P.cyan, {a: intro, glow: 14, main: true});
  safeText(g, 'Anchor', ax.x1 + 24, specY + specH * 0.5, 22, 'anchor', {
    color: P.cyan,
    a: intro,
    align: 'left',
    weight: 700,
  });

  // Corpus Candidate Strip (y in [605, 705] — strictly above y = 735!)
  // Mining cursor smoothly sweeps from S=0.22 -> S=0.64 (closer) -> S=0.79 (crank) -> S=0.832 (poised right at cliff!)
  const cursorS =
    0.22 +
    0.40 * tClose +
    0.15 * tCrank +
    0.048 * tIter +
    0.016 * tFail;
  const cursorX = ax.px(cursorS);

  for (const d of SPECTRUM_DOTS) {
    const dx = ax.px(d.s);
    const dy = 648 + d.laneY * 32;
    const isSelected = d.s >= cursorS - 0.06 && d.s <= cursorS + 0.06;
    const pastFilter = d.s < cursorS - 0.06;
    const col = d.s >= 0.84 ? P.coral : isSelected ? P.gold : P.cyan;
    const dotA = intro * (pastFilter ? 0.22 : isSelected ? 0.98 : 0.68);
    drawGlowDot(g, dx, dy, isSelected ? 8.5 : 5.5, col, {a: dotA, glow: isSelected ? 12 : 3});
  }

  // Filter window & Mining Cursor marker gliding smoothly along the spectrum
  const winW = mix(170, 86, tIter);
  g.rect([cursorX - winW * 0.5, 594, winW, 108], tFail > 0.3 ? P.gold : P.cyan, 2.2, intro * (0.4 + 0.6 * tCrank), false, true);
  // Crisp triangular pointer above the spectrum bar
  g.poly(
    [
      [cursorX, specY - 2],
      [cursorX - 13, specY - 22],
      [cursorX + 13, specY - 22],
    ],
    {fill: P.gold, line: P.white, st: 1.5, a: intro, fillAlpha: 0.95, glow: 12 * tFail, main: true},
  );
  // Vertical probe on curve
  const cyVal = ax.py(hardNegSignalCurve(Math.min(cursorS, 0.84)));
  g.line([cursorX, specY - 24, cursorX, cyVal], P.gold, 2.2, intro * 0.85, false, false, true);
  drawGlowDot(g, cursorX, cyVal, 9, P.gold, {a: intro, glow: 12});

  // High-tension cliff question emblem strictly in upper-right danger zone (y = 265, zero overlap with y = 770..885!)
  if (tFail > 0.02) {
    const qx = ax.px(0.92);
    const qy = 265;
    drawRing(g, qx, qy, 34, P.gold, {st: 2.8, a: tFail * (0.75 + 0.25 * tBnd), glow: 12});
    g.text('?', qx, qy, 44, 'question', {color: P.gold, a: tFail, weight: 700});
  }

  // Axis label at top-left (zero bottom clutter; y > 735 is 100% pure #000000!)
  safeText(g, 'Gradient Signal', ax.x0 + 18, 104, 22, 'anchor', {color: P.cyan, a: intro, align: 'left'});
}

// ===========================================================================
// s35 · Stopping Before Negatives Become Positives (Cluster Fracture -> Heal)
// ===========================================================================
function paintS35(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tCliff = on(b, 'cliff', 48);
  const tPos = on(b, 'positive', 48);
  const tGen = on(b, 'genuine', 46);
  const tLbl = on(b, 'focus', 44);
  const tTear = on(b, 'tear', 56);
  const tRew = on(b, 'balancing', 64);
  const tSep = on(b, 'separate', 48);

  // -------------------------------------------------------------------------
  // Top Strip: Continuous Similarity Spectrum from s34 (y in [95, 235])
  // -------------------------------------------------------------------------
  const sx0 = 180;
  const sx1 = 1740;
  const sy = 152;
  const sh = 16;
  const pxS = (s: number) => mix(sx0, sx1, s);
  const cliffX = pxS(0.84);

  g.gradRect([sx0, sy, pxS(0.35) - sx0, sh], P.axis, P.cyan, {a: intro * 0.78, line: P.axis, st: 1, main: true});
  g.gradRect([pxS(0.35), sy, cliffX - pxS(0.35), sh], P.cyan, P.gold, {a: intro * 0.9, line: P.cyan, st: 1, main: true});
  g.gradRect([cliffX, sy, sx1 - cliffX, sh], P.orange, P.coral, {a: intro * 0.9, line: P.coral, st: 1, main: true});

  // Optimal golden Sweet Spot band highlights when rewinding
  if (tRew > 0.02) {
    const sw0 = pxS(0.58);
    const sw1 = pxS(0.79);
    g.rect([sw0, sy - 16, sw1 - sw0, sh + 32], P.gold, 2.6, tRew * 0.92, true, false, 10 * tSep);
    safeText(g, 'Sweet Spot', (sw0 + sw1) * 0.5, sy + 56, 22, 'anchor', {color: P.gold, a: tRew, weight: 700});
  }

  // Stopping Boundary cliff line
  g.line([cliffX, sy - 34, cliffX, sy + 52], P.gold, 3.0, intro * 0.95, false, true, true, 8);
  safeText(g, 'Stopping Boundary', cliffX, sy - 54, 23, 'anchor', {color: P.gold, a: intro * (0.45 + 0.55 * tRew), weight: 700});

  // Cursor pushes PAST cliff (0.83 -> 0.935) then rewinds cleanly back to Sweet Spot (0.71)!
  const curS = mix(mix(0.83, 0.935, tCliff), 0.71, tRew);
  const curX = pxS(curS);
  const [dangerA, safeA] = crossfade(tRew);
  const curCol = dangerA >= safeA ? P.coral : P.gold;
  g.poly(
    [
      [curX, sy - 2],
      [curX - 12, sy - 22],
      [curX + 12, sy - 22],
    ],
    {fill: curCol, line: P.white, st: 1.5, a: intro, fillAlpha: 0.95, glow: 10, main: true},
  );
  safeText(g, 'Easy', pxS(0.14), sy + 44, 21, 'anchor', {color: P.gloss, a: intro * 0.85});
  safeText(g, 'Too Hard', pxS(0.92), sy + 44, 21, 'anchor', {color: P.coral, a: intro * 0.9});

  // -------------------------------------------------------------------------
  // Main Lower Stage: Embedding Cluster Physics (y in [285, 830])
  // -------------------------------------------------------------------------
  // Fracture amount rises at tear and heals back to 0 at balancing -> separate
  const fracture = tTear * (1 - tRew);
  const heal = tRew;

  const posCx = 590;
  const posCy = 555;
  const negCx = 1345;
  const negCy = 555;

  // True Semantic Cluster Halo (fractures outward when torn apart, snaps tight & crisp when healed!)
  const clusterRx = mix(225, 275, fracture) - 20 * heal;
  const clusterRy = mix(195, 225, fracture) - 16 * heal;
  drawCirclePoly(g, posCx, posCy, clusterRx, clusterRy, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.6,
    a: intro * mix(0.85, 0.42, fracture),
    fillAlpha: mix(0.12, 0.04, fracture),
    glow: 8 * heal,
    main: true,
  });

  // Genuine Hard-Negative Cluster Halo on right
  drawCirclePoly(g, negCx, negCy, 210, 185, {
    fill: P.coral,
    line: P.coral,
    st: 2.4,
    a: intro * 0.78,
    fillAlpha: 0.10,
    main: true,
  });

  // Crisp golden separating boundary appears cleanly between clusters once healed
  if (tRew > 0.02) {
    const midX = 968;
    g.bezier(
      [midX + 14, 325],
      [midX - 18, 465],
      [midX + 18, 635],
      [midX - 12, 785],
      P.gold,
      {st: 4.0, a: tRew, t: ease(tRew * 0.65 + tSep * 0.35), glow: 14 * tSep, main: true},
    );
  }

  // Draw surrounding true-cluster dots (drift apart slightly during fracture, pull tight on heal)
  for (let i = 0; i < S35_POS_CLUSTER.length; i++) {
    const [dx, dy] = S35_POS_CLUSTER[i];
    const spread = 1 + 0.32 * fracture - 0.14 * heal;
    drawGlowDot(g, posCx + dx * spread, posCy + dy * spread, 9, P.cyan, {a: intro * 0.92, glow: 8});
  }

  // Draw right-side genuine hard-negative dots
  for (let i = 0; i < S35_HARD_NEG_CLUSTER.length; i++) {
    const [dx, dy] = S35_HARD_NEG_CLUSTER[i];
    drawGlowDot(g, negCx + dx * 0.95, negCy + dy * 0.95, 9, P.coral, {a: intro * 0.85, glow: 7});
  }

  // Anchor node at center of cyan cluster
  drawGlowDot(g, posCx - 48, posCy, 15, P.cyan, {a: intro, glow: 16, main: true});
  safeText(g, 'Anchor', posCx - 48, posCy + 40, 22, 'anchor', {color: P.cyan, a: intro, weight: 700});

  // The Mined Candidate that crossed the cliff -> turns CYAN (true positive!), then gets blasted by false repulsion!
  const candX = mix(posCx + 68, posCx + 330, fracture);
  const candY = mix(posCy - 12, posCy - 68, fracture);

  // Smooth coral -> cyan crossfade at `positive` (revealing it is actually a true match!)
  const [coralCandA, cyanCandA] = crossfade(tPos);
  if (coralCandA > 0.01) {
    drawGlowDot(g, candX, candY, 13, P.coral, {a: intro * coralCandA, glow: 12});
  }
  if (cyanCandA > 0.01) {
    drawGlowDot(g, candX, candY, 13, P.cyan, {a: intro * cyanCandA, glow: 16});
  }
  // False negative red/coral ring falsely slapped around the true cyan match during Labeling -> tear
  const falseTagA = tLbl * (1 - tRew);
  if (falseTagA > 0.01) {
    drawRing(g, candX, candY, 24, P.coral, {st: 3.4, a: falseTagA, glow: 12});
    // Fierce coral repulsion arrows pushing anchor and true positive apart!
    g.line([posCx - 20, posCy - 6, posCx - 145, posCy + 18], P.coral, 4.4, falseTagA * tTear, true, true, false, 12);
    g.line([candX + 26, candY - 6, candX + 145, candY - 30], P.coral, 4.4, falseTagA * tTear, true, true, false, 12);
    safeText(g, 'False Repulsion', (posCx + candX) * 0.5 + 32, posCy - 148, 28, 'anchor', {
      color: P.coral,
      a: falseTagA * tTear,
      weight: 700,
    });
  }

  // Genuine positive attraction link restored cleanly when healed
  const trueLinkA = tGen * (1 - fracture) + heal;
  if (clamp(trueLinkA) > 0.02) {
    g.line([posCx - 30, posCy, candX - 18, candY], P.gold, 3.4, clamp(trueLinkA) * 0.9, false, false, false, 10);
  }
  safeText(g, 'True Match', candX, candY + 40, 22, 'anchor', {
    color: P.lightCyan,
    a: tPos,
    weight: 700,
  });

  safeText(g, 'Same Concept', posCx, 804, 24, 'anchor', {color: P.cyan, a: intro * 0.9, weight: 700});
  safeText(g, 'Real Distractors', negCx, 804, 24, 'anchor', {color: P.coral, a: intro * 0.9, weight: 700});

  // Crisp LaTeX status at bottom center (mutually exclusive via phaseSwap!)
  const [errEqA, okEqA] = phaseSwap(tRew);
  if (errEqA * tTear > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\text{false } S_{ij}\\!\\downarrow}`, 968, 795, 30, 'formula', {
      color: P.coral,
      a: errEqA * tTear,
      write: on(b, 'tear', 42),
    });
  }
  if (okEqA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{S_+\\!\\uparrow} \\quad \\textcolor{${P.coral}}{S_-\\!\\downarrow}`, 968, 835, 30, 'formula', {
      color: P.white,
      a: okEqA,
      write: on(b, 'separate', 42),
    });
  }
}

// ===========================================================================
// s36 · Curated Hard-Negative Denominators (Split-Screen InfoNCE Comparison)
// ===========================================================================
function paintS36(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tSim = on(b, 'simclr', 46);
  const tCur = on(b, 'curated', 48);
  const tStr = on(b, 'focus', 44);
  const tRep = on(b, 'replacing', 48);
  const tInf = on(b, 'informative', 44);

  // Center vertical divider hairline
  g.line([960, 115, 960, 825], P.axis, 1.8, intro * 0.65, false, true);

  // Bridge transfer arrow across divider on `replacing`
  if (tRep > 0.02) {
    g.line([912, 470, 1008, 470], P.gold, 4.0, tRep, true, false, false, 12);
  }

  // -------------------------------------------------------------------------
  // Left Half: All Random (Vanilla SimCLR Denominator, x in [95, 885])
  // -------------------------------------------------------------------------
  const lcx = 490;
  const lcy = 485;
  const leftDim = mix(1.0, 0.56, tRep);

  safeText(g, 'All Random', lcx, 104, 28, 'anchor', {color: P.gloss, a: intro * leftDim, weight: 700});
  g.tex(
    `\\textcolor{${P.gold}}{e^{S_{ii}}} + \\sum_{j\\neq i}^{B-1} \\textcolor{${P.axis}}{e^{S_{ij}}}`,
    lcx,
    182,
    34,
    'formula',
    {color: P.white, a: intro * leftDim, write: on(b, 'denom', 42)},
  );

  // Sea of 26 faded dim random easy negatives scattered around anchor
  drawCirclePoly(g, lcx, lcy, 295, 222, {line: P.axis, st: 1.4, a: intro * 0.45 * leftDim, main: true});
  for (let i = 0; i < S36_RANDOM_DOTS.length; i++) {
    const d = S36_RANDOM_DOTS[i];
    const px = lcx + d.x;
    const py = lcy + d.y;
    const aDot = intro * (0.25 + 0.32 * tSim) * leftDim;
    g.line([lcx, lcy, px, py], P.axis, 1.0, aDot * 0.42);
    g.dot(px, py, d.r, P.axis, aDot);
  }

  // Left anchor + positive
  drawGlowDot(g, lcx, lcy, 13, P.cyan, {a: intro * leftDim, glow: 10});
  drawGlowDot(g, lcx + 76, lcy - 22, 10, P.gold, {a: intro * leftDim, glow: 8});
  g.line([lcx + 14, lcy - 4, lcx + 64, lcy - 18], P.gold, 2.6, intro * leftDim);

  // Weak gradient output bar on left bottom
  const lbY = 768;
  g.rect([240, lbY, 500, 32], P.axis, 1.8, intro * 0.7 * leftDim, true);
  g.data([244, lbY + 4, 82, 24], P.gloss, intro * 0.55 * leftDim);
  safeText(g, 'Noisy Signal', lcx, lbY + 58, 22, 'anchor', {color: P.gloss, a: intro * 0.8 * leftDim});

  // -------------------------------------------------------------------------
  // Right Half: Curated Hard Subset (x in [1035, 1825])
  // -------------------------------------------------------------------------
  const rcx = 1430;
  const rcy = 485;
  const rightA = intro * (0.28 + 0.72 * tCur);

  safeText(g, 'Curated Hard Subset', rcx, 104, 28, 'anchor', {color: P.gold, a: rightA, weight: 700});
  g.tex(
    `\\textcolor{${P.gold}}{e^{S_{ii}}} + \\sum_{k \\in \\mathcal{H}_i} \\textcolor{${P.coral}}{e^{S_{ik}}}`,
    rcx,
    182,
    34,
    'formula',
    {color: P.white, a: rightA, write: on(b, 'curated', 42)},
  );

  // Tight hexagonal ring of 6 vivid mined hard negatives
  drawCirclePoly(g, rcx, rcy, 178, 178, {
    line: P.coral,
    st: 2.0,
    a: rightA * (0.45 + 0.55 * tStr),
    glow: 8 * tInf,
    main: true,
  });

  const hexPts: Point[] = [];
  for (let i = 0; i < S36_HARD_RING.length; i++) {
    const h = S36_HARD_RING[i];
    const r = mix(220, h.rad * 1.32, tStr);
    const hx = rcx + Math.cos(h.ang) * r;
    const hy = rcy + Math.sin(h.ang) * r;
    hexPts.push([hx, hy]);
    // Strong active contrast force line
    g.line([rcx, rcy, hx, hy], P.coral, 2.8, rightA * tStr * 0.85, false, false, false, 8 * tInf);
    drawGlowDot(g, hx, hy, 12.5, P.coral, {a: rightA, glow: 14 * tStr, main: true});
  }
  g.poly(hexPts, {line: P.orange, st: 1.5, a: rightA * tStr * 0.45, fillAlpha: 0, main: false});

  // Right anchor + positive + laser-focused gradient vector
  drawGlowDot(g, rcx, rcy, 15, P.cyan, {a: rightA, glow: 16, main: true});
  drawGlowDot(g, rcx + 68, rcy - 34, 11, P.gold, {a: rightA, glow: 14});
  g.line([rcx + 15, rcy - 7, rcx + 56, rcy - 28], P.gold, 3.6, rightA, true, false, false, 12);

  // Strong focused gradient bar on right bottom
  g.rect([1180, lbY, 500, 32], P.axis, 1.8, rightA * 0.9, true);
  const fillW = mix(120, 468, ease(tStr * 0.45 + tInf * 0.55));
  g.gradRect([1184, lbY + 4, fillW, 24], P.coral, P.gold, {
    a: rightA,
    line: P.white,
    st: 1.2,
    glow: 12 * tInf,
    main: true,
  });
  safeText(g, 'High-Information Step', rcx, lbY + 58, 22, 'anchor', {
    color: P.gold,
    a: rightA * (0.4 + 0.6 * tInf),
    weight: 700,
  });
}

// ===========================================================================
// s37 · Same-Source Mini-Batch Construction (Pools -> Live 6x6 Matrix)
// ===========================================================================
function paintS37(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tTrick = on(b, 'trick', 42);
  const tBld = on(b, 'buildings', 48);
  const tWeb = on(b, 'web', 46);
  const tSim = on(b, 'similar', 48);
  const tSame = on(b, 'deliberately', 58);
  const tOff = on(b, 'offdiag', 48);

  // -------------------------------------------------------------------------
  // Left Column: Two Data-Source Pools (x in [95, 680])
  // -------------------------------------------------------------------------
  const poolX = 100;
  const poolW = 575;
  const topY = 148;
  const botY = 505;
  const poolH = 290;

  // Pool 1: Buildings Dataset (cyan -> bright golden lock on same-source)
  const [bldNormA, bldLockA] = crossfade(tSame);
  if (bldNormA > 0.01) {
    g.rect([poolX, topY, poolW, poolH], P.cyan, 2.4, intro * (0.5 + 0.5 * tBld) * bldNormA, true);
  }
  if (bldLockA > 0.01) {
    g.rect([poolX, topY, poolW, poolH], P.gold, 3.6, intro * bldLockA, true, false, 14 * tOff);
  }
  safeText(g, 'Buildings Dataset', poolX + poolW * 0.5, topY - 30, 25, 'anchor', {
    color: P.cyan,
    a: intro * (0.5 + 0.5 * tBld),
    weight: 700,
  });

  // 6 crisp architectural icons inside Buildings pool
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const ix = poolX + 108 + col * 180;
    const iy = topY + 95 + row * 120;
    drawBuildingIcon(g, ix, iy, 28, P.cyan, intro * (0.5 + 0.5 * tBld), i % 3);
  }

  // Pool 2: Open Web Pool (dims cleanly when selector locks purely onto Buildings!)
  const webDim = mix(1.0, 0.25, tSame);
  g.rect([poolX, botY, poolW, poolH], P.purple, 2.2, intro * (0.4 + 0.6 * tWeb) * webDim, true);
  safeText(g, 'Open Web Pool', poolX + poolW * 0.5, botY - 30, 25, 'anchor', {
    color: P.purple,
    a: intro * (0.4 + 0.6 * tWeb) * webDim,
    weight: 700,
  });

  const webA = intro * (0.45 + 0.55 * tWeb) * webDim;
  drawAirplaneIcon(g, poolX + 115, botY + 96, 26, P.purple, webA);
  drawChairIcon(g, poolX + 290, botY + 96, 24, P.magenta, webA);
  drawCatIcon(g, poolX + 465, botY + 96, 24, P.lightCyan, webA);
  drawTreeIcon(g, poolX + 115, botY + 215, 25, P.green, webA);
  drawDogIcon(g, poolX + 290, botY + 215, 24, P.orange, webA);
  drawSoccerBallIcon(g, poolX + 465, botY + 215, 22, P.blue, webA);

  // -------------------------------------------------------------------------
  // Center Mini-Batch Column B (x in [800, 910], y in [180, 760])
  // -------------------------------------------------------------------------
  const bx = 805;
  const bw = 96;
  const by0 = 195;
  const bh = 86;
  const bgap = 12;

  g.tex('B', bx + bw * 0.5, 148, 34, 'formula', {color: P.white, a: intro * (0.5 + 0.5 * tTrick)});

  for (let i = 0; i < 6; i++) {
    const ry = by0 + i * (bh + bgap);
    const fromTopAlways = i < 3;
    const isTop = fromTopAlways ? 1 : tSame;
    const slotCy = ry + bh * 0.5;

    // Flow bezier from Pools -> Batch slot (smoothly reroutes bottom 3 from Open Web -> Buildings!)
    const srcY = mix(botY + 75 + (i - 3) * 75, topY + 60 + i * 38, isTop);
    const [webFlowA, bldFlowA] = crossfade(isTop);
    if (webFlowA > 0.01) {
      g.bezier([poolX + poolW + 4, srcY], [735, srcY], [748, slotCy], [bx - 4, slotCy], P.purple, {
        st: 2.2,
        a: intro * webFlowA * 0.72,
      });
    }
    if (bldFlowA > 0.01) {
      g.bezier([poolX + poolW + 4, srcY], [735, srcY], [748, slotCy], [bx - 4, slotCy], P.cyan, {
        st: 2.4,
        a: intro * bldFlowA * 0.85,
      });
    }

    // Batch cell box
    if (webFlowA > 0.01) {
      g.rect([bx, ry, bw, bh], P.purple, 2.0, intro * webFlowA * 0.85, true);
    }
    if (bldFlowA > 0.01) {
      g.rect([bx, ry, bw, bh], P.cyan, 2.2, intro * bldFlowA * 0.95, true);
    }
    // Mini glyph inside batch slot
    if (bldFlowA > 0.01) {
      drawBuildingIcon(g, bx + bw * 0.5, slotCy + 2, 16, P.cyan, intro * bldFlowA, i % 3);
    }
    if (webFlowA > 0.01) {
      if (i === 3) drawAirplaneIcon(g, bx + bw * 0.5, slotCy, 15, P.purple, intro * webFlowA);
      else if (i === 4) drawChairIcon(g, bx + bw * 0.5, slotCy, 14, P.magenta, intro * webFlowA);
      else drawTreeIcon(g, bx + bw * 0.5, slotCy, 15, P.green, intro * webFlowA);
    }
  }

  // Flow arrow from Batch B to Similarity Matrix
  g.line([bx + bw + 18, 480, 1055, 480], P.gloss, 3.0, intro * 0.85, true);

  // -------------------------------------------------------------------------
  // Right Side: Live 6 x 6 Similarity Matrix (x in [1075, 1795], y in [165, 765])
  // -------------------------------------------------------------------------
  const mx0 = 1095;
  const my0 = 185;
  const mSize = 576;
  const cell = mSize / 6;
  const cPad = 6;

  // Header label swaps smoothly from Mixed Sources -> Same-Source Batch
  const [mixLblA, sameLblA] = phaseSwap(tSame);
  if (mixLblA > 0.01) {
    safeText(g, 'Mixed Sources', mx0 + mSize * 0.5, 132, 28, 'anchor', {
      color: P.gloss,
      a: intro * mixLblA,
      weight: 700,
    });
  }
  if (sameLblA > 0.01) {
    safeText(g, 'Same-Source Batch', mx0 + mSize * 0.5, 132, 28, 'anchor', {
      color: P.gold,
      a: intro * sameLblA,
      weight: 700,
    });
  }

  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const cx = mx0 + c * cell + cPad;
      const cy = my0 + r * cell + cPad;
      const cw = cell - cPad * 2;
      const ch = cell - cPad * 2;

      if (r === c) {
        g.gradRect([cx, cy, cw, ch], P.gold, P.yellow, {
          a: intro * 0.95,
          line: P.white,
          st: 1.6,
          glow: 8,
          main: true,
        });
      } else {
        const simMixed = S37_MIXED_SIM[r][c];
        const simSame = S37_SAME_SIM[r][c];
        const simVal = mix(simMixed, simSame, tSame);
        const dimA = clamp(simVal * 0.85) * intro * (0.55 + 0.45 * tSim);
        // Smooth color crossfade: dim slate/blue for easy cross-source -> vivid coral/orange for hard same-source
        const [easyA, hardA] = crossfade(tSame);
        if (easyA > 0.01) {
          g.data([cx, cy, cw, ch], simMixed > 0.3 ? P.blue : P.axis, dimA * easyA);
        }
        if (hardA > 0.01) {
          g.gradRect([cx, cy, cw, ch], P.coral, P.orange, {
            a: intro * hardA * (0.45 + 0.55 * simSame),
            line: P.coral,
            st: 1.2,
            glow: 6 * tOff,
            main: true,
          });
        }
      }
    }
  }

  // Equation beneath matrix
  if (tOff > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{S_{ij} \\uparrow} \\;\\; (i \\neq j)`, mx0 + mSize * 0.5, 818, 32, 'formula', {
      color: P.white,
      a: tOff,
      write: on(b, 'offdiag', 42),
    });
  } else {
    g.tex('S_{ij}', mx0 + mSize * 0.5, 818, 32, 'formula', {
      color: P.gloss,
      a: intro * (1 - tOff),
    });
  }
}

// ===========================================================================
// s38 · Same-Language & Same-Repo Code Batches (Code Streams + Loss Curve)
// ===========================================================================
function paintS38(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tCode = on(b, 'code', 44);
  const tJava = on(b, 'java', 44);
  const tMix = on(b, 'mixes', 46);
  const tCheat = on(b, 'cheat', 52);
  const tSame = on(b, 'same', 56);
  const tRepo = on(b, 'repo', 54);

  // -------------------------------------------------------------------------
  // Left Panel: Three Code Streams -> Single Language -> Same Repository Tree
  // -------------------------------------------------------------------------
  const lx = 95;
  const lw = 705;
  const [mixedPanelA, repoPanelA] = phaseSwap(tSame);

  // Phase 1: Mixed Languages (Java / C++ / Python) with Syntax Shortcut highlight
  if (mixedPanelA > 0.01) {
    const laneColors = [P.orange, P.purple, P.cyan] as const;
    safeText(g, 'Java / C++', lx + lw * 0.5, 110, 26, 'anchor', {
      color: P.orange,
      a: intro * mixedPanelA * (0.5 + 0.5 * tJava),
      weight: 700,
    });

    for (let i = 0; i < S38_CODE_STREAMS.length; i++) {
      const st = S38_CODE_STREAMS[i];
      const ly = 175 + i * 198;
      const col = laneColors[i];
      const aLane = intro * mixedPanelA * (0.35 + 0.65 * tCode);

      g.rect([lx, ly, lw, 146], col, 2.4, aLane, true);
      safeText(g, st.lang, lx + 28, ly + 42, 25, 'anchor', {color: col, a: aLane, align: 'left', weight: 700});
      // Crisp mono code line
      g.text(st.snippet, lx + 28, ly + 96, 24, 'sample', {
        color: P.white,
        a: aLane * 0.92,
        align: 'left',
        font: 'mono',
      });

      // Surface syntax shortcut badge flashes when `cheat` arrives
      if (tCheat > 0.02) {
        const bx = lx + lw - 142;
        const by = ly + 44;
        g.rect([bx, by, 114, 56], P.coral, 2.4, aLane * tCheat, false, false, 10 * tCheat);
        g.text(st.token, bx + 57, by + 28, 25, 'sample', {
          color: P.coral,
          a: aLane * tCheat,
          font: 'mono',
          weight: 700,
        });
      }
    }

    if (tCheat > 0.02) {
      safeText(g, 'Syntax Shortcut', lx + lw * 0.5, 795, 25, 'anchor', {
        color: P.coral,
        a: mixedPanelA * tCheat,
        weight: 700,
      });
    }
  }

  // Phase 2: Same Language -> Single Repository Tree (Python codebase)
  if (repoPanelA > 0.01) {
    safeText(g, 'Same Repository', lx + lw * 0.5, 110, 28, 'anchor', {
      color: P.gold,
      a: repoPanelA,
      weight: 700,
    });
    // Outer repository container
    g.rect([lx, 162, lw, 608], P.gold, 3.0, repoPanelA * (0.6 + 0.4 * tRepo), true, false, 12 * tRepo);
    g.text('repo/retrieval_engine/', lx + 34, 210, 24, 'sample', {
      color: P.gold,
      a: repoPanelA,
      align: 'left',
      font: 'mono',
      weight: 700,
    });

    // Vertical tree trunk
    const trunkX = lx + 64;
    g.line([trunkX, 242, trunkX, 680], P.cyan, 2.4, repoPanelA * 0.85);

    const snippets = [
      'def verify_token(ctx):',
      'def evict_lru(keys):',
      'def build_ivf(vecs):',
      'def score_ndcg(top_k):',
    ];
    for (let i = 0; i < S38_REPO_FILES.length; i++) {
      const fy = 278 + i * 124;
      g.line([trunkX, fy + 26, trunkX + 42, fy + 26], P.cyan, 2.2, repoPanelA * 0.85);
      g.rect([trunkX + 48, fy - 12, lw - 144, 88], P.cyan, 2.0, repoPanelA * 0.92, true);
      g.text(S38_REPO_FILES[i], trunkX + 70, fy + 16, 22, 'sample', {
        color: P.lightCyan,
        a: repoPanelA,
        align: 'left',
        font: 'mono',
        weight: 700,
      });
      g.text(snippets[i], trunkX + 70, fy + 52, 21, 'sample', {
        color: P.white,
        a: repoPanelA * 0.9,
        align: 'left',
        font: 'mono',
      });
    }
    safeText(g, 'Algorithmic Semantics', lx + lw * 0.5, 810, 25, 'anchor', {
      color: P.cyan,
      a: repoPanelA * (0.4 + 0.6 * tRepo),
      weight: 700,
    });
  }

  // -------------------------------------------------------------------------
  // Right Top: Contrastive Loss Curve (Trivial Plunge vs True Learning)
  // -------------------------------------------------------------------------
  const axLoss = createAxes2D({
    x0: 930,
    y0: 475,
    x1: 1805,
    y1: 145,
    xRange: [0, 1],
    yRange: [0, 2.6],
  });
  drawAxes2D(g, axLoss, {
    a: intro * 0.85,
    xTicks: [0, 0.5, 1.0],
    yTicks: [0, 1, 2],
    xFmt: v => (v === 0 ? '0' : v === 0.5 ? '50k' : '100k'),
    yFmt: v => String(v),
    gridAlpha: 0.12,
    main: true,
  });

  g.tex('L_{\\text{pre}}(\\theta)', 950, 116, 28, 'formula', {color: P.white, a: intro, align: 'left'});

  // Coral mixed-language curve plunges trivially near 0
  if (tMix > 0.02) {
    drawCurve2D(g, axLoss, mixedCodeLoss, {
      color: P.coral,
      st: 3.4,
      a: intro * mix(0.95, 0.42, tSame),
      t: ease(tMix * 0.45 + tCheat * 0.55),
      glow: 8 * (1 - tSame),
      main: true,
    });
    safeText(g, 'Mixed: Trivial Zero', 1530, 434, 21, 'anchor', {
      color: P.coral,
      a: tCheat * mix(1.0, 0.48, tSame),
      weight: 700,
    });
  }

  // Cyan/Gold same-repo curve descends steadily with high learning signal
  if (tSame > 0.02) {
    drawCurve2D(g, axLoss, sameRepoLoss, {
      color: P.cyan,
      st: 3.8,
      a: tSame,
      t: ease(tSame * 0.5 + tRepo * 0.5),
      glow: 12 * tRepo,
      main: true,
    });
    safeText(g, 'Same-Repo: Deep Signal', 1500, 255, 22, 'anchor', {
      color: P.gold,
      a: tRepo,
      weight: 700,
    });
  }

  // -------------------------------------------------------------------------
  // Right Bottom: Feature Attribution Bars (Syntax vs Algorithmic Logic)
  // -------------------------------------------------------------------------
  const barX = 1140;
  const barW = 650;
  const synVal = mix(0.94, 0.14, tSame);
  const logVal = mix(0.08, 0.91, ease(tSame * 0.5 + tRepo * 0.5));

  const ySyn = 590;
  const yLog = 700;
  safeText(g, 'Surface Syntax', barX - 24, ySyn + 22, 23, 'anchor', {color: P.coral, a: intro * 0.9, align: 'right'});
  g.rect([barX, ySyn, barW, 44], P.axis, 1.8, intro * 0.8, true);
  g.gradRect([barX + 4, ySyn + 4, (barW - 8) * synVal, 36], P.coral, P.orange, {
    a: intro * mix(0.95, 0.45, tSame),
    line: P.coral,
    st: 1.2,
    main: true,
  });

  safeText(g, 'Program Logic', barX - 24, yLog + 22, 23, 'anchor', {color: P.cyan, a: intro * 0.9, align: 'right'});
  g.rect([barX, yLog, barW, 44], P.axis, 1.8, intro * 0.8, true);
  g.gradRect([barX + 4, yLog + 4, (barW - 8) * logVal, 36], P.cyan, P.gold, {
    a: intro * (0.45 + 0.55 * tSame),
    line: P.white,
    st: 1.2,
    glow: 12 * tRepo,
    main: true,
  });
}

// ===========================================================================
// s39 · Cross-Modal Pairs: Shared Image-Text Space (4x4 Matrix + 3D CLIP)
// ===========================================================================
function paintS39(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tGen = on(b, 'generalizes', 46);
  const tImg = on(b, 'images', 46);
  const tHat = on(b, 'hat', 42);
  const tTil = on(b, 'tilde', 42);
  const tDiag = on(b, 'diag', 48);
  const tOff = on(b, 'offdiag', 48);
  const tShared = on(b, 'shared', 64);
  const tClip = on(b, 'clip', 54);

  // -------------------------------------------------------------------------
  // Left Half: 4 x 4 Cross-Modal Alignment Matrix (Images x Captions)
  // -------------------------------------------------------------------------
  const mx0 = 265;
  const my0 = 230;
  const cell = 132;
  const pad = 8;

  // Row header: Images & \hat{x}^{(i)}
  safeText(g, 'Images', 165, 165, 24, 'anchor', {color: P.cyan, a: intro * (0.45 + 0.55 * tImg), weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{\\hat{x}^{(i)}}`, 165, 206, 28, 'formula', {
    color: P.cyan,
    a: tHat,
    write: on(b, 'hat', 42),
  });

  // Column header: Captions & \tilde{x}^{(i)}
  safeText(g, 'Captions', mx0 + cell * 2, 92, 24, 'anchor', {color: P.green, a: intro * (0.45 + 0.55 * tTil), weight: 700});
  g.tex(`\\textcolor{${P.green}}{\\tilde{x}^{(i)}}`, mx0 + cell * 2, 134, 28, 'formula', {
    color: P.green,
    a: tTil,
    write: on(b, 'tilde', 42),
  });

  // Row icons (Images) & Column captions (Text)
  for (let i = 0; i < 4; i++) {
    const c = S39_CONCEPTS[i];
    const ry = my0 + i * cell + cell * 0.5;
    const cx = mx0 + i * cell + cell * 0.5;

    // Row image frame + geometric vector drawing
    const imgA = intro * (0.4 + 0.6 * tImg);
    g.rect([122, ry - 44, 114, 88], P.cyan, 2.0, imgA, true);
    if (c.id === 'cat') drawCatIcon(g, 179, ry, 24, P.cyan, imgA);
    else if (c.id === 'dog') drawDogIcon(g, 179, ry, 24, P.lightCyan, imgA);
    else if (c.id === 'plane') drawAirplaneIcon(g, 179, ry, 24, P.blue, imgA);
    else drawHouseIcon(g, 179, ry, 24, P.cyan, imgA);

    // Column caption glyph + word
    const txtA = intro * (0.4 + 0.6 * tTil);
    g.rect([cx - 54, 166, 108, 48], P.green, 1.8, txtA, false);
    g.text(c.caption, cx, 190, 22, 'sample', {color: P.green, a: txtA, font: 'mono', weight: 700});
  }

  // 4 x 4 Matrix Cells
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const x = mx0 + c * cell + pad;
      const y = my0 + r * cell + pad;
      const w = cell - pad * 2;
      const h = cell - pad * 2;
      if (r === c) {
        const [baseA, goldA] = crossfade(tDiag);
        if (baseA > 0.01) {
          g.rect([x, y, w, h], P.gloss, 1.6, intro * baseA * 0.65, true);
        }
        if (goldA > 0.01) {
          g.gradRect([x, y, w, h], P.gold, P.yellow, {
            a: intro * goldA * 0.92,
            line: P.white,
            st: 2.0,
            glow: 10 * goldA,
            main: true,
          });
        }
      } else {
        const [baseA, corA] = crossfade(tOff);
        if (baseA > 0.01) {
          g.rect([x, y, w, h], P.axis, 1.2, intro * baseA * 0.45, false);
        }
        if (corA > 0.01) {
          g.data([x, y, w, h], P.coral, intro * corA * 0.32);
          g.rect([x, y, w, h], P.coral, 1.4, intro * corA * 0.72, false);
        }
      }
    }
  }

  g.tex(
    `S_{ij} = \\phi_\\theta(\\textcolor{${P.cyan}}{\\hat{x}^{(i)}})^\\top \\phi_\\theta(\\textcolor{${P.green}}{\\tilde{x}^{(j)}})`,
    525,
    812,
    29,
    'formula',
    {color: P.white, a: intro * (0.5 + 0.5 * tGen)},
  );

  // -------------------------------------------------------------------------
  // Right Half: 3D Shared Euclidean Space (cinema3d.ts — CLIP Convergence!)
  // -------------------------------------------------------------------------
  const cam3d = makeCam3D({
    yaw: mix(-0.48, -0.82, tShared),
    pitch: 0.36,
    dist: 5.2,
    cx: 1415,
    cy: 465,
    scale: 880,
    target: [0, 0, 0],
  });

  const spA = intro * (0.35 + 0.65 * tShared);

  drawGrid3D(g, cam3d, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: -1.0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: spA * 0.25,
    borderAlpha: spA * 0.52,
    main: true,
  });

  drawAxes3D(g, cam3d, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zRange: [-1.0, 1.15],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.gloss,
    a: spA * 0.65,
    st: 1.8,
    main: true,
  });

  // Subtle 3D equatorial unit circle for visual depth
  const eqRing: Vec3[] = [];
  for (let k = 0; k <= 48; k++) {
    const th = (k / 48) * Math.PI * 2;
    eqRing.push([Math.cos(th) * 1.05, Math.sin(th) * 1.05, 0]);
  }
  drawCurve3D(g, cam3d, eqRing, P.axis, {st: 1.4, a: spA * 0.45, dashed: true});

  // Animate each modality pair converging onto the EXACT same shared 3D point!
  const conv = ease(tShared * 0.7 + tClip * 0.3);
  const originP = cam3d.project([0, 0, 0]);

  for (let i = 0; i < S39_CONCEPTS.length; i++) {
    const c = S39_CONCEPTS[i];
    const imgPos: Vec3 = [
      mix(c.imgStart[0], c.shared[0], conv),
      mix(c.imgStart[1], c.shared[1], conv),
      mix(c.imgStart[2], c.shared[2], conv),
    ];
    const txtPos: Vec3 = [
      mix(c.txtStart[0], c.shared[0], conv),
      mix(c.txtStart[1], c.shared[1], conv),
      mix(c.txtStart[2], c.shared[2], conv),
    ];

    // Trace convergence arcs when moving
    if (conv > 0.04) {
      const arcImg: Vec3[] = [];
      const arcTxt: Vec3[] = [];
      for (let k = 0; k <= 12; k++) {
        const u = (k / 12) * conv;
        arcImg.push([
          mix(c.imgStart[0], c.shared[0], u),
          mix(c.imgStart[1], c.shared[1], u),
          mix(c.imgStart[2], c.shared[2], u) + Math.sin(u * Math.PI) * 0.16,
        ]);
        arcTxt.push([
          mix(c.txtStart[0], c.shared[0], u),
          mix(c.txtStart[1], c.shared[1], u),
          mix(c.txtStart[2], c.shared[2], u) + Math.sin(u * Math.PI) * 0.16,
        ]);
      }
      drawCurve3D(g, cam3d, arcImg, P.cyan, {st: 1.8, a: spA * 0.55, dashed: true});
      drawCurve3D(g, cam3d, arcTxt, P.green, {st: 1.8, a: spA * 0.55, dashed: true});
    }

    const pi = cam3d.project(imgPos);
    const pt = cam3d.project(txtPos);
    if (pi.visible && originP.visible) {
      g.line([originP.x, originP.y, pi.x, pi.y], P.cyan, 2.0, spA * 0.55);
      drawGlowDot(g, pi.x, pi.y, 9.5, P.cyan, {a: spA, glow: 10});
    }
    if (pt.visible && originP.visible) {
      g.line([originP.x, originP.y, pt.x, pt.y], P.green, 2.0, spA * 0.55);
      drawGlowDot(g, pt.x, pt.y, 9.5, P.green, {a: spA, glow: 10});
    }

    // Converged golden lock halo when image & caption meet at the exact same point!
    if (conv > 0.65 && pi.visible) {
      const lockA = ease((conv - 0.65) / 0.35);
      drawRing(g, pi.x, pi.y, 18, P.gold, {st: 2.6, a: lockA * spA, glow: 12});
      if (i === 0) {
        // Highlight flagship Cat photo + "cat" convergence!
        safeText(g, 'Cat + "cat"', pi.x + 76, pi.y - 26, 23, 'anchor', {
          color: P.gold,
          a: lockA,
          weight: 700,
        });
      }
    }
  }

  safeText(g, 'Shared Space', 1415, 108, 28, 'anchor', {color: P.gold, a: spA, weight: 700});
  g.tex(`\\mathbb{R}^m`, 1415, 812, 32, 'formula', {
    color: P.gold,
    a: tShared,
    write: on(b, 'shared', 42),
  });
}

// ===========================================================================
// s40 · Pure Text Contrastive Pairs (Document Split -> Unified Toolkit)
// ===========================================================================
function paintS40(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tDocs = on(b, 'docs', 44);
  const tStr = on(b, 'structure', 48);
  const tTit = on(b, 'title', 54);
  const tBod = on(b, 'body', 52);
  const tPos = on(b, 'positive', 50);
  const tNeg = on(b, 'negative', 48);
  const tUni = on(b, 'unified', 56);

  // -------------------------------------------------------------------------
  // Left Panel: Minimalist Document Wireframe Splitting Along Glowing Teal Cut
  // -------------------------------------------------------------------------
  const docX = 115;
  const docW = 460;
  const splitGap = mix(0, 48, ease(tTit * 0.6 + tBod * 0.4));

  // Top Title & Headers block lifts smoothly upward
  const topY = 175 - splitGap * 0.45;
  const topH = 162;
  g.rect([docX, topY, docW, topH], P.cyan, 2.6, intro * (0.45 + 0.55 * tDocs), true, false, 10 * tTit);
  // Crisp minimalist title bars inside top block
  g.gradRect([docX + 34, topY + 38, 310, 22], P.cyan, P.lightCyan, {a: intro * (0.6 + 0.4 * tStr), line: P.cyan, st: 1});
  g.data([docX + 34, topY + 78, 225, 14], P.lightCyan, intro * 0.72);
  g.data([docX + 34, topY + 112, 265, 12], P.gloss, intro * 0.48);
  safeText(g, 'Title & Headers', docX + docW * 0.5, topY - 28, 25, 'anchor', {
    color: P.cyan,
    a: intro * (0.45 + 0.55 * tTit),
    weight: 700,
  });

  // Glowing teal horizontal laser cut between Title & Body
  if (tTit > 0.02) {
    const cutY = 352;
    g.line([docX - 28, cutY, docX + docW + 28, cutY], P.green, 3.2, tTit * 0.95, false, false, true, 12);
  }

  // Lower Body Text block shifts smoothly downward
  const botY = 368 + splitGap * 0.55;
  const botH = 355;
  g.rect([docX, botY, docW, botH], P.lightCyan, 2.4, intro * (0.45 + 0.55 * tDocs), true, false, 8 * tBod);
  const lineLens = [375, 392, 340, 385, 360, 290, 370, 315];
  for (let i = 0; i < lineLens.length; i++) {
    const ly = botY + 34 + i * 38;
    g.data([docX + 34, ly, lineLens[i], 12], P.gloss, intro * (0.35 + 0.38 * tBod));
  }
  safeText(g, 'Body Text', docX + docW * 0.5, botY + botH + 34, 25, 'anchor', {
    color: P.lightCyan,
    a: intro * (0.45 + 0.55 * tBod),
    weight: 700,
  });

  // View slot routing arrows + LaTeX targets \tilde{x}^{(i)} and \hat{x}^{(i)}
  if (tTit > 0.02) {
    g.bezier([docX + docW + 8, topY + topH * 0.5], [645, topY + topH * 0.5], [665, 225], [708, 225], P.cyan, {
      st: 3.0,
      a: tTit,
      t: tTit,
      arrow: true,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\tilde{x}^{(i)}}`, 762, 225, 34, 'formula', {
      color: P.cyan,
      a: tTit,
      write: on(b, 'title', 42),
    });
  }
  if (tBod > 0.02) {
    g.bezier([docX + docW + 8, botY + botH * 0.42], [645, botY + botH * 0.42], [665, 535], [708, 535], P.lightCyan, {
      st: 3.0,
      a: tBod,
      t: tBod,
      arrow: true,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.lightCyan}}{\\hat{x}^{(i)}}`, 762, 535, 34, 'formula', {
      color: P.lightCyan,
      a: tBod,
      write: on(b, 'body', 42),
    });
  }

  // -------------------------------------------------------------------------
  // Right Top: Bipartite Title <-> Body Contrastive Pairs (Positives vs Negatives)
  // -------------------------------------------------------------------------
  const colLeftX = 955;
  const colRightX = 1665;
  const rowY = [200, 340, 480] as const;

  for (let i = 0; i < S40_DOCS.length; i++) {
    const ry = rowY[i];
    const boxA = intro * (0.3 + 0.7 * tTit);
    // Title node
    g.rect([colLeftX - 100, ry - 32, 200, 64], P.cyan, 2.2, boxA, true);
    safeText(g, S40_DOCS[i].title, colLeftX, ry, 22, 'anchor', {color: P.cyan, a: boxA, weight: 700});
    // Body node
    g.rect([colRightX - 100, ry - 32, 200, 64], P.lightCyan, 2.2, intro * (0.3 + 0.7 * tBod), true);
    safeText(g, S40_DOCS[i].body, colRightX, ry, 22, 'anchor', {color: P.lightCyan, a: intro * (0.3 + 0.7 * tBod), weight: 700});
  }

  // Mismatched cross-document negative arcs (dashed coral)
  if (tNeg > 0.02) {
    const crossPairs: readonly [number, number][] = [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [2, 0],
      [2, 1],
    ];
    for (const [aIdx, bIdx] of crossPairs) {
      const yA = rowY[aIdx];
      const yB = rowY[bIdx];
      g.bezier([colLeftX + 104, yA], [1220, yA], [1400, yB], [colRightX - 104, yB], P.coral, {
        st: 1.9,
        a: tNeg * 0.62,
        t: tNeg,
        dashed: true,
      });
    }
    safeText(g, 'Mismatched Negatives', 1310, 545, 22, 'anchor', {color: P.coral, a: tNeg, weight: 700});
  }

  // Matching diagonal positive golden arcs (bright gold on top)
  if (tPos > 0.02) {
    for (let i = 0; i < 3; i++) {
      const ry = rowY[i];
      g.line([colLeftX + 104, ry, colRightX - 104, ry], P.gold, 3.8, tPos, false, true, false, 12);
    }
    safeText(g, 'Natural Positives', 1310, 134, 24, 'anchor', {color: P.gold, a: tPos, weight: 700});
  }

  // -------------------------------------------------------------------------
  // Right Bottom: Unified Contrastive Engine Finale (Images, Text, Code -> R^m)
  // -------------------------------------------------------------------------
  const uniA = intro * (0.18 + 0.82 * tUni);
  const modX = [985, 1185, 1385] as const;
  const modNames = ['Images', 'Text', 'Code'] as const;
  const modCols = [P.cyan, P.green, P.purple] as const;
  const modY = 745;
  const hubX = 1665;
  const hubY = 715;

  // Unified manifold target orb
  drawCirclePoly(g, hubX, hubY, 108, 72, {
    fill: P.gold,
    line: P.gold,
    st: 2.6,
    a: uniA,
    fillAlpha: 0.16,
    glow: 14 * tUni,
    main: true,
  });
  g.tex('\\phi_\\theta(x) \\in \\mathbb{R}^m', hubX, hubY, 26, 'formula', {
    color: P.white,
    a: tUni,
    write: on(b, 'unified', 42),
  });
  safeText(g, 'Ready for Retrieval', hubX, hubY + 102, 22, 'anchor', {
    color: P.gold,
    a: tUni,
    weight: 700,
  });

  for (let i = 0; i < 3; i++) {
    const mx = modX[i];
    g.rect([mx - 74, modY - 26, 148, 52], modCols[i], 2.2, uniA, true);
    safeText(g, modNames[i], mx, modY, 22, 'anchor', {color: modCols[i], a: uniA, weight: 700});
    g.bezier([mx, modY - 28], [mx + 20, 622], [hubX - 165, 622], [hubX - 110, hubY - 12], modCols[i], {
      st: 2.4,
      a: uniA * 0.85,
      t: ease(tUni),
      arrow: true,
    });
  }
}

// ===========================================================================
// Act 4 Scene Dispatcher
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
