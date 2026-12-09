// CS229 Spring 2026 Lecture 16 · Act 4/6: Mixture-of-Experts (MoE) — True 3B1B v4 Gold Standard.
// 100% pure-English minimalist canvas (zero on-screen CJK), locked 2D camera (zero jitter), 3D cinema stages.
import {drawCurve3D, drawGrid3D, type Vec3} from '../../cinema3d';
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
  offAt,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  drawBezierPulse,
  drawPrism3D,
  drawRouterDiamond,
  hash01,
  moeCam3D,
  smoothCycle,
} from './helpers';

type Draw = (g: Stage, b: Clock) => void;

// ============================================================================
// Scene 31: s31_dense_mlp_scaling_coupling (2869f, stableFrames=[1336, 2439])
// ============================================================================
function s31DenseMlpScalingCoupling(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const scaleT = onAt(b, 1152, 240); // "double the hidden dimension d" -> smooth d -> 2d
  const quadT = onAt(b, 1750, 56);   // "quadruples your compute cost by 4x"
  const lockT = onAt(b, 2240, 54);   // "rigidly locked together"
  const multWave = onAt(b, 480, 60);

  // Subtle top English label & live formula
  safeText(g, 'Dense MLP', 148, 72, 28, 'anchor', {color: P.cyan, a: intro, align: 'left', weight: 700});
  const [f1A, f2A] = phaseSwap(onAt(b, 1690, 54));
  if (f1A > 0.01) {
    g.tex(`W \\in \\mathbb{R}^{d \\times d}`, 960, 74, 34, 'formula', {
      color: P.white,
      a: intro * f1A,
      write: 1,
    });
  }
  if (f2A > 0.01) {
    g.tex(`d \\to 2d \\;\\Longrightarrow\\; \\textcolor{${P.coral}}{4\\times\\text{ Compute}},\\; \\textcolor{${P.gold}}{2\\times\\text{ Memory}}`, 960, 74, 34, 'formula', {
      color: P.white,
      a: intro * f2A,
      write: onAt(b, 1742, 52),
    });
  }

  // ---- Left-Center: Token vector v & expanding d x d -> 2d x 2d dense matrix ----
  const matCenterX = 655;
  const matCenterY = 445;
  const matSize = mix(228, 436, scaleT); // smoothly doubles side length -> 4x area
  const matX = matCenterX - matSize * 0.5;
  const matY = matCenterY - matSize * 0.5;

  // Input column vector v on the left
  const vecH = matSize;
  const vecX = 248;
  const vecW = 46;
  const vecY = matCenterY - vecH * 0.5;
  drawBracket(g, vecX - 10, vecY - 6, vecY + vecH + 6, 'left', {color: P.cyan, a: intro, hook: 12, main: true});
  drawBracket(g, vecX + vecW + 10, vecY - 6, vecY + vecH + 6, 'right', {color: P.cyan, a: intro, hook: 12, main: true});
  const vecCells = 8;
  const cellVH = vecH / vecCells;
  const pulse = smoothCycle(b, 110, 0, 2820);
  for (let i = 0; i < vecCells; i++) {
    const cy = vecY + i * cellVH;
    const activeGlow = 0.42 + 0.48 * Math.exp(-Math.pow((i / vecCells - pulse) * 4.5, 2));
    g.gradRect([vecX + 4, cy + 3, vecW - 8, cellVH - 6], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1,
      a: intro * activeGlow,
      main: false,
    });
  }
  const [dLblA, d2LblA] = phaseSwap(scaleT);
  if (dLblA > 0.01) {
    g.tex(`v \\in \\mathbb{R}^{d}`, vecX + vecW * 0.5, vecY + vecH + 38, 26, 'formula', {
      color: P.cyan,
      a: intro * dLblA,
    });
  }
  if (d2LblA > 0.01) {
    g.tex(`v \\in \\mathbb{R}^{2d}`, vecX + vecW * 0.5, vecY + vecH + 38, 26, 'formula', {
      color: P.cyan,
      a: intro * d2LblA,
    });
  }

  // Energy flow lines from v into every row of W (100% dense touch)
  const [cyanA, coralA] = crossfade(quadT);
  const flowRows = 6;
  for (let r = 0; r < flowRows; r++) {
    const fy = mix(matY + 24, matY + matSize - 24, r / (flowRows - 1));
    const p0: Point = [vecX + vecW + 18, fy];
    const p1: Point = [matX - 12, fy];
    const c1: Point = [mix(p0[0], p1[0], 0.4), fy];
    const c2: Point = [mix(p0[0], p1[0], 0.6), fy];
    if (cyanA > 0.01) {
      g.bezier(p0, c1, c2, p1, P.cyan, {st: 2.0, a: intro * multWave * cyanA * 0.58, arrow: r % 2 === 0});
    }
    if (coralA > 0.01) {
      g.bezier(p0, c1, c2, p1, P.coral, {st: 2.2, a: intro * multWave * coralA * 0.65, arrow: r % 2 === 0});
    }
    if (multWave > 0.1) {
      if (cyanA > 0.02) {
        drawBezierPulse(g, p0, c1, c2, p1, pulse + r * 0.13, P.cyan, {
          a: intro * multWave * cyanA * 0.85,
          r: 4.0,
          glow: 10,
        });
      }
      if (coralA > 0.02) {
        drawBezierPulse(g, p0, c1, c2, p1, pulse + r * 0.13, P.coral, {
          a: intro * multWave * coralA * 0.85,
          r: 4.0,
          glow: 10,
        });
      }
    }
  }

  // Dense weight matrix W (8x8 subgrid; original d x d corresponds to 4x4, expanding to 4 quadrants)
  const gridN = 8;
  const sub = matSize / gridN;
  for (let r = 0; r < gridN; r++) {
    for (let c = 0; c < gridN; c++) {
      const cx = matX + c * sub;
      const cy = matY + r * sub;
      const waveDist = Math.abs((r + c) / (2 * gridN) - pulse);
      const cellIntensity = 0.24 + 0.44 * Math.exp(-waveDist * waveDist * 18) * multWave;
      if (cyanA > 0.01) {
        g.data([cx + 2, cy + 2, sub - 4, sub - 4], P.blue, intro * cyanA * cellIntensity);
      }
      if (coralA > 0.01) {
        g.data([cx + 2, cy + 2, sub - 4, sub - 4], P.coral, intro * coralA * (cellIntensity + 0.14));
      }
    }
  }
  // Outer crisp matrix frame
  if (cyanA > 0.01) {
    g.rect([matX, matY, matSize, matSize], P.cyan, 2.8, intro * cyanA, true, false, 10);
  }
  if (coralA > 0.01) {
    g.rect([matX, matY, matSize, matSize], P.coral, 3.0, intro * coralA, true, false, 12);
  }
  // Quadrant crosshair emerging smoothly as d -> 2d to prove 2x width = 4x area
  const quadCrossA = ease((scaleT - 0.15) / 0.65);
  if (quadCrossA > 0.01) {
    g.line([matCenterX, matY, matCenterX, matY + matSize], P.gold, 2.2, intro * quadCrossA * 0.9, false, false, true);
    g.line([matX, matCenterY, matX + matSize, matCenterY], P.gold, 2.2, intro * quadCrossA * 0.9, false, false, true);
    const qLabels = ['1x', '2x', '3x', '4x'];
    const qOff = matSize * 0.25;
    const qCoords: Point[] = [
      [matCenterX - qOff, matCenterY - qOff],
      [matCenterX + qOff, matCenterY - qOff],
      [matCenterX - qOff, matCenterY + qOff],
      [matCenterX + qOff, matCenterY + qOff],
    ];
    for (let q = 0; q < 4; q++) {
      g.text(qLabels[q], qCoords[q][0], qCoords[q][1], 28, 'number', {
        color: P.white,
        a: intro * quadCrossA * (0.55 + 0.45 * quadT),
        weight: 700,
      });
    }
  }

  // Dimension ticks along top & left of matrix (smooth phaseSwap from d -> 2d)
  if (dLblA > 0.01) {
    g.tex('d', matCenterX, matY - 26, 28, 'formula', {color: P.gold, a: intro * dLblA});
    g.tex('d', matX - 28, matCenterY, 28, 'formula', {color: P.gold, a: intro * dLblA, align: 'right'});
  }
  if (d2LblA > 0.01) {
    g.tex('2d', matCenterX, matY - 26, 28, 'formula', {color: P.gold, a: intro * d2LblA});
    g.tex('2d', matX - 28, matCenterY, 28, 'formula', {color: P.gold, a: intro * d2LblA, align: 'right'});
  }

  // Smooth floating-point scale slider below matrix (zero Math.round stepping)
  const sliderX0 = 435;
  const sliderX1 = 875;
  const sliderY = 735;
  const knobX = mix(sliderX0, sliderX1, scaleT);
  g.line([sliderX0, sliderY, sliderX1, sliderY], P.axis, 3, intro * 0.8, false, true);
  g.line([sliderX0, sliderY, knobX, sliderY], P.gold, 4.5, intro, false, false, false, 8);
  drawGlowDot(g, knobX, sliderY, 10, P.gold, {a: intro, glow: 12});
  g.tex('d', sliderX0, sliderY + 34, 24, 'formula', {color: P.gloss, a: intro});
  g.tex('2d', sliderX1, sliderY + 34, 24, 'formula', {color: P.gold, a: intro * (0.45 + 0.55 * scaleT)});
  safeText(g, 'Width Scale', (sliderX0 + sliderX1) * 0.5, sliderY + 36, 22, 'gloss', {color: P.gloss, a: intro * 0.85});

  // ---- Right Zone: 2D Quadratic Compute vs Linear Memory Plot + Locked Bars ----
  const ax = createAxes2D({
    x0: 1170,
    y0: 475,
    x1: 1715,
    y1: 185,
    xRange: [0.8, 2.2],
    yRange: [0, 4.5],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [1, 1.5, 2],
    yTicks: [1, 2, 3, 4],
    xFmt: v => `${v}d`,
    yFmt: v => `${v}x`,
    gridAlpha: 0.16,
  });

  const curW = mix(1, 2, scaleT);
  // Quadratic compute curve y = x^2 (coral)
  drawCurve2D(g, ax, x => x * x, {
    color: P.coral,
    st: 3.8,
    a: intro,
    t: mix(0.28, 1, onAt(b, 1180, 180)),
    xMin: 1,
    xMax: 2.05,
    glow: 10,
  });
  // Linear memory curve y = x (gold)
  drawCurve2D(g, ax, x => x, {
    color: P.gold,
    st: 3.2,
    a: intro * 0.92,
    t: mix(0.28, 1, onAt(b, 1180, 180)),
    xMin: 1,
    xMax: 2.05,
    glow: 6,
    dashed: true,
  });

  // Live probes tracking curW along both curves
  drawProbe2D(g, ax, curW, curW * curW, {a: intro, vProgress: 1, hProgress: scaleT, color: P.coral, glow: 10});
  drawGlowDot(g, ax.px(curW), ax.py(curW), 7.5, P.gold, {a: intro, glow: 10});

  safeText(g, '4x Compute', ax.px(2.04), ax.py(4.0) - 26, 24, 'number', {
    color: P.coral,
    a: intro * (0.45 + 0.55 * quadT),
    align: 'right',
    weight: 700,
  });
  safeText(g, '2x Memory', ax.px(2.08), ax.py(2.0) + 38, 23, 'number', {
    color: P.gold,
    a: intro * (0.45 + 0.55 * scaleT),
    align: 'right',
    weight: 700,
  });

  // Lower-right coupled bar indicators + Rigid Lock link
  const barX = 1170;
  const barMaxW = 470;
  const computeFrac = mix(0.25, 1.0, scaleT);
  const memFrac = mix(0.25, 0.5, scaleT);

  safeText(g, 'Per-Token Compute', barX, 566, 22, 'anchor', {color: P.coral, a: intro, align: 'left'});
  g.rect([barX, 586, barMaxW, 34], P.axis, 1.2, intro * 0.45, true);
  g.gradRect([barX, 586, barMaxW * computeFrac, 34], P.orange, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.5,
    a: intro,
    glow: 10 * quadT,
  });
  g.text(`${(curW * curW).toFixed(1)}x`, barX + barMaxW + 18, 603, 25, 'number', {
    color: P.coral,
    a: intro,
    align: 'left',
    weight: 700,
  });

  safeText(g, 'Parameter Capacity', barX, 668, 22, 'anchor', {color: P.gold, a: intro, align: 'left'});
  g.rect([barX, 688, barMaxW, 34], P.axis, 1.2, intro * 0.45, true);
  g.gradRect([barX, 688, barMaxW * memFrac, 34], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 1.5,
    a: intro,
    glow: 8 * scaleT,
  });
  g.text(`${curW.toFixed(1)}x`, barX + barMaxW + 18, 705, 25, 'number', {
    color: P.gold,
    a: intro,
    align: 'left',
    weight: 700,
  });

  // Rigid coupling lock linking Capacity <-> Compute (clear to the right of "Parameter Capacity")
  if (lockT > 0.01) {
    const lx = barX + barMaxW * 0.58;
    g.line([lx, 622, lx, 686], P.gold, 4, intro * lockT, false, false, false, 10);
    drawRing(g, lx, 622, 8, P.gold, {st: 2.6, a: intro * lockT, glow: 8});
    drawRing(g, lx, 686, 8, P.gold, {st: 2.6, a: intro * lockT, glow: 8});
    safeText(g, 'Rigidly Coupled', lx + 20, 654, 22, 'gloss', {
      color: P.gold,
      a: intro * lockT,
      align: 'left',
      weight: 700,
    });
  }
}

// ============================================================================
// Scene 32: s32_sparse_moe_disentanglement (2423f, stableFrames=[1132, 2060])
// ============================================================================
function s32SparseMoeDisentanglement(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const splitT = onAt(b, 240, 260);   // monolithic dense MLP -> parallel radial fan of experts
  const routerT = onAt(b, 850, 70);   // compact routing diamond arrives
  const tokenT = onAt(b, 1040, 80);   // token vector h_t arrives
  const routeT = onAt(b, 1210, 90);   // sparse top-k ignition
  const ratioT = onAt(b, 1420, 50);   // 8 Active / 128 Total
  const disentT = onAt(b, 1940, 66);  // decoupled capacity vs compute gauges

  // Sparse top header anchors (no banner boxes)
  safeText(g, 'Mixture-of-Experts', 130, 70, 29, 'anchor', {color: P.white, a: intro, align: 'left', weight: 700});
  g.tex(`E_1, E_2, \\dots, E_m`, 960, 72, 32, 'formula', {
    color: P.cyan,
    a: intro * onAt(b, 640, 30),
    write: onAt(b, 680, 48), // finishes 728, well before stableFrame 1132
  });
  safeText(g, '8 Active / 128 Total', 1790, 70, 27, 'number', {
    color: P.gold,
    a: intro * ratioT,
    align: 'right',
    weight: 700,
  });

  // ---- 3D Perspective Stage for Expert Bank ----
  const cam = moeCam3D({
    yaw: mix(-0.46, -0.58, splitT),
    pitch: 0.34,
    dist: 7.5,
    cx: 1120,
    cy: 400,
    scale: 880,
  });

  // Subtle 3D floor grid under expert arc
  drawGrid3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-1.25, 1.85],
    z: -0.95,
    stepX: 0.7,
    stepY: 0.62,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.22 * splitT,
    borderAlpha: intro * 0.45 * splitT,
    main: true,
  });

  // 20 sleek 3D expert prisms arranged in two depth-sorted semicircular tiers
  // Representing m = 128 parallel experts; 3 prisms glow intensely in gold (sparse active subset)
  const activeSet = new Set([2, 7, 13, 17]);
  type Slab = {
    idx: number;
    pos: Vec3;
    size: Vec3;
    active: boolean;
    depth: number;
  };
  const slabs: Slab[] = [];
  const totalSlabs = 20;
  for (let i = 0; i < totalSlabs; i++) {
    const tier = i < 10 ? 0 : 1;
    const j = i % 10;
    const ang = mix(-1.18, 1.18, j / 9);
    const radius = tier === 0 ? 1.75 : 2.55;
    const zBase = tier === 0 ? -0.35 : 0.35;
    // Start clustered together as one monolithic dense MLP, then fan cleanly into a 3D arc
    const monoX = (j - 4.5) * 0.13;
    const monoY = (tier - 0.5) * 0.38;
    const monoZ = 0.0;
    const fanX = Math.sin(ang) * radius * 0.92;
    const fanY = (1 - Math.cos(ang)) * 1.15 + (tier === 0 ? -0.55 : 0.65);
    const fanZ = zBase;
    const pos: Vec3 = [
      mix(monoX, fanX, splitT),
      mix(monoY, fanY, splitT),
      mix(monoZ, fanZ, splitT),
    ];
    const pr = cam.project(pos);
    slabs.push({
      idx: i,
      pos,
      size: [mix(0.13, 0.28, splitT), mix(0.36, 0.28, splitT), mix(1.35, 0.82, splitT)],
      active: activeSet.has(i),
      depth: pr.depth,
    });
  }
  slabs.sort((a, b2) => b2.depth - a.depth);

  const activeTargets: Point[] = [];
  for (const s of slabs) {
    const isAct = s.active;
    const dimIdle = isAct ? 1 : mix(0.76, 0.20, routeT);
    const [baseA, litA] = crossfade(isAct ? routeT : 0);
    let targetPt: Point | null = null;
    if (baseA > 0.01) {
      const info = drawPrism3D(g, cam, s.pos, s.size, {
        topColor: P.cyan,
        frontColor: P.blue,
        sideColor: P.axis,
        lineColor: isAct ? P.lightCyan : P.blue,
        a: intro * dimIdle * baseA,
        fillAlpha: isAct ? 0.62 : 0.34,
        st: 1.1,
        main: true,
      });
      if (isAct && info) targetPt = info.frontCenter;
    }
    if (isAct && litA > 0.01) {
      const info = drawPrism3D(g, cam, s.pos, s.size, {
        topColor: P.gold,
        frontColor: P.orange,
        sideColor: P.gold,
        lineColor: P.white,
        a: intro * litA,
        fillAlpha: 0.86,
        glow: 14,
        st: 1.8,
        main: true,
      });
      if (info) targetPt = info.frontCenter;
    }
    if (isAct && targetPt) activeTargets.push(targetPt);
  }

  // ---- Left-Center: Token Vector h_t -> Compact Glowing Diamond Router ----
  const routerX = 485;
  const routerY = 445;

  // Token vector h_t
  const tokX = 185;
  const tokY = 445;
  const tokA = intro * (0.28 + 0.72 * tokenT);
  drawBracket(g, tokX - 32, tokY - 78, tokY + 78, 'left', {color: P.cyan, a: tokA, hook: 10, main: true});
  drawBracket(g, tokX + 32, tokY - 78, tokY + 78, 'right', {color: P.cyan, a: tokA, hook: 10, main: true});
  for (let k = 0; k < 5; k++) {
    const cy = tokY - 66 + k * 27;
    g.gradRect([tokX - 18, cy, 36, 20], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1, a: tokA * 0.9});
  }
  g.tex(`h_t`, tokX, tokY + 112, 30, 'formula', {color: P.cyan, a: tokA});

  // Beam from h_t to Router
  const inP0: Point = [tokX + 42, tokY];
  const inP1: Point = [routerX - 74, routerY];
  g.line([inP0[0], inP0[1], inP1[0], inP1[1]], P.cyan, 3.2, intro * tokenT * routerT, true, true, false, 10);
  const pulse = smoothCycle(b, 84, 0, 2380);
  drawBezierPulse(g, inP0, [mix(inP0[0], inP1[0], 0.35), tokY], [mix(inP0[0], inP1[0], 0.65), routerY], inP1, pulse, P.cyan, {
    a: intro * tokenT * routerT,
    r: 5,
    glow: 12,
  });

  // Compact Router Diamond
  drawRouterDiamond(g, routerX, routerY, 68, 68, {
    a: intro * (0.25 + 0.75 * routerT),
    glow: 14 * routerT,
    main: true,
  });
  safeText(g, 'Router', routerX, routerY, 24, 'anchor', {
    color: P.white,
    a: intro * (0.25 + 0.75 * routerT),
    weight: 700,
  });

  // Luminous golden Bezier beams shooting from Router to ONLY the sparse active experts
  if (routeT > 0.01) {
    activeTargets.forEach((pt, idx) => {
      const p0: Point = [routerX + 68, routerY];
      const c1: Point = [mix(p0[0], pt[0], 0.42), routerY + (pt[1] - routerY) * 0.15];
      const c2: Point = [mix(p0[0], pt[0], 0.72), pt[1]];
      g.bezier(p0, c1, c2, pt, P.gold, {
        st: 3.0,
        a: intro * routeT * 0.92,
        t: routeT,
        arrow: true,
        glow: 12,
        main: true,
      });
      drawBezierPulse(g, p0, c1, c2, pt, pulse + idx * 0.23, P.gold, {
        a: intro * routeT,
        r: 4.8,
        glow: 14,
      });
    });
  }

  // ---- Bottom Disentanglement Strip: 128-Cell Memory Map + Decoupled Gauges ----
  const mapX = 160;
  const mapY = 720;
  const cols = 32;
  const rows = 4; // 32 x 4 = 128 experts exact!
  const cellW = 16;
  const cellH = 16;
  const activeIndices = new Set([5, 19, 34, 52, 71, 88, 103, 119]); // exact 8 active out of 128
  for (let i = 0; i < 128; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const isAct = activeIndices.has(i);
    const x = mapX + c * (cellW + 3);
    const y = mapY + r * (cellH + 3);
    const [dimA, goldA] = crossfade(isAct ? routeT : 0);
    if (dimA > 0.01) {
      g.data([x, y, cellW, cellH], P.blue, intro * dimA * (isAct ? 0.7 : mix(0.45, 0.18, routeT)));
    }
    if (isAct && goldA > 0.01) {
      g.data([x, y, cellW, cellH], P.gold, intro * goldA, 10);
    }
  }
  safeText(g, '128 Experts in Memory', mapX, mapY - 22, 21, 'gloss', {
    color: P.lightCyan,
    a: intro * (0.4 + 0.6 * ratioT),
    align: 'left',
  });

  // Decoupled gauges on bottom-right (no rigid lock!)
  const gX = 960;
  const gW = 720;
  const gaugeA = intro * (0.28 + 0.72 * disentT);
  safeText(g, 'Total Capacity (128)', gX, 716, 21, 'anchor', {color: P.cyan, a: gaugeA, align: 'left'});
  g.gradRect([gX + 240, 704, gW - 240, 24], P.blue, P.cyan, {dir: 'x', line: P.cyan, st: 1.2, a: gaugeA * 0.85, main: true});

  safeText(g, 'Active Compute (8)', gX, 766, 21, 'anchor', {color: P.gold, a: gaugeA, align: 'left'});
  g.rect([gX + 240, 754, gW - 240, 24], P.axis, 1.2, gaugeA * 0.45, true);
  g.gradRect([gX + 240, 754, (gW - 240) * (8 / 128), 24], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 1.5,
    a: gaugeA,
    glow: 12 * disentT,
  });
  safeText(g, '6.25% FLOPs', gX + 240 + (gW - 240) * (8 / 128) + 18, 766, 22, 'number', {
    color: P.gold,
    a: gaugeA,
    align: 'left',
    weight: 700,
  });
}

// ============================================================================
// Scene 33: s33_active_vs_total_parameters (2841f, stableFrames=[1324, 2415])
// ============================================================================
function s33ActiveVsTotalParameters(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const dense7T = onAt(b, 350, 50);   // 7B dense checkpoint
  const moe30T = onAt(b, 640, 96);    // 30B-A3B unfolds
  const active3T = onAt(b, 1050, 64); // 3B active core highlights
  const dense1TT = onAt(b, 1490, 120); // 1T dense latency overflow
  const wallT = onAt(b, 1790, 60);    // latency & cost wall
  const moe1TT = onAt(b, 2140, 110);  // 1T Total / 30B Active
  const ratioTexT = onAt(b, 2430, 52); // finishes 2482, clear of stableFrame 2415

  safeText(g, '30B-A3B', 150, 74, 30, 'anchor', {
    color: P.cyan,
    a: intro * (0.45 + 0.55 * moe30T),
    align: 'left',
    weight: 700,
  });
  safeText(g, '1T Total · 30B Active', 1770, 74, 29, 'anchor', {
    color: P.gold,
    a: intro * (0.3 + 0.7 * moe1TT),
    align: 'right',
    weight: 700,
  });

  // ---- UPPER TRACK: Open-Weight Scale (7B Dense -> 30B-A3B) ----
  const trackX = 220;
  const topW = 1020; // represents 30B total
  const topY = 222;
  const barH = 82;

  // Baseline ruler for Upper Track
  g.line([trackX, topY + barH + 14, trackX + topW, topY + barH + 14], P.axis, 1.6, intro * 0.75, false, true);
  for (let tick = 0; tick <= 6; tick++) {
    const tx = trackX + (topW * tick) / 6;
    g.line([tx, topY + barH + 9, tx, topY + barH + 20], P.axis, 1.5, intro * 0.7);
    g.text(`${tick * 5}B`, tx, topY + barH + 42, 20, 'number', {color: P.gloss, a: intro * 0.85});
  }

  // 7B Dense reference bar (fades gently as 30B-A3B takes center stage)
  const w7B = topW * (7 / 30);
  const dense7A = intro * dense7T * mix(1, 0.25, moe30T);
  if (dense7A > 0.01) {
    g.gradRect([trackX, topY - 46, w7B, 34], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1.2, a: dense7A});
    safeText(g, '7B Dense (100% Active)', trackX + w7B + 16, topY - 29, 22, 'anchor', {
      color: P.lightCyan,
      a: dense7A,
      align: 'left',
    });
  }

  // 30B-A3B wide translucent memory footprint + 10% glowing 3B active core
  const w30 = mix(w7B, topW, moe30T);
  g.gradRect([trackX, topY, w30, barH], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 2.2,
    a: intro * (0.35 + 0.65 * moe30T) * 0.36,
    main: true,
  });
  // Crisp vertical expert partition ticks across the 30B footprint (10 equal 3B expert slices)
  const sliceW = topW / 10;
  for (let s = 1; s < 10; s++) {
    const sx = trackX + s * sliceW;
    if (sx < trackX + w30 - 4) {
      g.line([sx, topY + 4, sx, topY + barH - 4], P.cyan, 1.1, intro * moe30T * 0.45);
    }
  }
  // Glowing 3B active core smoothly gliding across the 10 expert slices per token
  const glidePos = 0.5 + 0.5 * Math.sin(Math.min(b.frame, 2800) * 0.022);
  const coreX = trackX + glidePos * (w30 - sliceW);
  g.gradRect([coreX, topY + 4, sliceW, barH - 8], P.gold, P.orange, {
    dir: 'x',
    line: P.white,
    st: 2.0,
    a: intro * (0.35 + 0.65 * active3T),
    glow: 14 * active3T,
    main: true,
  });
  safeText(g, '3B', coreX + sliceW * 0.5, topY + barH * 0.5, 24, 'number', {
    color: P.bg,
    a: intro * (0.4 + 0.6 * active3T),
    weight: 700,
  });

  // Right-side clean readouts for Upper Track
  safeText(g, '30B Total Memory', trackX + topW + 34, topY + 22, 24, 'anchor', {
    color: P.cyan,
    a: intro * (0.4 + 0.6 * moe30T),
    align: 'left',
  });
  safeText(g, '3B Active (10%)', trackX + topW + 34, topY + 60, 25, 'number', {
    color: P.gold,
    a: intro * (0.35 + 0.65 * active3T),
    align: 'left',
    weight: 700,
  });

  // ---- LOWER TRACK: Frontier Economics — 1T Dense vs 1T Total / 30B Active ----
  const lowX = 220;
  const lowW = 1380; // represents 1T parameters
  const denseY = 505;
  const moeY = 665;
  const lowH = 74;
  const wallX = lowX + 780; // Practical real-time latency / cost ceiling

  // Subtle architectural divider & standby guide rail so stableFrame 1324 has balanced height
  g.line([lowX, 442, lowX + lowW, 442], P.axis, 1.2, intro * 0.45, false, true, true);
  g.rect([lowX, denseY, lowW, lowH], P.axis, 1.2, intro * 0.32, true);
  g.rect([lowX, moeY, lowW, lowH], P.axis, 1.2, intro * 0.32, true);

  // Latency / Cost Wall
  const wallA = intro * (0.28 + 0.72 * wallT);
  g.line([wallX, 468, wallX, 782], P.coral, 2.6, wallA, false, true, true, 8 * wallT);
  safeText(g, 'Latency / Cost Wall', wallX, 456, 21, 'gloss', {
    color: P.coral,
    a: wallA,
    weight: 700,
  });

  // Row A: 1T Dense (coral overflow past Latency Wall)
  if (dense1TT > 0.01) {
    const curDenseW = lowW * dense1TT;
    g.gradRect([lowX, denseY, curDenseW, lowH], P.orange, P.coral, {
      dir: 'x',
      line: P.coral,
      st: 2.0,
      a: intro * dense1TT * 0.88,
      glow: 12 * wallT,
      main: true,
    });
    safeText(g, '1T Dense', lowX + 24, denseY + lowH * 0.5, 25, 'anchor', {
      color: P.white,
      a: intro * dense1TT,
      align: 'left',
      weight: 700,
    });
    if (wallT > 0.01) {
      safeText(g, 'Latency & Cost Overflow', wallX + 26, denseY + lowH * 0.5, 24, 'anchor', {
        color: P.white,
        a: intro * wallT,
        align: 'left',
        weight: 700,
      });
    }
  }

  // Row B: 1T Total / 30B Active MoE (trillion capacity + 30B-class green latency!)
  if (moe1TT > 0.01) {
    const curMoeW = lowW * moe1TT;
    // Translucent 1T Total capacity envelope
    g.gradRect([lowX, moeY, curMoeW, lowH], P.purple, P.blue, {
      dir: 'x',
      line: P.lightCyan,
      st: 2.0,
      a: intro * moe1TT * 0.34,
      main: true,
    });
    // Exact 3% (30B / 1T) active core in brilliant cyan/gold
    const activeCoreW = Math.max(46, lowW * 0.036);
    g.gradRect([lowX + 4, moeY + 4, activeCoreW, lowH - 8], P.cyan, P.gold, {
      dir: 'x',
      line: P.white,
      st: 2.2,
      a: intro * moe1TT,
      glow: 16,
      main: true,
    });
    safeText(g, '30B Active', lowX + activeCoreW + 22, moeY + 23, 24, 'number', {
      color: P.gold,
      a: intro * moe1TT,
      align: 'left',
      weight: 700,
    });
    safeText(g, '30B-Class Latency', lowX + activeCoreW + 22, moeY + 54, 22, 'anchor', {
      color: P.green,
      a: intro * moe1TT,
      align: 'left',
      weight: 700,
    });

    safeText(g, '1T Total Capacity', lowX + lowW - 24, moeY + lowH * 0.5, 24, 'anchor', {
      color: P.lightCyan,
      a: intro * moe1TT,
      align: 'right',
      weight: 700,
    });

    // Clean ratio formula below Row B
    g.tex(`\\frac{30\\text{B Active}}{1\\text{T Total}} = \\textcolor{${P.green}}{3\\% \\text{ FLOPs}}`, 960, 814, 30, 'formula', {
      color: P.white,
      a: intro * onAt(b, 2425, 25),
      write: ratioTexT,
    });
  }
}

// ============================================================================
// Scene 34: s34_per_token_per_layer_routing (2522f, stableFrames=[1180, 2144])
// ============================================================================
function s34PerTokenPerLayerRouting(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const miscIn = onAt(b, 420, 44);
  const miscCross = onAt(b, 600, 44);
  const miscOut = offAt(b, 940, 48);
  const miscA = intro * miscIn * miscOut;

  const gridT = onAt(b, 140, 80);    // 3D Token x Layer grid present early
  const tok3T = onAt(b, 1596, 60);   // Token 3 -> E_4, E_{19}
  const tok4T = onAt(b, 1848, 60);   // Token 4 -> E_7, E_{42}
  const layer2T = onAt(b, 2158, 60); // Layer 2 brand-new routing (starts after stableFrame 2144!)

  // Sparse top anchors
  safeText(g, 'Per-Token Routing', 130, 72, 29, 'anchor', {color: P.cyan, a: intro, align: 'left', weight: 700});
  safeText(g, 'Per-Layer Decisions', 1790, 72, 29, 'anchor', {color: P.gold, a: intro, align: 'right', weight: 700});

  // ---- Phase 1 Corner Contrast: Misconception (NOT sequence-level) ----
  if (miscA > 0.01) {
    const mx = 160;
    const my = 150;
    g.rect([mx, my, 240, 56], P.axis, 1.8, miscA * 0.85);
    safeText(g, 'Whole Prompt', mx + 120, my + 28, 22, 'anchor', {color: P.gloss, a: miscA});
    g.line([mx + 245, my + 28, mx + 345, my + 28], P.axis, 2.6, miscA, true);
    g.rect([mx + 355, my, 185, 56], P.coral, 1.8, miscA * 0.85);
    safeText(g, '1 Math Expert', mx + 447, my + 28, 21, 'anchor', {color: P.coral, a: miscA});
    if (miscCross > 0.01) {
      drawCross(g, mx + 295, my + 28, 30, P.coral, {st: 4.2, a: miscA * miscCross, glow: 10});
      safeText(g, 'NOT Sequence-Level', mx + 270, my + 84, 21, 'gloss', {
        color: P.coral,
        a: miscA * miscCross,
        weight: 700,
      });
    }
  }

  // ---- Main cinema3d.ts 3D Stage: (Token Position 1..5) x (Layer 1..3) ----
  const cam = moeCam3D({
    yaw: -0.28,
    pitch: 0.34,
    dist: 8.6,
    cx: 965,
    cy: 452,
    scale: 1080,
  });

  const layerZs = [-1.06, 0.10, 1.26];
  const tokenXs = [-3.3, -1.65, 0.0, 1.65, 3.3]; // Token 1..5 spanning wide across stage
  const expertYs = [0.50, 1.15, 1.75];           // Expert bank rows behind token rail (y = -1.05)
  const tokenY = -1.05;

  // Draw 3 stacked translucent 3D layer decks
  for (let l = 0; l < 3; l++) {
    const z = layerZs[l];
    const isL2Active = l === 1 ? layer2T : l === 0 ? Math.max(tok3T, tok4T) : layer2T * 0.45;
    drawGrid3D(g, cam, {
      xRange: [-3.85, 3.85],
      yRange: [-1.25, 1.90],
      z,
      stepX: 1.54,
      stepY: 0.63,
      color: P.blue,
      borderColor: l === 1 ? P.gold : P.cyan,
      a: intro * gridT * (0.20 + 0.16 * isL2Active),
      borderAlpha: intro * gridT * (0.48 + 0.40 * isL2Active),
      main: true,
    });

    // Layer label on the left edge of each 3D deck
    const lp = cam.project([-4.25, -0.35, z]);
    if (lp.visible) {
      safeText(g, `Layer ${l + 1}`, lp.x - 16, lp.y, 23, 'anchor', {
        color: l === 1 ? P.gold : P.lightCyan,
        a: intro * gridT * (l === 1 ? mix(0.65, 1.0, layer2T) : 0.95),
        align: 'right',
        weight: 700,
      });
    }

    // Compact expert slots along the back half of each deck (5 x 2 = 10 representative slots per deck)
    for (let ex = 0; ex < 5; ex++) {
      for (let ey = 0; ey < 2; ey++) {
        const px = tokenXs[ex];
        const py = expertYs[ey];
        const pt = cam.project([px, py, z]);
        if (pt.visible) {
          g.dot(pt.x, pt.y, 5.2, P.blue, intro * gridT * 0.52, false);
        }
      }
    }
  }

  // Vertical 3D token streams ascending from Layer 1 -> Layer 2 -> Layer 3
  for (let t = 0; t < 5; t++) {
    const tx = tokenXs[t];
    const isTok3 = t === 2;
    const isTok4 = t === 3;
    const streamColor = isTok3 ? P.gold : isTok4 ? P.cyan : P.axis;
    const streamA = intro * gridT * (isTok3 ? mix(0.45, 0.95, tok3T) : isTok4 ? mix(0.45, 0.95, tok4T) : 0.38);
    drawCurve3D(
      g,
      cam,
      [
        [tx, tokenY, layerZs[0] - 0.3],
        [tx, tokenY, layerZs[0]],
        [tx, tokenY, layerZs[1]],
        [tx, tokenY, layerZs[2] + 0.25],
      ],
      streamColor,
      {st: isTok3 || isTok4 ? 2.6 : 1.5, a: streamA, glow: isTok3 || isTok4 ? 8 : 0},
    );

    // Token index label under Layer 1
    const tp = cam.project([tx, tokenY - 0.22, layerZs[0] - 0.34]);
    if (tp.visible) {
      g.tex(`t_${t + 1}`, tp.x, tp.y + 18, 25, 'formula', {
        color: isTok3 ? P.gold : isTok4 ? P.cyan : P.gloss,
        a: intro * gridT,
      });
    }

    // Token nodes on each layer deck
    for (let l = 0; l < 3; l++) {
      const np = cam.project([tx, tokenY, layerZs[l]]);
      if (np.visible) {
        drawGlowDot(g, np.x, np.y, isTok3 || isTok4 ? 7.5 : 5, streamColor, {
          a: streamA,
          glow: isTok3 || isTok4 ? 10 : 0,
        });
      }
    }
  }

  // Helper to draw a curved 3D routing arc from (tx, tokenY, z) to an expert slot (ex, ey, z)
  const routeArc3D = (
    tx: number,
    ex: number,
    ey: number,
    z: number,
    color: string,
    prog: number,
    pulseOffset: number,
  ): Point | null => {
    if (prog <= 0.01) return null;
    const pts: Vec3[] = [];
    const steps = 22;
    for (let s = 0; s <= steps; s++) {
      const u = (s / steps) * prog;
      const x = mix(tx, ex, u);
      const y = mix(tokenY, ey, u);
      const lift = Math.sin(u * Math.PI) * 0.42;
      pts.push([x, y, z + lift]);
    }
    drawCurve3D(g, cam, pts, color, {st: 3.4, a: intro * prog, glow: 12, main: true});
    const endPr = cam.project([ex, ey, z]);
    if (endPr.visible && prog > 0.7) {
      const endA = intro * ease((prog - 0.7) / 0.3);
      drawGlowDot(g, endPr.x, endPr.y, 9.5, color, {a: endA, glow: 14});
      // Animated pulse bead
      const pu = smoothCycle(b, 72, pulseOffset, 2480) * prog;
      const bp = cam.project([mix(tx, ex, pu), mix(tokenY, ey, pu), z + Math.sin(pu * Math.PI) * 0.42]);
      if (bp.visible) g.dot(bp.x, bp.y, 4.5, P.white, endA, false, 10);
      return [endPr.x, endPr.y];
    }
    return null;
  };

  // Ambient soft background routing on Layer 1 for Token 1 & 2 (so 3D stage feels alive by stableFrame 1180)
  const ambientRouteT = onAt(b, 980, 70);
  routeArc3D(tokenXs[0], tokenXs[1], expertYs[0], layerZs[0], P.lightCyan, ambientRouteT * 0.72, 0.1);
  routeArc3D(tokenXs[4], tokenXs[3], expertYs[1], layerZs[0], P.purple, ambientRouteT * 0.72, 0.4);

  // Beat: Token 3 @ Layer 1 -> Experts E_4, E_{19} (Gold)
  routeArc3D(tokenXs[2], tokenXs[0], expertYs[1], layerZs[0], P.gold, tok3T, 0.0);
  const t3End = routeArc3D(tokenXs[2], tokenXs[2], expertYs[1], layerZs[0], P.gold, tok3T, 0.5);
  if (t3End && tok3T > 0.5) {
    g.tex(`\\textcolor{${P.gold}}{E_4,\\; E_{19}}`, t3End[0] - 96, t3End[1] - 40, 26, 'formula', {
      color: P.gold,
      a: intro * ease((tok3T - 0.5) / 0.5),
    });
  }

  // Beat: Token 4 @ Layer 1 -> Experts E_7, E_{42} (Cyan)
  routeArc3D(tokenXs[3], tokenXs[1], expertYs[0], layerZs[0], P.cyan, tok4T, 0.25);
  const t4End = routeArc3D(tokenXs[3], tokenXs[4], expertYs[1], layerZs[0], P.cyan, tok4T, 0.75);
  if (t4End && tok4T > 0.5) {
    g.tex(`\\textcolor{${P.cyan}}{E_7,\\; E_{42}}`, t4End[0] + 84, t4End[1] + 6, 26, 'formula', {
      color: P.cyan,
      a: intro * ease((tok4T - 0.5) / 0.5),
      align: 'left',
    });
  }

  // Beat: Layer 2 Brand-New Routing for BOTH Token 3 & Token 4 (completely different expert slots!)
  routeArc3D(tokenXs[2], tokenXs[1], expertYs[1], layerZs[1], P.gold, layer2T, 0.15);
  const t3L2End = routeArc3D(tokenXs[2], tokenXs[4], expertYs[0], layerZs[1], P.gold, layer2T, 0.65);
  routeArc3D(tokenXs[3], tokenXs[0], expertYs[0], layerZs[1], P.cyan, layer2T, 0.35);
  const t4L2End = routeArc3D(tokenXs[3], tokenXs[2], expertYs[1], layerZs[1], P.cyan, layer2T, 0.85);
  if (t3L2End && layer2T > 0.5) {
    g.tex(`\\textcolor{${P.gold}}{E_{11},\\; E_{53}}`, t3L2End[0] + 34, t3L2End[1] - 24, 25, 'formula', {
      color: P.gold,
      a: intro * ease((layer2T - 0.5) / 0.5),
      align: 'left',
    });
  }
  if (t4L2End && layer2T > 0.5) {
    g.tex(`\\textcolor{${P.cyan}}{E_2,\\; E_{28}}`, t4L2End[0] - 88, t4L2End[1] - 32, 25, 'formula', {
      color: P.cyan,
      a: intro * ease((layer2T - 0.5) / 0.5),
    });
  }

  // Subtle captionless footer indicator on right side
  safeText(g, 'Independent at Every Token & Layer', 960, 834, 23, 'gloss', {
    color: P.gloss,
    a: intro * onAt(b, 1100, 48),
  });
}

// ============================================================================
// Scene 35: s35_router_equations_and_topk (2741f, stableFrames=[1258, 2330])
// ============================================================================
function s35RouterEquationsAndTopk(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const matT = onAt(b, 920, 72);      // lightweight W^R matrix
  const scoreT = onAt(b, 1140, 84);   // m expert scores appear
  const sigmaT = onAt(b, 1340, 84);   // nonlinearity sigma (softmax / sigmoid)
  const eqWriteT = onAt(b, 1660, 56); // finishes 1716, clear of stableFrames [1258, 2330]
  const topkSweep = onAt(b, 2120, 120); // gold threshold sweeps down to select top-k
  const topkLock = onAt(b, 2240, 56);

  // Top Hero Equation (single-call color-matched g.tex, literal on same line as g.tex)
  g.tex(`\\textcolor{${P.green}}{r_t} = \\sigma\\!\\left(\\textcolor{${P.cyan}}{h_t}\\,\\textcolor{${P.gold}}{W^R}\\right) \\in \\mathbb{R}^m, \\quad \\textcolor{${P.gold}}{S_t} = \\mathrm{TopK}\\!\\left(\\textcolor{${P.green}}{r_t},\\, \\textcolor{${P.gold}}{k}\\right)`, 960, 92, 38, 'formula', {
    color: P.white,
    a: intro * onAt(b, 1650, 20),
    write: eqWriteT,
  });

  // Subtle left/right English anchors when equation hasn't filled top yet or tucked cleanly above apparatus
  safeText(g, 'Router Matrix', 435, 220, 23, 'anchor', {color: P.gold, a: intro * (0.4 + 0.6 * matT), weight: 700});
  safeText(g, 'Top-k Selection', 1370, 220, 24, 'anchor', {
    color: P.gold,
    a: intro * (0.35 + 0.65 * topkLock),
    weight: 700,
  });

  // ---- Stage 1 (Left): Hidden Vector h_t ----
  const hx = 148;
  const hy = 300;
  const hw = 48;
  const hh = 390;
  drawBracket(g, hx - 10, hy - 6, hy + hh + 6, 'left', {color: P.cyan, a: intro, hook: 10, main: true});
  drawBracket(g, hx + hw + 10, hy - 6, hy + hh + 6, 'right', {color: P.cyan, a: intro, hook: 10, main: true});
  for (let i = 0; i < 8; i++) {
    const cy = hy + i * (hh / 8);
    const v = 0.45 + 0.45 * hash01(i, 3);
    g.gradRect([hx + 4, cy + 3, hw - 8, hh / 8 - 6], P.blue, P.cyan, {dir: 'x', line: P.lightCyan, st: 1, a: intro * v});
  }
  g.tex(`h_t \\in \\mathbb{R}^d`, hx + hw * 0.5, hy + hh + 44, 26, 'formula', {color: P.cyan, a: intro});

  // Arrow h_t -> W^R
  g.line([hx + hw + 26, 495, 326, 495], P.cyan, 3.0, intro * (0.4 + 0.6 * matT), true, true, false, 8);

  // ---- Stage 2: Lightweight Routing Matrix W^R ----
  const wx = 342;
  const wy = 320;
  const ww = 186;
  const wh = 350;
  const wrA = intro * (0.35 + 0.65 * matT);
  const wCols = 6;
  const wRows = 10;
  const cw = ww / wCols;
  const ch = wh / wRows;
  for (let r = 0; r < wRows; r++) {
    for (let c = 0; c < wCols; c++) {
      const shade = 0.16 + 0.52 * hash01(r * 13 + c, 7);
      g.data([wx + c * cw + 1.5, wy + r * ch + 1.5, cw - 3, ch - 3], P.gold, wrA * shade);
    }
  }
  g.rect([wx, wy, ww, wh], P.gold, 2.4, wrA, true, false, 8 * matT);
  g.tex(`W^R \\in \\mathbb{R}^{d \\times m}`, wx + ww * 0.5, wy + wh + 44, 26, 'formula', {color: P.gold, a: wrA});

  // Arrow W^R -> sigma
  g.line([wx + ww + 18, 495, 624, 495], P.gold, 3.0, intro * (0.35 + 0.65 * sigmaT), true, true, false, 8);

  // ---- Stage 3: Nonlinearity Gate sigma (smooth sigmoid curve icon) ----
  const sx = 640;
  const sy = 415;
  const sw = 156;
  const sh = 160;
  const sigA = intro * (0.35 + 0.65 * sigmaT);
  g.rect([sx, sy, sw, sh], P.green, 2.4, sigA, true, false, 10 * sigmaT);
  g.line([sx + 16, sy + sh * 0.5, sx + sw - 16, sy + sh * 0.5], P.axis, 1.1, sigA * 0.6);
  g.line([sx + sw * 0.5, sy + 16, sx + sw * 0.5, sy + sh - 16], P.axis, 1.1, sigA * 0.6);
  const sigPts: Point[] = [];
  for (let i = 0; i <= 36; i++) {
    const u = i / 36;
    const xv = mix(-4.5, 4.5, u);
    const yv = 1 / (1 + Math.exp(-xv));
    sigPts.push([mix(sx + 18, sx + sw - 18, u), mix(sy + sh - 22, sy + 22, yv)]);
  }
  g.path(sigPts, P.green, 3.6, sigA, true, false, 10);
  g.tex(`\\sigma`, sx + sw * 0.5, sy - 26, 30, 'formula', {color: P.green, a: sigA});
  safeText(g, 'softmax / sigmoid', sx + sw * 0.5, sy + sh + 34, 20, 'gloss', {color: P.gloss, a: sigA * 0.9});

  // Arrow sigma -> r_t histogram (clean clearance before 0.5 Y-axis tick label)
  g.line([sx + sw + 18, 495, 874, 495], P.green, 3.0, intro * (0.35 + 0.65 * scoreT), true, true, false, 8);

  // ---- Stage 4 (Right): m-Bar Score Histogram r_t + Gold Top-k Sweep ----
  const ax = createAxes2D({
    x0: 956,
    y0: 710,
    x1: 1800,
    y1: 270,
    xRange: [0, 24],
    yRange: [0, 1.0],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [],
    yTicks: [0, 0.5, 1.0],
    yFmt: v => v.toFixed(1),
    gridAlpha: 0.14,
  });

  // 24 representative expert bars with 4 distinct tallest spikes (standing for top k = 8 / 128)
  const rawHeights = [
    0.26, 0.42, 0.86, 0.31, 0.19, 0.50,
    0.92, 0.28, 0.36, 0.22, 0.47, 0.79,
    0.34, 0.25, 0.41, 0.18, 0.89, 0.30,
    0.45, 0.24, 0.38, 0.27, 0.44, 0.21,
  ];
  const topSet = new Set([2, 6, 11, 16]);
  const thresholdYVal = mix(1.04, 0.64, topkSweep);

  const barStep = (ax.x1 - ax.x0) / rawHeights.length;
  const barW = barStep * 0.68;

  for (let i = 0; i < rawHeights.length; i++) {
    const hVal = rawHeights[i] * mix(0.65, 1.0, sigmaT) * scoreT;
    const isTop = topSet.has(i);
    const bx = ax.x0 + i * barStep + barStep * 0.16;
    const byTop = ax.py(hVal);
    const bh = Math.max(2, ax.y0 - byTop);

    const [greenA, goldA] = crossfade(isTop ? topkLock : 0);
    const nonTopDim = isTop ? 1 : mix(0.82, 0.22, topkLock);

    if (greenA > 0.01) {
      g.gradRect([bx, byTop, barW, bh], P.blue, P.green, {
        dir: 'y',
        line: P.green,
        st: 1.0,
        a: intro * greenA * nonTopDim,
        main: true,
      });
    }
    if (isTop && goldA > 0.01) {
      g.gradRect([bx, byTop, barW, bh], P.orange, P.gold, {
        dir: 'y',
        line: P.white,
        st: 1.6,
        a: intro * goldA,
        glow: 14,
        main: true,
      });
      drawGlowDot(g, bx + barW * 0.5, byTop - 10, 5.5, P.gold, {a: intro * goldA, glow: 12});
    }
  }

  // Sweeping gold Top-k threshold line
  if (topkSweep > 0.01) {
    const ty = ax.py(thresholdYVal);
    g.line([ax.x0 - 8, ty, ax.x1 + 12, ty], P.gold, 2.8, intro * topkSweep, false, true, true, 12);
    safeText(g, 'Top-k Threshold', ax.x1 - 4, ty - 22, 21, 'gloss', {
      color: P.gold,
      a: intro * topkSweep,
      align: 'right',
      weight: 700,
    });
  }

  // Bottom readout under histogram
  g.tex(`\\textcolor{${P.green}}{r_t \\in \\mathbb{R}^m}`, 1140, 774, 27, 'formula', {
    color: P.green,
    a: intro * (0.4 + 0.6 * scoreT),
  });
  g.tex(`\\textcolor{${P.gold}}{|S_t| = k} \\; (8 / 128)`, 1580, 774, 27, 'formula', {
    color: P.gold,
    a: intro * (0.3 + 0.7 * topkLock),
  });
}

// ============================================================================
// Scene 36: s36_renormalized_convex_aggregation (2739f, stableFrames=[1270, 2328])
// ============================================================================
function s36RenormalizedConvexAggregation(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const skipT = onAt(b, 520, 80);    // unselected m - k experts go dark
  const eqWriteT = onAt(b, 938, 54); // finishes 992, clear of stableFrames [1270, 2328]
  const sumFlowT = onAt(b, 1080, 84);
  const renormT = onAt(b, 1760, 140); // raw scores r_{t,s} rescale into convex alpha_{t,s} summing to 1.00
  const convexT = onAt(b, 2360, 64);

  // Top Hero Equation (single-call color-matched g.tex, literal on same line as g.tex)
  g.tex(`\\mathrm{MoE}(h_t) = \\sum_{s \\in S_t} \\textcolor{${P.gold}}{\\alpha_{t,s}}\\, \\textcolor{${P.cyan}}{E_s(h_t)}, \\quad \\textcolor{${P.gold}}{\\alpha_{t,s}} = \\frac{\\textcolor{${P.green}}{r_{t,s}}}{\\sum_{j \\in S_t} \\textcolor{${P.green}}{r_{t,j}}}`, 960, 92, 36, 'formula', {
    color: P.white,
    a: intro * onAt(b, 928, 22),
    write: eqWriteT,
  });

  // ---- Left Column: Active Experts (k = 4 shown) vs Skipped (m - k dark) ----
  const colX = 195;
  const colW = 245;
  const rowH = 54;
  const rowGap = 14;
  const startY = 232;

  const activeRows = [0, 2, 5, 7];
  const rawR = [0.22, 0.16, 0.12, 0.10]; // sums to 0.60
  const normA = [0.37, 0.27, 0.20, 0.16]; // sums to 1.00
  const segColors = [P.gold, P.cyan, P.green, P.purple];

  // Input h_t node at far left
  drawGlowDot(g, 110, 498, 12, P.cyan, {a: intro, glow: 12});
  g.tex(`h_t`, 110, 534, 26, 'formula', {color: P.cyan, a: intro});

  const activeCenters: Point[] = [];
  const pulse = smoothCycle(b, 92, 0, 2690);

  for (let i = 0; i < 8; i++) {
    const ry = startY + i * (rowH + rowGap);
    const cy = ry + rowH * 0.5;
    const actIdx = activeRows.indexOf(i);
    const isAct = actIdx >= 0;

    if (isAct) {
      activeCenters.push([colX + colW, cy]);
      // Input beam from h_t to active expert
      g.bezier([124, 498], [156, 498], [164, cy], [colX - 6, cy], P.cyan, {
        st: 2.4,
        a: intro * 0.85,
        glow: 8,
        main: true,
      });
      g.gradRect([colX, ry, colW, rowH], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 2.0,
        a: intro * 0.92,
        glow: 10,
        main: true,
      });
      g.tex(`E_{s_${actIdx + 1}}(h_t)`, colX + colW * 0.5, cy, 24, 'formula', {color: P.white, a: intro});
    } else {
      // Unselected (m - k) expert dimmed to dark skeleton
      const dimA = intro * mix(0.45, 0.14, skipT);
      g.rect([colX, ry, colW, rowH], P.axis, 1.3, dimA, true, true);
      safeText(g, 'Skipped', colX + colW * 0.5, cy, 20, 'gloss', {color: P.axis, a: intro * skipT * 0.72});
    }
  }
  safeText(g, 'Active Set', colX + colW * 0.5, startY - 28, 22, 'anchor', {color: P.cyan, a: intro, weight: 700});

  // ---- Center Zone: Raw r_{t,s} -> Optical Renormalization Prism -> Convex Unit Tower ----
  const rawX = 560;
  const rawBaseY = 670;
  const towerH = 380; // full height = 1.00
  const barW = 46;

  // Raw scores r_{t,s} (sum = 0.60)
  safeText(g, 'Raw Scores', rawX + 100, 212, 22, 'anchor', {color: P.green, a: intro, weight: 700});
  g.line([rawX - 10, rawBaseY, rawX + 225, rawBaseY], P.axis, 1.8, intro * 0.8, false, true);
  // Dashed 1.00 reference line spanning across both raw bars and unit tower
  const yUnit = rawBaseY - towerH;
  g.line([rawX - 10, yUnit, 1235, yUnit], P.gold, 1.8, intro * (0.4 + 0.6 * renormT), false, true, true);
  g.text('1.00', rawX - 20, yUnit, 21, 'number', {color: P.gold, a: intro * (0.45 + 0.55 * renormT), align: 'right'});

  for (let k = 0; k < 4; k++) {
    const bx = rawX + k * 56;
    const bh = rawR[k] * towerH;
    g.gradRect([bx, rawBaseY - bh, barW, bh], P.blue, P.green, {
      dir: 'y',
      line: P.green,
      st: 1.4,
      a: intro * 0.9,
      main: true,
    });
    g.text(rawR[k].toFixed(2), bx + barW * 0.5, rawBaseY - bh - 18, 20, 'number', {color: P.green, a: intro});
  }
  g.tex(`\\sum r_{t,j} = 0.60`, rawX + 106, rawBaseY + 42, 25, 'formula', {color: P.green, a: intro});

  // Optical Renormalization Prism
  const px = 895;
  const py = 485;
  const prismPts: Point[] = [
    [px - 44, py - 92],
    [px + 48, py - 58],
    [px + 48, py + 58],
    [px - 44, py + 92],
  ];
  g.poly(prismPts, {
    fill: P.gold,
    fill2: P.cyan,
    line: P.gold,
    st: 2.6,
    a: intro * (0.4 + 0.6 * renormT),
    fillAlpha: 0.16 + 0.14 * renormT,
    glow: 12 * renormT,
    main: true,
  });
  g.tex(`\\div \\sum r`, px + 2, py, 24, 'formula', {color: P.gold, a: intro * (0.45 + 0.55 * renormT)});

  // Flow ribbon from raw bars -> prism -> convex tower
  g.bezier([rawX + 220, 560], [820, 560], [825, py], [px - 48, py], P.green, {
    st: 2.6,
    a: intro * (0.35 + 0.65 * renormT),
    arrow: true,
  });
  g.bezier([px + 52, py], [995, py], [1005, py], [1055, py], P.gold, {
    st: 3.0,
    a: intro * (0.35 + 0.65 * renormT),
    arrow: true,
    glow: 10 * renormT,
  });

  // Stacked Convex Weight Tower (smoothly stretches from 0.60 -> exact 1.00!)
  const twX = 1075;
  const twW = 122;
  let curY = rawBaseY;
  const curSum = mix(0.60, 1.00, renormT);
  for (let k = 0; k < 4; k++) {
    const curVal = mix(rawR[k], normA[k], renormT);
    const sh = curVal * towerH;
    const segTop = curY - sh;
    g.gradRect([twX, segTop + 1, twW, sh - 2], segColors[k], P.gold, {
      dir: 'x',
      line: P.white,
      st: 1.4,
      a: intro * (0.4 + 0.6 * renormT),
      glow: 8 * convexT,
      main: true,
    });
    g.text(curVal.toFixed(2), twX + twW * 0.5, segTop + sh * 0.5, 21, 'number', {
      color: P.white,
      a: intro * (0.5 + 0.5 * renormT),
      weight: 700,
    });
    curY = segTop;
  }
  safeText(g, 'Convex Weights', twX + twW * 0.5, 212, 22, 'anchor', {
    color: P.gold,
    a: intro * (0.4 + 0.6 * renormT),
    weight: 700,
  });
  g.tex(`\\sum \\alpha_{t,s} = ${curSum.toFixed(2)}`, twX + twW * 0.5, rawBaseY + 42, 26, 'formula', {
    color: P.gold,
    a: intro * (0.45 + 0.55 * renormT),
  });

  // ---- Right Output Aggregator: Weighted Streams -> Sum Node -> MoE(h_t) ----
  const sumX = 1480;
  const sumY = 485;
  drawRing(g, sumX, sumY, 46, P.gold, {st: 3.4, a: intro * (0.45 + 0.55 * sumFlowT), glow: 14 * sumFlowT, main: true});
  g.tex(`\\sum`, sumX, sumY, 34, 'formula', {color: P.gold, a: intro * (0.45 + 0.55 * sumFlowT)});

  // 4 weighted streams from convex tower into Summation Node (stroke width scaled by alpha_{t,s})
  for (let k = 0; k < 4; k++) {
    const sy0 = mix(340, 620, k / 3);
    const p0: Point = [twX + twW + 10, sy0];
    const p1: Point = [sumX - 50, sumY + (k - 1.5) * 14];
    const c1: Point = [mix(p0[0], p1[0], 0.45), sy0];
    const c2: Point = [mix(p0[0], p1[0], 0.65), p1[1]];
    const strokeW = 1.8 + normA[k] * 10;
    g.bezier(p0, c1, c2, p1, segColors[k], {
      st: strokeW,
      a: intro * sumFlowT * 0.88,
      t: sumFlowT,
      glow: 8,
      main: true,
    });
    drawBezierPulse(g, p0, c1, c2, p1, pulse + k * 0.24, P.gold, {a: intro * sumFlowT, r: 4.5, glow: 12});
  }

  // Final output vector MoE(h_t)
  g.line([sumX + 52, sumY, 1628, sumY], P.cyan, 3.6, intro * sumFlowT, true, true, false, 10);
  const outX = 1650;
  const outY = 365;
  const outW = 54;
  const outH = 240;
  drawBracket(g, outX - 10, outY - 6, outY + outH + 6, 'left', {color: P.gold, a: intro * sumFlowT, hook: 10, main: true});
  drawBracket(g, outX + outW + 10, outY - 6, outY + outH + 6, 'right', {color: P.gold, a: intro * sumFlowT, hook: 10, main: true});
  for (let i = 0; i < 6; i++) {
    const cy = outY + i * (outH / 6);
    g.gradRect([outX + 4, cy + 3, outW - 8, outH / 6 - 6], P.cyan, P.gold, {
      dir: 'x',
      line: P.white,
      st: 1,
      a: intro * sumFlowT * (0.6 + 0.35 * convexT),
    });
  }
  g.tex(`\\mathrm{MoE}(h_t)`, outX + outW * 0.5, outY + outH + 44, 28, 'formula', {
    color: P.white,
    a: intro * sumFlowT,
  });
  safeText(g, 'Scale-Preserving Sum', 1560, 774, 24, 'anchor', {
    color: P.cyan,
    a: intro * (0.3 + 0.7 * convexT),
    weight: 700,
  });
}

// ============================================================================
// Scene 37: s37_shared_experts_and_specialization (3072f, stableFrames=[1420, 2611])
// ============================================================================
function s37SharedExpertsAndSpecialization(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const dsT = onAt(b, 420, 60);        // DeepSeek-V3: 256 routed + 1 shared
  const sharedT = onAt(b, 930, 84);    // 1 dedicated shared expert always on
  const siloIn = onAt(b, 1890, 48);    // "nobody manually trains expert 1 strictly on math..."
  const siloCross = onAt(b, 2130, 44);
  const siloOut = offAt(b, 2410, 48);
  const siloA = intro * siloIn * siloOut;
  const specT = onAt(b, 2480, 110);    // soft organic emergent specialization blooms (finishes 2590, before 2611!)

  // Sparse top anchors
  safeText(g, 'DeepSeek-V3: 256 + 1 Shared', 120, 72, 29, 'anchor', {
    color: P.white,
    a: intro * (0.45 + 0.55 * dsT),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Emergent Specialization', 1800, 72, 28, 'anchor', {
    color: P.green,
    a: intro * (0.25 + 0.75 * specT),
    align: 'right',
    weight: 700,
  });

  // ---- Input Token Stream on Left ----
  const inX = 165;
  const splitY = 485;
  drawGlowDot(g, inX, splitY, 13, P.cyan, {a: intro, glow: 14, main: true});
  g.tex(`h_t`, inX, splitY + 38, 28, 'formula', {color: P.cyan, a: intro});

  // ---- UPPER RAIL: Router -> 16 x 16 = 256 Routed Experts Lattice (Top 8 Active) ----
  const routerX = 355;
  const routerY = 335;
  g.bezier([inX + 16, splitY], [240, splitY], [245, routerY], [routerX - 54, routerY], P.cyan, {
    st: 2.8,
    a: intro * 0.88,
    arrow: true,
    main: true,
  });
  drawRouterDiamond(g, routerX, routerY, 52, 52, {a: intro, glow: 10, main: true});
  safeText(g, 'Router', routerX, routerY, 21, 'anchor', {color: P.white, a: intro, weight: 700});

  // 16 x 16 = 256 Routed Experts Lattice
  const latX = 560;
  const latY = 152;
  const cols = 16;
  const rows = 16;
  const cw = 46;
  const ch = 19;
  const gx = 5;
  const gy = 4;
  const latW = cols * (cw + gx) - gx;
  const latH = rows * (ch + gy) - gy;

  // Cycle smoothly between two sets of 8 active experts using smooth crossfade (ZERO 1-frame snap!)
  const cycleWave = onAt(b, 1480, 90);
  const setA = new Set([18, 43, 67, 94, 121, 154, 189, 231]);
  const setB = new Set([25, 58, 82, 110, 140, 173, 205, 242]);
  const [setAA, setBA] = crossfade(cycleWave);

  // Soft emergent specialization cluster centers in (col, row) space
  const clusters: {cx: number; cy: number; color: string}[] = [
    {cx: 3.5, cy: 3.5, color: P.cyan},
    {cx: 12.2, cy: 4.0, color: P.green},
    {cx: 4.2, cy: 12.0, color: P.purple},
    {cx: 11.8, cy: 11.8, color: P.gold},
  ];

  const activeTargetsA: Point[] = [];
  const activeTargetsB: Point[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const x = latX + c * (cw + gx);
      const y = latY + r * (ch + gy);
      const isA = setA.has(idx);
      const isB = setB.has(idx);

      // Compute soft overlapping cluster influence for emergent specialization
      let bestColor: string = P.blue;
      let bestW = 0;
      for (const cl of clusters) {
        const d2 = (c - cl.cx) * (c - cl.cx) + (r - cl.cy) * (r - cl.cy);
        const w = Math.exp(-d2 / 26);
        if (w > bestW) {
          bestW = w;
          bestColor = cl.color;
        }
      }

      // Base slate-blue cell
      g.data([x, y, cw, ch], P.blue, intro * 0.22);

      // Soft organic specialization bloom (no rigid walls!)
      if (specT > 0.01 && bestW > 0.14) {
        g.data([x, y, cw, ch], bestColor, intro * specT * bestW * 0.58);
      }

      // Active 8 routed highlights
      if (isA && setAA > 0.01) {
        g.data([x, y, cw, ch], P.cyan, intro * setAA * 0.96, 10);
        activeTargetsA.push([x + cw * 0.5, y + ch * 0.5]);
      }
      if (isB && setBA > 0.01) {
        g.data([x, y, cw, ch], P.cyan, intro * setBA * 0.96, 10);
        activeTargetsB.push([x + cw * 0.5, y + ch * 0.5]);
      }
    }
  }
  g.rect([latX - 8, latY - 8, latW + 16, latH + 16], P.cyan, 1.8, intro * 0.65, true);
  safeText(g, '256 Routed Experts (Top 8 Active)', latX + latW * 0.5, latY - 26, 22, 'anchor', {
    color: P.lightCyan,
    a: intro,
    weight: 700,
  });

  // Beams from Router to Active 8 experts
  const pulse = smoothCycle(b, 86, 0, 3020);
  const paintBeams = (targets: Point[], alpha: number) => {
    if (alpha <= 0.02) return;
    targets.forEach((pt, idx) => {
      const p0: Point = [routerX + 52, routerY];
      const c1: Point = [mix(p0[0], pt[0], 0.35), routerY];
      const c2: Point = [mix(p0[0], pt[0], 0.65), pt[1]];
      g.bezier(p0, c1, c2, pt, P.cyan, {st: 2.0, a: intro * alpha * 0.68, glow: 6});
      if (idx % 2 === 0) {
        drawBezierPulse(g, p0, c1, c2, pt, pulse + idx * 0.17, P.cyan, {a: intro * alpha * 0.9, r: 3.8, glow: 8});
      }
    });
  };
  paintBeams(activeTargetsA, setAA);
  paintBeams(activeTargetsB, setBA);

  // Brief rigid-silo misconception overlay (crossed out during Q&A segment)
  if (siloA > 0.01) {
    const midX = latX + latW * 0.5;
    g.line([midX, latY - 4, midX, latY + latH + 4], P.coral, 3.2, siloA, false, false, true);
    safeText(g, 'Math Only?', latX + latW * 0.25, latY + latH * 0.5, 28, 'anchor', {
      color: P.coral,
      a: siloA,
      weight: 700,
    });
    safeText(g, 'Physics Only?', latX + latW * 0.75, latY + latH * 0.5, 28, 'anchor', {
      color: P.coral,
      a: siloA,
      weight: 700,
    });
    if (siloCross > 0.01) {
      drawCross(g, latX + latW * 0.5, latY + latH * 0.5, 68, P.coral, {st: 5.5, a: siloA * siloCross, glow: 14});
      safeText(g, 'Not Hand-Partitioned', latX + latW * 0.5, latY + latH * 0.5 + 96, 24, 'gloss', {
        color: P.coral,
        a: siloA * siloCross,
        weight: 700,
      });
    }
  }

  // ---- LOWER PERPETUAL RAIL: 1 Dedicated Shared Expert (Always-On Gold Backbone) ----
  const shY = 678;
  const shX = 760;
  const shW = 420;
  const shH = 84;
  const shA = intro * (0.35 + 0.65 * sharedT);

  // Thick unconditional golden highway from input token -> Shared Expert -> output sum
  const shInP0: Point = [inX + 16, splitY];
  const shInP1: Point = [shX - 8, shY + shH * 0.5];
  g.bezier(shInP0, [260, shY + shH * 0.5], [520, shY + shH * 0.5], shInP1, P.gold, {
    st: 4.5,
    a: shA * 0.92,
    arrow: true,
    glow: 12 * sharedT,
    main: true,
  });
  drawBezierPulse(g, shInP0, [260, shY + shH * 0.5], [520, shY + shH * 0.5], shInP1, pulse, P.gold, {
    a: shA,
    r: 5.5,
    glow: 14,
  });
  drawBezierPulse(g, shInP0, [260, shY + shH * 0.5], [520, shY + shH * 0.5], shInP1, pulse + 0.5, P.gold, {
    a: shA,
    r: 5.5,
    glow: 14,
  });

  g.gradRect([shX, shY, shW, shH], P.gold, P.orange, {
    dir: 'x',
    line: P.white,
    st: 2.4,
    a: shA * 0.94,
    glow: 16 * sharedT,
    main: true,
  });
  safeText(g, '1 Shared Expert', shX + shW * 0.5, shY + 29, 26, 'anchor', {
    color: P.bg,
    a: shA,
    weight: 700,
  });
  safeText(g, 'Always Active · Common Backbone', shX + shW * 0.5, shY + 60, 20, 'gloss', {
    color: P.bg,
    a: shA * 0.9,
    weight: 700,
  });

  // ---- Right Output Recombination Node (+) ----
  const sumX = 1620;
  const sumY = 485;
  drawRing(g, sumX, sumY, 42, P.white, {st: 3.2, a: intro, glow: 10, main: true});
  g.tex(`+`, sumX, sumY, 36, 'formula', {color: P.white, a: intro});

  // Routed bank -> + node
  g.bezier([latX + latW + 12, 335], [1510, 335], [1535, sumY - 12], [sumX - 46, sumY - 10], P.cyan, {
    st: 3.4,
    a: intro * 0.9,
    arrow: true,
    glow: 8,
    main: true,
  });
  // Shared expert -> + node
  const shOutP0: Point = [shX + shW + 8, shY + shH * 0.5];
  const shOutP1: Point = [sumX - 46, sumY + 12];
  g.bezier(shOutP0, [1450, shY + shH * 0.5], [1510, sumY + 18], shOutP1, P.gold, {
    st: 4.5,
    a: shA * 0.95,
    arrow: true,
    glow: 12 * sharedT,
    main: true,
  });
  drawBezierPulse(g, shOutP0, [1450, shY + shH * 0.5], [1510, sumY + 18], shOutP1, pulse + 0.25, P.gold, {
    a: shA,
    r: 5.5,
    glow: 14,
  });

  // Output arrow
  g.line([sumX + 46, sumY, 1756, sumY], P.white, 3.2, intro, true, true, false, 8);
  g.tex(`y_t`, 1786, sumY, 30, 'formula', {color: P.white, a: intro});
}

// ============================================================================
// Scene 38: s38_routing_collapse_question (QUESTION #3 · 2386f + 180f hold!)
// CRITICAL: Keep (860..1060, 765..885) 100% spotless black for #FFD43B arc!
// ============================================================================
function s38RoutingCollapseQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const collapseT = onAt(b, 800, 960); // smooth continuous rich-get-richer collapse
  const badgeT = onAt(b, 1860, 60);    // "2 Hot / 126 Idle"
  const qModelT = onAt(b, 2070, 54);   // "Modeling Capacity?"
  const qSysT = onAt(b, 2160, 54);     // "GPU Cluster Throughput?"

  // Freeze pulses smoothly before speechEnd (2386f) so 180f hold window has zero shimmer!
  const pulse = smoothCycle(b, 64, 0, 2320);

  // Sparse top anchors
  safeText(g, 'Routing Collapse', 130, 70, 30, 'anchor', {
    color: P.coral,
    a: intro * (0.45 + 0.55 * collapseT),
    align: 'left',
    weight: 700,
  });
  safeText(g, '2 Hot / 126 Idle', 1790, 70, 29, 'number', {
    color: P.coral,
    a: intro * badgeT,
    align: 'right',
    weight: 700,
  });

  // ---- Top-Center Router Diamond (y = 175) ----
  const rx = 960;
  const ry = 175;
  const [rCyan, rCoral] = crossfade(collapseT);
  if (rCyan > 0.01) {
    drawRouterDiamond(g, rx, ry, 58, 48, {a: intro * rCyan, fill: P.cyan, fill2: P.blue, line: P.cyan, glow: 10});
  }
  if (rCoral > 0.01) {
    drawRouterDiamond(g, rx, ry, 58, 48, {a: intro * rCoral, fill: P.coral, fill2: P.orange, line: P.coral, glow: 16});
  }
  g.tex(`W^R`, rx, ry, 28, 'formula', {color: P.white, a: intro});

  // ---- 8 Sharded GPU Cards (GPU 0 .. GPU 7), each holding 4 x 4 = 16 experts (128 total) ----
  const gpuCount = 8;
  const cardW = 186;
  const cardH = 264;
  const cardGap = 24;
  const totalW = gpuCount * cardW + (gpuCount - 1) * cardGap; // 1656px (86.25% of 1920!)
  const startX = (1920 - totalW) * 0.5; // 132
  const cardY = 360;

  for (let gIdx = 0; gIdx < gpuCount; gIdx++) {
    const cx = startX + gIdx * (cardW + cardGap);
    const cardMidX = cx + cardW * 0.5;
    const isHotGpu = gIdx === 0;

    // Routing streams from Router to each GPU card
    const p0: Point = [rx, ry + 50];
    const p1: Point = [cardMidX, cardY - 6];
    const c1: Point = [rx + (cardMidX - rx) * 0.28, ry + 115];
    const c2: Point = [cardMidX, cardY - 82];

    if (isHotGpu) {
      // Torrent of coral beams monopolizing GPU 0's 2 favorite experts
      const hotStroke = mix(2.2, 6.2, collapseT);
      if (rCyan > 0.01) {
        g.bezier(p0, c1, c2, p1, P.cyan, {st: 2.2, a: intro * rCyan * 0.72, main: true});
      }
      if (rCoral > 0.01) {
        // Triple dense flood ribbons into GPU 0
        for (let s = -1; s <= 1; s++) {
          const sp1: Point = [cardMidX + s * 18, cardY - 6];
          const sc2: Point = [cardMidX + s * 22, cardY - 78];
          g.bezier(p0, c1, sc2, sp1, s === 0 ? P.coral : P.orange, {
            st: hotStroke * (s === 0 ? 1 : 0.65),
            a: intro * rCoral * (s === 0 ? 0.96 : 0.72),
            arrow: s === 0,
            glow: 14,
            main: true,
          });
          drawBezierPulse(g, p0, c1, sc2, sp1, pulse + (s + 1) * 0.31, P.coral, {
            a: intro * rCoral,
            r: 5.4,
            glow: 14,
          });
        }
      }
    } else {
      // Beams to GPU 1..7 wither away cleanly as collapse progresses
      const coldBeamA = intro * mix(0.65, 0.09, collapseT);
      g.bezier(p0, c1, c2, p1, P.blue, {st: mix(2.2, 1.0, collapseT), a: coldBeamA});
    }

    // GPU Hardware Card Enclosure
    const cardBorderA = isHotGpu ? intro : intro * mix(0.75, 0.24, collapseT);
    if (isHotGpu && rCoral > 0.01) {
      g.rect([cx, cardY, cardW, cardH], P.coral, 3.0, intro * rCoral, true, false, 16);
    }
    if (!isHotGpu || rCyan > 0.01) {
      g.rect([cx, cardY, cardW, cardH], isHotGpu ? P.cyan : P.axis, 1.8, cardBorderA * (isHotGpu ? rCyan : 1), true);
    }

    // GPU label
    safeText(g, `GPU ${gIdx}`, cardMidX, cardY + 24, 21, 'anchor', {
      color: isHotGpu ? P.coral : P.gloss,
      a: isHotGpu ? intro : intro * mix(0.9, 0.45, collapseT),
      weight: 700,
    });

    // 4 x 4 = 16 Expert Micro-Slots inside each GPU card
    const padX = 18;
    const gridTop = cardY + 46;
    const cellS = 32;
    const cellG = 7;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const slotIdx = r * 4 + c;
        const isHotExpert = isHotGpu && (slotIdx === 0 || slotIdx === 1);
        const sx = cx + padX + c * (cellS + cellG);
        const sy = gridTop + r * (cellS + cellG);

        if (isHotExpert) {
          if (rCyan > 0.01) g.data([sx, sy, cellS, cellS], P.cyan, intro * rCyan * 0.72);
          if (rCoral > 0.01) g.data([sx, sy, cellS, cellS], P.coral, intro * rCoral, 14);
        } else {
          const dormantA = intro * mix(0.45, 0.12, collapseT);
          g.data([sx, sy, cellS, cellS], P.blue, dormantA);
        }
      }
    }

    // Bottom load meter inside each GPU card (y = 588..608, well above 740!)
    const barX = cx + 16;
    const barY = cardY + cardH - 36;
    const barW = cardW - 32;
    const barH = 18;
    g.rect([barX, barY, barW, barH], P.axis, 1.1, intro * 0.4);
    const loadFrac = isHotGpu ? mix(0.18, 1.0, collapseT) : mix(0.18, 0.03, collapseT);
    if (isHotGpu) {
      g.gradRect([barX, barY, barW * loadFrac, barH], P.orange, P.coral, {
        dir: 'x',
        line: P.coral,
        st: 1.2,
        a: intro,
        glow: 12 * collapseT,
      });
    } else {
      g.data([barX, barY, barW * loadFrac, barH], P.blue, intro * mix(0.65, 0.25, collapseT));
    }
  }

  // Status labels strictly under GPU 0 and GPU 4 (y = 656, keeping y = 765..885 spotless!)
  safeText(g, 'Overloaded', startX + cardW * 0.5, 656, 22, 'anchor', {
    color: P.coral,
    a: intro * badgeT,
    weight: 700,
  });
  safeText(g, '7 GPUs Idle', startX + 4 * (cardW + cardGap) + cardW * 0.5, 656, 22, 'anchor', {
    color: P.gloss,
    a: intro * badgeT * 0.85,
  });

  // Dual Socratic Question Prompts at y = 716 (left & right ONLY; center 860..1060 stays pure black!)
  safeText(g, 'Modeling Capacity?', 440, 718, 28, 'question', {
    color: P.gold,
    a: intro * qModelT,
    weight: 700,
  });
  safeText(g, 'GPU Cluster Throughput?', 1480, 718, 28, 'question', {
    color: P.coral,
    a: intro * qSysT,
    weight: 700,
  });
}

// ============================================================================
// Scene 39: s39_load_balancing_and_dynamic_gpus (2823f, stableFrames=[1318, 2400])
// ============================================================================
function s39LoadBalancingAndDynamicGpus(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const dormT = onAt(b, 340, 54);      // 126 dormant experts waste memory
  const skewT = onAt(b, 1080, 60);     // GPU sharding skew
  const balLossT = onAt(b, 1640, 52);  // finishes 1692, clear of stableFrames [1318, 2400]
  const balMorphT = onAt(b, 1680, 210); // skew -> uniform green bars
  const dsRightT = onAt(b, 1980, 96);  // DeepSeek dynamic GPU provisioning activates
  const dayShiftT = onAt(b, 2480, 220); // smooth US Daytime -> China Daytime shift

  // Sparse top anchors
  safeText(g, 'Load-Balancing Loss', 140, 72, 29, 'anchor', {
    color: P.green,
    a: intro * (0.35 + 0.65 * balLossT),
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Dynamic GPU Provisioning', 1780, 72, 29, 'anchor', {
    color: P.cyan,
    a: intro * (0.3 + 0.7 * dsRightT),
    align: 'right',
    weight: 700,
  });

  // ---- LEFT ZONE: Expert Load Histogram (Coral Skew -> Balanced Green Uniform) ----
  const ax = createAxes2D({
    x0: 165,
    y0: 715,
    x1: 895,
    y1: 235,
    xRange: [0, 16],
    yRange: [0, 1.0],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [],
    yTicks: [0, 0.5, 1.0],
    yFmt: v => `${Math.round(v * 100)}%`,
    gridAlpha: 0.14,
  });

  // 16 expert buckets representing 128 experts across 8 GPUs
  const skewLoads = [0.94, 0.88, 0.04, 0.03, 0.05, 0.02, 0.04, 0.03, 0.02, 0.04, 0.03, 0.05, 0.02, 0.03, 0.04, 0.03];
  const unifLoads = [0.36, 0.34, 0.31, 0.33, 0.35, 0.30, 0.32, 0.34, 0.31, 0.33, 0.35, 0.32, 0.30, 0.34, 0.32, 0.33];
  const [coralA, greenA] = crossfade(balMorphT);

  const bStep = (ax.x1 - ax.x0) / 16;
  const bW = bStep * 0.68;
  for (let i = 0; i < 16; i++) {
    const curVal = mix(skewLoads[i], unifLoads[i], balMorphT);
    const bx = ax.x0 + i * bStep + bStep * 0.16;
    const by = ax.py(curVal);
    const bh = Math.max(3, ax.y0 - by);
    const isHot = i < 2;

    if (coralA > 0.01) {
      g.gradRect([bx, by, bW, bh], isHot ? P.orange : P.axis, isHot ? P.coral : P.blue, {
        dir: 'y',
        line: isHot ? P.coral : P.axis,
        st: 1.2,
        a: intro * coralA * (isHot ? 0.96 : 0.42),
        glow: isHot ? 12 : 0,
        main: true,
      });
    }
    if (greenA > 0.01) {
      g.gradRect([bx, by, bW, bh], P.blue, P.green, {
        dir: 'y',
        line: P.green,
        st: 1.4,
        a: intro * greenA * 0.92,
        glow: 8,
        main: true,
      });
    }
  }

  // Uniform target line (1/m) gliding in with L_bal
  const targetY = ax.py(0.33);
  if (balMorphT > 0.01) {
    g.line([ax.x0, targetY, ax.x1, targetY], P.green, 2.4, intro * balMorphT, false, true, true, 8);
    g.tex(`\\mathcal{L}_{\\text{bal}} \\;\\to\\; \\frac{1}{m}`, 650, 290, 32, 'formula', {
      color: P.green,
      a: intro * onAt(b, 1630, 22),
      write: balLossT,
    });
  }

  // Pre-balance callouts that fade cleanly out once L_bal balances the bars
  const preBalOut = offAt(b, 1620, 50);
  if (preBalOut > 0.01) {
    safeText(g, '126 Dormant Experts', 560, 440, 24, 'anchor', {
      color: P.coral,
      a: intro * dormT * preBalOut,
      weight: 700,
    });
    safeText(g, 'Sharded GPU Skew', 560, 482, 22, 'gloss', {
      color: P.gold,
      a: intro * skewT * preBalOut,
    });
  }
  safeText(g, '128 Experts (8 GPUs)', (ax.x0 + ax.x1) * 0.5, 762, 22, 'gloss', {color: P.gloss, a: intro});

  // Subtle vertical divider between Left & Right zones
  g.line([960, 170, 960, 775], P.axis, 1.4, intro * 0.45, false, true, true);

  // ---- RIGHT ZONE: DeepSeek 24-Hour Dynamic GPU Provisioning (US <-> China Daytime) ----
  const rightA = intro * (0.28 + 0.72 * dsRightT);
  const arcCx = 1400;
  const arcCy = 390;
  const arcR = 160;

  // Sleek 24-hour orbital half-arc (left = US Daytime, right = China Daytime)
  const arcPts: Point[] = [];
  for (let i = 0; i <= 40; i++) {
    const th = mix(Math.PI * 1.04, -Math.PI * 0.04, i / 40);
    arcPts.push([arcCx + Math.cos(th) * arcR, arcCy - Math.sin(th) * arcR]);
  }
  g.path(arcPts, P.axis, 2.4, rightA * 0.75, true);

  // Sun position glides smoothly along the 24-hour arc from US Daytime to China Daytime
  const sunTh = mix(Math.PI * 0.80, Math.PI * 0.20, dayShiftT);
  const sunX = arcCx + Math.cos(sunTh) * arcR;
  const sunY = arcCy - Math.sin(sunTh) * arcR;
  drawGlowDot(g, sunX, sunY, 15, P.gold, {a: rightA, glow: 18, main: true});
  drawRing(g, sunX, sunY, 24, P.gold, {st: 1.8, a: rightA * 0.65, glow: 8});

  safeText(g, 'US Daytime', arcCx - arcR - 10, arcCy + 26, 23, 'anchor', {
    color: P.cyan,
    a: rightA * mix(1, 0.45, dayShiftT),
    weight: 700,
  });
  safeText(g, 'China Daytime', arcCx + arcR + 10, arcCy + 26, 23, 'anchor', {
    color: P.gold,
    a: rightA * mix(0.45, 1, dayShiftT),
    weight: 700,
  });

  // Dynamic GPU Replica Pool (8 GPU cards smoothly sliding between EN pool and ZH pool!)
  const poolX0 = 1040;
  const poolW = 720;
  const poolY = 535;
  const cardW = 74;
  const cardH = 128;
  const slotStep = (poolW - cardW) / 7;

  // Pool brackets above GPU cards (boundary smoothly shifts from 5:3 to 3:5!)
  const splitX = mix(poolX0 + 4.55 * slotStep + cardW * 0.5, poolX0 + 2.55 * slotStep + cardW * 0.5, dayShiftT);
  g.line([poolX0, poolY - 22, splitX - 10, poolY - 22], P.cyan, 2.6, rightA, false, true);
  safeText(g, 'EN / Code Pool', (poolX0 + splitX - 10) * 0.5, poolY - 42, 21, 'anchor', {
    color: P.cyan,
    a: rightA,
    weight: 700,
  });
  g.line([splitX + 10, poolY - 22, poolX0 + poolW, poolY - 22], P.purple, 2.6, rightA, false, true);
  safeText(g, 'ZH / Math Pool', (splitX + 10 + poolX0 + poolW) * 0.5, poolY - 42, 21, 'anchor', {
    color: P.purple,
    a: rightA,
    weight: 700,
  });

  // 8 GPU replica cards: GPUs 3 & 4 smoothly crossfade color from EN (cyan) to ZH (purple) as traffic shifts!
  for (let i = 0; i < 8; i++) {
    const gx = poolX0 + i * slotStep;
    const isAlwaysEn = i < 3;
    const isAlwaysZh = i >= 5;
    const isRealloc = i === 3 || i === 4;
    const [enA, zhA] = crossfade(isAlwaysEn ? 0 : isAlwaysZh ? 1 : dayShiftT);

    if (enA > 0.01) {
      g.gradRect([gx, poolY, cardW, cardH], P.blue, P.cyan, {
        dir: 'y',
        line: P.cyan,
        st: 1.8,
        a: rightA * enA * 0.86,
        glow: isRealloc ? 10 * dsRightT : 4,
        main: true,
      });
    }
    if (zhA > 0.01) {
      g.gradRect([gx, poolY, cardW, cardH], P.purple, P.magenta, {
        dir: 'y',
        line: P.purple,
        st: 1.8,
        a: rightA * zhA * 0.86,
        glow: isRealloc ? 10 * dsRightT : 4,
        main: true,
      });
    }
    g.text(`G${i}`, gx + cardW * 0.5, poolY + 34, 21, 'number', {color: P.white, a: rightA, weight: 700});
    // Balanced green utilization mini-bar inside every GPU card
    g.data([gx + 10, poolY + cardH - 28, cardW - 20, 14], P.green, rightA * 0.92);
  }

  safeText(g, 'Replicas Follow Live Demand', 1400, 722, 23, 'gloss', {
    color: P.green,
    a: rightA,
    weight: 700,
  });
}

// ============================================================================
// Scene 40: s40_architecture_to_adaptation_bridge (2846f, stableFrames=[1306, 2419])
// ============================================================================
function s40ArchitectureToAdaptationBridge(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const gqaT = onAt(b, 720, 66);     // Grouped-Query Attention
  const swaT = onAt(b, 1050, 66);    // Sliding-Window Attention
  const qknT = onAt(b, 1415, 66);    // QK-Norm
  const moeT = onAt(b, 1680, 66);    // Mixture-of-Experts
  const shiftT = onAt(b, 2180, 96);  // Shift gears -> core glides left, downstream horizon opens
  const adaptT = onAt(b, 2280, 88);  // Downstream paths unfurl (finishes 2368, before stableFrame 2419!)

  const coreCx = mix(960, 450, shiftT);
  const coreCy = 460;

  // Sparse top anchors
  const [archTitleA, adaptTitleA] = phaseSwap(onAt(b, 2160, 72));
  if (archTitleA > 0.01) {
    safeText(g, 'Modern LLM Architecture', 960, 70, 30, 'anchor', {
      color: P.white,
      a: intro * archTitleA,
      weight: 700,
    });
  }
  if (adaptTitleA > 0.01) {
    safeText(g, 'Pretrained LLM Core', 450, 72, 29, 'anchor', {
      color: P.gold,
      a: intro * adaptTitleA,
      weight: 700,
    });
    safeText(g, 'Downstream Adaptation', 1320, 72, 29, 'anchor', {
      color: P.cyan,
      a: intro * adaptTitleA,
      weight: 700,
    });
  }

  // ---- Central 3D Luminous Transformer Core (cinema3d.ts stacked layers) ----
  const cam = moeCam3D({
    yaw: -0.58,
    pitch: 0.40,
    dist: 6.2,
    cx: coreCx,
    cy: coreCy,
    scale: 880,
  });

  const upgradeLevel = (gqaT + swaT + qknT + moeT) * 0.25;
  const layerColors = [P.cyan, P.lightCyan, P.purple, P.gold];
  const layerActs = [gqaT, swaT, qknT, moeT];
  for (let l = 0; l < 4; l++) {
    const z = -0.95 + l * 0.62;
    const isUp = layerActs[l];
    const [baseA, upA] = crossfade(isUp);
    if (baseA > 0.01) {
      drawPrism3D(g, cam, [0, 0, z], [1.45, 1.45, 0.34], {
        topColor: P.blue,
        frontColor: P.axis,
        sideColor: P.axis,
        lineColor: P.lightCyan,
        a: intro * baseA * 0.52,
        fillAlpha: 0.42,
        st: 1.2,
        main: true,
      });
    }
    if (upA > 0.01) {
      drawPrism3D(g, cam, [0, 0, z], [1.45, 1.45, 0.34], {
        topColor: layerColors[l],
        frontColor: P.blue,
        sideColor: layerColors[l],
        lineColor: P.white,
        a: intro * upA * 0.94,
        fillAlpha: 0.72,
        glow: 12 * (0.5 + 0.5 * shiftT),
        st: 1.7,
        main: true,
      });
    }
  }

  // Calm golden halo ring framing the converged Pretrained Core
  drawRing(g, coreCx, coreCy, 210, P.gold, {
    st: 2.2,
    a: intro * (0.2 + 0.65 * upgradeLevel),
    glow: 12 * shiftT,
    main: true,
  });
  safeText(g, 'Pretrained Core', coreCx, coreCy + 244, 24, 'anchor', {
    color: P.gold,
    a: intro * (0.35 + 0.65 * Math.max(moeT, shiftT)),
    weight: 700,
  });

  // ---- Phase 1: Four Architectural Pillars Converging Into the Core ----
  const pillarsOut = offAt(b, 2130, 60);
  const pulse = smoothCycle(b, 84, 0, 2800);
  if (pillarsOut > 0.01) {
    type Pillar = {
      name: string;
      tex: string;
      x: number;
      y: number;
      color: string;
      t: number;
      side: 'left' | 'right';
    };
    const pillars: Pillar[] = [
      {name: 'GQA', tex: '\\text{KV } \\downarrow', x: 310, y: 265, color: P.cyan, t: gqaT, side: 'left'},
      {name: 'Sliding Window', tex: 'O(Tw)', x: 310, y: 655, color: P.lightCyan, t: swaT, side: 'left'},
      {name: 'QK-Norm', tex: '\\mathrm{RMSNorm}', x: 1610, y: 265, color: P.purple, t: qknT, side: 'right'},
      {name: 'MoE', tex: 'k \\ll m', x: 1610, y: 655, color: P.gold, t: moeT, side: 'right'},
    ];

    for (let i = 0; i < pillars.length; i++) {
      const pl = pillars[i];
      const pa = intro * pillarsOut * (0.24 + 0.76 * pl.t);
      const bx = pl.x - 150;
      const by = pl.y - 60;
      const bw = 300;
      const bh = 120;

      g.rect([bx, by, bw, bh], pl.color, 2.4, pa, true, false, 12 * pl.t);
      safeText(g, pl.name, pl.x, pl.y - 18, 26, 'anchor', {color: pl.color, a: pa, weight: 700});
      g.tex(pl.tex, pl.x, pl.y + 26, 26, 'formula', {color: P.white, a: pa});

      // Converging Bezier ribbon into the central 3D Core
      const p0: Point = [pl.side === 'left' ? bx + bw + 8 : bx - 8, pl.y];
      const p1: Point = [pl.side === 'left' ? coreCx - 212 : coreCx + 212, coreCy + (pl.y < coreCy ? -52 : 52)];
      const c1: Point = [mix(p0[0], p1[0], 0.45), pl.y];
      const c2: Point = [mix(p0[0], p1[0], 0.55), p1[1]];

      g.bezier(p0, c1, c2, p1, pl.color, {
        st: 2.8,
        a: pa * 0.9,
        t: 0.35 + 0.65 * pl.t,
        arrow: true,
        glow: 10 * pl.t,
        main: true,
      });
      if (pl.t > 0.2) {
        drawBezierPulse(g, p0, c1, c2, p1, pulse + i * 0.25, pl.color, {a: pa, r: 4.8, glow: 12});
      }
    }
  }

  // ---- Phase 2: Downstream Adaptation Horizon (Few-Shot, Zero-Shot, SFT) ----
  if (adaptT > 0.01) {
    const paths: {label: string; sub: string; y: number; color: string; delay: number}[] = [
      {label: 'Few-Shot', sub: 'In-Context Examples', y: 255, color: P.cyan, delay: 0.0},
      {label: 'Zero-Shot', sub: 'Instruction Prompting', y: 460, color: P.gold, delay: 0.16},
      {label: 'SFT', sub: 'Supervised Fine-Tuning', y: 665, color: P.green, delay: 0.32},
    ];

    for (let i = 0; i < paths.length; i++) {
      const item = paths[i];
      const localT = ease((adaptT - item.delay) / (1 - item.delay));
      if (localT <= 0.01) continue;

      const p0: Point = [coreCx + 215, coreCy];
      const p1: Point = [1295, item.y];
      const c1: Point = [mix(p0[0], p1[0], 0.42), coreCy];
      const c2: Point = [mix(p0[0], p1[0], 0.58), item.y];

      g.bezier(p0, c1, c2, p1, item.color, {
        st: 3.6,
        a: intro * localT * 0.92,
        t: localT,
        arrow: true,
        glow: 12,
        main: true,
      });
      drawBezierPulse(g, p0, c1, c2, p1, pulse + i * 0.33, item.color, {a: intro * localT, r: 5.0, glow: 14});

      // Clean luminous destination node + sparse English labels
      const nodeA = intro * ease((localT - 0.35) / 0.65);
      if (nodeA > 0.01) {
        g.gradRect([1312, item.y - 54, 420, 108], item.color, P.blue, {
          dir: 'x',
          line: item.color,
          st: 2.2,
          a: nodeA * 0.24,
          glow: 10,
          main: true,
        });
        g.rect([1312, item.y - 54, 420, 108], item.color, 2.2, nodeA, true, false, 10);
        safeText(g, item.label, 1522, item.y - 16, 28, 'anchor', {
          color: item.color,
          a: nodeA,
          weight: 700,
        });
        safeText(g, item.sub, 1522, item.y + 24, 21, 'gloss', {
          color: P.gloss,
          a: nodeA * 0.92,
        });
      }
    }
  }
}

const scenes: Record<string, Draw> = {
  s31_dense_mlp_scaling_coupling: s31DenseMlpScalingCoupling,
  s32_sparse_moe_disentanglement: s32SparseMoeDisentanglement,
  s33_active_vs_total_parameters: s33ActiveVsTotalParameters,
  s34_per_token_per_layer_routing: s34PerTokenPerLayerRouting,
  s35_router_equations_and_topk: s35RouterEquationsAndTopk,
  s36_renormalized_convex_aggregation: s36RenormalizedConvexAggregation,
  s37_shared_experts_and_specialization: s37SharedExpertsAndSpecialization,
  s38_routing_collapse_question: s38RoutingCollapseQuestion,
  s39_load_balancing_and_dynamic_gpus: s39LoadBalancingAndDynamicGpus,
  s40_architecture_to_adaptation_bridge: s40ArchitectureToAdaptationBridge,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
