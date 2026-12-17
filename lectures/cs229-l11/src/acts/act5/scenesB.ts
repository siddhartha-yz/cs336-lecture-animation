// CS229-L11 Act 5 · Scenes 46–50 (True 3B1B v4 · 100% Pure English Canvas · Zero On-Screen CJK)
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  drawEllipse,
  drawEnergyBar,
  drawMathCloud,
  drawMatrixGrid,
  drawOriginCross,
  drawRightAngle,
  drawVec2D,
  makeRng,
  mixAngle,
  randnPair,
  sampleKeyframes,
  swapLabel,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// Deterministic 3D points near a tilted 2D subspace plane for s46
const S46_PTS3D: readonly {raw: Vec3; proj: Vec3}[] = (() => {
  const rng = makeRng(229046);
  const out: {raw: Vec3; proj: Vec3}[] = [];
  // Plane spanned by e1 = (0.94, 0.28, 0.19), e2 = (-0.24, 0.94, -0.23), normal n = (-0.24, 0.17, 0.95)
  const e1: Vec3 = [0.94, 0.28, 0.19];
  const e2: Vec3 = [-0.24, 0.94, -0.23];
  const n: Vec3 = [-0.24, 0.17, 0.95];
  for (let i = 0; i < 24; i++) {
    const [z1, z2] = randnPair(rng);
    const [z3] = randnPair(rng);
    const c1 = clamp(z1 * 0.34 + 0.5) * 2.2 - 1.1;
    const c2 = clamp(z2 * 0.34 + 0.5) * 1.8 - 0.9;
    const c3 = (clamp(z3 * 0.38 + 0.5) * 2 - 1) * 0.55;
    const proj: Vec3 = [c1 * e1[0] + c2 * e2[0], c1 * e1[1] + c2 * e2[1], c1 * e1[2] + c2 * e2[2]];
    const raw: Vec3 = [proj[0] + c3 * n[0], proj[1] + c3 * n[1], proj[2] + c3 * n[2]];
    out.push({raw, proj});
  }
  return out;
})();

// Deterministic unit Gaussian cloud for s47 & s48
const S47_BASE_CLOUD: readonly Point[] = (() => {
  const rng = makeRng(229047);
  const pts: Point[] = [];
  for (let i = 0; i < 28; i++) {
    const [x, y] = randnPair(rng);
    pts.push([clamp(x * 0.3 + 0.5) * 2.2 - 1.1, clamp(y * 0.3 + 0.5) * 2.2 - 1.1]);
  }
  return pts;
})();

// Deterministic perturbation offsets for 4 finite-sample runs in s48
const S48_PERTURBS: readonly (readonly Point[])[] = (() => {
  const runs: Point[][] = [];
  for (let k = 0; k < 4; k++) {
    const rng = makeRng(229048 + k * 97);
    const pts: Point[] = [];
    for (let i = 0; i < S47_BASE_CLOUD.length; i++) {
      const [dx, dy] = randnPair(rng);
      pts.push([dx * 0.14, dy * 0.14]);
    }
    runs.push(pts);
  }
  return runs;
})();

// Deterministic labeled 2-class points for s48 downstream classifier
const S48_CLF_PTS: readonly {p: Point; cls: 1 | -1}[] = (() => {
  const rng = makeRng(229480);
  const out: {p: Point; cls: 1 | -1}[] = [];
  for (let i = 0; i < 12; i++) {
    const [dx, dy] = randnPair(rng);
    out.push({p: [0.58 + dx * 0.24, 0.32 + dy * 0.32], cls: 1});
  }
  for (let i = 0; i < 12; i++) {
    const [dx, dy] = randnPair(rng);
    out.push({p: [-0.58 + dx * 0.24, -0.32 + dy * 0.32], cls: -1});
  }
  return out;
})();

// Deterministic 10x10 covariance diagonal + off-diagonal values for s49
const S49_DIAG: readonly number[] = [1.0, 0.88, 0.76, 0.64, 0.52, 0.44, 0.36, 0.29, 0.23, 0.18];
const S49_MAT: readonly (readonly number[])[] = (() => {
  const rng = makeRng(229049);
  const m: number[][] = Array.from({length: 10}, () => Array(10).fill(0));
  for (let r = 0; r < 10; r++) {
    m[r][r] = S49_DIAG[r];
    for (let c = r + 1; c < 10; c++) {
      const v = (rng() * 2 - 1) * 0.55 * Math.exp(-0.28 * (c - r));
      m[r][c] = v;
      m[c][r] = v;
    }
  }
  return m;
})();

// Deterministic 3D noisy signal-manifold points for s50
const S50_MANIFOLD: readonly {base: Vec3; noise: Vec3}[] = (() => {
  const rng = makeRng(229050);
  const out: {base: Vec3; noise: Vec3}[] = [];
  for (let i = 0; i < 56; i++) {
    const u = (rng() * 2 - 1) * 1.45;
    const v = (rng() * 2 - 1) * 0.95;
    const base: Vec3 = [u, v, 0.28 * u - 0.18 * v + 0.12 * Math.sin(u * 1.4)];
    const [nx, ny] = randnPair(rng);
    const [nz] = randnPair(rng);
    const noise: Vec3 = [nx * 0.18, ny * 0.22, nz * 0.58];
    out.push({base, noise});
  }
  return out;
})();

// ============================================================================
// Scene 46: s46_topk_basis_and_coordinates (2800f, stable: [1318, 2380])
// ============================================================================
export const s46_topk_basis_and_coordinates: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const dropTail = onAt(b, 560, 120); // separate top-k from dropped d-k rows (done well before 1318)
  const projFlow = onAt(b, 1340, 180); // inner product ribbons animate after 1318
  const eqSwap = onAt(b, 2255, 60); // 2255..2315 (done before 2380!)
  const [e1Out, e2In] = phaseSwap(eqSwap);

  safeText(g, 'Subspace Projection', 435, 68, 24, 'anchor', {color: P.cyan, a: intro * 0.92});
  safeText(g, 'Top-k Basis', 1125, 68, 24, 'anchor', {color: P.gold, a: intro * 0.92});
  safeText(g, 'Reduced Vector', 1690, 68, 24, 'anchor', {
    color: P.gold,
    a: intro * (0.35 + 0.65 * onAt(b, 1600, 44)),
  });

  // ---- LEFT STAGE (cx = 435, cy = 445): 3D High-Dim Cloud Projecting onto Top-k Subspace Plane ----
  const yaw = -0.62 + 0.00028 * b.frame;
  const cam = makeCam3D({yaw, pitch: 0.38, dist: 5.4, cx: 435, cy: 455, scale: 820, target: [0, 0, 0]});
  drawAxes3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.55, 1.55],
    zRange: [-1.25, 1.25],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: intro * 0.58,
    st: 1.6,
    main: true,
  });

  const e1: Vec3 = [0.94, 0.28, 0.19];
  const e2: Vec3 = [-0.24, 0.94, -0.23];
  const n3: Vec3 = [-0.24, 0.17, 0.95];

  // Translucent k-dimensional subspace plane span(u_1, u_2)
  drawSurface3D(
    g,
    cam,
    (u, v) => [u * e1[0] + v * e2[0], u * e1[1] + v * e2[1], u * e1[2] + v * e2[2]],
    [-1.25, 1.25],
    [-1.05, 1.05],
    {
      nu: 8,
      nv: 8,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.7,
      a: intro * 0.32,
      main: true,
    },
  );

  // Subspace basis arrows u_1, u_2 + dimmed orthogonal residual u_3
  const oP = cam.project([0, 0, 0]);
  const pU1 = cam.project([1.22 * e1[0], 1.22 * e1[1], 1.22 * e1[2]]);
  const pU2 = cam.project([1.05 * e2[0], 1.05 * e2[1], 1.05 * e2[2]]);
  const pU3 = cam.project([0.85 * n3[0], 0.85 * n3[1], 0.85 * n3[2]]);
  if (oP.visible && pU1.visible) {
    g.line([oP.x, oP.y, pU1.x, pU1.y], P.gold, 3.8, intro * 0.96, true, true, false, 10);
    g.tex(`\\textcolor{${P.gold}}{u_1}`, pU1.x + 16, pU1.y - 10, 26, 'formula', {a: intro});
  }
  if (oP.visible && pU2.visible) {
    g.line([oP.x, oP.y, pU2.x, pU2.y], P.cyan, 3.4, intro * 0.96, true, true, false, 10);
    g.tex(`\\textcolor{${P.cyan}}{u_2}`, pU2.x - 18, pU2.y - 16, 26, 'formula', {a: intro});
  }
  if (oP.visible && pU3.visible) {
    g.line([oP.x, oP.y, pU3.x, pU3.y], P.coral, 2.2, intro * mix(0.75, 0.25, dropTail), true, false, true);
  }

  // Project 3D sample points smoothly onto subspace plane
  const dropT = onAt(b, 1260, 240);
  for (const {raw, proj} of S46_PTS3D) {
    const pRaw = cam.project(raw);
    const cur: Vec3 = [mix(raw[0], proj[0], dropT), mix(raw[1], proj[1], dropT), mix(raw[2], proj[2], dropT)];
    const pCur = cam.project(cur);
    const pProj = cam.project(proj);
    if (pRaw.visible && pProj.visible && dropT > 0.05) {
      g.line([pRaw.x, pRaw.y, pProj.x, pProj.y], P.axis, 1.1, intro * 0.42 * dropT, false, false, true);
      g.dot(pRaw.x, pRaw.y, 2.8, P.lightCyan, intro * 0.28 * dropT, false);
    }
    if (pCur.visible) {
      drawGlowDot(g, pCur.x, pCur.y, 4.4, dropT > 0.5 ? P.gold : P.cyan, {a: intro * 0.9, glow: 6});
    }
  }

  // ---- RIGHT STAGE (x = 845..1825, y = 175..710): Matrix Compression U_k^T x^(i) = y^(i) ----
  const matX = 875;
  const matY = 205;
  const cellW = 46;
  const cellH = 54;
  const gap = 6;
  const dCols = 7;
  const kRows = 3;
  const rowColors = [P.gold, P.cyan, P.green];
  const matW = dCols * cellW + (dCols - 1) * gap; // 358
  const topH = kRows * cellH + (kRows - 1) * gap; // 174

  // Top-k orthonormal rows u_1^T, u_2^T, u_3^T (highlighted)
  drawMatrixGrid(
    g,
    matX,
    matY,
    kRows,
    dCols,
    cellW,
    cellH,
    (r, c) => ({
      fill: rowColors[r],
      a: 0.34 + 0.52 * ((r * 3 + c * 2) % 4 === 0 ? 1 : 0.55),
      glow: 6,
      border: rowColors[r],
    }),
    {gap, a: intro, bracketColor: P.gold, main: true, hook: 14},
  );
  for (let r = 0; r < kRows; r++) {
    g.tex(`u_${r + 1}^{\\top}`, matX - 42, matY + r * (cellH + gap) + cellH * 0.5, 24, 'formula', {
      color: rowColors[r],
      a: intro * 0.94,
    });
  }
  g.tex(`\\textcolor{${P.gold}}{U_k^{\\top}} \\in \\mathbb{R}^{k \\times d}`, matX + matW * 0.5, matY - 34, 28, 'formula', {
    a: intro * 0.95,
  });

  // Dropped bottom (d-k) tail rows dim and drift down cleanly
  const dropOffset = 34 * dropTail;
  const tailY = matY + topH + 22 + dropOffset;
  drawMatrixGrid(
    g,
    matX,
    tailY,
    3,
    dCols,
    cellW,
    38,
    (r, c) => ({
      fill: P.coral,
      a: mix(0.42, 0.1, dropTail) * (0.6 + 0.4 * ((r + c) % 2)),
    }),
    {gap, a: intro * mix(0.85, 0.28, dropTail), bracketColor: P.axis, main: false, hook: 10},
  );

  // High-dimensional column vector x^(i) in R^d
  const xColX = matX + matW + 58;
  const xColY = matY;
  const xCellH = 44;
  const xColH = dCols * xCellH + (dCols - 1) * gap; // 344
  drawBracket(g, xColX - 8, xColY - 8, xColY + xColH + 8, 'left', {color: P.lightCyan, a: intro, st: 2.5, hook: 10, main: true});
  drawBracket(g, xColX + 58, xColY - 8, xColY + xColH + 8, 'right', {color: P.lightCyan, a: intro, st: 2.5, hook: 10, main: true});
  for (let r = 0; r < dCols; r++) {
    g.gradRect([xColX, xColY + r * (xCellH + gap), 50, xCellH], P.cyan, P.lightCyan, {
      dir: 'x',
      line: P.white,
      st: 1.0,
      a: intro * (0.38 + 0.5 * ((r * 5 + 1) % 7) / 6),
      main: false,
    });
  }
  g.tex(`\\textcolor{${P.lightCyan}}{x^{(i)}} \\in \\mathbb{R}^d`, xColX + 25, xColY - 34, 28, 'formula', {a: intro});

  // Inner-product ribbons flowing into compact y^(i) in R^k
  const yColX = 1658;
  const yColY = matY + 26;
  const yCellH = 56;
  const yColH = kRows * yCellH + (kRows - 1) * 14; // 196
  const yReveal = intro * onAt(b, 1280, 48);

  for (let r = 0; r < kRows; r++) {
    const sy = matY + r * (cellH + gap) + cellH * 0.5;
    const ty = yColY + r * (yCellH + 14) + yCellH * 0.5;
    g.bezier([xColX + 64, mix(sy, xColY + xColH * 0.5, 0.35)], [xColX + 165, sy], [yColX - 115, ty], [yColX - 24, ty], rowColors[r], {
      st: 2.6,
      a: intro * (0.25 + 0.72 * projFlow),
      t: Math.max(0.01, onAt(b, 1290 + r * 40, 80)),
      arrow: true,
      glow: 8 * projFlow,
      main: false,
    });
  }

  // Compact reduced vector y^(i) in R^k
  drawBracket(g, yColX - 10, yColY - 10, yColY + yColH + 10, 'left', {color: P.gold, a: yReveal, st: 2.8, hook: 12, main: true});
  drawBracket(g, yColX + 150, yColY - 10, yColY + yColH + 10, 'right', {color: P.gold, a: yReveal, st: 2.8, hook: 12, main: true});
  for (let r = 0; r < kRows; r++) {
    const ry = yColY + r * (yCellH + 14);
    g.gradRect([yColX, ry, 140, yCellH], rowColors[r], rowColors[r], {
      dir: 'x',
      line: P.white,
      st: 1.4,
      a: yReveal * 0.32,
      glow: 8 * projFlow,
      main: true,
    });
    g.tex(`u_${r + 1}^{\\top} x^{(i)}`, yColX + 70, ry + yCellH * 0.5, 24, 'formula', {
      color: rowColors[r],
      a: yReveal,
    });
  }
  g.tex(`\\textcolor{${P.gold}}{y^{(i)}} \\in \\mathbb{R}^k`, yColX + 70, yColY - 36, 28, 'formula', {a: yReveal});

  // Bottom centerpiece equations (y = 812)
  if (e1Out > 0.01) {
    const aEq1 = intro * onAt(b, 1600, 36) * e1Out;
    if (aEq1 > 0.01) {
      g.tex(`\\textcolor{${P.gold}}{y^{(i)}} = \\textcolor{${P.cyan}}{U_k^{\\top}} x^{(i)} = \\begin{bmatrix} u_1^{\\top}x^{(i)} & \\cdots & u_k^{\\top}x^{(i)} \\end{bmatrix}^{\\top}`, 960, 806, 34, 'formula', {
        a: aEq1,
        write: onAt(b, 1620, 52),
      });
    }
  }
  if (e2In > 0.01) {
    g.tex(`\\max_{U_k^{\\top} U_k = I_k}\\;\\sum_{i=1}^{n}\\left\\|\\textcolor{${P.gold}}{y^{(i)}}\\right\\|_2^2 \\;=\\; n\\sum_{j=1}^{k}\\textcolor{${P.cyan}}{\\lambda_j}`, 960, 806, 40, 'formula', {
      a: intro * e2In,
      glow: 8,
    });
  }
};

// ============================================================================
// Scene 47: s47_tied_eigenvalues_question (QUESTION #4 · 2342f + 180f hold)
// CRITICAL: Keep (880..1040, 770..885) 100% unobstructed for #FFD43B countdown ring!
// ============================================================================
export const s47_tied_eigenvalues_question: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const theta = 0.52; // 30 deg

  // Morph right ellipse from separated (l1=1.0, l2=0.5) to tied circle (l1=1.0, l2=1.0) during 1200..1580
  const tieT = onAt(b, 1200, 360);
  const l2Right = mix(0.5, 1.0, tieT);

  // Subtle vertical center divider strictly above y = 700
  g.line([960, 165, 960, 700], P.axis, 1.6, intro * 0.42, false, false, true);

  // ---- LEFT PANEL (cx = 490, cy = 455): Separated Spectrum (lambda_1 = 1.0 > lambda_2 = 0.5) ----
  const lx = 490;
  const ly = 455;
  const rMax = 210;
  const rxL = rMax;
  const ryL = rMax * Math.sqrt(0.5); // ~148.5

  safeText(g, 'Separated Spectrum', lx, 82, 26, 'anchor', {color: P.gold, a: intro * 0.96});
  g.tex(
    `\\textcolor{${P.gold}}{\\lambda_1 = 1.0} \\;>\\; \\textcolor{${P.green}}{\\lambda_2 = 0.5}`,
    lx,
    140,
    34,
    'formula',
    {a: intro, write: onAt(b, 560, 50)},
  );

  drawOriginCross(g, lx, ly, 290, 225, intro * 0.58, {main: true});

  // Cloud aligned with separated covariance
  const ca = Math.cos(theta);
  const sa = Math.sin(theta);
  const leftCloud: Point[] = S47_BASE_CLOUD.map(([u, v]) => {
    const sx = u * 0.88;
    const sy = v * 0.56;
    return [sx * ca - sy * sa, sx * sa + sy * ca];
  });
  drawMathCloud(g, leftCloud, lx, ly, rMax * 0.86, P.cyan, {r: 4.2, a: intro * 0.78, glow: 5});

  // Concentric ellipses + locked rock-steady gold axis u_1
  drawEllipse(g, lx, ly, rxL * 0.62, ryL * 0.62, theta, {stroke: P.cyan, st: 1.6, a: intro * 0.4, glow: 0, main: false});
  drawEllipse(g, lx, ly, rxL, ryL, theta, {
    stroke: P.gold,
    fill: P.gold,
    fillAlpha: 0.08,
    st: 3.4,
    a: intro * 0.96,
    glow: 10,
    main: true,
  });

  const [lu1x, lu1y] = drawVec2D(g, lx, ly, theta, rxL, P.gold, {st: 4.4, a: intro, glow: 14, main: true});
  const [lu2x, lu2y] = drawVec2D(g, lx, ly, theta + Math.PI * 0.5, ryL, P.green, {st: 3.4, a: intro * 0.92, glow: 8, main: true});
  drawRightAngle(g, lx, ly, theta, 15, P.white, intro * 0.85);
  g.tex(`\\textcolor{${P.gold}}{u_1}`, lu1x + 18, lu1y - 16, 30, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.green}}{u_2}`, lu2x - 22, lu2y - 18, 28, 'formula', {a: intro * 0.92});
  safeText(g, 'Unique Maximizer', lx, 718, 22, 'anchor', {color: P.gold, a: intro * onAt(b, 920, 44) * 0.9});

  // ---- RIGHT PANEL (cx = 1430, cy = 455): Tied Eigenvalues (lambda_1 = lambda_2 = 1.0) ----
  const rx = 1430;
  const ry = 455;
  const rightReveal = intro * (0.28 + 0.72 * onAt(b, 1140, 60));

  safeText(g, 'Tied Eigenvalues', rx, 82, 26, 'anchor', {color: P.coral, a: rightReveal});
  g.tex(
    `\\textcolor{${P.coral}}{\\lambda_1 = 1.0} \\;=\\; \\textcolor{${P.coral}}{\\lambda_2 = ${l2Right.toFixed(2)}}`,
    rx,
    140,
    34,
    'formula',
    {a: rightReveal},
  );

  drawOriginCross(g, rx, ry, 290, 225, rightReveal * 0.58, {main: true});

  // Right cloud inflates smoothly from elliptical to isotropic circular disk
  const ryR = rMax * Math.sqrt(l2Right);
  const rightCloud: Point[] = S47_BASE_CLOUD.map(([u, v]) => {
    const sx = u * 0.88;
    const sy = v * mix(0.56, 0.88, tieT);
    return [sx * ca - sy * sa, sx * sa + sy * ca];
  });
  drawMathCloud(g, rightCloud, rx, ry, rMax * 0.86, P.lightCyan, {r: 4.2, a: rightReveal * 0.72, glow: 5});

  // Crossfade rim color from cyan to coral as circle degeneracy completes
  const [cRim, coralRim] = crossfade(tieT);
  if (cRim > 0.01) {
    drawEllipse(g, rx, ry, rMax, ryR, theta, {
      stroke: P.cyan,
      fill: P.cyan,
      fillAlpha: 0.07,
      st: 3.4,
      a: rightReveal * cRim,
      glow: 8,
      main: true,
    });
  }
  if (coralRim > 0.01) {
    drawEllipse(g, rx, ry, rMax * 0.62, ryR * 0.62, theta, {
      stroke: P.coral,
      st: 1.6,
      a: rightReveal * coralRim * 0.36,
      glow: 0,
      main: false,
    });
    drawEllipse(g, rx, ry, rMax, ryR, theta, {
      stroke: P.coral,
      fill: P.coral,
      fillAlpha: 0.08,
      st: 3.6,
      a: rightReveal * coralRim,
      glow: 12,
      main: true,
    });
  }

  // Ambiguous spinning candidate orthogonal axes inside the circular disk (smooth deceleration to poised hold at 2341!)
  const spinDur = onAt(b, 1520, 780); // 1520..2300 smoothly decelerates to complete stillness before hold!
  const spinAng = theta + spinDur * Math.PI * 1.14;

  // Faint ghost candidate axes at 0, 45, 90 deg once circular
  const ghostA = rightReveal * onAt(b, 1560, 60) * 0.34;
  if (ghostA > 0.01) {
    for (const gOff of [0, Math.PI * 0.25, Math.PI * 0.5]) {
      drawVec2D(g, rx, ry, theta + gOff, rMax, P.gold, {st: 1.8, a: ghostA, glow: 0, main: false, dashed: true});
    }
  }

  const [ru1x, ru1y] = drawVec2D(g, rx, ry, spinAng, rMax, P.coral, {st: 4.2, a: rightReveal, glow: 12, main: true});
  const [ru2x, ru2y] = drawVec2D(g, rx, ry, spinAng + Math.PI * 0.5, ryR, P.pink, {
    st: 3.4,
    a: rightReveal * 0.9,
    glow: 8,
    main: true,
  });
  drawRightAngle(g, rx, ry, spinAng, 15, P.white, rightReveal * 0.8);
  g.tex(`\\textcolor{${P.coral}}{u_1?}`, ru1x + Math.cos(spinAng) * 26, ru1y - Math.sin(spinAng) * 26, 28, 'formula', {
    a: rightReveal * onAt(b, 1620, 44),
  });
  g.tex(`\\textcolor{${P.pink}}{u_2?}`, ru2x + Math.cos(spinAng + Math.PI * 0.5) * 26, ru2y - Math.sin(spinAng + Math.PI * 0.5) * 26, 26, 'formula', {
    a: rightReveal * onAt(b, 1620, 44),
  });

  // Subtle prompt cleanly to the right of center-bottom (x = 1430, y = 718 — far from (880..1040, 770..885)!)
  safeText(g, 'Every Direction Ties', rx, 718, 22, 'anchor', {
    color: P.coral,
    a: rightReveal * onAt(b, 1620, 48) * 0.92,
  });
};

// ============================================================================
// Scene 48: s48_eigengap_and_instability (2730f, stable: [1258, 2320])
// ============================================================================
export const s48_eigengap_and_instability: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const gapPhase = onAt(b, 2220, 76); // 2220..2296 (finishes cleanly before 2320!)
  const [instA, stabA] = phaseSwap(gapPhase);

  swapLabel(g, 'Rotational Instability', 'Spectral Gap', 495, 62, 26, gapPhase, {
    colorA: P.coral,
    colorB: P.green,
    baseAlpha: intro * 0.95,
  });
  safeText(g, 'Fixed Linear Classifier', 1425, 62, 26, 'anchor', {
    color: P.white,
    a: intro * (0.3 + 0.7 * onAt(b, 1480, 44)),
  });

  // Top center status equation
  if (instA > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\lambda_1 \\approx \\lambda_2}`, 960, 114, 38, 'formula', {a: intro * instA});
  }
  if (stabA > 0.01) {
    g.tex(`\\textcolor{${P.green}}{\\lambda_k \\gg \\lambda_{k+1}}`, 960, 114, 40, 'formula', {
      a: intro * stabA,
      glow: 8,
    });
  }

  // ---- LEFT STAGE (cx = 495, cy = 475): Perturbed Finite Cloud & Extracted Principal Axes ----
  const lx = 495;
  const ly = 475;
  const sc = 205;
  drawOriginCross(g, lx, ly, 340, 260, intro * 0.65, {main: true});

  // Continuous resample timeline:
  // 0..820: circular degeneracy, sweeping angle smoothly with flat variance 1.00
  // 820..2220: near-tied finite sample perturbations causing huge 65-80 deg jumps in principal axis
  // 2220..2730: wide spectral gap (l1=2.40, l2=0.45) locking principal axis rock-solid!
  const resampleProg = onAt(b, 860, 1320); // 0..1 over unstable phase
  const runIdx = resampleProg * 3; // 0..3 continuous
  const r0 = Math.min(2, Math.floor(runIdx));
  const rf = ease(runIdx - r0);

  const stretchGap = onAt(b, 2220, 76);
  const majorScale = mix(1.02, 1.48, stretchGap);
  const minorScale = mix(0.96, 0.44, stretchGap);
  const trueAng = 0.48; // ~27 deg true major axis when gap is wide
  const ca = Math.cos(trueAng);
  const sa = Math.sin(trueAng);

  // Build smoothly perturbed cloud
  const cloud: Point[] = S47_BASE_CLOUD.map(([u, v], i) => {
    const p0 = S48_PERTURBS[r0][i];
    const p1 = S48_PERTURBS[r0 + 1][i];
    const dx = mix(p0[0], p1[0], rf);
    const dy = mix(p0[1], p1[1], rf);
    const ex = (u * 0.78 + dx * 0.85) * majorScale;
    const ey = (v * 0.78 + dy * 0.85) * minorScale;
    return [ex * ca - ey * sa, ex * sa + ey * ca];
  });

  // Keyframed dramatic jump angles during unstable phase (smoothly interpolated, 0 hard cuts)
  // Once spectral gap opens, the empirical eigenvector locks rock-solid within <1.5 deg of trueAng.
  const stableAng = trueAng + 0.022 * Math.sin(runIdx * 2.1);
  const wildAng = sampleKeyframes([0.36, -0.78, 0.96, -0.54], resampleProg);
  const circleSweep = 0.36 + onAt(b, 120, 680) * Math.PI * 1.1;
  const unstableBlend = onAt(b, 800, 100);
  const activeUnstableAng = mixAngle(circleSweep, wildAng, unstableBlend);
  const axisAng = mixAngle(activeUnstableAng, stableAng, stretchGap);

  const rxEll = sc * mix(0.98, 1.32, stretchGap);
  const ryEll = sc * mix(0.94, 0.42, stretchGap);

  // Draw cloud & covariance contour
  drawMathCloud(g, cloud, lx, ly, sc, P.cyan, {r: 4.5, a: intro * 0.85, glow: 6});

  const [cCoral, cGreen] = crossfade(stretchGap);
  if (cCoral > 0.01) {
    drawEllipse(g, lx, ly, rxEll, ryEll, axisAng, {
      stroke: P.coral,
      fill: P.coral,
      fillAlpha: 0.07,
      st: 3.0,
      a: intro * cCoral * 0.9,
      glow: 8,
      main: true,
    });
    // Previous-run dashed ghost axes illustrating wild 60-80 deg swing
    if (unstableBlend > 0.2) {
      drawVec2D(g, lx, ly, 0.36, rxEll, P.axis, {st: 1.8, a: intro * cCoral * unstableBlend * 0.5, dashed: true, main: false});
      drawVec2D(g, lx, ly, -0.78, rxEll, P.axis, {st: 1.8, a: intro * cCoral * unstableBlend * 0.4, dashed: true, main: false});
    }
  }
  if (cGreen > 0.01) {
    drawEllipse(g, lx, ly, rxEll, ryEll, axisAng, {
      stroke: P.green,
      fill: P.green,
      fillAlpha: 0.09,
      st: 3.4,
      a: intro * cGreen,
      glow: 10,
      main: true,
    });
  }

  // Active principal axes (u_1, u_2)
  const axisCol1 = stretchGap > 0.5 ? P.gold : P.coral;
  const [u1x, u1y] = drawVec2D(g, lx, ly, axisAng, rxEll, axisCol1, {st: 4.2, a: intro, glow: 12, main: true});
  const [u2x, u2y] = drawVec2D(g, lx, ly, axisAng + Math.PI * 0.5, ryEll, P.cyan, {
    st: 3.2,
    a: intro * 0.9,
    glow: 8,
    main: true,
  });
  drawRightAngle(g, lx, ly, axisAng, 14, P.white, intro * 0.8);
  g.tex(`\\textcolor{${axisCol1}}{u_1}`, u1x + Math.cos(axisAng) * 20, u1y - Math.sin(axisAng) * 20, 28, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.cyan}}{u_2}`, u2x + Math.cos(axisAng + Math.PI * 0.5) * 20, u2y - Math.sin(axisAng + Math.PI * 0.5) * 20, 26, 'formula', {
    a: intro * 0.9,
  });

  // Bottom-left eigengap readout bar (y = 775..830)
  const gapVal = mix(0.04, 1.95, stretchGap);
  drawEnergyBar(g, 210, 776, 570, 20, gapVal / 2.2, P.coral, P.green, intro * 0.92, true);
  g.tex(`\\Delta\\lambda = \\lambda_1 - \\lambda_2 =`, lx - 36, 828, 28, 'formula', {color: P.white, a: intro * 0.95});
  safeText(g, gapVal.toFixed(2), lx + 86, 828, 28, 'number', {
    color: stretchGap > 0.5 ? P.green : P.coral,
    a: intro * 0.96,
    align: 'left',
  });

  // ---- RIGHT STAGE (cx = 1425, cy = 475): Downstream Linear Classifier Scrambled by Rotated PCA ----
  const rx = 1425;
  const ry = 475;
  const rSc = 205;
  const clfReveal = intro * (0.28 + 0.72 * onAt(b, 1420, 60));

  drawOriginCross(g, rx, ry, 325, 255, clfReveal * 0.72, {main: true});
  g.tex('y_1', rx + 312, ry + 26, 24, 'formula', {color: P.gloss, a: clfReveal * 0.85});
  g.tex('y_2', rx + 26, ry - 242, 24, 'formula', {color: P.gloss, a: clfReveal * 0.85});

  // Fixed linear classifier boundary w_1 y_1 + w_2 y_2 = 0 (vertical-tilted dashed white line)
  const bAng = 1.95; // boundary normal is along ~0.38 rad (separates (+0.58,+0.32) vs (-0.58,-0.32))
  const bxDir = Math.cos(bAng);
  const byDir = Math.sin(bAng);
  g.line(
    [rx - bxDir * 255, ry + byDir * 255, rx + bxDir * 255, ry - byDir * 255],
    P.white,
    3.2,
    clfReveal * 0.92,
    false,
    true,
    true,
    8,
  );
  g.tex(`w^{\\top} y = 0`, rx - 188, ry - 196, 26, 'formula', {color: P.white, a: clfReveal * 0.92});

  // Rotation applied to Batch 2 coordinates relative to Batch 1 training PCA basis!
  // Cleanly separated at first -> rotates by ~72 deg during 1680..2160 (scrambling predictions!) -> snaps back to 0 when spectral gap widens!
  const scrambleRot = onAt(b, 1680, 320) * (1 - stretchGap) * 1.28;
  const cRot = Math.cos(scrambleRot);
  const sRot = Math.sin(scrambleRot);
  // Classifier normal n = (cos(0.38), sin(0.38))
  const nx = Math.cos(0.38);
  const ny = Math.sin(0.38);

  let correctCount = 0;
  for (const {p, cls} of S48_CLF_PTS) {
    const y1 = p[0] * cRot - p[1] * sRot;
    const y2 = p[0] * sRot + p[1] * cRot;
    const sx = rx + y1 * rSc;
    const sy = ry - y2 * rSc;
    const margin = (y1 * nx + y2 * ny) * cls;
    const ok = margin >= 0;
    if (ok) correctCount++;
    // Smooth crossfade for error highlight based on margin distance
    const errBlend = ease((-margin + 0.08) / 0.16);
    const [okW, errW] = crossfade(errBlend);

    if (cls === 1) {
      if (okW > 0.01) drawRing(g, sx, sy, 8.5, P.cyan, {st: 3.0, a: clfReveal * okW, glow: 8});
      if (errW > 0.01) drawRing(g, sx, sy, 9.5, P.coral, {st: 3.4, a: clfReveal * errW, glow: 10});
    } else {
      if (okW > 0.01) drawCross(g, sx, sy, 8.5, P.gold, {st: 3.0, a: clfReveal * okW, glow: 8});
      if (errW > 0.01) drawCross(g, sx, sy, 9.5, P.coral, {st: 3.4, a: clfReveal * errW, glow: 10});
    }
  }

  // Classifier accuracy bar underneath right stage
  const acc = correctCount / S48_CLF_PTS.length;
  drawEnergyBar(g, 1140, 776, 570, 20, acc, acc < 0.75 ? P.coral : P.green, P.cyan, clfReveal * 0.92, true);
  safeText(g, `Classifier Accuracy: ${Math.round(acc * 100)}%`, rx, 828, 24, 'number', {
    color: acc < 0.75 ? P.coral : P.green,
    a: clfReveal * 0.95,
  });
};

// ============================================================================
// Scene 49: s49_trace_explained_variance (2486f, stable: [1180, 2113])
// ============================================================================
export const s49_trace_explained_variance: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const traceReveal = onAt(b, 1540, 340); // diagonal laser sweep 1540..1880 (done well before 2113!)
  const eqSwap = onAt(b, 1575, 62); // 1575..1637 (done well before 2113!)
  const [e1Out, e2In] = phaseSwap(eqSwap);
  const thinPcaT = onAt(b, 2160, 120); // highlight top-k thin PCA strips

  safeText(g, 'Matrix Trace', 440, 68, 26, 'anchor', {color: P.cyan, a: intro * 0.94});
  safeText(g, 'Explained Variance', 1365, 68, 26, 'anchor', {color: P.gold, a: intro * 0.94});

  // ---- LEFT STAGE (x = 135..745, y = 165..775): Huge 10x10 Covariance Matrix Sigma ----
  const matX = 148;
  const matY = 175;
  const cell = 52;
  const gap = 5;
  const matW = 10 * cell + 9 * gap; // 565

  drawMatrixGrid(
    g,
    matX,
    matY,
    10,
    10,
    cell,
    cell,
    (r, c) => {
      const isDiag = r === c;
      if (isDiag) {
        const diagLit = ease((traceReveal * 10 - r) / 1.4);
        const val = S49_DIAG[r];
        return {
          fill: diagLit > 0.5 ? P.gold : P.cyan,
          a: mix(0.45 + 0.35 * val, 0.55 + 0.45 * val, diagLit),
          glow: 4 + 12 * diagLit,
          border: diagLit > 0.3 ? P.white : P.cyan,
        };
      }
      const v = Math.abs(S49_MAT[r][c]);
      return {
        fill: S49_MAT[r][c] >= 0 ? P.blue : P.purple,
        a: mix(0.2 + 0.46 * v, 0.05, traceReveal),
      };
    },
    {gap, a: intro, bracketColor: traceReveal > 0.5 ? P.gold : P.cyan, main: true, hook: 18},
  );

  // Diagonal laser line sweeping smoothly from (0,0) to (9,9)
  if (traceReveal > 0.02) {
    const endX = mix(matX + cell * 0.5, matX + matW - cell * 0.5, traceReveal);
    const endY = mix(matY + cell * 0.5, matY + matW - cell * 0.5, traceReveal);
    g.line([matX + cell * 0.5, matY + cell * 0.5, endX, endY], P.gold, 3.0, intro * 0.85, false, false, false, 12);
    drawGlowDot(g, endX, endY, 7, P.white, {a: intro * (1 - onAt(b, 1920, 40)), glow: 14});
  }

  const [trOut, trIn] = phaseSwap(traceReveal);
  if (trOut > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\Sigma} \\in \\mathbb{R}^{d \\times d}`, matX + matW * 0.5, 812, 34, 'formula', {
      a: intro * 0.96 * trOut,
    });
  }
  if (trIn > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\mathrm{tr}(\\Sigma)} = \\sum_{j=1}^{d}\\textcolor{${P.gold}}{\\Sigma_{jj}}`, matX + matW * 0.5, 812, 34, 'formula', {
      a: intro * 0.96 * trIn,
    });
  }

  // ---- RIGHT STAGE (x = 875..1825, y = 175..810): Explained Variance Ratio + Thin Top-k PCA ----
  const rx = 1365;

  // Upper-right centerpiece equation
  if (e1Out > 0.01) {
    const aEq1 = intro * onAt(b, 670, 36) * e1Out;
    if (aEq1 > 0.01) {
      g.tex(
        `\\frac{\\sum_{j=1}^{k} \\textcolor{${P.gold}}{\\lambda_j}}{\\sum_{j=1}^{d} \\textcolor{${P.coral}}{\\lambda_j}}`,
        rx,
        245,
        54,
        'formula',
        {a: aEq1, write: onAt(b, 700, 52)},
      );
      safeText(g, 'Full Spectrum Cost', rx, 358, 22, 'anchor', {color: P.coral, a: aEq1 * 0.88});
    }
  }
  if (e2In > 0.01) {
    g.tex(
      `\\frac{\\sum_{j=1}^{k} \\textcolor{${P.gold}}{\\lambda_j}}{\\textcolor{${P.cyan}}{\\mathrm{tr}(\\Sigma)}}`,
      rx - 220,
      245,
      54,
      'formula',
      {a: intro * e2In, glow: 8},
    );
    g.tex(
      `\\textcolor{${P.cyan}}{\\mathrm{tr}(\\Sigma)} = \\sum_{j=1}^{d}\\Sigma_{jj} = \\sum_{j=1}^{d}\\lambda_j`,
      rx + 185,
      245,
      32,
      'formula',
      {a: intro * e2In},
    );
  }

  // Flow ribbon from Sigma's main diagonal into the denominator / total variance bar
  if (traceReveal > 0.25) {
    const ribT = ease((traceReveal - 0.25) / 0.75);
    g.bezier([matX + matW + 18, matY + matW - 26], [820, 720], [855, 670], [918, 670], P.cyan, {
      st: 3.0,
      a: intro * 0.85,
      t: ribT,
      arrow: true,
      glow: 10,
    });
  }

  // Middle-right: Thin PCA Top-k (k = 3) eigenvector strips (numerator)
  const stripX = 935;
  const stripY = 425;
  const stripW = 840;
  const top3 = [
    {idx: 1, frac: 0.44, col: P.gold},
    {idx: 2, frac: 0.27, col: P.cyan},
    {idx: 3, frac: 0.17, col: P.green},
  ];
  for (let i = 0; i < 3; i++) {
    const sy = stripY + i * 54;
    const item = top3[i];
    const barW = stripW * item.frac * 1.45;
    g.tex(`\\textcolor{${item.col}}{u_${item.idx}}`, stripX - 28, sy + 18, 24, 'formula', {a: intro * 0.92});
    g.gradRect([stripX, sy, barW, 34], item.col, item.col, {
      dir: 'x',
      line: P.white,
      st: 1.2,
      a: intro * (0.45 + 0.5 * thinPcaT),
      glow: 6 + 8 * thinPcaT,
      main: true,
    });
    g.tex(`\\textcolor{${item.col}}{\\lambda_${item.idx}}`, stripX + barW + 34, sy + 18, 24, 'formula', {
      a: intro * 0.94,
    });
  }

  // Lower-right: Explained Variance Fraction Bar (88.4% captured by top k = 3 out of tr(Sigma))
  const barY = 648;
  const barW = 840;
  const barH = 44;
  const capFrac = 0.884;
  g.rect([stripX, barY, barW, barH], P.axis, 2.0, intro * 0.85, true);
  g.gradRect([stripX, barY, barW * capFrac, barH], P.gold, P.cyan, {
    dir: 'x',
    line: P.white,
    st: 1.6,
    a: intro * 0.92,
    glow: 10,
    main: true,
  });
  g.gradRect([stripX + barW * capFrac, barY, barW * (1 - capFrac), barH], P.coral, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.0,
    a: intro * mix(0.45, 0.22, traceReveal),
    main: false,
  });

  // Annotations below bar (y = 740..810)
  g.tex(`\\textcolor{${P.gold}}{\\text{Top }k=3:\\;88.4\\%}`, stripX + barW * 0.44, 738, 30, 'formula', {
    a: intro * 0.96,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\mathrm{tr}(\\Sigma) = 100\\%}`, stripX + barW - 110, 804, 28, 'formula', {
    a: intro * (0.4 + 0.6 * traceReveal),
  });
  safeText(g, 'Thin PCA Only', stripX + 115, 804, 22, 'anchor', {
    color: P.gold,
    a: intro * (0.35 + 0.65 * thinPcaT),
  });
};

// ============================================================================
// Scene 50: s50_scree_tailoff_and_subspace (2502f, stable: [1150, 2127])
// ============================================================================
export const s50_scree_tailoff_and_subspace: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const eigs = [4.6, 2.85, 1.65, 0.92, 0.54, 0.11, 0.08, 0.06, 0.05, 0.04, 0.035, 0.03, 0.025, 0.02, 0.018, 0.015, 0.012, 0.01];
  const totalEig = eigs.reduce((s, v) => s + v, 0);

  const growCurve = onAt(b, 140, 420); // scree bars & curve grow left-to-right (done well before 1150!)
  const elbowA = onAt(b, 940, 80); // elbow highlight & energy ratio (done before 1150!)
  const compressT = onAt(b, 1540, 500); // 3D noisy cloud collapses cleanly onto low-rank signal ribbon (done at 2040, before 2127!)

  safeText(g, 'Scree Curve', 540, 62, 26, 'anchor', {color: P.cyan, a: intro * 0.95});
  swapLabel(g, 'Signal vs Noise Tail', 'Intrinsic Subspace', 1460, 62, 26, onAt(b, 1600, 80), {
    colorA: P.coral,
    colorB: P.gold,
    baseAlpha: intro * 0.95,
  });

  // Top-left explained variance ratio (writes 1015..1068, finished cleanly BEFORE stableFrame 1150!)
  const ratioA = intro * onAt(b, 1000, 36);
  if (ratioA > 0.01) {
    g.tex(
      `\\frac{\\sum_{j=1}^{5} \\textcolor{${P.gold}}{\\lambda_j}}{\\mathrm{tr}(\\Sigma)} = \\textcolor{${P.gold}}{95.4\\%}`,
      680,
      148,
      36,
      'formula',
      {a: ratioA, write: onAt(b, 1015, 52), glow: 6},
    );
  }

  // ---- LEFT STAGE (x = 95..1015, y = 175..805): Iconic Scree Curve + Cumulative Energy ----
  const ax = createAxes2D({
    x0: 130,
    y0: 765,
    x1: 995,
    y1: 195,
    xRange: [0, 19],
    yRange: [0, 5.0],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [1, 5, 10, 15, 18],
    yTicks: [1, 2, 3, 4, 5],
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });
  g.tex('\\lambda_j', 84, 212, 28, 'formula', {color: P.cyan, a: intro * 0.92});
  g.tex('j', 1034, 765, 26, 'formula', {color: P.gloss, a: intro * 0.92});

  const screePts: Point[] = [];
  const cumPts: Point[] = [];
  let runSum = 0;
  const colW = 34;

  for (let i = 0; i < eigs.length; i++) {
    const j = i + 1;
    const isSignal = j <= 5;
    const barProg = ease((growCurve * eigs.length - i) / 2.2);
    const val = eigs[i] * barProg;
    runSum += eigs[i];
    const cx = ax.px(j);
    const topY = ax.py(val);
    const h = ax.y0 - topY;

    if (h > 1.2) {
      g.gradRect(
        [cx - colW * 0.5, topY, colW, h],
        isSignal ? P.cyan : P.coral,
        isSignal ? P.gold : P.orange,
        {
          dir: 'y',
          line: isSignal ? P.white : P.coral,
          st: isSignal ? 1.6 : 1.0,
          a: intro * (isSignal ? 0.92 : mix(0.88, 0.58, compressT)),
          glow: isSignal ? 8 : 0,
          main: true,
        },
      );
    }
    if (barProg > 0.05) {
      screePts.push([cx, ax.py(val)]);
      cumPts.push([cx, ax.py(4.75 * (runSum / totalEig))]);
    }
  }

  // Luminous scree envelope curve
  if (screePts.length >= 2) {
    g.path(screePts, P.white, 3.0, intro * 0.92, false, false, 8);
    for (let i = 0; i < Math.min(5, screePts.length); i++) {
      drawGlowDot(g, screePts[i][0], screePts[i][1], 5.2, P.gold, {a: intro, glow: 10});
    }
  }

  // Subtle cumulative energy curve
  const cumA = intro * elbowA * 0.62;
  if (cumA > 0.01 && cumPts.length >= 2) {
    g.path(cumPts, P.green, 2.2, cumA, false, true, 4);
  }

  // Sharp elbow divider at k = 5.5
  if (elbowA > 0.01) {
    const ex = ax.px(5.5);
    g.line([ex, ax.y0, ex, ax.y1 + 20], P.gold, 2.6, intro * elbowA * 0.9, false, false, true, 10);
    safeText(g, 'Signal (k=5)', ax.px(3.0), 828, 22, 'anchor', {color: P.gold, a: intro * elbowA * 0.95});
    safeText(g, 'Noise Tail', ax.px(12.2), 828, 22, 'anchor', {color: P.coral, a: intro * elbowA * 0.9});
  }

  // ---- RIGHT STAGE (cx = 1460, cy = 485): 3D Noisy Cloud Tightening onto Low-Rank Signal Ribbon ----
  const rx = 1460;
  const ry = 485;
  const yaw = -0.68 + 0.00032 * b.frame;
  const cam = makeCam3D({yaw, pitch: 0.4, dist: 5.2, cx: rx, cy: ry, scale: 830, target: [0, 0, 0]});

  drawGrid3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.25, 1.25],
    z: -0.75,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.22,
    borderAlpha: intro * 0.5,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.55, 1.55],
    yRange: [-1.25, 1.25],
    zRange: [-0.75, 1.15],
    origin: [-1.55, -1.25, -0.75],
    ticks: 4,
    color: P.axis,
    a: intro * 0.68,
    st: 1.6,
    main: true,
  });

  // Glowing low-rank intrinsic signal ribbon surface
  drawSurface3D(
    g,
    cam,
    (u, v) => [u, v, 0.28 * u - 0.18 * v + 0.12 * Math.sin(u * 1.4)],
    [-1.45, 1.45],
    [-0.95, 0.95],
    {
      nu: 14,
      nv: 10,
      color: P.cyan,
      color2: P.gold,
      wireColor: P.lightCyan,
      wireSt: 0.75,
      a: intro * mix(0.24, 0.56, compressT),
      main: true,
    },
  );

  // Spine curve along the intrinsic signal manifold
  const spine: Vec3[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = mix(-1.45, 1.45, i / 32);
    spine.push([u, 0, 0.28 * u + 0.12 * Math.sin(u * 1.4)]);
  }
  drawCurve3D(g, cam, spine, P.gold, {st: 3.4, a: intro * mix(0.45, 0.98, compressT), glow: 10});

  // 3D points: start as wild noisy cloud, smoothly filter perpendicular noise -> tighten onto signal subspace!
  const noiseScale = mix(1.0, 0.04, compressT);
  const [nColW, sColW] = crossfade(compressT);
  for (const {base, noise} of S50_MANIFOLD) {
    const cur: Vec3 = [
      base[0] + noise[0] * noiseScale,
      base[1] + noise[1] * noiseScale,
      base[2] + noise[2] * noiseScale,
    ];
    const pCur = cam.project(cur);
    const pBase = cam.project(base);
    if (pCur.visible && pBase.visible && nColW > 0.04) {
      g.line([pCur.x, pCur.y, pBase.x, pBase.y], P.coral, 1.1, intro * nColW * 0.42, false, false);
    }
    if (pCur.visible) {
      if (nColW > 0.01) drawGlowDot(g, pCur.x, pCur.y, 4.2, P.coral, {a: intro * nColW * 0.85, glow: 5});
      if (sColW > 0.01) drawGlowDot(g, pCur.x, pCur.y, 4.4, P.gold, {a: intro * sColW * 0.94, glow: 8});
    }
  }

  // Bottom-right dimension readout (smooth phaseSwap)
  const [dimOut, dimIn] = phaseSwap(compressT);
  if (dimOut > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\text{Raw }\\mathbb{R}^d}`, rx, 828, 30, 'formula', {a: intro * 0.94 * dimOut});
  }
  if (dimIn > 0.01) {
    g.tex(`\\mathbb{R}^d \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\mathbb{R}^k}\\quad(k \\ll d)`, rx, 828, 30, 'formula', {a: intro * 0.94 * dimIn});
  }
};
