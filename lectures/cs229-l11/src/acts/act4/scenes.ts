// CS229 Spring 2026 Lecture 11 · Act 4 (Scenes 31-40)
// Principal Components Analysis — Intuition, Preprocessing & Orthogonal Projection
// True 3B1B v4 Gold Standard: 100% Pure English Canvas, 0 CJK, 0 Clutter, 0 Camera Jitter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  offAt,
  safeText,
} from '../../kit';
import {drawAxes3D, drawGrid3D, drawSurface3D, makeCam3D, type Vec3} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  CAR_DATA,
  CAR_PCA,
  INTRO_CLOUD_3D,
  PILOT_DATA,
  PILOT_PCA,
  SPEED_DATA,
  SUBSPACE_CLOUD_3D,
  UNCENTERED_CLOUD,
  UNCENTERED_PCA,
  carClassColor,
  drawArrow3D,
  drawGrowLine,
  drawRightAngle,
  drawRightAngle3D,
  drawTiltEllipse,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ===========================================================================
// S31 · PCA Workhorse Intro (2683f · stableFrames [1240, 2281])
// 3D scatter cloud compressing onto a 2D principal plane + 4 minimal icon arcs + Thin PCA
// ===========================================================================
function s31PcaWorkhorseIntro(g: Stage, b: Clock): void {
  const intro = b.intro(0.6);
  const planeA = onAt(b, 350, 48);
  const compressT = onAt(b, 860, 120);
  const thinA = onAt(b, 2180, 48);

  // Subtle top-left English anchor (no header bar, no card)
  safeText(g, 'Principal Components', 96, 86, 30, 'anchor', {
    color: P.gold,
    align: 'left',
    a: intro * 0.92,
  });

  // Left-center 3D stage: smooth monotonic yaw orbit (zero sine wobble)
  const yaw = -0.68 + 0.44 * (b.frame / 2683);
  const cam = makeCam3D({
    yaw,
    pitch: 0.40,
    dist: 6.0,
    cx: 500,
    cy: 455,
    scale: 880,
  });

  // Subtle 3D reference axes
  drawAxes3D(g, cam, {
    xRange: [-2.4, 2.4],
    yRange: [-1.8, 1.8],
    zRange: [-1.3, 1.3],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: intro * 0.45,
    st: 1.5,
    main: true,
  });

  // Translucent 2D principal subspace plane (z = 0)
  if (planeA > 0) {
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, v, 0],
      [-2.2, 2.2],
      [-1.6, 1.6],
      {
        nu: 6,
        nv: 5,
        color: P.blue,
        wireColor: P.cyan,
        wireSt: 0.7,
        a: planeA * (0.14 + 0.08 * thinA),
        shadeStrength: 0.25,
        main: true,
      },
    );
    drawGrid3D(g, cam, {
      xRange: [-2.2, 2.2],
      yRange: [-1.6, 1.6],
      z: 0,
      stepX: 1.1,
      stepY: 0.8,
      color: P.blue,
      borderColor: P.cyan,
      a: planeA * 0.26,
      borderAlpha: planeA * (0.72 + 0.22 * thinA),
      st: 1.2,
      main: true,
    });

    // Principal basis vectors u_1 (gold) and u_2 (cyan)
    drawArrow3D(g, cam, [0, 0, 0], [1.95, 0, 0], P.gold, {
      st: 3.4,
      a: planeA,
      glow: 10 + 4 * thinA,
      main: true,
    });
    drawArrow3D(g, cam, [0, 0, 0], [0, 1.45, 0], P.cyan, {
      st: 3.0,
      a: planeA,
      glow: 8,
      main: true,
    });
    const u1Tip = cam.project([2.15, 0, 0]);
    const u2Tip = cam.project([0, 1.65, 0]);
    if (u1Tip.visible) {
      g.tex(`\\textcolor{${P.gold}}{u_1}`, u1Tip.x + 4, u1Tip.y - 24, 26, 'formula', {a: planeA});
    }
    if (u2Tip.visible) {
      g.tex(`\\textcolor{${P.cyan}}{u_2}`, u2Tip.x, u2Tip.y - 18, 26, 'formula', {a: planeA});
    }
  }

  // Painter-sorted 3D scatter cloud compressing smoothly onto the 2D plane
  const sorted = INTRO_CLOUD_3D.map((item, idx) => {
    const zCur = mix(item.p[2], 0, compressT);
    const pr = cam.project([item.p[0], item.p[1], zCur]);
    const prOrig = cam.project(item.p);
    const prFoot = cam.project(item.proj);
    return {item, idx, pr, prOrig, prFoot};
  }).sort((a, c) => c.pr.depth - a.pr.depth);

  for (const {item, idx, pr, prOrig, prFoot} of sorted) {
    const dotIn = onAt(b, 30 + idx * 5, 24);
    if (dotIn <= 0 || !pr.visible) continue;
    // Residual drop trail while compressing
    if (compressT > 0.02 && prOrig.visible && prFoot.visible) {
      const trailA = dotIn * compressT * (1 - 0.55 * thinA) * 0.42;
      g.line([prOrig.x, prOrig.y, prFoot.x, prFoot.y], P.coral, 1.2, trailA, false, false, true);
      g.dot(prOrig.x, prOrig.y, 2.8, item.color, dotIn * 0.25, false, 0);
    }
    const r = mix(4.8, 5.8, clamp((7.5 - pr.depth) / 3.5));
    drawGlowDot(g, pr.x, pr.y, r, item.color, {
      a: dotIn * 0.92,
      glow: 7 + 4 * compressT,
      coreRatio: 0.3,
    });
  }

  // Glowing 2D Projected Screen receiving the compressed cloud (x=960..1245, y=285..615)
  const screenA = onAt(b, 920, 60);
  if (screenA > 0) {
    const sx0 = 965;
    const sy0 = 290;
    const sw = 275;
    const sh = 315;
    // Luminous projection funnel from 3D plane right edge to 2D screen
    g.bezier([855, 365], [905, 355], [925, 345], [sx0 - 8, sy0 + 48], P.cyan, {
      st: 2.0,
      a: screenA * 0.52,
      t: screenA,
      dashed: true,
    });
    g.bezier([855, 535], [905, 545], [925, 555], [sx0 - 8, sy0 + sh - 48], P.cyan, {
      st: 2.0,
      a: screenA * 0.52,
      t: screenA,
      dashed: true,
    });
    // Minimal thin glowing 2D screen wireframe (NOT a card/glass)
    g.rect([sx0, sy0, sw, sh], P.cyan, 1.8, screenA * 0.72, true, false, 8);
    g.line([sx0 + 18, sy0 + sh * 0.5, sx0 + sw - 18, sy0 + sh * 0.5], P.gold, 1.6, screenA * 0.65, true);
    g.line([sx0 + sw * 0.5, sy0 + sh - 18, sx0 + sw * 0.5, sy0 + 18], P.cyan, 1.6, screenA * 0.65, true);
    for (let i = 0; i < INTRO_CLOUD_3D.length; i++) {
      const item = INTRO_CLOUD_3D[i];
      const px = sx0 + sw * 0.5 + (item.p[0] / 2.4) * (sw * 0.42);
      const py = sy0 + sh * 0.5 - (item.p[1] / 1.8) * (sh * 0.40);
      drawGlowDot(g, px, py, 3.8, item.color, {a: screenA * 0.9, glow: 5, coreRatio: 0.25});
    }
    g.tex(`\\mathbb{R}^2`, sx0 + sw * 0.5, sy0 - 24, 24, 'formula', {color: P.cyan, a: screenA * 0.9});
  }

  // Right-side branching minimal icon arcs (ZERO boxes or cards)
  const originEdge: Point = [1252, 448];
  const branches: readonly {
    label: string;
    y: number;
    start: number;
    color: string;
    kind: 'viz' | 'feat' | 'comp' | 'denoise';
  }[] = [
    {label: 'Visualization', y: 195, start: 1510, color: P.cyan, kind: 'viz'},
    {label: 'Featurization', y: 365, start: 1610, color: P.gold, kind: 'feat'},
    {label: 'Compression', y: 535, start: 1680, color: P.green, kind: 'comp'},
    {label: 'Denoising', y: 705, start: 1765, color: P.purple, kind: 'denoise'},
  ];

  for (const br of branches) {
    const tArc = onAt(b, br.start, 40);
    const aIcon = onAt(b, br.start + 16, 32);
    if (tArc <= 0) continue;
    const dim = mix(1, 0.52, thinA);
    g.bezier(
      originEdge,
      [1315, mix(448, br.y, 0.25)],
      [1345, br.y],
      [1425, br.y],
      br.color,
      {st: 2.2, a: tArc * 0.72 * dim, t: tArc, arrow: true, glow: 6, main: true},
    );

    if (aIcon <= 0) continue;
    const ix = 1505;
    const iy = br.y;
    const ia = aIcon * dim;

    if (br.kind === 'viz') {
      // Minimal 2D scatter cluster glyph
      g.line([ix - 48, iy + 30, ix + 50, iy + 30], P.axis, 1.5, ia, true);
      g.line([ix - 48, iy + 30, ix - 48, iy - 32], P.axis, 1.5, ia, true);
      const pts: readonly [number, number, string][] = [
        [-30, 16, P.coral], [-22, 10, P.coral], [-16, 18, P.coral],
        [-2, 2, P.cyan], [8, -4, P.cyan], [2, -10, P.cyan],
        [20, -16, P.green], [30, -22, P.green], [34, -12, P.green],
      ];
      for (const [dx, dy, col] of pts) {
        drawGlowDot(g, ix + dx, iy + dy, 3.8, col, {a: ia, glow: 5, coreRatio: 0.25});
      }
    } else if (br.kind === 'feat') {
      // Minimal column vector glyph
      drawBracket(g, ix - 34, iy - 32, iy + 32, 'left', {color: P.gloss, a: ia, st: 2.0, hook: 9});
      drawBracket(g, ix + 34, iy - 32, iy + 32, 'right', {color: P.gloss, a: ia, st: 2.0, hook: 9});
      g.data([ix - 20, iy - 20, 40, 9], P.gold, ia, 5);
      g.data([ix - 20, iy - 4, 29, 9], P.cyan, ia, 4);
      g.data([ix - 20, iy + 12, 18, 9], P.green, ia, 4);
    } else if (br.kind === 'comp') {
      // Wide spectrum funneling via zoomRibbon to top-k bars
      for (let k = 0; k < 7; k++) {
        g.line([ix - 44 + k * 6.5, iy - 26, ix - 44 + k * 6.5, iy - 10], P.gloss, 2.2, ia * 0.7);
      }
      g.zoomRibbon([ix - 44, ix - 5, iy - 6], [ix + 10, ix + 34, iy + 12], P.green, {
        fill2: P.cyan,
        line: P.green,
        a: ia * 0.9,
        fillAlpha: 0.28,
        st: 1.5,
      });
      for (let k = 0; k < 3; k++) {
        g.line([ix + 14 + k * 8, iy + 14, ix + 14 + k * 8, iy + 28], P.gold, 3.0, ia, false, false, false, 6);
      }
    } else {
      // Noisy coral wave -> smooth emerald curve
      const noisy: Point[] = [];
      const clean: Point[] = [];
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        const x = ix - 48 + u * 96;
        const base = Math.sin(u * Math.PI * 2) * 17;
        const jitter = ((k % 2 === 0 ? 1 : -1) * 8.5) * Math.sin(u * Math.PI * 5 + 0.6);
        noisy.push([x, iy + base + jitter]);
        clean.push([x, iy + base]);
      }
      g.path(noisy, P.coral, 1.6, ia * 0.55);
      g.path(clean, P.green, 2.8, ia, false, false, 6);
    }

    safeText(g, br.label, 1585, iy, 25, 'anchor', {
      color: P.white,
      align: 'left',
      a: ia * 0.94,
    });
  }

  // Thin PCA spectrum climax along bottom-left (y=770..845, well above y=890)
  if (thinA > 0) {
    const sx0 = 160;
    const baseY = 835;
    const totalBars = 22;
    const topK = 3;
    for (let i = 0; i < totalBars; i++) {
      const bx = sx0 + i * 26;
      const h = Math.max(8, 66 * Math.exp(-i * 0.24));
      const isTop = i < topK;
      const barA = thinA * (isTop ? 0.96 : 0.22);
      g.data([bx, baseY - h, 16, h], isTop ? P.gold : P.axis, barA, isTop ? 10 : 0);
    }
    safeText(g, 'Thin PCA', sx0 + 625, 792, 26, 'anchor', {
      color: P.gold,
      align: 'left',
      a: thinA,
    });
    g.tex(`k \\ll d`, sx0 + 625, 826, 26, 'formula', {
      color: P.lightCyan,
      align: 'left',
      a: thinA,
    });
  }
}

// ===========================================================================
// S32 · Cars City vs Highway MPG (2375f · stableFrames [1114, 2019])
// Concrete 2D scatter cloud: SUVs (coral), Economy (cyan), Hybrids (green) + diagonal trend
// ===========================================================================
function s32CarsCityHighwayMpg(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const xAxisIn = onAt(b, 430, 36);
  const yAxisGrow = onAt(b, 620, 48);
  const xGlow = onAt(b, 456, 24) * offAt(b, 600, 36);
  const yGlow = onAt(b, 636, 24) * offAt(b, 780, 36);
  const suvHi = onAt(b, 1062, 36);
  const sedanHi = onAt(b, 1434, 36);
  const hybridHi = onAt(b, 1602, 36);
  const trendT = onAt(b, 1920, 54);
  const perpT = onAt(b, 2060, 48);

  const ax = createAxes2D({
    x0: 270,
    x1: 1620,
    y0: 765,
    y1: 145,
    xRange: [5, 62],
    yRange: [10, 66],
  });

  drawAxes2D(g, ax, {
    a: intro,
    xAxisAlpha: Math.max(0.35, xAxisIn),
    yAxisAlpha: Math.max(0.35, onAt(b, 610, 24)),
    yGrow: Math.max(0.18, yAxisGrow),
    xTicks: [10, 20, 30, 40, 50, 60],
    yTicks: [15, 25, 35, 45, 55, 65],
    gridAlpha: 0.14,
    xGlowColor: P.cyan,
    yGlowColor: P.lightCyan,
    xGlow,
    yGlow,
    main: true,
  });

  // Crisp axis labels
  safeText(g, 'City MPG', ax.x1 - 24, ax.y0 + 58, 25, 'anchor', {
    color: P.cyan,
    align: 'right',
    a: intro * Math.max(0.45, xAxisIn),
  });
  safeText(g, 'Highway MPG', ax.x0 + 22, ax.y1 - 28, 25, 'anchor', {
    color: P.lightCyan,
    align: 'left',
    a: intro * yAxisGrow,
  });

  // Faint y = x equality reference line
  if (yAxisGrow > 0.6) {
    const refA = ease((yAxisGrow - 0.6) / 0.4) * 0.24;
    g.line([ax.px(10), ax.py(10), ax.px(60), ax.py(60)], P.axis, 1.4, refA, false, false, true);
    g.tex('y = x', ax.px(57.5), ax.py(54.2), 20, 'formula', {color: P.axis, a: refA * 1.6});
  }

  // Soft tilted cluster halos synchronized to narration
  if (suvHi > 0) {
    drawTiltEllipse(g, ax.px(15.8), ax.py(21.2), 145, 58, -0.58, P.coral, {
      a: suvHi * 0.78,
      fillAlpha: 0.08,
      st: 1.5,
    });
    safeText(g, 'SUVs & Trucks', ax.px(22.5), ax.py(16.0), 24, 'anchor', {
      color: P.coral,
      align: 'left',
      a: suvHi,
    });
  }
  if (sedanHi > 0) {
    drawTiltEllipse(g, ax.px(29.8), ax.py(37.6), 195, 72, -0.58, P.cyan, {
      a: sedanHi * 0.74,
      fillAlpha: 0.07,
      st: 1.5,
    });
    safeText(g, 'Economy', ax.px(36.8), ax.py(31.5), 24, 'anchor', {
      color: P.cyan,
      align: 'left',
      a: sedanHi,
    });
  }
  if (hybridHi > 0) {
    drawTiltEllipse(g, ax.px(47.8), ax.py(53.8), 165, 62, -0.54, P.green, {
      a: hybridHi * 0.78,
      fillAlpha: 0.08,
      st: 1.5,
    });
    safeText(g, 'Hybrids', ax.px(42.0), ax.py(59.8), 24, 'anchor', {
      color: P.green,
      align: 'right',
      a: hybridHi,
    });
  }

  // Luminous diagonal main trend line through the empirical mean along u_1
  if (trendT > 0) {
    const [u1x, u1y] = CAR_PCA.u1;
    const pStart: Point = [ax.px(CAR_PCA.mx - 28 * u1x), ax.py(CAR_PCA.my - 28 * u1y)];
    const pEnd: Point = [ax.px(CAR_PCA.mx + 30 * u1x), ax.py(CAR_PCA.my + 30 * u1y)];
    drawGrowLine(g, pStart[0], pStart[1], pEnd[0], pEnd[1], trendT, P.gold, {
      st: 3.0,
      a: 0.84,
      glow: 10,
      main: true,
    });
  }

  // Car scatter points populating smoothly along the diagonal
  for (let i = 0; i < CAR_DATA.length; i++) {
    const d = CAR_DATA[i];
    const dotA = onAt(b, 800 + i * 4, 24);
    if (dotA <= 0) continue;
    const sx = ax.px(d.city);
    const sy = ax.py(d.hwy);
    const col = carClassColor(d.cls);

    // Highlight active class when narrator mentions it
    let emphasis = 1.0;
    if (d.cls === 'suv' && suvHi > 0) emphasis = 1 + 0.28 * suvHi * offAt(b, 1410, 36);
    if (d.cls === 'sedan' && sedanHi > 0) emphasis = 1 + 0.25 * sedanHi * offAt(b, 1590, 36);
    if (d.cls === 'hybrid' && hybridHi > 0) emphasis = 1 + 0.28 * hybridHi * offAt(b, 1890, 36);

    // Perpendicular scatter ticks for highway-skewed vehicles
    if (d.skewed && perpT > 0) {
      const [u1x, u1y] = CAR_PCA.u1;
      const dx = d.city - CAR_PCA.mx;
      const dy = d.hwy - CAR_PCA.my;
      const proj = dx * u1x + dy * u1y;
      const fx = ax.px(CAR_PCA.mx + proj * u1x);
      const fy = ax.py(CAR_PCA.my + proj * u1y);
      drawGrowLine(g, sx, sy, fx, fy, perpT, P.lightCyan, {
        st: 2.4,
        a: 0.92,
        dashed: false,
        glow: 6,
      });
      drawGlowDot(g, sx, sy, 7.6, P.gold, {a: dotA * perpT, glow: 12, coreRatio: 0.38});
    } else {
      drawGlowDot(g, sx, sy, 5.8 * emphasis, col, {
        a: dotA * 0.94,
        glow: 7 * emphasis,
        coreRatio: 0.32,
        main: i % 4 === 0,
      });
    }
  }

  if (perpT > 0) {
    safeText(g, 'Perpendicular Scatter', ax.px(19.5), ax.py(47.2), 23, 'anchor', {
      color: P.lightCyan,
      align: 'center',
      a: perpT,
    });
  }
}

// ===========================================================================
// S33 · Redundant Features (mph vs kph) & RC Helicopter Pilots (2936f)
// Twin clean geometric panels on pure black canvas (zero card frames)
// ===========================================================================
function s33RedundantFeaturesAndPilots(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const leftLineT = onAt(b, 940, 48);
  const collapseT = onAt(b, 1210, 64);
  const splitT = onAt(b, 1460, 84);
  const rightIn = onAt(b, 1524, 48);
  const pilotAxisT = onAt(b, 2450, 54);
  const pilotNoiseT = onAt(b, 2760, 42);

  // Subtle vertical hairline separating the two pure-black geometric stages
  if (rightIn > 0) {
    g.line([960, 145, 960, 790], P.axis, 1.2, rightIn * 0.42, false, false, true);
  }

  // ---- LEFT PANEL: Top Speed mph vs kph (starts centered, smoothly slides left when Panel 2 enters) ----
  const lx0 = mix(360, 155, splitT);
  const lx1 = mix(1560, 865, splitT);
  const lCx = (lx0 + lx1) * 0.5;
  const axL = createAxes2D({
    x0: lx0,
    x1: lx1,
    y0: 760,
    y1: 215,
    xRange: [55, 185],
    yRange: [85, 300],
  });

  drawAxes2D(g, axL, {
    a: intro,
    xTicks: [60, 100, 140, 180],
    yTicks: [100, 160, 220, 280],
    gridAlpha: 0.13,
    main: true,
  });

  safeText(g, 'mph vs kph', lCx, 118, 28, 'anchor', {color: P.cyan, a: intro});
  safeText(g, 'mph', axL.x1 - 12, axL.y0 + 54, 22, 'anchor', {color: P.gloss, align: 'right', a: intro});
  safeText(g, 'kph', axL.x0 + 18, axL.y1 - 24, 22, 'anchor', {color: P.gloss, align: 'left', a: intro});

  // Exact linear relation y = 1.609x
  if (leftLineT > 0) {
    drawGrowLine(g, axL.px(60), axL.py(60 * 1.60934), axL.px(180), axL.py(180 * 1.60934), leftLineT, P.cyan, {
      st: 3.0,
      a: 0.88,
      glow: 10,
      main: true,
    });
    g.tex(`y = 1.609\\,x`, axL.px(95), axL.py(236), 27, 'formula', {
      color: P.cyan,
      a: leftLineT,
      write: onAt(b, 954, 42),
    });
  }

  // Speed data points (softly collapsing rounding jitter onto the 1D line at f=1210)
  for (let i = 0; i < SPEED_DATA.length; i++) {
    const [mph, kph] = SPEED_DATA[i];
    const dotA = onAt(b, 470 + i * 12, 24);
    if (dotA <= 0) continue;
    const exactKph = mph * 1.60934;
    const curKph = mix(kph, exactKph, collapseT * 0.72);
    const sx = axL.px(mph);
    const sy = axL.py(curKph);
    // Tiny coral rounding tick before collapse
    if (leftLineT > 0.2) {
      g.line([sx, axL.py(kph), sx, axL.py(exactKph)], P.coral, 1.5, dotA * leftLineT * (1 - collapseT * 0.5), false, false);
    }
    drawGlowDot(g, sx, sy, 5.2, P.lightCyan, {a: dotA * 0.94, glow: 6, coreRatio: 0.3});
  }

  // d -> d - 1 formula (completes at 1266 < stableFrame 1372)
  if (collapseT > 0) {
    g.tex(`d \\longrightarrow d - 1`, lCx, 168, 28, 'formula', {
      color: P.gold,
      a: collapseT,
      write: onAt(b, 1224, 42),
    });
  }

  // ---- RIGHT PANEL: RC Helicopter Pilots (Skill x_1 vs Enjoyment x_2) ----
  const axR = createAxes2D({
    x0: 1090,
    x1: 1800,
    y0: 760,
    y1: 215,
    xRange: [0, 10],
    yRange: [0, 10],
  });

  if (rightIn > 0) {
    drawAxes2D(g, axR, {
      a: rightIn,
      xTicks: [2, 4, 6, 8, 10],
      yTicks: [2, 4, 6, 8, 10],
      gridAlpha: 0.13,
      main: true,
    });

    safeText(g, 'Skill vs Enjoyment', 1445, 118, 28, 'anchor', {color: P.purple, a: rightIn});
    safeText(g, 'Skill', axR.x1 - 54, axR.y0 + 54, 22, 'anchor', {color: P.gloss, align: 'right', a: rightIn});
    g.tex('x_1', axR.x1 - 16, axR.y0 + 54, 24, 'formula', {color: P.lightCyan, a: rightIn});
    safeText(g, 'Enjoyment', axR.x0 + 62, axR.y1 - 24, 22, 'anchor', {color: P.gloss, align: 'left', a: rightIn});
    g.tex('x_2', axR.x0 + 26, axR.y1 - 24, 24, 'formula', {color: P.lightCyan, a: rightIn});

    // Diagonal latent axis u_1 (Piloting Karma)
    if (pilotAxisT > 0) {
      const [u1x, u1y] = PILOT_PCA.u1;
      const p0: Point = [axR.px(PILOT_PCA.mx - 4.4 * u1x), axR.py(PILOT_PCA.my - 4.4 * u1y)];
      const p1: Point = [axR.px(PILOT_PCA.mx + 4.4 * u1x), axR.py(PILOT_PCA.my + 4.4 * u1y)];
      drawGrowLine(g, p0[0], p0[1], p1[0], p1[1], pilotAxisT, P.gold, {
        st: 3.2,
        a: 0.92,
        arrow: true,
        glow: 10,
        main: true,
      });
      g.tex(`\\textcolor{${P.gold}}{u_1}`, p1[0] + 22, p1[1] - 4, 28, 'formula', {a: pilotAxisT});
      safeText(g, 'Piloting Karma', axR.px(6.6), axR.py(9.15), 23, 'anchor', {
        color: P.gold,
        a: onAt(b, 2680, 36),
      });
    }

    // Pilot scatter dots + orthogonal noise ticks
    for (let i = 0; i < PILOT_DATA.length; i++) {
      const [sk, en] = PILOT_DATA[i];
      const dotA = onAt(b, 1680 + i * 11, 24);
      if (dotA <= 0) continue;
      const sx = axR.px(sk);
      const sy = axR.py(en);
      if (pilotNoiseT > 0) {
        const [u1x, u1y] = PILOT_PCA.u1;
        const dx = sk - PILOT_PCA.mx;
        const dy = en - PILOT_PCA.my;
        const proj = dx * u1x + dy * u1y;
        const fx = axR.px(PILOT_PCA.mx + proj * u1x);
        const fy = axR.py(PILOT_PCA.my + proj * u1y);
        drawGrowLine(g, sx, sy, fx, fy, pilotNoiseT, P.coral, {st: 1.8, a: 0.85});
      }
      drawGlowDot(g, sx, sy, 5.2, P.purple, {a: dotA * 0.94, glow: 7, coreRatio: 0.3});
    }
  }
}

// ===========================================================================
// S34 · Principal Axes u_1, u_2 & Dimensionality Truncation (2338f)
// Orthonormal rotation on car cloud + coordinate projection + 1000 -> 10 truncation
// ===========================================================================
function s34PrincipalAxesU1U2(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const rotT = onAt(b, 140, 120);
  const u1Glow = onAt(b, 438, 36);
  const u2Glow = onAt(b, 1044, 36);
  const slideL = onAt(b, 1490, 80);
  const projT = onAt(b, 1560, 60);
  const specIn = onAt(b, 1580, 48);
  const truncT = onAt(b, 2046, 66);

  // Left geometric stage: starts generously centered, smoothly glides left when truncation enters
  const ax = createAxes2D({
    x0: mix(320, 135, slideL),
    x1: mix(1560, 1055, slideL),
    y0: 775,
    y1: 155,
    xRange: [5, 62],
    yRange: [10, 66],
  });

  drawAxes2D(g, ax, {
    a: intro * 0.72,
    xTicks: [10, 25, 40, 55],
    yTicks: [15, 30, 45, 60],
    gridAlpha: 0.1,
    main: true,
  });

  safeText(g, 'Orthonormal Basis', 145, 96, 28, 'anchor', {color: P.gold, align: 'left', a: intro});

  // Scatter cloud (subtly dimmed when focusing on basis geometry)
  const cloudDim = mix(0.86, 0.48, projT);
  for (let i = 0; i < CAR_DATA.length; i++) {
    const d = CAR_DATA[i];
    drawGlowDot(g, ax.px(d.city), ax.py(d.hwy), 4.8, carClassColor(d.cls), {
      a: intro * cloudDim,
      glow: 4,
      coreRatio: 0.25,
    });
  }

  // Orthonormal basis centered at empirical mean, rotating from standard (0 rad) to PCA angle
  const cx = ax.px(CAR_PCA.mx);
  const cy = ax.py(CAR_PCA.my);
  const targetAng = Math.atan2(CAR_PCA.u1[1], CAR_PCA.u1[0]);
  const ang = mix(0, targetAng, rotT);
  // Note: screen Y is inverted relative to math Y
  const s1x = Math.cos(ang);
  const s1y = -Math.sin(ang);
  const s2x = -Math.sin(ang);
  const s2y = -Math.cos(ang);

  // Extended glowing span line along u_1
  if (u1Glow > 0) {
    g.line(
      [cx - s1x * 380, cy - s1y * 380, cx + s1x * 380, cy + s1y * 380],
      P.gold,
      2.0,
      u1Glow * 0.45,
      false,
      true,
      true,
    );
  }
  // Short span line along u_2
  if (u2Glow > 0) {
    g.line(
      [cx - s2x * 135, cy - s2y * 135, cx + s2x * 135, cy + s2y * 135],
      P.cyan,
      1.8,
      u2Glow * 0.45,
      false,
      false,
      true,
    );
  }

  // Right-angle square between u_1 and u_2
  drawRightAngle(g, [cx, cy], [s1x, s1y], [s2x, s2y], 18, P.white, intro * 0.82, 1.8);

  // Unit vectors u_1 (gold) and u_2 (cyan)
  const uLen = 145;
  g.line([cx, cy, cx + s1x * uLen, cy + s1y * uLen], P.gold, 4.0, intro, true, true, false, 8 + 6 * u1Glow);
  g.line([cx, cy, cx + s2x * uLen, cy + s2y * uLen], P.cyan, 3.6, intro, true, true, false, 6 + 6 * u2Glow);
  g.dot(cx, cy, 5.0, P.white, intro, false, 4);

  g.tex(`\\textcolor{${P.gold}}{u_1}`, cx + s1x * (uLen + 30), cy + s1y * (uLen + 30), 28, 'formula', {a: intro});
  g.tex(`\\textcolor{${P.cyan}}{u_2}`, cx + s2x * (uLen + 30), cy + s2y * (uLen + 30), 28, 'formula', {a: intro});

  // Sample point x decomposing into alpha_1 u_1 + alpha_2 u_2
  if (projT > 0) {
    const samplePt: readonly [number, number] = [34.5, 57.5];
    const px = ax.px(samplePt[0]);
    const py = ax.py(samplePt[1]);
    const vx = px - cx;
    const vy = py - cy;
    const a1 = vx * s1x + vy * s1y;
    const a2 = vx * s2x + vy * s2y;
    const f1x = cx + a1 * s1x;
    const f1y = cy + a1 * s1y;
    const f2x = cx + a2 * s2x;
    const f2y = cy + a2 * s2y;

    drawGrowLine(g, px, py, f1x, f1y, projT, P.gold, {st: 2.0, a: 0.82, dashed: true});
    drawGrowLine(g, px, py, f2x, f2y, projT, P.cyan, {st: 2.0, a: 0.82, dashed: true});
    drawGlowDot(g, px, py, 7.5, P.white, {a: projT, glow: 12, coreRatio: 0.4});
    g.tex('x', px + 22, py - 18, 28, 'formula', {color: P.white, a: projT});
    g.tex(`\\textcolor{${P.gold}}{\\alpha_1}`, f1x + 26, f1y + 18, 24, 'formula', {
      a: projT,
    });
    g.tex(`\\textcolor{${P.cyan}}{\\alpha_2}`, f2x - 28, f2y - 18, 24, 'formula', {
      a: projT,
    });
  }

  // Right stage: Basis expansion equation + 1000 -> 10 Truncation Spectrum
  if (specIn > 0) {
    g.tex(`x = \\sum_{j=1}^{d} \\textcolor{${P.cyan}}{\\alpha_j}\\,\\textcolor{${P.gold}}{u_j}`, 1490, 235, 36, 'formula', {
      a: specIn,
      write: onAt(b, 1776, 48), // completes 1824 < stableFrame 1987
    });

    safeText(g, 'Truncation', 1490, 350, 27, 'anchor', {
      color: P.green,
      a: Math.max(0.35 * specIn, truncT),
    });

    // 40 crisp vertical coordinate energy bars representing d = 1000 -> k = 10
    const bx0 = 1170;
    const bw = 640;
    const baseY = 675;
    const nBars = 40;
    const keepBars = 6; // represents top 10 of 1000 visually
    const step = bw / nBars;

    g.line([bx0 - 8, baseY, bx0 + bw + 8, baseY], P.axis, 2.0, specIn * 0.85, false, true);

    for (let i = 0; i < nBars; i++) {
      const barIn = onAt(b, 1600 + i * 3, 20);
      if (barIn <= 0) continue;
      const isKept = i < keepBars;
      const fullH = Math.max(10, 240 * Math.exp(-i * 0.14));
      const h = isKept ? fullH : mix(fullH, Math.max(4, fullH * 0.25), truncT);
      const x = bx0 + i * step + 2;
      const col = isKept ? P.gold : P.cyan;
      const barA = barIn * (isKept ? 0.96 : mix(0.68, 0.14, truncT));
      g.data([x, baseY - h, step - 5, h], col, barA, isKept ? 6 + 6 * truncT : 0);
    }

    // Truncation cutoff vertical line
    if (truncT > 0) {
      const cutX = bx0 + keepBars * step;
      g.line([cutX, baseY - 265, cutX, baseY + 12], P.green, 2.6, truncT, false, true, true, 8);
      g.tex(`d = 1000 \\longrightarrow k = 10`, 1490, 755, 32, 'formula', {
        color: P.green,
        a: truncT,
        write: onAt(b, 2046, 44), // starts after stableFrame 1987
      });
    }
  }
}

// ===========================================================================
// S35 · Centering to the Origin (2379f · stableFrames [1114, 2022])
// Compute empirical mean mu and rigidly slide the car scatter cloud onto (0, 0)
// ===========================================================================
function s35CenteringToOrigin(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const meanReveal = onAt(b, 888, 54);
  const arrowShow = onAt(b, 1254, 48) * offAt(b, 1680, 48);
  const slideT = onAt(b, 1446, 240);
  const zeroLock = onAt(b, 1710, 48);

  // Full 4-quadrant plane on left/center so both Quadrant I and (0, 0) sit comfortably
  const ax = createAxes2D({
    x0: 150,
    x1: 1240,
    y0: 800,
    y1: 120,
    xRange: [-34, 62],
    yRange: [-34, 64],
  });

  const ox = ax.px(0);
  const oy = ax.py(0);

  // Subtle background grid
  for (const xt of [-20, 0, 20, 40, 60]) {
    g.line([ax.px(xt), ax.y1, ax.px(xt), ax.y0], P.axis, 1.0, intro * 0.16, false, false);
  }
  for (const yt of [-20, 0, 20, 40, 60]) {
    g.line([ax.x0, ax.py(yt), ax.x1, ax.py(yt)], P.axis, 1.0, intro * 0.16, false, false);
  }

  // True origin axes through (0, 0)
  g.line([ax.x0, oy, ax.x1 + 14, oy], P.gloss, 2.4, intro * 0.9, true, true);
  g.line([ox, ax.y0, ox, ax.y1 - 14], P.gloss, 2.4, intro * 0.9, true, true);
  for (const xt of [-20, 20, 40, 60]) {
    const sx = ax.px(xt);
    g.line([sx, oy - 5, sx, oy + 5], P.gloss, 1.8, intro * 0.8);
    g.text(String(xt), sx, oy + 24, 20, 'number', {color: P.gloss, a: intro * 0.82});
  }
  for (const yt of [-20, 20, 40, 60]) {
    const sy = ax.py(yt);
    g.line([ox - 5, sy, ox + 5, sy], P.gloss, 1.8, intro * 0.8);
    g.text(String(yt), ox - 14, sy, 20, 'number', {color: P.gloss, align: 'right', a: intro * 0.82});
  }
  g.tex('(0, 0)', ox - 44, oy + 26, 22, 'formula', {color: P.gloss, a: intro * 0.85});

  // Current shifted mean coordinates
  const curMx = mix(CAR_PCA.mx, 0, slideT);
  const curMy = mix(CAR_PCA.my, 0, slideT);
  const msx = ax.px(curMx);
  const msy = ax.py(curMy);

  // Faint ghost of original mean location after slide begins
  if (slideT > 0.05) {
    const gmx = ax.px(CAR_PCA.mx);
    const gmy = ax.py(CAR_PCA.my);
    g.line([gmx, gmy, msx, msy], P.gold, 2.2, slideT * 0.55, true, false, true);
    g.tex(`-\\mu`, (gmx + msx) * 0.5 - 32, (gmy + msy) * 0.5 - 34, 26, 'formula', {
      color: P.gold,
      a: slideT * 0.85,
    });
  }

  // Position vector from origin to initial mean before sliding
  if (meanReveal > 0 && slideT < 0.95) {
    const vecA = meanReveal * (1 - slideT);
    drawGrowLine(g, ox, oy, msx, msy, meanReveal, P.gold, {
      st: 3.0,
      a: vecA * 0.9,
      arrow: true,
      glow: 8,
    });
  }

  // All car points sliding rigidly by -mu
  for (let i = 0; i < CAR_DATA.length; i++) {
    const d = CAR_DATA[i];
    const xCur = d.city - slideT * CAR_PCA.mx;
    const yCur = d.hwy - slideT * CAR_PCA.my;
    const sx = ax.px(xCur);
    const sy = ax.py(yCur);

    // Subtle per-point -mu displacement preview arrows
    if (arrowShow > 0 && i % 5 === 0) {
      const tx = ax.px(d.city - CAR_PCA.mx);
      const ty = ax.py(d.hwy - CAR_PCA.my);
      drawGrowLine(g, sx, sy, tx, ty, arrowShow, P.gold, {
        st: 1.5,
        a: arrowShow * 0.45,
        arrow: true,
        dashed: true,
      });
    }

    drawGlowDot(g, sx, sy, 5.4, carClassColor(d.cls), {
      a: intro * 0.92,
      glow: 6,
      coreRatio: 0.3,
      main: i % 6 === 0,
    });
  }

  // Glowing empirical mean crosshair gliding smoothly onto (0, 0)
  if (meanReveal > 0) {
    const [aGold, aGreen] = crossfade(zeroLock);
    const crossCol = aGreen > 0.5 ? P.green : P.gold;
    // Smooth dual-layer color crossfade
    if (aGold > 0.01) {
      drawRing(g, msx, msy, 14, P.gold, {st: 2.6, a: meanReveal * aGold, glow: 10});
      g.line([msx - 22, msy, msx + 22, msy], P.gold, 2.2, meanReveal * aGold);
      g.line([msx, msy - 22, msx, msy + 22], P.gold, 2.2, meanReveal * aGold);
    }
    if (aGreen > 0.01) {
      drawRing(g, msx, msy, 16, P.green, {st: 3.0, a: meanReveal * aGreen, glow: 14});
      g.line([msx - 24, msy, msx + 24, msy], P.green, 2.4, meanReveal * aGreen);
      g.line([msx, msy - 24, msx, msy + 24], P.green, 2.4, meanReveal * aGreen);
    }
    g.tex(`\\mu`, msx + 28, msy - 22, 28, 'formula', {color: crossCol, a: meanReveal * (1 - zeroLock * 0.7)});
  }

  // Right derivation column (clean floating math, zero cards)
  safeText(g, 'Empirical Mean', 1565, 195, 26, 'anchor', {color: P.gold, a: meanReveal});
  if (meanReveal > 0) {
    g.tex(`\\textcolor{${P.gold}}{\\mu} = \\frac{1}{n}\\sum_{i=1}^{n} x^{(i)}`, 1565, 275, 36, 'formula', {
      a: meanReveal,
      write: onAt(b, 948, 48), // completes 996 < stableFrame 1114
    });
  }

  const shiftEqA = onAt(b, 1245, 36);
  if (shiftEqA > 0) {
    safeText(g, 'Zero-Mean Shift', 1565, 415, 26, 'anchor', {color: P.cyan, a: shiftEqA});
    g.tex(`x^{(i)} \\leftarrow x^{(i)} - \\textcolor{${P.gold}}{\\mu}`, 1565, 490, 36, 'formula', {
      color: P.white,
      a: shiftEqA,
      write: onAt(b, 1254, 42), // completes 1296 < stableFrame 2022
    });
  }

  if (zeroLock > 0) {
    g.tex(`\\frac{1}{n}\\sum_{i=1}^{n} x^{(i)} = \\textcolor{${P.green}}{0}`, 1565, 655, 36, 'formula', {
      a: zeroLock,
      write: onAt(b, 1764, 44), // completes 1808 < stableFrame 2022
    });
  }
}

// ===========================================================================
// S36 · Question #3: Uncentered PCA Direction (2459f + 180f hold, kind='question')
// Keep (880..1040, 770..885) 100% CLEAN for automatic #FFD43B countdown ring!
// Freeze all motion before f=2420 so 60-frame static-shimmer = 0 during hold!
// ===========================================================================
function s36UncenteredPcaQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const cloudIn = onAt(b, 330, 54);
  const objIn = onAt(b, 1540, 42);
  const candIn = onAt(b, 1980, 48);

  // Upper-left coordinate plane strictly above y=725 (leaving bottom center 100% pristine!)
  const ax = createAxes2D({
    x0: 150,
    x1: 1135,
    y0: 715,
    y1: 135,
    xRange: [-10, 72],
    yRange: [-16, 72],
  });

  const ox = ax.px(0);
  const oy = ax.py(0);

  // Clean coordinate grid and origin axes
  for (const t of [0, 20, 40, 60]) {
    g.line([ax.px(t), ax.y1, ax.px(t), ax.y0], P.axis, 1.0, intro * 0.14);
    g.line([ax.x0, ax.py(t), ax.x1, ax.py(t)], P.axis, 1.0, intro * 0.14);
  }
  g.line([ax.x0, oy, ax.x1 + 14, oy], P.gloss, 2.3, intro * 0.9, true, true);
  g.line([ox, ax.y0, ox, ax.y1 - 14], P.gloss, 2.3, intro * 0.9, true, true);
  for (const t of [20, 40, 60]) {
    g.line([ax.px(t), oy - 5, ax.px(t), oy + 5], P.gloss, 1.8, intro * 0.8);
    g.text(String(t), ax.px(t), oy + 24, 20, 'number', {color: P.gloss, a: intro * 0.82});
    g.line([ox - 5, ax.py(t), ox + 5, ax.py(t)], P.gloss, 1.8, intro * 0.8);
    g.text(String(t), ox - 14, ax.py(t), 20, 'number', {color: P.gloss, align: 'right', a: intro * 0.82});
  }
  g.tex('(0, 0)', ox - 42, oy + 26, 21, 'formula', {color: P.gloss, a: intro * 0.85});

  safeText(g, 'Uncentered Cloud', 175, 92, 27, 'anchor', {color: P.lightCyan, align: 'left', a: intro});

  // Mean marker at (50, 50)
  const mx = ax.px(UNCENTERED_PCA.mx);
  const my = ax.py(UNCENTERED_PCA.my);

  // Sweeping unit vector u pivoting around origin (freezes cleanly at f=2360!)
  const sweepT = clamp((b.frame - 1320) / 960);
  const sweepA = onAt(b, 1300, 36) * offAt(b, 2260, 60);
  if (sweepA > 0) {
    // Sweeps smoothly across angles from -18 deg to +68 deg, strictly clipped inside plot bounds
    const theta = -0.32 + 1.48 * ease(sweepT);
    const ux = Math.cos(theta);
    const uy = Math.sin(theta);
    const maxPosT = Math.min(
      ux > 1e-4 ? 70 / ux : 999,
      uy > 1e-4 ? 70 / uy : uy < -1e-4 ? -14 / uy : 999,
    );
    const maxNegT = Math.min(
      ux > 1e-4 ? 9 / ux : 999,
      uy > 1e-4 ? 14 / uy : uy < -1e-4 ? -70 / uy : 999,
    );
    const pNeg: Point = [ax.px(-Math.min(6, maxNegT) * ux), ax.py(-Math.min(6, maxNegT) * uy)];
    const pPos: Point = [ax.px(Math.min(72, maxPosT) * ux), ax.py(Math.min(72, maxPosT) * uy)];
    g.line([pNeg[0], pNeg[1], pPos[0], pPos[1]], P.gold, 2.0, sweepA * 0.55, false, false, true);
    const vecT = Math.min(16, maxPosT);
    g.line([ox, oy, ax.px(vecT * ux), ax.py(vecT * uy)], P.gold, 3.4, sweepA * 0.92, true, false, false, 8);

    // Live projected footprints along the sweeping line
    for (let i = 0; i < UNCENTERED_CLOUD.length; i += 2) {
      const [x, y] = UNCENTERED_CLOUD[i];
      const dot = x * ux + y * uy;
      const fx = ax.px(dot * ux);
      const fy = ax.py(dot * uy);
      if (fx >= ax.x0 && fx <= ax.x1 && fy >= ax.y1 && fy <= ax.y0) {
        g.line([ax.px(x), ax.py(y), fx, fy], P.axis, 1.0, sweepA * 0.35, false, false, true);
        g.dot(fx, fy, 3.4, P.gold, sweepA * 0.78, false, 4);
      }
    }
  }

  // Two candidate directions frozen cleanly for the Socratic question hold!
  if (candIn > 0) {
    // Candidate A: parallel to cloud's internal spread (cyan dashed arrow through origin, clipped inside y >= -14)
    const [sx1, sy1] = UNCENTERED_PCA.u1; // ~(-31 deg)
    const aLen = Math.min(24, sy1 < -1e-4 ? -14.0 / sy1 : 24);
    const aTipX = ax.px(aLen * sx1);
    const aTipY = ax.py(aLen * sy1);
    g.line([ox, oy, aTipX, aTipY], P.cyan, 3.6, candIn, true, true, false, 8);
    // Parallel reference line through cloud center showing A matches cloud spread
    g.line(
      [ax.px(UNCENTERED_PCA.mx - 18 * sx1), ax.py(UNCENTERED_PCA.my - 18 * sy1),
       ax.px(UNCENTERED_PCA.mx + 18 * sx1), ax.py(UNCENTERED_PCA.my + 18 * sy1)],
      P.cyan,
      1.8,
      candIn * 0.55,
      false,
      false,
      true,
    );
    safeText(g, 'A', aTipX + 20, aTipY - 12, 26, 'anchor', {color: P.cyan, a: candIn, weight: 700});

    // Candidate B: pointing straight from (0, 0) toward cluster mean mu (coral dashed arrow)
    const rLen = Math.hypot(UNCENTERED_PCA.mx, UNCENTERED_PCA.my) || 1;
    const bx = UNCENTERED_PCA.mx / rLen;
    const by = UNCENTERED_PCA.my / rLen;
    const bTipX = ax.px(26 * bx);
    const bTipY = ax.py(26 * by);
    g.line([ox, oy, mx, my], P.coral, 2.2, candIn * 0.52, false, true, true);
    g.line([ox, oy, bTipX, bTipY], P.coral, 3.6, candIn, true, true, false, 8);
    safeText(g, 'B', bTipX - 24, bTipY - 18, 26, 'anchor', {color: P.coral, a: candIn, weight: 700});

    // Question mark near origin pivot (well clear of bottom-center countdown ring)
    safeText(g, '?', ox + 46, oy - 72, 34, 'question', {color: P.gold, a: candIn, weight: 700});
  }

  // Uncentered elongated cloud floating far out around (50, 50)
  if (cloudIn > 0) {
    for (let i = 0; i < UNCENTERED_CLOUD.length; i++) {
      const [x, y] = UNCENTERED_CLOUD[i];
      const da = onAt(b, 350 + i * 5, 22);
      if (da <= 0) continue;
      drawGlowDot(g, ax.px(x), ax.py(y), 5.2, P.lightCyan, {
        a: da * 0.94,
        glow: 6,
        coreRatio: 0.3,
        main: i % 4 === 0,
      });
    }
    const muA = onAt(b, 680, 36);
    if (muA > 0) {
      drawRing(g, mx, my, 12, P.gold, {st: 2.4, a: muA, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\mu} \\approx (50, 50)`, mx + 26, my - 56, 23, 'formula', {
        a: muA,
      });
    }
  }

  // Right panel: objective equation + clean candidate choice legend (strictly y <= 670!)
  if (objIn > 0) {
    g.tex(`\\max_{\\|u\\|_2 = 1}\\; \\frac{1}{n}\\sum_{i=1}^{n} \\bigl(u^T x^{(i)}\\bigr)^2`, 1520, 270, 34, 'formula', {
      color: P.white,
      a: objIn,
      write: onAt(b, 1560, 48), // completes 1608 < stableFrame 2090
    });
  }

  if (candIn > 0) {
    // Option A row (y = 430)
    g.line([1265, 430, 1320, 430], P.cyan, 3.6, candIn, true, false, false, 6);
    safeText(g, 'A: Along cloud spread', 1340, 430, 25, 'anchor', {
      color: P.cyan,
      align: 'left',
      a: candIn,
    });

    // Option B row (y = 520)
    g.line([1265, 520, 1320, 520], P.coral, 3.6, candIn, true, false, false, 6);
    safeText(g, 'B: Toward cluster mean', 1340, 520, 25, 'anchor', {
      color: P.coral,
      align: 'left',
      a: candIn,
    });

    // Clean prompt anchor (y = 625, leaving y = 730..885 completely empty!)
    g.tex(`\\textcolor{${P.gold}}{u_1} = \\;?`, 1520, 625, 36, 'formula', {
      a: candIn,
    });
  }
}

// ===========================================================================
// S37 · Centering & Scaling Pitfalls (2482f · stableFrames [1138, 2110])
// Left: Mean Bias Trap reveal -> centered recovery; Right: 5280x feet distortion -> sigma_j fix
// ===========================================================================
function s37CenteringAndScalingPitfalls(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const trapSnap = onAt(b, 80, 48);
  const centerFix = onAt(b, 470, 80);
  const rightIn = onAt(b, 670, 48);
  const stretchT = onAt(b, 960, 140);
  const normT = onAt(b, 1460, 140);
  const caveatsA = onAt(b, 2020, 48);

  // Subtle vertical divider
  if (rightIn > 0) {
    g.line([940, 130, 940, 825], P.axis, 1.2, rightIn * 0.4, false, false, true);
  }

  // ---- LEFT STAGE: Mean Bias Trap Reveal ----
  const axL = createAxes2D({
    x0: 115,
    x1: 865,
    y0: 660,
    y1: 165,
    xRange: [-24, 72],
    yRange: [-24, 72],
  });
  const oxL = axL.px(0);
  const oyL = axL.py(0);

  g.line([axL.x0, oyL, axL.x1 + 12, oyL], P.gloss, 2.2, intro * 0.85, true, true);
  g.line([oxL, axL.y0, oxL, axL.y1 - 12], P.gloss, 2.2, intro * 0.85, true, true);
  safeText(g, 'Mean Bias Trap', 490, 108, 28, 'anchor', {color: P.coral, a: intro});

  const mxL = axL.px(UNCENTERED_PCA.mx);
  const myL = axL.py(UNCENTERED_PCA.my);

  // Uncentered cloud + hijacked coral arrow pointing from (0,0) to mu
  for (let i = 0; i < UNCENTERED_CLOUD.length; i++) {
    const [x, y] = UNCENTERED_CLOUD[i];
    drawGlowDot(g, axL.px(x), axL.py(y), 4.6, P.lightCyan, {
      a: intro * (1 - 0.55 * centerFix),
      glow: 4,
      coreRatio: 0.25,
    });
    // Centered ghost cloud sliding cleanly to origin
    if (centerFix > 0) {
      const cx = mix(x, x - UNCENTERED_PCA.mx, centerFix);
      const cy = mix(y, y - UNCENTERED_PCA.my, centerFix);
      drawGlowDot(g, axL.px(cx), axL.py(cy), 4.8, P.green, {
        a: centerFix * 0.88,
        glow: 6,
        coreRatio: 0.3,
      });
    }
  }

  // Dominant coral arrow from origin straight to mu
  if (trapSnap > 0) {
    drawGrowLine(g, oxL, oyL, mxL, myL, trapSnap, P.coral, {
      st: 4.2,
      a: 0.95 * (1 - 0.35 * centerFix),
      arrow: true,
      glow: 12,
      main: true,
    });
    g.tex(`\\textcolor{${P.coral}}{u_1 \\parallel \\mu}`, (oxL + mxL) * 0.5 - 64, (oyL + myL) * 0.5 - 24, 26, 'formula', {
      a: trapSnap,
    });
  }

  // True emerald axis once centered at origin
  if (centerFix > 0.4) {
    const ea = ease((centerFix - 0.4) / 0.6);
    const [u1x, u1y] = UNCENTERED_PCA.u1;
    g.line(
      [axL.px(-16 * u1x), axL.py(-16 * u1y), axL.px(16 * u1x), axL.py(16 * u1y)],
      P.green,
      3.4,
      ea,
      true,
      false,
      false,
      8,
    );
  }

  // Bottom-left minimalist exception icons (Speech mu=0 & Pixels 0-255, zero boxes!)
  if (caveatsA > 0) {
    // Zero-mean speech wave
    const wave: Point[] = [];
    for (let k = 0; k <= 28; k++) {
      const u = k / 28;
      const wx = 145 + u * 160;
      const env = Math.sin(u * Math.PI);
      const wy = 775 + Math.sin(u * Math.PI * 6) * 20 * env;
      wave.push([wx, wy]);
    }
    g.line([140, 775, 310, 775], P.axis, 1.2, caveatsA * 0.6, false, false, true);
    g.path(wave, P.cyan, 2.2, caveatsA, false, false, 4);
    safeText(g, 'Speech', 225, 822, 21, 'anchor', {color: P.cyan, a: caveatsA});
    g.tex('\\mu = 0', 225, 735, 22, 'formula', {color: P.gloss, a: caveatsA});

    // Uniform 0-255 pixel strip
    const shades = [P.axis, P.blue, P.lightCyan, P.gloss, P.white];
    for (let k = 0; k < shades.length; k++) {
      g.data([560 + k * 34, 755, 30, 36], shades[k], caveatsA * (0.35 + 0.16 * k));
    }
    safeText(g, 'Pixels: 0-255', 645, 822, 21, 'anchor', {color: P.gloss, a: caveatsA});
  }

  // ---- RIGHT STAGE: 5280x Scale Distortion vs Unit Normalization ----
  if (rightIn > 0) {
    const axR = createAxes2D({
      x0: 1025,
      x1: 1835,
      y0: 660,
      y1: 185,
      xRange: [-3.5, 3.5],
      yRange: [-3.2, 3.2],
    });
    const oxR = axR.px(0);
    const oyR = axR.py(0);

    // Smooth distortion factor: 0 (balanced) -> 1 (flattened razor-thin by 5280x) -> 0 (unit-normalized)
    const distort = stretchT * (1 - normT);

    g.line([axR.x0, oyR, axR.x1 + 12, oyR], P.gloss, 2.2, rightIn * 0.85, true, true);
    g.line([oxR, axR.y0, oxR, axR.y1 - 12], P.gloss, 2.2, rightIn * 0.85, true, true);

    safeText(g, 'Unit Normalization', 1430, 108, 28, 'anchor', {color: P.green, a: rightIn});

    // Unit-variance reference circle appearing when normalized by sigma_j
    if (normT > 0.1) {
      drawRing(g, oxR, oyR, 118, P.green, {st: 2.0, a: normT * 0.58, glow: 8});
      g.tex('\\sigma_j = 1', oxR - 135, oyR - 108, 24, 'formula', {color: P.green, a: normT});
    }

    // Centered car cloud dynamically squashing vertically as X scales to feet (5280x)
    const yScale = mix(1.0, 0.08, distort);
    const xScale = mix(1.0, 1.48, distort);
    for (let i = 0; i < CAR_DATA.length; i++) {
      const d = CAR_DATA[i];
      const zx = (d.city - CAR_PCA.mx) / CAR_PCA.stdX;
      const zy = (d.hwy - CAR_PCA.my) / CAR_PCA.stdY;
      const sx = axR.px(zx * 1.32 * xScale);
      const sy = axR.py(zy * 1.25 * yScale);
      drawGlowDot(g, sx, sy, 4.8, carClassColor(d.cls), {
        a: rightIn * 0.9,
        glow: 5,
        coreRatio: 0.28,
        main: i % 5 === 0,
      });
    }

    // PCA axis vector hijacked horizontally (coral) during distortion, restored diagonally (gold) on normalization
    const hijackedAng = mix(0.76, 0.03, distort);
    const ux = Math.cos(hijackedAng);
    const uy = -Math.sin(hijackedAng);
    const [aGold, aCoral] = crossfade(distort);
    if (aGold > 0.01) {
      g.line([oxR - ux * 240, oyR - uy * 240, oxR + ux * 240, oyR + uy * 240], P.gold, 3.6, rightIn * aGold, true, true, false, 10);
    }
    if (aCoral > 0.01) {
      g.line([oxR - ux * 310, oyR - uy * 310, oxR + ux * 310, oyR + uy * 310], P.coral, 4.0, rightIn * aCoral, true, true, false, 12);
    }

    // 5280x scale distortion callout (fades smoothly as normalization takes over)
    const multA = onAt(b, 1155, 36) * (1 - normT);
    if (multA > 0) {
      g.tex(`\\textcolor{${P.coral}}{5280\\times}\\;\\text{ft/gal}`, 1430, 235, 30, 'formula', {
        a: multA,
        write: onAt(b, 1160, 42), // starts after stableFrame 1138, ends 1202 < 2110
      });
    }

    // Standardization equation below right plot
    if (normT > 0) {
      g.tex(`x_j^{(i)} \\leftarrow \\frac{x_j^{(i)} - \\mu_j}{\\textcolor{${P.green}}{\\sigma_j}}`, 1430, 772, 36, 'formula', {
        a: normT,
        write: onAt(b, 1520, 48), // completes 1568 < stableFrame 2110
      });
    }
  }
}

// ===========================================================================
// S38 · Closest Point on a Line (2437f · stableFrames [1156, 2071])
// Geometric proof + 3-line calculus derivation snapping bead alpha*u_1 to orthogonal foot
// ===========================================================================
function s38ClosestPointOnLine(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const lineT = onAt(b, 438, 60);
  const pointIn = onAt(b, 852, 42);
  const slideIn = onAt(b, 990, 42);
  const snapLock = onAt(b, 2226, 48);

  safeText(g, 'Closest Point', 110, 96, 28, 'anchor', {color: P.gold, align: 'left', a: intro});

  // Left geometric proof stage (x in 110..950, y in 160..790)
  const ox = 250;
  const oy = 680;
  const theta = -0.40; // ~+23 deg upward right in screen space (y down)
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);

  // Subtle origin coordinate hint
  g.line([130, oy, 920, oy], P.axis, 1.3, intro * 0.35);
  g.line([ox, 775, ox, 165], P.axis, 1.3, intro * 0.35);

  // Infinite line {t u_1 : t in R}
  if (lineT > 0) {
    drawGrowLine(g, ox - ux * 130, oy - uy * 130, ox + ux * 680, oy + uy * 680, lineT, P.gold, {
      st: 2.2,
      a: 0.52,
      main: true,
    });
    // Unit vector u_1 (length 150px)
    drawGrowLine(g, ox, oy, ox + ux * 150, oy + uy * 150, lineT, P.gold, {
      st: 4.0,
      a: 0.96,
      arrow: true,
      glow: 10,
      main: true,
    });
    g.tex(`\\textcolor{${P.gold}}{u_1}`, ox + ux * 155 + 8, oy + uy * 155 + 26, 28, 'formula', {a: lineT});
    g.tex(`\\|u_1\\|_2 = 1`, ox + 65, oy + 46, 24, 'formula', {color: P.gloss, a: lineT * 0.88});
  }

  // Data point x floating above the line
  const px = 545;
  const py = 260;
  const vx = px - ox;
  const vy = py - oy;
  const alphaStar = vx * ux + vy * uy; // exact orthogonal projection length in px
  const footX = ox + alphaStar * ux;
  const footY = oy + alphaStar * uy;

  if (pointIn > 0) {
    drawGrowLine(g, ox, oy, px, py, pointIn, P.white, {
      st: 2.8,
      a: 0.85,
      arrow: true,
      glow: 4,
      main: true,
    });
    drawGlowDot(g, px, py, 8.0, P.white, {a: pointIn, glow: 12, coreRatio: 0.45, main: true});
    g.tex('x', px - 22, py - 24, 30, 'formula', {color: P.white, a: pointIn});
  }

  // Sliding candidate bead alpha*u_1 -> snaps onto exact orthogonal foot alpha* = u_1^T x
  if (slideIn > 0) {
    const glideU = clamp((b.frame - 1010) / 1180);
    // Smooth exploration curve: starts left of optimum, glides past right, settles cleanly to alphaStar
    const offset =
      (1 - snapLock) * (Math.sin(glideU * Math.PI * 2.1 - 0.8) * 185 * (1 - 0.35 * glideU));
    const curAlpha = alphaStar + offset;
    const bx = ox + curAlpha * ux;
    const by = oy + curAlpha * uy;

    // Projection segment from O to alpha*u_1
    const [aCyan, aGreen] = crossfade(snapLock);
    if (aCyan > 0.01) {
      g.line([ox, oy, bx, by], P.cyan, 4.2, slideIn * aCyan, false, true, false, 8);
    }
    if (aGreen > 0.01) {
      g.line([ox, oy, bx, by], P.green, 4.6, slideIn * aGreen, false, true, false, 12);
    }

    // Taut elastic distance segment ||x - alpha u_1||_2
    g.line([px, py, bx, by], P.coral, 3.2, slideIn * 0.94, false, true, false, 8);

    // Candidate bead
    drawGlowDot(g, bx, by, 7.5, aGreen > 0.5 ? P.green : P.cyan, {
      a: slideIn,
      glow: 10,
      coreRatio: 0.35,
    });
    if (aCyan > 0.01) {
      g.tex(`\\textcolor{${P.cyan}}{\\alpha u_1}`, bx + 18, by + 36, 26, 'formula', {a: slideIn * aCyan});
    }
    if (aGreen > 0.01) {
      g.tex(`\\textcolor{${P.green}}{\\alpha^* u_1}`, bx + 18, by + 36, 26, 'formula', {a: slideIn * aGreen});
    }

    // Distance label near midpoint of elastic segment
    const midX = (px + bx) * 0.5;
    const midY = (py + by) * 0.5;
    g.tex(`\\|x - \\alpha u_1\\|_2`, midX + 94, midY - 10, 24, 'formula', {
      color: P.coral,
      a: slideIn * (1 - 0.3 * snapLock),
    });

    // Crisp right-angle square snapping in at the orthogonal foot!
    if (snapLock > 0.1) {
      const rx = px - footX;
      const ry = py - footY;
      drawRightAngle(g, [footX, footY], [-ux, -uy], [rx, ry], 22, P.gold, snapLock, 2.4);
    }
  }

  // Origin dot
  g.dot(ox, oy, 5.0, P.white, intro, false, 4);

  // ---- RIGHT CALCULUS DERIVATION + LIVE QUADRATIC PARABOLA f(alpha) ----
  const colX = 1445;
  const eq1A = onAt(b, 1005, 36);
  const eq2A = onAt(b, 1465, 36);
  const eq3A = onAt(b, 2105, 36);
  const eq4A = onAt(b, 2230, 36);

  if (eq1A > 0) {
    g.tex(`\\min_{\\alpha \\in \\mathbb{R}}\\; \\bigl\\|x - \\textcolor{${P.cyan}}{\\alpha}\\,\\textcolor{${P.gold}}{u_1}\\bigr\\|_2^2`, colX, 160, 34, 'formula', {
      a: eq1A,
      write: onAt(b, 1020, 45), // completes 1065 < stableFrame 1156
    });
  }

  if (eq2A > 0) {
    g.tex(`= \\|x\\|_2^2 + \\textcolor{${P.cyan}}{\\alpha}^2 \\underbrace{\\|\\textcolor{${P.gold}}{u_1}\\|_2^2}_{=\\,1} - 2\\textcolor{${P.cyan}}{\\alpha}\\,\\textcolor{${P.gold}}{u_1}^T x`, colX, 285, 29, 'formula', {
      a: eq2A,
      write: onAt(b, 1480, 54), // completes 1534 < stableFrame 2071
    });
  }

  if (eq3A > 0) {
    g.tex(`\\frac{\\partial}{\\partial \\alpha} = 2\\textcolor{${P.cyan}}{\\alpha} - 2\\,\\textcolor{${P.gold}}{u_1}^T x = 0`, colX, 415, 31, 'formula', {
      a: eq3A,
      write: onAt(b, 2120, 42), // starts cleanly after stableFrame 2071
    });
  }

  if (eq4A > 0) {
    g.tex(`\\textcolor{${P.green}}{\\alpha^*} = \\textcolor{${P.gold}}{u_1}^T x`, colX, 515, 38, 'formula', {
      a: eq4A,
      write: onAt(b, 2240, 42),
      glow: 10,
    });
    drawGrowLine(g, colX - 130, 550, colX + 130, 550, eq4A, P.green, {st: 2.6, a: 0.9, glow: 8});
  }

  // Live quadratic loss curve f(alpha) = ||x - alpha u_1||_2^2 coupled to sliding bead!
  if (slideIn > 0) {
    const glideU = clamp((b.frame - 1010) / 1180);
    const offset =
      (1 - snapLock) * (Math.sin(glideU * Math.PI * 2.1 - 0.8) * 185 * (1 - 0.35 * glideU));
    const normOff = offset / 185; // in [-1, 1]

    const pAx = createAxes2D({
      x0: 1125,
      x1: 1765,
      y0: 785,
      y1: 595,
      xRange: [-1.25, 1.25],
      yRange: [0, 1.65],
    });
    drawAxes2D(g, pAx, {
      a: slideIn * 0.78,
      gridAlpha: 0,
      axisColor: P.axis,
      main: true,
    });
    drawCurve2D(g, pAx, (z) => 0.36 + 0.95 * z * z, {
      color: P.coral,
      st: 3.0,
      a: slideIn * 0.9,
      glow: 6,
      main: true,
    });
    const dotX = pAx.px(normOff);
    const dotY = pAx.py(0.36 + 0.95 * normOff * normOff);
    // Horizontal zero-slope tangent flashing at vertex when snapped!
    if (snapLock > 0.1) {
      const minY = pAx.py(0.36);
      g.line([pAx.px(-0.6), minY, pAx.px(0.6), minY], P.green, 2.4, snapLock * 0.92, false, false, true, 6);
    }
    drawGlowDot(g, dotX, dotY, 6.8, snapLock > 0.5 ? P.green : P.cyan, {
      a: slideIn,
      glow: 10,
      coreRatio: 0.35,
    });
    g.tex(`\\alpha`, pAx.x1 + 38, pAx.y0, 22, 'formula', {color: P.gloss, a: slideIn * 0.9});
    g.tex(`\\alpha^*`, pAx.px(0), pAx.y0 + 28, 22, 'formula', {
      color: P.green,
      a: Math.max(0.45 * slideIn, snapLock),
    });
    safeText(g, 'Orthogonal Foot', colX, 846, 23, 'anchor', {
      color: P.green,
      align: 'center',
      a: Math.max(0.35 * slideIn, eq4A),
    });
  }
}

// ===========================================================================
// S39 · k-Dimensional Subspace Projection & Residuals (2527f · stableFrames [1174, 2148])
// cinema3d.ts 3D perspective stage: u_1, u_2 spanning translucent plane + coral residual drops
// ===========================================================================
function s39SubspaceProjectionAndResiduals(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const planeGrow = onAt(b, 660, 72);
  const cloudDrop = onAt(b, 1086, 80);
  const eq1A = onAt(b, 1090, 36);
  const eq2A = onAt(b, 1505, 36);
  const eq3A = onAt(b, 1965, 36);
  const eq4A = onAt(b, 2265, 36);

  safeText(g, 'k-Dim Subspace', 100, 96, 28, 'anchor', {color: P.cyan, align: 'left', a: intro});

  // 3D perspective camera on left/center with slow majestic monotonic yaw orbit
  const yaw = -0.80 + 0.50 * (b.frame / 2527);
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.0,
    cx: 595,
    cy: 485,
    scale: 920,
  });

  // Reference 3D axes
  drawAxes3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-1.8, 1.8],
    zRange: [-1.2, 1.6],
    origin: [0, 0, 0],
    ticks: 4,
    color: P.axis,
    a: intro * 0.42,
    st: 1.4,
    main: true,
  });

  // Translucent cyan 2D subspace plane spanned by u_1, u_2
  if (planeGrow > 0) {
    const extY = mix(0.05, 1.75, planeGrow);
    drawSurface3D(
      g,
      cam,
      (u, v) => [u, v, 0],
      [-2.1, 2.1],
      [-extY, extY],
      {
        nu: 6,
        nv: 5,
        color: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.7,
        a: planeGrow * 0.17,
        shadeStrength: 0.25,
        main: true,
      },
    );
    drawGrid3D(g, cam, {
      xRange: [-2.1, 2.1],
      yRange: [-extY, extY],
      z: 0,
      stepX: 1.05,
      stepY: Math.max(0.4, extY * 0.5),
      color: P.blue,
      borderColor: P.cyan,
      a: planeGrow * 0.28,
      borderAlpha: planeGrow * 0.82,
      st: 1.2,
      main: true,
    });
  }

  // Orthonormal basis arrows u_1 (gold) and u_2 (cyan) + 3D right-angle bracket
  drawArrow3D(g, cam, [0, 0, 0], [1.85, 0, 0], P.gold, {st: 3.6, a: intro, glow: 10, main: true});
  const pU1 = cam.project([2.05, 0, 0]);
  if (pU1.visible) {
    g.tex(`\\textcolor{${P.gold}}{u_1}`, pU1.x + 14, pU1.y, 26, 'formula', {a: intro});
  }

  if (planeGrow > 0) {
    drawArrow3D(g, cam, [0, 0, 0], [0, 1.55 * planeGrow, 0], P.cyan, {
      st: 3.4,
      a: planeGrow,
      glow: 10,
      main: true,
    });
    drawRightAngle3D(g, cam, [0, 0, 0], [1, 0, 0], [0, 1, 0], 0.28, P.white, planeGrow * 0.85, 2.0);
    const pU2 = cam.project([0, 1.75, 0]);
    if (pU2.visible) {
      g.tex(`\\textcolor{${P.cyan}}{u_2}`, pU2.x, pU2.y - 16, 26, 'formula', {a: planeGrow});
    }
  }

  // Hero point always present (starts dropping onto u_1 line, then onto 2D plane!)
  const hero = SUBSPACE_CLOUD_3D[0];
  const heroFoot: Vec3 = [hero.p[0], mix(0, hero.p[1], planeGrow), 0];
  const sHero = cam.project(hero.p);
  const sFoot = cam.project(heroFoot);
  const sOrig = cam.project([0, 0, 0]);

  if (sHero.visible && sFoot.visible && sOrig.visible) {
    // Coordinate decoupling dashed edges on the plane (u_1 and u_2 components)
    if (planeGrow > 0.35) {
      const decA = ease((planeGrow - 0.35) / 0.65) * 0.72;
      const pComp1 = cam.project([hero.p[0], 0, 0]);
      const pComp2 = cam.project([0, hero.p[1], 0]);
      if (pComp1.visible && pComp2.visible) {
        g.line([pComp1.x, pComp1.y, sFoot.x, sFoot.y], P.gold, 1.8, decA, false, false, true);
        g.line([pComp2.x, pComp2.y, sFoot.x, sFoot.y], P.cyan, 1.8, decA, false, false, true);
      }
    }
    // Emerald projected vector x_hat on the subspace
    g.line([sOrig.x, sOrig.y, sFoot.x, sFoot.y], P.green, 3.2, intro * 0.94, true, true, false, 8);
    // Crisp perpendicular coral residual stick
    g.line([sFoot.x, sFoot.y, sHero.x, sHero.y], P.coral, 3.4, intro * 0.96, false, true, false, 10);
    drawRightAngle3D(g, cam, heroFoot, [-heroFoot[0], -heroFoot[1], 0], [0, 0, 1], 0.24, P.gold, intro * 0.9, 2.0);
    drawGlowDot(g, sFoot.x, sFoot.y, 6.2, P.green, {a: intro, glow: 10, coreRatio: 0.35});
    drawGlowDot(g, sHero.x, sHero.y, 7.6, P.white, {a: intro, glow: 12, coreRatio: 0.45, main: true});
    g.tex('x', sHero.x + 20, sHero.y - 16, 26, 'formula', {color: P.white, a: intro});
    g.tex(`\\textcolor{${P.green}}{\\hat{x}}`, sFoot.x + 24, sFoot.y + 18, 26, 'formula', {a: intro});
  }

  // Remaining 3D cloud points dropping perpendicular coral sticks onto emerald footprints
  if (cloudDrop > 0) {
    for (let i = 1; i < SUBSPACE_CLOUD_3D.length; i++) {
      const pt = SUBSPACE_CLOUD_3D[i];
      const pa = onAt(b, 1086 + i * 16, 30);
      if (pa <= 0) continue;
      const sp = cam.project(pt.p);
      const sf = cam.project(pt.proj);
      if (!sp.visible || !sf.visible) continue;
      const dropY = mix(sp.y, sf.y, pa);
      const dropX = mix(sp.x, sf.x, pa);
      g.line([sp.x, sp.y, dropX, dropY], P.coral, 2.0, pa * 0.85, false, false, false, 4);
      drawGlowDot(g, sf.x, sf.y, 4.4, P.green, {a: pa * 0.92, glow: 6, coreRatio: 0.25});
      drawGlowDot(g, sp.x, sp.y, 5.2, P.lightCyan, {a: pa * 0.94, glow: 6, coreRatio: 0.3});
    }
  }

  // ---- RIGHT DERIVATION COLUMN + DECOUPLED COORDINATE METER ----
  const colX = 1485;
  if (eq1A > 0) {
    g.tex(`\\textcolor{${P.gold}}{u_i}^T \\textcolor{${P.cyan}}{u_j} = 0 \\quad (i \\neq j)`, colX, 185, 32, 'formula', {
      a: eq1A,
      write: onAt(b, 1100, 42), // completes 1142 < stableFrame 1174
    });
    // Crisp visual decoupling gauge (independent orthogonal components u_1, u_2, residual r)
    const gx = 1215;
    const gy = 765;
    const gw = 540;
    const w1 = gw * 0.42;
    const w2 = gw * 0.28;
    const wR = gw - w1 - w2;
    g.data([gx, gy, w1 - 4, 22], P.gold, eq1A * 0.9, 6);
    g.data([gx + w1, gy, w2 - 4, 22], P.cyan, eq1A * 0.9, 6);
    g.data([gx + w1 + w2, gy, wR, 22], P.coral, eq1A * 0.9, 6);
    g.tex(`\\alpha_1`, gx + w1 * 0.5, gy - 20, 21, 'formula', {color: P.gold, a: eq1A});
    g.tex(`\\alpha_2`, gx + w1 + w2 * 0.5, gy - 20, 21, 'formula', {color: P.cyan, a: eq1A});
    g.tex(`r`, gx + w1 + w2 + wR * 0.5, gy - 20, 21, 'formula', {color: P.coral, a: eq1A});
  }

  if (eq2A > 0) {
    g.tex(`\\Bigl\\|x - \\sum_{j=1}^{k}\\alpha_j u_j\\Bigr\\|_2^2 = \\|x\\|_2^2 + \\sum_{j=1}^{k}\\bigl(\\alpha_j^2 - 2\\alpha_j u_j^T x\\bigr)`, colX, 345, 24, 'formula', {
      a: eq2A,
      write: onAt(b, 1520, 48), // completes 1568 < stableFrame 2148
    });
  }

  if (eq3A > 0) {
    g.tex(`\\textcolor{${P.green}}{\\hat{x}} = \\sum_{j=1}^{k} (u_j^T x)\\,u_j`, colX, 500, 35, 'formula', {
      a: eq3A,
      write: onAt(b, 1980, 45), // completes 2025 < stableFrame 2148
    });
  }

  if (eq4A > 0) {
    g.tex(`\\textcolor{${P.coral}}{r} = x - \\textcolor{${P.green}}{\\hat{x}} \\;\\perp\\; \\mathrm{span}(u_1,\\dots,u_k)`, colX, 640, 27, 'formula', {
      a: eq4A,
      write: onAt(b, 2280, 42), // starts cleanly after stableFrame 2148
    });
    safeText(g, 'Residuals', colX, 822, 24, 'anchor', {color: P.coral, a: eq4A});
  }
}

// ===========================================================================
// S40 · Pythagorean Variance = Residual-Minimization Duality (2496f)
// Iconic 3B1B rotating right triangle + live constant-sum energy stacked bar!
// ===========================================================================
function s40VarianceEqualsResidualDuality(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const pythA = onAt(b, 805, 36);
  const sumA = onAt(b, 1325, 36);
  const dualA = onAt(b, 1725, 42);

  safeText(g, 'Pythagorean Identity', 100, 96, 28, 'anchor', {color: P.gold, align: 'left', a: intro});

  // Left centered 2D geometric stage
  const ox = 520;
  const oy = 485;
  const scale = 14.5; // px per centered MPG unit

  // Centered cloud coordinates
  const centered = CAR_DATA.map((d) => [d.city - CAR_PCA.mx, d.hwy - CAR_PCA.my] as const);
  const optAng = Math.atan2(CAR_PCA.u1[1], CAR_PCA.u1[0]);

  // Smooth continuous rotation of line u: sweeps across suboptimal angles then locks onto optimal u_1*!
  let theta: number;
  if (b.frame < 1750) {
    const u = b.frame / 1750;
    theta = optAng - 0.95 + 1.65 * ease(u) - 0.55 * ease(clamp((b.frame - 1100) / 650));
  } else {
    const lockT = ease((b.frame - 1750) / 340);
    const startAng = optAng - 0.95 + 1.65 - 0.55;
    theta = mix(startAng, optAng, lockT);
  }
  const ux = Math.cos(theta);
  const uy = Math.sin(theta);

  // Subtle origin axes
  g.line([115, oy, 940, oy], P.axis, 1.4, intro * 0.42);
  g.line([ox, 815, ox, 155], P.axis, 1.4, intro * 0.42);

  // Rotating luminous line u through origin
  const lineLen = 365;
  g.line(
    [ox - ux * lineLen, oy + uy * lineLen, ox + ux * lineLen, oy - uy * lineLen],
    P.gold,
    2.6,
    intro * 0.85,
    false,
    true,
    false,
    6,
  );
  // Unit vector arrow along u
  g.line([ox, oy, ox + ux * 110, oy - uy * 110], P.gold, 4.0, intro, true, true, false, 10);
  g.tex(`\\textcolor{${P.gold}}{u}`, ox + ux * 335 - 24, oy - uy * 335 - 18, 28, 'formula', {a: intro});

  // Compute exact total energy & projected variance across all n centered points
  let totalEnergy = 0;
  let projEnergy = 0;
  for (let i = 0; i < centered.length; i++) {
    const [cx, cy] = centered[i];
    const dot = cx * ux + cy * uy;
    totalEnergy += cx * cx + cy * cy;
    projEnergy += dot * dot;

    const px = ox + cx * scale;
    const py = oy - cy * scale;
    const fx = ox + dot * ux * scale;
    const fy = oy - dot * uy * scale;

    // Subtle per-point coral residuals + emerald projected footprints
    g.line([px, py, fx, fy], P.coral, 1.1, intro * 0.36);
    g.dot(fx, fy, 3.0, P.green, intro * 0.55, false, 2);
    g.dot(px, py, 3.6, P.lightCyan, intro * 0.52, false, 0);
  }

  // Hero point x^(i) clearly off the main diagonal so the Pythagorean right triangle stays wide and luminous!
  const hx = 21.0;
  const hy = 5.5;
  const hDot = hx * ux + hy * uy;
  const hPx = ox + hx * scale;
  const hPy = oy - hy * scale;
  const hFx = ox + hDot * ux * scale;
  const hFy = oy - hDot * uy * scale;
  const hRad = Math.hypot(hx, hy) * scale;

  // Faint constant-radius white circle proving ||x^(i)||_2 is fixed!
  drawRing(g, ox, oy, hRad, P.white, {st: 1.3, a: intro * 0.22, glow: 0, segs: 48});

  // Translucent right triangle interior
  g.poly(
    [
      [ox, oy],
      [hFx, hFy],
      [hPx, hPy],
    ],
    {fill: P.gold, a: intro * 0.9, fillAlpha: 0.1, main: true},
  );

  // Right-angle square at foot hF
  drawRightAngle(g, [hFx, hFy], [ox - hFx, oy - hFy], [hPx - hFx, hPy - hFy], 20, P.white, intro * 0.94, 2.2);

  // Three color-coded sides of the Pythagorean right triangle
  // 1) Hypotenuse: fixed white ||x^(i)||
  g.line([ox, oy, hPx, hPy], P.white, 3.6, intro, false, true, false, 6);
  // 2) Projection leg: emerald (u^T x^(i)) u
  g.line([ox, oy, hFx, hFy], P.green, 4.4, intro, false, true, false, 10);
  // 3) Residual leg: coral r^(i)
  g.line([hFx, hFy, hPx, hPy], P.coral, 4.2, intro, false, true, false, 10);

  drawGlowDot(g, ox, oy, 5.2, P.white, {a: intro, glow: 4});
  drawGlowDot(g, hFx, hFy, 6.2, P.green, {a: intro, glow: 10, coreRatio: 0.35});
  drawGlowDot(g, hPx, hPy, 7.8, P.white, {a: intro, glow: 12, coreRatio: 0.45, main: true});
  g.tex(`x^{(i)}`, hPx + 34, hPy + 6, 28, 'formula', {color: P.white, a: intro});

  // ---- RIGHT ENERGY CONSERVATION & DUALITY PANEL ----
  const rCx = 1445;

  // 1) Per-point Pythagorean Identity
  if (pythA > 0) {
    g.tex(`\\|x^{(i)}\\|_2^2 = \\textcolor{${P.green}}{\\bigl(u^T x^{(i)}\\bigr)^2} + \\textcolor{${P.coral}}{\\bigl\\|x^{(i)} - (u^T x^{(i)})u\\bigr\\|_2^2}`, rCx, 200, 27, 'formula', {
      a: pythA,
      write: onAt(b, 820, 48), // completes 868 < stableFrame 1162
    });
  }

  // 2) Live Constant-Sum Stacked Energy Bar (Projected Variance + Squared Residual = 100%)
  const barX = 1105;
  const barY = 345;
  const barW = 680;
  const barH = 62;
  const fracVar = clamp(projEnergy / Math.max(1e-6, totalEnergy));
  const varW = barW * fracVar;
  const resW = barW - varW;

  safeText(g, 'Constant Energy', rCx, 304, 24, 'anchor', {color: P.white, a: intro * 0.92});
  if (varW > 2) {
    g.gradRect([barX, barY, varW, barH], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.5,
      a: intro * 0.94,
      glow: 8,
      main: true,
    });
  }
  if (resW > 2) {
    g.gradRect([barX + varW, barY, resW, barH], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.5,
      a: intro * 0.94,
      glow: 6,
      main: true,
    });
  }
  // Crisp locked outer constant-width frame
  g.rect([barX, barY, barW, barH], P.white, 2.2, intro * 0.9, true);

  // Live percentage readouts (zero overlap: anchored at left & right ends of bar)
  const varPct = `${(fracVar * 100).toFixed(1)}%`;
  const resPct = `${((1 - fracVar) * 100).toFixed(1)}%`;
  safeText(g, `Variance ${varPct}`, barX + 6, barY + barH + 28, 22, 'number', {
    color: P.green,
    align: 'left',
    a: intro,
  });
  safeText(g, `Residual ${resPct}`, barX + barW - 6, barY + barH + 28, 22, 'number', {
    color: P.coral,
    align: 'right',
    a: intro,
  });

  // 3) Summed Energy Identity (clean without stretched underbrace)
  if (sumA > 0) {
    g.tex(`\\sum_{i=1}^{n}\\|x^{(i)}\\|_2^2 = \\textcolor{${P.green}}{\\sum_{i=1}^{n}(u^T x^{(i)})^2} + \\textcolor{${P.coral}}{\\sum_{i=1}^{n}\\|r^{(i)}\\|_2^2}`, rCx, 545, 29, 'formula', {
      a: sumA,
      write: onAt(b, 1340, 48), // completes 1388 < stableFrame 2122
    });
  }

  // 4) Grand Equivalence Climax: Max Projected Variance <=> Min Squared Residuals
  if (dualA > 0) {
    g.tex(`\\textcolor{${P.green}}{\\max_{\\|u\\|=1}\\;\\mathrm{Var}(u^T x)} \\;\\Longleftrightarrow\\; \\textcolor{${P.coral}}{\\min_{\\|u\\|=1}\\;\\mathrm{Residual}^2}`, rCx, 715, 33, 'formula', {
      a: dualA,
      write: onAt(b, 1740, 54), // completes 1794 < stableFrame 2122
      glow: 10,
    });
    drawGrowLine(g, rCx - 290, 765, rCx + 290, 765, dualA, P.gold, {st: 2.6, a: 0.85, glow: 8});
  }
}

const scenes: Record<string, Draw> = {
  s31_pca_workhorse_intro: s31PcaWorkhorseIntro,
  s32_cars_city_highway_mpg: s32CarsCityHighwayMpg,
  s33_redundant_features_and_pilots: s33RedundantFeaturesAndPilots,
  s34_principal_axes_u1_u2: s34PrincipalAxesU1U2,
  s35_centering_to_origin: s35CenteringToOrigin,
  s36_uncentered_pca_question: s36UncenteredPcaQuestion,
  s37_centering_and_scaling_pitfalls: s37CenteringAndScalingPitfalls,
  s38_closest_point_on_line: s38ClosestPointOnLine,
  s39_subspace_projection_and_residuals: s39SubspaceProjectionAndResiduals,
  s40_variance_equals_residual_duality: s40VarianceEqualsResidualDuality,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
