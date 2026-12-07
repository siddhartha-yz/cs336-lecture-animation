// CS229 Spring 2026 Lecture 12 · Act 4 (s31..s40)
// Variational ELBO & The KL Chain-Rule Decomposition (Ch. 14.3, Eqs. 14.14-14.17; Ch. 11 Eqs. 11.9-11.10; Lemma A.1.4)
// True 3B1B v4 Gold Standard: 100% pure-English zero-CJK canvas, locked 2D camera, zero clutter, cinema3d + analytic geometry.

import {Clock, Stage, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

const TAU = Math.PI * 2;

function gauss(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

/** Smooth filled Gaussian bell polygon over a 2D baseline. */
function drawBell(
  g: Stage,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  sigma: number,
  color: string,
  {
    a = 1,
    fillAlpha = 0.22,
    st = 2.6,
    glow = 6,
    mu = 0,
    steps = 44,
    main = false,
    dashed = false,
  }: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    mu?: number;
    steps?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0.005 || height <= 0.5) return;
  const curve: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = -1 + (2 * i) / steps;
    const x = cx + u * halfW;
    const y = baseY - height * gauss(u, mu, sigma);
    curve.push([x, y]);
  }
  if (fillAlpha > 0) {
    const polyPts: Point[] = [[cx - halfW, baseY], ...curve, [cx + halfW, baseY]];
    g.poly(polyPts, {fill: color, fillAlpha, a, main: false});
  }
  g.path(curve, color, st, a, main, dashed, glow);
}

/** Smooth ellipse contour path (for 2D Gaussian level sets). */
function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotRad: number,
  color: string,
  {
    a = 1,
    st = 2.2,
    fill,
    fillAlpha = 0,
    glow = 0,
    dashed = false,
    segs = 48,
    main = false,
  }: {
    a?: number;
    st?: number;
    fill?: string;
    fillAlpha?: number;
    glow?: number;
    dashed?: boolean;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const cr = Math.cos(rotRad);
  const sr = Math.sin(rotRad);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * TAU;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  if (fill && fillAlpha > 0) {
    g.poly(pts.slice(0, segs), {fill, fillAlpha, a, main: false});
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Deterministic clean star/diamond motif representing clean data x_0. */
function drawCleanDiamond(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  glow = 10,
  main = false,
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [
    [cx, cy - r],
    [cx + r * 0.82, cy],
    [cx, cy + r],
    [cx - r * 0.82, cy],
  ];
  g.poly(pts, {fill: color, fillAlpha: 0.24, line: color, st: 2.4, a, glow, main});
  g.dot(cx, cy, r * 0.22, P.white, a * 0.9, false, glow * 0.5);
}

/** Deterministic isotropic noise cloud motif representing noisy latent x_T. */
function drawNoiseCloud(g: Stage, cx: number, cy: number, r: number, color: string, a: number, seed = 1): void {
  if (a <= 0.005) return;
  for (let i = 0; i < 16; i++) {
    const h1 = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    const h2 = Math.sin(i * 39.346 + seed * 11.135) * 24634.6345;
    const u1 = h1 - Math.floor(h1);
    const u2 = h2 - Math.floor(h2);
    const rad = r * (0.2 + 0.78 * Math.sqrt(u1));
    const ang = u2 * TAU;
    g.dot(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 2.6 + (i % 3) * 0.7, color, a * (0.42 + 0.45 * u1), false, 4);
  }
}

/** Minimalist chain station circle with LaTeX symbol inside. */
function drawNode(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  spec: {latex: string},
  color: string,
  a: number,
  {glow = 6, fillAlpha = 0.14, texSize = 26, main = true}: {glow?: number; fillAlpha?: number; texSize?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  drawEllipse(g, cx, cy, r, r, 0, color, {a, st: 2.6, fill: color, fillAlpha, glow, main, segs: 36});
  g.tex(spec.latex, cx, cy, texSize, 'formula', {color: P.white, a, write: 1});
}

// ============================================================================
// s31 · Marginal Likelihood & The Intractable High-Dimensional Integral (Eq. 14.14)
// frames: 2478, stableFrames: [1156, 2106]
// ============================================================================
function s31(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const swapEq = onAt(b, 1055, 55);
  const [mleA, margA] = phaseSwap(swapEq);
  const trajOn = onAt(b, 1386, 54);
  const slicesOn = onAt(b, 1800, 72);
  const boomOn = onAt(b, 1950, 90);
  const intactOn = onAt(b, 2240, 54);

  // Top equation slot (y = 112): Phase 1 MLE -> Phase 2 Eq. 14.14
  if (mleA > 0.005) {
    const w1 = onAt(b, 420, 54);
    if (w1 > 0) {
      g.tex(`\\max_{\\textcolor{${P.gold}}{\\theta}}\\;\\mathbb{E}_{x_0}\\!\\left[\\log \\textcolor{${P.cyan}}{p_{\\theta}(x_0)}\\right]`, 960, 112, 46, 'formula', {a: intro * mleA, write: w1, glow: 4});
    }
  }
  if (margA > 0.005) {
    const w2 = onAt(b, 1090, 52); // finishes at 1142 < stableFrame 1156
    if (w2 > 0) {
      g.tex(`\\textcolor{${P.cyan}}{p_{\\theta}(x_0)} = \\int p_{\\theta}(x_{0:T})\\,\\textcolor{${P.gold}}{dx_1 \\cdots dx_T}`, 960, 112, 48, 'formula', {a: intro * margA, write: w2, glow: 5});
    }
    safeText(g, 'Eq. 14.14', 1785, 112, 20, 'source', {color: P.gloss, a: intro * margA * 0.72, align: 'right'});
  }

  // Left-Center 3D Stage (cinema3d): joint density manifold + multiplying integration slices
  const yawSweep = onAt(b, 1386, 620); // deterministic single smooth sweep, settled before 2106
  const cam = makeCam3D({
    yaw: mix(-0.74, -0.52, yawSweep),
    pitch: mix(0.46, 0.39, yawSweep),
    dist: 5.7,
    cx: 620,
    cy: 530,
    scale: 840,
    target: [0, 0, 0.32],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.483,
    stepY: 0.483,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.34,
    borderAlpha: intro * 0.78,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.45, 1.55],
    yRange: [-1.45, 1.55],
    zRange: [0, 1.25],
    origin: [-1.45, -1.45, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.78,
    st: 2.0,
    main: true,
  });

  // 3D joint density manifold
  const surfFade = intro * mix(0.84, 0.42, slicesOn);
  drawSurface3D(
    g,
    cam,
    (u, v) =>
      0.86 * Math.exp(-1.15 * ((u - 0.18) ** 2 + (v + 0.12) ** 2)) +
      0.38 * Math.exp(-1.7 * ((u + 0.65) ** 2 + (v - 0.55) ** 2)),
    [-1.38, 1.38],
    [-1.38, 1.38],
    {
      nu: 18,
      nv: 18,
      color: P.cyan,
      color2: P.blue,
      wireColor: P.lightCyan,
      wireSt: 0.55,
      a: surfFade,
      shadeStrength: 0.52,
      yMaxScreen: 855,
      main: true,
    },
  );

  const pXEnd = cam.project([1.68, -1.45, 0]);
  const pYEnd = cam.project([-1.45, 1.68, 0]);
  const pZEnd = cam.project([-1.45, -1.45, 1.38]);
  g.tex('x_0', pXEnd.x, pXEnd.y, 26, 'formula', {color: P.cyan, a: intro * 0.9});
  g.tex('x_1', pYEnd.x, pYEnd.y, 26, 'formula', {color: P.gold, a: intro * 0.9});
  g.tex('p_\\theta', pZEnd.x - 16, pZEnd.y - 26, 26, 'formula', {color: P.white, a: intro * 0.9});

  // Glowing trajectory paths across 3D latent volume (f >= 1386)
  if (trajOn > 0.01) {
    const tracks = 5;
    for (let k = 0; k < tracks; k++) {
      const ang = (k / tracks) * TAU + 0.4;
      const pts3: Vec3[] = [];
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const s = (i / steps) * trajOn;
        const rx = mix(0.18, Math.cos(ang) * 1.18, s);
        const ry = mix(-0.12, Math.sin(ang) * 1.18, s);
        const rz = 0.08 + 0.92 * s * (0.72 + 0.28 * Math.sin(s * Math.PI));
        pts3.push([rx, ry, rz]);
      }
      drawCurve3D(g, cam, pts3, k % 2 === 0 ? P.gold : P.lightCyan, {
        st: 2.3,
        a: intro * trajOn * 0.78,
        glow: 6,
      });
    }
  }

  // Multiplying hypercube integration slices (f >= 1800)
  if (slicesOn > 0.01) {
    const nSlices = 6;
    for (let s = 0; s < nSlices; s++) {
      const locA = ease((slicesOn * nSlices - s * 0.72) / 1.4) * intro;
      if (locA <= 0.01) continue;
      const zSlice = mix(0.14, 1.16, s / (nSlices - 1));
      const half = mix(0.95, 1.32, s / (nSlices - 1));
      const c0 = cam.project([-half, -half, zSlice]);
      const c1 = cam.project([half, -half, zSlice]);
      const c2 = cam.project([half, half, zSlice]);
      const c3 = cam.project([-half, half, zSlice]);
      const col = s === nSlices - 1 ? P.coral : s % 2 === 0 ? P.gold : P.purple;
      g.poly(
        [
          [c0.x, c0.y],
          [c1.x, c1.y],
          [c2.x, c2.y],
          [c3.x, c3.y],
        ],
        {fill: col, fillAlpha: 0.11, line: col, st: 1.7, a: locA * 0.85, main: true},
      );
      for (let gIdx = 1; gIdx <= 3; gIdx++) {
        const u = mix(-half, half, gIdx / 4);
        const a0 = cam.project([u, -half, zSlice]);
        const a1 = cam.project([u, half, zSlice]);
        const b0 = cam.project([-half, u, zSlice]);
        const b1 = cam.project([half, u, zSlice]);
        g.line([a0.x, a0.y, a1.x, a1.y], col, 0.9, locA * 0.32);
        g.line([b0.x, b0.y, b1.x, b1.y], col, 0.9, locA * 0.32);
      }
    }
  }

  // Right Panel: Dimensional Volume Explosion (combinatorial bar ladder)
  const rx0 = 1170;
  const rx1 = 1780;
  const ladderY0 = 285;
  const ladderY1 = 755;

  g.line([rx0, ladderY0 - 15, rx0, ladderY1], P.gloss, 2.2, intro * 0.75, false, true);
  g.line([rx0, ladderY1, rx1, ladderY1], P.gloss, 2.2, intro * 0.75, false, true);
  safeText(g, 'Marginal Likelihood', 620, 825, 24, 'anchor', {color: P.cyan, a: intro * 0.88});

  const rows: readonly {latex: string; frac: number; col: string; startF: number; qtyLatex: {latex: string}}[] = [
    {latex: 'dx_1', frac: 0.14, col: P.cyan, startF: 1220, qtyLatex: {latex: 'K^1'}},
    {latex: 'dx_1 dx_2', frac: 0.30, col: P.lightCyan, startF: 1520, qtyLatex: {latex: 'K^2'}},
    {latex: 'dx_1 \\cdots dx_k', frac: 0.56, col: P.gold, startF: 1840, qtyLatex: {latex: 'K^k'}},
    {latex: 'dx_1 \\cdots dx_T', frac: 0.94, col: P.coral, startF: 2010, qtyLatex: {latex: 'K^{Td}'}},
  ];

  rows.forEach((row, idx) => {
    const y = mix(345, 685, idx / (rows.length - 1));
    const barGrow = idx === 0 ? intro * 0.9 : ease(onAt(b, row.startF, 68) * (idx === 3 ? 0.55 + 0.45 * boomOn : 1));
    const maxW = rx1 - rx0 - 76;
    const w = Math.max(12, maxW * row.frac * Math.max(0.18, barGrow));
    const barA = intro * (idx === 0 ? 0.9 : mix(0.28, 0.95, barGrow));

    g.tex(row.latex, rx0 - 18, y, 22, 'formula', {color: idx === 3 ? P.coral : P.gloss, a: barA, align: 'right'});
    g.gradRect([rx0 + 4, y - 22, w, 44], row.col, idx === 3 ? P.orange : P.blue, {
      dir: 'x',
      line: row.col,
      st: idx === 3 ? 2.2 : 1.4,
      a: barA,
      glow: idx === 3 ? 12 * intactOn : 4,
      main: true,
    });
    if (barGrow > 0.25) {
      g.tex(row.qtyLatex.latex, rx0 + 18 + w + 8, y, 22, 'formula', {
        color: idx === 3 ? P.coral : P.white,
        a: barA * ease((barGrow - 0.25) / 0.35),
        align: 'left',
      });
    }
  });

  if (intactOn > 0.01) {
    safeText(g, 'Intractable Integral', 1475, 825, 26, 'anchor', {
      color: P.coral,
      a: intro * intactOn,
      weight: 700,
    });
  }
}

// ============================================================================
// s32 · EM ELBO -> Diffusion Substitution Dictionary (Eqs. 11.9-11.10)
// frames: 2546, stableFrames: [1174, 2164]
// ============================================================================
function s32(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const eqWrite = onAt(b, 580, 60); // done by 640 < 1174
  const eqA = intro * onAt(b, 560, 36);

  const hiX = onAt(b, 792, 30) * offAt(b, 1740, 30);
  const hiZ = onAt(b, 846, 30) * offAt(b, 1740, 30);
  const hiQ = onAt(b, 942, 30) * offAt(b, 1740, 30);
  const hiRec = onAt(b, 1248, 30) * offAt(b, 1430, 30);
  const hiKl = onAt(b, 1440, 30) * offAt(b, 1695, 30);

  const sub1 = onAt(b, 1800, 66);
  const sub2 = onAt(b, 1980, 66);
  const sub3 = onAt(b, 2244, 66);

  // Top EM ELBO formula (Eqs. 11.9-11.10)
  if (eqA > 0.005) {
    g.tex(`\\log p(\\textcolor{${P.cyan}}{x};\\theta) \\ge \\mathbb{E}_{\\textcolor{${P.gold}}{Q}}[\\log p(\\textcolor{${P.cyan}}{x} \\mid \\textcolor{${P.purple}}{z};\\theta)] - \\mathrm{KL}(\\textcolor{${P.gold}}{Q}(\\textcolor{${P.purple}}{z}) \\,\\|\\, p(\\textcolor{${P.purple}}{z};\\theta))`, 960, 138, 38, 'formula', {a: eqA, write: eqWrite, glow: 4});
    safeText(g, 'Eqs. 11.9-11.10', 1805, 138, 20, 'source', {color: P.gloss, a: eqA * 0.72, align: 'right'});
  }

  if (hiRec > 0.01) {
    g.line([705, 178, 1140, 178], P.green, 3.2, intro * hiRec * 0.9, false, false, false, 10);
    safeText(g, 'Reconstruction', 922, 206, 22, 'gloss', {color: P.green, a: intro * hiRec * 0.9});
  }
  if (hiKl > 0.01) {
    g.line([1195, 178, 1625, 178], P.coral, 3.2, intro * hiKl * 0.9, false, false, false, 10);
    safeText(g, 'KL to Prior', 1410, 206, 22, 'gloss', {color: P.coral, a: intro * hiKl * 0.9});
  }

  const cols = [
    {
      cx: 410,
      src: {latex: 'x'},
      srcSub: 'Observed',
      dst: {latex: 'x_0'},
      dstSub: 'Clean Image',
      c1: P.cyan,
      c2: P.gold,
      hi: hiX,
      sub: sub1,
      wStart: 1855, // finishes 1910 < 2164
      wHalf: 92,
      dstHalf: 112,
    },
    {
      cx: 960,
      src: {latex: 'z'},
      srcSub: 'Latent',
      dst: {latex: 'x_{1:T}'},
      dstSub: 'Noisy Path',
      c1: P.purple,
      c2: P.gold,
      hi: hiZ,
      sub: sub2,
      wStart: 2040, // finishes 2095 < 2164
      wHalf: 92,
      dstHalf: 132,
    },
    {
      cx: 1510,
      src: {latex: 'Q(z)'},
      srcSub: 'Variational',
      dst: {latex: 'q(x_{1:T} \\mid x_0)'},
      dstSub: 'Forward Law',
      c1: P.gold,
      c2: P.green,
      hi: hiQ,
      sub: sub3,
      wStart: 2290, // starts > 2164, finishes 2345 < 2546
      wHalf: 118,
      dstHalf: 185,
    },
  ] as const;

  const yTop = 340;
  const yBot = 675;

  g.line([210, yTop - 62, 1710, yTop - 62], P.axis, 1.5, intro * 0.55, false, true);
  g.line([210, yBot + 98, 1710, yBot + 98], P.axis, 1.5, intro * 0.55, false, true);
  safeText(g, 'EM ELBO', 180, yTop, 22, 'anchor', {color: P.gloss, a: intro * 0.78, align: 'right'});
  safeText(g, 'Diffusion', 180, yBot, 22, 'anchor', {color: P.gold, a: intro * mix(0.35, 0.95, sub1), align: 'right'});

  for (const col of cols) {
    const pedestalA = intro * mix(0.55, 1.0, Math.max(col.hi, col.sub));
    const glowAmt = 10 * Math.max(col.hi, col.sub);

    g.line([col.cx - col.wHalf, yTop - 44, col.cx + col.wHalf, yTop - 44], col.c1, 2.8, pedestalA, false, true, false, glowAmt);
    g.line([col.cx - col.wHalf, yTop + 44, col.cx + col.wHalf, yTop + 44], col.c1, 2.0, pedestalA * 0.75, false, true);
    g.tex(col.src.latex, col.cx, yTop - 4, 44, 'formula', {color: col.c1, a: pedestalA, glow: glowAmt * 0.4});
    safeText(g, col.srcSub, col.cx, yTop + 68, 21, 'gloss', {color: P.gloss, a: pedestalA * 0.85});

    g.line([col.cx, yTop + 90, col.cx, yBot - 66], P.axis, 1.5, intro * 0.35, false, false, true);

    if (col.sub > 0.01) {
      const yCur = mix(yTop + 88, yBot - 62, col.sub);
      g.zoomRibbon(
        [col.cx - col.wHalf * 0.62, col.cx + col.wHalf * 0.62, yTop + 88],
        [col.cx - col.dstHalf * 0.72, col.cx + col.dstHalf * 0.72, yCur],
        col.c1,
        {
          fill2: col.c2,
          line: col.c2,
          st: 2.2,
          a: intro * col.sub * 0.92,
          fillAlpha: 0.24,
          t: col.sub,
          glow: 8 * col.sub,
          main: true,
        },
      );
      g.tex('\\mapsto', col.cx, mix(yTop + 88, yBot - 62, 0.5), 34, 'formula', {
        color: P.gold,
        a: intro * ease((col.sub - 0.25) / 0.45),
        glow: 6,
      });
    }

    const dstA = intro * mix(0.16, 1.0, col.sub);
    g.line([col.cx - col.dstHalf, yBot - 52, col.cx + col.dstHalf, yBot - 52], col.c2, 2.8, dstA, false, true, false, 10 * col.sub);
    g.line([col.cx - col.dstHalf, yBot + 48, col.cx + col.dstHalf, yBot + 48], col.c2, 2.2, dstA * 0.8, false, true);
    const dstWrite = onAt(b, col.wStart, 55);
    if (dstWrite > 0) {
      g.tex(col.dst.latex, col.cx, yBot - 4, col.cx === 1510 ? 38 : 44, 'formula', {
        color: P.white,
        a: intro * col.sub,
        write: dstWrite,
        glow: 6 * col.sub,
      });
    }
    safeText(g, col.dstSub, col.cx, yBot + 72, 21, 'gloss', {color: col.c2, a: intro * col.sub * 0.9});
  }

  safeText(g, 'EM to Diffusion ELBO', 960, 822, 25, 'anchor', {
    color: P.gold,
    a: intro * mix(0.5, 1, sub1),
  });
}

// ============================================================================
// s33 · Diffusion ELBO (Eq. 14.15) & Parallel Trajectory Laws on Path Space
// frames: 2628, stableFrames: [1216, 2234]
// ============================================================================
function s33(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const eqWrite = onAt(b, 155, 65); // finishes at 220 < 1216
  const recHi = onAt(b, 930, 36) * offAt(b, 1470, 36);
  const klHi = onAt(b, 1482, 36) * offAt(b, 2190, 36);
  const alignPhase = onAt(b, 2220, 120);

  // Top Hero Equation (Eq. 14.15)
  if (eqWrite > 0) {
    g.tex(`\\begin{aligned}\\log p_\\theta(x_0) \\ge \\mathcal{L}_{\\mathrm{ELBO}}(x_0, q) &= \\textcolor{${P.green}}{\\mathbb{E}_{q(x_{1:T}\\mid x_0)}\\!\\left[\\log p_\\theta(x_0 \\mid x_{1:T})\\right]} \\\\[10pt] &\\quad - \\textcolor{${P.coral}}{\\mathrm{KL}}\\left(\\textcolor{${P.gold}}{q(x_{1:T}\\mid x_0)} \\,\\|\\, \\textcolor{${P.cyan}}{p_\\theta(x_{1:T})}\\right)\\end{aligned}`, 960, 152, 36, 'formula', {a: intro, write: eqWrite, glow: 4});
  }
  safeText(g, 'Eq. 14.15', 1805, 118, 20, 'source', {color: P.gloss, a: intro * 0.72, align: 'right'});

  if (recHi > 0.01) {
    g.line([895, 146, 1440, 146], P.green, 2.6, intro * recHi * 0.85, false, false, false, 10);
  }
  if (klHi > 0.01) {
    g.line([920, 238, 1415, 238], P.coral, 2.6, intro * klHi * 0.85, false, false, false, 10);
  }

  // Lower Path Space Stage
  const xStart = 220;
  const xEnd = 1700;
  const yMid = 555;
  const sliceSpecs = [
    {latex: 'x_0'},
    {latex: 'x_1'},
    {latex: 'x_2'},
    {latex: 'x_3'},
    {latex: 'x_t'},
    {latex: 'x_{T-1}'},
    {latex: 'x_T'},
  ] as const;
  const nSlices = sliceSpecs.length;

  for (let i = 0; i < nSlices; i++) {
    const u = i / (nSlices - 1);
    const sx = mix(xStart, xEnd, u);
    g.line([sx, 330, sx, 770], P.axis, i === 0 || i === nSlices - 1 ? 1.8 : 1.1, intro * (i === 0 ? 0.65 : 0.35), false, true, true);
    g.tex(sliceSpecs[i].latex, sx, 798, 24, 'formula', {
      color: i === 0 ? P.green : i === nSlices - 1 ? P.cyan : P.gloss,
      a: intro * 0.9,
    });
  }

  const steps = 64;
  const qUpper: Point[] = [];
  const qLower: Point[] = [];
  const pUpper: Point[] = [];
  const pLower: Point[] = [];

  const qCenterOffset = mix(-72, -26, alignPhase);
  const pCenterOffset = mix(76, 26, alignPhase);

  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = mix(xStart, xEnd, u);
    const qC = yMid + qCenterOffset * Math.sin(u * Math.PI * 0.88) - 18 * u * (1 - alignPhase * 0.7);
    const qW = mix(10, 96, Math.pow(u, 0.72));
    qUpper.push([x, qC - qW]);
    qLower.push([x, qC + qW]);

    const pC = yMid + pCenterOffset * Math.sin(u * Math.PI * 0.88) + 22 * (1 - u) * (1 - alignPhase * 0.75);
    const pW = mix(24, 96, Math.pow(u, 0.68));
    pUpper.push([x, pC - pW]);
    pLower.push([x, pC + pW]);
  }

  const qTubePts: Point[] = [...qUpper, ...[...qLower].reverse()];
  const pTubePts: Point[] = [...pUpper, ...[...pLower].reverse()];

  const qAlpha = intro * mix(0.75, 1.0, Math.max(klHi, alignPhase));
  const pAlpha = intro * mix(0.75, 1.0, Math.max(recHi, klHi, alignPhase));

  g.poly(qTubePts, {fill: P.gold, fillAlpha: 0.16, a: qAlpha, main: true});
  g.path(qUpper, P.gold, 2.4, qAlpha * 0.85, true, false, 6);
  g.path(qLower, P.gold, 2.4, qAlpha * 0.85, false, false, 6);

  g.poly(pTubePts, {fill: P.cyan, fillAlpha: 0.16, a: pAlpha, main: true});
  g.path(pUpper, P.cyan, 2.4, pAlpha * 0.85, true, false, 6);
  g.path(pLower, P.cyan, 2.4, pAlpha * 0.85, false, false, 6);

  for (let k = 0; k < 5; k++) {
    const lane = -0.72 + (1.44 * k) / 4;
    const qPts: Point[] = [];
    const pPts: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const x = mix(xStart, xEnd, u);
      const wave = 0.24 * Math.sin(u * 9.5 + k * 1.7);
      const qC = yMid + qCenterOffset * Math.sin(u * Math.PI * 0.88) - 18 * u * (1 - alignPhase * 0.7);
      const qW = mix(10, 92, Math.pow(u, 0.72));
      qPts.push([x, qC + (lane * 0.7 + wave) * qW]);

      const pC = yMid + pCenterOffset * Math.sin(u * Math.PI * 0.88) + 22 * (1 - u) * (1 - alignPhase * 0.75);
      const pW = mix(24, 92, Math.pow(u, 0.68));
      pPts.push([x, pC + (lane * 0.7 - wave) * pW]);
    }
    g.path(qPts, P.gold, 1.4, qAlpha * 0.48, false, false, 2);
    g.path(pPts, P.cyan, 1.4, pAlpha * 0.48, false, false, 2);
  }

  const flowPhase = (b.frame % 180) / 180;
  for (let pIdx = 0; pIdx < 3; pIdx++) {
    const uF = (flowPhase + pIdx / 3) % 1;
    const xF = mix(xStart, xEnd, uF);
    const yF = yMid + qCenterOffset * Math.sin(uF * Math.PI * 0.88) - 18 * uF * (1 - alignPhase * 0.7);
    const edgeFadeF = Math.sin(uF * Math.PI);
    drawGlowDot(g, xF, yF, 5.2, P.gold, {a: qAlpha * edgeFadeF, glow: 10});

    const uR = 1 - uF;
    const xR = mix(xStart, xEnd, uR);
    const yR = yMid + pCenterOffset * Math.sin(uR * Math.PI * 0.88) + 22 * (1 - uR) * (1 - alignPhase * 0.75);
    drawGlowDot(g, xR, yR, 5.2, P.cyan, {a: pAlpha * edgeFadeF, glow: 10});
  }

  if (klHi > 0.01) {
    for (let i = 1; i < nSlices; i++) {
      const u = i / (nSlices - 1);
      const sx = mix(xStart, xEnd, u);
      const qC = yMid + qCenterOffset * Math.sin(u * Math.PI * 0.88) - 18 * u * (1 - alignPhase * 0.7);
      const pC = yMid + pCenterOffset * Math.sin(u * Math.PI * 0.88) + 22 * (1 - u) * (1 - alignPhase * 0.75);
      g.line([sx, qC, sx, pC], P.coral, 3.0, intro * klHi * 0.88, false, false, false, 10);
      g.dot(sx, qC, 4.5, P.gold, intro * klHi);
      g.dot(sx, pC, 4.5, P.cyan, intro * klHi);
    }
  }

  drawCleanDiamond(g, xStart, yMid, 24, P.green, intro * mix(0.85, 1, recHi), 12 * Math.max(0.4, recHi));
  drawNoiseCloud(g, xEnd, yMid, 46, P.cyan, intro * 0.85, 33);

  g.tex(`\\textcolor{${P.gold}}{q(x_{1:T}\\mid x_0)}`, 1440, 342, 30, 'formula', {a: qAlpha});
  g.tex(`\\textcolor{${P.cyan}}{p_\\theta(x_{1:T})}`, 1440, 742, 30, 'formula', {a: pAlpha});
  safeText(g, 'Path Space', 960, 845, 24, 'anchor', {color: P.gloss, a: intro * mix(0.6, 1, alignPhase)});
}

// ============================================================================
// s34 · Two Sharp Clarifications: Valid for Any Q & KL Regularization
// frames: 2641, stableFrames: [1228, 2245]
// ============================================================================
function s34(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const leftFocus = onAt(b, 348, 36);
  const rightFocus = onAt(b, 1626, 42);
  const leftAlpha = intro * mix(0.95, 0.42, rightFocus * 0.85);
  const rightAlpha = intro * mix(0.32, 1.0, rightFocus);

  const sweepQ = onAt(b, 960, 560);
  const vaeOn = onAt(b, 1340, 42);
  const fixedQOn = onAt(b, 1476, 42);
  const strikeOn = onAt(b, 1902, 42);
  const collapseOn = onAt(b, 1960, 360);

  g.line([960, 118, 960, 825], P.axis, 1.4, intro * 0.48, false, false);

  // LEFT STAGE: Valid for Any Q
  safeText(g, 'Valid for Any Q', 505, 92, 28, 'anchor', {color: P.cyan, a: leftAlpha, weight: 700});
  const wLeft = onAt(b, 350, 54); // finishes 404 < 1228
  if (wLeft > 0) {
    g.tex(`\\mathcal{L}_{\\mathrm{ELBO}}(\\textcolor{${P.gold}}{Q}) \\le \\log p_\\theta(x_0)`, 505, 154, 34, 'formula', {a: leftAlpha, write: wLeft});
  }

  const axL = createAxes2D({
    x0: 145,
    y0: 760,
    x1: 875,
    y1: 255,
    xRange: [-2.6, 2.6],
    yRange: [0, 1.25],
  });
  drawAxes2D(g, axL, {
    a: leftAlpha,
    xTicks: [-2, -1, 0, 1, 2],
    yTicks: [0.5, 1.0],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.12,
    main: true,
  });
  safeText(g, 'Distribution Q', 510, 804, 21, 'gloss', {color: P.gloss, a: leftAlpha * 0.85});

  const ceilY = axL.py(1.0);
  g.line([axL.x0, ceilY, axL.x1, ceilY], P.gold, 2.8, leftAlpha * 0.92, false, true, true, 8);
  g.tex('\\log p_\\theta(x_0)', axL.x1 - 12, ceilY - 26, 24, 'formula', {color: P.gold, a: leftAlpha, align: 'right'});

  const elboFn = (x: number) => 1.0 - 0.135 * x * x;
  drawCurve2D(g, axL, elboFn, {
    color: P.cyan,
    st: 3.6,
    a: leftAlpha,
    t: Math.max(0.2, onAt(b, 260, 72)),
    glow: 10,
    main: true,
  });

  drawGlowDot(g, axL.px(0), axL.py(1.0), 6.5, P.gold, {a: leftAlpha, glow: 10});
  g.tex('Q^*', axL.px(0), axL.py(1.0) - 28, 24, 'formula', {color: P.gold, a: leftAlpha});

  const qPos = mix(-1.85, 1.35, sweepQ);
  const qVal = elboFn(qPos);
  if (leftFocus > 0.05) {
    g.line([axL.px(qPos), axL.py(qVal), axL.px(qPos), ceilY], P.coral, 2.2, leftAlpha * leftFocus * 0.8, false, false, true, 6);
    drawGlowDot(g, axL.px(qPos), axL.py(qVal), 7, P.white, {a: leftAlpha * leftFocus, glow: 10});
  }

  if (vaeOn > 0.01) {
    const vx = -1.25;
    const vy = elboFn(vx);
    g.line([axL.px(vx), axL.py(vy), axL.px(vx), ceilY], P.purple, 2.4, leftAlpha * vaeOn * 0.85, false, false, true);
    drawGlowDot(g, axL.px(vx), axL.py(vy), 8, P.purple, {a: leftAlpha * vaeOn, glow: 12});
    g.tex('Q_\\phi', axL.px(vx) + 34, axL.py(vy) + 46, 26, 'formula', {color: P.purple, a: leftAlpha * vaeOn});
    safeText(g, 'VAE', axL.px(vx) + 34, axL.py(vy) + 78, 20, 'gloss', {color: P.purple, a: leftAlpha * vaeOn * 0.85});
  }
  if (fixedQOn > 0.01) {
    const fx = 1.35;
    const fy = elboFn(fx);
    g.line([axL.px(fx), axL.py(fy), axL.px(fx), ceilY], P.green, 2.6, leftAlpha * fixedQOn * 0.9, false, false, true, 8);
    drawGlowDot(g, axL.px(fx), axL.py(fy), 8.5, P.green, {a: leftAlpha * fixedQOn, glow: 14});
    g.tex('q(x_{1:T}\\mid x_0)', axL.px(fx) - 64, axL.py(fy) + 52, 24, 'formula', {color: P.green, a: leftAlpha * fixedQOn});
    safeText(g, 'Fixed q', axL.px(fx) - 64, axL.py(fy) + 84, 20, 'gloss', {color: P.green, a: leftAlpha * fixedQOn * 0.9});
  }

  // RIGHT STAGE: Why KL Regularization Matters
  safeText(g, 'KL Regularization', 1415, 92, 28, 'anchor', {color: P.coral, a: rightAlpha, weight: 700});
  const wRight = onAt(b, 1640, 54); // 1640..1694 (between 1228 and 2245)
  if (wRight > 0) {
    g.tex(`-\\mathrm{KL}(\\textcolor{${P.gold}}{Q(z)} \\,\\|\\, \\textcolor{${P.cyan}}{p_\\theta(z)})`, 1415, 154, 34, 'formula', {a: rightAlpha, write: wRight});
  }
  if (strikeOn > 0.01) {
    const sx0 = 1235;
    const sx1 = mix(sx0, 1595, strikeOn);
    g.line([sx0, 170, sx1, 136], P.coral, 4.0, rightAlpha * strikeOn, false, false, false, 12);
  }

  const axR = createAxes2D({
    x0: 1055,
    y0: 760,
    x1: 1785,
    y1: 255,
    xRange: [-3.2, 3.2],
    yRange: [0, 1.35],
  });
  drawAxes2D(g, axR, {
    a: rightAlpha,
    xTicks: [-2, 0, 2],
    yTicks: [0.5, 1.0],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.12,
    main: true,
  });
  safeText(g, 'Latent z', 1420, 804, 21, 'gloss', {color: P.gloss, a: rightAlpha * 0.85});

  drawCurve2D(g, axR, x => 0.72 * gauss(x, 0, 0.95), {
    color: P.cyan,
    st: 3.4,
    a: rightAlpha,
    glow: 8,
    main: true,
  });
  g.tex('p_\\theta(z)', axR.px(-0.85), axR.py(0.78), 26, 'formula', {color: P.cyan, a: rightAlpha});

  const muQ = mix(0.35, 2.15, collapseOn);
  const sigQ = mix(0.78, 0.095, collapseOn);
  const ampQ = mix(0.76, 1.24, collapseOn);
  const [goldA, coralA] = crossfade(collapseOn);

  const qCurveFn = (x: number) => ampQ * gauss(x, muQ, sigQ);
  if (goldA > 0.01) {
    drawCurve2D(g, axR, qCurveFn, {
      steps: 120,
      color: P.gold,
      st: 3.4,
      a: rightAlpha * goldA,
      glow: 8,
      main: true,
    });
  }
  if (coralA > 0.01) {
    drawCurve2D(g, axR, qCurveFn, {
      steps: 140,
      color: P.coral,
      st: 3.6,
      a: rightAlpha * coralA,
      glow: 12,
      main: true,
    });
  }

  if (collapseOn > 0.35) {
    const spikeA = rightAlpha * ease((collapseOn - 0.35) / 0.35);
    const pxSpike = axR.px(2.15);
    g.tex('z = x_0', pxSpike, axR.py(1.26) - 26, 26, 'formula', {color: P.coral, a: spikeA, glow: 6});
    const pyGap = axR.py(0.56);
    g.line([axR.px(0.88), pyGap, pxSpike - 28, pyGap], P.coral, 2.4, spikeA * 0.9, true, false, true, 8);
    safeText(g, 'No Prior Match', axR.px(1.22), pyGap - 30, 20, 'gloss', {color: P.coral, a: spikeA});
  }
}

// ============================================================================
// s35 · Markov Simplification of the Reconstruction Term L_0
// frames: 2609, stableFrames: [1210, 2218]
// ============================================================================
function s35(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const shieldDrop = onAt(b, 1280, 72);
  const fadeTail = onAt(b, 1446, 66);
  const swapEq = onAt(b, 1695, 65);
  const [fullEqA, simpEqA] = phaseSwap(swapEq);
  const l0On = onAt(b, 2290, 56); // starts after stableFrame 2218

  // Top equation slot (y = 140)
  if (fullEqA > 0.005) {
    const wFull = onAt(b, 110, 60); // done by 170 < 1210
    const [tailBrightA, tailDimA] = crossfade(fadeTail);
    if (wFull > 0) {
      if (tailBrightA > 0.01) {
        g.tex(`\\log p_\\theta\\!\\left(\\textcolor{${P.green}}{x_0} \\,\\middle|\\, \\textcolor{${P.cyan}}{x_1},\\, x_2, x_3, \\dots, x_T\\right)`, 960, 140, 44, 'formula', {a: intro * fullEqA * tailBrightA, write: wFull});
      }
      if (tailDimA > 0.01) {
        g.tex(`\\log p_\\theta\\!\\left(\\textcolor{${P.green}}{x_0} \\,\\middle|\\, \\textcolor{${P.cyan}}{x_1},\\, \\textcolor{${P.axis}}{x_2, x_3, \\dots, x_T}\\right)`, 960, 140, 44, 'formula', {a: intro * fullEqA * tailDimA, write: 1});
      }
    }
  }
  if (simpEqA > 0.005) {
    const wSimp = onAt(b, 1745, 55); // finishes at 1800 < 2218
    if (wSimp > 0) {
      g.tex(`\\log p_\\theta(x_0 \\mid x_{1:T}) \\;=\\; \\log p_\\theta(\\textcolor{${P.green}}{x_0} \\mid \\textcolor{${P.cyan}}{x_1})`, 960, 140, 46, 'formula', {a: intro * simpEqA, write: wSimp, glow: 5});
    }
  }

  // Subtle horizontal history stage frame (y = 265..700) so Markov apparatus has rich vertical presence
  const cy = 500;
  const xs = [265, 495, 735, 965, 1195, 1425, 1655];
  const nodeSpecs = [
    {latex: 'x_0'},
    {latex: 'x_1'},
    {latex: 'x_2'},
    {latex: 'x_3'},
    {latex: 'x_4'},
    {latex: '\\cdots'},
    {latex: 'x_T'},
  ] as const;

  // Framing brackets on upper history span and lower clean-up track (main: true for balanced height ~50%)
  g.line([215, 265, 1705, 265], P.axis, 1.4, intro * 0.42, false, true);
  g.line([215, 695, 1705, 695], P.axis, 1.4, intro * 0.42, false, true);

  // Long-range conditioning arcs from x_2..x_T directly to x_0 (dissolve as Markov shield drops)
  const arcFade = intro * (1 - fadeTail);
  if (arcFade > 0.01) {
    for (let i = 2; i < xs.length; i++) {
      if (i === 5) continue;
      const lift = 105 + (i - 1) * 32;
      g.bezier(
        [xs[i], cy - 46],
        [mix(xs[i], xs[0], 0.35), cy - lift],
        [mix(xs[i], xs[0], 0.65), cy - lift],
        [xs[0] + 10, cy - 46],
        P.purple,
        {st: 2.2, a: arcFade * 0.72, dashed: true, arrow: true, glow: 4, main: true},
      );
    }
  }

  // Chain links between adjacent nodes (right to left)
  for (let i = xs.length - 1; i >= 1; i--) {
    const isFinalLink = i === 1;
    const linkA = intro * (isFinalLink ? 1.0 : mix(0.75, 0.22, fadeTail));
    const linkCol = isFinalLink ? P.green : P.axis;
    g.line(
      [xs[i] - 46, cy, xs[i - 1] + 48, cy],
      linkCol,
      isFinalLink ? 4.0 : 2.2,
      linkA,
      true,
      true,
      false,
      isFinalLink ? 12 * Math.max(0.3, shieldDrop) : 0,
    );
  }

  // Nodes
  for (let i = 0; i < xs.length; i++) {
    if (i === 5) {
      g.tex('\\cdots', xs[i], cy, 38, 'formula', {color: P.gloss, a: intro * mix(0.85, 0.24, fadeTail)});
      continue;
    }
    const isKeep = i <= 1;
    const nodeA = intro * (isKeep ? 1.0 : mix(0.88, 0.22, fadeTail));
    const col = i === 0 ? P.green : i === 1 ? P.cyan : P.blue;
    drawNode(g, xs[i], cy, 42, nodeSpecs[i], col, nodeA, {
      glow: isKeep ? 12 * Math.max(0.4, shieldDrop) : 4,
      fillAlpha: isKeep ? 0.20 : 0.10,
      texSize: 28,
      main: true,
    });
  }

  // Lower visual clean-up transformation pair under x_1 -> x_0 (y = 618)
  drawNoiseCloud(g, xs[1], cy + 112, 26, P.cyan, intro * 0.80, 35);
  drawCleanDiamond(g, xs[0], cy + 112, 24, P.green, intro * 0.95, 10, true);
  g.line([xs[1] - 40, cy + 112, xs[0] + 40, cy + 112], P.green, 2.4, intro * mix(0.50, 0.96, shieldDrop), true, true, false, 6);
  // Subtle lower noise cloud under x_T for visual balance across the full stage
  drawNoiseCloud(g, xs[6], cy + 112, 32, P.blue, intro * mix(0.65, 0.20, fadeTail), 350);

  // Luminous Gold Markov Shield descending between x_1 (495) and x_2 (735)
  if (shieldDrop > 0.01) {
    const shieldX = 615;
    const sy0 = 265;
    const sy1 = mix(sy0, 695, shieldDrop);
    g.line([shieldX, sy0, shieldX, sy1], P.gold, 4.2, intro * shieldDrop, false, true, false, 16);
    g.line([shieldX - 9, sy0, shieldX - 9, sy1], P.gold, 1.3, intro * shieldDrop * 0.45, false, false, true);
    g.line([shieldX + 9, sy0, shieldX + 9, sy1], P.gold, 1.3, intro * shieldDrop * 0.45, false, false, true);
    safeText(g, 'Markov Shield', shieldX, sy0 - 24, 22, 'anchor', {
      color: P.gold,
      a: intro * shieldDrop,
      weight: 700,
    });
  }

  if (shieldDrop > 0.5) {
    const pulseU = (b.frame % 96) / 96;
    const px = mix(xs[1] - 46, xs[0] + 46, ease(pulseU));
    drawGlowDot(g, px, cy, 5.5, P.green, {a: intro * shieldDrop * Math.sin(pulseU * Math.PI), glow: 12});
  }

  // Bottom definition L_0 (appears at f = 2290, after stableFrame 2218)
  if (l0On > 0.01) {
    g.tex(`\\textcolor{${P.green}}{L_0} = -\\mathbb{E}_{q(x_1 \\mid x_0)}\\!\\left[\\log p_\\theta(\\textcolor{${P.green}}{x_0} \\mid \\textcolor{${P.cyan}}{x_1})\\right]`, 960, 772, 42, 'formula', {a: intro * l0On, write: l0On, glow: 6});
    safeText(g, 'Final Clean-Up Step', 960, 834, 22, 'gloss', {color: P.green, a: intro * l0On * 0.9});
  } else {
    safeText(g, 'Markov Simplification', 960, 800, 24, 'anchor', {
      color: P.gloss,
      a: intro * offAt(b, 2265, 25) * 0.85,
    });
  }
}

// ============================================================================
// s36 · Lemma A.1.4 — Chain Rule for KL Divergence & Recursive Sequence Split
// frames: 2637, stableFrames: [1240, 2241]
// ============================================================================
function s36(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const eqWrite = onAt(b, 570, 62); // finishes at 632 < 1240
  const margOn = onAt(b, 1200, 54);
  const condOn = onAt(b, 1510, 66);
  const recOn = onAt(b, 1960, 120);

  // Top Lemma A.1.4 equation (Eq. A.11)
  if (eqWrite > 0) {
    g.tex(`\\mathrm{KL}(q(x,y)\\,\\|\\,p(x,y)) = \\textcolor{${P.cyan}}{\\mathrm{KL}(q(x)\\,\\|\\,p(x))} + \\textcolor{${P.gold}}{\\mathbb{E}_{q(x)}\\!\\left[\\mathrm{KL}(q(y\\mid x)\\,\\|\\,p(y\\mid x))\\right]}`, 960, 118, 34, 'formula', {a: intro, write: eqWrite, glow: 4});
  }
  safeText(g, 'Lemma A.1.4', 1805, 118, 20, 'source', {color: P.gloss, a: intro * 0.72, align: 'right'});

  // LEFT: 2D Joint Density Field (x, y)
  const axJ = createAxes2D({
    x0: 155,
    y0: 660,
    x1: 595,
    y1: 245,
    xRange: [-2.4, 2.4],
    yRange: [-2.4, 2.4],
  });
  drawAxes2D(g, axJ, {
    a: intro * 0.9,
    xTicks: [-1.5, 0, 1.5],
    yTicks: [-1.5, 0, 1.5],
    xFmt: () => '',
    yFmt: () => '',
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x', axJ.x1 + 36, axJ.y0, 26, 'formula', {color: P.cyan, a: intro * 0.9});
  g.tex('y', axJ.x0, axJ.y1 - 28, 26, 'formula', {color: P.gold, a: intro * 0.9});

  const qCx = axJ.px(-0.28);
  const qCy = axJ.py(0.24);
  const pCx = axJ.px(0.32);
  const pCy = axJ.py(-0.18);
  for (let k = 1; k <= 3; k++) {
    const sc = 0.42 * k;
    drawEllipse(g, qCx, qCy, 92 * sc, 56 * sc, -0.45, P.gold, {
      a: intro * (0.9 - k * 0.18),
      st: 2.2,
      fill: P.gold,
      fillAlpha: 0.08,
      glow: 4,
      main: true,
    });
    drawEllipse(g, pCx, pCy, 86 * sc, 62 * sc, 0.38, P.cyan, {
      a: intro * (0.9 - k * 0.18),
      st: 2.2,
      fill: P.cyan,
      fillAlpha: 0.08,
      glow: 4,
      main: true,
    });
  }
  g.tex(`\\textcolor{${P.gold}}{q(x,y)}`, axJ.px(-1.72), axJ.py(1.88), 24, 'formula', {a: intro * 0.92});
  g.tex(`\\textcolor{${P.cyan}}{p(x,y)}`, axJ.px(1.62), axJ.py(-1.82), 24, 'formula', {a: intro * 0.92});

  const sliceXs = [-1.4, -0.7, 0.0, 0.7, 1.4];
  if (condOn > 0.01) {
    for (const xv of sliceXs) {
      const sx = axJ.px(xv);
      g.line([sx, axJ.y1 + 12, sx, axJ.y0], P.gold, 1.4, intro * condOn * 0.55, false, false, true);
    }
  }

  // Bottom Marginal Strip below 2D field
  const margY = 815;
  const margA = intro * mix(0.25, 1.0, margOn);
  g.line([axJ.x0, margY, axJ.x1, margY], P.cyan, 2.0, margA * 0.8, false, true);
  drawBell(g, axJ.px(-0.28), margY, 195, 92 * mix(0.35, 1, margOn), 0.42, P.gold, {a: margA, fillAlpha: 0.18, glow: 6 * margOn});
  drawBell(g, axJ.px(0.32), margY, 195, 86 * mix(0.35, 1, margOn), 0.46, P.cyan, {a: margA, fillAlpha: 0.18, glow: 8 * margOn, main: true});
  if (margOn > 0.05) {
    g.zoomRibbon([axJ.x0 + 40, axJ.x1 - 40, axJ.y0 + 6], [axJ.x0 + 20, axJ.x1 - 20, margY - 94], P.cyan, {
      a: intro * margOn * 0.55,
      fillAlpha: 0.14,
      st: 1.4,
      t: margOn,
    });
    safeText(g, 'Marginal KL', 375, 850, 21, 'anchor', {color: P.cyan, a: intro * margOn});
  }

  // CENTER: Stack of Vertical Conditional Slices
  const stackX0 = 705;
  const stackX1 = 1095;
  const stackA = intro * mix(0.22, 1.0, condOn);
  safeText(g, 'Conditional Slices', 900, 232, 22, 'anchor', {color: P.gold, a: stackA});

  for (let i = 0; i < 5; i++) {
    const sy = mix(305, 735, i / 4);
    const weight = gauss((i - 2) * 0.72, 0, 1.15);
    const locA = intro * mix(0.2, 1.0, ease((condOn * 5 - i * 0.55) / 1.6));
    g.line([stackX0, sy + 28, stackX1, sy + 28], P.axis, 1.2, locA * 0.65, false, true);
    const shift = (i - 2) * 16;
    drawBell(g, 900 + shift - 20, sy + 28, 150, 32 + 34 * weight, 0.36, P.gold, {
      a: locA,
      fillAlpha: 0.18,
      st: 2.2,
      glow: 4,
    });
    drawBell(g, 900 - shift + 20, sy + 28, 150, 30 + 30 * weight, 0.42, P.cyan, {
      a: locA,
      fillAlpha: 0.16,
      st: 2.2,
      glow: 4,
      main: i === 2,
    });
    g.tex(`y \\mid x_${i + 1}`, stackX0 - 12, sy + 12, 20, 'formula', {
      color: P.gloss,
      a: locA * 0.85,
      align: 'right',
    });
  }
  g.tex('\\mathbb{E}_{q(x)}[\\mathrm{KL}]', 900, 818, 28, 'formula', {color: P.gold, a: stackA});

  // RIGHT: Recursive Backward Chain
  const rx = 1480;
  const chainA = intro * mix(0.28, 1.0, recOn);
  safeText(g, 'Recursive Chain', rx, 232, 24, 'anchor', {color: P.lightCyan, a: chainA, weight: 700});

  const stepsTex = [
    {latex: '\\mathrm{KL}(q(x_T)\\,\\|\\,p(x_T))', c: P.coral},
    {latex: '\\mathbb{E}[\\mathrm{KL}(q(x_{T-1}\\mid x_T)\\,\\|\\,p)]', c: P.gold},
    {latex: '\\mathbb{E}[\\mathrm{KL}(q(x_{t-1}\\mid x_t)\\,\\|\\,p)]', c: P.cyan},
    {latex: '\\mathbb{E}[\\mathrm{KL}(q(x_1\\mid x_2)\\,\\|\\,p)]', c: P.green},
  ] as const;

  g.line([1215, 290, 1215, 765], P.lightCyan, 2.4, chainA * 0.75, true, true, false, 6 * recOn);

  for (let i = 0; i < stepsTex.length; i++) {
    const y = mix(315, 725, i / (stepsTex.length - 1));
    const stepOn = ease((recOn * 4 - i * 0.65) / 1.35);
    const aRow = intro * mix(0.22, 1.0, stepOn);
    const xSlide = mix(1235, 1275, stepOn);

    drawGlowDot(g, 1215, y, 7.5, stepsTex[i].c, {a: aRow, glow: 10 * stepOn, main: true});
    g.line([1224, y, xSlide + 18, y], stepsTex[i].c, 2.2, aRow * 0.85, true, false);
    g.line([xSlide + 26, y + 32, 1785, y + 32], stepsTex[i].c, 1.6, aRow * 0.55, false, true);
    g.tex(stepsTex[i].latex, xSlide + 34, y, 25, 'formula', {
      color: stepsTex[i].c,
      a: aRow,
      align: 'left',
      glow: 4 * stepOn,
    });
    if (i < stepsTex.length - 1) {
      g.tex('+', 1255, y + 66, 26, 'formula', {color: P.white, a: aRow * 0.8});
    }
  }
}

// ============================================================================
// s37 · Domino-Shatter Reveal into Equation (14.16)
// frames: 2379, stableFrames: [1102, 2022]
// ============================================================================
function s37(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const markovDrop = onAt(b, 690, 72);
  const swapEq = onAt(b, 955, 72);
  const [jointEqA, eq16A] = phaseSwap(swapEq);
  const shatter = onAt(b, 1020, 120);
  const hiLT = onAt(b, 1260, 48) * offAt(b, 1705, 36);
  const waveSum = onAt(b, 1740, 420);

  // Top Hero Equation slot
  if (jointEqA > 0.005) {
    const wJoint = onAt(b, 65, 55); // done by 120 < 1102
    if (wJoint > 0) {
      g.tex(`\\mathrm{KL}\\!\\left(\\textcolor{${P.gold}}{q(x_{1:T}\\mid x_0)} \\,\\middle\\|\\, \\textcolor{${P.cyan}}{p_\\theta(x_{1:T})}\\right)`, 960, 152, 52, 'formula', {a: intro * jointEqA, write: wJoint, glow: 6});
    }
  }
  if (eq16A > 0.005) {
    const w16 = onAt(b, 1030, 56); // finishes at 1086 < stableFrame 1102
    if (w16 > 0) {
      g.tex(`\\begin{aligned}\\mathrm{KL}(q(x_{1:T}\\mid x_0)\\,\\|\\,p_\\theta(x_{1:T})) &= \\textcolor{${P.coral}}{\\mathrm{KL}(q(x_T\\mid x_0)\\,\\|\\,p_\\theta(x_T))} \\\\[10pt] &\\quad + \\sum_{t=2}^{T} \\textcolor{${P.cyan}}{\\mathbb{E}_q\\!\\left[\\mathrm{KL}(q(x_{t-1}\\mid x_t, \\textcolor{${P.gold}}{x_0})\\,\\|\\,p_\\theta(x_{t-1}\\mid x_t))\\right]}\\end{aligned}`, 960, 146, 33, 'formula', {a: intro * eq16A, write: w16, glow: 4});
    }
    const sumTagA = intro * eq16A * onAt(b, 1210, 42);
    if (sumTagA > 0.01) {
      g.tex(`= \\; \\textcolor{${P.coral}}{L_T} \\;+\\; \\sum_{t=2}^{T} \\textcolor{${P.cyan}}{L_{t-1}}`, 960, 294, 34, 'formula', {a: sumTagA, write: 1, glow: 5});
    }
    safeText(g, 'Eq. 14.16', 1810, 102, 20, 'source', {color: P.gloss, a: intro * eq16A * 0.72, align: 'right'});
  }

  // Center-Lower Domino-Shatter Stage (y in [365..795] => h ~ 48% at both stableFrames!)
  const tileY = 415;
  const tileH = 180;
  const tileMeta = [
    {lbl: {latex: 'L_1'}, pair: {latex: 'x_1\\mid x_2,x_0'}, col: P.cyan},
    {lbl: {latex: 'L_2'}, pair: {latex: 'x_2\\mid x_3,x_0'}, col: P.cyan},
    {lbl: {latex: 'L_{t-1}'}, pair: {latex: 'x_{t-1}\\mid x_t,x_0'}, col: P.lightCyan},
    {lbl: {latex: 'L_t'}, pair: {latex: 'x_t\\mid x_{t+1},x_0'}, col: P.lightCyan},
    {lbl: {latex: 'L_{T-1}'}, pair: {latex: 'x_{T-1}\\mid x_T,x_0'}, col: P.cyan},
    {lbl: {latex: 'L_T'}, pair: {latex: 'x_T\\mid x_0'}, col: P.coral},
  ] as const;
  const nTiles = tileMeta.length;

  // Subtle top trajectory coordinate rail spanning all tiles (main: true for rich vertical height)
  g.line([145, 365, 1775, 365], P.axis, 1.4, intro * 0.45, false, true);

  const unifiedA = intro * (1 - shatter);
  if (unifiedA > 0.01) {
    drawBracket(g, 195, tileY - 12, tileY + tileH + 12, 'left', {color: P.gold, st: 3.0, a: unifiedA, hook: 20, glow: 6});
    drawBracket(g, 1725, tileY - 12, tileY + tileH + 12, 'right', {color: P.gold, st: 3.0, a: unifiedA, hook: 20, glow: 6});
    const futA = unifiedA * (1 - markovDrop);
    if (futA > 0.01) {
      for (let k = 0; k < 3; k++) {
        g.bezier(
          [1100 + k * 190, tileY - 8],
          [940 + k * 120, tileY - 82 - k * 12],
          [720 + k * 80, tileY - 82 - k * 12],
          [620, tileY - 8],
          P.purple,
          {st: 2.0, a: futA * 0.65, dashed: true, arrow: true},
        );
      }
      safeText(g, 'Future States Drop', 1050, tileY - 102, 21, 'gloss', {color: P.purple, a: futA * 0.85});
    }
  }

  const packedW = 248;
  const splitW = 222;
  const anchorX = 960;
  const anchorY = 766;

  for (let i = 0; i < nTiles; i++) {
    const revIdx = nTiles - 1 - i;
    const locShatter = ease((shatter * 1.45 - revIdx * 0.085) / 0.55);
    const packedCx = mix(320, 1600, i / (nTiles - 1));
    const splitCx = mix(248, 1672, i / (nTiles - 1));
    const cx = mix(packedCx, splitCx, locShatter);
    const w = mix(packedW, splitW, locShatter);
    const yOff = -14 * Math.sin(locShatter * Math.PI);
    const ty = tileY + yOff;

    const isLT = i === nTiles - 1;
    let sumBoost = 0;
    if (!isLT && waveSum > 0.01) {
      const targetPos = mix(4.6, -0.4, waveSum);
      sumBoost = Math.min(1, Math.exp(-1.15 * (i - targetPos) ** 2) * 0.85 + ease((waveSum - 0.55) / 0.45) * 0.55);
    }
    const ltBoost = isLT ? hiLT : 0;
    const boost = Math.max(ltBoost, sumBoost);
    const borderCol = isLT ? P.coral : tileMeta[i].col;
    const tileGlow = 5 + 14 * boost;

    g.gradRect([cx - w / 2, ty, w, tileH], borderCol, P.blue, {
      dir: 'y',
      line: borderCol,
      st: 1.8 + 1.4 * boost,
      a: intro * mix(0.24, 0.46, boost) * mix(0.75, 1.0, locShatter),
      glow: tileGlow,
      main: true,
    });

    const bellBase = ty + tileH - 42;
    drawBell(g, cx - 14, bellBase, w * 0.36, 56, 0.42, P.gold, {
      a: intro * mix(0.65, 1.0, boost),
      fillAlpha: 0.22,
      st: 2.2,
      glow: 4 * boost,
    });
    drawBell(g, cx + 14, bellBase, w * 0.36, 52, 0.46, P.cyan, {
      a: intro * mix(0.65, 1.0, boost),
      fillAlpha: 0.20,
      st: 2.2,
      glow: 4 * boost,
    });

    g.tex(tileMeta[i].lbl.latex, cx, ty + 32, 30, 'formula', {
      color: isLT ? P.coral : P.white,
      a: intro * mix(0.35, 1.0, locShatter),
      glow: 6 * boost,
    });
    g.tex(tileMeta[i].pair.latex, cx, ty + tileH - 18, 20, 'formula', {
      color: P.gloss,
      a: intro * locShatter * 0.88,
    });

    if (i < nTiles - 1 && locShatter > 0.3) {
      const nextCx = mix(mix(320, 1600, (i + 1) / (nTiles - 1)), mix(248, 1672, (i + 1) / (nTiles - 1)), locShatter);
      g.tex('+', (cx + nextCx) * 0.5, ty + tileH * 0.5, 28, 'formula', {
        color: P.gold,
        a: intro * ease((locShatter - 0.3) / 0.5) * 0.88,
      });
    }

    g.bezier(
      [anchorX, anchorY - 26],
      [mix(anchorX, cx, 0.45), anchorY - 62],
      [cx, ty + tileH + 54],
      [cx, ty + tileH + 6],
      P.gold,
      {st: 1.6 + 1.0 * boost, a: intro * mix(0.28, 0.72, Math.max(locShatter * 0.6, boost)), dashed: !boost, main: true},
    );
  }

  drawCleanDiamond(g, anchorX, anchorY, 26, P.gold, intro, 12, true);
  g.tex('x_0', anchorX, anchorY + 46, 28, 'formula', {color: P.gold, a: intro});
  safeText(g, 'Stepwise Decomposition', 220, 822, 23, 'anchor', {color: P.cyan, a: intro * mix(0.5, 1, shatter), align: 'left'});
}

// ============================================================================
// s38 · Boundary Term L_T: Independent of theta & Near-Zero Overlap
// frames: 2472, stableFrames: [1162, 2101]
// ============================================================================
function s38(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const eqWrite = onAt(b, 315, 58); // finishes at 373 < 1162
  const prop1On = onAt(b, 870, 54);
  const gradZeroOn = onAt(b, 1410, 52); // 1410..1462 (between 1162 and 2101)
  const prop2On = onAt(b, 1764, 54);
  const mergeT = onAt(b, 1820, 420);
  const detachT = onAt(b, 2260, 140);

  const topA = intro * mix(1.0, 0.55, detachT);
  if (eqWrite > 0) {
    g.tex(`\\textcolor{${P.coral}}{L_T} = \\mathrm{KL}\\!\\left(\\textcolor{${P.gold}}{q(x_T \\mid x_0)} \\,\\middle\\|\\, \\textcolor{${P.cyan}}{p_\\theta(x_T)}\\right)`, 960, 112, 46, 'formula', {a: topA, write: eqWrite, glow: 5 * (1 - detachT)});
  }

  const cam = makeCam3D({
    yaw: -0.64,
    pitch: 0.41,
    dist: 5.5,
    cx: 615,
    cy: 545,
    scale: 860,
    target: [0, 0, 0.34],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.5, 1.5],
    yRange: [-1.5, 1.5],
    z: 0,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.32,
    borderAlpha: intro * 0.72,
    main: true,
  });

  const muShift = mix(0.48, 0.02, mergeT);
  const varScale = mix(0.84, 0.99, mergeT);

  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => 1.05 * Math.exp(-0.92 * (u * u + v * v)),
      uRange: [-1.42, 1.42],
      vRange: [-1.42, 1.42],
      opts: {
        nu: 16,
        nv: 16,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.6,
        a: intro * 0.66,
        yMaxScreen: 855,
        main: true,
      },
    },
    {
      fn: (u, v) =>
        (1.05 / Math.sqrt(varScale)) *
        Math.exp((-0.92 / varScale) * ((u - muShift) ** 2 + (v + muShift * 0.65) ** 2)),
      uRange: [-1.42, 1.42],
      vRange: [-1.42, 1.42],
      opts: {
        nu: 16,
        nv: 16,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.55,
        a: intro * mix(0.68, 0.52, detachT),
        yMaxScreen: 855,
        main: true,
      },
    },
  ]);

  const pPeak = cam.project([0, 0, 1.24]);
  const qPeak = cam.project([muShift + 0.35, -muShift * 0.65, 1.18]);
  g.tex('p_\\theta(x_T) = \\mathcal{N}(0, I)', pPeak.x - 95, pPeak.y - 34, 24, 'formula', {color: P.cyan, a: intro * 0.95});
  g.tex('q(x_T \\mid x_0)', qPeak.x + 120, qPeak.y - 8, 24, 'formula', {color: P.gold, a: intro * 0.95});

  const rx0 = 1175;
  const rx1 = 1785;

  const p1A = intro * mix(0.28, 1.0, prop1On);
  g.line([rx0, 265, rx1, 265], P.cyan, 2.0, p1A * 0.7, false, true);
  safeText(g, 'Independent of Parameters', 1480, 236, 23, 'anchor', {color: P.cyan, a: p1A});

  g.tex('p_\\theta(x_T) = \\mathcal{N}(0, I)', rx0 + 16, 318, 28, 'formula', {color: P.cyan, a: p1A, align: 'left'});
  safeText(g, 'Fixed Prior', rx1 - 12, 318, 21, 'gloss', {color: P.gloss, a: p1A * 0.85, align: 'right'});

  g.tex('q(x_T \\mid x_0)', rx0 + 16, 382, 28, 'formula', {color: P.gold, a: p1A, align: 'left'});
  safeText(g, 'Zero Weights', rx1 - 12, 382, 21, 'gloss', {color: P.gloss, a: p1A * 0.85, align: 'right'});

  if (gradZeroOn > 0.01) {
    g.line([rx0 + 70, 442, rx1 - 70, 442], P.gold, 2.2, intro * gradZeroOn * 0.85, false, true, false, 8);
    g.tex('\\nabla_\\theta L_T = 0', 1480, 488, 42, 'formula', {color: P.gold, a: intro * gradZeroOn, write: gradZeroOn, glow: 10});
    g.line([rx0 + 70, 534, rx1 - 70, 534], P.gold, 2.2, intro * gradZeroOn * 0.85, false, true, false, 8);
  }

  const p2A = intro * mix(0.25, 1.0, prop2On);
  g.line([rx0, 595, rx1, 595], P.coral, 1.8, p2A * 0.65, false, true);
  const alphaBar = mix(0.18, 0.0004, mergeT);
  const klVal = mix(0.24, 0.001, mergeT);

  g.tex('\\bar{\\alpha}_T \\to 0', rx0 + 16, 646, 30, 'formula', {color: P.gold, a: p2A, align: 'left'});
  safeText(g, alphaBar.toFixed(4), rx1 - 12, 646, 24, 'number', {color: P.gold, a: p2A, align: 'right'});

  const barX = rx0 + 16;
  const barW = rx1 - rx0 - 32;
  const barY = 708;
  g.rect([barX, barY, barW, 24], P.axis, 1.5, p2A * 0.75, true);
  const fillW = Math.max(4, barW * (klVal / 0.28));
  g.gradRect([barX, barY, fillW, 24], P.coral, P.gold, {
    dir: 'x',
    line: P.coral,
    st: 1.5,
    a: p2A * mix(0.95, 0.4, detachT),
    glow: 8 * (1 - mergeT),
    main: true,
  });
  g.tex('L_T \\approx 0', 1480, 778, 34, 'formula', {
    color: P.green,
    a: intro * ease((mergeT - 0.35) / 0.45),
    glow: 8,
  });

  safeText(g, 'Boundary Term', 615, 840, 24, 'anchor', {color: P.gloss, a: intro * 0.85});
}

// ============================================================================
// s39 · Master ELBO Sum (Eq. 14.17) — Bridge Between Generation & Denoising
// frames: 2695, stableFrames: [1252, 2291]
// ============================================================================
function s39(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const eqWrite = onAt(b, 430, 62); // done by 492 < 1252
  const bridgeOn = onAt(b, 1340, 72);
  const hiL0 = onAt(b, 1668, 42) * offAt(b, 1940, 36);
  const lockWave = onAt(b, 1950, 560);

  if (eqWrite > 0) {
    g.tex(`\\log p_\\theta(x_0) \\;\\ge\\; -\\textcolor{${P.green}}{L_0} - \\sum_{t=2}^{T} \\textcolor{${P.cyan}}{L_{t-1}} \\;=\\; -\\sum_{t=0}^{T-1} \\textcolor{${P.gold}}{L_t}`, 960, 132, 46, 'formula', {a: intro, write: eqWrite, glow: 5});
  }
  safeText(g, 'Eq. 14.17', 1805, 132, 20, 'source', {color: P.gloss, a: intro * 0.72, align: 'right'});

  const cy = 516;
  const xs = [235, 475, 715, 955, 1195, 1435, 1675];
  const nodeSpecs = [
    {latex: 'x_0'},
    {latex: 'x_1'},
    {latex: 'x_2'},
    {latex: '\\cdots'},
    {latex: 'x_{t-1}'},
    {latex: 'x_t'},
    {latex: 'x_T'},
  ] as const;

  // Faint structural generation arch pre-mounted from intro (so h ~ 52% at f=1252), glowing bright at bridgeOn!
  g.bezier(
    [xs[6], cy - 52],
    [1380, 255],
    [530, 255],
    [xs[0], cy - 52],
    P.axis,
    {st: 1.6, a: intro * mix(0.32, 0.0, bridgeOn), dashed: true, main: true},
  );
  if (bridgeOn > 0.01) {
    g.bezier(
      [xs[6], cy - 52],
      [1380, 255],
      [530, 255],
      [xs[0], cy - 52],
      P.cyan,
      {st: 3.4, a: intro * bridgeOn * 0.88, t: bridgeOn, arrow: true, glow: 10, main: true},
    );
    safeText(g, 'Global Generation', 955, 266, 24, 'anchor', {
      color: P.cyan,
      a: intro * ease((bridgeOn - 0.35) / 0.45),
      weight: 700,
    });
  }

  const linkSpecs = [
    {latex: 'L_0'},
    {latex: 'L_1'},
    {latex: ''},
    {latex: 'L_{t-1}'},
    {latex: 'L_t'},
    {latex: 'L_{T-1}'},
  ] as const;

  for (let i = 0; i < xs.length - 1; i++) {
    const xL = xs[i];
    const xR = xs[i + 1];
    const midX = (xL + xR) * 0.5;
    const isL0 = i === 0;
    const isEllipsis = i === 2;

    if (isEllipsis) {
      g.line([xR - 50, cy, xL + 50, cy], P.axis, 2.0, intro * 0.55, true, false, true);
      continue;
    }

    const revOrder = 5 - i;
    const lockT = isL0 ? Math.max(hiL0, ease((lockWave - 0.78) / 0.22)) : ease((lockWave * 5.2 - revOrder * 0.78) / 1.15);
    const linkCol = isL0 ? P.green : P.cyan;

    g.bezier(
      [xR - 42, cy - 14],
      [midX + 26, cy - 68],
      [midX - 26, cy - 68],
      [xL + 42, cy - 14],
      linkCol,
      {st: 2.8 + 1.0 * lockT, a: intro * mix(0.55, 1.0, lockT), arrow: true, glow: 6 + 10 * lockT, main: true},
    );

    if (!isL0) {
      g.bezier(
        [xR - 42, cy + 14],
        [midX + 26, cy + 68],
        [midX - 26, cy + 68],
        [xL + 42, cy + 14],
        P.gold,
        {st: 2.4 + 0.8 * lockT, a: intro * mix(0.45, 0.96, lockT), arrow: true, glow: 4 + 8 * lockT},
      );
    }

    g.tex(linkSpecs[i].latex, midX, cy, 26, 'formula', {
      color: isL0 ? P.green : lockT > 0.3 ? P.gold : P.white,
      a: intro * mix(0.75, 1.0, lockT),
      glow: 8 * lockT,
    });

    if (!isL0) {
      g.line([midX, 742, midX, cy + 76], P.gold, 1.6, intro * mix(0.28, 0.78, lockT), true, false, true);
    }
  }

  for (let i = 0; i < xs.length; i++) {
    if (i === 3) {
      g.tex('\\cdots', xs[i], cy, 38, 'formula', {color: P.gloss, a: intro * 0.8});
      continue;
    }
    const col = i === 0 ? P.green : i === 6 ? P.purple : P.cyan;
    drawNode(g, xs[i], cy, 40, nodeSpecs[i], col, intro, {
      glow: i === 0 ? 12 * Math.max(0.4, hiL0) : 6,
      fillAlpha: i === 0 ? 0.22 : 0.14,
      texSize: 26,
      main: true,
    });
  }

  g.line([xs[0], cy + 44, xs[0], 742], P.gold, 2.2, intro * 0.78, false, true);
  g.line([xs[0], 742, (xs[5] + xs[6]) * 0.5, 742], P.gold, 2.2, intro * 0.78, false, true);
  drawCleanDiamond(g, xs[0], 742, 16, P.green, intro, 8, true);
  drawNoiseCloud(g, xs[6], cy - 88, 26, P.purple, intro * 0.78, 39);

  g.tex(`\\textcolor{${P.green}}{L_0}: x_1 \\to x_0`, 355, 816, 26, 'formula', {a: intro * mix(0.65, 1, hiL0)});
  g.tex(`\\textcolor{${P.cyan}}{p_\\theta(x_{t-1}\\mid x_t)} \\approx \\textcolor{${P.gold}}{q(x_{t-1}\\mid x_t, x_0)}`, 1180, 816, 28, 'formula', {a: intro * mix(0.55, 1, lockWave)});
}

// ============================================================================
// s40 · QUESTION SCENE #3: Why Conditioning on x_0 Makes the Posterior Tractable
// frames: 2420, holdFrames: 180, stableFrames: [1108, 2057]
// STRICT CLEARANCE: keep (880..1040, 770..885) 100% pure black for #FFD43B countdown arc!
// ============================================================================
function s40(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const leftWrite = onAt(b, 355, 58); // done by 413 < 1108
  const veilOn = onAt(b, 560, 72);
  const elboShift = onAt(b, 1020, 60);
  const rightWrite = onAt(b, 1670, 56); // 1670..1726 (between 1108 and 2057)
  const anchorOn = onAt(b, 1840, 66);
  const bridgeSnap = onAt(b, 2065, 96);

  // Settles cleanly to 0 by f = 2350 so the 180f post-speech hold has 0 shimmer!
  const settleEnv = onAt(b, 1860, 48) * offAt(b, 2290, 60);
  const beaconPulse = settleEnv * (0.5 + 0.5 * Math.sin((b.frame - 1860) * 0.085));

  g.line([960, 125, 960, 700], P.axis, 1.5, intro * 0.52, false, false);

  // LEFT: Unconditioned q(x_{t-1} | x_t) — Intractable
  const lCx = 495;
  const lAlpha = intro * mix(1.0, 0.72, anchorOn * 0.4);

  if (leftWrite > 0) {
    g.tex('q(x_{t-1} \\mid x_t)', lCx, 158, 48, 'formula', {color: P.coral, a: lAlpha, write: leftWrite, glow: 6});
  }

  const lXtX = 765;
  const lXtY = 445;
  const lManX = 245;

  const modesY = [295, 405, 515, 610];
  for (let m = 0; m < modesY.length; m++) {
    const my = modesY[m];
    const mx = lManX + (m % 2 === 0 ? -18 : 24);
    drawEllipse(g, mx, my, 52, 34, (m - 1.5) * 0.25, P.coral, {
      a: lAlpha * mix(0.38, 0.65, veilOn),
      st: 1.8,
      fill: P.coral,
      fillAlpha: 0.14,
      dashed: true,
      main: true,
    });
    g.bezier(
      [lXtX - 24, lXtY],
      [mix(lXtX, mx, 0.42), lXtY + (my - lXtY) * 0.25 - 32 * (m - 1.5)],
      [mix(lXtX, mx, 0.72), my + 24 * (m - 1.5)],
      [mx + 46, my],
      P.coral,
      {st: 2.2, a: lAlpha * mix(0.42, 0.82, veilOn), dashed: true, arrow: true, glow: 4 * veilOn, main: true},
    );
  }
  g.tex('p_{\\mathrm{data}}', lManX, 668, 28, 'formula', {color: P.coral, a: lAlpha * 0.9});

  drawEllipse(g, 525, lXtY, 82, 132, 0.12, P.coral, {
    a: lAlpha * veilOn * 0.58,
    st: 2.0,
    fill: P.coral,
    fillAlpha: 0.12,
    dashed: true,
    glow: 6 * veilOn,
    main: true,
  });
  g.tex('?', 525, lXtY, 44, 'formula', {color: P.coral, a: lAlpha * veilOn * 0.92, glow: 8});

  drawNode(g, lXtX, lXtY, 34, {latex: 'x_t'}, P.coral, lAlpha, {glow: 8, fillAlpha: 0.18, texSize: 26, main: true});
  safeText(g, 'Intractable', lCx, 728, 28, 'anchor', {color: P.coral, a: lAlpha * mix(0.45, 1, veilOn), weight: 700});

  // RIGHT: Conditioned q(x_{t-1} | x_t, x_0) — Tractable
  const rCx = 1425;
  const rBaseA = intro * mix(0.28, 1.0, elboShift);

  if (rightWrite > 0) {
    g.tex(`q\\!\\left(x_{t-1} \\,\\middle|\\, x_t,\\, \\textcolor{${P.gold}}{x_0}\\right)`, rCx, 158, 48, 'formula', {color: P.cyan, a: intro, write: rightWrite, glow: 6});
  }

  const rX0X = 1135;
  const rX0Y = 445;
  const rXtX = 1715;
  const rXtY = 445;
  const midRX = (rX0X + rXtX) * 0.5;

  const tightA = intro * mix(0.22, 1.0, Math.max(anchorOn, bridgeSnap));
  const rxBell = mix(115, 76, bridgeSnap);
  const ryBell = mix(95, 58, bridgeSnap);

  // Split chord cleanly at the Gaussian ellipse boundary so the line never crosses x_{t-1} text
  g.line([rX0X + 42, rX0Y, midRX - rxBell - 4, rX0Y], P.cyan, 2.6, rBaseA * 0.85, false, true, false, 8 * anchorOn);
  g.line([midRX + rxBell + 4, rX0Y, rXtX - 42, rXtY], P.cyan, 2.6, rBaseA * 0.85, false, true, false, 8 * anchorOn);
  drawEllipse(g, midRX, rX0Y, rxBell, ryBell, 0, P.cyan, {
    a: tightA * 0.92,
    st: 2.8,
    fill: P.cyan,
    fillAlpha: 0.20,
    glow: 12 * anchorOn,
    main: true,
  });
  drawEllipse(g, midRX, rX0Y, rxBell * 0.55, ryBell * 0.55, 0, P.gold, {
    a: tightA * 0.85,
    st: 2.0,
    fill: P.gold,
    fillAlpha: 0.16,
    glow: 8 * anchorOn,
  });

  drawBell(g, midRX, rX0Y - ryBell - 16, 125, 76 * mix(0.45, 1.0, bridgeSnap), 0.36, P.lightCyan, {
    a: tightA * 0.95,
    fillAlpha: 0.22,
    st: 2.8,
    glow: 10 * anchorOn,
    main: true,
  });
  g.tex('x_{t-1}', midRX, rX0Y, 28, 'formula', {color: P.white, a: tightA, glow: 6});

  const beaconA = intro * mix(0.35, 1.0, anchorOn);
  drawRing(g, rX0X, rX0Y, 48 + 10 * beaconPulse, P.gold, {st: 2.2, a: beaconA * (0.55 + 0.3 * beaconPulse), glow: 12});
  drawRing(g, rX0X, rX0Y, 64 + 14 * beaconPulse, P.gold, {st: 1.4, a: beaconA * 0.35, glow: 8});
  drawCleanDiamond(g, rX0X, rX0Y, 32, P.gold, beaconA, 14, true);
  g.tex('x_0', rX0X, rX0Y + 72, 32, 'formula', {color: P.gold, a: beaconA, glow: 6});

  drawNode(g, rXtX, rXtY, 34, {latex: 'x_t'}, P.cyan, rBaseA, {glow: 8, fillAlpha: 0.18, texSize: 26, main: true});
  safeText(g, 'Tractable Posterior', rCx, 728, 28, 'anchor', {
    color: P.gold,
    a: intro * mix(0.25, 1.0, anchorOn),
    weight: 700,
  });
}

const scenes: Record<string, Draw> = {
  s31,
  s32,
  s33,
  s34,
  s35,
  s36,
  s37,
  s38,
  s39,
  s40,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
