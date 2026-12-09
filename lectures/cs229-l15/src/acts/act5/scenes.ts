// CS229 Spring 2026 Lecture 15 · Act 5 (s41..s50):
// Matrix Form, Causal Masking, Multi-Head Attention & KV Caching (Ch. 17.3, Eqs. 17.19-17.27).
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero CJK, zero camera jitter,
// zero g.glass(), zero clutter, crisp 3D multi-head geometry & word-timed animations.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  drawBracket,
  drawCross,
  drawGlowDot,
  off,
  offAt,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';

type Draw = (g: Stage, b: Clock) => void;

// Explicit marker for LaTeX strings passed into g.tex(...) or TeX-only helper args.
const tex = (s: string): string => s;

// ---------------------------------------------------------------------------
// Deterministic data tables & shared True 3B1B v4 matrix/tensor primitives
// ---------------------------------------------------------------------------

// Representative 6x6 pre-softmax attention scores (Q K^T / c) for s42..s45
const SCORES_6X6: readonly (readonly number[])[] = [
  [1.4, -0.3, 0.8, 1.1, -0.5, 0.4],
  [0.6, 1.8, -0.4, 0.9, 1.3, -0.2],
  [0.9, 0.4, 2.1, 1.6, 0.7, 1.9],
  [-0.2, 1.1, 0.8, 1.7, -0.3, 1.2],
  [0.5, -0.4, 1.2, 0.6, 2.0, 0.9],
  [0.3, 0.8, -0.1, 1.3, 0.9, 2.2],
];

const SCORES_5X5: readonly (readonly number[])[] = [
  [1.4, 0.8, -0.3, 1.1, 0.6],
  [0.5, 1.7, 0.9, -0.2, 1.3],
  [0.9, 0.3, 2.0, 1.4, 0.7],
  [-0.1, 1.0, 0.8, 1.6, 1.2],
  [0.4, 0.6, 1.3, 0.9, 1.9],
];

function rowSoftmax(row: readonly number[], causalUpTo?: number): number[] {
  const vals = row.map((v, j) => (causalUpTo !== undefined && j > causalUpTo ? -Infinity : v));
  const mx = Math.max(...vals);
  const exps = vals.map(v => (v === -Infinity ? 0 : Math.exp(v - mx)));
  const s = exps.reduce((a, c) => a + c, 0) || 1;
  return exps.map(e => e / s);
}

const FULL_PROB_6X6 = SCORES_6X6.map(r => rowSoftmax(r));
const CAUSAL_PROB_5X5 = SCORES_5X5.map((r, i) => rowSoftmax(r, i));

function drawMatrixBrackets(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  a: number,
  {hook = 14, st = 2.6, glow = 0, pad = 10, main = true}: {
    hook?: number;
    st?: number;
    glow?: number;
    pad?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  drawBracket(g, x - pad, y - 4, y + h + 4, 'left', {color, st, a, hook, glow, main});
  drawBracket(g, x + w + pad, y - 4, y + h + 4, 'right', {color, st, a, hook, glow, main});
}

function drawRowBlock(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  color2: string,
  a: number,
  {
    cells = 4,
    line = color,
    st = 1.6,
    glow = 0,
    fillAlpha = 0.24,
    main = true,
  }: {
    cells?: number;
    line?: string;
    st?: number;
    glow?: number;
    fillAlpha?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  g.gradRect([x, y, w, h], color, color2, {dir: 'x', line, st, a: a * fillAlpha, glow: glow * 0.5, main});
  g.rect([x, y, w, h], line, st, a, main, false, glow);
  if (cells > 1) {
    for (let c = 1; c < cells; c++) {
      const cx = x + (w * c) / cells;
      g.line([cx, y + 2, cx, y + h - 2], line, 1, a * 0.32, false, false);
    }
  }
}

function drawDimTickH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  latex: string,
  color: string,
  a: number,
  labelBelow = true,
): void {
  if (a <= 0.005) return;
  g.line([x0, y, x1, y], color, 1.5, a * 0.72, false, false);
  g.line([x0, y - 6, x0, y + 6], color, 1.5, a * 0.72, false, false);
  g.line([x1, y - 6, x1, y + 6], color, 1.5, a * 0.72, false, false);
  g.tex(latex, (x0 + x1) * 0.5, labelBelow ? y + 26 : y - 24, 24, 'formula', {
    color,
    a: a * 0.92,
    write: 1,
  });
}

function drawDimTickV(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  latex: string,
  color: string,
  a: number,
  labelLeft = true,
): void {
  if (a <= 0.005) return;
  g.line([x, y0, x, y1], color, 1.5, a * 0.72, false, false);
  g.line([x - 6, y0, x + 6, y0], color, 1.5, a * 0.72, false, false);
  g.line([x - 6, y1, x + 6, y1], color, 1.5, a * 0.72, false, false);
  g.tex(latex, labelLeft ? x - 24 : x + 24, (y0 + y1) * 0.5, 25, 'formula', {
    color,
    a: a * 0.92,
    align: labelLeft ? 'right' : 'left',
    write: 1,
  });
}

// ===========================================================================
// s41 · Stacking Q, K, V into T x d_h Matrices (Eq. 17.19)
// ===========================================================================
const s41_stacking_qkv_matrices: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const clutterOut = offAt(b, 510, 44);
  const eqHint = on(b, 'eq19', 42);
  const rowsIn = on(b, 'rowVec', 44);
  const stackQ = on(b, 'stackQ', 68);
  const stackK = on(b, 'stackK', 64);
  const stackV = on(b, 'stackV', 64);
  const shiftRight = on(b, 'hin', 68);
  const hinIn = on(b, 'hin', 54, 14);
  const prodsIn = on(b, 'prods', 54);
  const eq19Write = on(b, 'prods', 54);

  // Phase 1: Cluttered scalar sums on the whiteboard dissolve away cleanly
  const clutterA = intro * clutterOut;
  if (clutterA > 0.005) {
    const clutterFormulas: readonly {latex: string; x: number; y: number; sz: number; col: string}[] = [
      {latex: 'q_1 = h_1 W^Q, \\quad k_1 = h_1 W^K, \\quad v_1 = h_1 W^V', x: 960, y: 255, sz: 31, col: P.gloss},
      {latex: 'q_2 = h_2 W^Q, \\quad k_2 = h_2 W^K, \\quad v_2 = h_2 W^V', x: 960, y: 340, sz: 31, col: P.axis},
      {latex: '\\alpha_{t,j} = \\frac{\\exp(q_t k_j^\\top / c)}{\\sum_{m=1}^{T} \\exp(q_t k_m^\\top / c)}', x: 960, y: 465, sz: 38, col: P.lightCyan},
      {latex: 'h_t^{\\mathrm{out}} = \\sum_{j=1}^{T} \\alpha_{t,j}\\, v_j \\quad (t = 1, \\dots, T)', x: 960, y: 595, sz: 36, col: P.white},
      {latex: 'q_T = h_T W^Q, \\quad k_T = h_T W^K, \\quad v_T = h_T W^V', x: 960, y: 700, sz: 31, col: P.axis},
    ];
    for (const item of clutterFormulas) {
      g.tex(item.latex, item.x, item.y, item.sz, 'formula', {color: item.col, a: clutterA * 0.88, write: 1});
    }
    g.rect([300, 190, 1320, 565], P.axis, 1.4, clutterA * 0.45, true, true);
  }

  // Top Equation 17.19 hero
  if (eq19Write > 0.005) {
    const eq19 = tex(`\\textcolor{${P.cyan}}{Q} = \\textcolor{${P.blue}}{H^{\\mathrm{in}}}\\textcolor{${P.cyan}}{W^Q}, \\qquad \\textcolor{${P.gold}}{K} = \\textcolor{${P.blue}}{H^{\\mathrm{in}}}\\textcolor{${P.gold}}{W^K}, \\qquad \\textcolor{${P.green}}{V} = \\textcolor{${P.blue}}{H^{\\mathrm{in}}}\\textcolor{${P.green}}{W^V}`);
    g.tex(eq19, 960, 88, 38, 'formula', {color: P.white, a: 1, write: eq19Write, glow: 6 * eq19Write});
  } else if (eqHint * off(b, 'prods', 28) > 0.005) {
    safeText(g, 'Matrix Algebra', 960, 88, 28, 'anchor', {
      color: P.gloss,
      a: eqHint * off(b, 'prods', 28) * 0.88,
    });
  }

  // Phase 2 & 3: Row vectors q_1..q_T, k_1..k_T, v_1..v_T magnetize into Q, K, V
  const T = 5;
  const rowH = 54;
  const scatteredGap = 28;
  const stackedGap = 4;

  const cols: readonly {
    sym: string;
    rowSym: string;
    color: string;
    color2: string;
    xMid: number;
    xFinal: number;
    stackT: number;
    revealDelay: number;
    wSym: string;
    prodT: number;
  }[] = [
    {
      sym: 'Q',
      rowSym: 'q',
      color: P.cyan,
      color2: P.blue,
      xMid: 340,
      xFinal: 1035,
      stackT: stackQ,
      revealDelay: 0,
      wSym: tex('W^Q'),
      prodT: onAt(b, 2286, 46),
    },
    {
      sym: 'K',
      rowSym: 'k',
      color: P.gold,
      color2: P.orange,
      xMid: 840,
      xFinal: 1295,
      stackT: stackK,
      revealDelay: 60,
      wSym: tex('W^K'),
      prodT: onAt(b, 2430, 46),
    },
    {
      sym: 'V',
      rowSym: 'v',
      color: P.green,
      color2: P.blue,
      xMid: 1340,
      xFinal: 1555,
      stackT: stackV,
      revealDelay: 120,
      wSym: tex('W^V'),
      prodT: onAt(b, 2580, 46),
    },
  ];

  // H^in input matrix on the left (Phase 3)
  const hinX = 140;
  const hinW = 240;
  const hinY0 = 285;
  const hinH = T * (rowH + stackedGap) - stackedGap;
  if (hinIn > 0.005) {
    for (let r = 0; r < T; r++) {
      const ry = hinY0 + r * (rowH + stackedGap);
      drawRowBlock(g, hinX, ry, hinW, rowH, P.blue, P.cyan, hinIn * 0.92, {
        cells: 6,
        line: P.lightCyan,
        st: 1.5,
        fillAlpha: 0.24,
        glow: 3 * prodsIn,
      });
      const rLab = r < T - 1 ? tex(`h_{${r + 1}}`) : tex('h_T');
      g.tex(rLab, hinX + hinW * 0.5, ry + rowH * 0.5, 24, 'formula', {
        color: P.white,
        a: hinIn * 0.9,
        write: 1,
      });
    }
    drawMatrixBrackets(g, hinX, hinY0, hinW, hinH, P.lightCyan, hinIn, {pad: 12});
    g.tex('H^{\\mathrm{in}}', hinX + hinW * 0.5, hinY0 - 44, 34, 'formula', {
      color: P.lightCyan,
      a: hinIn,
      write: 1,
    });
    drawDimTickV(g, hinX - 30, hinY0, hinY0 + hinH, 'T', P.gloss, hinIn, true);
    drawDimTickH(g, hinX, hinX + hinW, hinY0 + hinH + 26, 'd', P.gloss, hinIn, true);
  }

  // Projection weight blocks W^Q, W^K, W^V in the middle column (Phase 3)
  const wX = 560;
  const wW = 190;
  const wH = 122;
  const wYs = [225, 405, 585];
  if (prodsIn > 0.005) {
    cols.forEach((col, idx) => {
      const wy = wYs[idx];
      const glowW = 8 * col.prodT;
      drawRowBlock(g, wX, wy, wW, wH, col.color, col.color2, prodsIn * (0.72 + 0.28 * col.prodT), {
        cells: 3,
        line: col.color,
        st: 2.0,
        fillAlpha: 0.22 + 0.14 * col.prodT,
        glow: glowW,
      });
      g.tex(col.wSym, wX + wW * 0.5, wy + wH * 0.5 - 10, 32, 'formula', {
        color: col.color,
        a: prodsIn,
        write: 1,
      });
      g.tex('d \\times d_h', wX + wW * 0.5, wy + wH * 0.5 + 28, 21, 'formula', {
        color: P.gloss,
        a: prodsIn * 0.85,
        write: 1,
      });

      g.bezier(
        [hinX + hinW + 18, hinY0 + hinH * (0.25 + idx * 0.25)],
        [hinX + hinW + 90, hinY0 + hinH * (0.25 + idx * 0.25)],
        [wX - 75, wy + wH * 0.5],
        [wX - 10, wy + wH * 0.5],
        col.color,
        {st: 2.6, a: prodsIn * (0.45 + 0.55 * col.prodT), t: prodsIn, arrow: true, glow: 5 * col.prodT},
      );
    });
  }

  // Draw the three Q, K, V vector stacks / matrices
  cols.forEach((col, idx) => {
    const colIn = onAt(b, 792 + col.revealDelay, 42);
    if (colIn <= 0.005) return;
    const w = mix(240, 195, shiftRight);
    const x = mix(col.xMid, col.xFinal, shiftRight);
    const gap = mix(scatteredGap, stackedGap, col.stackT);
    const totalH = T * rowH + (T - 1) * gap;
    const cy = mix(485, 430, shiftRight);
    const y0 = cy - totalH * 0.5;

    for (let r = 0; r < T; r++) {
      const ry = y0 + r * (rowH + gap);
      const isHighlight = col.prodT > 0.1;
      drawRowBlock(g, x, ry, w, rowH, col.color, col.color2, colIn, {
        cells: 4,
        line: col.color,
        st: 1.6 + 0.5 * col.stackT,
        fillAlpha: 0.22 + 0.12 * col.stackT + 0.08 * col.prodT,
        glow: isHighlight ? 6 * col.prodT : 2 * col.stackT,
      });
      const rSub = r < T - 1 ? tex(`${col.rowSym}_{${r + 1}}`) : tex(`${col.rowSym}_{T}`);
      g.tex(rSub, x + w * 0.5, ry + rowH * 0.5, 24, 'formula', {
        color: P.white,
        a: colIn * 0.94,
        write: 1,
      });
    }

    drawMatrixBrackets(g, x, y0, w, totalH, col.color, colIn * col.stackT, {
      pad: 10,
      glow: 4 * col.prodT,
    });

    g.tex(col.sym, x + w * 0.5, y0 - 44, 36, 'formula', {
      color: col.color,
      a: colIn * col.stackT,
      write: 1,
      glow: 6 * col.prodT,
    });

    const unstackedLabelA = colIn * (1 - col.stackT) * (1 - shiftRight);
    if (unstackedLabelA > 0.01) {
      drawDimTickH(g, x, x + w, y0 - 18, tex('1 \\times d_h'), col.color, unstackedLabelA, false);
    }
    const stackedTickA = colIn * col.stackT;
    if (stackedTickA > 0.01) {
      drawDimTickH(g, x, x + w, y0 + totalH + 26, tex('d_h'), P.gloss, stackedTickA, true);
      if (idx === 0 || shiftRight < 0.5) {
        drawDimTickV(g, x - 28, y0, y0 + totalH, 'T', P.gloss, stackedTickA * (idx === 0 ? 1 : 1 - shiftRight), true);
      }
    }

    if (prodsIn > 0.005) {
      const wy = wYs[idx] + wH * 0.5;
      if (idx === 0) {
        // W^Q -> Q left edge (clean direct flow, zero crossing)
        g.bezier(
          [wX + wW + 10, wy],
          [wX + wW + 115, wy],
          [x - 105, y0 + 55],
          [x - 18, y0 + 55],
          col.color,
          {st: 2.6, a: prodsIn * (0.45 + 0.55 * col.prodT), t: prodsIn, arrow: true, glow: 6 * col.prodT},
        );
      } else if (idx === 1) {
        // W^K -> arches cleanly OVER Q into top of K (zero crossing over Q!)
        g.bezier(
          [wX + wW + 10, wy],
          [wX + wW + 150, 152],
          [x + w * 0.5 - 80, 152],
          [x + w * 0.5, y0 - 72],
          col.color,
          {st: 2.6, a: prodsIn * (0.45 + 0.55 * col.prodT), t: prodsIn, arrow: true, glow: 6 * col.prodT},
        );
      } else {
        // W^V -> sweeps cleanly UNDERNEATH Q and K into bottom of V (zero crossing!)
        g.bezier(
          [wX + wW + 10, wy],
          [wX + wW + 240, 748],
          [x + w * 0.5 - 120, 748],
          [x + w * 0.5, y0 + totalH + 62],
          col.color,
          {st: 2.6, a: prodsIn * (0.45 + 0.55 * col.prodT), t: prodsIn, arrow: true, glow: 6 * col.prodT},
        );
      }
    }
  });

  const stackLabelA = rowsIn * off(b, 'hin', 32) * (0.4 + 0.6 * stackQ);
  if (stackLabelA > 0.01) {
    safeText(g, 'Stacked Matrix Form', 960, 818, 25, 'anchor', {color: P.gloss, a: stackLabelA * 0.9});
  }
  if (prodsIn > 0.01) {
    safeText(g, 'Matrix Projections', 960, 818, 25, 'anchor', {color: P.gloss, a: prodsIn * 0.9});
  }
};

// ===========================================================================
// s42 · Parallel Matrix Attention & GPU Saturation (Eq. 17.20)
// ===========================================================================
const s42_matrix_attention_gpu_parallelism: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const eq20Write = on(b, 'eq20', 56);
  const geomT = on(b, 'geom', 48);
  const dotFocus = on(b, 'dotCell', 44) * off(b, 'softWave', 36);
  const softWave = on(b, 'softWave', 110);
  const mulV = on(b, 'mulV', 58);
  const gpuWave = on(b, 'gpuWave', 96);

  // Top Hero Equation 17.20
  if (eq20Write > 0.005) {
    const eq20 = tex(`\\textcolor{${P.purple}}{H^{\\mathrm{out}}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{\\textcolor{${P.cyan}}{Q}\\textcolor{${P.gold}}{K^\\top}}{c}\\right)\\textcolor{${P.green}}{V}`);
    g.tex(eq20, 960, 82, 40, 'formula', {color: P.white, a: 1, write: eq20Write, glow: 5 * eq20Write});
  } else {
    safeText(g, 'Parallel Matrix Form', 960, 82, 28, 'anchor', {
      color: P.gloss,
      a: intro * off(b, 'eq20', 26) * 0.85,
    });
  }

  const N = 6;
  const cell = 56;
  const gridS = N * cell; // 336
  const qX = 115;
  const qW = 160;
  const matX = 370;
  const matY = 345;
  const ktY = 175;
  const ktH = 110;
  const vX = 835;
  const vW = 160;
  const outX = 1130;
  const outW = 165;
  const gpuX = 1435;
  const gpuW = 360;

  const focusRow = 2;
  const focusCol = 4;

  // 1. Matrix Q (left)
  for (let r = 0; r < N; r++) {
    const ry = matY + r * cell;
    const isHi = r === focusRow ? dotFocus : 0;
    const dim = dotFocus > 0.05 && r !== focusRow ? mix(1, 0.42, dotFocus) : 1;
    drawRowBlock(g, qX, ry + 3, qW, cell - 6, P.cyan, P.blue, intro * dim, {
      cells: 4,
      line: P.cyan,
      st: 1.5 + 1.2 * isHi,
      fillAlpha: 0.22 + 0.34 * isHi,
      glow: 10 * isHi,
    });
  }
  drawMatrixBrackets(g, qX, matY, qW, gridS, P.cyan, intro, {pad: 10});
  g.tex('Q', qX + qW * 0.5, matY - 36, 34, 'formula', {color: P.cyan, a: intro, write: 1});
  drawDimTickH(g, qX, qX + qW, matY + gridS + 26, tex('T \\times d_h'), P.gloss, intro, true);

  // 2. Matrix K^T (above score grid, exact column alignment)
  for (let c = 0; c < N; c++) {
    const cx = matX + c * cell;
    const isHi = c === focusCol ? dotFocus : 0;
    const dim = dotFocus > 0.05 && c !== focusCol ? mix(1, 0.42, dotFocus) : 1;
    g.gradRect([cx + 3, ktY, cell - 6, ktH], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 1.5 + 1.2 * isHi,
      a: intro * dim * (0.22 + 0.36 * isHi),
      glow: 8 * isHi,
    });
    g.rect([cx + 3, ktY, cell - 6, ktH], P.gold, 1.5 + 1.0 * isHi, intro * dim, true, false, 8 * isHi);
  }
  drawMatrixBrackets(g, matX, ktY, gridS, ktH, P.gold, intro, {pad: 10});
  g.tex('K^\\top', matX - 54, ktY + ktH * 0.5, 32, 'formula', {
    color: P.gold,
    a: intro,
    align: 'right',
    write: 1,
  });

  // 3. Score Matrix Q K^T / c -> Row-Wise Softmax Matrix P
  const sweepX = mix(matX, matX + gridS, softWave);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = matX + c * cell;
      const cy = matY + r * cell;
      const rawScore = SCORES_6X6[r][c];
      const normRaw = clamp((rawScore + 0.6) / 2.9);
      const prob = FULL_PROB_6X6[r][c];
      const cellSoft = clamp((sweepX - cx) / (cell * 1.4));

      const isTarget = r === focusRow && c === focusCol;
      const isRowOrCol = r === focusRow || c === focusCol;
      const dimFactor = dotFocus > 0.05 && !isRowOrCol ? mix(1, 0.35, dotFocus) : 1;

      const rawA = intro * (0.16 + 0.48 * normRaw) * (1 - cellSoft) * dimFactor;
      const probA = intro * (0.14 + 0.78 * Math.sqrt(prob)) * cellSoft * dimFactor;

      if (rawA > 0.008) {
        g.data([cx + 3, cy + 3, cell - 6, cell - 6], rawScore > 1.0 ? P.cyan : P.blue, rawA);
      }
      if (probA > 0.008) {
        g.data([cx + 3, cy + 3, cell - 6, cell - 6], prob > 0.25 ? P.gold : P.lightCyan, probA);
        const barW = Math.max(4, (cell - 12) * clamp(prob * 2.3));
        g.data([cx + 6, cy + cell - 13, barW, 6], P.white, intro * cellSoft * 0.68 * dimFactor);
      }
      g.rect([cx + 3, cy + 3, cell - 6, cell - 6], P.axis, 1, intro * 0.45 * dimFactor, false);

      if (isTarget && dotFocus > 0.01) {
        g.rect([cx + 2, cy + 2, cell - 4, cell - 4], P.yellow, 3.0, dotFocus, false, false, 12);
      }
    }

    if (softWave > 0.65) {
      const sumA = ease((softWave - 0.65) / 0.35);
      g.tex('1', matX + gridS + 28, matY + r * cell + cell * 0.5, 20, 'number', {
        color: P.gold,
        a: sumA * 0.78,
        write: 1,
      });
    }
  }
  drawMatrixBrackets(g, matX, matY, gridS, gridS, P.white, intro * 0.85, {pad: 8});

  if (softWave > 0.02 && softWave < 0.98) {
    const waveA = Math.sin(softWave * Math.PI);
    g.line([sweepX, matY - 8, sweepX, matY + gridS + 8], P.gold, 4.0, waveA * 0.95, false, false, false, 14);
  }

  if (dotFocus > 0.01) {
    const ty = matY + focusRow * cell + cell * 0.5;
    const tx = matX + focusCol * cell + cell * 0.5;
    g.line([qX + qW + 14, ty, matX + focusCol * cell, ty], P.cyan, 2.4, dotFocus * 0.9, true, false, true, 8);
    g.line([tx, ktY + ktH + 10, tx, matY + focusRow * cell], P.gold, 2.4, dotFocus * 0.9, true, false, true, 8);
    const dotTex = tex(`\\textcolor{${P.cyan}}{q_i}\\textcolor{${P.gold}}{k_j^\\top}`);
    g.tex(dotTex, matX + gridS + 102, ktY + ktH * 0.5, 32, 'formula', {
      color: P.white,
      a: dotFocus,
      write: 1,
      glow: 8 * dotFocus,
    });
  }

  const [scoreLabA, softLabA] = phaseSwap(on(b, 'softWave', 56));
  if (scoreLabA > 0.01) {
    g.tex('Q K^\\top / c \\;\\;(T \\times T)', matX + gridS * 0.5, matY + gridS + 44, 26, 'formula', {
      color: P.lightCyan,
      a: intro * scoreLabA * (0.4 + 0.6 * geomT),
      write: 1,
    });
  }
  if (softLabA > 0.01) {
    safeText(g, 'Row-Wise Softmax', matX + gridS * 0.5, matY + gridS + 44, 24, 'anchor', {
      color: P.gold,
      a: softLabA,
    });
  }

  // 4. Value Matrix V
  const vAlpha = intro * (0.45 + 0.55 * mulV);
  for (let r = 0; r < N; r++) {
    const ry = matY + r * cell;
    const waveHit = clamp(gpuWave * 1.4 - r * 0.06);
    drawRowBlock(g, vX, ry + 3, vW, cell - 6, P.green, P.blue, vAlpha, {
      cells: 4,
      line: P.green,
      st: 1.6,
      fillAlpha: 0.24 + 0.24 * waveHit,
      glow: 8 * waveHit,
    });
  }
  drawMatrixBrackets(g, vX, matY, vW, gridS, P.green, vAlpha, {pad: 10});
  g.tex('V', vX + vW * 0.5, matY - 36, 34, 'formula', {color: P.green, a: vAlpha, write: 1});
  drawDimTickH(g, vX, vX + vW, matY + gridS + 26, tex('T \\times d_h'), P.gloss, vAlpha, true);

  g.tex('\\times', (matX + gridS + vX) * 0.5 + 8, matY + gridS * 0.5, 32, 'formula', {
    color: P.white,
    a: mulV * 0.88,
    write: 1,
  });

  // 5. Output Matrix H^out
  const outAlpha = intro * (0.28 + 0.72 * mulV);
  g.tex('=', (vX + vW + outX) * 0.5, matY + gridS * 0.5, 34, 'formula', {
    color: P.white,
    a: outAlpha,
    write: 1,
  });
  for (let r = 0; r < N; r++) {
    const ry = matY + r * cell;
    const rowWave = clamp(gpuWave * 1.35 - r * 0.04);
    drawRowBlock(g, outX, ry + 3, outW, cell - 6, P.purple, P.cyan, outAlpha, {
      cells: 4,
      line: P.purple,
      st: 1.7 + 0.6 * rowWave,
      fillAlpha: 0.22 + 0.34 * rowWave,
      glow: 10 * rowWave,
    });
  }
  drawMatrixBrackets(g, outX, matY, outW, gridS, P.purple, outAlpha, {pad: 10});
  g.tex('H^{\\mathrm{out}}', outX + outW * 0.5, matY - 36, 34, 'formula', {
    color: P.purple,
    a: outAlpha,
    write: 1,
  });
  drawDimTickH(g, outX, outX + outW, matY + gridS + 26, tex('T \\times d_h'), P.gloss, outAlpha, true);

  // 6. Right GPU Parallel Tensor-Core Array
  if (gpuWave > 0.01) {
    g.rect([gpuX, matY, gpuW, gridS], P.cyan, 2.0, gpuWave * 0.85, true, false, 6 * gpuWave);
    safeText(g, 'GPU Matrix Units', gpuX + gpuW * 0.5, matY - 36, 25, 'anchor', {
      color: P.lightCyan,
      a: gpuWave,
    });
    const tCols = 6;
    const tRows = 6;
    const pad = 16;
    const cw = (gpuW - pad * 2) / tCols;
    const ch = (gridS - pad * 2) / tRows;
    for (let r = 0; r < tRows; r++) {
      for (let c = 0; c < tCols; c++) {
        const lit = clamp(gpuWave * 1.4 - c * 0.05);
        const tx = gpuX + pad + c * cw + 3;
        const ty = matY + pad + r * ch + 3;
        g.gradRect([tx, ty, cw - 6, ch - 6], P.cyan, P.purple, {
          dir: 'x',
          line: P.lightCyan,
          st: 1,
          a: gpuWave * (0.25 + 0.65 * lit),
          glow: 4 * lit,
        });
      }
    }
    g.line([outX + outW + 24, matY + gridS * 0.5, gpuX - 18, matY + gridS * 0.5], P.cyan, 2.8, gpuWave, true, false, false, 8);
    safeText(g, 'All T Rows in Parallel', gpuX + gpuW * 0.5, matY + gridS + 44, 23, 'anchor', {
      color: P.cyan,
      a: gpuWave,
    });
  }
};

// ===========================================================================
// s43 · Question Scene #4: Future Leakage in Q K^T (holdFrames = 180)
// STRICT CLEARANCE: (880..1040, 770..885) MUST REMAIN 100% PURE BLACK!
// ===========================================================================
const s43_future_leakage_question: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const eqWrite = onAt(b, 60, 50);
  const rowFocus = on(b, 'rowT', 48);
  const keyLeak = on(b, 'leakK', 52);
  const valLeak = on(b, 'leakV', 58);
  const shatterT = on(b, 'shatter', 64);
  const askT = on(b, 'ask', 62);

  if (eqWrite > 0.005) {
    const eqTop = tex(`H^{\\mathrm{out}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{\\textcolor{${P.cyan}}{Q}\\textcolor{${P.gold}}{K^\\top}}{c}\\right)\\textcolor{${P.green}}{V}`);
    g.tex(eqTop, 960, 74, 36, 'formula', {color: P.white, a: mix(0.95, 0.72, rowFocus), write: eqWrite});
  }

  const N = 6;
  const cell = 72;
  const gridS = N * cell; // 432
  const matX = 215;
  const matY = 185; // bottom = 617
  const focusRow = 2;

  for (let c = 0; c < N; c++) {
    const cx = matX + c * cell + cell * 0.5;
    const isFuture = c > focusRow;
    const labColor = isFuture && keyLeak > 0.4 ? P.coral : P.gold;
    const sym = c < N - 1 ? tex(`k_{${c + 1}}`) : tex('k_T');
    g.tex(sym, cx, matY - 26, 24, 'formula', {
      color: labColor,
      a: intro * (0.65 + 0.35 * rowFocus),
      write: 1,
    });
  }

  for (let r = 0; r < N; r++) {
    const ry = matY + r * cell + cell * 0.5;
    const sym = r === focusRow ? tex('q_t') : r < N - 1 ? tex(`q_{${r + 1}}`) : tex('q_T');
    const isT = r === focusRow;
    g.tex(sym, matX - 28, ry, isT ? 28 : 23, 'formula', {
      color: isT ? P.cyan : P.gloss,
      a: intro * (isT ? 1 : mix(0.75, 0.42, rowFocus)),
      align: 'right',
      write: 1,
    });
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = matX + c * cell;
      const cy = matY + r * cell;
      const isRowT = r === focusRow;
      const isPast = c <= r;
      const isFuture = c > r;

      const neutralA = intro * (isRowT ? 0.25 : 0.14) * (1 - shatterT * (isFuture ? 0.8 : 0.4));
      if (neutralA > 0.008) {
        g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.blue, neutralA);
      }

      if (isRowT && isPast && rowFocus > 0.01) {
        g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.green, rowFocus * 0.62, 6 * rowFocus);
      }
      if (isRowT && isFuture && keyLeak > 0.01) {
        g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.coral, keyLeak * 0.78, 10 * keyLeak);
        g.line([cx + 12, cy + cell - 12, cx + cell - 12, cy + 12], P.yellow, 2.2, keyLeak * 0.82, false, false);
      }

      if (!isRowT && isFuture && shatterT > 0.01) {
        g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.coral, shatterT * 0.42);
      }
      if (!isRowT && isPast && shatterT > 0.01) {
        g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.green, shatterT * 0.24);
      }

      g.rect(
        [cx + 4, cy + 4, cell - 8, cell - 8],
        isRowT ? (isFuture && keyLeak > 0.3 ? P.coral : P.cyan) : P.axis,
        isRowT ? 2.0 : 1.0,
        intro * (isRowT ? 0.92 : 0.48),
        false,
      );
    }
  }
  drawMatrixBrackets(g, matX, matY, gridS, gridS, P.white, intro * 0.88, {pad: 10});

  if (askT > 0.01) {
    const xEnd = mix(matX, matX + gridS, askT);
    const yEnd = mix(matY, matY + gridS, askT);
    g.line([matX, matY, xEnd, yEnd], P.white, 3.0, askT * 0.92, false, false, true, 8);
  }

  // Value Matrix V
  const vX = 935;
  const vW = 195;
  for (let r = 0; r < N; r++) {
    const ry = matY + r * cell;
    const isPastV = r <= focusRow;
    const isLast = r === N - 1;
    const pastA = intro * (isPastV ? 0.88 : mix(0.88, 0.15, valLeak));
    const futA = !isPastV ? valLeak * (isLast ? 0.98 : 0.72) : 0;

    if (pastA > 0.01) {
      drawRowBlock(g, vX, ry + 5, vW, cell - 10, P.green, P.blue, pastA, {
        cells: 3,
        line: P.green,
        st: 1.6,
        fillAlpha: 0.24,
      });
    }
    if (futA > 0.01) {
      drawRowBlock(g, vX, ry + 5, vW, cell - 10, P.coral, P.orange, futA, {
        cells: 3,
        line: P.coral,
        st: isLast ? 2.6 : 1.8,
        fillAlpha: isLast ? 0.42 : 0.28,
        glow: isLast ? 12 * valLeak : 4 * valLeak,
      });
    }
    const vSym = r === N - 1 ? tex('v_T') : tex(`v_{${r + 1}}`);
    g.tex(vSym, vX + vW * 0.5, ry + cell * 0.5, 25, 'formula', {
      color: P.white,
      a: intro * 0.95,
      write: 1,
    });
  }
  drawMatrixBrackets(g, vX, matY, vW, gridS, P.green, intro * 0.9, {pad: 10});
  g.tex('V', vX + vW * 0.5, matY - 34, 34, 'formula', {color: P.green, a: intro, write: 1});

  // Output position u_t / h_t^{out} box on far right
  const outX = 1385;
  const outY = 315;
  const outW = 355;
  const outH = 110;
  drawRowBlock(g, outX, outY, outW, outH, P.purple, P.cyan, intro * 0.9, {
    cells: 1,
    line: valLeak > 0.4 ? P.coral : P.purple,
    st: 2.4,
    fillAlpha: 0.2,
    glow: 10 * valLeak,
  });
  g.tex('u_t \\;\\leftarrow\\; h_t^{\\mathrm{out}}', outX + outW * 0.5, outY + 40, 32, 'formula', {
    color: P.white,
    a: intro,
    write: 1,
  });
  g.tex('\\text{must depend only on } x_0, \\dots, x_{t-1}', outX + outW * 0.5, outY + 84, 21, 'formula', {
    color: P.green,
    a: shatterT,
    write: 1,
  });

  if (valLeak > 0.01) {
    const srcCellX = matX + (N - 1) * cell + cell;
    const srcCellY = matY + focusRow * cell + cell * 0.5;
    const vTY = matY + (N - 1) * cell + cell * 0.5;
    g.bezier(
      [srcCellX + 12, srcCellY],
      [srcCellX + 115, srcCellY + 10],
      [vX - 110, vTY],
      [vX - 16, vTY],
      P.coral,
      {st: 3.0, a: valLeak * 0.9, t: valLeak, arrow: true, dashed: true, glow: 8 * valLeak},
    );

    for (let r = focusRow + 1; r < N; r++) {
      const sy = matY + r * cell + cell * 0.5;
      const isLast = r === N - 1;
      g.bezier(
        [vX + vW + 18, sy],
        [vX + vW + 115, sy],
        [outX - 110, outY + outH * 0.5 + (r - 4) * 14],
        [outX - 10, outY + outH * 0.5 + (r - 4) * 14],
        P.coral,
        {
          st: isLast ? 3.8 : 2.2,
          a: valLeak * (isLast ? 0.98 : 0.65),
          t: valLeak,
          arrow: true,
          glow: isLast ? 12 * valLeak : 4 * valLeak,
        },
      );
    }

    const midPastY = matY + 1 * cell + cell * 0.5;
    g.bezier(
      [vX + vW + 18, midPastY],
      [vX + vW + 110, midPastY],
      [outX - 100, outY + 26],
      [outX - 10, outY + 26],
      P.green,
      {st: 2.6, a: rowFocus * 0.85, t: rowFocus, arrow: true},
    );
  }

  // Labels kept strictly clear of center bottom (880..1040, 770..885)
  if (rowFocus > 0.01) {
    safeText(g, 'Valid Past', 320, 680, 26, 'anchor', {color: P.green, a: rowFocus});
    g.tex('j \\le t', 440, 680, 26, 'formula', {color: P.green, a: rowFocus, align: 'left', write: 1});
  }
  if (keyLeak > 0.01) {
    safeText(g, 'Future Leakage', 1480, 520, 28, 'anchor', {color: P.coral, a: keyLeak, weight: 700});
    g.tex('j > t', 1650, 520, 27, 'formula', {color: P.coral, a: keyLeak, align: 'left', write: 1});
  }
  if (askT > 0.01) {
    g.tex('\\text{Block } j > t \\text{ in one parallel pass?}', 1555, 625, 25, 'question', {
      color: P.gold,
      a: askT,
      write: 1,
      glow: 6 * askT,
    });
  }
};

// ===========================================================================
// s44 · Causal Mask M with -infinity & Row-Wise Softmax Renormalization (Eq. 17.21)
// ===========================================================================
const s44_causal_mask_minus_infinity: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const eq21Write = on(b, 'eq21', 56);
  const maskIn = on(b, 'maskIntro', 46);
  const lowerT = on(b, 'lowerZero', 52);
  const upperT = on(b, 'upperInf', 54);
  const addT = on(b, 'addMask', 56);
  const expT = on(b, 'expZero', 66);
  const renormT = on(b, 'renorm', 64);

  if (eq21Write > 0.005) {
    const eq21 = tex(`H^{\\mathrm{out}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{\\textcolor{${P.cyan}}{Q}\\textcolor{${P.gold}}{K^\\top}}{c} + \\textcolor{${P.coral}}{M}\\right)\\textcolor{${P.green}}{V}`);
    g.tex(eq21, 960, 82, 40, 'formula', {color: P.white, a: 1, write: eq21Write, glow: 5 * eq21Write});
  }

  const N = 5;
  const cell = 75;
  const gridS = N * cell; // 375
  const y0 = 240;
  const xL = 120;
  const xM = 685;
  const xR = 1295;

  // 1. Left Matrix: Raw Logits Q K^T / c
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = xL + c * cell;
      const cy = y0 + r * cell;
      const sc = SCORES_5X5[r][c];
      const norm = clamp((sc + 0.5) / 2.6);
      g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.blue, intro * (0.16 + 0.34 * norm));
      g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.axis, 1.1, intro * 0.55, false);
      g.text(sc.toFixed(1), cx + cell * 0.5, cy + cell * 0.5, 22, 'number', {
        color: P.white,
        a: intro * 0.88,
      });
    }
  }
  drawMatrixBrackets(g, xL, y0, gridS, gridS, P.cyan, intro, {pad: 10});
  g.tex('Q K^\\top / c', xL + gridS * 0.5, y0 - 38, 30, 'formula', {color: P.cyan, a: intro, write: 1});

  g.tex('+', (xL + gridS + xM) * 0.5, y0 + gridS * 0.5, 42, 'formula', {
    color: P.white,
    a: intro * (0.35 + 0.65 * maskIn),
    write: 1,
  });

  // 2. Center Matrix: Causal Mask M
  const mAlpha = intro * (0.35 + 0.65 * maskIn);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = xM + c * cell;
      const cy = y0 + r * cell;
      const isUpper = c > r;

      if (!isUpper) {
        g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.green, mAlpha * (0.14 + 0.24 * lowerT));
        g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.green, 1.3 + 0.6 * lowerT, mAlpha * (0.45 + 0.45 * lowerT), false);
        g.text('0', cx + cell * 0.5, cy + cell * 0.5, 25, 'number', {
          color: P.green,
          a: mAlpha * (0.35 + 0.65 * lowerT),
          weight: 700,
        });
      } else {
        g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.coral, mAlpha * (0.12 + 0.36 * upperT), 4 * upperT);
        g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.coral, 1.4 + 0.8 * upperT, mAlpha * (0.4 + 0.55 * upperT), false);
        g.tex('-\\infty', cx + cell * 0.5, cy + cell * 0.5, 24, 'formula', {
          color: P.coral,
          a: mAlpha * upperT,
          write: 1,
        });
      }
    }
  }
  drawMatrixBrackets(g, xM, y0, gridS, gridS, P.coral, mAlpha, {pad: 10, glow: 5 * upperT});
  g.tex('M', xM + gridS * 0.5, y0 - 38, 34, 'formula', {color: P.coral, a: mAlpha, write: 1});
  safeText(g, 'Causal Mask', xM + gridS * 0.5, y0 + gridS + 42, 24, 'anchor', {
    color: P.gloss,
    a: mAlpha,
  });

  if (lowerT > 0.01) {
    const mLow = tex(`M_{t,j} = \\textcolor{${P.green}}{0} \\;\\;(j \\le t)`);
    g.tex(mLow, xL + gridS * 0.5, y0 + gridS + 90, 26, 'formula', {color: P.white, a: lowerT, write: 1});
  }
  if (upperT > 0.01) {
    const mHi = tex(`M_{t,j} = \\textcolor{${P.coral}}{-\\infty} \\;\\;(j > t)`);
    g.tex(mHi, xM + gridS * 0.5, y0 + gridS + 90, 26, 'formula', {color: P.white, a: upperT, write: 1});
  }

  const arrowA = addT;
  if (arrowA > 0.01) {
    g.line([xM + gridS + 26, y0 + gridS * 0.5, xR - 26, y0 + gridS * 0.5], P.gold, 3.0, arrowA, true, false, false, 8 * expT);
    safeText(g, 'softmax', (xM + gridS + xR) * 0.5, y0 + gridS * 0.5 - 28, 22, 'anchor', {
      color: P.gold,
      a: arrowA,
    });
    if (expT > 0.01) {
      g.tex('e^{-\\infty} = 0', (xM + gridS + xR) * 0.5, y0 + gridS * 0.5 + 38, 26, 'formula', {
        color: P.yellow,
        a: expT,
        write: 1,
        glow: 8 * expT,
      });
    }
  }

  // 3. Right Matrix: Combined Logits -> Exact Zero Upper Triangle + Renormalized Lower Triangle
  const rAlpha = intro * (0.25 + 0.75 * addT);
  const sweepY = mix(y0, y0 + gridS, expT);
  for (let r = 0; r < N; r++) {
    const rowDone = clamp((sweepY - (y0 + r * cell)) / (cell * 1.1));
    for (let c = 0; c < N; c++) {
      const cx = xR + c * cell;
      const cy = y0 + r * cell;
      const isUpper = c > r;
      const prob = CAUSAL_PROB_5X5[r][c];

      if (isUpper) {
        const preA = rAlpha * (1 - rowDone);
        const postA = rAlpha * rowDone;
        if (preA > 0.01) {
          g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.coral, preA * 0.42);
          g.tex('-\\infty', cx + cell * 0.5, cy + cell * 0.5, 23, 'formula', {
            color: P.coral,
            a: preA,
            write: 1,
          });
        }
        if (postA > 0.01) {
          g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.axis, 1.0, postA * 0.35, false);
          g.text('0', cx + cell * 0.5, cy + cell * 0.5, 22, 'number', {
            color: P.axis,
            a: postA * 0.65,
          });
        }
      } else {
        const preA = rAlpha * (1 - rowDone);
        const postA = rAlpha * rowDone;
        if (preA > 0.01) {
          g.data([cx + 4, cy + 4, cell - 8, cell - 8], P.cyan, preA * 0.34);
          g.text(SCORES_5X5[r][c].toFixed(1), cx + cell * 0.5, cy + cell * 0.5, 21, 'number', {
            color: P.white,
            a: preA * 0.85,
          });
        }
        if (postA > 0.01) {
          const fillCol = prob > 0.45 ? P.gold : P.cyan;
          g.data([cx + 4, cy + 4, cell - 8, cell - 8], fillCol, postA * (0.24 + 0.62 * prob), 6 * renormT * prob);
          g.text(prob.toFixed(2), cx + cell * 0.5, cy + cell * 0.5, 21, 'number', {
            color: P.white,
            a: postA * 0.96,
            weight: 700,
          });
        }
        g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.lightCyan, 1.3, rAlpha * 0.62, false);
      }
    }

    if (renormT > 0.01) {
      g.tex('\\Sigma = 1', xR + gridS + 34, y0 + r * cell + cell * 0.5, 23, 'formula', {
        color: P.gold,
        a: renormT * 0.92,
        align: 'left',
        write: 1,
      });
    }
  }
  drawMatrixBrackets(g, xR, y0, gridS, gridS, P.gold, rAlpha, {pad: 10});
  g.tex('P = \\mathrm{softmax}_{\\mathrm{row}}(\\cdot)', xR + gridS * 0.5, y0 - 38, 28, 'formula', {
    color: P.gold,
    a: rAlpha,
    write: 1,
  });

  if (expT > 0.02 && expT < 0.98) {
    const la = Math.sin(expT * Math.PI);
    g.line([xR - 14, sweepY, xR + gridS + 14, sweepY], P.yellow, 3.6, la, false, false, false, 14);
  }

  if (renormT > 0.01) {
    safeText(g, 'Renormalized Rows', xR + gridS * 0.5, y0 + gridS + 42, 24, 'anchor', {
      color: P.gold,
      a: renormT,
    });
  }
};

// ===========================================================================
// s45 · Parallel Training & Causal Validity (Eq. 17.24) + Padding/Block Inset
// ===========================================================================
const s45_parallel_train_causal_valid: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const eq24Write = on(b, 'eq24', 56);
  const scanPhase = on(b, 'scan1', 360);
  const parallelAll = on(b, 'parallelLoss', 68);
  const insetIn = on(b, 'padding', 56);

  if (eq24Write > 0.005) {
    const eq24 = tex(`\\textcolor{${P.purple}}{h_t^{\\mathrm{out}}} = \\sum_{j=1}^{\\textcolor{${P.gold}}{t}} \\textcolor{${P.cyan}}{p_{t,j}}\\,\\textcolor{${P.green}}{v_j} \\qquad (p_{t,j} = 0 \\;\\;\\forall\\, j > t)`);
    g.tex(eq24, 960, 82, 38, 'formula', {color: P.white, a: 1, write: eq24Write, glow: 5 * eq24Write});
  }

  const activeRowFloat = mix(0, 4, scanPhase);

  const N = 5;
  const cell = 76;
  const gridS = N * cell; // 380
  const y0 = 225;
  const pX = 110;
  const vX = 580;
  const vW = 165;
  const hX = 855;
  const hW = 180;
  const lossX = 1145;
  const lossW = 215;

  // 1. Lower-triangular probability matrix P (5x5)
  for (let r = 0; r < N; r++) {
    const scanFocus = Math.exp(-Math.pow((r - activeRowFloat) * 1.45, 2));
    const rowActivity = mix(mix(0.35, 1.0, scanFocus), 1.0, parallelAll);

    for (let c = 0; c < N; c++) {
      const cx = pX + c * cell;
      const cy = y0 + r * cell;
      const isUpper = c > r;
      if (isUpper) {
        g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.axis, 1, intro * 0.25, false);
        g.text('0', cx + cell * 0.5, cy + cell * 0.5, 20, 'number', {
          color: P.axis,
          a: intro * 0.42,
        });
      } else {
        const prob = CAUSAL_PROB_5X5[r][c];
        g.data(
          [cx + 4, cy + 4, cell - 8, cell - 8],
          c === r ? P.gold : P.cyan,
          intro * rowActivity * (0.28 + 0.62 * prob),
          8 * rowActivity * prob,
        );
        g.rect([cx + 4, cy + 4, cell - 8, cell - 8], P.lightCyan, 1.2 + 0.8 * rowActivity, intro * rowActivity, false);
        g.text(prob.toFixed(2), cx + cell * 0.5, cy + cell * 0.5, 20, 'number', {
          color: P.white,
          a: intro * rowActivity,
        });
      }
    }
    g.tex(`t=${r + 1}`, pX - 24, y0 + r * cell + cell * 0.5, 21, 'formula', {
      color: rowActivity > 0.7 ? P.gold : P.gloss,
      a: intro * (0.5 + 0.5 * rowActivity),
      align: 'right',
      write: 1,
    });
  }
  drawMatrixBrackets(g, pX, y0, gridS, gridS, P.cyan, intro, {pad: 10});
  g.tex('P_{\\mathrm{causal}}', pX + gridS * 0.5, y0 - 38, 30, 'formula', {
    color: P.cyan,
    a: intro,
    write: 1,
  });

  // 2. Value matrix V
  for (let r = 0; r < N; r++) {
    const ry = y0 + r * cell;
    const visibleToActive = mix(clamp(activeRowFloat - r + 1), 1.0, parallelAll);
    drawRowBlock(g, vX, ry + 5, vW, cell - 10, P.green, P.blue, intro * (0.28 + 0.72 * visibleToActive), {
      cells: 3,
      line: P.green,
      st: 1.6,
      fillAlpha: 0.25 + 0.2 * visibleToActive,
      glow: 6 * visibleToActive,
    });
    g.tex(`v_{${r + 1}}`, vX + vW * 0.5, ry + cell * 0.5, 24, 'formula', {
      color: P.white,
      a: intro * (0.4 + 0.6 * visibleToActive),
      write: 1,
    });
  }
  drawMatrixBrackets(g, vX, y0, vW, gridS, P.green, intro, {pad: 10});
  g.tex('V', vX + vW * 0.5, y0 - 38, 32, 'formula', {color: P.green, a: intro, write: 1});
  g.tex('\\times', (pX + gridS + vX) * 0.5, y0 + gridS * 0.5, 32, 'formula', {color: P.white, a: intro * 0.8, write: 1});

  // 3. Output H^out & Parallel Cross-Entropy Losses L_1..L_T
  g.tex('=', (vX + vW + hX) * 0.5, y0 + gridS * 0.5, 32, 'formula', {color: P.white, a: intro * 0.8, write: 1});
  for (let r = 0; r < N; r++) {
    const ry = y0 + r * cell;
    const scanFocus = Math.exp(-Math.pow((r - activeRowFloat) * 1.45, 2));
    const rowAct = mix(mix(0.35, 1.0, scanFocus), 1.0, parallelAll);

    drawRowBlock(g, hX, ry + 5, hW, cell - 10, P.purple, P.cyan, intro * rowAct, {
      cells: 3,
      line: P.purple,
      st: 1.8,
      fillAlpha: 0.24 + 0.26 * rowAct,
      glow: 8 * rowAct,
    });
    g.tex(`h_{${r + 1}}^{\\mathrm{out}}`, hX + hW * 0.5, ry + cell * 0.5, 23, 'formula', {
      color: P.white,
      a: intro * rowAct,
      write: 1,
    });

    const lossA = intro * (0.26 + 0.74 * parallelAll);
    if (lossA > 0.01) {
      g.line(
        [hX + hW + 16, ry + cell * 0.5, lossX - 10, ry + cell * 0.5],
        P.gold,
        2.5,
        lossA * (0.4 + 0.6 * parallelAll),
        true,
        false,
        false,
        6 * parallelAll,
      );
      drawRowBlock(g, lossX, ry + 8, lossW, cell - 16, P.gold, P.orange, lossA, {
        cells: 1,
        line: P.gold,
        st: 1.8,
        fillAlpha: 0.14 + 0.14 * parallelAll,
        glow: 6 * parallelAll,
      });
      g.tex(`\\mathcal{L}_{${r + 1}}(x_{${r + 1}})`, lossX + lossW * 0.5, ry + cell * 0.5, 23, 'formula', {
        color: P.gold,
        a: lossA,
        write: 1,
      });
    }
  }
  drawMatrixBrackets(g, hX, y0, hW, gridS, P.purple, intro, {pad: 10});
  g.tex('H^{\\mathrm{out}}', hX + hW * 0.5, y0 - 38, 32, 'formula', {color: P.purple, a: intro, write: 1});
  safeText(g, 'Parallel Losses', lossX + lossW * 0.5, y0 - 38, 25, 'anchor', {
    color: P.gold,
    a: intro * (0.35 + 0.65 * parallelAll),
  });

  // 4. Far-Right Mini Inset: Padding Mask & Block Mask variants
  if (insetIn > 0.01) {
    const inX = 1480;
    const mSize = 152;
    const drawMini = (mx: number, my: number, title: string, cellCol: (r: number, c: number) => string) => {
      const n = 4;
      const cs = mSize / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const col = cellCol(r, c);
          g.data([mx + c * cs + 2, my + r * cs + 2, cs - 4, cs - 4], col, insetIn * (col === P.coral ? 0.45 : 0.65));
          g.rect([mx + c * cs + 2, my + r * cs + 2, cs - 4, cs - 4], P.axis, 0.9, insetIn * 0.5, false);
        }
      }
      g.rect([mx - 4, my - 4, mSize + 8, mSize + 8], P.gloss, 1.4, insetIn * 0.75, true);
      safeText(g, title, mx + mSize * 0.5, my - 24, 21, 'anchor', {color: P.gloss, a: insetIn});
    };

    drawMini(inX + 80, 235, 'Padding Mask', (r, c) => (c === 3 || c > r ? P.coral : P.cyan));
    drawMini(inX + 80, 465, 'Block Mask', (r, c) => {
      const sameBlock = (r < 2 && c < 2) || (r >= 2 && c >= 2);
      return sameBlock && c <= r ? P.green : P.coral;
    });
  }

  safeText(g, 'Zero Future Leakage', pX + gridS * 0.5, y0 + gridS + 60, 24, 'anchor', {
    color: P.cyan,
    a: intro * 0.9,
  });
  if (parallelAll > 0.01) {
    safeText(g, 'Parallel Training', (hX + lossX + lossW) * 0.5, y0 + gridS + 60, 24, 'anchor', {
      color: P.gold,
      a: parallelAll,
    });
  }
};

// ===========================================================================
// s46 · Multi-Head Self-Attention: 3D Stacked Parallel Planes (cinema3d.ts!)
// ===========================================================================
const s46_multi_head_parallel_copies: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const fanT = on(b, 'fanOut', 90);
  const weightsT = on(b, 'weights', 54);
  const tripletT = on(b, 'triplet', 58);
  const dimWrite = on(b, 'dimEq', 52);

  // Smooth one-way 3D camera settling into hero angle (zero sinusoidal oscillation!)
  const cam = makeCam3D({
    yaw: mix(-0.42, -0.58, fanT),
    pitch: mix(0.56, 0.36, fanT),
    dist: 6.4,
    cx: 880,
    cy: 392,
    scale: 980,
    target: [0, 0, 0.12],
  });

  // Left: Shared Input Sequence H^{in} (T x d)
  const hinX = 110;
  const hinY = 235;
  const hinW = 185;
  const hinH = 380;
  const rows = 5;
  const rStep = hinH / rows;
  for (let r = 0; r < rows; r++) {
    drawRowBlock(g, hinX, hinY + r * rStep + 4, hinW, rStep - 8, P.blue, P.cyan, intro, {
      cells: 5,
      line: P.lightCyan,
      st: 1.5,
      fillAlpha: 0.24,
    });
    const sym = r < rows - 1 ? tex(`h_{${r + 1}}`) : tex('h_T');
    g.tex(sym, hinX + hinW * 0.5, hinY + r * rStep + rStep * 0.5, 24, 'formula', {
      color: P.white,
      a: intro * 0.92,
      write: 1,
    });
  }
  drawMatrixBrackets(g, hinX, hinY, hinW, hinH, P.lightCyan, intro, {pad: 10});
  g.tex('H^{\\mathrm{in}}', hinX + hinW * 0.5, hinY - 40, 34, 'formula', {
    color: P.lightCyan,
    a: intro,
    write: 1,
  });
  drawDimTickH(g, hinX, hinX + hinW, hinY + hinH + 26, tex('T \\times d'), P.gloss, intro, true);

  // Center: 3D Stacked Parallel Multi-Head Attention Planes
  const heads: readonly {
    color: string;
    color2: string;
    zTarget: number;
    idxTex: string;
    appearAt: number;
  }[] = [
    {color: P.cyan, color2: P.blue, zTarget: 1.05, idxTex: '1', appearAt: 0},
    {color: P.gold, color2: P.orange, zTarget: 0.35, idxTex: '2', appearAt: 0.15},
    {color: P.purple, color2: P.magenta, zTarget: -0.35, idxTex: '3', appearAt: 0.32},
    {color: P.green, color2: P.blue, zTarget: -1.05, idxTex: tex('n_h'), appearAt: 0.5},
  ];

  const surfaces: Surface3DSpec[] = [];
  const planeEndpoints: {left: Point; right: Point; color: string; a: number; idx: number}[] = [];

  heads.forEach((hd, idx) => {
    const hAlpha = idx === 0 ? intro : intro * ease((fanT - hd.appearAt) / (1 - hd.appearAt));
    if (hAlpha <= 0.01) return;
    const zCur = mix(0, hd.zTarget, fanT);

    surfaces.push({
      fn: (u, v) => [u, v, zCur],
      uRange: [-1.35, 1.35],
      vRange: [-1.15, 1.15],
      opts: {
        nu: 6,
        nv: 6,
        color: hd.color,
        color2: hd.color2,
        wireColor: hd.color,
        wireSt: 1.0,
        a: hAlpha * 0.72,
        shadeStrength: 0.25,
        opacityFn: (u, v, _z, shade) => {
          const uNorm = (u + 1.35) / 2.7;
          const vNorm = (v + 1.15) / 2.3;
          const isLower = uNorm <= vNorm + 0.08;
          return hAlpha * shade * (isLower ? 0.64 : 0.10);
        },
      },
    });

    const pLeft = cam.project([-1.35, 0, zCur]);
    const pRight = cam.project([1.35, 0, zCur]);
    if (pLeft.visible && pRight.visible) {
      planeEndpoints.push({
        left: [pLeft.x, pLeft.y],
        right: [pRight.x, pRight.y],
        color: hd.color,
        a: hAlpha,
        idx,
      });
    }
  });

  drawGrid3D(g, cam, {
    xRange: [-1.42, 1.42],
    yRange: [-1.2, 1.2],
    z: -1.32,
    stepX: 0.71,
    stepY: 0.6,
    color: P.axis,
    borderColor: P.blue,
    a: intro * 0.2 * fanT,
    borderAlpha: intro * 0.36 * fanT,
  });

  drawSurfaces3D(g, cam, surfaces);

  heads.forEach((hd, idx) => {
    const hAlpha = idx === 0 ? intro : intro * ease((fanT - hd.appearAt) / (1 - hd.appearAt));
    if (hAlpha <= 0.01) return;
    const zCur = mix(0, hd.zTarget, fanT);
    const framePts: Vec3[] = [
      [-1.35, -1.15, zCur],
      [1.35, -1.15, zCur],
      [1.35, 1.15, zCur],
      [-1.35, 1.15, zCur],
      [-1.35, -1.15, zCur],
    ];
    drawCurve3D(g, cam, framePts, hd.color, {st: 2.2, a: hAlpha * 0.92, glow: 5 * hAlpha, main: true});
    drawCurve3D(g, cam, [[-1.35, -1.15, zCur], [1.35, 1.15, zCur]], P.white, {
      st: 1.6,
      a: hAlpha * 0.72,
      dashed: true,
    });
  });

  // Fan-out curves from shared H^{in} into each 3D head + right-side independent weight triplets
  const badgeX = 1435;
  const badgeW = 395;
  const badgeH = 92;
  const badgeYs = [165, 315, 465, 615];

  planeEndpoints.forEach(ep => {
    const hd = heads[ep.idx];
    const srcY = hinY + hinH * (0.2 + ep.idx * 0.2);
    g.bezier(
      [hinX + hinW + 16, srcY],
      [hinX + hinW + 115, srcY],
      [ep.left[0] - 95, ep.left[1]],
      [ep.left[0] - 10, ep.left[1]],
      ep.color,
      {st: 2.5, a: ep.a * 0.86, t: ep.a, arrow: true, glow: 5 * ep.a},
    );

    const by = badgeYs[ep.idx];
    const bAlpha = ep.a * (0.35 + 0.65 * weightsT);
    if (bAlpha > 0.01) {
      g.bezier(
        [ep.right[0] + 10, ep.right[1]],
        [ep.right[0] + 85, ep.right[1]],
        [badgeX - 75, by + badgeH * 0.5],
        [badgeX - 10, by + badgeH * 0.5],
        ep.color,
        {st: 2.0, a: bAlpha * 0.78, t: bAlpha, arrow: true},
      );
      g.rect([badgeX, by, badgeW, badgeH], ep.color, 2.0, bAlpha * 0.92, true, false, 6 * tripletT);
      g.data([badgeX, by, 10, badgeH], ep.color, bAlpha * 0.9);
      g.tex(`\\mathrm{Head}\\;${hd.idxTex}`, badgeX + 26, by + 28, 24, 'formula', {
        color: ep.color,
        a: bAlpha,
        align: 'left',
        write: 1,
      });
      // Braced subscript W_{n_h}^Q avoids MathJax DoubleSubscripts error!
      const tripTex = tex(`(W_{${hd.idxTex}}^Q,\\; W_{${hd.idxTex}}^K,\\; W_{${hd.idxTex}}^V)`);
      g.tex(tripTex, badgeX + 26, by + 66, 25, 'formula', {
        color: P.white,
        a: bAlpha * (0.3 + 0.7 * tripletT),
        align: 'left',
        write: 1,
      });
    }
  });

  safeText(g, 'Parallel Attention Heads', 880, 74, 28, 'anchor', {
    color: P.white,
    a: intro * (0.4 + 0.6 * fanT),
  });
  if (weightsT > 0.01) {
    safeText(g, 'Independent Projections', badgeX + badgeW * 0.5, 118, 23, 'anchor', {
      color: P.gloss,
      a: weightsT,
    });
  }

  // Bottom Dimension Identity: n_h * d_h = d + segmented dimension bar
  if (dimWrite > 0.005) {
    const dimTex = tex(`\\textcolor{${P.gold}}{n_h} \\cdot \\textcolor{${P.cyan}}{d_h} = \\textcolor{${P.white}}{d}`);
    g.tex(dimTex, 640, 818, 38, 'formula', {color: P.white, a: 1, write: dimWrite, glow: 6 * dimWrite});
    const barX = 865;
    const barY = 798;
    const barW = 460;
    const barH = 38;
    const segW = barW / 4;
    heads.forEach((hd, i) => {
      g.data([barX + i * segW + 2, barY, segW - 4, barH], hd.color, dimWrite * 0.68);
      g.tex('d_h', barX + i * segW + segW * 0.5, barY + barH * 0.5, 20, 'formula', {
        color: P.white,
        a: dimWrite,
        write: 1,
      });
    });
    g.rect([barX - 2, barY - 2, barW + 4, barH + 4], P.white, 1.6, dimWrite * 0.85, false);
    g.tex('= d', barX + barW + 26, barY + barH * 0.5, 28, 'formula', {
      color: P.white,
      a: dimWrite,
      align: 'left',
      write: 1,
    });
  }
};

// ===========================================================================
// s47 · Head Concatenation z_t & Output Projection W^O (Eq. 17.25)
// ===========================================================================
const s47_head_concat_and_wo_projection: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const headsIn = on(b, 'headsOut', 46);
  const eq25Write = on(b, 'eq25', 56);
  const concatT = on(b, 'concat', 84);
  const woIn = on(b, 'woProj', 56);
  const recombT = on(b, 'recombine', 72);

  if (eq25Write > 0.005) {
    const eq25 = tex(`z_t = \\big[\\,\\textcolor{${P.cyan}}{h_t^{(1)}} \\;\\|\\; \\textcolor{${P.gold}}{h_t^{(2)}} \\;\\|\\; \\cdots \\;\\|\\; \\textcolor{${P.green}}{h_t^{(n_h)}}\\,\\big], \\qquad \\textcolor{${P.purple}}{h_t^{\\mathrm{out}}} = z_t\\,\\textcolor{${P.purple}}{W^O}`);
    g.tex(eq25, 960, 82, 36, 'formula', {color: P.white, a: 1, write: eq25Write, glow: 5 * eq25Write});
  }

  const heads: readonly {color: string; color2: string; idx: string; x0: number}[] = [
    {color: P.cyan, color2: P.blue, idx: '1', x0: 175},
    {color: P.gold, color2: P.orange, idx: '2', x0: 475},
    {color: P.purple, color2: P.magenta, idx: '3', x0: 775},
    {color: P.green, color2: P.blue, idx: tex('n_h'), x0: 1075},
  ];

  const mY = 185;
  const mW = 160;
  const rH = 44;
  const rows = 5;
  const mH = rows * rH; // 220
  const activeR = 2;

  heads.forEach(hd => {
    const aMat = intro * (0.45 + 0.55 * headsIn) * mix(1, 0.55, woIn);
    for (let r = 0; r < rows; r++) {
      const ry = mY + r * rH;
      const isT = r === activeR;
      drawRowBlock(g, hd.x0, ry + 2, mW, rH - 4, hd.color, hd.color2, aMat * (isT ? 1 : 0.48), {
        cells: 3,
        line: hd.color,
        st: isT ? 2.2 : 1.2,
        fillAlpha: isT ? 0.42 : 0.16,
        glow: isT ? 8 * concatT : 0,
      });
    }
    drawMatrixBrackets(g, hd.x0, mY, mW, mH, hd.color, aMat, {pad: 8, hook: 10});
    g.tex(`H^{(${hd.idx})}`, hd.x0 + mW * 0.5, mY - 28, 25, 'formula', {
      color: hd.color,
      a: aMat,
      write: 1,
    });
  });

  const targetA = intro * headsIn * off(b, 'woProj', 40);
  if (targetA > 0.01) {
    const tx = 1435;
    const tw = 325;
    g.rect([tx, mY, tw, mH], P.white, 1.8, targetA * 0.72, true, true);
    g.tex('T \\times d', tx + tw * 0.5, mY + mH * 0.5, 32, 'formula', {
      color: P.gloss,
      a: targetA,
      write: 1,
    });
    safeText(g, 'Target Sublayer Shape', tx + tw * 0.5, mY - 28, 22, 'anchor', {
      color: P.gloss,
      a: targetA,
    });
  }

  // Step 1: Four color-coded row strips detach from row t and glide horizontally to fuse into z_t
  const stripW = 165;
  const stripH = 58;
  const zX0 = 155;
  const zY = 565;
  const zTotalW = heads.length * stripW; // 660 -> x = 155..815

  // Clean standby target frame for concatenated z_t so two-step pipeline reads clearly early
  const zSlotA = intro * (0.28 * (1 - concatT));
  if (zSlotA > 0.01) {
    g.rect([zX0, zY, zTotalW, stripH], P.axis, 1.5, zSlotA, true, true);
    g.tex('z_t', zX0 - 34, zY + stripH * 0.5, 30, 'formula', {color: P.gloss, a: zSlotA * 1.4, align: 'right', write: 1});
  }

  heads.forEach((hd, i) => {
    const startX = hd.x0;
    const startY = mY + activeR * rH;
    const endX = zX0 + i * stripW;
    const curX = mix(startX, endX, concatT);
    const curY = mix(startY, zY, concatT);
    const curW = mix(mW, stripW, concatT);
    const curH = mix(rH - 4, stripH, concatT);
    const stripA = intro * concatT;

    if (stripA > 0.01) {
      drawRowBlock(g, curX, curY, curW, curH, hd.color, hd.color2, stripA, {
        cells: 3,
        line: hd.color,
        st: 2.0,
        fillAlpha: 0.36,
        glow: 6 * concatT,
      });
      g.tex(`h_t^{(${hd.idx})}`, curX + curW * 0.5, curY + curH * 0.5, 22, 'formula', {
        color: P.white,
        a: stripA,
        write: 1,
      });
    }
  });

  const zFusedA = ease((concatT - 0.55) / 0.45);
  if (zFusedA > 0.01) {
    drawMatrixBrackets(g, zX0, zY, zTotalW, stripH, P.white, zFusedA, {pad: 8, hook: 12});
    g.tex('z_t', zX0 - 34, zY + stripH * 0.5, 32, 'formula', {
      color: P.white,
      a: zFusedA,
      align: 'right',
      write: 1,
    });
    drawDimTickH(g, zX0, zX0 + zTotalW, zY + stripH + 28, tex('1 \\times (n_h d_h)'), P.gloss, zFusedA, true);
    safeText(g, 'Concatenate Heads', zX0 + zTotalW * 0.5, zY - 34, 24, 'anchor', {
      color: P.white,
      a: zFusedA,
    });
  }

  // Step 2: Output Projection Matrix W^O
  const woX = 955;
  const woY = 445;
  const woW = 280;
  const woH = 265;
  if (woIn > 0.01) {
    g.tex('\\times', (zX0 + zTotalW + woX) * 0.5 + 4, zY + stripH * 0.5, 36, 'formula', {
      color: P.white,
      a: woIn,
      write: 1,
    });
    g.gradRect([woX, woY, woW, woH], P.purple, P.blue, {
      dir: 'y',
      line: P.purple,
      st: 2.2,
      a: woIn * 0.28,
      glow: 8 * recombT,
    });
    g.rect([woX, woY, woW, woH], P.purple, 2.2, woIn, true, false, 8 * recombT);

    const bandColors = [P.cyan, P.gold, P.purple, P.green];
    for (let i = 0; i < 4; i++) {
      const sy = woY + 34 + i * 64;
      for (let j = 0; j < 4; j++) {
        const ey = woY + 34 + j * 64;
        g.line(
          [woX + 18, sy, woX + woW - 18, ey],
          bandColors[i],
          1.4,
          woIn * (0.22 + 0.35 * recombT),
          false,
          false,
        );
      }
    }
    drawMatrixBrackets(g, woX, woY, woW, woH, P.purple, woIn, {pad: 10});
    g.tex('W^O', woX + woW * 0.5, woY - 34, 34, 'formula', {color: P.purple, a: woIn, write: 1});
    drawDimTickH(g, woX, woX + woW, woY + woH + 28, tex('(n_h d_h) \\times d'), P.gloss, woIn, true);
  }

  // Step 3: Unified d-dimensional output vector h_t^{out}
  const outX = 1385;
  const outW = 380;
  if (woIn > 0.01) {
    const outA = ease((woIn - 0.3) / 0.7) * (0.5 + 0.5 * recombT);
    g.tex('=', (woX + woW + outX) * 0.5, zY + stripH * 0.5, 36, 'formula', {
      color: P.white,
      a: outA,
      write: 1,
    });
    g.gradRect([outX, zY, outW, stripH], P.cyan, P.purple, {
      dir: 'x',
      line: P.white,
      st: 2.2,
      a: outA * 0.52,
      glow: 12 * recombT,
    });
    g.rect([outX, zY, outW, stripH], P.white, 2.2, outA, true, false, 10 * recombT);
    for (let c = 1; c < 6; c++) {
      const cx = outX + (outW * c) / 6;
      g.line([cx, zY + 4, cx, zY + stripH - 4], P.white, 1, outA * 0.35, false, false);
    }
    drawMatrixBrackets(g, outX, zY, outW, stripH, P.purple, outA, {pad: 8, hook: 12});
    g.tex('h_t^{\\mathrm{out}}', outX + outW * 0.5, zY - 34, 34, 'formula', {
      color: P.white,
      a: outA,
      write: 1,
    });
    drawDimTickH(g, outX, outX + outW, zY + stripH + 28, tex('1 \\times d'), P.gloss, outA, true);
    safeText(g, 'Output Projection', outX + outW * 0.5, zY + stripH + 88, 24, 'anchor', {
      color: P.purple,
      a: outA * recombT,
    });
  }
};

// ===========================================================================
// s48 · Multi-Head Specialization (Entity · Sentiment · Syntax) + ~100 Heads
// ===========================================================================
const s48_multi_head_specialization: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const specT = on(b, 'specialists', 46);
  const h1T = on(b, 'headEntity', 56);
  const h2T = on(b, 'headSent', 56);
  const h3T = on(b, 'headSyntax', 56);
  const woT = on(b, 'woFuse', 52);
  const qaT = on(b, 'qaParallel', 58);
  const scaleT = on(b, 'scale100', 64);

  const tokens = ['The', 'brilliant', 'scientist', 'who', 'won', 'the', 'prize', 'smiled', 'warmly'];
  const tokStart = 305;
  const tokStep = 128;
  const tokW = 114;
  const tokH = 56;
  const tokY = 700;
  const tokCx = (idx: number) => tokStart + idx * tokStep + tokW * 0.5;

  for (let i = 0; i < tokens.length; i++) {
    const tx = tokStart + i * tokStep;
    const isQuery = i === 7 || i === 8;
    const isEnt = i === 2 && h1T > 0.3;
    const isSent = (i === 1 || i === 6) && h2T > 0.3;
    const borderCol = isQuery ? P.white : isEnt ? P.cyan : isSent ? P.gold : P.axis;
    drawRowBlock(g, tx, tokY, tokW, tokH, borderCol, P.blue, intro, {
      cells: 1,
      line: borderCol,
      st: isQuery ? 2.4 : 1.5,
      fillAlpha: isQuery ? 0.28 : isEnt || isSent ? 0.22 : 0.12,
      glow: isQuery ? 6 : 0,
    });
    g.text(tokens[i], tx + tokW * 0.5, tokY + tokH * 0.5, 23, 'sample', {
      color: P.white,
      a: intro * 0.96,
      weight: isQuery ? 700 : 400,
    });
  }

  const drawArcLayer = (
    baseY: number,
    arcH: number,
    color: string,
    label: string,
    t: number,
    arcs: readonly [fromIdx: number, toIdx: number, weight: number][],
  ) => {
    if (t <= 0.01) return;
    g.line([tokStart, baseY, tokStart + tokens.length * tokStep - 14, baseY], color, 1.4, t * 0.45, false, true);
    // Dedicated left margin column (x = 58..285) so arcs never intersect layer labels!
    safeText(g, label, 282, baseY, 22, 'anchor', {
      color,
      a: t,
      align: 'right',
      weight: 700,
    });

    for (const [fi, ti, w] of arcs) {
      const x1 = tokCx(fi);
      const x2 = tokCx(ti);
      const lift = arcH * (0.55 + 0.45 * w);
      g.bezier(
        [x1, baseY],
        [x1, baseY - lift],
        [x2, baseY - lift],
        [x2, baseY],
        color,
        {st: 2.0 + 3.2 * w, a: t * (0.45 + 0.55 * w), t, arrow: true, glow: 8 * w * t},
      );
      drawGlowDot(g, x2, baseY, 5 + 3 * w, color, {a: t, glow: 8 * w});
      g.line([x2, baseY + 4, x2, tokY - 4], color, 1.2, t * 0.34, false, false, true);
    }
    const qx = tokCx(arcs[0][0]);
    drawGlowDot(g, qx, baseY, 6, P.white, {a: t, glow: 6});
    g.line([qx, baseY + 4, qx, tokY - 4], P.white, 1.3, t * 0.32, false, false, true);
  };

  // Three parallel specialist layers firing simultaneously above the sentence
  drawArcLayer(320, 128, P.cyan, 'Head 1: Entity', h1T, [
    [7, 2, 0.78],
    [7, 3, 0.22],
  ]);

  drawArcLayer(480, 118, P.gold, 'Head 2: Sentiment', h2T, [
    [8, 1, 0.62],
    [8, 6, 0.38],
  ]);

  drawArcLayer(635, 98, P.purple, 'Head 3: Syntax', h3T, [
    [7, 2, 0.56],
    [4, 3, 0.52],
    [2, 0, 0.44],
  ]);

  // Upper-Right W^O Fusion Node
  const woX = 1545;
  const woY = 235;
  const woW = 275;
  const woH = 120;
  if (woT > 0.01) {
    const railEnd = tokStart + tokens.length * tokStep - 16;
    const layerMeta: readonly [number, string][] = [
      [320, P.cyan],
      [480, P.gold],
      [635, P.purple],
    ];
    for (const [ly, col] of layerMeta) {
      g.bezier(
        [railEnd + 8, ly],
        [railEnd + 60, ly],
        [woX - 55, woY + woH * 0.5],
        [woX - 10, woY + woH * 0.5],
        col,
        {st: 2.4, a: woT * 0.85, t: woT, arrow: true, glow: 5 * woT},
      );
    }
    g.gradRect([woX, woY, woW, woH], P.purple, P.cyan, {
      dir: 'x',
      line: P.white,
      st: 2.0,
      a: woT * 0.32,
      glow: 10 * woT,
    });
    g.rect([woX, woY, woW, woH], P.white, 2.0, woT, true, false, 8 * woT);
    g.tex('W^O \\;\\mathrm{Fusion}', woX + woW * 0.5, woY + woH * 0.5, 30, 'formula', {
      color: P.white,
      a: woT,
      write: on(b, 'woFuse', 48),
    });
  }

  // Top Header Schematic: Parallel Execution vs NOT Sequential
  if (qaT > 0.01) {
    const px = 490;
    const py = 74;
    const pCols = [P.cyan, P.gold, P.purple, P.green];
    for (let i = 0; i < 4; i++) {
      g.line([px + i * 24, py - 18, px + i * 24, py + 24], pCols[i], 3.4, qaT, true, false, false, 5);
    }
    safeText(g, 'Parallel Execution', px + 112, py + 4, 26, 'anchor', {
      color: P.green,
      a: qaT,
      align: 'left',
      weight: 700,
    });

    const sx = 1040;
    for (let i = 0; i < 3; i++) {
      g.rect([sx + i * 54, py - 12, 34, 24], P.axis, 1.6, qaT * 0.72, false);
      if (i < 2) g.line([sx + i * 54 + 34, py, sx + (i + 1) * 54, py], P.axis, 1.8, qaT * 0.72, true);
    }
    drawCross(g, sx + 71, py, 24, P.coral, {st: 3.4, a: qaT, glow: 6});
    safeText(g, 'Not Sequential', sx + 165, py + 4, 25, 'anchor', {
      color: P.coral,
      a: qaT,
      align: 'left',
    });
  } else {
    safeText(g, 'Independent Specialists', 960, 78, 28, 'anchor', {
      color: P.gloss,
      a: intro * (0.45 + 0.55 * specT) * off(b, 'qaParallel', 30),
    });
  }

  // Right-Middle Scale Panel: 100B Params -> ~100 Heads per layer
  if (scaleT > 0.01) {
    const sx = 1545;
    const sy = 430;
    const sw = 275;
    const sh = 215;
    g.rect([sx, sy, sw, sh], P.gold, 2.0, scaleT * 0.9, true, false, 6 * scaleT);
    g.text('100B Params', sx + sw * 0.5, sy + 42, 26, 'number', {color: P.gloss, a: scaleT});
    g.tex('\\approx 100\\;\\mathrm{Heads}', sx + sw * 0.5, sy + 96, 32, 'formula', {
      color: P.gold,
      a: scaleT,
      write: 1,
      glow: 6 * scaleT,
    });
    const nTicks = 25;
    const tickColors = [P.cyan, P.gold, P.purple, P.green, P.lightCyan];
    const barW = sw - 36;
    for (let i = 0; i < nTicks; i++) {
      const tx = sx + 18 + (i / (nTicks - 1)) * barW;
      g.line([tx, sy + 138, tx, sy + 182], tickColors[i % tickColors.length], 2.4, scaleT * 0.88, false, false);
    }
    safeText(g, 'Per Layer', sx + sw * 0.5, sy + 198, 20, 'anchor', {color: P.gloss, a: scaleT * 0.85});
  }

  safeText(g, 'Entity · Sentiment · Syntax', tokStart + (tokens.length * tokStep) * 0.5, 818, 24, 'anchor', {
    color: P.gloss,
    a: intro * (0.3 + 0.7 * h3T),
  });
};

// ===========================================================================
// s49 · Shared Prefixes in Autoregressive Decoding & Wasted Recomputation
// ===========================================================================
const s49_shared_prefixes_in_decoding: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const eqWrite = on(b, 'stepJ', 54);
  const stepJT = on(b, 'stepJ', 48);
  const stepKT = on(b, 'stepK', 52);
  const sharedT = on(b, 'shared', 56);
  const causalT = on(b, 'causalLock', 56);
  const kvLockT = on(b, 'kvLock', 58);
  const wasteT = on(b, 'waste', 58);

  if (eqWrite > 0.005) {
    const eqTop = tex(`f_\\theta(\\textcolor{${P.green}}{x_0, \\dots, x_j}) \\qquad \\mathrm{vs.} \\qquad f_\\theta(\\textcolor{${P.green}}{x_0, \\dots, x_j},\\; \\textcolor{${P.cyan}}{x_{j+1}, \\dots, x_k})`);
    g.tex(eqTop, 960, 82, 36, 'formula', {color: P.white, a: 1, write: eqWrite});
  } else {
    safeText(g, 'Autoregressive Decoding', 960, 82, 28, 'anchor', {
      color: P.gloss,
      a: intro * off(b, 'stepJ', 26),
    });
  }

  const startX = 245;
  const tokW = 148;
  const tokGap = 22;
  const stepX = tokW + tokGap; // 170
  const prefixCount = 5;
  const totalCount = 8;
  const topY = 220;
  const botY = 505;
  const boxH = 68;
  const kvH = 32;

  const tokSubs = ['0', '1', '2', '3', 'j', 'j+1', 'j+2', 'k'];
  const kvSubs = ['1', '2', '3', '4', 'j', 'j+1', 'j+2', 'k'];

  const prefixX0 = startX - 10;
  const prefixX1 = startX + (prefixCount - 1) * stepX + tokW + 10;
  if (sharedT > 0.01) {
    g.zoomRibbon(
      [prefixX0, prefixX1, topY + boxH + kvH + 22],
      [prefixX0, prefixX1, botY - 14],
      P.green,
      {
        fill2: P.cyan,
        line: P.green,
        st: 1.8,
        a: sharedT * (1 - 0.35 * wasteT),
        fillAlpha: 0.16,
        t: sharedT,
      },
    );
    safeText(g, 'Shared Prefix', (prefixX0 + prefixX1) * 0.5, (topY + boxH + kvH + botY) * 0.5 + 4, 24, 'anchor', {
      color: P.green,
      a: sharedT,
      weight: 700,
    });
  }

  g.tex('\\text{Step } j', 155, topY + boxH * 0.5, 28, 'formula', {
    color: P.lightCyan,
    a: intro * (0.4 + 0.6 * stepJT),
    write: 1,
  });
  g.tex('\\text{Step } k', 155, botY + boxH * 0.5, 28, 'formula', {
    color: P.gold,
    a: stepKT,
    write: 1,
  });

  // 1. Top Timeline: Step j (x_0..x_j)
  for (let i = 0; i < prefixCount; i++) {
    const x = startX + i * stepX;
    const isLocked = sharedT > 0.2;
    const col = isLocked ? P.green : P.cyan;
    drawRowBlock(g, x, topY, tokW, boxH, col, P.blue, intro, {
      cells: 1,
      line: col,
      st: 2.0,
      fillAlpha: 0.22 + 0.14 * sharedT,
      glow: 6 * kvLockT,
    });
    g.tex(`x_{${tokSubs[i]}}`, x + tokW * 0.5, topY + boxH * 0.5, 27, 'formula', {color: P.white, a: intro, write: 1});

    const kvA = intro * (0.35 + 0.65 * kvLockT);
    g.data([x, topY + boxH + 8, tokW * 0.48, kvH], P.gold, kvA * (0.38 + 0.42 * kvLockT));
    g.data([x + tokW * 0.52, topY + boxH + 8, tokW * 0.48, kvH], P.green, kvA * (0.38 + 0.42 * kvLockT));
    g.tex(`k_{${kvSubs[i]}}`, x + tokW * 0.24, topY + boxH + 24, 20, 'formula', {color: P.white, a: kvA, write: 1});
    g.tex(`v_{${kvSubs[i]}}`, x + tokW * 0.76, topY + boxH + 24, 20, 'formula', {color: P.white, a: kvA, write: 1});

    if (i > 0 && causalT > 0.01) {
      g.bezier(
        [x + tokW * 0.5, topY - 4],
        [x + tokW * 0.5, topY - 38],
        [x - stepX + tokW * 0.5, topY - 38],
        [x - stepX + tokW * 0.5, topY - 4],
        P.green,
        {st: 2.0, a: causalT * 0.78, t: causalT, arrow: true},
      );
    }
  }

  // 2. Bottom Timeline: Step k > j
  if (stepKT > 0.01) {
    for (let i = 0; i < totalCount; i++) {
      const x = startX + i * stepX;
      const isPrefix = i < prefixCount;
      const col = isPrefix ? (wasteT > 0.3 ? P.coral : P.green) : P.cyan;
      const aTok = isPrefix ? stepKT : stepKT * ease((stepKT - (i - prefixCount) * 0.14) / 0.55);
      if (aTok <= 0.01) continue;

      drawRowBlock(g, x, botY, tokW, boxH, col, P.blue, aTok, {
        cells: 1,
        line: col,
        st: isPrefix ? 2.0 : 2.2,
        fillAlpha: isPrefix ? 0.2 + 0.18 * wasteT : 0.28,
        glow: !isPrefix ? 6 * stepKT : 0,
      });
      g.tex(`x_{${tokSubs[i]}}`, x + tokW * 0.5, botY + boxH * 0.5, 26, 'formula', {color: P.white, a: aTok, write: 1});

      const kvA = aTok * (0.35 + 0.65 * kvLockT);
      const kvColK = isPrefix && wasteT > 0.35 ? P.axis : P.gold;
      const kvColV = isPrefix && wasteT > 0.35 ? P.axis : P.green;
      g.data([x, botY + boxH + 8, tokW * 0.48, kvH], kvColK, kvA * 0.62);
      g.data([x + tokW * 0.52, botY + boxH + 8, tokW * 0.48, kvH], kvColV, kvA * 0.62);
      g.tex(`k_{${kvSubs[i]}}`, x + tokW * 0.24, botY + boxH + 24, 20, 'formula', {color: P.white, a: kvA, write: 1});
      g.tex(`v_{${kvSubs[i]}}`, x + tokW * 0.76, botY + boxH + 24, 20, 'formula', {color: P.white, a: kvA, write: 1});
    }

    if (causalT > 0.01) {
      const fromX = startX + prefixCount * stepX + tokW * 0.5;
      const toX = startX + (prefixCount - 1) * stepX + tokW * 0.5;
      const arcTop = botY - 46;
      g.bezier([toX, botY - 4], [toX, arcTop], [fromX, arcTop], [fromX, botY - 4], P.coral, {
        st: 2.2,
        a: causalT * 0.85,
        t: causalT,
        arrow: true,
        dashed: true,
      });
      drawCross(g, (fromX + toX) * 0.5, arcTop + 10, 14, P.coral, {st: 3.0, a: causalT, glow: 6});
    }

    if (wasteT > 0.01) {
      const wasteW = prefixX1 - prefixX0;
      const wasteH = boxH + kvH + 30;
      g.rect([prefixX0, botY - 10, wasteW, wasteH], P.coral, 2.8, wasteT, true, true, 10 * wasteT);
      for (let hx = prefixX0 + 30; hx < prefixX1 - 15; hx += 64) {
        g.line([hx, botY - 8, hx - 28, botY + wasteH - 12], P.coral, 1.3, wasteT * 0.32, false, false);
      }
      safeText(g, 'Redundant Recompute', (prefixX0 + prefixX1) * 0.5, botY + wasteH + 34, 25, 'anchor', {
        color: P.coral,
        a: wasteT,
        weight: 700,
      });
    }
  }

  if (kvLockT > 0.01 && wasteT < 0.95) {
    safeText(g, 'Immutable Past K, V', (prefixX0 + prefixX1) * 0.5, 695, 25, 'anchor', {
      color: P.green,
      a: kvLockT * (1 - wasteT),
    });
  }
  if (wasteT > 0.01) {
    const cx = 1230;
    const cy = 665;
    safeText(g, 'Naive Recompute', cx, cy + 20, 21, 'anchor', {color: P.coral, a: wasteT, align: 'left'});
    g.data([cx + 225, cy + 6, 260 * wasteT, 26], P.coral, wasteT * 0.78);
    g.tex('O(T^2)', cx + 505, cy + 19, 23, 'formula', {color: P.coral, a: wasteT, align: 'left', write: 1});

    safeText(g, 'Reuse Cached KV', cx, cy + 66, 21, 'anchor', {color: P.green, a: wasteT, align: 'left'});
    g.data([cx + 225, cy + 52, 54 * wasteT, 26], P.green, wasteT * 0.85);
    g.tex('O(1)\\;\\mathrm{proj}', cx + 298, cy + 65, 23, 'formula', {color: P.green, a: wasteT, align: 'left', write: 1});
  }
};

// ===========================================================================
// s50 · KV Cache Mechanism: GPU Memory Banks + Live Append + Vector-Matrix Pass
// ===========================================================================
const s50_kv_cache_mechanism: Draw = (g, b) => {
  const intro = b.intro(0.5);
  const eq26Write = on(b, 'kvTitle', 54);
  const banksT = on(b, 'banks', 56);
  const newTokT = on(b, 'newTok', 48);
  const projT = on(b, 'projQKV', 54);
  const appendT = on(b, 'append', 72);
  const outPassT = on(b, 'outPass', 66);
  const eq27Write = on(b, 'outPass', 54);

  if (eq26Write > 0.005) {
    const eq26 = tex(`\\textcolor{${P.gold}}{K_{1:t}} = [K_{1:t-1};\\,\\textcolor{${P.gold}}{k_t}], \\quad \\textcolor{${P.green}}{V_{1:t}} = [V_{1:t-1};\\,\\textcolor{${P.green}}{v_t}]`);
    g.tex(eq26, 540, 82, 32, 'formula', {color: P.white, a: 1, write: eq26Write});
  }
  if (eq27Write > 0.005) {
    const eq27 = tex(`\\textcolor{${P.purple}}{h_t^{\\mathrm{out}}} = \\mathrm{softmax}\\!\\left(\\frac{\\textcolor{${P.cyan}}{q_t}\\textcolor{${P.gold}}{K_{1:t}^\\top}}{c}\\right)\\textcolor{${P.green}}{V_{1:t}}`);
    g.tex(eq27, 1380, 82, 33, 'formula', {color: P.white, a: 1, write: eq27Write, glow: 5 * eq27Write});
  }

  const bankY = 235;
  const slotH = 62;
  const slotGap = 8;
  const slotStep = slotH + slotGap; // 70
  const cachedRows = 5;
  const totalSlots = 6;
  const bankH = totalSlots * slotStep - slotGap; // 412
  const bankW = 210;
  const kBankX = 505;
  const vBankX = 765;

  const gpuBoxA = intro * (0.35 + 0.65 * banksT);
  g.rect([kBankX - 28, bankY - 46, vBankX + bankW - kBankX + 56, bankH + 106], P.axis, 1.8, gpuBoxA * 0.85, true, true);
  safeText(g, 'GPU KV Cache Memory', (kBankX + vBankX + bankW) * 0.5, bankY - 22, 23, 'anchor', {
    color: P.gloss,
    a: gpuBoxA,
  });

  for (let r = 0; r < cachedRows; r++) {
    const ry = bankY + r * slotStep;
    const sub = r < cachedRows - 1 ? `${r + 1}` : 't-1';
    drawRowBlock(g, kBankX, ry, bankW, slotH, P.gold, P.orange, gpuBoxA, {
      cells: 4,
      line: P.gold,
      st: 1.6,
      fillAlpha: 0.25 + 0.1 * outPassT,
      glow: 4 * outPassT,
    });
    g.tex(`k_{${sub}}`, kBankX + bankW * 0.5, ry + slotH * 0.5, 24, 'formula', {
      color: P.white,
      a: gpuBoxA,
      write: 1,
    });

    drawRowBlock(g, vBankX, ry, bankW, slotH, P.green, P.blue, gpuBoxA, {
      cells: 4,
      line: P.green,
      st: 1.6,
      fillAlpha: 0.25 + 0.1 * outPassT,
      glow: 4 * outPassT,
    });
    g.tex(`v_{${sub}}`, vBankX + bankW * 0.5, ry + slotH * 0.5, 24, 'formula', {
      color: P.white,
      a: gpuBoxA,
      write: 1,
    });
  }

  const appendSlotY = bankY + cachedRows * slotStep;
  g.rect([kBankX, appendSlotY, bankW, slotH], P.gold, 1.6, gpuBoxA * (0.55 - 0.3 * appendT), false, true);
  g.rect([vBankX, appendSlotY, bankW, slotH], P.green, 1.6, gpuBoxA * (0.55 - 0.3 * appendT), false, true);

  g.tex('K_{1:t}', kBankX + bankW * 0.5, bankY + bankH + 34, 30, 'formula', {color: P.gold, a: gpuBoxA, write: 1});
  g.tex('V_{1:t}', vBankX + bankW * 0.5, bankY + bankH + 34, 30, 'formula', {color: P.green, a: gpuBoxA, write: 1});

  // Left: Single Incoming Token x_t -> New q_t, k_t, v_t
  const tokX = 95;
  const tokY = 420;
  const tokW = 115;
  const tokH = 74;
  const leftA = intro * (0.28 + 0.72 * newTokT);
  drawRowBlock(g, tokX, tokY, tokW, tokH, P.cyan, P.blue, leftA, {
    cells: 1,
    line: P.cyan,
    st: 2.2,
    fillAlpha: 0.3,
    glow: 8 * newTokT,
  });
  g.tex('x_t', tokX + tokW * 0.5, tokY + tokH * 0.5, 32, 'formula', {color: P.white, a: leftA, write: 1});
  safeText(g, 'New Token', tokX + tokW * 0.5, tokY - 28, 21, 'anchor', {color: P.lightCyan, a: leftA});

  const pX = 265;
  const pW = 155;
  const pH = 54;
  const qStartY = 270;
  const kStartY = 430;
  const vStartY = 580;

  if (projT > 0.01) {
    // q_t projection arrow stays permanent
    g.bezier(
      [tokX + tokW + 6, tokY + tokH * 0.5],
      [tokX + tokW + 32, tokY + tokH * 0.5],
      [pX - 28, qStartY + pH * 0.5],
      [pX - 6, qStartY + pH * 0.5],
      P.cyan,
      {st: 2.2, a: projT * 0.85, t: projT, arrow: true},
    );

    // k_t and v_t arrows smoothly extend from x_t to follow k_t and v_t right into the cache slots!
    const kx = mix(pX, kBankX, appendT);
    const ky = mix(kStartY, appendSlotY, appendT);
    const kw = mix(pW, bankW, appendT);
    const kh = mix(pH, slotH, appendT);
    g.bezier(
      [tokX + tokW + 6, tokY + tokH * 0.5],
      [mix(tokX + tokW + 32, 310, appendT), mix(tokY + tokH * 0.5, appendSlotY + slotH * 0.4, appendT)],
      [kx - mix(28, 70, appendT), ky + kh * 0.5],
      [kx - 8, ky + kh * 0.5],
      P.gold,
      {st: 2.2, a: projT * 0.82, t: projT, arrow: true},
    );

    const vx = mix(pX, vBankX, appendT);
    const vy = mix(vStartY, appendSlotY, appendT);
    const vw = mix(pW, bankW, appendT);
    const vh = mix(pH, slotH, appendT);
    // v_t sweeps gracefully below K bank when appended to V bank (zero crossing through K bank!)
    g.bezier(
      [tokX + tokW + 6, tokY + tokH * 0.5],
      [mix(tokX + tokW + 32, 260, appendT), mix(tokY + tokH * 0.5, 742, appendT)],
      [mix(pX - 28, vBankX - 18, appendT), mix(vStartY + pH * 0.5, 742, appendT)],
      [mix(pX - 6, vBankX + bankW * 0.5, appendT), mix(vStartY + pH * 0.5, appendSlotY + slotH + 54, appendT)],
      P.green,
      {st: 2.2, a: projT * 0.82, t: projT, arrow: true},
    );

    drawRowBlock(g, pX, qStartY, pW, pH, P.cyan, P.blue, projT, {
      cells: 4,
      line: P.cyan,
      st: 2.2,
      fillAlpha: 0.36,
      glow: 10 * outPassT,
    });
    g.tex('q_t', pX + pW * 0.5, qStartY + pH * 0.5, 26, 'formula', {color: P.white, a: projT, write: 1});

    drawRowBlock(g, kx, ky, kw, kh, P.gold, P.orange, projT, {
      cells: 4,
      line: P.yellow,
      st: 2.4,
      fillAlpha: 0.44,
      glow: 12 * appendT,
    });
    g.tex('k_t', kx + kw * 0.5, ky + kh * 0.5, 25, 'formula', {color: P.white, a: projT, write: 1});

    drawRowBlock(g, vx, vy, vw, vh, P.green, P.cyan, projT, {
      cells: 4,
      line: P.green,
      st: 2.4,
      fillAlpha: 0.44,
      glow: 12 * appendT,
    });
    g.tex('v_t', vx + vw * 0.5, vy + vh * 0.5, 25, 'formula', {color: P.white, a: projT, write: 1});
  }

  // Right Side: Crisp Single-Row Vector-Matrix Attention Pass -> h_t^{out}
  const rX = 1135;
  const rW = 685;
  const passA = intro * (0.22 + 0.78 * outPassT);

  if (outPassT > 0.01) {
    // Arch cleanly ABOVE the GPU KV Cache Memory dashed box (y = 148 vs box top y = 189)
    g.bezier(
      [pX + pW * 0.5, qStartY - 8],
      [pX + pW * 0.5 + 80, 146],
      [rX + 55, 146],
      [rX + 100, 260],
      P.cyan,
      {st: 2.6, a: outPassT * 0.86, t: outPassT, arrow: true, glow: 6 * outPassT},
    );
    g.line([vBankX + bankW + 34, 410, rX - 16, 410], P.gold, 2.6, outPassT * 0.88, true, false, false, 6 * outPassT);
  }

  const qBoxX = rX + 20;
  const qBoxY = 270;
  const qBoxW = 165;
  const qBoxH = 52;
  drawRowBlock(g, qBoxX, qBoxY, qBoxW, qBoxH, P.cyan, P.blue, passA, {
    cells: 4,
    line: P.cyan,
    st: 2.0,
    fillAlpha: 0.34,
    glow: 6 * outPassT,
  });
  g.tex('q_t', qBoxX + qBoxW * 0.5, qBoxY + qBoxH * 0.5, 26, 'formula', {color: P.white, a: passA, write: 1});

  g.tex('\\cdot\\; K_{1:t}^\\top \\;\\longrightarrow', qBoxX + qBoxW + 102, qBoxY + qBoxH * 0.5, 26, 'formula', {
    color: P.gold,
    a: passA,
    write: 1,
  });

  const wRowX = rX + 385;
  const wRowY = 270;
  const wCell = 46;
  const wVals = [0.08, 0.11, 0.19, 0.14, 0.21, 0.27];
  for (let i = 0; i < totalSlots; i++) {
    const wx = wRowX + i * wCell;
    const lit = clamp(outPassT * 1.4 - i * 0.08);
    g.data(
      [wx + 2, wRowY, wCell - 4, qBoxH],
      i === totalSlots - 1 ? P.yellow : P.cyan,
      passA * (0.22 + 0.65 * wVals[i] * 2.4) * (0.4 + 0.6 * lit),
    );
    g.rect([wx + 2, wRowY, wCell - 4, qBoxH], P.lightCyan, 1.3, passA * 0.78, true);
  }
  g.tex('1 \\times t\\;\\mathrm{weights}', wRowX + (totalSlots * wCell) * 0.5, wRowY - 24, 22, 'formula', {
    color: P.lightCyan,
    a: passA,
    write: 1,
  });

  const midFlowY = 395;
  g.line(
    [wRowX + (totalSlots * wCell) * 0.5, wRowY + qBoxH + 10, wRowX + (totalSlots * wCell) * 0.5, midFlowY + 55],
    P.green,
    2.8,
    passA,
    true,
    false,
    false,
    6 * outPassT,
  );
  g.tex('\\times\\; V_{1:t}', wRowX + (totalSlots * wCell) * 0.5 + 68, midFlowY + 24, 26, 'formula', {
    color: P.green,
    a: passA,
    write: 1,
  });

  const outVecX = rX + 185;
  const outVecY = 470;
  const outVecW = 340;
  const outVecH = 68;
  g.gradRect([outVecX, outVecY, outVecW, outVecH], P.purple, P.cyan, {
    dir: 'x',
    line: P.white,
    st: 2.4,
    a: passA * 0.48,
    glow: 14 * outPassT,
  });
  g.rect([outVecX, outVecY, outVecW, outVecH], P.white, 2.4, passA, true, false, 10 * outPassT);
  drawMatrixBrackets(g, outVecX, outVecY, outVecW, outVecH, P.purple, passA, {pad: 8, hook: 12});
  g.tex('h_t^{\\mathrm{out}} \\;\\in\\; \\mathbb{R}^{1 \\times d_h}', outVecX + outVecW * 0.5, outVecY + outVecH * 0.5, 28, 'formula', {
    color: P.white,
    a: passA,
    write: 1,
  });

  const stackY = 605;
  if (outPassT > 0.01) {
    const sx = outVecX + 25;
    const sw = outVecW - 50;
    const sh = 56;
    // Crisp layered shadow-tabs on bottom-right only so front card interior is 100% pure clean!
    for (let l = 2; l >= 1; l--) {
      const ox = l * 9;
      const oy = l * 8;
      g.path(
        [
          [sx + sw + ox, stackY + oy],
          [sx + sw + ox, stackY + sh + oy],
          [sx + ox, stackY + sh + oy],
        ],
        P.axis,
        1.6,
        outPassT * (0.72 - l * 0.16),
        false,
      );
    }
    g.rect([sx, stackY, sw, sh], P.purple, 1.8, outPassT * 0.95, false);
    safeText(g, 'Every Head & Layer', sx + sw * 0.5, stackY + sh * 0.5, 23, 'anchor', {
      color: P.gloss,
      a: outPassT,
    });
  }

  safeText(g, 'KV Cache', (kBankX + vBankX + bankW) * 0.5, 795, 26, 'anchor', {
    color: P.gold,
    a: gpuBoxA,
    weight: 700,
  });
  if (appendT > 0.01) {
    safeText(g, 'Append Single Row', 240, 795, 24, 'anchor', {
      color: P.green,
      a: appendT,
    });
  }
  if (outPassT > 0.01) {
    safeText(g, 'Single-Row Pass', rX + rW * 0.5, 795, 24, 'anchor', {
      color: P.cyan,
      a: outPassT,
    });
  }
};

const scenes: Record<string, Draw> = {
  s41_stacking_qkv_matrices,
  s42_matrix_attention_gpu_parallelism,
  s43_future_leakage_question,
  s44_causal_mask_minus_infinity,
  s45_parallel_train_causal_valid,
  s46_multi_head_parallel_copies,
  s47_head_concat_and_wo_projection,
  s48_multi_head_specialization,
  s49_shared_prefixes_in_decoding,
  s50_kv_cache_mechanism,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
