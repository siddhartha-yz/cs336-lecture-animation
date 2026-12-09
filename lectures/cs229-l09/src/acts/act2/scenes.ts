// Stanford CS229 L09 · Act 2 (Partial Derivatives, The Chain Rule & Local Backward Operators)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO Chinese characters anywhere on canvas (`on_screen_terms: "en"`).
//   2) ZERO jitter: 100% locked 2D camera, deterministic eased transitions, 60-frame static-shimmer = 0.
//   3) Minimalist pure geometry: ZERO PPT headers, ZERO bottom banners, ZERO g.glass(), ZERO bilingualAnchor().
//   4) NO cotton-paper plate in Act 2; Question #16 keeps (960, 831..843) completely clear for 180f gold arc.
import {
  drawGrid3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {
  crossfade,
  drawBracket,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Geometry Primitives (100% PALETTE compliant, zero idle oscillation)
// ---------------------------------------------------------------------------

/** Draws a clean vector column with square mathematical brackets and glowing cells. */
function drawColumnVector(
  g: Stage,
  cx: number,
  cy: number,
  n: number,
  cellW: number,
  cellH: number,
  color: string,
  {
    a = 1,
    fillAlpha = 0.22,
    highlightIdx = -1,
    highlightColor = P.gold,
    highlightA = 0,
    glow = 0,
    main = true,
    dashed = false,
  }: {
    a?: number;
    fillAlpha?: number;
    highlightIdx?: number;
    highlightColor?: string;
    highlightA?: number;
    glow?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const gap = 8;
  const totalH = n * cellH + (n - 1) * gap;
  const y0 = cy - totalH * 0.5;
  const x0 = cx - cellW * 0.5;

  for (let i = 0; i < n; i++) {
    const ry = y0 + i * (cellH + gap);
    const isHi = i === highlightIdx && highlightA > 0.01;
    const baseA = a * (isHi ? mix(fillAlpha, 0.14, highlightA) : fillAlpha);
    if (!dashed) {
      g.data([x0, ry, cellW, cellH], color, baseA, glow * 0.4);
    }
    g.rect([x0, ry, cellW, cellH], color, 1.6, a * (dashed ? 0.72 : 0.82), main, dashed);
    if (isHi) {
      const ha = a * highlightA;
      g.data([x0, ry, cellW, cellH], highlightColor, ha * 0.45, 10);
      g.rect([x0, ry, cellW, cellH], highlightColor, 2.4, ha, false, false, 10);
    }
  }

  const bxPad = 14;
  drawBracket(g, x0 - bxPad, y0 - 8, y0 + totalH + 8, 'left', {
    color,
    st: 2.5,
    a: a * 0.92,
    hook: 12,
    glow: glow * 0.5,
    main,
  });
  drawBracket(g, x0 + cellW + bxPad, y0 - 8, y0 + totalH + 8, 'right', {
    color,
    st: 2.5,
    a: a * 0.92,
    hook: 12,
    glow: glow * 0.5,
    main,
  });
}

/** Draws a clean m x n matrix grid with square brackets and optional (row, col) spotlight. */
function drawMatrixGrid(
  g: Stage,
  cx: number,
  cy: number,
  rows: number,
  cols: number,
  cellW: number,
  cellH: number,
  color: string,
  {
    a = 1,
    gap = 7,
    fillAlpha = 0.2,
    hiRow = -1,
    hiCol = -1,
    hiColor = P.gold,
    hiA = 0,
    rowBarA = 0,
    colBarA = 0,
    rowBarColor = P.cyan,
    colBarColor = P.gold,
    glow = 0,
    main = true,
  }: {
    a?: number;
    gap?: number;
    fillAlpha?: number;
    hiRow?: number;
    hiCol?: number;
    hiColor?: string;
    hiA?: number;
    rowBarA?: number;
    colBarA?: number;
    rowBarColor?: string;
    colBarColor?: string;
    glow?: number;
    main?: boolean;
  } = {},
): {x0: number; y0: number; totalW: number; totalH: number; cellCenter: (r: number, c: number) => Point} {
  const totalW = cols * cellW + (cols - 1) * gap;
  const totalH = rows * cellH + (rows - 1) * gap;
  const x0 = cx - totalW * 0.5;
  const y0 = cy - totalH * 0.5;
  const cellCenter = (r: number, c: number): Point => [
    x0 + c * (cellW + gap) + cellW * 0.5,
    y0 + r * (cellH + gap) + cellH * 0.5,
  ];
  if (a <= 0.005) return {x0, y0, totalW, totalH, cellCenter};

  // Optional row/column selection bands
  if (rowBarA > 0.01 && hiRow >= 0) {
    const ry = y0 + hiRow * (cellH + gap) - 4;
    g.rect([x0 - 6, ry, totalW + 12, cellH + 8], rowBarColor, 2.0, a * rowBarA * 0.88, false, false, 8);
  }
  if (colBarA > 0.01 && hiCol >= 0) {
    const rx = x0 + hiCol * (cellW + gap) - 4;
    g.rect([rx, y0 - 6, cellW + 8, totalH + 12], colBarColor, 2.0, a * colBarA * 0.88, false, false, 8);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const rx = x0 + c * (cellW + gap);
      const ry = y0 + r * (cellH + gap);
      const isHi = r === hiRow && c === hiCol && hiA > 0.01;
      const shade = 0.72 + 0.28 * (((r * 3 + c * 5) % 4) / 3);
      g.data([rx, ry, cellW, cellH], color, a * fillAlpha * shade, glow * 0.25);
      g.rect([rx, ry, cellW, cellH], color, 1.4, a * 0.78, main);
      if (isHi) {
        const ha = a * hiA;
        g.data([rx, ry, cellW, cellH], hiColor, ha * 0.55, 12);
        g.rect([rx, ry, cellW, cellH], hiColor, 2.6, ha, false, false, 12);
      }
    }
  }

  const bxPad = 15;
  drawBracket(g, x0 - bxPad, y0 - 10, y0 + totalH + 10, 'left', {
    color,
    st: 2.6,
    a: a * 0.94,
    hook: 14,
    glow: glow * 0.4,
    main,
  });
  drawBracket(g, x0 + totalW + bxPad, y0 - 10, y0 + totalH + 10, 'right', {
    color,
    st: 2.6,
    a: a * 0.94,
    hook: 14,
    glow: glow * 0.4,
    main,
  });

  return {x0, y0, totalW, totalH, cellCenter};
}

/** Draws a sleek geometric module box (NO g.glass, crisp gradient core + double frame). */
function drawModuleBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  color2: string,
  {a = 1, glow = 10, main = true, innerBorder = true}: {a?: number; glow?: number; main?: boolean; innerBorder?: boolean} = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], color, color2, {
    dir: 'y',
    line: color,
    st: 2.4,
    a: a * 0.22,
    glow: glow * 0.5,
    main,
  });
  g.rect([x, y, w, h], color, 2.6, a * 0.95, main, false, glow);
  if (innerBorder) {
    g.rect([x + 7, y + 7, w - 14, h - 14], color2, 1.2, a * 0.42, false);
  }
}

/** Draws a painter-sorted 3D wireframe/translucent cube via cinema3d camera. */
function drawCube3D(
  g: Stage,
  cam: Cam3D,
  origin: Vec3,
  size: Vec3,
  color: string,
  color2: string,
  {a = 1, fillAlpha = 0.24, st = 1.4, main = true}: {a?: number; fillAlpha?: number; st?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const [x, y, z] = origin;
  const [dx, dy, dz] = size;
  const v: Vec3[] = [
    [x, y, z],
    [x + dx, y, z],
    [x + dx, y + dy, z],
    [x, y + dy, z],
    [x, y, z + dz],
    [x + dx, y, z + dz],
    [x + dx, y + dy, z + dz],
    [x, y + dy, z + dz],
  ];
  const p = v.map((pt) => cam.project(pt));
  const faces: {idx: [number, number, number, number]; shade: number; col: string}[] = [
    {idx: [0, 1, 2, 3], shade: 0.55, col: color2},
    {idx: [4, 5, 6, 7], shade: 1.0, col: color},
    {idx: [0, 1, 5, 4], shade: 0.82, col: color},
    {idx: [1, 2, 6, 5], shade: 0.68, col: color2},
    {idx: [2, 3, 7, 6], shade: 0.72, col: color2},
    {idx: [3, 0, 4, 7], shade: 0.86, col: color},
  ];
  const sorted = faces
    .map((f) => ({
      ...f,
      depth: (p[f.idx[0]].depth + p[f.idx[1]].depth + p[f.idx[2]].depth + p[f.idx[3]].depth) * 0.25,
    }))
    .sort((a1, b1) => b1.depth - a1.depth);

  for (const f of sorted) {
    const pts: Point[] = f.idx.map((k) => [p[k].x, p[k].y]);
    g.poly(pts, {
      fill: f.col,
      line: color,
      st,
      a: a * f.shade,
      fillAlpha,
      main,
    });
  }
}

// ===========================================================================
// s01 (#11) · scalar_derivative_shape_convention (2769f, stable=[1264, 2354])
// ===========================================================================
function scalarDerivativeShapeConvention(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTopJ = onAt(b, 80, 48);
  const tScalar = onAt(b, 920, 48);
  const tVec = onAt(b, 1080, 48);
  const tMat = onAt(b, 1140, 48);
  const tArcs = onAt(b, 1020, 64);

  const tGrad = onAt(b, 1410, 64);
  const tSameShape = onAt(b, 1780, 56);
  const tSpotMat = onAt(b, 2030, 54);
  const tCellHi = onAt(b, 2390, 52);
  const wEq = onAt(b, 2395, 56);

  const jPos: Point = [960, 112];
  const colX = [350, 840, 1445] as const;
  const topY = 345;
  const botY = 638;

  // Dim Col 1 & Col 2 gently when spotlighting the m x n matrix example
  const sideDim = mix(1, 0.24, tSpotMat);

  // Top single scalar beacon J in R
  if (tTopJ > 0.005) {
    drawRing(g, jPos[0], jPos[1], 32, P.gold, {st: 2.6, a: tTopJ * 0.92, glow: 14, main: true});
    drawGlowDot(g, jPos[0], jPos[1], 11, P.gold, {a: tTopJ, glow: 16, main: true});
    g.tex(`\\textcolor{${P.gold}}{J} \\in \\mathbb{R}`, jPos[0] + 54, jPos[1], 30, 'formula', {
      a: tTopJ,
      align: 'left',
      write: 1,
    });
    safeText(g, 'Scalar J', jPos[0] - 54, jPos[1], 22, 'gloss', {
      color: P.gold,
      a: tTopJ * 0.85,
      align: 'right',
    });
  }

  // Delicate golden dependency arcs from each z to top scalar J
  const topAnchors: [Point, number, number][] = [
    [[colX[0], topY - 46], tScalar * tArcs * sideDim, 0.0],
    [[colX[1], topY - 106], tVec * tArcs * sideDim, 0.12],
    [[colX[2], topY - 106], tMat * tArcs, 0.24],
  ];
  for (const [startPt, arcA, delay] of topAnchors) {
    const progress = ease((tArcs - delay) / 0.72);
    if (arcA > 0.01 && progress > 0.01) {
      const c1: Point = [startPt[0], mix(startPt[1], jPos[1], 0.58)];
      const c2: Point = [mix(startPt[0], jPos[0], 0.65), jPos[1] + 56];
      const endPt: Point = [
        jPos[0] + Math.sign(startPt[0] - jPos[0]) * 30,
        jPos[1] + 24,
      ];
      g.bezier(startPt, c1, c2, endPt, P.gold, {
        st: 2.2,
        a: arcA * 0.82,
        t: progress,
        arrow: true,
        glow: 8,
        main: true,
      });
    }
  }

  // --- Column 1: Scalar z in R ---
  const a1 = intro * Math.max(0.28, tScalar) * sideDim;
  drawRing(g, colX[0], topY, 24, P.cyan, {st: 2.4, a: a1, glow: 10, main: true});
  drawGlowDot(g, colX[0], topY, 10, P.cyan, {a: a1, glow: 12, main: true});
  g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}`, colX[0], topY + 62, 26, 'formula', {a: a1, write: 1});
  safeText(g, 'Scalar', colX[0], topY + 98, 20, 'gloss', {color: P.gloss, a: a1 * 0.85});

  // --- Column 2: Vector z in R^m ---
  const a2 = Math.max(intro * 0.2, tVec) * sideDim;
  drawColumnVector(g, colX[1], topY, 4, 48, 34, P.cyan, {a: a2, fillAlpha: 0.24, glow: 6, main: true});
  g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^{m}`, colX[1], topY + 114, 26, 'formula', {a: a2, write: 1});

  // --- Column 3: Matrix z in R^{m x n} ---
  const a3 = Math.max(intro * 0.2, tMat);
  const topMat = drawMatrixGrid(g, colX[2], topY, 3, 4, 54, 44, P.cyan, {
    a: a3,
    gap: 8,
    fillAlpha: 0.24,
    hiRow: 1,
    hiCol: 2,
    hiColor: P.gold,
    hiA: tCellHi,
    glow: 6,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^{m \\times n}`, colX[2] + 168, topY, 26, 'formula', {
    a: a3,
    align: 'left',
    write: 1,
  });

  // Subtle mirror baseline guide early (gives balanced vertical structure on stableFrame #1)
  const guideA = intro * 0.28;
  g.line([140, 494, 1780, 494], P.axis, 1.2, guideA, false, true, true);
  safeText(g, 'Shape Convention', 148, 474, 20, 'gloss', {
    color: P.gloss,
    a: intro * 0.72,
    align: 'left',
  });

  // --- Bottom Row: Exact Same-Shape Partial Derivative Mirrors dJ/dz ---
  if (tGrad > 0.005) {
    // Column 1 mirror: scalar
    const g1 = tGrad * sideDim;
    g.zoomRibbon([colX[0] - 18, colX[0] + 18, topY + 124], [colX[0] - 18, colX[0] + 18, botY - 34], P.cyan, {
      fill2: P.gold,
      line: P.lightCyan,
      st: 1.4,
      a: g1 * 0.52,
      fillAlpha: 0.16,
      t: tGrad,
      main: false,
    });
    drawRing(g, colX[0], botY, 24, P.gold, {st: 2.4, a: g1, glow: 10, main: true});
    drawGlowDot(g, colX[0], botY, 10, P.lightCyan, {a: g1, glow: 10, main: true});
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}} \\in \\mathbb{R}`, colX[0], botY + 72, 26, 'formula', {
      a: g1,
      write: 1,
    });

    // Column 2 mirror: vector
    const g2 = ease((tGrad - 0.14) / 0.86) * sideDim;
    if (g2 > 0.005) {
      g.zoomRibbon([colX[1] - 32, colX[1] + 32, topY + 136], [colX[1] - 32, colX[1] + 32, botY - 90], P.cyan, {
        fill2: P.gold,
        line: P.lightCyan,
        st: 1.4,
        a: g2 * 0.5,
        fillAlpha: 0.16,
        t: g2,
        main: false,
      });
      drawColumnVector(g, colX[1], botY, 4, 48, 34, P.lightCyan, {
        a: g2,
        fillAlpha: 0.24,
        glow: 6,
        main: true,
      });
      g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}} \\in \\mathbb{R}^{m}`, colX[1], botY + 116, 26, 'formula', {
        a: g2,
        write: 1,
      });
    }

    // Column 3 mirror: m x n matrix
    const g3 = ease((tGrad - 0.24) / 0.76);
    if (g3 > 0.005) {
      g.zoomRibbon([colX[2] - 115, colX[2] + 115, topY + 136], [colX[2] - 115, colX[2] + 115, botY - 84], P.cyan, {
        fill2: P.gold,
        line: P.lightCyan,
        st: 1.5,
        a: g3 * mix(0.45, 0.22, tCellHi),
        fillAlpha: 0.14,
        t: g3,
        main: false,
      });
      const botMat = drawMatrixGrid(g, colX[2], botY, 3, 4, 54, 44, P.lightCyan, {
        a: g3,
        gap: 8,
        fillAlpha: 0.24,
        hiRow: 1,
        hiCol: 2,
        hiColor: P.gold,
        hiA: tCellHi,
        glow: 8,
        main: true,
      });
      g.tex(
        `\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}} \\in \\mathbb{R}^{m \\times n}`,
        colX[2],
        botY + 116,
        26,
        'formula',
        {a: g3, write: 1},
      );

      // Direct cell-to-cell (i, j) glowing vertical correspondence beam
      if (tCellHi > 0.01) {
        const pTop = topMat.cellCenter(1, 2);
        const pBot = botMat.cellCenter(1, 2);
        g.line([pTop[0], pTop[1] + 22, pBot[0], pBot[1] - 24], P.gold, 2.8, tCellHi * 0.95, true, false, false, 12);
        g.tex(`z_{ij}`, pTop[0], pTop[1], 21, 'formula', {color: P.white, a: tCellHi, write: 1});
        g.tex(`(i,j)`, pBot[0], pBot[1], 20, 'formula', {color: P.white, a: tCellHi, write: 1});
      }
    }
  }

  // Exact same shape emphasis tag (sparse 2 words)
  if (tSameShape > 0.01 && tSpotMat < 0.95) {
    safeText(g, 'Same Shape', 148, 520, 22, 'anchor', {
      color: P.lightCyan,
      a: tSameShape * (1 - tSpotMat) * 0.9,
      align: 'left',
      weight: 700,
    });
  }

  // Final entrywise identity formula (single color-coded g.tex, starts after stableFrame #2 = 2354)
  if (wEq > 0.005) {
    g.tex(`\\left(\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}\\right)_{ij} = \\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z_{ij}}}`, 545, 814, 36, 'formula', {
      a: onAt(b, 2395, 24),
      write: wEq,
      glow: 6,
    });
  }
}

// ===========================================================================
// s02 (#12) · why_avoid_tensor_jacobians (2756f, stable=[1090, 2343])
// ===========================================================================
function whyAvoidTensorJacobians(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tLeftMap = onAt(b, 280, 56);
  const tLeftGrad = onAt(b, 460, 56);
  const wSgd = onAt(b, 710, 48); // finishes at 758 << 1090

  const tRightStart = onAt(b, 860, 52);
  const tOrder3 = onAt(b, 1140, 96); // starts after stableFrame #1 = 1090
  const tOrder4 = onAt(b, 1460, 110);
  const wTensor = onAt(b, 1520, 52); // finishes at 1572 << 2343
  const tReject = onAt(b, 1980, 72);
  const tLockLeft = onAt(b, 2220, 64);

  const rightDim = mix(1, 0.28, tReject);
  const leftBoost = mix(1, 1.0, tLockLeft);

  // Clean vertical center divider
  g.line([838, 108, 838, 820], P.axis, 1.4, intro * 0.6, false, true, true);

  // Sparse top identifiers (no PPT bars)
  safeText(g, 'Remark 7.4.2', 112, 92, 22, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'left'});

  // --- LEFT SIDE: Scalar Objective J -> Compact 2D Matrix Gradient ---
  const lCx = 468;
  safeText(g, 'Scalar Objective', lCx, 116, 26, 'anchor', {
    color: P.green,
    a: intro * leftBoost,
    weight: 700,
  });

  // Top-left matrix z
  drawMatrixGrid(g, 275, 290, 3, 3, 46, 42, P.cyan, {
    a: intro,
    gap: 7,
    fillAlpha: 0.24,
    glow: mix(4, 10, tLockLeft),
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^{m \\times n}`, 275, 405, 25, 'formula', {
    a: intro,
    write: 1,
  });

  // Arrow -> Scalar J
  if (tLeftMap > 0.005) {
    g.bezier([384, 290], [468, 255], [538, 255], [610, 290], P.green, {
      st: 2.8,
      a: tLeftMap,
      t: tLeftMap,
      arrow: true,
      glow: 8,
      main: true,
    });
    drawRing(g, 668, 290, 32, P.gold, {st: 2.8, a: tLeftMap, glow: 14, main: true});
    drawGlowDot(g, 668, 290, 11, P.gold, {a: tLeftMap, glow: 16, main: true});
    g.tex(`\\textcolor{${P.gold}}{J} \\in \\mathbb{R}`, 668, 355, 26, 'formula', {a: tLeftMap, write: 1});
  }

  // Bottom-left compact 2D gradient matrix + SGD compatibility
  if (tLeftGrad > 0.005) {
    g.bezier([668, 382], [650, 480], [540, 545], [402, 565], P.gold, {
      st: 2.6,
      a: tLeftGrad * 0.9,
      t: tLeftGrad,
      arrow: true,
      glow: 8,
      main: true,
    });
    drawMatrixGrid(g, 275, 575, 3, 3, 46, 42, P.green, {
      a: tLeftGrad,
      gap: 7,
      fillAlpha: 0.28,
      glow: mix(6, 14, tLockLeft),
      main: true,
    });
    g.tex(
      `\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}} \\in \\mathbb{R}^{m \\times n}`,
      275,
      694,
      25,
      'formula',
      {a: tLeftGrad, write: 1},
    );
  }

  if (wSgd > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{z} \\leftarrow \\textcolor{${P.cyan}}{z} - \\eta \\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}`,
      575,
      625,
      27,
      'formula',
      {a: onAt(b, 710, 24), write: wSgd, glow: mix(0, 8, tLockLeft)},
    );
  }

  // Final crisp highlight box around left scalar paradigm
  if (tLockLeft > 0.01) {
    g.rect([108, 152, 694, 610], P.green, 2.2, tLockLeft * 0.65, false, false, 12);
  }

  // --- RIGHT SIDE: cinema3d.ts 4th-Order Tensor Explosion ---
  const rCx = 1365;
  const rA = Math.max(intro * 0.14, tRightStart);
  safeText(g, 'Avoid High-Order Tensors', rCx, 116, 26, 'anchor', {
    color: P.coral,
    a: rA * mix(0.95, 0.55, tReject),
    weight: 700,
  });

  // Top-right mini matrix -> matrix prompt
  if (rA > 0.005) {
    drawMatrixGrid(g, 1150, 215, 2, 3, 28, 24, P.cyan, {
      a: rA * rightDim,
      gap: 5,
      fillAlpha: 0.2,
      main: true,
    });
    g.line([1242, 215, 1348, 215], P.coral, 2.4, rA * rightDim, true, false);
    drawMatrixGrid(g, 1445, 215, 2, 3, 28, 24, P.magenta, {
      a: rA * rightDim,
      gap: 5,
      fillAlpha: 0.22,
      main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{Z} \\to \\textcolor{${P.magenta}}{U}`, 1648, 215, 25, 'formula', {
      a: rA * rightDim,
      write: 1,
    });
  }

  // 3D perspective stage for 2D -> 3rd-order -> 4th-order tensor explosion
  const cam = makeCam3D({
    yaw: mix(-0.56, -0.68, tOrder4),
    pitch: mix(0.42, 0.48, tOrder4),
    dist: 6.8,
    cx: 1365,
    cy: 495,
    scale: 740,
    target: [0, 0, 0.25],
  });

  // Base 3D floor reference grid
  if (rA > 0.01) {
    drawGrid3D(g, cam, {
      xRange: [-1.85, 1.85],
      yRange: [-1.45, 1.45],
      z: -0.6,
      stepX: 0.74,
      stepY: 0.725,
      color: P.purple,
      borderColor: P.coral,
      a: rA * rightDim * 0.28,
      borderAlpha: rA * rightDim * 0.55,
      main: true,
    });
  }

  // 2x2 outer grid of 3D sub-cubes representing a 4th-order (p x q x m x n) tensor!
  const outerCoords: [number, number][] = [
    [-1.05, -0.82],
    [0.24, -0.82],
    [-1.05, 0.28],
    [0.24, 0.28],
  ];
  const depthLayers = 3;
  const subCell = 0.26;
  const subGap = 0.07;

  // Compute painter order of outer clusters (back to front)
  const clusterOrder = outerCoords
    .map(([ox, oy], idx) => ({
      ox,
      oy,
      idx,
      depth: cam.project([ox + 0.45, oy + 0.45, 0]).depth,
    }))
    .sort((a1, b1) => b1.depth - a1.depth);

  for (const cl of clusterOrder) {
    // Cluster 0 appears first as a 2D slice -> 3D cube (tOrder3), then all 4 clusters unfold (tOrder4)
    const clA = cl.idx === 0 ? rA : tOrder4;
    if (clA <= 0.01) continue;
    const expandX = cl.idx === 0 ? mix(0, cl.ox, tOrder4) : cl.ox;
    const expandY = cl.idx === 0 ? mix(-0.35, cl.oy, tOrder4) : cl.oy;
    const col1 = cl.idx % 2 === 0 ? P.coral : P.magenta;
    const col2 = cl.idx % 2 === 0 ? P.orange : P.purple;

    for (let kz = 0; kz < depthLayers; kz++) {
      const layerVis = kz === 0 ? 1 : ease((tOrder3 - (kz - 1) * 0.35) / 0.65);
      if (layerVis <= 0.01) continue;
      const zCoord = -0.5 + kz * 0.44 * layerVis;
      for (let ix = 0; ix < 2; ix++) {
        for (let iy = 0; iy < 2; iy++) {
          drawCube3D(
            g,
            cam,
            [expandX + ix * (subCell + subGap), expandY + iy * (subCell + subGap), zCoord],
            [subCell, subCell, subCell * mix(0.25, 1, tOrder3)],
            col1,
            col2,
            {
              a: clA * layerVis * rightDim * 0.85,
              fillAlpha: 0.26,
              st: 1.2,
              main: true,
            },
          );
        }
      }
    }
  }

  // 4th-order tensor dimension equation
  if (wTensor > 0.005) {
    g.tex(
      `\\frac{\\partial \\textcolor{${P.magenta}}{U}}{\\partial \\textcolor{${P.cyan}}{Z}} \\in \\mathbb{R}^{p \\times q \\times m \\times n}`,
      rCx,
      785,
      30,
      'formula',
      {a: onAt(b, 1520, 24) * mix(1, 0.45, tReject), write: wTensor},
    );
  }

  // Smooth rejection cross over the 4th-order tensor explosion
  if (tReject > 0.01) {
    g.line(
      [1015, 340, mix(1015, 1715, tReject), mix(340, 710, tReject)],
      P.coral,
      4.0,
      tReject * 0.85,
      false,
      false,
      false,
      10,
    );
    g.line(
      [1715, 340, mix(1715, 1015, tReject), mix(340, 710, tReject)],
      P.coral,
      4.0,
      tReject * 0.85,
      false,
      false,
      false,
      10,
    );
  }
}

// ===========================================================================
// s03 (#13) · two_stage_chain_setup (2586f, stable=[1204, 2198])
// ===========================================================================
function twoStageChainSetup(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tZ = onAt(b, 690, 52);
  const wZ = onAt(b, 840, 48); // finishes at 888 << 1204
  const tG = onAt(b, 1020, 54);
  const tU = onAt(b, 1140, 54);
  const wU = onAt(b, 1245, 48); // starts after stableFrame #1 = 1204, finishes 1293 << 2198
  const tF = onAt(b, 1510, 58);
  const tJ = onAt(b, 1690, 56);
  const wJ = onAt(b, 1750, 48); // finishes at 1798 << 2198
  const wTopEq = onAt(b, 1850, 54); // finishes at 1904 << 2198

  const tBackU = onAt(b, 2120, 56);
  const wBackU = onAt(b, 2245, 44); // starts after stableFrame #2 = 2198
  const tBackArrow = onAt(b, 2320, 62);
  const wBackZ = onAt(b, 2425, 48);

  const midY = 395;
  const botY = 695;
  const xZ = 240;
  const xG = 570;
  const xU = 935;
  const xF = 1315;
  const xJ = 1690;

  // Top Eq. 7.56 summary flow (writes cleanly at 1850..1904)
  if (wTopEq > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{z} \\xrightarrow{\\;\\textcolor{${P.lightCyan}}{g}\\;} \\textcolor{${P.green}}{u} \\xrightarrow{\\;\\textcolor{${P.purple}}{f}\\;} \\textcolor{${P.gold}}{J}`,
      960,
      115,
      36,
      'formula',
      {a: onAt(b, 1850, 24), write: wTopEq, glow: 6},
    );
  } else {
    safeText(g, 'Eq. 7.56', 960, 115, 24, 'gloss', {
      color: P.gloss,
      a: intro * offAt(b, 1810, 32) * 0.85,
    });
  }

  // Subtle horizontal forward & lower backward guide rails (frames dual-track composition cleanly)
  g.line([xZ + 45, midY, xJ - 45, midY], P.axis, 1.4, intro * 0.35, false, true, true);
  g.bezier([xU - 50, botY], [xG + 140, botY + 58], [xG - 140, botY + 58], [xZ + 54, botY], P.axis, {
    st: 1.5,
    a: intro * 0.28 * (1 - tBackArrow * 0.7),
    dashed: true,
    main: true,
  });
  g.line([xU, midY + 118, xU, botY - 82], P.axis, 1.4, intro * 0.24 * (1 - tBackU * 0.7), false, true, true);

  // --- Stage 1: Input vector z in R^m ---
  const aZ = Math.max(intro * 0.45, tZ);
  drawColumnVector(g, xZ, midY, 4, 48, 34, P.cyan, {a: aZ, fillAlpha: 0.25, glow: 8, main: true});
  if (wZ > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^{m}`, xZ, 242, 27, 'formula', {
      a: onAt(b, 840, 24),
      write: wZ,
    });
  }

  // --- Module g ---
  const aG = Math.max(intro * 0.3, tG);
  g.line([xZ + 52, midY, xG - 94, midY], P.cyan, 2.8, aG, true, true, false, 6);
  drawModuleBox(g, xG - 84, midY - 84, 168, 168, P.lightCyan, P.blue, {a: aG, glow: 10, main: true});
  g.tex(`\\textcolor{${P.lightCyan}}{g}`, xG, midY, 44, 'formula', {a: aG, write: 1});
  safeText(g, 'Forward u = g(z)', xG, 242, 21, 'gloss', {color: P.lightCyan, a: tG * 0.82});

  // --- Stage 2: Intermediate vector u = g(z) in R^n ---
  const aU = Math.max(intro * 0.28, tU);
  g.line([xG + 90, midY, xU - 56, midY], P.green, 2.8, aU, true, true, false, 6);
  drawColumnVector(g, xU, midY, 5, 48, 30, P.green, {a: aU, fillAlpha: 0.25, glow: 8, main: true});
  if (wU > 0.005) {
    g.tex(`\\textcolor{${P.green}}{u} = g(z) \\in \\mathbb{R}^{n}`, xU, 242, 27, 'formula', {
      a: onAt(b, 1245, 24),
      write: wU,
    });
  }

  // --- Downstream complex module f (with layered internal sinusoidal waves) ---
  const aF = Math.max(intro * 0.24, tF);
  g.line([xU + 56, midY, xF - 144, midY], P.purple, 2.8, aF, true, true, false, 6);
  drawModuleBox(g, xF - 134, midY - 108, 268, 216, P.purple, P.magenta, {a: aF, glow: 10, main: true});
  // Decorative layered ripples inside f evoking deep nonlinear composition (strictly static, zero shimmer)
  for (let w = 0; w < 3; w++) {
    const pts: Point[] = [];
    const yBase = midY - 52 + w * 52;
    for (let k = 0; k <= 28; k++) {
      const u = k / 28;
      pts.push([
        mix(xF - 110, xF + 110, u),
        yBase + Math.sin(u * Math.PI * 3 + w * 1.1) * 14,
      ]);
    }
    g.path(pts, w === 1 ? P.magenta : P.purple, 1.8, aF * 0.45, false);
  }
  g.tex(`\\textcolor{${P.purple}}{f}`, xF, midY, 48, 'formula', {a: aF, write: 1, glow: 6});

  // --- Stage 3: Scalar output J = f(u) in R ---
  const aJ = Math.max(intro * 0.24, tJ);
  g.line([xF + 140, midY, xJ - 44, midY], P.gold, 2.8, aJ, true, true, false, 8);
  drawRing(g, xJ, midY, 36, P.gold, {st: 3.0, a: aJ, glow: 14, main: true});
  drawGlowDot(g, xJ, midY, 13, P.gold, {a: aJ, glow: 18, main: true});
  if (wJ > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{J} = f(u) \\in \\mathbb{R}`, xJ, 242, 27, 'formula', {
      a: onAt(b, 1750, 24),
      write: wJ,
    });
  }

  // --- Lower Backward Return Channel (Upstream Signal dJ/du -> Target dJ/dz) ---
  if (tBackU > 0.005) {
    // Vertical drop from u to dJ/du
    g.line([xU, midY + 118, xU, botY - 82], P.gold, 2.2, tBackU * 0.85, true, false, true);
    drawColumnVector(g, xU, botY, 5, 42, 22, P.gold, {a: tBackU, fillAlpha: 0.34, glow: 12, main: true});
    safeText(g, 'Upstream Signal', xU + 64, botY - 22, 22, 'anchor', {
      color: P.gold,
      a: tBackU * 0.92,
      align: 'left',
      weight: 700,
    });
    if (wBackU > 0.005) {
      g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}}`, xU + 128, botY + 26, 30, 'formula', {
        a: onAt(b, 2245, 22),
        write: wBackU,
      });
    }
  }

  if (tBackArrow > 0.005) {
    // Sweeping backward arc under module g from dJ/du to target dJ/dz
    g.bezier([xU - 50, botY], [xG + 140, botY + 58], [xG - 140, botY + 58], [xZ + 54, botY], P.gold, {
      st: 3.4,
      a: tBackArrow * 0.95,
      t: tBackArrow,
      arrow: true,
      glow: 12,
      main: true,
    });
    drawColumnVector(g, xZ, botY, 4, 42, 24, P.cyan, {
      a: tBackArrow * 0.92,
      fillAlpha: 0.16,
      dashed: true,
      glow: 8,
      main: true,
    });
    if (wBackZ > 0.005) {
      g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}`, xZ - 115, botY, 30, 'formula', {
        a: onAt(b, 2425, 22),
        write: wBackZ,
      });
    }
  }
}

// ===========================================================================
// s04 (#14) · coordinate_chain_rule_sum (2430f, stable=[1126, 2066])
// ===========================================================================
function coordinateChainRuleSum(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tU = onAt(b, 470, 56);
  const tPickZi = onAt(b, 850, 56);
  const tFanZU = onAt(b, 1140, 110); // starts right after stableFrame #1 = 1126
  const tFanUJ = onAt(b, 1340, 100);
  const wEq757 = onAt(b, 1550, 64); // finishes at 1614 << 2066
  const tSumSweep = onAt(b, 2120, 210); // smooth sequential scan across j=1..5, settles at 2330

  const xZ = 330;
  const xU = 960;
  const xJ = 1585;
  const zYs = [195, 315, 435, 555] as const;
  const uYs = [145, 260, 375, 490, 605] as const;
  const jY = 375;
  const hiZ = 1; // z_i

  // Sparse top identifiers
  safeText(g, 'Eq. 7.57', 120, 92, 23, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'left'});
  safeText(g, 'Sum Over Channels', 1800, 92, 23, 'gloss', {
    color: P.lightCyan,
    a: tFanZU * 0.85,
    align: 'right',
  });

  // Subtle ambient background mesh z -> u
  for (let i = 0; i < zYs.length; i++) {
    for (let j = 0; j < uYs.length; j++) {
      if (i === hiZ && tFanZU > 0.05) continue;
      g.line(
        [xZ + 22, zYs[i], xU - 22, uYs[j]],
        P.axis,
        1.1,
        intro * mix(0.28, 0.12, tPickZi),
        false,
        false,
      );
    }
  }

  // Active fan edges from highlighted z_i -> u_1..u_5 and u_1..u_5 -> J
  for (let j = 0; j < uYs.length; j++) {
    const pZ: Point = [xZ + 26, zYs[hiZ]];
    const pU: Point = [xU - 26, uYs[j]];
    const pUOut: Point = [xU + 26, uYs[j]];
    const pJ: Point = [xJ - 36, jY];

    // Sequential sweep highlight during "sums sensitivities across all n intermediate channels"
    const sweepCenter = tSumSweep * 5 - 0.5;
    const sweepBoost =
      tSumSweep > 0.01 && tSumSweep < 0.99
        ? Math.exp(-((j - sweepCenter) ** 2) / 0.55)
        : tSumSweep >= 0.99
          ? 0.45
          : 0;

    // z_i -> u_j cyan sensitivity curve
    const edgeT = ease((tFanZU - j * 0.09) / 0.55);
    if (edgeT > 0.005) {
      g.bezier(
        pZ,
        [mix(xZ, xU, 0.42), zYs[hiZ]],
        [mix(xZ, xU, 0.58), uYs[j]],
        pU,
        P.lightCyan,
        {
          st: mix(2.6, 4.0, sweepBoost),
          a: edgeT * mix(0.84, 1.0, sweepBoost),
          t: edgeT,
          arrow: true,
          glow: mix(8, 16, sweepBoost),
          main: true,
        },
      );
    }

    // u_j -> J golden sensitivity curve
    const baseUJ = intro * mix(0.28, 0.22, tPickZi);
    g.bezier(pUOut, [mix(xU, xJ, 0.45), uYs[j]], [mix(xU, xJ, 0.65), jY], pJ, P.gold, {
      st: 1.6,
      a: baseUJ,
      main: false,
    });
    const edgeGoldT = ease((tFanUJ - j * 0.09) / 0.55);
    if (edgeGoldT > 0.005) {
      g.bezier(pUOut, [mix(xU, xJ, 0.45), uYs[j]], [mix(xU, xJ, 0.65), jY], pJ, P.gold, {
        st: mix(2.6, 4.0, sweepBoost),
        a: edgeGoldT * mix(0.86, 1.0, sweepBoost),
        t: edgeGoldT,
        arrow: true,
        glow: mix(8, 16, sweepBoost),
        main: true,
      });
    }
  }

  // Edge weight annotations (cleanly placed on top edge j=0 so zero collisions!)
  if (tFanZU > 0.65) {
    const la = ease((tFanZU - 0.65) / 0.35);
    g.tex(`\\frac{\\partial \\textcolor{${P.lightCyan}}{g_j}}{\\partial \\textcolor{${P.cyan}}{z_i}}`, 645, 138, 28, 'formula', {
      a: la,
      write: 1,
    });
  }
  if (tFanUJ > 0.65) {
    const ra = ease((tFanUJ - 0.65) / 0.35);
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u_j}}`, 1275, 138, 28, 'formula', {
      a: ra,
      write: 1,
    });
  }

  // Left column nodes z_1..z_m
  const zTex = [{latex: 'z_1'}, {latex: 'z_i'}, {latex: '\\vdots'}, {latex: 'z_m'}];
  for (let i = 0; i < zYs.length; i++) {
    const isHi = i === hiZ;
    const nodeA = intro * (isHi ? 1 : mix(0.82, 0.32, tPickZi));
    drawRing(g, xZ, zYs[i], isHi ? mix(20, 25, tPickZi) : 18, P.cyan, {
      st: isHi ? 3.0 : 2.0,
      a: nodeA,
      glow: isHi ? 14 * tPickZi : 4,
      main: true,
    });
    drawGlowDot(g, xZ, zYs[i], isHi ? 11 : 7, P.cyan, {
      a: nodeA,
      glow: isHi ? 14 : 4,
      main: true,
    });
    g.tex(`\\textcolor{${P.cyan}}{${zTex[i].latex}}`, xZ - 54, zYs[i], isHi ? 28 : 23, 'formula', {
      a: nodeA,
      align: 'right',
      write: 1,
    });
  }

  // Center column nodes u_1..u_n
  const uTex = [{latex: 'u_1'}, {latex: 'u_2'}, {latex: 'u_j'}, {latex: '\\vdots'}, {latex: 'u_n'}];
  for (let j = 0; j < uYs.length; j++) {
    const uA = Math.max(intro * 0.48, tU);
    drawRing(g, xU, uYs[j], 20, P.green, {st: 2.4, a: uA, glow: 8, main: true});
    drawGlowDot(g, xU, uYs[j], 8.5, P.green, {a: uA, glow: 10, main: true});
    g.tex(`\\textcolor{${P.green}}{${uTex[j].latex}}`, xU, uYs[j] - 34, 22, 'formula', {
      a: uA * 0.92,
      write: 1,
    });
  }

  // Right scalar node J
  drawRing(g, xJ, jY, 34, P.gold, {st: 3.0, a: intro, glow: 14, main: true});
  drawGlowDot(g, xJ, jY, 13, P.gold, {a: intro, glow: 18, main: true});
  g.tex(`\\textcolor{${P.gold}}{J}`, xJ + 56, jY, 34, 'formula', {a: intro, align: 'left', write: 1});

  // Bottom Eq. 7.57 (single color-coded g.tex, written at 1550..1614)
  if (wEq757 > 0.005) {
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z_i}} = \\sum_{j=1}^{n} \\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u_j}} \\cdot \\frac{\\partial \\textcolor{${P.lightCyan}}{g_j}}{\\partial \\textcolor{${P.cyan}}{z_i}}`, 960, 780, 38, 'formula', {
      a: onAt(b, 1550, 24),
      write: wEq757,
      glow: 6,
    });
  }
}

// ===========================================================================
// s05 (#15) · transpose_jacobian_linear_map (2445f, stable=[1144, 2078])
// ===========================================================================
function transposeJacobianLinearMap(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tMorph = onAt(b, 690, 120); // smooth bipartite -> matrix morph (finishes 810 << 1144)
  const wEq758 = onAt(b, 920, 60); // finishes at 980 << 1144
  const tRowCol = onAt(b, 1340, 64);
  const wEntry = onAt(b, 1460, 56); // finishes at 1516 << 2078
  const tLinear = onAt(b, 1980, 160); // finishes at 2140, leaving 305f pure static!

  // Slight horizontal shift left when right linear-map panel enters
  const shiftX = mix(0, -140, onAt(b, 1860, 80));

  const outX = 315 + shiftX;
  const eqX = 415 + shiftX;
  const matX = 815 + shiftX;
  const inX = 1225 + shiftX;
  const midY = 488;

  // Sparse top labels
  safeText(g, 'Transpose Jacobian', 112, 92, 23, 'gloss', {color: P.lightCyan, a: intro * 0.85, align: 'left'});
  safeText(g, 'Linear Map', 1808, 92, 23, 'gloss', {
    color: P.gold,
    a: onAt(b, 1880, 48) * 0.9,
    align: 'right',
  });

  // Top center Eq. 7.58 (writes 920..980)
  if (wEq758 > 0.005) {
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}} = \\left(\\frac{\\partial \\textcolor{${P.lightCyan}}{g}}{\\partial \\textcolor{${P.cyan}}{z}}\\right)^{\\!\\top} \\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}}`, 960, 142, 38, 'formula', {
      a: onAt(b, 920, 24),
      write: wEq758,
      glow: 6,
    });
  }

  // Phase 1 -> Phase 2 smooth flying edges collapsing into the 4x5 matrix cells
  const rows = 4;
  const cols = 5;
  const cellW = 84;
  const cellH = 74;
  const gap = 10;
  const matW = cols * cellW + (cols - 1) * gap;
  const matH = rows * cellH + (rows - 1) * gap;
  const matX0 = matX - matW * 0.5;
  const matY0 = midY - matH * 0.5;

  if (tMorph < 0.99) {
    const fanA = intro * (1 - tMorph);
    for (let i = 0; i < rows; i++) {
      const zy = matY0 + i * (cellH + gap) + cellH * 0.5;
      for (let j = 0; j < cols; j++) {
        const uy = midY - 156 + j * 78;
        const cx = matX0 + j * (cellW + gap) + cellW * 0.5;
        const cy = zy;
        const p0x = mix(outX + 34, cx - 20, tMorph);
        const p0y = mix(zy, cy, tMorph);
        const p1x = mix(inX - 34, cx + 20, tMorph);
        const p1y = mix(uy, cy, tMorph);
        g.line([p0x, p0y, p1x, p1y], P.lightCyan, 1.8, fanA * 0.55, false, true);
      }
    }
  }

  // Output column vector dJ/dz (4 entries)
  drawColumnVector(g, outX, midY, rows, 54, 66, P.cyan, {
    a: intro,
    fillAlpha: 0.24,
    highlightIdx: 1,
    highlightColor: P.cyan,
    highlightA: tRowCol,
    glow: 6,
    main: true,
  });
  g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}`, outX, midY + 235, 28, 'formula', {
    a: intro,
    write: 1,
  });

  // Equals sign
  g.tex(`=`, eqX, midY, 38, 'formula', {a: tMorph, write: 1});

  // Transpose Jacobian matrix (4 x 5)
  const matInfo = drawMatrixGrid(g, matX, midY, rows, cols, cellW, cellH, P.blue, {
    a: Math.max(intro * 0.16, tMorph),
    gap,
    fillAlpha: 0.26,
    hiRow: 1,
    hiCol: 2,
    hiColor: P.gold,
    hiA: tRowCol,
    rowBarA: tRowCol,
    colBarA: tRowCol,
    rowBarColor: P.cyan,
    colBarColor: P.gold,
    glow: 6,
    main: true,
  });
  g.tex(`m \\times n`, matX, midY + 235, 24, 'formula', {color: P.lightCyan, a: tMorph * 0.9, write: 1});

  // Input column vector dJ/du (5 entries)
  drawColumnVector(g, inX, midY, cols, 54, 62, P.gold, {
    a: intro,
    fillAlpha: 0.28,
    highlightIdx: 2,
    highlightColor: P.gold,
    highlightA: tRowCol,
    glow: 8,
    main: true,
  });
  g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}}`, inX, midY + 235, 28, 'formula', {
    a: intro,
    write: 1,
  });

  // Cell (i, j) callout showing transpose order (partial g_j / partial z_i) — arches cleanly above dJ/du!
  if (wEntry > 0.005) {
    const hiPt = matInfo.cellCenter(1, 2);
    const callX = mix(1550, 1525, onAt(b, 1860, 80));
    const callY = 252;
    g.bezier([hiPt[0] + 18, hiPt[1] - 32], [hiPt[0] + 85, 228], [callX - 240, 235], [callX - 138, callY], P.gold, {
      st: 2.0,
      a: tRowCol * 0.85,
      t: tRowCol,
      dashed: true,
      glow: 6,
    });
    g.tex(`\\left(J_g^{\\top}\\right)_{ij} = \\frac{\\partial \\textcolor{${P.lightCyan}}{g_j}}{\\partial \\textcolor{${P.cyan}}{z_i}}`, callX, callY, 28, 'formula', {
      a: onAt(b, 1460, 24),
      write: wEntry,
    });
  }

  // --- Right Panel: Smooth 2D Linear Grid Transformation (for fixed z) ---
  const panelA = onAt(b, 1860, 56);
  if (panelA > 0.005) {
    const gCx = 1545;
    const gCy = 576;
    const half = 122;
    // Shear matrix smoothly interpolated from Identity -> A = [[1.02, 0.36], [-0.22, 0.90]]
    const a11 = mix(1, 1.02, tLinear);
    const a12 = mix(0, 0.36, tLinear);
    const a21 = mix(0, -0.22, tLinear);
    const a22 = mix(1, 0.9, tLinear);
    const mapPt = (u: number, v: number): Point => [
      gCx + (a11 * u + a12 * v) * half,
      gCy - (a21 * u + a22 * v) * half,
    ];

    // Background reference frame (generous clearance around full sheared parallelogram)
    g.rect([gCx - 208, gCy - 172, 416, 372], P.axis, 1.4, panelA * 0.45, true);

    // Transformed grid lines (parallel lines remain parallel!)
    for (let k = -2; k <= 2; k++) {
      const f = k / 2;
      const isAxis = k === 0;
      const pA = mapPt(f, -1);
      const pB = mapPt(f, 1);
      g.line([pA[0], pA[1], pB[0], pB[1]], isAxis ? P.white : P.lightCyan, isAxis ? 2.0 : 1.4, panelA * (isAxis ? 0.72 : 0.48));
      const qA = mapPt(-1, f);
      const qB = mapPt(1, f);
      g.line([qA[0], qA[1], qB[0], qB[1]], isAxis ? P.white : P.cyan, isAxis ? 2.0 : 1.4, panelA * (isAxis ? 0.72 : 0.48));
    }

    // Origin dot stays pinned at (gCx, gCy)
    drawGlowDot(g, gCx, gCy, 6, P.white, {a: panelA, glow: 8});
    // Sample vector v -> A v
    const tip = mapPt(0.68, 0.55);
    g.line([gCx, gCy, tip[0], tip[1]], P.gold, 3.2, panelA * 0.95, true, false, false, 10);
    safeText(g, 'Fixed z', gCx, gCy + 174, 21, 'gloss', {color: P.gloss, a: panelA * 0.88});
  }
}

// ===========================================================================
// s06 (#16) · markovian_forgetting_question (QUESTION #1, 2494f + 180f hold)
// stable=[1168, 2120] | KEEP (960, 831) COMPLETELY CLEAR! (all marks y <= 735)
// ===========================================================================
function markovianForgettingQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wEq = onAt(b, 120, 56); // finishes at 176 << 1168
  const tSpotLhs = onAt(b, 290, 36) * offAt(b, 430, 32);
  const tSpotJac = onAt(b, 500, 36) * offAt(b, 695, 32);
  const tSpotIn = onAt(b, 730, 36) * offAt(b, 875, 32);

  const tCurtain = onAt(b, 890, 64);
  const tDeepInit = onAt(b, 960, 64); // visible before stableFrame #1 = 1168
  const tSubdivide = onAt(b, 1340, 80); // subdivides f into f_1 -> f_2 -> f_3 -> ... -> J
  const tF1 = onAt(b, 1410, 40);
  const tF2 = onAt(b, 1470, 40);
  const tF3 = onAt(b, 1520, 40);
  const tDots = onAt(b, 1570, 40);
  const tFinalJ = onAt(b, 1650, 44);
  const tNoF = onAt(b, 1810, 56);
  const tAsk = onAt(b, 2040, 60); // settles by 2100 << 2120, completely static 2100..2494 + 180f hold!

  const midY = 425;
  const curtainX = 795;

  // --- LEFT OF CURTAIN: Local Island z -> g -> u + Eq. 7.58 ---
  // Eq. 7.58 above left island
  if (wEq > 0.005) {
    g.tex(
      `\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}} = \\left(\\frac{\\partial \\textcolor{${P.lightCyan}}{g}}{\\partial \\textcolor{${P.cyan}}{z}}\\right)^{\\!\\top} \\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}}`,
      440,
      192,
      36,
      'formula',
      {a: onAt(b, 120, 24), write: wEq, glow: mix(4, 10, tNoF)},
    );
  }
  // Ephemeral underlines synced to symbol inspection
  if (tSpotLhs > 0.01) g.line([255, 250, 338, 250], P.cyan, 3.2, tSpotLhs, false, false, false, 10);
  if (tSpotJac > 0.01) g.line([385, 250, 520, 250], P.lightCyan, 3.2, tSpotJac, false, false, false, 10);
  if (tSpotIn > 0.01) g.line([538, 250, 622, 250], P.gold, 3.2, tSpotIn, false, false, false, 10);

  // Local pipeline z -> g -> u
  drawColumnVector(g, 165, midY, 4, 42, 30, P.cyan, {a: intro, fillAlpha: 0.24, glow: 6, main: true});
  g.tex(`\\textcolor{${P.cyan}}{z}`, 165, midY + 128, 28, 'formula', {a: intro, write: 1});

  g.line([208, midY, 314, midY], P.cyan, 2.6, intro, true, true);
  drawModuleBox(g, 322, midY - 72, 146, 144, P.lightCyan, P.blue, {a: intro, glow: 10, main: true});
  g.tex(`\\textcolor{${P.lightCyan}}{g}`, 395, midY, 42, 'formula', {a: intro, write: 1});

  g.line([474, midY, 610, midY], P.green, 2.6, intro, true, true);
  drawColumnVector(g, 665, midY, 5, 42, 26, P.green, {a: intro, fillAlpha: 0.26, glow: 8, main: true});
  g.tex(`\\textcolor{${P.green}}{u}`, 665, midY + 128, 28, 'formula', {a: intro, write: 1});

  // Clean gold/coral annotation below Eq. 7.58 ("Why No f Here")
  if (tNoF > 0.005) {
    g.rect([230, 128, 420, 128], P.gold, 2.0, tNoF * 0.72, false, false, 10);
    safeText(g, 'Why No f Here', 440, 650, 26, 'anchor', {
      color: P.gold,
      a: tNoF,
      weight: 700,
    });
  }

  // --- LUMINOUS VERTICAL BOUNDARY CURTAIN at x = 795 ---
  const curA = Math.max(intro * 0.25, tCurtain);
  const curTop = mix(midY, 118, Math.max(0.4, tCurtain));
  const curBot = mix(midY, 712, Math.max(0.4, tCurtain));
  g.line([curtainX, curTop, curtainX, curBot], P.gold, 3.0, curA * 0.85, false, true, true, 12);
  g.line([curtainX, curTop, curtainX, curBot], P.lightCyan, 1.4, curA * 0.5, false, false);

  // --- RIGHT OF CURTAIN: Towering Deep Downstream Network f_1 -> f_2 -> f_3 -> ... -> J ---
  const rightBaseA = Math.max(intro * 0.28, tDeepInit);
  safeText(g, 'Deep Downstream f', 1320, 148, 26, 'anchor', {
    color: P.purple,
    a: rightBaseA * 0.92,
    weight: 700,
  });

  // Before subdivision (f < 1340), show single purple downstream block f -> J;
  // then smoothly crossfade into towering chain f_1 -> f_2 -> f_3 -> ... -> J!
  const [singleFA, chainFA] = crossfade(tSubdivide);
  if (singleFA > 0.01) {
    g.line([716, midY, 965, midY], P.purple, 2.6, rightBaseA * singleFA, true, true);
    drawModuleBox(g, 975, midY - 105, 390, 210, P.purple, P.magenta, {
      a: rightBaseA * singleFA,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.purple}}{f}`, 1170, midY, 52, 'formula', {a: rightBaseA * singleFA, write: 1});
    g.line([1372, midY, 1650, midY], P.gold, 2.8, rightBaseA * singleFA, true, true);
  }

  if (chainFA > 0.01) {
    const chainSpecs: {x: number; latex: string; col: string; col2: string; t: number}[] = [
      {x: 940, latex: 'f_1', col: P.purple, col2: P.magenta, t: Math.max(chainFA, tF1)},
      {x: 1135, latex: 'f_2', col: P.magenta, col2: P.purple, t: Math.max(chainFA * 0.4, tF2)},
      {x: 1330, latex: 'f_3', col: P.purple, col2: P.pink, t: Math.max(chainFA * 0.2, tF3)},
    ];
    g.line([716, midY, 870, midY], P.purple, 2.6, chainFA * tF1, true, true);
    for (let i = 0; i < chainSpecs.length; i++) {
      const m = chainSpecs[i];
      const ma = chainFA * m.t;
      if (ma <= 0.01) continue;
      drawModuleBox(g, m.x - 60, midY - 72, 120, 144, m.col, m.col2, {a: ma, glow: 10, main: true});
      g.tex(`\\textcolor{${m.col}}{${m.latex}}`, m.x, midY, 34, 'formula', {a: ma, write: 1});
      if (i < chainSpecs.length - 1) {
        g.line([m.x + 65, midY, chainSpecs[i + 1].x - 68, midY], P.magenta, 2.4, ma * chainSpecs[i + 1].t, true, false);
      }
    }
    if (tDots > 0.01) {
      g.line([1395, midY, 1468, midY], P.purple, 2.2, chainFA * tDots, false, false, true);
      g.tex(`\\cdots`, 1520, midY, 38, 'formula', {color: P.purple, a: chainFA * tDots, write: 1});
      g.line([1572, midY, 1652, midY], P.gold, 2.6, chainFA * Math.max(tDots * 0.4, tFinalJ), true, true);
    }
  }

  // Final scalar loss J at right edge
  const jA = Math.max(rightBaseA * singleFA, chainFA * Math.max(0.4, tFinalJ));
  drawRing(g, 1710, midY, 36, P.gold, {st: 3.0, a: jA, glow: 14, main: true});
  drawGlowDot(g, 1710, midY, 13, P.gold, {a: jA, glow: 18, main: true});
  g.tex(`\\textcolor{${P.gold}}{J}`, 1710, midY + 72, 32, 'formula', {a: jA, write: 1});

  // Subtle question brace beneath the downstream chain (y <= 670, far above y=831 countdown ring!)
  if (tAsk > 0.01) {
    g.path(
      [
        [875, 565],
        [875, 595],
        [1745, 595],
        [1745, 565],
      ],
      P.purple,
      2.0,
      tAsk * 0.72,
      false,
    );
    g.text('?', 1310, 650, 44, 'question', {color: P.gold, a: tAsk, weight: 700});
  }
}

// ===========================================================================
// s07 (#17) · markovian_chain_answer (2566f, stable=[1192, 2181])
// ===========================================================================
function markovianChainAnswer(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFunnel = onAt(b, 960, 120); // sweeps right-to-left, done at 1080 << 1192
  const tVecGlow = onAt(b, 1080, 56);
  const tForget = onAt(b, 1660, 130); // right network dissolves gracefully
  const wEq760 = onAt(b, 1920, 64); // finishes at 1984 << 2181
  const tLocalArc = onAt(b, 2020, 90); // finishes at 2110 << 2181, completely static after!

  const midY = 395;
  const curtainX = 835;
  const rightVis = mix(1, 0.14, tForget); // subtle forgotten ghost preserves balanced composition

  // Sparse top labels
  safeText(g, 'Markovian Property', 112, 92, 24, 'anchor', {
    color: P.gold,
    a: intro * 0.92,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Local g and z', 1808, 92, 24, 'anchor', {
    color: P.lightCyan,
    a: tForget * 0.92,
    align: 'right',
    weight: 700,
  });

  // --- LEFT: Local Island z -> g -> u ---
  drawColumnVector(g, 190, midY, 4, 44, 32, P.cyan, {
    a: intro,
    fillAlpha: mix(0.24, 0.34, tLocalArc),
    glow: mix(6, 14, tLocalArc),
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{z}`, 190, midY - 122, 28, 'formula', {a: intro, write: 1});

  g.line([236, midY, 354, midY], P.cyan, 2.8, intro, true, true);
  drawModuleBox(g, 362, midY - 76, 152, 152, P.lightCyan, P.blue, {
    a: intro,
    glow: mix(8, 16, tLocalArc),
    main: true,
  });
  g.tex(`\\textcolor{${P.lightCyan}}{g}`, 438, midY, 44, 'formula', {a: intro, write: 1});

  g.line([520, midY, 648, midY], P.green, 2.8, intro, true, true);
  drawColumnVector(g, 704, midY, 5, 44, 28, P.green, {a: intro, fillAlpha: 0.26, glow: 8, main: true});
  g.tex(`\\textcolor{${P.green}}{u}`, 704, midY - 126, 28, 'formula', {a: intro, write: 1});

  // --- RIGHT: Downstream Network f_1 -> f_2 -> f_3 -> ... -> J (fades to ghost on tForget) ---
  const chainSpecs = [
    {x: 1020, latex: 'f_1', col: P.purple, col2: P.magenta},
    {x: 1205, latex: 'f_2', col: P.magenta, col2: P.purple},
    {x: 1390, latex: 'f_3', col: P.purple, col2: P.pink},
  ];
  g.line([756, midY, 954, midY], P.purple, 2.4, intro * rightVis, true, true);
  for (let i = 0; i < chainSpecs.length; i++) {
    const m = chainSpecs[i];
    drawModuleBox(g, m.x - 56, midY - 68, 112, 136, m.col, m.col2, {
      a: intro * rightVis,
      glow: 8 * rightVis,
      main: true,
    });
    g.tex(`\\textcolor{${m.col}}{${m.latex}}`, m.x, midY, 32, 'formula', {a: intro * rightVis, write: 1});
    if (i < chainSpecs.length - 1) {
      g.line([m.x + 60, midY, chainSpecs[i + 1].x - 62, midY], P.magenta, 2.2, intro * rightVis, true, false);
    }
  }
  g.tex(`\\cdots`, 1545, midY, 36, 'formula', {color: P.purple, a: intro * rightVis, write: 1});
  g.line([1595, midY, 1672, midY], P.gold, 2.6, intro * rightVis, true, true);
  drawRing(g, 1728, midY, 34, P.gold, {st: 2.8, a: intro * rightVis, glow: 12 * rightVis, main: true});
  drawGlowDot(g, 1728, midY, 12, P.gold, {a: intro * rightVis, glow: 14 * rightVis, main: true});
  g.tex(`\\textcolor{${P.gold}}{J}`, 1728, midY + 68, 30, 'formula', {a: intro * rightVis, write: 1});

  // --- GOLDEN COMPRESSION FUNNEL (g.poly + boundary curves compressing entire f -> single dJ/du vector!) ---
  if (tFunnel > 0.005) {
    const funnelA = tFunnel * mix(0.88, 0.12, tForget);
    const leftX = mix(1720, curtainX + 18, tFunnel);
    const pts: Point[] = [
      [1728, midY - 125],
      [1728, midY + 125],
      [leftX, midY + 72],
      [leftX, midY - 72],
    ];
    g.poly(pts, {
      fill: P.gold,
      fill2: P.orange,
      line: P.gold,
      st: 2.2,
      a: funnelA,
      fillAlpha: 0.18,
      glow: 10 * (1 - tForget),
      main: true,
    });
    g.bezier([1728, midY - 125], [1360, midY - 115], [1080, midY - 78], [curtainX + 20, midY - 70], P.gold, {
      st: 2.6,
      a: funnelA,
      t: tFunnel,
      glow: 10,
    });
    g.bezier([1728, midY + 125], [1360, midY + 115], [1080, midY + 78], [curtainX + 20, midY + 70], P.gold, {
      st: 2.6,
      a: funnelA,
      t: tFunnel,
      glow: 10,
    });
  }

  // --- LUMINOUS BOUNDARY CURTAIN (cleanly segmented around dJ/du formula & vector!) ---
  g.line([curtainX, 118, curtainX, 154], P.gold, 3.0, intro * 0.85, false, true, true, 12);
  g.line([curtainX, 266, curtainX, 308], P.gold, 3.0, intro * 0.85, false, false, true, 12);
  g.line([curtainX, 488, curtainX, 620], P.gold, 3.0, intro * 0.85, false, true, true, 12);
  if (tVecGlow > 0.005) {
    drawColumnVector(g, curtainX, midY, 5, 36, 20, P.gold, {
      a: tVecGlow,
      fillAlpha: 0.44,
      glow: 16,
      main: true,
    });
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}}`, curtainX, 210, 34, 'formula', {
      a: tVecGlow,
      write: 1,
      glow: 8,
    });
  }

  // --- LOCAL BACKWARD COMPUTATION ARC (dJ/du -> through g, z -> dJ/dz) ---
  if (tLocalArc > 0.005) {
    g.bezier([curtainX - 30, midY + 86], [595, 610], [385, 610], [225, midY + 165], P.gold, {
      st: 3.4,
      a: tLocalArc,
      t: tLocalArc,
      arrow: true,
      glow: 12,
      main: true,
    });
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}`, 190, 588, 34, 'formula', {
      a: ease((tLocalArc - 0.5) / 0.5),
      write: 1,
      glow: 8,
    });
  }

  // --- BOTTOM CENTER: Eq. 7.60 (single color-coded g.tex, writes 1920..1984) ---
  if (wEq760 > 0.005) {
    g.tex(
      `\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}} \\;\\xrightarrow{\\;\\text{only }\\textcolor{${P.lightCyan}}{g},\\,\\textcolor{${P.cyan}}{z}\\;}\\; \\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}`,
      960,
      768,
      38,
      'formula',
      {a: onAt(b, 1920, 24), write: wEq760, glow: 6},
    );
  }
}

// ===========================================================================
// s08 (#18) · matrix_index_chain_rule (2558f, stable=[1216, 2174])
// ===========================================================================
function matrixIndexChainRule(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tUnfold = onAt(b, 680, 96); // 1D vector -> r x s 2D matrix (done 776 << 1216)
  const tFlatten = onAt(b, 1020, 64); // done 1084 << 1216
  const tCrossFlat = onAt(b, 1340, 64);
  const tCellFan = onAt(b, 1790, 96); // highlights z_{ik} and fires n=5 channels to u_1..u_5
  const wEq759 = onAt(b, 1920, 64); // finishes at 1984 << 2174, static after 2040!

  const matCx = 325;
  const matCy = 445;
  const xU = 890;
  const uYs = [195, 320, 445, 570, 695] as const;

  // Sparse top identifiers
  safeText(g, 'Matrix Input z', 112, 92, 24, 'anchor', {
    color: P.cyan,
    a: intro * 0.9,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eq. 7.59', 1808, 92, 24, 'gloss', {
    color: P.gold,
    a: onAt(b, 1520, 48) * 0.9,
    align: 'right',
  });

  // --- LEFT: 1D Vector Smoothly Unfolding into 4 x 4 Matrix z in R^{r x s} ---
  const rows = 4;
  const cols = 4;
  const cellW = 62;
  const cellH = 58;
  const gap = 8;
  const totalW = mix(cellW, cols * cellW + (cols - 1) * gap, tUnfold);
  const totalH = rows * cellH + (rows - 1) * gap;
  const x0 = matCx - totalW * 0.5;
  const y0 = matCy - totalH * 0.5;

  const hiR = 1;
  const hiC = 2;
  let hiCenter: Point = [matCx, matCy];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const colAlpha = c === 0 ? 1 : ease((tUnfold - (c - 1) * 0.16) / 0.55);
      if (colAlpha <= 0.01) continue;
      const rx = mix(matCx - cellW * 0.5, x0 + c * (cellW + gap), tUnfold);
      const ry = y0 + r * (cellH + gap);
      const isHi = r === hiR && c === hiC;
      if (isHi) hiCenter = [rx + cellW * 0.5, ry + cellH * 0.5];

      g.data([rx, ry, cellW, cellH], P.cyan, intro * colAlpha * 0.22);
      g.rect([rx, ry, cellW, cellH], P.cyan, 1.5, intro * colAlpha * 0.82, true);
      if (isHi && tCellFan > 0.01) {
        g.data([rx, ry, cellW, cellH], P.gold, tCellFan * 0.52, 12);
        g.rect([rx, ry, cellW, cellH], P.gold, 2.8, tCellFan, false, false, 12);
        g.tex(`z_{ik}`, rx + cellW * 0.5, ry + cellH * 0.5, 22, 'formula', {
          color: P.white,
          a: tCellFan,
          write: 1,
        });
      }
    }
  }
  drawBracket(g, x0 - 16, y0 - 10, y0 + totalH + 10, 'left', {color: P.cyan, st: 2.6, a: intro * 0.94, main: true});
  drawBracket(g, x0 + totalW + 16, y0 - 10, y0 + totalH + 10, 'right', {
    color: P.cyan,
    st: 2.6,
    a: intro * 0.94,
    main: true,
  });

  // Matrix dimension label
  const [vecLblA, matLblA] = phaseSwap(tUnfold);
  if (vecLblA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^{m}`, matCx, 685, 28, 'formula', {a: intro * vecLblA, write: 1});
  }
  if (matLblA > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^{r \\times s}`, matCx, 685, 28, 'formula', {a: matLblA, write: 1});
  }

  // --- CENTER: Intermediate vector nodes u_1..u_n ---
  const uTex = [{latex: 'u_1'}, {latex: 'u_2'}, {latex: 'u_j'}, {latex: '\\vdots'}, {latex: 'u_n'}];
  for (let j = 0; j < uYs.length; j++) {
    // Ambient faint connector from matrix right edge to u_j
    g.line([x0 + totalW + 24, matCy, xU - 28, uYs[j]], P.axis, 1.2, intro * mix(0.32, 0.14, tCellFan), false);

    // Direct highlighted fan from cell z_{ik} to every u_j
    const fanJ = ease((tCellFan - j * 0.08) / 0.6);
    if (fanJ > 0.01) {
      g.bezier(
        [hiCenter[0] + 32, hiCenter[1]],
        [mix(hiCenter[0], xU, 0.48), hiCenter[1]],
        [mix(hiCenter[0], xU, 0.58), uYs[j]],
        [xU - 28, uYs[j]],
        P.lightCyan,
        {
          st: 2.8,
          a: fanJ * 0.92,
          t: fanJ,
          arrow: true,
          glow: 10,
          main: true,
        },
      );
    }

    drawRing(g, xU, uYs[j], 21, P.green, {st: 2.4, a: intro, glow: 8, main: true});
    drawGlowDot(g, xU, uYs[j], 8.5, P.green, {a: intro, glow: 10, main: true});
    g.tex(`\\textcolor{${P.green}}{${uTex[j].latex}}`, xU + 46, uYs[j], 24, 'formula', {
      a: intro,
      align: 'left',
      write: 1,
    });
  }

  // --- RIGHT UPPER: Clean Eq. 7.59 Matrix-Index Chain Rule ---
  if (wEq759 > 0.005) {
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z_{ik}}} = \\sum_{j=1}^{n} \\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u_j}} \\cdot \\frac{\\partial \\textcolor{${P.lightCyan}}{g_j}}{\\partial \\textcolor{${P.cyan}}{z_{ik}}}`, 1445, 295, 36, 'formula', {
      a: onAt(b, 1920, 24),
      write: wEq759,
      glow: 6,
    });
    safeText(g, 'No Flattening Needed', 1445, 382, 23, 'anchor', {
      color: P.green,
      a: ease((wEq759 - 0.6) / 0.4) * 0.92,
      weight: 700,
    });
  }

  // --- RIGHT LOWER: Clumsy Flattened Vectorization Sketch (Gently Crossed Out) ---
  if (tFlatten > 0.005) {
    const flatDim = mix(1, 0.3, tCrossFlat);
    const fx0 = 1140;
    const fy = 615;
    const nFlat = 16;
    const sw = 36;
    const sh = 46;
    const sGap = 4;
    const fW = nFlat * sw + (nFlat - 1) * sGap;
    for (let k = 0; k < nFlat; k++) {
      const rx = fx0 + k * (sw + sGap);
      g.data([rx, fy - sh * 0.5, sw, sh], P.coral, tFlatten * flatDim * 0.22);
      g.rect([rx, fy - sh * 0.5, sw, sh], P.coral, 1.3, tFlatten * flatDim * 0.72, true);
    }
    safeText(g, 'Flattened Vector', fx0 + fW * 0.5, fy + 62, 22, 'gloss', {
      color: P.coral,
      a: tFlatten * flatDim * 0.9,
    });

    // Gentle coral cross-out
    if (tCrossFlat > 0.01) {
      g.line(
        [fx0 - 16, fy - 42, mix(fx0 - 16, fx0 + fW + 16, tCrossFlat), mix(fy - 42, fy + 42, tCrossFlat)],
        P.coral,
        3.6,
        tCrossFlat * 0.88,
        false,
        false,
        false,
        8,
      );
      g.line(
        [fx0 + fW + 16, fy - 42, mix(fx0 + fW + 16, fx0 - 16, tCrossFlat), mix(fy - 42, fy + 42, tCrossFlat)],
        P.coral,
        3.6,
        tCrossFlat * 0.88,
        false,
        false,
        false,
        8,
      );
    }
  }
}

// ===========================================================================
// s09 (#19) · backward_operator_definition (2688f, stable=[1258, 2285])
// ===========================================================================
function backwardOperatorDefinition(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const wBoxLabel = onAt(b, 670, 48); // finishes at 718 << 1258
  const tPortZ = onAt(b, 870, 48);
  const wEq761 = onAt(b, 1020, 60); // finishes at 1080 << 1258
  const tFlowIn = onAt(b, 1080, 72);
  const tFlowOut = onAt(b, 1140, 72); // finishes at 1212 << 1258
  const tGenV = onAt(b, 1410, 76); // smooth phaseSwap from dJ/du -> generic v in R^n
  const wEq762 = onAt(b, 1660, 64); // finishes at 1724 << 2285
  const wMapSig = onAt(b, 2360, 48); // starts after stableFrame #2 = 2285, finishes 2408 (280f static!)

  const boxCx = 960;
  const boxCy = 445;
  const boxW = 430;
  const boxH = 230;
  const leftVecX = 325;
  const rightVecX = 1595;

  // Sparse top identifiers
  safeText(g, 'Backward Operator', 112, 92, 24, 'anchor', {
    color: P.gold,
    a: intro * 0.9,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Eqs. 7.61–7.63', 1808, 92, 23, 'gloss', {
    color: P.gloss,
    a: onAt(b, 480, 48) * 0.88,
    align: 'right',
  });

  // --- TOP: Eq. 7.61 (writes 1020..1080) ---
  if (wEq761 > 0.005) {
    g.tex(
      `\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}} = \\textcolor{${P.gold}}{B}[\\textcolor{${P.lightCyan}}{g},\\,\\textcolor{${P.cyan}}{z}]\\!\\left(\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}}\\right)`,
      960,
      138,
      38,
      'formula',
      {a: onAt(b, 1020, 24), write: wEq761, glow: 6},
    );
  }

  // --- CENTER: Sleek Cyan-Gold Geometric Operator Box B[g, z] (NO g.glass!) ---
  const bx = boxCx - boxW * 0.5;
  const by = boxCy - boxH * 0.5;
  g.gradRect([bx, by, boxW, boxH], P.blue, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 2.2,
    a: intro * 0.16,
    glow: 6,
    main: true,
  });
  // Crisp double geometric border: outer cyan + inner gold
  g.rect([bx, by, boxW, boxH], P.cyan, 2.8, intro * 0.94, true, false, 12);
  g.rect([bx + 10, by + 10, boxW - 20, boxH - 20], P.gold, 1.8, intro * 0.78, false, false, 6);

  // Subtle internal matrix blueprint texture (fades cleanly behind B[g, z] notation)
  const innerMatA = intro * mix(0.45, 0.16, wBoxLabel);
  drawMatrixGrid(g, boxCx, boxCy, 3, 4, 38, 28, P.lightCyan, {
    a: innerMatA,
    gap: 6,
    fillAlpha: 0.14,
    main: false,
  });

  if (wBoxLabel > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{B}[\\textcolor{${P.lightCyan}}{g},\\,\\textcolor{${P.cyan}}{z}]`, boxCx, boxCy, 52, 'formula', {
      a: onAt(b, 670, 24),
      write: wBoxLabel,
      glow: 8,
    });
  }

  // Top local-value port: z evaluated at local input
  if (tPortZ > 0.005) {
    g.line([boxCx, by - 96, boxCx, by - 6], P.cyan, 2.6, tPortZ, true, true, true, 8);
    drawGlowDot(g, boxCx, by - 100, 7.5, P.cyan, {a: tPortZ, glow: 12, main: true});
    g.tex(`\\textcolor{${P.cyan}}{z}`, boxCx + 28, by - 84, 28, 'formula', {
      a: tPortZ,
      align: 'left',
      write: 1,
    });
  }
  // Subtle lower symmetry rule anchoring the equations band
  g.line([360, 682, 1560, 682], P.axis, 1.2, intro * 0.28, false, true, true);

  // --- RIGHT INPUT PORT: Upstream vector dJ/du -> generic v in R^n (Right-to-Left flow!) ---
  const inA = Math.max(intro * 0.35, tFlowIn);
  drawColumnVector(g, rightVecX, boxCy, 5, 48, 30, P.gold, {a: inA, fillAlpha: 0.3, glow: 10, main: true});
  g.line([rightVecX - 58, boxCy, bx + boxW + 14, boxCy], P.gold, 3.2, inA, true, true, false, 10);

  // --- LEFT OUTPUT PORT: Output vector dJ/dz -> B[g, z](v) in R^m ---
  const outA = Math.max(intro * 0.35, tFlowOut);
  drawColumnVector(g, leftVecX, boxCy, 4, 48, 36, P.cyan, {a: outA, fillAlpha: 0.28, glow: 10, main: true});
  g.line([bx - 12, boxCy, leftVecX + 58, boxCy], P.lightCyan, 3.2, outA, true, true, false, 10);

  // Clean mutually exclusive phaseSwap on port labels (dJ/du -> v, dJ/dz -> B[g, z](v))
  const [gradLblA, genLblA] = phaseSwap(tGenV);
  if (gradLblA > 0.01) {
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.green}}{u}}`, rightVecX, boxCy + 148, 30, 'formula', {
      a: inA * gradLblA,
      write: 1,
    });
    g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}`, leftVecX, boxCy + 148, 30, 'formula', {
      a: outA * gradLblA,
      write: 1,
    });
  }
  if (genLblA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{v} \\in \\mathbb{R}^{n}`, rightVecX, boxCy + 148, 30, 'formula', {
      a: genLblA,
      write: 1,
    });
    g.tex(
      `\\textcolor{${P.gold}}{B}[\\textcolor{${P.lightCyan}}{g},\\,\\textcolor{${P.cyan}}{z}](\\textcolor{${P.gold}}{v}) \\in \\mathbb{R}^{m}`,
      leftVecX,
      boxCy + 148,
      27,
      'formula',
      {a: genLblA, write: 1},
    );
  }

  // --- LINEAR MAP SIGNATURE DIRECTLY UNDER BOX (writes 2360..2408) ---
  if (wMapSig > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{B}[\\textcolor{${P.lightCyan}}{g},\\,\\textcolor{${P.cyan}}{z}] : \\mathbb{R}^{n} \\longrightarrow \\mathbb{R}^{m}`,
      boxCx,
      628,
      30,
      'formula',
      {a: onAt(b, 2360, 24), write: wMapSig, glow: 6},
    );
  }

  // --- BOTTOM: Eqs. 7.62 & 7.63 (correct sum upper bound n per sources.md erratum #2!) ---
  if (wEq762 > 0.005) {
    g.tex(`\\left(B[g,z](v)\\right)_i = \\sum_{j=1}^{n} \\frac{\\partial \\textcolor{${P.lightCyan}}{g_j}}{\\partial \\textcolor{${P.cyan}}{z_i}}\\,\\textcolor{${P.gold}}{v_j} \\quad\\Longleftrightarrow\\quad B[g,z](v) = \\left(\\frac{\\partial \\textcolor{${P.lightCyan}}{g}}{\\partial \\textcolor{${P.cyan}}{z}}\\right)^{\\!\\top}\\!\\textcolor{${P.gold}}{v}`, 960, 768, 32, 'formula', {
      a: onAt(b, 1660, 24),
      write: wEq762,
      glow: 4,
    });
  }
}

// ===========================================================================
// s10 (#20) · pytorch_module_abstraction (2316f, stable=[1078, 1969])
// ===========================================================================
function pytorchModuleAbstraction(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFwd = onAt(b, 720, 64); // finishes 784 << 1078
  const tBwd = onAt(b, 920, 64); // finishes 984 << 1078
  const tCacheDrop = onAt(b, 1480, 120); // saved input z glides down dashed conduit
  const tOutGrad = onAt(b, 1730, 84); // finishes 1814 << 1969
  const tCompose = onAt(b, 1900, 180); // 3 Lego modules glide together seamlessly, settles at 2080 (236f static!)

  // Sparse top identifiers
  safeText(g, 'Module Interface', 112, 92, 24, 'anchor', {
    color: P.lightCyan,
    a: intro * 0.92,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Forward & Backward', 1808, 92, 24, 'anchor', {
    color: P.gold,
    a: tBwd * 0.92,
    align: 'right',
    weight: 700,
  });

  // =========================================================================
  // LEFT STAGE (x=115..985): Dual-Track PyTorch Module Blueprint
  // =========================================================================
  const fwdY = 278;
  const bwdY = 602;
  const boxX = 420;
  const boxW = 280;
  const boxH = 128;
  const zTapX = 275;
  const rightPortX = 875;
  const leftPortX = 165;

  // Outer subtle module boundary outline
  g.rect([345, 165, 430, 560], P.axis, 1.4, intro * 0.48, true, true);
  safeText(g, 'PyTorch Module', 560, 142, 22, 'gloss', {color: P.gloss, a: intro * 0.85});

  // --- UPPER FORWARD TRACK: z -> g -> u ---
  const fA = Math.max(intro * 0.42, tFwd);
  g.line([leftPortX + 18, fwdY, boxX - 8, fwdY], P.cyan, 3.2, fA, true, true, false, 8 * tFwd);
  drawModuleBox(g, boxX, fwdY - boxH * 0.5, boxW, boxH, P.cyan, P.blue, {
    a: fA,
    glow: 12 * tFwd,
    main: true,
  });
  g.text('forward(z)', boxX + boxW * 0.5, fwdY - 12, 24, 'anchor', {
    color: P.lightCyan,
    a: fA,
    font: 'mono',
    weight: 700,
  });
  g.tex(`\\textcolor{${P.green}}{u} = \\textcolor{${P.lightCyan}}{g}(\\textcolor{${P.cyan}}{z})`, boxX + boxW * 0.5, fwdY + 26, 26, 'formula', {
    a: fA,
    write: 1,
  });
  g.line([boxX + boxW + 6, fwdY, rightPortX - 24, fwdY], P.green, 3.2, fA, true, true, false, 8 * tFwd);

  drawGlowDot(g, leftPortX, fwdY, 10, P.cyan, {a: fA, glow: 12, main: true});
  g.tex(`\\textcolor{${P.cyan}}{z}`, leftPortX, fwdY - 36, 28, 'formula', {a: fA, write: 1});
  drawGlowDot(g, rightPortX, fwdY, 10, P.green, {a: fA, glow: 12, main: true});
  g.tex(`\\textcolor{${P.green}}{u}`, rightPortX, fwdY - 36, 28, 'formula', {a: fA, write: 1});

  // --- VERTICAL DASHED CACHE LINE (Saved input z delivered to backward) ---
  const cacheLineA = Math.max(intro * 0.25, tCacheDrop);
  const dropEndY = mix(fwdY + 14, bwdY - 22, Math.max(0.28, tCacheDrop));
  g.line([zTapX, fwdY + 6, zTapX, dropEndY], P.cyan, 2.4, cacheLineA * 0.85, false, true, true, 8 * tCacheDrop);
  if (tCacheDrop > 0.01) {
    // Horizontal elbow into left/top-left port of B[g, z]
    const elbowT = ease((tCacheDrop - 0.65) / 0.35);
    if (elbowT > 0.01) {
      g.line([zTapX, bwdY - 22, mix(zTapX, boxX - 8, elbowT), bwdY - 22], P.cyan, 2.4, elbowT * 0.9, true, false, true, 8);
    }
    // Single eased traveling packet of saved z that settles cleanly at the tap elbow
    const pktY = mix(fwdY + 16, bwdY - 22, tCacheDrop);
    drawGlowDot(g, zTapX, pktY, 8.5, P.cyan, {a: tCacheDrop, glow: 14});
    safeText(g, 'saved z', zTapX - 18, (fwdY + bwdY) * 0.5, 21, 'gloss', {
      color: P.lightCyan,
      a: tCacheDrop * 0.94,
      align: 'right',
    });
  }

  // --- LOWER BACKWARD TRACK: v -> B[g, z] -> dJ/dz (Right-to-Left!) ---
  const bA = Math.max(intro * 0.32, tBwd);
  g.line([rightPortX - 18, bwdY, boxX + boxW + 10, bwdY], P.gold, 3.2, bA, true, true, false, 10 * tBwd);
  drawModuleBox(g, boxX, bwdY - boxH * 0.5, boxW, boxH, P.gold, P.orange, {
    a: bA,
    glow: 12 * tBwd,
    main: true,
  });
  g.text('backward(z, v)', boxX + boxW * 0.5, bwdY - 12, 23, 'anchor', {
    color: P.gold,
    a: bA,
    font: 'mono',
    weight: 700,
  });
  g.tex(`\\textcolor{${P.gold}}{B}[\\textcolor{${P.lightCyan}}{g},\\,\\textcolor{${P.cyan}}{z}](\\textcolor{${P.gold}}{v})`, boxX + boxW * 0.5, bwdY + 26, 26, 'formula', {
    a: bA,
    write: 1,
  });

  drawGlowDot(g, rightPortX, bwdY, 10, P.gold, {a: bA, glow: 14, main: true});
  g.tex(`\\textcolor{${P.gold}}{v}`, rightPortX, bwdY + 42, 28, 'formula', {a: bA, write: 1});

  const outRailA = Math.max(bA * 0.4, tOutGrad);
  g.line([boxX - 8, bwdY + 14, leftPortX + 20, bwdY + 14], P.lightCyan, 3.2, outRailA, true, true, false, 10 * tOutGrad);
  drawGlowDot(g, leftPortX, bwdY + 14, 10, P.lightCyan, {a: outRailA, glow: 14, main: true});
  g.tex(`\\frac{\\partial \\textcolor{${P.gold}}{J}}{\\partial \\textcolor{${P.cyan}}{z}}`, leftPortX, bwdY + 66, 28, 'formula', {
    a: outRailA,
    write: 1,
  });

  // =========================================================================
  // RIGHT STAGE (x=1055..1835): Seamless Modular Lego Composition (3 Modules!)
  // =========================================================================
  g.line([1015, 165, 1015, 735], P.axis, 1.4, intro * 0.42, false, false, true);

  const compVis = Math.max(intro * 0.42, onAt(b, 980, 56));
  const compBright = mix(0.55, 1.0, tCompose);
  safeText(g, 'Composable Modules', 1445, 142, 24, 'anchor', {
    color: P.white,
    a: compVis * compBright,
    weight: 700,
  });

  // Three differently colored modules slide smoothly together into a locked head-to-tail chain!
  const modW = 192;
  const modH = 385;
  const modTop = 250;
  const modGap = mix(54, 14, tCompose); // gaps tighten cleanly like Lego bricks!
  const totalChainW = 3 * modW + 2 * modGap;
  const chainStartX = 1445 - totalChainW * 0.5;
  const legoSpecs = [
    {latex: 'g_1', col: P.cyan, col2: P.blue},
    {latex: 'g_2', col: P.green, col2: P.lightCyan},
    {latex: 'g_3', col: P.purple, col2: P.magenta},
  ];
  const mFwdY = modTop + 92;
  const mBwdY = modTop + 292;

  for (let i = 0; i < legoSpecs.length; i++) {
    const sp = legoSpecs[i];
    const mx = chainStartX + i * (modW + modGap);
    const ma = compVis * compBright;

    // Module outer chassis
    g.gradRect([mx, modTop, modW, modH], sp.col, sp.col2, {
      dir: 'y',
      line: sp.col,
      st: 2.0,
      a: ma * 0.16,
      main: true,
    });
    g.rect([mx, modTop, modW, modH], sp.col, 2.4, ma * 0.92, true, false, 10 * tCompose);

    // Upper forward sub-block
    g.rect([mx + 18, mFwdY - 36, modW - 36, 72], sp.col, 1.8, ma * 0.85, false);
    g.tex(`\\textcolor{${sp.col}}{${sp.latex}}`, mx + modW * 0.5, mFwdY, 30, 'formula', {a: ma, write: 1});

    // Vertical dashed local z-cache inside each module
    g.line([mx + 42, mFwdY + 40, mx + 42, mBwdY - 40], sp.col, 1.8, ma * 0.72, true, false, true);

    // Lower backward sub-block
    g.rect([mx + 18, mBwdY - 36, modW - 36, 72], P.gold, 1.8, ma * 0.85, false);
    g.tex(`\\textcolor{${P.gold}}{B}[${sp.latex}]`, mx + modW * 0.5, mBwdY, 24, 'formula', {a: ma, write: 1});

    // Seamless inter-module connectors (forward right ->, backward <- left)
    if (i < legoSpecs.length - 1) {
      const xA = mx + modW;
      const xB = mx + modW + modGap;
      g.line([xA - 12, mFwdY, xB + 12, mFwdY], P.cyan, 2.8, ma, true, false, false, 8 * tCompose);
      g.line([xB + 12, mBwdY, xA - 12, mBwdY], P.gold, 2.8, ma, true, false, false, 8 * tCompose);
    }
  }

  // External entry/exit stubs on the 3-module Lego chain
  const cLeft = chainStartX;
  const cRight = chainStartX + totalChainW;
  g.line([cLeft - 46, mFwdY, cLeft + 10, mFwdY], P.cyan, 2.8, compVis * compBright, true, false);
  g.line([cRight - 10, mFwdY, cRight + 46, mFwdY], P.green, 2.8, compVis * compBright, true, false);
  g.line([cRight + 46, mBwdY, cRight - 10, mBwdY], P.gold, 2.8, compVis * compBright, true, false);
  g.line([cLeft + 10, mBwdY, cLeft - 46, mBwdY], P.lightCyan, 2.8, compVis * compBright, true, false);

  // Sparse direction tags below the Lego chain (y = 708 << 890)
  safeText(g, 'Forward Pass', 1445, 702, 21, 'gloss', {color: P.cyan, a: compVis * compBright * 0.88});
  safeText(g, 'Backward Pass', 1445, 738, 21, 'gloss', {color: P.gold, a: compVis * compBright * 0.88});
}

// ---------------------------------------------------------------------------
// Export Registry (Act 2 · Scenes s01..s10 = Lecture #11..#20)
// ---------------------------------------------------------------------------

const scenes: Record<string, Draw> = {
  scalar_derivative_shape_convention: scalarDerivativeShapeConvention,
  why_avoid_tensor_jacobians: whyAvoidTensorJacobians,
  two_stage_chain_setup: twoStageChainSetup,
  coordinate_chain_rule_sum: coordinateChainRuleSum,
  transpose_jacobian_linear_map: transposeJacobianLinearMap,
  markovian_forgetting_question: markovianForgettingQuestion,
  markovian_chain_answer: markovianChainAnswer,
  matrix_index_chain_rule: matrixIndexChainRule,
  backward_operator_definition: backwardOperatorDefinition,
  pytorch_module_abstraction: pytorchModuleAbstraction,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
