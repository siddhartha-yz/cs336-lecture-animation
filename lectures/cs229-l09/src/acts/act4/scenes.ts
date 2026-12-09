// Stanford CS229 Spring 2026 · Lecture 9 · Act 4 (Basic Module Backward Functions)
// True 3Blue1Brown v4 Pure-English Gold Standard:
//   - Zero Chinese/CJK on canvas (pure math notation + sparse 1-3 word English labels)
//   - Zero jitter (100% locked 2D camera, bounded one-way settles, 60-frame static-shimmer = 0)
//   - Zero PPT headers, zero bottom banners, zero bilingualAnchor(), zero g.glass(), zero paper plates
//   - Cinema 3D mathematical stages on s05 (4th-order tensor lattice) & s07 (3D Rank-1 outer product surface)
//   - Question #3 on s05 with clean black velvet clearance around (960, 831) for 180f countdown ring
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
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
  ACT_Z_SAMPLES,
  HI_I,
  HI_J,
  MM_M,
  MM_N,
  OUTER_V,
  OUTER_Z,
  SOFTMAX_PHI,
  SOFTMAX_TRUE_CLASS,
  W_SAMPLE,
  mseCurve,
  rankOneSurface,
  rankOneV,
  rankOneZ,
  sigmoid,
  sigmoidPrime,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local True 3B1B v4 Geometric Primitives (100% PALETTE compliant)
// ---------------------------------------------------------------------------

function drawCirclePoly(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  {
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0.14,
    glow = 0,
    segs = 36,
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
  if (a <= 0.005 || r <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawMedallion(
  g: Stage,
  x: number,
  y: number,
  r: number,
  {
    latex,
    color,
    a = 1,
    texSize = 26,
    glow = 8,
    fillAlpha = 0.16,
    main = false,
    texColor = P.white,
  }: {
    latex: string;
    color: string;
    a?: number;
    texSize?: number;
    glow?: number;
    fillAlpha?: number;
    main?: boolean;
    texColor?: string;
  },
): void {
  if (a <= 0.005) return;
  drawCirclePoly(g, x, y, r, {fill: P.bg, a, fillAlpha: 1, main: false});
  drawCirclePoly(g, x, y, r, {fill: color, line: color, st: 2.5, a, fillAlpha, glow, main});
  g.tex(latex, x, y, texSize, 'formula', {color: texColor, a, glow: glow > 0 ? glow * 0.45 : 0});
}

function evalCubic(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

function drawVectorColumn(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  color: string,
  {
    a = 1,
    fill2 = P.bg,
    glow = 0,
    main = true,
    entryStem,
    entryKind = 'stem',
    texSize = 24,
    entryColor = P.white,
    bracketColor = color,
    highlightRow = -1,
    highlightAmount = 0,
    highlightColor = P.gold,
  }: {
    a?: number;
    fill2?: string;
    glow?: number;
    main?: boolean;
    entryStem?: string;
    entryKind?: 'stem' | 'wtv' | 'hadamard';
    texSize?: number;
    entryColor?: string;
    bracketColor?: string;
    highlightRow?: number;
    highlightAmount?: number;
    highlightColor?: string;
  } = {},
): void {
  if (a <= 0.005) return;
  const cellH = h / rows;
  const pad = 4;
  for (let r = 0; r < rows; r++) {
    const cy = y + r * cellH;
    const isHi = r === highlightRow && highlightAmount > 0.01;
    const [baseW, hiW] = isHi ? crossfade(highlightAmount) : [1, 0];
    if (baseW > 0.01) {
      g.gradRect([x + pad, cy + pad, w - pad * 2, cellH - pad * 2], color, fill2, {
        dir: 'y',
        line: color,
        st: 1.5,
        a: a * 0.34 * baseW,
        glow: glow * baseW,
        main,
      });
    }
    if (hiW > 0.01) {
      g.gradRect([x + pad, cy + pad, w - pad * 2, cellH - pad * 2], highlightColor, color, {
        dir: 'y',
        line: highlightColor,
        st: 2.2,
        a: a * 0.52 * hiW,
        glow: Math.max(glow, 10) * hiW,
        main,
      });
    }
    const idx = r + 1;
    const paintEntry = (col: string, alpha: number, gl: number) => {
      if (entryKind === 'wtv') {
        g.tex(`(W^{\\top}v)_${idx}`, x + w * 0.5, cy + cellH * 0.5, texSize, 'formula', {color: col, a: alpha, glow: gl});
      } else if (entryKind === 'hadamard') {
        g.tex(`\\sigma'(z_${idx})v_${idx}`, x + w * 0.5, cy + cellH * 0.5, texSize, 'formula', {color: col, a: alpha, glow: gl});
      } else if (entryStem) {
        g.tex(`${entryStem}_${idx}`, x + w * 0.5, cy + cellH * 0.5, texSize, 'formula', {color: col, a: alpha, glow: gl});
      }
    };
    if (entryStem || entryKind !== 'stem') {
      if (baseW > 0.01) paintEntry(entryColor, a * baseW, 0);
      if (hiW > 0.01) paintEntry(highlightColor, a * hiW, 6 * hiW);
    }
  }
  drawBracket(g, x - 8, y - 4, y + h + 4, 'left', {color: bracketColor, st: 2.6, a, hook: 13, glow: glow * 0.4, main});
  drawBracket(g, x + w + 8, y - 4, y + h + 4, 'right', {color: bracketColor, st: 2.6, a, hook: 13, glow: glow * 0.4, main});
}

function drawMatrixBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  cols: number,
  color: string,
  {
    a = 1,
    main = true,
    glow = 0,
    bracketColor = color,
    cellShade,
  }: {
    a?: number;
    main?: boolean;
    glow?: number;
    bracketColor?: string;
    cellShade?: (r: number, c: number) => number;
  } = {},
): void {
  if (a <= 0.005) return;
  const cw = w / cols;
  const ch = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = cellShade ? cellShade(r, c) : 0.45;
      const fillCol = val >= 0 ? color : P.blue;
      const mag = clamp(Math.abs(val));
      g.gradRect([x + c * cw + 3, y + r * ch + 3, cw - 6, ch - 6], fillCol, P.bg, {
        dir: 'y',
        line: color,
        st: 1.2,
        a: a * (0.14 + 0.34 * mag),
        glow: glow * mag * 0.5,
        main,
      });
    }
  }
  drawBracket(g, x - 10, y - 6, y + h + 6, 'left', {color: bracketColor, st: 2.8, a, hook: 16, glow: glow * 0.4, main});
  drawBracket(g, x + w + 10, y - 6, y + h + 6, 'right', {color: bracketColor, st: 2.8, a, hook: 16, glow: glow * 0.4, main});
}

// ===========================================================================
// s01 · mm_module_forward_setup (2770f)
// Linear module u = Wz + b architecture with dimensions and 3 backward queries
// ===========================================================================
function mmModuleForwardSetup(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tModList = on(b, 'modList', 42);
  const tAffine = on(b, 'affineEq', 48);
  const tFocusZ = on(b, 'focus', 44);
  const tDimW = on(b, 'dimW', 44);
  const tDimB = on(b, 'dimB', 44);
  const tDimU = on(b, 'dimU', 44);
  const tLossJ = on(b, 'lossJ', 46);
  const tThreeIn = on(b, 'threeInputs', 42);
  const tBackV = on(b, 'backV', 48);
  const tQueries = on(b, 'threeQueries', 56);

  // Subtle module taxonomy tags along top-left before main equation settles
  const taxA = intro * tModList * (1 - 0.55 * tBackV);
  if (taxA > 0.01) {
    safeText(g, 'Linear Module', 175, 76, 22, 'anchor', {color: P.lightCyan, a: taxA, align: 'left'});
    safeText(g, 'Three Inputs', 1745, 76, 22, 'anchor', {
      color: P.gold,
      a: intro * tThreeIn,
      align: 'right',
    });
  }

  // Top hero formula: u = MM(z) = Wz + b
  if (tAffine > 0.01) {
    g.tex(`u = \\mathrm{MM}(\\textcolor{${P.cyan}}{z}) = \\textcolor{${P.lightCyan}}{W}\\textcolor{${P.cyan}}{z} + \\textcolor{${P.blue}}{b}`,
      960,
      106,
      44,
      'formula',
      {color: P.white, a: intro, write: tAffine, glow: 5},
    );
  }

  // Geometry coordinates (y strictly within 190..855, x within 140..1780)
  const zX = 185, zY = 310, zW = 76, zH = 264;
  const wX = 465, wY = 328, wW = 280, wH = 228;
  const bX = 567, bY = 635, bW = 76, bH = 176;
  const plusX = 935, plusY = 442;
  const uX = 1130, uY = 354, uW = 76, uH = 176;
  const jX = 1560, jY = 442;

  // 1) Input column vector z in R^m
  const zGlow = 6 * tFocusZ + 6 * tThreeIn;
  drawVectorColumn(g, zX, zY, zW, zH, MM_M, P.cyan, {
    a: intro,
    glow: zGlow,
    main: true,
    entryStem: 'z',
    texSize: 22,
  });
  g.tex(`\\textcolor{${P.cyan}}{z} \\in \\mathbb{R}^m`, zX + zW * 0.5, zY + zH + 40, 26, 'formula', {
    color: P.white,
    a: intro * (0.45 + 0.55 * tFocusZ),
  });

  // 2) Weight matrix W in R^{n x m}
  const wGlow = 6 * tDimW + 6 * tThreeIn;
  drawMatrixBox(g, wX, wY, wW, wH, MM_N, MM_M, P.lightCyan, {
    a: intro,
    main: true,
    glow: wGlow,
    cellShade: (r, c) => W_SAMPLE[r][c],
  });
  g.tex(`\\textcolor{${P.lightCyan}}{W} \\in \\mathbb{R}^{n \\times m}`, wX + wW * 0.5, wY - 34, 26, 'formula', {
    color: P.white,
    a: intro * (0.45 + 0.55 * tDimW),
  });

  // Forward wire z -> W
  g.bezier([zX + zW + 22, 442], [355, 442], [385, 442], [wX - 24, 442], P.cyan, {
    st: 3.0,
    a: intro * 0.9,
    t: ease(clamp((b.frame - 120) / 80)),
    arrow: true,
    main: true,
    glow: 5 * tFocusZ,
  });

  // 3) Bias column vector b in R^n
  const bGlow = 6 * tDimB + 6 * tThreeIn;
  drawVectorColumn(g, bX, bY, bW, bH, MM_N, P.blue, {
    a: intro,
    glow: bGlow,
    main: true,
    entryStem: 'b',
    texSize: 22,
  });
  g.tex(`\\textcolor{${P.blue}}{b} \\in \\mathbb{R}^n`, bX - 88, bY + bH * 0.5, 26, 'formula', {
    color: P.white,
    a: intro * (0.45 + 0.55 * tDimB),
  });

  // 4) Addition medallion (+)
  const plusA = intro * (0.55 + 0.45 * tDimB);
  g.bezier([wX + wW + 24, 442], [820, 442], [860, 442], [plusX - 38, plusY], P.lightCyan, {
    st: 3.0,
    a: intro * 0.9,
    t: ease(clamp((b.frame - 220) / 80)),
    arrow: true,
    main: true,
  });
  g.bezier([bX + bW + 22, bY + bH * 0.5], [840, bY + bH * 0.5], [plusX, 610], [plusX, plusY + 38], P.blue, {
    st: 2.8,
    a: plusA * 0.9,
    t: ease(clamp((b.frame - 320) / 80)),
    arrow: true,
    main: true,
  });
  drawMedallion(g, plusX, plusY, 32, {
    latex: '+',
    color: P.lightCyan,
    a: plusA,
    texSize: 32,
    glow: 6,
    main: true,
  });

  // 5) Output column vector u in R^n
  const uA = intro * (0.5 + 0.5 * tDimU);
  g.bezier([plusX + 36, plusY], [1030, plusY], [1065, plusY], [uX - 24, 442], P.green, {
    st: 3.0,
    a: uA * 0.92,
    t: ease(clamp((b.frame - 420) / 80)),
    arrow: true,
    main: true,
  });
  drawVectorColumn(g, uX, uY, uW, uH, MM_N, P.green, {
    a: uA,
    glow: 7 * tDimU,
    main: true,
    entryStem: 'u',
    texSize: 22,
  });
  g.tex(`\\textcolor{${P.green}}{u} \\in \\mathbb{R}^n`, uX + uW * 0.5, uY + uH + 38, 26, 'formula', {
    color: P.white,
    a: intro * (0.35 + 0.65 * tDimU),
  });

  // 6) Downstream scalar loss J = f(u)
  const jA = intro * (0.4 + 0.6 * tLossJ);
  g.bezier([uX + uW + 24, 442], [1320, 442], [1405, 442], [jX - 66, jY], P.green, {
    st: 3.0,
    a: jA * 0.9,
    t: ease(clamp((b.frame - 520) / 80)),
    arrow: true,
    main: true,
  });
  drawMedallion(g, jX, jY, 58, {
    latex: `J = f(u)`,
    color: P.coral,
    a: jA,
    texSize: 25,
    glow: 10 * tLossJ,
    main: true,
  });
  safeText(g, 'Loss', jX, jY + 84, 21, 'gloss', {color: P.gloss, a: intro * tLossJ});

  // 7) Upstream backward gradient v = dJ/du returning from J to u
  if (tBackV > 0.01) {
    g.bezier([jX - 42, jY - 46], [1430, 325], [1310, 325], [uX + uW + 18, 378], P.coral, {
      st: 3.4,
      a: intro * tBackV,
      t: tBackV,
      arrow: true,
      main: true,
      glow: 9 * tBackV,
    });
    g.tex(`\\textcolor{${P.coral}}{v} = \\frac{\\partial J}{\\partial \\textcolor{${P.green}}{u}}`,
      1375,
      275,
      28,
      'formula',
      {color: P.white, a: intro * tBackV, glow: 4 * tBackV},
    );
  }

  // 8) Three golden dashed backward inquiry routes back to z, W, and b
  if (tQueries > 0.01) {
    // Route 1: u -> z (high upper sweeping arc, y peak ~168)
    g.bezier([uX + 20, uY - 12], [930, 152], [460, 152], [zX + zW * 0.5, zY - 16], P.gold, {
      st: 2.8,
      a: intro * tQueries * 0.92,
      t: tQueries,
      arrow: true,
      dashed: true,
      main: true,
      glow: 7 * tQueries,
    });
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.cyan}}{z}](v)`, 440, 180, 24, 'formula', {
      color: P.gold,
      a: intro * tQueries,
      glow: 4 * tQueries,
    });

    // Route 2: u -> W (mid-upper arc, label cleanly tucked underneath in black velvet)
    g.bezier([uX - 10, uY + 6], [960, 246], [800, 246], [wX + wW - 22, wY - 14], P.gold, {
      st: 2.8,
      a: intro * tQueries * 0.92,
      t: tQueries,
      arrow: true,
      dashed: true,
      main: true,
      glow: 7 * tQueries,
    });
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.lightCyan}}{W}](v)`, 935, 306, 24, 'formula', {
      color: P.gold,
      a: intro * tQueries,
      glow: 4 * tQueries,
    });

    // Route 3: u -> b (starts from left-lower edge of u so it never crosses u in R^n)
    g.bezier([uX - 14, uY + uH - 18], [1035, 735], [845, 745], [bX + bW + 22, bY + bH - 28], P.gold, {
      st: 2.8,
      a: intro * tQueries * 0.92,
      t: tQueries,
      arrow: true,
      dashed: true,
      main: true,
      glow: 7 * tQueries,
    });
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.blue}}{b}](v)`, 955, 778, 24, 'formula', {
      color: P.gold,
      a: intro * tQueries,
      glow: 4 * tQueries,
    });
  }
}

// ===========================================================================
// s02 · mm_backward_input_derivation (2490f)
// Coordinate expansion (Wz+b)_j, vanishing terms, surviving W_ji -> Jacobian (i, j)
// ===========================================================================
function mmBackwardInputDerivation(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tTarget = on(b, 'targetMap', 48);
  const tEq763 = on(b, 'eq763', 42);
  const tJac = on(b, 'jacGrid', 48);
  const tFocus = on(b, 'focus', 44);
  const tExpand = on(b, 'expand', 48);
  const tSumTerms = on(b, 'sumTerms', 46);
  const tDiff = on(b, 'diffZi', 44);
  const tVanish = on(b, 'vanish', 56);
  const tSurvive = on(b, 'survive', 48);
  const tCoeff = on(b, 'coeffWji', 52);

  // Top equation: B[MM, z](v) = (d(Wz+b)/dz)^T v
  if (tTarget > 0.01) {
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.cyan}}{z}](\\textcolor{${P.coral}}{v}) = \\left(\\frac{\\partial (\\textcolor{${P.lightCyan}}{W}\\textcolor{${P.cyan}}{z}+b)}{\\partial \\textcolor{${P.cyan}}{z}}\\right)^{\\!\\top} \\textcolor{${P.coral}}{v}`,
      960,
      98,
      36,
      'formula',
      {color: P.white, a: intro, write: tTarget, glow: 4},
    );
  }

  // Left stage (x: 96..1070): Explicit expansion of j-th output coordinate
  const leftA = intro * (0.32 + 0.68 * tExpand);
  if (tExpand > 0.01) {
    g.tex(`(Wz + b)_j = \\textcolor{${P.blue}}{b_j} + \\sum_{k=1}^{m} \\textcolor{${P.lightCyan}}{W_{jk}} \\textcolor{${P.cyan}}{z_k}`,
      565,
      235,
      34,
      'formula',
      {color: P.white, a: intro * tExpand, write: tExpand},
    );
  }

  // Five explicit term tiles in a horizontal strip (y: 350..462)
  const tileY = 352;
  const tileH = 112;
  const tiles = [
    {x: 96, w: 132, latex: 'b_j', color: P.blue, survives: false},
    {x: 274, w: 162, latex: 'W_{j1} z_1', color: P.cyan, survives: false},
    {x: 482, w: 72, latex: '\\cdots', color: P.gloss, survives: false, ellipsis: true},
    {x: 600, w: 176, latex: 'W_{ji} z_i', color: P.lightCyan, survives: true},
    {x: 822, w: 168, latex: 'W_{jm} z_m', color: P.cyan, survives: false},
  ];
  const plusXs = [251, 459, 577, 799];
  const stripA = intro * (0.28 + 0.72 * tSumTerms);

  for (const px of plusXs) {
    g.tex('+', px, tileY + tileH * 0.5, 28, 'formula', {
      color: P.gloss,
      a: stripA * mix(0.85, 0.22, tVanish),
    });
  }

  for (const tile of tiles) {
    if (tile.ellipsis) {
      g.tex(tile.latex, tile.x + tile.w * 0.5, tileY + tileH * 0.5, 30, 'formula', {
        color: P.gloss,
        a: stripA * mix(0.8, 0.2, tVanish),
      });
      continue;
    }
    const dimFactor = tile.survives ? 1 : mix(1, 0.18, tVanish);
    const [baseW, goldW] = tile.survives ? crossfade(tSurvive) : [1, 0];

    if (baseW > 0.01) {
      g.gradRect([tile.x, tileY, tile.w, tileH], tile.color, P.bg, {
        dir: 'y',
        line: tile.color,
        st: 1.8,
        a: stripA * dimFactor * 0.42 * baseW,
        main: true,
      });
      g.tex(tile.latex, tile.x + tile.w * 0.5, tileY + tileH * 0.5, 28, 'formula', {
        color: P.white,
        a: stripA * dimFactor * baseW,
      });
    }
    if (goldW > 0.01) {
      g.gradRect([tile.x, tileY, tile.w, tileH], P.gold, P.blue, {
        dir: 'y',
        line: P.gold,
        st: 2.8,
        a: stripA * 0.56 * goldW,
        glow: 14 * goldW,
        main: true,
      });
      g.tex(`\\textcolor{${P.white}}{W_{ji} z_i}`, tile.x + tile.w * 0.5, tileY + tileH * 0.5, 30, 'formula', {
        color: P.white,
        a: stripA * goldW,
        glow: 6 * goldW,
      });
    }

    // Derivative result beneath each tile
    if (!tile.survives && tVanish > 0.01) {
      g.line(
        [tile.x + tile.w * 0.5, tileY + tileH + 10, tile.x + tile.w * 0.5, tileY + tileH + 46],
        P.axis,
        1.8,
        intro * tVanish * 0.7,
        true,
      );
      g.tex('0', tile.x + tile.w * 0.5, tileY + tileH + 74, 28, 'formula', {
        color: P.axis,
        a: intro * tVanish * 0.85,
      });
    }
  }

  // Differential operator d / dz_i banner above strip
  if (tDiff > 0.01) {
    g.tex(`\\frac{\\partial}{\\partial \\textcolor{${P.gold}}{z_i}}`, 688, 308, 30, 'formula', {
      color: P.gold,
      a: intro * tDiff,
      glow: 6 * tDiff,
    });
  }

  // Surviving k = i derivative readout below surviving tile
  const survX = 688;
  const survY = 590;
  if (tSurvive > 0.01) {
    g.line([survX, tileY + tileH + 12, survX, survY - 36], P.gold, 2.8, intro * tSurvive, true, true, false, 8 * tSurvive);
    g.tex(`\\frac{\\partial (\\textcolor{${P.gold}}{W_{ji}} z_i)}{\\partial z_i} = \\textcolor{${P.gold}}{W_{ji}}`,
      survX,
      survY + 8,
      34,
      'formula',
      {color: P.white, a: intro * tSurvive, glow: 6 * tSurvive},
    );
    safeText(g, 'Only k = i survives', survX, survY + 86, 22, 'gloss', {
      color: P.gold,
      a: intro * tSurvive * 0.9,
    });
  }

  // Right stage (x: 1210..1770, y: 268..728): m x n Transpose Jacobian Matrix
  const jX = 1245;
  const jY = 290;
  const jW = 450;
  const jH = 440;
  const rows = MM_M; // m = 4
  const cols = MM_N; // n = 3
  const cw = jW / cols;
  const ch = jH / rows;
  const jacA = intro * (0.38 + 0.62 * tJac);

  // Subtle row i and col j crosshairs
  const targetR = HI_J; // i in 0..m-1 (use row 2)
  const targetC = HI_I; // j in 0..n-1 (use col 1)
  if (tFocus > 0.01) {
    g.gradRect([jX, jY + targetR * ch, jW, ch], P.gold, P.bg, {
      dir: 'x',
      line: P.gold,
      st: 1.2,
      a: jacA * tFocus * 0.24,
      main: false,
    });
    g.gradRect([jX + targetC * cw, jY, cw, jH], P.cyan, P.bg, {
      dir: 'y',
      line: P.cyan,
      st: 1.2,
      a: jacA * tFocus * 0.22,
      main: false,
    });
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = jX + c * cw;
      const cy = jY + r * ch;
      const isTarget = r === targetR && c === targetC;
      if (isTarget) {
        const [preW, postW] = crossfade(tCoeff);
        if (preW > 0.01) {
          g.gradRect([cx + 4, cy + 4, cw - 8, ch - 8], P.cyan, P.bg, {
            dir: 'y',
            line: P.cyan,
            st: 2.2,
            a: jacA * (0.28 + 0.22 * tFocus) * preW,
            glow: 8 * tFocus * preW,
            main: true,
          });
        }
        if (postW > 0.01) {
          g.gradRect([cx + 4, cy + 4, cw - 8, ch - 8], P.gold, P.cyan, {
            dir: 'y',
            line: P.gold,
            st: 3.0,
            a: jacA * 0.56 * postW,
            glow: 14 * postW,
            main: true,
          });
        }
        const [outSym, inSym] = phaseSwap(tCoeff);
        if (outSym > 0.01) {
          g.tex(`\\frac{\\partial u_j}{\\partial z_i}`, cx + cw * 0.5, cy + ch * 0.5, 22, 'formula', {
            color: P.white,
            a: jacA * (0.4 + 0.6 * tFocus) * outSym,
          });
        }
        if (inSym > 0.01) {
          g.tex('W_{ji}', cx + cw * 0.5, cy + ch * 0.5, 30, 'formula', {
            color: P.gold,
            a: jacA * inSym,
            glow: 8 * inSym,
          });
        }
      } else {
        g.gradRect([cx + 4, cy + 4, cw - 8, ch - 8], P.blue, P.bg, {
          dir: 'y',
          line: P.axis,
          st: 1.2,
          a: jacA * 0.22,
          main: true,
        });
        g.tex(`W_{${c + 1}${r + 1}}`, cx + cw * 0.5, cy + ch * 0.5, 22, 'formula', {
          color: P.gloss,
          a: jacA * 0.28,
        });
      }
    }
  }
  drawBracket(g, jX - 12, jY - 8, jY + jH + 8, 'left', {color: P.lightCyan, st: 2.8, a: jacA, hook: 16, main: true});
  drawBracket(g, jX + jW + 12, jY - 8, jY + jH + 8, 'right', {color: P.lightCyan, st: 2.8, a: jacA, hook: 16, main: true});

  // Row i and Column j markers & Eq. 7.63 dimension label
  g.tex('i', jX - 42, jY + (targetR + 0.5) * ch, 28, 'formula', {
    color: P.gold,
    a: jacA * (0.45 + 0.55 * tFocus),
  });
  g.tex('j', jX + (targetC + 0.5) * cw, jY - 34, 28, 'formula', {
    color: P.cyan,
    a: jacA * (0.45 + 0.55 * tFocus),
  });
  g.tex(`m \\times n`, jX + jW * 0.5, jY + jH + 40, 26, 'formula', {
    color: P.lightCyan,
    a: jacA * (0.45 + 0.55 * tEq763),
  });
  safeText(g, 'Transpose Jacobian', jX + jW * 0.5, jY + jH + 78, 22, 'gloss', {
    color: P.gloss,
    a: jacA * 0.88,
  });

  // Smooth golden transfer arc routed cleanly along row boundary above i & W_13 into W_ji
  if (tCoeff > 0.01) {
    const p0: Point = [survX + 165, survY + 8];
    const p1: Point = [jX + targetC * cw + 6, jY + targetR * ch + 22];
    const c1: Point = [1015, 555];
    const c2: Point = [1175, 502];
    g.bezier(p0, c1, c2, p1, P.gold, {
      st: 3.0,
      a: intro * tCoeff * 0.92,
      t: tCoeff,
      arrow: true,
      main: true,
      glow: 10 * tCoeff,
    });
    const tip = evalCubic(p0, c1, c2, p1, tCoeff);
    drawGlowDot(g, tip[0], tip[1], 5.5, P.gold, {a: intro * tCoeff * (1 - 0.5 * tCoeff), glow: 12});
  }

  // Keep leftA referenced cleanly for balanced visual grounding
  if (leftA > 0.01) {
    safeText(g, 'Coordinate Expansion', 110, 185, 22, 'gloss', {
      color: P.gloss,
      a: leftA * 0.85,
      align: 'left',
    });
  }
}

// ===========================================================================
// s03 · mm_backward_transpose_reveal (2854f)
// Live 180-deg diagonal flip of W -> W^T, Eq. 7.67, and R^m <-> R^n dimension arcs
// ===========================================================================
function mmBackwardTransposeReveal(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq766 = on(b, 'eq766', 44);
  const tEntry = on(b, 'entryWji', 44);
  // Bounded 180-degree transpose flip over 180 frames (594..774), then 100% locked!
  const flipT = ease(clamp((b.frame - 594) / 180));
  const tEq767 = on(b, 'eq767', 48);
  const tFocusV = on(b, 'focus', 48);
  const tChain = on(b, 'chainForm', 48);
  const tDimCheck = on(b, 'dimCheck', 44);
  const tFwd = on(b, 'fwdMap', 48);
  const tBwd = on(b, 'bwdMap', 48);
  const tSummary = on(b, 'summaryGlow', 44);

  // Top hero formula: Eq. 7.67
  if (tEq767 > 0.01) {
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.cyan}}{z}](\\textcolor{${P.coral}}{v}) = \\textcolor{${P.gold}}{W^{\\top}} \\textcolor{${P.coral}}{v} \\in \\mathbb{R}^m`,
      960,
      86,
      42,
      'formula',
      {color: P.white, a: intro, write: tEq767, glow: 5 + 4 * tSummary},
    );
  }
  if (tChain > 0.01) {
    g.tex(`\\frac{\\partial J}{\\partial \\textcolor{${P.cyan}}{z}} = \\textcolor{${P.gold}}{W^{\\top}} \\frac{\\partial J}{\\partial \\textcolor{${P.green}}{u}}`,
      960,
      158,
      32,
      'formula',
      {color: P.gloss, a: intro * tChain, write: tChain},
    );
  }

  // Center-left: Live 3D diagonal reflection animation of W (3 x 4) -> W^T (4 x 3)
  const cell = 78;
  // Center of the matrix stage
  const pivotX = 635;
  const pivotY = 415;
  const theta = flipT * Math.PI;
  const cosTh = Math.cos(theta);
  const sinTh = Math.sin(theta);

  // Dashed diagonal reflection axis (slope +1 through center) glows during flip
  const diagA = intro * (0.25 + 0.65 * Math.sin(flipT * Math.PI));
  g.line([pivotX - 185, pivotY - 185, pivotX + 185, pivotY + 185], P.gold, 2.2, diagA, false, false, true, 10 * diagA);

  // Compute 3D-rotated quads for all 3 x 4 cells of W around the main diagonal axis (1, 1, 0)/sqrt(2).
  const projCellPoint = (lx: number, ly: number): {x: number; y: number; depth: number} => {
    // Decompose (lx, ly) into along-diagonal s and perpendicular d
    const s = (lx + ly) * 0.5;
    const d = (lx - ly) * 0.5;
    // Rotate perpendicular component in 3D: d' = d * cos(theta), z' = d * sin(theta)
    const dp = d * cosTh;
    const zp = d * sinTh;
    const persp = 1 / (1 - zp * 0.0014);
    return {
      x: pivotX + (s + dp) * persp,
      y: pivotY + (s - dp) * persp,
      depth: zp,
    };
  };

  // Matrix center in local grid coords: before flip col in [0..3], row in [0..2]
  const ox = -((MM_M - 1) * 0.5) * cell;
  const oy = -((MM_N - 1) * 0.5) * cell;
  const half = cell * 0.44;

  type FlipCell = {
    r: number;
    c: number;
    pts: Point[];
    cx: number;
    cy: number;
    depth: number;
    scaleX: number;
  };
  const cells: FlipCell[] = [];
  for (let r = 0; r < MM_N; r++) {
    for (let c = 0; c < MM_M; c++) {
      // Shift local origin so W and W^T share the same visual center
      const lx = ox + c * cell;
      const ly = oy + r * cell;
      const p00 = projCellPoint(lx - half, ly - half);
      const p10 = projCellPoint(lx + half, ly - half);
      const p11 = projCellPoint(lx + half, ly + half);
      const p01 = projCellPoint(lx - half, ly + half);
      const pc = projCellPoint(lx, ly);
      cells.push({
        r,
        c,
        pts: [
          [p00.x, p00.y],
          [p10.x, p10.y],
          [p11.x, p11.y],
          [p01.x, p01.y],
        ],
        cx: pc.x,
        cy: pc.y,
        depth: pc.depth,
        scaleX: Math.abs(cosTh),
      });
    }
  }
  // Painter sort back-to-front during the 3D flip
  cells.sort((a, c) => a.depth - c.depth);

  const [cyanW, goldW] = crossfade(flipT);
  for (const fc of cells) {
    const isHi = fc.r === HI_I && fc.c === HI_J;
    const mag = 0.25 + 0.55 * Math.abs(W_SAMPLE[fc.r][fc.c]);
    if (cyanW > 0.01) {
      g.poly(fc.pts, {
        fill: P.lightCyan,
        fill2: P.blue,
        line: isHi ? P.gold : P.lightCyan,
        st: isHi ? 2.4 : 1.5,
        a: intro * cyanW,
        fillAlpha: 0.22 + 0.25 * mag,
        glow: isHi ? 10 * cyanW : 0,
        main: true,
      });
    }
    if (goldW > 0.01) {
      g.poly(fc.pts, {
        fill: P.gold,
        fill2: P.cyan,
        line: isHi ? P.yellow : P.gold,
        st: isHi ? 2.6 : 1.6,
        a: intro * goldW,
        fillAlpha: 0.22 + 0.26 * mag,
        glow: (isHi ? 12 : 4 * tSummary) * goldW,
        main: true,
      });
    }
    // Cell label stays crisp before & after the flip, gently fading near edge-on 90 deg
    const faceA = ease((fc.scaleX - 0.16) / 0.34);
    if (faceA > 0.02) {
      const labelA = intro * faceA * (isHi ? 1 : 0.45 + 0.45 * tEntry);
      g.tex(`W_{${fc.r + 1}${fc.c + 1}}`, fc.cx, fc.cy, 21, 'formula', {
        color: isHi ? P.white : P.white,
        a: labelA,
      });
    }
  }

  // Smoothly morphing matrix brackets from 3 x 4 width/height to 4 x 3 width/height
  const matW = mix(MM_M * cell, MM_N * cell, flipT);
  const matH = mix(MM_N * cell, MM_M * cell, flipT);
  const bxL = pivotX - matW * 0.5 - 12;
  const bxR = pivotX + matW * 0.5 + 12;
  const byT = pivotY - matH * 0.5 - 8;
  const byB = pivotY + matH * 0.5 + 8;
  if (cyanW > 0.01) {
    drawBracket(g, bxL, byT, byB, 'left', {color: P.lightCyan, st: 2.8, a: intro * cyanW, hook: 16, main: true});
    drawBracket(g, bxR, byT, byB, 'right', {color: P.lightCyan, st: 2.8, a: intro * cyanW, hook: 16, main: true});
  }
  if (goldW > 0.01) {
    drawBracket(g, bxL, byT, byB, 'left', {
      color: P.gold,
      st: 2.8,
      a: intro * goldW,
      hook: 16,
      glow: 6 * tSummary * goldW,
      main: true,
    });
    drawBracket(g, bxR, byT, byB, 'right', {
      color: P.gold,
      st: 2.8,
      a: intro * goldW,
      hook: 16,
      glow: 6 * tSummary * goldW,
      main: true,
    });
  }

  // Matrix label below smoothly swaps W (n x m) -> W^T (m x n) via phaseSwap
  const [preMatA, postMatA] = phaseSwap(flipT);
  if (preMatA > 0.01) {
    g.tex(`\\textcolor{${P.lightCyan}}{W} \\;\\; (n \\times m)`, pivotX, byB + 34, 26, 'formula', {
      color: P.white,
      a: intro * (0.5 + 0.5 * tEq766) * preMatA,
    });
  }
  if (postMatA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{W^{\\top}} \\;\\; (m \\times n)`, pivotX, byB + 34, 26, 'formula', {
      color: P.white,
      a: intro * postMatA,
      glow: 4 * tSummary * postMatA,
    });
  }

  // Right side of matrix multiplication: v in R^n and output W^T v in R^m
  const vX = 940;
  const vY = 308;
  const vW = 78;
  const vH = 214;
  const outX = 1190;
  const outY = 268;
  const outW = 104;
  const outH = 294;
  const mulA = intro * (0.2 + 0.8 * tFocusV);
  drawVectorColumn(g, vX, vY, vW, vH, MM_N, P.coral, {
    a: mulA,
    glow: 8 * tFocusV,
    main: true,
    entryStem: 'v',
    texSize: 22,
  });
  g.tex(`\\textcolor{${P.coral}}{v} \\; (n \\times 1)`, vX + vW * 0.5, vY + vH + 38, 24, 'formula', {
    color: P.white,
    a: mulA,
  });

  g.tex('=', 1105, 415, 42, 'formula', {color: P.white, a: mulA});

  drawVectorColumn(g, outX, outY, outW, outH, MM_M, P.cyan, {
    a: mulA,
    glow: 8 * tFocusV,
    main: true,
    entryKind: 'wtv',
    texSize: 20,
  });
  g.tex(`\\textcolor{${P.cyan}}{W^{\\top} v} \\; (m \\times 1)`, outX + outW * 0.5, outY + outH + 38, 24, 'formula', {
    color: P.white,
    a: mulA,
  });

  // Lower stage (y: 665..845): Dual Space Dimension Arcs R^m <-> R^n
  const spaceY = 760;
  const rmX = 480;
  const rnX = 1440;
  const dimA = intro * (0.28 + 0.72 * tDimCheck);

  drawMedallion(g, rmX, spaceY, 44, {
    latex: '\\mathbb{R}^m',
    color: P.cyan,
    a: dimA,
    texSize: 28,
    glow: 8 * tDimCheck,
    main: true,
  });
  drawMedallion(g, rnX, spaceY, 44, {
    latex: '\\mathbb{R}^n',
    color: P.green,
    a: dimA,
    texSize: 28,
    glow: 8 * tDimCheck,
    main: true,
  });

  // Forward arc: W : R^m -> R^n (upper curve)
  if (tFwd > 0.01) {
    g.bezier([rmX + 48, spaceY - 18], [760, 678], [1160, 678], [rnX - 48, spaceY - 18], P.lightCyan, {
      st: 3.0,
      a: intro * tFwd * 0.92,
      t: tFwd,
      arrow: true,
      main: true,
      glow: 6 * tFwd,
    });
    g.tex(`\\textcolor{${P.lightCyan}}{W}: \\mathbb{R}^m \\to \\mathbb{R}^n`, 960, 658, 25, 'formula', {
      color: P.white,
      a: intro * tFwd,
    });
  }

  // Backward arc: W^T : R^n -> R^m (lower curve, label cleanly beneath with y <= 865)
  if (tBwd > 0.01) {
    g.bezier([rnX - 48, spaceY + 18], [1160, 834], [760, 834], [rmX + 48, spaceY + 18], P.gold, {
      st: 3.4,
      a: intro * tBwd,
      t: tBwd,
      arrow: true,
      main: true,
      glow: 10 * tBwd,
    });
    g.tex(`\\textcolor{${P.gold}}{W^{\\top}}: \\mathbb{R}^n \\to \\mathbb{R}^m`, 960, 852, 25, 'formula', {
      color: P.gold,
      a: intro * tBwd,
      glow: 5 * tSummary,
    });
  }
}

// ===========================================================================
// s04 · mm_backward_bias_identity (2696f)
// Bias branch b -> Identity Jacobian I_n -> pass-through gradient B[MM, b](v) = v
// ===========================================================================
function mmBackwardBiasIdentity(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq770 = on(b, 'eq770', 42);
  const tFixed = on(b, 'holdFixed', 46);
  const tJac = on(b, 'jacBuild', 48);
  const tFocus = on(b, 'focus', 44);
  const tWzZero = on(b, 'wzZero', 44);
  const tDiag = on(b, 'diagOnes', 88);
  const tOffZero = on(b, 'offZeros', 52);
  const tId = on(b, 'idMat', 44);
  const tMulV = on(b, 'mulV', 48);
  const tEqFinal = on(b, 'eqFinal', 46);

  // Top center: Smooth mutually exclusive phaseSwap into Eq. 7.70
  const [preTopA, postTopA] = phaseSwap(tMulV);
  if (tEq770 > 0.01 && preTopA > 0.01) {
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.blue}}{b}](\\textcolor{${P.coral}}{v}) = \\left(\\frac{\\partial (Wz + \\textcolor{${P.blue}}{b})}{\\partial \\textcolor{${P.blue}}{b}}\\right)^{\\!\\top} \\textcolor{${P.coral}}{v}`,
      960,
      96,
      36,
      'formula',
      {color: P.white, a: intro * tEq770 * preTopA},
    );
  }
  if (postTopA > 0.01) {
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.blue}}{b}](\\textcolor{${P.coral}}{v}) = \\textcolor{${P.gold}}{I_n} \\textcolor{${P.coral}}{v} = \\textcolor{${P.coral}}{v}`,
      960,
      96,
      44,
      'formula',
      {color: P.white, a: intro * postTopA, glow: 5 * postTopA},
    );
  }

  // Left zone (x: 110..500, y: 270..710): Held-fixed Wz + active bias b
  const leftX = 140;
  const fixedDim = mix(0.85, 0.24, tFixed);
  g.gradRect([leftX, 275, 165, 118], P.axis, P.bg, {
    dir: 'y',
    line: P.axis,
    st: 1.8,
    a: intro * fixedDim,
    main: true,
  });
  g.tex('W z', leftX + 82, 334, 32, 'formula', {color: P.gloss, a: intro * fixedDim});
  safeText(g, 'Held Fixed', leftX + 82, 248, 21, 'gloss', {color: P.axis, a: intro * tFixed});

  g.tex('+', leftX + 82, 434, 32, 'formula', {color: P.gloss, a: intro * 0.75});

  g.gradRect([leftX, 476, 165, 118], P.blue, P.cyan, {
    dir: 'y',
    line: P.blue,
    st: 2.6,
    a: intro * (0.42 + 0.26 * tFixed),
    glow: 10 * tFixed,
    main: true,
  });
  g.tex(`\\textcolor{${P.white}}{b} \\in \\mathbb{R}^n`, leftX + 82, 535, 30, 'formula', {
    color: P.white,
    a: intro,
  });

  // Output arrow from (Wz + b) to u
  g.bezier([leftX + 170, 334], [380, 334], [395, 434], [435, 434], P.axis, {
    st: 2.2,
    a: intro * fixedDim,
    arrow: false,
    main: true,
  });
  g.bezier([leftX + 170, 535], [380, 535], [395, 434], [435, 434], P.blue, {
    st: 3.0,
    a: intro * 0.92,
    arrow: true,
    main: true,
    glow: 6 * tFixed,
  });
  drawMedallion(g, 478, 434, 34, {latex: 'u', color: P.green, a: intro, texSize: 28, glow: 6, main: true});

  // Derivative of Wz vanishes readout
  if (tWzZero > 0.01) {
    g.tex(`\\frac{\\partial (Wz)_j}{\\partial b_i} = 0`, 290, 685, 28, 'formula', {
      color: P.gloss,
      a: intro * tWzZero,
    });
  }

  // Center zone (x: 615..1035, y: 250..670): n x n Identity Jacobian Matrix I_n (4 x 4)
  const N = 4;
  const mX = 635;
  const mY = 255;
  const mS = 400;
  const cell = mS / N;
  const jacA = intro * (0.35 + 0.65 * tJac);

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = mX + c * cell;
      const cy = mY + r * cell;
      const isDiag = r === c;
      if (isDiag) {
        // Stagger diagonal cells smoothly across tDiag
        const cellDiagT = ease((tDiag * 1.45) - r * 0.14);
        const [preW, postW] = crossfade(cellDiagT);
        if (preW > 0.01) {
          g.gradRect([cx + 4, cy + 4, cell - 8, cell - 8], P.blue, P.bg, {
            dir: 'y',
            line: P.blue,
            st: 1.5,
            a: jacA * 0.28 * preW,
            main: true,
          });
          g.tex(`\\frac{\\partial u_${c + 1}}{\\partial b_${r + 1}}`, cx + cell * 0.5, cy + cell * 0.5, 20, 'formula', {
            color: P.gloss,
            a: jacA * (0.35 + 0.5 * tFocus) * preW,
          });
        }
        if (postW > 0.01) {
          g.gradRect([cx + 4, cy + 4, cell - 8, cell - 8], P.gold, P.orange, {
            dir: 'y',
            line: P.gold,
            st: 2.5,
            a: jacA * 0.54 * postW,
            glow: 12 * postW,
            main: true,
          });
          g.tex('1', cx + cell * 0.5, cy + cell * 0.5, 34, 'formula', {
            color: P.gold,
            a: jacA * postW,
            glow: 8 * postW,
          });
        }
      } else {
        const [preW, zeroW] = crossfade(tOffZero);
        g.gradRect([cx + 4, cy + 4, cell - 8, cell - 8], P.axis, P.bg, {
          dir: 'y',
          line: P.axis,
          st: 1.1,
          a: jacA * mix(0.2, 0.1, tOffZero),
          main: true,
        });
        if (preW > 0.01) {
          g.tex(`\\frac{\\partial u_${c + 1}}{\\partial b_${r + 1}}`, cx + cell * 0.5, cy + cell * 0.5, 20, 'formula', {
            color: P.axis,
            a: jacA * 0.45 * preW,
          });
        }
        if (zeroW > 0.01) {
          g.tex('0', cx + cell * 0.5, cy + cell * 0.5, 26, 'formula', {
            color: P.axis,
            a: jacA * 0.58 * zeroW,
          });
        }
      }
    }
  }

  const [brBase, brGold] = crossfade(tId);
  if (brBase > 0.01) {
    drawBracket(g, mX - 12, mY - 8, mY + mS + 8, 'left', {color: P.blue, st: 2.8, a: jacA * brBase, hook: 16, main: true});
    drawBracket(g, mX + mS + 12, mY - 8, mY + mS + 8, 'right', {color: P.blue, st: 2.8, a: jacA * brBase, hook: 16, main: true});
  }
  if (brGold > 0.01) {
    drawBracket(g, mX - 12, mY - 8, mY + mS + 8, 'left', {
      color: P.gold,
      st: 3.0,
      a: jacA * brGold,
      hook: 16,
      glow: 8 * brGold,
      main: true,
    });
    drawBracket(g, mX + mS + 12, mY - 8, mY + mS + 8, 'right', {
      color: P.gold,
      st: 3.0,
      a: jacA * brGold,
      hook: 16,
      glow: 8 * brGold,
      main: true,
    });
  }

  g.tex(`\\textcolor{${P.gold}}{I_n} \\;\\; (n \\times n)`, mX + mS * 0.5, mY + mS + 42, 28, 'formula', {
    color: P.white,
    a: intro * (0.25 + 0.75 * tId),
    glow: 5 * tId,
  });
  safeText(g, 'Identity Jacobian', mX + mS * 0.5, mY + mS + 82, 22, 'gloss', {
    color: P.gloss,
    a: intro * (0.35 + 0.65 * tId),
  });

  // Right zone (x: 1170..1760): Upstream vector v passing unchanged through I_n to output v
  const vX = 1190;
  const vY = 255;
  const vW = 84;
  const vH = 400;
  const outX = 1540;
  const passA = intro * (0.28 + 0.72 * tMulV);

  drawVectorColumn(g, vX, vY, vW, vH, N, P.coral, {
    a: passA,
    glow: 8 * tMulV,
    main: true,
    entryStem: 'v',
    texSize: 24,
  });
  g.tex(`\\textcolor{${P.coral}}{v}`, vX + vW * 0.5, vY + vH + 42, 28, 'formula', {color: P.coral, a: passA});

  // Crisp horizontal pass-through rays connecting v_r -> output v_r
  const rayT = ease(clamp((b.frame - 2160) / 140));
  if (rayT > 0.01) {
    for (let r = 0; r < N; r++) {
      const ry = vY + (r + 0.5) * cell;
      const xStart = vX + vW + 24;
      const xEnd = outX - 24;
      g.line([xStart, ry, mix(xStart, xEnd, rayT), ry], P.gold, 2.2, intro * rayT * 0.72, rayT > 0.85, false, false, 6 * rayT);
    }
  }
  g.tex('=', 1410, vY - 28, 36, 'formula', {color: P.white, a: intro * tMulV});

  drawVectorColumn(g, outX, vY, vW, vH, N, P.coral, {
    a: intro * (0.18 + 0.82 * tMulV),
    fill2: P.blue,
    glow: 10 * tEqFinal,
    main: true,
    entryStem: 'v',
    texSize: 24,
    bracketColor: P.gold,
  });

  if (tEqFinal > 0.01) {
    g.tex(`\\frac{\\partial J}{\\partial \\textcolor{${P.blue}}{b}} = \\frac{\\partial J}{\\partial \\textcolor{${P.green}}{u}}`,
      1582,
      vY + vH + 62,
      32,
      'formula',
      {color: P.white, a: intro, write: tEqFinal, glow: 5},
    );
  }
}

// ===========================================================================
// s05 · mm_weight_tensor_question (2540f + 180f holdFrames · QUESTION #3)
// Left: 3D bulky 4th-order tensor lattice (fades softly); Right: W_ij + Eq. 7.62
// CRITICAL: Keep (960, 831) radius 85+ 100% clear black velvet for 3s countdown!
// ===========================================================================
function mmWeightTensorQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tParam = on(b, 'paramW', 44);
  const tAwk = on(b, 'eq763Awkward', 48);
  const tTensor = on(b, 'tensor3D', 48);
  const tDrop = on(b, 'dropBack', 52);
  const tEq762 = on(b, 'eq762', 48);
  const tEntryWij = on(b, 'entryWij', 46);
  const tExpandK = on(b, 'expandK', 48);
  const tQuestion = on(b, 'questionBeat', 48);

  // Bounded one-way 3D camera settle over 560..1180f (100% locked long before holdFrames!)
  const camSettle = ease(clamp((b.frame - 560) / 620));
  const yaw = mix(-0.74, -0.52, camSettle);
  const pitch = mix(0.32, 0.42, camSettle);

  // Left stage (x: 110..760, y: 150..740): Bulky 3D/4D Tensor Lattice
  const tensorA = intro * (0.35 + 0.65 * tAwk) * mix(1, 0.22, tDrop);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.8,
    cx: 435,
    cy: 455,
    scale: 880,
    target: [0, 0, 0],
  });

  // Base grid beneath the stacked tensor slices
  drawGrid3D(g, cam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.05, 1.05],
    z: -1.05,
    stepX: 0.575,
    stepY: 0.525,
    color: P.purple,
    borderColor: P.magenta,
    a: tensorA * 0.34,
    borderAlpha: tensorA * 0.62,
    main: true,
  });

  // Three translucent stacked matrix slices along z-axis (representing d u_k / d W_ij)
  const sliceZs = [-0.65, 0.0, 0.65];
  const surfaces: Surface3DSpec[] = sliceZs.map((zs, idx) => ({
    fn: (u, v): Vec3 => [u, v, zs],
    uRange: [-0.95, 0.95],
    vRange: [-0.82, 0.82],
    opts: {
      nu: 4,
      nv: 3,
      color: idx === 1 ? P.coral : P.purple,
      color2: P.magenta,
      wireColor: idx === 1 ? P.gold : P.pink,
      wireSt: 1.05,
      a: tensorA * (0.28 + 0.14 * tTensor),
      shadeStrength: 0.35,
      yMaxScreen: 750,
      main: true,
    },
  }));
  drawSurfaces3D(g, cam, surfaces);

  // Vertical corner pillars connecting the tensor slices into a bulky 4D-like hyper-block
  const corners: [number, number][] = [
    [-0.95, -0.82],
    [0.95, -0.82],
    [0.95, 0.82],
    [-0.95, 0.82],
  ];
  for (const [cx, cy] of corners) {
    drawCurve3D(g, cam, [[cx, cy, -0.65], [cx, cy, 0.65]], P.pink, {
      st: 1.6,
      a: tensorA * 0.72,
      dashed: true,
      main: true,
    });
  }

  // Outer ghost shell hinting at 4th-order operator when stacking matrix derivatives
  const shellA = tensorA * tTensor * 0.48;
  if (shellA > 0.01) {
    const sCorners: [number, number][] = [
      [-1.18, -1.02],
      [1.18, -1.02],
      [1.18, 1.02],
      [-1.18, 1.02],
    ];
    for (const sz of [-0.92, 0.92]) {
      drawCurve3D(
        g,
        cam,
        [
          [sCorners[0][0], sCorners[0][1], sz],
          [sCorners[1][0], sCorners[1][1], sz],
          [sCorners[2][0], sCorners[2][1], sz],
          [sCorners[3][0], sCorners[3][1], sz],
          [sCorners[0][0], sCorners[0][1], sz],
        ],
        P.coral,
        {st: 1.4, a: shellA, dashed: true, main: false},
      );
    }
  }

  // Subtle tensor label well above y=760
  g.tex(`\\frac{\\partial u}{\\partial W} \\in \\mathbb{R}^{n \\times n \\times m}`, 435, 165, 28, 'formula', {
    color: P.pink,
    a: tensorA * 0.95,
  });
  safeText(g, 'Awkward 4th-Order Tensor', 435, 725, 22, 'gloss', {
    color: P.coral,
    a: tensorA * (0.45 + 0.55 * tTensor),
  });

  // Right stage (x: 840..1830, y: 90..735): Single entry W_ij & Eq. 7.62 coordinate chain rule
  // Note: y <= 740 everywhere on right stage, keeping (960, 831) 100% pure black velvet!
  const [preParamA, postEq762A] = phaseSwap(tEq762);
  if (tParam > 0.01 && preParamA > 0.01) {
    g.tex(`\\frac{\\partial J}{\\partial \\textcolor{${P.gold}}{W}} \\in \\mathbb{R}^{n \\times m}`,
      1335,
      145,
      36,
      'formula',
      {color: P.white, a: intro * tParam * preParamA},
    );
  }
  if (postEq762A > 0.01) {
    g.tex(`\\frac{\\partial J}{\\partial \\textcolor{${P.gold}}{W_{ij}}} = \\sum_{k=1}^{n} \\frac{\\partial (\\textcolor{${P.lightCyan}}{W}\\textcolor{${P.cyan}}{z}+b)_k}{\\partial \\textcolor{${P.gold}}{W_{ij}}} \\, \\textcolor{${P.coral}}{v_k}`,
      1335,
      145,
      34,
      'formula',
      {color: P.white, a: intro * postEq762A, glow: 5 * postEq762A},
    );
  }

  // Matrix W (3 x 4) highlighting single entry W_ij
  const wX = 895;
  const wY = 278;
  const wW = 360;
  const wH = 270;
  const wCW = wW / MM_M;
  const wCH = wH / MM_N;
  const matA = intro * (0.45 + 0.55 * tDrop);

  for (let r = 0; r < MM_N; r++) {
    for (let c = 0; c < MM_M; c++) {
      const cx = wX + c * wCW;
      const cy = wY + r * wCH;
      const isHi = r === HI_I && c === HI_J;
      if (isHi) {
        const [preW, hiW] = crossfade(tEntryWij);
        if (preW > 0.01) {
          g.gradRect([cx + 4, cy + 4, wCW - 8, wCH - 8], P.lightCyan, P.bg, {
            dir: 'y',
            line: P.lightCyan,
            st: 1.5,
            a: matA * 0.34 * preW,
            main: true,
          });
        }
        if (hiW > 0.01) {
          g.gradRect([cx + 4, cy + 4, wCW - 8, wCH - 8], P.gold, P.orange, {
            dir: 'y',
            line: P.gold,
            st: 3.0,
            a: matA * 0.62 * hiW,
            glow: 14 * hiW,
            main: true,
          });
        }
        g.tex('W_{ij}', cx + wCW * 0.5, cy + wCH * 0.5, 25, 'formula', {
          color: P.white,
          a: matA * (0.5 + 0.5 * tEntryWij),
          glow: 6 * tEntryWij,
        });
      } else {
        g.gradRect([cx + 4, cy + 4, wCW - 8, wCH - 8], P.lightCyan, P.bg, {
          dir: 'y',
          line: P.axis,
          st: 1.2,
          a: matA * mix(0.32, 0.16, tEntryWij),
          main: true,
        });
      }
    }
  }
  drawBracket(g, wX - 10, wY - 6, wY + wH + 6, 'left', {color: P.lightCyan, st: 2.6, a: matA, hook: 14, main: true});
  drawBracket(g, wX + wW + 10, wY - 6, wY + wH + 6, 'right', {color: P.lightCyan, st: 2.6, a: matA, hook: 14, main: true});
  g.tex(`\\textcolor{${P.lightCyan}}{W} \\;\\; (n \\times m)`, wX + wW * 0.5, wY + wH + 38, 25, 'formula', {
    color: P.white,
    a: matA,
  });

  // Far right (x: 1380..1780, y: 278..548): Poised Double-Sum Lattice (k = 1..n, s = 1..m)
  const sX = 1395;
  const sY = 278;
  const sW = 360;
  const sH = 270;
  const sCW = sW / MM_M;
  const sCH = sH / MM_N;
  const sumA = intro * (0.2 + 0.8 * tExpandK);

  // Connecting arrow from W_ij toward double-sum lattice
  g.bezier([wX + wW + 24, wY + wH * 0.5], [1310, wY + wH * 0.5], [1335, sY + sH * 0.5], [sX - 18, sY + sH * 0.5], P.gold, {
    st: 2.6,
    a: sumA * 0.9,
    t: tExpandK,
    arrow: true,
    main: true,
    glow: 6 * tExpandK,
  });

  for (let k = 0; k < MM_N; k++) {
    for (let s = 0; s < MM_M; s++) {
      const cx = sX + s * sCW;
      const cy = sY + k * sCH;
      g.gradRect([cx + 4, cy + 4, sCW - 8, sCH - 8], P.cyan, P.blue, {
        dir: 'y',
        line: P.cyan,
        st: 1.5,
        a: sumA * 0.3,
        main: true,
      });
      g.tex(`W_{${k + 1}${s + 1}}z_${s + 1}`, cx + sCW * 0.5, cy + sCH * 0.5, 20, 'formula', {
        color: P.white,
        a: sumA * 0.78,
      });
    }
  }
  g.tex('k = 1 \\dots n', sX + sW * 0.5, sY - 28, 22, 'formula', {color: P.coral, a: sumA});
  g.tex('s = 1 \\dots m', sX + sW * 0.5, sY + sH + 38, 22, 'formula', {color: P.cyan, a: sumA});

  // Crisp Socratic prompt positioned cleanly above y = 735 (well clear of (960, 831)!)
  if (tQuestion > 0.01) {
    safeText(g, 'How many terms survive?', 1335, 690, 32, 'question', {
      color: P.gold,
      a: intro * tQuestion,
      weight: 700,
    });
  }
}

// ===========================================================================
// s06 · mm_weight_outer_product (2828f)
// Double-sum collapse to single (k=i, s=j) -> synchronized v z^T outer-product scan
// ===========================================================================
function mmWeightOuterProduct(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tEq768 = on(b, 'eq768', 48);
  const tExpand = on(b, 'expandInner', 46);
  const tDiff = on(b, 'diffWij', 56);
  const tFocus = on(b, 'focus', 52);
  const tCoeffZ = on(b, 'coeffZj', 48);
  const tOuterCol = on(b, 'outerCollapse', 48);
  const tEntryViZj = on(b, 'entryViZj', 48);
  const tEq769Swap = on(b, 'eq769', 60);
  // Bounded outer-product scan over 2340..2680f (340f), then 100% locked!
  const scanT = ease(clamp((b.frame - 2340) / 340));
  const scanFade = 1 - ease(clamp((b.frame - 2680) / 50));

  // Top center: Smooth mutually exclusive phaseSwap from Eq. 7.68 to Eq. 7.69
  const [outEqA, inEqA] = phaseSwap(tEq769Swap);
  if (tEq768 > 0.01 && outEqA > 0.01) {
    g.tex(`\\frac{\\partial J}{\\partial \\textcolor{${P.gold}}{W_{ij}}} = \\sum_{k=1}^{n} \\frac{\\partial}{\\partial \\textcolor{${P.gold}}{W_{ij}}}\\!\\left(b_k + \\sum_{s=1}^{m} W_{ks} \\textcolor{${P.cyan}}{z_s}\\right)\\textcolor{${P.coral}}{v_k}`,
      960,
      96,
      32,
      'formula',
      {color: P.white, a: intro * outEqA, write: tEq768},
    );
  }
  if (inEqA > 0.01) {
    g.tex(`B[\\mathrm{MM}, \\textcolor{${P.gold}}{W}](\\textcolor{${P.coral}}{v}) = \\textcolor{${P.coral}}{v}\\,\\textcolor{${P.cyan}}{z^{\\top}} \\in \\mathbb{R}^{n \\times m}`,
      960,
      96,
      44,
      'formula',
      {color: P.white, a: intro * inEqA, glow: 6 * inEqA},
    );
  }

  // Left stage (x: 110..815, y: 240..780): Double-Sum Collapse Grid (4 rows k x 5 cols s)
  const gRows = OUTER_V.length; // 4
  const gCols = OUTER_Z.length; // 5
  const gX = 165;
  const gY = 290;
  const gW = 600;
  const gH = 384;
  const cw = gW / gCols;
  const ch = gH / gRows;
  const targetK = 2; // 0-based row i
  const targetS = 1; // 0-based col j

  // Row k and Col s indices
  for (let k = 0; k < gRows; k++) {
    const keepRow = k === targetK ? 1 : mix(1, 0.2, tDiff);
    g.tex(k === targetK ? 'k=i' : `k=${k + 1}`, gX - 38, gY + (k + 0.5) * ch, 20, 'formula', {
      color: k === targetK ? P.coral : P.gloss,
      a: intro * (0.4 + 0.6 * tExpand) * keepRow,
    });
  }
  for (let s = 0; s < gCols; s++) {
    const keepCol = s === targetS ? 1 : mix(1, 0.2, tFocus);
    g.tex(s === targetS ? 's=j' : `s=${s + 1}`, gX + (s + 0.5) * cw, gY - 26, 20, 'formula', {
      color: s === targetS ? P.cyan : P.gloss,
      a: intro * (0.4 + 0.6 * tExpand) * keepCol,
    });
  }

  for (let k = 0; k < gRows; k++) {
    for (let s = 0; s < gCols; s++) {
      const cx = gX + s * cw;
      const cy = gY + k * ch;
      const isMatch = k === targetK && s === targetS;
      const rowAlive = k === targetK ? 1 : mix(1, 0.1, tDiff);
      const colAlive = s === targetS ? 1 : mix(1, 0.12, tFocus);
      const alive = Math.min(rowAlive, colAlive);

      if (isMatch) {
        const [preW, hiW] = crossfade(tCoeffZ);
        if (preW > 0.01) {
          g.gradRect([cx + 4, cy + 4, cw - 8, ch - 8], P.cyan, P.bg, {
            dir: 'y',
            line: P.lightCyan,
            st: 2.0,
            a: intro * 0.44 * preW,
            main: true,
          });
        }
        if (hiW > 0.01) {
          g.gradRect([cx + 4, cy + 4, cw - 8, ch - 8], P.gold, P.coral, {
            dir: 'x',
            line: P.gold,
            st: 3.0,
            a: intro * 0.64 * hiW,
            glow: 14 * hiW,
            main: true,
          });
        }
        const [outLab, inLab] = phaseSwap(tEntryViZj);
        const [preZLab, zOnlyLab] = phaseSwap(tCoeffZ);
        if (outLab * preZLab > 0.01) {
          g.tex('W_{ij} z_j', cx + cw * 0.5, cy + ch * 0.5, 22, 'formula', {
            color: P.white,
            a: intro * outLab * preZLab,
          });
        }
        if (outLab * zOnlyLab > 0.01) {
          g.tex('z_j', cx + cw * 0.5, cy + ch * 0.5, 26, 'formula', {
            color: P.gold,
            a: intro * outLab * zOnlyLab,
            glow: 6 * outLab * zOnlyLab,
          });
        }
        if (inLab > 0.01) {
          g.tex(`\\textcolor{${P.coral}}{v_i}\\textcolor{${P.cyan}}{z_j}`, cx + cw * 0.5, cy + ch * 0.5, 28, 'formula', {
            color: P.white,
            a: intro * inLab,
            glow: 8 * inLab,
          });
        }
      } else {
        const vanishT = 1 - alive;
        const [termSymA, zeroSymA] = phaseSwap(vanishT);
        g.gradRect([cx + 4, cy + 4, cw - 8, ch - 8], P.blue, P.bg, {
          dir: 'y',
          line: P.axis,
          st: 1.1,
          a: intro * (0.28 * alive + 0.05),
          main: true,
        });
        if (termSymA > 0.01) {
          g.tex(`W_{${k + 1}${s + 1}}z_${s + 1}`, cx + cw * 0.5, cy + ch * 0.5, 20, 'formula', {
            color: P.gloss,
            a: intro * 0.78 * termSymA,
          });
        }
        if (zeroSymA > 0.01) {
          g.tex('0', cx + cw * 0.5, cy + ch * 0.5, 22, 'formula', {
            color: P.axis,
            a: intro * 0.42 * zeroSymA,
          });
        }
      }
    }
  }

  // Collapsed scalar formula under left grid
  if (tOuterCol > 0.01) {
    g.tex(`\\left(B[\\mathrm{MM}, W](v)\\right)_{ij} = \\textcolor{${P.coral}}{v_i} \\, \\textcolor{${P.cyan}}{z_j}`,
      gX + gW * 0.5,
      748,
      30,
      'formula',
      {color: P.white, a: intro * tOuterCol, glow: 5 * tEntryViZj},
    );
  }
  safeText(g, 'Double Sum Collapse', gX + gW * 0.5, 804, 22, 'gloss', {
    color: P.gloss,
    a: intro * 0.85,
  });

  // Right stage (x: 990..1800, y: 210..790): Outer Product v z^T Heatmap Matrix
  const oX = 1170;
  const oY = 340;
  const oW = 550;
  const oH = 352;
  const ocw = oW / gCols;
  const och = oH / gRows;
  const rightA = intro * (0.32 + 0.68 * tEq769Swap);

  // Left coral column vector v in R^n
  const vecVX = 1030;
  const vecVW = 74;
  drawVectorColumn(g, vecVX, oY, vecVW, oH, gRows, P.coral, {
    a: rightA,
    glow: 7 * tEq769Swap,
    main: true,
    entryStem: 'v',
    texSize: 22,
    highlightRow: targetK,
    highlightAmount: tEntryViZj * (1 - scanT * 0.7),
    highlightColor: P.gold,
  });
  g.tex(`\\textcolor{${P.coral}}{v}`, vecVX + vecVW * 0.5, oY - 34, 28, 'formula', {
    color: P.coral,
    a: rightA,
  });

  // Top cyan row vector z^T in R^{1 x m}
  const vecZY = 228;
  const vecZH = 62;
  for (let c = 0; c < gCols; c++) {
    const cx = oX + c * ocw;
    g.gradRect([cx + 4, vecZY + 4, ocw - 8, vecZH - 8], P.cyan, P.bg, {
      dir: 'x',
      line: P.cyan,
      st: 1.6,
      a: rightA * 0.42,
      glow: 6 * tEq769Swap,
      main: true,
    });
    g.tex(`z_${c + 1}`, cx + ocw * 0.5, vecZY + vecZH * 0.5, 22, 'formula', {
      color: P.white,
      a: rightA,
    });
  }
  drawBracket(g, oX - 8, vecZY, vecZY + vecZH, 'left', {color: P.cyan, st: 2.4, a: rightA, hook: 12, main: true});
  drawBracket(g, oX + oW + 8, vecZY, vecZY + vecZH, 'right', {color: P.cyan, st: 2.4, a: rightA, hook: 12, main: true});
  g.tex(`\\textcolor{${P.cyan}}{z^{\\top}}`, oX + oW + 46, vecZY + vecZH * 0.5, 28, 'formula', {
    color: P.cyan,
    a: rightA,
  });

  // Outer-product heatmap cells ignited smoothly by synchronized scan wave
  const totalCells = gRows * gCols;
  for (let r = 0; r < gRows; r++) {
    for (let c = 0; c < gCols; c++) {
      const cx = oX + c * ocw;
      const cy = oY + r * och;
      const idx = r * gCols + c;
      const cellReveal = ease((scanT * (totalCells + 3) - idx) / 3.0);
      const prod = OUTER_V[r] * OUTER_Z[c];
      const mag = clamp(Math.abs(prod) / 0.96);
      const colPos = prod >= 0 ? P.cyan : P.coral;
      const colPos2 = prod >= 0 ? P.gold : P.magenta;

      // Subtle base grid
      g.rect([cx + 3, cy + 3, ocw - 6, och - 6], P.axis, 1.0, rightA * 0.32, true);
      if (cellReveal > 0.01) {
        g.gradRect([cx + 4, cy + 4, ocw - 8, och - 8], colPos, colPos2, {
          dir: 'x',
          line: colPos,
          st: 1.6,
          a: rightA * cellReveal * (0.24 + 0.52 * mag),
          glow: 8 * mag * cellReveal,
          main: true,
        });
        g.tex(`v_${r + 1}z_${c + 1}`, cx + ocw * 0.5, cy + och * 0.5, 20, 'formula', {
          color: P.white,
          a: rightA * cellReveal * 0.92,
        });
      }
    }
  }
  drawBracket(g, oX - 10, oY - 6, oY + oH + 6, 'left', {color: P.gold, st: 2.8, a: rightA, hook: 15, main: true});
  drawBracket(g, oX + oW + 10, oY - 6, oY + oH + 6, 'right', {color: P.gold, st: 2.8, a: rightA, hook: 15, main: true});

  // Synchronized smooth floating-point scan crosshairs during outerScan (fades to 0 at 2730f)
  if (scanT > 0.01 && scanFade > 0.01) {
    const scanY = mix(oY + och * 0.5, oY + oH - och * 0.5, scanT);
    const scanX = mix(oX + ocw * 0.5, oX + oW - ocw * 0.5, scanT);
    g.line([vecVX + vecVW + 12, scanY, oX + oW, scanY], P.coral, 2.2, rightA * scanFade * 0.72, false, false, false, 8);
    g.line([scanX, vecZY + vecZH + 8, scanX, oY + oH], P.cyan, 2.2, rightA * scanFade * 0.72, false, false, false, 8);
  }

  safeText(g, 'Outer Product', oX + oW * 0.5, 765, 24, 'anchor', {
    color: P.gold,
    a: intro * (0.3 + 0.7 * tEq769Swap),
  });
}

// ===========================================================================
// s07 · hebbian_synapse_and_rank_one (2893f · 3D MATHEMATICAL WONDER)
// Left: Bipartite Synaptic Graph & Hebbian convergence; Right: cinema3d Rank-1 Surface
// ===========================================================================
function hebbianSynapseAndRankOne(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tFormula = on(b, 'formulaTop', 48);
  const tBipartite = on(b, 'bipartite', 52);
  const tEdge = on(b, 'edgeWij', 48);
  const tFocus = on(b, 'focus', 44);
  // Bounded convergence pulse over 1500..1760f (260f), then settled!
  const pulseT = ease(clamp((b.frame - 1500) / 260));
  const tHebbian = on(b, 'hebbian', 48);
  const tOuter3D = on(b, 'outer3d', 56);
  // Bounded one-way 3D orbital settle over 1986..2380f (394f), then 100% locked!
  const camSettle = ease(clamp((b.frame - 1986) / 394));
  const tRankOne = on(b, 'rankOne', 48);
  const tBatch = on(b, 'batchAvg', 52);

  // Top center crisp single formula
  if (tFormula > 0.01) {
    g.tex(`\\frac{\\partial J}{\\partial \\textcolor{${P.gold}}{W_{ij}}} = \\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u_i}} \\cdot \\textcolor{${P.green}}{z_j}`,
      960,
      86,
      40,
      'formula',
      {color: P.white, a: intro, write: tFormula, glow: 5},
    );
  }

  // --- LEFT STAGE (x: 100..820, y: 195..810): Complete Bipartite Graph (Hebbian Rule) ---
  const leftX = 225;
  const rightX = 710;
  const zYs = [245, 355, 465, 575, 685];
  const uYs = [290, 410, 530, 650];
  const hiZ = 2; // z_j (middle node)
  const hiU = 1; // u_i (second node)
  const graphA = intro * (0.35 + 0.65 * tBipartite);

  // Complete bipartite mesh (subtle background edges)
  for (let zi = 0; zi < zYs.length; zi++) {
    for (let ui = 0; ui < uYs.length; ui++) {
      const isHi = zi === hiZ && ui === hiU;
      if (isHi) continue;
      g.line([leftX + 34, zYs[zi], rightX - 34, uYs[ui]], P.blue, 1.4, graphA * mix(0.26, 0.14, tEdge), false, true);
    }
  }

  // Highlighted synaptic edge W_ij connecting z_j to u_i
  const pZ: Point = [leftX + 36, zYs[hiZ]];
  const pU: Point = [rightX - 36, uYs[hiU]];
  const midPt: Point = [(pZ[0] + pU[0]) * 0.5, (pZ[1] + pU[1]) * 0.5];
  const [edgeBase, edgeGold] = crossfade(tEdge);
  if (edgeBase > 0.01) {
    g.line([pZ[0], pZ[1], pU[0], pU[1]], P.lightCyan, 2.4, graphA * edgeBase, false, true);
  }
  if (edgeGold > 0.01) {
    g.line([pZ[0], pZ[1], pU[0], pU[1]], P.gold, 4.4, graphA * edgeGold, false, true, false, 14 * edgeGold);
  }

  // Edge label W_ij cleanly above midpoint
  g.tex('W_{ij}', midPt[0], midPt[1] - 34, 28, 'formula', {
    color: P.gold,
    a: graphA * (0.25 + 0.75 * tEdge),
    glow: 6 * tEdge,
  });

  // Converging Hebbian pulses: green input z_j from left, coral error dJ/du_i from right
  if (pulseT > 0.01) {
    const gPt: Point = [mix(pZ[0], midPt[0], pulseT), mix(pZ[1], midPt[1], pulseT)];
    const cPt: Point = [mix(pU[0], midPt[0], pulseT), mix(pU[1], midPt[1], pulseT)];
    drawGlowDot(g, gPt[0], gPt[1], 9.5, P.green, {a: intro * pulseT, glow: 14});
    drawGlowDot(g, cPt[0], cPt[1], 9.5, P.coral, {a: intro * pulseT, glow: 14});

    // Warm golden convergence halo blooms smoothly as pulses meet at midpoint
    const meetT = ease((pulseT - 0.72) / 0.28);
    if (meetT > 0.01) {
      drawRing(g, midPt[0], midPt[1], mix(12, 26, meetT), P.gold, {
        st: 2.8,
        a: intro * meetT * 0.9,
        glow: 12 * meetT,
      });
      drawGlowDot(g, midPt[0], midPt[1], 7.5, P.gold, {a: intro * meetT, glow: 14});
    }
  }

  // Input nodes z_1 .. z_m
  for (let zi = 0; zi < zYs.length; zi++) {
    const isHi = zi === hiZ;
    const label = isHi ? 'z_j' : zi === 0 ? 'z_1' : zi === zYs.length - 1 ? 'z_m' : `z_${zi + 1}`;
    drawMedallion(g, leftX, zYs[zi], isHi ? 33 : 27, {
      latex: label,
      color: isHi ? P.green : P.cyan,
      a: graphA * (isHi ? 1 : mix(0.85, 0.45, tEdge)),
      texSize: isHi ? 26 : 21,
      glow: isHi ? 12 * tEdge : 3,
      main: true,
    });
  }
  // Endpoint annotation for z_j
  if (tFocus > 0.01) {
    g.tex(`\\textcolor{${P.green}}{z_j}`, leftX - 66, zYs[hiZ], 25, 'formula', {
      color: P.green,
      a: intro * tFocus,
    });
  }

  // Output nodes u_1 .. u_n
  for (let ui = 0; ui < uYs.length; ui++) {
    const isHi = ui === hiU;
    const label = isHi ? 'u_i' : ui === 0 ? 'u_1' : ui === uYs.length - 1 ? 'u_n' : `u_${ui + 1}`;
    drawMedallion(g, rightX, uYs[ui], isHi ? 33 : 27, {
      latex: label,
      color: isHi ? P.coral : P.blue,
      a: graphA * (isHi ? 1 : mix(0.85, 0.45, tEdge)),
      texSize: isHi ? 26 : 21,
      glow: isHi ? 12 * tEdge : 3,
      main: true,
    });
  }
  // Endpoint annotation for dJ/du_i
  if (tFocus > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\frac{\\partial J}{\\partial u_i}}`, rightX + 78, uYs[hiU], 25, 'formula', {
      color: P.coral,
      a: intro * tFocus,
    });
  }

  safeText(g, 'Hebbian Rule', 468, 775, 26, 'anchor', {
    color: P.gold,
    a: intro * (0.2 + 0.8 * tHebbian),
  });

  // --- RIGHT STAGE (x: 960..1855, y: 180..835): Cinema 3D Rank-1 Outer Product Surface ---
  const surfA = intro * (0.28 + 0.72 * tOuter3D);
  const yaw = mix(-0.84, -0.56, camSettle);
  const pitch = mix(0.34, 0.46, camSettle);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 5.7,
    cx: 1395,
    cy: 432,
    scale: 810,
    target: [0, 0, 0.15],
  });

  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    z: -0.75,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: surfA * 0.36,
    borderAlpha: surfA * 0.72,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.4, 1.4],
    zRange: [-0.75, 1.35],
    origin: [-1.4, -1.4, -0.75],
    ticks: 4,
    color: P.gloss,
    a: surfA * 0.82,
    st: 1.9,
    main: true,
  });

  const liftT = ease(clamp((b.frame - 1750) / 280));
  const surfaceLift = 0.25 + 0.75 * liftT;
  const surfaces: Surface3DSpec[] = [
    {
      fn: (u, w): Vec3 => [u, w, surfaceLift * rankOneSurface(u, w)],
      uRange: [-1.32, 1.32],
      vRange: [-1.32, 1.32],
      opts: {
        nu: 16,
        nv: 16,
        color: P.cyan,
        color2: P.gold,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: surfA * 0.56,
        shadeStrength: 0.48,
        yMaxScreen: 790,
        opacityFn: (u, w, _z, shade) => {
          const val = rankOneSurface(u, w);
          return surfA * (val >= 0 ? 0.58 * shade : 0.08 * shade);
        },
        main: true,
      },
    },
    {
      fn: (u, w): Vec3 => [u, w, surfaceLift * rankOneSurface(u, w)],
      uRange: [-1.32, 1.32],
      vRange: [-1.32, 1.32],
      opts: {
        nu: 16,
        nv: 16,
        color: P.coral,
        color2: P.magenta,
        wireColor: P.pink,
        wireSt: 0.6,
        a: surfA * 0.52,
        shadeStrength: 0.48,
        yMaxScreen: 790,
        opacityFn: (u, w, _z, shade) => {
          const val = rankOneSurface(u, w);
          return surfA * (val < 0 ? 0.56 * shade : 0.05 * shade);
        },
        main: true,
      },
    },
  ];
  drawSurfaces3D(g, cam, surfaces);

  // Overlay 5 luminous golden constant-u row slices proving every row is v_i * z^T (Rank 1!)
  if (tRankOne > 0.01) {
    const rowUs = [-1.1, -0.55, 0.0, 0.55, 1.1];
    for (const ru of rowUs) {
      const pts3: Vec3[] = [];
      for (let k = 0; k <= 24; k++) {
        const w = mix(-1.32, 1.32, k / 24);
        pts3.push([ru, w, surfaceLift * rankOneV(ru) * rankOneZ(w) + 0.02]);
      }
      drawCurve3D(g, cam, pts3, P.gold, {
        st: 2.3,
        a: surfA * tRankOne * 0.88,
        glow: 6 * tRankOne,
        main: true,
      });
    }
  }

  // 3D axis endpoint labels projected cleanly
  const pAxisU = cam.project([1.48, -1.4, -0.75]);
  const pAxisW = cam.project([-1.4, 1.48, -0.75]);
  const pAxisZ = cam.project([-1.4, -1.4, 1.42]);
  if (pAxisU.visible) g.tex('v', pAxisU.x, pAxisU.y, 24, 'formula', {color: P.coral, a: surfA});
  if (pAxisW.visible) g.tex('z^{\\top}', pAxisW.x, pAxisW.y, 24, 'formula', {color: P.green, a: surfA});
  if (pAxisZ.visible) g.tex('v z^{\\top}', pAxisZ.x, pAxisZ.y - 14, 24, 'formula', {color: P.gold, a: surfA});

  // Bottom right rank-1 vs batch average mathematical readout cleanly below 3D base (y = 814)
  g.tex(`\\mathrm{rank}(\\textcolor{${P.coral}}{v}\\textcolor{${P.green}}{z^{\\top}}) = 1`, 1190, 814, 26, 'formula', {
    color: P.gold,
    a: intro * (0.25 + 0.75 * tRankOne),
    glow: 5 * tRankOne,
  });
  if (tBatch > 0.01) {
    g.tex(`\\mathrm{rank}\\!\\Bigl(\\tfrac{1}{B}\\textstyle\\sum_{k=1}^{B} v^{(k)} z^{(k)\\top}\\Bigr) > 1`,
      1595,
      814,
      24,
      'formula',
      {color: P.lightCyan, a: intro * tBatch},
    );
  }
}

// ===========================================================================
// s08 · activation_diagonal_jacobian (3010f)
// Live sigma(z) + tangent slopes -> m x m diagonal Jacobian folding into sigma'(z) o v
// ===========================================================================
function activationDiagonalJacobian(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tActEq = on(b, 'actEq', 44);
  const tEq771 = on(b, 'eq771', 46);
  const tOffZero = on(b, 'offDiagZero', 56);
  const tMainDiag = on(b, 'mainDiag', 76);
  const tSlopes = on(b, 'diagDerivs', 56);
  // Smooth geometric collapse of m x m diagonal matrix into m x 1 column vector (1974..2240f)
  const collapseT = ease(clamp((b.frame - 1974) / 266));
  const tEq773Swap = on(b, 'eq773', 60);
  const tHadamard = on(b, 'hadamard', 48);
  const tVectorOut = on(b, 'vectorOut', 46);

  // Top center: Smooth mutually exclusive phaseSwap from u = sigma(z) to Eq. 7.73
  const [preEqA, postEqA] = phaseSwap(tEq773Swap);
  if (tActEq > 0.01 && preEqA > 0.01) {
    g.tex(`u = \\textcolor{${P.green}}{\\sigma}(\\textcolor{${P.cyan}}{z}) \\in \\mathbb{R}^m`,
      960,
      92,
      40,
      'formula',
      {color: P.white, a: intro * preEqA, write: tActEq},
    );
  }
  if (postEqA > 0.01) {
    g.tex(`B[\\textcolor{${P.green}}{\\sigma}, \\textcolor{${P.cyan}}{z}](\\textcolor{${P.coral}}{v}) = \\textcolor{${P.green}}{\\sigma'(z)} \\odot \\textcolor{${P.coral}}{v} \\in \\mathbb{R}^m`,
      960,
      92,
      42,
      'formula',
      {color: P.white, a: intro * postEqA, glow: 5 * postEqA},
    );
  }

  // Left mini-stage (x: 105..495, y: 270..715): Activation curve sigma(z) with 4 live tangent slopes
  const ax = createAxes2D({
    x0: 135,
    y0: 660,
    x1: 485,
    y1: 280,
    xRange: [-3.2, 3.2],
    yRange: [-0.08, 1.08],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [-2, 0, 2],
    yTicks: [0, 0.5, 1],
    gridAlpha: 0.14,
    main: true,
  });
  drawCurve2D(g, ax, sigmoid, {
    steps: 80,
    color: P.green,
    st: 3.6,
    a: intro,
    t: ease(clamp((b.frame - 120) / 140)),
    glow: 9,
    main: true,
  });
  g.tex('\\sigma(z)', 440, 295, 26, 'formula', {color: P.green, a: intro});

  // Four sample points z_1..z_4 with tangent line segments showing scalar derivatives sigma'(z_k)
  for (let k = 0; k < ACT_Z_SAMPLES.length; k++) {
    const zv = ACT_Z_SAMPLES[k];
    const sv = sigmoid(zv);
    const dv = sigmoidPrime(zv);
    const sx = ax.px(zv);
    const sy = ax.py(sv);
    const ptA = intro * ease((tSlopes * 1.4) - k * 0.12);
    drawGlowDot(g, sx, sy, 6.2, P.cyan, {a: intro * (0.4 + 0.6 * tMainDiag), glow: 8});
    if (ptA > 0.01) {
      const dz = 0.68;
      const xA = ax.px(zv - dz);
      const yA = ax.py(sv - dv * dz);
      const xB = ax.px(zv + dz);
      const yB = ax.py(sv + dv * dz);
      g.line([xA, yA, xB, yB], P.gold, 2.8, ptA * 0.95, false, false, false, 8 * ptA);
    }
  }
  safeText(g, 'Scalar Slopes', 310, 745, 22, 'gloss', {
    color: P.gold,
    a: intro * (0.25 + 0.75 * tSlopes),
  });

  // Center-Right Hero Stage: m x m Diagonal Jacobian folding smoothly into m x 1 sigma'(z)
  const M = ACT_Z_SAMPLES.length; // 4
  const sqX = 595;
  const sqY = 265;
  const sqS = 416;
  const cell = sqS / M;
  const colCenter = sqX + sqS * 0.5;
  const colW = 148;
  const jacA = intro * (0.35 + 0.65 * tEq771);

  // Off-diagonal zero entries fade cleanly to 0 during collapseT
  const offCollapseA = 1 - ease(collapseT / 0.55);
  for (let r = 0; r < M; r++) {
    for (let c = 0; c < M; c++) {
      if (r === c) continue;
      if (offCollapseA <= 0.01) continue;
      const cx = sqX + c * cell;
      const cy = sqY + r * cell;
      g.gradRect([cx + 4, cy + 4, cell - 8, cell - 8], P.axis, P.bg, {
        dir: 'y',
        line: P.axis,
        st: 1.0,
        a: jacA * offCollapseA * mix(0.22, 0.09, tOffZero),
        main: true,
      });
      g.tex('0', cx + cell * 0.5, cy + cell * 0.5, 24, 'formula', {
        color: P.axis,
        a: jacA * offCollapseA * (0.25 + 0.45 * tOffZero),
      });
    }
  }

  // Diagonal cells glide smoothly along X to column center while expanding slightly for sigma'(z_k)
  for (let k = 0; k < M; k++) {
    const startX = sqX + k * cell;
    const endX = colCenter - colW * 0.5;
    const curX = mix(startX, endX, collapseT);
    const curW = mix(cell, colW, collapseT);
    const cy = sqY + k * cell;
    const diagStagger = ease((tMainDiag * 1.45) - k * 0.14);

    g.gradRect([curX + 4, cy + 4, curW - 8, cell - 8], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 2.3,
      a: jacA * (0.22 + 0.42 * diagStagger),
      glow: 11 * diagStagger,
      main: true,
    });
    g.tex(`\\sigma'(z_${k + 1})`, curX + curW * 0.5, cy + cell * 0.5, 24, 'formula', {
      color: P.white,
      a: jacA * (0.35 + 0.65 * diagStagger),
      glow: 5 * diagStagger,
    });
  }

  // Square brackets smoothly narrow from m x m square around collapsed m x 1 vector
  const curLeft = mix(sqX - 10, colCenter - colW * 0.5 - 10, collapseT);
  const curRight = mix(sqX + sqS + 10, colCenter + colW * 0.5 + 10, collapseT);
  drawBracket(g, curLeft, sqY - 8, sqY + sqS + 8, 'left', {color: P.green, st: 2.8, a: jacA, hook: 16, main: true});
  drawBracket(g, curRight, sqY - 8, sqY + sqS + 8, 'right', {color: P.green, st: 2.8, a: jacA, hook: 16, main: true});

  const [preMatLab, postMatLab] = phaseSwap(collapseT);
  if (preMatLab > 0.01) {
    safeText(g, 'Diagonal Jacobian', colCenter, sqY + sqS + 52, 23, 'gloss', {
      color: P.green,
      a: jacA * preMatLab,
    });
  }
  if (postMatLab > 0.01) {
    g.tex(`\\textcolor{${P.green}}{\\sigma'(z)}`, colCenter, sqY + sqS + 46, 28, 'formula', {
      color: P.green,
      a: jacA * postMatLab,
    });
  }

  // Hadamard operator o (fades in smoothly once matrix collapses)
  const opX = 1045;
  const opY = sqY + sqS * 0.5;
  const hadA = intro * (0.15 + 0.85 * collapseT) * (0.35 + 0.65 * tHadamard);
  if (collapseT > 0.3) {
    const dotA = intro * ease((collapseT - 0.3) / 0.5);
    g.tex('\\odot', opX, opY, 44, 'formula', {
      color: P.gold,
      a: dotA,
      glow: 10 * tHadamard,
    });
  }

  // Coral upstream vector v (always cleanly spaced to the right of square matrix!)
  const vX = 1140;
  const vW = 92;
  drawVectorColumn(g, vX, sqY, vW, sqS, M, P.coral, {
    a: intro * (0.35 + 0.65 * tEq771),
    glow: 7 * tHadamard,
    main: true,
    entryStem: 'v',
    texSize: 24,
  });
  g.tex(`\\textcolor{${P.coral}}{v}`, vX + vW * 0.5, sqY + sqS + 46, 28, 'formula', {
    color: P.coral,
    a: intro * (0.35 + 0.65 * tEq771),
  });

  // Output element-wise product vector [sigma'(z_1) v_1, ...] in R^m
  const outX = 1430;
  const outW = 240;
  const outA = intro * (0.2 + 0.8 * collapseT);
  g.tex('=', 1330, opY, 42, 'formula', {color: P.white, a: outA});

  drawVectorColumn(g, outX, sqY, outW, sqS, M, P.cyan, {
    a: outA,
    fill2: P.green,
    glow: 9 * tVectorOut,
    main: true,
    entryKind: 'hadamard',
    texSize: 22,
    bracketColor: P.gold,
  });

  // Subtle horizontal element-wise pairing lines during Hadamard reveal
  if (hadA > 0.05 && collapseT > 0.6) {
    const rayA = hadA * ease((collapseT - 0.6) / 0.4) * 0.48;
    for (let k = 0; k < M; k++) {
      const ry = sqY + (k + 0.5) * cell;
      g.line([vX + vW + 18, ry, outX - 18, ry], P.gold, 1.8, rayA, true, false, true);
    }
  }

  g.tex(`\\in \\mathbb{R}^m`, outX + outW * 0.5, sqY + sqS + 46, 28, 'formula', {
    color: P.gold,
    a: intro * (0.2 + 0.8 * tVectorOut),
    glow: 6 * tVectorOut,
  });
  safeText(g, 'Hadamard Product', outX + outW * 0.5, sqY + sqS + 86, 22, 'gloss', {
    color: P.gloss,
    a: intro * tHadamard,
  });
}

// ===========================================================================
// s09 · complexity_check_and_modern_activations (2777f)
// Runtime parity bars O(mn) & O(m^2)->O(m) + minimalist gated activation diagram
// ===========================================================================
function complexityCheckAndModernActivations(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tAudit = on(b, 'thmAudit', 44);
  const tMmFwd = on(b, 'mmFwd', 52);
  const tMmBwdZ = on(b, 'mmBwdZ', 52);
  const tMmBwdW = on(b, 'mmBwdW', 52);
  const tFocus = on(b, 'focus', 44);
  const tActNaive = on(b, 'actNaive', 52);
  const tActDrop = on(b, 'actDrop', 56);
  const tActOm = on(b, 'actOm', 52);
  const tModern = on(b, 'modernGate', 52);
  const tGated = on(b, 'gatedProd', 48);
  const tOmParity = on(b, 'omParity', 44);

  // Top Theorem 7.4.1 audit identity
  if (tAudit > 0.01) {
    g.tex(`T(\\mathrm{Backward}) = O\\!\\left(T(\\mathrm{Forward})\\right)`,
      960,
      86,
      38,
      'formula',
      {color: P.white, a: intro, write: tAudit, glow: 5},
    );
  }

  const baseY = 472;

  // --- LEFT UPPER PANEL (x: 110..895): Matrix Multiplication O(mn) Parity ---
  g.line([110, baseY, 895, baseY], P.gloss, 2.2, intro * 0.85, false, true);
  safeText(g, 'Matrix Multiplication', 502, 148, 24, 'anchor', {
    color: P.lightCyan,
    a: intro * (0.4 + 0.6 * tMmFwd),
  });

  const barW = 158;
  const barHMn = 212;
  const mmBars = [
    {x: 165, grow: 0.25 + 0.75 * tMmFwd, c1: P.cyan, c2: P.blue, top: 'O(mn)', bot: 'Wz + b', sub: 'Forward'},
    {x: 423, grow: tMmBwdZ, c1: P.gold, c2: P.cyan, top: 'O(mn)', bot: 'W^{\\top} v', sub: 'Input Grad'},
    {x: 681, grow: tMmBwdW, c1: P.coral, c2: P.gold, top: 'O(mn)', bot: 'v z^{\\top}', sub: 'Weight Grad'},
  ];

  for (const bar of mmBars) {
    const curH = barHMn * bar.grow;
    if (curH > 2) {
      g.gradRect([bar.x, baseY - curH, barW, curH], bar.c1, bar.c2, {
        dir: 'y',
        line: bar.c1,
        st: 2.0,
        a: intro * (0.25 + 0.65 * bar.grow),
        glow: 8 * tFocus,
        main: true,
      });
      g.tex(bar.top, bar.x + barW * 0.5, baseY - curH - 26, 26, 'formula', {
        color: bar.c1,
        a: intro * bar.grow,
      });
    }
    g.tex(bar.bot, bar.x + barW * 0.5, baseY + 32, 24, 'formula', {
      color: P.white,
      a: intro * (0.3 + 0.7 * bar.grow),
    });
    safeText(g, bar.sub, bar.x + barW * 0.5, baseY + 66, 20, 'gloss', {
      color: P.gloss,
      a: intro * (0.3 + 0.7 * bar.grow),
    });
  }

  // Golden parity line across all three O(mn) bars
  if (tFocus > 0.01) {
    const lineY = baseY - barHMn;
    g.line([140, lineY, mix(140, 865, tFocus), lineY], P.gold, 2.4, intro * tFocus * 0.9, false, false, true, 8 * tFocus);
  }

  // --- RIGHT UPPER PANEL (x: 1025..1810): Activation O(m^2) -> O(m) Drop ---
  g.line([1025, baseY, 1810, baseY], P.gloss, 2.2, intro * 0.85, false, true);
  safeText(g, 'Element-Wise Activation', 1418, 148, 24, 'anchor', {
    color: P.green,
    a: intro * (0.35 + 0.65 * tActNaive),
  });

  const barHOm = 74;
  const barHOm2 = 232;
  const actBars = [
    {x: 1080, h: barHOm, grow: 0.35 + 0.65 * tActNaive, c1: P.green, c2: P.cyan, latex: 'O(m)', bot: '\\sigma(z)', sub: 'Forward'},
    {x: 1338, h: barHOm2, grow: 0.22 + 0.78 * tActNaive, c1: P.coral, c2: P.magenta, latex: 'O(m^2)', bot: '\\text{Eq. 7.71}', sub: 'Naive Dense'},
    {x: 1596, h: barHOm, grow: tActOm, c1: P.green, c2: P.gold, latex: 'O(m)', bot: "\\sigma'(z)\\odot v", sub: 'Hadamard'},
  ];

  for (let idx = 0; idx < actBars.length; idx++) {
    const bar = actBars[idx];
    const curH = bar.h * bar.grow;
    const dimNaive = idx === 1 ? mix(1, 0.35, tActOm) : 1;
    if (curH > 2) {
      g.gradRect([bar.x, baseY - curH, barW, curH], bar.c1, bar.c2, {
        dir: 'y',
        line: bar.c1,
        st: 2.0,
        a: intro * (0.25 + 0.65 * bar.grow) * dimNaive,
        glow: idx === 2 ? 10 * tActOm : 0,
        main: true,
      });
      g.tex(bar.latex, bar.x + barW * 0.5, baseY - curH - 26, 26, 'formula', {
        color: bar.c1,
        a: intro * bar.grow * dimNaive,
      });
    }
    g.tex(bar.bot, bar.x + barW * 0.5, baseY + 32, 22, 'formula', {
      color: P.white,
      a: intro * (0.28 + 0.72 * bar.grow),
    });
    safeText(g, bar.sub, bar.x + barW * 0.5, baseY + 66, 20, 'gloss', {
      color: P.gloss,
      a: intro * (0.28 + 0.72 * bar.grow),
    });
  }

  // Golden compression arc dropping O(m^2) down to O(m)
  if (tActDrop > 0.01) {
    g.bezier(
      [1338 + barW + 10, baseY - barHOm2 + 12],
      [1580, baseY - barHOm2 + 18],
      [1650, baseY - barHOm - 75],
      [1675, baseY - barHOm - 48],
      P.gold,
      {st: 3.4, a: intro * tActDrop, t: tActDrop, arrow: true, main: true, glow: 10 * tActDrop},
    );
  }

  // Subtle horizontal divider above modern gated activation apparatus
  g.line([160, 582, 1760, 582], P.axis, 1.2, intro * (0.18 + 0.32 * tModern), false, false);

  // --- LOWER STAGE (y: 615..845): Modern Gated Activation Geometry (O(m)) ---
  const gateA = intro * (0.22 + 0.78 * tModern);
  const gx0 = 330;
  const gMid = 720;
  const gSig = 965;
  const gMul = 1235;
  const gOut = 1525;
  const yCenter = 728;
  const yTop = 656;
  const yBot = 800;

  drawMedallion(g, gx0, yCenter, 32, {latex: 'x', color: P.cyan, a: gateA, texSize: 28, glow: 6 * tModern, main: true});

  // Upper linear projection + scalar gate branch
  g.bezier([gx0 + 34, yCenter - 10], [490, yTop], [560, yTop], [gMid - 66, yTop], P.cyan, {
    st: 2.6,
    a: gateA * 0.9,
    t: 0.25 + 0.75 * tModern,
    arrow: true,
    main: true,
  });
  g.gradRect([gMid - 62, yTop - 30, 124, 60], P.lightCyan, P.bg, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.0,
    a: gateA * 0.45,
    main: true,
  });
  g.tex('W_1 x', gMid, yTop, 26, 'formula', {color: P.white, a: gateA});

  g.bezier([gMid + 64, yTop], [840, yTop], [880, yTop], [gSig - 36, yTop], P.lightCyan, {
    st: 2.6,
    a: gateA * 0.9,
    t: 0.25 + 0.75 * tModern,
    arrow: true,
    main: true,
  });
  drawMedallion(g, gSig, yTop, 32, {latex: '\\sigma', color: P.green, a: gateA, texSize: 28, glow: 8 * tModern, main: true});

  // Lower linear projection branch
  g.bezier([gx0 + 34, yCenter + 10], [490, yBot], [560, yBot], [gMid - 66, yBot], P.blue, {
    st: 2.6,
    a: gateA * 0.9,
    t: 0.25 + 0.75 * tModern,
    arrow: true,
    main: true,
  });
  g.gradRect([gMid - 62, yBot - 30, 124, 60], P.blue, P.bg, {
    dir: 'x',
    line: P.blue,
    st: 2.0,
    a: gateA * 0.45,
    main: true,
  });
  g.tex('W_2 x', gMid, yBot, 26, 'formula', {color: P.white, a: gateA});

  // Both branches converge into glowing entrywise Hadamard gate o
  g.bezier([gSig + 34, yTop], [1110, yTop], [1155, yCenter - 14], [gMul - 38, yCenter - 8], P.green, {
    st: 2.8,
    a: gateA * (0.4 + 0.6 * tGated),
    t: 0.25 + 0.75 * tGated,
    arrow: true,
    main: true,
  });
  g.bezier([gMid + 64, yBot], [1050, yBot], [1145, yCenter + 16], [gMul - 38, yCenter + 8], P.blue, {
    st: 2.8,
    a: gateA * (0.4 + 0.6 * tGated),
    t: 0.25 + 0.75 * tGated,
    arrow: true,
    main: true,
  });

  drawMedallion(g, gMul, yCenter, 34, {
    latex: '\\odot',
    color: P.gold,
    a: gateA * (0.35 + 0.65 * tGated),
    texSize: 34,
    glow: 12 * tGated,
    main: true,
  });

  // Final gated output with O(m) parity tag
  g.bezier([gMul + 38, yCenter], [1350, yCenter], [1385, yCenter], [gOut - 92, yCenter], P.gold, {
    st: 3.0,
    a: gateA * (0.3 + 0.7 * tGated),
    t: 0.2 + 0.8 * tGated,
    arrow: true,
    main: true,
    glow: 8 * tOmParity,
  });
  g.tex(`\\textcolor{${P.green}}{O(m)}`, gOut + 36, yCenter, 34, 'formula', {
    color: P.green,
    a: intro * (0.2 + 0.8 * tOmParity),
    glow: 8 * tOmParity,
  });
  safeText(g, 'Gated Ops', gOut + 36, yCenter + 48, 21, 'gloss', {
    color: P.gloss,
    a: intro * (0.2 + 0.8 * tOmParity),
  });
}

// ===========================================================================
// s10 · loss_module_backward_functions (2699f)
// Three clean frameless rows: MSE, Logistic (Eq. 7.74), Cross-Entropy (Eq. 7.75)
// ===========================================================================
function lossModuleBackwardFunctions(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const tScalar = on(b, 'scalarRule', 48);
  const tMseIn = on(b, 'mseIntro', 44);
  const tMseEq = on(b, 'focus', 44);
  const tLogIn = on(b, 'logIntro', 44);
  const tLogEq = on(b, 'logEq', 46);
  const tCeIn = on(b, 'ceIntro', 44);
  const tCeEq = on(b, 'ceEq', 46);
  const tSoft = on(b, 'softmaxNote', 28);

  // Top scalar-output backward rule
  if (tScalar > 0.01) {
    g.tex(`M : \\mathbb{R}^m \\to \\mathbb{R} \\;\\implies\\; B[M, z](\\textcolor{${P.coral}}{v}) = \\textcolor{${P.gold}}{\\frac{\\partial M}{\\partial z}} \\cdot \\textcolor{${P.coral}}{v}`,
      960,
      86,
      36,
      'formula',
      {color: P.white, a: intro, write: tScalar, glow: 4},
    );
  }

  // Subtle horizontal hairlines separating the three rows (zero card frames!)
  g.line([110, 378, 1810, 378], P.axis, 1.2, intro * 0.28, false, false);
  g.line([110, 616, 1810, 616], P.axis, 1.2, intro * 0.28, false, false);

  // =========================================================================
  // ROW 1 (y: 175..355): Squared Error Loss (MSE)
  // =========================================================================
  const r1Y = 266;
  const r1A = intro * (0.35 + 0.65 * tMseIn);
  g.line([96, r1Y - 64, 96, r1Y + 52], P.cyan, 4.0, r1A * 0.85, false, true, false, 6 * tMseEq);
  safeText(g, 'Squared Error', 120, r1Y - 56, 22, 'anchor', {
    color: P.cyan,
    a: r1A,
    align: 'left',
  });
  const [msePreA, msePostA] = phaseSwap(tMseEq);
  if (r1A * msePreA > 0.01) {
    g.tex(`\\ell_{\\mathrm{MSE}}(z) = \\tfrac{1}{2}(z - y)^2`,
      120,
      r1Y + 8,
      32,
      'formula',
      {color: P.gloss, a: r1A * msePreA, align: 'left'},
    );
  }
  if (msePostA > 0.01) {
    g.tex(`B[\\ell_{\\mathrm{MSE}}, \\textcolor{${P.cyan}}{z}](\\textcolor{${P.coral}}{v}) = (\\textcolor{${P.cyan}}{z} - \\textcolor{${P.green}}{y}) \\cdot \\textcolor{${P.coral}}{v}`,
      120,
      r1Y + 8,
      34,
      'formula',
      {color: P.white, a: intro * msePostA, align: 'left', glow: 4 * msePostA},
    );
  }

  // Row 1 Right Mini-Geometry: Parabola + residual segment z - y
  const ax1 = createAxes2D({
    x0: 1245,
    y0: 342,
    x1: 1765,
    y1: 185,
    xRange: [-1.4, 2.2],
    yRange: [-0.08, 1.55],
  });
  drawAxes2D(g, ax1, {a: r1A * 0.85, gridAlpha: 0, main: true});
  drawCurve2D(g, ax1, z => mseCurve(z, 0.35), {
    steps: 64,
    color: P.cyan,
    st: 3.2,
    a: r1A,
    t: 0.35 + 0.65 * tMseIn,
    glow: 7,
    main: true,
  });
  const yTarget1 = 0.35;
  const zCur1 = 1.58;
  const pxY1 = ax1.px(yTarget1);
  const pxZ1 = ax1.px(zCur1);
  const pyZ1 = ax1.py(mseCurve(zCur1, yTarget1));
  drawGlowDot(g, pxY1, ax1.py(0), 6.0, P.green, {a: r1A, glow: 8});
  drawGlowDot(g, pxZ1, pyZ1, 6.5, P.cyan, {a: r1A, glow: 8});
  g.line([pxZ1, ax1.y0, pxZ1, pyZ1], P.cyan, 1.8, r1A * 0.6, false, false, true);
  // Golden horizontal residual segment z - y
  if (tMseEq > 0.01) {
    g.line([pxY1, ax1.y0 - 24, mix(pxY1, pxZ1, tMseEq), ax1.y0 - 24], P.gold, 3.6, intro * tMseEq, true, true, false, 9 * tMseEq);
    g.tex('z - y', (pxY1 + pxZ1) * 0.5, ax1.y0 - 50, 23, 'formula', {color: P.gold, a: intro * tMseEq});
  }
  g.tex('y', pxY1, ax1.y0 + 22, 20, 'formula', {color: P.green, a: r1A});
  g.tex('z', pxZ1, ax1.y0 + 22, 20, 'formula', {color: P.cyan, a: r1A});

  // =========================================================================
  // ROW 2 (y: 415..585): Binary Logistic Loss (Eq. 7.74 · Eq. 2.6)
  // =========================================================================
  const r2Y = 502;
  const r2A = intro * (0.28 + 0.72 * tLogIn);
  g.line([96, r2Y - 64, 96, r2Y + 56], P.gold, 4.0, r2A * 0.85, false, true, false, 6 * tLogEq);
  safeText(g, 'Logistic Loss', 120, r2Y - 58, 22, 'anchor', {
    color: P.gold,
    a: r2A,
    align: 'left',
  });
  const [logPreA, logPostA] = phaseSwap(tLogEq);
  if (r2A * logPreA > 0.01) {
    g.tex(`\\text{Eq. 7.74} \\;\\; (\\text{via Eq. 2.6})`, 120, r2Y + 8, 28, 'formula', {
      color: P.gloss,
      a: r2A * logPreA,
      align: 'left',
    });
  }
  if (logPostA > 0.01) {
    g.tex(`B[\\ell_{\\mathrm{logistic}}, \\textcolor{${P.cyan}}{t}](\\textcolor{${P.coral}}{v}) = \\left(\\frac{1}{1+e^{-\\textcolor{${P.cyan}}{t}}} - \\textcolor{${P.green}}{y}\\right) \\cdot \\textcolor{${P.coral}}{v}`,
      120,
      r2Y + 8,
      31,
      'formula',
      {color: P.white, a: intro * logPostA, align: 'left', glow: 4 * logPostA},
    );
  }

  // Row 2 Right Mini-Geometry: Sigmoid curve + vertical probability gap sigma(t) - y
  const ax2 = createAxes2D({
    x0: 1245,
    y0: 575,
    x1: 1765,
    y1: 420,
    xRange: [-3.5, 3.5],
    yRange: [-0.08, 1.12],
  });
  drawAxes2D(g, ax2, {a: r2A * 0.85, gridAlpha: 0, main: true});
  drawCurve2D(g, ax2, sigmoid, {
    steps: 72,
    color: P.gold,
    st: 3.2,
    a: r2A,
    t: 0.28 + 0.72 * tLogIn,
    glow: 7,
    main: true,
  });
  // Target y = 1 horizontal line
  const pyOne = ax2.py(1.0);
  g.line([ax2.x0, pyOne, ax2.x1, pyOne], P.green, 1.8, r2A * 0.72, false, false, true);
  g.tex('y=1', ax2.x1 - 32, pyOne - 18, 20, 'formula', {color: P.green, a: r2A});
  const tVal = -0.35;
  const pxT = ax2.px(tVal);
  const pySig = ax2.py(sigmoid(tVal));
  drawGlowDot(g, pxT, pySig, 6.5, P.gold, {a: r2A, glow: 8});
  if (tLogEq > 0.01) {
    g.line([pxT, pyOne, pxT, mix(pyOne, pySig, tLogEq)], P.coral, 3.6, intro * tLogEq, true, true, false, 9 * tLogEq);
    g.tex(`\\sigma(t) - y`, pxT - 76, (pyOne + pySig) * 0.5, 22, 'formula', {color: P.coral, a: intro * tLogEq});
  }

  // =========================================================================
  // ROW 3 (y: 645..835): Multi-Class Cross-Entropy Loss (Eq. 7.75 · Eq. 2.17)
  // =========================================================================
  const r3Y = 735;
  const r3A = intro * (0.28 + 0.72 * tCeIn);
  g.line([96, r3Y - 66, 96, r3Y + 76], P.purple, 4.0, r3A * 0.85, false, true, false, 6 * tCeEq);
  safeText(g, 'Cross-Entropy', 120, r3Y - 62, 22, 'anchor', {
    color: P.purple,
    a: r3A,
    align: 'left',
  });
  const [cePreA, cePostA] = phaseSwap(tCeEq);
  if (r3A * cePreA > 0.01) {
    g.tex(`\\text{Eq. 7.75} \\;\\; (\\text{via Eq. 2.17})`, 120, r3Y + 2, 28, 'formula', {
      color: P.gloss,
      a: r3A * cePreA,
      align: 'left',
    });
  }
  if (cePostA > 0.01) {
    g.tex(`B[\\ell_{\\mathrm{ce}}, \\textcolor{${P.cyan}}{t}](\\textcolor{${P.coral}}{v}) = (\\textcolor{${P.purple}}{\\phi} - \\textcolor{${P.green}}{e_y}) \\cdot \\textcolor{${P.coral}}{v}`,
      120,
      r3Y + 2,
      34,
      'formula',
      {color: P.white, a: intro * cePostA, align: 'left', glow: 4 * cePostA},
    );
  }
  if (tSoft > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\phi} = \\mathrm{softmax}(\\textcolor{${P.cyan}}{t})`, 120, r3Y + 66, 25, 'formula', {
      color: P.gloss,
      a: intro * tSoft,
      align: 'left',
    });
  }

  // Row 3 Right Mini-Geometry: Softmax distribution bars phi vs one-hot target e_y
  const bX0 = 1265;
  const bY0 = 815;
  const bMaxH = 152;
  const bGap = 96;
  const bW = 54;
  g.line([1245, bY0, 1765, bY0], P.gloss, 2.0, r3A * 0.85, false, true);

  for (let k = 0; k < SOFTMAX_PHI.length; k++) {
    const bx = bX0 + k * bGap;
    const isTrue = k === SOFTMAX_TRUE_CLASS;
    const hPhi = SOFTMAX_PHI[k] * bMaxH * (0.25 + 0.75 * tCeIn);

    // One-hot target hollow green outline at true class y
    if (isTrue) {
      g.rect([bx - 4, bY0 - bMaxH, bW + 8, bMaxH], P.green, 2.4, r3A * 0.9, true, true, 6 * tCeEq);
      g.tex('e_y', bx + bW * 0.5, bY0 - bMaxH - 20, 22, 'formula', {color: P.green, a: r3A});
    }

    // Softmax probability bar phi_k
    g.gradRect([bx, bY0 - hPhi, bW, hPhi], P.purple, P.cyan, {
      dir: 'y',
      line: P.purple,
      st: 1.6,
      a: r3A * 0.82,
      glow: isTrue ? 8 * tCeEq : 0,
      main: true,
    });

    // Signed error arrow at true class (phi_y - 1)
    if (isTrue && tCeEq > 0.01) {
      g.line([bx + bW + 18, bY0 - bMaxH + 4, bx + bW + 18, bY0 - hPhi - 4], P.coral, 3.0, intro * tCeEq, true, false, false, 8 * tCeEq);
    }

    g.tex(isTrue ? '\\phi_y' : `\\phi_${k + 1}`, bx + bW * 0.5, bY0 + 24, 20, 'formula', {
      color: isTrue ? P.green : P.gloss,
      a: r3A,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene registry & Act 4 export
// ---------------------------------------------------------------------------

const scenes: Record<string, Draw> = {
  mm_module_forward_setup: mmModuleForwardSetup,
  mm_backward_input_derivation: mmBackwardInputDerivation,
  mm_backward_transpose_reveal: mmBackwardTransposeReveal,
  mm_backward_bias_identity: mmBackwardBiasIdentity,
  mm_weight_tensor_question: mmWeightTensorQuestion,
  mm_weight_outer_product: mmWeightOuterProduct,
  hebbian_synapse_and_rank_one: hebbianSynapseAndRankOne,
  activation_diagonal_jacobian: activationDiagonalJacobian,
  complexity_check_and_modern_activations: complexityCheckAndModernActivations,
  loss_module_backward_functions: lossModuleBackwardFunctions,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
