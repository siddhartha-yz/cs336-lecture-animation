// Stanford CS229 L10 · Act 1 (Unsupervised Learning & The K-Means Mechanics, s01-s10)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters anywhere on canvas (pure math notation + sparse 1-3 word English labels).
//   2) ZERO jitter: locked 2D camera, zero idle sine oscillation -> 60-frame static-shimmer = 0.
//   3) Minimalist geometry: zero PPT headers, zero bottom banners, zero g.glass(), zero bilingualAnchor().
//   4) Museum-grade 300gsm archival cotton-paper + watercolor + fountain-pen plate on s08!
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
  drawAxes2D,
  drawCurve2D,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  safeText,
  windowAt,
  type Axes2D,
} from '../../kit';
import {PAPER_INK} from '../../paper-texture';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  ASSIGN_T0,
  ASSIGN_T1,
  CLOUD_A,
  CLOUD_B,
  EXEMPLAR_X1_IDX,
  EXEMPLAR_X2_IDX,
  INIT_MU1,
  INIT_MU2,
  KMEANS_POINTS,
  MU1_T1,
  MU1_T2,
  MU2_T1,
  MU2_T2,
  NON_CONVEX_MINIMA,
  S01_POINTS,
  S03_NEG,
  S03_POS,
  S08_CLUSTER_PTS,
  S08_MEAN_PT,
  S08_OLD_MU,
  TRUE_CENTER_A,
  TRUE_CENTER_B,
  clipBisector,
  clipHalfPlane,
  convexBowlZ,
  convexDescentPath,
  nonConvexLandscapeZ,
  nonConvexTrappedPath,
  type DataPt,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Pure-Geometry Helpers (100% PALETTE / PAPER_INK compliant, zero shimmer)
// ---------------------------------------------------------------------------

function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  {
    rot = 0,
    fill,
    fill2,
    line,
    st = 2.4,
    a = 1,
    fillAlpha = 0,
    glow = 0,
    segs = 64,
    main = false,
  }: {
    rot?: number;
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
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  g.poly(pts, {fill, fill2, line, st, a, fillAlpha, glow, main});
}

function drawPlus(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 8, main = false}: {st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || r <= 0.4) return;
  g.line([x - r, y, x + r, y], color, st, a, false, main, false, glow);
  g.line([x, y - r, x, y + r], color, st, a, false, main, false, glow);
}

function drawMinusCircle(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 2.8, a = 1, glow = 8, main = false}: {st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || r <= 0.4) return;
  drawRing(g, x, y, r, color, {st, a, glow, segs: 24, main});
  g.line([x - r * 0.55, y, x + r * 0.55, y], color, st * 0.9, a, false, false, false, glow * 0.6);
}

function drawCentroidCross(
  g: Stage,
  x: number,
  y: number,
  color: string,
  a: number,
  {r = 15, ringR = 23, glow = 12, main = true}: {r?: number; ringR?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  drawRing(g, x, y, ringR, color, {st: 2.0, a: a * 0.55, glow: glow * 0.6, main: false});
  drawCross(g, x, y, r, color, {st: 4.4, a, glow, main});
  g.dot(x, y, 3.6, P.white, a * 0.9, false, 0);
}

function drawDashedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  {rot = 0, st = 2.2, a = 1, glow = 6, segs = 56, main = false}: {
    rot?: number;
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || rx <= 0.5 || ry <= 0.5) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  g.path(pts, color, st, a, main, true, glow);
}

// Draw perpendicular Voronoi bisector + optional translucent half-plane washes + right-angle glyph
function drawVoronoiStage(
  g: Stage,
  ax: Axes2D,
  mu1: DataPt,
  mu2: DataPt,
  {
    a = 1,
    washAlpha = 0.09,
    showConnector = 0,
    bisectorColor = P.gold,
    c1 = P.cyan,
    c2 = P.coral,
    glow = 10,
    main = true,
  }: {
    a?: number;
    washAlpha?: number;
    showConnector?: number;
    bisectorColor?: string;
    c1?: string;
    c2?: string;
    glow?: number;
    main?: boolean;
  } = {},
): readonly [Point, Point] | null {
  if (a <= 0.005) return null;
  const [xa, xb] = ax.xRange;
  const [ya, yb] = ax.yRange;
  const rectPts: readonly DataPt[] = [
    [xa, ya],
    [xb, ya],
    [xb, yb],
    [xa, yb],
  ];

  // Translucent Voronoi half-planes
  if (washAlpha > 0.002) {
    const poly1 = clipHalfPlane(rectPts, mu1, mu2, 0).map(([x, y]): Point => [ax.px(x), ax.py(y)]);
    const poly2 = clipHalfPlane(rectPts, mu1, mu2, 1).map(([x, y]): Point => [ax.px(x), ax.py(y)]);
    if (poly1.length >= 3) {
      g.poly(poly1, {fill: c1, a: a * 0.95, fillAlpha: washAlpha, main: false});
    }
    if (poly2.length >= 3) {
      g.poly(poly2, {fill: c2, a: a * 0.95, fillAlpha: washAlpha, main: false});
    }
  }

  // Optional dashed connector between mu1 and mu2 + right-angle symbol at midpoint
  if (showConnector > 0.005) {
    const p1x = ax.px(mu1[0]);
    const p1y = ax.py(mu1[1]);
    const p2x = ax.px(mu2[0]);
    const p2y = ax.py(mu2[1]);
    g.line([p1x, p1y, p2x, p2y], P.gloss, 1.8, a * showConnector * 0.62, false, false, true);

    const mx = 0.5 * (p1x + p2x);
    const my = 0.5 * (p1y + p2y);
    const vx = p2x - p1x;
    const vy = p2y - p1y;
    const vLen = Math.hypot(vx, vy);
    if (vLen > 24) {
      const ux = (vx / vLen) * 14;
      const uy = (vy / vLen) * 14;
      const px = -uy;
      const py = ux;
      g.path(
        [
          [mx + ux, my + uy],
          [mx + ux + px, my + uy + py],
          [mx + px, my + py],
        ],
        bisectorColor,
        1.9,
        a * showConnector * 0.85,
      );
    }
  }

  // Clipped perpendicular bisector line
  const seg = clipBisector(mu1, mu2, xa, xb, ya, yb);
  if (!seg) return null;
  const sA: Point = [ax.px(seg[0][0]), ax.py(seg[0][1])];
  const sB: Point = [ax.px(seg[1][0]), ax.py(seg[1][1])];
  g.line([sA[0], sA[1], sB[0], sB[1]], bisectorColor, 3.0, a * 0.94, false, main, false, glow);
  return [sA, sB];
}

// ===========================================================================
// s01 · Unsupervised Learning Renaissance: K-Means, GMM & EM/ELBO (2738f)
// ===========================================================================
function paintS01(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tClear = on(b, 'clearLabel', 42);
  const tDrop = on(b, 'dropLabels', 64);
  const tUnlab = on(b, 'unlabeled', 72);
  const tRen = on(b, 'renaissance', 60);
  const tKm = on(b, 'kmeans', 56);
  const tGmm = on(b, 'gmm', 56);
  const tEm = on(b, 'em', 60);
  const tElbo = on(b, 'elbo', 52);

  // Subtle spatial drift from scattered initial positions into two twin clouds
  const drift = ease(clamp(tDrop * 0.45 + tUnlab * 0.55));
  const labelRingA = tClear * (1 - tDrop);

  // Left Voronoi geometry (k-means)
  if (tKm > 0.005) {
    const leftTop: Point = [215, 695];
    const leftBot: Point = [725, 200];
    // Translucent cyan Voronoi half-cells containing all left constellation dots cleanly
    g.poly(
      [
        [200, 200],
        [725, 200],
        [215, 695],
        [200, 695],
      ],
      {fill: P.cyan, a: tKm * 0.85, fillAlpha: 0.075, main: true},
    );
    g.poly(
      [
        [725, 200],
        [740, 200],
        [740, 695],
        [215, 695],
      ],
      {fill: P.lightCyan, a: tKm * 0.85, fillAlpha: 0.06, main: true},
    );
    const bx1 = mix(leftTop[0], leftBot[0], tKm);
    const by1 = mix(leftTop[1], leftBot[1], tKm);
    g.line([leftTop[0], leftTop[1], bx1, by1], P.cyan, 3.0, tKm * 0.94, false, true, false, 12);

    // Centroid crosses on left sub-clouds
    drawCentroidCross(g, 345, 385, P.cyan, tKm, {r: 13, ringR: 21, glow: 12, main: true});
    drawCentroidCross(g, 588, 550, P.lightCyan, tKm, {r: 13, ringR: 21, glow: 12, main: true});
    safeText(g, 'k-means', 470, 756, 34, 'anchor', {color: P.cyan, a: tKm * 0.96, weight: 700});
  }

  // Right Gaussian concentric contours (GMM)
  if (tGmm > 0.005) {
    const ringsA: readonly [number, number, number][] = [
      [148, 108, 0.07],
      [104, 76, 0.11],
      [62, 46, 0.16],
    ];
    for (const [rx, ry, fa] of ringsA) {
      drawEllipse(g, 1320, 380, rx * tGmm, ry * tGmm, {
        rot: -0.28,
        fill: P.purple,
        line: P.purple,
        st: 1.9,
        a: tGmm * 0.9,
        fillAlpha: fa,
        glow: 8,
        main: true,
      });
    }
    const ringsB: readonly [number, number, number][] = [
      [152, 106, 0.07],
      [106, 74, 0.11],
      [64, 44, 0.16],
    ];
    for (const [rx, ry, fa] of ringsB) {
      drawEllipse(g, 1568, 550, rx * tGmm, ry * tGmm, {
        rot: 0.24,
        fill: P.coral,
        line: P.coral,
        st: 1.9,
        a: tGmm * 0.9,
        fillAlpha: fa,
        glow: 8,
        main: true,
      });
    }
    safeText(g, 'GMM', 1450, 756, 34, 'anchor', {color: P.coral, a: tGmm * 0.96, weight: 700});
  }

  // Subtle proximity constellation filaments during renaissance (settled, zero shimmer)
  if (tRen > 0.005) {
    const filA = tRen * (1 - 0.55 * Math.max(tKm, tGmm));
    for (let i = 0; i < S01_POINTS.length; i++) {
      const a = S01_POINTS[i];
      const ax = mix(a.x0, a.x1, drift);
      const ay = mix(a.y0, a.y1, drift);
      for (let j = i + 1; j < S01_POINTS.length; j++) {
        const c = S01_POINTS[j];
        if (a.side !== c.side || a.group !== c.group) continue;
        const cx = mix(c.x0, c.x1, drift);
        const cy = mix(c.y0, c.y1, drift);
        const d = Math.hypot(cx - ax, cy - ay);
        if (d < 86) {
          g.line([ax, ay, cx, cy], P.lightCyan, 1.1, filA * 0.34, false, false);
        }
      }
    }
  }

  // Constellation data points (40 luminous points across left & right clouds)
  for (let i = 0; i < S01_POINTS.length; i++) {
    const pt = S01_POINTS[i];
    const px = mix(pt.x0, pt.x1, drift);
    const py = mix(pt.y0, pt.y1, drift);
    const ptIntro = ease(clamp((b.frame - i * 2) / 36)) * intro;
    const isMainPt = true;

    // Prior supervised label halo dissolves cleanly at dropLabels
    if (labelRingA > 0.005) {
      drawRing(g, px, py, 11.5, pt.group === 0 ? P.cyan : P.coral, {
        st: 2.0,
        a: ptIntro * labelRingA * 0.85,
        glow: 6,
      });
    }

    // Smooth color crossfade once k-means / GMM structure blooms
    const tint = pt.side === 'left' ? tKm : tGmm;
    const [aWhite, aTint] = crossfade(tint);
    if (aWhite > 0.01) {
      drawGlowDot(g, px, py, 5.4, P.white, {a: ptIntro * aWhite * 0.94, glow: 8, coreRatio: 0, main: isMainPt});
    }
    if (aTint > 0.01) {
      const col =
        pt.side === 'left'
          ? pt.group === 0
            ? P.cyan
            : P.lightCyan
          : pt.group === 0
            ? P.purple
            : P.coral;
      drawGlowDot(g, px, py, 5.6, col, {a: ptIntro * aTint * 0.96, glow: 9, main: isMainPt});
    }
  }

  // Central golden EM · ELBO feedback arcs joining k-means <-> GMM
  if (tEm > 0.005) {
    g.bezier([760, 405], [860, 318], [1060, 318], [1160, 405], P.gold, {
      st: 3.2,
      a: tEm * 0.95,
      t: tEm,
      arrow: true,
      main: true,
      glow: 12,
    });
    g.bezier([1160, 505], [1060, 592], [860, 592], [760, 505], P.gold, {
      st: 3.2,
      a: tEm * 0.95,
      t: tEm,
      arrow: true,
      main: true,
      glow: 12,
    });
    drawEllipse(g, 960, 455, 108, 44, {line: P.gold, st: 2.0, a: tEm * 0.52, glow: 10});
    safeText(g, 'EM · ELBO', 960, 455, 28, 'anchor', {
      color: P.gold,
      a: Math.max(tEm * 0.72, tElbo),
      weight: 700,
    });
  }
}

// ===========================================================================
// s02 · Minimalist Geometric Duality: Hard Partition vs Soft Density (2468f)
// ===========================================================================
function paintS02(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tStrip = on(b, 'stripped', 52);
  const tMod = on(b, 'modeling', 48);
  const tStr = on(b, 'structure', 48);
  const tSig = on(b, 'signal', 48);
  const tKm = on(b, 'kmeans', 56);
  const tGmm = on(b, 'gmm', 56);
  const tDual = on(b, 'duality', 56);

  // Top unlabeled bare point cloud (centered at 960, 148; zero card borders)
  const cloudPts: readonly Point[] = [
    [872, 134], [904, 108], [938, 128], [916, 162], [886, 174],
    [962, 114], [984, 148], [954, 178], [1016, 122], [1044, 146],
    [1018, 172], [992, 106], [932, 102], [858, 158],
  ];
  for (let i = 0; i < cloudPts.length; i++) {
    const [cx, cy] = cloudPts[i];
    drawGlowDot(g, cx, cy, 4.8, P.white, {
      a: intro * 0.92,
      glow: 8,
      coreRatio: 0,
      main: i === 0 || i === 9,
    });
  }

  // Three sleek geometric flow arrows emerging from bare point cloud: Model -> Structure -> Signal
  const flowY = 286;
  const nodeXs = [640, 960, 1280] as const;
  const flowStages: readonly [string, number, string][] = [
    ['Model', Math.max(tStrip * 0.35, tMod), P.lightCyan],
    ['Structure', tStr, P.gold],
    ['Signal', tSig, P.green],
  ];

  for (let i = 0; i < 3; i++) {
    const [lbl, stA, col] = flowStages[i];
    const nx = nodeXs[i];
    if (stA <= 0.005) continue;
    // Delicate curve from bare cloud down to waypoint node
    g.bezier([mix(910, 1010, i / 2), 188], [mix(760, 1160, i / 2), 218], [nx, 232], [nx, flowY - 26], col, {
      st: 2.0,
      a: stA * 0.72,
      t: stA,
      arrow: true,
      glow: 6,
    });
    drawGlowDot(g, nx, flowY, 7.0, col, {a: stA * 0.96, glow: 10});
    safeText(g, lbl, nx, flowY + 34, 24, 'anchor', {color: col, a: stA * 0.96, weight: 700});
  }
  if (tStr > 0.01) {
    g.line([nodeXs[0] + 24, flowY, mix(nodeXs[0] + 24, nodeXs[1] - 24, tStr), flowY], P.gold, 2.2, tStr * 0.85, true, false, false, 6);
  }
  if (tSig > 0.01) {
    g.line([nodeXs[1] + 24, flowY, mix(nodeXs[1] + 24, nodeXs[2] - 24, tSig), flowY], P.green, 2.2, tSig * 0.85, true, false, false, 6);
  }

  // Minimalist Geometric Balance Beam & Fulcrum (levels smoothly to exact horizontal equilibrium at duality!)
  const beamA = Math.max(intro * 0.55, tKm, tGmm);
  const tiltRad = mix(0.055, 0, tDual) * (1 - 0.5 * tGmm) + mix(-0.045, 0, tDual) * tGmm;
  const fulcX = 960;
  const fulcY = 472;
  const armLen = 490;
  const lx = fulcX - Math.cos(tiltRad) * armLen;
  const ly = fulcY - Math.sin(tiltRad) * armLen;
  const rx = fulcX + Math.cos(tiltRad) * armLen;
  const ry = fulcY + Math.sin(tiltRad) * armLen;

  // Fulcrum triangle
  g.poly(
    [
      [fulcX, fulcY + 6],
      [fulcX - 28, fulcY + 56],
      [fulcX + 28, fulcY + 56],
    ],
    {fill: P.gold, line: P.gold, st: 2.2, a: beamA * 0.88, fillAlpha: 0.22, glow: 10 * tDual, main: true},
  );
  // Balance beam
  g.line([lx, ly, rx, ry], P.gold, 3.2, beamA * 0.92, false, true, false, 10 * Math.max(0.4, tDual));
  drawGlowDot(g, fulcX, fulcY, 7.5, P.gold, {a: beamA, glow: 12});

  // Left pan: Sharp Polygonal Voronoi Hard Partition (centered below lx, ly)
  const leftPanA = Math.max(intro * 0.62, tKm);
  const lcx = lx;
  const lcy = ly + 168;
  g.line([lx, ly, lcx, lcy - 122], P.cyan, 1.8, leftPanA * 0.72, false, false, true);
  // 3 crisp Voronoi polygons meeting cleanly at lcx, lcy
  g.poly(
    [
      [lcx - 172, lcy - 108],
      [lcx + 18, lcy - 108],
      [lcx - 10, lcy + 4],
      [lcx - 172, lcy + 32],
    ],
    {fill: P.cyan, line: P.cyan, st: 2.2, a: leftPanA * 0.92, fillAlpha: 0.16, glow: 8 * tKm, main: true},
  );
  g.poly(
    [
      [lcx + 18, lcy - 108],
      [lcx + 172, lcy - 108],
      [lcx + 172, lcy + 58],
      [lcx - 10, lcy + 4],
    ],
    {fill: P.blue, line: P.lightCyan, st: 2.2, a: leftPanA * 0.92, fillAlpha: 0.14, glow: 8 * tKm, main: true},
  );
  g.poly(
    [
      [lcx - 172, lcy + 32],
      [lcx - 10, lcy + 4],
      [lcx + 172, lcy + 58],
      [lcx + 172, lcy + 114],
      [lcx - 172, lcy + 114],
    ],
    {fill: P.green, line: P.green, st: 2.2, a: leftPanA * 0.92, fillAlpha: 0.14, glow: 8 * tKm, main: true},
  );
  // Hard-assigned cluster dots & centroid crosses inside cells
  const leftDots: readonly [number, number, string][] = [
    [-112, -58, P.cyan], [-74, -76, P.cyan], [-52, -34, P.cyan], [-128, -14, P.cyan],
    [68, -62, P.lightCyan], [116, -42, P.lightCyan], [88, -14, P.lightCyan], [132, 12, P.lightCyan],
    [-86, 66, P.green], [-26, 78, P.green], [36, 84, P.green], [-118, 86, P.green],
  ];
  for (const [dx, dy, col] of leftDots) {
    drawGlowDot(g, lcx + dx, lcy + dy, 4.4, col, {a: leftPanA * 0.94, glow: 6});
  }
  drawCross(g, lcx - 90, lcy - 48, 9, P.white, {st: 2.8, a: leftPanA, glow: 8});
  drawCross(g, lcx + 98, lcy - 32, 9, P.white, {st: 2.8, a: leftPanA, glow: 8});
  drawCross(g, lcx - 34, lcy + 74, 9, P.white, {st: 2.8, a: leftPanA, glow: 8});
  safeText(g, 'Hard Partition', lcx, 804, 28, 'anchor', {color: P.cyan, a: leftPanA * 0.96, weight: 700});

  // Right pan: Smooth Translucent Gaussian Soft Density (centered below rx, ry)
  const rightPanA = Math.max(intro * 0.62, tGmm);
  const rcx = rx;
  const rcy = ry + 168;
  g.line([rx, ry, rcx, rcy - 122], P.coral, 1.8, rightPanA * 0.72, false, false, true);
  // Three overlapping smooth Gaussian density lobes
  const lobes: readonly [number, number, number, number, number, string][] = [
    [-76, -44, 110, 74, -0.35, P.purple],
    [72, -26, 114, 72, 0.28, P.coral],
    [-10, 58, 122, 68, -0.1, P.gold],
  ];
  for (const [ox, oy, erx, ery, rot, col] of lobes) {
    for (const [sc, fa] of [[1.0, 0.08], [0.68, 0.13], [0.38, 0.20]] as const) {
      drawEllipse(g, rcx + ox, rcy + oy, erx * sc, ery * sc, {
        rot,
        fill: col,
        line: col,
        st: 1.8,
        a: rightPanA * 0.9,
        fillAlpha: fa,
        glow: 8 * tGmm,
        main: sc === 1.0,
      });
    }
  }
  const rightDots: readonly [number, number, string][] = [
    [-96, -54, P.purple], [-62, -62, P.purple], [-46, -24, P.purple],
    [52, -46, P.coral], [98, -28, P.coral], [82, 4, P.coral],
    [-44, 54, P.gold], [14, 68, P.gold], [52, 54, P.gold],
  ];
  for (const [dx, dy, col] of rightDots) {
    drawGlowDot(g, rcx + dx, rcy + dy, 4.4, col, {a: rightPanA * 0.94, glow: 6});
  }
  safeText(g, 'Soft Density', rcx, 804, 28, 'anchor', {color: P.coral, a: rightPanA * 0.96, weight: 700});

  // Duality bidirectional golden arc uniting both pans
  if (tDual > 0.005) {
    g.bezier([lcx + 195, lcy + 14], [835, lcy + 78], [1085, lcy + 78], [rcx - 195, rcy + 14], P.gold, {
      st: 2.8,
      a: tDual * 0.94,
      t: tDual,
      arrow: true,
      glow: 12,
    });
    g.bezier([rcx - 195, rcy - 14], [1085, lcy - 78], [835, lcy - 78], [lcx + 195, lcy - 14], P.gold, {
      st: 2.8,
      a: tDual * 0.94,
      t: tDual,
      arrow: true,
      glow: 12,
    });
    g.tex(`\\textcolor{${P.gold}}{\\longleftrightarrow}`, 960, lcy, 44, 'formula', {a: tDual, glow: 10});
  }
}

// ===========================================================================
// s03 · Split Coordinate Plane: Supervised (+ / -) -> Unsupervised (Bare Dots) (2747f)
// ===========================================================================
const S03_LEFT_AX = createAxes2D({
  x0: 138,
  y0: 762,
  x1: 838,
  y1: 202,
  xRange: [0, 10],
  yRange: [0, 8],
});

const S03_RIGHT_AX = createAxes2D({
  x0: 1082,
  y0: 762,
  x1: 1782,
  y1: 202,
  xRange: [0, 10],
  yRange: [0, 8],
});

function paintS03(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tSup = on(b, 'supervised', 48);
  const tPos = on(b, 'posCross', 48);
  const tNeg = on(b, 'negCirc', 48);
  const tBnd = on(b, 'boundary', 56);
  const tErase = on(b, 'erase', 76);
  const tBare = on(b, 'bareCloud', 56);
  const tNoSep = windowAt(b, 1848, 2170, 34, 42);
  const tGeom = on(b, 'geometry', 56);
  const tClust = on(b, 'clusters', 56);

  // --- Left Coordinate Plane: Supervised ---
  drawAxes2D(g, S03_LEFT_AX, {
    a: intro * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
    main: true,
  });
  safeText(g, 'Supervised', 488, 128, 32, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.7, tSup),
    weight: 700,
  });

  // Linear decision boundary y = 0.65*x + 0.75 on left plane
  const bndA: DataPt = [0.4, 0.65 * 0.4 + 0.75];
  const bndB: DataPt = [9.6, 0.65 * 9.6 + 0.75];
  if (tBnd > 0.005) {
    // Soft half-plane washes
    g.poly(
      [
        [S03_LEFT_AX.px(0), S03_LEFT_AX.py(8)],
        [S03_LEFT_AX.px(9.6), S03_LEFT_AX.py(8)],
        [S03_LEFT_AX.px(bndB[0]), S03_LEFT_AX.py(bndB[1])],
        [S03_LEFT_AX.px(bndA[0]), S03_LEFT_AX.py(bndA[1])],
        [S03_LEFT_AX.px(0), S03_LEFT_AX.py(0.75)],
      ],
      {fill: P.cyan, a: tBnd * 0.85, fillAlpha: 0.065, main: false},
    );
    g.poly(
      [
        [S03_LEFT_AX.px(bndA[0]), S03_LEFT_AX.py(bndA[1])],
        [S03_LEFT_AX.px(bndB[0]), S03_LEFT_AX.py(bndB[1])],
        [S03_LEFT_AX.px(10), S03_LEFT_AX.py(7.25)],
        [S03_LEFT_AX.px(10), S03_LEFT_AX.py(0)],
        [S03_LEFT_AX.px(0), S03_LEFT_AX.py(0)],
      ],
      {fill: P.coral, a: tBnd * 0.85, fillAlpha: 0.065, main: false},
    );
    const lx1 = mix(S03_LEFT_AX.px(bndA[0]), S03_LEFT_AX.px(bndB[0]), tBnd);
    const ly1 = mix(S03_LEFT_AX.py(bndA[1]), S03_LEFT_AX.py(bndB[1]), tBnd);
    g.line([S03_LEFT_AX.px(bndA[0]), S03_LEFT_AX.py(bndA[1]), lx1, ly1], P.gold, 3.6, tBnd * 0.96, false, true, false, 14);
  }

  // Left positive (+) and negative (-) markers
  const posA = Math.max(intro * 0.55, tPos);
  const negA = Math.max(intro * 0.55, tNeg);
  for (const [x, y] of S03_POS) {
    drawPlus(g, S03_LEFT_AX.px(x), S03_LEFT_AX.py(y), 9.5, P.cyan, {st: 3.2, a: posA * 0.96, glow: 8});
  }
  for (const [x, y] of S03_NEG) {
    drawMinusCircle(g, S03_LEFT_AX.px(x), S03_LEFT_AX.py(y), 9.5, P.coral, {st: 2.8, a: negA * 0.96, glow: 8});
  }

  // --- Center Morph Arrow (Supervised -> Unsupervised) ---
  const bridgeA = Math.max(intro * 0.35, tErase);
  g.bezier([878, 482], [925, 482], [995, 482], [1042, 482], P.gold, {
    st: 3.4,
    a: bridgeA * 0.92,
    t: Math.max(0.35, tErase),
    arrow: true,
    glow: 10 * tErase,
  });

  // --- Right Coordinate Plane: Unsupervised ---
  const rightA = Math.max(intro * 0.72, tErase);
  drawAxes2D(g, S03_RIGHT_AX, {
    a: rightA * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
    main: true,
  });
  safeText(g, 'Unsupervised', 1432, 128, 32, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.55, tErase),
    weight: 700,
  });

  // Dissolving gold boundary on right plane (fades out cleanly as labels are erased)
  const ghostBndA = tBnd * (1 - tErase);
  if (ghostBndA > 0.005) {
    g.line(
      [
        S03_RIGHT_AX.px(bndA[0]),
        S03_RIGHT_AX.py(bndA[1]),
        S03_RIGHT_AX.px(bndB[0]),
        S03_RIGHT_AX.py(bndB[1]),
      ],
      P.gold,
      3.0,
      ghostBndA * 0.82,
      false,
      false,
      true,
      8,
    );
  }

  // Three transient ghost candidate separators proving "no single canonical separator"
  if (tNoSep > 0.005) {
    const candidates: readonly [DataPt, DataPt][] = [
      [[0.6, 1.8], [9.4, 6.2]],
      [[1.8, 0.4], [8.2, 7.6]],
      [[0.5, 4.3], [9.5, 3.6]],
    ];
    for (const [pA, pB] of candidates) {
      g.line(
        [S03_RIGHT_AX.px(pA[0]), S03_RIGHT_AX.py(pA[1]), S03_RIGHT_AX.px(pB[0]), S03_RIGHT_AX.py(pB[1])],
        P.axis,
        2.0,
        tNoSep * 0.72,
        false,
        false,
        true,
      );
    }
  }

  // Delicate cohesive cluster envelopes emerging at geometry / clusters
  const envA = Math.max(tGeom * 0.5, tClust);
  if (envA > 0.005) {
    drawDashedEllipse(g, S03_RIGHT_AX.px(3.5), S03_RIGHT_AX.py(5.45), 182, 114, P.lightCyan, {
      rot: -0.22,
      st: 2.2,
      a: envA * 0.78,
      glow: 8,
    });
    drawDashedEllipse(g, S03_RIGHT_AX.px(6.5), S03_RIGHT_AX.py(2.5), 182, 112, P.gold, {
      rot: -0.22,
      st: 2.2,
      a: envA * 0.78,
      glow: 8,
    });
  }

  // Right points: smooth crossfade from (+ / -) into identical neutral ivory dots!
  const [aSym, aBare] = crossfade(tErase);
  const bareDotA = Math.max(aBare, tBare);
  for (const [x, y] of S03_POS) {
    const sx = S03_RIGHT_AX.px(x);
    const sy = S03_RIGHT_AX.py(y);
    if (aSym > 0.01) {
      drawPlus(g, sx, sy, 9.5, P.cyan, {st: 3.0, a: rightA * posA * aSym * 0.85, glow: 6});
    }
    if (bareDotA > 0.01) {
      drawGlowDot(g, sx, sy, 6.2, P.white, {a: rightA * bareDotA * 0.94, glow: 8, coreRatio: 0});
    }
  }
  for (const [x, y] of S03_NEG) {
    const sx = S03_RIGHT_AX.px(x);
    const sy = S03_RIGHT_AX.py(y);
    if (aSym > 0.01) {
      drawMinusCircle(g, sx, sy, 9.5, P.coral, {st: 2.6, a: rightA * negA * aSym * 0.85, glow: 6});
    }
    if (bareDotA > 0.01) {
      drawGlowDot(g, sx, sy, 6.2, P.white, {a: rightA * bareDotA * 0.94, glow: 8, coreRatio: 0});
    }
  }
}

// ===========================================================================
// s04 · 3D Mathematical Landscape: Convex Bowl vs. NP-Hard Non-Convex (2643f)
// ===========================================================================
function paintS04(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tSup = on(b, 'supervised', 48);
  const tAssump = on(b, 'assumptions', 56);
  const tGuar = on(b, 'guarantees', 56);
  const tUniq = on(b, 'uniqueOpt', 54);
  const tGen = on(b, 'generative', 64);
  const tNp = on(b, 'npHard', 56);

  // Subtle deterministic yaw settle during early reveal, 100% LOCKED after generative settles (0 shimmer!)
  const camSettle = ease(clamp(b.frame / 180));
  const yawL = mix(-0.74, -0.58, camSettle);
  const yawR = mix(-0.46, -0.62, camSettle);

  // --- Left 3D Stage: Smooth Convex Bowl (Supervised) ---
  const camL = makeCam3D({
    yaw: yawL,
    pitch: 0.44,
    dist: 5.4,
    cx: 505,
    cy: 432,
    scale: 690,
    target: [0, 0, 0.72],
  });

  drawGrid3D(g, camL, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.72,
    main: true,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 2.0],
    color: P.gloss,
    a: intro * 0.62,
    ticks: 4,
    main: true,
  });
  drawSurface3D(g, camL, convexBowlZ, [-1.4, 1.4], [-1.4, 1.4], {
    nu: 18,
    nv: 18,
    color: P.blue,
    color2: P.cyan,
    wireColor: P.lightCyan,
    wireSt: 0.75,
    a: intro * 0.72,
    shadeStrength: 0.48,
    main: true,
  });

  // Smooth descent trajectory into unique global minimum
  const bowlProg = Math.max(0.15 * intro, tSup * 0.45 + tUniq * 0.55);
  const descPts = convexDescentPath(bowlProg);
  drawCurve3D(g, camL, descPts, P.gold, {st: 3.4, a: intro * 0.94, glow: 12, main: false});
  const minProj = camL.project([0, 0, convexBowlZ(0, 0) + 0.04]);
  if (minProj.visible) {
    drawGlowDot(g, minProj.x, minProj.y, 7.5, P.gold, {a: Math.max(intro * 0.6, tUniq), glow: 14});
    if (tUniq > 0.1) {
      drawRing(g, minProj.x, minProj.y, 17, P.gold, {st: 2.2, a: tUniq * 0.85, glow: 10});
    }
  }
  safeText(g, 'Supervised', 505, 108, 30, 'anchor', {
    color: P.cyan,
    a: Math.max(intro * 0.75, tSup),
    weight: 700,
  });

  // --- Right 3D Stage: Rugged Non-Convex Multi-Valley Landscape (NP-Hard) ---
  const rightA = Math.max(intro * 0.78, tGen, tNp);
  const camR = makeCam3D({
    yaw: yawR,
    pitch: 0.44,
    dist: 5.4,
    cx: 1415,
    cy: 432,
    scale: 690,
    target: [0, 0, 0.76],
  });

  drawGrid3D(g, camR, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    color: P.purple,
    borderColor: P.coral,
    a: rightA * 0.28,
    borderAlpha: rightA * 0.72,
    main: true,
  });
  drawAxes3D(g, camR, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 2.0],
    color: P.gloss,
    a: rightA * 0.62,
    ticks: 4,
    main: true,
  });
  drawSurface3D(g, camR, nonConvexLandscapeZ, [-1.4, 1.4], [-1.4, 1.4], {
    nu: 20,
    nv: 20,
    color: P.purple,
    color2: P.coral,
    wireColor: P.pink,
    wireSt: 0.75,
    a: rightA * 0.74,
    shadeStrength: 0.5,
    main: true,
  });

  // Multiple local valleys trapping distinct descent paths
  const trapProg = Math.max(0.2 * intro, tGen * 0.55 + tNp * 0.45);
  const trappedStarts: readonly [number, number, number, number][] = [
    [-0.18, -0.22, -0.92, -0.78],
    [0.24, -0.18, 0.86, -0.82],
    [-0.22, 0.25, -0.84, 0.88],
    [0.20, 0.22, 0.78, 0.78],
  ];
  for (let i = 0; i < trappedStarts.length; i++) {
    const [su, sv, eu, ev] = trappedStarts[i];
    const tPath = nonConvexTrappedPath(su, sv, eu, ev, trapProg);
    drawCurve3D(g, camR, tPath, i === 0 ? P.gold : P.coral, {
      st: 2.6,
      a: rightA * 0.88,
      glow: 8,
    });
    const m = NON_CONVEX_MINIMA[i];
    const mp = camR.project(m);
    if (mp.visible) {
      drawGlowDot(g, mp.x, mp.y, 6.2, i === 0 ? P.gold : P.coral, {a: rightA * 0.96, glow: 12});
      if (tNp > 0.05) {
        drawRing(g, mp.x, mp.y, 14, i === 0 ? P.gold : P.coral, {st: 2.0, a: tNp * 0.82, glow: 8});
      }
    }
  }
  safeText(g, 'NP-Hard', 1415, 108, 30, 'anchor', {
    color: P.coral,
    a: Math.max(intro * 0.65, tNp),
    weight: 700,
  });

  // --- Bottom Opposing Trade-off Gradient Bars (y = 708..846, zero card borders) ---
  const barX = 480;
  const barMaxW = 1040;
  const barH = 32;
  const topBarY = 716;
  const botBarY = 796;
  const barsA = Math.max(intro * 0.5, tAssump, tGuar);

  // Top bar: Stronger Assumptions (grows rightward)
  const assumpW = barMaxW * mix(0.28, 0.88, tAssump);
  safeText(g, 'Stronger Assumptions', barX - 24, topBarY + 16, 24, 'anchor', {
    color: P.cyan,
    a: barsA * 0.96,
    align: 'right',
    weight: 700,
  });
  g.rect([barX, topBarY, barMaxW, barH], P.axis, 1.3, barsA * 0.45, true);
  g.gradRect([barX, topBarY, assumpW, barH], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 1.5,
    a: barsA * 0.92,
    glow: 10 * tAssump,
    main: true,
  });

  // Bottom bar: Weaker Guarantees (contracts smoothly as assumptions rise)
  const guarW = barMaxW * mix(0.84, 0.30, tGuar);
  safeText(g, 'Weaker Guarantees', barX - 24, botBarY + 16, 24, 'anchor', {
    color: P.coral,
    a: barsA * 0.96,
    align: 'right',
    weight: 700,
  });
  g.rect([barX, botBarY, barMaxW, barH], P.axis, 1.3, barsA * 0.45, true);
  g.gradRect([barX, botBarY, guarW, barH], P.purple, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.5,
    a: barsA * 0.92,
    glow: 10 * tGuar,
    main: true,
  });
}

// ===========================================================================
// Shared Primary 2D K-Means Stage Axes (s05, s06, s07)
// ===========================================================================
const KM_AX = createAxes2D({
  x0: 250,
  y0: 806,
  x1: 1590,
  y1: 214,
  xRange: [0, 10],
  yRange: [0, 7],
});

// ===========================================================================
// s05 · Formalizing Clustering: Unlabeled Set & Discrete Assignments (2449f)
// ===========================================================================
function paintS05(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const wHero = on(b, 'unlabeledSet', 54);
  const tNoY = windowAt(b, 924, 1280, 26, 36);
  const tK = on(b, 'kTwo', 48);
  const tLL = on(b, 'lowerLeft', 50);
  const tUR = on(b, 'upperRight', 50);
  const tAss = on(b, 'assignC', 54);

  // Floating Hero Formalism centered above (single-call g.tex, 0 stitching)
  if (wHero > 0.005) {
    g.tex(`\\{\\textcolor{${P.white}}{x^{(1)}}, \\dots, \\textcolor{${P.white}}{x^{(n)}}\\} \\subset \\mathbb{R}^d, \\quad \\textcolor{${P.gold}}{c^{(i)}} \\in \\{1, \\dots, \\textcolor{${P.cyan}}{k}\\}`, 960, 118, 40, 'formula', {
      a: clamp(wHero * 1.8),
      write: wHero,
      glow: 8,
    });
  }

  // Primary 2D Coordinate Plane
  drawAxes2D(g, KM_AX, {
    a: intro * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.13,
    main: true,
  });
  g.tex(`x_1`, KM_AX.x1 + 42, KM_AX.y0 + 2, 26, 'formula', {color: P.gloss, a: intro * 0.88});
  g.tex(`x_2`, KM_AX.x0 - 38, KM_AX.y1 - 8, 26, 'formula', {color: P.gloss, a: intro * 0.88});

  // Transient crossed-out y^(i) illustrating "no targets y^(i) anywhere in sight"
  if (tNoY > 0.005) {
    g.tex(`y^{(i)}`, 1480, 268, 36, 'formula', {color: P.gloss, a: tNoY * 0.72});
    g.line([1444, 290, 1518, 246], P.coral, 3.2, tNoY * 0.92, false, false, false, 8);
  }

  // k = 2 clean indicator in upper-right quiet space
  if (tK > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{k = 2}`, 1605, 256, 38, 'formula', {a: tK * 0.96, glow: 10});
  }

  // Soft dashed halos circling the two natural clouds
  if (tLL > 0.005) {
    drawDashedEllipse(g, KM_AX.px(TRUE_CENTER_A[0]), KM_AX.py(TRUE_CENTER_A[1]), 226, 134, P.cyan, {
      rot: -0.1,
      st: 2.2,
      a: tLL * 0.72,
      glow: 8,
    });
  }
  if (tUR > 0.005) {
    drawDashedEllipse(g, KM_AX.px(TRUE_CENTER_B[0]), KM_AX.py(TRUE_CENTER_B[1]), 226, 134, P.coral, {
      rot: -0.1,
      st: 2.2,
      a: tUR * 0.72,
      glow: 8,
    });
  }

  // All 32 bare unlabeled points
  for (let i = 0; i < KMEANS_POINTS.length; i++) {
    const [x, y] = KMEANS_POINTS[i];
    const sx = KM_AX.px(x);
    const sy = KM_AX.py(y);
    const pA = ease(clamp((b.frame - i * 3) / 36)) * intro;
    drawGlowDot(g, sx, sy, 6.2, P.white, {a: pA * 0.94, glow: 8, coreRatio: 0});
  }

  // Highlighted exemplar points x^(1) & x^(2) with clean g.tex callouts
  const [ex1x, ex1y] = KMEANS_POINTS[EXEMPLAR_X1_IDX];
  const sx1 = KM_AX.px(ex1x);
  const sy1 = KM_AX.py(ex1y);
  if (tLL > 0.005) {
    drawRing(g, sx1, sy1, 14, P.gold, {st: 2.4, a: tLL * 0.94, glow: 10});
    g.line([sx1 - 12, sy1 - 12, sx1 - 76, sy1 - 72], P.gold, 2.0, tLL * 0.85);
    g.tex(`\\textcolor{${P.gold}}{x^{(1)}}`, sx1 - 102, sy1 - 84, 30, 'formula', {a: tLL * 0.96, glow: 6});
  }
  if (tAss > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{c^{(1)} = 1}`, sx1 - 102, sy1 - 126, 26, 'formula', {a: tAss * 0.94});
  }

  const [ex2x, ex2y] = KMEANS_POINTS[EXEMPLAR_X2_IDX];
  const sx2 = KM_AX.px(ex2x);
  const sy2 = KM_AX.py(ex2y);
  if (tUR > 0.005) {
    drawRing(g, sx2, sy2, 14, P.gold, {st: 2.4, a: tUR * 0.94, glow: 10});
    g.line([sx2 + 12, sy2 - 12, sx2 + 114, sy2 - 108], P.gold, 2.0, tUR * 0.85);
    g.tex(`\\textcolor{${P.gold}}{x^{(2)}}`, sx2 + 148, sy2 - 116, 30, 'formula', {a: tUR * 0.96, glow: 6});
  }
  if (tAss > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{c^{(2)} = 2}`, sx2 + 148, sy2 - 158, 26, 'formula', {a: tAss * 0.94});
  }
}

// ===========================================================================
// s06 · Cluster Centroids & Random Initialization (2545f)
// ===========================================================================
function paintS06(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tC1 = windowAt(b, 510, 1280, 40, 52);
  const tC2 = windowAt(b, 732, 1280, 40, 52);
  const tCent = on(b, 'centroids', 48);
  const wMu = on(b, 'muList', 48);
  const tRand = on(b, 'randomPlace', 58);
  const tMeans = on(b, 'meansWord', 60);
  const tCtr = on(b, 'center', 54);

  // Top Hero Equation (starts cleanly at muList = 1380 -> 0 at stableFrames[0]=1020, 1 at stableFrames[1]=2320)
  if (wMu > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1}, \\dots, \\textcolor{${P.coral}}{\\mu_k} \\in \\mathbb{R}^d`, 960, 118, 44, 'formula', {
      a: clamp(wMu * 1.8),
      write: wMu,
      glow: 8,
    });
  }

  // Same Primary 2D Coordinate Plane from s05
  drawAxes2D(g, KM_AX, {
    a: intro * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.13,
    main: true,
  });
  g.tex(`x_1`, KM_AX.x1 + 42, KM_AX.y0 + 2, 26, 'formula', {color: P.gloss, a: intro * 0.88});
  g.tex(`x_2`, KM_AX.x0 - 38, KM_AX.y1 - 8, 26, 'formula', {color: P.gloss, a: intro * 0.88});

  // Cloud A & Cloud B data points (temporarily preview c^(i)=1,2, then return neutral white)
  for (const [x, y] of CLOUD_A) {
    const sx = KM_AX.px(x);
    const sy = KM_AX.py(y);
    const [aW, aC] = crossfade(tC1);
    if (aW > 0.01) drawGlowDot(g, sx, sy, 6.2, P.white, {a: intro * aW * 0.94, glow: 8, coreRatio: 0});
    if (aC > 0.01) drawGlowDot(g, sx, sy, 6.4, P.cyan, {a: intro * aC * 0.96, glow: 10});
  }
  for (const [x, y] of CLOUD_B) {
    const sx = KM_AX.px(x);
    const sy = KM_AX.py(y);
    const [aW, aC] = crossfade(tC2);
    if (aW > 0.01) drawGlowDot(g, sx, sy, 6.2, P.white, {a: intro * aW * 0.94, glow: 8, coreRatio: 0});
    if (aC > 0.01) drawGlowDot(g, sx, sy, 6.4, P.coral, {a: intro * aC * 0.96, glow: 10});
  }

  // Preview assignment annotations during cloud1/cloud2 window
  if (tC1 > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{c^{(i)} = 1}`, KM_AX.px(2.6), KM_AX.py(3.85), 30, 'formula', {a: tC1 * 0.94});
  }
  if (tC2 > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{c^{(i)} = 2}`, KM_AX.px(7.4), KM_AX.py(6.35), 30, 'formula', {a: tC2 * 0.94});
  }

  // Sparse English label "Centroids"
  if (tCent > 0.005) {
    safeText(g, 'Centroids', 1500, 248, 28, 'anchor', {color: P.gold, a: tCent * 0.94, weight: 700});
  }

  // Dotted destination trajectories hinting toward true arithmetic centers of the two clouds
  const m1x = KM_AX.px(INIT_MU1[0]);
  const m1y = KM_AX.py(INIT_MU1[1]);
  const m2x = KM_AX.px(INIT_MU2[0]);
  const m2y = KM_AX.py(INIT_MU2[1]);
  const dst1x = KM_AX.px(TRUE_CENTER_A[0]);
  const dst1y = KM_AX.py(TRUE_CENTER_A[1]);
  const dst2x = KM_AX.px(TRUE_CENTER_B[0]);
  const dst2y = KM_AX.py(TRUE_CENTER_B[1]);

  if (tMeans > 0.005) {
    g.bezier([m1x, m1y], [mix(m1x, dst1x, 0.35) - 55, mix(m1y, dst1y, 0.5)], [mix(m1x, dst1x, 0.72) - 32, mix(m1y, dst1y, 0.85)], [dst1x, dst1y], P.cyan, {
      st: 2.4,
      a: tMeans * 0.78,
      t: tMeans,
      arrow: true,
      dashed: true,
      glow: 6,
    });
    g.bezier([m2x, m2y], [mix(m2x, dst2x, 0.35) + 55, mix(m2y, dst2y, 0.5)], [mix(m2x, dst2x, 0.72) + 32, mix(m2y, dst2y, 0.85)], [dst2x, dst2y], P.coral, {
      st: 2.4,
      a: tMeans * 0.78,
      t: tMeans,
      arrow: true,
      dashed: true,
      glow: 6,
    });
    // Subtle target rings at arithmetic cloud centers
    const ringA = Math.max(tMeans * 0.75, tCtr);
    drawRing(g, dst1x, dst1y, 16, P.gold, {st: 2.2, a: ringA * 0.85, glow: 10});
    drawRing(g, dst2x, dst2y, 16, P.gold, {st: 2.2, a: ringA * 0.85, glow: 10});
  }

  // Random initial centroid crosses dropping cleanly onto space
  if (tRand > 0.005) {
    const dropOff = (1 - tRand) * 44;
    drawCentroidCross(g, m1x, m1y - dropOff, P.cyan, tRand, {r: 15, ringR: 24, glow: 14, main: true});
    drawCentroidCross(g, m2x, m2y - dropOff, P.coral, tRand, {r: 15, ringR: 24, glow: 14, main: true});
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, m1x - 48, m1y - 24 - dropOff, 34, 'formula', {a: tRand * 0.96, glow: 8});
    g.tex(`\\textcolor{${P.coral}}{\\mu_2}`, m2x + 50, m2y + 24 - dropOff, 34, 'formula', {a: tRand * 0.96, glow: 8});
  }
}

// ===========================================================================
// s07 · Nearest-Centroid Assignment & Perpendicular Voronoi Bisector (2244f)
// ===========================================================================
const S07_MAIN_AX = createAxes2D({
  x0: 150,
  y0: 806,
  x1: 1320,
  y1: 214,
  xRange: [0, 10],
  yRange: [0, 7],
});

const S07_SQ_AX = createAxes2D({
  x0: 1445,
  y0: 760,
  x1: 1805,
  y1: 492,
  xRange: [0, 3.2],
  yRange: [0, 10.5],
});

// 6 representative rays spanning both clouds & boundary fringe
const S07_RAY_IDXS = [1, 7, 13, 16, 20, 27] as const;

function paintS07(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tRays = on(b, 'assignPts', 54);
  const tClose = on(b, 'closest', 54);
  const wArg = on(b, 'argminEq', 54);
  const tVor = on(b, 'argminEq', 60);
  const tSq = on(b, 'squared', 56);
  const tUnch = on(b, 'unchanged', 52);

  // Top Hero Equation (starts cleanly at argminEq = 1050; 0 at stableFrames[0]=940, 1 at stableFrames[1]=2020)
  if (wArg > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{c^{(i)}} := \\arg\\min_{j} \\left\\| x^{(i)} - \\textcolor{${P.cyan}}{\\mu_j} \\right\\|^2`, 960, 114, 42, 'formula', {
      a: clamp(wArg * 1.8),
      write: wArg,
      glow: 8,
    });
  }

  // Primary 2D Coordinate Plane
  drawAxes2D(g, S07_MAIN_AX, {
    a: intro * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
    main: true,
  });

  // Perpendicular Voronoi bisector + half-plane washes + right-angle midpoint glyph
  if (tVor > 0.005) {
    const bis = drawVoronoiStage(g, S07_MAIN_AX, INIT_MU1, INIT_MU2, {
      a: tVor,
      washAlpha: 0.085,
      showConnector: tVor,
      bisectorColor: P.gold,
      glow: 12,
      main: true,
    });
    if (bis) {
      safeText(g, 'Voronoi Bisector', bis[0][0] + 18, bis[0][1] + 28, 24, 'anchor', {
        color: P.gold,
        a: tVor * 0.96,
        align: 'left',
        weight: 700,
      });
    }
  }

  const m1x = S07_MAIN_AX.px(INIT_MU1[0]);
  const m1y = S07_MAIN_AX.py(INIT_MU1[1]);
  const m2x = S07_MAIN_AX.px(INIT_MU2[0]);
  const m2y = S07_MAIN_AX.py(INIT_MU2[1]);

  // Dual glowing distance rays from representative points to mu1 and mu2
  if (tRays > 0.005) {
    for (const idx of S07_RAY_IDXS) {
      const [px, py] = KMEANS_POINTS[idx];
      const sx = S07_MAIN_AX.px(px);
      const sy = S07_MAIN_AX.py(py);
      const winner = ASSIGN_T0[idx];
      const aWin = mix(0.68, 0.94, tClose) * (1 - 0.35 * tSq);
      const aLose = mix(0.62, 0.14, tClose) * (1 - 0.6 * tVor);

      const ex1 = mix(sx, m1x, tRays);
      const ey1 = mix(sy, m1y, tRays);
      const ex2 = mix(sx, m2x, tRays);
      const ey2 = mix(sy, m2y, tRays);

      g.line([sx, sy, ex1, ey1], P.cyan, winner === 0 ? 2.4 : 1.4, tRays * (winner === 0 ? aWin : aLose), false, false, winner !== 0, winner === 0 ? 8 * tClose : 0);
      g.line([sx, sy, ex2, ey2], P.coral, winner === 1 ? 2.4 : 1.4, tRays * (winner === 1 ? aWin : aLose), false, false, winner !== 1, winner === 1 ? 8 * tClose : 0);
    }
  }

  // Data points smoothly crossfade from neutral white to nearest-centroid color
  const colorT = ease(clamp(tClose * 0.45 + tVor * 0.55));
  const [aW, aCol] = crossfade(colorT);
  for (let i = 0; i < KMEANS_POINTS.length; i++) {
    const [x, y] = KMEANS_POINTS[i];
    const sx = S07_MAIN_AX.px(x);
    const sy = S07_MAIN_AX.py(y);
    if (aW > 0.01) {
      drawGlowDot(g, sx, sy, 6.0, P.white, {a: intro * aW * 0.92, glow: 7, coreRatio: 0});
    }
    if (aCol > 0.01) {
      drawGlowDot(g, sx, sy, 6.2, ASSIGN_T0[i] === 0 ? P.cyan : P.coral, {a: intro * aCol * 0.96, glow: 9});
    }
  }

  // Initial centroids locked in place
  drawCentroidCross(g, m1x, m1y, P.cyan, intro, {r: 15, ringR: 23, glow: 14, main: true});
  drawCentroidCross(g, m2x, m2y, P.coral, intro, {r: 15, ringR: 23, glow: 14, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, m1x - 46, m1y - 24, 32, 'formula', {a: intro * 0.96});
  g.tex(`\\textcolor{${P.coral}}{\\mu_2}`, m2x + 48, m2y + 24, 32, 'formula', {a: intro * 0.96});

  // Right-side clean label & Monotonicity mini-plot (d vs d^2, zero card box!)
  safeText(g, 'Nearest Centroid', 1625, 290, 26, 'anchor', {
    color: P.lightCyan,
    a: Math.max(tClose * 0.85, tVor),
    weight: 700,
  });

  if (tSq > 0.005) {
    drawAxes2D(g, S07_SQ_AX, {
      a: tSq * 0.88,
      xTicks: [1, 2, 3],
      yTicks: [4, 9],
      gridAlpha: 0.1,
      main: true,
    });
    g.tex(`d`, S07_SQ_AX.x1 + 26, S07_SQ_AX.y0 + 2, 24, 'formula', {color: P.gloss, a: tSq * 0.9});
    g.tex(`d^2`, S07_SQ_AX.x0 - 28, S07_SQ_AX.y1 - 8, 24, 'formula', {color: P.gold, a: tSq * 0.92});
    drawCurve2D(g, S07_SQ_AX, (d) => d * d, {
      color: P.gold,
      st: 3.2,
      a: tSq * 0.95,
      t: tSq,
      glow: 10,
      main: true,
    });

    // Two ordered distances d1 < d2 preserving order under squaring
    const d1 = 1.35;
    const d2 = 2.55;
    const x1s = S07_SQ_AX.px(d1);
    const y1s = S07_SQ_AX.py(d1 * d1);
    const x2s = S07_SQ_AX.px(d2);
    const y2s = S07_SQ_AX.py(d2 * d2);
    const ptA = Math.max(tSq * 0.6, tUnch);
    g.line([x1s, S07_SQ_AX.y0, x1s, y1s], P.cyan, 1.8, ptA * 0.85, false, false, true);
    g.line([S07_SQ_AX.x0, y1s, x1s, y1s], P.cyan, 1.8, ptA * 0.85, false, false, true);
    drawGlowDot(g, x1s, y1s, 5.5, P.cyan, {a: ptA, glow: 8});

    g.line([x2s, S07_SQ_AX.y0, x2s, y2s], P.coral, 1.8, ptA * 0.85, false, false, true);
    g.line([S07_SQ_AX.x0, y2s, x2s, y2s], P.coral, 1.8, ptA * 0.85, false, false, true);
    drawGlowDot(g, x2s, y2s, 5.5, P.coral, {a: ptA, glow: 8});

    if (tUnch > 0.05) {
      g.tex(`\\textcolor{${P.cyan}}{d_1} < \\textcolor{${P.coral}}{d_2} \\iff \\textcolor{${P.cyan}}{d_1^2} < \\textcolor{${P.coral}}{d_2^2}`, 1625, 428, 25, 'formula', {
        a: tUnch * 0.96,
      });
    }
  }
}

// ===========================================================================
// s08 · COTTON-PAPER PLATE #1 · The K-Means Algorithm (2355f)
// Archival 300gsm cotton rag + watercolor washes + fountain-pen ink (0 CJK!)
// ===========================================================================
function paintS08(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tPainted = on(b, 'painted', 42);
  const tSecond = on(b, 'secondStep', 46);
  const wUpdate = on(b, 'updateMu', 60);
  const tInd = on(b, 'sumInd', 48);
  const tAvg = on(b, 'arithAvg', 64);
  const tTog = on(b, 'together', 54);
  const tInitR = on(b, 'initRand', 44);
  const tAssR = on(b, 'assignRepeat', 44);
  const tMeanR = on(b, 'meanRepeat', 44);
  const tRef = on(b, 'notesRef', 44);

  // Tactile 300gsm cotton sheet physical settle over first 48f, then 100% locked identity (0 jitter!)
  const settle = ease(clamp(b.frame / 48));
  if (settle < 0.9999) {
    g.camera(mix(1.015, 1.0, settle), 0, mix(-8, 0, settle), [960, 470]);
  }

  // 300gsm Arches archival cotton rag sheet (x in [144, 1776], y in [96, 844]; 85.0% W, 84.0% H)
  const px = 144;
  const py = 96;
  const pw = 1632;
  const ph = 748;
  g.paper([px, py, pw, ph], intro, 22910);

  const ink = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;
  const prus = PAPER_INK.prussian;
  const verm = PAPER_INK.vermilion;
  const ochr = PAPER_INK.ochre;

  // --- Masthead + Hand-Ruled Double Booktabs Rule ---
  safeText(g, 'k-Means Algorithm', 960, 148, 32, 'anchor', {
    color: ink,
    a: intro * 0.96,
    weight: 700,
  });
  g.booktabsRule(216, 1704, 184, ruleInk, {
    a: intro * 0.85,
    t: ease(clamp(b.frame / 48)),
    double: true,
    seed: 101,
  });

  // --- Left Derivation Column (x: 220..1085, y: 215..770) ---
  // 1) Initialize row
  const initA = Math.max(intro * 0.78, tInitR);
  g.watercolor([238, 224, 834, 62], PAPER_INK.goldWash, {
    a: initA * mix(0.28, 0.56, tInitR),
    t: ease(clamp(b.frame / 42)),
    style: 'wash',
    seed: 107,
    pooling: 0.65,
  });
  g.watercolor([228, 226, 6.5, 58], sepia, {
    a: initA * 0.88,
    t: 1,
    style: 'bar',
    seed: 109,
    pooling: 0.85,
  });
  safeText(g, 'Initialize', 256, 255, 22, 'anchor', {
    color: sepia,
    a: initA * 0.94,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\textcolor{${prus}}{\\mu_1}, \\dots, \\textcolor{${verm}}{\\mu_k} \\in \\mathbb{R}^d \\;\\text{ randomly}`, 668, 255, 28, 'formula', {
    color: ink,
    a: initA * 0.96,
    ink: 'fountain',
  });

  // 2) Assign row (Prussian blue ink & watercolor wash)
  const assignA = Math.max(intro * 0.84, tPainted, tAssR);
  g.watercolor([238, 336, 834, 134], PAPER_INK.prussianWash, {
    a: assignA * mix(0.32, 0.56, tAssR),
    t: ease(clamp((b.frame - 16) / 44)),
    style: 'wash',
    seed: 113,
    pooling: 0.72,
  });
  g.watercolor([228, 338, 7.5, 130], prus, {
    a: assignA * 0.94,
    t: 1,
    style: 'bar',
    seed: 119,
    pooling: 0.88,
  });
  safeText(g, 'Assign', 258, 370, 24, 'anchor', {
    color: prus,
    a: assignA * 0.96,
    align: 'left',
    weight: 700,
  });
  g.tex(`\\textcolor{${ochr}}{c^{(i)}} := \\arg\\min_{j} \\left\\| x^{(i)} - \\textcolor{${prus}}{\\mu_j} \\right\\|^2`, 652, 418, 36, 'formula', {
    color: ink,
    a: assignA * 0.98,
    ink: 'fountain',
  });

  // 3) Update row (Vermilion / ochre ink & watercolor wash + 3B1B fountain-pen Write!)
  const updateBoxA = Math.max(intro * 0.38, tSecond * 0.88, wUpdate);
  g.watercolor([238, 514, 834, 178], PAPER_INK.ochreWash, {
    a: updateBoxA * mix(0.32, 0.58, Math.max(tInd, tMeanR)),
    t: Math.max(0.25 * intro, tSecond),
    style: 'wash',
    seed: 127,
    pooling: 0.76,
  });
  g.watercolor([228, 516, 7.5, 174], verm, {
    a: updateBoxA * 0.94,
    t: Math.max(0.35 * intro, tSecond),
    style: 'bar',
    seed: 131,
    pooling: 0.88,
  });
  safeText(g, 'Update', 258, 548, 24, 'anchor', {
    color: verm,
    a: updateBoxA * 0.96,
    align: 'left',
    weight: 700,
  });
  if (wUpdate > 0.005) {
    g.tex(`\\textcolor{${verm}}{\\mu_j} := \\frac{\\sum_{i=1}^{n} \\mathbf{1}\\{c^{(i)} = j\\}\\, x^{(i)}}{\\sum_{i=1}^{n} \\mathbf{1}\\{c^{(i)} = j\\}}`, 656, 614, 38, 'formula', {
      color: ink,
      a: clamp(wUpdate * 2.0),
      write: wUpdate,
      ink: 'fountain',
    });
  }

  // Hand-drawn fountain-pen Repeat Loop Arc along left margin of Assign & Update
  if (tTog > 0.005) {
    g.inkBezier([222, 646], [174, 590], [174, 424], [222, 376], ochr, {
      st: 2.8,
      a: tTog * 0.92,
      t: tTog,
      arrow: true,
      seed: 139,
      wobble: 0.75,
      wetTip: true,
    });
    safeText(g, 'Repeat until convergence', 256, 738, 21, 'sample', {
      color: sepia,
      a: tTog * 0.94,
      align: 'left',
    });
  }

  // Vertical Hand-Ruled Divider separating derivation & geometric mean diagram
  g.inkLine([1126, 214, 1126, 764], ruleInk, {
    st: 1.2,
    a: intro * 0.56,
    t: ease(clamp((b.frame - 24) / 54)),
    wobble: 0.4,
    wetTip: false,
    seed: 149,
  });

  // --- Right Geometric Ink-and-Watercolor Vector Average Diagram (cx = 1435, cy = 480) ---
  const dcx = 1435;
  const dcy = 478;
  const diagA = Math.max(intro * 0.72, tSecond);

  // Soft Prussian watercolor wash defining cluster j territory
  g.watercolor([dcx - 166, dcy - 154, 332, 294], PAPER_INK.prussianWash, {
    a: diagA * 0.34,
    t: ease(clamp((b.frame - 20) / 56)),
    style: 'wash',
    seed: 157,
    pooling: 0.62,
  });

  // Mean point & sliding centroid from old mu_j -> exact arithmetic mean of S08_CLUSTER_PTS
  const oldMx = dcx + S08_OLD_MU[0];
  const oldMy = dcy + S08_OLD_MU[1];
  const newMx = dcx + S08_MEAN_PT[0];
  const newMy = dcy + S08_MEAN_PT[1];
  const curMx = mix(oldMx, newMx, tAvg);
  const curMy = mix(oldMy, newMy, tAvg);

  // Hand-inked radiating vectors from the 6 cluster points to the exact arithmetic center
  for (let i = 0; i < S08_CLUSTER_PTS.length; i++) {
    const [ox, oy] = S08_CLUSTER_PTS[i];
    const sx = dcx + ox;
    const sy = dcy + oy;
    if (tInd > 0.005) {
      g.inkLine([sx, sy, newMx, newMy], prus, {
        st: 1.8,
        a: tInd * 0.65,
        t: tInd,
        dashed: true,
        seed: 163 + i * 7,
        wobble: 0.5,
        wetTip: false,
      });
    }
    g.dot(sx, sy, 6.2, prus, diagA * 0.94, false, 0);
  }

  // Ghost hollow cross at old mu_j + fountain-pen migration arrow to new arithmetic mean
  drawCross(g, oldMx, oldMy, 10, sepia, {st: 2.2, a: diagA * 0.52, glow: 0});
  if (tAvg > 0.005) {
    g.inkBezier([oldMx + 12, oldMy - 10], [oldMx + 62, oldMy - 94], [newMx - 64, newMy + 52], [newMx - 14, newMy + 12], verm, {
      st: 2.6,
      a: tAvg * 0.92,
      t: tAvg,
      arrow: true,
      seed: 197,
      wobble: 0.7,
      wetTip: true,
    });
    g.watercolor([newMx - 30, newMy - 28, 60, 56], PAPER_INK.goldWash, {
      a: tAvg * 0.65,
      t: tAvg,
      style: 'wash',
      seed: 211,
      pooling: 0.75,
    });
  }

  // Active vermilion centroid cross at curM
  drawRing(g, curMx, curMy, 18, verm, {st: 2.2, a: diagA * 0.92, glow: 0});
  drawCross(g, curMx, curMy, 11, verm, {st: 3.4, a: diagA * 0.98, glow: 0});
  g.tex(`\\textcolor{${verm}}{\\mu_j}`, curMx + 52, curMy + 30, 30, 'formula', {
    a: diagA * 0.96,
    ink: 'fountain',
  });
  g.tex(`\\textcolor{${prus}}{x^{(i)}}`, dcx + S08_CLUSTER_PTS[2][0] + 38, dcy + S08_CLUSTER_PTS[2][1] - 18, 25, 'formula', {
    a: diagA * 0.9,
    ink: 'fountain',
  });

  safeText(g, 'Arithmetic Mean', dcx, 712, 23, 'anchor', {
    color: sepia,
    a: Math.max(diagA * 0.72, tAvg),
    weight: 700,
  });

  // Archival bottom-right citation (strictly inside cotton sheet, y = 816 << 890)
  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 10, p. 147', px + pw - 54, py + ph - 28, 19, 'source', {
    color: sepia,
    a: Math.max(intro * 0.84, tRef),
    align: 'right',
  });
}

// ===========================================================================
// s09 · Label Permutation Symmetry: Identical Twin Partitions (2396f)
// ===========================================================================
const S09_LEFT_AX = createAxes2D({
  x0: 118,
  y0: 780,
  x1: 818,
  y1: 244,
  xRange: [0, 10],
  yRange: [0, 7],
});

const S09_RIGHT_AX = createAxes2D({
  x0: 1102,
  y0: 780,
  x1: 1802,
  y1: 244,
  xRange: [0, 10],
  yRange: [0, 7],
});

function paintS09(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tSym = on(b, 'symmetry', 46);
  const tM1R = on(b, 'mu1Right', 48);
  const tM2L = on(b, 'mu2Left', 48);
  const wSwap = on(b, 'swapped', 48);
  const tSwap = on(b, 'swapped', 56);
  const tZero = on(b, 'zeroDiff', 52);
  const tSame = on(b, 'samePart', 56);

  // Minimalist top identity + permutation formula
  safeText(g, 'Label Symmetry', 960, 102, 30, 'anchor', {
    color: P.gold,
    a: Math.max(intro * 0.75, tSym),
    weight: 700,
  });
  if (wSwap > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{\\mu_1} \\;\\longleftrightarrow\\; \\textcolor{${P.coral}}{\\mu_2}`, 960, 162, 40, 'formula', {
      a: clamp(wSwap * 1.8),
      write: wSwap,
      glow: 10,
    });
  }

  // --- Left Plane: mu1 (cyan) lower-left, mu2 (coral) upper-right ---
  drawAxes2D(g, S09_LEFT_AX, {
    a: intro * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.11,
    main: true,
  });
  drawVoronoiStage(g, S09_LEFT_AX, MU1_T2, MU2_T2, {
    a: intro * 0.92,
    washAlpha: 0.08,
    bisectorColor: P.gold,
    c1: P.cyan,
    c2: P.coral,
    glow: 10,
    main: true,
  });
  for (const [x, y] of CLOUD_A) {
    drawGlowDot(g, S09_LEFT_AX.px(x), S09_LEFT_AX.py(y), 5.6, P.cyan, {a: intro * 0.94, glow: 8});
  }
  for (const [x, y] of CLOUD_B) {
    drawGlowDot(g, S09_LEFT_AX.px(x), S09_LEFT_AX.py(y), 5.6, P.coral, {a: intro * 0.94, glow: 8});
  }
  drawCentroidCross(g, S09_LEFT_AX.px(MU1_T2[0]), S09_LEFT_AX.py(MU1_T2[1]), P.cyan, intro, {r: 13, ringR: 21, glow: 12});
  drawCentroidCross(g, S09_LEFT_AX.px(MU2_T2[0]), S09_LEFT_AX.py(MU2_T2[1]), P.coral, intro, {r: 13, ringR: 21, glow: 12});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, S09_LEFT_AX.px(MU1_T2[0]) - 42, S09_LEFT_AX.py(MU1_T2[1]) - 36, 30, 'formula', {a: intro * 0.96});
  g.tex(`\\textcolor{${P.coral}}{\\mu_2}`, S09_LEFT_AX.px(MU2_T2[0]) + 44, S09_LEFT_AX.py(MU2_T2[1]) - 36, 30, 'formula', {a: intro * 0.96});

  // --- Right Plane: Identical partition with SWAPPED indices & colors ---
  const rightA = Math.max(intro * 0.62, tM1R, tM2L);
  drawAxes2D(g, S09_RIGHT_AX, {
    a: rightA * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.11,
    main: true,
  });
  drawVoronoiStage(g, S09_RIGHT_AX, MU1_T2, MU2_T2, {
    a: rightA * 0.92,
    washAlpha: 0.08,
    bisectorColor: P.gold,
    c1: P.coral,
    c2: P.cyan,
    glow: 10,
    main: true,
  });
  for (const [x, y] of CLOUD_A) {
    drawGlowDot(g, S09_RIGHT_AX.px(x), S09_RIGHT_AX.py(y), 5.6, P.coral, {a: rightA * 0.94, glow: 8});
  }
  for (const [x, y] of CLOUD_B) {
    drawGlowDot(g, S09_RIGHT_AX.px(x), S09_RIGHT_AX.py(y), 5.6, P.cyan, {a: rightA * 0.94, glow: 8});
  }
  drawCentroidCross(g, S09_RIGHT_AX.px(MU1_T2[0]), S09_RIGHT_AX.py(MU1_T2[1]), P.coral, Math.max(rightA * 0.85, tM2L), {r: 13, ringR: 21, glow: 12});
  drawCentroidCross(g, S09_RIGHT_AX.px(MU2_T2[0]), S09_RIGHT_AX.py(MU2_T2[1]), P.cyan, Math.max(rightA * 0.85, tM1R), {r: 13, ringR: 21, glow: 12});
  g.tex(`\\textcolor{${P.coral}}{\\mu_2}`, S09_RIGHT_AX.px(MU1_T2[0]) - 42, S09_RIGHT_AX.py(MU1_T2[1]) - 36, 30, 'formula', {a: Math.max(rightA * 0.85, tM2L) * 0.96});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, S09_RIGHT_AX.px(MU2_T2[0]) + 44, S09_RIGHT_AX.py(MU2_T2[1]) - 36, 30, 'formula', {a: Math.max(rightA * 0.85, tM1R) * 0.96});

  // Matching golden contour envelopes confirming identical underlying partition
  if (tSame > 0.005) {
    for (const ax of [S09_LEFT_AX, S09_RIGHT_AX]) {
      drawDashedEllipse(g, ax.px(MU1_T2[0]), ax.py(MU1_T2[1]), 118, 86, P.gold, {
        rot: -0.1,
        st: 2.4,
        a: tSame * 0.86,
        glow: 10,
      });
      drawDashedEllipse(g, ax.px(MU2_T2[0]), ax.py(MU2_T2[1]), 118, 86, P.gold, {
        rot: -0.1,
        st: 2.4,
        a: tSame * 0.86,
        glow: 10,
      });
    }
  }

  // Central glowing bidirectional permutation arcs + equivalence symbol
  const arcA = Math.max(intro * 0.45, tSwap);
  g.bezier([856, 466], [912, 412], [1008, 412], [1064, 466], P.gold, {
    st: 3.0,
    a: arcA * 0.92,
    t: Math.max(0.4, tSwap),
    arrow: true,
    glow: 12 * Math.max(tSwap, tZero),
  });
  g.bezier([1064, 548], [1008, 602], [912, 602], [856, 548], P.gold, {
    st: 3.0,
    a: arcA * 0.92,
    t: Math.max(0.4, tSwap),
    arrow: true,
    glow: 12 * Math.max(tSwap, tZero),
  });
  if (tZero > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\equiv}`, 960, 507, 46, 'formula', {a: Math.max(tZero * 0.85, tSame), glow: 12});
  }
}

// ===========================================================================
// s10 · Continuous Fluid 2-Iteration Trace (Figure 10.1, Michael I. Jordan) (2246f)
// ===========================================================================
const S10_AX = createAxes2D({
  x0: 190,
  y0: 806,
  x1: 1470,
  y1: 196,
  xRange: [0, 10],
  yRange: [0, 7],
});

function paintS10(g: Stage, b: Clock) {
  const intro = b.intro(0.55);
  const tMis = on(b, 'misaligned', 44);
  const tAss1 = on(b, 'assign1', 56);
  const tBis1 = on(b, 'bisector1', 54);
  const tMove1 = on(b, 'move1', 78);
  const tPass2 = on(b, 'pass2', 64);
  const tMove2 = on(b, 'recompute2', 78);
  const tDead = on(b, 'deadCenter', 48);
  const tStop = on(b, 'stops', 52);
  const wFixed = on(b, 'stops', 48);

  // Continuous analytical centroid trajectories: t=0 -> t=1 -> t=2
  const mu1Mid: DataPt = [mix(INIT_MU1[0], MU1_T1[0], tMove1), mix(INIT_MU1[1], MU1_T1[1], tMove1)];
  const mu2Mid: DataPt = [mix(INIT_MU2[0], MU2_T1[0], tMove1), mix(INIT_MU2[1], MU2_T1[1], tMove1)];
  const mu1Cur: DataPt = [mix(mu1Mid[0], MU1_T2[0], tMove2), mix(mu1Mid[1], MU1_T2[1], tMove2)];
  const mu2Cur: DataPt = [mix(mu2Mid[0], MU2_T2[0], tMove2), mix(mu2Mid[1], MU2_T2[1], tMove2)];

  // Top fixed-point formula emerging cleanly at stops (1986 -> 2034, fully written at stableFrames[1]=2120)
  if (wFixed > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{c^{(t+1)} = c^{(t)}}`, 830, 114, 42, 'formula', {
      a: clamp(wFixed * 1.8),
      write: wFixed,
      glow: 12,
    });
  }

  // Primary 2D Coordinate Plane
  drawAxes2D(g, S10_AX, {
    a: intro * 0.92,
    xTicks: [2, 4, 6, 8],
    yTicks: [2, 4, 6],
    gridAlpha: 0.12,
    main: true,
  });

  // Continuously rotating perpendicular Voronoi bisector driven by live (mu1Cur, mu2Cur)
  const bisA = Math.max(tAss1 * 0.65, tBis1);
  if (bisA > 0.005) {
    drawVoronoiStage(g, S10_AX, mu1Cur, mu2Cur, {
      a: bisA,
      washAlpha: 0.085,
      showConnector: 0.35 * (1 - tStop * 0.5),
      bisectorColor: P.gold,
      glow: 11,
      main: true,
    });
  }

  // Data points: neutral -> ASSIGN_T0 (at assign1) -> ASSIGN_T1 (at pass2) via smooth crossfades
  for (let i = 0; i < KMEANS_POINTS.length; i++) {
    const [x, y] = KMEANS_POINTS[i];
    const sx = S10_AX.px(x);
    const sy = S10_AX.py(y);
    const c0 = ASSIGN_T0[i];
    const c1 = ASSIGN_T1[i];
    const col0 = c0 === 0 ? P.cyan : P.coral;
    const col1 = c1 === 0 ? P.cyan : P.coral;

    const [aW, aColored] = crossfade(tAss1);
    if (aW > 0.01) {
      drawGlowDot(g, sx, sy, 6.0, P.white, {a: intro * aW * 0.92, glow: 7, coreRatio: 0});
    }
    if (aColored > 0.01) {
      if (c0 === c1) {
        drawGlowDot(g, sx, sy, 6.2, col0, {a: intro * aColored * 0.96, glow: 9});
      } else {
        // Points that switch cluster on Pass 2 crossfade cleanly (zero hard flip!)
        const [aOld, aNew] = crossfade(tPass2);
        if (aOld > 0.01) drawGlowDot(g, sx, sy, 6.4, col0, {a: intro * aColored * aOld * 0.96, glow: 10});
        if (aNew > 0.01) drawGlowDot(g, sx, sy, 6.4, col1, {a: intro * aColored * aNew * 0.96, glow: 12});
      }
    }
  }

  // Breadcrumb trails showing exact 2-iteration centroid migration (t=0 -> t=1 -> t=2)
  const p1_0: Point = [S10_AX.px(INIT_MU1[0]), S10_AX.py(INIT_MU1[1])];
  const p1_1: Point = [S10_AX.px(MU1_T1[0]), S10_AX.py(MU1_T1[1])];
  const p1_cur: Point = [S10_AX.px(mu1Cur[0]), S10_AX.py(mu1Cur[1])];

  const p2_0: Point = [S10_AX.px(INIT_MU2[0]), S10_AX.py(INIT_MU2[1])];
  const p2_1: Point = [S10_AX.px(MU2_T1[0]), S10_AX.py(MU2_T1[1])];
  const p2_cur: Point = [S10_AX.px(mu2Cur[0]), S10_AX.py(mu2Cur[1])];

  if (tMove1 > 0.01) {
    // Ghost t=0 markers
    drawCross(g, p1_0[0], p1_0[1], 10, P.cyan, {st: 2.0, a: tMove1 * 0.42, glow: 0});
    drawCross(g, p2_0[0], p2_0[1], 10, P.coral, {st: 2.0, a: tMove1 * 0.42, glow: 0});

    const seg1End: Point = tMove2 > 0.001 ? p1_1 : p1_cur;
    const seg2End: Point = tMove2 > 0.001 ? p2_1 : p2_cur;
    g.line([p1_0[0], p1_0[1], seg1End[0], seg1End[1]], P.cyan, 2.4, tMove1 * 0.72, false, false, true, 6);
    g.line([p2_0[0], p2_0[1], seg2End[0], seg2End[1]], P.coral, 2.4, tMove1 * 0.72, false, false, true, 6);
  }
  if (tMove2 > 0.01) {
    // Ghost t=1 markers
    drawCross(g, p1_1[0], p1_1[1], 10, P.cyan, {st: 2.0, a: tMove2 * 0.46, glow: 0});
    drawCross(g, p2_1[0], p2_1[1], 10, P.coral, {st: 2.0, a: tMove2 * 0.46, glow: 0});
    g.line([p1_1[0], p1_1[1], p1_cur[0], p1_cur[1]], P.cyan, 2.6, tMove2 * 0.78, false, false, true, 8);
    g.line([p2_1[0], p2_1[1], p2_cur[0], p2_cur[1]], P.coral, 2.6, tMove2 * 0.78, false, false, true, 8);
  }

  // Live moving centroid crosses + golden convergence lock halos
  const cA = Math.max(intro * 0.85, tMis);
  drawCentroidCross(g, p1_cur[0], p1_cur[1], P.cyan, cA, {r: 15, ringR: 23, glow: 14, main: true});
  drawCentroidCross(g, p2_cur[0], p2_cur[1], P.coral, cA, {r: 15, ringR: 23, glow: 14, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\mu_1}`, p1_cur[0] - 58, p1_cur[1] - 48, 32, 'formula', {a: cA * 0.96});
  g.tex(`\\textcolor{${P.coral}}{\\mu_2}`, p2_cur[0] + 62, p2_cur[1] - 44, 32, 'formula', {a: cA * 0.96});

  const lockA = Math.max(tDead * 0.55, tStop);
  if (lockA > 0.01) {
    drawRing(g, p1_cur[0], p1_cur[1], 36, P.gold, {st: 3.0, a: lockA * 0.94, glow: 14});
    drawRing(g, p2_cur[0], p2_cur[1], 36, P.gold, {st: 3.0, a: lockA * 0.94, glow: 14});
  }

  // --- Right-Margin Minimalist Iteration Spine (x = 1625, y = 260..740, zero boxes!) ---
  const spineX = 1610;
  const nodeYs = [270, 425, 580, 735] as const;
  const spineProg = clamp((tMove1 + tMove2 + tStop) / 3);
  g.line([spineX, nodeYs[0], spineX, nodeYs[3]], P.axis, 2.2, intro * 0.52, false, true);
  g.line([spineX, nodeYs[0], spineX, mix(nodeYs[0], nodeYs[3], spineProg)], P.gold, 3.2, intro * 0.94, false, true, false, 10);

  // Node 0: t = 0
  drawGlowDot(g, spineX, nodeYs[0], 8, P.cyan, {a: intro * 0.96, glow: 10});
  g.tex(`t = 0`, spineX + 34, nodeYs[0], 28, 'formula', {color: P.cyan, a: intro * 0.96, align: 'left'});

  // Node 1: t = 1 (smooth dual-layer crossfade, zero threshold snap)
  const [n1Off, n1On] = crossfade(tMove1);
  if (n1Off > 0.01) {
    drawGlowDot(g, spineX, nodeYs[1], 8, P.axis, {a: intro * 0.45 * n1Off, glow: 0});
    g.tex(`t = 1`, spineX + 34, nodeYs[1], 28, 'formula', {color: P.gloss, a: intro * 0.45 * n1Off, align: 'left'});
  }
  if (n1On > 0.01) {
    drawGlowDot(g, spineX, nodeYs[1], 8, P.lightCyan, {a: intro * n1On, glow: 10 * n1On});
    g.tex(`t = 1`, spineX + 34, nodeYs[1], 28, 'formula', {color: P.lightCyan, a: intro * n1On, align: 'left'});
  }

  // Node 2: t = 2
  const [n2Off, n2On] = crossfade(tMove2);
  if (n2Off > 0.01) {
    drawGlowDot(g, spineX, nodeYs[2], 8, P.axis, {a: intro * 0.45 * n2Off, glow: 0});
    g.tex(`t = 2`, spineX + 34, nodeYs[2], 28, 'formula', {color: P.gloss, a: intro * 0.45 * n2Off, align: 'left'});
  }
  if (n2On > 0.01) {
    drawGlowDot(g, spineX, nodeYs[2], 8, P.green, {a: intro * n2On, glow: 10 * n2On});
    g.tex(`t = 2`, spineX + 34, nodeYs[2], 28, 'formula', {color: P.green, a: intro * n2On, align: 'left'});
  }

  // Node 3: Converged
  const [n3Off, n3On] = crossfade(tStop);
  if (n3Off > 0.01) {
    drawGlowDot(g, spineX, nodeYs[3], 9, P.axis, {a: intro * 0.4 * n3Off, glow: 0});
    safeText(g, 'Converged', spineX + 34, nodeYs[3], 25, 'anchor', {
      color: P.gloss,
      a: intro * 0.4 * n3Off,
      align: 'left',
      weight: 700,
    });
  }
  if (n3On > 0.01) {
    drawGlowDot(g, spineX, nodeYs[3], 9, P.gold, {a: intro * n3On, glow: 14 * n3On});
    safeText(g, 'Converged', spineX + 34, nodeYs[3], 25, 'anchor', {
      color: P.gold,
      a: intro * n3On,
      align: 'left',
      weight: 700,
    });
  }

  // Subtle source attribution bottom-left of coordinate margin (cleanly above y=890)
  const figA = onAt(b, 270, 44);
  if (figA > 0.01) {
    safeText(g, 'Figure 10.1 · Michael I. Jordan', 190, 862, 19, 'source', {
      color: P.gloss,
      a: figA * 0.72,
      align: 'left',
    });
  }
}

// ===========================================================================
// Act 1 Scene Dispatch Table
// ===========================================================================
const scenes: Record<string, Draw> = {
  s01: paintS01,
  s02: paintS02,
  s03: paintS03,
  s04: paintS04,
  s05: paintS05,
  s06: paintS06,
  s07: paintS07,
  s08: paintS08,
  s09: paintS09,
  s10: paintS10,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
