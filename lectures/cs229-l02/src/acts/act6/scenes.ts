// Stanford CS229 L02 · Act 6 (Design Matrix, Normal Equations, 3D Column-Space Projection & Singular Trough)
// Refined 3B1B Cinema v3 — 10 scenes: l02_51 .. l02_60.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
  windowAt,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  COLSPACE_3D,
  PORTLAND_SAMPLE,
  PORTLAND_SCATTER,
  bgdBowlTrajectory,
  convexBowlZ,
  gaussianBell,
  morphTroughZ,
  normalLeapArc,
  sgdBowlTrajectory,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

const BGD_PTS = bgdBowlTrajectory(44);
const SGD_PTS = sgdBowlTrajectory(52);

// ---------------------------------------------------------------------------
// Local Cinema v3 Geometric Helpers (100% PALETTE compliant, zero glass cards)
// ---------------------------------------------------------------------------

/** Project a 3D vector segment with smooth length growth `t` and optional crisp arrowhead. */
function drawVec3D(
  g: Stage,
  cam: Cam3D,
  from: Vec3,
  to: Vec3,
  color: string,
  {
    t = 1,
    st = 4.2,
    a = 1,
    arrow = true,
    dashed = false,
    glow = 10,
    main = true,
    tipDot = false,
  }: {
    t?: number;
    st?: number;
    a?: number;
    arrow?: boolean;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
    tipDot?: boolean;
  } = {},
): Point | null {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return null;
  const tip3: Vec3 = [
    mix(from[0], to[0], u),
    mix(from[1], to[1], u),
    mix(from[2], to[2], u),
  ];
  const p0 = cam.project(from);
  const p1 = cam.project(tip3);
  if (!p0.visible || !p1.visible) return null;
  g.line([p0.x, p0.y, p1.x, p1.y], color, st, a, arrow && u > 0.12, main, dashed, glow);
  if (tipDot && u > 0.2) {
    drawGlowDot(g, p1.x, p1.y, 6.2, color, {a: a * ease((u - 0.2) / 0.8), glow});
  }
  return [p1.x, p1.y];
}

/** Smooth 3D contour ring at height z on a paraboloid / base plane. */
function drawContour3D(
  g: Stage,
  cam: Cam3D,
  rx: number,
  ry: number,
  z: number,
  color: string,
  {a = 0.4, st = 1.6, glow = 0, rot = -0.26, segs = 48}: {
    a?: number;
    st?: number;
    glow?: number;
    rot?: number;
    segs?: number;
  } = {},
): void {
  if (a <= 0) return;
  const pts: Vec3[] = [];
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = rx * Math.cos(th);
    const ly = ry * Math.sin(th);
    pts.push([lx * cr - ly * sr, lx * sr + ly * cr, z]);
  }
  drawCurve3D(g, cam, pts, color, {st, a, glow, main: false});
}

/** Draw a smooth partial arc (for determinant gauge dial & subtle halos). */
function drawPartialArc(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  {st = 3.2, a = 1, glow = 0, segs = 40, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || Math.abs(a1 - a0) < 1e-4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

/** Crisp vector checkmark (no emoji, pure geometry). */
function drawCheck(g: Stage, x: number, y: number, r: number, color: string, a: number, glow = 8): void {
  if (a <= 0) return;
  g.path(
    [
      [x - r * 0.72, y + r * 0.05],
      [x - r * 0.14, y + r * 0.64],
      [x + r * 0.85, y - r * 0.62],
    ],
    color,
    3.4,
    a,
    false,
    false,
    glow,
  );
}

// ===========================================================================
// s01 · l02_51_design_matrix_and_y (1656f)
// Portland rows stack into Design Matrix X (m × (n+1), gold col 0 = 1) & target vector y (m × 1).
// ===========================================================================
function designMatrixAndY(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.6});
  const intro = b.intro(0.5);
  const tPack = on(b, 'pack', 40);
  const tRows = on(b, 'rows', 54);
  const tStack = on(b, 'stack', 60);
  const wX = on(b, 'focus', 44);
  const tX = on(b, 'focus', 36);
  const tDesign = on(b, 'designName', 40);
  const tCol0 = on(b, 'col0', 48);
  const tVecY = on(b, 'vecY', 56);
  const wY = on(b, 'vecY', 44);
  const tCond = on(b, 'condense', 46);

  // Matrix X frame coordinates
  const xLeft = 360;
  const xRight = 1040;
  const mTop = 212;
  const mBot = 672;
  const rowYs = [258, 326, 394, 462, 530, 588, 636];
  const colXs = [455, 650, 845, 965]; // x0=1, sqft, beds, ... x_n

  // Column 0 luminous gold highlight vertical strip (smoothly fades in at col0)
  if (tCol0 > 0.01) {
    g.gradRect([colXs[0] - 58, mTop + 10, 116, mBot - mTop - 20], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 1.6,
      a: tCol0 * 0.20,
      glow: 10,
      main: false,
    });
    g.rect([colXs[0] - 58, mTop + 10, 116, mBot - mTop - 20], P.gold, 1.8, tCol0 * 0.72, false, false, 8);
  }

  // Matrix X brackets (main apparatus left anchor)
  const brA = clamp(intro * 0.45 + tStack * 0.55);
  drawBracket(g, xLeft, mTop, mBot, 'left', {color: P.cyan, st: 3.4, a: brA, hook: 24, glow: 10, main: true});
  drawBracket(g, xRight, mTop, mBot, 'right', {color: P.cyan, st: 3.4, a: brA, hook: 24, glow: 10, main: true});

  // Subtle column headers inside/above brackets
  const hdrA = tPack * 0.85;
  const [c0Cyan, c0Gold] = crossfade(tCol0);
  if (hdrA > 0.01) {
    g.tex(`x_0`, colXs[0], mTop - 26, 24, 'formula', {color: P.cyan, a: hdrA * c0Cyan});
    g.tex(`x_0 = 1`, colXs[0], mTop - 26, 24, 'formula', {color: P.gold, a: hdrA * c0Gold, glow: 8});
    g.tex(`x_1\\;(\\text{ft}^2)`, colXs[1], mTop - 26, 24, 'formula', {color: P.lightCyan, a: hdrA});
    g.tex(`x_2`, colXs[2], mTop - 26, 24, 'formula', {color: P.lightCyan, a: hdrA});
    g.tex(`\\cdots\\; x_n`, colXs[3], mTop - 26, 22, 'formula', {color: P.gloss, a: hdrA * 0.8});
  }

  // Rows of Design Matrix X gliding gently from staggered left into aligned stack
  PORTLAND_SAMPLE.forEach((row, i) => {
    const rowEnter = ease((tPack * 1.4 - i * 0.11) / 0.45);
    const glide = ease((tRows * 1.35 - i * 0.09) / 0.45);
    const ry = mix(rowYs[i] - 26 + i * 6, rowYs[i], glide);
    const shiftX = mix(-72, 0, glide);
    const ra = clamp(intro * 0.5 + rowEnter * 0.5);

    // Subtle row separator band
    g.line([xLeft + 26, ry + 32, xRight - 26, ry + 32], P.axis, 1, ra * 0.22 * tStack, false, false);

    // Left row-vector notation (x^{(i)})^T
    if (tRows > 0.01) {
      g.tex(`(x^{(${row.idx})})^T`, 246, ry, 25, 'formula', {color: P.lightCyan, a: tRows * 0.92, align: 'right'});
      g.line([264, ry, xLeft - 14, ry], P.cyan, 1.4, tRows * 0.48, true, false, true);
    }

    // Column 0: dummy 1 (smooth cyan -> gold crossfade)
    g.text('1', colXs[0] + shiftX, ry, 28, 'number', {color: P.cyan, a: ra * c0Cyan});
    g.text('1', colXs[0] + shiftX, ry, 28, 'number', {color: P.gold, a: ra * c0Gold, weight: 700});

    // Feature columns
    g.text(String(row.sqft), colXs[1] + shiftX, ry, 27, 'number', {color: P.white, a: ra});
    g.text(String(row.beds), colXs[2] + shiftX, ry, 27, 'number', {color: P.white, a: ra});
    g.tex(`\\cdots`, colXs[3] + shiftX, ry, 24, 'formula', {color: P.gloss, a: ra * 0.72});
  });

  // Ellipsis & m-th row
  if (tStack > 0.01) {
    g.tex(`\\vdots`, colXs[0], rowYs[5], 24, 'formula', {color: P.gold, a: tStack * (0.45 + 0.55 * tCol0)});
    g.tex(`\\vdots`, colXs[1], rowYs[5], 24, 'formula', {color: P.gloss, a: tStack * 0.75});
    g.tex(`\\vdots`, colXs[2], rowYs[5], 24, 'formula', {color: P.gloss, a: tStack * 0.75});
    g.tex(`\\ddots`, colXs[3], rowYs[5], 24, 'formula', {color: P.gloss, a: tStack * 0.65});

    g.tex(`(x^{(m)})^T`, 246, rowYs[6], 25, 'formula', {color: P.lightCyan, a: tStack * 0.92, align: 'right'});
    g.line([264, rowYs[6], xLeft - 14, rowYs[6]], P.cyan, 1.4, tStack * 0.48, true, false, true);
    g.text('1', colXs[0], rowYs[6], 27, 'number', {color: P.cyan, a: tStack * c0Cyan});
    g.text('1', colXs[0], rowYs[6], 27, 'number', {color: P.gold, a: tStack * c0Gold, weight: 700});
    g.tex(`x_1^{(m)}`, colXs[1], rowYs[6], 25, 'formula', {color: P.white, a: tStack});
    g.tex(`x_2^{(m)}`, colXs[2], rowYs[6], 25, 'formula', {color: P.white, a: tStack});
    g.tex(`\\cdots\\; x_n^{(m)}`, colXs[3], rowYs[6], 23, 'formula', {color: P.gloss, a: tStack * 0.85});
  }

  // Dimension ticks for X (m rows × (n+1) columns)
  if (tStack > 0.01) {
    // Bottom width dimension bar
    g.line([xLeft + 8, mBot + 24, xRight - 8, mBot + 24], P.cyan, 1.6, tStack * 0.65, false, true);
    g.line([xLeft + 8, mBot + 16, xLeft + 8, mBot + 32], P.cyan, 1.6, tStack * 0.65);
    g.line([xRight - 8, mBot + 16, xRight - 8, mBot + 32], P.cyan, 1.6, tStack * 0.65);
    g.tex(`\\textcolor{${P.cyan}}{m \\times (n + 1)}`, (xLeft + xRight) * 0.5, mBot + 56, 28, 'formula', {a: tStack});
  }

  // Top X master symbol & bilingual anchor
  if (wX > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{X} \\in \\mathbb{R}^{m \\times (n+1)}`, 700, 122, 42, 'formula', {a: clamp(tX * 1.4), write: wX, glow: 10});
  }
  if (tDesign > 0.01) {
    bilingualAnchor(g, 'Design Matrix', '设计矩阵', 700, 782, tDesign, {size: 25, enColor: P.cyan});
  }
  if (tCol0 > 0.01) {
    bilingualAnchor(g, 'Intercept Column', '全 1 截距列', 300, 834, tCol0, {size: 22, enColor: P.gold});
  }

  // --- Right Side: Target Vector y ∈ R^{m × 1} ---
  const yLeft = 1320;
  const yRight = 1650;
  const yCenter = (yLeft + yRight) * 0.5;
  const yFade = clamp(intro * 0.25 + tVecY * 0.75);

  drawBracket(g, yLeft, mTop, mBot, 'left', {color: P.green, st: 3.4, a: yFade, hook: 22, glow: 10, main: true});
  drawBracket(g, yRight, mTop, mBot, 'right', {color: P.green, st: 3.4, a: yFade, hook: 22, glow: 10, main: true});

  PORTLAND_SAMPLE.forEach((row, i) => {
    const enter = ease((tVecY * 1.45 - i * 0.11) / 0.45);
    const ya = clamp(intro * 0.2 + enter * 0.8);
    const sx = mix(65, 0, enter);
    const barW = (row.priceK / 560) * 124 * enter;
    if (barW > 1 && ya > 0.02) {
      g.gradRect([yLeft + 178 + sx, rowYs[i] - 11, barW, 22], P.green, P.cyan, {
        dir: 'x',
        line: P.green,
        st: 1,
        a: ya * 0.42,
        main: false,
      });
    }
    g.text(String(row.priceK), yLeft + 148 + sx, rowYs[i], 28, 'number', {color: P.green, a: ya, align: 'right', weight: 700});
  });

  if (tVecY > 0.01) {
    g.tex(`\\vdots`, yCenter, rowYs[5], 24, 'formula', {color: P.green, a: tVecY * 0.8});
    g.tex(`y^{(m)}`, yCenter, rowYs[6], 27, 'formula', {color: P.green, a: tVecY});

    // Bottom dimension bar for y
    g.line([yLeft + 8, mBot + 24, yRight - 8, mBot + 24], P.green, 1.6, tVecY * 0.65, false, true);
    g.line([yLeft + 8, mBot + 16, yLeft + 8, mBot + 32], P.green, 1.6, tVecY * 0.65);
    g.line([yRight - 8, mBot + 16, yRight - 8, mBot + 32], P.green, 1.6, tVecY * 0.65);
    g.tex(`\\textcolor{${P.green}}{m \\times 1}`, yCenter, mBot + 56, 28, 'formula', {a: tVecY});

    bilingualAnchor(g, 'Target Vector', '标签向量', yCenter, 782, tVecY, {size: 25, enColor: P.green});
  }
  if (wY > 0.005) {
    g.tex(`\\textcolor{${P.green}}{y} \\in \\mathbb{R}^{m \\times 1}`, yCenter, 122, 42, 'formula', {a: clamp(tVecY * 1.4), write: wY, glow: 10});
  }

  // Gentle condensation link between X and y at scene close
  if (tCond > 0.01) {
    g.bezier([xRight + 24, 442], [1145, 396], [1215, 396], [yLeft - 24, 442], P.gold, {
      st: 2.4,
      a: tCond * 0.72,
      t: tCond,
      dashed: true,
      glow: 8,
    });
    g.tex(`(X,\\, y)`, 1180, 442, 32, 'formula', {color: P.gold, a: tCond, glow: 10});
    bilingualAnchor(g, 'Portland Dataset (m = 49)', '波特兰房价几何浓缩', 1180, 834, tCond, {size: 22, enColor: P.white});
  }
}

// ===========================================================================
// s02 · l02_52_vectorized_residuals_cost (2090f)
// Row-by-row inner product X * theta -> predictions -> subtract y -> residual Xθ - y -> J(θ) = ½(Xθ-y)^T(Xθ-y).
// ===========================================================================
function vectorizedResidualsCost(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.45);
  const tXth = on(b, 'xTheta', 42);
  const tRowDot = on(b, 'rowDot', 48);
  const tPred = on(b, 'predI', 44);
  const tAll = on(b, 'focus', 52);
  const tSubY = on(b, 'subY', 48);
  const tRes = on(b, 'resid', 48);
  const tZtz = on(b, 'ztz', 40);
  const wCost = on(b, 'costEq', 48);
  const tCost = on(b, 'costEq', 36);

  // Upper matrix algebra pipeline (y = 152..512)
  const topY = 152;
  const botY = 512;
  const rowYs = [206, 278, 350, 422, 480];

  // Continuous smooth scan index from row 0 -> row 3 during rowDot..focus
  const scanFrac = clamp((b.frame - 440) / 520);
  const scanY = mix(rowYs[0], rowYs[3], ease(scanFrac));
  const scanAlpha = tRowDot * (1 - ease((b.frame - 1140) / 70));

  // 1) Design Matrix X (left)
  const xL = 112;
  const xR = 406;
  drawBracket(g, xL, topY, botY, 'left', {color: P.cyan, st: 3, a: intro, hook: 18, glow: 8, main: true});
  drawBracket(g, xR, topY, botY, 'right', {color: P.cyan, st: 3, a: intro, hook: 18, glow: 8, main: true});
  g.tex(`\\textcolor{${P.cyan}}{X}`, (xL + xR) * 0.5, topY - 40, 34, 'formula', {a: intro, glow: 8});

  // Smooth glowing row scan ribbon inside X
  if (scanAlpha > 0.01) {
    g.gradRect([xL + 14, scanY - 22, xR - xL - 28, 44], P.cyan, P.gold, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: scanAlpha * 0.28,
      glow: 10,
      main: false,
    });
  }

  for (let i = 0; i < 4; i++) {
    if (i < 3) {
      g.tex(`(x^{(${i + 1})})^T`, (xL + xR) * 0.5, rowYs[i], 25, 'formula', {color: P.lightCyan, a: intro * 0.94});
    } else {
      g.tex(`(x^{(i)})^T`, (xL + xR) * 0.5, rowYs[i], 25, 'formula', {color: P.lightCyan, a: intro * 0.94});
    }
  }
  g.tex(`\\vdots`, (xL + xR) * 0.5, rowYs[4] - 2, 22, 'formula', {color: P.gloss, a: intro * 0.72});

  // 2) Parameter Column Vector θ
  const thL = 456;
  const thR = 560;
  const thTop = 212;
  const thBot = 436;
  drawBracket(g, thL, thTop, thBot, 'left', {color: P.gold, st: 3, a: tXth, hook: 16, glow: 10, main: true});
  drawBracket(g, thR, thTop, thBot, 'right', {color: P.gold, st: 3, a: tXth, hook: 16, glow: 10, main: true});
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, (thL + thR) * 0.5, topY - 40, 34, 'formula', {a: tXth, glow: 10});

  const thItems = ['\\theta_0', '\\theta_1', '\\vdots', '\\theta_n'];
  thItems.forEach((sym, i) => {
    g.tex(sym, (thL + thR) * 0.5, mix(thTop + 34, thBot - 32, i / 3), 25, 'formula', {color: P.gold, a: tXth});
  });

  // Glowing inner-product arc from active row of X through θ into prediction vector Xθ
  const pL = 650;
  const pR = 924;
  if (scanAlpha > 0.01) {
    g.bezier([xR + 4, scanY], [thL - 22, scanY - 22], [thR + 22, scanY - 22], [pL - 10, scanY], P.gold, {
      st: 2.6,
      a: scanAlpha * 0.85,
      arrow: true,
      glow: 10,
    });
  }

  // '=' symbol between Xθ and prediction vector
  g.tex(`=`, 606, 324, 34, 'formula', {color: P.white, a: clamp(tPred * 0.6 + tAll * 0.4)});

  // 3) Vectorized Prediction Column Xθ (emerald)
  const predA = clamp(tPred * 0.55 + tAll * 0.45);
  drawBracket(g, pL, topY, botY, 'left', {color: P.green, st: 3, a: predA, hook: 18, glow: 8, main: true});
  drawBracket(g, pR, topY, botY, 'right', {color: P.green, st: 3, a: predA, hook: 18, glow: 8, main: true});
  g.tex(`\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{\\theta}`, (pL + pR) * 0.5, topY - 40, 34, 'formula', {a: predA, glow: 8});

  for (let i = 0; i < 4; i++) {
    const rowA = i === 0 ? predA : clamp(tAll * 1.4 - i * 0.18);
    const sym = i < 3 ? `h_\\theta(x^{(${i + 1})})` : `h_\\theta(x^{(i)})`;
    g.tex(sym, (pL + pR) * 0.5, rowYs[i], 24, 'formula', {color: P.green, a: rowA});
  }
  g.tex(`\\vdots`, (pL + pR) * 0.5, rowYs[4] - 2, 22, 'formula', {color: P.green, a: tAll * 0.72});

  // 4) Minus target vector y
  const yL = 1010;
  const yR = 1144;
  if (tSubY > 0.01) {
    g.tex(`-`, 967, 324, 36, 'formula', {color: P.white, a: tSubY});
    drawBracket(g, yL, topY, botY, 'left', {color: P.green, st: 3, a: tSubY, hook: 16, glow: 8, main: true});
    drawBracket(g, yR, topY, botY, 'right', {color: P.green, st: 3, a: tSubY, hook: 16, glow: 8, main: true});
    g.tex(`\\textcolor{${P.green}}{y}`, (yL + yR) * 0.5, topY - 40, 34, 'formula', {a: tSubY, glow: 8});
    for (let i = 0; i < 4; i++) {
      const sym = i < 3 ? `y^{(${i + 1})}` : `y^{(i)}`;
      g.tex(sym, (yL + yR) * 0.5, rowYs[i], 25, 'formula', {color: P.green, a: tSubY});
    }
    g.tex(`\\vdots`, (yL + yR) * 0.5, rowYs[4] - 2, 22, 'formula', {color: P.green, a: tSubY * 0.72});
  }

  // 5) Coral Residual Vector Xθ - y
  const rL = 1236;
  const rR = 1796;
  if (tRes > 0.01) {
    g.tex(`=`, 1190, 324, 34, 'formula', {color: P.white, a: tRes});
    drawBracket(g, rL, topY, botY, 'left', {color: P.coral, st: 3.2, a: tRes, hook: 18, glow: 12, main: true});
    drawBracket(g, rR, topY, botY, 'right', {color: P.coral, st: 3.2, a: tRes, hook: 18, glow: 12, main: true});
    g.tex(`\\textcolor{${P.coral}}{X\\theta - y}`, (rL + rR) * 0.5, topY - 40, 34, 'formula', {a: tRes, glow: 12});

    const residBars = [0.64, 0.58, 0.42, 0.78];
    for (let i = 0; i < 4; i++) {
      const sym = i < 3 ? `h_\\theta(x^{(${i + 1})}) - y^{(${i + 1})}` : `h_\\theta(x^{(i)}) - y^{(i)}`;
      g.tex(sym, rL + 196, rowYs[i], 23, 'formula', {color: P.coral, a: tRes});
      // Mini coral residual bar cleanly separated on the right side (>= 40px clearance)
      const bw = 112 * residBars[i] * tRes;
      g.gradRect([rR - 144, rowYs[i] - 9, bw, 18], P.coral, P.orange, {
        dir: 'x',
        line: P.coral,
        st: 1,
        a: tRes * 0.58,
        glow: 6,
        main: false,
      });
    }
    g.tex(`\\vdots`, rL + 196, rowYs[4] - 2, 22, 'formula', {color: P.coral, a: tRes * 0.72});
  }

  // Lower condensation stage: zoomRibbon from residual vector -> z^T z -> J(θ)
  if (tZtz > 0.01) {
    g.zoomRibbon([rL + 40, rR - 40, botY + 14], [760, 1160, 580], P.coral, {
      fill2: P.purple,
      line: P.coral,
      st: 1.6,
      a: tZtz * 0.78,
      fillAlpha: 0.16,
      t: tZtz,
      glow: 8,
      main: true,
    });
    g.tex(`\\textcolor{${P.gloss}}{z^T z = \\sum_{i=1}^{m} z_i^2}`, 960, 616, 30, 'formula', {a: tZtz});
  }

  // Unified master vectorized cost formula
  if (wCost > 0.005) {
    g.tex(`J(\\textcolor{${P.gold}}{\\theta}) = \\frac{1}{2}(\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{\\theta} - \\textcolor{${P.green}}{y})^T(\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{\\theta} - \\textcolor{${P.green}}{y})`, 960, 728, 44, 'formula', {a: clamp(tCost * 1.4), write: wCost, glow: 12});
  }

  // Clean bottom bilingual anchor
  const anchorA = clamp(tAll * 0.5 + tCost * 0.5);
  if (anchorA > 0.01) {
    const [aPred, aCost] = crossfade(tCost);
    bilingualAnchor(g, 'Vectorized Predictions Xθ', '单次矩阵乘法全量预测', 960, 828, tAll * aPred, {size: 24, enColor: P.green});
    bilingualAnchor(g, 'Vectorized Least-Squares Cost', '向量化最小二乘代价函数', 960, 828, tCost * aCost, {size: 24, enColor: P.gold});
  }
}

// ===========================================================================
// s03 · l02_53_expand_quadratic_four_terms (2125f)
// Transpose reversal -> FOIL cross-multiplication arcs -> 4 terms -> y^T y vanishes -> middle 1×1 scalars equal.
// ===========================================================================
function expandQuadraticFourTerms(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.45);
  const tRev = on(b, 'revRule', 40);
  const wTrans = on(b, 'transpose', 48);
  const tTrans = on(b, 'transpose', 36);
  const tFoil = on(b, 'focus', 48);
  const t1 = on(b, 'term1', 42);
  const t2 = on(b, 'term2', 42);
  const t3 = on(b, 'term3', 42);
  const t4 = on(b, 'term4', 42);
  const tVan = on(b, 'vanish4', 46);
  const tEq = on(b, 'equalMid', 46);
  const wEq = on(b, 'equalMid', 44);

  // Subtle geometric structural spine (framing the derivation stage cleanly without boxes)
  const stageTop = 104;
  const stageBot = 770;
  g.line([210, stageTop, 1710, stageTop], P.axis, 1.2, intro * 0.28, false, true);
  g.line([210, stageBot, 1710, stageBot], P.axis, 1.2, intro * 0.28, false, true);

  // Row 1 (y = 166): Starting quadratic form
  const dimTop = mix(1, 0.56, tTrans);
  g.tex(`J(\\textcolor{${P.gold}}{\\theta}) = \\frac{1}{2}(\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{\\theta} - \\textcolor{${P.green}}{y})^T(\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{\\theta} - \\textcolor{${P.green}}{y})`, 960, 166, 38, 'formula', {a: intro * dimTop});

  // Transpose reversal helper identity on right margin
  if (tRev > 0.01) {
    const revA = tRev * mix(1, 0.42, tFoil);
    g.tex(`(AB)^T = B^T A^T`, 1605, 240, 26, 'formula', {color: P.purple, a: revA, glow: 6});
    g.bezier([1470, 240], [1375, 240], [1345, 286], [1268, 294], P.purple, {
      st: 1.8,
      a: revA * 0.72,
      t: tRev,
      arrow: true,
      dashed: true,
    });
  }

  // Row 2 (y = 294): Reversed transpose factorization
  const dimMid = mix(1, 0.62, tFoil);
  if (wTrans > 0.005) {
    g.tex(`= \\frac{1}{2}\\left(\\textcolor{${P.gold}}{\\theta^T}\\textcolor{${P.cyan}}{X^T} - \\textcolor{${P.green}}{y^T}\\right)\\left(\\textcolor{${P.cyan}}{X}\\textcolor{${P.gold}}{\\theta} - \\textcolor{${P.green}}{y}\\right)`, 960, 294, 40, 'formula', {a: clamp(tTrans * 1.4) * dimMid, write: wTrans, glow: 8});
  }

  // FOIL Distribution Bezier Arcs from Row 2 factors down to the 4 expanded terms (y = 334..476)
  if (tFoil > 0.01) {
    const a1 = clamp(tFoil * 0.45 + t1 * 0.55) * mix(1, 0.42, tEq);
    const a2 = clamp(tFoil * 0.35 + t2 * 0.65) * mix(1, 0.52, tEq);
    const a3 = clamp(tFoil * 0.35 + t3 * 0.65) * mix(1, 0.52, tEq);
    const a4 = clamp(tFoil * 0.35 + t4 * 0.65) * mix(1, 0.20, tVan);

    // Term 1: θ^T X^T · Xθ -> gold arc landing dead-center on term 1
    g.bezier([848, 336], [790, 404], [760, 412], [748, 474], P.gold, {st: 2.6, a: a1, t: clamp(tFoil * 0.5 + t1 * 0.5), arrow: true, glow: 8, main: true});
    // Term 2: θ^T X^T · (-y) -> cyan arc landing dead-center on term 2
    g.bezier([872, 336], [912, 400], [952, 416], [964, 474], P.cyan, {st: 2.4, a: a2, t: clamp(tFoil * 0.4 + t2 * 0.6), arrow: true, glow: 6, main: true});
    // Term 3: (-y^T) · Xθ -> green arc landing dead-center on term 3
    g.bezier([988, 336], [1052, 400], [1110, 416], [1142, 474], P.green, {st: 2.4, a: a3, t: clamp(tFoil * 0.4 + t3 * 0.6), arrow: true, glow: 6, main: true});
    // Term 4: (-y^T) · (-y) -> muted dashed arc landing dead-center on term 4
    g.bezier([1004, 336], [1146, 394], [1252, 410], [1282, 474], P.gloss, {st: 2.0, a: a4, t: clamp(tFoil * 0.4 + t4 * 0.6), arrow: true, dashed: true, main: true});
  }

  // Row 3 (y = 516): Unified single-call 4-term expanded equation with smooth crossfade for vanishing y^T y
  const [bA, dA] = crossfade(tVan);
  if (tFoil > 0.005) {
    g.tex(`= \\frac{1}{2}\\Big(\\,\\textcolor{${P.gold}}{\\theta^T X^T X \\theta} \\;-\\; \\textcolor{${P.cyan}}{\\theta^T X^T y} \\;-\\; \\textcolor{${P.green}}{y^T X \\theta} \\;+\\; \\textcolor{${P.white}}{y^T y}\\,\\Big)`, 960, 516, 38, 'formula', {a: tFoil * bA, write: tFoil, glow: 8});
    g.tex(`= \\frac{1}{2}\\Big(\\,\\textcolor{${P.gold}}{\\theta^T X^T X \\theta} \\;-\\; \\textcolor{${P.cyan}}{\\theta^T X^T y} \\;-\\; \\textcolor{${P.green}}{y^T X \\theta} \\;+\\; \\textcolor{${P.axis}}{y^T y}\\,\\Big)`, 960, 516, 38, 'formula', {a: tFoil * dA, glow: 4});
  }

  // Measure full expanded equation width so strikeout & middle-term bracket land with exact pixel precision
  const fullW = measureTex(`= \\frac{1}{2}\\Big(\\,\\theta^T X^T X \\theta \\;-\\; \\theta^T X^T y \\;-\\; y^T X \\theta \\;+\\; y^T y\\,\\Big)`, 38).width;
  const eqLeft = 960 - fullW * 0.5;
  const eqRight = 960 + fullW * 0.5;

  // Animated diagonal coral strikeout tightly over ONLY the 4th term (y^T y) + derivative = 0 note
  if (tVan > 0.01) {
    const s0x = eqRight - 88;
    const s1x = eqRight - 22;
    const sx = mix(s0x, s1x, tVan);
    const sy = mix(538, 494, tVan);
    g.line([s0x, 538, sx, sy], P.coral, 3.2, tVan * 0.92, false, false, false, 8);
    g.tex(`\\nabla_\\theta(\\textcolor{${P.axis}}{y^T y}) = \\textcolor{${P.coral}}{0}`, (s0x + s1x) * 0.5 + 8, 596, 25, 'formula', {a: tVan});
  }

  // Middle two terms (θ^T X^T y & y^T X θ) golden double-arrow bridge & 1×1 scalar equality proof
  if (tEq > 0.01) {
    const mid1X = eqLeft + fullW * 0.455;
    const mid2X = eqLeft + fullW * 0.695;
    const midC = (mid1X + mid2X) * 0.5;
    // Double-headed curved golden arc beneath the two middle terms
    g.bezier([mid1X, 558], [mid1X + 24, 628], [mid2X - 24, 628], [mid2X, 558], P.gold, {
      st: 3.0,
      a: tEq,
      t: tEq,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.bezier([mid2X, 558], [mid2X - 24, 628], [mid1X + 24, 628], [mid1X, 558], P.gold, {
      st: 3.0,
      a: tEq,
      t: tEq,
      arrow: true,
      glow: 12,
    });
    if (wEq > 0.005) {
      g.tex(`(\\textcolor{${P.cyan}}{\\theta^T X^T y})^T = \\textcolor{${P.green}}{y^T X \\theta} \\in \\mathbb{R}^{1 \\times 1}`, midC, 686, 33, 'formula', {a: clamp(tEq * 1.4), write: wEq, glow: 10});
    }
  }

  // Subtle bottom bilingual anchor
  const [aExpand, aScalar] = crossfade(tEq);
  if (tFoil > 0.01) {
    bilingualAnchor(g, 'Four Expanded Quadratic Terms', '二次型四项逐一展开', 960, 822, tFoil * aExpand, {size: 24, enColor: P.gold});
    bilingualAnchor(g, '1×1 Scalar Transpose Equality', '标量互为转置严格相等', 960, 822, tEq * aScalar, {size: 24, enColor: P.gold});
  }
}

// ===========================================================================
// s04 · l02_54_four_line_trace_derivative (2492f) — SCHOLARLY WARM PAPER CARD #3
// Showcase PNG #1: #F2F1EC archival paper sheet with 4-line matrix trace derivation
// ending in ∇_θ J(θ) = X^T X θ - X^T y. Attribution: Ma & Ng, CS229 Notes §1.2.2.
// ===========================================================================
function fourLineTraceDerivative(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.003, ampY: 1.2});
  const intro = b.intro(0.55);
  const wL1 = on(b, 'line1', 48);
  const tL1 = on(b, 'line1', 36);
  const wL2 = on(b, 'cycQuad', 48);
  const tL2 = on(b, 'cycQuad', 36);
  const wL3 = on(b, 'focus', 48);
  const tL3 = on(b, 'focus', 36);
  const tLin = on(b, 'linTerm', 40);
  const tTrAB = on(b, 'trAB', 44);
  const tCanc = on(b, 'cancel2', 42);
  const wL4 = on(b, 'finalGrad', 48);
  const tL4 = on(b, 'finalGrad', 36);

  // Archival warm paper sheet (#F2F1EC with 1px #C8C6BE border; width 86.25%, height 84.7%, bottom y = 830)
  const px = 132;
  const py = 76;
  const pw = 1656;
  const ph = 754;
  g.paper([px, py, pw, ph], intro);

  // High-contrast ink palette on #F2F1EC (ZERO white/yellow text on paper!)
  const ink = P.bg; // #000000 razor-sharp primary ink
  const muted = P.axis; // #666666 archival notes & hairlines
  const colX = P.blue; // #29ABCA crisp teal-blue for X
  const colTh = P.orange; // #F25C3B rich vermilion for θ
  const colY = P.green; // #2EC492 crisp emerald for y & final gradient
  const colTr = P.magenta; // #DF5296 crisp scholarly magenta for tr(·)

  // Delicate archival header, column divider & footer hairlines inside margins
  const colDivX = 1286;
  g.line([px + 68, py + 54, px + pw - 68, py + 54], muted, 1.2, intro * 0.45);
  g.line([colDivX, py + 82, colDivX, py + ph - 74], muted, 1.1, intro * 0.28, false, false, true);
  g.line([px + 68, py + ph - 58, px + pw - 68, py + ph - 58], muted, 1.2, intro * 0.45);

  // Archival top-left running monograph locator & bottom-right attribution (role: 'source')
  g.text('Section 1.2.2  ·  Matrix-Trace Derivation of the Gradient', px + 72, py + 32, 20, 'source', {
    color: muted,
    a: intro * 0.9,
    align: 'left',
  });
  g.text('Stanford CS229', px + pw - 72, py + 32, 20, 'source', {
    color: muted,
    a: intro * 0.85,
    align: 'right',
  });
  g.text('Ma & Ng, CS229 Notes §1.2.2', px + pw - 72, py + ph - 30, 20, 'source', {
    color: muted,
    a: intro * 0.92,
    align: 'right',
  });

  // Step index markers on far left margin (subtle archival numbering 1..4)
  const eqX = px + 92;
  const noteX = colDivX + 34;
  const y1 = 212;
  const y2 = 342;
  const y3 = 480;
  const y4 = 642;

  // --- LINE 1: Wrap scalar in tr(·) ---
  const l1Dim = mix(1, 0.72, tL4);
  if (wL1 > 0.005) {
    g.text('(1)', px + 46, y1, 21, 'number', {color: muted, a: tL1 * 0.85, align: 'center'});
    g.tex(`\\nabla_{\\textcolor{${colTh}}{\\theta}} J(\\textcolor{${colTh}}{\\theta}) = \\frac{1}{2}\\nabla_{\\textcolor{${colTh}}{\\theta}}\\textcolor{${colTr}}{\\operatorname{tr}}\\!\\left(\\textcolor{${colTh}}{\\theta}^T \\textcolor{${colX}}{X}^T \\textcolor{${colX}}{X}\\textcolor{${colTh}}{\\theta} - 2\\,\\textcolor{${colTh}}{\\theta}^T \\textcolor{${colX}}{X}^T \\textcolor{${colY}}{y} + y^T y\\right)`, eqX, y1, 29, 'formula', {color: ink, a: clamp(tL1 * 1.4) * l1Dim, align: 'left', write: wL1});
    // Right scholarly margin identity
    g.tex(`a \\in \\mathbb{R} \\;\\Rightarrow\\; a = \\textcolor{${colTr}}{\\operatorname{tr}}(a)`, noteX, y1 - 14, 23, 'formula', {color: ink, a: tL1 * 0.88, align: 'left'});
    g.text('实数标量套迹值不变', noteX, y1 + 22, 20, 'gloss', {color: muted, a: tL1 * 0.92, align: 'left'});
  }

  // --- LINE 2: Cyclic permutation tr(ABC) = tr(CAB) ---
  const l2Dim = mix(1, 0.72, tL4);
  if (wL2 > 0.005) {
    g.text('(2)', px + 46, y2, 21, 'number', {color: muted, a: tL2 * 0.85, align: 'center'});
    g.tex(`= \\frac{1}{2}\\nabla_{\\textcolor{${colTh}}{\\theta}}\\Big[\\,\\textcolor{${colTr}}{\\operatorname{tr}}(\\textcolor{${colTh}}{\\theta}\\textcolor{${colTh}}{\\theta}^T \\textcolor{${colX}}{X}^T \\textcolor{${colX}}{X}) - 2\\,\\textcolor{${colTr}}{\\operatorname{tr}}(\\textcolor{${colTh}}{\\theta}\\textcolor{${colY}}{y}^T \\textcolor{${colX}}{X})\\,\\Big]`, eqX + 100, y2, 30, 'formula', {color: ink, a: clamp(tL2 * 1.4) * l2Dim, align: 'left', write: wL2});
    // Right scholarly margin note
    g.tex(`\\textcolor{${colTr}}{\\operatorname{tr}}(ABC) = \\textcolor{${colTr}}{\\operatorname{tr}}(CAB)`, noteX, y2 - 14, 23, 'formula', {color: ink, a: tL2 * 0.88, align: 'left'});
    g.text('循环置换 · 常数项求导归 0', noteX, y2 + 22, 20, 'gloss', {color: muted, a: tL2 * 0.92, align: 'left'});
  }

  // --- LINE 3: Apply trace derivatives (symmetric quadratic + linear tr(AB)) ---
  const l3Dim = mix(1, 0.78, tL4);
  if (wL3 > 0.005) {
    g.text('(3)', px + 46, y3, 21, 'number', {color: muted, a: tL3 * 0.85, align: 'center'});
    g.tex(`= \\frac{1}{2}\\Big(\\,2\\,\\textcolor{${colX}}{X^T X}\\textcolor{${colTh}}{\\theta} \\;-\\; 2\\,\\textcolor{${colX}}{X^T}\\textcolor{${colY}}{y}\\,\\Big)`, eqX + 100, y3, 35, 'formula', {color: ink, a: clamp(tL3 * 1.4) * l3Dim, align: 'left', write: wL3});

    // Right margin: two identities staggered by focus (quadratic symmetric) & trAB (linear tr(AB))
    g.tex(`\\textcolor{${colX}}{X^T X} = (\\textcolor{${colX}}{X^T X})^T`, noteX, y3 - 26, 23, 'formula', {color: ink, a: tL3 * 0.9, align: 'left'});
    g.text('对称矩阵合并为 2 倍', noteX, y3 + 6, 20, 'gloss', {color: muted, a: tL3 * 0.92, align: 'left'});

    if (tLin > 0.01 || tTrAB > 0.01) {
      const linA = clamp(tLin * 0.35 + tTrAB * 0.65);
      g.tex(`\\nabla_A \\textcolor{${colTr}}{\\operatorname{tr}}(AB) = B^T`, noteX, y3 + 52, 23, 'formula', {color: ink, a: linA * 0.92, align: 'left'});
      g.text('线性项迹导数得负 2 倍', noteX, y3 + 84, 20, 'gloss', {color: muted, a: linA * 0.92, align: 'left'});
    }
  }

  // Animated vermilion cancellation strokes precisely over denominator 2 and the two 2 coefficients
  if (tCanc > 0.01) {
    const slash = (cx: number, cy: number, r: number) => {
      const dx = mix(-r, r, tCanc);
      const dy = mix(r, -r, tCanc);
      g.line([cx - r, cy + r, cx + dx, cy + dy], P.coral, 2.8, tCanc * 0.94);
    };
    slash(eqX + 158, y3 + 17, 13); // denominator 2 of 1/2
    slash(eqX + 207, y3 + 1, 13); // first 2 before X^T X θ
    slash(eqX + 392, y3 + 1, 13); // second 2 before X^T y
  }

  // --- LINE 4: Final Closed-Form Gradient (highlighted with classic emerald textbook double-rule) ---
  if (wL4 > 0.005) {
    g.text('(4)', px + 46, y4, 21, 'number', {color: colY, a: tL4, align: 'center', weight: 700});
    g.tex(`\\nabla_{\\textcolor{${colTh}}{\\theta}} J(\\textcolor{${colTh}}{\\theta}) \\;=\\; \\textcolor{${colX}}{X^T X}\\,\\textcolor{${colTh}}{\\theta} \\;-\\; \\textcolor{${colX}}{X^T}\\textcolor{${colY}}{y}`, eqX, y4, 42, 'formula', {color: ink, a: clamp(tL4 * 1.4), align: 'left', write: wL4});
    const fw = measureTex(`\\nabla_{\\theta} J(\\theta) \\;=\\; X^T X\\,\\theta \\;-\\; X^T y`, 42).width;
    // Classic monograph emerald double underline beneath the final conclusion
    const uEnd = mix(eqX, eqX + fw, tL4);
    g.line([eqX, y4 + 44, uEnd, y4 + 44], colY, 3.0, tL4 * 0.95);
    g.line([eqX, y4 + 52, uEnd, y4 + 52], colY, 1.4, tL4 * 0.65);

    // Subtle right-side conclusion summary
    g.text('Closed-Form Gradient', noteX, y4 - 12, 22, 'anchor', {color: colY, a: tL4, align: 'left', weight: 700});
    g.text('因子 2 相消 · 梯度闭式凝结', noteX, y4 + 22, 20, 'gloss', {color: ink, a: tL4 * 0.85, align: 'left'});
  }

  // Bottom-left paper footer bilingual synthesis
  if (tL4 > 0.01) {
    g.text('Trace Operator · Four-Line Matrix Derivative', px + 72, py + ph - 30, 20, 'source', {
      color: muted,
      a: tL4 * 0.9,
      align: 'left',
    });
  }
}

// ===========================================================================
// s05 · l02_55_normal_equations_closed_form (1849f) — 3D Convex Bowl One-Step Leap
// ∇_θ J(θ) = 0 -> X^T X θ = X^T y -> θ* = (X^T X)^{-1} X^T y + golden arc leaping to bowl minimum!
// ===========================================================================
function normalEquationsClosedForm(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.45);
  const tZero = on(b, 'setZero', 36);
  const wNorm = on(b, 'normEq', 44);
  const tNorm = on(b, 'normEq', 36);
  const tInv = on(b, 'invertible', 44);
  const tFocus = on(b, 'focus', 44);
  const wClosed = on(b, 'closedForm', 48);
  const tClosed = on(b, 'closedForm', 36);
  const tNoIter = on(b, 'noIter', 44);
  const tLeap = on(b, 'oneLeap', 68);

  // --- Upper Algebra Stage (y = 112..320) ---
  const row1Y = 148;
  const dimRow1 = mix(1, 0.58, tClosed);
  g.tex(`\\nabla_{\\textcolor{${P.gold}}{\\theta}} J(\\textcolor{${P.gold}}{\\theta}) = \\vec{0}`, 520, row1Y, 38, 'formula', {a: clamp(intro * 0.6 + tZero * 0.4) * dimRow1});

  if (tNorm > 0.01) {
    g.line([744, row1Y, 856, row1Y], P.gold, 2.8, tNorm * dimRow1, true, false, false, 8);
  }
  if (wNorm > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{X^T X}\\,\\textcolor{${P.gold}}{\\theta} = \\textcolor{${P.cyan}}{X^T}\\textcolor{${P.green}}{y}`, 1150, row1Y, 44, 'formula', {a: clamp(tNorm * 1.4) * dimRow1, write: wNorm, glow: 10});
  }

  // Invertible square matrix callout gently illuminating between row 1 & row 2
  if (tInv > 0.01) {
    const invA = tInv * mix(1, 0.52, tLeap);
    g.tex(`\\textcolor{${P.cyan}}{X^T X} \\in \\mathbb{R}^{(n+1)\\times(n+1)}`, 300, 272, 26, 'formula', {a: invA});
    bilingualAnchor(g, 'Invertible Square Matrix', '可逆方阵左乘求逆', 300, 320, tFocus * mix(1, 0.45, tLeap), {size: 20, enColor: P.lightCyan});
  }

  // Centerpiece Closed-Form Solution (y = 266)
  if (wClosed > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta^*} = (\\textcolor{${P.cyan}}{X^T X})^{-1} \\textcolor{${P.cyan}}{X^T} \\textcolor{${P.green}}{y}`, 980, 266, 50, 'formula', {a: clamp(tClosed * 1.4), write: wClosed, glow: 14});
  }
  // Delicate horizontal divider separating algebra & 3D bowl stage
  g.line([260, 344, 1660, 344], P.axis, 1.2, intro * 0.28, false, true);

  // --- Lower 3D Convex Quadratic Loss Bowl (cinema3d.ts, cx = 960, cy = 556) ---
  const yaw = -0.58 + 0.16 * Math.sin(b.frame * 0.0022);
  const cam = makeCam3D({
    yaw,
    pitch: 0.42,
    dist: 6.8,
    cx: 960,
    cy: 556,
    scale: 740,
    target: [0, 0, 0.74],
  });

  // Base floor contour grid & 3D axes
  const bowlA = clamp(intro * 0.65 + tNorm * 0.35);
  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    z: 0,
    stepX: 0.62,
    stepY: 0.62,
    color: P.blue,
    borderColor: P.cyan,
    a: bowlA * 0.22,
    borderAlpha: bowlA * 0.55,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.6, 1.6],
    yRange: [-1.6, 1.6],
    zRange: [0, 2.2],
    origin: [-1.55, -1.55, 0],
    ticks: 4,
    color: P.gloss,
    a: bowlA * 0.55,
    st: 1.8,
    main: true,
  });

  // Concentric contour ellipses on the z=0 base floor
  for (let k = 1; k <= 3; k++) {
    drawContour3D(g, cam, 0.48 * k, 0.58 * k, 0.01, P.cyan, {a: bowlA * (0.36 - k * 0.06), st: 1.4});
  }

  // Painter-sorted luminous 3D convex bowl surface
  drawSurface3D(g, cam, (u, v) => convexBowlZ(u, v), [-1.6, 1.6], [-1.6, 1.6], {
    nu: 20,
    nv: 20,
    color: P.blue,
    color2: P.purple,
    wireColor: P.lightCyan,
    wireSt: 0.75,
    a: bowlA * 0.52,
    shadeStrength: 0.52,
    yMaxScreen: 862,
    main: true,
  });

  // Faint multi-step iterative GD staircase (dimmed as "no iterations" plays)
  const gdA = bowlA * mix(0.68, 0.24, tNoIter);
  drawCurve3D(g, cam, BGD_PTS, P.cyan, {st: 2.4, a: gdA, dashed: true, glow: 6});

  // Starting point & global minimum marker
  const pStart = cam.project(BGD_PTS[0]);
  const pMin = cam.project([0, 0, convexBowlZ(0, 0) + 0.03]);
  if (pStart.visible) {
    drawGlowDot(g, pStart.x, pStart.y, 7.2, P.coral, {a: bowlA, glow: 10});
    g.tex(`\\theta^{(0)}`, pStart.x - 42, pStart.y - 24, 24, 'formula', {color: P.coral, a: bowlA * 0.9});
  }

  // Golden exact one-step leap arc directly from θ^{(0)} over the bowl straight into θ*
  if (tLeap > 0.01) {
    const leapPts = normalLeapArc(tLeap, 42);
    drawCurve3D(g, cam, leapPts, P.gold, {st: 4.4, a: clamp(tLeap * 1.4), glow: 16, main: true});
    const headPt = cam.project(leapPts[leapPts.length - 1]);
    if (headPt.visible) {
      drawGlowDot(g, headPt.x, headPt.y, 9.5, P.gold, {a: clamp(tLeap * 1.5), glow: 18});
    }
  }

  // Exact global optimum glow & expanding ripple rings upon landing
  if (pMin.visible) {
    const landT = ease((tLeap - 0.82) / 0.18);
    drawGlowDot(g, pMin.x, pMin.y, mix(6.5, 10.5, landT), P.gold, {a: clamp(bowlA * 0.7 + landT * 0.3), glow: 16});
    if (landT > 0.01) {
      drawRing(g, pMin.x, pMin.y, 16 + landT * 36, P.gold, {st: 2.4, a: (1 - landT * 0.6) * 0.85, glow: 10});
      g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, pMin.x + 34, pMin.y - 24, 30, 'formula', {a: landT, glow: 10});
    }
  }

  // Clean side floating callouts (ample breathing space on left & right of 3D bowl)
  if (tNoIter > 0.01) {
    bilingualAnchor(g, 'No α · No Iterations', '免调学习率 · 零迭代', 278, 566, tNoIter, {size: 23, enColor: P.cyan});
  }
  if (tLeap > 0.05) {
    const la = ease(tLeap / 0.4);
    bilingualAnchor(g, 'Exact One-Step Leap', '一步直达碗底最优', 1640, 566, la, {size: 23, enColor: P.gold});
  }
  bilingualAnchor(g, 'Normal Equations Closed-Form', '正规方程解析闭式解', 960, 842, tClosed, {size: 23, enColor: P.gold});
}

// ===========================================================================
// s06 · l02_56_column_space_projection_3d (2525f) — FLAGSHIP 3D SHOWCASE #3
// Showcase PNG #2: R^m column space col(X) spanned by x1, x2; green y hovering above;
// emerald projection yHat = Xθ in plane; coral perpendicular e = y - Xθ; golden 3D right-angle!
// ===========================================================================
function columnSpaceProjection3D(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.4});
  const intro = b.intro(0.5);
  const tWhy = on(b, 'whyNormal', 40);
  const tView = on(b, 'view3d', 52);
  const tCol = on(b, 'colSpace', 56);
  const tColLbl = on(b, 'colLabel', 42);
  const tY = on(b, 'vecY', 56);
  const tFocus = on(b, 'focus', 44);
  const wRew = on(b, 'rewriteEq', 48);
  const tRew = on(b, 'rewriteEq', 36);
  const tRes = on(b, 'residE', 56);
  const tPerp = on(b, 'perpMark', 46);
  const tProj = on(b, 'projOpt', 52);
  const tNormM = on(b, 'normalMeaning', 44);

  // Subtle top question hook before 3D plane dominates (crossfades cleanly out once rewriteEq arrives)
  if (tWhy > 0.01) {
    const whyA = tWhy * (1 - tRew);
    if (whyA > 0.01) {
      bilingualAnchor(g, 'Why "Normal" Equations?', '为何叫作「正规 / 法向」方程', 960, 86, whyA, {size: 27, enColor: P.gold});
    }
  }

  // Flagship 3D perspective camera gently orbiting around the subspace plane
  const orbitPhase = (b.frame / 60) * 0.14;
  const cam = makeCam3D({
    yaw: -0.68 + 0.14 * Math.sin(orbitPhase),
    pitch: 0.21 + 0.02 * Math.cos(orbitPhase * 0.8),
    dist: 7.6,
    cx: 960,
    cy: 382,
    scale: 1400,
    target: [0.22, 0.16, 0.56],
  });

  const planeA = clamp(intro * 0.4 + tView * 0.6);

  // 1) Translucent glowing cyan-blue column-space plane col(X) at z = 0
  drawSurface3D(g, cam, () => 0, [-2.15, 2.35], [-1.85, 2.05], {
    nu: 14,
    nv: 14,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    wireSt: 0.75,
    a: planeA * 0.28,
    shadeStrength: 0.35,
    yMaxScreen: 760,
    main: true,
  });
  drawGrid3D(g, cam, {
    xRange: [-2.15, 2.35],
    yRange: [-1.85, 2.05],
    z: 0,
    stepX: 0.75,
    stepY: 0.65,
    color: P.blue,
    borderColor: P.cyan,
    a: planeA * 0.26,
    borderAlpha: planeA * 0.92,
    st: 1.5,
    main: true,
  });

  // Subspace label anchored cleanly in open black space below front-left border of plane
  const cornerP = cam.project([-2.1, -1.65, 0]);
  if (cornerP.visible && tColLbl > 0.01) {
    g.tex(`\\textcolor{${P.lightCyan}}{\\operatorname{col}(X) \\subset \\mathbb{R}^m}`, cornerP.x - 175, Math.min(706, cornerP.y + 42), 32, 'formula', {a: tColLbl, glow: 8});
  }

  // Origin glow dot
  const pO = cam.project(COLSPACE_3D.origin);
  if (pO.visible) {
    drawGlowDot(g, pO.x, pO.y, 6.2, P.white, {a: planeA, glow: 8});
  }

  // 2) Column basis vectors x_1, x_2 in bright cyan
  const pX1 = drawVec3D(g, cam, COLSPACE_3D.origin, COLSPACE_3D.x1, P.cyan, {
    t: clamp(intro * 0.35 + tCol * 0.65),
    st: 4.4,
    a: planeA,
    glow: 12,
    tipDot: true,
  });
  const pX2 = drawVec3D(g, cam, COLSPACE_3D.origin, COLSPACE_3D.x2, P.cyan, {
    t: clamp(intro * 0.35 + tCol * 0.65),
    st: 4.4,
    a: planeA,
    glow: 12,
    tipDot: true,
  });
  if (pX1 && tCol > 0.35) {
    const la = ease((tCol - 0.35) / 0.65);
    g.tex(`\\textcolor{${P.cyan}}{x_1}`, pX1[0] + 30, pX1[1] - 18, 30, 'formula', {a: la, glow: 8});
  }
  if (pX2 && tCol > 0.35) {
    const la = ease((tCol - 0.35) / 0.65);
    g.tex(`\\textcolor{${P.cyan}}{x_2}`, pX2[0] - 42, pX2[1] - 6, 30, 'formula', {a: la, glow: 8});
  }

  // Faint translucent projection curtain polygon (origin -> yHat -> yTrue) for rich 3D depth
  const pHat = cam.project(COLSPACE_3D.yHat);
  const pTrue = cam.project(COLSPACE_3D.yTrue);
  if (pO.visible && pHat.visible && pTrue.visible && tRes > 0.01) {
    g.poly(
      [
        [pO.x, pO.y],
        [pHat.x, pHat.y],
        [pTrue.x, pTrue.y],
      ],
      {fill: P.green, fill2: P.coral, a: tRes * 0.14, fillAlpha: 1, main: false},
    );
  }

  // 3) Optimal orthogonal projection shadow yHat = Xθ sweeping cleanly across the plane
  const hatGrow = clamp(tCol * 0.55 + tProj * 0.45);
  const pHatTip = drawVec3D(g, cam, COLSPACE_3D.origin, COLSPACE_3D.yHat, P.green, {
    t: hatGrow,
    st: 4.6,
    a: clamp(tCol * 0.75 + tProj * 0.25),
    glow: 12,
    tipDot: true,
  });
  if (pHatTip && tCol > 0.45) {
    const ha = ease((tCol - 0.45) / 0.55);
    g.tex(`\\textcolor{${P.green}}{\\hat{y} = X\\theta}`, pHatTip[0] + 46, pHatTip[1] + 40, 31, 'formula', {a: ha, glow: 8});
  }

  // 4) True target vector y shooting diagonally up-right above the plane in emerald green
  const pYTip = drawVec3D(g, cam, COLSPACE_3D.origin, COLSPACE_3D.yTrue, P.green, {
    t: tY,
    st: 5.0,
    a: tY,
    glow: 16,
    tipDot: true,
  });
  if (pYTip && tY > 0.35) {
    const ya = ease((tY - 0.35) / 0.65);
    g.tex(`\\textcolor{${P.green}}{y}`, pYTip[0] + 22, pYTip[1] - 26, 38, 'formula', {a: ya, glow: 12});
  }

  // 5) Faint oblique non-optimal candidate segments (visible briefly during projOpt to prove shortest = perpendicular!)
  const obA = windowAt(b, 2040, 2380, 34, 48);
  if (obA > 0.01) {
    drawVec3D(g, cam, COLSPACE_3D.obliqueA, COLSPACE_3D.yTrue, P.gloss, {st: 1.8, a: obA * 0.52, arrow: false, dashed: true, main: false});
    drawVec3D(g, cam, COLSPACE_3D.obliqueB, COLSPACE_3D.yTrue, P.gloss, {st: 1.8, a: obA * 0.52, arrow: false, dashed: true, main: false});
  }

  // 6) Coral perpendicular residual vector e = y - Xθ dropping straight vertically to foot yHat
  if (tRes > 0.01) {
    drawVec3D(g, cam, COLSPACE_3D.yHat, COLSPACE_3D.yTrue, P.coral, {
      t: tRes,
      st: 4.8,
      a: tRes,
      arrow: true,
      glow: 16,
      main: true,
    });
    const pMidE = cam.project([COLSPACE_3D.yHat[0], COLSPACE_3D.yHat[1], COLSPACE_3D.yTrue[2] * 0.52]);
    if (pMidE.visible) {
      g.tex(`\\textcolor{${P.coral}}{e = y - X\\theta}`, pMidE.x + 150, pMidE.y - 6, 32, 'formula', {a: tRes, glow: 10});
    }
  }

  // 7) Iconic 3D Golden Right-Angle Square nested cleanly inside the (O, yHat, yTrue) triangle!
  if (tPerp > 0.01) {
    const [ox, oy] = COLSPACE_3D.origin;
    const [hx, hy] = COLSPACE_3D.yHat;
    const vx = ox - hx;
    const vy = oy - hy;
    const vLen = Math.hypot(vx, vy) || 1;
    // Unit direction from yHat back toward Origin (inside the projection triangle)
    const rdx = (vx / vLen) * 0.34;
    const rdy = (vy / vLen) * 0.34;
    const tdx = (-vy / vLen) * 0.30;
    const tdy = (vx / vLen) * 0.30;
    const dz = 0.34;

    const sq1: Vec3[] = [
      [hx, hy, 0],
      [hx + rdx, hy + rdy, 0],
      [hx + rdx, hy + rdy, dz],
      [hx, hy, dz],
    ];
    const sq2: Vec3[] = [
      [hx, hy, 0],
      [hx + tdx, hy + tdy, 0],
      [hx + tdx, hy + tdy, dz],
      [hx, hy, dz],
    ];
    const projSq = (verts: Vec3[]): Point[] | null => {
      const out: Point[] = [];
      for (const v of verts) {
        const pr = cam.project(v);
        if (!pr.visible) return null;
        out.push([pr.x, pr.y]);
      }
      return out;
    };
    const pSq1 = projSq(sq1);
    const pSq2 = projSq(sq2);
    if (pSq1) {
      g.poly(pSq1, {fill: P.gold, line: P.gold, st: 3.0, a: tPerp, fillAlpha: 0.28, glow: 12, main: false});
    }
    if (pSq2) {
      g.poly(pSq2, {fill: P.gold, line: P.gold, st: 2.0, a: tPerp * 0.72, fillAlpha: 0.14, glow: 8, main: false});
    }
  }

  // 8) Bottom unified master geometric equivalence formula (y = 772) + anchor (y = 842)
  if (wRew > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{X^T}(\\textcolor{${P.coral}}{X\\theta - y}) = 0 \\;\\iff\\; \\textcolor{${P.coral}}{e} \\perp \\textcolor{${P.lightCyan}}{\\operatorname{col}(X)}`, 960, 770, 40, 'formula', {a: clamp(tRew * 1.4), write: wRew, glow: 12});
  }
  const [aFocusLbl, aNormalLbl] = crossfade(tNormM);
  if (tFocus > 0.01) {
    bilingualAnchor(g, 'Column Space Projection', '列空间正交投影', 960, 842, tFocus * aFocusLbl, {size: 24, enColor: P.lightCyan});
  }
  if (tNormM > 0.01) {
    bilingualAnchor(g, 'Normal = Orthogonal (e ⊥ col(X))', '法向垂直 · 最短距离即正交投影', 960, 842, tNormM * aNormalLbl, {size: 24, enColor: P.gold});
  }
}

// ===========================================================================
// s07 · l02_57_singular_xtx_question (1629f + 180f Q#3 hold)
// Showcase PNG #3: Q#3 Hold Frame with #FFD43B countdown ring at (960, 831)!
// CRITICAL: Keep ALL artwork strictly y <= 745 so (960, 831) r=34 is 100% SPOTLESS!
// ===========================================================================
function singularXtxQuestion(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.3});
  const intro = b.intro(0.5);
  const tInsp = on(b, 'inspectInv', 40);
  const wForm = on(b, 'formula', 48);
  const tForm = on(b, 'formula', 36);
  const tFocus = on(b, 'focus', 48);
  const tTwo = on(b, 'twoCases', 44);
  const tSing = on(b, 'singular', 56);
  const tBowl = on(b, 'bowlSuspense', 52);

  // --- Top Center Spotlight Formula (y = 142) ---
  if (wForm > 0.005 || intro > 0.1) {
    const fa = Math.max(intro * 0.8, clamp(tForm * 1.4));
    const [aCyanInv, aCoralInv] = crossfade(tFocus);
    // Smooth color crossfade highlighting (X^T X)^{-1} from cyan -> glowing coral
    if (aCyanInv > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\theta} = \\textcolor{${P.cyan}}{(X^T X)^{-1}} \\textcolor{${P.cyan}}{X^T} \\textcolor{${P.green}}{y}`, 960, 142, 52, 'formula', {a: fa * aCyanInv, write: wForm > 0 ? wForm : 1, glow: 10});
    }
    if (aCoralInv > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{\\theta} = \\textcolor{${P.coral}}{(X^T X)^{-1}} \\textcolor{${P.cyan}}{X^T} \\textcolor{${P.green}}{y}`, 960, 142, 52, 'formula', {a: fa * aCoralInv, write: 1, glow: 14});
    }
  }

  // Crisp pulsing coral alert ellipse/halo cleanly framing (X^T X)^{-1} without grazing any glyph
  const invHaloX = 945;
  const invHaloY = 140;
  if (tInsp > 0.01 || tFocus > 0.01) {
    const ha = clamp(tInsp * 0.45 + tFocus * 0.55);
    const pulse = 1 + 0.035 * Math.sin(b.frame * 0.08);
    const rx = 108 * pulse;
    const ry = 54 * pulse;
    const ell: Point[] = [];
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      ell.push([invHaloX + Math.cos(th) * rx, invHaloY + Math.sin(th) * ry]);
    }
    g.path(ell, P.coral, 2.6, ha * 0.78, false, false, 12);
    if (tSing > 0.01) {
      const ell2: Point[] = [];
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI * 2;
        ell2.push([invHaloX + Math.cos(th) * (rx + 14), invHaloY + Math.sin(th) * (ry + 12)]);
      }
      g.path(ell2, P.coral, 1.4, tSing * 0.42, false, false, 8);
    }
  }
  g.line([220, 246, 1700, 246], P.axis, 1.2, intro * 0.28, false, true);

  // --- Left Stage (x = 160..840, y = 265..735): Determinant Gauge falling to 0 + 2 Mystery Slots ---
  const gx = 500;
  const gy = 486;
  const gr = 152;
  const gaugeA = clamp(intro * 0.35 + tFocus * 0.65);

  // Semicircular determinant track: left = 0 (π, coral), right = 1 (0, cyan)
  drawPartialArc(g, gx, gy, gr, Math.PI, Math.PI * 2, P.axis, {st: 4.0, a: gaugeA * 0.45, main: true});
  drawPartialArc(g, gx, gy, gr, Math.PI, Math.PI * 1.24, P.coral, {st: 6.0, a: gaugeA * 0.85, glow: 10});
  drawPartialArc(g, gx, gy, gr, Math.PI * 1.26, Math.PI * 2, P.cyan, {st: 4.5, a: gaugeA * 0.55});

  // Gauge ticks & end values
  for (let i = 0; i <= 4; i++) {
    const th = mix(Math.PI, Math.PI * 2, i / 4);
    g.line(
      [gx + Math.cos(th) * (gr - 10), gy + Math.sin(th) * (gr - 10), gx + Math.cos(th) * (gr + 8), gy + Math.sin(th) * (gr + 8)],
      i === 0 ? P.coral : P.gloss,
      2.2,
      gaugeA * 0.85,
    );
  }
  g.text('0', gx - gr - 26, gy + 4, 26, 'number', {color: P.coral, a: gaugeA, weight: 700});
  g.text('1', gx + gr + 24, gy + 4, 26, 'number', {color: P.cyan, a: gaugeA * 0.85});

  // Animated needle sweeping smoothly from 0.78 -> 0 as singular cue arrives
  const needleVal = mix(0.78, 0.0, tSing);
  const nAngle = mix(Math.PI, Math.PI * 2, needleVal);
  const nx = gx + Math.cos(nAngle) * (gr - 24);
  const ny = gy + Math.sin(nAngle) * (gr - 24);
  const [nCyan, nCoral] = crossfade(tSing);
  g.line([gx, gy, nx, ny], P.cyan, 4.4, gaugeA * nCyan, true, false, false, 10);
  g.line([gx, gy, nx, ny], P.coral, 4.8, gaugeA * nCoral, true, false, false, 14);
  drawGlowDot(g, gx, gy, 8.5, P.white, {a: gaugeA, glow: 8});

  // Determinant readout below gauge center (strictly y <= 576)
  const [detPosA, detZeroA] = crossfade(tSing);
  if (gaugeA > 0.01) {
    g.tex(`\\det(\\textcolor{${P.cyan}}{X^T X}) > 0`, gx, 560, 32, 'formula', {a: gaugeA * detPosA});
    g.tex(`\\det(\\textcolor{${P.coral}}{X^T X}) = \\textcolor{${P.coral}}{0}`, gx, 560, 34, 'formula', {a: gaugeA * detZeroA, glow: 10});
  }

  // Two concrete data-cause mystery slots cleanly placed at y = 638 & y = 696 (strictly y <= 735!)
  if (tTwo > 0.01) {
    g.line([250, 650, 750, 650], P.axis, 1.4, tTwo * 0.45, false, true, true);
    g.tex(`(1)\\;\\; \\textcolor{${P.gold}}{?} \\qquad\\qquad (2)\\;\\; \\textcolor{${P.gold}}{?}`, gx, 624, 32, 'formula', {a: tTwo, glow: 8});
    bilingualAnchor(g, 'Which Two Data Causes?', '哪两种数据状况导致奇异？', gx, 696, tTwo, {size: 23, enColor: P.gold});
  }

  // --- Right Stage (x = 1060..1760, y = 265..735): Ghosted 3D Loss Bowl in Suspense ---
  const bCam = makeCam3D({
    yaw: -0.58 + 0.14 * Math.sin(b.frame * 0.0028),
    pitch: 0.42,
    dist: 6.8,
    cx: 1410,
    cy: 452,
    scale: 680,
    target: [0, 0, 0.72],
  });
  const bowlA = clamp(intro * 0.40 + tBowl * 0.60);

  drawGrid3D(g, bCam, {
    xRange: [-1.6, 1.6],
    yRange: [-1.6, 1.6],
    z: 0,
    stepX: 0.64,
    stepY: 0.64,
    color: P.axis,
    borderColor: P.coral,
    a: bowlA * 0.24,
    borderAlpha: bowlA * 0.56,
    main: true,
  });
  // Ghostly wireframe-emphasized bowl (subtle suspense, never spoiling the flat trough!)
  drawSurface3D(g, bCam, (u, v) => convexBowlZ(u, v), [-1.45, 1.45], [-1.45, 1.45], {
    nu: 14,
    nv: 14,
    color: P.blue,
    color2: P.coral,
    wireColor: P.lightCyan,
    wireSt: 1.0,
    a: bowlA * 0.24,
    shadeStrength: 0.45,
    yMaxScreen: 710,
    main: true,
  });

  // Two subtle coral opposing compression suspense arrows hovering on the bowl's flanks
  if (tBowl > 0.01) {
    const squeeze = 12 * Math.sin(b.frame * 0.06);
    g.line([1125 + squeeze, 445, 1195 + squeeze, 462], P.coral, 3.0, tBowl * 0.85, true, false, false, 10);
    g.line([1695 - squeeze, 445, 1625 - squeeze, 462], P.coral, 3.0, tBowl * 0.85, true, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{?}`, 1410, 428, 48, 'formula', {a: tBowl * 0.92, glow: 14});
    bilingualAnchor(g, 'How Does the 3D Bowl Collapse?', '三维损失碗将如何塌陷？', 1410, 696, tBowl, {size: 23, enColor: P.coral});
  }

  // Note: y = 740..890 is 100% EMPTY so story.ts countdown arc at (960, 831) shines in pure black velvet!
}

// ===========================================================================
// s08 · l02_58_redundancy_and_pinv_reveal (2193f) — 3D SINGULAR FLAT TROUGH + pinv
// Showcase PNG #4: Left = (1) Collinear ft² & m² lock + (2) Short-wide m < n+1;
// Right = 3D bowl morphing into half-cylinder flat trough with glowing golden infinite-solution line + pinv.
// ===========================================================================
function redundancyAndPinvReveal(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.4});
  const intro = b.intro(0.45);
  const tC1 = on(b, 'cause1', 42);
  const tUnits = on(b, 'units', 48);
  const tC2 = on(b, 'cause2', 46);
  const tBowl = on(b, 'bowlStart', 44);
  const morph = on(b, 'flatten', 130); // smooth 0 -> 1 bowl-to-trough collapse!
  const tInf = on(b, 'infLine', 52);
  const wPinv = on(b, 'pinvNote', 44);
  const tPinv = on(b, 'pinvNote', 36);
  const tDrop = on(b, 'dropFeat', 42);

  // Subtle vertical divider separating left matrix pathologies from right 3D collapse stage
  g.line([838, 106, 838, 820], P.axis, 1.2, intro * 0.3, false, false, true);

  // --- UPPER LEFT: Cause 1 — Linearly Dependent Redundant Columns (ft^2 & m^2) ---
  const m1L = 114;
  const m1R = 548;
  const m1Top = 166;
  const m1Bot = 372;
  const c1A = clamp(intro * 0.4 + tC1 * 0.6);
  const c1Cols = [184, 318, 462];
  const c1Rows = [212, 260, 308, 348];

  drawBracket(g, m1L, m1Top, m1Bot, 'left', {color: P.cyan, st: 2.8, a: c1A, hook: 16, glow: 8, main: true});
  drawBracket(g, m1R, m1Top, m1Bot, 'right', {color: P.cyan, st: 2.8, a: c1A, hook: 16, glow: 8, main: true});

  // Soft coral highlight behind the redundant 3rd column (m^2)
  if (tUnits > 0.01) {
    g.gradRect([c1Cols[2] - 58, m1Top + 8, 116, m1Bot - m1Top - 16], P.coral, P.orange, {
      dir: 'y',
      line: P.coral,
      st: 1.4,
      a: tUnits * 0.20,
      glow: 8,
      main: false,
    });
    g.rect([c1Cols[2] - 58, m1Top + 8, 116, m1Bot - m1Top - 16], P.coral, 1.6, tUnits * 0.72);
  }

  // Column headers
  g.tex(`1`, c1Cols[0], m1Top - 24, 24, 'formula', {color: P.gold, a: c1A});
  g.tex(`x_1\\;(\\text{ft}^2)`, c1Cols[1], m1Top - 24, 22, 'formula', {color: P.cyan, a: c1A});
  const [uCyan, uCoral] = crossfade(tUnits);
  g.tex(`x_2\\;(\\text{m}^2)`, c1Cols[2], m1Top - 24, 22, 'formula', {color: P.lightCyan, a: c1A * uCyan});
  g.tex(`x_2\\;(\\text{m}^2)`, c1Cols[2], m1Top - 24, 22, 'formula', {color: P.coral, a: c1A * uCoral, glow: 8});

  // Real Portland area pairs (ft^2 & m^2 = 0.0929 * ft^2)
  PORTLAND_SAMPLE.slice(0, 4).forEach((r, i) => {
    g.text('1', c1Cols[0], c1Rows[i], 23, 'number', {color: P.gold, a: c1A * 0.9});
    g.text(String(r.sqft), c1Cols[1], c1Rows[i], 23, 'number', {color: P.white, a: c1A});
    g.text(r.sqm.toFixed(1), c1Cols[2], c1Rows[i], 23, 'number', {color: P.white, a: c1A * uCyan});
    g.text(r.sqm.toFixed(1), c1Cols[2], c1Rows[i], 23, 'number', {color: P.coral, a: c1A * uCoral, weight: 700});
  });

  // Proportional lock-chain arc linking x1 -> x2 + equation cleanly on the right of M1
  if (tUnits > 0.01) {
    g.bezier([c1Cols[1] + 10, m1Top - 46], [c1Cols[1] + 55, m1Top - 86], [c1Cols[2] - 55, m1Top - 86], [c1Cols[2] - 10, m1Top - 46], P.coral, {
      st: 2.6,
      a: tUnits,
      t: tUnits,
      arrow: true,
      glow: 10,
    });
    g.tex(`\\textcolor{${P.coral}}{x_2} = 0.0929\\,\\textcolor{${P.cyan}}{x_1}`, 694, 268, 28, 'formula', {a: tUnits, glow: 8});
  }
  bilingualAnchor(g, '1 · Collinear Redundancy', '特征线性相关冗余', 440, 422, c1A, {size: 22, enColor: P.coral});

  // --- LOWER LEFT: Cause 2 — Short-Wide Underdetermined Matrix (m < n + 1) ---
  const m2L = 114;
  const m2R = 720;
  const m2Top = 516;
  const m2Bot = 636;
  if (tC2 > 0.01) {
    drawBracket(g, m2L, m2Top, m2Bot, 'left', {color: P.cyan, st: 2.8, a: tC2, hook: 16, glow: 8, main: true});
    drawBracket(g, m2R, m2Top, m2Bot, 'right', {color: P.cyan, st: 2.8, a: tC2, hook: 16, glow: 8, main: true});
    // 2 rows × 6 wide columns visually dramatizing m << n + 1
    const cols = 6;
    const rows = 2;
    const cellW = (m2R - m2L - 44) / cols;
    const cellH = (m2Bot - m2Top - 28) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = m2L + 22 + c * cellW;
        const cy = m2Top + 14 + r * cellH;
        g.gradRect([cx + 4, cy + 4, cellW - 8, cellH - 8], c === 0 ? P.gold : P.cyan, P.blue, {
          dir: 'x',
          line: c === 0 ? P.gold : P.lightCyan,
          st: 1.1,
          a: tC2 * 0.30,
          main: false,
        });
      }
    }
    // Side m label & top n+1 label
    g.tex(`\\textcolor{${P.coral}}{m}`, m2L - 30, (m2Top + m2Bot) * 0.5, 28, 'formula', {a: tC2});
    g.tex(`\\textcolor{${P.gold}}{n + 1}`, (m2L + m2R) * 0.5, m2Top - 24, 28, 'formula', {a: tC2});
    g.tex(`\\textcolor{${P.coral}}{m} < \\textcolor{${P.gold}}{n + 1}`, 417, 704, 36, 'formula', {a: tC2, glow: 8});
    bilingualAnchor(g, '2 · Too Few Samples', '方程数少于未知数', 417, 774, tC2, {size: 22, enColor: P.gold});
  }

  // --- RIGHT STAGE (x = 870..1850, y = 96..840): 3D Bowl -> Flat Singular Trough Morph! ---
  // Oblique yaw (-0.34) looks partially down the mouth of the half-cylinder trough so both its
  // curved parabolic walls AND the full golden flat-bottom line shine unmistakably in 3D!
  const tCam = makeCam3D({
    yaw: -0.34 + 0.12 * Math.sin(b.frame * 0.0022),
    pitch: 0.40,
    dist: 6.7,
    cx: 1368,
    cy: 410,
    scale: 780,
    target: [0, 0, 0.78],
  });

  const stage3dA = clamp(intro * 0.35 + tBowl * 0.65);

  drawGrid3D(g, tCam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    z: 0,
    stepX: 0.62,
    stepY: 0.62,
    color: P.blue,
    borderColor: P.cyan,
    a: stage3dA * 0.22,
    borderAlpha: stage3dA * 0.52,
    main: true,
  });
  drawAxes3D(g, tCam, {
    xRange: [-1.6, 1.6],
    yRange: [-1.6, 1.6],
    zRange: [0, 2.2],
    origin: [-1.55, 1.55, 0],
    ticks: 4,
    color: P.gloss,
    a: stage3dA * 0.55,
    st: 1.8,
    main: true,
  });

  // Painter-sorted 3D morphing surface: bowl (morph=0) -> flat-bottom half-cylinder trough (morph=1)!
  drawSurfaces3D(g, tCam, [
    {
      fn: (u, v) => morphTroughZ(u, v, morph),
      uRange: [-1.48, 1.48],
      vRange: [-1.48, 1.48],
      opts: {
        nu: 22,
        nv: 22,
        color: P.blue,
        color2: P.coral,
        wireColor: P.lightCyan,
        wireSt: 0.8,
        a: stage3dA * 0.58,
        shadeStrength: 0.52,
        yMaxScreen: 680,
        main: true,
      },
    },
  ]);

  // Axis end-labels cleanly placed in open black space outside the trough mesh
  const pAx1 = tCam.project([1.78, 1.55, 0]);
  const pAx2 = tCam.project([-1.55, -1.78, 0]);
  const pAxZ = tCam.project([-1.55, 1.55, 2.38]);
  if (pAx1.visible) g.tex(`\\theta_1`, pAx1.x + 22, pAx1.y + 4, 24, 'formula', {color: P.gloss, a: stage3dA * 0.88});
  if (pAx2.visible) g.tex(`\\theta_2`, pAx2.x - 24, pAx2.y + 12, 24, 'formula', {color: P.gloss, a: stage3dA * 0.88});
  if (pAxZ.visible) g.tex(`J(\\theta)`, pAxZ.x - 16, pAxZ.y - 24, 25, 'formula', {color: P.coral, a: stage3dA * 0.94, glow: 8});

  // Unique minimum dot before collapse -> expands into full glowing golden infinite-solution trough line!
  const troughLine: Vec3[] = [];
  const halfSpan = mix(0.02, 1.48, clamp(morph * 0.5 + tInf * 0.5));
  for (let i = 0; i <= 32; i++) {
    const s = mix(-halfSpan, halfSpan, i / 32);
    troughLine.push([s, -s, 0.21]);
  }
  drawCurve3D(g, tCam, troughLine, P.gold, {st: 5.5, a: stage3dA, glow: 18, main: true});

  // 5 luminous golden optimal points along the flat trough floor
  if (tInf > 0.01) {
    for (const s of [-1.2, -0.6, 0, 0.6, 1.2]) {
      const pt = tCam.project([s, -s, 0.21]);
      if (pt.visible) {
        drawGlowDot(g, pt.x, pt.y, 7.2, P.gold, {a: tInf, glow: 14});
      }
    }
    const pInfLbl = tCam.project([1.28, -1.28, 0.56]);
    if (pInfLbl.visible) {
      g.tex(`\\infty\\;\\text{optima}\\;\\textcolor{${P.gold}}{\\theta^*}`, pInfLbl.x + 88, pInfLbl.y - 26, 26, 'formula', {a: tInf, glow: 10});
    }
  } else {
    const pMin0 = tCam.project([0, 0, 0.21]);
    if (pMin0.visible) {
      drawGlowDot(g, pMin0.x, pMin0.y, 7.5, P.gold, {a: stage3dA, glow: 12});
    }
  }

  // Bottom-right pinv formula & practical engineering recommendation
  if (wPinv > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta^*} = \\operatorname{pinv}(\\textcolor{${P.cyan}}{X^T X})\\,\\textcolor{${P.cyan}}{X^T}\\textcolor{${P.green}}{y}`, 1368, 738, 33, 'formula', {a: clamp(tPinv * 1.4), write: wPinv, glow: 10});
  }
  if (tDrop > 0.01) {
    bilingualAnchor(g, 'Prefer Pruning Redundant Features', '伪逆 pinv 可解 · 实战优先删重特征', 1368, 814, tDrop, {size: 23, enColor: P.gold});
  } else if (tInf > 0.01) {
    bilingualAnchor(g, 'Flat Infinite-Solution Trough', '平底长槽 · 无穷多等价最优解', 1368, 814, tInf * (1 - tDrop), {size: 23, enColor: P.gold});
  }
}

// ===========================================================================
// s09 · l02_59_gd_vs_normal_tradeoff (1943f)
// Clean 3-row dark-velvet comparison workbench (NO g.glass cards!) + roadmap to GLM & Deep Nets.
// ===========================================================================
function gdVsNormalTradeoff(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.0035, ampY: 1.4});
  const intro = b.intro(0.45);
  const tBench = on(b, 'bench', 42);
  const tNorm = on(b, 'normPros', 46);
  const tCubic = on(b, 'cubicCost', 52);
  const tFocus = on(b, 'focus', 44);
  const tLinOnly = on(b, 'linearOnly', 44);
  const tGd = on(b, 'gdRows', 52);
  const tScale = on(b, 'gdScale', 48);
  const tFuture = on(b, 'deepFuture', 56);

  const tableL = 104;
  const tableR = 1816;
  const hdrY = 148;
  const colX = {
    method: 258,
    lr: 610,
    iter: 905,
    cost: 1265,
    gen: 1625,
  };
  const rowY = [278, 440, 602];

  // Clean minimalist horizontal rules (zero card frames, zero glass!)
  g.line([tableL, hdrY + 42, tableR, hdrY + 42], P.gloss, 1.8, intro * 0.48, false, true);
  g.line([tableL, 360, tableR, 360], P.axis, 1.2, tBench * 0.34, false, true);
  g.line([tableL, 522, tableR, 522], P.axis, 1.2, tBench * 0.34, false, true);
  g.line([tableL, 684, tableR, 684], P.axis, 1.2, tBench * 0.34, false, true);

  // Column headers (crisp bilingual two-line floating headers)
  const hA = clamp(intro * 0.55 + tBench * 0.45);
  const headers: readonly [number, string, string][] = [
    [colX.lr, 'Learning Rate', '学习率'],
    [colX.iter, 'Iterations', '迭代需求'],
    [colX.cost, 'Feature Cost', '维度计算开销'],
    [colX.gen, 'Scope', '模型通用性'],
  ];
  for (const [cx, en, zh] of headers) {
    safeText(g, en, cx, hdrY - 12, 23, 'anchor', {color: P.white, a: hA, weight: 700});
    safeText(g, zh, cx, hdrY + 18, 20, 'gloss', {color: P.gloss, a: hA * 0.88});
  }

  // --- ROW 1: Normal Equations (Gold) ---
  const r1A = clamp(tBench * 0.35 + tNorm * 0.65);
  const r1Y = rowY[0];
  g.line([tableL + 12, r1Y - 46, tableL + 12, r1Y + 46], P.gold, 5.0, r1A, false, true, false, 10);
  safeText(g, 'Normal Equations', tableL + 36, r1Y - 14, 27, 'anchor', {color: P.gold, a: r1A, align: 'left', weight: 700});
  safeText(g, '正规方程', tableL + 36, r1Y + 22, 22, 'gloss', {color: P.gloss, a: r1A, align: 'left'});

  // Col 1 & Col 2: No α, 1-step exact
  drawCheck(g, colX.lr - 66, r1Y, 13, P.green, tNorm, 8);
  texWithGloss(g, '无需', `\\alpha`, colX.lr + 16, r1Y, 24, {texSize: 28, glossColor: P.green, texColor: P.green, a: tNorm, align: 'center'});
  safeText(g, '1 Step · 一步解析', colX.iter, r1Y, 24, 'anchor', {color: P.green, a: tNorm, weight: 700});

  // Col 3: Cubic O(n^3) cost bar growing dramatically in coral!
  if (tCubic > 0.01) {
    const barW = 248 * tCubic;
    g.gradRect([colX.cost - 134, r1Y - 18, barW, 36], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.5,
      a: tCubic * 0.82,
      glow: 10,
      main: true,
    });
    g.tex(`O(n^3)`, colX.cost - 134 + barW + 46, r1Y, 28, 'formula', {color: P.coral, a: tCubic, glow: 8});
    if (tFocus > 0.01) {
      g.tex(`n \\ge 10^4`, colX.cost - 10, r1Y + 44, 22, 'formula', {color: P.orange, a: tFocus * 0.9});
    }
  }
  // Col 4: Linear regression only
  if (tLinOnly > 0.01) {
    safeText(g, 'Linear Only', colX.gen, r1Y - 12, 24, 'anchor', {color: P.coral, a: tLinOnly, weight: 700});
    safeText(g, '仅限线性回归', colX.gen, r1Y + 20, 21, 'gloss', {color: P.gloss, a: tLinOnly * 0.92});
  }

  // --- ROW 2: Batch GD (Cyan) ---
  const r2A = clamp(tBench * 0.25 + tGd * 0.75);
  const r2Y = rowY[1];
  g.line([tableL + 12, r2Y - 46, tableL + 12, r2Y + 46], P.cyan, 5.0, r2A, false, true, false, 10);
  safeText(g, 'Batch GD (BGD)', tableL + 36, r2Y - 14, 27, 'anchor', {color: P.cyan, a: r2A, align: 'left', weight: 700});
  safeText(g, '批量梯度下降', tableL + 36, r2Y + 22, 22, 'gloss', {color: P.gloss, a: r2A, align: 'left'});

  texWithGloss(g, '需调', `\\alpha`, colX.lr, r2Y, 24, {texSize: 28, glossColor: P.gold, texColor: P.gold, a: tGd, align: 'center'});
  safeText(g, 'Multi-Step · 全量多轮', colX.iter, r2Y, 23, 'anchor', {color: P.white, a: tGd});

  if (tScale > 0.01) {
    const barW2 = 112 * tScale;
    g.gradRect([colX.cost - 134, r2Y - 16, barW2, 32], P.blue, P.cyan, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: tScale * 0.8,
      glow: 8,
      main: true,
    });
    g.tex(`O(mn)`, colX.cost - 134 + barW2 + 54, r2Y, 27, 'formula', {color: P.cyan, a: tScale});
    drawCheck(g, colX.gen - 118, r2Y, 13, P.green, tFuture, 8);
    safeText(g, 'GLM · Deep Nets', colX.gen + 16, r2Y - 12, 24, 'anchor', {color: P.green, a: clamp(tScale * 0.4 + tFuture * 0.6), weight: 700});
    safeText(g, '通用优化引擎', colX.gen + 16, r2Y + 20, 21, 'gloss', {color: P.gloss, a: clamp(tScale * 0.4 + tFuture * 0.6)});
  }

  // --- ROW 3: Stochastic GD (Purple) ---
  const r3A = clamp(tBench * 0.25 + tGd * 0.75);
  const r3Y = rowY[2];
  g.line([tableL + 12, r3Y - 46, tableL + 12, r3Y + 46], P.purple, 5.0, r3A, false, true, false, 10);
  safeText(g, 'Stochastic GD (SGD)', tableL + 36, r3Y - 14, 27, 'anchor', {color: P.purple, a: r3A, align: 'left', weight: 700});
  safeText(g, '随机梯度下降', tableL + 36, r3Y + 22, 22, 'gloss', {color: P.gloss, a: r3A, align: 'left'});

  texWithGloss(g, '需调 / 衰减', `\\alpha`, colX.lr, r3Y, 23, {texSize: 27, glossColor: P.gold, texColor: P.gold, a: tGd, align: 'center'});
  safeText(g, 'Online · 逐样本更新', colX.iter, r3Y, 23, 'anchor', {color: P.white, a: tGd});

  if (tScale > 0.01) {
    const barW3 = 58 * tScale;
    g.gradRect([colX.cost - 134, r3Y - 16, barW3, 32], P.purple, P.cyan, {
      dir: 'x',
      line: P.purple,
      st: 1.4,
      a: tScale * 0.85,
      glow: 8,
      main: true,
    });
    g.tex(`O(n)`, colX.cost - 134 + barW3 + 44, r3Y, 27, 'formula', {color: P.purple, a: tScale});
    drawCheck(g, colX.gen - 118, r3Y, 13, P.green, tFuture, 8);
    safeText(g, 'GLM · Deep Nets', colX.gen + 16, r3Y - 12, 24, 'anchor', {color: P.green, a: clamp(tScale * 0.4 + tFuture * 0.6), weight: 700});
    safeText(g, '海量数据高扩展', colX.gen + 16, r3Y + 20, 21, 'gloss', {color: P.gloss, a: clamp(tScale * 0.4 + tFuture * 0.6)});
  }

  // --- Bottom Trajectory Roadmap: Linear -> Logistic -> GLM -> Deep Neural Networks ---
  if (tFuture > 0.01) {
    const nodes: readonly [number, string, string, string][] = [
      [270, 'Linear Regression', '线性回归', P.cyan],
      [710, 'Logistic Regression', '逻辑回归', P.green],
      [1150, 'GLM', '广义线性模型', P.gold],
      [1600, 'Deep Neural Nets', '深度神经网络', P.purple],
    ];
    const lineY = 768;
    for (let i = 0; i < nodes.length - 1; i++) {
      const segT = ease((tFuture * 1.4 - i * 0.16) / 0.5);
      g.line([nodes[i][0] + 18, lineY, mix(nodes[i][0] + 18, nodes[i + 1][0] - 20, segT), lineY], P.green, 2.6, segT * 0.8, true, true, false, 8);
    }
    nodes.forEach(([nx, en, zh, col], i) => {
      const na = ease((tFuture * 1.4 - i * 0.14) / 0.45);
      drawGlowDot(g, nx, lineY, 7.5, col, {a: na, glow: 12});
      safeText(g, en, nx, lineY + 34, 21, 'anchor', {color: col, a: na, weight: 700});
      safeText(g, zh, nx, lineY + 62, 20, 'gloss', {color: P.gloss, a: na * 0.9});
    });
  }
}

// ===========================================================================
// s10 · l02_60_lecture_synthesis_closing (2426f + 90f closing hold)
// Phase 1: 4-Station Cinema Gallery Panorama -> Phase 2 (phaseSwap): X^T X θ = X^T y + Gaussian Bell Prelude.
// ===========================================================================
function lectureSynthesisClosing(g: Stage, b: Clock) {
  breatheCam(g, b, {ampScale: 0.004, ampY: 1.5});
  const intro = b.intro(0.5);
  const tP1 = on(b, 'panel1', 46);
  const tP2 = on(b, 'panel2', 48);
  const tGd = on(b, 'gdPaths', 48);
  const tP3 = on(b, 'panel3', 48);
  const tP4 = on(b, 'panel4', 48);
  const tAlpha = on(b, 'alphaTip', 40);
  const tSwap = on(b, 'dissolveFinal', 76);
  const [galA, finA] = phaseSwap(tSwap);
  const wFinEq = onAt(b, 1930, 48); // starts right as phaseSwap enters inA (1884 + 0.56*76 ≈ 1927), finishes 1978 << 2310!
  const tGauss = on(b, 'gaussianBell', 64);

  // =========================================================================
  // PHASE 1: 4-STATION MATHEMATICAL GALLERY PANORAMA (f = 0 .. ~1918)
  // =========================================================================
  if (galA > 0.005) {
    const g1 = clamp(intro * 0.45 + tP1 * 0.55) * galA;
    const g2 = tP2 * galA;
    const g3 = tP3 * galA;
    const g4 = tP4 * galA;

    // Subtle widescreen cinema gallery rail lines framing the 4 mathematical stations
    g.line([120, 186, 1800, 186], P.axis, 1.2, g1 * 0.28, false, true);
    g.line([120, 706, 1800, 706], P.axis, 1.2, g1 * 0.28, false, true);

    // Connecting golden cinema progression arcs between the 4 stations
    const connY = 415;
    if (g2 > 0.01) g.bezier([462, connY], [492, connY - 28], [516, connY - 28], [546, connY], P.gold, {st: 2.6, a: g2 * 0.85, t: tP2, arrow: true, glow: 8});
    if (g3 > 0.01) g.bezier([918, connY], [948, connY - 28], [972, connY - 28], [1002, connY], P.gold, {st: 2.6, a: g3 * 0.85, t: tP3, arrow: true, glow: 8});
    if (g4 > 0.01) g.bezier([1372, connY], [1402, connY - 28], [1426, connY - 28], [1456, connY], P.gold, {st: 2.6, a: g4 * 0.85, t: tP4, arrow: true, glow: 8});

    // --- Station 1 (x = 110..448): Portland Scatter + Linear Hypothesis ---
    if (g1 > 0.01) {
      const ax1 = createAxes2D({
        x0: 132,
        y0: 540,
        x1: 438,
        y1: 266,
        xRange: [800, 4100],
        yRange: [120, 640],
      });
      drawAxes2D(g, ax1, {a: g1 * 0.78, gridAlpha: 0.10, main: true});
      for (const [sq, pr] of PORTLAND_SCATTER) {
        drawGlowDot(g, ax1.px(sq), ax1.py(pr), 4.8, P.cyan, {a: g1 * 0.9, glow: 6});
      }
      drawCurve2D(g, ax1, x => 71.27 + 0.1345 * x, {
        color: P.gold,
        st: 3.2,
        a: g1,
        t: clamp(tP1 * 1.2),
        glow: 10,
      });
      g.tex(`h_\\theta(x) = \\theta^T x`, 285, 614, 28, 'formula', {color: P.gold, a: g1});
      safeText(g, '线性假设空间', 285, 666, 22, 'gloss', {color: P.gloss, a: g1});
    }

    // --- Station 2 (x = 556..908): 3D Convex Quadratic Loss Bowl + BGD & SGD ---
    if (g2 > 0.01) {
      const cam2 = makeCam3D({
        yaw: -0.58 + 0.18 * Math.sin(b.frame * 0.0025),
        pitch: 0.44,
        dist: 5.5,
        cx: 732,
        cy: 404,
        scale: 430,
        target: [0, 0, 0.72],
      });
      drawSurface3D(g, cam2, (u, v) => convexBowlZ(u, v), [-1.45, 1.45], [-1.45, 1.45], {
        nu: 12,
        nv: 12,
        color: P.blue,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: g2 * 0.56,
        yMaxScreen: 560,
        main: true,
      });
      if (tGd > 0.01) {
        drawCurve3D(g, cam2, BGD_PTS, P.cyan, {st: 3.0, a: g2 * tGd, glow: 10});
        drawCurve3D(g, cam2, SGD_PTS, P.purple, {st: 2.6, a: g2 * tGd, glow: 10});
      }
      g.tex(`J(\\theta) = \\frac{1}{2}\\sum (h_\\theta - y)^2`, 732, 614, 24, 'formula', {color: P.cyan, a: g2});
      safeText(g, '凸二次碗 · BGD 与 SGD', 732, 666, 22, 'gloss', {color: P.gloss, a: g2});
    }

    // --- Station 3 (x = 1012..1362): Matrix Trace Calculus Cascade ---
    if (g3 > 0.01) {
      g.line([1034, 272, 1340, 272], P.purple, 1.6, g3 * 0.45, false, true);
      g.line([1034, 540, 1340, 540], P.purple, 1.6, g3 * 0.45, false, true);
      g.tex(`\\textcolor{${P.purple}}{\\operatorname{tr}}(ABC) = \\textcolor{${P.purple}}{\\operatorname{tr}}(CAB)`, 1187, 344, 24, 'formula', {a: g3 * 0.92, glow: 6});
      g.bezier([1106, 380], [1187, 422], [1187, 422], [1268, 380], P.purple, {st: 2.2, a: g3 * 0.8, arrow: true, glow: 8});
      g.tex(`\\nabla_\\theta J = \\textcolor{${P.cyan}}{X^T X}\\textcolor{${P.gold}}{\\theta} - \\textcolor{${P.cyan}}{X^T}\\textcolor{${P.green}}{y}`, 1187, 474, 25, 'formula', {a: g3, glow: 8});
      g.tex(`\\theta^* = (X^T X)^{-1} X^T y`, 1187, 614, 25, 'formula', {color: P.purple, a: g3});
      safeText(g, '四行矩阵迹求导', 1187, 666, 22, 'gloss', {color: P.gloss, a: g3});
    }

    // --- Station 4 (x = 1466..1820): 3D Column-Space Orthogonal Projection ---
    if (g4 > 0.01) {
      const cam4 = makeCam3D({
        yaw: -0.66 + 0.16 * Math.sin(b.frame * 0.0022),
        pitch: 0.36,
        dist: 5.2,
        cx: 1644,
        cy: 416,
        scale: 430,
        target: [0.35, 0.3, 0.58],
      });
      drawSurface3D(g, cam4, () => 0, [-1.5, 1.7], [-1.4, 1.6], {
        nu: 6,
        nv: 6,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.6,
        a: g4 * 0.34,
        yMaxScreen: 560,
        main: true,
      });
      drawVec3D(g, cam4, COLSPACE_3D.origin, COLSPACE_3D.yHat, P.green, {st: 3.4, a: g4, glow: 8});
      drawVec3D(g, cam4, COLSPACE_3D.origin, COLSPACE_3D.yTrue, P.green, {st: 3.6, a: g4, glow: 10});
      drawVec3D(g, cam4, COLSPACE_3D.yHat, COLSPACE_3D.yTrue, P.coral, {st: 3.6, a: g4, glow: 12});
      g.tex(`\\textcolor{${P.coral}}{e} \\perp \\textcolor{${P.lightCyan}}{\\operatorname{col}(X)}`, 1644, 614, 28, 'formula', {a: g4, glow: 8});
      safeText(g, '列空间正交投影', 1644, 666, 22, 'gloss', {color: P.gloss, a: g4});
    }

    // Subtle empirical learning-rate Q&A note (y = 772) & bottom anchor (y = 834)
    if (tAlpha > 0.01) {
      texWithGloss(g, '实战经验：按网格试探择优', `\\alpha`, 960, 766, 23, {
        texSize: 27,
        glossColor: P.gold,
        texColor: P.gold,
        a: tAlpha * galA,
        order: 'tex-first',
      });
    }
    bilingualAnchor(g, 'Least Squares  →  Orthogonal Projection', '最小二乘  →  列空间正交投影', 960, 834, g1, {size: 24, enColor: P.white});
  }

  // =========================================================================
  // PHASE 2: SERENE FINALE — X^T X θ = X^T y + ETHEREAL GAUSSIAN BELL PRELUDE
  // =========================================================================
  if (finA > 0.005) {
    // Master Normal Equations floating in serene velvet blackness (y = 216)
    if (wFinEq > 0.005) {
      g.tex(`\\textcolor{${P.cyan}}{X^T X}\\,\\textcolor{${P.gold}}{\\theta} = \\textcolor{${P.cyan}}{X^T}\\textcolor{${P.green}}{y}`, 960, 212, 56, 'formula', {a: finA, write: wFinEq, glow: 16});
    }

    // Ethereal breathing Gaussian bell curve (y = 290..668, x = 270..1650)
    const gA = clamp(finA * 0.25 + tGauss * 0.75) * finA;
    const gAx = createAxes2D({
      x0: 270,
      y0: 668,
      x1: 1650,
      y1: 290,
      xRange: [-3.4, 3.4],
      yRange: [0, 1.12],
    });
    const breath = 1 + 0.025 * Math.sin(b.frame * 0.055);

    // Subtle luminous fill ribbon under the bell curve (18 smooth vertical trapezoid slices)
    if (gA > 0.01) {
      const slices = 32;
      for (let i = 0; i < slices; i++) {
        const xa = mix(-3.2, 3.2, i / slices);
        const xb = mix(-3.2, 3.2, (i + 1) / slices);
        const ya = gaussianBell(xa) * breath;
        const yb = gaussianBell(xb) * breath;
        g.poly(
          [
            [gAx.px(xa), gAx.py(0)],
            [gAx.px(xa), gAx.py(ya)],
            [gAx.px(xb), gAx.py(yb)],
            [gAx.px(xb), gAx.py(0)],
          ],
          {fill: P.cyan, fill2: P.purple, a: gA * 0.17 * tGauss, fillAlpha: 1, main: false},
        );
      }
      // Clean horizontal baseline
      g.line([gAx.x0, gAx.y0, gAx.x1, gAx.y0], P.axis, 1.6, gA * 0.55, false, true);
      // Soft center vertical mean axis (μ = 0)
      g.line([960, gAx.y0, 960, gAx.py(breath)], P.gold, 1.6, gA * 0.45 * tGauss, false, true, true);
      // Glowing Gaussian curve
      drawCurve2D(g, gAx, x => gaussianBell(x) * breath, {
        steps: 120,
        color: P.cyan,
        st: 4.0,
        a: gA,
        t: clamp(finA * 0.4 + tGauss * 0.6),
        glow: 16,
        main: true,
      });
    }

    // Subtle Gaussian noise density formula & quiet closing bilingual anchor
    if (tGauss > 0.01) {
      g.tex(`p(\\varepsilon^{(i)}) = \\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\exp\\!\\left(-\\frac{(\\varepsilon^{(i)})^2}{2\\sigma^2}\\right)`, 960, 730, 31, 'formula', {color: P.lightCyan, a: tGauss * finA * 0.92, glow: 8});
      bilingualAnchor(g, 'Gaussian Prelude · Locally Weighted & Classification', '高斯概率伏笔 · 局部加权回归与分类', 960, 826, tGauss * finA, {size: 24, enColor: P.gold});
    }
  }
}

const scenes: Record<string, Draw> = {
  l02_51_design_matrix_and_y: designMatrixAndY,
  l02_52_vectorized_residuals_cost: vectorizedResidualsCost,
  l02_53_expand_quadratic_four_terms: expandQuadraticFourTerms,
  l02_54_four_line_trace_derivative: fourLineTraceDerivative,
  l02_55_normal_equations_closed_form: normalEquationsClosedForm,
  l02_56_column_space_projection_3d: columnSpaceProjection3D,
  l02_57_singular_xtx_question: singularXtxQuestion,
  l02_58_redundancy_and_pinv_reveal: redundancyAndPinvReveal,
  l02_59_gd_vs_normal_tradeoff: gdVsNormalTradeoff,
  l02_60_lecture_synthesis_closing: lectureSynthesisClosing,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
