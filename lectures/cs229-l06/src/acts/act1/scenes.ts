// Stanford CS229 Lecture 6 · Act 1 (Scenes 01–10)
// Laplace Smoothing, Continuous Discretization & Multinomial Event Model
// True 3Blue1Brown v4 Pure-English Standard:
//   - Pure velvet black #000000 + 1 museum-grade 300gsm archival cotton-paper plate (#05)
//   - Zero on-screen Chinese, zero PPT headers, zero bottom 3-column banners
//   - 0-jitter locked 2D camera & cue-settled 3D stages (maxDelta = 0 on settled reading windows)
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  off,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
import {
  DICT_RAIL_SLOTS,
  FOUR_BUCKETS,
  housingDensity,
  NIPS_FACTOR_NODES,
  OCTA_FACES,
  OCTA_VERTS,
  RECAP_SPARSE_ENTRIES,
  ROADMAP_NEG_3D,
  ROADMAP_POS_3D,
  ROADMAP_RAW_COUNTS,
  SHARED_POSITIONS,
  SPAM_TOKENS,
  STANFORD_GAMES,
  TEN_BUCKET_HEIGHTS,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

/** Draw hollow open corner brackets around a measured LaTeX formula (never MathJax \boxed{}). */
function drawTexBrackets(
  g: Stage,
  latex: string,
  cx: number,
  cy: number,
  size: number,
  color: string,
  a: number,
  {padX = 24, padY = 18, corner = 18, st = 2.4, glow = 8, main = false}: {
    padX?: number;
    padY?: number;
    corner?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const m = measureTex(latex, size);
  const x0 = cx - m.width * 0.5 - padX;
  const x1 = cx + m.width * 0.5 + padX;
  const y0 = cy - m.height * 0.5 - padY;
  const y1 = cy + m.height * 0.5 + padY;
  g.path([[x0 + corner, y0], [x0, y0], [x0, y0 + corner]], color, st, a, main, false, glow);
  g.path([[x1 - corner, y0], [x1, y0], [x1, y0 + corner]], color, st, a, main, false, glow);
  g.path([[x0 + corner, y1], [x0, y1], [x0, y1 - corner]], color, st, a, main, false, glow);
  g.path([[x1 - corner, y1], [x1, y1], [x1, y1 - corner]], color, st, a, main, false, glow);
}

/** Draw a faceted 3D octahedron representing a glowing |V|-sided multinomial die. */
function drawMultinomialDie3D(
  g: Stage,
  cx: number,
  cy: number,
  radius: number,
  yaw: number,
  pitch: number,
  a: number,
  main = false,
): void {
  if (a <= 0) return;
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 4.8,
    cx,
    cy,
    scale: radius * 4.2,
    lightDir: [0.45, -0.55, 0.72],
  });
  const faces: {pts: Point[]; depth: number; shade: number}[] = [];
  for (const [i0, i1, i2] of OCTA_FACES) {
    const v0 = OCTA_VERTS[i0];
    const v1 = OCTA_VERTS[i1];
    const v2 = OCTA_VERTS[i2];
    const p0 = cam.project(v0);
    const p1 = cam.project(v1);
    const p2 = cam.project(v2);
    if (!p0.visible || !p1.visible || !p2.visible) continue;
    const ax = v1[0] - v0[0], ay = v1[1] - v0[1], az = v1[2] - v0[2];
    const bx = v2[0] - v0[0], by = v2[1] - v0[1], bz = v2[2] - v0[2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    const lam = Math.abs((nx * cam.lightDir[0] + ny * cam.lightDir[1] + nz * cam.lightDir[2]) / nl);
    faces.push({
      pts: [[p0.x, p0.y], [p1.x, p1.y], [p2.x, p2.y]],
      depth: (p0.depth + p1.depth + p2.depth) / 3,
      shade: 0.42 + 0.58 * lam,
    });
  }
  faces.sort((u, v) => v.depth - u.depth);
  for (const f of faces) {
    g.poly(f.pts, {
      fill: P.purple,
      fill2: P.gold,
      line: P.white,
      st: 1.4,
      a: a * 0.88,
      fillAlpha: 0.5 * f.shade,
      glow: 6,
      main,
    });
  }
}

// ===========================================================================
// SCENE 01: l06_01_lecture_roadmap
// Pure black velvet triptych of three living 3B1B geometric sculptures:
//   Left: Laplace smoothed frequency bars + green +1 floor & multinomial tiles
//   Center: cinema3d.ts 3D Optimal Margin hyperplane + expanding street
//   Right: cinema3d.ts 3D Lagrange minimax saddle surface + golden saddle point
// ===========================================================================
const s01Roadmap: Draw = (g, b) => {
  const baseIn = onAt(b, 14, 48);
  const tLaplace = on(b, 'laplace', 52);
  const tMulti = on(b, 'multinomial', 44);
  const tSvm = on(b, 'svm', 54);
  const tMargin = on(b, 'margin', 56);
  const tDual = on(b, 'duality', 54);

  const wLeft = mix(0.36, 1.0, tLaplace);
  const wMid = mix(0.24, 1.0, tSvm);
  const wRight = mix(0.22, 1.0, tDual);

  // Connecting luminous bezier filaments across the triptych
  g.bezier([545, 455], [630, 385], [685, 520], [755, 455], P.cyan, {
    st: 2.6,
    a: baseIn * mix(0.2, 0.85, tSvm),
    t: mix(0.35, 1.0, tSvm),
    glow: 10,
    main: false,
  });
  g.bezier([1165, 455], [1250, 385], [1305, 520], [1375, 455], P.purple, {
    st: 2.6,
    a: baseIn * mix(0.18, 0.85, tDual),
    t: mix(0.25, 1.0, tDual),
    glow: 10,
    main: false,
  });

  // =========================================================================
  // LEFT SCULPTURE (cx = 340): Laplace +1 Floor Bars & Multinomial Tokens
  // =========================================================================
  const lx0 = 158;
  const lyBase = 672;
  const barW = 30;
  const barGap = 18;
  const maxBarH = 315;
  const floorH = 52 * tLaplace;

  g.line(
    [lx0 - 18, lyBase, lx0 + ROADMAP_RAW_COUNTS.length * (barW + barGap) + 8, lyBase],
    P.gloss,
    2.4,
    baseIn * wLeft * 0.92,
    false,
    true,
  );

  if (floorH > 1) {
    g.gradRect(
      [lx0 - 8, lyBase - floorH, ROADMAP_RAW_COUNTS.length * (barW + barGap) - 2, floorH],
      P.green,
      P.cyan,
      {dir: 'x', line: P.green, st: 1.5, a: baseIn * tLaplace * 0.3, glow: 10, main: true},
    );
    g.line(
      [lx0 - 14, lyBase - floorH, lx0 + ROADMAP_RAW_COUNTS.length * (barW + barGap), lyBase - floorH],
      P.green,
      2.4,
      baseIn * tLaplace * 0.94,
      false,
      false,
      true,
      8,
    );
  }

  for (let i = 0; i < ROADMAP_RAW_COUNTS.length; i++) {
    const raw = ROADMAP_RAW_COUNTS[i];
    const bx = lx0 + i * (barW + barGap);
    const rawH = raw * (maxBarH - 52);
    const totalH = rawH + floorH;
    const isZeroSlot = raw === 0;

    if (isZeroSlot) {
      const [cOld, cNew] = crossfade(tLaplace);
      g.dot(bx + barW * 0.5, lyBase - 10, 7, P.coral, baseIn * wLeft * cOld, false, 8);
      if (totalH > 1) {
        g.gradRect([bx, lyBase - totalH, barW, totalH], P.green, P.lightCyan, {
          dir: 'y',
          line: P.green,
          st: 1.8,
          a: baseIn * cNew * 0.95,
          glow: 10,
          main: true,
        });
      }
    } else {
      g.gradRect([bx, lyBase - totalH, barW, totalH], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.5,
        a: baseIn * wLeft * 0.9,
        glow: 6,
        main: true,
      });
    }
  }

  if (tMulti > 0.01) {
    const tokLabels = ['1600', '800', '1600'];
    for (let k = 0; k < tokLabels.length; k++) {
      const tx = 236 + k * 104;
      const ty = 264;
      g.gradRect([tx - 40, ty - 20, 80, 40], P.purple, P.blue, {
        dir: 'x',
        line: P.purple,
        st: 1.8,
        a: baseIn * tMulti * 0.88,
        glow: 8,
        main: true,
      });
      g.text(tokLabels[k], tx, ty, 21, 'number', {color: P.white, a: baseIn * tMulti, font: 'mono', weight: 700});
    }
  }

  g.tex(`\\textcolor{${P.green}}{\\phi_j > 0}`, 340, 178, 42, 'formula', {
    color: P.green,
    a: baseIn * wLeft,
    write: onAt(b, 48, 44),
    glow: 8,
  });
  safeText(g, 'Laplace Smoothing', 340, 768, 24, 'anchor', {
    color: P.green,
    a: baseIn * wLeft,
    weight: 700,
  });

  // =========================================================================
  // CENTER SCULPTURE (cx = 960): cinema3d.ts 3D Optimal Margin Corridor
  // =========================================================================
  const svmYaw = mix(-0.84, -0.58, tMargin);
  const svmCam = makeCam3D({
    yaw: svmYaw,
    pitch: 0.34,
    dist: 4.35,
    cx: 960,
    cy: 448,
    scale: 690,
  });

  drawGrid3D(g, svmCam, {
    xRange: [-1.1, 1.1],
    yRange: [-1.0, 1.0],
    z: -0.92,
    stepX: 0.55,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: baseIn * wMid * 0.24,
    borderAlpha: baseIn * wMid * 0.54,
    st: 1.0,
    main: true,
  });

  const gap = mix(0.08, 0.48, tMargin);
  drawSurface3D(
    g,
    svmCam,
    (u, v) => [-gap, u, v] as Vec3,
    [-0.95, 0.95],
    [-0.82, 0.82],
    {
      nu: 6,
      nv: 6,
      color: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.65,
      a: baseIn * wMid * tMargin * 0.24,
      main: true,
    },
  );
  drawSurface3D(
    g,
    svmCam,
    (u, v) => [0, u, v] as Vec3,
    [-0.95, 0.95],
    [-0.82, 0.82],
    {
      nu: 8,
      nv: 8,
      color: P.gold,
      color2: P.orange,
      wireColor: P.gold,
      wireSt: 0.85,
      a: baseIn * wMid * 0.48,
      main: true,
    },
  );
  drawSurface3D(
    g,
    svmCam,
    (u, v) => [gap, u, v] as Vec3,
    [-0.95, 0.95],
    [-0.82, 0.82],
    {
      nu: 6,
      nv: 6,
      color: P.coral,
      wireColor: P.coral,
      wireSt: 0.65,
      a: baseIn * wMid * tMargin * 0.24,
      main: true,
    },
  );

  const allPts: {pr: ReturnType<typeof svmCam.project>; pos: boolean; sv: boolean}[] = [];
  for (const [idx, p3] of ROADMAP_POS_3D.entries()) {
    allPts.push({pr: svmCam.project(p3), pos: true, sv: idx === 3 || idx === 4});
  }
  for (const [idx, p3] of ROADMAP_NEG_3D.entries()) {
    allPts.push({pr: svmCam.project(p3), pos: false, sv: idx === 3 || idx === 4});
  }
  allPts.sort((u, v) => v.pr.depth - u.pr.depth);
  for (const item of allPts) {
    if (!item.pr.visible) continue;
    const col = item.pos ? P.cyan : P.coral;
    drawGlowDot(g, item.pr.x, item.pr.y, 7.8, col, {a: baseIn * wMid, glow: 10, main: true});
    if (item.sv && tMargin > 0.01) {
      drawRing(g, item.pr.x, item.pr.y, 14, P.gold, {st: 2.4, a: baseIn * tMargin * 0.94, glow: 8});
    }
  }

  g.tex(`\\textcolor{${P.gold}}{\\max\\;\\gamma}`, 960, 178, 42, 'formula', {
    color: P.gold,
    a: baseIn * wMid,
    write: on(b, 'svm', 46),
    glow: 8,
  });
  safeText(g, 'Optimal Margin', 960, 768, 24, 'anchor', {
    color: P.gold,
    a: baseIn * wMid,
    weight: 700,
  });

  // =========================================================================
  // RIGHT SCULPTURE (cx = 1580): cinema3d.ts 3D Lagrange Saddle Surface
  // =========================================================================
  const sadYaw = mix(-0.78, -0.52, tDual);
  const sadCam = makeCam3D({
    yaw: sadYaw,
    pitch: 0.42,
    dist: 4.65,
    cx: 1580,
    cy: 472,
    scale: 710,
  });

  drawSurface3D(
    g,
    sadCam,
    (u, v) => 0.56 * u * u - 0.48 * v * v,
    [-1.0, 1.0],
    [-1.0, 1.0],
    {
      nu: 14,
      nv: 14,
      color: P.purple,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.72,
      a: baseIn * wRight * 0.68,
      main: true,
    },
  );

  const primalPts: Vec3[] = [];
  const dualPts: Vec3[] = [];
  for (let k = 0; k <= 28; k++) {
    const t = mix(-1.0, 1.0, k / 28);
    primalPts.push([t, 0, 0.56 * t * t + 0.02]);
    dualPts.push([0, t, -0.48 * t * t + 0.02]);
  }
  drawCurve3D(g, sadCam, primalPts, P.cyan, {st: 3.2, a: baseIn * wRight * 0.96, glow: 8, main: true});
  drawCurve3D(g, sadCam, dualPts, P.purple, {st: 3.2, a: baseIn * wRight * 0.96, glow: 8, main: true});

  const sp = sadCam.project([0, 0, 0.03]);
  if (sp.visible) {
    drawRing(g, sp.x, sp.y, 15, P.gold, {st: 2.6, a: baseIn * wRight * 0.94, glow: 10});
    drawGlowDot(g, sp.x, sp.y, 7.8, P.gold, {a: baseIn * wRight, glow: 14, main: true});
  }

  g.tex(`\\textcolor{${P.purple}}{d^*} = \\textcolor{${P.cyan}}{p^*}`, 1580, 178, 42, 'formula', {
    color: P.purple,
    a: baseIn * wRight,
    write: on(b, 'duality', 46),
    glow: 8,
  });
  safeText(g, 'Lagrange Duality', 1580, 768, 24, 'anchor', {
    color: P.purple,
    a: baseIn * wRight,
    weight: 700,
  });
};

// ===========================================================================
// SCENE 02: l06_02_bernoulli_nb_recap
// Left: 10,000-word sparse binary indicator vector + micro-barcode strip
// Right: Conditional independence factorization + 3 parameter sets + Bayes rule
// ===========================================================================
const s02Recap: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 42);
  const tDict = on(b, 'dict', 42);
  const tBin = on(b, 'binary', 42);
  const tIndep = on(b, 'indep', 50);
  const tParams = on(b, 'params', 46);
  const tBayes = on(b, 'bayes', 40);

  // --- LEFT STAGE: 10,000-Word Sparse Binary Feature Vector ---
  const vecX0 = 365;
  const vecX1 = 468;
  const vecY0 = 152;
  const vecY1 = 748;

  drawBracket(g, vecX0, vecY0, vecY1, 'left', {color: P.white, st: 2.8, a: aIntro, hook: 16, main: true});
  drawBracket(g, vecX1, vecY0, vecY1, 'right', {color: P.white, st: 2.8, a: aIntro, hook: 16, main: true});

  g.tex(`\\textcolor{${P.cyan}}{x} \\in \\{0, 1\\}^{10{,}000}`, 416, 102, 32, 'formula', {
    color: P.cyan,
    a: aIntro * mix(0.42, 1, tDict),
    write: onAt(b, 20, 40),
  });

  const rowYs = [208, 294, 398, 492, 586, 692];
  for (let i = 0; i < RECAP_SPARSE_ENTRIES.length; i++) {
    const entry = RECAP_SPARSE_ENTRIES[i];
    const ry = rowYs[i];
    const rowA = aIntro * ease((b.frame - (24 + i * 16)) / 32);

    safeText(g, entry.word, 224, ry, 25, 'sample', {
      color: entry.val === 1 ? P.white : P.gloss,
      a: rowA * (entry.val === 1 ? 0.96 : 0.62),
      align: 'right',
      font: 'mono',
    });
    g.text(`#${entry.index}`, 344, ry, 20, 'number', {
      color: P.axis,
      a: rowA * 0.85,
      align: 'right',
      font: 'mono',
    });

    if (entry.val === 1) {
      const lit = tBin;
      g.gradRect([vecX0 + 16, ry - 23, vecX1 - vecX0 - 32, 46], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.6,
        a: rowA * (0.28 + 0.64 * lit),
        glow: 10 * lit,
        main: true,
      });
      g.text('1', (vecX0 + vecX1) * 0.5, ry, 29, 'number', {
        color: P.white,
        a: rowA,
        weight: 700,
        font: 'mono',
      });
    } else {
      g.text('0', (vecX0 + vecX1) * 0.5, ry, 26, 'number', {
        color: P.axis,
        a: rowA * 0.78,
        font: 'mono',
      });
    }
  }

  for (const ey of [344, 640]) {
    for (const dy of [-10, 0, 10]) {
      g.dot(416, ey + dy, 2.6, P.gloss, aIntro * 0.55);
    }
  }

  // Vertical 10,000-slot micro-barcode strip
  const stripX = 518;
  g.rect([stripX, vecY0 + 8, 18, vecY1 - vecY0 - 16], P.axis, 1.3, aIntro * 0.58, true);
  const litTicks = [0.02, 0.08, 0.14, 0.24, 0.31, 0.44, 0.51, 0.63, 0.76, 0.88];
  for (const frac of litTicks) {
    const ty = mix(vecY0 + 16, vecY1 - 16, frac);
    g.line([stripX + 2, ty, stripX + 16, ty], P.cyan, 3.2, aIntro * (0.4 + 0.6 * tBin), false, false, false, 6);
  }
  safeText(g, 'Binary Vector', 416, 796, 23, 'anchor', {
    color: P.cyan,
    a: aIntro * mix(0.45, 1, tDict),
    weight: 700,
  });

  // Flow ribbon from feature vector into factorization
  g.bezier([548, 355], [625, 300], [685, 215], [775, 215], P.cyan, {
    st: 2.8,
    a: aIntro * tIndep * 0.88,
    t: tIndep,
    arrow: true,
    glow: 8,
    main: true,
  });

  // --- RIGHT STAGE: Conditional Independence, Parameters & Bayes Posterior ---
  const indepEq = {latex: `p(\\textcolor{${P.cyan}}{x} \\mid y) = \\prod_{j=1}^{10{,}000} p(\\textcolor{${P.cyan}}{x_j} \\mid y)`};
  g.tex(indepEq.latex, 1295, 212, 48, 'formula', {
    color: P.white,
    a: tIndep,
    write: tIndep,
    glow: 6,
  });
  drawTexBrackets(g, indepEq.latex, 1295, 212, 48, P.cyan, tIndep * 0.66, {
    padX: 26,
    padY: 16,
    corner: 16,
    main: true,
  });
  safeText(g, 'Conditional Independence', 1295, 326, 23, 'anchor', {
    color: P.lightCyan,
    a: tIndep * 0.94,
    weight: 700,
  });

  // Three parameter sets with colored hairlines
  const pCols: readonly {latex: string; cx: number; col: string; gloss: string}[] = [
    {latex: `\\textcolor{${P.gold}}{\\phi_y} = p(y=1)`, cx: 880, col: P.gold, gloss: 'Prior'},
    {latex: `\\textcolor{${P.cyan}}{\\phi_{j \\mid y=0}} = p(x_j=1 \\mid y=0)`, cx: 1275, col: P.cyan, gloss: 'Non-Spam'},
    {latex: `\\textcolor{${P.coral}}{\\phi_{j \\mid y=1}} = p(x_j=1 \\mid y=1)`, cx: 1670, col: P.coral, gloss: 'Spam'},
  ];
  for (let k = 0; k < pCols.length; k++) {
    const pc = pCols[k];
    const pk = on(b, 'params', 44, k * 26);
    g.tex(pc.latex, pc.cx, 444, 28, 'formula', {
      color: P.white,
      a: pk,
      write: pk,
    });
    g.line([pc.cx - 126, 480, pc.cx + 126, 480], pc.col, 2.2, pk * 0.82, false, true, false, 6);
    safeText(g, pc.gloss, pc.cx, 506, 21, 'gloss', {color: pc.col, a: pk * 0.92});
  }

  // Soft ribbon converging into Bayes posterior
  if (tBayes > 0.01) {
    g.zoomRibbon([840, 1710, 526], [1030, 1560, 608], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.5,
      a: tBayes * 0.56,
      fillAlpha: 0.14,
      t: tBayes,
      main: true,
    });
  }

  const bayesLatex =
    `p(y=1 \\mid \\textcolor{${P.cyan}}{x}) = \\frac{p(\\textcolor{${P.cyan}}{x} \\mid y=1)\\,p(y=1)}{p(\\textcolor{${P.cyan}}{x} \\mid y=1)\\,p(y=1) + p(\\textcolor{${P.cyan}}{x} \\mid y=0)\\,p(y=0)}`;
  g.tex(bayesLatex, 1295, 688, 38, 'formula', {
    color: P.white,
    a: tBayes,
    write: tBayes,
    glow: 5,
  });
  drawTexBrackets(g, bayesLatex, 1295, 688, 38, P.gold, tBayes * 0.76, {
    padX: 24,
    padY: 16,
    corner: 16,
    main: true,
  });
  safeText(g, 'Bayes Posterior', 1295, 796, 23, 'anchor', {
    color: P.gold,
    a: tBayes,
    weight: 700,
  });
};

// ===========================================================================
// SCENE 03: l06_03_unseen_word_zero_over_zero
// Incoming email token highlights unseen "NIPS" (#6,017; NeurIPS #35,000)
// Product light beam runs left -> right, crashes to 0 at #6,017 -> 0 / (0 + 0)
// ===========================================================================
const s03ZeroCrash: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 40);
  const tNips = on(b, 'nips', 42);
  const tIdx = on(b, 'idx6017', 42);
  const tZero = on(b, 'zeroHit', 48);
  const tCollapse = on(b, 'collapse', 56);
  const tCrash = on(b, 'crash', 48);

  // --- TOP-LEFT: Minimal incoming token stream highlighting NIPS ---
  const mailX = 128;
  const mailY = 98;
  const mailW = 720;
  const mailH = 148;
  g.rect([mailX, mailY, mailW, mailH], P.axis, 1.5, aIntro * 0.72, true);
  g.line([mailX, mailY, mailX + mailW, mailY], P.cyan, 2.4, aIntro * 0.88, false, false, false, 6);

  safeText(g, 'CS229 project submission to', mailX + 30, mailY + 58, 28, 'sample', {
    color: P.white,
    a: aIntro,
    align: 'left',
  });

  const nipsX = mailX + 548;
  const nipsY = mailY + 58;
  const [nC1, nC2] = crossfade(tZero);
  g.gradRect([nipsX - 58, nipsY - 25, 116, 50], P.cyan, P.blue, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.8,
    a: aIntro * tNips * nC1 * 0.88,
    glow: 10,
    main: true,
  });
  g.gradRect([nipsX - 58, nipsY - 25, 116, 50], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.2,
    a: aIntro * tNips * nC2 * 0.94,
    glow: 14,
    main: true,
  });
  g.text('NIPS', nipsX, nipsY, 30, 'sample', {
    color: P.white,
    a: aIntro * mix(0.6, 1, tNips),
    weight: 700,
    font: 'mono',
  });

  safeText(g, 'Unseen Word #6,017', mailX + 30, mailY + 114, 22, 'anchor', {
    color: P.gold,
    a: tIdx * 0.95,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'NeurIPS #35,000', mailX + 686, mailY + 114, 20, 'source', {
    color: P.gloss,
    a: tIdx * 0.78,
    align: 'right',
    font: 'mono',
  });

  // --- TOP-RIGHT: Zero Conditional Probabilities ---
  g.tex(
    `\\phi_{6017 \\mid y=1} = \\textcolor{${P.coral}}{0}, \\qquad \\phi_{6017 \\mid y=0} = \\textcolor{${P.coral}}{0}`,
    1360,
    172,
    40,
    'formula',
    {
      color: P.white,
      a: tZero,
      write: tZero,
      glow: 6,
    },
  );

  // --- CENTER HORIZONTAL PRODUCT BEAM (y = 430) ---
  const pipeY = 430;
  const nodeXs = [190, 450, 710, 1025, 1345, 1685];
  const zeroIdx = 3;

  const beamX = mix(155, 1765, tCollapse);
  const preKillEnd = Math.min(beamX, nodeXs[zeroIdx]);

  g.line([160, pipeY, 1760, pipeY], P.axis, 2.2, aIntro * 0.52, false, true);

  if (preKillEnd > 162) {
    g.line([160, pipeY, preKillEnd, pipeY], P.green, 4.4, aIntro * 0.94, false, true, false, 12);
  }
  if (beamX > nodeXs[zeroIdx] + 4) {
    const deadT = clamp((beamX - nodeXs[zeroIdx]) / (1760 - nodeXs[zeroIdx]));
    const deadEnd = mix(nodeXs[zeroIdx], 1760, deadT);
    g.line(
      [nodeXs[zeroIdx], pipeY, deadEnd, pipeY],
      P.coral,
      3.0,
      aIntro * 0.75 * (1 - 0.35 * deadT),
      false,
      false,
      true,
      8,
    );
  }

  for (let i = 0; i < nodeXs.length - 1; i++) {
    const mx = (nodeXs[i] + nodeXs[i + 1]) * 0.5;
    const afterZero = i >= zeroIdx;
    const dimFactor = afterZero ? mix(1.0, 0.25, tCollapse) : 1.0;
    g.text('×', mx, pipeY - 50, 28, 'anchor', {
      color: afterZero ? P.coral : P.gloss,
      a: aIntro * 0.78 * dimFactor,
      font: 'symbol',
    });
  }

  for (let i = 0; i < NIPS_FACTOR_NODES.length; i++) {
    const nd = NIPS_FACTOR_NODES[i];
    const nx = nodeXs[i];
    const isAfterZero = i > zeroIdx;
    const killed = isAfterZero ? tCollapse : 0;
    const nodeA = aIntro * mix(1.0, 0.28, killed);

    if (nd.isZero) {
      const [c0, c1] = crossfade(tZero);
      g.gradRect([nx - 92, pipeY - 48, 184, 96], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 2.0,
        a: aIntro * c0 * 0.85,
        main: true,
      });
      g.gradRect([nx - 92, pipeY - 48, 184, 96], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 2.8,
        a: aIntro * c1 * 0.96,
        glow: 16,
        main: true,
      });
      const waveT = clamp((tCollapse - 0.45) / 0.55);
      if (waveT > 0.01 && waveT < 0.99) {
        drawRing(g, nx, pipeY, mix(48, 136, waveT), P.coral, {
          st: 2.8,
          a: (1 - waveT) * 0.85,
          glow: 12,
        });
      }
      g.text('#6,017 · NIPS', nx, pipeY - 22, 21, 'sample', {
        color: P.white,
        a: aIntro,
        font: 'mono',
        weight: 700,
      });
      g.text('= 0', nx, pipeY + 18, 32, 'number', {
        color: P.white,
        a: aIntro * mix(0.35, 1.0, tZero),
        font: 'mono',
        weight: 700,
      });
    } else {
      g.gradRect([nx - 96, pipeY - 44, 192, 88], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.6,
        a: nodeA * 0.3,
        glow: isAfterZero ? 0 : 8,
        main: true,
      });
      g.text(`#${nd.idx} ${nd.word}`, nx, pipeY - 20, 20, 'sample', {
        color: P.white,
        a: nodeA * 0.96,
        font: 'mono',
      });
      g.text(nd.probText, nx, pipeY + 21, 22, 'number', {
        color: P.green,
        a: nodeA,
        font: 'mono',
        weight: 700,
      });
    }
  }

  safeText(g, 'Product Collapse', 1480, pipeY - 82, 23, 'anchor', {
    color: P.coral,
    a: tCollapse * 0.96,
    weight: 700,
  });

  // Downward bezier connector from NIPS slot to 0/(0+0) crash formula
  g.bezier([nodeXs[zeroIdx], pipeY + 54], [nodeXs[zeroIdx], 555], [960, 555], [960, 616], P.coral, {
    st: 3.0,
    a: tCrash * 0.92,
    t: tCrash,
    arrow: true,
    glow: 10,
    main: true,
  });

  const crashLatex = `p(y=1 \\mid x) = \\frac{\\textcolor{${P.coral}}{0}}{\\textcolor{${P.coral}}{0} + \\textcolor{${P.coral}}{0}}`;
  g.tex(crashLatex, 960, 716, 56, 'formula', {
    color: P.white,
    a: tCrash,
    write: tCrash,
    glow: 8,
  });
  drawTexBrackets(g, crashLatex, 960, 716, 56, P.coral, tCrash * 0.92, {
    padX: 34,
    padY: 18,
    corner: 20,
    st: 2.8,
    glow: 12,
    main: true,
  });
  safeText(g, '0 / (0 + 0)', 960, 834, 23, 'number', {
    color: P.coral,
    a: tCrash * 0.92,
    font: 'mono',
    weight: 700,
  });
};

// ===========================================================================
// SCENE 04: l06_04_stanford_football_laplace
// Left: Stanford Football 4 away losses (Wake Forest, Oregon State, Arizona, Caltech)
//       + Green +1 Win & +1 Loss pseudocount beads arcing into tracks
// Right: MLE 0/4 = 0 -> phaseSwap -> Laplace (0+1)/(4+2) = 1/6 on [0,1] gauge
// Top-Right: Sunrise 10,000 uniform [0, 1] band
// ===========================================================================
const s04Football: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 40);
  const tWake = on(b, 'wake', 40);
  const tMle = on(b, 'mleZero', 44);
  const tLap = on(b, 'laplace', 52);
  const tSixth = on(b, 'oneSixth', 46);
  const tSunrise = on(b, 'sunrise', 48);

  // --- LEFT COLUMN: 4 Away Losses + Tally Tracks ---
  const gameFrames = [930, 1026, 1074, 1146];
  for (let i = 0; i < STANFORD_GAMES.length; i++) {
    const gm = STANFORD_GAMES[i];
    const gy = 148 + i * 82;
    const ga = aIntro * onAt(b, gameFrames[i], 32);

    g.gradRect([138, gy - 28, 530, 56], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.6,
      a: ga * 0.25,
      main: true,
    });
    g.line([138, gy - 28, 138, gy + 28], P.coral, 4.2, ga * 0.96, false, true, false, 8);
    safeText(g, gm.opponent, 166, gy, 25, 'sample', {
      color: P.white,
      a: ga,
      align: 'left',
    });
    g.text('L', 642, gy, 24, 'number', {
      color: P.coral,
      a: ga * 0.96,
      align: 'right',
      font: 'mono',
      weight: 700,
    });
  }

  safeText(g, '0 Wins, 4 Losses', 403, 464, 24, 'anchor', {
    color: P.coral,
    a: aIntro * tWake,
    weight: 700,
  });

  // Win & Loss Tally Tracks
  const tallyYWin = 562;
  const tallyYLoss = 674;
  const slotX0 = 285;

  safeText(g, 'Wins', 245, tallyYWin, 24, 'gloss', {color: P.green, a: aIntro, align: 'right'});
  safeText(g, 'Losses', 245, tallyYLoss, 24, 'gloss', {color: P.coral, a: aIntro, align: 'right'});

  g.line([slotX0 - 16, tallyYWin, 705, tallyYWin], P.axis, 2.0, aIntro * 0.65, false, true);
  g.line([slotX0 - 16, tallyYLoss, 705, tallyYLoss], P.axis, 2.0, aIntro * 0.65, false, true);

  for (let i = 0; i < 4; i++) {
    const ba = onAt(b, gameFrames[i], 28);
    drawGlowDot(g, slotX0 + 28 + i * 76, tallyYLoss, 16, P.coral, {a: ba, glow: 8, main: true});
  }

  // Luminous emerald +1 Win & +1 Loss pseudocount beads
  if (tLap > 0.01) {
    const wArcT = ease(clamp(tLap * 1.15));
    const winX = mix(560, slotX0 + 28, wArcT);
    const winY = mix(495, tallyYWin, wArcT) - 44 * Math.sin(wArcT * Math.PI);
    drawRing(g, winX, winY, 22, P.green, {st: 2.6, a: tLap * 0.92, glow: 10});
    drawGlowDot(g, winX, winY, 13.5, P.green, {a: tLap, glow: 12, main: true});
    g.text('+1', winX, tallyYWin - 38, 22, 'number', {
      color: P.green,
      a: ease((tLap - 0.6) / 0.4),
      font: 'mono',
      weight: 700,
    });

    const lArcT = ease(clamp((tLap - 0.12) / 0.88));
    const lossX = mix(650, slotX0 + 28 + 4 * 76, lArcT);
    const lossY = mix(600, tallyYLoss, lArcT) - 38 * Math.sin(lArcT * Math.PI);
    drawRing(g, lossX, lossY, 22, P.green, {st: 2.6, a: lArcT * 0.92, glow: 10});
    drawGlowDot(g, lossX, lossY, 13.5, P.green, {a: lArcT, glow: 12, main: true});
    g.text('+1', lossX, tallyYLoss - 38, 22, 'number', {
      color: P.green,
      a: ease((lArcT - 0.6) / 0.4),
      font: 'mono',
      weight: 700,
    });

    safeText(g, '+1 / +2 Pseudocount', 492, 756, 23, 'anchor', {
      color: P.green,
      a: ease((tLap - 0.45) / 0.55),
      weight: 700,
    });
  }

  // --- TOP-RIGHT: Laplace's Sunrise Uniform Prior [0, 1] ---
  if (tSunrise > 0.01) {
    const sAx = createAxes2D({
      x0: 1210,
      y0: 274,
      x1: 1745,
      y1: 148,
      xRange: [0, 1.08],
      yRange: [0, 1.3],
    });
    drawAxes2D(g, sAx, {
      a: tSunrise * 0.92,
      xTicks: [0, 0.5, 1],
      yTicks: [1],
      gridAlpha: 0.1,
      main: true,
    });
    g.gradRect([sAx.px(0), sAx.py(1), sAx.px(1) - sAx.px(0), sAx.py(0) - sAx.py(1)], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 2.0,
      a: tSunrise * 0.36,
      glow: 8,
      main: true,
    });
    g.line([sAx.px(0), sAx.py(1), sAx.px(1), sAx.py(1)], P.green, 3.2, tSunrise * 0.96, false, false, false, 10);

    const sunPts: Point[] = [];
    for (let k = 0; k <= 24; k++) {
      const th = mix(Math.PI, 0, k / 24);
      sunPts.push([1072 + Math.cos(th) * 48, 266 - Math.sin(th) * 48]);
    }
    g.path(sunPts, P.gold, 3.4, tSunrise * 0.92, false, false, 10);
    g.line([1008, 266, 1136, 266], P.gold, 2.2, tSunrise * 0.76, false, false);
    safeText(g, '10,000 Sunrises', 1072, 296, 21, 'gloss', {color: P.gold, a: tSunrise * 0.94});
    safeText(g, 'Uniform [0, 1]', 1478, 116, 22, 'anchor', {color: P.green, a: tSunrise * 0.94, weight: 700});
  }

  // --- RIGHT CENTER: Phase-Disjoint MLE -> Laplace Equation ---
  const [mleOut, lapIn] = phaseSwap(tLap);
  const mleA = tMle * mleOut;
  if (mleA > 0.01) {
    g.tex(
      `\\hat{p}_{\\text{MLE}} = \\frac{0}{0 + 4} = \\textcolor{${P.coral}}{0}`,
      1325,
      462,
      50,
      'formula',
      {
        color: P.white,
        a: mleA,
        write: on(b, 'mleZero', 44),
        glow: 6,
      },
    );
  }
  if (lapIn > 0.01) {
    const lapLatex = `\\hat{p}_{\\text{Laplace}} = \\frac{0 + \\textcolor{${P.green}}{1}}{4 + \\textcolor{${P.green}}{2}} = \\textcolor{${P.green}}{\\frac{1}{6}} \\approx \\textcolor{${P.green}}{0.167}`;
    g.tex(lapLatex, 1325, 462, 48, 'formula', {
      color: P.white,
      a: lapIn,
      write: on(b, 'laplace', 50, 24),
      glow: 6,
    });
  }

  // --- RIGHT BOTTOM: Continuous [0, 1] Probability Gauge ---
  const gx0 = 910;
  const gx1 = 1745;
  const gy = 674;
  g.line([gx0, gy, gx1, gy], P.gloss, 3.0, aIntro * 0.88, true, true);
  const ticks: readonly [number, string][] = [
    [0, '0'],
    [1 / 6, '1/6'],
    [0.5, '0.5'],
    [1, '1'],
  ];
  for (const [val, lbl] of ticks) {
    const tx = mix(gx0, gx1, val);
    g.line([tx, gy - 10, tx, gy + 10], val === 1 / 6 ? P.green : P.gloss, 2.4, aIntro * 0.9);
    g.text(lbl, tx, gy + 38, 22, 'number', {
      color: val === 1 / 6 ? P.green : P.gloss,
      a: aIntro * (val === 1 / 6 ? mix(0.35, 1, tSixth) : 0.9),
      font: 'mono',
      weight: val === 1 / 6 ? 700 : 400,
    });
  }

  const ptrVal = mix(0, 1 / 6, tSixth);
  const ptrX = mix(gx0, gx1, ptrVal);
  const [pCoral, pGreen] = crossfade(tSixth);
  const ptrA = aIntro * mix(0.4, 1, tMle);

  if (ptrX > gx0 + 2) {
    g.gradRect([gx0, gy - 8, ptrX - gx0, 16], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.2,
      a: ptrA * pGreen * 0.9,
      glow: 10,
      main: true,
    });
  }
  drawGlowDot(g, ptrX, gy, 11.5, P.coral, {a: ptrA * pCoral, glow: 12, main: true});
  drawGlowDot(g, ptrX, gy, 11.5, P.green, {a: ptrA * pGreen, glow: 14, main: true});
  g.line([ptrX, gy - 48, ptrX, gy - 16], P.coral, 2.8, ptrA * pCoral, true, false);
  g.line([ptrX, gy - 48, ptrX, gy - 16], P.green, 2.8, ptrA * pGreen, true, false, false, 8);

  safeText(g, '1/6 ≈ 0.167', 1325, 756, 23, 'number', {
    color: P.green,
    a: tSixth,
    font: 'mono',
    weight: 700,
  });
};

// ===========================================================================
// SCENE 05: l06_05_laplace_general_and_nb  (300gsm ARCHIVAL COTTON-PAPER PLATE #1)
// Museum-grade 300gsm cotton rag (#F2F1EC), PAPER_INK fountain-pen typography,
// booktabs rules, subtle botanical watercolor washes, and hand-inked accents.
// Strictly 0 CJK, NEVER P.white on paper, w=84.0%, h=84.5% <= 86%.
// ===========================================================================
const s05PaperPlate: Draw = (g, b) => {
  const aCard = onAt(b, 10, 42);
  const tKWay = on(b, 'kWay', 48);
  const tAdd = on(b, 'addOneK', 46);
  const tSum = on(b, 'sumOne', 48);
  const tNb = on(b, 'nbTwo', 50);
  const tElim = on(b, 'elimZero', 44);
  const tPrior = on(b, 'priorNote', 38);

  const px = 154;
  const py = 72;
  const pw = 1612;
  const ph = 752;
  g.paper([px, py, pw, ph], aCard, 605);

  // Archival booktabs rules: double top rule, fine section divider, crisp bottom rule
  g.booktabsRule(px + 68, px + pw - 68, py + 58, PAPER_INK.faintRule, {
    a: aCard * 0.85,
    t: aCard,
    double: true,
    seed: 501,
  });
  g.booktabsRule(px + 68, px + pw - 68, py + 394, PAPER_INK.faintRule, {
    a: aCard * mix(0.35, 0.8, tNb),
    t: aCard,
    double: false,
    seed: 502,
  });
  g.booktabsRule(px + 68, px + pw - 68, py + ph - 66, PAPER_INK.faintRule, {
    a: aCard * 0.8,
    t: aCard,
    double: false,
    seed: 503,
  });

  // --- UPPER PLATE: General k-Way Laplace Smoothing ---
  g.watercolor([px + 68, py + 82, 10, 286], PAPER_INK.emeraldWash, {
    a: aCard * tKWay * 0.52,
    t: tKWay,
    style: 'bar',
    seed: 511,
  });
  safeText(g, 'k-Way Laplace', px + 96, py + 104, 24, 'anchor', {
    color: PAPER_INK.emerald,
    a: aCard * tKWay * 0.96,
    align: 'left',
    weight: 700,
  });

  // Soft watercolor highlighter wash behind the main k-way equation on addOneK
  if (tAdd > 0.01) {
    g.watercolor([592, 198, 736, 134], PAPER_INK.emeraldWash, {
      a: aCard * tAdd * 0.24,
      t: tAdd,
      style: 'wash',
      seed: 512,
      pooling: 0.9,
    });
  }

  const kWayLatex = `\\phi_j = \\frac{\\textcolor{${PAPER_INK.emerald}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{z^{(i)} = j\\}}{\\textcolor{${PAPER_INK.prussian}}{k} + m}`;
  g.tex(kWayLatex, 960, 266, 54, 'formula', {
    color: PAPER_INK.carbon,
    a: aCard * tKWay,
    write: tKWay,
    ink: 'fountain',
  });

  // Hand-drawn fountain-pen ink callout arrow emphasizing +1 / +k pseudocounts
  if (tAdd > 0.01) {
    g.inkBezier([1434, 232], [1402, 224], [1374, 232], [1352, 246], PAPER_INK.prussian, {
      st: 2.2,
      a: aCard * tAdd * 0.88,
      t: tAdd,
      arrow: true,
      seed: 513,
      wobble: 0.8,
    });
    safeText(g, '+1 / +k', 1450, 232, 23, 'number', {
      color: PAPER_INK.prussian,
      a: aCard * tAdd * 0.96,
      align: 'left',
      font: 'mono',
      weight: 700,
    });
  }

  // Conservation Check: sums strictly to 1 (golden watercolor underline cleanly below j=1 subscript)
  if (tSum > 0.01) {
    g.watercolor([772, 428, 456, 12], PAPER_INK.goldWash, {
      a: aCard * tSum * 0.56,
      t: tSum,
      style: 'underline',
      seed: 514,
    });
  }
  const sumLatex = `\\sum_{j=1}^{k} \\phi_j = \\frac{k + m}{k + m} = \\textcolor{${PAPER_INK.emerald}}{1}, \\qquad \\phi_j > \\textcolor{${PAPER_INK.emerald}}{0}`;
  g.tex(sumLatex, 960, 390, 36, 'formula', {
    color: PAPER_INK.carbon,
    a: aCard * tSum,
    write: tSum,
    ink: 'fountain',
  });
  safeText(g, 'Sums to 1', px + pw - 96, 390, 22, 'anchor', {
    color: PAPER_INK.ochre,
    a: aCard * tSum * 0.94,
    align: 'right',
    weight: 700,
  });

  // --- LOWER PLATE: Binary Naive Bayes (k = 2) ---
  g.watercolor([px + 68, py + 422, 10, 234], PAPER_INK.prussianWash, {
    a: aCard * tNb * 0.52,
    t: tNb,
    style: 'bar',
    seed: 515,
  });
  safeText(g, 'Binary +1 / +2', px + 96, py + 444, 24, 'anchor', {
    color: PAPER_INK.prussian,
    a: aCard * tNb * 0.96,
    align: 'left',
    weight: 700,
  });

  const nbSpam = {latex: `\\phi_{j \\mid y=1} = \\frac{\\textcolor{${PAPER_INK.emerald}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=1\\}}{\\textcolor{${PAPER_INK.vermilion}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}`};
  const nbHam = {latex: `\\phi_{j \\mid y=0} = \\frac{\\textcolor{${PAPER_INK.emerald}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=0\\}}{\\textcolor{${PAPER_INK.prussian}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}}`};

  g.tex(nbSpam.latex, 578, 616, 34, 'formula', {
    color: PAPER_INK.carbon,
    a: aCard * tNb,
    write: tNb,
    ink: 'fountain',
  });
  g.tex(nbHam.latex, 1342, 616, 34, 'formula', {
    color: PAPER_INK.carbon,
    a: aCard * on(b, 'nbTwo', 50, 22),
    write: on(b, 'nbTwo', 50, 22),
    ink: 'fountain',
  });

  // Strictly positive guarantee with fountain-pen checkmark & wash
  if (tElim > 0.01) {
    const cy = 720;
    g.watercolor([744, cy - 22, 432, 44], PAPER_INK.emeraldWash, {
      a: aCard * tElim * 0.22,
      t: tElim,
      style: 'wash',
      seed: 516,
    });
    g.inkLine([766, cy + 1, 777, cy + 11], PAPER_INK.emerald, {st: 3.4, a: aCard * tElim, t: tElim, seed: 517});
    g.inkLine([777, cy + 11, 796, cy - 11], PAPER_INK.emerald, {st: 3.4, a: aCard * tElim, t: tElim, seed: 518});
    g.tex(`\\phi_{j \\mid y} > \\textcolor{${PAPER_INK.emerald}}{0}`, 886, cy, 30, 'formula', {
      color: PAPER_INK.carbon,
      a: aCard * tElim,
      ink: 'fountain',
    });
    safeText(g, 'No 0 / (0 + 0)', 984, cy, 22, 'anchor', {
      color: PAPER_INK.emerald,
      a: aCard * tElim * 0.96,
      align: 'left',
      weight: 700,
    });
  }

  // Footer band: optional prior note left, archival citation right
  if (tPrior > 0.01) {
    g.tex(`\\phi_y = p(y=1)`, px + 72, py + ph - 32, 22, 'formula', {
      color: PAPER_INK.sepia,
      a: aCard * tPrior * 0.9,
      align: 'left',
      ink: 'fountain',
    });
    safeText(g, '(smoothing optional)', px + 242, py + ph - 32, 20, 'source', {
      color: PAPER_INK.sepia,
      a: aCard * tPrior * 0.85,
      align: 'left',
    });
  }

  safeText(g, 'Ma & Ng, CS229 Notes §4.2.1', px + pw - 72, py + ph - 32, 20, 'source', {
    color: PAPER_INK.sepia,
    a: aCard * 0.92,
    align: 'right',
  });
};

// ===========================================================================
// SCENE 06: l06_06_discretizing_continuous_features
// Left: Continuous living area (0..1,600 sq ft) sliced by 3 golden cuts into
//       4 gradient buckets; glowing 890 sq ft probe drops into Bucket #3
// Right: 4-bucket -> 10-bucket multinomial histogram vs dashed Gaussian (GDA)
// ===========================================================================
const s06Discretize: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 42);
  const tMulti = on(b, 'multinomial', 46);
  const tHouse = on(b, 'housing', 42);
  const t890 = on(b, 'sample890', 48);
  const tTen = on(b, 'tenBuckets', 54);

  // --- LEFT MAIN PLOT: Continuous Living Area -> 4 Buckets ---
  const ax = createAxes2D({
    x0: 148,
    y0: 718,
    x1: 1110,
    y1: 185,
    xRange: [0, 1660],
    yRange: [0, 1.0],
  });

  drawAxes2D(g, ax, {
    a: aIntro,
    xTicks: [0, 400, 800, 1200, 1600],
    yTicks: [0.5, 1.0],
    xFmt: (v) => (v === 1200 ? '1,200' : v === 1600 ? '1,600' : String(v)),
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
    main: true,
  });

  safeText(g, 'Discretization', 248, 122, 26, 'anchor', {
    color: P.cyan,
    a: aIntro * mix(0.55, 1, tHouse),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'sq ft', ax.x1 + 22, ax.y0 + 27, 20, 'gloss', {
    color: P.gloss,
    a: aIntro * 0.88,
    align: 'left',
  });

  for (let i = 0; i < FOUR_BUCKETS.length; i++) {
    const bk = FOUR_BUCKETS[i];
    const bt = on(b, 'buckets', 44, i * 16);
    const bx0 = ax.px(bk.x0) + 10;
    const bx1 = ax.px(bk.x1) - 10;
    const bh = (ax.y0 - ax.py(bk.height)) * bt;
    const isHit = bk.id === 3;

    if (bh > 1) {
      if (isHit) {
        const [cNorm, cGold] = crossfade(t890);
        g.gradRect([bx0, ax.y0 - bh, bx1 - bx0, bh], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.6,
          a: bt * cNorm * 0.44,
          main: true,
        });
        g.gradRect([bx0, ax.y0 - bh, bx1 - bx0, bh], P.gold, P.green, {
          dir: 'y',
          line: P.gold,
          st: 2.6,
          a: bt * cGold * 0.54,
          glow: 12,
          main: true,
        });
      } else {
        g.gradRect([bx0, ax.y0 - bh, bx1 - bx0, bh], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.5,
          a: bt * mix(0.44, 0.26, t890),
          main: true,
        });
      }
    }
    const midX = (bx0 + bx1) * 0.5;
    g.text(`#${bk.id}`, midX, ax.y0 - bh + 30, 23, 'number', {
      color: isHit ? P.gold : P.lightCyan,
      a: bt * 0.96,
      font: 'mono',
      weight: isHit ? 700 : 400,
    });
    g.text(bk.label, midX, ax.y0 - 26, 20, 'number', {
      color: P.white,
      a: bt * 0.9,
      font: 'mono',
    });
  }

  drawCurve2D(g, ax, housingDensity, {
    color: P.cyan,
    st: 3.6,
    a: aIntro * 0.96,
    t: onAt(b, 26, 60),
    glow: 10,
    xMin: 0,
    xMax: 1600,
    main: true,
  });

  // 3 Luminous Golden Vertical Cut Lines at 400, 800, 1200
  for (const [k, cutVal] of [400, 800, 1200].entries()) {
    const ct = on(b, 'buckets', 36, k * 14);
    const sx = ax.px(cutVal);
    const yEnd = mix(ax.y1, ax.y0, ct);
    g.line([sx, ax.y1, sx, yEnd], P.gold, 2.6, ct * 0.94, false, true, true, 8);
  }

  // 890 sq ft Golden Probe dropping into Bucket #3
  if (t890 > 0.01) {
    const y890 = housingDensity(890);
    drawProbe2D(g, ax, 890, y890, {
      a: t890,
      vProgress: t890,
      hProgress: 0,
      color: P.gold,
      glow: 12,
    });
    const px890 = ax.px(890);
    const py890 = ax.py(y890);
    safeText(g, '890 sq ft → #3', px890 + 18, py890 - 46, 24, 'anchor', {
      color: P.gold,
      a: t890,
      align: 'left',
      weight: 700,
    });
  }

  // --- RIGHT PANEL: Multinomial Histogram & 10-Bucket Rule ---
  g.tex(`p(\\textcolor{${P.cyan}}{x_j} \\mid y) \\sim \\text{Multinomial}`, 1505, 168, 36, 'formula', {
    color: P.white,
    a: tMulti,
    write: tMulti,
    glow: 5,
  });

  const rAx = createAxes2D({
    x0: 1230,
    y0: 718,
    x1: 1800,
    y1: 312,
    xRange: [0, 10.5],
    yRange: [0, 1.0],
  });
  drawAxes2D(g, rAx, {
    a: tMulti * 0.88,
    xTicks: [0, 5, 10],
    yTicks: [],
    gridAlpha: 0.08,
    main: true,
  });

  const [c4, c10] = crossfade(tTen);
  for (let i = 0; i < 4; i++) {
    const bx0 = rAx.px(i * 2.5) + 6;
    const bx1 = rAx.px((i + 1) * 2.5) - 6;
    const bh = (rAx.y0 - rAx.py(FOUR_BUCKETS[i].height)) * tMulti;
    if (bh > 1) {
      g.gradRect([bx0, rAx.y0 - bh, bx1 - bx0, bh], P.purple, P.blue, {
        dir: 'y',
        line: P.purple,
        st: 1.5,
        a: tMulti * c4 * 0.74,
        main: true,
      });
    }
  }
  for (let i = 0; i < TEN_BUCKET_HEIGHTS.length; i++) {
    const bx0 = rAx.px(i) + 4;
    const bx1 = rAx.px(i + 1) - 4;
    const bh = (rAx.y0 - rAx.py(TEN_BUCKET_HEIGHTS[i])) * tTen;
    if (bh > 1) {
      g.gradRect([bx0, rAx.y0 - bh, bx1 - bx0, bh], P.purple, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.4,
        a: tTen * c10 * 0.86,
        glow: 6,
        main: true,
      });
    }
  }

  // Dashed Gaussian curve showing non-Gaussian mismatch for GDA
  drawCurve2D(
    g,
    rAx,
    (u) => 0.72 * Math.exp(-((u - 4.7) ** 2) / (2 * 2.1 ** 2)),
    {
      color: P.coral,
      st: 2.6,
      a: tTen * 0.82,
      t: tTen,
      xMin: 0,
      xMax: 10,
      dashed: true,
      glow: 0,
      main: false,
    },
  );
  safeText(g, '10-Bucket Rule', 1505, 274, 24, 'anchor', {
    color: P.purple,
    a: tTen * 0.96,
    weight: 700,
  });
  safeText(g, 'GDA', rAx.px(6.8), rAx.py(0.56) - 24, 21, 'gloss', {
    color: P.coral,
    a: tTen * 0.88,
    align: 'left',
  });
};

// ===========================================================================
// SCENE 07: l06_07_bernoulli_loses_word_counts
// Top: 4-word spam tokens "Drugs, buy drugs now"
// Mid: 10,000-slot binary vector rail; 2nd "drugs" rebounds off coral CAP = 1
// Bottom: 5-word & 1,000-word emails compressed into identical fixed vector
// ===========================================================================
const s07LoseCounts: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 40);
  const tDict = on(b, 'dictMap', 44);
  const tFill = on(b, 'fillVec', 50);
  const tBounce = on(b, 'bounce', 56);
  const tLen = on(b, 'lengthFlat', 48);

  // --- TOP ROW: 4-Word Spam Email "Drugs, buy drugs now" ---
  const tokXs = [440, 785, 1130, 1475];
  const tokY = 148;
  for (let i = 0; i < SPAM_TOKENS.length; i++) {
    const tk = SPAM_TOKENS[i];
    const tx = tokXs[i];
    const ta = aIntro * on(b, 'email', 30, i * 16);
    const isDup = tk.isDuplicate === true;
    const col = tk.dictIdx === 1600 ? P.coral : P.cyan;

    g.gradRect([tx - 92, tokY - 34, 184, 68], col, isDup ? P.orange : P.blue, {
      dir: 'x',
      line: col,
      st: isDup ? 2.6 : 1.8,
      a: ta * 0.88,
      glow: tk.dictIdx === 1600 ? 10 : 6,
      main: true,
    });
    g.text(tk.text, tx, tokY - 2, 30, 'sample', {
      color: P.white,
      a: ta,
      weight: 700,
      font: 'mono',
    });
    g.text(`#${tk.dictLabel}`, tx, tokY + 52, 21, 'number', {
      color: col,
      a: ta * tDict * 0.94,
      font: 'mono',
    });
  }

  safeText(g, '"drugs" × 2', 785, 76, 24, 'anchor', {
    color: P.coral,
    a: tBounce * 0.96,
    weight: 700,
  });

  // --- MIDDLE: 10,000-Dim Sparse Binary Vector Rail ---
  const railX0 = 145;
  const railX1 = 1775;
  const railY = 486;
  const slotW = 152;
  const slotH = 78;

  g.line([railX0 - 20, railY, railX1 + 20, railY], P.axis, 2.0, aIntro * 0.45, false, true);
  drawBracket(g, railX0 - 26, railY - 56, railY + 56, 'left', {color: P.white, st: 2.8, a: aIntro * tDict, hook: 14, main: true});
  drawBracket(g, railX1 + 26, railY - 56, railY + 56, 'right', {color: P.white, st: 2.8, a: aIntro * tDict, hook: 14, main: true});

  const slotCenterX = (idx: number) => {
    const sl = DICT_RAIL_SLOTS.find((s) => s.idx === idx)!;
    return mix(railX0 + 64, railX1 - 64, sl.xFrac);
  };

  for (const sl of DICT_RAIL_SLOTS) {
    const sx = mix(railX0 + 64, railX1 - 64, sl.xFrac);
    const lit = sl.active ? tFill : 0;
    const fillCol = sl.isDrugs ? P.coral : P.cyan;

    if (sl.active) {
      g.gradRect([sx - slotW * 0.5, railY - slotH * 0.5, slotW, slotH], fillCol, sl.isDrugs ? P.orange : P.blue, {
        dir: 'y',
        line: fillCol,
        st: sl.isDrugs ? 2.6 : 1.8,
        a: aIntro * tDict * (0.18 + 0.74 * lit),
        glow: lit * (sl.isDrugs ? 12 : 8),
        main: true,
      });
      // Smooth dual-layer crossfade from 0 -> 1 (zero 1-frame snap!)
      const [zA, oA] = crossfade(lit);
      g.text('0', sx, railY - 2, 30, 'number', {
        color: P.axis,
        a: aIntro * tDict * zA * 0.72,
        font: 'mono',
        weight: 700,
      });
      g.text('1', sx, railY - 2, 32, 'number', {
        color: P.white,
        a: aIntro * tDict * oA,
        font: 'mono',
        weight: 700,
      });
    } else {
      g.rect([sx - slotW * 0.5, railY - slotH * 0.5, slotW, slotH], P.axis, 1.4, aIntro * tDict * 0.58, true);
      g.text('0', sx, railY - 2, 30, 'number', {
        color: P.axis,
        a: aIntro * tDict * 0.72,
        font: 'mono',
        weight: 700,
      });
    }

    g.text(`#${sl.idxText} ${sl.word}`, sx, railY + 62, 20, 'gloss', {
      color: sl.active ? fillCol : P.gloss,
      a: aIntro * tDict * (sl.active ? 0.96 : 0.65),
      font: 'mono',
    });
  }

  // Luminous arcs from tokens into slots
  const drugsSlotX = slotCenterX(1600);
  const buySlotX = slotCenterX(800);
  const nowSlotX = slotCenterX(6200);

  g.bezier([tokXs[0], tokY + 66], [tokXs[0], 320], [drugsSlotX - 90, 355], [drugsSlotX - 60, railY - 48], P.coral, {
    st: 2.8,
    a: tFill * 0.92,
    t: tFill,
    arrow: true,
    glow: 8,
    main: true,
  });
  g.bezier([tokXs[1], tokY + 66], [tokXs[1], 310], [buySlotX, 335], [buySlotX, railY - 48], P.cyan, {
    st: 2.6,
    a: tFill * 0.86,
    t: tFill,
    arrow: true,
    glow: 6,
    main: false,
  });
  g.bezier([tokXs[3], tokY + 66], [tokXs[3], 315], [nowSlotX, 335], [nowSlotX, railY - 48], P.cyan, {
    st: 2.6,
    a: tFill * 0.86,
    t: tFill,
    arrow: true,
    glow: 6,
    main: false,
  });

  // --- CLIMAX: Binary Cap: 1 Barrier + Ricocheting 2nd "drugs" ---
  if (tBounce > 0.01) {
    const capY = railY - 60;
    g.line([drugsSlotX - 30, capY, drugsSlotX + 78, capY], P.coral, 4.6, tBounce * 0.96, false, true, false, 14);
    safeText(g, 'Binary Cap: 1', drugsSlotX + 88, capY - 2, 22, 'anchor', {
      color: P.coral,
      a: tBounce,
      align: 'left',
      weight: 700,
    });

    const hitT = clamp(tBounce * 1.5);
    g.bezier([tokXs[2], tokY + 66], [tokXs[2], 305], [drugsSlotX + 18, 335], [drugsSlotX + 18, capY - 6], P.orange, {
      st: 3.0,
      a: tBounce * 0.94,
      t: hitT,
      arrow: false,
      glow: 10,
      main: true,
    });

    const ricT = clamp((tBounce - 0.32) / 0.68);
    if (ricT > 0.01) {
      g.bezier(
        [drugsSlotX + 18, capY - 6],
        [drugsSlotX + 75, capY - 82],
        [drugsSlotX + 148, capY - 114],
        [drugsSlotX + 208, capY - 64],
        P.coral,
        {
          st: 2.8,
          a: ricT * 0.9,
          t: ricT,
          arrow: true,
          dashed: true,
          glow: 10,
          main: false,
        },
      );
      safeText(g, 'Counts Lost', drugsSlotX + 138, capY - 124, 23, 'anchor', {
        color: P.coral,
        a: ease((ricT - 0.35) / 0.65),
        weight: 700,
      });
    }
  }

  // --- BOTTOM STRIP: 5-word & 1,000-word Emails Crushed into Fixed 10,000-Dim Vector ---
  if (tLen > 0.01) {
    const by = 718;
    g.gradRect([220, by - 32, 130, 26], P.cyan, P.blue, {dir: 'x', line: P.lightCyan, st: 1.5, a: tLen * 0.88, main: true});
    safeText(g, '5 words', 368, by - 19, 21, 'number', {color: P.cyan, a: tLen, align: 'left', font: 'mono'});

    g.gradRect([220, by + 14, 440, 26], P.purple, P.cyan, {dir: 'x', line: P.purple, st: 1.5, a: tLen * 0.88, main: true});
    safeText(g, '1,000 words', 678, by + 27, 21, 'number', {color: P.purple, a: tLen, align: 'left', font: 'mono'});

    g.bezier([505, by - 19], [760, by - 19], [855, by + 4], [1000, by + 4], P.gloss, {
      st: 2.2,
      a: tLen * 0.8,
      t: tLen,
      arrow: true,
    });
    g.bezier([842, by + 27], [905, by + 27], [940, by + 10], [1000, by + 10], P.gloss, {
      st: 2.2,
      a: tLen * 0.8,
      t: tLen,
      arrow: true,
    });

    g.gradRect([1030, by - 16, 650, 38], P.axis, P.blue, {
      dir: 'x',
      line: P.gloss,
      st: 1.6,
      a: tLen * 0.74,
      main: true,
    });
    safeText(g, 'Fixed 10,000-Dim Vector', 1355, by + 3, 22, 'sample', {
      color: P.white,
      a: tLen,
      font: 'mono',
      weight: 700,
    });
  }
};

// ===========================================================================
// SCENE 08: l06_08_multinomial_event_representation
// 10,000-slot binary vector dissolves -> "Drugs, buy drugs now" becomes
// 4 luminous integer tiles [1600, 800, 1600, 6200] (both 1600 preserved)
// Below: 5-word vs 1,000-word elastic bars; Right: x_j in {1..|V|}
// ===========================================================================
const s08MultinomialRep: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 40);
  const tOldOut = off(b, 'seq', 44);
  const tSeq = on(b, 'seq', 50);
  const tVar = on(b, 'varLen', 50);
  const tDom = on(b, 'domain', 50);
  const tMc = on(b, 'mccallum', 46);

  // Ghost of old 10,000-dim binary strip dissolving away cleanly
  if (tOldOut > 0.01) {
    g.rect([185, 326, 860, 60], P.axis, 1.5, aIntro * tOldOut * 0.48, true, true);
    safeText(g, '[ 0, 0, ..., 1, ..., 1, ..., 0 ]  (10,000)', 615, 356, 22, 'sample', {
      color: P.axis,
      a: aIntro * tOldOut * 0.74,
      font: 'mono',
    });
  }

  // --- TOP-LEFT: 4 Tokens -> Glowing Integer Index Tiles [1600, 800, 1600, 6200] ---
  const tokXs = [265, 478, 691, 904];
  const tokY = 148;
  const tileY = 352;
  const tileW = 158;
  const tileH = 88;

  for (let i = 0; i < SPAM_TOKENS.length; i++) {
    const tk = SPAM_TOKENS[i];
    const tx = tokXs[i];
    const isDrugs = tk.dictIdx === 1600;
    const ti = on(b, 'seq', 38, i * 16);

    safeText(g, tk.text, tx, tokY, 30, 'sample', {
      color: isDrugs ? P.gold : P.white,
      a: aIntro * 0.96,
      font: 'mono',
      weight: isDrugs ? 700 : 400,
    });
    g.line([tx - 56, tokY + 20, tx + 56, tokY + 20], isDrugs ? P.gold : P.purple, 2.2, aIntro * 0.68, false, true);

    g.bezier([tx, tokY + 28], [tx, 234], [tx, 260], [tx, tileY - tileH * 0.5 - 18], isDrugs ? P.gold : P.purple, {
      st: 2.8,
      a: ti * 0.92,
      t: ti,
      arrow: true,
      glow: isDrugs ? 10 : 6,
      main: true,
    });

    g.gradRect([tx - tileW * 0.5, tileY - tileH * 0.5, tileW, tileH], isDrugs ? P.gold : P.purple, isDrugs ? P.orange : P.blue, {
      dir: 'y',
      line: isDrugs ? P.gold : P.purple,
      st: isDrugs ? 2.6 : 1.8,
      a: ti * 0.92,
      glow: isDrugs ? 14 : 8,
      main: true,
    });
    g.text(String(tk.dictIdx), tx, tileY, 34, 'number', {
      color: isDrugs ? P.bg : P.white,
      a: ti,
      font: 'mono',
      weight: 700,
    });

    g.tex(`x_${i + 1}`, tx, tileY + 74, 28, 'formula', {
      color: isDrugs ? P.gold : P.gloss,
      a: ti * 0.94,
    });
  }

  drawBracket(g, 166, tileY - 58, tileY + 58, 'left', {color: P.white, st: 2.8, a: tSeq, hook: 16, main: true});
  drawBracket(g, 1002, tileY - 58, tileY + 58, 'right', {color: P.white, st: 2.8, a: tSeq, hook: 16, main: true});

  g.tex(`\\textcolor{${P.gold}}{n_i = 4}`, 495, 480, 32, 'formula', {
    color: P.gold,
    a: tSeq,
    glow: 6,
  });
  safeText(g, 'Preserves Counts', 690, 480, 23, 'anchor', {
    color: P.gold,
    a: tSeq * 0.96,
    weight: 700,
  });

  // --- RIGHT STAGE: Formal Variable-Length Domain ---
  g.tex(`x^{(i)} \\in \\{1, \\dots, \\textcolor{${P.purple}}{|V|}\\}^{\\textcolor{${P.gold}}{n_i}}`, 1455, 250, 48, 'formula', {
    color: P.white,
    a: tDom,
    write: tDom,
    glow: 6,
  });
  g.tex(`x_j \\in \\{1, \\dots, \\textcolor{${P.purple}}{|V|}\\}`, 1455, 386, 44, 'formula', {
    color: P.white,
    a: on(b, 'domain', 48, 22),
    write: on(b, 'domain', 48, 22),
  });
  safeText(g, 'Multinomial Event', 1455, 468, 24, 'anchor', {
    color: P.purple,
    a: tMc * 0.96,
    weight: 700,
  });

  // --- BOTTOM STAGE: Variable-Length Bars (5 words vs 1,000 words) ---
  if (tVar > 0.01) {
    const r1Y = 610;
    const r2Y = 696;

    safeText(g, 'Variable Length', 220, 548, 23, 'anchor', {
      color: P.gold,
      a: tVar * 0.96,
      weight: 700,
    });

    g.tex(`n_1 = 5`, 220, r1Y, 28, 'formula', {color: P.cyan, a: tVar});
    for (let k = 0; k < 5; k++) {
      g.gradRect([316 + k * 54, r1Y - 18, 44, 36], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.5,
        a: tVar * 0.88,
        main: true,
      });
    }
    safeText(g, '5 words', 608, r1Y, 22, 'number', {color: P.cyan, a: tVar * 0.92, align: 'left', font: 'mono'});

    g.tex(`n_2 = 1{,}000`, 220, r2Y, 28, 'formula', {color: P.purple, a: tVar});
    const stretchW = mix(120, 1260, tVar);
    g.gradRect([316, r2Y - 18, stretchW, 36], P.purple, P.gold, {
      dir: 'x',
      line: P.purple,
      st: 1.6,
      a: tVar * 0.88,
      glow: 8,
      main: true,
    });
    safeText(g, '1,000 words', 316 + stretchW + 20, r2Y, 22, 'number', {
      color: P.gold,
      a: ease((tVar - 0.55) / 0.45),
      align: 'left',
      font: 'mono',
    });
  }

  // Subtle McCallum naming contrast
  if (tMc > 0.01) {
    safeText(g, 'Multivariate Bernoulli', 690, 788, 22, 'anchor', {color: P.cyan, a: tMc * 0.88, align: 'right'});
    safeText(g, 'vs.', 738, 788, 22, 'gloss', {color: P.axis, a: tMc * 0.85});
    safeText(g, 'Multinomial Event', 786, 788, 22, 'anchor', {color: P.purple, a: tMc, align: 'left', weight: 700});
  }
};

// ===========================================================================
// SCENE 09: l06_09_cosmetically_same_different_meaning
// Synced to speech:
//   1) Cosmetically identical joint equation p(x,y) = p(y) prod p(x_j|y)
//   2) Upper track: Multivariate Bernoulli — 10,000 Coins flipping & settling
//   3) Lower track: Multinomial Event — n_i Die Rolls of 3D |V|-sided octahedron
//   4) Phase highlights on upper product limit (10,000 vs n_i) & factor domain
// ===========================================================================
const s09CoinsVsDie: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 40);
  const tSame = on(b, 'sameForm', 48);
  const tCoins = on(b, 'coins', 48);
  const tDice = on(b, 'dice', 52);
  const tDiff = on(b, 'diffLimit', 48);

  // Quiet hairline horizon dividing upper Bernoulli track and lower Multinomial track
  g.line([105, 456, 1815, 456], P.axis, 1.3, aIntro * 0.45, false, true);

  // =========================================================================
  // UPPER TRACK (y = 264): Multivariate Bernoulli — 10,000 Coins
  // =========================================================================
  const topY = 264;
  safeText(g, '10,000 Coins', 135, 118, 25, 'anchor', {
    color: P.cyan,
    a: aIntro * mix(0.25, 1, tCoins),
    align: 'left',
    weight: 700,
  });

  drawRing(g, 195, topY, 36, P.gold, {st: 2.4, a: aIntro * tCoins, glow: 8, main: true});
  g.tex(`p(y)`, 195, topY, 27, 'formula', {color: P.gold, a: aIntro * tCoins});
  g.line([238, topY, 312, topY], P.cyan, 2.4, aIntro * tCoins * 0.88, true, false);

  const coinXs = [378, 518, 658];
  const coinLabels = ['1', '2', '3'];
  const coinBits = ['1', '0', '1'];
  for (let i = 0; i < coinXs.length; i++) {
    const cx = coinXs[i];
    // Crisp 1-revolution coin flip synced to cue, settling face-up (rx = 32) for maxDelta = 0
    const flipT = on(b, 'coins', 84, i * 14);
    const phase = flipT * Math.PI * 2;
    const rx = Math.max(8, 32 * Math.abs(Math.cos(phase)));
    const ry = 32;
    const pts: Point[] = [];
    for (let k = 0; k <= 24; k++) {
      const th = (k / 24) * Math.PI * 2;
      pts.push([cx + Math.cos(th) * rx, topY + Math.sin(th) * ry]);
    }
    g.poly(pts, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      st: 2.0,
      a: aIntro * tCoins * 0.92,
      fillAlpha: 0.3,
      glow: 8,
      main: true,
    });
    g.text(coinBits[i], cx, topY, 25, 'number', {
      color: P.white,
      a: aIntro * tCoins * (0.35 + 0.65 * Math.abs(Math.cos(phase))),
      font: 'mono',
      weight: 700,
    });
    g.text(`#${coinLabels[i]}`, cx, topY + 56, 20, 'number', {
      color: P.gloss,
      a: aIntro * tCoins * 0.88,
      font: 'mono',
    });
  }
  for (const dx of [-22, 0, 22]) {
    g.dot(788 + dx, topY, 3.2, P.gloss, aIntro * tCoins * 0.65);
  }
  {
    const cx = 918;
    const flipT = on(b, 'coins', 84, 42);
    const phase = flipT * Math.PI * 2;
    const rx = Math.max(8, 32 * Math.abs(Math.cos(phase)));
    const pts: Point[] = [];
    for (let k = 0; k <= 24; k++) {
      const th = (k / 24) * Math.PI * 2;
      pts.push([cx + Math.cos(th) * rx, topY + Math.sin(th) * 32]);
    }
    g.poly(pts, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      st: 2.0,
      a: aIntro * tCoins * 0.92,
      fillAlpha: 0.3,
      glow: 8,
      main: true,
    });
    g.text('0', cx, topY, 25, 'number', {
      color: P.white,
      a: aIntro * tCoins * (0.35 + 0.65 * Math.abs(Math.cos(phase))),
      font: 'mono',
      weight: 700,
    });
    g.text('#10,000', cx, topY + 56, 20, 'number', {
      color: P.gloss,
      a: aIntro * tCoins * 0.88,
      font: 'mono',
    });
  }

  // =========================================================================
  // LOWER TRACK (y = 654): Multinomial Event — n_i Rolls of 3D |V|-Sided Die
  // =========================================================================
  const botY = 654;
  safeText(g, 'V-Sided Die Rolls', 135, 506, 25, 'anchor', {
    color: P.purple,
    a: aIntro * tDice,
    align: 'left',
    weight: 700,
  });

  const botBaseA = aIntro * mix(0.24, 1.0, tDice);
  drawRing(g, 195, botY, 36, P.gold, {st: 2.4, a: botBaseA, glow: 8 * tDice, main: true});
  g.tex(`p(y)`, 195, botY, 27, 'formula', {color: P.gold, a: botBaseA});
  g.line([238, botY, 312, botY], P.purple, 2.4, botBaseA * 0.88, true, false);

  const dieSpecs: readonly {x: number; latex: string; outWord: string; finalYaw: number}[] = [
    {x: 388, latex: 'x_1', outWord: '1600', finalYaw: 0.42},
    {x: 562, latex: 'x_2', outWord: '800', finalYaw: 0.88},
    {x: 736, latex: 'x_3', outWord: '1600', finalYaw: 1.34},
    {x: 926, latex: 'x_{n_i}', outWord: '6200', finalYaw: 0.64},
  ];
  for (let i = 0; i < dieSpecs.length; i++) {
    const ds = dieSpecs[i];
    const dt = on(b, 'dice', 42, i * 14);
    // Smooth 3D roll synced to cue, settling crisply at finalYaw (maxDelta = 0)
    const rollT = on(b, 'dice', 105, i * 16);
    drawMultinomialDie3D(
      g,
      ds.x,
      botY - 6,
      38,
      mix(ds.finalYaw - 2.6, ds.finalYaw, rollT),
      mix(0.18, 0.46, rollT),
      dt,
      true,
    );
    g.tex(ds.latex, ds.x, botY + 64, 26, 'formula', {color: P.gold, a: dt * 0.96});
    g.text(ds.outWord, ds.x, botY - 68, 21, 'number', {color: P.purple, a: dt * 0.92, font: 'mono', weight: 700});
  }
  for (const dx of [-14, 0, 14]) {
    g.dot(831 + dx, botY - 6, 3.0, P.gloss, tDice * 0.65);
  }

  // =========================================================================
  // RIGHT COLUMN (cx = 1455): Cosmetically Identical Joint Probability Formulas
  // =========================================================================
  const topEq = {latex: `p(x, y) = p(y)\\prod_{j=1}^{\\textcolor{${P.cyan}}{10{,}000}} \\textcolor{${P.cyan}}{p(x_j \\mid y)}`};
  const botEq = {latex: `p(x, y) = p(y)\\prod_{j=1}^{\\textcolor{${P.gold}}{n_i}} \\textcolor{${P.purple}}{p(x_j \\mid y)}`};

  g.tex(topEq.latex, 1455, 250, 42, 'formula', {
    color: P.white,
    a: aIntro * tSame,
    write: tSame,
    glow: 5,
  });
  drawTexBrackets(g, topEq.latex, 1455, 250, 42, P.cyan, aIntro * tSame * mix(0.28, 0.85, tCoins), {
    padX: 24,
    padY: 16,
    corner: 16,
    main: true,
  });
  g.tex(`x_j \\in \\{0, 1\\}`, 1455, 366, 30, 'formula', {
    color: P.cyan,
    a: aIntro * tCoins * 0.94,
  });

  g.tex(botEq.latex, 1455, 636, 42, 'formula', {
    color: P.white,
    a: tDice,
    write: tDice,
    glow: 5,
  });
  drawTexBrackets(g, botEq.latex, 1455, 636, 42, P.gold, tDice * mix(0.32, 0.95, tDiff), {
    padX: 24,
    padY: 16,
    corner: 16,
    glow: 10 * tDiff,
    main: true,
  });
  g.tex(`x_j \\in \\{1, \\dots, |V|\\}`, 1455, 752, 30, 'formula', {
    color: P.purple,
    a: tDice * 0.95,
  });

  safeText(g, 'New Meaning', 1455, 506, 25, 'anchor', {
    color: P.gold,
    a: tDiff * 0.96,
    weight: 700,
  });
};

// ===========================================================================
// SCENE 10: l06_10_position_invariance_and_params
// Left: Complete Multinomial Parameter Set (phi_y, phi_{k|y=0}, phi_{k|y=1})
//       with golden spotlight circling the absent position index j
// Right: Single glowing purple shared parameter hub radiating 4 symmetric
//        bezier filaments to word positions x_1, x_2, x_3, x_4
// ===========================================================================
const s10PositionInvariance: Draw = (g, b) => {
  const aIntro = onAt(b, 14, 40);
  const tPrior = on(b, 'prior', 44);
  const tCond = on(b, 'cond', 48);
  const tPos = on(b, 'positions', 50);
  const tNoJ = on(b, 'noSubJ', 46);
  const tPlug = on(b, 'plugBack', 48);

  // --- LEFT COLUMN: Complete Parameter Definitions ---
  const leftX = 136;
  g.tex(`\\textcolor{${P.gold}}{\\phi_y} = p(y = 1)`, leftX, 206, 40, 'formula', {
    color: P.white,
    a: tPrior,
    align: 'left',
    write: tPrior,
  });
  g.line([leftX, 256, 540, 256], P.gold, 2.0, tPrior * 0.6, false, true);

  g.tex(`\\textcolor{${P.cyan}}{\\phi_{k \\mid y=0}} = p(x_j = k \\mid y = 0)`, leftX, 402, 40, 'formula', {
    color: P.white,
    a: tCond,
    align: 'left',
    write: tCond,
  });
  g.line([leftX, 454, 735, 454], P.cyan, 2.0, tCond * 0.6, false, true);

  g.tex(`\\textcolor{${P.coral}}{\\phi_{k \\mid y=1}} = p(x_j = k \\mid y = 1)`, leftX, 608, 40, 'formula', {
    color: P.white,
    a: on(b, 'cond', 48, 22),
    align: 'left',
    write: on(b, 'cond', 48, 22),
  });
  g.line([leftX, 660, 735, 660], P.coral, 2.0, on(b, 'cond', 48, 22) * 0.6, false, true);

  // Golden spotlight circling absent position subscript j on LHS
  if (tNoJ > 0.01) {
    g.rect([leftX - 10, 358, 118, 84], P.gold, 2.6, tNoJ * 0.94, true, true, 10);
    g.bezier([leftX + 48, 448], [leftX + 48, 518], [leftX + 124, 524], [leftX + 196, 524], P.gold, {
      st: 2.4,
      a: tNoJ * 0.92,
      t: tNoJ,
      arrow: true,
      glow: 8,
    });
    safeText(g, 'Independent of j', leftX + 216, 524, 24, 'anchor', {
      color: P.gold,
      a: tNoJ,
      align: 'left',
      weight: 700,
    });
  }

  // --- RIGHT STAGE (cx = 1350): Shared Parameter Hub & 4 Symmetric Filaments ---
  const hubX = 1350;
  const hubY = 206;
  const hubA = aIntro * mix(0.35, 1.0, tCond);

  drawRing(g, hubX, hubY, 100, P.purple, {
    st: 3.0,
    a: hubA * 0.92,
    glow: 14,
    main: true,
  });
  drawRing(g, hubX, hubY, 116, P.gold, {st: 1.6, a: hubA * tNoJ * 0.65, glow: 6});
  g.tex(`\\textcolor{${P.purple}}{\\phi_{k \\mid y=0}}`, hubX, hubY - 14, 42, 'formula', {
    color: P.purple,
    a: hubA,
    glow: 8,
  });
  safeText(g, 'Shared φ(k|y)', hubX, hubY + 38, 21, 'anchor', {
    color: P.gold,
    a: hubA * 0.94,
    weight: 700,
  });

  // 4 Symmetric Word Position Slots
  const slotXs = [975, 1225, 1475, 1725];
  const slotY = 536;
  const slotW = 190;
  const slotH = 104;

  for (let i = 0; i < SHARED_POSITIONS.length; i++) {
    const sp = SHARED_POSITIONS[i];
    const sx = slotXs[i];
    const stT = on(b, 'positions', 38, i * 24);

    g.bezier(
      [hubX + (i - 1.5) * 20, hubY + 104],
      [hubX + (i - 1.5) * 96, 386],
      [sx, 412],
      [sx, slotY - slotH * 0.5 - 18],
      P.purple,
      {
        st: 2.8,
        a: hubA * mix(0.25, 0.96, stT),
        t: mix(0.3, 1.0, stT),
        arrow: true,
        glow: 10,
        main: true,
      },
    );

    g.gradRect([sx - slotW * 0.5, slotY - slotH * 0.5, slotW, slotH], P.purple, P.blue, {
      dir: 'y',
      line: P.purple,
      st: 2.0,
      a: hubA * (0.35 + 0.56 * stT),
      glow: 8 * stT,
      main: true,
    });

    g.tex(sp.latex, sx, slotY - 22, 32, 'formula', {
      color: P.white,
      a: hubA * mix(0.5, 1, stT),
    });
    g.text(`"${sp.sampleWord}"`, sx, slotY + 22, 22, 'sample', {
      color: P.gold,
      a: stT * 0.96,
      font: 'mono',
    });
    safeText(g, `Pos ${sp.pos}`, sx, slotY + 72, 20, 'gloss', {
      color: P.gloss,
      a: hubA * 0.88,
    });
  }

  // Test-time plug-back product equation + Position Invariance label
  if (tPlug > 0.01) {
    const plugEq = {latex: `p(x \\mid y) = \\prod_{j=1}^{n_i} \\textcolor{${P.purple}}{\\phi_{x_j \\mid y}}`};
    g.tex(plugEq.latex, 1350, 728, 42, 'formula', {
      color: P.white,
      a: tPlug,
      write: tPlug,
      glow: 6,
    });
    drawTexBrackets(g, plugEq.latex, 1350, 728, 42, P.gold, tPlug * 0.78, {
      padX: 26,
      padY: 16,
      corner: 16,
      main: true,
    });
    safeText(g, 'Position Invariance', 1350, 822, 24, 'anchor', {
      color: P.gold,
      a: tPlug * 0.96,
      weight: 700,
    });
  }
};

const scenes: Record<string, Draw> = {
  l06_01_lecture_roadmap: s01Roadmap,
  l06_02_bernoulli_nb_recap: s02Recap,
  l06_03_unseen_word_zero_over_zero: s03ZeroCrash,
  l06_04_stanford_football_laplace: s04Football,
  l06_05_laplace_general_and_nb: s05PaperPlate,
  l06_06_discretizing_continuous_features: s06Discretize,
  l06_07_bernoulli_loses_word_counts: s07LoseCounts,
  l06_08_multinomial_event_representation: s08MultinomialRep,
  l06_09_cosmetically_same_different_meaning: s09CoinsVsDie,
  l06_10_position_invariance_and_params: s10PositionInvariance,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
