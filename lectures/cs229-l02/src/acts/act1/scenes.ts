// Stanford CS229 L02 · Act 1 (From Housing Scatter to Linear Hypothesis Space)
// True 3Blue1Brown v4 Pure-English Standard (VISUAL_CONSTITUTION_v4.md):
//   - ZERO on-screen CJK characters (100% pure English + MathJax g.tex)
//   - ZERO idle 2D camera jitter (rock-steady 60fps static-shimmer = 0)
//   - ZERO PPT headers, bottom banners, bilingualAnchor, or prose clutter
//   - Museum-grade 300gsm archival cotton-paper plate on s03 (PAPER_INK + watercolor + fountain pen)
//   - Living Cinema v3 2D/3D geometry: Portland cloud -> 3D regression plane -> residuals -> 3D cost bowl J(theta)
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
  drawProbe2D,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  CLASS_CLUSTERS,
  OLS_1D,
  OLS_2D,
  PORTLAND_3D,
  PORTLAND_HOUSES,
  PORTLAND_TOP5,
  alvinnSteerDeg,
  candidateToBowlUV,
  costBowlZ,
  miniBgdPoint,
  miniBowlZ,
  miniSgdPoint,
  predict1D,
  predict2D,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Cinema v3 Geometric Primitives (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  ang0: number,
  ang1: number,
  color: string,
  {st = 3.0, a = 1, segs = 48, dashed = false, glow = 0, main = false}: {
    st?: number;
    a?: number;
    segs?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(ang1 - ang0) < 0.004) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(ang0, ang1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

function drawDiamond(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 2.6, a = 1, fillAlpha = 0.25, glow = 8, main = false}: {
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5) return;
  g.poly(
    [
      [cx, cy - r],
      [cx + r, cy],
      [cx, cy + r],
      [cx - r, cy],
    ],
    {fill: color, line: color, st, a, fillAlpha, glow, main},
  );
}

function drawCurlyBraceV(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  side: 'left' | 'right',
  color: string,
  a = 1,
  glow = 0,
): void {
  if (a <= 0.005) return;
  const dir = side === 'left' ? -1 : 1;
  const ym = (y0 + y1) * 0.5;
  const w = 13;
  const r = 14;
  g.bezier([x, y0], [x + dir * w, y0], [x + dir * w * 0.5, y0 + r], [x + dir * w * 0.5, ym - r], color, {st: 2.2, a, glow});
  g.bezier([x + dir * w * 0.5, ym - r], [x + dir * w * 0.5, ym], [x + dir * w * 1.4, ym], [x + dir * w * 1.4, ym], color, {st: 2.2, a, glow});
  g.bezier([x + dir * w * 1.4, ym], [x + dir * w * 1.4, ym], [x + dir * w * 0.5, ym], [x + dir * w * 0.5, ym + r], color, {st: 2.2, a, glow});
  g.bezier([x + dir * w * 0.5, ym + r], [x + dir * w * 0.5, y1 - r], [x + dir * w, y1], [x, y1], color, {st: 2.2, a, glow});
}

function drawCurlyBraceH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  side: 'top' | 'bottom',
  color: string,
  a = 1,
  glow = 0,
): void {
  if (a <= 0.005) return;
  const dir = side === 'top' ? -1 : 1;
  const xm = (x0 + x1) * 0.5;
  const h = 12;
  const r = 16;
  g.bezier([x0, y], [x0, y + dir * h], [x0 + r, y + dir * h * 0.5], [xm - r, y + dir * h * 0.5], color, {st: 2.2, a, glow});
  g.bezier([xm - r, y + dir * h * 0.5], [xm, y + dir * h * 0.5], [xm, y + dir * h * 1.4], [xm, y + dir * h * 1.4], color, {st: 2.2, a, glow});
  g.bezier([xm, y + dir * h * 1.4], [xm, y + dir * h * 1.4], [xm, y + dir * h * 0.5], [xm + r, y + dir * h * 0.5], color, {st: 2.2, a, glow});
  g.bezier([xm + r, y + dir * h * 0.5], [x1 - r, y + dir * h * 0.5], [x1, y + dir * h], [x1, y], color, {st: 2.2, a, glow});
}

// ===========================================================================
// s01 · l02_01_course_milestone (2263f)
// Three mathematical pillars on black velvet:
//   Linear Regression -> 3D Bowl Gradient Descent (BGD + SGD) -> Normal Equations
// ===========================================================================
const S01_AX = createAxes2D({
  x0: 146,
  y0: 618,
  x1: 582,
  y1: 274,
  xRange: [700, 3500],
  yRange: [130, 620],
});

function courseMilestone(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tReg = on(b, 'linReg', 54);
  const tFocus = on(b, 'focus', 48);
  const tBgd = on(b, 'bgd', 56);
  const tSgd = on(b, 'sgd', 56);
  const tNorm = on(b, 'normalEq', 48);
  const tClosed = onAt(b, 1662, 48); // synced to "closed form" (1662..1680)
  const tUnify = on(b, 'unify', 54);

  // Luminous golden horizon baseline stretching cleanly across the stage
  const lineHalf = mix(0, 790, intro);
  g.line([960 - lineHalf, 686, 960 + lineHalf, 686], P.gold, 1.8, intro * mix(0.45, 0.78, tUnify), false, true, false, 10);

  // ---------------- Pillar 1 (Left): Portland Scatter + Cyan Linear Fit ----------------
  const regA = Math.max(intro * 0.45, tReg);
  drawAxes2D(g, S01_AX, {
    a: regA * 0.92,
    xTicks: [1000, 2000, 3000],
    yTicks: [200, 400, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.10,
    main: true,
  });

  PORTLAND_HOUSES.forEach(([area, , price, landmark], idx) => {
    const d = (idx / PORTLAND_HOUSES.length) * 0.55;
    const appear = ease((Math.max(intro * 0.35, tReg) - d * 0.75) / 0.45);
    if (appear <= 0.01) return;
    drawGlowDot(g, S01_AX.px(area), S01_AX.py(price), landmark ? 5.6 : 4.1, landmark ? P.lightCyan : P.blue, {
      a: appear * (landmark ? 0.96 : 0.72),
      glow: landmark ? 10 : 4,
    });
  });

  drawCurve2D(g, S01_AX, x => predict1D(x), {
    color: P.cyan,
    st: 3.6,
    a: tReg * 0.98,
    t: tReg,
    glow: 12,
    xMin: 820,
    xMax: 3420,
    main: true,
  });

  if (tReg > 0.02) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 364, 206, 36, 'formula', {
      a: clamp(tReg * 1.4),
      write: tReg,
      glow: 8,
    });
  }
  safeText(g, 'Linear Regression', 364, 752, 23, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.38, tReg),
    weight: 700,
  });

  // Flow arrow 1 -> 2
  const flow12 = Math.max(tFocus * 0.65, tBgd);
  if (flow12 > 0.01) {
    g.bezier([606, 448], [648, 420], [678, 420], [722, 448], P.gold, {
      st: 2.6,
      a: flow12 * 0.88,
      t: flow12,
      arrow: true,
      glow: 10,
    });
  }

  // ---------------- Pillar 2 (Center): Rotating 3D Quadratic Loss Bowl ----------------
  const bowlA = Math.max(intro * 0.28, tFocus * 0.65, tBgd);
  const yaw = -0.68 + (b.frame / 60) * 0.14;
  const cam = makeCam3D({
    yaw,
    pitch: 0.48,
    dist: 4.9,
    cx: 960,
    cy: 472,
    scale: 660,
    target: [0, 0, 0.36],
  });

  if (bowlA > 0.02) {
    drawGrid3D(g, cam, {
      xRange: [-1.05, 1.05],
      yRange: [-1.05, 1.05],
      z: 0,
      stepX: 0.525,
      stepY: 0.525,
      color: P.blue,
      borderColor: P.cyan,
      a: bowlA * 0.26,
      borderAlpha: bowlA * 0.55,
      st: 1.0,
    });

    drawSurface3D(g, cam, (u, v) => miniBowlZ(u, v), [-1.0, 1.0], [-1.0, 1.0], {
      nu: 18,
      nv: 18,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.55,
      a: bowlA * 0.54,
      shadeStrength: 0.55,
      yMaxScreen: 700,
      main: true,
    });

    const minP = cam.project([0, 0, 0.02]);
    if (minP.visible) {
      drawGlowDot(g, minP.x, minP.y, 6.4, P.gold, {a: bowlA, glow: 14});
    }

    // Smooth BGD cyan descent path
    if (tBgd > 0.02) {
      const steps = 42;
      const pts: Vec3[] = [];
      for (let i = 0; i <= steps; i++) {
        pts.push(miniBgdPoint((i / steps) * tBgd));
      }
      drawCurve3D(g, cam, pts, P.cyan, {st: 3.4, a: tBgd * 0.96, glow: 12});
      const tip = cam.project(pts[pts.length - 1]);
      if (tip.visible) drawGlowDot(g, tip.x, tip.y, 5.4, P.cyan, {a: tBgd, glow: 12});
    }

    // Noisy SGD purple descent path
    if (tSgd > 0.02) {
      const steps = 48;
      const pts: Vec3[] = [];
      for (let i = 0; i <= steps; i++) {
        pts.push(miniSgdPoint((i / steps) * tSgd));
      }
      drawCurve3D(g, cam, pts, P.purple, {st: 2.8, a: tSgd * 0.94, glow: 10});
      const tip = cam.project(pts[pts.length - 1]);
      if (tip.visible) drawGlowDot(g, tip.x, tip.y, 5.2, P.purple, {a: tSgd, glow: 12});
    }
  }

  if (tBgd > 0.02) {
    g.tex(`\\textcolor{${P.gold}}{\\theta} := \\textcolor{${P.gold}}{\\theta} - \\alpha \\nabla_{\\theta} \\textcolor{${P.coral}}{J(\\theta)}`, 960, 206, 36, 'formula', {
      a: clamp(tBgd * 1.4),
      write: tBgd,
      glow: 8,
    });
  }
  safeText(g, 'Gradient Descent', 960, 752, 23, 'anchor', {
    color: P.purple,
    a: Math.max(intro * 0.25, tBgd),
    weight: 700,
  });

  // Flow arrow 2 -> 3
  if (tNorm > 0.01) {
    g.bezier([1198, 448], [1242, 420], [1274, 420], [1316, 448], P.gold, {
      st: 2.6,
      a: tNorm * 0.88,
      t: tNorm,
      arrow: true,
      glow: 10,
    });
  }

  // ---------------- Pillar 3 (Right): Luminous Normal Equations ----------------
  const normA = Math.max(intro * 0.18, tNorm);
  const bx0 = 1344;
  const bx1 = 1796;
  const by0 = 336;
  const by1 = 562;
  const [brIdleA, brGoldA] = crossfade(tNorm);
  drawBracket(g, bx0, by0, by1, 'left', {color: P.axis, st: 1.8, a: intro * 0.25 * brIdleA, hook: 16, main: false});
  drawBracket(g, bx1, by0, by1, 'right', {color: P.axis, st: 1.8, a: intro * 0.25 * brIdleA, hook: 16, main: false});
  drawBracket(g, bx0, by0, by1, 'left', {color: P.gold, st: 2.6, a: 0.78 * brGoldA, hook: 20, glow: 10, main: true});
  drawBracket(g, bx1, by0, by1, 'right', {color: P.gold, st: 2.6, a: 0.78 * brGoldA, hook: 20, glow: 10, main: true});

  if (tNorm > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{X}^T \\textcolor{${P.cyan}}{X} \\textcolor{${P.gold}}{\\theta} = \\textcolor{${P.cyan}}{X}^T \\textcolor{${P.green}}{y}`, 1570, 410, 44, 'formula', {
      a: clamp(tNorm * 1.5),
      write: tNorm,
      glow: 14,
    });
  }
  if (tClosed > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\theta^*} = (\\textcolor{${P.cyan}}{X}^T \\textcolor{${P.cyan}}{X})^{-1} \\textcolor{${P.cyan}}{X}^T \\textcolor{${P.green}}{y}`, 1570, 504, 30, 'formula', {
      a: clamp(tClosed * 1.4),
      write: tClosed,
      glow: 8,
    });
  }

  safeText(g, 'Normal Equations', 1570, 752, 23, 'anchor', {
    color: P.gold,
    a: normA,
    weight: 700,
  });

  // Unifying golden pulse sweeping along baseline at finale
  if (tUnify > 0.01) {
    const pulseX = mix(170, 1750, tUnify);
    drawGlowDot(g, pulseX, 686, 6.0, P.gold, {a: Math.sin(tUnify * Math.PI) * 0.96, glow: 18});
  }
}

// ===========================================================================
// s02 · l02_02_alvinn_to_regression (2149f)
// Left: ALVINN perspective road -> continuous steering dial -> y in R
// Right: Discrete 3-class feature space -> y in {1, 2, 3}
// ===========================================================================
function alvinnToRegression(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAlv = on(b, 'alvinn', 44);
  const tInX = on(b, 'inputX', 40);
  const tOutY = on(b, 'outputY', 44);
  const tReg = on(b, 'regression', 44);
  const tCon = on(b, 'contrast', 44);
  const tCls = on(b, 'classify', 44);

  const timeSec = b.frame / 60;
  const steerDeg = alvinnSteerDeg(timeSec) * Math.max(0.25, tOutY);
  const steerNorm = steerDeg / 45;

  // Vertical dashed divider separating Continuous Regression vs Discrete Classification
  const divA = Math.max(intro * 0.25, tCon * 0.72);
  g.line([1048, 128, 1048, 796], P.axis, 1.5, divA, false, false, true);

  // ---------------- LEFT STAGE: ALVINN Continuous Regression ----------------
  const leftA = Math.max(intro * 0.72, tAlv);
  const rx0 = 112;
  const rx1 = 532;
  const ry0 = 186;
  const ry1 = 534;
  const rMidX = (rx0 + rx1) * 0.5;
  const horizonY = ry0 + 74;
  const vanishX = rMidX + steerNorm * 72;

  g.line([rx0, horizonY, rx1, horizonY], P.axis, 1.2, leftA * 0.55, false, true);
  const brLen = 22;
  const frameA = leftA * mix(0.45, 0.95, tInX);
  const [fColA, fColB] = crossfade(tInX);
  const drawCorners = (col: string, alpha: number) => {
    if (alpha <= 0.01) return;
    g.path([[rx0, ry0 + brLen], [rx0, ry0], [rx0 + brLen, ry0]], col, 2.4, alpha, true);
    g.path([[rx1 - brLen, ry0], [rx1, ry0], [rx1, ry0 + brLen]], col, 2.4, alpha, true);
    g.path([[rx0, ry1 - brLen], [rx0, ry1], [rx0 + brLen, ry1]], col, 2.4, alpha, true);
    g.path([[rx1 - brLen, ry1], [rx1, ry1], [rx1, ry1 - brLen]], col, 2.4, alpha, true);
  };
  drawCorners(P.gloss, frameA * fColA);
  drawCorners(P.cyan, frameA * fColB);

  const roadLeftBot: Point = [rx0 + 48, ry1 - 12];
  const roadRightBot: Point = [rx1 - 48, ry1 - 12];
  const roadTopL: Point = [vanishX - 18, horizonY];
  const roadTopR: Point = [vanishX + 18, horizonY];
  const ctrlBias = steerNorm * 36;

  const roadPoly: Point[] = [];
  const rSteps = 20;
  for (let i = 0; i <= rSteps; i++) {
    const u = i / rSteps;
    const one = 1 - u;
    const xL = one * one * roadLeftBot[0] + 2 * one * u * (rMidX - 110 + ctrlBias) + u * u * roadTopL[0];
    roadPoly.push([xL, mix(roadLeftBot[1], horizonY, u)]);
  }
  for (let i = rSteps; i >= 0; i--) {
    const u = i / rSteps;
    const one = 1 - u;
    const xR = one * one * roadRightBot[0] + 2 * one * u * (rMidX + 110 + ctrlBias) + u * u * roadTopR[0];
    roadPoly.push([xR, mix(roadRightBot[1], horizonY, u)]);
  }
  g.poly(roadPoly, {fill: P.blue, fill2: P.cyan, a: leftA, fillAlpha: 0.16, main: true});

  g.bezier(roadLeftBot, [rMidX - 110 + ctrlBias, mix(ry1, horizonY, 0.45)], [vanishX - 38, mix(ry1, horizonY, 0.78)], roadTopL, P.cyan, {
    st: 3.0,
    a: leftA * 0.94,
    glow: 10,
    main: true,
  });
  g.bezier(roadRightBot, [rMidX + 110 + ctrlBias, mix(ry1, horizonY, 0.45)], [vanishX + 38, mix(ry1, horizonY, 0.78)], roadTopR, P.cyan, {
    st: 3.0,
    a: leftA * 0.94,
    glow: 10,
    main: true,
  });
  g.bezier([rMidX, ry1 - 12], [rMidX + ctrlBias, mix(ry1, horizonY, 0.45)], [vanishX, mix(ry1, horizonY, 0.78)], [vanishX, horizonY], P.gold, {
    st: 2.2,
    a: leftA * 0.75,
    dashed: true,
    glow: 6,
  });

  if (tInX > 0.02) {
    const scanY = mix(horizonY + 12, ry1 - 18, (Math.sin(timeSec * 2.2) + 1) * 0.5);
    g.line([rx0 + 26, scanY, rx1 - 26, scanY], P.lightCyan, 2.0, tInX * 0.52, false, false, false, 12);
    g.tex(`\\textcolor{${P.cyan}}{x}`, rMidX, ry0 - 34, 34, 'formula', {a: tInX, write: 1, glow: 8});
  }
  safeText(g, 'ALVINN Road', rMidX, ry1 + 32, 21, 'gloss', {color: P.lightCyan, a: leftA * 0.9});

  if (tOutY > 0.01) {
    g.bezier([rx1 + 16, 362], [rx1 + 64, 330], [634, 330], [678, 362], P.gold, {
      st: 3.0,
      a: tOutY * 0.94,
      t: tOutY,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{h}`, 606, 304, 32, 'formula', {a: tOutY, write: 1, glow: 8});
  }

  // Steering Wheel & Continuous Angle Gauge
  const wx = 834;
  const wy = 374;
  const wr = 114;
  const dialA = Math.max(intro * 0.35, tOutY);

  drawArcPath(g, wx, wy, wr + 28, -Math.PI / 2 - 1.05, -Math.PI / 2 + 1.05, P.axis, {
    st: 2.2,
    a: dialA * 0.65,
    main: true,
  });
  for (let d = -45; d <= 45; d += 15) {
    const rad = -Math.PI / 2 + (d * Math.PI) / 180;
    const r0 = wr + 20;
    const r1 = wr + (d % 45 === 0 ? 36 : 30);
    g.line(
      [wx + Math.cos(rad) * r0, wy + Math.sin(rad) * r0, wx + Math.cos(rad) * r1, wy + Math.sin(rad) * r1],
      d === 0 ? P.white : P.gloss,
      d === 0 ? 2.4 : 1.5,
      dialA * 0.85,
    );
  }

  const steerRad = (steerDeg * Math.PI) / 180;
  drawRing(g, wx, wy, wr, P.green, {st: 4.0, a: dialA * 0.94, glow: 10, segs: 48, main: true});
  drawRing(g, wx, wy, 22, P.green, {st: 2.8, a: dialA * 0.94, glow: 8});
  const spokeAngles = [Math.PI / 2, Math.PI + 0.25, -0.25];
  for (const sa of spokeAngles) {
    const aRot = sa + steerRad;
    g.line(
      [wx + Math.cos(aRot) * 22, wy + Math.sin(aRot) * 22, wx + Math.cos(aRot) * wr, wy + Math.sin(aRot) * wr],
      P.green,
      3.4,
      dialA * 0.84,
    );
  }
  const ptrAng = -Math.PI / 2 + steerRad;
  g.line(
    [wx + Math.cos(ptrAng) * (wr - 8), wy + Math.sin(ptrAng) * (wr - 8), wx + Math.cos(ptrAng) * (wr + 36), wy + Math.sin(ptrAng) * (wr + 36)],
    P.green,
    4.2,
    dialA,
    false,
    true,
    false,
    14,
  );
  drawGlowDot(g, wx + Math.cos(ptrAng) * (wr + 28), wy + Math.sin(ptrAng) * (wr + 28), 6.4, P.green, {a: dialA, glow: 14});

  if (tOutY > 0.02) {
    const sign = steerDeg >= 0 ? '+' : '';
    safeText(g, `${sign}${steerDeg.toFixed(1)}°`, wx, wy - wr - 56, 26, 'number', {color: P.green, a: tOutY, weight: 700});
  }

  // Continuous Real Number Line y in R
  const nlA = Math.max(tOutY * 0.45, tReg);
  if (nlA > 0.01) {
    const nx0 = 158;
    const nx1 = 948;
    const ny = 672;
    g.line([nx0, ny, nx1, ny], P.green, 3.0, nlA * 0.92, true, true, false, 10);
    const realPos = mix(nx0 + 60, nx1 - 60, (steerNorm + 1) * 0.5);
    drawGlowDot(g, realPos, ny, 8.8, P.green, {a: nlA, glow: 16, main: true});
    g.tex(`\\textcolor{${P.green}}{y \\in \\mathbb{R}}`, 553, 622, 36, 'formula', {
      a: clamp(tReg * 1.4),
      write: tReg,
      glow: 10,
    });
  }
  safeText(g, 'Regression', 553, 764, 26, 'anchor', {
    color: P.green,
    a: Math.max(leftA * 0.4, tReg),
    weight: 700,
  });

  // ---------------- RIGHT STAGE: Discrete Classification ----------------
  const rightA = Math.max(intro * 0.22, tCon);
  const cx0 = 1138;
  const cx1 = 1812;
  const cy0 = 184;
  const cy1 = 554;

  g.line([cx0, cy1, cx1 + 14, cy1], P.axis, 2.0, rightA * 0.88, true, true);
  g.line([cx0, cy1, cx0, cy0 - 14], P.axis, 2.0, rightA * 0.88, true, true);

  if (tCon > 0.08) {
    const ba = ease((tCon - 0.08) / 0.65) * 0.64;
    const midPt: Point = [mix(cx0, cx1, 0.50), mix(cy1, cy0, 0.45)];
    g.bezier([mix(cx0, cx1, 0.06), mix(cy1, cy0, 0.64)], [mix(cx0, cx1, 0.28), mix(cy1, cy0, 0.56)], [mix(cx0, cx1, 0.40), mix(cy1, cy0, 0.50)], midPt, P.gloss, {
      st: 2.0,
      a: ba,
      dashed: true,
    });
    g.bezier([mix(cx0, cx1, 0.94), mix(cy1, cy0, 0.62)], [mix(cx0, cx1, 0.72), mix(cy1, cy0, 0.54)], [mix(cx0, cx1, 0.60), mix(cy1, cy0, 0.50)], midPt, P.gloss, {
      st: 2.0,
      a: ba,
      dashed: true,
    });
    g.line([midPt[0], midPt[1], midPt[0], cy1 - 8], P.gloss, 2.0, ba, false, false, true);
  }

  CLASS_CLUSTERS.forEach(([ux, uy, cls], idx) => {
    const d = (idx / CLASS_CLUSTERS.length) * 0.45;
    const pa = ease((rightA - d * 0.6) / 0.55);
    if (pa <= 0.01) return;
    const sx = mix(cx0 + 24, cx1 - 24, ux);
    const sy = mix(cy1 - 22, cy0 + 22, uy);
    if (cls === 0) drawRing(g, sx, sy, 8.8, P.cyan, {st: 2.8, a: pa, glow: 8, main: rightA > 0.3});
    else if (cls === 1) drawCross(g, sx, sy, 9.8, P.gold, {st: 3.0, a: pa, glow: 8, main: rightA > 0.3});
    else drawDiamond(g, sx, sy, 9.8, P.purple, {st: 2.4, a: pa, fillAlpha: 0.24, glow: 8, main: rightA > 0.3});
  });

  const discA = Math.max(tCon * 0.65, tCls);
  if (discA > 0.02) {
    const bx = [1310, 1475, 1640];
    const bCols = [P.cyan, P.gold, P.purple];
    bx.forEach((px, i) => {
      drawGlowDot(g, px, 672, 9.5, bCols[i], {a: discA, glow: 12});
      safeText(g, String(i + 1), px, 704, 21, 'number', {color: bCols[i], a: discA * 0.94});
    });
    g.tex(`\\textcolor{${P.gold}}{y \\in \\{1,\\; 2,\\; 3\\}}`, 1475, 622, 36, 'formula', {
      a: clamp(tCon * 1.4),
      write: tCon,
      glow: 8,
    });
  }
  safeText(g, 'Classification', 1475, 764, 26, 'anchor', {
    color: P.gold,
    a: discA,
    weight: 700,
  });
}

// ===========================================================================
// s03 · l02_03_portland_dataset (2802f) — 300gsm ARCHIVAL COTTON-PAPER PLATE #1
// Pure-English museum plate (PAPER_INK + watercolor + fountain-pen inkLine + booktabsRule)
// Left: Scholarly Portland Housing Data Table (5 exact CS229 rows, synced to Orus word frames)
// Right: Fountain-pen 2D Scatter Plot + Watercolor Highlight + Candidate Fit Line
// Attribution: Ma & Ng, CS229 Notes §1
// ===========================================================================
const PAPER_AX = createAxes2D({
  x0: 1004,
  y0: 716,
  x1: 1664,
  y1: 256,
  xRange: [600, 3500],
  yRange: [120, 620],
});

function portlandDatasetPaper(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPort = on(b, 'portland', 44);
  const tAxes = on(b, 'axes', 48);
  const tR1 = onAt(b, 1344, 34); // "2,104 ... 400" (1350..1566)
  const tR2 = onAt(b, 1692, 34); // "1,600 ... 330" (1698..1842)
  const tR3 = onAt(b, 1842, 34); // "2,400 ... 369" (1842..1992)
  const tR4 = onAt(b, 1992, 34); // "1,416 ... 232" (1992..2130)
  const tR5 = onAt(b, 2154, 34); // "3,000 ... 540" (2154..2316)
  const tCloud = onAt(b, 2388, 54); // "Plotting size against price..."
  const tFit = on(b, 'fitLine', 56); // "plane ... fit a straight line" (2520)

  // 300gsm Archival Cotton Paper sheet (width 84.2% <= 92%, height 84.0% <= 86%, bottom y=834 << 890)
  const px = 152;
  const py = 86;
  const pw = 1616;
  const ph = 748;
  g.paper([px, py, pw, ph], intro, 22903);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const faint = PAPER_INK.faintRule;
  const prussian = PAPER_INK.prussian;
  const emerald = PAPER_INK.emerald;
  const vermilion = PAPER_INK.vermilion;

  // Archival editorial header framed by booktabs rules (ZERO CJK, ZERO P.white)
  g.booktabsRule(px + 58, px + pw - 58, py + 44, faint, {a: intro * 0.72, double: false, seed: 301});
  g.text('Portland, Oregon Housing Prices', 960, py + 80, 28, 'anchor', {
    color: ink,
    a: Math.max(intro * 0.78, tPort),
    weight: 700,
  });
  g.booktabsRule(px + 58, px + pw - 58, py + 114, faint, {a: intro * 0.65, double: true, seed: 302});

  // ---------------- LEFT ZONE: Booktabs Archival Data Table ----------------
  const tx0 = px + 68;
  const tx1 = 838;
  const tyHead = 258;
  const rowH = 74;
  const colIdxX = tx0 + 36;
  const colAreaX = tx0 + 250;
  const colPriceX = tx0 + 492;
  const tableA = Math.max(intro * 0.72, tPort);

  g.booktabsRule(tx0, tx1, tyHead - 28, ink, {a: tableA * 0.88, double: true, seed: 310});
  g.booktabsRule(tx0, tx1, tyHead + 28, sepia, {a: tableA * 0.78, double: false, seed: 311});

  g.text('#', colIdxX, tyHead, 22, 'anchor', {color: sepia, a: tableA, weight: 700});
  g.text('Living Area (ft²)', colAreaX, tyHead, 22, 'anchor', {color: prussian, a: tableA, weight: 700});
  g.text('Price ($1000s)', colPriceX, tyHead, 22, 'anchor', {color: emerald, a: tableA, weight: 700});

  const rowTriggers = [tR1, tR2, tR3, tR4, tR5];
  const rowEndFrames = [1590, 1838, 1988, 2140, 2360];

  PORTLAND_TOP5.forEach(([area, , price], i) => {
    const ry = tyHead + 68 + i * rowH;
    const trig = rowTriggers[i];
    const rowA = Math.max(tableA * 0.48, trig);
    const activePulse = trig * (1 - onAt(b, rowEndFrames[i], 30));

    // Luminous archival watercolor wash highlight while this row is spoken
    if (activePulse > 0.02) {
      g.watercolor([tx0 + 2, ry - 26, tx1 - tx0 - 4, 52], PAPER_INK.goldWash, {
        a: activePulse * 0.34,
        t: clamp(trig * 1.25),
        style: 'wash',
        seed: 330 + i * 11,
        pooling: 0.9,
      });
      g.inkLine([tx0 + 2, ry - 25, tx0 + 2, ry + 25], vermilion, {
        st: 4.0,
        a: activePulse * 0.94,
        seed: 340 + i,
        wobble: 0.45,
        wetTip: false,
      });
    }

    const [aBase, aHi] = crossfade(activePulse);
    g.text(String(i + 1), colIdxX, ry, 23, 'number', {color: sepia, a: rowA});
    g.text(String(area), colAreaX, ry, 27, 'number', {color: ink, a: rowA * aBase});
    g.text(String(area), colAreaX, ry, 27, 'number', {color: vermilion, a: rowA * aHi, weight: 700});
    g.text(String(price), colPriceX, ry, 27, 'number', {color: ink, a: rowA * aBase});
    g.text(String(price), colPriceX, ry, 27, 'number', {color: vermilion, a: rowA * aHi, weight: 700});

    if (i < PORTLAND_TOP5.length - 1) {
      g.inkLine([tx0 + 8, ry + 36, tx1 - 8, ry + 36], faint, {
        st: 0.85,
        a: tableA * 0.32,
        seed: 350 + i,
        wobble: 0.25,
        wetTip: false,
      });
    }
  });

  const ryDots = tyHead + 68 + 5 * rowH - 8;
  g.text('⋮', colIdxX, ryDots, 24, 'anchor', {color: sepia, a: tableA * 0.72});
  g.text('⋮', colAreaX, ryDots, 24, 'anchor', {color: sepia, a: tableA * 0.72});
  g.text('⋮', colPriceX, ryDots, 24, 'anchor', {color: sepia, a: tableA * 0.72});
  g.booktabsRule(tx0, tx1, ryDots + 28, ink, {a: tableA * 0.88, double: true, seed: 312});
  g.text('49 Portland Craigslist Listings', (tx0 + tx1) * 0.5, ryDots + 60, 20, 'gloss', {
    color: sepia,
    a: tableA * 0.9,
  });

  // ---------------- RIGHT ZONE: Fountain-Pen 2D Scatter Plot ----------------
  const plotA = Math.max(intro * 0.38, tAxes);

  if (plotA > 0.01) {
    const xTicks = [1000, 1500, 2000, 2500, 3000, 3500];
    const yTicks = [200, 300, 400, 500, 600];
    for (const xt of xTicks) {
      const sx = PAPER_AX.px(xt);
      g.line([sx, PAPER_AX.y0, sx, PAPER_AX.y1], faint, 0.85, plotA * 0.24);
      g.inkLine([sx, PAPER_AX.y0 - 4, sx, PAPER_AX.y0 + 6], ink, {st: 1.7, a: plotA * 0.82, seed: 400 + xt, wobble: 0.25, wetTip: false});
      g.text(String(xt), sx, PAPER_AX.y0 + 25, 20, 'number', {color: sepia, a: plotA * 0.92});
    }
    for (const yt of yTicks) {
      const sy = PAPER_AX.py(yt);
      g.line([PAPER_AX.x0, sy, PAPER_AX.x1, sy], faint, 0.85, plotA * 0.24);
      g.inkLine([PAPER_AX.x0 - 6, sy, PAPER_AX.x0 + 4, sy], ink, {st: 1.7, a: plotA * 0.82, seed: 500 + yt, wobble: 0.25, wetTip: false});
      g.text(String(yt), PAPER_AX.x0 - 14, sy, 20, 'number', {color: sepia, a: plotA * 0.92, align: 'right'});
    }
    g.inkLine([PAPER_AX.x0, PAPER_AX.y0, PAPER_AX.x1 + 16, PAPER_AX.y0], ink, {
      st: 2.3,
      a: plotA * 0.92,
      arrow: true,
      seed: 410,
      wobble: 0.45,
      wetTip: false,
    });
    g.inkLine([PAPER_AX.x0, PAPER_AX.y0, PAPER_AX.x0, PAPER_AX.y1 - 16], ink, {
      st: 2.3,
      a: plotA * 0.92,
      arrow: true,
      seed: 411,
      wobble: 0.45,
      wetTip: false,
    });

    g.text('Living Area (ft²)', (PAPER_AX.x0 + PAPER_AX.x1) * 0.5, PAPER_AX.y0 + 58, 21, 'anchor', {
      color: ink,
      a: plotA * 0.92,
    });
    g.text('Price ($1000s)', PAPER_AX.x0 + 18, PAPER_AX.y1 - 24, 20, 'anchor', {
      color: ink,
      a: plotA * 0.92,
      align: 'left',
    });
  }

  // Remaining 42 Portland houses bloom in Prussian ink crosses when cloud is narrated
  const cloudT = Math.max(tCloud, tFit);
  if (cloudT > 0.01) {
    PORTLAND_HOUSES.slice(5).forEach(([area, , price], idx) => {
      const d = (idx / 42) * 0.55;
      const pa = ease((cloudT - d * 0.7) / 0.45);
      if (pa <= 0.01) return;
      drawCross(g, PAPER_AX.px(area), PAPER_AX.py(price), 5.6, prussian, {st: 2.1, a: pa * 0.76, glow: 0});
    });
  }

  // 5 Exact Landmark Points pop in lockstep with table rows
  PORTLAND_TOP5.forEach(([area, , price], i) => {
    const trig = rowTriggers[i];
    if (trig <= 0.01) return;
    const sx = PAPER_AX.px(area);
    const sy = PAPER_AX.py(price);
    const activePulse = trig * (1 - onAt(b, rowEndFrames[i], 30));
    const r = mix(4.2, 7.4, trig);
    const [aPruss, aVerm] = crossfade(activePulse);
    g.dot(sx, sy, r, prussian, trig * aPruss, false, 0);
    g.dot(sx, sy, r + 1.2, vermilion, trig * aVerm, false, 0);
    if (activePulse > 0.04) {
      drawRing(g, sx, sy, 14, vermilion, {st: 2.3, a: activePulse * 0.88, glow: 0});
      g.inkLine([sx, PAPER_AX.y0, sx, sy], vermilion, {st: 1.35, a: activePulse * 0.58, dashed: true, seed: 440 + i, wobble: 0.3, wetTip: false});
      g.inkLine([PAPER_AX.x0, sy, sx, sy], vermilion, {st: 1.35, a: activePulse * 0.58, dashed: true, seed: 450 + i, wobble: 0.3, wetTip: false});
      const labelDx = area > 2700 ? -16 : 16;
      const labelAlign = area > 2700 ? 'right' : 'left';
      const labelDy = price > 500 ? 22 : -22;
      g.text(`(${area}, ${price})`, sx + labelDx, sy + labelDy, 20, 'number', {
        color: vermilion,
        a: activePulse * 0.96,
        align: labelAlign,
        weight: 700,
      });
    }
  });

  // Hand-inked fountain-pen straight line sweeping cleanly through the cloud
  if (tFit > 0.01) {
    const xA = 760;
    const xB = 3420;
    g.inkLine(
      [PAPER_AX.px(xA), PAPER_AX.py(predict1D(xA)), PAPER_AX.px(xB), PAPER_AX.py(predict1D(xB))],
      prussian,
      {st: 3.4, a: tFit * 0.94, t: tFit, seed: 499, wobble: 0.55, wetTip: true},
    );
    g.tex(`\\textcolor{${prussian}}{h(x)}`, PAPER_AX.px(3240), PAPER_AX.py(predict1D(3240)) + 44, 29, 'formula', {
      a: tFit,
      write: 1,
      ink: 'fountain',
    });
  }

  g.text('Ma & Ng, CS229 Notes §1', px + pw - 58, py + ph - 26, 19, 'source', {
    color: sepia,
    a: intro * 0.92,
    align: 'right',
  });
}

// ===========================================================================
// s04 · l02_04_supervised_workflow (2423f)
// Authentic CS229 p. 8 supervised learning flow:
//   Miniature Portland Scatter -> Learning Algorithm -> Hypothesis h -> Predicted Price y_hat
// ===========================================================================
const MINI_TRAIN_AX = createAxes2D({
  x0: 146,
  y0: 446,
  x1: 458,
  y1: 214,
  xRange: [700, 3500],
  yRange: [130, 620],
});

function supervisedWorkflow(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFlow = on(b, 'workflow', 40);
  const tTrain = on(b, 'trainSet', 46);
  const tAlgo = on(b, 'algo', 46);
  const tHyp = on(b, 'hypH', 48);
  const tNewX = on(b, 'newX', 46);
  const tPred = on(b, 'predY', 48);
  const tGlow = on(b, 'pipelineGlow', 50);

  const timeSec = b.frame / 60;

  // Stage 1 (Upper-Left): Authentic Miniature Portland Training Set
  const trainA = Math.max(intro * 0.72, tTrain);
  drawAxes2D(g, MINI_TRAIN_AX, {
    a: trainA * 0.92,
    xTicks: [1000, 2000, 3000],
    yTicks: [200, 400, 600],
    xFmt: v => String(v),
    yFmt: v => `${v}`,
    gridAlpha: 0.10,
    main: true,
  });
  PORTLAND_HOUSES.forEach(([area, , price, landmark], idx) => {
    const d = (idx / PORTLAND_HOUSES.length) * 0.48;
    const pa = ease((trainA - d * 0.65) / 0.45);
    if (pa <= 0.01) return;
    drawGlowDot(g, MINI_TRAIN_AX.px(area), MINI_TRAIN_AX.py(price), landmark ? 4.8 : 3.4, landmark ? P.cyan : P.blue, {
      a: pa * (landmark ? 0.96 : 0.74),
      glow: landmark ? 8 : 3,
    });
  });
  safeText(g, 'Training Set', 302, 168, 24, 'anchor', {
    color: P.cyan,
    a: trainA,
    weight: 700,
  });
  g.tex(`\\{(\\textcolor{${P.cyan}}{x^{(i)}},\\; \\textcolor{${P.green}}{y^{(i)}})\\}_{i=1}^{m}`, 302, 518, 27, 'formula', {
    a: trainA * 0.94,
    write: 1,
  });

  // Flow 1: Training Set -> Learning Algorithm
  if (tAlgo > 0.01) {
    const p0: Point = [496, 330];
    const p1: Point = [748, 330];
    g.bezier(p0, [590, 330], [650, 330], p1, P.cyan, {st: 3.4, a: tAlgo * 0.94, t: tAlgo, arrow: true, glow: 12, main: true});
    if (tAlgo > 0.6) {
      for (let k = 0; k < 3; k++) {
        const u = (timeSec * 0.42 + k / 3) % 1;
        drawGlowDot(g, mix(p0[0] + 10, p1[0] - 20, u), 330, 4.4, P.lightCyan, {
          a: Math.sin(u * Math.PI) * tAlgo * 0.85,
          glow: 10,
        });
      }
    }
  }

  // Stage 2 (Center-Top): Learning Algorithm Operator
  const algoA = Math.max(intro * 0.25, tAlgo);
  if (algoA > 0.01) {
    const ax = 772;
    const ay = 248;
    const aw = 376;
    const ah = 164;
    g.rect([ax, ay, aw, ah], P.cyan, 2.4, algoA * 0.92, true, false, 10);
    g.gradRect([ax + 2, ay + 2, aw - 4, 8], P.cyan, P.purple, {dir: 'x', line: P.cyan, st: 0, a: algoA * 0.92, glow: 8, main: false});

    const wavePts: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const wx = mix(ax + 28, ax + aw - 28, u);
      const wy = ay + 116 + Math.sin(u * 12 - timeSec * 3.0) * 15 * Math.sin(u * Math.PI);
      wavePts.push([wx, wy]);
    }
    g.path(wavePts, P.purple, 2.4, algoA * 0.68, false, false, 8);

    safeText(g, 'Learning Algorithm', ax + aw * 0.5, ay + 62, 26, 'anchor', {
      color: P.white,
      a: algoA,
      weight: 700,
    });
  }

  // Vertical Zoom Ribbon from Learning Algorithm down to Hypothesis h
  const ribbonA = Math.max(tAlgo * 0.35, tHyp);
  if (ribbonA > 0.01) {
    g.zoomRibbon([876, 1044, 414], [916, 1004, 548], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 2.2,
      a: ribbonA * 0.9,
      fillAlpha: 0.24,
      t: Math.max(0.05, tHyp),
      glow: 10,
      main: true,
    });
  }

  // Stage 3 (Center-Bottom): Luminous Golden Hypothesis Operator h
  const hypA = Math.max(intro * 0.2, tHyp);
  const hx = 960;
  const hy = 656;
  const hr = 88;
  if (hypA > 0.01) {
    const pulse = 1 + 0.03 * Math.sin(timeSec * 3.2) * Math.max(tPred, tGlow);
    drawRing(g, hx, hy, hr * pulse, P.gold, {st: 3.6, a: hypA * 0.96, glow: 16, segs: 56, main: true});
    drawRing(g, hx, hy, (hr - 14) * pulse, P.gold, {st: 1.4, a: hypA * 0.45, glow: 6, segs: 48});
    g.tex(`\\textcolor{${P.gold}}{h}`, hx, hy - 4, 66, 'formula', {a: clamp(tHyp * 1.5), write: tHyp, glow: 14});
    safeText(g, 'Hypothesis', hx, hy + 124, 24, 'anchor', {
      color: P.gold,
      a: hypA,
      weight: 700,
    });
  }

  // Stage 4 (Bottom-Left): New House Area Input x -> h
  if (tNewX > 0.01) {
    const ix = 302;
    const iy = 656;
    g.gradRect([ix - 130, iy - 34, 260, 68], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 2.0,
      a: tNewX * 0.34,
      glow: 8,
      main: true,
    });
    g.rect([ix - 130, iy - 34, 260, 68], P.cyan, 2.2, tNewX * 0.92, true, false, 8);
    g.tex(`\\textcolor{${P.cyan}}{x} = 1850\\;\\mathrm{ft}^2`, ix, iy, 28, 'formula', {a: tNewX, write: 1, glow: 6});
    safeText(g, 'New House', ix, iy + 64, 22, 'gloss', {color: P.lightCyan, a: tNewX * 0.92});

    g.bezier([ix + 148, iy], [620, iy], [740, iy], [hx - hr - 22, iy], P.cyan, {
      st: 3.4,
      a: tNewX * 0.95,
      t: tNewX,
      arrow: true,
      glow: 12,
      main: true,
    });
    if (tNewX > 0.65) {
      const u = (timeSec * 0.55) % 1;
      drawGlowDot(g, mix(ix + 158, hx - hr - 34, u), iy, 5.2, P.cyan, {
        a: Math.sin(u * Math.PI) * tNewX,
        glow: 12,
      });
    }
  }

  // Stage 5 (Bottom-Right): Predicted Price Output h -> y_hat
  if (tPred > 0.01) {
    const ox = 1600;
    const oy = 656;
    g.bezier([hx + hr + 22, oy], [1180, oy], [1310, oy], [ox - 152, oy], P.green, {
      st: 3.4,
      a: tPred * 0.96,
      t: tPred,
      arrow: true,
      glow: 12,
      main: true,
    });
    if (tPred > 0.65) {
      const u = (timeSec * 0.55 + 0.5) % 1;
      drawGlowDot(g, mix(hx + hr + 34, ox - 162, u), oy, 5.4, P.green, {
        a: Math.sin(u * Math.PI) * tPred,
        glow: 14,
      });
    }

    g.gradRect([ox - 134, oy - 34, 268, 68], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 2.0,
      a: tPred * 0.30,
      glow: 10,
      main: true,
    });
    g.rect([ox - 134, oy - 34, 268, 68], P.green, 2.4, tPred * 0.95, true, false, 10);
    g.tex(`\\textcolor{${P.green}}{\\hat{y}} = \\$320\\mathrm{k}`, ox, oy, 30, 'formula', {a: tPred, write: 1, glow: 10});
    safeText(g, 'Predicted Price', ox, oy + 64, 22, 'gloss', {color: P.green, a: tPred * 0.94});
  }

  // Upper-right clean mathematical mapping identity
  if (tFlow > 0.01 && tGlow > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{x} \\;\\longmapsto\\; \\textcolor{${P.gold}}{h}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.green}}{\\hat{y}}`, 1536, 330, 38, 'formula', {
      a: clamp(tGlow * 1.4),
      write: tGlow,
      glow: 10,
    });
  }
}

// ===========================================================================
// s05 · l02_05_affine_linear_line (2540f)
// Left: Portland scatter with origin (0,0) -> intercept theta_0 & slope triangle theta_1
// Right: Unified g.tex + live contrast of Affine (theta_0 != 0) vs Strictly Linear (theta_0 = 0)
// ===========================================================================
const S05_AX = createAxes2D({
  x0: 138,
  y0: 744,
  x1: 942,
  y1: 162,
  xRange: [0, 3500],
  yRange: [0, 620],
});

function affineLinearLine(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAxes = on(b, 'axes', 46);
  const tFeatX = on(b, 'featX', 40);
  const tEq = on(b, 'eqLine', 48);
  const tAff = on(b, 'affine', 48);
  const tHomo = on(b, 'homo', 48);
  const tConv = on(b, 'convention', 48);

  // Smooth theta_0 choreography synced to English narration:
  // Dip smoothly to 0 on "strictly linear" (2060..2160), lift back on "linear function" (2304)
  const dipDown = onAt(b, 2060, 56);
  const liftBack = on(b, 'convention', 56);
  const homoAmt = clamp(dipDown * (1 - liftBack));
  const curTheta0 = mix(OLS_1D.theta0, 0, homoAmt);
  const curTheta1 = mix(OLS_1D.theta1, 0.162, homoAmt);

  // ---------------- LEFT STAGE: Coordinate Plane with Origin (0,0) ----------------
  const axA = Math.max(intro * 0.72, tAxes);
  drawAxes2D(g, S05_AX, {
    a: axA,
    xTicks: [0, 1000, 2000, 3000],
    yTicks: [100, 200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.12,
    xGlowColor: P.cyan,
    xGlow: tFeatX * (1 - 0.55 * tEq),
    main: true,
  });

  g.tex(`\\textcolor{${P.cyan}}{x}`, S05_AX.x1 + 36, S05_AX.y0, 30, 'formula', {a: axA, align: 'left'});
  safeText(g, 'Living Area (ft²)', (S05_AX.x0 + S05_AX.x1) * 0.5, S05_AX.y0 + 58, 21, 'gloss', {color: P.gloss, a: axA * 0.9});
  g.tex(`\\textcolor{${P.green}}{y}`, S05_AX.x0, S05_AX.y1 - 38, 30, 'formula', {a: axA});

  PORTLAND_HOUSES.forEach(([area, , price, landmark], idx) => {
    const d = (idx / PORTLAND_HOUSES.length) * 0.45;
    const pa = ease((axA - d * 0.6) / 0.45);
    if (pa <= 0.01) return;
    drawGlowDot(g, S05_AX.px(area), S05_AX.py(price), landmark ? 5.6 : 4.2, landmark ? P.lightCyan : P.blue, {
      a: pa * mix(0.88, 0.55, homoAmt * 0.5),
      glow: landmark ? 8 : 3,
    });
  });

  if (homoAmt > 0.02) {
    drawCurve2D(g, S05_AX, x => predict1D(x), {
      color: P.cyan,
      st: 2.0,
      a: homoAmt * 0.35,
      dashed: true,
      xMin: 0,
      xMax: 3450,
      main: false,
    });
  }

  if (tEq > 0.01) {
    const [aCyan, aPurp] = crossfade(homoAmt);
    drawCurve2D(g, S05_AX, x => curTheta0 + curTheta1 * x, {
      color: P.cyan,
      st: 3.8,
      a: tEq * aCyan,
      t: tEq,
      glow: 14,
      xMin: 0,
      xMax: 3450,
      main: true,
    });
    drawCurve2D(g, S05_AX, x => curTheta0 + curTheta1 * x, {
      color: P.purple,
      st: 3.8,
      a: tEq * aPurp,
      t: tEq,
      glow: 14,
      xMin: 0,
      xMax: 3450,
      main: true,
    });

    // Intercept marker on y-axis (x = 0)
    const yIntPx = S05_AX.py(curTheta0);
    const yZeroPx = S05_AX.py(0);
    if (curTheta0 > 4) {
      g.line([S05_AX.x0 + 6, yZeroPx, S05_AX.x0 + 6, yIntPx], P.gold, 4.0, tEq * 0.92, false, false, false, 10);
    }
    drawGlowDot(g, S05_AX.x0, yIntPx, 7.5, P.gold, {a: tEq, glow: 14});
    const intTagX = mix(S05_AX.x0 + 22, S05_AX.x0 + 124, homoAmt);
    const intTagY = mix(yIntPx - 28, S05_AX.y0 - 24, homoAmt);
    g.tex(`\\textcolor{${P.gold}}{\\theta_0 = ${curTheta0.toFixed(1)}}`, intTagX, intTagY, 24, 'formula', {
      a: tEq,
      align: 'left',
      glow: 8,
    });

    // Crisp Slope Triangle (x: 1500 -> 2500)
    const slopeA = ease((tEq - 0.35) / 0.65) * (1 - 0.45 * homoAmt);
    if (slopeA > 0.02) {
      const xA = 1500;
      const xB = 2500;
      const sxA = S05_AX.px(xA);
      const syA = S05_AX.py(curTheta0 + curTheta1 * xA);
      const sxB = S05_AX.px(xB);
      const syB = S05_AX.py(curTheta0 + curTheta1 * xB);
      g.line([sxA, syA, sxB, syA], P.gold, 2.2, slopeA * 0.85, false, false, true);
      g.line([sxB, syA, sxB, syB], P.gold, 2.6, slopeA * 0.92, false, false, false, 8);
      g.tex(`\\textcolor{${P.gloss}}{\\Delta x}`, (sxA + sxB) * 0.5, syA + 24, 22, 'formula', {a: slopeA});
      g.tex(`\\textcolor{${P.gold}}{\\theta_1 \\Delta x}`, sxB + 16, (syA + syB) * 0.5, 23, 'formula', {a: slopeA, align: 'left'});
    }
  }

  // ---------------- RIGHT STAGE: Unified Equation & Affine vs Strictly Linear ----------------
  const rx = 1438;
  if (tEq > 0.01) {
    g.tex(`h(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1} \\textcolor{${P.cyan}}{x}`, rx, 222, 48, 'formula', {
      a: clamp(tEq * 1.5),
      write: tEq,
      glow: 12,
    });

    const subA = ease((tEq - 0.5) / 0.5);
    if (subA > 0.02) {
      g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, rx - 210, 302, 26, 'formula', {a: subA * 0.94, align: 'right'});
      safeText(g, 'Intercept', rx - 192, 302, 22, 'gloss', {color: P.gloss, a: subA * 0.92, align: 'left'});
      g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, rx + 110, 302, 26, 'formula', {a: subA * 0.94, align: 'right'});
      safeText(g, 'Slope', rx + 128, 302, 22, 'gloss', {color: P.gloss, a: subA * 0.92, align: 'left'});
    }
  }

  const divRightA = Math.max(tEq * 0.42, tAff * 0.62);
  if (divRightA > 0.01) {
    g.line([1120, 368, 1756, 368], P.gold, 1.5, divRightA, false, true, true);
  }

  if (tAff > 0.01) {
    const affDim = mix(1, 0.34, homoAmt);
    const ay = 468;
    g.line([1136, ay - 36, 1136, ay + 36], P.cyan, 4.5, tAff * affDim, false, true, false, 10);
    g.tex(`h(x) = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1} x \\quad (\\textcolor{${P.gold}}{\\theta_0 \\neq 0})`, 1168, ay - 12, 31, 'formula', {
      a: tAff * affDim,
      align: 'left',
      glow: 6,
    });
    safeText(g, 'Affine Function', 1168, ay + 30, 22, 'anchor', {
      color: P.cyan,
      a: tAff * affDim,
      align: 'left',
      weight: 700,
    });
  }

  if (tHomo > 0.01) {
    const homoGlow = mix(0.42, 1, homoAmt);
    const hy = 616;
    g.line([1136, hy - 36, 1136, hy + 36], P.purple, 4.5, tHomo * homoGlow, false, true, false, 10);
    g.tex(`h(x) = \\textcolor{${P.gold}}{\\theta_1} x \\quad (\\textcolor{${P.purple}}{\\theta_0 = 0})`, 1168, hy - 12, 31, 'formula', {
      a: tHomo * homoGlow,
      align: 'left',
      glow: 6,
    });
    safeText(g, 'Strictly Linear', 1168, hy + 30, 22, 'anchor', {
      color: P.purple,
      a: tHomo * homoGlow,
      align: 'left',
      weight: 700,
    });
  }

  if (tConv > 0.01) {
    safeText(g, 'Linear Hypothesis', rx, 756, 25, 'anchor', {
      color: P.gold,
      a: tConv,
      weight: 700,
    });
  }
}

// ===========================================================================
// s06 · l02_06_multi_feature_plane (2715f) — 3D SHOWCASE (cinema3d.ts)
// Smooth 2D -> 3D elevation: (x_1: Area, x_2: Bedrooms, y: Price) + Painter-Sorted Regression Plane
// ===========================================================================
function toNorm3D(area: number, beds: number, price: number): Vec3 {
  const u = ((area - 2100) / 1500) * 1.32;
  const v = ((beds - 3.0) / 2.0) * 0.95;
  const z = ((price - 100) / 520) * 1.24;
  return [u, v, z];
}

function planeZ3D(u: number, v: number): number {
  const area = 2100 + (u / 1.32) * 1500;
  const beds = 3.0 + (v / 0.95) * 2.0;
  const price = predict2D(area, beds);
  return ((price - 100) / 520) * 1.24;
}

function multiFeaturePlane(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLift = on(b, 'lift3d', 90);
  const tLabels = on(b, 'axesLabels', 44);
  const tEq = on(b, 'eqPlane', 48);
  const tPlane = on(b, 'plane', 72);
  const tGeom = on(b, 'geom', 54);

  // Smooth 3D elevation + gentle perspective orbit once lifted
  const orbitSec = Math.max(0, (b.frame - 540) / 60);
  const orbitYaw = 0.14 * Math.sin(orbitSec * 0.22);
  const yaw = mix(-0.04, -0.58, tLift) + orbitYaw * tLift;
  const pitch = mix(0.06, 0.29, tLift);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: mix(5.5, 5.4, tLift),
    cx: 960,
    cy: 472,
    scale: 1520,
    target: [0.0, 0.0, 0.48],
    lightDir: [0.46, -0.52, 0.72],
  });

  if (tEq > 0.01) {
    g.tex(`h(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1}\\textcolor{${P.cyan}}{x_1} + \\textcolor{${P.gold}}{\\theta_2}\\textcolor{${P.lightCyan}}{x_2}`, 960, 96, 46, 'formula', {
      a: clamp(tEq * 1.5),
      write: tEq,
      glow: 12,
    });
  }

  // 1) 3D Floor Grid (z = 0)
  if (tLift > 0.02) {
    drawGrid3D(g, cam, {
      xRange: [-1.32, 1.32],
      yRange: [-0.95, 0.95],
      z: 0,
      stepX: 0.528,
      stepY: 0.475,
      color: P.blue,
      borderColor: P.cyan,
      a: tLift * 0.30,
      borderAlpha: tLift * 0.72,
      st: 1.3,
      main: true,
    });
  }

  // 2) Crisp 3D Axes
  drawAxes3D(g, cam, {
    xRange: [-1.32, 1.38],
    yRange: [-0.95, 1.02],
    zRange: [0, 1.32],
    origin: [-1.32, -0.95, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.94,
    st: 2.4,
    main: true,
  });

  // 3D Axis labels (pure math + 1-word English labels)
  const xTip = cam.project([1.62, -1.04, -0.02]);
  const yTip = cam.project([-1.48, 1.28, -0.02]);
  const zTip = cam.project([-1.32, -0.95, 1.48]);
  const axLabA = Math.max(intro * 0.55, tLabels);
  if (xTip.visible) {
    g.tex(`\\textcolor{${P.cyan}}{x_1}`, Math.min(1820, xTip.x), Math.min(804, xTip.y), 30, 'formula', {a: axLabA, glow: 8});
    safeText(g, 'Area (ft²)', Math.min(1816, xTip.x), Math.min(840, xTip.y + 32), 20, 'gloss', {color: P.cyan, a: axLabA * 0.92});
  }
  if (yTip.visible && tLift > 0.25) {
    const la = ease((tLift - 0.25) / 0.5) * axLabA;
    g.tex(`\\textcolor{${P.lightCyan}}{x_2}`, Math.max(108, yTip.x), Math.min(804, yTip.y), 30, 'formula', {a: la, glow: 8});
    safeText(g, 'Bedrooms', Math.max(108, yTip.x), Math.min(840, yTip.y + 32), 20, 'gloss', {color: P.lightCyan, a: la * 0.92});
  }
  if (zTip.visible) {
    g.tex(`\\textcolor{${P.green}}{y}`, zTip.x, Math.max(150, zTip.y), 30, 'formula', {a: axLabA, glow: 8});
    safeText(g, 'Price ($k)', zTip.x - 18, Math.max(150, zTip.y), 20, 'gloss', {color: P.green, a: axLabA * 0.92, align: 'right'});
  }

  // 3) Painter-Sorted Translucent Cyan -> Green 3D Regression Plane
  if (tPlane > 0.02) {
    const uMax = mix(-1.20, 1.32, tPlane);
    drawSurface3D(g, cam, (u, v) => planeZ3D(u, v), [-1.32, uMax], [-0.95, 0.95], {
      nu: 18,
      nv: 14,
      color: P.cyan,
      color2: P.green,
      wireColor: P.lightCyan,
      wireSt: 0.72,
      a: tPlane * 0.46,
      shadeStrength: 0.48,
      zClip: [0.02, 1.36],
      yMaxScreen: 840,
      main: true,
    });

    const corners: Vec3[] = [
      [-1.32, -0.95, planeZ3D(-1.32, -0.95)],
      [uMax, -0.95, planeZ3D(uMax, -0.95)],
      [uMax, 0.95, planeZ3D(uMax, 0.95)],
      [-1.32, 0.95, planeZ3D(-1.32, 0.95)],
      [-1.32, -0.95, planeZ3D(-1.32, -0.95)],
    ];
    drawCurve3D(g, cam, corners, P.lightCyan, {st: 2.3, a: tPlane * 0.9, glow: 10});
  }

  // 4) Depth-Sorted 3D Data Points + Floor Drop-Stems + Coral Residual Stems
  type ProjPt = {
    area: number;
    beds: number;
    price: number;
    landmark: boolean;
    idx: number;
    pFloor: ReturnType<typeof cam.project>;
    pTop: ReturnType<typeof cam.project>;
    pPlane: ReturnType<typeof cam.project>;
  };

  const projected: ProjPt[] = [];
  PORTLAND_3D.forEach(([area, beds, price, landmark], idx) => {
    const [u, v, z] = toNorm3D(area, beds, price);
    const vCur = mix(-0.95, v, tLift);
    const zPl = planeZ3D(u, vCur);
    projected.push({
      area,
      beds,
      price,
      landmark: Boolean(landmark),
      idx,
      pFloor: cam.project([u, vCur, 0]),
      pTop: cam.project([u, vCur, z]),
      pPlane: cam.project([u, vCur, zPl]),
    });
  });
  projected.sort((a, b) => b.pTop.depth - a.pTop.depth);

  for (const pt of projected) {
    if (!pt.pTop.visible) continue;
    const baseA = intro * (pt.landmark ? 0.98 : 0.76);
    if (pt.pFloor.visible && tLift > 0.15) {
      g.line([pt.pFloor.x, pt.pFloor.y, pt.pTop.x, pt.pTop.y], P.blue, 1.3, baseA * tLift * 0.36, false, false, true);
      g.dot(pt.pFloor.x, pt.pFloor.y, 3.0, P.blue, baseA * tLift * 0.45);
    }
    if (pt.pPlane.visible && tPlane > 0.45) {
      const ra = ease((tPlane - 0.45) / 0.55) * 0.88;
      g.line([pt.pTop.x, pt.pTop.y, pt.pPlane.x, pt.pPlane.y], P.coral, 2.4, ra, false, false, false, 6);
    }
    const r = pt.landmark ? 7.6 : 5.2;
    drawGlowDot(g, pt.pTop.x, pt.pTop.y, r, pt.landmark ? P.gold : P.cyan, {
      a: baseA,
      glow: pt.landmark ? 14 : 6,
      main: pt.landmark,
    });
  }

  // 5) Landmark callouts synced to exact English Orus word frames
  const landmarkTags: readonly {idx: number; text: string; startF: number; endF: number; dx: number; dy: number}[] = [
    {idx: 0, text: '(2104, 3) → $400k', startF: 888, endF: 1054, dx: 24, dy: -26},
    {idx: 1, text: '(1600, 3) → $330k', startF: 1062, endF: 1158, dx: -24, dy: -26},
    {idx: 2, text: '(2400, 3) → $369k', startF: 1164, endF: 1248, dx: 24, dy: 24},
    {idx: 3, text: '(1416, 2) → $232k', startF: 1254, endF: 1384, dx: -24, dy: -26},
    {idx: 4, text: '(3000, 4) → $540k', startF: 1392, endF: 1548, dx: 24, dy: -28},
  ];
  for (const tag of landmarkTags) {
    const ta = onAt(b, tag.startF, 24) * (1 - onAt(b, tag.endF, 26));
    if (ta <= 0.02) continue;
    const [area, beds, price] = PORTLAND_3D[tag.idx];
    const [u, v, z] = toNorm3D(area, beds, price);
    const pr = cam.project([u, mix(-0.95, v, tLift), z]);
    if (!pr.visible) continue;
    drawRing(g, pr.x, pr.y, 16, P.gold, {st: 2.6, a: ta, glow: 12});
    safeText(g, tag.text, pr.x + tag.dx, pr.y + tag.dy, 22, 'number', {
      color: P.gold,
      a: ta,
      align: tag.dx < 0 ? 'right' : 'left',
      weight: 700,
    });
  }

  // Exact OLS 2D coefficients & sparse label once plane settles
  if (tGeom > 0.02) {
    g.tex(`\\textcolor{${P.gold}}{\\theta_0}=${OLS_2D.theta0.toFixed(1)},\\; \\textcolor{${P.gold}}{\\theta_1}=${OLS_2D.theta1.toFixed(4)},\\; \\textcolor{${P.gold}}{\\theta_2}=${OLS_2D.theta2.toFixed(2)}`, 1538, 792, 24, 'formula', {
      a: tGeom * 0.92,
      write: 1,
    });
    safeText(g, 'Regression Plane', 380, 792, 24, 'anchor', {
      color: P.cyan,
      a: tGeom,
      weight: 700,
    });
  }
}

// ===========================================================================
// s07 · l02_07_dummy_feature_inner_product (2400f)
// Mutually exclusive phaseSwap equation compression + (n+1)-dim column vectors theta & x
// ===========================================================================
function dummyFeatureInnerProduct(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLong = on(b, 'longSum', 48);
  const tSwap1 = on(b, 'dummy', 54);
  const tVec = on(b, 'vectors', 54);
  const tSwap2 = on(b, 'sigma', 54);
  const tSwap3 = on(b, 'innerProd', 54);
  const tDims = on(b, 'dims', 44);

  const [p1Out, p2In] = phaseSwap(tSwap1);
  const [p2Out, p3In] = phaseSwap(tSwap2);
  const [p3Out, p4In] = phaseSwap(tSwap3);

  const aPhase1 = Math.max(intro * 0.85, tLong) * p1Out;
  const aPhase2 = p2In * p2Out;
  const aPhase3 = p3In * p3Out;
  const aPhase4 = p4In;

  const eqY = 186;
  if (aPhase1 > 0.005) {
    g.tex(`h(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1}\\textcolor{${P.cyan}}{x_1} + \\textcolor{${P.gold}}{\\theta_2}\\textcolor{${P.cyan}}{x_2} + \\cdots + \\textcolor{${P.gold}}{\\theta_n}\\textcolor{${P.cyan}}{x_n}`, 960, eqY, 44, 'formula', {
      a: aPhase1,
      write: tLong > 0.01 ? tLong : 1,
      glow: 8,
    });
  }
  if (aPhase2 > 0.005) {
    g.tex(`h(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta_0}\\textcolor{${P.yellow}}{x_0} + \\textcolor{${P.gold}}{\\theta_1}\\textcolor{${P.cyan}}{x_1} + \\cdots + \\textcolor{${P.gold}}{\\theta_n}\\textcolor{${P.cyan}}{x_n}`, 960, eqY, 46, 'formula', {
      a: aPhase2,
      write: 1,
      glow: 10,
    });
    g.tex(`\\textcolor{${P.yellow}}{x_0 = 1}`, 912, eqY + 76, 30, 'formula', {a: aPhase2, align: 'right', glow: 8});
    safeText(g, 'Dummy Feature', 936, eqY + 76, 23, 'gloss', {color: P.gloss, a: aPhase2, align: 'left'});
  }
  if (aPhase3 > 0.005) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\sum_{j=0}^{n} \\textcolor{${P.gold}}{\\theta_j}\\textcolor{${P.cyan}}{x_j}`, 960, eqY, 52, 'formula', {
      a: aPhase3,
      write: 1,
      glow: 12,
    });
  }
  if (aPhase4 > 0.005) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\sum_{j=0}^{n} \\textcolor{${P.gold}}{\\theta_j}\\textcolor{${P.cyan}}{x_j} = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 960, eqY, 54, 'formula', {
      a: aPhase4,
      write: 1,
      glow: 16,
    });
  }

  // ---------------- LOWER STAGE: Side-by-Side (n+1)-Dim Column Vectors ----------------
  const vecA = Math.max(intro * 0.28, p2In * 0.6, tVec);
  const vTop = 342;
  const vBot = 722;
  const rowYs = [398, 482, 566, 650];
  const leftCx = 532;
  const rightCx = 1388;
  const colHalf = 86;

  g.tex(`\\textcolor{${P.gold}}{\\theta} =`, leftCx - colHalf - 52, (vTop + vBot) * 0.5, 42, 'formula', {a: vecA, align: 'right', glow: 10});
  drawBracket(g, leftCx - colHalf, vTop, vBot, 'left', {color: P.gold, st: 3.0, a: vecA, hook: 20, glow: 10, main: true});
  drawBracket(g, leftCx + colHalf, vTop, vBot, 'right', {color: P.gold, st: 3.0, a: vecA, hook: 20, glow: 10, main: true});

  g.tex(`\\textcolor{${P.cyan}}{x} =`, rightCx - colHalf - 52, (vTop + vBot) * 0.5, 42, 'formula', {a: vecA, align: 'right', glow: 10});
  drawBracket(g, rightCx - colHalf, vTop, vBot, 'left', {color: P.cyan, st: 3.0, a: vecA, hook: 20, glow: 10, main: true});
  drawBracket(g, rightCx + colHalf, vTop, vBot, 'right', {color: P.cyan, st: 3.0, a: vecA, hook: 20, glow: 10, main: true});

  const r0Hi = Math.max(p2In * 0.9, tVec);
  if (r0Hi > 0.02) {
    g.gradRect([leftCx - colHalf + 10, rowYs[0] - 28, colHalf * 2 - 20, 56], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.5,
      a: r0Hi * 0.24,
      glow: 8,
      main: false,
    });
    g.gradRect([rightCx - colHalf + 10, rowYs[0] - 28, colHalf * 2 - 20, 56], P.yellow, P.gold, {
      dir: 'x',
      line: P.yellow,
      st: 1.5,
      a: r0Hi * 0.24,
      glow: 8,
      main: false,
    });
  }

  const thetaEntries: readonly {latex: string}[] = [
    {latex: `\\textcolor{${P.gold}}{\\theta_0}`},
    {latex: `\\textcolor{${P.gold}}{\\theta_1}`},
    {latex: `\\textcolor{${P.gloss}}{\\vdots}`},
    {latex: `\\textcolor{${P.gold}}{\\theta_n}`},
  ];
  const xEntries: readonly {latex: string}[] = [
    {latex: `\\textcolor{${P.yellow}}{1}`},
    {latex: `\\textcolor{${P.cyan}}{x_1}`},
    {latex: `\\textcolor{${P.gloss}}{\\vdots}`},
    {latex: `\\textcolor{${P.cyan}}{x_n}`},
  ];
  for (let i = 0; i < 4; i++) {
    const rowA = i === 0 ? Math.max(vecA * 0.35, r0Hi) : vecA;
    g.tex(thetaEntries[i].latex, leftCx, rowYs[i], 34, 'formula', {a: rowA});
    g.tex(xEntries[i].latex, rightCx, rowYs[i], 34, 'formula', {a: rowA});
  }

  // Horizontal inner-product pairing rays
  const pairA = Math.max(tSwap2 * 0.7, tSwap3);
  if (pairA > 0.02) {
    const rayPairs: readonly [number, string, {latex: string}][] = [
      [0, P.yellow, {latex: `\\textcolor{${P.gold}}{\\theta_0}\\cdot\\textcolor{${P.yellow}}{1}`}],
      [1, P.cyan, {latex: `\\textcolor{${P.gold}}{\\theta_1}\\textcolor{${P.cyan}}{x_1}`}],
      [3, P.cyan, {latex: `\\textcolor{${P.gold}}{\\theta_n}\\textcolor{${P.cyan}}{x_n}`}],
    ];
    for (const [idx, col, term] of rayPairs) {
      const y = rowYs[idx];
      const rx0 = leftCx + colHalf + 24;
      const rx1 = rightCx - colHalf - 118;
      g.line([rx0, y, mix(rx0, rx1, pairA), y], col, 2.0, pairA * 0.72, false, true, true, 6);
      if (pairA > 0.5) {
        g.tex(term.latex, (rx0 + rx1) * 0.5, y - 22, 24, 'formula', {a: ease((pairA - 0.5) / 0.5) * 0.94});
      }
    }
  }

  const dimA = Math.max(tVec * 0.55, tDims);
  if (dimA > 0.02) {
    drawCurlyBraceV(g, rightCx + colHalf + 22, vTop + 12, vBot - 12, 'right', P.lightCyan, dimA * 0.85, 6);
    g.tex(`\\textcolor{${P.lightCyan}}{n + 1}`, rightCx + colHalf + 62, (vTop + vBot) * 0.5, 28, 'formula', {a: dimA, align: 'left', glow: 6});

    g.tex(`\\textcolor{${P.gold}}{\\theta} \\in \\mathbb{R}^{n+1}`, leftCx, 782, 31, 'formula', {a: dimA, glow: 8});
    g.tex(`\\textcolor{${P.cyan}}{x} \\in \\mathbb{R}^{n+1}`, rightCx, 782, 31, 'formula', {a: dimA, glow: 8});
  }

  safeText(g, 'Inner Product', 960, 782, 24, 'anchor', {
    color: P.gold,
    a: Math.max(tSwap3, tDims),
    weight: 700,
  });
}

// ===========================================================================
// s08 · l02_08_notation_atlas (2806f)
// Left: Authentic Portland matrix table with m-rows brace, n-cols brace, cell x_1^(1)=2104
// Right: Borderless pure-English CS229 Notation Dictionary + curved gold callout "(i) Index, Not Power"
// ===========================================================================
function notationAtlas(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTbl = on(b, 'table', 44);
  const tM = on(b, 'symM', 44);
  const tN = on(b, 'symN', 44);
  const tXY = on(b, 'symXY', 44);
  const tPair = on(b, 'symPair', 44);
  const tNotPow = on(b, 'notPow', 44);
  const tEx = on(b, 'ex2104', 44);
  const tHyp = on(b, 'hypHist', 44);

  // ---------------- LEFT STAGE: Authentic Portland Data Matrix Table ----------------
  const tblA = Math.max(intro * 0.72, tTbl);
  const lx0 = 152;
  const lx1 = 876;
  const headY = 196;
  const rowH = 72;
  const cI = lx0 + 48;
  const cX1 = lx0 + 228;
  const cX2 = lx0 + 432;
  const cY = lx0 + 628;

  g.line([lx0, headY - 30, lx1, headY - 30], P.gloss, 2.0, tblA * 0.75, false, true);
  g.line([lx0, headY + 30, lx1, headY + 30], P.gloss, 1.4, tblA * 0.65, false, true);

  g.tex(`\\textcolor{${P.gloss}}{i}`, cI, headY, 26, 'formula', {a: tblA});
  g.tex(`\\textcolor{${P.cyan}}{x_1}\\;\\textcolor{${P.gloss}}{(\\mathrm{ft}^2)}`, cX1, headY, 24, 'formula', {a: tblA});
  g.tex(`\\textcolor{${P.lightCyan}}{x_2}\\;\\textcolor{${P.gloss}}{(\\mathrm{Beds})}`, cX2, headY, 24, 'formula', {a: tblA});
  g.tex(`\\textcolor{${P.green}}{y}\\;\\textcolor{${P.gloss}}{(\\$\\mathrm{k})}`, cY, headY, 24, 'formula', {a: tblA});

  const nPulse = tN * (1 - 0.55 * tXY);
  if (nPulse > 0.02) {
    g.gradRect([lx0 + 114, headY - 26, 420, 444], P.lightCyan, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.4,
      a: nPulse * 0.16,
      main: false,
    });
  }
  const yPulse = tXY * (1 - 0.55 * tPair);
  if (yPulse > 0.02) {
    g.gradRect([lx0 + 544, headY - 26, 174, 444], P.green, P.cyan, {
      dir: 'y',
      line: P.green,
      st: 1.4,
      a: yPulse * 0.16,
      main: false,
    });
  }

  const pairPulse = tPair * (1 - 0.6 * tEx);
  const row1Y = headY + 66;
  if (pairPulse > 0.02) {
    const ry2 = row1Y + rowH;
    g.gradRect([lx0, ry2 - 28, lx1 - lx0, 56], P.cyan, P.green, {
      dir: 'x',
      line: P.gold,
      st: 1.6,
      a: pairPulse * 0.22,
      glow: 8,
      main: false,
    });
  }

  if (tEx > 0.02) {
    g.gradRect([cX1 - 74, row1Y - 27, 148, 54], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.2,
      a: tEx * 0.34,
      glow: 12,
      main: false,
    });
    g.rect([cX1 - 74, row1Y - 27, 148, 54], P.gold, 2.4, tEx, false, false, 10);
  }

  const [aCellBase, aCellGold] = crossfade(tEx);
  PORTLAND_TOP5.forEach(([area, beds, price], i) => {
    const ry = row1Y + i * rowH;
    g.text(String(i + 1), cI, ry, 23, 'number', {color: P.gloss, a: tblA * 0.9});
    if (i === 0) {
      g.text(String(area), cX1, ry, 26, 'number', {color: P.white, a: tblA * aCellBase});
      g.text(String(area), cX1, ry, 26, 'number', {color: P.gold, a: tblA * aCellGold, weight: 700});
    } else {
      g.text(String(area), cX1, ry, 26, 'number', {color: P.white, a: tblA});
    }
    g.text(String(beds), cX2, ry, 26, 'number', {color: P.white, a: tblA * 0.94});
    g.text(String(price), cY, ry, 26, 'number', {color: P.green, a: tblA * 0.96});
    if (i < 4) g.line([lx0 + 10, ry + 36, lx1 - 10, ry + 36], P.axis, 0.8, tblA * 0.32);
  });

  const ryEll = row1Y + 5 * rowH - 8;
  g.text('⋮', cI, ryEll, 24, 'anchor', {color: P.gloss, a: tblA * 0.65});
  g.text('⋮', cX1, ryEll, 24, 'anchor', {color: P.gloss, a: tblA * 0.65});
  g.text('⋮', cX2, ryEll, 24, 'anchor', {color: P.gloss, a: tblA * 0.65});
  g.text('⋮', cY, ryEll, 24, 'anchor', {color: P.gloss, a: tblA * 0.65});
  g.line([lx0, ryEll + 28, lx1, ryEll + 28], P.gloss, 2.0, tblA * 0.75, false, true);

  if (tM > 0.02) {
    drawCurlyBraceV(g, lx0 - 18, row1Y - 26, ryEll + 22, 'left', P.cyan, tM * 0.92, 8);
    g.tex(`\\textcolor{${P.cyan}}{m}`, lx0 - 66, (row1Y + ryEll) * 0.5, 36, 'formula', {a: tM, glow: 10});
  }
  if (tN > 0.02) {
    drawCurlyBraceH(g, lx0 + 124, lx0 + 524, headY - 46, 'top', P.lightCyan, tN * 0.92, 8);
    g.tex(`\\textcolor{${P.lightCyan}}{n}`, lx0 + 324, headY - 94, 34, 'formula', {a: tN, glow: 10});
  }

  if (tEx > 0.02) {
    g.bezier([cX1 - 74, row1Y], [274, row1Y + 26], [272, 684], [386, 756], P.gold, {
      st: 2.6,
      a: tEx * 0.92,
      t: tEx,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{x_1^{(1)} = 2104}`, 544, 756, 36, 'formula', {
      a: clamp(tEx * 1.4),
      write: tEx,
      glow: 12,
    });
  }

  g.line([946, 134, 946, 804], P.axis, 1.4, tblA * 0.45, false, false, true);

  // ---------------- RIGHT STAGE: Pure-English Borderless Notation Atlas ----------------
  const dxSym = 1106;
  const dxTxt = 1262;
  const dictEntries: readonly {latex: string; label: string; col: string; y: number; a: number}[] = [
    {latex: `\\textcolor{${P.cyan}}{m}`, label: 'Training Examples', col: P.cyan, y: 186, a: tM},
    {latex: `\\textcolor{${P.lightCyan}}{n}`, label: 'Input Features', col: P.lightCyan, y: 294, a: tN},
    {latex: `\\textcolor{${P.cyan}}{x},\\; \\textcolor{${P.green}}{y}`, label: 'Features & Target', col: P.green, y: 402, a: tXY},
    {latex: `(\\textcolor{${P.cyan}}{x^{\\textcolor{${P.gold}}{(i)}}},\\; \\textcolor{${P.green}}{y^{\\textcolor{${P.gold}}{(i)}}})`, label: 'i-th Example', col: P.gold, y: 520, a: tPair},
    {latex: `\\textcolor{${P.gold}}{h}`, label: 'Hypothesis', col: P.gold, y: 742, a: tHyp},
  ];

  for (const row of dictEntries) {
    if (row.a <= 0.01) continue;
    g.tex(row.latex, dxSym, row.y, 36, 'formula', {a: row.a, glow: 8});
    g.line([dxTxt - 34, row.y - 20, dxTxt - 34, row.y + 20], row.col, 3.2, row.a * 0.88, false, true);
    safeText(g, row.label, dxTxt, row.y, 25, 'anchor', {
      color: P.white,
      a: row.a,
      align: 'left',
      weight: 700,
    });
  }

  // Prominent golden emphasis callout for superscript (i): "Index, Not Power"
  if (tNotPow > 0.02) {
    const callY = 634;
    g.bezier([1178, callY - 12], [1136, 594], [1094, 566], [1080, 536], P.gold, {
      st: 2.8,
      a: tNotPow * 0.96,
      t: tNotPow,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{(i)}`, 1216, callY, 34, 'formula', {a: tNotPow, glow: 12});
    safeText(g, 'Index, Not Power', 1262, callY, 24, 'anchor', {
      color: P.gold,
      a: tNotPow,
      align: 'left',
      weight: 700,
    });
  }
}

// ===========================================================================
// s09 · l02_09_parameter_vector_space (2372f)
// Dual-Zone Linked Stage:
//   Left: Frozen Portland Dataset + live responsive hypothesis line
//   Right: 2D Parameter Space (theta_0, theta_1) with live golden knob & trail
//   Top: Unified single-call g.tex h_theta(x) = theta^T x = theta_0 + theta_1 x
// ===========================================================================
const S09_DATA_AX = createAxes2D({
  x0: 128,
  y0: 744,
  x1: 896,
  y1: 236,
  xRange: [0, 3500],
  yRange: [0, 620],
});

const S09_PARAM_AX = createAxes2D({
  x0: 1126,
  y0: 744,
  x1: 1792,
  y1: 236,
  xRange: [-20, 200],
  yRange: [0.02, 0.24],
});

function paramPathAt(u: number): readonly [t0: number, t1: number] {
  if (u <= 0) return [OLS_1D.theta0, OLS_1D.theta1];
  const damp = 1 - 0.68 * ease((u - 0.72) / 0.28);
  const t0 = OLS_1D.theta0 + 78 * Math.sin(u * Math.PI * 2.5) * damp;
  const t1 = OLS_1D.theta1 + 0.056 * Math.sin(Math.max(0, u - 0.22) * Math.PI * 2.8) * damp;
  return [t0, t1];
}

function parameterVectorSpace(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq = on(b, 'eqSub', 48);
  const tFixed = on(b, 'fixedData', 48);
  const tKnob = on(b, 'knob', 48);
  // Smooth continuous sweep synced to "n plus 1 parameters ... slides and tilts" (1866..2334)
  const tSweep = ease((b.frame - 1842) / 480);

  const [curT0, curT1] = paramPathAt(tSweep);

  if (tEq > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x} = \\textcolor{${P.gold}}{\\theta_0} + \\textcolor{${P.gold}}{\\theta_1}\\textcolor{${P.cyan}}{x}`, 960, 108, 46, 'formula', {
      a: clamp(tEq * 1.5),
      write: tEq,
      glow: 12,
    });
  }

  // ---------------- LEFT STAGE: Data Space (Fixed Dataset) ----------------
  const leftA = Math.max(intro * 0.72, tFixed);
  drawAxes2D(g, S09_DATA_AX, {
    a: leftA,
    xTicks: [0, 1000, 2000, 3000],
    yTicks: [100, 200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.11,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}`, S09_DATA_AX.x1 + 32, S09_DATA_AX.y0, 28, 'formula', {a: leftA, align: 'left'});
  g.tex(`\\textcolor{${P.green}}{y}`, S09_DATA_AX.x0, S09_DATA_AX.y1 - 34, 28, 'formula', {a: leftA});

  PORTLAND_HOUSES.forEach(([area, , price, landmark], idx) => {
    const d = (idx / PORTLAND_HOUSES.length) * 0.4;
    const pa = ease((leftA - d * 0.5) / 0.5);
    if (pa <= 0.01) return;
    drawGlowDot(g, S09_DATA_AX.px(area), S09_DATA_AX.py(price), landmark ? 5.6 : 4.2, landmark ? P.lightCyan : P.blue, {
      a: pa * (landmark ? 0.94 : 0.72),
      glow: landmark ? 8 : 3,
    });
  });

  drawCurve2D(g, S09_DATA_AX, x => curT0 + curT1 * x, {
    color: P.gold,
    st: 4.0,
    a: Math.max(intro * 0.55, tEq),
    glow: 14,
    xMin: 0,
    xMax: 3450,
    main: true,
  });
  const yIntPx = S09_DATA_AX.py(Math.max(0, Math.min(620, curT0)));
  drawGlowDot(g, S09_DATA_AX.x0, yIntPx, 6.8, P.gold, {a: Math.max(intro * 0.5, tKnob), glow: 12});

  safeText(g, 'Data Space', 512, 816, 24, 'anchor', {
    color: P.cyan,
    a: leftA,
    weight: 700,
  });

  // ---------------- RIGHT STAGE: Parameter Space (theta_0, theta_1) ----------------
  const rightA = Math.max(intro * 0.35, tKnob);
  drawAxes2D(g, S09_PARAM_AX, {
    a: rightA,
    xTicks: [0, 50, 100, 150, 200],
    yTicks: [0.05, 0.10, 0.15, 0.20],
    xFmt: v => String(v),
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.13,
    axisColor: P.gloss,
    xGlowColor: P.gold,
    xGlow: tKnob * 0.55,
    yGlowColor: P.gold,
    yGlow: tKnob * 0.55,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{\\theta_0}`, S09_PARAM_AX.x1 + 32, S09_PARAM_AX.y0, 28, 'formula', {a: rightA, align: 'left', glow: 8});
  g.tex(`\\textcolor{${P.gold}}{\\theta_1}`, S09_PARAM_AX.x0, S09_PARAM_AX.y1 - 34, 28, 'formula', {a: rightA, glow: 8});

  if (tSweep > 0.01) {
    const trailPts: Point[] = [];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const [pt0, pt1] = paramPathAt((i / steps) * tSweep);
      trailPts.push([S09_PARAM_AX.px(pt0), S09_PARAM_AX.py(pt1)]);
    }
    g.path(trailPts, P.gold, 2.4, rightA * 0.62, false, false, 8);
  }

  const olsX = S09_PARAM_AX.px(OLS_1D.theta0);
  const olsY = S09_PARAM_AX.py(OLS_1D.theta1);
  drawRing(g, olsX, olsY, 16, P.green, {st: 1.8, a: rightA * 0.45, glow: 4});

  const kx = S09_PARAM_AX.px(curT0);
  const ky = S09_PARAM_AX.py(curT1);
  drawProbe2D(g, S09_PARAM_AX, curT0, curT1, {
    a: rightA * 0.85,
    vProgress: 1,
    hProgress: 1,
    color: P.gold,
    glow: 10,
  });
  drawRing(g, kx, ky, 22, P.gold, {st: 2.2, a: rightA * 0.72, glow: 12});
  drawGlowDot(g, kx, ky, 8.5, P.gold, {a: rightA, glow: 18, main: true});

  if (rightA > 0.15) {
    g.tex(`\\textcolor{${P.gold}}{\\theta} = (${curT0.toFixed(1)},\\; ${curT1.toFixed(3)})`, 1460, 212, 26, 'formula', {a: rightA, glow: 8});
  }

  if (tKnob > 0.05) {
    const lineRefX = S09_DATA_AX.px(2950);
    const lineRefY = S09_DATA_AX.py(Math.max(40, Math.min(580, curT0 + curT1 * 2950)));
    g.bezier([kx - 14, ky - 24], [Math.max(S09_PARAM_AX.x0 + 48, kx - 52), 182], [972, 176], [lineRefX + 8, lineRefY - 14], P.gold, {
      st: 2.6,
      a: tKnob * 0.78,
      t: tKnob,
      arrow: true,
      dashed: true,
      glow: 10,
    });
  }

  safeText(g, 'Parameter Space', 1459, 816, 24, 'anchor', {
    color: P.gold,
    a: rightA,
    weight: 700,
  });
}

// ===========================================================================
// s10 · l02_10_fit_closeness_setup (2349f) — ACT 1 CLIMAX (cinema3d.ts)
// Dual-Zone Linked Stage:
//   Left: Portland housing data cloud + smooth candidate lines A/B/C + vertical coral residual segments
//   Right: Live glowing 3D quadratic cost surface J(theta_0, theta_1) bowl with synced height marker
//          descending into the golden global minimum theta* (ZERO question marks!)
// ===========================================================================
const S10_AX = createAxes2D({
  x0: 132,
  y0: 748,
  x1: 1068,
  y1: 206,
  xRange: [650, 3550],
  yRange: [110, 620],
});

function fitClosenessSetup(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tSetup = on(b, 'setup', 48);
  const tCandA = on(b, 'candA', 48);
  const tCandB = on(b, 'candB', 52);
  const tCandC = on(b, 'candC', 52);
  const tRes = on(b, 'residuals', 46);
  const tCost = on(b, 'costSetup', 48);

  // Top-left unified hypothesis formula over the data plane
  if (tSetup > 0.01) {
    g.tex(`h_{\\textcolor{${P.gold}}{\\theta}}(\\textcolor{${P.cyan}}{x}) = \\textcolor{${P.gold}}{\\theta}^T \\textcolor{${P.cyan}}{x}`, 600, 112, 46, 'formula', {
      a: clamp(tSetup * 1.5),
      write: tSetup,
      glow: 12,
    });
  }

  // ---------------- LEFT STAGE: Portland Scatter + Candidate Lines + Residuals ----------------
  drawAxes2D(g, S10_AX, {
    a: intro,
    xTicks: [1000, 1500, 2000, 2500, 3000, 3500],
    yTicks: [200, 300, 400, 500, 600],
    xFmt: v => String(v),
    yFmt: v => `$${v}k`,
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{x}`, S10_AX.x1 + 32, S10_AX.y0, 28, 'formula', {a: intro, align: 'left'});
  g.tex(`\\textcolor{${P.green}}{y}`, S10_AX.x0, S10_AX.y1 - 34, 28, 'formula', {a: intro});

  // Candidate parameters & smooth weights (ZERO hard cuts)
  const wA = tCandA * (1 - tCandB);
  const wB = tCandB * (1 - tCandC);
  const wC = tCandC;

  const pA: readonly [number, number] = [30, 0.095];
  const pB: readonly [number, number] = [-95, 0.215];
  const pC: readonly [number, number] = [OLS_1D.theta0, OLS_1D.theta1];

  const candA = (x: number) => pA[0] + pA[1] * x;
  const candB = (x: number) => pB[0] + pB[1] * x;
  const candC = (x: number) => predict1D(x);

  const drawResiduals = (fn: (x: number) => number, col: string, alpha: number) => {
    if (alpha <= 0.02) return;
    PORTLAND_HOUSES.forEach(([area, , price, landmark], idx) => {
      if (!landmark && idx % 3 !== 0) return;
      const sx = S10_AX.px(area);
      const syReal = S10_AX.py(price);
      const syPred = S10_AX.py(Math.max(115, Math.min(615, fn(area))));
      g.line([sx, syReal, sx, syPred], col, landmark ? 2.6 : 1.7, alpha * (landmark ? 0.90 : 0.56), false, false, true, landmark ? 6 : 0);
    });
  };

  drawResiduals(candA, P.coral, wA * 0.88);
  drawResiduals(candB, P.purple, wB * 0.88);
  drawResiduals(candC, P.coral, wC * Math.max(0.4, tRes));

  if (wA > 0.01) {
    drawCurve2D(g, S10_AX, candA, {color: P.coral, st: 3.6, a: wA * 0.94, t: tCandA, glow: 12, xMin: 750, xMax: 3450, main: true});
  }
  if (wB > 0.01) {
    drawCurve2D(g, S10_AX, candB, {color: P.purple, st: 3.6, a: wB * 0.94, t: tCandB, glow: 12, xMin: 1000, xMax: 3320, main: true});
  }
  if (wC > 0.01) {
    drawCurve2D(g, S10_AX, candC, {color: P.cyan, st: 4.0, a: wC, glow: 14, xMin: 750, xMax: 3450, main: true});
  }

  PORTLAND_HOUSES.forEach(([area, , price, landmark], idx) => {
    const d = (idx / PORTLAND_HOUSES.length) * 0.35;
    const pa = ease((intro - d * 0.5) / 0.5);
    if (pa <= 0.01) return;
    drawGlowDot(g, S10_AX.px(area), S10_AX.py(price), landmark ? 6.2 : 4.5, landmark ? P.green : P.lightCyan, {
      a: pa * (landmark ? 0.98 : 0.78),
      glow: landmark ? 10 : 4,
    });
  });

  // Prominent landmark residual callout for (2104, 400) tucked cleanly in upper-left velvet pocket
  if (tRes > 0.02) {
    const sx = S10_AX.px(2104);
    const syReal = S10_AX.py(400);
    const syPred = S10_AX.py(predict1D(2104));
    g.line([sx, syReal, sx, syPred], P.coral, 3.8, tRes, false, false, false, 12);
    g.bezier([sx - 10, (syReal + syPred) * 0.5], [sx - 50, syReal - 52], [sx - 86, syReal - 118], [sx - 124, syReal - 126], P.coral, {
      st: 2.2,
      a: tRes * 0.94,
      t: tRes,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.coral}}{h_{\\theta}(x^{(i)}) - y^{(i)}}`, sx - 138, syReal - 126, 27, 'formula', {
      a: tRes,
      align: 'right',
      glow: 8,
    });
  }

  safeText(g, 'Residuals', 600, 818, 24, 'anchor', {
    color: P.coral,
    a: Math.max(tCandA * 0.55, tRes),
    weight: 700,
  });

  // ---------------- RIGHT STAGE: Glowing 3D Quadratic Cost Bowl J(theta) ----------------
  const bowlA = Math.max(intro * 0.28, tCandA * 0.72, tCost);
  const yaw = -0.66 + (b.frame / 60) * 0.16;
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 4.8,
    cx: 1496,
    cy: 492,
    scale: 860,
    target: [0, 0, 0.38],
    lightDir: [0.45, -0.52, 0.72],
  });

  if (bowlA > 0.02) {
    drawGrid3D(g, cam, {
      xRange: [-1.05, 1.05],
      yRange: [-1.05, 1.05],
      z: 0,
      stepX: 0.525,
      stepY: 0.525,
      color: P.blue,
      borderColor: P.cyan,
      a: bowlA * 0.28,
      borderAlpha: bowlA * 0.62,
      st: 1.1,
      main: true,
    });

    drawAxes3D(g, cam, {
      xRange: [-1.05, 1.12],
      yRange: [-1.05, 1.12],
      zRange: [0, 1.18],
      origin: [-1.05, -1.05, 0],
      ticks: 4,
      color: P.gloss,
      a: bowlA * 0.82,
      st: 1.8,
      main: true,
    });

    drawSurface3D(g, cam, (u, v) => costBowlZ(u, v), [-1.0, 1.0], [-1.0, 1.0], {
      nu: 20,
      nv: 20,
      color: P.cyan,
      color2: P.coral,
      wireColor: P.lightCyan,
      wireSt: 0.62,
      a: bowlA * mix(0.44, 0.62, tCost),
      shadeStrength: 0.52,
      zClip: [0, 1.12],
      yMaxScreen: 790,
      main: true,
    });

    // Global minimum glowing golden star at bottom of bowl (0, 0, 0)
    const minP = cam.project([0, 0, 0.02]);
    if (minP.visible) {
      drawRing(g, minP.x, minP.y, 15, P.gold, {st: 2.2, a: bowlA * Math.max(0.35, wC), glow: 10});
      drawGlowDot(g, minP.x, minP.y, 6.8, P.gold, {a: bowlA, glow: 16, main: true});
    }

    // Live synced height orb sliding on J(theta) from Candidate A -> Candidate B -> Candidate C (theta*)
    const [uA, vA] = candidateToBowlUV(pA[0], pA[1]);
    const [uB, vB] = candidateToBowlUV(pB[0], pB[1]);
    const uCur = mix(mix(uA, uB, tCandB), 0, tCandC);
    const vCur = mix(mix(vA, vB, tCandB), 0, tCandC);
    const zCur = costBowlZ(uCur, vCur);

    const pOrb = cam.project([uCur, vCur, zCur + 0.03]);
    const pFloor = cam.project([uCur, vCur, 0]);
    if (pOrb.visible && pFloor.visible && tCandA > 0.05) {
      // Smooth dual-color drop stem & glowing orb (coral -> purple -> gold)
      g.line([pFloor.x, pFloor.y, pOrb.x, pOrb.y], P.coral, 2.4, wA * 0.9, false, false, true, 8);
      g.line([pFloor.x, pFloor.y, pOrb.x, pOrb.y], P.purple, 2.4, wB * 0.9, false, false, true, 8);
      drawGlowDot(g, pOrb.x, pOrb.y, 8.2, P.coral, {a: wA, glow: 16});
      drawGlowDot(g, pOrb.x, pOrb.y, 8.2, P.purple, {a: wB, glow: 16});
      drawGlowDot(g, pOrb.x, pOrb.y, 8.6, P.gold, {a: wC, glow: 18});
    }

    // 3D axis symbol J(theta) near top of z-axis
    const zTip = cam.project([-1.05, -1.05, 1.32]);
    if (zTip.visible) {
      g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, Math.max(1150, Math.min(1820, zTip.x)), Math.max(178, zTip.y), 28, 'formula', {
        a: bowlA * 0.94,
        glow: 8,
      });
    }
  }

  // Top-right unified cost objective formula synced to costSetup
  if (tCost > 0.02) {
    g.tex(`\\textcolor{${P.gold}}{\\min_{\\theta}} \\; \\textcolor{${P.coral}}{J(\\theta)}`, 1496, 112, 46, 'formula', {
      a: clamp(tCost * 1.4),
      write: tCost,
      glow: 14,
    });
  }

  safeText(g, 'Cost Function', 1496, 818, 24, 'anchor', {
    color: P.coral,
    a: Math.max(bowlA * 0.55, tCost),
    weight: 700,
  });
}

// ---------------------------------------------------------------------------
// Act 1 Registry & Export
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  l02_01_course_milestone: courseMilestone,
  l02_02_alvinn_to_regression: alvinnToRegression,
  l02_03_portland_dataset: portlandDatasetPaper,
  l02_04_supervised_workflow: supervisedWorkflow,
  l02_05_affine_linear_line: affineLinearLine,
  l02_06_multi_feature_plane: multiFeaturePlane,
  l02_07_dummy_feature_inner_product: dummyFeatureInnerProduct,
  l02_08_notation_atlas: notationAtlas,
  l02_09_parameter_vector_space: parameterVectorSpace,
  l02_10_fit_closeness_setup: fitClosenessSetup,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
