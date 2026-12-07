// Stanford CS229 Lecture 6 · Act 1 (Scenes 01–10)
// Laplace Smoothing, Continuous Discretization & Multinomial Event Model
// Refined 3B1B Cinema v3 Standard: pure velvet black + 1 archival warm paper plate (#05)
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  bilingualAnchor,
  breatheCam,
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
  // Four clean geometric corner marks
  g.path([[x0 + corner, y0], [x0, y0], [x0, y0 + corner]], color, st, a, main, false, glow);
  g.path([[x1 - corner, y0], [x1, y0], [x1, y0 + corner]], color, st, a, main, false, glow);
  g.path([[x0 + corner, y1], [x0, y1], [x0, y1 - corner]], color, st, a, main, false, glow);
  g.path([[x1 - corner, y1], [x1, y1], [x1, y1 - corner]], color, st, a, main, false, glow);
}

/** Draw a rotating 3D faceted octahedron representing a glowing |V|-sided multinomial die. */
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
    // Normal for simple Lambertian face shading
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
      a: a * 0.85,
      fillAlpha: 0.48 * f.shade,
      glow: 6,
      main,
    });
  }
}

// ===========================================================================
// SCENE 01: l06_01_lecture_roadmap
// Pure black triptych of three living 3B1B sculptures:
//   Left: Laplace smoothed frequency bars (green +1 floor lifting zero slots)
//   Center: cinema3d.ts 3D Optimal Margin Hyperplane + glowing street
//   Right: cinema3d.ts 3D Lagrange Saddle Surface + golden saddle point
// ===========================================================================
const s01Roadmap: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const baseIn = onAt(b, 14, 48);
  const tLaplace = on(b, 'laplace', 52);
  const tMulti = on(b, 'multinomial', 44);
  const tSvm = on(b, 'svm', 54);
  const tMargin = on(b, 'margin', 48);
  const tDual = on(b, 'duality', 54);

  // Subtle living ambient glow weights for each pillar (always softly present, blooms on cue)
  const wLeft = mix(0.32, 1.0, tLaplace);
  const wMid = mix(0.22, 1.0, tSvm);
  const wRight = mix(0.20, 1.0, tDual);

  // --- Connecting luminous bezier filaments across the triptych ---
  const fil1A = baseIn * mix(0.18, 0.85, tSvm);
  g.bezier([525, 425], [615, 365], [685, 485], [765, 425], P.cyan, {
    st: 2.4,
    a: fil1A,
    t: mix(0.35, 1.0, tSvm),
    glow: 10,
    main: false,
  });
  const fil2A = baseIn * mix(0.14, 0.85, tDual);
  g.bezier([1155, 425], [1245, 365], [1315, 485], [1395, 425], P.purple, {
    st: 2.4,
    a: fil2A,
    t: mix(0.25, 1.0, tDual),
    glow: 10,
    main: false,
  });

  // =========================================================================
  // LEFT PILLAR (cx = 340, x: 155..525, y: 245..615): Laplace +1 Floor Bars
  // =========================================================================
  const lx0 = 175;
  const lyBase = 595;
  const barW = 28;
  const barGap = 16;
  const maxBarH = 265;
  const floorH = 44 * tLaplace;

  // Baseline axis
  g.line([lx0 - 18, lyBase, lx0 + ROADMAP_RAW_COUNTS.length * (barW + barGap) + 6, lyBase], P.gloss, 2.2, baseIn * wLeft * 0.9, false, true);

  // Glowing green Laplace +1 floor band rising gently
  if (floorH > 1) {
    g.gradRect(
      [lx0 - 8, lyBase - floorH, ROADMAP_RAW_COUNTS.length * (barW + barGap) - 2, floorH],
      P.green,
      P.cyan,
      {dir: 'x', line: P.green, st: 1.5, a: baseIn * tLaplace * 0.28, glow: 10, main: true},
    );
    g.line(
      [lx0 - 14, lyBase - floorH, lx0 + ROADMAP_RAW_COUNTS.length * (barW + barGap), lyBase - floorH],
      P.green,
      2.2,
      baseIn * tLaplace * 0.92,
      false,
      false,
      true,
      8,
    );
  }

  for (let i = 0; i < ROADMAP_RAW_COUNTS.length; i++) {
    const raw = ROADMAP_RAW_COUNTS[i];
    const bx = lx0 + i * (barW + barGap);
    const wave = 1 + 0.03 * Math.sin(b.frame * 0.04 + i * 0.8);
    const rawH = raw * (maxBarH - 44) * wave;
    const totalH = rawH + floorH;
    const isZeroSlot = raw === 0;

    if (isZeroSlot) {
      // Zero slot glows coral before Laplace, smoothly crossfades to bright green lift!
      const [cOld, cNew] = crossfade(tLaplace);
      g.dot(bx + barW * 0.5, lyBase - 8, 6, P.coral, baseIn * wLeft * cOld, false, 8);
      if (totalH > 1) {
        g.gradRect([bx, lyBase - totalH, barW, totalH], P.green, P.lightCyan, {
          dir: 'y',
          line: P.green,
          st: 1.6,
          a: baseIn * cNew * 0.95,
          glow: 10,
          main: true,
        });
      }
    } else {
      g.gradRect([bx, lyBase - totalH, barW, totalH], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.4,
        a: baseIn * wLeft * 0.88,
        glow: 6,
        main: true,
      });
    }
  }

  // Multinomial floating accent tokens above the bars
  if (tMulti > 0.01) {
    const tokLabels = ['1600', '800', '1600'];
    for (let k = 0; k < tokLabels.length; k++) {
      const tx = 240 + k * 100;
      const ty = 268 + 4 * Math.sin(b.frame * 0.035 + k * 1.4);
      g.gradRect([tx - 38, ty - 19, 76, 38], P.purple, P.blue, {
        dir: 'x',
        line: P.purple,
        st: 1.6,
        a: baseIn * tMulti * 0.85,
        glow: 8,
        main: true,
      });
      g.text(tokLabels[k], tx, ty, 20, 'number', {color: P.white, a: baseIn * tMulti, font: 'mono'});
    }
  }

  g.tex(`\\textcolor{${P.green}}{\\phi_j > 0}`, 340, 195, 36, 'formula', {
    color: P.green,
    a: baseIn * wLeft,
    write: onAt(b, 48, 44),
    glow: 8,
  });
  bilingualAnchor(g, 'Laplace & Multinomial', '拉普拉斯平滑与多项事件', 340, 708, baseIn * wLeft, {
    size: 22,
    enColor: P.green,
    zhColor: P.gloss,
  });

  // =========================================================================
  // CENTER PILLAR (cx = 960): Genuine cinema3d.ts 3D Optimal Margin Stage
  // =========================================================================
  const svmYaw = -0.68 + 0.14 * Math.sin(b.frame * 0.011);
  const svmCam = makeCam3D({
    yaw: svmYaw,
    pitch: 0.34,
    dist: 4.5,
    cx: 960,
    cy: 408,
    scale: 640,
  });

  // Base 3D perspective reference grid
  drawGrid3D(g, svmCam, {
    xRange: [-1.1, 1.1],
    yRange: [-1.0, 1.0],
    z: -0.92,
    stepX: 0.55,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: baseIn * wMid * 0.24,
    borderAlpha: baseIn * wMid * 0.52,
    st: 1.0,
    main: true,
  });

  // Translucent golden separating hyperplane x = 0 + expanding green margin guardrails x = ±gap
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
      wireSt: 0.6,
      a: baseIn * wMid * tMargin * 0.22,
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
      wireSt: 0.8,
      a: baseIn * wMid * 0.46,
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
      wireSt: 0.6,
      a: baseIn * wMid * tMargin * 0.22,
      main: true,
    },
  );

  // Project and paint positive (cyan) & negative (coral) 3D clusters + golden SV rings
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
    drawGlowDot(g, item.pr.x, item.pr.y, 7.2, col, {a: baseIn * wMid, glow: 10, main: true});
    if (item.sv && tMargin > 0.01) {
      drawRing(g, item.pr.x, item.pr.y, 13, P.gold, {st: 2.2, a: baseIn * tMargin * 0.92, glow: 8});
    }
  }

  g.tex(`\\textcolor{${P.gold}}{\\max\\;\\gamma}`, 960, 195, 36, 'formula', {
    color: P.gold,
    a: baseIn * wMid,
    write: on(b, 'svm', 46),
    glow: 8,
  });
  bilingualAnchor(g, 'Optimal Margin', '最优间隔分类器', 960, 708, baseIn * wMid, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // =========================================================================
  // RIGHT PILLAR (cx = 1580): Genuine cinema3d.ts 3D Lagrange Saddle Surface
  // =========================================================================
  const sadYaw = -0.58 + 0.16 * Math.sin(b.frame * 0.012 + 1.2);
  const sadCam = makeCam3D({
    yaw: sadYaw,
    pitch: 0.42,
    dist: 4.8,
    cx: 1580,
    cy: 435,
    scale: 660,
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
      wireSt: 0.7,
      a: baseIn * wRight * 0.66,
      main: true,
    },
  );

  // Primal upward valley curve (v = 0) & Dual downward ridge curve (u = 0)
  const primalPts: Vec3[] = [];
  const dualPts: Vec3[] = [];
  for (let k = 0; k <= 28; k++) {
    const t = mix(-1.0, 1.0, k / 28);
    primalPts.push([t, 0, 0.56 * t * t + 0.02]);
    dualPts.push([0, t, -0.48 * t * t + 0.02]);
  }
  drawCurve3D(g, sadCam, primalPts, P.cyan, {st: 3.0, a: baseIn * wRight * 0.95, glow: 8, main: true});
  drawCurve3D(g, sadCam, dualPts, P.purple, {st: 3.0, a: baseIn * wRight * 0.95, glow: 8, main: true});

  // Golden Nash saddle star at (0, 0, 0)
  const sp = sadCam.project([0, 0, 0.03]);
  if (sp.visible) {
    drawRing(g, sp.x, sp.y, 14 + 2.5 * Math.sin(b.frame * 0.06), P.gold, {
      st: 2.4,
      a: baseIn * wRight * 0.9,
      glow: 10,
    });
    drawGlowDot(g, sp.x, sp.y, 7.5, P.gold, {a: baseIn * wRight, glow: 14, main: true});
  }

  g.tex(`\\textcolor{${P.purple}}{d^*} = \\textcolor{${P.cyan}}{p^*}`, 1580, 195, 36, 'formula', {
    color: P.purple,
    a: baseIn * wRight,
    write: on(b, 'duality', 46),
    glow: 8,
  });
  bilingualAnchor(g, 'Lagrange Duality', '拉格朗日对偶', 1580, 708, baseIn * wRight, {
    size: 22,
    enColor: P.purple,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 02: l06_02_bernoulli_nb_recap
// Left: 10,000-word sparse binary feature vector + micro-barcode strip
// Right: Conditional independence product + 3 parameter sets + Bayes posterior
// ===========================================================================
const s02Recap: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const aIntro = onAt(b, 14, 42);
  const tDict = on(b, 'dict', 42);
  const tBin = on(b, 'binary', 42);
  const tIndep = on(b, 'indep', 52);
  const tParams = on(b, 'params', 48);
  const tBayes = on(b, 'bayes', 52);

  // --- LEFT STAGE: 10,000-Word Sparse Binary Feature Vector ---
  const vecX0 = 370;
  const vecX1 = 468;
  const vecY0 = 152;
  const vecY1 = 716;

  // Mathematical brackets enclosing the binary indicator column
  drawBracket(g, vecX0, vecY0, vecY1, 'left', {color: P.white, st: 2.8, a: aIntro, hook: 16, main: true});
  drawBracket(g, vecX1, vecY0, vecY1, 'right', {color: P.white, st: 2.8, a: aIntro, hook: 16, main: true});

  // Vector symbol x above column
  g.tex(`\\textcolor{${P.cyan}}{x} \\in \\{0, 1\\}^{10{,}000}`, 419, 108, 30, 'formula', {
    color: P.cyan,
    a: aIntro * mix(0.4, 1, tDict),
    write: onAt(b, 20, 40),
  });

  // Sparse dictionary rows (6 authentic entries + subtle ellipsis gaps)
  const rowYs = [205, 285, 385, 475, 565, 665];
  for (let i = 0; i < RECAP_SPARSE_ENTRIES.length; i++) {
    const entry = RECAP_SPARSE_ENTRIES[i];
    const ry = rowYs[i];
    const rowA = aIntro * ease((b.frame - (24 + i * 16)) / 32);

    // Dictionary word & index on the left
    safeText(g, entry.word, 232, ry, 24, 'sample', {
      color: entry.val === 1 ? P.white : P.gloss,
      a: rowA * (entry.val === 1 ? 0.96 : 0.62),
      align: 'right',
      font: 'mono',
    });
    g.text(`#${entry.index}`, 348, ry, 20, 'number', {
      color: P.axis,
      a: rowA * 0.85,
      align: 'right',
      font: 'mono',
    });

    // Cell inside brackets
    if (entry.val === 1) {
      const lit = tBin;
      g.gradRect([vecX0 + 16, ry - 22, vecX1 - vecX0 - 32, 44], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.6,
        a: rowA * (0.28 + 0.62 * lit),
        glow: 10 * lit,
        main: true,
      });
      g.text('1', (vecX0 + vecX1) * 0.5, ry, 28, 'number', {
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

  // Ellipsis dots between sparse jumps (2->800, 5120->10000)
  for (const ey of [332, 616]) {
    for (const dy of [-10, 0, 10]) {
      g.dot(419, ey + dy, 2.6, P.gloss, aIntro * 0.55);
    }
  }

  // Sleek 10,000-slot vertical micro-barcode strip beside the vector
  const stripX = 516;
  g.rect([stripX, vecY0 + 8, 16, vecY1 - vecY0 - 16], P.axis, 1.2, aIntro * 0.55, true);
  const litTicks = [0.02, 0.08, 0.14, 0.24, 0.31, 0.44, 0.51, 0.63, 0.76, 0.88];
  for (const frac of litTicks) {
    const ty = mix(vecY0 + 16, vecY1 - 16, frac);
    g.line([stripX + 2, ty, stripX + 14, ty], P.cyan, 3.0, aIntro * (0.4 + 0.6 * tBin), false, false, false, 6);
  }
  safeText(g, '10,000 dims', stripX + 8, vecY1 + 26, 20, 'gloss', {
    color: P.gloss,
    a: aIntro * mix(0.4, 0.9, tDict),
  });

  bilingualAnchor(g, 'Binary Feature Vector', '二值指示向量', 360, 796, aIntro, {
    size: 22,
    enColor: P.cyan,
    zhColor: P.gloss,
  });

  // --- FLOW RIBBONS FROM FEATURE VECTOR TO GENERATIVE MODEL ---
  g.bezier([542, 340], [620, 290], [680, 225], [765, 225], P.cyan, {
    st: 2.6,
    a: aIntro * tIndep * 0.85,
    t: tIndep,
    arrow: true,
    glow: 8,
    main: true,
  });

  // --- RIGHT STAGE: Conditional Independence, Parameters & Bayes Posterior ---
  // 1. Conditional Independence Product (y = 225)
  const indepEq = {latex: `p(\\textcolor{${P.cyan}}{x} \\mid y) = \\prod_{j=1}^{10{,}000} p(\\textcolor{${P.cyan}}{x_j} \\mid y)`};
  g.tex(indepEq.latex, 1290, 225, 46, 'formula', {
    color: P.white,
    a: tIndep,
    write: tIndep,
    glow: 6,
  });
  drawTexBrackets(g, indepEq.latex, 1290, 225, 46, P.cyan, tIndep * 0.62, {
    padX: 24,
    padY: 16,
    corner: 16,
    main: true,
  });
  bilingualAnchor(g, 'Conditional Independence', '条件独立分解', 1290, 340, tIndep * 0.92, {
    size: 21,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });

  // 2. Three Parameter Sets (y = 434) — borderless with crisp colored underline hairlines
  const pCols: readonly {latex: string; cx: number; col: string; gloss: string}[] = [
    {latex: `\\textcolor{${P.gold}}{\\phi_y} = p(y=1)`, cx: 880, col: P.gold, gloss: 'Class Prior'},
    {latex: `\\textcolor{${P.cyan}}{\\phi_{j \\mid y=0}} = p(x_j=1 \\mid y=0)`, cx: 1270, col: P.cyan, gloss: 'Non-Spam (y = 0)'},
    {latex: `\\textcolor{${P.coral}}{\\phi_{j \\mid y=1}} = p(x_j=1 \\mid y=1)`, cx: 1665, col: P.coral, gloss: 'Spam (y = 1)'},
  ];
  for (let k = 0; k < pCols.length; k++) {
    const pc = pCols[k];
    const pk = on(b, 'params', 44, k * 28);
    g.tex(pc.latex, pc.cx, 430, 27, 'formula', {
      color: P.white,
      a: pk,
      write: pk,
    });
    g.line([pc.cx - 122, 464, pc.cx + 122, 464], pc.col, 2.2, pk * 0.78, false, true, false, 6);
    safeText(g, pc.gloss, pc.cx, 488, 20, 'gloss', {color: pc.col, a: pk * 0.88});
  }

  // Smooth zoomRibbon / bezier filaments converging from parameters into Bayes posterior
  if (tBayes > 0.01) {
    g.zoomRibbon([840, 1710, 508], [1040, 1540, 582], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.5,
      a: tBayes * 0.55,
      fillAlpha: 0.14,
      t: tBayes,
      main: true,
    });
  }

  // 3. Bayes Posterior Equation (y = 656)
  const bayesLatex =
    `p(y=1 \\mid \\textcolor{${P.cyan}}{x}) = \\frac{p(\\textcolor{${P.cyan}}{x} \\mid y=1)\\,p(y=1)}{p(\\textcolor{${P.cyan}}{x} \\mid y=1)\\,p(y=1) + p(\\textcolor{${P.cyan}}{x} \\mid y=0)\\,p(y=0)}`;
  g.tex(bayesLatex, 1290, 656, 36, 'formula', {
    color: P.white,
    a: tBayes,
    write: tBayes,
    glow: 5,
  });
  drawTexBrackets(g, bayesLatex, 1290, 656, 36, P.gold, tBayes * 0.72, {
    padX: 22,
    padY: 16,
    corner: 16,
    main: true,
  });

  bilingualAnchor(g, 'Bayes Posterior', '贝叶斯后验', 1290, 796, tBayes, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 03: l06_03_unseen_word_zero_over_zero
// Short email highlights unseen word "NIPS" (#6,017, note: NeurIPS #35,000)
// Product light beam runs left -> right, crashes to 0 at slot #6,017 -> 0 / (0 + 0)
// ===========================================================================
const s03ZeroCrash: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 15});

  const aIntro = onAt(b, 14, 40);
  const tNips = on(b, 'nips', 42);
  const tIdx = on(b, 'idx6017', 42);
  const tZero = on(b, 'zeroHit', 48);
  const tCollapse = on(b, 'collapse', 56);
  const tCrash = on(b, 'crash', 50);

  // --- TOP-LEFT: Authentic CS229 Email Snippet highlighting NIPS ---
  const mailX = 140;
  const mailY = 104;
  const mailW = 735;
  const mailH = 144;
  g.rect([mailX, mailY, mailW, mailH], P.axis, 1.5, aIntro * 0.72, true);
  g.line([mailX, mailY, mailX + mailW, mailY], P.cyan, 2.2, aIntro * 0.85, false, false, false, 6);

  safeText(g, 'From: teammate@stanford.edu', mailX + 26, mailY + 34, 20, 'gloss', {
    color: P.gloss,
    a: aIntro * 0.82,
    align: 'left',
    font: 'mono',
  });
  safeText(g, 'Let us submit our CS229 project to', mailX + 26, mailY + 86, 26, 'sample', {
    color: P.white,
    a: aIntro,
    align: 'left',
  });

  // Highlighted "NIPS" token with smooth crossfade from cyan -> coral alert
  const nipsX = mailX + 585;
  const nipsY = mailY + 86;
  const [nC1, nC2] = crossfade(tZero);
  g.gradRect([nipsX - 54, nipsY - 24, 108, 46], P.cyan, P.blue, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.8,
    a: aIntro * tNips * nC1 * 0.85,
    glow: 10,
    main: true,
  });
  g.gradRect([nipsX - 54, nipsY - 24, 108, 46], P.coral, P.orange, {
    dir: 'x',
    line: P.coral,
    st: 2.0,
    a: aIntro * tNips * nC2 * 0.92,
    glow: 14,
    main: true,
  });
  g.text('NIPS', nipsX, nipsY, 28, 'sample', {
    color: P.white,
    a: aIntro * mix(0.6, 1, tNips),
    weight: 700,
    font: 'mono',
  });

  // Index callout & newer notes NeurIPS footnote
  safeText(g, 'Dict #6,017  (Notes: NeurIPS · #35,000)', mailX + 26, mailY + 126, 20, 'gloss', {
    color: P.gold,
    a: tIdx * 0.92,
    align: 'left',
  });

  // --- TOP-RIGHT: MLE Zero Estimates for NIPS (#6,017) ---
  g.tex(
    `\\phi_{6017 \\mid y=1} = \\textcolor{${P.coral}}{0}, \\qquad \\phi_{6017 \\mid y=0} = \\textcolor{${P.coral}}{0}`,
    1365,
    176,
    38,
    'formula',
    {
      color: P.white,
      a: tZero,
      write: tZero,
      glow: 6,
    },
  );
  safeText(g, '0 occurrences in training inbox', 1365, 228, 21, 'gloss', {
    color: P.coral,
    a: tZero * 0.88,
  });

  // --- CENTER HORIZONTAL MULTIPLICATION PIPELINE (y = 415) ---
  const pipeY = 415;
  const nodeXs = [190, 450, 710, 1025, 1345, 1685];
  const zeroIdx = 3; // slot #6,017 at x = 1025

  // Traveling signal beam along the product chain during collapse
  // Signal moves continuously from x=155 -> x=1760
  const beamX = mix(155, 1765, tCollapse);
  const preKillEnd = Math.min(beamX, nodeXs[zeroIdx]);

  // Base faint rail
  g.line([160, pipeY, 1760, pipeY], P.axis, 2.2, aIntro * 0.52, false, true);

  // Healthy glowing left beam (green/cyan) up to #6,017
  if (preKillEnd > 162) {
    g.line([160, pipeY, preKillEnd, pipeY], P.green, 4.2, aIntro * 0.92, false, true, false, 12);
  }
  // Dead coral/extinguished right beam after #6,017
  if (beamX > nodeXs[zeroIdx] + 4) {
    const deadT = clamp((beamX - nodeXs[zeroIdx]) / (1760 - nodeXs[zeroIdx]));
    const deadEnd = mix(nodeXs[zeroIdx], 1760, deadT);
    g.line([nodeXs[zeroIdx], pipeY, deadEnd, pipeY], P.coral, 2.8, aIntro * 0.72 * (1 - 0.35 * deadT), false, false, true, 8);
  }

  // Multiplication dots between factor nodes
  for (let i = 0; i < nodeXs.length - 1; i++) {
    const mx = (nodeXs[i] + nodeXs[i + 1]) * 0.5;
    const afterZero = i >= zeroIdx;
    const dimFactor = afterZero ? mix(1.0, 0.25, tCollapse) : 1.0;
    g.text('×', mx, pipeY - 46, 26, 'anchor', {
      color: afterZero ? P.coral : P.gloss,
      a: aIntro * 0.75 * dimFactor,
      font: 'symbol',
    });
  }

  // Factor Nodes
  for (let i = 0; i < NIPS_FACTOR_NODES.length; i++) {
    const nd = NIPS_FACTOR_NODES[i];
    const nx = nodeXs[i];
    const isAfterZero = i > zeroIdx;
    const killed = isAfterZero ? tCollapse : 0;
    const nodeA = aIntro * mix(1.0, 0.28, killed);

    if (nd.isZero) {
      // Slot #6,017: smoothly transitions from calm cyan -> blazing coral 0 alert
      const [c0, c1] = crossfade(tZero);
      g.gradRect([nx - 88, pipeY - 46, 176, 92], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 2.0,
        a: aIntro * c0 * 0.85,
        main: true,
      });
      g.gradRect([nx - 88, pipeY - 46, 176, 92], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 2.8,
        a: aIntro * c1 * 0.96,
        glow: 16,
        main: true,
      });
      // Expanding shockwave ring when the beam hits zero
      const waveT = clamp((tCollapse - 0.45) / 0.55);
      if (waveT > 0.01 && waveT < 0.99) {
        drawRing(g, nx, pipeY, mix(46, 130, waveT), P.coral, {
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
      g.text('= 0', nx, pipeY + 18, 30, 'number', {
        color: P.white,
        a: aIntro * mix(0.35, 1.0, tZero),
        font: 'mono',
        weight: 700,
      });
    } else {
      g.gradRect([nx - 96, pipeY - 42, 192, 84], P.blue, P.cyan, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.6,
        a: nodeA * 0.28,
        glow: isAfterZero ? 0 : 8,
        main: true,
      });
      g.text(`#${nd.idx} ${nd.word}`, nx, pipeY - 16, 20, 'sample', {
        color: P.white,
        a: nodeA * 0.96,
        font: 'mono',
      });
      g.text(nd.probText, nx, pipeY + 18, 22, 'number', {
        color: P.green,
        a: nodeA,
        font: 'mono',
        weight: 700,
      });
    }
  }

  // Downward bezier connector from NIPS zero slot to the 0/(0+0) crash formula
  g.bezier([nodeXs[zeroIdx], pipeY + 52], [nodeXs[zeroIdx], 535], [960, 535], [960, 588], P.coral, {
    st: 2.8,
    a: tCrash * 0.92,
    t: tCrash,
    arrow: true,
    glow: 10,
    main: true,
  });

  // --- BOTTOM-CENTER: 0 / (0 + 0) Collapse Reveal ---
  const crashLatex = `p(y=1 \\mid x) = \\frac{\\textcolor{${P.coral}}{0}}{\\textcolor{${P.coral}}{0} + \\textcolor{${P.coral}}{0}}`;
  g.tex(crashLatex, 960, 676, 52, 'formula', {
    color: P.white,
    a: tCrash,
    write: tCrash,
    glow: 8,
  });
  drawTexBrackets(g, crashLatex, 960, 676, 52, P.coral, tCrash * 0.92, {
    padX: 30,
    padY: 18,
    corner: 20,
    st: 2.8,
    glow: 12,
    main: true,
  });

  // Bilingual Anchors along bottom safe band
  bilingualAnchor(g, 'Unseen Word (#6,017)', '未见词典项', 335, 804, aIntro * tIdx, {
    size: 21,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Product Collapse', '连乘归零', 960, 804, tCollapse, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, '0 / (0 + 0) Failure', '除以零崩溃', 1585, 804, tCrash, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 04: l06_04_stanford_football_laplace
// Left: Stanford Football 4 away losses (Wake Forest, Oregon State, Arizona, Caltech)
//       + Green phantom (+1 win, +1 loss) beads arcing into slots
// Right: MLE 0/4 = 0 -> phaseSwap -> Laplace (0+1)/(4+2) = 1/6 ≈ 0.167 on [0,1] gauge
// Top-Right: Sunrise 10,000 uniform prior [0, 1] vignette
// ===========================================================================
const s04Football: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const aIntro = onAt(b, 14, 40);
  const tWake = on(b, 'wake', 40);
  const tMle = on(b, 'mleZero', 44);
  const tLap = on(b, 'laplace', 52);
  const tSixth = on(b, 'oneSixth', 46);
  const tSunrise = on(b, 'sunrise', 50);

  // --- LEFT COLUMN (x: 130..760): 4 Away Losses + Pseudocount Beads ---
  safeText(g, 'Stanford Football · Away Record', 148, 126, 24, 'anchor', {
    color: P.white,
    a: aIntro * mix(0.45, 1, tWake),
    align: 'left',
  });

  for (let i = 0; i < STANFORD_GAMES.length; i++) {
    const gm = STANFORD_GAMES[i];
    const gy = 192 + i * 74;
    const ga = aIntro * on(b, 'wake', 32, i * 28);

    g.gradRect([148, gy - 26, 520, 52], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.6,
      a: ga * 0.24,
      main: true,
    });
    g.line([148, gy - 26, 148, gy + 26], P.coral, 4.0, ga * 0.95, false, true, false, 8);
    safeText(g, gm.opponent, 174, gy, 24, 'sample', {
      color: P.white,
      a: ga,
      align: 'left',
    });
    g.text('LOSS (0)', 642, gy, 21, 'number', {
      color: P.coral,
      a: ga * 0.95,
      align: 'right',
      font: 'mono',
      weight: 700,
    });
  }

  // Win & Loss Tally Tracks below the 4 games
  const tallyYWin = 528;
  const tallyYLoss = 626;
  const slotX0 = 290;

  safeText(g, 'Wins', 250, tallyYWin, 23, 'gloss', {color: P.green, a: aIntro, align: 'right'});
  safeText(g, 'Losses', 250, tallyYLoss, 23, 'gloss', {color: P.coral, a: aIntro, align: 'right'});

  g.line([slotX0 - 16, tallyYWin, 700, tallyYWin], P.axis, 1.8, aIntro * 0.6, false, true);
  g.line([slotX0 - 16, tallyYLoss, 700, tallyYLoss], P.axis, 1.8, aIntro * 0.6, false, true);

  // 4 Real Loss Beads
  for (let i = 0; i < 4; i++) {
    const ba = on(b, 'wake', 28, i * 28);
    drawGlowDot(g, slotX0 + 26 + i * 74, tallyYLoss, 15, P.coral, {a: ba, glow: 8, main: true});
  }

  // Phantom Green +1 Win Bead & +1 Loss Bead arcing smoothly into position!
  if (tLap > 0.01) {
    const wArcT = ease(clamp(tLap * 1.15));
    const winX = mix(560, slotX0 + 26, wArcT);
    const winY = mix(465, tallyYWin, wArcT) - 42 * Math.sin(wArcT * Math.PI);
    drawRing(g, winX, winY, 21, P.green, {st: 2.6, a: tLap * 0.9, glow: 10});
    drawGlowDot(g, winX, winY, 13, P.green, {a: tLap, glow: 12, main: true});
    g.text('+1', winX, tallyYWin - 36, 22, 'number', {
      color: P.green,
      a: ease((tLap - 0.6) / 0.4),
      font: 'mono',
      weight: 700,
    });

    const lArcT = ease(clamp((tLap - 0.12) / 0.88));
    const lossX = mix(650, slotX0 + 26 + 4 * 74, lArcT);
    const lossY = mix(555, tallyYLoss, lArcT) - 36 * Math.sin(lArcT * Math.PI);
    drawRing(g, lossX, lossY, 21, P.green, {st: 2.6, a: lArcT * 0.9, glow: 10});
    drawGlowDot(g, lossX, lossY, 13, P.green, {a: lArcT, glow: 12, main: true});
    g.text('+1', lossX, tallyYLoss - 36, 22, 'number', {
      color: P.green,
      a: ease((lArcT - 0.6) / 0.4),
      font: 'mono',
      weight: 700,
    });
  }

  // --- TOP-RIGHT: Laplace's Sunrise Uniform Prior U[0, 1] Vignette ---
  if (tSunrise > 0.01) {
    const sAx = createAxes2D({
      x0: 1200,
      y0: 256,
      x1: 1730,
      y1: 146,
      xRange: [0, 1.08],
      yRange: [0, 1.3],
    });
    drawAxes2D(g, sAx, {
      a: tSunrise * 0.9,
      xTicks: [0, 0.5, 1],
      yTicks: [1],
      gridAlpha: 0.1,
      main: true,
    });
    // Flat uniform prior green band
    g.gradRect([sAx.px(0), sAx.py(1), sAx.px(1) - sAx.px(0), sAx.py(0) - sAx.py(1)], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 2.0,
      a: tSunrise * 0.34,
      glow: 8,
      main: true,
    });
    g.line([sAx.px(0), sAx.py(1), sAx.px(1), sAx.py(1)], P.green, 3.0, tSunrise * 0.95, false, false, false, 10);

    // Subtle golden sunrise arc accent on left of prior box
    const sunPts: Point[] = [];
    for (let k = 0; k <= 24; k++) {
      const th = mix(Math.PI, 0, k / 24);
      sunPts.push([1080 + Math.cos(th) * 44, 248 - Math.sin(th) * 44]);
    }
    g.path(sunPts, P.gold, 3.2, tSunrise * 0.9, false, false, 10);
    g.line([1018, 248, 1142, 248], P.gold, 2.0, tSunrise * 0.72, false, false);
    safeText(g, '10,000 Sunrises', 1080, 274, 20, 'gloss', {color: P.gold, a: tSunrise * 0.92});
    safeText(g, 'Uniform Prior [0, 1]', 1465, 116, 21, 'gloss', {color: P.green, a: tSunrise * 0.94});
  }

  // --- RIGHT CENTER: Phase-Mutually-Exclusive MLE -> Laplace Formula ---
  const [mleOut, lapIn] = phaseSwap(tLap);
  const mleA = tMle * mleOut;
  if (mleA > 0.01) {
    g.tex(
      `\\hat{p}_{\\text{MLE}} = \\frac{0}{0 + 4} = \\textcolor{${P.coral}}{0}`,
      1315,
      432,
      48,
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
    g.tex(lapLatex, 1315, 432, 46, 'formula', {
      color: P.white,
      a: lapIn,
      write: on(b, 'laplace', 50, 24),
      glow: 6,
    });
  }

  // --- RIGHT BOTTOM: Continuous [0, 1] Probability Gauge ---
  const gx0 = 910;
  const gx1 = 1730;
  const gy = 632;
  g.line([gx0, gy, gx1, gy], P.gloss, 2.8, aIntro * 0.85, true, true);
  const ticks: readonly [number, string][] = [
    [0, '0'],
    [1 / 6, '1/6'],
    [0.5, '0.5'],
    [1, '1'],
  ];
  for (const [val, lbl] of ticks) {
    const tx = mix(gx0, gx1, val);
    g.line([tx, gy - 9, tx, gy + 9], val === 1 / 6 ? P.green : P.gloss, 2.2, aIntro * 0.88);
    g.text(lbl, tx, gy + 34, 21, 'number', {
      color: val === 1 / 6 ? P.green : P.gloss,
      a: aIntro * (val === 1 / 6 ? mix(0.35, 1, tSixth) : 0.88),
      font: 'mono',
    });
  }

  // Sliding probability pointer (smooth float interpolation from 0 to 1/6, smooth color crossfade!)
  const ptrVal = mix(0, 1 / 6, tSixth);
  const ptrX = mix(gx0, gx1, ptrVal);
  const [pCoral, pGreen] = crossfade(tSixth);
  const ptrA = aIntro * mix(0.4, 1, tMle);

  // Shaded green lift bar from 0 to current pointer
  if (ptrX > gx0 + 2) {
    g.gradRect([gx0, gy - 7, ptrX - gx0, 14], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.2,
      a: ptrA * pGreen * 0.88,
      glow: 10,
      main: true,
    });
  }
  drawGlowDot(g, ptrX, gy, 11, P.coral, {a: ptrA * pCoral, glow: 12, main: true});
  drawGlowDot(g, ptrX, gy, 11, P.green, {a: ptrA * pGreen, glow: 14, main: true});
  // Pointer needle above track
  g.line([ptrX, gy - 44, ptrX, gy - 14], P.coral, 2.6, ptrA * pCoral, true, false);
  g.line([ptrX, gy - 44, ptrX, gy - 14], P.green, 2.6, ptrA * pGreen, true, false, false, 8);

  // Bilingual Anchors
  bilingualAnchor(g, '0 Wins, 4 Losses', '四连败统计', 390, 800, aIntro * tWake, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, '+1 / +2 Pseudocount', '假想伪计数', 1020, 800, tLap, {
    size: 21,
    enColor: P.green,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, '1/6 ≈ 0.167', '平滑胜率', 1580, 800, tSixth, {
    size: 21,
    enColor: P.green,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 05: l06_05_laplace_general_and_nb  (ARCHIVAL WARM PAPER PLATE #1)
// Warm #F2F1EC archival plate (84% width, y: 78..838 -> h=760 / 890 = 85.4% <= 86%)
// Upper half: General k-way Laplace smoothing & conservation sum = 1
// Lower half: Binary Naive Bayes (+1 / +2) for y=1 and y=0 + attribution
// ===========================================================================
const s05PaperPlate: Draw = (g, b) => {
  const aCard = onAt(b, 10, 42);
  const tKWay = on(b, 'kWay', 48);
  const tAdd = on(b, 'addOneK', 44);
  const tSum = on(b, 'sumOne', 48);
  const tNb = on(b, 'nbTwo', 52);
  const tElim = on(b, 'elimZero', 44);
  const tPrior = on(b, 'priorNote', 40);

  // Archival warm paper sheet (#F2F1EC, 1px #C8C6BE border)
  // w = 1612 (84.0% of 1920), h = 760 (85.4% of 890) -> passes [48..92%] x [38..86%]
  const px = 154;
  const py = 78;
  const pw = 1612;
  const ph = 760;
  g.paper([px, py, pw, ph], aCard);

  // Subtle horizontal ink divider separating General k-Way (top) and Binary NB (bottom)
  g.line([px + 72, 466, px + pw - 72, 466], P.axis, 1.2, aCard * 0.35);

  // --- UPPER HALF: General k-Way Laplace Smoothing ---
  safeText(g, 'General k-Way Laplace Smoothing  ·  一般 k 取值拉普拉斯平滑', px + 72, 128, 22, 'anchor', {
    color: P.axis,
    a: aCard * 0.92,
    align: 'left',
  });

  const kWayLatex = `\\phi_j = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{z^{(i)} = j\\}}{\\textcolor{${P.blue}}{k} + m}`;
  g.tex(kWayLatex, 960, 248, 52, 'formula', {
    color: P.bg,
    a: aCard * tKWay,
    write: tKWay,
  });

  // Subtle green/blue brackets highlighting +1 / +k on addOneK cue
  if (tAdd > 0.01) {
    drawTexBrackets(g, kWayLatex, 960, 248, 52, P.blue, aCard * tAdd * 0.55, {
      padX: 30,
      padY: 16,
      corner: 16,
      st: 2.0,
    });
  }

  // Conservation Check: sums to 1 & strictly positive
  const sumLatex = `\\sum_{j=1}^{k} \\phi_j = \\frac{k + m}{k + m} = \\textcolor{${P.green}}{1}, \\qquad \\phi_j > \\textcolor{${P.green}}{0}`;
  g.tex(sumLatex, 960, 396, 36, 'formula', {
    color: P.bg,
    a: aCard * tSum,
    write: tSum,
  });

  // --- LOWER HALF: Binary Naive Bayes (k = 2) ---
  safeText(g, 'Binary Naive Bayes (k = 2)  ·  二值朴素贝叶斯平滑', px + 72, 512, 22, 'anchor', {
    color: P.axis,
    a: aCard * tNb * 0.92,
    align: 'left',
  });

  const nbSpam = {latex: `\\phi_{j \\mid y=1} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=1\\}}{\\textcolor{${P.coral}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=1\\}}`};
  const nbHam = {latex: `\\phi_{j \\mid y=0} = \\frac{\\textcolor{${P.green}}{1} + \\sum_{i=1}^{m} \\mathbf{1}\\{x_j^{(i)}=1 \\wedge y^{(i)}=0\\}}{\\textcolor{${P.blue}}{2} + \\sum_{i=1}^{m} \\mathbf{1}\\{y^{(i)}=0\\}}`};

  g.tex(nbSpam.latex, 575, 632, 34, 'formula', {
    color: P.bg,
    a: aCard * tNb,
    write: tNb,
  });
  g.tex(nbHam.latex, 1345, 632, 34, 'formula', {
    color: P.bg,
    a: aCard * on(b, 'nbTwo', 52, 24),
    write: on(b, 'nbTwo', 52, 24),
  });

  // Green checkmark badge confirming strictly positive > 0 (zero collapse eliminated)
  if (tElim > 0.01) {
    const cx = 770;
    const cy = 742;
    g.path([[cx - 12, cy], [cx - 3, cy + 9], [cx + 14, cy - 10]], P.green, 3.6, aCard * tElim);
    g.tex(`\\phi_{j \\mid y} > \\textcolor{${P.green}}{0}`, 885, cy, 30, 'formula', {
      color: P.bg,
      a: aCard * tElim,
    });
    safeText(g, 'Eliminates 0 / (0 + 0)  ·  彻底消除零除崩溃', 990, cy, 21, 'gloss', {
      color: P.axis,
      a: aCard * tElim * 0.92,
      align: 'left',
    });
  }

  // Class prior optional note bottom-left
  if (tPrior > 0.01) {
    g.tex(`\\phi_y = p(y=1)`, px + 72, 798, 22, 'formula', {
      color: P.axis,
      a: aCard * tPrior * 0.85,
      align: 'left',
    });
    safeText(g, '— both classes abundant, smoothing optional', px + 240, 798, 19, 'source', {
      color: P.axis,
      a: aCard * tPrior * 0.82,
      align: 'left',
    });
  }

  // Scholarly attribution bottom-right
  safeText(g, 'Ma & Ng, CS229 Notes §4.2.1', px + pw - 72, 798, 20, 'source', {
    color: P.axis,
    a: aCard * 0.9,
    align: 'right',
  });
};

// ===========================================================================
// SCENE 06: l06_06_discretizing_continuous_features
// Left: Continuous living area (0..1,600 sq ft) sliced by 3 golden cuts into 4 buckets;
//       890 sq ft golden probe drops into Bucket #3
// Right: 4-bucket -> 10-bucket engineering rule (non-Gaussian fit vs dashed GDA curve)
// ===========================================================================
const s06Discretize: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const aIntro = onAt(b, 14, 42);
  const tHouse = on(b, 'housing', 42);
  const tBuckets = on(b, 'buckets', 52);
  const t890 = on(b, 'sample890', 48);
  const tMulti = on(b, 'multinomial', 46);
  const tTen = on(b, 'tenBuckets', 54);

  // --- LEFT MAIN PLOT: Continuous Living Area -> 4 Buckets ---
  const ax = createAxes2D({
    x0: 165,
    y0: 660,
    x1: 1095,
    y1: 205,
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

  safeText(g, 'Living Area (sq ft)  ·  30-Day Sale Classification', 625, 134, 24, 'anchor', {
    color: P.white,
    a: aIntro * mix(0.5, 1, tHouse),
  });

  // 4 Discretized Gradient Bucket Columns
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
          a: bt * cGold * 0.52,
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
    // Bucket number label cleanly inside upper-center of column (zero curve collision!)
    const midX = (bx0 + bx1) * 0.5;
    g.text(`#${bk.id}`, midX, ax.y0 - bh + 28, 22, 'number', {
      color: isHit ? P.gold : P.lightCyan,
      a: bt * 0.96,
      font: 'mono',
      weight: isHit ? 700 : 400,
    });
    // Interval range caption inside bottom of bar
    g.text(bk.label, midX, ax.y0 - 24, 20, 'number', {
      color: P.white,
      a: bt * 0.88,
      font: 'mono',
    });
  }

  // Smooth continuous housing density curve above the bars
  drawCurve2D(g, ax, housingDensity, {
    color: P.cyan,
    st: 3.4,
    a: aIntro * 0.95,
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
    g.line([sx, ax.y1, sx, yEnd], P.gold, 2.4, ct * 0.92, false, true, true, 8);
  }

  // 890 sq ft Golden Probe dropping cleanly into Bucket #3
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
    safeText(g, '890 sq ft → Bucket #3', px890 + 18, py890 - 44, 23, 'number', {
      color: P.gold,
      a: t890,
      align: 'left',
      weight: 700,
    });
  }

  // --- RIGHT PANEL: Multinomial Upgrade & 10-Bucket Engineering Rule ---
  g.tex(`p(\\textcolor{${P.cyan}}{x_j} \\mid y) \\sim \\text{Multinomial}`, 1495, 195, 34, 'formula', {
    color: P.white,
    a: tMulti,
    write: tMulti,
    glow: 5,
  });

  const rAx = createAxes2D({
    x0: 1225,
    y0: 660,
    x1: 1785,
    y1: 315,
    xRange: [0, 10.5],
    yRange: [0, 1.0],
  });
  drawAxes2D(g, rAx, {
    a: tMulti * 0.85,
    xTicks: [0, 5, 10],
    yTicks: [],
    gridAlpha: 0.08,
    main: true,
  });

  // Smooth morph from 4 coarse bars -> 10 fine bars via crossfade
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
        a: tMulti * c4 * 0.72,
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
        a: tTen * c10 * 0.84,
        glow: 6,
        main: true,
      });
    }
  }

  // Faint dashed Gaussian curve showing why 10-bucket NB beats GDA on skewed data
  drawCurve2D(
    g,
    rAx,
    (u) => 0.72 * Math.exp(-((u - 4.7) ** 2) / (2 * 2.1 ** 2)),
    {
      color: P.coral,
      st: 2.4,
      a: tTen * 0.78,
      t: tTen,
      xMin: 0,
      xMax: 10,
      dashed: true,
      glow: 0,
      main: false,
    },
  );
  safeText(g, '10 Buckets vs. Gaussian (GDA)', 1500, 294, 21, 'gloss', {
    color: P.purple,
    a: tTen * 0.94,
  });

  // Bilingual Anchors
  bilingualAnchor(g, 'Discretization', '连续特征分箱', 340, 800, aIntro, {
    size: 21,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, '4 Buckets (890 → #3)', '四桶切分', 960, 800, t890, {
    size: 21,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, '10-Bucket Rule', '工程经验', 1555, 800, tTen, {
    size: 21,
    enColor: P.purple,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 07: l06_07_bernoulli_loses_word_counts
// Top: "Drugs, buy drugs now" 4 tokens
// Mid: 10,000-dim binary vector rail (#1 a, #2 aardvark, #800 buy, #1,600 drugs, #6,200 now)
// Climax: 2nd "drugs" shoots down toward #1,600, hits coral Binary Cap = 1, ricochets away!
// Bottom: 5-word vs 1,000-word emails both crushed into identical fixed-length vector
// ===========================================================================
const s07LoseCounts: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const aIntro = onAt(b, 14, 40);
  const tEmail = on(b, 'email', 42);
  const tDict = on(b, 'dictMap', 44);
  const tFill = on(b, 'fillVec', 50);
  const tBounce = on(b, 'bounce', 56);
  const tLen = on(b, 'lengthFlat', 48);

  // --- TOP ROW: 4-Word Spam Email "Drugs, buy drugs now" ---
  const tokXs = [450, 790, 1130, 1470];
  const tokY = 148;
  for (let i = 0; i < SPAM_TOKENS.length; i++) {
    const tk = SPAM_TOKENS[i];
    const tx = tokXs[i];
    const ta = aIntro * on(b, 'email', 30, i * 16);
    const isDup = tk.isDuplicate === true;
    const col = tk.dictIdx === 1600 ? P.coral : P.cyan;

    g.gradRect([tx - 88, tokY - 32, 176, 64], col, isDup ? P.orange : P.blue, {
      dir: 'x',
      line: col,
      st: isDup ? 2.4 : 1.8,
      a: ta * 0.85,
      glow: tk.dictIdx === 1600 ? 10 : 6,
      main: true,
    });
    g.text(tk.text, tx, tokY - 4, 28, 'sample', {
      color: P.white,
      a: ta,
      weight: 700,
      font: 'mono',
    });
    g.text(`#${tk.dictLabel}`, tx, tokY + 48, 20, 'number', {
      color: col,
      a: ta * tDict * 0.92,
      font: 'mono',
    });
  }

  // --- MIDDLE: 10,000-Dim Sparse Binary Vector Rail ---
  const railX0 = 150;
  const railX1 = 1770;
  const railY = 474;
  const slotW = 146;
  const slotH = 74;

  g.line([railX0 - 20, railY, railX1 + 20, railY], P.axis, 2.0, aIntro * 0.45, false, true);
  drawBracket(g, railX0 - 26, railY - 54, railY + 54, 'left', {color: P.white, st: 2.6, a: aIntro * tDict, hook: 14, main: true});
  drawBracket(g, railX1 + 26, railY - 54, railY + 54, 'right', {color: P.white, st: 2.6, a: aIntro * tDict, hook: 14, main: true});

  const slotCenterX = (idx: number) => {
    const sl = DICT_RAIL_SLOTS.find((s) => s.idx === idx)!;
    return mix(railX0 + 60, railX1 - 60, sl.xFrac);
  };

  for (const sl of DICT_RAIL_SLOTS) {
    const sx = mix(railX0 + 60, railX1 - 60, sl.xFrac);
    const lit = sl.active ? tFill : 0;
    const fillCol = sl.isDrugs ? P.coral : P.cyan;

    if (sl.active) {
      g.gradRect([sx - slotW * 0.5, railY - slotH * 0.5, slotW, slotH], fillCol, sl.isDrugs ? P.orange : P.blue, {
        dir: 'y',
        line: fillCol,
        st: sl.isDrugs ? 2.6 : 1.8,
        a: aIntro * tDict * (0.18 + 0.72 * lit),
        glow: lit * (sl.isDrugs ? 12 : 8),
        main: true,
      });
    } else {
      g.rect([sx - slotW * 0.5, railY - slotH * 0.5, slotW, slotH], P.axis, 1.4, aIntro * tDict * 0.58, true);
    }

    g.text(sl.active && lit > 0.4 ? '1' : '0', sx, railY - 4, 30, 'number', {
      color: sl.active && lit > 0.4 ? P.white : P.axis,
      a: aIntro * tDict * (sl.active ? mix(0.45, 1.0, lit) : 0.72),
      font: 'mono',
      weight: 700,
    });
    g.text(`#${sl.idxText} ${sl.word}`, sx, railY + 58, 20, 'gloss', {
      color: sl.active ? fillCol : P.gloss,
      a: aIntro * tDict * (sl.active ? 0.96 : 0.65),
      font: 'mono',
    });
  }

  // --- LUMINOUS ARCS FROM TOKENS TO SLOTS ---
  const drugsSlotX = slotCenterX(1600);
  const buySlotX = slotCenterX(800);
  const nowSlotX = slotCenterX(6200);

  // Token 1 (Drugs -> #1,600 left corner, clean of CAP=1 barrier)
  g.bezier([tokXs[0], tokY + 62], [tokXs[0], 315], [drugsSlotX - 88, 345], [drugsSlotX - 58, railY - 46], P.coral, {
    st: 2.8,
    a: tFill * 0.9,
    t: tFill,
    arrow: true,
    glow: 8,
    main: true,
  });
  // Token 2 (buy -> #800)
  g.bezier([tokXs[1], tokY + 62], [tokXs[1], 305], [buySlotX, 325], [buySlotX, railY - 46], P.cyan, {
    st: 2.6,
    a: tFill * 0.85,
    t: tFill,
    arrow: true,
    glow: 6,
    main: false,
  });
  // Token 4 (now -> #6,200)
  g.bezier([tokXs[3], tokY + 62], [tokXs[3], 310], [nowSlotX, 325], [nowSlotX, railY - 46], P.cyan, {
    st: 2.6,
    a: tFill * 0.85,
    t: tFill,
    arrow: true,
    glow: 6,
    main: false,
  });

  // --- CLIMAX: Binary Cap = 1 Barrier + Ricocheting 2nd "drugs" Arc! ---
  if (tBounce > 0.01) {
    const capY = railY - 58;
    // Glowing coral cap barrier over the right/center of #1,600
    g.line([drugsSlotX - 30, capY, drugsSlotX + 76, capY], P.coral, 4.4, tBounce * 0.96, false, true, false, 14);
    safeText(g, 'CAP = 1', drugsSlotX + 86, capY - 2, 21, 'number', {
      color: P.coral,
      a: tBounce,
      align: 'left',
      font: 'mono',
      weight: 700,
    });

    // Incoming segment of 2nd "drugs" hitting the cap
    const hitT = clamp(tBounce * 1.5);
    g.bezier([tokXs[2], tokY + 62], [tokXs[2], 295], [drugsSlotX + 18, 325], [drugsSlotX + 18, capY - 6], P.orange, {
      st: 3.0,
      a: tBounce * 0.92,
      t: hitT,
      arrow: false,
      glow: 10,
      main: true,
    });

    // Ricochet/deflected trajectory bouncing cleanly between 2nd drugs and now (ZERO crossing!)
    const ricT = clamp((tBounce - 0.32) / 0.68);
    if (ricT > 0.01) {
      g.bezier(
        [drugsSlotX + 18, capY - 6],
        [drugsSlotX + 75, capY - 78],
        [drugsSlotX + 145, capY - 108],
        [drugsSlotX + 204, capY - 62],
        P.coral,
        {
          st: 2.8,
          a: ricT * 0.88,
          t: ricT,
          arrow: true,
          dashed: true,
          glow: 10,
          main: false,
        },
      );
      safeText(g, 'Count 2 → 1', drugsSlotX + 132, capY - 118, 22, 'gloss', {
        color: P.coral,
        a: ease((ricT - 0.35) / 0.65),
        weight: 700,
      });
    }
  }

  // --- BOTTOM STRIP: 5-word & 1,000-word Emails Crushed into Identical Fixed-Length Vector ---
  if (tLen > 0.01) {
    const by = 668;
    // Short 5-word email bar
    g.gradRect([240, by - 28, 120, 24], P.cyan, P.blue, {dir: 'x', line: P.lightCyan, st: 1.4, a: tLen * 0.85, main: true});
    safeText(g, '5 words', 376, by - 16, 20, 'number', {color: P.cyan, a: tLen, align: 'left', font: 'mono'});

    // Long 1,000-word email bar
    g.gradRect([240, by + 12, 420, 24], P.purple, P.cyan, {dir: 'x', line: P.purple, st: 1.4, a: tLen * 0.85, main: true});
    safeText(g, '1,000 words', 676, by + 24, 20, 'number', {color: P.purple, a: tLen, align: 'left', font: 'mono'});

    // Funnel arrows into identical fixed 10,000-dim bar
    g.bezier([520, by - 16], [760, by - 16], [850, by + 4], [990, by + 4], P.gloss, {
      st: 2.0,
      a: tLen * 0.78,
      t: tLen,
      arrow: true,
    });
    g.bezier([830, by + 24], [900, by + 24], [935, by + 8], [990, by + 8], P.gloss, {
      st: 2.0,
      a: tLen * 0.78,
      t: tLen,
      arrow: true,
    });

    g.gradRect([1020, by - 14, 620, 34], P.axis, P.blue, {
      dir: 'x',
      line: P.gloss,
      st: 1.6,
      a: tLen * 0.72,
      main: true,
    });
    safeText(g, 'Same Fixed 10,000-Dim {0, 1} Vector', 1330, by + 3, 21, 'sample', {
      color: P.white,
      a: tLen,
      font: 'mono',
    });
  }

  // Bilingual Anchors
  bilingualAnchor(g, '"drugs" Appears Twice', '重复强词', 340, 804, aIntro * tEmail, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Binary Cap at 1', '二值封顶', 960, 804, tBounce, {
    size: 21,
    enColor: P.coral,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Count Information Lost', '词频流失', 1580, 804, tLen, {
    size: 21,
    enColor: P.gloss,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 08: l06_08_multinomial_event_representation
// Old 10,000-dim rail softly fades away -> "Drugs, buy drugs now" maps to
// 4 glowing integer index tiles [1600, 800, 1600, 6200] (both 1600 preserved!)
// Right: x^(i) in {1..|V|}^{n_i}, x_j in {1..|V|}
// Bottom: Variable-length rows (5 words vs 1,000 words) + McCallum naming
// ===========================================================================
const s08MultinomialRep: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const aIntro = onAt(b, 14, 40);
  const tOldOut = off(b, 'seq', 44);
  const tSeq = on(b, 'seq', 50);
  const tVar = on(b, 'varLen', 50);
  const tDom = on(b, 'domain', 50);
  const tMc = on(b, 'mccallum', 46);

  // Brief ghost of old 10,000-dim binary vector dissolving gracefully
  if (tOldOut > 0.01) {
    g.rect([190, 325, 860, 56], P.axis, 1.5, aIntro * tOldOut * 0.48, true, true);
    safeText(g, '[ 0, 0, ..., 1, ..., 1, ..., 1, ..., 0 ]   (10,000 dims)', 620, 353, 22, 'sample', {
      color: P.axis,
      a: aIntro * tOldOut * 0.72,
      font: 'mono',
    });
  }

  // --- TOP-LEFT: 4 Tokens -> Glowing Integer Index Sequence [1600, 800, 1600, 6200] ---
  const tokXs = [270, 480, 690, 900];
  const tokY = 148;
  const tileY = 336;
  const tileW = 152;
  const tileH = 82;

  for (let i = 0; i < SPAM_TOKENS.length; i++) {
    const tk = SPAM_TOKENS[i];
    const tx = tokXs[i];
    const isDrugs = tk.dictIdx === 1600;
    const ti = on(b, 'seq', 38, i * 16);

    // Top word token + subtle underline accent
    safeText(g, tk.text, tx, tokY, 28, 'sample', {
      color: isDrugs ? P.gold : P.white,
      a: aIntro * 0.96,
      font: 'mono',
      weight: isDrugs ? 700 : 400,
    });
    g.line([tx - 54, tokY + 18, tx + 54, tokY + 18], isDrugs ? P.gold : P.purple, 2.0, aIntro * 0.65, false, true);

    // Luminous downward arrow to index tile
    g.bezier([tx, tokY + 26], [tx, 224], [tx, 248], [tx, tileY - tileH * 0.5 - 18], isDrugs ? P.gold : P.purple, {
      st: 2.6,
      a: ti * 0.9,
      t: ti,
      arrow: true,
      glow: isDrugs ? 10 : 6,
      main: true,
    });

    // Glowing index tile (gold for both 1600s, purple for 800 & 6200)
    g.gradRect([tx - tileW * 0.5, tileY - tileH * 0.5, tileW, tileH], isDrugs ? P.gold : P.purple, isDrugs ? P.orange : P.blue, {
      dir: 'y',
      line: isDrugs ? P.gold : P.purple,
      st: isDrugs ? 2.6 : 1.8,
      a: ti * 0.9,
      glow: isDrugs ? 14 : 8,
      main: true,
    });
    g.text(String(tk.dictIdx), tx, tileY, 32, 'number', {
      color: isDrugs ? P.bg : P.white,
      a: ti,
      font: 'mono',
      weight: 700,
    });

    // Component label x_1 .. x_4 underneath
    g.tex(`x_${i + 1}`, tx, tileY + 70, 26, 'formula', {
      color: isDrugs ? P.gold : P.gloss,
      a: ti * 0.92,
    });
  }

  // Crisp vector brackets around the 4 tiles
  drawBracket(g, 174, tileY - 56, tileY + 56, 'left', {color: P.white, st: 2.8, a: tSeq, hook: 16, main: true});
  drawBracket(g, 996, tileY - 56, tileY + 56, 'right', {color: P.white, st: 2.8, a: tSeq, hook: 16, main: true});

  // Length badge n_i = 4
  g.tex(`\\textcolor{${P.gold}}{n_i = 4}`, 585, 456, 30, 'formula', {
    color: P.gold,
    a: tSeq,
    glow: 6,
  });

  // --- RIGHT STAGE: Formal Domain Definition ---
  g.tex(`x^{(i)} \\in \\{1, \\dots, \\textcolor{${P.purple}}{|V|}\\}^{\\textcolor{${P.gold}}{n_i}}`, 1445, 245, 46, 'formula', {
    color: P.white,
    a: tDom,
    write: tDom,
    glow: 6,
  });
  g.tex(`x_j \\in \\{1, \\dots, \\textcolor{${P.purple}}{|V|}\\}`, 1445, 375, 42, 'formula', {
    color: P.white,
    a: on(b, 'domain', 48, 22),
    write: on(b, 'domain', 48, 22),
  });
  safeText(g, 'Dictionary index of word j  (|V| = 10,000)', 1445, 444, 21, 'gloss', {
    color: P.gloss,
    a: on(b, 'domain', 44, 30) * 0.9,
  });

  // --- BOTTOM STAGE: Variable-Length Elasticity (5 words vs 1,000 words) ---
  if (tVar > 0.01) {
    const r1Y = 556;
    const r2Y = 638;

    // 5-word short message (5 compact tiles)
    g.tex(`n_1 = 5`, 220, r1Y, 26, 'formula', {color: P.cyan, a: tVar});
    for (let k = 0; k < 5; k++) {
      g.gradRect([310 + k * 52, r1Y - 16, 42, 32], P.cyan, P.blue, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.4,
        a: tVar * 0.85,
        main: true,
      });
    }
    safeText(g, 'Short SMS (5 tokens)', 592, r1Y, 21, 'gloss', {color: P.cyan, a: tVar * 0.9, align: 'left'});

    // 1,000-word long message (stretching dynamically across the stage!)
    g.tex(`n_2 = 1{,}000`, 220, r2Y, 26, 'formula', {color: P.purple, a: tVar});
    const stretchW = mix(120, 1220, tVar);
    g.gradRect([310, r2Y - 16, stretchW, 32], P.purple, P.gold, {
      dir: 'x',
      line: P.purple,
      st: 1.6,
      a: tVar * 0.85,
      glow: 8,
      main: true,
    });
    safeText(g, 'Long Email (1,000 tokens)', 310 + stretchW + 18, r2Y, 21, 'gloss', {
      color: P.gold,
      a: ease((tVar - 0.55) / 0.45),
      align: 'left',
    });
  }

  // McCallum terminology comparison line
  if (tMc > 0.01) {
    safeText(g, 'McCallum Terminology:', 320, 726, 21, 'gloss', {color: P.gloss, a: tMc * 0.88, align: 'right'});
    safeText(g, 'Multivariate Bernoulli Event Model', 348, 726, 22, 'anchor', {color: P.cyan, a: tMc * 0.92, align: 'left'});
    safeText(g, 'vs.', 860, 726, 22, 'gloss', {color: P.axis, a: tMc * 0.88});
    safeText(g, 'Multinomial Event Model', 915, 726, 22, 'anchor', {color: P.purple, a: tMc, align: 'left', weight: 700});
  }

  // Bilingual Anchors
  bilingualAnchor(g, 'Variable-Length Sequence', '变长索引序列', 340, 804, tVar, {
    size: 21,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Preserves Word Counts', '保留词频', 960, 804, tSeq, {
    size: 21,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Multinomial Event Model', '多项事件模型', 1580, 804, tMc, {
    size: 21,
    enColor: P.purple,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 09: l06_09_cosmetically_same_different_meaning
// Dual generative pipelines (no dashboard cards):
//   Top: Multivariate Bernoulli — 10,000 spinning 2-sided coins (0/1)
//   Bottom: Multinomial Event Model — n_i rolls of a glowing 3D |V|-sided die
// Right: Side-by-side twin joint probability formulas with highlighted difference
// ===========================================================================
const s09CoinsVsDie: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const aIntro = onAt(b, 14, 40);
  const tCoins = on(b, 'coins', 48);
  const tDice = on(b, 'dice', 52);
  const tSame = on(b, 'sameForm', 48);
  const tDiff = on(b, 'diffLimit', 48);

  // Quiet hairline horizon dividing upper Bernoulli track and lower Multinomial track
  g.line([110, 444, 1810, 444], P.axis, 1.2, aIntro * 0.42);

  // =========================================================================
  // UPPER TRACK (y = 248): Multivariate Bernoulli — 10,000 Spinning Coins
  // =========================================================================
  const topY = 258;
  safeText(g, 'Multivariate Bernoulli  ·  10,000 Coins', 135, 118, 24, 'anchor', {
    color: P.cyan,
    a: aIntro * mix(0.4, 1, tCoins),
    align: 'left',
  });

  // Class prior node p(y)
  drawRing(g, 195, topY, 34, P.gold, {st: 2.4, a: aIntro * tCoins, glow: 8, main: true});
  g.tex(`p(y)`, 195, topY, 26, 'formula', {color: P.gold, a: aIntro * tCoins});
  g.line([236, topY, 310, topY], P.cyan, 2.2, aIntro * tCoins * 0.85, true, false);

  // 4 representative spinning 2-sided coins across j = 1, 2, 3, ..., 10,000
  const coinXs = [375, 515, 655];
  const coinLabels = ['1', '2', '3'];
  const coinBits = ['1', '0', '1'];
  for (let i = 0; i < coinXs.length; i++) {
    const cx = coinXs[i];
    const phase = b.frame * 0.055 + i * 1.1;
    const rx = Math.max(8, 30 * Math.abs(Math.cos(phase)));
    const ry = 30;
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
      a: aIntro * tCoins * 0.9,
      fillAlpha: 0.28,
      glow: 8,
      main: true,
    });
    g.text(coinBits[i], cx, topY, 24, 'number', {
      color: P.white,
      a: aIntro * tCoins * (0.35 + 0.65 * Math.abs(Math.cos(phase))),
      font: 'mono',
      weight: 700,
    });
    g.text(`#${coinLabels[i]}`, cx, topY + 52, 20, 'number', {
      color: P.gloss,
      a: aIntro * tCoins * 0.85,
      font: 'mono',
    });
  }
  // Ellipsis between #3 and #10,000
  for (const dx of [-22, 0, 22]) {
    g.dot(785 + dx, topY, 3.2, P.gloss, aIntro * tCoins * 0.65);
  }
  // Last coin #10,000 at x = 915
  {
    const cx = 915;
    const phase = b.frame * 0.055 + 4.2;
    const rx = Math.max(8, 30 * Math.abs(Math.cos(phase)));
    const pts: Point[] = [];
    for (let k = 0; k <= 24; k++) {
      const th = (k / 24) * Math.PI * 2;
      pts.push([cx + Math.cos(th) * rx, topY + Math.sin(th) * 30]);
    }
    g.poly(pts, {
      fill: P.cyan,
      fill2: P.blue,
      line: P.lightCyan,
      st: 2.0,
      a: aIntro * tCoins * 0.9,
      fillAlpha: 0.28,
      glow: 8,
      main: true,
    });
    g.text('0', cx, topY, 24, 'number', {
      color: P.white,
      a: aIntro * tCoins * (0.35 + 0.65 * Math.abs(Math.cos(phase))),
      font: 'mono',
      weight: 700,
    });
    g.text('#10,000', cx, topY + 52, 20, 'number', {
      color: P.gloss,
      a: aIntro * tCoins * 0.85,
      font: 'mono',
    });
  }

  // =========================================================================
  // LOWER TRACK (y = 612): Multinomial Event Model — n_i Rolls of 3D |V|-Die
  // =========================================================================
  const botY = 612;
  safeText(g, 'Multinomial Event Model  ·  10,000-Sided Die', 135, 486, 24, 'anchor', {
    color: P.purple,
    a: aIntro * tDice,
    align: 'left',
  });

  drawRing(g, 195, botY, 34, P.gold, {st: 2.4, a: aIntro * tDice, glow: 8, main: true});
  g.tex(`p(y)`, 195, botY, 26, 'formula', {color: P.gold, a: aIntro * tDice});
  g.line([236, botY, 310, botY], P.purple, 2.2, aIntro * tDice * 0.85, true, false);

  // Glowing rotating 3D |V|-sided die at each word position j = 1, 2, 3, ..., n_i
  const dieSpecs: readonly {x: number; latex: string; outWord: string}[] = [
    {x: 385, latex: 'x_1', outWord: '1600'},
    {x: 560, latex: 'x_2', outWord: '800'},
    {x: 735, latex: 'x_3', outWord: '1600'},
    {x: 925, latex: 'x_{n_i}', outWord: '6200'},
  ];
  for (let i = 0; i < dieSpecs.length; i++) {
    const ds = dieSpecs[i];
    const dt = on(b, 'dice', 42, i * 14);
    drawMultinomialDie3D(
      g,
      ds.x,
      botY - 6,
      36,
      b.frame * 0.028 + i * 0.9,
      0.42 + 0.16 * Math.sin(b.frame * 0.02 + i),
      dt,
      true,
    );
    g.tex(ds.latex, ds.x, botY + 58, 24, 'formula', {color: P.gold, a: dt * 0.95});
    g.text(ds.outWord, ds.x, botY - 62, 20, 'number', {color: P.purple, a: dt * 0.88, font: 'mono'});
  }
  for (const dx of [-14, 0, 14]) {
    g.dot(830 + dx, botY - 6, 3.0, P.gloss, tDice * 0.65);
  }

  // =========================================================================
  // RIGHT COLUMN (cx = 1445): Twin Joint Probability Formulas
  // =========================================================================
  const topEq = {latex: `p(x, y) = p(y)\\prod_{j=1}^{\\textcolor{${P.cyan}}{10{,}000}} \\textcolor{${P.cyan}}{p(x_j \\mid y)}`};
  const botEq = {latex: `p(x, y) = p(y)\\prod_{j=1}^{\\textcolor{${P.gold}}{n_i}} \\textcolor{${P.purple}}{p(x_j \\mid y)}`};

  g.tex(topEq.latex, 1455, 250, 40, 'formula', {
    color: P.white,
    a: aIntro * mix(0.45, 1, tSame),
    write: on(b, 'coins', 48),
    glow: 5,
  });
  drawTexBrackets(g, topEq.latex, 1455, 250, 40, P.cyan, aIntro * tCoins * mix(0.32, 0.78, tDiff), {
    padX: 24,
    padY: 16,
    corner: 16,
    main: true,
  });
  g.tex(`x_j \\in \\{0, 1\\} \\quad \\text{(Bernoulli)}`, 1455, 356, 26, 'formula', {
    color: P.cyan,
    a: aIntro * tCoins * 0.9,
  });

  g.tex(botEq.latex, 1455, 606, 40, 'formula', {
    color: P.white,
    a: tDice,
    write: on(b, 'dice', 48),
    glow: 5,
  });
  drawTexBrackets(g, botEq.latex, 1455, 606, 40, P.gold, tDice * mix(0.32, 0.92, tDiff), {
    padX: 24,
    padY: 16,
    corner: 16,
    glow: 10 * tDiff,
    main: true,
  });
  g.tex(`x_j \\in \\{1, \\dots, |V|\\} \\quad \\text{(Multinomial)}`, 1455, 712, 26, 'formula', {
    color: P.purple,
    a: tDice * 0.92,
  });

  // Bilingual Anchors (no raw ASCII math subscripts!)
  bilingualAnchor(g, '10,000 Bernoulli Coins', '逐词抛币', 330, 804, aIntro * tCoins, {
    size: 21,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Multinomial Die Rolls', '逐位掷骰', 960, 804, tDice, {
    size: 21,
    enColor: P.purple,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Same Form, New Meaning', '外同内异', 1580, 804, tDiff, {
    size: 21,
    enColor: P.gold,
    zhColor: P.gloss,
  });
};

// ===========================================================================
// SCENE 10: l06_10_position_invariance_and_params
// Left: Complete Multinomial Parameter Set (phi_y, phi_{k|y=0}, phi_{k|y=1})
//       with glowing gold spotlight on the deliberate omission of position index j
// Right: Single shared purple parameter hub radiating 4 symmetric bezier filaments
//        to word positions x_1, x_2, x_3, x_4 -> test-time product
// ===========================================================================
const s10PositionInvariance: Draw = (g, b) => {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0, periodSec: 16});

  const aIntro = onAt(b, 14, 40);
  const tPrior = on(b, 'prior', 44);
  const tCond = on(b, 'cond', 48);
  const tNoJ = on(b, 'noSubJ', 46);
  const tPos = on(b, 'positions', 50);
  const tPlug = on(b, 'plugBack', 50);

  // --- LEFT COLUMN (x: 110..790): Complete Parameter Definitions ---
  const leftX = 148;
  g.tex(`\\textcolor{${P.gold}}{\\phi_y} = p(y = 1)`, leftX, 200, 38, 'formula', {
    color: P.white,
    a: tPrior,
    align: 'left',
    write: tPrior,
  });
  g.line([leftX, 246, 520, 246], P.gold, 1.8, tPrior * 0.55, false, true);

  g.tex(`\\textcolor{${P.cyan}}{\\phi_{k \\mid y=0}} = p(x_j = k \\mid y = 0)`, leftX, 385, 38, 'formula', {
    color: P.white,
    a: tCond,
    align: 'left',
    write: tCond,
  });
  g.line([leftX, 434, 715, 434], P.cyan, 1.8, tCond * 0.55, false, true);

  g.tex(`\\textcolor{${P.coral}}{\\phi_{k \\mid y=1}} = p(x_j = k \\mid y = 1)`, leftX, 562, 38, 'formula', {
    color: P.white,
    a: on(b, 'cond', 48, 22),
    align: 'left',
    write: on(b, 'cond', 48, 22),
  });
  g.line([leftX, 610, 715, 610], P.coral, 1.8, on(b, 'cond', 48, 22) * 0.55, false, true);

  // Luminous spotlight bracket on left-hand phi_{k|y=0} highlighting NO position subscript j!
  if (tNoJ > 0.01) {
    g.rect([leftX - 10, 344, 110, 78], P.gold, 2.4, tNoJ * 0.9, true, true, 10);
    g.bezier([leftX + 45, 428], [leftX + 45, 488], [leftX + 120, 492], [leftX + 190, 492], P.gold, {
      st: 2.2,
      a: tNoJ * 0.9,
      t: tNoJ,
      arrow: true,
      glow: 8,
    });
    safeText(g, 'No position subscript j', leftX + 214, 492, 22, 'anchor', {
      color: P.gold,
      a: tNoJ,
      align: 'left',
      weight: 700,
    });
  }

  // --- RIGHT STAGE (cx = 1340): Shared Parameter Hub & 4 Symmetric Filaments ---
  const hubX = 1340;
  const hubY = 204;
  const hubA = aIntro * mix(0.35, 1.0, tCond);

  // Glowing shared purple parameter hub (generous radius so text sits well inside!)
  drawRing(g, hubX, hubY, 96 + 2.5 * Math.sin(b.frame * 0.045), P.purple, {
    st: 2.8,
    a: hubA * 0.9,
    glow: 14,
    main: true,
  });
  drawRing(g, hubX, hubY, 110, P.gold, {st: 1.4, a: hubA * tNoJ * 0.55, glow: 6});
  g.tex(`\\textcolor{${P.purple}}{\\phi_{k \\mid y=1}}`, hubX, hubY - 14, 40, 'formula', {
    color: P.purple,
    a: hubA,
    glow: 8,
  });
  safeText(g, 'drugs · #1,600', hubX, hubY + 34, 20, 'gloss', {
    color: P.gold,
    a: hubA * 0.92,
    font: 'mono',
  });

  // 4 Symmetric Word Position Slots (x = 965, 1215, 1465, 1715, y = 510)
  const slotXs = [965, 1215, 1465, 1715];
  const slotY = 510;
  const slotW = 186;
  const slotH = 100;

  for (let i = 0; i < SHARED_POSITIONS.length; i++) {
    const sp = SHARED_POSITIONS[i];
    const sx = slotXs[i];
    const stT = on(b, 'positions', 36, i * 24);
    const pulse = 0.5 + 0.5 * Math.sin(b.frame * 0.05 - i * 0.7);

    // Symmetric glowing bezier filament from shared parameter hub down to each slot
    g.bezier(
      [hubX + (i - 1.5) * 20, hubY + 100],
      [hubX + (i - 1.5) * 95, 368],
      [sx, 392],
      [sx, slotY - slotH * 0.5 - 18],
      P.purple,
      {
        st: 2.8,
        a: hubA * mix(0.25, 0.95, stT),
        t: mix(0.3, 1.0, stT),
        arrow: true,
        glow: 10,
        main: true,
      },
    );

    // Sleek gradient slot box
    g.gradRect([sx - slotW * 0.5, slotY - slotH * 0.5, slotW, slotH], P.purple, P.blue, {
      dir: 'y',
      line: P.purple,
      st: 2.0,
      a: hubA * (0.35 + 0.55 * stT),
      glow: 8 * stT * (0.6 + 0.4 * pulse),
      main: true,
    });

    g.tex(sp.latex, sx, slotY - 22, 30, 'formula', {
      color: P.white,
      a: hubA * mix(0.5, 1, stT),
    });
    g.text(`"${sp.sampleWord}"`, sx, slotY + 20, 22, 'sample', {
      color: P.gold,
      a: stT * 0.96,
      font: 'mono',
    });
    safeText(g, `Pos ${sp.pos}`, sx, slotY + 68, 20, 'gloss', {
      color: P.gloss,
      a: hubA * 0.85,
    });
  }

  // Test-time plug-back product equation below slots (generous clearance above y=804!)
  if (tPlug > 0.01) {
    const plugEq = {latex: `p(x \\mid y) = \\prod_{j=1}^{n_i} \\textcolor{${P.purple}}{\\phi_{x_j \\mid y}}`};
    g.tex(plugEq.latex, 1340, 682, 38, 'formula', {
      color: P.white,
      a: tPlug,
      write: tPlug,
      glow: 6,
    });
    drawTexBrackets(g, plugEq.latex, 1340, 682, 38, P.gold, tPlug * 0.72, {
      padX: 24,
      padY: 14,
      corner: 16,
      main: true,
    });
  }

  // Bilingual Anchors
  bilingualAnchor(g, 'Position Invariance', '位置无关假设', 340, 804, tNoJ, {
    size: 21,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Shared Distribution', '共享词分布', 960, 804, tPos, {
    size: 21,
    enColor: P.purple,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Independent of j', '不含位置下标', 1580, 804, tPlug, {
    size: 21,
    enColor: P.cyan,
    zhColor: P.gloss,
  });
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
