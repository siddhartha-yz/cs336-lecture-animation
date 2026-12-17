// Stanford CS229 Spring 2026 Lecture 11 · Act 6/6
// PCA Applications, Eigenfaces, Archival Duality Plate #3 & Unsupervised Learning Finale.
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   - 100% pure English canvas (ZERO on-screen CJK)
//   - Zero jitter locked 2D camera (ZERO idle breathing/sine wobble)
//   - Zero text clutter (no banners, no glass cards, no prose sentences)
//   - Archival 300gsm Cotton-Paper Plate #3 strictly in s57_unsupervised_duality_plate
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  offAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  AUTO_FEATURE_50,
  AUTO_FLEET_2D,
  CHECKLIST_EIGENGAP,
  DIFFUSION_PATHS_3D,
  EIGENFACES_12,
  EIGENGAP_SPECTRUM,
  EIGENSPACE_NODES_3D,
  EM_CLOUDS_2D,
  ICA_SCATTER_2D,
  MEAN_FACE_16,
  PCA_RIBBON_3D,
  PILOT_SURVEY_2D,
  PORTRAIT_16,
  PREPROC_CLOUD_3D,
  SCARCE_TRAIN_PTS,
  SIGNAL_MANIFOLD_3D,
  TARGET_NOISE_14,
  TARGET_PORTRAIT_14,
  bumpyLogLik,
  sourceWave1,
  sourceWave2,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Geometric Helpers (100% PALETTE / PAPER_INK compliant)
// ---------------------------------------------------------------------------

function drawEllipse2D(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  {
    fill,
    line,
    st = 2.2,
    a = 1,
    fillAlpha = 0.14,
    glow = 0,
    main = false,
    segs = 44,
  }: {
    fill?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    main?: boolean;
    segs?: number;
  } = {},
): void {
  if (a <= 0 || rx <= 0.5 || ry <= 0.5) return;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  g.poly(pts, {fill, line, st, a, fillAlpha, glow, main});
}

function drawBracket(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  side: 'left' | 'right',
  color: string,
  a: number,
  st = 2.4,
  lip = 12,
  main = false,
): void {
  if (a <= 0) return;
  const dx = side === 'left' ? lip : -lip;
  g.path(
    [
      [x + dx, y0],
      [x, y0],
      [x, y1],
      [x + dx, y1],
    ],
    color,
    st,
    a,
    main,
  );
}

/** Paint a procedural grayscale portrait using borderless P.white luminance tiles (100% PALETTE compliant). */
function drawPortraitMatrix(
  g: Stage,
  grid: readonly (readonly number[])[],
  x: number,
  y: number,
  size: number,
  a: number,
  {
    borderColor = P.cyan,
    stride = 1,
    main = true,
    noiseGrid,
    noiseAmt = 0,
    signed = false,
  }: {
    borderColor?: string;
    stride?: number;
    main?: boolean;
    noiseGrid?: readonly (readonly number[])[];
    noiseAmt?: number;
    signed?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const n = Math.floor(grid.length / stride);
  const cell = size / n;
  for (let r = 0; r < n; r++) {
    const gr = r * stride;
    for (let c = 0; c < n; c++) {
      const gc = c * stride;
      let val = grid[gr][gc];
      if (noiseGrid && noiseAmt > 0) {
        val = clamp(val + noiseGrid[gr][gc] * noiseAmt);
      }
      const px = x + c * cell;
      const py = y + r * cell;
      if (signed) {
        const mag = Math.min(0.95, Math.abs(val) * 1.15);
        if (mag < 0.04) continue;
        const col = val >= 0 ? P.cyan : P.coral;
        g.poly(
          [
            [px, py],
            [px + cell + 0.4, py],
            [px + cell + 0.4, py + cell + 0.4],
            [px, py + cell + 0.4],
          ],
          {fill: col, a: a * mag, fillAlpha: 1, main: false},
        );
      } else {
        const lum = clamp(val);
        if (lum < 0.04) continue;
        g.poly(
          [
            [px, py],
            [px + cell + 0.4, py],
            [px + cell + 0.4, py + cell + 0.4],
            [px, py + cell + 0.4],
          ],
          {fill: P.white, a: a * lum, fillAlpha: 1, main: false},
        );
      }
    }
  }
  g.rect([x, y, size, size], borderColor, 2.2, a * 0.92, main);
}

function drawProjPoint3D(
  g: Stage,
  cam: Cam3D,
  p: Vec3,
  r: number,
  color: string,
  a: number,
  glow = 8,
  main = false,
): void {
  if (a <= 0) return;
  const pr = cam.project(p);
  if (!pr.visible || pr.y > 876 || pr.y < 36 || pr.x < 36 || pr.x > 1884) return;
  const scaleR = r * clamp(4.8 / Math.max(2.2, pr.depth));
  drawGlowDot(g, pr.x, pr.y, Math.max(2.6, scaleR), color, {a, glow, main});
}

// ===========================================================================
// s51: Compression & 2D Visualization (2787f, stableFrames: [1282, 2369])
// ===========================================================================
function s51_compression_and_visualization(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  const tComp = onAt(b, 534, 60);
  const tVecX = onAt(b, 760, 48);
  const tFunnel = onAt(b, 920, 72);
  const tVecY = onAt(b, 1020, 52);
  const tWriteY = onAt(b, 980, 48); // done at 1028 << 1282
  const tVis = onAt(b, 1506, 60);
  const tFleet = onAt(b, 1960, 320); // settles at 2280 << 2369
  const tClusters = onAt(b, 2310, 48); // done at 2358 < 2369
  const tOutliers = onAt(b, 2590, 48);

  // --- LEFT WING: 50D Vector -> U_k^T Compression -> 2D Vector ---
  safeText(g, 'Compression', 415, 78, 28, 'anchor', {
    color: P.cyan,
    a: intro * 0.95,
    weight: 700,
  });

  // 50-bar feature vector x^(i) in R^50 (x: 112..252, y: 148..752)
  const vx = 118;
  const vy0 = 152;
  const vh = 592;
  const rowH = vh / 50;
  const scanRow = clamp((b.frame - 540) / 560) * 49;

  drawBracket(g, vx - 14, vy0 - 6, vy0 + vh + 6, 'left', P.cyan, intro * 0.92, 2.5, 14, true);
  drawBracket(g, vx + 132, vy0 - 6, vy0 + vh + 6, 'right', P.cyan, intro * 0.92, 2.5, 14, true);

  for (let i = 0; i < 50; i++) {
    const val = AUTO_FEATURE_50[i];
    const barW = 114 * val;
    const by = vy0 + i * rowH + 1.5;
    const hi = tComp > 0 ? Math.exp(-Math.pow((i - scanRow) / 4.5, 2)) * (1 - tVecY) : 0;
    const barA = intro * (0.48 + 0.42 * val) * (1 - 0.15 * tVis);
    g.data([vx + 4, by, barW, Math.max(4, rowH - 3.6)], P.cyan, barA * (1 - hi * 0.7));
    if (hi > 0.02) {
      g.data([vx + 4, by, barW, Math.max(4, rowH - 3.6)], P.gold, barA * hi, 10);
    }
  }

  g.tex(`x^{(i)} \\in \\mathbb{R}^{50}`, vx + 58, 796, 30, 'formula', {
    color: P.lightCyan,
    a: Math.max(intro * 0.7, tVecX),
    write: 1,
  });

  // Compression zoomRibbon U_k^T (x: 266..610 -> narrowing from 592px down to 136px!)
  if (tFunnel > 0) {
    const xL = 268;
    const xR = 602;
    const yMid = 448;
    const topL = vy0 + 18;
    const botL = vy0 + vh - 18;
    const topR = yMid - 64;
    const botR = yMid + 64;
    const curX = mix(xL, xR, tFunnel);
    const curTop = mix(topL, topR, tFunnel);
    const curBot = mix(botL, botR, tFunnel);
    g.poly(
      [
        [xL, topL],
        [curX, curTop],
        [curX, curBot],
        [xL, botL],
      ],
      {
        fill: P.blue,
        fill2: P.gold,
        line: P.cyan,
        st: 1.8,
        a: tFunnel * 0.85,
        fillAlpha: 0.22,
        main: true,
      },
    );
    // Flowing compression streamlines inside funnel
    for (let s = 0; s < 5; s++) {
      const f = (s + 0.5) / 5;
      const y0s = mix(topL + 16, botL - 16, f);
      const y1s = mix(topR + 12, botR - 12, f);
      g.bezier(
        [xL + 4, y0s],
        [mix(xL, xR, 0.45), y0s],
        [mix(xL, xR, 0.55), y1s],
        [xR - 4, y1s],
        s % 2 === 0 ? P.cyan : P.gold,
        {st: 1.8, a: tFunnel * 0.68, t: tFunnel},
      );
    }
    g.tex(`U_k^T`, 436, yMid - 6, 38, 'formula', {
      color: P.gold,
      a: tFunnel,
      glow: 8,
    });
  }

  // Compact 2D vector y^(i) in R^2 (x: 626..752, y: 382..514)
  if (tVecY > 0) {
    const yx = 636;
    const yy0 = 382;
    drawBracket(g, yx - 14, yy0, yy0 + 132, 'left', P.gold, tVecY, 2.8, 12, true);
    drawBracket(g, yx + 114, yy0, yy0 + 132, 'right', P.gold, tVecY, 2.8, 12, true);
    g.gradRect([yx + 2, yy0 + 16, 94 * tVecY, 42], P.cyan, P.lightCyan, {
      a: tVecY * 0.94,
      glow: 8,
      main: true,
    });
    g.gradRect([yx + 2, yy0 + 74, 72 * tVecY, 42], P.gold, P.orange, {
      a: tVecY * 0.94,
      glow: 8,
      main: true,
    });
    g.tex(`y^{(i)} \\in \\mathbb{R}^2`, yx + 50, 560, 30, 'formula', {
      color: P.gold,
      a: tVecY,
    });
  }

  // Master compression equation (written cleanly before stableFrame 1282)
  if (tWriteY > 0) {
    g.tex(`\\textcolor{${P.gold}}{y^{(i)}} = \\textcolor{${P.cyan}}{U_k^T}\\, x^{(i)}`,
      540,
      796,
      34,
      'formula',
      {color: P.white, a: tWriteY, write: tWriteY},
    );
  }

  // --- RIGHT WING: 2D Automobile Fleet Visualization (x: 920..1830, y: 120..815) ---
  const rightBaseA = Math.max(intro * 0.34, tVis);
  safeText(g, '2D Visualization', 1375, 78, 28, 'anchor', {
    color: P.gold,
    a: rightBaseA * 0.95,
    weight: 700,
  });

  const ax = createAxes2D({
    x0: 936,
    y0: 760,
    x1: 1810,
    y1: 150,
    xRange: [-4, 4],
    yRange: [-3, 3],
  });
  drawAxes2D(g, ax, {
    a: rightBaseA,
    xTicks: [-3, -1, 1, 3],
    yTicks: [-2, 0, 2],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`u_1^T x`, 1785, 796, 26, 'formula', {color: P.cyan, a: rightBaseA});
  g.tex(`u_2^T x`, 908, 128, 26, 'formula', {color: P.gold, a: rightBaseA});

  // Subtle cluster halos (SUVs, Sedans, Hybrids)
  if (tClusters > 0) {
    drawEllipse2D(g, ax.px(-2.15), ax.py(1.55), 118, 86, -0.18, {
      fill: P.cyan,
      line: P.cyan,
      st: 1.6,
      a: tClusters * 0.72,
      fillAlpha: 0.12,
    });
    drawEllipse2D(g, ax.px(0.35), ax.py(-1.25), 132, 82, 0.15, {
      fill: P.green,
      line: P.green,
      st: 1.6,
      a: tClusters * 0.72,
      fillAlpha: 0.12,
    });
    drawEllipse2D(g, ax.px(2.35), ax.py(1.15), 112, 88, 0.08, {
      fill: P.gold,
      line: P.gold,
      st: 1.6,
      a: tClusters * 0.72,
      fillAlpha: 0.12,
    });
    safeText(g, 'SUVs', ax.px(-2.15), ax.py(2.82), 24, 'anchor', {
      color: P.cyan,
      a: tClusters,
      weight: 700,
    });
    safeText(g, 'Sedans', ax.px(0.35), ax.py(-2.35), 24, 'anchor', {
      color: P.green,
      a: tClusters,
      weight: 700,
    });
    safeText(g, 'Hybrids', ax.px(2.35), ax.py(2.30), 24, 'anchor', {
      color: P.gold,
      a: tClusters,
      weight: 700,
    });
  }

  // Flowing fleet dots launching smoothly from y^(i) to 2D scatter coordinates
  const launchOrigin: Point = [756, 448];
  const clusterCols = [P.cyan, P.green, P.gold, P.coral] as const;
  for (const pt of AUTO_FLEET_2D) {
    const localT = ease((tFleet - pt.delay * 0.72) / 0.28);
    if (localT <= 0.005) continue;
    const tx = ax.px(pt.x);
    const ty = ax.py(pt.y);
    const cx = mix(launchOrigin[0], tx, localT);
    const cy = mix(launchOrigin[1], ty, localT) - Math.sin(localT * Math.PI) * 55;
    const col = clusterCols[pt.cluster];
    const isOutlier = pt.cluster === 3;
    drawGlowDot(g, cx, cy, isOutlier ? 8.5 : 6.8, col, {
      a: localT * (isOutlier ? 0.96 : 0.88),
      glow: isOutlier ? 14 : 8,
    });
    if (isOutlier && tOutliers > 0) {
      drawRing(g, tx, ty, mix(10, 19, tOutliers), P.coral, {
        st: 2.4,
        a: tOutliers * 0.95,
        glow: 10,
      });
    }
  }

  if (tOutliers > 0) {
    safeText(g, 'Outliers', ax.px(3.18), ax.py(-2.38), 24, 'anchor', {
      color: P.coral,
      a: tOutliers,
      weight: 700,
    });
  }
}

// ===========================================================================
// s52: Supervised Preprocessing, VC Dimension & Eigengap (2561f, stableFrames: [1198, 2177])
// ===========================================================================
function s52_preprocessing_and_vc_dimension(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  const tPipe = onAt(b, 150, 56);
  const tShrink = onAt(b, 550, 64);
  const tVC = onAt(b, 960, 64);
  const tWriteVC = onAt(b, 1020, 48); // done at 1068 << 1198
  const tWarn = onAt(b, 1740, 56);
  const tGap = onAt(b, 1920, 64); // done at 1984 << 2177
  const tLock = onAt(b, 2230, 54); // starts after 2177

  safeText(g, 'Supervised Preprocessing', 430, 74, 28, 'anchor', {
    color: P.cyan,
    a: intro * 0.94,
    weight: 700,
  });

  // --- UPPER PIPELINE: 3D R^d Cloud -> U_k Gate -> 2D Linear Margin ---
  // 1) Left 3D cloud (x: 110..480, y: 120..420)
  const camYaw = -0.68 + 0.35 * ease(b.frame / 2200);
  const cam = makeCam3D({yaw: camYaw, pitch: 0.34, dist: 5.2, cx: 295, cy: 278, scale: 490});
  drawGrid3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    z: -0.75,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.25,
    borderAlpha: intro * 0.62,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zRange: [-0.75, 0.9],
    origin: [-1.2, -1.2, -0.75],
    ticks: 3,
    a: intro * 0.72,
    main: true,
  });
  for (const pt of PREPROC_CLOUD_3D) {
    drawProjPoint3D(g, cam, pt.p, 6.2, pt.cls === 0 ? P.cyan : P.coral, intro * 0.9, 8);
  }
  g.tex(`x \\in \\mathbb{R}^d`, 295, 434, 28, 'formula', {color: P.lightCyan, a: intro});

  // 2) Middle U_k Projection Gate (x: 780..930, y: 138..398) + narrowing ribbons
  const gateX = 805;
  const gateY = 148;
  const gateW = 112;
  const gateH = 248;

  // Incoming ribbon from R^d to U_k
  g.poly(
    [
      [500, 154],
      [mix(500, gateX - 12, tPipe), mix(154, gateY + 18, tPipe)],
      [mix(500, gateX - 12, tPipe), mix(394, gateY + gateH - 18, tPipe)],
      [500, 394],
    ],
    {fill: P.blue, line: P.cyan, st: 1.6, a: tPipe * 0.72, fillAlpha: 0.18, main: true},
  );

  // Orthonormal column strips inside U_k
  for (let c = 0; c < 4; c++) {
    const cx = gateX + 10 + c * 24;
    g.gradRect([cx, gateY + 14, 16, gateH - 28], P.cyan, P.blue, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.1,
      a: tPipe * 0.84,
      main: true,
    });
  }
  g.rect([gateX, gateY, gateW, gateH], P.gold, 2.4, tPipe * 0.95, true);
  g.tex(`U_k`, gateX + gateW * 0.5, gateY + gateH + 34, 32, 'formula', {
    color: P.gold,
    a: tPipe,
  });

  // Train-Fit Only geometric lock badge above U_k (f=2230+)
  if (tLock > 0) {
    const lx = gateX + gateW * 0.5;
    const ly = gateY - 34;
    // Padlock shackle arc + solid gold lock body
    const shackle: Point[] = [];
    for (let i = 0; i <= 16; i++) {
      const th = Math.PI + (i / 16) * Math.PI;
      shackle.push([lx - 96 + Math.cos(th) * 10, ly - 4 + Math.sin(th) * 12]);
    }
    g.path(shackle, P.gold, 2.8, tLock, false, false, 8);
    g.data([lx - 108, ly - 3, 24, 18], P.gold, tLock, 8);
    safeText(g, 'Train-Fit Only', lx + 12, ly + 4, 24, 'anchor', {
      color: P.gold,
      a: tLock,
      weight: 700,
    });
    // Dashed test flow arrow passing cleanly above locked U_k without refitting
    g.bezier([520, 108], [690, 62], [1040, 62], [1230, 146], P.green, {
      st: 2.4,
      a: tLock * 0.92,
      t: tLock,
      arrow: true,
      dashed: true,
      glow: 8,
    });
    safeText(g, 'Test Projection', 1105, 64, 21, 'anchor', {color: P.green, a: tLock});
  }

  // Outgoing narrowed ribbon from U_k to R^k
  if (tShrink > 0) {
    g.poly(
      [
        [gateX + gateW + 12, gateY + 24],
        [mix(gateX + gateW + 12, 1218, tShrink), mix(gateY + 24, 218, tShrink)],
        [mix(gateX + gateW + 12, 1218, tShrink), mix(gateY + gateH - 24, 330, tShrink)],
        [gateX + gateW + 12, gateY + gateH - 24],
      ],
      {fill: P.green, line: P.gold, st: 1.6, a: tShrink * 0.76, fillAlpha: 0.2, main: true},
    );
    g.tex(`d \\gg k`, 1070, 274, 30, 'formula', {color: P.gold, a: tShrink});
  }

  // 3) Right 2D Projected Linear Classifier (x: 1236..1820, y: 120..420)
  const rightPipeA = Math.max(intro * 0.3, tShrink);
  const axCls = createAxes2D({
    x0: 1252,
    y0: 400,
    x1: 1806,
    y1: 140,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  drawAxes2D(g, axCls, {a: rightPipeA, gridAlpha: 0.12, main: true});
  // Crisp linear separating hyperplane + margin bands
  g.line([axCls.px(0.49), axCls.py(0.04), axCls.px(0.51), axCls.py(0.96)], P.gold, 3.2, rightPipeA, false, true, false, 10);
  g.line([axCls.px(0.42), axCls.py(0.04), axCls.px(0.44), axCls.py(0.96)], P.gold, 1.4, rightPipeA * 0.45, false, false, true);
  g.line([axCls.px(0.56), axCls.py(0.04), axCls.px(0.58), axCls.py(0.96)], P.gold, 1.4, rightPipeA * 0.45, false, false, true);
  for (const pt of SCARCE_TRAIN_PTS) {
    if (pt.cls === 0) drawRing(g, axCls.px(pt.x), axCls.py(pt.y), 8, P.cyan, {a: rightPipeA, st: 2.8});
    else drawCross(g, axCls.px(pt.x), axCls.py(pt.y), 8, P.coral, {a: rightPipeA, st: 2.8});
  }
  g.tex(`y \\in \\mathbb{R}^k`, 1530, 434, 28, 'formula', {color: P.green, a: rightPipeA});

  // --- LOWER STAGE: VC Dimension Comparison (left-center) + Eigengap Warning (right) ---
  // Left-center: Overfitting wiggle (R^d) vs Clean Margin (R^k)
  const vcBaseA = Math.max(intro * 0.28, tVC);
  safeText(g, 'Lower VC Dim', 610, 492, 26, 'anchor', {
    color: P.green,
    a: vcBaseA * 0.96,
    weight: 700,
  });

  // Panel A: High-VC Overfit Wiggle (x: 112..540, y: 530..815)
  const axHi = createAxes2D({x0: 120, y0: 785, x1: 545, y1: 545, xRange: [0, 1], yRange: [0, 1]});
  drawAxes2D(g, axHi, {a: vcBaseA * 0.85, gridAlpha: 0.08, main: true});
  drawCurve2D(
    g,
    axHi,
    x => 0.48 + 0.30 * Math.sin(x * 16.5) + 0.14 * Math.cos(x * 29.0),
    {color: P.coral, st: 3.0, a: vcBaseA, t: Math.max(0.2, tVC), glow: 8, steps: 100},
  );
  for (const pt of SCARCE_TRAIN_PTS) {
    drawGlowDot(g, axHi.px(pt.x), axHi.py(pt.y), 5.5, pt.cls === 0 ? P.cyan : P.coral, {a: vcBaseA * 0.9});
  }
  g.tex(`\\mathrm{VC}(\\mathbb{R}^d) = d + 1`, 332, 828, 28, 'formula', {
    color: P.coral,
    a: vcBaseA,
    write: tWriteVC > 0 ? tWriteVC : 1,
  });

  // Panel B: Low-VC Smooth Linear Margin (x: 640..1070, y: 530..815)
  const axLo = createAxes2D({x0: 650, y0: 785, x1: 1075, y1: 545, xRange: [0, 1], yRange: [0, 1]});
  drawAxes2D(g, axLo, {a: vcBaseA * 0.85, gridAlpha: 0.08, main: true});
  drawCurve2D(g, axLo, x => 0.22 + 0.56 * x, {
    color: P.green,
    st: 3.4,
    a: vcBaseA,
    t: Math.max(0.2, tVC),
    glow: 10,
    steps: 40,
  });
  for (const pt of SCARCE_TRAIN_PTS) {
    drawGlowDot(g, axLo.px(pt.x), axLo.py(pt.y), 5.5, pt.cls === 0 ? P.cyan : P.coral, {a: vcBaseA * 0.9});
  }
  g.tex(`\\mathrm{VC}(\\mathbb{R}^k) = k + 1`, 862, 828, 28, 'formula', {
    color: P.green,
    a: vcBaseA,
    write: tWriteVC > 0 ? tWriteVC : 1,
  });

  // Right: Covariance Spectrum Eigengap Bar Plot (x: 1210..1830, y: 525..835)
  const gapBaseA = Math.max(intro * 0.25, tWarn);
  safeText(g, 'Eigengap', 1525, 492, 26, 'anchor', {
    color: P.gold,
    a: gapBaseA * 0.96,
    weight: 700,
  });
  const sx0 = 1236;
  const syBase = 785;
  const sMaxH = 225;
  const barW = 46;
  const barGap = 24;
  g.line([sx0 - 16, syBase, sx0 + 8 * (barW + barGap), syBase], P.gloss, 2.0, gapBaseA, true, true);
  EIGENGAP_SPECTRUM.forEach((v, i) => {
    const bx = sx0 + i * (barW + barGap);
    const bh = v * sMaxH * Math.max(0.25, tWarn);
    const isSignal = i < 3;
    g.gradRect(
      [bx, syBase - bh, barW, bh],
      isSignal ? P.cyan : P.axis,
      isSignal ? P.blue : P.axis,
      {dir: 'y', line: isSignal ? P.lightCyan : P.gloss, st: 1.4, a: gapBaseA * (isSignal ? 0.95 : 0.62), main: true},
    );
    g.tex(`\\lambda_${i + 1}`, bx + barW * 0.5, syBase + 28, 22, 'formula', {
      color: isSignal ? P.lightCyan : P.gloss,
      a: gapBaseA * 0.88,
    });
  });

  // Luminous gold Eigengap vertical bracket between lambda_3 and lambda_4
  if (tGap > 0) {
    const gx = sx0 + 2 * (barW + barGap) + barW + barGap * 0.5;
    const yTop = syBase - EIGENGAP_SPECTRUM[2] * sMaxH;
    const yBot = syBase - EIGENGAP_SPECTRUM[3] * sMaxH;
    g.line([gx, yTop, gx, yBot], P.gold, 3.0, tGap, false, false, false, 10);
    g.line([gx - 12, yTop, gx + 12, yTop], P.gold, 2.4, tGap);
    g.line([gx - 12, yBot, gx + 12, yBot], P.gold, 2.4, tGap);
    g.tex(`\\lambda_k \\gg \\lambda_{k+1}`, gx + 132, (yTop + yBot) * 0.5, 26, 'formula', {
      color: P.gold,
      a: tGap,
      glow: 6,
    });
  }
}

// ===========================================================================
// s53: Denoising — Signal vs Orthogonal Noise (2938f, stableFrames: [1372, 2497])
// ===========================================================================
function s53_denoising_signal_vs_noise(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  const tPilotAxis = onAt(b, 780, 56);
  const tPilotProj = onAt(b, 978, 160); // smoothly snaps dots onto u_1 by 1138 << 1372
  const tWriteU1 = onAt(b, 1020, 48); // done at 1068 << 1372
  const t3DStage = onAt(b, 1450, 64);
  const tNoiseCloud = onAt(b, 1860, 72);
  const tSnap3D = onAt(b, 2418, 220); // projects 3D noisy cloud cleanly onto cyan subspace
  const tWriteProj = onAt(b, 2380, 48); // done at 2428 << 2497

  // --- LEFT WING: 2D Helicopter Pilot Survey (Skill vs Enjoyment -> u_1 Karma) ---
  const leftDim = mix(1, 0.72, t3DStage);
  safeText(g, 'Pilot Survey', 410, 78, 26, 'anchor', {
    color: P.cyan,
    a: intro * leftDim,
    weight: 700,
  });

  const ax = createAxes2D({
    x0: 120,
    y0: 760,
    x1: 720,
    y1: 165,
    xRange: [-3, 3],
    yRange: [-3, 3],
  });
  drawAxes2D(g, ax, {
    a: intro * leftDim,
    xTicks: [-2, 0, 2],
    yTicks: [-2, 0, 2],
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'Skill', 698, 798, 22, 'anchor', {color: P.gloss, a: intro * leftDim});
  safeText(g, 'Enjoyment', 180, 146, 22, 'anchor', {color: P.gloss, a: intro * leftDim});

  // Diagonal principal axis u_1 = (0.74, 0.67)
  const ux = 0.74;
  const uy = 0.67;
  if (tPilotAxis > 0) {
    g.line(
      [ax.px(-2.7 * ux), ax.py(-2.7 * uy), ax.px(2.7 * ux), ax.py(2.7 * uy)],
      P.cyan,
      3.4,
      tPilotAxis * leftDim,
      true,
      true,
      false,
      10,
    );
    g.tex(`u_1`, ax.px(2.45 * ux) + 34, ax.py(2.45 * uy) + 14, 30, 'formula', {
      color: P.cyan,
      a: tPilotAxis * leftDim,
      write: tWriteU1 > 0 ? tWriteU1 : 1,
    });
  }

  for (const [px0, py0] of PILOT_SURVEY_2D) {
    const dot = px0 * ux + py0 * uy;
    const projX = dot * ux;
    const projY = dot * uy;
    const curX = mix(px0, projX, tPilotProj);
    const curY = mix(py0, projY, tPilotProj);

    // Perpendicular coral noise residual segment
    const resA = intro * leftDim * (0.28 + 0.65 * tPilotAxis) * (1 - 0.88 * tPilotProj);
    if (resA > 0.02) {
      g.line([ax.px(px0), ax.py(py0), ax.px(projX), ax.py(projY)], P.coral, 1.6, resA, false, false, true);
    }

    // Dual-layer color crossfade: coral/white noisy -> cyan denoised
    const [aRaw, aClean] = crossfade(tPilotProj);
    drawGlowDot(g, ax.px(curX), ax.py(curY), 6.2, P.coral, {a: intro * leftDim * aRaw * 0.9, glow: 6});
    drawGlowDot(g, ax.px(curX), ax.py(curY), 6.5, P.cyan, {a: intro * leftDim * aClean * 0.95, glow: 10});
  }

  // --- RIGHT WING: Hero 3D Signal-vs-Noise Subspace Denoising (cinema3d.ts) ---
  const rightA = Math.max(intro * 0.35, t3DStage);
  const [aNoisyLbl, aDenoiseLbl] = phaseSwap(onAt(b, 2360, 70));
  safeText(g, 'Noisy Input', 1345, 78, 28, 'anchor', {
    color: P.coral,
    a: rightA * aNoisyLbl,
    weight: 700,
  });
  safeText(g, 'Subspace Denoising', 1345, 78, 28, 'anchor', {
    color: P.cyan,
    a: rightA * aDenoiseLbl,
    weight: 700,
  });

  // Smooth monotonic 3D camera orbit (ZERO sine oscillation!)
  const yaw3D = -0.64 + 0.56 * ease(clamp((b.frame - 1200) / 1650));
  const cam3D = makeCam3D({
    yaw: yaw3D,
    pitch: 0.36,
    dist: 5.2,
    cx: 1345,
    cy: 378,
    scale: 740,
  });

  drawAxes3D(g, cam3D, {
    xRange: [-1.85, 1.85],
    yRange: [-1.35, 1.35],
    zRange: [-1.0, 1.2],
    origin: [-1.85, -1.35, -1.0],
    ticks: 4,
    a: rightA * 0.68,
    main: true,
  });

  // Translucent cyan top-k subspace plane z = 0.22*u - 0.14*v
  drawSurface3D(g, cam3D, (u, v) => 0.22 * u - 0.14 * v, [-1.75, 1.75], [-1.18, 1.18], {
    nu: 14,
    nv: 10,
    color: P.blue,
    wireColor: P.cyan,
    wireSt: 0.7,
    a: rightA * 0.36,
    main: true,
  });

  // Clean structured signal curve embedded inside the cyan subspace
  const signalPts: Vec3[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = mix(-1.65, 1.65, i / 48);
    const v = 0.78 * Math.sin(u * 1.75) + 0.18 * Math.cos(u * 3.1);
    signalPts.push([u, v, 0.22 * u - 0.14 * v]);
  }
  drawCurve3D(g, cam3D, signalPts, P.gold, {
    st: 3.8,
    a: rightA * (0.45 + 0.55 * tSnap3D),
    glow: 12,
    main: true,
  });

  // 44 3D points perturbed by isotropic coral noise, then snapping onto cyan subspace
  const noiseVis = Math.max(rightA * 0.45, tNoiseCloud);
  const [aCoral, aGold] = crossfade(tSnap3D);
  for (const sp of SIGNAL_MANIFOLD_3D) {
    const cur: Vec3 = [
      mix(sp.noisy[0], sp.clean[0], tSnap3D),
      mix(sp.noisy[1], sp.clean[1], tSnap3D),
      mix(sp.noisy[2], sp.clean[2], tSnap3D),
    ];
    // Orthogonal coral drop-line from noisy point to clean subspace
    const dropA = noiseVis * (1 - 0.85 * tSnap3D) * 0.72;
    if (dropA > 0.02) {
      const pN = cam3D.project(sp.noisy);
      const pC = cam3D.project(sp.clean);
      if (pN.visible && pC.visible && pN.y < 870 && pC.y < 870) {
        g.line([pN.x, pN.y, pC.x, pC.y], P.coral, 1.4, dropA, false, false, true);
      }
    }
    drawProjPoint3D(g, cam3D, cur, 5.8, P.coral, noiseVis * aCoral * 0.92, 8);
    drawProjPoint3D(g, cam3D, cur, 6.4, P.gold, noiseVis * aGold * 0.98, 12);
  }

  // Noise-energy strip bar below 3D stage (top-k signal vs uniform d-dir noise floor)
  const barX = 960;
  const barY = 768;
  const barW = 760;
  const barH = 26;
  const sigFrac = 0.24;
  const remNoiseFrac = mix(1 - sigFrac, 0.06, tSnap3D);
  g.gradRect([barX, barY, barW * sigFrac, barH], P.cyan, P.gold, {
    a: rightA * 0.95,
    glow: 8,
    main: true,
  });
  g.gradRect([barX + barW * sigFrac + 4, barY, barW * remNoiseFrac, barH], P.coral, P.orange, {
    a: rightA * (0.82 - 0.35 * tSnap3D),
    main: false,
  });
  safeText(g, 'Top-k Signal', barX + barW * 0.12, barY + 50, 22, 'anchor', {
    color: P.cyan,
    a: rightA * 0.92,
  });
  safeText(g, 'Orthogonal Noise', barX + barW * 0.62, barY + 50, 22, 'anchor', {
    color: P.coral,
    a: rightA * (0.92 - 0.45 * tSnap3D),
  });

  // Projection reconstruction formula (written before stableFrame 2497)
  if (tWriteProj > 0) {
    g.tex(`\\hat{x}^{(i)} = \\textcolor{${P.cyan}}{U_k U_k^T}\\, x^{(i)}`,
      1345,
      718,
      34,
      'formula',
      {color: P.white, a: tWriteProj, write: tWriteProj},
    );
  }
}

// ===========================================================================
// s54: Eigenfaces Setup — 100x100 Grid to 10,000-Dim Vector (2601f, stableFrames: [1198, 2211])
// ===========================================================================
function s54_eigenfaces_setup(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  const tGridDim = onAt(b, 540, 52);
  const tScan = onAt(b, 774, 340); // column-by-column sweep across 16 columns
  const tVec = onAt(b, 920, 64);
  const tWriteDim = onAt(b, 1060, 48); // done at 1108 << 1198
  const tRange = onAt(b, 1440, 48);
  const tCenter = onAt(b, 1968, 72);
  const tWriteCenter = onAt(b, 2020, 48); // done at 2068 << 2211
  const tWriteCov = onAt(b, 2340, 48); // starts well after 2211

  safeText(g, '100 × 100 Grid', 310, 84, 28, 'anchor', {
    color: P.cyan,
    a: intro * 0.95,
    weight: 700,
  });

  // --- LEFT: Procedural Grayscale Portrait Matrix (16x16 native luminance) ---
  const px = 122;
  const py = 186;
  const pSize = 376;
  drawPortraitMatrix(g, PORTRAIT_16, px, py, pSize, intro, {
    borderColor: P.cyan,
    main: true,
  });

  // 100 x 100 dimension calipers
  if (tGridDim > 0) {
    g.line([px, py - 24, px + pSize, py - 24], P.gloss, 1.8, tGridDim * 0.85);
    g.line([px, py - 32, px, py - 16], P.gloss, 1.8, tGridDim * 0.85);
    g.line([px + pSize, py - 32, px + pSize, py - 16], P.gloss, 1.8, tGridDim * 0.85);
    g.tex(`100`, px + pSize * 0.5, py - 48, 26, 'number', {color: P.gold, a: tGridDim});

    g.line([px - 26, py, px - 26, py + pSize], P.gloss, 1.8, tGridDim * 0.85);
    g.line([px - 34, py, px - 18, py], P.gloss, 1.8, tGridDim * 0.85);
    g.line([px - 34, py + pSize, px - 18, py + pSize], P.gloss, 1.8, tGridDim * 0.85);
    g.tex(`100`, px - 58, py + pSize * 0.5, 26, 'number', {color: P.gold, a: tGridDim});
  }

  // Animated column-by-column scanner highlight on portrait
  if (tScan > 0 && tScan < 1) {
    const colW = pSize / 16;
    const scanX = px + mix(0, pSize - colW, tScan);
    g.rect([scanX, py, colW, pSize], P.gold, 2.6, Math.sin(tScan * Math.PI) * 0.95, false, false, 10);
  }

  // Hero dimension formula beneath portrait
  if (tWriteDim > 0) {
    g.tex(`100 \\times 100 = \\textcolor{${P.gold}}{10{,}000}`,
      310,
      628,
      34,
      'formula',
      {color: P.white, a: tWriteDim, write: tWriteDim},
    );
  }

  // --- CENTER: Column-Unrolling Ribbons -> Tall 10,000-Dim Column Vector x^(i) ---
  const vx = 786;
  const vy = 136;
  const vw = 68;
  const vh = 640;

  // Flowing column-unroll Bézier strands (4 representative column bundles)
  if (tScan > 0) {
    for (let s = 0; s < 4; s++) {
      const f = (s + 0.5) / 4;
      const sx = px + f * pSize;
      const sy = py + pSize * 0.5;
      const ty = vy + f * vh;
      const segT = clamp((tScan - s * 0.16) / 0.42);
      if (segT > 0) {
        g.bezier(
          [sx, sy],
          [px + pSize + 95, sy],
          [vx - 95, ty],
          [vx - 16, ty],
          s % 2 === 0 ? P.cyan : P.gold,
          {st: 2.2, a: segT * 0.72, t: segT, arrow: true},
        );
      }
    }
  }

  const vecA = Math.max(intro * 0.35, tVec);
  safeText(g, '10,000-Dim Vector', vx + vw * 0.5, 84, 26, 'anchor', {
    color: P.gold,
    a: vecA * 0.95,
    weight: 700,
  });
  drawBracket(g, vx - 12, vy, vy + vh, 'left', P.gold, vecA, 2.8, 12, true);
  drawBracket(g, vx + vw + 12, vy, vy + vh, 'right', P.gold, vecA, 2.8, 12, true);

  // 32 stacked luminance bands representing the flattened 10,000 coordinates
  const bandH = vh / 32;
  for (let i = 0; i < 32; i++) {
    const r = (i * 3) % 16;
    const c = Math.floor(i / 2);
    const lum = PORTRAIT_16[r][c];
    g.poly(
      [
        [vx + 2, vy + i * bandH + 1],
        [vx + vw - 2, vy + i * bandH + 1],
        [vx + vw - 2, vy + (i + 1) * bandH - 1],
        [vx + 2, vy + (i + 1) * bandH - 1],
      ],
      {fill: P.white, a: vecA * lum, fillAlpha: 1, main: false},
    );
  }
  g.tex(`x^{(i)} \\in \\mathbb{R}^{10{,}000}`, vx + vw * 0.5, 824, 28, 'formula', {
    color: P.gold,
    a: vecA,
  });

  // Pixel intensity [0, 255] callout bracket near top of vector (f=1440+)
  if (tRange > 0) {
    const callY = vy + 64;
    g.line([vx + vw + 18, callY, vx + vw + 84, callY], P.lightCyan, 2.0, tRange, true);
    g.tex(`[0,\\, 255]`, vx + vw + 154, callY, 28, 'formula', {
      color: P.lightCyan,
      a: tRange,
    });
  }

  // --- RIGHT WING: Subtract Mean Face -> Centered Portrait + Empirical Covariance ---
  const rightA = Math.max(intro * 0.25, tCenter);
  const mfX = 1138;
  const mfY = 238;
  const mfSize = 248;

  // Ghosted average face (full 16x16 smooth luminance!)
  safeText(g, 'Mean Face', mfX + mfSize * 0.5, 196, 24, 'anchor', {
    color: P.gloss,
    a: rightA * 0.92,
  });
  drawPortraitMatrix(g, MEAN_FACE_16, mfX, mfY, mfSize, rightA * 0.80, {
    borderColor: P.gloss,
    stride: 1,
    main: true,
  });
  g.tex(`\\bar{x}`, mfX + mfSize * 0.5, mfY + mfSize + 34, 30, 'formula', {
    color: P.gloss,
    a: rightA,
  });

  // Minus & Equals -> Centered Residual Portrait (signed cyan/coral deviation)
  g.tex(`-`, mfX - 56, mfY + mfSize * 0.5, 40, 'formula', {color: P.coral, a: rightA});
  g.tex(`=`, mfX + mfSize + 48, mfY + mfSize * 0.5, 40, 'formula', {color: P.gold, a: rightA});

  const centX = 1482;
  const centY = 238;
  safeText(g, 'Centered', centX + mfSize * 0.5, 196, 24, 'anchor', {
    color: P.cyan,
    a: rightA * 0.95,
    weight: 700,
  });

  // Full 16x16 signed residual difference grid
  const diff16: number[][] = [];
  for (let r = 0; r < 16; r++) {
    const row: number[] = [];
    for (let c = 0; c < 16; c++) {
      row.push((PORTRAIT_16[r][c] - MEAN_FACE_16[r][c]) * 3.4);
    }
    diff16.push(row);
  }
  drawPortraitMatrix(g, diff16, centX, centY, mfSize, rightA, {
    borderColor: P.gold,
    signed: true,
    main: true,
  });
  g.tex(`x^{(i)} - \\bar{x}`, centX + mfSize * 0.5, centY + mfSize + 34, 30, 'formula', {
    color: P.gold,
    a: rightA,
    write: tWriteCenter > 0 ? tWriteCenter : 1,
  });

  // Empirical face covariance matrix (writes cleanly after stableFrame 2211)
  if (tWriteCov > 0) {
    g.tex(`\\Sigma = \\frac{1}{n}\\sum_{i=1}^n (x^{(i)} - \\bar{x})(x^{(i)} - \\bar{x})^T`,
      1435,
      688,
      32,
      'formula',
      {color: P.white, a: tWriteCov, write: tWriteCov},
    );
  }
}

// ===========================================================================
// s55: Eigenfaces Reconstruction & 3D Eigenspace Retrieval (2840f, stableFrames: [1312, 2414])
// ===========================================================================
function s55_eigenfaces_retrieval(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  const tEigen = onAt(b, 84, 72);
  const tRecon = onAt(b, 820, 96);
  const tWriteRecon = onAt(b, 920, 48); // done at 968 << 1312
  const tDenoise = onAt(b, 1356, 180); // peels high-freq grain off reconstructed portrait
  const tSpace3D = onAt(b, 1680, 72);
  const tCaliper = onAt(b, 2180, 88); // done at 2268 << 2414
  const tWriteDist = onAt(b, 2240, 48); // done at 2288 << 2414
  const tMatch = onAt(b, 2580, 56);

  // --- LEFT WING: Leading Eigenfaces u_1..u_4 -> Reconstructed Denoised Portrait ---
  safeText(g, 'Eigenfaces Basis', 475, 76, 28, 'anchor', {
    color: P.cyan,
    a: intro * 0.95,
    weight: 700,
  });

  const weights = [0.84, 0.66, 0.54, 0.72] as const;
  const tileSize = 152;
  const tileGap = 44;
  const tileStartX = 104;
  const tileY = 122;

  for (let k = 0; k < 4; k++) {
    const localA = intro * clamp((tEigen - k * 0.14) / 0.45);
    const tx = tileStartX + k * (tileSize + tileGap);
    // Crisp 12x12 eigenface template
    drawPortraitMatrix(g, EIGENFACES_12[k], tx, tileY, tileSize, Math.max(intro * 0.4, localA), {
      borderColor: k % 2 === 0 ? P.cyan : P.lightCyan,
      stride: 1,
      signed: true,
      main: true,
    });
    g.tex(`u_${k + 1}`, tx + tileSize * 0.5, tileY + tileSize + 28, 26, 'formula', {
      color: P.lightCyan,
      a: Math.max(intro * 0.4, localA),
    });

    // Weight coefficient bar y_k beneath each eigenface
    if (tRecon > 0) {
      const bw = tileSize * weights[k] * tRecon;
      g.gradRect([tx, tileY + tileSize + 48, bw, 14], P.gold, P.orange, {
        a: tRecon * 0.92,
        main: false,
      });
      // Converging reconstruction Bézier strand down to target portrait
      g.bezier(
        [tx + tileSize * 0.5, tileY + tileSize + 70],
        [tx + tileSize * 0.5, 425],
        [475, 415],
        [475, 466],
        P.gold,
        {st: 2.0, a: tRecon * 0.72, t: tRecon, arrow: k === 1 || k === 2},
      );
    }
  }

  // Reconstructed denoised portrait (x: 355..595, y: 478..718)
  const portX = 355;
  const portY = 478;
  const portS = 240;
  const reconA = Math.max(intro * 0.35, tRecon);
  drawPortraitMatrix(g, TARGET_PORTRAIT_14, portX, portY, portS, reconA, {
    borderColor: P.gold,
    stride: 1,
    noiseGrid: TARGET_NOISE_14,
    noiseAmt: 1 - tDenoise,
    main: true,
  });

  // Discarded tail noise bar peeling off to the left of portrait (f=1356+)
  if (tDenoise > 0) {
    const nx = 112;
    const ny = 556;
    g.bezier([portX - 8, portY + 120], [285, portY + 120], [275, ny + 20], [nx + 150, ny + 20], P.coral, {
      st: 2.0,
      a: tDenoise * 0.75,
      t: tDenoise,
      dashed: true,
    });
    g.gradRect([nx, ny, 140 * tDenoise, 36], P.coral, P.orange, {
      a: tDenoise * 0.65,
      main: false,
    });
    safeText(g, 'Tail Grain', nx + 70, ny + 62, 22, 'anchor', {
      color: P.coral,
      a: tDenoise * 0.85,
    });
  }

  // Linear reconstruction formula (finished before stableFrame 1312)
  if (tWriteRecon > 0) {
    g.tex(`\\hat{x}^{(i)} = \\bar{x} + \\sum_{j=1}^k \\textcolor{${P.gold}}{y_j^{(i)}}\\, \\textcolor{${P.cyan}}{u_j}`,
      475,
      784,
      32,
      'formula',
      {color: P.white, a: tWriteRecon, write: tWriteRecon},
    );
  }

  // --- RIGHT WING: 3D Compact Eigenspace Retrieval (cinema3d.ts) ---
  const rightA = Math.max(intro * 0.35, tSpace3D);
  safeText(g, 'Eigenspace Retrieval', 1425, 76, 28, 'anchor', {
    color: P.gold,
    a: rightA * 0.95,
    weight: 700,
  });

  const yaw = -0.58 + 0.52 * ease(clamp((b.frame - 1400) / 1400));
  const cam = makeCam3D({
    yaw,
    pitch: 0.34,
    dist: 5.0,
    cx: 1425,
    cy: 438,
    scale: 780,
  });

  drawGrid3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.3, 1.3],
    z: -0.9,
    stepX: 0.7,
    stepY: 0.65,
    color: P.blue,
    borderColor: P.cyan,
    a: rightA * 0.24,
    borderAlpha: rightA * 0.65,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.4, 1.4],
    yRange: [-1.3, 1.3],
    zRange: [-0.9, 1.15],
    origin: [-1.4, -1.3, -0.9],
    ticks: 4,
    a: rightA * 0.78,
    main: true,
  });

  // Axis tips u_1, u_2, u_3
  const tip1 = cam.project([1.52, -1.3, -0.9]);
  const tip2 = cam.project([-1.4, 1.44, -0.9]);
  const tip3 = cam.project([-1.4, -1.3, 1.28]);
  if (tip1.visible && tip1.y < 860) g.tex(`y_1`, tip1.x + 12, tip1.y, 24, 'formula', {color: P.cyan, a: rightA});
  if (tip2.visible && tip2.y < 860) g.tex(`y_2`, tip2.x - 14, tip2.y - 12, 24, 'formula', {color: P.cyan, a: rightA});
  if (tip3.visible && tip3.y < 860) g.tex(`y_3`, tip3.x, tip3.y - 10, 24, 'formula', {color: P.cyan, a: rightA});

  const queryNode = EIGENSPACE_NODES_3D[0];
  const matchNode = EIGENSPACE_NODES_3D[1];
  const farNode = EIGENSPACE_NODES_3D[2];

  // Plot all gallery nodes + query & match
  for (const node of EIGENSPACE_NODES_3D) {
    if (node.role === 'gallery') {
      drawProjPoint3D(g, cam, node.p, 5.2, P.blue, rightA * 0.72, 6);
    } else if (node.role === 'far') {
      drawProjPoint3D(g, cam, node.p, 6.8, P.coral, rightA * 0.85, 8);
    } else if (node.role === 'query') {
      drawProjPoint3D(g, cam, node.p, 9.2, P.gold, rightA, 16, true);
    } else {
      drawProjPoint3D(g, cam, node.p, 9.2, P.green, rightA, 16, true);
    }
  }

  const pq = cam.project(queryNode.p);
  const pm = cam.project(matchNode.p);
  const pf = cam.project(farNode.p);

  if (pq.visible && pq.y < 840) {
    g.tex(`y^{(i)}`, pq.x - 42, pq.y - 32, 26, 'formula', {color: P.gold, a: rightA});
  }
  if (pm.visible && pm.y < 840) {
    g.tex(`y^{(j)}`, pm.x + 48, pm.y - 38, 26, 'formula', {color: P.green, a: rightA});
  }

  // Glowing gold Euclidean distance caliper between y^(i) and y^(j)
  if (tCaliper > 0 && pq.visible && pm.visible) {
    const mx = mix(pq.x, pm.x, tCaliper);
    const my = mix(pq.y, pm.y, tCaliper);
    g.line([pq.x, pq.y, mx, my], P.gold, 3.8, tCaliper, false, true, false, 14);
    // Faint rejected far distance dashed line
    if (pf.visible) {
      g.line([pq.x, pq.y, pf.x, pf.y], P.coral, 1.4, tCaliper * 0.36, false, false, true);
    }
  }

  if (tMatch > 0 && pm.visible) {
    drawRing(g, pm.x, pm.y, mix(14, 26, tMatch), P.green, {st: 3.0, a: tMatch, glow: 12});
    safeText(g, 'Match', pm.x + 68, pm.y + 34, 24, 'anchor', {
      color: P.green,
      a: tMatch,
      weight: 700,
    });
  }

  // Distance formula beneath 3D eigenspace (done at 2288 << 2414)
  if (tWriteDist > 0) {
    g.tex(`d(i, j) = \\left\\|\\textcolor{${P.gold}}{y^{(i)}} - \\textcolor{${P.green}}{y^{(j)}}\\right\\|_2`,
      1425,
      784,
      34,
      'formula',
      {color: P.white, a: tWriteDist, write: tWriteDist},
    );
  }
}

// ===========================================================================
// s56: Structural Assumptions — EM vs PCA (2612f, stableFrames: [1204, 2220])
// ===========================================================================
function s56_pca_assumptions_vs_em(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  const tEM = onAt(b, 786, 64);
  const tWriteEM = onAt(b, 900, 48); // done at 948 << 1204
  const tAltern = onAt(b, 1240, 80);
  const tPCA = onAt(b, 1490, 64);
  const tWritePCA = onAt(b, 1960, 48); // done at 2008 << 2220
  const tSpecGap = onAt(b, 2020, 64);
  const tFulcrum = onAt(b, 340, 56);
  const tSynthesis = onAt(b, 2240, 56);

  // --- CENTRAL FULCRUM SPINE (x = 960) ---
  g.line([960, 120, 960, 742], P.axis, 1.5, intro * 0.55, false, false, true);
  // Subtle balance fulcrum triangle at bottom center
  const fulcGlow = 6 + 10 * tSynthesis;
  g.poly(
    [
      [960, 756],
      [938, 796],
      [982, 796],
    ],
    {fill: P.gold, line: P.gold, st: 2.0, a: tFulcrum * 0.92, fillAlpha: 0.28, glow: fulcGlow},
  );
  g.line([892, 756, 1028, 756], P.gold, 2.8, tFulcrum * 0.92, false, false, false, fulcGlow);

  // --- LEFT WING: EM — Latent Gaussian Clouds (x: 84..890) ---
  const leftA = Math.max(intro * 0.42, tEM);
  safeText(g, 'Latent Gaussians', 480, 78, 28, 'anchor', {
    color: P.cyan,
    a: leftA * 0.96,
    weight: 700,
  });

  // Three hidden discrete latent nodes z in {1, 2, 3} positioned cleanly above their respective clouds
  const latents: readonly {x: number; y: number; cx: number; cy: number; rx: number; ry: number; ang: number; col: string}[] = [
    {x: 310, y: 186, cx: 325, cy: 445, rx: 112, ry: 66, ang: -0.35, col: P.cyan},
    {x: 620, y: 186, cx: 610, cy: 410, rx: 102, ry: 60, ang: 0.48, col: P.gold},
    {x: 475, y: 162, cx: 475, cy: 615, rx: 122, ry: 64, ang: 0.14, col: P.magenta},
  ];

  // Smooth alternating E/M pulse progress (bounded monotonic ramp, zero idle wobble)
  const emStep = ease(clamp((b.frame - 1250) / 190));
  for (let k = 0; k < 3; k++) {
    const L = latents[k];
    // Hidden latent node ring
    drawRing(g, L.x, L.y, 26, L.col, {st: 3.0, a: leftA, glow: 10, main: true});
    g.tex(`z=${k + 1}`, L.x, L.y, 20, 'formula', {color: L.col, a: leftA});

    // Generative downward arrow from z_k to Gaussian cloud
    g.bezier(
      [L.x, L.y + 30],
      [L.x, mix(L.y + 30, L.cy - 55, 0.55)],
      [L.cx, mix(L.y + 30, L.cy - 55, 0.45)],
      [L.cx, L.cy - 52],
      L.col,
      {st: 2.0, a: leftA * 0.65, t: Math.max(0.4, tEM), arrow: true, dashed: true},
    );

    // Concentric Gaussian covariance contours (gently tighten during M-step)
    const tighten = 1 - 0.08 * emStep;
    drawEllipse2D(g, L.cx, L.cy, L.rx * tighten, L.ry * tighten, L.ang, {
      fill: L.col,
      line: L.col,
      st: 2.0,
      a: leftA * 0.72,
      fillAlpha: 0.10,
      main: true,
    });
    drawEllipse2D(g, L.cx, L.cy, L.rx * 0.56 * tighten, L.ry * 0.56 * tighten, L.ang, {
      fill: L.col,
      line: L.col,
      st: 2.4,
      a: leftA * 0.9,
      fillAlpha: 0.16,
      glow: 6,
    });
  }

  // Scattered data dots inside Gaussian clouds
  const emCols = [P.cyan, P.gold, P.magenta] as const;
  for (const pt of EM_CLOUDS_2D) {
    drawGlowDot(g, pt.x, pt.y, 5.2, emCols[pt.k], {a: leftA * 0.88, glow: 6});
  }

  // Subtle E/M alternation indicator
  if (tAltern > 0) {
    safeText(g, 'E-Step  ↔  M-Step', 480, 728, 22, 'anchor', {
      color: P.lightCyan,
      a: tAltern * 0.92,
    });
  }

  // Marginal latent model formula (written before stableFrame 1204)
  if (tWriteEM > 0) {
    g.tex(`p(x;\\theta) = \\sum_{z} \\textcolor{${P.gold}}{p(z;\\theta)}\\, \\textcolor{${P.cyan}}{p(x \\mid z;\\theta)}`,
      480,
      804,
      30,
      'formula',
      {color: P.white, a: tWriteEM, write: tWriteEM},
    );
  }

  // --- RIGHT WING: PCA — Linear Subspace Ribbon + Spectral Gap (cinema3d.ts) ---
  const rightA = Math.max(intro * 0.42, tPCA);
  safeText(g, 'Linear Subspace', 1440, 78, 28, 'anchor', {
    color: P.green,
    a: rightA * 0.96,
    weight: 700,
  });

  const yaw = -0.58 + 0.48 * ease(clamp((b.frame - 1350) / 1200));
  const cam = makeCam3D({
    yaw,
    pitch: 0.36,
    dist: 5.1,
    cx: 1440,
    cy: 365,
    scale: 680,
  });

  drawAxes3D(g, cam, {
    xRange: [-1.7, 1.7],
    yRange: [-1.25, 1.25],
    zRange: [-0.85, 0.95],
    origin: [-1.7, -1.25, -0.85],
    ticks: 3,
    a: rightA * 0.68,
    main: true,
  });

  // Flat orthogonal 2D linear sheet z = 0.24*u - 0.16*v
  drawSurface3D(g, cam, (u, v) => 0.24 * u - 0.16 * v, [-1.6, 1.6], [-1.15, 1.15], {
    nu: 12,
    nv: 10,
    color: P.green,
    wireColor: P.cyan,
    wireSt: 0.75,
    a: rightA * 0.38,
    main: true,
  });

  // Principal axes u_1, u_2 drawn right on the sheet
  drawCurve3D(g, cam, [[-1.4, 0, -0.336], [1.4, 0, 0.336]], P.gold, {st: 3.4, a: rightA, glow: 10});
  drawCurve3D(g, cam, [[0, -1.0, 0.16], [0, 1.0, -0.16]], P.cyan, {st: 3.0, a: rightA, glow: 8});

  // Elongated 3D data ribbon tightly hugging the subspace sheet
  for (const p of PCA_RIBBON_3D) {
    drawProjPoint3D(g, cam, p, 5.4, P.green, rightA * 0.92, 8);
  }

  // Compact Spectral Gap bar strip below 3D sheet (y: 590..726)
  const spA = Math.max(rightA * 0.5, tSpecGap);
  const bx0 = 1132;
  const byBase = 720;
  const bMaxH = 110;
  const bStep = 74;
  g.line([bx0 - 10, byBase, bx0 + 8 * bStep, byBase], P.gloss, 1.6, spA, true);
  EIGENGAP_SPECTRUM.forEach((val, idx) => {
    const isTop = idx < 2;
    const h = val * bMaxH * Math.max(0.35, spA);
    g.gradRect(
      [bx0 + idx * bStep, byBase - h, 42, h],
      isTop ? P.green : P.axis,
      isTop ? P.cyan : P.axis,
      {dir: 'y', line: isTop ? P.green : P.gloss, st: 1.2, a: spA * (isTop ? 0.94 : 0.56), main: true},
    );
  });
  if (tSpecGap > 0) {
    const gx = bx0 + 2 * bStep - 16;
    const y1 = byBase - EIGENGAP_SPECTRUM[1] * bMaxH;
    const y2 = byBase - EIGENGAP_SPECTRUM[3] * bMaxH;
    g.line([gx, y1, gx, y2], P.gold, 2.8, tSpecGap, false, false, false, 10);
    safeText(g, 'Spectral Gap', gx + 158, y1 + 14, 22, 'anchor', {
      color: P.gold,
      a: tSpecGap,
      weight: 700,
    });
  }

  // Eigen-equation beneath right wing (done at 2008 << 2220)
  if (tWritePCA > 0) {
    g.tex(`\\Sigma \\textcolor{${P.green}}{u_j} = \\textcolor{${P.gold}}{\\lambda_j}\\, \\textcolor{${P.green}}{u_j}`,
      1440,
      804,
      32,
      'formula',
      {color: P.white, a: tWritePCA, write: tWritePCA},
    );
  }
}

// ===========================================================================
// s57: Archival Cotton-Paper Plate #3 — Unsupervised Learning II Duality
// (2907f, stableFrames: [1348, 2471]) — 100% Pure English, ZERO CJK!
// ===========================================================================
function s57_unsupervised_duality_plate(g: Stage, b: Clock): void {
  // Always emit g.paper with paperA > 0 on every frame (even f=0) so onPaper=true for PAPER_INK checks!
  const paperA = ease((b.frame + 1) / 36);
  const tHeader = ease((b.frame - 16) / 42);
  const tLeftCol = onAt(b, 340, 56);
  const tElbo = onAt(b, 500, 60); // done at 560 << 1348
  const tLeftSketch = onAt(b, 1060, 72); // done at 1132 << 1348
  const tVae = onAt(b, 1560, 56); // starts after 1348, done at 1616 << 2471
  const tRightCol = onAt(b, 1800, 56);
  const tPcaVar = onAt(b, 1960, 56); // done at 2016 << 2471
  const tPcaRes = onAt(b, 2280, 56); // done at 2336 << 2471
  const tRightSketch = onAt(b, 2360, 64);
  const tSpectral = onAt(b, 2700, 48); // starts well after 2471

  // 300gsm Archival Cotton Rag Sheet: 85.8% wide, 83.6% high, ends at y=830 << 890
  const px = 136;
  const py = 86;
  const pw = 1648;
  const ph = 744;
  g.paper([px, py, pw, ph], paperA, 22911);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // --- Scholarly Masthead + Double Booktabs Rule ---
  safeText(g, 'Unsupervised Learning II — Duality Plate', 960, 128, 30, 'anchor', {
    color: ink,
    a: tHeader * 0.96,
    weight: 700,
  });
  g.booktabsRule(196, 1724, 156, ruleInk, {
    a: tHeader * 0.86,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 601,
  });

  // Hand-ruled vertical central divider separating Probabilistic vs Geometric pillars
  g.inkLine([960, 180, 960, 760], ruleInk, {
    st: 1.3,
    a: tHeader * 0.58,
    t: ease(clamp((b.frame - 20) / 52)),
    wobble: 0.4,
    wetTip: false,
    seed: 607,
  });

  // Bottom booktabs rule & archival source citation
  g.booktabsRule(196, 1724, 770, ruleInk, {
    a: tHeader * 0.78,
    t: ease(clamp((b.frame - 24) / 48)),
    double: false,
    seed: 613,
  });
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 11–12, pp. 154–172', 960, 800, 19, 'source', {
    color: sepia,
    a: tHeader * 0.88,
  });

  // =========================================================================
  // LEFT COLUMN (x: 196..924): Probabilistic EM & VAE
  // =========================================================================
  const leftA = Math.max(tHeader * 0.38, tLeftCol);
  g.watercolor([198, 178, 720, 44], PAPER_INK.prussianWash, {
    a: leftA * 0.34,
    t: Math.max(0.3, tLeftCol),
    style: 'wash',
    seed: 621,
  });
  safeText(g, 'Probabilistic EM & VAE', 558, 200, 26, 'anchor', {
    color: PAPER_INK.prussian,
    a: leftA * 0.96,
    weight: 700,
  });

  // Master ELBO + KL Identity (written cleanly before stableFrame 1348)
  if (tElbo > 0) {
    g.watercolor([228, 296, 660, 12], PAPER_INK.prussianWash, {
      a: tElbo * 0.28,
      t: tElbo,
      style: 'underline',
      seed: 629,
    });
    g.tex(`\\log p(x;\\theta) = \\textcolor{${PAPER_INK.prussian}}{\\mathrm{ELBO}(x;Q,\\theta)} + \\textcolor{${PAPER_INK.vermilion}}{D_{\\mathrm{KL}}(Q\\,\\|\\,p_{z|x})}`,
      558,
      276,
      27,
      'formula',
      {color: ink, a: tElbo, write: tElbo, ink: 'fountain'},
    );
  }

  // Hand-Inked Archival Diagram: Concave Log-Likelihood & Tangent ELBO Ascent (y: 350..565)
  const skL = Math.max(tHeader * 0.25, tLeftSketch);
  const lx0 = 260;
  const lx1 = 856;
  const ly0 = 548;
  const ly1 = 358;

  // Fountain-pen axes
  g.inkLine([lx0, ly0, lx1, ly0], ruleInk, {st: 1.5, a: skL * 0.85, arrow: true, seed: 631, wetTip: false});
  g.inkLine([lx0, ly0, lx0, ly1], ruleInk, {st: 1.5, a: skL * 0.85, arrow: true, seed: 633, wetTip: false});

  // True log-likelihood curve l(theta)
  const ellPts: Point[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const x = mix(lx0 + 24, lx1 - 24, u);
    const y = ly0 - 160 * (0.28 + 0.68 * Math.sin(u * Math.PI * 0.88) + 0.08 * Math.sin(u * 9.0));
    ellPts.push([x, y]);
  }
  g.path(ellPts, ink, 2.5, skL * 0.94, false);

  // Tangent ELBO surrogate touching at theta^(t) (u = 0.36)
  const uTouch = 0.36;
  const xTouch = mix(lx0 + 24, lx1 - 24, uTouch);
  const yTouch = ly0 - 160 * (0.28 + 0.68 * Math.sin(uTouch * Math.PI * 0.88) + 0.08 * Math.sin(uTouch * 9.0));
  const elboPts: Point[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = mix(0.14, 0.74, i / 32);
    const du = u - uTouch;
    const x = mix(lx0 + 24, lx1 - 24, u);
    // Tangent at uTouch, peaking around u = 0.56
    const y = yTouch - 115 * du + 280 * du * du;
    if (y <= ly0 - 4) elboPts.push([x, y]);
  }
  g.path(elboPts, PAPER_INK.prussian, 2.6, skL * 0.95, false);

  // Tangent dot (D_KL = 0) + M-step horizontal climb arrow
  g.dot(xTouch, yTouch, 5.2, PAPER_INK.vermilion, skL);
  g.line([xTouch, yTouch, xTouch, ly0], PAPER_INK.vermilion, 1.4, skL * 0.72, false, false, true);
  const xNext = mix(lx0 + 24, lx1 - 24, 0.56);
  const yPeak = yTouch - 115 * 0.2 + 280 * 0.04;
  g.dot(xNext, yPeak, 5.2, PAPER_INK.prussian, skL);
  g.inkLine([xTouch + 6, ly0 - 16, xNext - 6, ly0 - 16], PAPER_INK.prussian, {
    st: 2.2,
    a: skL * 0.92,
    arrow: true,
    seed: 639,
    wetTip: false,
  });

  g.tex(`\\ell(\\theta)`, lx1 - 36, ly1 + 26, 22, 'formula', {color: ink, a: skL});
  g.tex(`\\theta^{(t)}`, xTouch, ly0 + 22, 22, 'formula', {color: PAPER_INK.vermilion, a: skL});
  g.tex(`\\theta^{(t+1)}`, xNext, ly0 + 22, 22, 'formula', {color: PAPER_INK.prussian, a: skL});
  safeText(g, 'E-Step: KL = 0', xTouch - 78, yTouch - 26, 20, 'anchor', {
    color: PAPER_INK.vermilion,
    a: skL * 0.92,
  });
  safeText(g, 'M-Step', (xTouch + xNext) * 0.5, ly0 - 34, 20, 'anchor', {
    color: PAPER_INK.prussian,
    a: skL * 0.92,
  });

  // Amortized VAE Re-parameterization Box (y: 618..738, writes after stableFrame 1348)
  if (tVae > 0) {
    g.watercolor([212, 628, 692, 92], PAPER_INK.ochreWash, {
      a: tVae * 0.22,
      t: tVae,
      style: 'wash',
      seed: 645,
    });
    safeText(g, 'Amortized VAE', 558, 648, 21, 'anchor', {
      color: PAPER_INK.ochre,
      a: tVae * 0.95,
      weight: 700,
    });
    g.tex(`z = \\textcolor{${PAPER_INK.prussian}}{q(x;\\phi)} + \\textcolor{${PAPER_INK.ochre}}{v(x;\\psi)} \\odot \\xi, \\quad \\xi \\sim \\mathcal{N}(0, I)`,
      558,
      692,
      26,
      'formula',
      {color: ink, a: tVae, write: tVae, ink: 'fountain'},
    );
  }

  // =========================================================================
  // RIGHT COLUMN (x: 996..1724): Geometric PCA
  // =========================================================================
  const rightA = Math.max(tHeader * 0.38, tRightCol);
  g.watercolor([1000, 178, 720, 44], PAPER_INK.ochreWash, {
    a: rightA * 0.34,
    t: Math.max(0.3, tRightCol),
    style: 'wash',
    seed: 651,
  });
  safeText(g, 'Geometric PCA', 1360, 200, 26, 'anchor', {
    color: PAPER_INK.ochre,
    a: rightA * 0.96,
    weight: 700,
  });

  // Variance Maximization <-> Squared Residual Minimization Duality
  if (tPcaVar > 0) {
    g.tex(`\\max_{\\|u\\|_2 = 1}\\; u^T \\textcolor{${PAPER_INK.emerald}}{\\Sigma}\\, u = \\textcolor{${PAPER_INK.ochre}}{\\lambda_1}`,
      1360,
      268,
      28,
      'formula',
      {color: ink, a: tPcaVar, write: tPcaVar, ink: 'fountain'},
    );
  }
  if (tPcaRes > 0) {
    g.tex(`\\Longleftrightarrow`, 1360, 318, 28, 'formula', {
      color: PAPER_INK.ochre,
      a: tPcaRes,
    });
    g.watercolor([1056, 392, 608, 12], PAPER_INK.emeraldWash, {
      a: tPcaRes * 0.28,
      t: tPcaRes,
      style: 'underline',
      seed: 659,
    });
    g.tex(`\\min_{U^T U = I_k} \\sum_{i=1}^n \\left\\| x^{(i)} - \\textcolor{${PAPER_INK.emerald}}{U U^T} x^{(i)} \\right\\|_2^2`,
      1360,
      368,
      27,
      'formula',
      {color: ink, a: tPcaRes, write: tPcaRes, ink: 'fountain'},
    );
  }

  // Hand-Inked Archival Diagram: Orthogonal Projection on Tilted Ellipse (y: 432..608)
  const skR = Math.max(tHeader * 0.25, tRightSketch);
  const cx = 1360;
  const cy = 524;
  const ang = -0.34;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);

  drawEllipse2D(g, cx, cy, 198, 72, ang, {
    fill: PAPER_INK.emeraldWash,
    line: PAPER_INK.emerald,
    st: 1.8,
    a: skR * 0.85,
    fillAlpha: 0.14,
  });

  // Principal axis u_1
  g.inkLine([cx - 235 * ca, cy - 235 * sa, cx + 235 * ca, cy + 235 * sa], PAPER_INK.emerald, {
    st: 2.6,
    a: skR * 0.95,
    arrow: true,
    seed: 661,
    wetTip: false,
  });
  g.tex(`u_1`, cx + 252 * ca, cy + 252 * sa, 24, 'formula', {color: PAPER_INK.emerald, a: skR});

  // Sample point x^(i) and perpendicular foot U U^T x^(i)
  const sAlong = 95;
  const sPerp = -68;
  const ptX = cx + sAlong * ca - sPerp * sa;
  const ptY = cy + sAlong * sa + sPerp * ca;
  const footX = cx + sAlong * ca;
  const footY = cy + sAlong * sa;

  g.inkLine([ptX, ptY, footX, footY], PAPER_INK.vermilion, {
    st: 2.2,
    a: skR * 0.94,
    dashed: true,
    seed: 667,
    wetTip: false,
  });
  // Crisp right-angle corner square at the projection foot
  const sq = 13;
  const rx1 = footX - sq * ca;
  const ry1 = footY - sq * sa;
  const rx2 = rx1 + sq * sa;
  const ry2 = ry1 - sq * ca;
  const rx3 = footX + sq * sa;
  const ry3 = footY - sq * ca;
  g.path([[rx1, ry1], [rx2, ry2], [rx3, ry3]], PAPER_INK.vermilion, 1.5, skR * 0.85);

  g.dot(ptX, ptY, 5.4, ink, skR);
  g.dot(footX, footY, 5.4, PAPER_INK.emerald, skR);
  g.tex(`x^{(i)}`, ptX + 26, ptY - 14, 22, 'formula', {color: ink, a: skR});
  g.tex(`U U^T x^{(i)}`, footX + 94, footY + 78, 22, 'formula', {color: PAPER_INK.emerald, a: skR});

  // Global Closed-Form Spectral Box (y: 628..720)
  if (tSpectral > 0) {
    g.watercolor([1014, 628, 692, 92], PAPER_INK.emeraldWash, {
      a: tSpectral * 0.22,
      t: tSpectral,
      style: 'wash',
      seed: 673,
    });
    safeText(g, 'Global Spectral Solution', 1360, 648, 21, 'anchor', {
      color: PAPER_INK.emerald,
      a: tSpectral * 0.95,
      weight: 700,
    });
    g.tex(`\\Sigma \\, \\textcolor{${PAPER_INK.emerald}}{U} = \\textcolor{${PAPER_INK.emerald}}{U}\\, \\textcolor{${PAPER_INK.ochre}}{\\Lambda}`,
      1360,
      692,
      30,
      'formula',
      {color: ink, a: tSpectral, write: tSpectral, ink: 'fountain'},
    );
  }
}

// ===========================================================================
// s58: Practical Field Checklist & Missing-Data Imputation (2430f, stableFrames: [1138, 2066])
// ===========================================================================
function s58_missing_data_and_practical_checklist(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  // Left EM track cues
  const tEm1 = onAt(b, 400, 54);
  const tEm2 = onAt(b, 690, 54);
  const tWriteLL = onAt(b, 740, 44); // done at 784 << 1138
  const tEm3 = onAt(b, 960, 64);
  const tClimb = onAt(b, 1020, 210);
  // Right PCA track cues
  const tPca1 = onAt(b, 1320, 54);
  const tPca2 = onAt(b, 1540, 54);
  const tPca3 = onAt(b, 1770, 54);
  const tWriteTr = onAt(b, 1840, 44); // done at 1884 << 2066
  const tPca4 = onAt(b, 2020, 54);
  const tImpute = onAt(b, 2130, 110);

  // --- LEFT VERTICAL TRACK: EM Practice (x: 96..880) ---
  safeText(g, 'EM Practice', 470, 76, 28, 'anchor', {
    color: P.cyan,
    a: intro * 0.96,
    weight: 700,
  });
  // Glowing cyan vertical spine
  g.line([144, 146, 144, 796], P.cyan, 2.6, intro * 0.72, false, true);

  // Track Item 1: Latent Factorization (y: 148..296)
  const em1A = Math.max(intro * 0.38, tEm1);
  drawGlowDot(g, 144, 218, 9, P.cyan, {a: em1A, glow: 10, main: true});
  safeText(g, 'Factorization', 262, 218, 25, 'anchor', {color: P.white, a: em1A, weight: 700});
  // Mini graphical model z -> (x_1, x_2, x_3)
  drawRing(g, 588, 174, 20, P.gold, {st: 2.6, a: em1A, glow: 8});
  g.tex(`z`, 588, 174, 22, 'formula', {color: P.gold, a: em1A});
  for (let i = 0; i < 3; i++) {
    const nx = 492 + i * 96;
    const ny = 266;
    g.line([588, 196, nx, ny - 20], P.cyan, 2.0, em1A * 0.85, true);
    drawGlowDot(g, nx, ny, 14, P.cyan, {a: em1A * 0.85, glow: 8, coreRatio: 0});
    g.tex(`x_${i + 1}`, nx, ny, 20, 'formula', {color: P.bg, a: em1A});
  }

  // Track Item 2: Monotonic Log-Likelihood Check (y: 356..512)
  const em2A = Math.max(intro * 0.34, tEm2);
  drawGlowDot(g, 144, 430, 9, P.cyan, {a: em2A, glow: 10, main: true});
  safeText(g, 'Log-Likelihood', 268, 430, 25, 'anchor', {color: P.white, a: em2A, weight: 700});
  const axLL = createAxes2D({x0: 446, y0: 496, x1: 816, y1: 358, xRange: [0, 1], yRange: [0, 1]});
  drawAxes2D(g, axLL, {a: em2A * 0.8, gridAlpha: 0.1, main: true});
  drawCurve2D(g, axLL, x => 0.14 + 0.78 * (1 - Math.exp(-4.6 * x)), {
    color: P.green,
    st: 3.2,
    a: em2A,
    t: Math.max(0.25, tEm2),
    glow: 10,
    steps: 48,
  });
  if (tWriteLL > 0) {
    g.tex(`\\ell(\\theta^{(t+1)}) \\ge \\ell(\\theta^{(t)})`, 660, 452, 24, 'formula', {
      color: P.green,
      a: tWriteLL,
      write: tWriteLL,
    });
  }

  // Track Item 3: Multi-Start Random Initializations on Bumpy Landscape (y: 576..825)
  const em3A = Math.max(intro * 0.32, tEm3);
  drawGlowDot(g, 144, 706, 9, P.gold, {a: em3A, glow: 12, main: true});
  safeText(g, 'Multi-Start', 252, 706, 25, 'anchor', {color: P.gold, a: em3A, weight: 700});
  const axBump = createAxes2D({x0: 446, y0: 804, x1: 848, y1: 586, xRange: [0, 1], yRange: [0, 1]});
  drawAxes2D(g, axBump, {a: em3A * 0.8, gridAlpha: 0.08, main: true});
  drawCurve2D(g, axBump, bumpyLogLik, {
    color: P.lightCyan,
    st: 2.8,
    a: em3A,
    glow: 6,
    steps: 80,
  });
  // Three independent starts climbing uphill to local vs global peaks
  const starts: readonly {x0: number; x1: number; col: string}[] = [
    {x0: 0.09, x1: 0.22, col: P.coral},
    {x0: 0.39, x1: 0.54, col: P.gold},
    {x0: 0.93, x1: 0.82, col: P.purple},
  ];
  for (const st of starts) {
    const cx = mix(st.x0, st.x1, tClimb);
    const cy = bumpyLogLik(cx);
    drawGlowDot(g, axBump.px(cx), axBump.py(cy), st.col === P.gold ? 8.5 : 6.2, st.col, {
      a: em3A,
      glow: st.col === P.gold ? 14 : 8,
    });
  }
  if (tClimb > 0.7) {
    safeText(g, 'Global Peak', axBump.px(0.54), axBump.py(bumpyLogLik(0.54)) - 26, 21, 'anchor', {
      color: P.gold,
      a: ease((tClimb - 0.7) / 0.3),
      weight: 700,
    });
  }

  // --- RIGHT VERTICAL TRACK: PCA Practice (x: 1020..1850) ---
  safeText(g, 'PCA Practice', 1435, 76, 28, 'anchor', {
    color: P.green,
    a: intro * 0.96,
    weight: 700,
  });
  g.line([1066, 146, 1066, 796], P.green, 2.6, intro * 0.72, false, true);

  // Track Item 1: Center to Zero Mean (y: 132..256)
  const p1A = Math.max(intro * 0.34, tPca1);
  drawGlowDot(g, 1066, 192, 9, P.green, {a: p1A, glow: 10, main: true});
  safeText(g, 'Center', 1152, 192, 24, 'anchor', {color: P.white, a: p1A, weight: 700});
  const cX = 1490;
  const cY = 192;
  g.line([cX - 108, cY, cX + 108, cY], P.axis, 1.4, p1A * 0.8);
  g.line([cX, cY - 56, cX, cY + 56], P.axis, 1.4, p1A * 0.8);
  const shift = mix(58, 0, tPca1);
  for (let i = 0; i < 10; i++) {
    const a0 = (i / 10) * Math.PI * 2;
    const dx = Math.cos(a0) * (24 + (i % 3) * 10);
    const dy = Math.sin(a0) * (16 + ((i + 1) % 3) * 6);
    drawGlowDot(g, cX + shift + dx, cY - shift * 0.45 + dy, 4.5, P.cyan, {a: p1A * 0.9, glow: 6});
  }
  g.tex(`\\mu = 0`, 1700, 192, 26, 'formula', {color: P.green, a: p1A});

  // Track Item 2: Scale Incompatible Units (y: 298..424)
  const p2A = Math.max(intro * 0.30, tPca2);
  drawGlowDot(g, 1066, 360, 9, P.green, {a: p2A, glow: 10, main: true});
  safeText(g, 'Scale Units', 1172, 360, 24, 'anchor', {color: P.white, a: p2A, weight: 700});
  const w1 = mix(250, 118, tPca2);
  const w2 = mix(42, 118, tPca2);
  g.gradRect([1356, 326, w1, 24], P.coral, P.orange, {a: p2A * 0.9, main: true});
  g.gradRect([1356, 366, w2, 24], P.cyan, P.green, {a: p2A * 0.9, main: true});
  g.tex(`\\sigma_j = 1`, 1700, 360, 26, 'formula', {color: P.gold, a: p2A});

  // Track Item 3: Inspect Eigengap & Trace Ratio (y: 468..598)
  const p3A = Math.max(intro * 0.28, tPca3);
  drawGlowDot(g, 1066, 534, 9, P.green, {a: p3A, glow: 10, main: true});
  safeText(g, 'Eigengap', 1164, 534, 24, 'anchor', {color: P.white, a: p3A, weight: 700});
  const ebX = 1356;
  const ebBase = 588;
  CHECKLIST_EIGENGAP.forEach((v, i) => {
    const isSig = i < 3;
    const h = v * 92;
    g.gradRect([ebX + i * 32, ebBase - h, 22, h], isSig ? P.cyan : P.axis, isSig ? P.green : P.axis, {
      dir: 'y',
      line: isSig ? P.lightCyan : P.gloss,
      st: 1.0,
      a: p3A * (isSig ? 0.92 : 0.55),
      main: true,
    });
  });
  if (tWriteTr > 0) {
    g.tex(`\\frac{\\sum_{j\\le k}\\lambda_j}{\\mathrm{tr}(\\Sigma)}`, 1712, 538, 28, 'formula', {
      color: P.gold,
      a: tWriteTr,
      write: tWriteTr,
    });
  }

  // Track Item 4: Impute Missing Matrix Entries (y: 650..820)
  const p4A = Math.max(intro * 0.28, tPca4);
  drawGlowDot(g, 1066, 738, 9, P.gold, {a: p4A, glow: 12, main: true});
  safeText(g, 'Impute Missing', 1192, 738, 24, 'anchor', {color: P.gold, a: p4A, weight: 700});

  const mx0 = 1378;
  const my0 = 668;
  const cw = 48;
  const ch = 34;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      const cx = mx0 + c * (cw + 6);
      const cy = my0 + r * (ch + 6);
      const isMissing = (r === 1 && c === 3) || (r === 2 && c === 1);
      if (isMissing) {
        const [aMiss, aFill] = crossfade(tImpute);
        g.rect([cx, cy, cw, ch], P.coral, 2.2, p4A * aMiss, false, true);
        safeText(g, 'NA', cx + cw * 0.5, cy + ch * 0.5, 20, 'anchor', {
          color: P.coral,
          a: p4A * aMiss,
          font: 'mono',
        });
        g.gradRect([cx, cy, cw, ch], P.green, P.gold, {
          a: p4A * aFill * 0.94,
          glow: 10,
          main: false,
        });
        drawGlowDot(g, cx + cw * 0.5, cy + ch * 0.5, 5.5, P.white, {a: p4A * aFill});
      } else {
        g.data([cx, cy, cw, ch], P.blue, p4A * 0.44);
      }
    }
  }
  if (tImpute > 0.35) {
    safeText(g, 'Keep Rows', 1734, 738, 22, 'anchor', {
      color: P.green,
      a: ease((tImpute - 0.35) / 0.65),
      weight: 700,
    });
  }
}

// ===========================================================================
// s59: From Classical Foundations to Modern Generative AI (2486f, stableFrames: [1174, 2113])
// ===========================================================================
function s59_from_em_to_modern_generative_ai(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  // Upper Probabilistic Lineage
  const tN1 = onAt(b, 320, 52);
  const tN2 = onAt(b, 580, 52);
  const tWriteKL = onAt(b, 600, 44); // done at 644 << 1174
  const tN3 = onAt(b, 820, 56);
  const tWriteVAE = onAt(b, 890, 44); // done at 934 << 1174
  const tN4 = onAt(b, 1080, 56); // done at 1136 < 1174
  // Lower Spectral Lineage
  const tS1 = onAt(b, 1360, 52);
  const tWriteSpec = onAt(b, 1440, 44); // done at 1484 << 2113
  const tS2 = onAt(b, 1550, 52);
  const tS3 = onAt(b, 1680, 56);
  const tWriteSVD = onAt(b, 1740, 44); // done at 1784 << 2113
  // Right 3D Generative Frontier Convergence
  const tFrontier = onAt(b, 1180, 96);
  const tReverse = onAt(b, 1980, 260); // reverse diffusion trajectories snap onto 3D manifold

  // --- UPPER THREAD: 1977 EM -> ELBO & KL -> 2013 VAE -> Diffusion Models ---
  const uy = 248;
  const uNodes: readonly {x: number; label: string; col: string; t: number}[] = [
    {x: 170, label: '1977 EM', col: P.gold, t: Math.max(intro * 0.45, tN1)},
    {x: 500, label: 'ELBO & KL', col: P.cyan, t: Math.max(intro * 0.32, tN2)},
    {x: 840, label: '2013 VAE', col: P.purple, t: Math.max(intro * 0.28, tN3)},
    {x: 1185, label: 'Diffusion Models', col: P.magenta, t: Math.max(intro * 0.25, tN4)},
  ];

  // Sweeping upper arcs
  for (let i = 0; i < 3; i++) {
    const aArc = uNodes[i + 1].t;
    const x0 = uNodes[i].x + 34;
    const x1 = uNodes[i + 1].x - 34;
    g.bezier([x0, uy], [mix(x0, x1, 0.4), uy - 34], [mix(x0, x1, 0.6), uy + 24], [x1, uy], uNodes[i + 1].col, {
      st: 3.4,
      a: aArc * 0.88,
      t: aArc,
      arrow: true,
      glow: 8,
      main: true,
    });
  }

  for (const nd of uNodes) {
    drawRing(g, nd.x, uy, 28, nd.col, {st: 3.2, a: nd.t, glow: 12, main: true});
    drawGlowDot(g, nd.x, uy, 9.5, nd.col, {a: nd.t, glow: 14});
    safeText(g, nd.label, nd.x, uy - 54, 24, 'anchor', {
      color: nd.col,
      a: nd.t,
      weight: 700,
    });
  }

  // Crisp mathematical signatures beneath upper lineage
  g.tex(`\\ell(\\theta) \\ge \\mathcal{L}(Q,\\theta)`, 170, uy + 62, 24, 'formula', {
    color: P.gold,
    a: uNodes[0].t,
  });
  if (tWriteKL > 0) {
    g.tex(`D_{\\mathrm{KL}}(Q\\,\\|\\,p) \\ge 0`, 500, uy + 62, 24, 'formula', {
      color: P.cyan,
      a: tWriteKL,
      write: tWriteKL,
    });
  }
  if (tWriteVAE > 0) {
    g.tex(`z = \\mu + \\sigma \\odot \\xi`, 840, uy + 62, 24, 'formula', {
      color: P.purple,
      a: tWriteVAE,
      write: tWriteVAE,
    });
  }
  g.tex(`\\nabla_x \\log p_t(x)`, 1185, uy + 62, 24, 'formula', {
    color: P.magenta,
    a: uNodes[3].t,
  });

  // --- LOWER THREAD: Spectral Theorem -> PCA & Eigenfaces -> Low-Rank Geometry ---
  const ly = 648;
  const lNodes: readonly {x: number; label: string; col: string; t: number}[] = [
    {x: 210, label: 'Spectral Theorem', col: P.green, t: Math.max(intro * 0.35, tS1)},
    {x: 635, label: 'PCA & Eigenfaces', col: P.cyan, t: Math.max(intro * 0.30, tS2)},
    {x: 1065, label: 'Low-Rank Geometry', col: P.lightCyan, t: Math.max(intro * 0.25, tS3)},
  ];

  for (let i = 0; i < 2; i++) {
    const aArc = lNodes[i + 1].t;
    const x0 = lNodes[i].x + 34;
    const x1 = lNodes[i + 1].x - 34;
    g.bezier([x0, ly], [mix(x0, x1, 0.4), ly + 32], [mix(x0, x1, 0.6), ly - 24], [x1, ly], lNodes[i + 1].col, {
      st: 3.4,
      a: aArc * 0.88,
      t: aArc,
      arrow: true,
      glow: 8,
      main: true,
    });
  }

  for (const nd of lNodes) {
    drawRing(g, nd.x, ly, 28, nd.col, {st: 3.2, a: nd.t, glow: 12, main: true});
    drawGlowDot(g, nd.x, ly, 9.5, nd.col, {a: nd.t, glow: 14});
    safeText(g, nd.label, nd.x, ly - 54, 24, 'anchor', {
      color: nd.col,
      a: nd.t,
      weight: 700,
    });
  }

  if (tWriteSpec > 0) {
    g.tex(`\\Sigma = U \\Lambda U^T`, 210, ly + 62, 26, 'formula', {
      color: P.green,
      a: tWriteSpec,
      write: tWriteSpec,
    });
  }
  g.tex(`y = U_k^T x`, 635, ly + 62, 26, 'formula', {
    color: P.cyan,
    a: lNodes[1].t,
  });
  if (tWriteSVD > 0) {
    g.tex(`X \\approx U_k \\Sigma_k V_k^T`, 1065, ly + 62, 26, 'formula', {
      color: P.lightCyan,
      a: tWriteSVD,
      write: tWriteSVD,
    });
  }

  // --- CONVERGING CURRENTS INTO RIGHT 3D GENERATIVE FRONTIER (cinema3d.ts) ---
  const frontA = Math.max(intro * 0.32, tFrontier);
  g.bezier([1220, uy], [1340, uy + 24], [1395, 360], [1470, 412], P.magenta, {
    st: 3.0,
    a: frontA * 0.88,
    t: frontA,
    arrow: true,
    glow: 10,
  });
  g.bezier([1102, ly], [1285, ly - 24], [1385, 540], [1470, 492], P.green, {
    st: 3.0,
    a: frontA * 0.88,
    t: frontA,
    arrow: true,
    glow: 10,
  });

  safeText(g, 'Generative Frontier', 1625, 114, 26, 'anchor', {
    color: P.gold,
    a: frontA * 0.96,
    weight: 700,
  });

  const yaw = -0.62 + 0.65 * ease(b.frame / 2486);
  const cam = makeCam3D({
    yaw,
    pitch: 0.40,
    dist: 4.9,
    cx: 1625,
    cy: 460,
    scale: 620,
  });

  // Glowing 3D latent manifold surface
  drawSurface3D(
    g,
    cam,
    (u, v) => 0.34 * Math.sin(u * 1.4) * Math.cos(v * 1.4),
    [-1.4, 1.4],
    [-1.2, 1.2],
    {
      nu: 12,
      nv: 10,
      color: P.purple,
      wireColor: P.cyan,
      wireSt: 0.75,
      a: frontA * 0.34,
      main: true,
    },
  );

  // Target luminous data ring on the 3D manifold
  const ringPts: Vec3[] = [];
  for (let i = 0; i <= 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    const rad = 0.95 + 0.16 * Math.cos(th * 2);
    ringPts.push([Math.cos(th) * rad, Math.sin(th) * rad * 0.72, 0.32 * Math.sin(th * 2)]);
  }
  drawCurve3D(g, cam, ringPts, P.gold, {st: 3.4, a: frontA * 0.95, glow: 12, main: true});

  // 16 Reverse-Diffusion trajectories flowing from noisy Gaussian halo onto the 3D data ring
  const [aNoise, aData] = crossfade(tReverse);
  for (const dp of DIFFUSION_PATHS_3D) {
    const pMid: Vec3 = [
      (dp.start[0] + dp.end[0]) * 0.5 + dp.midOffset[0],
      (dp.start[1] + dp.end[1]) * 0.5 + dp.midOffset[1],
      (dp.start[2] + dp.end[2]) * 0.5 + dp.midOffset[2],
    ];
    // Faint trajectory arc
    const arcPts: Vec3[] = [];
    for (let s = 0; s <= 10; s++) {
      const u = s / 10;
      const omt = 1 - u;
      arcPts.push([
        omt * omt * dp.start[0] + 2 * omt * u * pMid[0] + u * u * dp.end[0],
        omt * omt * dp.start[1] + 2 * omt * u * pMid[1] + u * u * dp.end[1],
        omt * omt * dp.start[2] + 2 * omt * u * pMid[2] + u * u * dp.end[2],
      ]);
    }
    drawCurve3D(g, cam, arcPts, P.magenta, {st: 1.4, a: frontA * 0.45});
    // Animated particle moving along quadratic Bezier
    const u = tReverse;
    const omt = 1 - u;
    const cur: Vec3 = [
      omt * omt * dp.start[0] + 2 * omt * u * pMid[0] + u * u * dp.end[0],
      omt * omt * dp.start[1] + 2 * omt * u * pMid[1] + u * u * dp.end[1],
      omt * omt * dp.start[2] + 2 * omt * u * pMid[2] + u * u * dp.end[2],
    ];
    drawProjPoint3D(g, cam, cur, 5.2, P.coral, frontA * aNoise * 0.88, 8);
    drawProjPoint3D(g, cam, cur, 6.2, P.gold, frontA * aData * 0.98, 12);
  }
}

// ===========================================================================
// s60: Unsupervised Finale & Bridge to ICA (2848f + 90f hold, stableFrames: [1330, 2421])
// ===========================================================================
function s60_unsupervised_finale_bridge(g: Stage, b: Clock): void {
  const intro = ease(b.frame / 36);
  const tEmEmblem = onAt(b, 160, 56);
  const tWriteEM = onAt(b, 420, 44); // done at 464 << 1330
  const tPcaEmblem = onAt(b, 510, 56);
  const tWritePCA = onAt(b, 760, 44); // done at 804 << 1330
  const tOrthoLimit = onAt(b, 1380, 64);
  const tMix = onAt(b, 1780, 64);
  const tWriteMix = onAt(b, 1890, 48); // done at 1938 << 2421
  const tUnmix = onAt(b, 2460, 140); // smoothly separates waveforms along oblique axes
  const tWriteICA = onAt(b, 2520, 48); // starts after 2421

  // --- LEFT WING: Two Enduring Workhorse Emblems (EM + PCA) ---
  safeText(g, 'EM & PCA', 405, 76, 28, 'anchor', {
    color: P.cyan,
    a: intro * 0.96,
    weight: 700,
  });

  // Upper-Left Emblem: EM (Soft Gaussian Ellipses + ELBO Arc)
  const emA = Math.max(intro * 0.45, tEmEmblem);
  drawEllipse2D(g, 290, 265, 118, 66, -0.32, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.2,
    a: emA * 0.84,
    fillAlpha: 0.14,
    glow: 8,
    main: true,
  });
  drawEllipse2D(g, 492, 285, 112, 62, 0.36, {
    fill: P.gold,
    line: P.gold,
    st: 2.2,
    a: emA * 0.84,
    fillAlpha: 0.14,
    glow: 8,
    main: true,
  });
  drawGlowDot(g, 290, 265, 6.5, P.cyan, {a: emA, glow: 10});
  drawGlowDot(g, 492, 285, 6.5, P.gold, {a: emA, glow: 10});
  safeText(g, 'EM', 132, 265, 26, 'anchor', {color: P.cyan, a: emA, weight: 700});
  if (tWriteEM > 0) {
    g.tex(`\\mathrm{ELBO}(x;Q,\\theta)`, 405, 392, 28, 'formula', {
      color: P.lightCyan,
      a: tWriteEM,
      write: tWriteEM,
    });
  }

  // Lower-Left Emblem: PCA (Tilted Ribbon + Orthogonal Eigenvectors u_1 perp u_2)
  const pcaA = Math.max(intro * 0.40, tPcaEmblem);
  const pcx = 405;
  const pcy = 626;
  const ang = -0.34;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  drawEllipse2D(g, pcx, pcy, 190, 56, ang, {
    fill: P.green,
    line: P.green,
    st: 1.8,
    a: pcaA * 0.72,
    fillAlpha: 0.12,
    main: true,
  });
  g.line([pcx - 196 * ca, pcy - 196 * sa, pcx + 196 * ca, pcy + 196 * sa], P.green, 3.4, pcaA, true, true, false, 10);
  g.line([pcx + 88 * sa, pcy - 88 * ca, pcx - 88 * sa, pcy + 88 * ca], P.cyan, 2.8, pcaA, true, false, false, 8);
  // Crisp 90-degree orthogonality corner square
  const sq = 16;
  g.path(
    [
      [pcx + sq * ca, pcy + sq * sa],
      [pcx + sq * ca + sq * sa, pcy + sq * sa - sq * ca],
      [pcx + sq * sa, pcy - sq * ca],
    ],
    P.gold,
    2.0,
    pcaA * 0.9,
  );
  safeText(g, 'PCA', 132, pcy, 26, 'anchor', {color: P.green, a: pcaA, weight: 700});
  if (tWritePCA > 0) {
    g.tex(`u_1 \\perp u_2`, 405, 778, 28, 'formula', {
      color: P.green,
      a: tWritePCA,
      write: tWritePCA,
    });
  }

  // Subtle vertical divider
  g.line([768, 120, 768, 808], P.axis, 1.4, intro * 0.5, false, false, true);

  // --- RIGHT WING: Non-Orthogonal Cocktail-Party Mixing & ICA Bridge (x: 840..1850) ---
  const rightA = Math.max(intro * 0.35, tOrthoLimit);
  safeText(g, 'Independent Sources', 1345, 76, 28, 'anchor', {
    color: P.gold,
    a: rightA * 0.96,
    weight: 700,
  });

  // Upper-Right: Acoustic Cocktail-Party Waveforms (Mixed x = As -> Teased Apart into s_1, s_2)
  const wx0 = 860;
  const wx1 = 1820;
  const wyTop = 186;
  const wyBot = 308;
  const waveAmp = 42;
  const waveA = Math.max(rightA * 0.45, tMix);

  // Smooth wave phase drift (stops cleanly before end of scene so 90f hold has 0 shimmer!)
  const driftPhase = 2.6 * ease(clamp((b.frame - 1780) / 1000));
  const sep = tUnmix;

  const wave1Pts: Point[] = [];
  const wave2Pts: Point[] = [];
  for (let i = 0; i <= 96; i++) {
    const u = i / 96;
    const x = mix(wx0, wx1, u);
    const tVal = u * 4.2 + driftPhase;
    const s1 = sourceWave1(tVal);
    const s2 = sourceWave2(tVal);
    // Mixed signals: x1 = 0.72*s1 + 0.58*s2, x2 = 0.52*s1 + 0.76*s2 -> unmixed back to pure s1, s2!
    const y1Val = mix(0.72 * s1 + 0.58 * s2, s1, sep);
    const y2Val = mix(0.52 * s1 + 0.76 * s2, s2, sep);
    wave1Pts.push([x, wyTop - y1Val * waveAmp]);
    wave2Pts.push([x, wyBot - y2Val * waveAmp]);
  }

  g.line([wx0, wyTop, wx1, wyTop], P.axis, 1.0, waveA * 0.45, false, false, true);
  g.line([wx0, wyBot, wx1, wyBot], P.axis, 1.0, waveA * 0.45, false, false, true);

  const [aMixCol, aSepCol] = crossfade(sep);
  // Mixed state in overlapping coral/purple; separated state in pure gold & magenta!
  g.path(wave1Pts, P.coral, 3.0, waveA * aMixCol * 0.9, true, false, 8);
  g.path(wave2Pts, P.purple, 3.0, waveA * aMixCol * 0.9, true, false, 8);
  g.path(wave1Pts, P.gold, 3.4, waveA * aSepCol * 0.96, true, false, 12);
  g.path(wave2Pts, P.magenta, 3.4, waveA * aSepCol * 0.96, true, false, 12);

  // Left labels: Mic 1 / Mic 2 -> s_1(t) / s_2(t) via phaseSwap
  const [aMic, aSrc] = phaseSwap(onAt(b, 2440, 64));
  safeText(g, 'Mic 1', wx0 - 16, wyTop, 21, 'anchor', {color: P.coral, a: waveA * aMic, align: 'right'});
  safeText(g, 'Mic 2', wx0 - 16, wyBot, 21, 'anchor', {color: P.purple, a: waveA * aMic, align: 'right'});
  g.tex(`s_1(t)`, wx0 - 16, wyTop, 24, 'formula', {color: P.gold, a: waveA * aSrc, align: 'right'});
  g.tex(`s_2(t)`, wx0 - 16, wyBot, 24, 'formula', {color: P.magenta, a: waveA * aSrc, align: 'right'});

  // Lower-Right: Oblique Non-Orthogonal Mixing Geometry (x = A s vs Orthogonal PCA Axes)
  const icx = 1320;
  const icy = 610;
  const sc = 128;

  // Parallelogram boundary showing independent uniform source support under oblique A
  const a1: Point = [0.94 * sc * 1.15, -0.34 * sc * 1.15];
  const a2: Point = [0.30 * sc * 1.15, -0.95 * sc * 1.15];
  g.poly(
    [
      [icx - a1[0] - a2[0], icy - a1[1] - a2[1]],
      [icx + a1[0] - a2[0], icy + a1[1] - a2[1]],
      [icx + a1[0] + a2[0], icy + a1[1] + a2[1]],
      [icx - a1[0] + a2[0], icy - a1[1] + a2[1]],
    ],
    {fill: P.purple, line: P.gloss, st: 1.5, a: rightA * 0.65, fillAlpha: 0.12, main: true},
  );

  // Scatter points inside oblique parallelogram
  for (const [x1, x2] of ICA_SCATTER_2D) {
    drawGlowDot(g, icx + x1 * sc, icy - x2 * sc, 4.8, P.lightCyan, {a: rightA * 0.78, glow: 5});
  }

  // Orthogonal PCA axes (dashed dimmed cyan — fail to align with oblique edges!)
  const pAng = -Math.PI / 4;
  const pca1X = Math.cos(pAng) * 195;
  const pca1Y = Math.sin(pAng) * 195;
  g.line([icx - pca1X, icy - pca1Y, icx + pca1X, icy + pca1Y], P.axis, 2.0, rightA * 0.78, false, false, true);
  g.line([icx + pca1Y * 0.75, icy - pca1X * 0.75, icx - pca1Y * 0.75, icy + pca1X * 0.75], P.axis, 2.0, rightA * 0.78, false, false, true);
  safeText(g, 'Orthogonal', icx + pca1X + 92, icy + pca1Y - 18, 20, 'anchor', {
    color: P.gloss,
    a: rightA * 0.85,
  });

  // Glowing non-orthogonal independent source directions a_1 (gold) and a_2 (magenta)
  const dirA = Math.max(rightA * 0.45, tMix);
  g.line([icx, icy, icx + a1[0] * 1.18, icy + a1[1] * 1.18], P.gold, 3.8, dirA, true, true, false, 12);
  g.line([icx, icy, icx + a2[0] * 1.18, icy + a2[1] * 1.18], P.magenta, 3.8, dirA, true, true, false, 12);
  g.tex(`a_1`, icx + a1[0] * 1.38, icy + a1[1] * 1.34, 26, 'formula', {color: P.gold, a: dirA});
  g.tex(`a_2`, icx + a2[0] * 1.32 - 18, icy + a2[1] * 1.32 - 12, 26, 'formula', {color: P.magenta, a: dirA});

  // Linear mixing equation x = A s (done at 1938 << 2421)
  if (tWriteMix > 0) {
    g.tex(`x = \\textcolor{${P.gold}}{A}\\, \\textcolor{${P.magenta}}{s}`,
      1695,
      548,
      36,
      'formula',
      {color: P.white, a: tWriteMix, write: tWriteMix},
    );
  }
  // Unmixing foreshadowing equation s = W x (starts after 2421)
  if (tWriteICA > 0) {
    g.tex(`\\hat{s} = \\textcolor{${P.cyan}}{W}\\, x`,
      1695,
      628,
      34,
      'formula',
      {color: P.white, a: tWriteICA, write: tWriteICA},
    );
    safeText(g, 'ICA', 1695, 700, 28, 'anchor', {
      color: P.gold,
      a: tWriteICA,
      weight: 700,
    });
  }
}

const scenes: Record<string, Draw> = {
  s51_compression_and_visualization,
  s52_preprocessing_and_vc_dimension,
  s53_denoising_signal_vs_noise,
  s54_eigenfaces_setup,
  s55_eigenfaces_retrieval,
  s56_pca_assumptions_vs_em,
  s57_unsupervised_duality_plate,
  s58_missing_data_and_practical_checklist,
  s59_from_em_to_modern_generative_ai,
  s60_unsupervised_finale_bridge,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
