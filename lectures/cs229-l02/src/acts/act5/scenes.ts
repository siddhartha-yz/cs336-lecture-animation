// Stanford CS229 L02 · Act 5 (Normal Equations Preview, Matrix Derivatives & Trace Calculus)
// True 3Blue1Brown v4 Pure-English Cinema v3 — 10 scenes (l02_41..l02_50):
// 0 CJK on canvas, 0 idle camera jitter, 0 PPT clutter, 100% Orus English word-timed cues.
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
  cueFrame,
  drawAxes2D,
  drawBracket,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  FOUR_LINE_PREVIEW,
  GD_BOWL_TRAIL,
  SYM_3X3_IDX,
  TRACE_MAT_4X4,
  TRACE_SUM_4X4,
  bowlContour3D,
  bowlLoss,
  oneStepJumpArc,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

const JUMP_ARC_3D = oneStepJumpArc(56);

/** Helper: draw a glowing partial 3D polyline from u=0 to u=t with pure floating-point tip interpolation. */
function drawPartialCurve3D(
  g: Stage,
  cam: ReturnType<typeof makeCam3D>,
  pts: readonly Vec3[],
  t: number,
  color: string,
  opts: {st?: number; a?: number; dashed?: boolean; glow?: number; main?: boolean} = {},
): Vec3 | null {
  const u = clamp(t);
  if (u <= 0.002 || pts.length < 2) return null;
  const maxIdx = u * (pts.length - 1);
  const full = Math.floor(maxIdx);
  const frac = maxIdx - full;
  const slice: Vec3[] = pts.slice(0, full + 1);
  let tip: Vec3 = pts[full];
  if (full < pts.length - 1 && frac > 0.001) {
    const a = pts[full];
    const b = pts[full + 1];
    tip = [mix(a[0], b[0], frac), mix(a[1], b[1], frac), mix(a[2], b[2], frac)];
    slice.push(tip);
  }
  drawCurve3D(g, cam, slice, color, opts);
  return tip;
}

/** Helper: draw a circular arrow arc on 2D canvas using pure floating-point sampling. */
function drawArcArrow(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  ang0: number,
  ang1: number,
  color: string,
  {st = 2.6, a = 1, glow = 8, segs = 28, arrow = true, dashed = false, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    arrow?: boolean;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.004 || Math.abs(ang1 - ang0) < 0.01) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(ang0, ang1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
  if (arrow && pts.length >= 2) {
    const p1 = pts[pts.length - 1];
    const p0 = pts[pts.length - 2];
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const head = 13;
    const wing = 6.5;
    g.path(
      [
        [p1[0] - ux * head + uy * wing, p1[1] - uy * head - ux * wing],
        p1,
        [p1[0] - ux * head - uy * wing, p1[1] - uy * head + ux * wing],
      ],
      color,
      st,
      a,
      false,
      false,
      glow,
    );
  }
}

/** Helper: draw an m x n glowing matrix grid with crisp brackets and per-cell painter callback. */
function drawMatrixGrid(
  g: Stage,
  x: number,
  y: number,
  rows: number,
  cols: number,
  cellW: number,
  cellH: number,
  gap: number,
  bracketColor: string,
  a: number,
  paintCell: (r: number, c: number, bx: number, by: number, bw: number, bh: number) => void,
  {hook = 16, main = true, bracketGlow = 0}: {hook?: number; main?: boolean; bracketGlow?: number} = {},
): {w: number; h: number} {
  const w = cols * cellW + (cols - 1) * gap;
  const h = rows * cellH + (rows - 1) * gap;
  if (a <= 0.004) return {w, h};
  const padX = 16;
  const padY = 12;
  drawBracket(g, x - padX, y - padY, y + h + padY, 'left', {
    color: bracketColor,
    st: 2.8,
    a,
    hook,
    glow: bracketGlow,
    main,
  });
  drawBracket(g, x + w + padX, y - padY, y + h + padY, 'right', {
    color: bracketColor,
    st: 2.8,
    a,
    hook,
    glow: bracketGlow,
    main,
  });
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bx = x + c * (cellW + gap);
      const by = y + r * (cellH + gap);
      paintCell(r, c, bx, by, cellW, cellH);
    }
  }
  return {w, h};
}

// ===========================================================================
// s01 · l02_41_one_step_jump_preview (2744f)
// 3D Convex Quadratic Loss Bowl + Golden One-Step Jump + 4-Line Algebra Preview
// ===========================================================================
function oneStepJumpPreview(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const wNorm = on(b, 'normalEq', 54);
  const tOther = on(b, 'otherModels', 52);
  const tLinear = on(b, 'linearOnly', 56);
  const tOld = on(b, 'oldWay', 54, 150);
  const tTool = on(b, 'toolkit', 54);
  const tFour = on(b, 'fourLines', 48);
  const tJump = on(b, 'jump', 66);

  // Smooth deterministic 3D orbital glide that settles cleanly before the finale plateau
  const orbitT = ease(b.frame / Math.max(1, cueFrame(b, 'jump') + 60));
  const yaw = mix(-0.76, -0.52, orbitT);
  const pitch = mix(0.47, 0.51, orbitT);
  const cam = makeCam3D({
    yaw,
    pitch,
    dist: 6.85,
    cx: 560,
    cy: 462,
    scale: 940,
    target: [0, 0, 0.72],
  });

  // Base 3D grid & coordinate axes
  drawGrid3D(g, cam, {
    xRange: [-2.0, 2.0],
    yRange: [-2.0, 2.0],
    z: 0,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.64,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.0, 2.0],
    yRange: [-2.0, 2.0],
    zRange: [0, 2.3],
    origin: [-2.0, -2.0, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.8,
    st: 2.0,
    main: true,
  });

  // Axis symbol labels projected cleanly in 3D space
  const pX = cam.project([2.18, -2.0, 0]);
  const pY = cam.project([-2.0, 2.22, 0]);
  const pZ = cam.project([-2.0, -2.0, 2.65]);
  if (pX.visible) g.tex(`\\textcolor{${P.cyan}}{\\theta_0}`, pX.x + 12, pX.y + 4, 24, 'formula', {a: intro * 0.9});
  if (pY.visible) g.tex(`\\textcolor{${P.cyan}}{\\theta_1}`, pY.x - 14, pY.y + 6, 24, 'formula', {a: intro * 0.9});
  if (pZ.visible) g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, pZ.x - 16, pZ.y - 26, 26, 'formula', {a: intro * 0.95});

  // Painter-sorted translucent 3D convex quadratic bowl
  drawSurface3D(g, cam, (u, v) => bowlLoss(u, v), [-1.8, 1.8], [-1.8, 1.8], {
    nu: 24,
    nv: 24,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.55,
    a: intro * 0.56,
    shadeStrength: 0.52,
    zClip: [0, 2.15],
    yMaxScreen: 850,
    main: true,
  });

  // Subtle contour rings inside the bowl
  for (const lvl of [0.22, 0.68, 1.35]) {
    drawCurve3D(g, cam, bowlContour3D(lvl, 56), P.lightCyan, {
      st: 1.2,
      a: intro * 0.34,
      dashed: true,
    });
  }

  // Iterative gradient descent blue-cyan trail (fades smoothly into ghost when closed-form jump arrives)
  const gdProg = onAt(b, 24, 420);
  const gdDim = mix(0.9, 0.34, tLinear);
  drawPartialCurve3D(g, cam, GD_BOWL_TRAIL, gdProg, P.cyan, {
    st: 2.6,
    a: intro * gdDim,
    dashed: true,
    glow: 6,
    main: true,
  });
  for (let i = 0; i < GD_BOWL_TRAIL.length; i += 2) {
    const beadA = ease((gdProg * (GD_BOWL_TRAIL.length - 1) - i) / 1.5);
    if (beadA <= 0.01) continue;
    const pr = cam.project(GD_BOWL_TRAIL[i]);
    if (pr.visible) {
      g.dot(
        pr.x,
        pr.y,
        i === 0 ? 6.5 : 3.2,
        i === 0 ? P.lightCyan : P.cyan,
        intro * gdDim * beadA * 0.88,
        false,
        4,
      );
    }
  }

  // Optimal bowl minimum green-gold beacon theta*
  const optP = cam.project([0, 0, 0.04]);
  if (optP.visible) {
    const ringRadius = mix(14, 21, Math.max(tLinear * 0.5, tJump));
    drawRing(g, optP.x, optP.y, ringRadius, P.green, {
      st: 2.6,
      a: intro * mix(0.6, 1, Math.max(tLinear, tJump)),
      glow: 12,
    });
    drawGlowDot(g, optP.x, optP.y, 7.4, P.green, {a: intro, glow: 14, core: P.gold, coreRatio: 0.48});
    g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, optP.x + 28, optP.y - 16, 26, 'formula', {
      a: intro * mix(0.7, 1, wNorm),
      align: 'left',
      glow: 6,
    });
  }

  // Blazing golden parabolic one-step jump arc over the bowl at linearOnly@1200, flaring at jump@2484
  const arcT = on(b, 'linearOnly', 78);
  if (arcT > 0.005) {
    const glowAmt = mix(12, 22, tJump);
    const tip = drawPartialCurve3D(g, cam, JUMP_ARC_3D, arcT, P.gold, {
      st: mix(3.8, 4.8, tJump),
      a: ease(arcT * 2.5),
      glow: glowAmt,
      main: true,
    });
    if (tip) {
      const tp = cam.project(tip);
      if (tp.visible) {
        drawGlowDot(g, tp.x, tp.y, mix(8.5, 10.5, tJump), P.yellow, {
          a: ease(arcT * 2),
          glow: 18,
          core: P.white,
          coreRatio: 0.5,
        });
      }
    }
    if (tJump > 0.01 && optP.visible) {
      const ringR = mix(14, 56, tJump);
      const ringA = (1 - tJump * 0.72) * Math.min(1, tJump * 4);
      drawRing(g, optP.x, optP.y, ringR, P.gold, {st: 3.0, a: ringA, glow: 14});
    }
  }

  // Right Stage: Closed-Form Equation, Scope Contrast & 4-Line Proof Preview
  const rx = 1135;
  const rxEnd = 1845;
  const rMid = (rx + rxEnd) * 0.5;

  if (wNorm > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\theta^*} = (\\textcolor{${P.cyan}}{X}^T \\textcolor{${P.cyan}}{X})^{-1} \\textcolor{${P.cyan}}{X}^T \\textcolor{${P.green}}{y}`, rMid, 138, 39, 'formula', {
      a: ease(wNorm * 1.4),
      write: wNorm,
      glow: 8 * tJump,
    });
    g.line([rx + 40, 186, rxEnd - 40, 186], P.gold, 1.8, wNorm * 0.55, false, true, false, 6);
  }

  // Minimalist Model Family Scope (pure EN 1–3 word tags, no prose)
  const scopeDim = mix(1, 0.36, tTool);
  if (tOther > 0.005) {
    const sy1 = 250;
    const sy2 = 316;
    const linBright = mix(0.65, 1, tLinear) * scopeDim;
    drawGlowDot(g, rx + 26, sy1, 7, P.green, {a: tOther * linBright, glow: 10});
    safeText(g, 'Linear Regression', rx + 52, sy1, 24, 'anchor', {
      color: P.white,
      a: tOther * linBright,
      align: 'left',
    });
    safeText(g, 'Closed-Form', rxEnd - 12, sy1, 22, 'gloss', {
      color: P.gold,
      a: tOther * linBright,
      align: 'right',
    });

    const othBright = mix(1, 0.55, tLinear) * scopeDim;
    drawRing(g, rx + 26, sy2, 7.5, P.coral, {st: 2.4, a: tOther * othBright, glow: 8});
    safeText(g, 'GLM / Logistic / NN', rx + 52, sy2, 24, 'anchor', {
      color: P.gloss,
      a: tOther * othBright,
      align: 'left',
    });
    safeText(g, 'Iterative GD', rxEnd - 12, sy2, 22, 'gloss', {
      color: P.coral,
      a: tOther * othBright,
      align: 'right',
    });

    g.line([rx + 18, 362, rxEnd - 18, 362], P.axis, 1.2, tOther * 0.35 * scopeDim, false, false);
  }

  // Tedious entrywise derivatives struck cleanly when matrix calculus toolkit enters
  if (tOld > 0.005) {
    const oldFade = tOld * (1 - 0.65 * tFour);
    const cyOld = 420;
    g.tex(
      `\\frac{\\partial J}{\\partial \\theta_0} = 0,\\; \\frac{\\partial J}{\\partial \\theta_1} = 0,\\; \\dots,\\; \\frac{\\partial J}{\\partial \\theta_n} = 0`,
      rMid,
      cyOld,
      23,
      'formula',
      {
        color: P.gloss,
        a: oldFade * 0.8,
      },
    );
    if (tTool > 0.01) {
      const strikeX = mix(rx + 60, rxEnd - 60, tTool);
      g.line([rx + 60, cyOld, strikeX, cyOld], P.coral, 2.4, tTool * (1 - 0.55 * tFour) * 0.85, false, false, false, 6);
    }
  }

  // Four glowing real-math proof lines (ZERO placeholder bars!)
  if (tFour > 0.005) {
    const baseY = 504;
    const rowStep = 82;
    const fourStart = cueFrame(b, 'fourLines');
    FOUR_LINE_PREVIEW.forEach((item, idx) => {
      const rowT = onAt(b, fourStart + idx * 28, 36);
      if (rowT <= 0.005) return;
      const ry = baseY + idx * rowStep;
      const isLast = idx === 3;
      const col = isLast ? P.gold : idx === 1 ? P.purple : P.cyan;
      const col2 = isLast ? P.yellow : idx === 1 ? P.magenta : P.lightCyan;
      g.gradRect([rx + 14, ry - 20, 6, 40], col, col2, {
        dir: 'y',
        line: col,
        st: 0.5,
        a: rowT,
        glow: isLast ? 14 : 7,
        main: true,
      });
      g.text(item.step, rx + 40, ry, 21, 'number', {color: col, a: rowT * 0.9, align: 'center'});
      g.tex(item.latex, rx + 68, ry, isLast ? 26 : 22, 'formula', {
        color: isLast ? P.gold : P.white,
        a: rowT,
        align: 'left',
        glow: isLast ? 8 : 0,
      });
    });
  }
}

// ===========================================================================
// s02 · l02_42_gradient_vector_definition (2576f)
// Scalar Map J: R^{n+1} -> R + Column Gradient Vector + Three-Step Blueprint
// ===========================================================================
function gradientVectorDefinition(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tMap = on(b, 'mapping', 48);
  const wGrad = on(b, 'gradDef', 52);
  const swapT = on(b, 'colVec', 56);
  const wCol = on(b, 'colVec', 48, 30);
  const tPart = on(b, 'partials', 60);
  const tExt = on(b, 'extremum', 56);
  const tRoad = on(b, 'roadmap', 48);

  // LEFT ZONE (x=88..520): Scalar function J: R^{n+1} -> R visual flow
  const mapA = intro * mix(0.45, 1, tMap) * mix(1, 0.58, tExt);
  g.tex(`J : \\textcolor{${P.gold}}{\\mathbb{R}^{n+1}} \\longrightarrow \\textcolor{${P.coral}}{\\mathbb{R}}`, 305, 194, 34, 'formula', {
    a: mapA,
  });

  // Parameter column vector theta on left
  const vecX = 152;
  const vecY = 304;
  const cellH = 62;
  const cellW = 80;
  const gap = 12;
  drawMatrixGrid(
    g,
    vecX,
    vecY,
    4,
    1,
    cellW,
    cellH,
    gap,
    P.gold,
    mapA,
    (r, _c, bx, by, bw, bh) => {
      g.gradRect([bx, by, bw, bh], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.4,
        a: mapA * (r === 2 ? 0.14 : 0.24),
        main: true,
      });
      const sym = r === 0 ? '\\theta_0' : r === 1 ? '\\theta_1' : r === 2 ? '\\vdots' : '\\theta_n';
      g.tex(sym, bx + bw * 0.5, by + bh * 0.5, 24, 'formula', {
        color: P.gold,
        a: mapA * 0.95,
      });
    },
    {hook: 14, main: true},
  );
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, vecX + cellW * 0.5, vecY + 4 * cellH + 3 * gap + 50, 28, 'formula', {
    a: mapA,
  });

  // Luminous flow bezier into scalar coral orb J(theta)
  const orbX = 438;
  const orbY = 446;
  g.bezier([vecX + cellW + 26, orbY], [vecX + cellW + 95, orbY - 24], [orbX - 95, orbY + 24], [orbX - 44, orbY], P.coral, {
    st: 3.0,
    a: mapA * 0.9,
    t: ease(tMap * 1.3),
    arrow: true,
    glow: 10,
    main: true,
  });
  drawRing(g, orbX, orbY, 38, P.coral, {st: 2.6, a: mapA * 0.85, glow: 12, main: true});
  g.dot(orbX, orbY, 30, P.coral, mapA * 0.22, false, 8);
  g.tex(`\\textcolor{${P.coral}}{J(\\theta)}`, orbX, orbY, 26, 'formula', {a: mapA});
  g.tex(`\\in \\mathbb{R}`, orbX, orbY + 62, 24, 'formula', {color: P.gloss, a: mapA * 0.85});

  // CENTER STAGE (x=575..1215): Hero Gradient Column Vector Definition
  const centerX = 895;
  const centerDim = mix(1, 0.72, tRoad);
  const [symOutA, vecInA] = phaseSwap(swapT);

  if (wGrad > 0.005 && symOutA > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_\\theta J(\\theta)}`, centerX, 446, 54, 'formula', {
      a: symOutA * ease(wGrad * 1.4),
      write: wGrad,
      glow: 12,
    });
  }

  if (vecInA > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_\\theta J(\\theta)} \\in \\textcolor{${P.gold}}{\\mathbb{R}^{n+1}}`, centerX, 194, 38, 'formula', {
      a: vecInA * centerDim,
      write: wCol,
      glow: 8 * tPart,
    });

    const gColW = 152;
    const gColH = 78;
    const gGap = 14;
    const gColX = centerX - gColW * 0.5 + 72;
    const gColY = 268;
    const gEntries: readonly string[] = [
      `\\dfrac{\\partial J}{\\partial \\textcolor{${P.gold}}{\\theta_0}}`,
      `\\dfrac{\\partial J}{\\partial \\textcolor{${P.gold}}{\\theta_1}}`,
      `\\vdots`,
      `\\dfrac{\\partial J}{\\partial \\textcolor{${P.gold}}{\\theta_n}}`,
    ];

    g.tex(`\\textcolor{${P.gold}}{\\nabla_\\theta J(\\theta)} =`, gColX - 42, gColY + 2 * gColH + 1.5 * gGap, 32, 'formula', {
      a: vecInA * centerDim,
      align: 'right',
    });

    drawMatrixGrid(
      g,
      gColX,
      gColY,
      4,
      1,
      gColW,
      gColH,
      gGap,
      P.gold,
      vecInA * centerDim,
      (r, _c, bx, by, bw, bh) => {
        const isDots = r === 2;
        g.gradRect([bx, by, bw, bh], P.gold, P.orange, {
          dir: 'x',
          line: P.gold,
          st: isDots ? 0.8 : 1.5,
          a: vecInA * centerDim * (isDots ? 0.08 : 0.22),
          main: true,
        });
        g.tex(gEntries[r], bx + bw * 0.5, by + bh * 0.5, isDots ? 24 : 26, 'formula', {
          color: P.white,
          a: vecInA * centerDim,
        });
      },
      {hook: 16, main: true, bracketGlow: 6 * tPart},
    );

    // Floating-point vertical scanner bar gliding smoothly across partial derivatives during partials@1494
    const partStart = cueFrame(b, 'partials');
    const scanOut = onAt(b, partStart + 210, 64);
    if (tPart > 0.01 && scanOut < 0.995) {
      const scanU = onAt(b, partStart, 200);
      const scanA = ease(tPart * 2) * (1 - scanOut);
      const scanY = mix(gColY + gColH * 0.5, gColY + 3 * (gColH + gGap) + gColH * 0.5, scanU);
      g.gradRect([gColX - 4, scanY - gColH * 0.5, gColW + 8, gColH], P.gold, P.cyan, {
        dir: 'x',
        line: P.white,
        st: 2.0,
        a: scanA * 0.26,
        glow: 14,
        main: false,
      });
    }

    // Minimalist dimension line underneath
    g.line([centerX - 220, 704, centerX + 220, 704], P.gold, 2.0, vecInA * 0.45 * centerDim, false, true);
    g.tex(`(n + 1) \\times 1`, centerX, 748, 26, 'formula', {
      color: P.lightCyan,
      a: vecInA * 0.9 * centerDim,
    });
  }

  // RIGHT ZONE (x=1270..1835): Smooth Convex Extremum Tangent + Three-Step Blueprint
  const ax = createAxes2D({
    x0: 1325,
    y0: 432,
    x1: 1800,
    y1: 158,
    xRange: [-2.2, 2.2],
    yRange: [-0.15, 2.6],
  });

  if (tExt > 0.005) {
    drawAxes2D(g, ax, {
      a: tExt * 0.88,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [0, 1, 2],
      gridAlpha: 0.12,
      main: true,
    });
    drawCurve2D(g, ax, x => 0.52 * x * x + 0.18, {
      color: P.cyan,
      st: 3.4,
      a: tExt,
      t: ease(tExt * 1.25),
      glow: 10,
      main: true,
    });

    const slideT = on(b, 'extremum', 180, 30);
    const xt = mix(-1.65, 0, slideT);
    const yt = 0.52 * xt * xt + 0.18;
    const slope = 1.04 * xt;
    const dx = 0.72;
    const pA: Point = [ax.px(xt - dx), ax.py(yt - slope * dx)];
    const pB: Point = [ax.px(xt + dx), ax.py(yt + slope * dx)];
    const [slopedA, flatA] = crossfade(ease((slideT - 0.55) / 0.45));
    g.line([pA[0], pA[1], pB[0], pB[1]], P.coral, 3.0, tExt * slopedA, false, false, false, 8);
    g.line([pA[0], pA[1], pB[0], pB[1]], P.green, 3.4, tExt * flatA, false, false, false, 12);
    drawGlowDot(g, ax.px(xt), ax.py(yt), 7.5, P.gold, {a: tExt, glow: 14});

    g.tex(`\\textcolor{${P.gold}}{\\nabla_\\theta J(\\theta)} = \\textcolor{${P.green}}{\\vec{0}}`, 1562, 114, 32, 'formula', {
      a: tExt * flatA,
      glow: 8,
    });
  }

  // Lower-Right Three-Step Blueprint (matches spoken "three-step blueprint")
  if (tRoad > 0.005) {
    const steps: readonly {readonly en: string; readonly latex: string; readonly col: string}[] = [
      {en: 'Differentiate', latex: '\\nabla_\\theta J(\\theta)', col: P.purple},
      {en: 'Set to Zero', latex: '= \\vec{0}', col: P.green},
      {en: 'Solve', latex: '\\theta^*', col: P.gold},
    ];
    const startY = 534;
    const dy = 96;
    const roadStart = cueFrame(b, 'roadmap');
    steps.forEach((st, idx) => {
      const sT = onAt(b, roadStart + idx * 44, 34);
      if (sT <= 0.005) return;
      const ry = startY + idx * dy;
      drawGlowDot(g, 1345, ry, 7.5, st.col, {a: sT, glow: 10, main: true});
      if (idx < steps.length - 1) {
        const nextT = onAt(b, roadStart + (idx + 1) * 44, 24);
        g.line([1345, ry + 15, 1345, ry + dy - 15], P.axis, 2.0, nextT * 0.78, true, false);
      }
      safeText(g, st.en, 1374, ry, 23, 'anchor', {color: st.col, a: sT, align: 'left'});
      g.tex(st.latex, 1565, ry, 27, 'formula', {color: P.white, a: sT, align: 'left'});
    });
  }
}

// ===========================================================================
// s03 · l02_43_matrix_derivative_definition (2376f)
// Twin m x n Matrix Grids + Glowing Entry-to-Entry Flow Ribbon + Shape Conservation
// ===========================================================================
function matrixDerivativeDefinition(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tMatA = on(b, 'matA', 48);
  const wGradA = on(b, 'gradA', 52, 24);
  const tFocus = on(b, 'focus', 52);
  const tEntry = on(b, 'entryIJ', 52);
  const tShape = on(b, 'shapeLaw', 52);

  // Clean phaseSwap at top header: f: R^{m x n} -> R swaps cleanly into full implication at gradA@1134
  const [hdr1A, hdr2A] = phaseSwap(onAt(b, cueFrame(b, 'gradA') - 30, 56));
  if (hdr1A > 0.005) {
    g.tex(`f : \\textcolor{${P.cyan}}{\\mathbb{R}^{m \\times n}} \\longrightarrow \\textcolor{${P.green}}{\\mathbb{R}}`, 960, 114, 36, 'formula', {
      a: intro * hdr1A * mix(0.6, 1, tMatA),
    });
  }
  if (hdr2A > 0.005 && wGradA > 0.005) {
    g.tex(
      `f : \\textcolor{${P.cyan}}{\\mathbb{R}^{m \\times n}} \\longrightarrow \\textcolor{${P.green}}{\\mathbb{R}} \\qquad \\Longrightarrow \\qquad \\textcolor{${P.gold}}{\\nabla_A f(A)} \\in \\textcolor{${P.gold}}{\\mathbb{R}^{m \\times n}}`,
      960,
      114,
      36,
      'formula',
      {
        a: hdr2A * ease(wGradA * 1.4),
        write: wGradA,
        glow: 6 * tShape,
      },
    );
  }

  // Grid parameters: 4 rows (m) x 5 cols (n) for both A (left) and grad_A f(A) (right)
  const rows = 4;
  const cols = 5;
  const cw = 84;
  const ch = 76;
  const gap = 10;
  const gridW = cols * cw + (cols - 1) * gap; // 460
  const gridH = rows * ch + (rows - 1) * gap; // 334
  const leftX = 165;
  const rightX = 1295;
  const gridY = 282;

  const hiR = 1;
  const hiC = 2;
  const hiLeftCx = leftX + hiC * (cw + gap) + cw * 0.5;
  const hiLeftCy = gridY + hiR * (ch + gap) + ch * 0.5;
  const hiRightCx = rightX + hiC * (cw + gap) + cw * 0.5;
  const hiRightCy = gridY + hiR * (ch + gap) + ch * 0.5;

  // Left Matrix A (Cyan)
  const matAA = intro * ease(tMatA * 1.4 + 0.15);
  drawMatrixGrid(
    g,
    leftX,
    gridY,
    rows,
    cols,
    cw,
    ch,
    gap,
    P.cyan,
    matAA,
    (r, c, bx, by, bw, bh) => {
      const isHi = r === hiR && c === hiC;
      const onCross = r === hiR || c === hiC;
      const baseA = isHi ? mix(0.24, 0.72, tEntry) : onCross ? mix(0.16, 0.28, tEntry) : 0.14;
      g.gradRect([bx, by, bw, bh], isHi ? P.cyan : P.blue, isHi ? P.lightCyan : P.cyan, {
        dir: 'y',
        line: isHi ? P.white : P.cyan,
        st: isHi ? 2.4 : 1.1,
        a: matAA * baseA,
        glow: isHi ? 14 * tEntry : 0,
        main: true,
      });
      if (isHi && tEntry > 0.01) {
        g.tex(`A_{ij}`, bx + bw * 0.5, by + bh * 0.5, 25, 'formula', {
          color: P.white,
          a: tEntry,
          glow: 6,
        });
      } else if (r === 0 && c === 0) {
        g.tex(`A_{11}`, bx + bw * 0.5, by + bh * 0.5, 21, 'formula', {color: P.lightCyan, a: matAA * 0.75});
      } else if (r === rows - 1 && c === cols - 1) {
        g.tex(`A_{mn}`, bx + bw * 0.5, by + bh * 0.5, 21, 'formula', {color: P.lightCyan, a: matAA * 0.75});
      }
    },
    {hook: 18, main: true, bracketGlow: 8 * tShape},
  );
  g.tex(`\\textcolor{${P.cyan}}{A} \\in \\mathbb{R}^{m \\times n}`, leftX + gridW * 0.5, gridY + gridH + 56, 28, 'formula', {
    a: matAA,
  });

  // Central Scalar Function Orb f(A) in R
  const orbX = 960;
  const orbY = gridY + gridH * 0.5;
  const orbA = intro * tMatA;
  drawRing(g, orbX, orbY, 56, P.green, {st: 2.8, a: orbA * 0.9, glow: 14, main: true});
  drawRing(g, orbX, orbY, 66, P.lightCyan, {st: 1.2, a: orbA * 0.35, glow: 6});
  g.dot(orbX, orbY, 50, P.green, orbA * 0.16, false, 10);
  g.tex(`\\textcolor{${P.green}}{f(A)}`, orbX, orbY - 4, 30, 'formula', {a: orbA});
  g.tex(`\\in \\mathbb{R}`, orbX, orbY + 26, 20, 'formula', {color: P.gloss, a: orbA * 0.85});

  // Right Matrix Derivative nabla_A f(A) (Gold — exact same 4x5 shape)
  const gradMatA = ease(Math.max(wGradA, tFocus));
  drawMatrixGrid(
    g,
    rightX,
    gridY,
    rows,
    cols,
    cw,
    ch,
    gap,
    P.gold,
    gradMatA,
    (r, c, bx, by, bw, bh) => {
      const isHi = r === hiR && c === hiC;
      const onCross = r === hiR || c === hiC;
      const baseA = isHi ? mix(0.24, 0.52, tEntry) : onCross ? mix(0.16, 0.28, tEntry) : 0.14;
      g.gradRect([bx, by, bw, bh], P.orange, P.gold, {
        dir: 'y',
        line: P.gold,
        st: isHi ? 2.8 : 1.1,
        a: gradMatA * baseA,
        glow: isHi ? 16 * tEntry : 0,
        main: true,
      });
      if (isHi && tEntry > 0.01) {
        g.tex(`\\tfrac{\\partial f}{\\partial A_{ij}}`, bx + bw * 0.5, by + bh * 0.5, 22, 'formula', {
          color: P.white,
          a: tEntry,
          glow: 6,
        });
      } else if (r === 0 && c === 0) {
        g.tex(`\\tfrac{\\partial f}{\\partial A_{11}}`, bx + bw * 0.5, by + bh * 0.5, 20, 'formula', {
          color: P.gold,
          a: gradMatA * 0.72,
        });
      } else if (r === rows - 1 && c === cols - 1) {
        g.tex(`\\tfrac{\\partial f}{\\partial A_{mn}}`, bx + bw * 0.5, by + bh * 0.5, 20, 'formula', {
          color: P.gold,
          a: gradMatA * 0.72,
        });
      }
    },
    {hook: 18, main: true, bracketGlow: 10 * tShape},
  );
  g.tex(`\\textcolor{${P.gold}}{\\nabla_A f(A)} \\in \\mathbb{R}^{m \\times n}`, rightX + gridW * 0.5, gridY + gridH + 56, 28, 'formula', {
    a: gradMatA,
  });

  // Connecting luminous flow arcs: A -> f(A) -> nabla_A f(A)
  g.bezier([leftX + gridW + 30, orbY], [730, orbY], [820, orbY], [orbX - 74, orbY], P.cyan, {
    st: 2.6,
    a: orbA * 0.72,
    t: orbA,
    arrow: true,
    glow: 8,
    main: true,
  });
  g.bezier([orbX + 74, orbY], [1100, orbY], [1190, orbY], [rightX - 30, orbY], P.gold, {
    st: 2.6,
    a: gradMatA * 0.75,
    t: gradMatA,
    arrow: true,
    glow: 8,
    main: true,
  });

  // Luminous arched entry-to-entry beam connecting cell (i, j) of A directly to slot (i, j) of nabla_A f(A)
  if (tEntry > 0.01) {
    const beamProg = on(b, 'entryIJ', 78);
    g.bezier(
      [hiLeftCx, hiLeftCy - ch * 0.5 - 6],
      [hiLeftCx + 240, 188],
      [hiRightCx - 240, 188],
      [hiRightCx, hiRightCy - ch * 0.5 - 6],
      P.gold,
      {
        st: 3.4,
        a: tEntry * 0.92,
        t: beamProg,
        arrow: true,
        glow: 14,
        main: false,
      },
    );
    g.tex(`\\textcolor{${P.lightCyan}}{i}`, leftX - 42, hiLeftCy, 24, 'formula', {a: tEntry});
    g.tex(`\\textcolor{${P.lightCyan}}{j}`, hiLeftCx, gridY - 34, 24, 'formula', {a: tEntry});
    g.tex(`\\textcolor{${P.gold}}{i}`, rightX - 42, hiRightCy, 24, 'formula', {a: tEntry});
    g.tex(`\\textcolor{${P.gold}}{j}`, hiRightCx, gridY - 34, 24, 'formula', {a: tEntry});

    g.tex(
      `\\bigl(\\textcolor{${P.gold}}{\\nabla_A f(A)}\\bigr)_{ij} = \\dfrac{\\partial \\textcolor{${P.green}}{f}}{\\partial \\textcolor{${P.cyan}}{A_{ij}}}`,
      960,
      764,
      36,
      'formula',
      {
        a: tEntry,
        write: on(b, 'entryIJ', 50),
        glow: 8 * tShape,
      },
    );
  }

  // Shape Conservation Dimension Guides on BOTH matrices at shapeLaw@1974
  if (tShape > 0.01) {
    g.line([leftX, gridY - 56, leftX + gridW, gridY - 56], P.lightCyan, 2.0, tShape * 0.85, false, false, false, 8);
    g.tex(`\\textcolor{${P.lightCyan}}{n}`, leftX + gridW * 0.5, gridY - 76, 24, 'formula', {a: tShape});
    g.line([leftX - 66, gridY, leftX - 66, gridY + gridH], P.lightCyan, 2.0, tShape * 0.85, false, false, false, 8);
    g.tex(`\\textcolor{${P.lightCyan}}{m}`, leftX - 90, gridY + gridH * 0.5, 24, 'formula', {a: tShape});

    g.line([rightX, gridY - 56, rightX + gridW, gridY - 56], P.gold, 2.0, tShape * 0.9, false, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{n}`, rightX + gridW * 0.5, gridY - 76, 24, 'formula', {a: tShape});
    g.line([rightX + gridW + 46, gridY, rightX + gridW + 46, gridY + gridH], P.gold, 2.0, tShape * 0.9, false, false, false, 10);
    g.tex(`\\textcolor{${P.gold}}{m}`, rightX + gridW + 72, gridY + gridH * 0.5, 24, 'formula', {a: tShape});

    safeText(g, 'Shape Preserved', 960, 580, 23, 'anchor', {
      color: P.gold,
      a: tShape,
    });
    g.tex(`\\textcolor{${P.lightCyan}}{m \\times n} = \\textcolor{${P.gold}}{m \\times n}`, 960, 622, 26, 'formula', {
      a: tShape,
    });
  }
}

// ===========================================================================
// s04 · l02_44_matrix_derivative_worked_examples (2447f)
// Twin 2x2 Worked Examples (Board + CS229 Notes) + (n+1)x1 Column Vector Case
// ===========================================================================
function matrixDerivativeWorkedExamples(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const wEx1 = on(b, 'ex1Func', 48);
  const wEval = on(b, 'ex1Eval', 52);
  const wGrad1 = on(b, 'ex1Grad', 52, 70);
  const tFocus = on(b, 'focus', 44);
  const wEx2 = on(b, 'ex2Func', 52);
  const wGrad2 = on(b, 'ex2Grad', 52, 70);
  const tVec = on(b, 'vecCase', 50);

  // Subtle spotlight dimming: Left leads until ex2Func@1290, then Right leads, both rebalance at vecCase@2130
  const leftDim = mix(1, mix(0.46, 0.78, tVec), wEx2);
  const rightDim = mix(0.24, mix(1, 0.82, tVec), wEx2);

  g.line([960, 96, 960, 646], P.axis, 1.4, intro * 0.38, false, true, true);

  // LEFT HALF (cx=490): Board Worked Example f(A) = A_{11} + A_{12}^2
  const lx = 490;
  g.gradRect([120, 88, 740, 4], P.cyan, P.blue, {line: P.cyan, st: 0, a: intro * 0.75 * leftDim, main: true});
  safeText(g, 'Board Example', lx, 122, 23, 'gloss', {
    color: P.lightCyan,
    a: intro * 0.92 * leftDim,
  });

  if (wEx1 > 0.005) {
    g.tex(`f(\\textcolor{${P.cyan}}{A}) = \\textcolor{${P.cyan}}{A_{11}} + \\textcolor{${P.gold}}{A_{12}^2}`, lx, 198, 38, 'formula', {
      a: ease(wEx1 * 1.4) * leftDim,
      write: wEx1,
    });
  }

  if (wEval > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{A} = \\begin{bmatrix} 5 & 6 \\\\ 7 & 8 \\end{bmatrix} \\;\\Longrightarrow\\; f(A) = 5 + 6^2 = \\textcolor{${P.green}}{41}`, lx, 328, 31, 'formula', {
      a: ease(wEval * 1.4) * leftDim,
      write: wEval,
    });
  }

  if (wGrad1 > 0.005) {
    g.line([lx, 404, lx, 462], P.gold, 2.6, wGrad1 * leftDim, true, true, false, 8);
    const row2Pulse = tFocus * (1 - wEx2);
    g.gradRect([lx - 260, 482, 520, 156], P.cyan, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.4,
      a: wGrad1 * 0.11 * leftDim,
      main: true,
    });
    g.tex(
      `\\textcolor{${P.gold}}{\\nabla_A f(A)} = \\begin{bmatrix} \\textcolor{${P.cyan}}{1} & \\textcolor{${P.gold}}{2A_{12}} \\\\[4pt] \\textcolor{${P.gloss}}{0} & \\textcolor{${P.gloss}}{0} \\end{bmatrix}`,
      lx,
      560,
      38,
      'formula',
      {
        a: ease(wGrad1 * 1.4) * leftDim,
        write: wGrad1,
        glow: 8 * row2Pulse,
      },
    );
  }

  // RIGHT HALF (cx=1430): CS229 Notes Example f(A) = (3/2)A_{11} + 5A_{12}^2 + A_{21}A_{22}
  const rx = 1430;
  g.gradRect([1060, 88, 740, 4], P.purple, P.magenta, {line: P.purple, st: 0, a: intro * 0.75 * rightDim, main: true});
  safeText(g, 'CS229 Notes', rx, 122, 23, 'gloss', {
    color: P.purple,
    a: intro * 0.92 * rightDim,
  });

  if (wEx2 > 0.005) {
    g.tex(`f(\\textcolor{${P.cyan}}{A}) = \\tfrac{3}{2}\\textcolor{${P.cyan}}{A_{11}} + 5\\textcolor{${P.gold}}{A_{12}^2} + \\textcolor{${P.purple}}{A_{21}}\\textcolor{${P.green}}{A_{22}}`, rx, 198, 34, 'formula', {
      a: ease(wEx2 * 1.4) * rightDim,
      write: wEx2,
    });
    g.tex(`\\frac{\\partial}{\\partial A_{21}}(\\textcolor{${P.purple}}{A_{21}}\\textcolor{${P.green}}{A_{22}}) = \\textcolor{${P.green}}{A_{22}}, \\quad \\frac{\\partial}{\\partial A_{22}}(\\textcolor{${P.purple}}{A_{21}}\\textcolor{${P.green}}{A_{22}}) = \\textcolor{${P.purple}}{A_{21}}`, rx, 328, 24, 'formula', {
      color: P.gloss,
      a: wEx2 * 0.85 * rightDim,
    });
  }

  if (wGrad2 > 0.005) {
    g.line([rx, 404, rx, 462], P.purple, 2.6, wGrad2 * rightDim, true, true, false, 8);
    g.gradRect([rx - 280, 482, 560, 156], P.purple, P.gold, {
      dir: 'x',
      line: P.purple,
      st: 1.4,
      a: wGrad2 * 0.12 * rightDim,
      main: true,
    });
    g.tex(
      `\\textcolor{${P.gold}}{\\nabla_A f(A)} = \\begin{bmatrix} \\textcolor{${P.cyan}}{\\tfrac{3}{2}} & \\textcolor{${P.gold}}{10A_{12}} \\\\[4pt] \\textcolor{${P.green}}{A_{22}} & \\textcolor{${P.purple}}{A_{21}} \\end{bmatrix}`,
      rx,
      560,
      38,
      'formula',
      {
        a: ease(wGrad2 * 1.4) * rightDim,
        write: wGrad2,
        glow: 8 * (1 - tVec),
      },
    );
  }

  // BOTTOM SPECIAL CASE STRIP (y=696..820): (n+1)x1 Column Vector Self-Consistency
  if (tVec > 0.005) {
    g.line([160, 686, 1760, 686], P.green, 1.6, tVec * 0.55, false, true, false, 6);
    drawMatrixGrid(
      g,
      250,
      724,
      3,
      1,
      34,
      22,
      5,
      P.gold,
      tVec,
      (_r, _c, bx, by, bw, bh) => {
        g.gradRect([bx, by, bw, bh], P.gold, P.green, {line: P.gold, st: 1.1, a: tVec * 0.45, main: true});
      },
      {hook: 8, main: true},
    );
    g.tex(
      `\\textcolor{${P.gold}}{\\theta} \\in \\mathbb{R}^{(n+1)\\times 1} \\quad \\Longrightarrow \\quad \\textcolor{${P.gold}}{\\nabla_\\theta J(\\theta)} \\in \\mathbb{R}^{(n+1)\\times 1}`,
      920,
      762,
      32,
      'formula',
      {
        a: tVec,
        write: tVec,
        glow: 6,
      },
    );
    safeText(g, 'Vector Case', 1585, 762, 23, 'anchor', {
      color: P.green,
      a: tVec,
    });
  }
}

// ===========================================================================
// s05 · l02_45_trace_operator_definition (1984f)
// 4x4 Matrix Glowing Diagonal Prism -> tr(A) = sum A_ii + 1x1 Scalar tr(a) = a
// ===========================================================================
function traceOperatorDefinition(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tName = on(b, 'traceName', 44);
  const wDiag = on(b, 'diagSum', 52);
  const tScalar = on(b, 'scalarFact', 56, 120);
  const wTrScalar = on(b, 'trScalar', 50, 76);
  const wWrapJ = on(b, 'wrapJ', 50);

  // LEFT STAGE (x=150..760): 4x4 Square Matrix A with Glowing 45-deg Diagonal Light Prism
  const mx = 225;
  const my = 166;
  const cw = 98;
  const ch = 98;
  const gap = 12;
  const mSize = 4 * cw + 3 * gap; // 428
  const leftDim = mix(1, 0.56, tScalar);

  // Sweep progress along main diagonal from cell (0,0) -> (3,3) synced to "main diagonal entries"
  const diagSweep = on(b, 'diagSum', 130, 80);

  if (diagSweep > 0.01) {
    const endX = mix(mx + 22, mx + mSize - 10, diagSweep);
    const endY = mix(my + 22, my + mSize - 10, diagSweep);
    const off = 42;
    g.poly(
      [
        [mx - 10, my - 10 + off],
        [mx - 10 + off, my - 10],
        [endX + off * 0.7, endY - off * 0.3],
        [endX - off * 0.3, endY + off * 0.7],
      ],
      {
        fill: P.gold,
        fill2: P.yellow,
        line: P.gold,
        st: 1.5,
        a: diagSweep * 0.24 * leftDim,
        fillAlpha: 0.9,
        glow: 18,
        main: true,
      },
    );
  }

  drawMatrixGrid(
    g,
    mx,
    my,
    4,
    4,
    cw,
    ch,
    gap,
    P.cyan,
    intro * leftDim,
    (r, c, bx, by, bw, bh) => {
      const isDiag = r === c;
      const diagLit = isDiag ? ease((diagSweep - r * 0.18) / 0.34) : 0;
      const val = TRACE_MAT_4X4[r][c];
      if (isDiag) {
        const [coolA, goldA] = crossfade(diagLit);
        g.gradRect([bx, by, bw, bh], P.blue, P.cyan, {
          line: P.cyan,
          st: 1.2,
          a: intro * 0.22 * coolA * leftDim,
          main: true,
        });
        g.gradRect([bx, by, bw, bh], P.gold, P.yellow, {
          dir: 'y',
          line: P.white,
          st: 2.2,
          a: intro * 0.62 * goldA * leftDim,
          glow: 14 * goldA,
          main: true,
        });
      } else {
        g.gradRect([bx, by, bw, bh], P.blue, P.cyan, {
          line: P.axis,
          st: 1.0,
          a: intro * mix(0.18, 0.1, diagSweep) * leftDim,
          main: true,
        });
      }
      g.tex(
        isDiag ? `A_{${r + 1}${c + 1}}` : String(val),
        bx + bw * 0.5,
        by + bh * 0.5 - (isDiag ? 12 : 0),
        isDiag ? 22 : 21,
        'formula',
        {
          color: isDiag ? P.white : P.gloss,
          a: intro * (isDiag ? mix(0.7, 1, diagLit) : mix(0.55, 0.28, diagSweep)) * leftDim,
        },
      );
      if (isDiag) {
        const [dimNumA, litNumA] = crossfade(diagLit);
        g.text(String(val), bx + bw * 0.5, by + bh * 0.5 + 22, 22, 'number', {
          color: P.gloss,
          a: intro * 0.55 * dimNumA * leftDim,
        });
        g.text(String(val), bx + bw * 0.5, by + bh * 0.5 + 22, 22, 'number', {
          color: P.white,
          a: intro * 0.96 * litNumA * leftDim,
        });
      }
    },
    {hook: 18, main: true},
  );

  g.tex(`\\textcolor{${P.cyan}}{A} \\in \\mathbb{R}^{n \\times n}`, mx + mSize * 0.5, 114, 30, 'formula', {
    a: intro * mix(0.5, 1, tName) * leftDim,
  });

  // Glowing golden flow curves converging from diagonal to sum formula below
  const sumY = 744;
  if (wDiag > 0.01) {
    for (let i = 0; i < 4; i++) {
      const cx = mx + i * (cw + gap) + cw * 0.5;
      const cy = my + i * (ch + gap) + ch;
      g.bezier([cx, cy + 4], [cx, cy + 78], [mx + mSize * 0.5, sumY - 82], [mx + mSize * 0.5, sumY - 42], P.gold, {
        st: 2.0,
        a: wDiag * 0.5 * leftDim,
        t: ease((diagSweep - i * 0.12) / 0.5),
        glow: 8,
        main: false,
      });
    }
    g.tex(
      `\\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}) = \\sum_{i=1}^{n} \\textcolor{${P.gold}}{A_{ii}} = 4 + 9 + 5 + 7 = \\textcolor{${P.gold}}{${TRACE_SUM_4X4}}`,
      mx + mSize * 0.5 + 32,
      sumY,
      30,
      'formula',
      {
        a: ease(wDiag * 1.4) * leftDim,
        write: wDiag,
        glow: 6,
      },
    );
  }

  // RIGHT STAGE (x=970..1830):
  // Phase 1: Extracted 4 glowing diagonal prism tiles -> Phase 2: Clean phaseSwap into 1x1 Scalar [a] + tr(J)
  const rCx = 1390;
  const [extOutA, scalInA] = phaseSwap(on(b, 'scalarFact', 68, 120));
  g.line([885, 120, 885, 780], P.axis, 1.4, intro * 0.32, false, false, true);

  if (extOutA > 0.005) {
    const extA = intro * extOutA * mix(0.35, 1, diagSweep);
    safeText(g, 'Main Diagonal', rCx, 224, 24, 'gloss', {
      color: P.gold,
      a: extA,
    });
    const tileW = 132;
    const tileH = 112;
    const tileGap = 44;
    const startX = rCx - (4 * tileW + 3 * tileGap) * 0.5;
    const tileY = 322;
    for (let i = 0; i < 4; i++) {
      const tTile = ease((diagSweep - i * 0.16) / 0.38);
      const tx = startX + i * (tileW + tileGap);
      const val = TRACE_MAT_4X4[i][i];
      g.gradRect([tx, tileY, tileW, tileH], P.gold, P.yellow, {
        dir: 'y',
        line: P.white,
        st: 2.0,
        a: extA * mix(0.22, 0.56, tTile),
        glow: 12 * tTile,
        main: true,
      });
      g.tex(`A_{${i + 1}${i + 1}}`, tx + tileW * 0.5, tileY + 38, 25, 'formula', {
        color: P.white,
        a: extA * mix(0.45, 1, tTile),
      });
      g.text(String(val), tx + tileW * 0.5, tileY + 80, 28, 'number', {
        color: P.gold,
        a: extA * mix(0.45, 1, tTile),
      });
      if (i < 3) {
        g.tex(`+`, tx + tileW + tileGap * 0.5, tileY + tileH * 0.5, 30, 'formula', {
          color: P.lightCyan,
          a: extA * mix(0.4, 1, tTile),
        });
      }
    }
    g.line(
      [startX + 40, tileY + tileH + 46, startX + 4 * tileW + 3 * tileGap - 40, tileY + tileH + 46],
      P.gold,
      2.0,
      extA * 0.7,
      false,
      true,
      false,
      8,
    );
    g.tex(
      `\\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}) = \\sum_{i=1}^{4} \\textcolor{${P.gold}}{A_{ii}} = \\textcolor{${P.gold}}{${TRACE_SUM_4X4}}`,
      rCx,
      556,
      38,
      'formula',
      {
        a: extA * ease(wDiag * 1.4 + 0.1),
        glow: 10,
      },
    );
  }

  if (scalInA > 0.005) {
    const shrinkT = on(b, 'scalarFact', 96, 158);
    const boxSize = mix(220, 104, shrinkT);
    const bx = rCx - boxSize * 0.5;
    const by = 258 - boxSize * 0.5;

    g.rect([bx - 14, by - 14, boxSize + 28, boxSize + 28], P.purple, 1.6, scalInA * (1 - shrinkT * 0.72) * 0.7, true, true);
    drawMatrixGrid(
      g,
      rCx - 52,
      206,
      1,
      1,
      104,
      104,
      0,
      P.green,
      scalInA,
      (_r, _c, x0, y0, bw, bh) => {
        g.gradRect([x0, y0, bw, bh], P.green, P.cyan, {
          dir: 'y',
          line: P.white,
          st: 2.2,
          a: scalInA * 0.44,
          glow: 14,
          main: true,
        });
        g.tex(`a`, x0 + bw * 0.5, y0 + bh * 0.5, 42, 'formula', {color: P.white, a: scalInA, glow: 8});
      },
      {hook: 14, main: true},
    );
    g.tex(`1 \\times 1`, rCx, 366, 25, 'formula', {color: P.lightCyan, a: scalInA * 0.9});
  }

  if (wTrScalar > 0.005) {
    g.tex(
      `a \\in \\mathbb{R}^{1 \\times 1} \\;\\Longrightarrow\\; \\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.green}}{a}) = \\textcolor{${P.green}}{a}`,
      rCx,
      468,
      36,
      'formula',
      {
        a: scalInA * ease(wTrScalar * 1.4),
        write: wTrScalar,
        glow: 8,
      },
    );
  }

  if (wWrapJ > 0.005) {
    g.line([rCx, 514, rCx, 582], P.purple, 2.8, scalInA * wWrapJ, true, true, false, 10);
    g.gradRect([rCx - 255, 604, 510, 98], P.purple, P.coral, {
      dir: 'x',
      line: P.purple,
      st: 2.0,
      a: scalInA * wWrapJ * 0.18,
      glow: 14,
      main: true,
    });
    g.tex(
      `\\textcolor{${P.coral}}{J(\\theta)} = \\textcolor{${P.purple}}{\\operatorname{tr}}\\!\\left(\\textcolor{${P.coral}}{J(\\theta)}\\right)`,
      rCx,
      653,
      40,
      'formula',
      {
        a: scalInA * ease(wWrapJ * 1.4),
        write: wWrapJ,
        glow: 10,
      },
    );
    safeText(g, 'Scalar Bridge', rCx, 746, 23, 'anchor', {
      color: P.purple,
      a: scalInA * wWrapJ * 0.95,
    });
  }
}

// ===========================================================================
// s06 · l02_46_trace_transpose_invariance (2146f)
// 45-Degree Glowing Diagonal Prism Axis + Live Off-Diagonal Mirror Flip tr(A) = tr(A^T)
// ===========================================================================
function traceTransposeInvariance(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  // Hero equation writes right when speaker says "trace of A equals trace of A transpose" (f=360..416)
  const wEq = onAt(b, 360, 56);
  // 45-degree mirror axis illuminates smoothly as speaker says "physically flipping ... 45-degree axis" (f=740..794)
  const tAxis = onAt(b, 740, 54);
  const tSwap = on(b, 'offSwap', 130, -30);
  const tDiag = on(b, 'diagFixed', 56);
  const tUnch = on(b, 'unchanged', 48);

  // Top Unified Hero Equation (zero flicker, single smooth Write)
  if (wEq > 0.005) {
    g.tex(
      `\\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}) = \\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}^{\\textcolor{${P.gold}}{T}})`,
      960,
      114,
      48,
      'formula',
      {
        a: ease(wEq * 1.4),
        write: wEq,
        glow: 10 * tUnch,
      },
    );
  }

  // Center-Left 4x4 Interactive Mirror Matrix Stage
  const cw = 98;
  const ch = 98;
  const gap = 14;
  const gridSpan = 4 * cw + 3 * gap; // 434
  const x0 = 398;
  const y0 = 276;

  const cellCenter = (r: number, c: number): Point => [
    x0 + c * (cw + gap) + cw * 0.5,
    y0 + r * (ch + gap) + ch * 0.5,
  ];

  // Smooth continuous flip angle phi in [0, pi]
  const phi = ease(tSwap) * Math.PI;
  const cosP = Math.cos(phi);
  const sinP = Math.sin(phi);

  drawBracket(g, x0 - 20, y0 - 16, y0 + gridSpan + 16, 'left', {
    color: P.white,
    st: 2.8,
    a: intro * 0.85,
    hook: 18,
    main: true,
  });
  drawBracket(g, x0 + gridSpan + 20, y0 - 16, y0 + gridSpan + 16, 'right', {
    color: P.white,
    st: 2.8,
    a: intro * 0.85,
    hook: 18,
    main: true,
  });

  // Glowing 45-degree diagonal prism ribbon & mirror axis
  const axisA = intro * mix(0.32, 1, tAxis);
  const diagPad = 46;
  const ax0 = x0 - diagPad;
  const ay0 = y0 - diagPad;
  const ax1 = x0 + gridSpan + diagPad;
  const ay1 = y0 + gridSpan + diagPad;
  const prismHalf = 34;

  g.poly(
    [
      [ax0 + prismHalf, ay0 - prismHalf * 0.35],
      [ax1 + prismHalf * 0.35, ay1 - prismHalf],
      [ax1 - prismHalf, ay1 + prismHalf * 0.35],
      [ax0 - prismHalf * 0.35, ay0 + prismHalf],
    ],
    {
      fill: P.gold,
      fill2: P.yellow,
      line: P.gold,
      st: 1.4,
      a: axisA * mix(0.18, 0.3, tDiag),
      fillAlpha: 0.9,
      glow: 20,
      main: true,
    },
  );
  g.line([ax0, ay0, ax1, ay1], P.gold, 2.8, axisA * 0.95, false, true, true, 12);
  g.line([ax0, ay0, ax0 + 68, ay0], P.gloss, 1.5, axisA * 0.6, false, false, true);
  drawArcArrow(g, ax0, ay0, 44, 0, Math.PI * 0.25, P.gold, {st: 2.0, a: axisA * 0.9, arrow: false, glow: 6});
  g.text('45°', ax0 + 78, ay0 + 20, 22, 'number', {color: P.gold, a: axisA});

  // Symmetric mirror guide arcs for key off-diagonal pairs
  const guidePairs: readonly (readonly [number, number])[] = [
    [0, 2],
    [0, 3],
    [1, 3],
  ];
  for (const [r, c] of guidePairs) {
    const pU = cellCenter(r, c);
    const pL = cellCenter(c, r);
    const mx = (pU[0] + pL[0]) * 0.5;
    const my = (pU[1] + pL[1]) * 0.5;
    g.bezier(pU, [mx + 38, my - 38], [mx - 38, my + 38], pL, P.lightCyan, {
      st: 1.6,
      a: tAxis * 0.45 * mix(1, 0.55, tDiag),
      dashed: true,
      glow: 4,
    });
  }

  // Off-diagonal cells orbiting smoothly across the 45-degree mirror axis
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (r === c) continue;
      const pHome = cellCenter(r, c);
      const pMir = cellCenter(c, r);
      const midX = (pHome[0] + pMir[0]) * 0.5;
      const midY = (pHome[1] + pMir[1]) * 0.5;
      const dx = pHome[0] - midX;
      const dy = pHome[1] - midY;
      const isUpper = r < c;
      const lift = (isUpper ? -1 : 1) * 30 * sinP;
      const cx = midX + dx * cosP + lift * 0.45;
      const cy = midY + dy * cosP + lift * 0.45;
      const persp = 1 + (isUpper ? 0.1 : -0.08) * sinP;
      const bw = cw * persp;
      const bh = ch * persp;
      const offDim = mix(0.85, 0.48, tDiag);
      const fill1 = isUpper ? P.cyan : P.purple;
      const fill2 = isUpper ? P.blue : P.magenta;

      g.gradRect([cx - bw * 0.5, cy - bh * 0.5, bw, bh], fill1, fill2, {
        dir: 'y',
        line: fill1,
        st: 1.6,
        a: intro * 0.34 * offDim,
        glow: 6 * sinP,
        main: true,
      });
      g.tex(`A_{${r + 1}${c + 1}}`, cx, cy - 11, 20, 'formula', {
        color: isUpper ? P.lightCyan : P.pink,
        a: intro * 0.9 * offDim,
      });
      g.text(String(TRACE_MAT_4X4[r][c]), cx, cy + 19, 20, 'number', {
        color: P.white,
        a: intro * 0.78 * offDim,
      });
    }
  }

  // Immovable main diagonal cells anchored dead-center on the 45° axis
  const diagStart = cueFrame(b, 'diagFixed');
  for (let i = 0; i < 4; i++) {
    const [cx, cy] = cellCenter(i, i);
    const wave = tDiag > 0.01 ? onAt(b, diagStart + i * 26, 40) : 0;
    const glowAmt = mix(10, 20, Math.max(wave, tUnch));
    g.gradRect([cx - cw * 0.5, cy - ch * 0.5, cw, ch], P.orange, P.gold, {
      dir: 'y',
      line: P.gold,
      st: 2.8,
      a: intro * mix(0.46, 0.58, Math.max(wave, tUnch)),
      glow: glowAmt,
      main: true,
    });
    g.tex(`A_{${i + 1}${i + 1}}`, cx, cy - 12, 23, 'formula', {color: P.white, a: intro, glow: 4});
    g.text(String(TRACE_MAT_4X4[i][i]), cx, cy + 20, 23, 'number', {color: P.white, a: intro});
  }

  // Smooth crossfade A -> A^T underneath
  const [lblAA, lblATA] = crossfade(ease((tSwap - 0.35) / 0.45));
  g.tex(`\\textcolor{${P.cyan}}{A}`, x0 + gridSpan * 0.5, y0 + gridSpan + 56, 34, 'formula', {a: intro * lblAA});
  g.tex(`\\textcolor{${P.purple}}{A^T}`, x0 + gridSpan * 0.5, y0 + gridSpan + 56, 34, 'formula', {a: intro * lblATA});

  // RIGHT SIDE GEOMETRIC PROOF PANEL (minimalist EN labels + pure math)
  const rx = 1410;
  const offRuleA = intro * mix(0.45, 1, tAxis);
  g.gradRect([1055, 270, 710, 4], P.cyan, P.purple, {
    dir: 'x',
    line: P.cyan,
    st: 0,
    a: offRuleA * 0.78,
    main: true,
  });
  g.gradRect([1055, 274, 710, 122], P.cyan, P.purple, {
    dir: 'x',
    line: P.axis,
    st: 1.2,
    a: offRuleA * 0.14,
    main: true,
  });
  safeText(g, 'Off-Diagonal Swap', rx, 306, 23, 'gloss', {color: P.gloss, a: offRuleA});
  g.tex(`\\textcolor{${P.cyan}}{A_{ij}} \\;\\longleftrightarrow\\; \\textcolor{${P.purple}}{A_{ji}} \\qquad (i \\neq j)`, rx, 358, 31, 'formula', {
    a: offRuleA,
  });

  const diagRuleA = intro * mix(0.48, 1, tDiag);
  g.gradRect([1055, 444, 710, 4], P.gold, P.green, {
    dir: 'x',
    line: P.gold,
    st: 0,
    a: diagRuleA * 0.88,
    glow: 10 * tDiag,
    main: true,
  });
  g.gradRect([1055, 448, 710, 140], P.gold, P.green, {
    dir: 'x',
    line: P.gold,
    st: 2.0,
    a: diagRuleA * 0.2,
    glow: 12 * tDiag,
    main: true,
  });
  safeText(g, 'Diagonal Fixed', rx, 484, 24, 'anchor', {color: P.gold, a: diagRuleA});
  g.tex(`\\textcolor{${P.gold}}{(A^T)_{ii}} = \\textcolor{${P.gold}}{A_{ii}} \\qquad (\\forall i = 1,\\dots,n)`, rx, 544, 33, 'formula', {
    a: diagRuleA,
    glow: 8 * tUnch,
  });

  if (tUnch > 0.005) {
    g.line([1120, 642, 1700, 642], P.gold, 1.8, tUnch * 0.7, false, true, false, 8);
    g.tex(`\\sum_{i=1}^{n} \\textcolor{${P.gold}}{(A^T)_{ii}} = 4 + 9 + 5 + 7 = \\textcolor{${P.green}}{${TRACE_SUM_4X4}} = \\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A})`, rx, 708, 31, 'formula', {
      a: ease(tUnch * 1.4),
      write: tUnch,
      glow: 10,
    });
  }
}

// ===========================================================================
// s07 · l02_47_trace_cyclic_permutation (2252f)
// Luminous Cyclic Permutation Ring tr(ABC) = tr(CAB) = tr(BCA) + Counterexample
// ===========================================================================
function traceCyclicPermutation(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const wTrAB = on(b, 'trAB', 50);
  const wSum = on(b, 'sumProof', 50);
  const swapT = on(b, 'threeMat', 60);
  const wThree = on(b, 'threeMat', 54, 34);
  const tBeads = on(b, 'ringBeads', 54);
  const tCounter = on(b, 'counterEx', 50);

  // Clean phaseSwap at top header: Phase 1 (tr(AB)=tr(BA)) -> Phase 2 (tr(ABC)=tr(CAB)=tr(BCA))
  const [p1A, p2A] = phaseSwap(swapT);

  if (p1A > 0.005 && wTrAB > 0.005) {
    g.tex(`\\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}) = \\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.gold}}{B}\\textcolor{${P.cyan}}{A})`, 960, 114, 46, 'formula', {
      a: p1A * ease(wTrAB * 1.4),
      write: wTrAB,
      glow: 8,
    });
    if (wSum > 0.005) {
      g.tex(`\\sum_{i,j} \\textcolor{${P.cyan}}{A_{ij}}\\textcolor{${P.gold}}{B_{ji}} = \\sum_{j,i} \\textcolor{${P.gold}}{B_{ji}}\\textcolor{${P.cyan}}{A_{ij}}`, 960, 192, 31, 'formula', {
        color: P.lightCyan,
        a: p1A * ease(wSum * 1.4),
        write: wSum,
      });
    }
  }

  if (p2A > 0.005 && wThree > 0.005) {
    g.tex(
      `\\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}\\textcolor{${P.purple}}{C}) = \\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.purple}}{C}\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}) = \\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.gold}}{B}\\textcolor{${P.purple}}{C}\\textcolor{${P.cyan}}{A})`,
      960,
      118,
      44,
      'formula',
      {
        a: p2A * ease(wThree * 1.4),
        write: wThree,
        glow: 10,
      },
    );
  }

  // CENTER-LEFT LUMINOUS CYCLIC ORBITAL RING (cx=565, cy=508, R=216)
  const rCx = 565;
  const rCy = 508;
  const R = 216;

  drawRing(g, rCx, rCy, R + 18, P.purple, {st: 1.4, a: intro * 0.26, glow: 14, segs: 64});
  drawRing(g, rCx, rCy, R, P.purple, {st: 3.4, a: intro * 0.74, glow: 18, segs: 64, main: true});
  drawRing(g, rCx, rCy, R - 18, P.lightCyan, {st: 1.2, a: intro * 0.26, glow: 6, segs: 64});

  for (let k = 0; k < 3; k++) {
    const baseAng = -Math.PI / 2 + (k * Math.PI * 2) / 3;
    drawArcArrow(g, rCx, rCy, R + 32, baseAng + 0.34, baseAng + 1.18, P.gold, {
      st: 2.2,
      a: intro * mix(0.45, 0.9, p2A),
      glow: 8,
      segs: 18,
    });
  }

  // Center steady invariant tr emblem
  drawRing(g, rCx, rCy, 66, P.gold, {st: 2.4, a: intro * 0.72, glow: 14});
  g.dot(rCx, rCy, 58, P.purple, intro * 0.16, false, 12);
  g.tex(`\\textcolor{${P.gold}}{\\operatorname{tr}}`, rCx, rCy - 8, 42, 'formula', {a: intro, glow: 10});
  safeText(g, 'Invariant', rCx, rCy + 30, 20, 'gloss', {color: P.lightCyan, a: intro * 0.9});

  // Smooth continuous cyclic shifts synchronized to ringBeads@1542
  const beadsStart = cueFrame(b, 'ringBeads');
  const shift1 = onAt(b, beadsStart + 36, 110); // ABC -> CAB (+120 deg)
  const shift2 = onAt(b, beadsStart + 186, 110); // CAB -> BCA (+120 deg)
  const orbitShift = (shift1 + shift2) * ((Math.PI * 2) / 3);
  const shiftVel =
    (shift1 > 0.01 && shift1 < 0.99 ? Math.sin(shift1 * Math.PI) : 0) +
    (shift2 > 0.01 && shift2 < 0.99 ? Math.sin(shift2 * Math.PI) : 0);

  const beadSpecs: readonly {
    readonly sym: string;
    readonly col: string;
    readonly col2: string;
    readonly ang0: number;
    readonly appear: number;
  }[] = [
    {sym: 'A', col: P.cyan, col2: P.blue, ang0: -Math.PI * 0.5, appear: intro},
    {sym: 'B', col: P.gold, col2: P.orange, ang0: -Math.PI * 0.5 + (Math.PI * 2) / 3, appear: intro},
    {sym: 'C', col: P.purple, col2: P.magenta, ang0: -Math.PI * 0.5 + (Math.PI * 4) / 3, appear: p2A},
  ];

  const abAnglePhase1 = -Math.PI * 0.5 + Math.PI * on(b, 'trAB', 130, 40);
  const triadBlend = on(b, 'threeMat', 70, 10);
  beadSpecs.forEach((bd, idx) => {
    if (bd.appear <= 0.005) return;
    const p1Ang = idx === 0 ? abAnglePhase1 : abAnglePhase1 + Math.PI;
    const p2Ang = bd.ang0 + orbitShift;
    const ang = idx === 2 ? p2Ang : mix(p1Ang, p2Ang, triadBlend);
    const bx = rCx + Math.cos(ang) * R;
    const by = rCy + Math.sin(ang) * R;

    if (shiftVel > 0.04 && p2A > 0.5) {
      drawArcArrow(g, rCx, rCy, R, ang - 0.42 * shiftVel, ang, bd.col, {
        st: 5.0,
        a: shiftVel * 0.65,
        glow: 14,
        arrow: false,
      });
    }

    const sz = 92;
    g.gradRect([bx - sz * 0.5, by - sz * 0.5, sz, sz], bd.col, bd.col2, {
      dir: 'y',
      line: P.white,
      st: 2.6,
      a: bd.appear * 0.82,
      glow: 16,
      main: true,
    });
    g.tex(bd.sym, bx, by, 44, 'formula', {color: P.white, a: bd.appear, glow: 8});
  });

  // RIGHT PANEL (x=1010..1830): Live Cyclic Permutation Readouts + Non-Cyclic Counterexample
  const rx = 1415;
  const rowsData: readonly {
    readonly latex: string;
    readonly note: string;
    readonly col: string;
    readonly active: number;
  }[] = [
    {
      latex: `\\operatorname{tr}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}\\textcolor{${P.purple}}{C})`,
      note: 'Original',
      col: P.cyan,
      active: 1 - shift1 * 0.65,
    },
    {
      latex: `\\operatorname{tr}(\\textcolor{${P.purple}}{C}\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B})`,
      note: 'Shift C Front',
      col: P.purple,
      active: mix(0.35, 1, shift1) * (1 - shift2 * 0.55),
    },
    {
      latex: `\\operatorname{tr}(\\textcolor{${P.gold}}{B}\\textcolor{${P.purple}}{C}\\textcolor{${P.cyan}}{A})`,
      note: 'Shift B Front',
      col: P.gold,
      active: mix(0.35, 1, shift2),
    },
  ];

  rowsData.forEach((row, idx) => {
    const ry = 290 + idx * 100;
    const rowA = p2A * mix(0.42, 1, row.active) * mix(1, 0.76, tCounter);
    if (rowA <= 0.005) return;
    g.gradRect([1040, ry - 30, 8, 60], row.col, P.white, {
      dir: 'y',
      line: row.col,
      st: 0,
      a: rowA,
      glow: 10 * row.active,
      main: true,
    });
    g.tex(row.latex, 1190, ry, 36, 'formula', {a: rowA, glow: 6 * row.active});
    safeText(g, row.note, 1365, ry, 23, 'gloss', {color: P.gloss, a: rowA, align: 'left'});
  });

  if (p1A > 0.005) {
    g.gradRect([1055, 354, 720, 4], P.cyan, P.gold, {
      dir: 'x',
      line: P.cyan,
      st: 0,
      a: p1A * 0.85,
      main: true,
    });
    g.gradRect([1055, 358, 720, 220], P.cyan, P.gold, {
      dir: 'x',
      line: P.cyan,
      st: 1.4,
      a: p1A * 0.15,
      main: true,
    });
    safeText(g, 'Square Products', rx, 412, 25, 'anchor', {color: P.lightCyan, a: p1A});
    g.tex(`\\textcolor{${P.cyan}}{A} \\in \\mathbb{R}^{m \\times n}, \\quad \\textcolor{${P.gold}}{B} \\in \\mathbb{R}^{n \\times m}`, rx, 480, 31, 'formula', {
      a: p1A,
    });
    g.tex(`\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B} \\in \\mathbb{R}^{m \\times m}, \\quad \\textcolor{${P.gold}}{B}\\textcolor{${P.cyan}}{A} \\in \\mathbb{R}^{n \\times n}`, rx, 540, 27, 'formula', {
      color: P.gloss,
      a: p1A * 0.9,
    });
  }

  // BOTTOM-RIGHT COUNTEREXAMPLE WARNING (enters at counterEx@1950)
  if (tCounter > 0.005) {
    const cy = 696;
    g.gradRect([1040, cy - 72, 760, 146], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 2.0,
      a: tCounter * 0.16,
      glow: 12,
      main: true,
    });
    drawCross(g, 1148, cy - 12, 20, P.coral, {st: 3.8, a: tCounter, glow: 12});
    g.tex(
      `\\textcolor{${P.coral}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.purple}}{C}\\textcolor{${P.gold}}{B}) \\;\\textcolor{${P.coral}}{\\neq}\\; \\operatorname{tr}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}\\textcolor{${P.purple}}{C})`,
      1468,
      cy - 14,
      35,
      'formula',
      {
        a: ease(tCounter * 1.4),
        write: tCounter,
        glow: 8,
      },
    );
    safeText(g, 'Cyclic Order Only', 1468, cy + 44, 23, 'anchor', {
      color: P.coral,
      a: tCounter * 0.95,
    });
  }

  if (tBeads > 0.01 && tCounter < 0.95) {
    safeText(g, 'Ring Shift', rCx, 796, 22, 'gloss', {
      color: P.gold,
      a: tBeads * (1 - tCounter * 0.45),
    });
  }
}

// ===========================================================================
// s08 · l02_48_grad_trace_ab (2541f)
// Identity #1: nabla_A tr(AB) = B^T + Live 3-Matrix Index-Matching Engine
// ===========================================================================
function gradTraceAB(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const wId1 = on(b, 'id1Intro', 54);
  const wProof = on(b, 'proofSum', 54);
  const tPart = on(b, 'partialIJ', 56);
  const tSlot = on(b, 'slotBT', 68);
  const wScalar = on(b, 'scalarAnalog', 50);

  // Top Unified Hero Identity #1 (single smooth Write at id1Intro@606, zero flicker)
  if (wId1 > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_A} \\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}) = \\textcolor{${P.gold}}{B^T}`, 960, 108, 48, 'formula', {
      a: ease(wId1 * 1.4),
      write: wId1,
      glow: 10,
    });
  }

  if (wProof > 0.005) {
    g.tex(`\\textcolor{${P.purple}}{\\operatorname{tr}}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}) = \\sum_{i=1}^{m}\\sum_{j=1}^{n} \\textcolor{${P.cyan}}{A_{ij}}\\,\\textcolor{${P.gold}}{B_{ji}} \\qquad \\Longrightarrow \\qquad \\frac{\\partial}{\\partial \\textcolor{${P.cyan}}{A_{ij}}}\\operatorname{tr}(AB) = \\textcolor{${P.gold}}{B_{ji}} = (\\textcolor{${P.gold}}{B^T})_{ij}`, 960, 204, 29, 'formula', {
      a: ease(wProof * 1.4),
      write: wProof,
    });
  }
  g.line([240, 258, 1680, 258], P.gold, 1.4, intro * 0.34, false, true);

  // Centerpiece 3-Matrix Index-Matching Grids: A (3x4) | B (4x3) | B^T (3x4)
  const cw = 76;
  const ch = 76;
  const gap = 8;
  const aX = 112;
  const aY = 350;
  const bX = 776;
  const bY = 308;
  const rX = 1396;
  const rY = 350;

  const hiI = 1;
  const hiJ = 2;

  const aCellCenter = (r: number, c: number): Point => [aX + c * (cw + gap) + cw * 0.5, aY + r * (ch + gap) + ch * 0.5];
  const bCellCenter = (r: number, c: number): Point => [bX + c * (cw + gap) + cw * 0.5, bY + r * (ch + gap) + ch * 0.5];
  const rCellCenter = (r: number, c: number): Point => [rX + c * (cw + gap) + cw * 0.5, rY + r * (ch + gap) + ch * 0.5];

  const gridA = intro * mix(0.55, 1, wProof);

  // Matrix A (3 x 4, cyan)
  const aDim = drawMatrixGrid(
    g,
    aX,
    aY,
    3,
    4,
    cw,
    ch,
    gap,
    P.cyan,
    gridA,
    (r, c, bx, by, bw, bh) => {
      const isHi = r === hiI && c === hiJ;
      g.gradRect([bx, by, bw, bh], isHi ? P.cyan : P.blue, isHi ? P.lightCyan : P.cyan, {
        dir: 'y',
        line: isHi ? P.white : P.cyan,
        st: isHi ? 2.6 : 1.1,
        a: gridA * (isHi ? mix(0.26, 0.78, tPart) : 0.14),
        glow: isHi ? 16 * tPart : 0,
        main: true,
      });
      if (isHi) {
        g.tex(`A_{ij}`, bx + bw * 0.5, by + bh * 0.5, 22, 'formula', {color: P.white, a: gridA * mix(0.5, 1, tPart)});
      }
    },
    {hook: 14, main: true},
  );
  g.tex(`\\textcolor{${P.cyan}}{A} \\in \\mathbb{R}^{m \\times n}`, aX + aDim.w * 0.5, aY + aDim.h + 50, 26, 'formula', {a: gridA});
  g.tex(`\\textcolor{${P.lightCyan}}{i}`, aX - 36, aCellCenter(hiI, 0)[1], 22, 'formula', {a: tPart});
  g.tex(`\\textcolor{${P.lightCyan}}{j}`, aCellCenter(0, hiJ)[0], aY - 30, 22, 'formula', {a: tPart});

  // Matrix B (4 x 3, gold — transposed dimensions n x m)
  const bDim = drawMatrixGrid(
    g,
    bX,
    bY,
    4,
    3,
    cw,
    ch,
    gap,
    P.gold,
    gridA,
    (r, c, bx, by, bw, bh) => {
      const isHi = r === hiJ && c === hiI;
      g.gradRect([bx, by, bw, bh], P.orange, P.gold, {
        dir: 'y',
        line: P.gold,
        st: isHi ? 2.8 : 1.1,
        a: gridA * (isHi ? mix(0.26, 0.54, tPart) : 0.14),
        glow: isHi ? 16 * tPart : 0,
        main: true,
      });
      if (isHi) {
        g.tex(`B_{ji}`, bx + bw * 0.5, by + bh * 0.5, 22, 'formula', {color: P.white, a: gridA * mix(0.5, 1, tPart)});
      }
    },
    {hook: 14, main: true},
  );
  g.tex(`\\textcolor{${P.gold}}{B} \\in \\mathbb{R}^{n \\times m}`, bX + bDim.w * 0.5, bY + bDim.h + 48, 26, 'formula', {a: gridA});
  g.tex(`\\textcolor{${P.gold}}{j}`, bX - 36, bCellCenter(hiJ, 0)[1] + 26, 22, 'formula', {a: tPart});
  g.tex(`\\textcolor{${P.gold}}{i}`, bCellCenter(0, hiI)[0], bY - 30, 22, 'formula', {a: tPart});

  // Result Matrix nabla_A tr(AB) = B^T (3 x 4 — exact same m x n shape as A)
  const resA = gridA * mix(0.4, 1, tSlot);
  const rDim = drawMatrixGrid(
    g,
    rX,
    rY,
    3,
    4,
    cw,
    ch,
    gap,
    P.gold,
    resA,
    (r, c, bx, by, bw, bh) => {
      const isHi = r === hiI && c === hiJ;
      g.gradRect([bx, by, bw, bh], isHi ? P.orange : P.green, P.gold, {
        dir: 'y',
        line: P.gold,
        st: isHi ? 2.8 : 1.1,
        a: resA * (isHi ? mix(0.24, 0.56, tSlot) : 0.14),
        glow: isHi ? 16 * tSlot : 0,
        main: true,
      });
      if (isHi && tSlot > 0.15) {
        g.tex(`B_{ji}`, bx + bw * 0.5, by + bh * 0.5, 22, 'formula', {
          color: P.white,
          a: ease((tSlot - 0.15) / 0.5),
          glow: 8,
        });
      }
    },
    {hook: 14, main: true, bracketGlow: 8 * tSlot},
  );
  g.tex(`\\textcolor{${P.gold}}{B^T} \\in \\mathbb{R}^{m \\times n}`, rX + rDim.w * 0.5, rY + rDim.h + 50, 26, 'formula', {a: resA});
  g.tex(`\\textcolor{${P.gold}}{i}`, rX - 36, rCellCenter(hiI, 0)[1], 22, 'formula', {a: tSlot});
  g.tex(`\\textcolor{${P.gold}}{j}`, rCellCenter(0, hiJ)[0], rY - 30, 22, 'formula', {a: tSlot});

  // Pairing bezier from A_{ij} -> B_{ji}
  if (tPart > 0.01) {
    const pA = aCellCenter(hiI, hiJ);
    const pB = bCellCenter(hiJ, hiI);
    g.bezier([pA[0] + cw * 0.5 + 4, pA[1]], [570, 334], [670, 534], [pB[0] - cw * 0.5 - 4, pB[1]], P.lightCyan, {
      st: 3.0,
      a: tPart * 0.9,
      t: tPart,
      arrow: true,
      glow: 10,
      main: false,
    });
    safeText(g, 'Coefficient', 604, 396, 21, 'gloss', {color: P.lightCyan, a: tPart});
  }

  // Luminous golden flying beam & particle carrying B_{ji} from B(j, i) -> (B^T)(i, j)
  if (tSlot > 0.01) {
    const pB = bCellCenter(hiJ, hiI);
    const pR = rCellCenter(hiI, hiJ);
    const p0: Point = [pB[0] + cw * 0.5 + 4, pB[1]];
    const c1: Point = [1155, 568];
    const c2: Point = [1270, 310];
    const p1: Point = [pR[0] - cw * 0.5 - 4, pR[1]];
    g.bezier(p0, c1, c2, p1, P.gold, {
      st: 3.4,
      a: tSlot * 0.95,
      t: tSlot,
      arrow: true,
      glow: 14,
      main: false,
    });
    const u = tSlot;
    const om = 1 - u;
    const px = om * om * om * p0[0] + 3 * om * om * u * c1[0] + 3 * om * u * u * c2[0] + u * u * u * p1[0];
    const py = om * om * om * p0[1] + 3 * om * om * u * c1[1] + 3 * om * u * u * c2[1] + u * u * u * p1[1];
    drawGlowDot(g, px, py, 8.5, P.yellow, {a: tSlot * (1 - 0.5 * ease((u - 0.85) / 0.15)), glow: 16});
    g.tex(`(j,i) \\to (i,j)`, 1215, 304, 22, 'formula', {color: P.gold, a: tSlot});
  }

  // Bottom Scalar Micro-Calculus Analogy
  if (wScalar > 0.005) {
    g.line([480, 728, 1440, 728], P.axis, 1.4, wScalar * 0.45, false, true);
    g.tex(`\\frac{d}{d\\textcolor{${P.cyan}}{a}}(\\textcolor{${P.cyan}}{a}\\textcolor{${P.gold}}{b}) = \\textcolor{${P.gold}}{b}`, 830, 788, 32, 'formula', {
      a: ease(wScalar * 1.4),
      write: wScalar,
    });
    safeText(g, 'Scalar Twin', 1125, 788, 23, 'gloss', {
      color: P.green,
      a: wScalar,
    });
  }
}

// ===========================================================================
// s09 · l02_49_grad_transpose_rule (2542f)
// Identity #2: Symmetrical Commutative Mirror Diagram nabla_{A^T} f(A) = (nabla_A f(A))^T
// ===========================================================================
function gradTransposeRule(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tTitle = on(b, 'id2Title', 48);
  const wEq = on(b, 'eqRule', 54);
  const tMirror = on(b, 'mirrorWhy', 56);
  const tBridge = on(b, 'thetaBridge', 50);

  // Top Hero Identity #2 (single smooth Write at eqRule@738, zero flicker)
  if (wEq > 0.005) {
    g.tex(`\\textcolor{${P.purple}}{\\nabla_{A^T}} f(\\textcolor{${P.cyan}}{A}) = \\left(\\textcolor{${P.gold}}{\\nabla_A} f(\\textcolor{${P.cyan}}{A})\\right)^{\\textcolor{${P.purple}}{T}}`, 960, 108, 46, 'formula', {
      a: ease(wEq * 1.4),
      write: wEq,
      glow: 10 * tMirror,
    });
  }

  const drawMini3x3 = (
    cx: number,
    cy: number,
    transposed: boolean,
    bracketCol: string,
    isGrad: boolean,
    a: number,
    glow = 0,
  ) => {
    const cw = 52;
    const ch = 44;
    const gap = 6;
    const w = 3 * cw + 2 * gap; // 168
    const h = 3 * ch + 2 * gap; // 144
    const x0 = cx - w * 0.5;
    const y0 = cy - h * 0.5;

    g.line([x0 - 4, y0 - 4, x0 + w + 4, y0 + h + 4], P.gold, 1.2, a * 0.35, false, false, true);

    drawMatrixGrid(
      g,
      x0,
      y0,
      3,
      3,
      cw,
      ch,
      gap,
      bracketCol,
      a,
      (r, c, bx, by, bw, bh) => {
        const idx = r * 3 + c;
        const [origR, origC] = transposed ? [SYM_3X3_IDX[idx][1], SYM_3X3_IDX[idx][0]] : SYM_3X3_IDX[idx];
        const isDiag = origR === origC;
        const is12 = origR === 1 && origC === 2;
        const is21 = origR === 2 && origC === 1;
        const fill = isDiag ? P.gold : is12 ? P.cyan : is21 ? P.green : P.blue;
        const cellA = isDiag ? 0.34 : is12 || is21 ? 0.68 : 0.16;
        g.gradRect([bx, by, bw, bh], fill, fill, {
          line: is12 || is21 ? P.white : fill,
          st: is12 || is21 ? 1.8 : 1.0,
          a: a * cellA,
          glow: is12 || is21 ? glow : 0,
          main: true,
        });
        if (is12 || is21) {
          const sym = isGrad ? `\\partial_{${origR}${origC}}` : `a_{${origR}${origC}}`;
          g.tex(sym, bx + bw * 0.5, by + bh * 0.5, 20, 'formula', {color: P.white, a});
        }
      },
      {hook: 12, main: true, bracketGlow: glow * 0.6},
    );
  };

  // Commutative Diamond Coordinates (perfectly symmetrical across x=960)
  const topN: Point = [960, 256];
  const leftN: Point = [460, 456];
  const rightN: Point = [1460, 456];
  const botN: Point = [960, 620];

  const diagDim = mix(1, 0.72, tBridge);
  const baseA = intro * mix(0.6, 1, tTitle) * diagDim;
  const pathProg = on(b, 'id2Title', 160, 40);
  const mergeProg = on(b, 'mirrorWhy', 86);

  // Top Origin Node: A
  drawMini3x3(topN[0], topN[1], false, P.cyan, false, baseA, 8);
  g.tex(`\\textcolor{${P.cyan}}{A}`, topN[0] - 118, topN[1], 32, 'formula', {a: baseA});

  // Left Path: A -> nabla_A f(A) -> (nabla_A f(A))^T
  g.bezier([topN[0] - 96, topN[1] + 24], [640, 286], [530, 336], [leftN[0] + 64, leftN[1] - 78], P.gold, {
    st: 3.0,
    a: baseA * 0.9,
    t: pathProg,
    arrow: true,
    glow: 10,
    main: true,
  });
  safeText(g, 'Differentiate', 586, 278, 22, 'anchor', {color: P.gold, a: baseA * pathProg});
  g.tex(`\\textcolor{${P.gold}}{\\nabla_A}`, 694, 348, 26, 'formula', {a: baseA * pathProg});

  drawMini3x3(leftN[0], leftN[1], false, P.gold, true, baseA * pathProg, 10);
  g.tex(`\\textcolor{${P.gold}}{\\nabla_A f(A)}`, leftN[0] - 186, leftN[1], 28, 'formula', {a: baseA * pathProg});

  g.bezier([leftN[0] + 92, leftN[1] + 46], [590, 578], [730, 620], [botN[0] - 104, botN[1] + 6], P.purple, {
    st: 3.0,
    a: baseA * mix(0.35, 1, wEq),
    t: ease(Math.max(pathProg, wEq)),
    arrow: true,
    glow: 10 * tMirror,
    main: true,
  });
  safeText(g, 'Transpose', 612, 616, 22, 'anchor', {color: P.purple, a: baseA * mix(0.35, 1, wEq)});
  g.tex(`(\\cdot)^{\\textcolor{${P.purple}}{T}}`, 716, 566, 25, 'formula', {a: baseA * mix(0.35, 1, wEq)});

  // Right Path: A -> A^T -> nabla_{A^T} f(A)
  g.bezier([topN[0] + 96, topN[1] + 24], [1280, 286], [1390, 336], [rightN[0] - 64, rightN[1] - 78], P.purple, {
    st: 3.0,
    a: baseA * 0.9,
    t: pathProg,
    arrow: true,
    glow: 10,
    main: true,
  });
  safeText(g, 'Transpose', 1334, 278, 22, 'anchor', {color: P.purple, a: baseA * pathProg});
  g.tex(`(\\cdot)^{\\textcolor{${P.purple}}{T}}`, 1226, 348, 25, 'formula', {a: baseA * pathProg});

  drawMini3x3(rightN[0], rightN[1], true, P.purple, false, baseA * pathProg, 10);
  g.tex(`\\textcolor{${P.purple}}{A^T}`, rightN[0] + 158, rightN[1], 32, 'formula', {a: baseA * pathProg});

  g.bezier([rightN[0] - 92, rightN[1] + 46], [1330, 578], [1190, 620], [botN[0] + 104, botN[1] + 6], P.gold, {
    st: 3.0,
    a: baseA * mix(0.35, 1, wEq),
    t: ease(Math.max(pathProg, wEq)),
    arrow: true,
    glow: 10 * tMirror,
    main: true,
  });
  safeText(g, 'Differentiate', 1308, 616, 22, 'anchor', {color: P.gold, a: baseA * mix(0.35, 1, wEq)});
  g.tex(`\\textcolor{${P.gold}}{\\nabla_{A^T}}`, 1204, 566, 25, 'formula', {a: baseA * mix(0.35, 1, wEq)});

  // Bottom Convergence Node: Identical Mirrored Derivative Matrix
  const botA = baseA * mix(0.35, 1, Math.max(wEq, mergeProg));
  if (tMirror > 0.01) {
    drawRing(g, botN[0], botN[1], mix(82, 98, mergeProg), P.gold, {
      st: 2.2,
      a: (1 - mergeProg * 0.65) * tMirror,
      glow: 14,
    });
  }
  drawMini3x3(botN[0], botN[1], true, P.gold, true, botA, 14 * tMirror);
  safeText(g, 'Same Matrix', 960, 456, 24, 'anchor', {
    color: P.gold,
    a: tMirror * diagDim,
  });

  // Bottom Bridge Strip: Column Vector theta <-> Row Vector theta^T (enters at thetaBridge@1932)
  if (tBridge > 0.005) {
    const by = 782;
    g.line([360, 734, 1560, 734], P.purple, 1.4, tBridge * 0.45, false, true);
    drawMatrixGrid(
      g,
      540,
      by - 28,
      3,
      1,
      26,
      16,
      4,
      P.gold,
      tBridge,
      (_r, _c, bx, yy, bw, bh) => {
        g.gradRect([bx, yy, bw, bh], P.gold, P.orange, {line: P.gold, st: 1, a: tBridge * 0.55, main: true});
      },
      {hook: 7, main: true},
    );
    drawMatrixGrid(
      g,
      1286,
      by - 12,
      1,
      3,
      28,
      22,
      5,
      P.purple,
      tBridge,
      (_r, _c, bx, yy, bw, bh) => {
        g.gradRect([bx, yy, bw, bh], P.purple, P.magenta, {line: P.purple, st: 1, a: tBridge * 0.55, main: true});
      },
      {hook: 7, main: true},
    );
    g.tex(`\\textcolor{${P.gold}}{\\theta} \\;\\longleftrightarrow\\; \\textcolor{${P.purple}}{\\theta^T}`, 960, by - 4, 36, 'formula', {
      a: tBridge,
      write: tBridge,
      glow: 8,
    });
    safeText(g, 'Column & Row Bridge', 960, by + 36, 21, 'gloss', {color: P.lightCyan, a: tBridge * 0.9});
  }
}

// ===========================================================================
// s10 · l02_50_grad_trace_quadratic (2640f)
// Quadratic Trace Identity + Scalar Analogy + Symmetric Collapse + Toolkit Finale
// ===========================================================================
function gradTraceQuadratic(g: Stage, b: Clock) {
  const wId3 = on(b, 'id3Intro', 56);
  const wScalar = on(b, 'scalarCmp', 52);
  const tNonCom = on(b, 'nonCommute', 52);
  // Sync right panel symmetric collapse right to "When B is the identity and C is symmetric" (f=2042..2096)
  const wSym = on(b, 'symCollapse', 54, 380);
  const tReady = on(b, 'toolkitReady', 54);

  const midDim = mix(1, 0.74, tReady);

  // TOP HERO FORMULA: Identity #3 Quadratic Trace Derivative (single smooth Write at id3Intro@192)
  if (wId3 > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{\\nabla_A}\\textcolor{${P.purple}}{\\operatorname{tr}}\\!\\left(\\textcolor{${P.cyan}}{A}\\,\\textcolor{${P.gold}}{B}\\,\\textcolor{${P.cyan}}{A^T}\\,\\textcolor{${P.purple}}{C}\\right) = \\textcolor{${P.purple}}{C}\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B} + \\textcolor{${P.purple}}{C^T}\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B^T}`, 960, 118, 46, 'formula', {
      a: ease(wId3 * 1.4),
      write: wId3,
      glow: 10,
    });
  }

  // Dual symmetric non-commutativity underlines directly aligned under CAB and C^T A B^T
  if (tNonCom > 0.01) {
    g.line([1000, 168, 1116, 168], P.cyan, 2.6, tNonCom * 0.9 * midDim, false, true, false, 10);
    g.line([1162, 168, 1326, 168], P.gold, 2.6, tNonCom * 0.9 * midDim, false, true, false, 10);
    safeText(g, 'Non-Commutative Split', 1164, 204, 22, 'gloss', {
      color: P.lightCyan,
      a: tNonCom * 0.92 * midDim,
    });
  }

  // MIDDLE STAGE (y=266..512): Left Scalar Calculus Analog <-> Right Symmetric Collapse
  if (wScalar > 0.005) {
    const lx = 475;
    g.gradRect([135, 266, 680, 4], P.cyan, P.green, {
      dir: 'x',
      line: P.cyan,
      st: 0,
      a: wScalar * 0.85 * midDim,
      main: true,
    });
    g.gradRect([135, 270, 680, 232], P.cyan, P.green, {
      dir: 'x',
      line: P.cyan,
      st: 1.5,
      a: wScalar * 0.14 * midDim,
      main: true,
    });
    safeText(g, 'Scalar Analog', lx, 306, 23, 'gloss', {
      color: P.lightCyan,
      a: wScalar * 0.92 * midDim,
    });
    g.tex(`\\frac{d}{d\\textcolor{${P.cyan}}{a}}\\!\\left(\\textcolor{${P.cyan}}{a}^2 \\textcolor{${P.purple}}{c}\\right) = \\textcolor{${P.purple}}{c}\\textcolor{${P.cyan}}{a} + \\textcolor{${P.purple}}{c}\\textcolor{${P.cyan}}{a} = \\textcolor{${P.green}}{2}\\textcolor{${P.purple}}{c}\\textcolor{${P.cyan}}{a}`, lx, 394, 35, 'formula', {
      a: ease(wScalar * 1.4) * midDim,
      write: wScalar,
      glow: 6,
    });
    safeText(g, 'Commutative', lx, 466, 21, 'gloss', {
      color: P.gloss,
      a: wScalar * 0.85 * midDim,
    });
  }

  if (wSym > 0.005) {
    const rx = 1445;
    g.gradRect([1105, 266, 680, 4], P.purple, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 0,
      a: wSym * 0.88 * midDim,
      main: true,
    });
    g.gradRect([1105, 270, 680, 232], P.purple, P.gold, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: wSym * 0.15 * midDim,
      glow: 10 * (1 - tReady * 0.5),
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{B} = I, \\quad \\textcolor{${P.purple}}{C} = \\textcolor{${P.purple}}{C^T}`, rx, 312, 29, 'formula', {
      a: wSym * midDim,
    });
    g.tex(`\\textcolor{${P.purple}}{C}\\textcolor{${P.cyan}}{A} + \\textcolor{${P.purple}}{C^T}\\textcolor{${P.cyan}}{A} \\;=\\; \\textcolor{${P.green}}{2}\\textcolor{${P.purple}}{C}\\textcolor{${P.cyan}}{A}`, rx, 398, 38, 'formula', {
      a: ease(wSym * 1.4) * midDim,
      write: wSym,
      glow: 10,
    });
    safeText(g, 'Symmetric Collapse', rx, 466, 22, 'anchor', {
      color: P.green,
      a: wSym * 0.95 * midDim,
    });

    g.bezier([824, 394], [910, 364], [1010, 424], [1096, 394], P.green, {
      st: 2.8,
      a: wSym * 0.88 * midDim,
      t: wSym,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.green}}{\\cong}`, 960, 362, 30, 'formula', {a: wSym * midDim});
  }

  // LOWER SHOWCASE ARSENAL (y=560..816): All 3 Matrix Calculus Identities Side-by-Side
  const trayA = mix(0.26 * tNonCom, 1.0, tReady);
  if (trayA > 0.005) {
    g.line([110, 560, 1810, 560], P.gold, 1.8, trayA * 0.65, false, true, false, 8 * tReady);
    safeText(g, 'Matrix Calculus Toolkit', 960, 600, 23, 'anchor', {
      color: P.gold,
      a: trayA * 0.95,
    });

    const cards: readonly {
      readonly num: string;
      readonly label: string;
      readonly latex: string;
      readonly cx: number;
      readonly boxX: number;
      readonly boxW: number;
      readonly col: string;
      readonly col2: string;
    }[] = [
      {
        num: '1',
        label: 'Linear Trace',
        latex: `\\textcolor{${P.gold}}{\\nabla_A}\\operatorname{tr}(\\textcolor{${P.cyan}}{A}\\textcolor{${P.gold}}{B}) = \\textcolor{${P.gold}}{B^T}`,
        cx: 332,
        boxX: 108,
        boxW: 448,
        col: P.cyan,
        col2: P.blue,
      },
      {
        num: '2',
        label: 'Transpose Rule',
        latex: `\\textcolor{${P.purple}}{\\nabla_{A^T}} f(A) = (\\textcolor{${P.gold}}{\\nabla_A} f(A))^T`,
        cx: 856,
        boxX: 590,
        boxW: 532,
        col: P.purple,
        col2: P.magenta,
      },
      {
        num: '3',
        label: 'Quadratic Trace',
        latex: `\\textcolor{${P.gold}}{\\nabla_A}\\operatorname{tr}(\\textcolor{${P.cyan}}{A}B\\textcolor{${P.cyan}}{A^T}C) = CAB + C^T A B^T`,
        cx: 1484,
        boxX: 1156,
        boxW: 656,
        col: P.gold,
        col2: P.orange,
      },
    ];

    const readyStart = cueFrame(b, 'toolkitReady');
    cards.forEach((card, idx) => {
      const stagger = tReady > 0.01 ? onAt(b, readyStart + idx * 20, 36) : 0;
      const ca = mix(0.28 * tNonCom, 1.0, stagger);
      if (ca <= 0.005) return;

      g.gradRect([card.boxX, 636, card.boxW, 5], card.col, card.col2, {
        dir: 'x',
        line: card.col,
        st: 0,
        a: ca,
        glow: 12 * stagger,
        main: true,
      });
      g.gradRect([card.boxX, 641, card.boxW, 152], card.col, card.col2, {
        dir: 'y',
        line: card.col,
        st: 1.2,
        a: ca * 0.11,
        main: true,
      });

      drawGlowDot(g, card.boxX + 26, 674, 6.5, card.col, {a: ca, glow: 8 * stagger});
      safeText(g, `${card.num}. ${card.label}`, card.boxX + 46, 674, 21, 'gloss', {
        color: card.col,
        a: ca * 0.95,
        align: 'left',
      });

      g.tex(card.latex, card.cx, 738, idx === 2 ? 25 : 27, 'formula', {
        a: ca,
        glow: 6 * stagger,
      });
    });
  }
}

const scenes: Record<string, Draw> = {
  l02_41_one_step_jump_preview: oneStepJumpPreview,
  l02_42_gradient_vector_definition: gradientVectorDefinition,
  l02_43_matrix_derivative_definition: matrixDerivativeDefinition,
  l02_44_matrix_derivative_worked_examples: matrixDerivativeWorkedExamples,
  l02_45_trace_operator_definition: traceOperatorDefinition,
  l02_46_trace_transpose_invariance: traceTransposeInvariance,
  l02_47_trace_cyclic_permutation: traceCyclicPermutation,
  l02_48_grad_trace_ab: gradTraceAB,
  l02_49_grad_transpose_rule: gradTransposeRule,
  l02_50_grad_trace_quadratic: gradTraceQuadratic,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
