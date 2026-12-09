// Stanford CS229 L10 · Act 4 (Gaussian Mixture Models & Latent Variables, s31-s40)
// TRUE 3Blue1Brown v4 Pure-English Gold Standard:
//   1) ZERO CJK characters anywhere on canvas (pure math notation + sparse 1-3 word English labels).
//   2) ZERO jitter: locked 2D camera, zero idle sine oscillation -> 60-frame static-shimmer = 0.
//   3) Minimalist pure geometry: zero PPT headers, zero bottom banners, zero g.glass(), zero bilingualAnchor().
//   4) NO cotton-paper plates in Act 4 (plates live in Acts 1, 3, 6).
//   5) Question #3 (s39): (960, 831) / (960, 843) strictly clear for post-speech 180f golden countdown arc.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {
  createAxes2D,
  crossfade,
  drawBracket,
  drawCross,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  safeText,
  windowAt,
  type Axes2D,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  DISK_ANGLE,
  DISK_HEIGHT,
  DISK_MU,
  DISK_SIGMA_MAJOR,
  DISK_SIGMA_MINOR,
  FULL_COV_THETA,
  GDA_FIT_1,
  GDA_FIT_2,
  MU1_1D,
  MU2_1D,
  PLATE_PHOTONS,
  QUASAR_HEIGHT,
  QUASAR_MU,
  QUASAR_SIGMA,
  S31_EXEMPLAR,
  S33_BORDER_PT,
  S33_MU1,
  S33_MU2,
  S33_PHOTONS,
  S35_CLUSTERS,
  S35_MU1,
  S35_MU2,
  S35_MU3,
  SAMPLES_1D,
  SIG1_1D,
  SIG2_1D,
  diskDensity,
  gaussianDiagonalZ,
  gaussianFullZ,
  gaussianSphericalZ,
  normalPdf1D,
  quasarDensity,
  type Pt2,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Local Pure-Geometry Helpers (100% PALETTE compliant, zero shimmer, zero hard flips)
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
    st = 2.2,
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

function drawDashedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  {
    rot = 0,
    st = 2.2,
    a = 1,
    glow = 6,
    segs = 56,
    main = false,
  }: {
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

// Draw a circular arc polyline from startAngle to endAngle (for dual-tone rings & dials)
function drawArcPath(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  {st = 4.2, a = 1, glow = 10, segs = 36, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(a1 - a0) < 1e-4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

// Filled pie wedge polygon for biased coin-flip dial
function drawSector(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
  fill: string,
  {line, st = 1.6, a = 1, fillAlpha = 0.28, glow = 0, segs = 36, main = false}: {
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || r <= 0.5 || Math.abs(a1 - a0) < 1e-4) return;
  const pts: Point[] = [[cx, cy]];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill, line, st, a, fillAlpha, glow, main});
}

// Filled Gaussian bell curve polygon + glowing ridge curve on a 2D real-line stage
function drawBell1D(
  g: Stage,
  ax: Axes2D,
  mu: number,
  sigma: number,
  scaleH: number,
  color: string,
  {
    a = 1,
    fillAlpha = 0.16,
    st = 3.2,
    glow = 10,
    dashed = false,
    steps = 96,
    main = true,
  }: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    dashed?: boolean;
    steps?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || scaleH <= 0.005) return;
  const [xa, xb] = ax.xRange;
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xa, xb, i / steps);
    const yv = scaleH * normalPdf1D(xv, mu, sigma);
    curvePts.push([ax.px(xv), ax.py(yv)]);
  }
  if (fillAlpha > 0.003 && !dashed) {
    const polyPts: Point[] = [[ax.px(xa), ax.y0], ...curvePts, [ax.px(xb), ax.y0]];
    g.poly(polyPts, {fill: color, a, fillAlpha, main: false});
  }
  g.path(curvePts, color, st, a, main, dashed, glow);
}

// Draw 3D ground ellipse on z = z0
function ellipse3DPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  z0 = 0.015,
  segs = 56,
): Vec3[] {
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const out: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    out.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr, z0]);
  }
  return out;
}

// Draw subtle telescope astrometric reticle frame
function drawDetectorPlateFrame(
  g: Stage,
  ax: Axes2D,
  a: number,
  {ticksX = [-3, -2, -1, 0, 1, 2, 3], ticksY = [-2, -1, 0, 1, 2], showGrid = true}: {
    ticksX?: readonly number[];
    ticksY?: readonly number[];
    showGrid?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const w = ax.x1 - ax.x0;
  const h = ax.y0 - ax.y1;
  // Crisp outer detector boundary
  g.rect([ax.x0, ax.y1, w, h], P.axis, 1.8, a * 0.72, true);

  // Subtle corner reticle brackets in cyan/gloss
  const arm = 22;
  const corners: readonly [number, number, number, number][] = [
    [ax.x0, ax.y1, 1, 1],
    [ax.x1, ax.y1, -1, 1],
    [ax.x0, ax.y0, 1, -1],
    [ax.x1, ax.y0, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    g.line([cx, cy, cx + sx * arm, cy], P.lightCyan, 2.4, a * 0.85, false, false, false, 6);
    g.line([cx, cy, cx, cy + sy * arm], P.lightCyan, 2.4, a * 0.85, false, false, false, 6);
  }

  // Faint astrometric gridlines & inward tick marks
  for (const xt of ticksX) {
    const sx = ax.px(xt);
    if (showGrid) {
      g.line([sx, ax.y1, sx, ax.y0], P.axis, 1, a * 0.14);
    }
    g.line([sx, ax.y0 - 8, sx, ax.y0], P.gloss, 1.6, a * 0.65);
    g.line([sx, ax.y1, sx, ax.y1 + 8], P.gloss, 1.6, a * 0.45);
  }
  for (const yt of ticksY) {
    const sy = ax.py(yt);
    if (showGrid) {
      g.line([ax.x0, sy, ax.x1, sy], P.axis, 1, a * 0.14);
    }
    g.line([ax.x0, sy, ax.x0 + 8, sy], P.gloss, 1.6, a * 0.65);
    g.line([ax.x1 - 8, sy, ax.x1, sy], P.gloss, 1.6, a * 0.45);
  }
}

// ===========================================================================
// s31 · Astronomy Photon Detector Plate (2349f)
// ===========================================================================
const S31_AX = createAxes2D({
  x0: 210,
  y0: 815,
  x1: 1710,
  y1: 155,
  xRange: [-3.8, 3.8],
  yRange: [-2.3, 2.3],
});

function paintS31(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tAstro = on(b, 'astronomy', 54);
  const tQuasar = on(b, 'quasars', 58);
  const tExpose = on(b, 'exposure', 56);
  const tPlate = on(b, 'focus', 52);
  const tCross = on(b, 'cross', 46);
  const tCoords = on(b, 'coords', 46);
  const tNoTag = on(b, 'noTag', 48);
  const tInfer = on(b, 'infer', 60);

  // Subtle top label & axis symbols
  const labelA = Math.max(intro * 0.72, tPlate);
  safeText(g, 'Photon Plate', 210, 108, 28, 'anchor', {
    color: P.lightCyan,
    a: labelA * 0.94,
    align: 'left',
    weight: 700,
  });

  // Detector plate frame & astrometric ticks
  drawDetectorPlateFrame(g, S31_AX, intro * 0.95);

  // Axis symbols x and y cleanly outside the plate rim
  g.tex('x', S31_AX.x1 + 30, S31_AX.y0 - 4, 28, 'formula', {
    color: P.gloss,
    a: Math.max(intro * 0.6, tCoords) * 0.9,
    align: 'left',
  });
  g.tex('y', S31_AX.x0 - 30, S31_AX.y1 + 6, 28, 'formula', {
    color: P.gloss,
    a: Math.max(intro * 0.6, tCoords) * 0.9,
    align: 'right',
  });

  // Incoming celestial photon rays descending cleanly from unseen sources above the plate
  const rayFadeOut = 1 - tNoTag;
  const rayA = Math.max(tQuasar * 0.55, tExpose) * rayFadeOut;
  if (rayA > 0.01) {
    const qx = S31_AX.px(QUASAR_MU[0]);
    const qy = S31_AX.py(QUASAR_MU[1]);
    const dx = S31_AX.px(DISK_MU[0]);
    const dy = S31_AX.py(DISK_MU[1]);
    // Compact narrow ray bundle toward quasar region
    const qOffsets = [-38, -14, 12, 36];
    for (let i = 0; i < qOffsets.length; i++) {
      const ox = qOffsets[i];
      const prog = onAt(b, 560 + i * 32, 68);
      const xStart = qx + ox * 0.35;
      const yStart = 72;
      const xEnd = mix(xStart, qx + ox, prog);
      const yEnd = mix(yStart, qy - 18 + (i % 2) * 26, prog);
      if (prog > 0.01) {
        g.line([xStart, yStart, xEnd, yEnd], P.gold, 1.5, rayA * 0.36 * prog, false, false, true, 4);
      }
    }
    // Broader fan toward extended disk region
    const dOffsets = [-160, -70, 20, 115, 205];
    for (let i = 0; i < dOffsets.length; i++) {
      const ox = dOffsets[i];
      const prog = onAt(b, 640 + i * 34, 72);
      const xStart = dx + ox * 0.55;
      const yStart = 72;
      const xEnd = mix(xStart, dx + ox, prog);
      const yEnd = mix(yStart, dy - 10 + (i - 2) * 28, prog);
      if (prog > 0.01) {
        g.line([xStart, yStart, xEnd, yEnd], P.cyan, 1.5, rayA * 0.32 * prog, false, false, true, 4);
      }
    }
  }

  // Highlighted exemplar photon introducing (x, y) coordinates at cross/coords, fading guides at noTag
  const exX = S31_AX.px(S31_EXEMPLAR[0]);
  const exY = S31_AX.py(S31_EXEMPLAR[1]);
  const exGuideA = tCoords * (1 - tNoTag);
  if (exGuideA > 0.01) {
    g.line([exX, exY, exX, S31_AX.y0], P.gold, 1.8, exGuideA * 0.72, false, false, true, 6);
    g.line([exX, exY, S31_AX.x0, exY], P.gold, 1.8, exGuideA * 0.72, false, false, true, 6);
    g.dot(exX, S31_AX.y0, 4.5, P.gold, exGuideA * 0.9);
    g.dot(S31_AX.x0, exY, 4.5, P.gold, exGuideA * 0.9);
    drawRing(g, exX, exY, 17, P.gold, {st: 2.2, a: exGuideA * 0.88, glow: 10});
    g.tex('(x, y)', exX + 26, exY - 28, 28, 'formula', {
      color: P.gold,
      a: exGuideA * 0.96,
      align: 'left',
    });
  }
  if (tCross > 0.01) {
    drawCross(g, exX, exY, 7.2, P.white, {st: 2.4, a: tCross * 0.98, glow: 10});
  }

  // Hundreds of individual white photon crosses peppering the detector plate sequentially
  // Early faint preview photons during astronomy/exposure so stage is rich before wave arrives
  for (let i = 0; i < PLATE_PHOTONS.length; i++) {
    const ph = PLATE_PHOTONS[i];
    const px = S31_AX.px(ph.x);
    const py = S31_AX.py(ph.y);

    // First 18 photons trickle in gently during exposure (828..1260), rest arrive 1280..1760
    const startF = i < 18 ? 840 + i * 22 : ph.arriveFrame;
    const arr = onAt(b, startF, 34);
    if (arr <= 0.005) continue;

    // Subtle arrival impact ring that blooms and vanishes cleanly over 44 frames (0 shimmer after 1810!)
    const ringWindow = windowAt(b, startF, startF + 48, 12, 26);
    if (ringWindow > 0.01) {
      const rRing = mix(4, 15, ease((b.frame - startF) / 48));
      drawRing(g, px, py, rRing, P.lightCyan, {st: 1.4, a: ringWindow * 0.45, glow: 6, segs: 16});
    }

    drawCross(g, px, py, 5.2, P.white, {st: 1.9, a: arr * 0.92, glow: 5});
  }

  // At "infer the hidden light sources", two subtle dashed ghost contours hint at the hidden structures
  if (tInfer > 0.005) {
    const qx = S31_AX.px(QUASAR_MU[0]);
    const qy = S31_AX.py(QUASAR_MU[1]);
    const dx = S31_AX.px(DISK_MU[0]);
    const dy = S31_AX.py(DISK_MU[1]);
    const scaleX = (S31_AX.x1 - S31_AX.x0) / 7.6;
    const scaleY = (S31_AX.y0 - S31_AX.y1) / 4.6;

    drawDashedEllipse(g, qx, qy, QUASAR_SIGMA * 2.15 * scaleX, QUASAR_SIGMA * 2.15 * scaleY, P.gold, {
      st: 2.2,
      a: tInfer * 0.62,
      glow: 8,
    });
    drawDashedEllipse(
      g,
      dx,
      dy,
      DISK_SIGMA_MAJOR * 1.66 * scaleX,
      DISK_SIGMA_MINOR * 1.72 * scaleY,
      P.cyan,
      {
        rot: -DISK_ANGLE, // screen y is inverted relative to math y
        st: 2.2,
        a: tInfer * 0.62,
        glow: 8,
      },
    );
  }

  // Subtle initial astronomical coordinate tag on top-right
  if (tAstro > 0.01) {
    g.tex('(x, y) \\in \\mathbb{R}^2', 1710, 108, 28, 'formula', {
      color: P.gloss,
      a: tAstro * 0.85,
      align: 'right',
    });
  }
}

// ===========================================================================
// s32 · 3D GMM Mixture Surface vs Spherical K-Means Misfit (2481f)
// ===========================================================================
function paintS32(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tQuasar = on(b, 'quasars', 66);
  const tDensity = on(b, 'density', 54);
  const tDisk = on(b, 'disks', 66);
  const tTilted = on(b, 'tilted', 56);
  const tLower = on(b, 'lowerPeak', 48);
  const tKmeans = on(b, 'kmeans', 56);
  const tSlice = on(b, 'slice', 58);
  const tMis = on(b, 'misassign', 56);
  const tStretch = on(b, 'stretch', 48);

  // Deterministic yaw settle during opening 200f, then 100% locked (0 shimmer!)
  const yawSettle = ease(clamp(b.frame / 200));
  const cam = makeCam3D({
    yaw: mix(-0.44, -0.33, yawSettle),
    pitch: 0.46,
    dist: 10.6,
    cx: 960,
    cy: 458,
    scale: 1320,
    target: [0, 0, 0.72],
    lightDir: [0.45, -0.55, 0.72],
  });

  // Base 3D photon detector plane (z = 0)
  drawGrid3D(g, cam, {
    xRange: [-3.8, 3.8],
    yRange: [-2.3, 2.3],
    z: 0,
    stepX: 0.95,
    stepY: 0.766,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.26,
    borderAlpha: intro * 0.74,
    main: true,
  });

  drawAxes3D(g, cam, {
    xRange: [-3.8, 3.8],
    yRange: [-2.3, 2.3],
    zRange: [0, 2.7],
    origin: [-3.8, -2.3, 0],
    color: P.gloss,
    a: intro * 0.58,
    ticks: 4,
    main: true,
  });

  // Projected photon crosses resting on the detector plate z = 0
  for (let i = 0; i < PLATE_PHOTONS.length; i++) {
    const ph = PLATE_PHOTONS[i];
    const pr = cam.project([ph.x, ph.y, 0.01]);
    if (!pr.visible || pr.y > 865) continue;

    if (ph.kmeansWrong && tMis > 0.005) {
      // Smooth crossfade from cyan/white to glowing coral for misassigned outer disk photons
      const [aNormal, aWrong] = crossfade(tMis);
      if (aNormal > 0.01) {
        drawCross(g, pr.x, pr.y, 4.0, P.white, {st: 1.5, a: intro * aNormal * 0.72, glow: 0});
      }
      if (aWrong > 0.01) {
        drawGlowDot(g, pr.x, pr.y, 5.4, P.coral, {a: aWrong * 0.96, glow: 12});
      }
    } else {
      drawCross(g, pr.x, pr.y, 3.8, P.white, {st: 1.4, a: intro * 0.68, glow: 0});
    }
  }

  // Ground-plane elliptical density contours on z = 0
  const qRise = Math.max(intro * 0.14, tQuasar);
  const dRise = Math.max(intro * 0.14, tDisk);

  if (qRise > 0.02) {
    drawCurve3D(
      g,
      cam,
      ellipse3DPoints(QUASAR_MU[0], QUASAR_MU[1], QUASAR_SIGMA * 1.9, QUASAR_SIGMA * 1.9, 0, 0.018),
      P.gold,
      {st: 2.2, a: qRise * 0.85, glow: 8},
    );
  }
  if (dRise > 0.02) {
    drawCurve3D(
      g,
      cam,
      ellipse3DPoints(
        DISK_MU[0],
        DISK_MU[1],
        DISK_SIGMA_MAJOR * 1.75,
        DISK_SIGMA_MINOR * 1.75,
        DISK_ANGLE,
        0.018,
      ),
      P.cyan,
      {st: 2.2, a: Math.max(dRise, tTilted) * 0.88, glow: 8},
    );
  }

  // Unified painter-sorted 3D GMM density surfaces: needle-tall gold Quasar + broad tilted cyan Disk
  const qHeightScale = mix(0.12, 1.0, Math.max(tQuasar * 0.72, tDensity));
  const dHeightScale = mix(0.12, 1.0, Math.max(tDisk * 0.72, tTilted, tLower));
  const surfaces = [];

  if (qRise > 0.02) {
    surfaces.push({
      fn: (u: number, v: number) => quasarDensity(u, v) * qHeightScale,
      uRange: [QUASAR_MU[0] - 1.35, QUASAR_MU[0] + 1.35] as const,
      vRange: [QUASAR_MU[1] - 1.35, QUASAR_MU[1] + 1.35] as const,
      opts: {
        nu: 18,
        nv: 18,
        color: P.orange,
        color2: P.gold,
        wireColor: P.gold,
        wireSt: 0.72,
        a: intro * Math.max(0.28, qRise) * 0.78,
        shadeStrength: 0.45,
        yMaxScreen: 865,
        opacityFn: (_u: number, _v: number, z: number, shade: number) =>
          clamp(intro * Math.max(0.28, qRise) * clamp(z / 0.16) * (0.28 + 0.56 * shade)),
        main: true,
      },
    });
  }

  if (dRise > 0.02) {
    surfaces.push({
      fn: (u: number, v: number) => diskDensity(u, v) * dHeightScale,
      uRange: [-1.5, 3.7] as const,
      vRange: [-2.15, 1.95] as const,
      opts: {
        nu: 24,
        nv: 22,
        color: P.blue,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.72,
        a: intro * Math.max(0.28, dRise) * 0.76,
        shadeStrength: 0.48,
        yMaxScreen: 865,
        opacityFn: (_u: number, _v: number, z: number, shade: number) =>
          clamp(intro * Math.max(0.28, dRise) * clamp(z / 0.14) * (0.25 + 0.55 * shade)),
        main: true,
      },
    });
  }

  if (surfaces.length > 0) {
    drawSurfaces3D(g, cam, surfaces);
  }

  // Spherical k-means misfit overlay: equal-radius dashed circles + perpendicular Euclidean bisector wall
  if (tKmeans > 0.005) {
    const rKm = 1.42;
    drawCurve3D(
      g,
      cam,
      ellipse3DPoints(QUASAR_MU[0], QUASAR_MU[1], rKm, rKm, 0, 0.03),
      P.coral,
      {st: 2.6, a: tKmeans * 0.9, dashed: true, glow: 8},
    );
    drawCurve3D(
      g,
      cam,
      ellipse3DPoints(DISK_MU[0], DISK_MU[1], rKm, rKm, 0, 0.03),
      P.coral,
      {st: 2.6, a: tKmeans * 0.9, dashed: true, glow: 8},
    );
  }

  if (tSlice > 0.005) {
    // Exact perpendicular bisector between QUASAR_MU and DISK_MU in plate plane z = 0
    const mx = 0.5 * (QUASAR_MU[0] + DISK_MU[0]);
    const my = 0.5 * (QUASAR_MU[1] + DISK_MU[1]);
    const dx = DISK_MU[0] - QUASAR_MU[0];
    const dy = DISK_MU[1] - QUASAR_MU[1];
    const len = Math.hypot(dx, dy) || 1;
    // Perpendicular unit vector
    const px = -dy / len;
    const py = dx / len;
    const span = 2.15 * tSlice;
    const w0: Vec3 = [mx - px * span, my - py * span, 0.025];
    const w1: Vec3 = [mx + px * span, my + py * span, 0.025];
    const wTop0: Vec3 = [w0[0], w0[1], 1.15 * tSlice];
    const wTop1: Vec3 = [w1[0], w1[1], 1.15 * tSlice];
    const s0 = cam.project(w0);
    const s1 = cam.project(w1);
    const st0 = cam.project(wTop0);
    const st1 = cam.project(wTop1);
    if (s0.visible && s1.visible && st0.visible && st1.visible) {
      // Translucent coral slicing wall
      g.poly(
        [
          [s0.x, s0.y],
          [s1.x, s1.y],
          [st1.x, st1.y],
          [st0.x, st0.y],
        ],
        {fill: P.coral, line: P.coral, st: 2.0, a: tSlice * 0.85, fillAlpha: 0.16, glow: 8},
      );
      // Bold dashed cut on the detector plane
      drawCurve3D(g, cam, [w0, w1], P.coral, {st: 3.2, a: tSlice * 0.96, dashed: true, glow: 12});
    }
  }

  // Sparse pure-English floating labels anchored cleanly above each 3D peak
  const qPeakProj = cam.project([QUASAR_MU[0], QUASAR_MU[1], QUASAR_HEIGHT * qHeightScale + 0.36]);
  if (qPeakProj.visible && qRise > 0.05) {
    safeText(g, 'Quasar', qPeakProj.x, Math.max(92, qPeakProj.y), 30, 'anchor', {
      color: P.gold,
      a: qRise * 0.96,
      weight: 700,
    });
  }

  const dPeakProj = cam.project([DISK_MU[0] + 0.35, DISK_MU[1] - 0.1, DISK_HEIGHT * dHeightScale + 0.56]);
  if (dPeakProj.visible && dRise > 0.05) {
    safeText(g, 'Extended Disk', dPeakProj.x + 28, Math.max(120, dPeakProj.y), 30, 'anchor', {
      color: P.cyan,
      a: dRise * 0.96,
      weight: 700,
    });
  }

  if (tKmeans > 0.05) {
    safeText(g, 'Spherical k-means', 960, 842, 26, 'anchor', {
      color: P.coral,
      a: tKmeans * 0.94,
      weight: 700,
    });
  }

  // Subtle top-right flexible density summary when "stretch, rotate, vary in intensity" hits
  if (tStretch > 0.05) {
    g.tex(`\\mathcal{N}(\\mu_j, \\Sigma_j)`, 1720, 108, 32, 'formula', {
      color: P.lightCyan,
      a: tStretch * 0.92,
      align: 'right',
    });
  }
}

// ===========================================================================
// s33 · Soft Uncertainty & Overlap Corridor (2634f)
// ===========================================================================
const S33_AX = createAxes2D({
  x0: 170,
  y0: 812,
  x1: 1750,
  y1: 205,
  xRange: [-3.4, 3.4],
  yRange: [-2.0, 2.0],
});

function paintS33(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tCore1 = on(b, 'quasarCore', 52);
  const tCore2 = on(b, 'diskCore', 52);
  const tOverlap = on(b, 'overlap', 54);
  const tAmbig = on(b, 'ambiguous', 48);
  const tHardWin = windowAt(b, 1428, 1700, 32, 34);
  const tSoft = on(b, 'softAssign', 54);
  const wTop = on(b, 'softAssign', 48);
  const tSplit = on(b, 'split6040', 54);
  const tSum = on(b, 'sumOne', 46);
  const wSum = on(b, 'sumOne', 44);

  // Subtle coordinate frame
  drawDetectorPlateFrame(g, S33_AX, intro * 0.88, {
    ticksX: [-3, -2, -1, 0, 1, 2, 3],
    ticksY: [-1.5, -0.75, 0, 0.75, 1.5],
  });

  const sxScale = (S33_AX.x1 - S33_AX.x0) / 6.8;
  const syScale = (S33_AX.y0 - S33_AX.y1) / 4.0;
  const c1x = S33_AX.px(S33_MU1[0]);
  const c1y = S33_AX.py(S33_MU1[1]);
  const c2x = S33_AX.px(S33_MU2[0]);
  const c2y = S33_AX.py(S33_MU2[1]);

  // Nested concentric Gaussian contours for Source 1 (compact cyan) & Source 2 (tilted coral)
  const radii1 = [0.68, 1.18, 1.66];
  for (let i = 0; i < radii1.length; i++) {
    const r = radii1[i];
    drawEllipse(g, c1x, c1y, r * sxScale, r * 0.92 * syScale, {
      fill: P.cyan,
      line: P.cyan,
      st: i === 0 ? 2.4 : 1.6,
      a: intro * (0.85 - i * 0.2),
      fillAlpha: i === 0 ? 0.14 : 0.05,
      glow: i === 0 ? 10 : 4,
      main: i === 2,
    });
  }

  const radii2 = [0.72, 1.24, 1.74];
  for (let i = 0; i < radii2.length; i++) {
    const r = radii2[i];
    drawEllipse(g, c2x, c2y, r * 1.15 * sxScale, r * 0.58 * syScale, {
      rot: -0.42,
      fill: P.coral,
      line: P.coral,
      st: i === 0 ? 2.4 : 1.6,
      a: intro * (0.85 - i * 0.2),
      fillAlpha: i === 0 ? 0.14 : 0.05,
      glow: i === 0 ? 10 : 4,
      main: i === 2,
    });
  }

  // Overlap corridor spotlight halo
  const bx = S33_AX.px(S33_BORDER_PT[0]);
  const by = S33_AX.py(S33_BORDER_PT[1]);
  if (tOverlap > 0.01) {
    drawDashedEllipse(g, bx + 18, by, 140, 175, P.gold, {
      st: 1.8,
      a: tOverlap * 0.42,
      glow: 6,
    });
  }

  // Temporary brittle hard-decision wall during "brittle hard decision c^i = 1 or 2"
  if (tHardWin > 0.01) {
    g.line([bx + 8, S33_AX.y1 + 20, bx + 8, S33_AX.y0 - 20], P.gold, 2.8, tHardWin * 0.9, false, false, true, 10);
    g.tex(`c^{(i)} \\in \\{1, 2\\}`, bx + 8, S33_AX.y1 + 48, 28, 'formula', {
      color: P.gold,
      a: tHardWin * 0.94,
    });
  }

  // Paint all photons: core pure cyan / pure coral, corridor blended dual-tone rings
  for (const ph of S33_PHOTONS) {
    const px = S33_AX.px(ph.x);
    const py = S33_AX.py(ph.y);

    if (ph.p1 >= 0.95) {
      const [aW, aC] = crossfade(tCore1);
      if (aW > 0.01) drawGlowDot(g, px, py, 5.2, P.white, {a: intro * aW * 0.85, glow: 5});
      if (aC > 0.01) drawGlowDot(g, px, py, 5.8, P.cyan, {a: intro * aC * 0.96, glow: 10});
    } else if (ph.p1 <= 0.05) {
      const [aW, aC] = crossfade(tCore2);
      if (aW > 0.01) drawGlowDot(g, px, py, 5.2, P.white, {a: intro * aW * 0.85, glow: 5});
      if (aC > 0.01) drawGlowDot(g, px, py, 5.8, P.coral, {a: intro * aC * 0.96, glow: 10});
    } else {
      // Corridor ambiguous photon: white -> smooth dual-tone cyan/coral split ring
      const [aW, aDual] = crossfade(tSoft);
      if (aW > 0.01) drawGlowDot(g, px, py, 5.5, P.white, {a: intro * aW * 0.9, glow: 7});
      if (aDual > 0.01) {
        const splitAng = -Math.PI * 0.5 + Math.PI * 2 * ph.p1;
        drawArcPath(g, px, py, 8.5, -Math.PI * 0.5, splitAng, P.cyan, {st: 3.2, a: aDual * 0.95, glow: 6, segs: 20});
        drawArcPath(g, px, py, 8.5, splitAng, Math.PI * 1.5, P.coral, {st: 3.2, a: aDual * 0.95, glow: 6, segs: 20});
        g.dot(px, py, 3.2, P.white, aDual * 0.85);
      }
    }
  }

  // Hero ambiguous border photon at S33_BORDER_PT: splits cleanly into glowing 0.60 cyan / 0.40 coral ring!
  const heroWhiteA = intro * (1 - tSoft * 0.5);
  drawGlowDot(g, bx, by, 7.5, P.white, {a: heroWhiteA, glow: 10});
  if (tAmbig > 0.01 && tSoft < 0.99) {
    drawRing(g, bx, by, 22, P.gold, {st: 2.2, a: tAmbig * (1 - tSoft) * 0.9, glow: 10});
  }
  if (tSoft > 0.01) {
    const rHero = mix(18, 34, tSplit);
    const p1Angle = -Math.PI * 0.5 + Math.PI * 2 * 0.6; // 60% cyan arc
    drawArcPath(g, bx, by, rHero, -Math.PI * 0.5, p1Angle, P.cyan, {
      st: 5.4,
      a: tSoft * 0.98,
      glow: 14,
      segs: 40,
    });
    drawArcPath(g, bx, by, rHero, p1Angle, Math.PI * 1.5, P.coral, {
      st: 5.4,
      a: tSoft * 0.98,
      glow: 14,
      segs: 32,
    });
    // Center bright core
    drawGlowDot(g, bx, by, 6.2, P.white, {a: tSoft * 0.96, glow: 8});
  }

  // Clean two-segment proportion bar & "0.60 / 0.40" readout right below the border photon
  if (tSplit > 0.01) {
    const barW = 220;
    const barH = 14;
    const barX = bx - barW * 0.5;
    const barY = by + 56;
    g.gradRect([barX, barY, barW * 0.6 * tSplit, barH], P.blue, P.cyan, {
      line: P.cyan,
      st: 1.2,
      a: tSplit * 0.95,
      glow: 8,
    });
    g.gradRect([barX + barW * 0.6, barY, barW * 0.4 * tSplit, barH], P.coral, P.orange, {
      line: P.coral,
      st: 1.2,
      a: tSplit * 0.95,
      glow: 8,
    });
    safeText(g, '0.60 / 0.40', bx, barY + 42, 26, 'number', {
      color: P.gold,
      a: tSplit * 0.98,
      weight: 700,
    });
    safeText(g, 'Soft Assignment', bx + 14, by - 208, 25, 'anchor', {
      color: P.gold,
      a: tSplit * 0.96,
      weight: 700,
    });
  }

  // Core pure-certainty readouts on left & right cores
  if (tCore1 > 0.05) {
    safeText(g, '1.00 / 0.00', c1x, c1y - 145, 24, 'number', {
      color: P.cyan,
      a: tCore1 * 0.92,
      weight: 700,
    });
  }
  if (tCore2 > 0.05) {
    safeText(g, '0.00 / 1.00', c2x + 40, c2y - 145, 24, 'number', {
      color: P.coral,
      a: tCore2 * 0.92,
      weight: 700,
    });
  }

  // Top single-call g.tex posterior formula (written smoothly at softAssign)
  if (wTop > 0.005) {
    g.tex(`p(\\textcolor{${P.gold}}{z^{(i)} = j} \\mid x^{(i)}) \\in [0, 1]`, 700, 112, 38, 'formula', {
      a: clamp(wTop * 1.8),
      write: wTop,
      glow: 10,
    });
  }

  // Right-top normalization constraint when "summing to one across all k sources" hits
  if (wSum > 0.005) {
    g.tex(`\\sum_{j=1}^k p(z^{(i)}{=}j \\mid x^{(i)}) = 1`, 1410, 112, 30, 'formula', {
      color: P.lightCyan,
      a: clamp(tSum * 1.6),
      write: wSum,
      glow: 8,
    });
  }
}

// ===========================================================================
// s34 · Three Multivariate Gaussian Covariance Geometries (2753f)
// ===========================================================================
function paintS34(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tThree = on(b, 'three', 52);
  const wTop = on(b, 'meanCov', 48);
  const tSph = on(b, 'spherical', 58);
  const tDiag = on(b, 'diagonal', 58);
  const tFull = on(b, 'full', 58);
  const tRot = on(b, 'rotated', 56);
  const tAll = on(b, 'assignEach', 52);

  // Subtle yaw settle over opening 160f, then 100% locked (0 shimmer!)
  const yawSettle = ease(clamp(b.frame / 160));
  const yaw = mix(-0.62, -0.5, yawSettle);

  // Top single-call Gaussian parameterization header formula
  if (wTop > 0.005) {
    g.tex(
      `\\mathcal{N}\\!\\left(\\textcolor{${P.cyan}}{\\mu_j},\\; \\textcolor{${P.gold}}{\\Sigma_j}\\right)`,
      960,
      96,
      40,
      'formula',
      {a: clamp(wTop * 1.8), write: wTop, glow: 10},
    );
  }

  const colXs = [355, 960, 1565] as const;
  const colAlphas = [
    Math.max(intro * 0.45, tThree * 0.65, tSph, tAll),
    Math.max(intro * 0.35, tThree * 0.55, tDiag, tAll),
    Math.max(intro * 0.35, tThree * 0.55, tFull, tAll),
  ];

  // Column 1: Spherical (sigma^2 I)
  {
    const cx = colXs[0];
    const ca = colAlphas[0];
    const hi = Math.max(tSph, tAll);
    const cam = makeCam3D({
      yaw,
      pitch: 0.46,
      dist: 5.2,
      cx,
      cy: 342,
      scale: 520,
      target: [0, 0, 0.52],
    });
    drawGrid3D(g, cam, {
      xRange: [-1.7, 1.7],
      yRange: [-1.7, 1.7],
      z: 0,
      stepX: 0.85,
      stepY: 0.85,
      color: P.blue,
      borderColor: P.cyan,
      a: ca * 0.25,
      borderAlpha: ca * 0.65,
      main: true,
    });
    drawSurface3D(g, cam, gaussianSphericalZ, [-1.65, 1.65], [-1.65, 1.65], {
      nu: 16,
      nv: 16,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.68,
      a: ca * 0.78,
      shadeStrength: 0.48,
      main: true,
    });

    safeText(g, 'Spherical', cx, 178, 28, 'anchor', {color: P.cyan, a: ca * 0.96, weight: 700});

    // Subtle vertical projection guides down to 2D footprint
    g.line([cx - 88, 455, cx - 88, 565], P.axis, 1.2, ca * 0.32, false, false, true);
    g.line([cx + 88, 455, cx + 88, 565], P.axis, 1.2, ca * 0.32, false, false, true);

    // 2D Spherical contour footprint
    const fy = 655;
    g.line([cx - 125, fy, cx + 125, fy], P.axis, 1.4, ca * 0.45);
    g.line([cx, fy - 108, cx, fy + 108], P.axis, 1.4, ca * 0.45);
    for (const [r, fa] of [
      [34, 0.22],
      [64, 0.11],
      [94, 0.05],
    ] as const) {
      drawEllipse(g, cx, fy, r, r, {
        fill: P.cyan,
        line: P.cyan,
        st: r === 34 ? 2.4 : 1.7,
        a: ca * 0.92,
        fillAlpha: fa,
        glow: hi * 8,
        main: r === 94,
      });
    }
    drawGlowDot(g, cx, fy, 4.5, P.white, {a: ca * 0.95, glow: 6});

    g.tex(`\\Sigma_j = \\sigma^2 I`, cx, 816, 30, 'formula', {
      color: P.cyan,
      a: Math.max(tThree * 0.45, hi) * 0.96,
    });
  }

  // Column 2: Diagonal (axis-aligned ellipses)
  {
    const cx = colXs[1];
    const ca = colAlphas[1];
    const hi = Math.max(tDiag, tAll);
    const cam = makeCam3D({
      yaw,
      pitch: 0.46,
      dist: 5.2,
      cx,
      cy: 342,
      scale: 520,
      target: [0, 0, 0.52],
    });
    drawGrid3D(g, cam, {
      xRange: [-1.7, 1.7],
      yRange: [-1.7, 1.7],
      z: 0,
      stepX: 0.85,
      stepY: 0.85,
      color: P.axis,
      borderColor: P.gold,
      a: ca * 0.24,
      borderAlpha: ca * 0.65,
      main: true,
    });
    drawSurface3D(g, cam, gaussianDiagonalZ, [-1.65, 1.65], [-1.65, 1.65], {
      nu: 16,
      nv: 16,
      color: P.orange,
      color2: P.gold,
      wireColor: P.gold,
      wireSt: 0.68,
      a: ca * 0.78,
      shadeStrength: 0.48,
      main: true,
    });

    safeText(g, 'Diagonal', cx, 178, 28, 'anchor', {color: P.gold, a: ca * 0.96, weight: 700});

    g.line([cx - 120, 455, cx - 120, 585], P.axis, 1.2, ca * 0.32, false, false, true);
    g.line([cx + 120, 455, cx + 120, 585], P.axis, 1.2, ca * 0.32, false, false, true);

    // 2D Axis-aligned elliptical contours
    const fy = 655;
    g.line([cx - 165, fy, cx + 165, fy], P.axis, 1.4, ca * 0.45);
    g.line([cx, fy - 108, cx, fy + 108], P.axis, 1.4, ca * 0.45);
    for (const [rx, ry, fa] of [
      [54, 24, 0.22],
      [96, 44, 0.11],
      [138, 64, 0.05],
    ] as const) {
      drawEllipse(g, cx, fy, rx, ry, {
        fill: P.gold,
        line: P.gold,
        st: rx === 54 ? 2.4 : 1.7,
        a: ca * 0.92,
        fillAlpha: fa,
        glow: hi * 8,
        main: rx === 138,
      });
    }
    drawGlowDot(g, cx, fy, 4.5, P.white, {a: ca * 0.95, glow: 6});

    g.tex(`\\Sigma_j = \\mathrm{diag}(\\sigma_1^2, \\sigma_2^2)`, cx, 816, 28, 'formula', {
      color: P.gold,
      a: Math.max(tThree * 0.45, hi) * 0.96,
    });
  }

  // Column 3: Full Covariance (rotated & stretched ellipses + principal eigenvector arrows)
  {
    const cx = colXs[2];
    const ca = colAlphas[2];
    const hi = Math.max(tFull, tAll);
    const cam = makeCam3D({
      yaw,
      pitch: 0.46,
      dist: 5.2,
      cx,
      cy: 342,
      scale: 520,
      target: [0, 0, 0.52],
    });
    drawGrid3D(g, cam, {
      xRange: [-1.7, 1.7],
      yRange: [-1.7, 1.7],
      z: 0,
      stepX: 0.85,
      stepY: 0.85,
      color: P.purple,
      borderColor: P.coral,
      a: ca * 0.25,
      borderAlpha: ca * 0.65,
      main: true,
    });
    drawSurface3D(g, cam, gaussianFullZ, [-1.65, 1.65], [-1.65, 1.65], {
      nu: 16,
      nv: 16,
      color: P.purple,
      color2: P.coral,
      wireColor: P.pink,
      wireSt: 0.68,
      a: ca * 0.78,
      shadeStrength: 0.48,
      main: true,
    });

    safeText(g, 'Full Covariance', cx, 178, 28, 'anchor', {color: P.coral, a: ca * 0.96, weight: 700});

    g.line([cx - 115, 455, cx - 115, 585], P.axis, 1.2, ca * 0.32, false, false, true);
    g.line([cx + 115, 455, cx + 115, 585], P.axis, 1.2, ca * 0.32, false, false, true);

    // 2D Rotated elliptical contours + principal eigenvector arrows
    const fy = 655;
    const screenRot = -FULL_COV_THETA;
    g.line([cx - 160, fy, cx + 160, fy], P.axis, 1.2, ca * 0.35);
    g.line([cx, fy - 108, cx, fy + 108], P.axis, 1.2, ca * 0.35);
    for (const [rx, ry, fa] of [
      [56, 22, 0.22],
      [100, 40, 0.11],
      [142, 58, 0.05],
    ] as const) {
      drawEllipse(g, cx, fy, rx, ry, {
        rot: screenRot,
        fill: P.coral,
        line: P.coral,
        st: rx === 56 ? 2.4 : 1.7,
        a: ca * 0.92,
        fillAlpha: fa,
        glow: hi * 8,
        main: rx === 142,
      });
    }

    // Principal eigenvector arrows emerging cleanly at rotated (2190)
    if (tRot > 0.01) {
      const c = Math.cos(screenRot);
      const s = Math.sin(screenRot);
      const len1 = 128 * tRot;
      const len2 = 58 * tRot;
      g.line([cx, fy, cx + c * len1, fy + s * len1], P.white, 2.8, tRot * 0.96, true, false, false, 10);
      g.line([cx, fy, cx - s * len2, fy + c * len2], P.lightCyan, 2.5, tRot * 0.92, true, false, false, 8);
    }
    drawGlowDot(g, cx, fy, 4.5, P.white, {a: ca * 0.95, glow: 6});

    g.tex(`\\Sigma_j \\succ 0`, cx, 816, 30, 'formula', {
      color: P.coral,
      a: Math.max(tThree * 0.45, hi) * 0.96,
    });
  }
}

// ===========================================================================
// s35 · Modeling Assumptions, Unequal Mixing Weights & Empty Source Collapse (2341f)
// ===========================================================================
const S35_AX = createAxes2D({
  x0: 150,
  y0: 810,
  x1: 1230,
  y1: 185,
  xRange: [-3.4, 3.4],
  yRange: [-2.0, 2.1],
});

function paintS35(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tKnowK = on(b, 'knowK', 52);
  const tGauss = on(b, 'gaussian', 54);
  const tUnequal = on(b, 'unequal', 58);
  const tProp = on(b, 'proportions', 54);
  const wSum = on(b, 'proportions', 44);
  const tTooLarge = on(b, 'tooLarge', 56);
  const tZero = on(b, 'zeroPts', 64);
  const tDegen = on(b, 'degeneracy', 48);

  // Left spatial detector plate
  drawDetectorPlateFrame(g, S35_AX, intro * 0.9, {
    ticksX: [-3, -2, -1, 0, 1, 2, 3],
    ticksY: [-1.5, -0.5, 0.5, 1.5],
  });

  const sxS = (S35_AX.x1 - S35_AX.x0) / 6.8;
  const syS = (S35_AX.y0 - S35_AX.y1) / 4.1;

  // Source 1: dominant quasar cluster (phi_1 = 0.72)
  const m1x = S35_AX.px(S35_MU1[0]);
  const m1y = S35_AX.py(S35_MU1[1]);
  for (const [x, y] of S35_CLUSTERS.c1) {
    drawGlowDot(g, S35_AX.px(x), S35_AX.py(y), 5.2, P.cyan, {a: intro * 0.92, glow: 8});
  }
  if (tGauss > 0.01) {
    drawEllipse(g, m1x, m1y, 1.25 * sxS, 1.02 * syS, {
      fill: P.cyan,
      line: P.cyan,
      st: 2.4,
      a: tGauss * 0.92,
      fillAlpha: 0.1,
      glow: 10,
      main: true,
    });
    g.tex(`\\mu_1, \\Sigma_1`, m1x, m1y - 188, 28, 'formula', {color: P.cyan, a: tGauss * 0.96});
  }

  // Source 2: modest companion star cluster (phi_2 = 0.28)
  const m2x = S35_AX.px(S35_MU2[0]);
  const m2y = S35_AX.py(S35_MU2[1]);
  for (const [x, y] of S35_CLUSTERS.c2) {
    drawGlowDot(g, S35_AX.px(x), S35_AX.py(y), 5.2, P.gold, {a: intro * 0.92, glow: 8});
  }
  if (tGauss > 0.01) {
    drawEllipse(g, m2x, m2y, 1.22 * sxS, 0.68 * syS, {
      rot: -0.35,
      fill: P.gold,
      line: P.gold,
      st: 2.2,
      a: tGauss * 0.92,
      fillAlpha: 0.1,
      glow: 8,
      main: true,
    });
    g.tex(`\\mu_2, \\Sigma_2`, m2x + 15, m2y + 125, 28, 'formula', {color: P.gold, a: tGauss * 0.96});
  }

  // Source 3: hypothesized extra source with zero points -> shrinks & ghosts toward phi_3 -> 0
  const m3x = S35_AX.px(S35_MU3[0]);
  const m3y = S35_AX.py(S35_MU3[1]);
  const s3Show = Math.max(tKnowK * 0.72, tTooLarge);
  if (s3Show > 0.01) {
    const shrink = mix(1.0, 0.34, tZero);
    const ghostA = mix(0.82, 0.42, tZero);
    drawDashedEllipse(g, m3x, m3y, 0.92 * sxS * shrink, 0.68 * syS * shrink, P.coral, {
      st: 2.4,
      a: s3Show * ghostA,
      glow: 10 * (1 - tZero * 0.4),
    });
    if (tTooLarge > 0.05) {
      safeText(g, 'Empty Source', m3x, m3y - 98, 25, 'anchor', {
        color: P.coral,
        a: tTooLarge * 0.96,
        weight: 700,
      });
    }
    if (tZero > 0.05) {
      g.tex(`\\phi_3 \\to 0`, m3x, m3y + 72, 26, 'formula', {
        color: P.coral,
        a: tZero * 0.96,
      });
    }
  }

  // Top-left k = 3 label
  if (tKnowK > 0.05) {
    g.tex(`k = 3`, 150, 128, 32, 'formula', {color: P.lightCyan, a: tKnowK * 0.94, align: 'left'});
  }

  // --- Right Side: Mixing Weight Column Meter (phi_1, phi_2, phi_3) ---
  const chartX0 = 1350;
  const chartX1 = 1790;
  const baseY = 760;
  const maxBarH = 440;

  // Baseline & top formula
  g.line([chartX0, baseY, chartX1, baseY], P.gloss, 2.2, intro * 0.85, false, true);
  g.tex(`\\phi_j`, (chartX0 + chartX1) * 0.5, 210, 34, 'formula', {
    color: P.white,
    a: intro * 0.94,
  });

  if (wSum > 0.005) {
    g.tex(`\\sum_{j=1}^k \\phi_j = 1`, (chartX0 + chartX1) * 0.5, 130, 32, 'formula', {
      color: P.lightCyan,
      a: clamp(tProp * 1.6),
      write: wSum,
      glow: 8,
    });
  }

  // Animated mixing weights: equal (0.33, 0.33, 0.33) -> unequal (0.72, 0.28, 0.00)
  const wShift = Math.max(tUnequal * 0.65, tProp);
  const phi1 = mix(0.34, 0.72, wShift);
  const phi2 = mix(0.33, 0.28, wShift);
  const phi3 = mix(0.33, 0.0, Math.max(wShift * 0.55, tZero));

  const bars: readonly {x: number; val: number; col1: string; col2: string; tex: string; label: string}[] = [
    {x: 1388, val: phi1, col1: P.blue, col2: P.cyan, tex: `\\phi_1`, label: '0.72'},
    {x: 1528, val: phi2, col1: P.orange, col2: P.gold, tex: `\\phi_2`, label: '0.28'},
    {x: 1668, val: phi3, col1: P.coral, col2: P.magenta, tex: `\\phi_3`, label: '0.00'},
  ];

  const barW = 84;
  for (let i = 0; i < bars.length; i++) {
    const bar = bars[i];
    const bh = Math.max(4, bar.val * maxBarH);
    const by = baseY - bh;
    const barA = intro * (i === 2 ? Math.max(0.35, 1 - tZero * 0.5) : 0.94);

    if (bar.val > 0.015) {
      g.gradRect([bar.x, by, barW, bh], bar.col1, bar.col2, {
        dir: 'y',
        line: bar.col2,
        st: 1.6,
        a: barA,
        glow: i === 0 ? 10 : 6,
        main: true,
      });
    } else {
      // Collapsed zero-height floor bar in coral
      g.line([bar.x, baseY - 2, bar.x + barW, baseY - 2], P.coral, 4.0, intro * 0.95, false, true, false, 10);
    }

    // Readout above bar once settled
    if (tProp > 0.05 && (i < 2 || tZero > 0.05)) {
      const readVal = i === 2 ? '0.00' : bar.label;
      safeText(g, readVal, bar.x + barW * 0.5, i === 2 ? by - 40 : by - 22, 23, 'number', {
        color: bar.col2,
        a: (i === 2 ? tZero : tProp) * 0.96,
        weight: 700,
      });
    }

    // Bottom symbol phi_j
    g.tex(bar.tex, bar.x + barW * 0.5, baseY + 42, 28, 'formula', {
      color: bar.col2,
      a: intro * 0.94,
    });
  }

  // Subtle degeneracy warning brackets around collapsed phi_3 floor (zero overlap with 0.00 or phi_3!)
  if (tDegen > 0.01) {
    drawBracket(g, 1658, baseY - 18, baseY + 14, 'left', {color: P.coral, st: 2.4, a: tDegen * 0.92, hook: 10, glow: 10});
    drawBracket(g, 1762, baseY - 18, baseY + 14, 'right', {color: P.coral, st: 2.4, a: tDegen * 0.92, hook: 10, glow: 10});
  }
}

// ===========================================================================
// s36 · 1D Real-Line Forward Generative Model (2700f)
// ===========================================================================
const S36_AX = createAxes2D({
  x0: 170,
  y0: 760,
  x1: 1750,
  y1: 380,
  xRange: [-4.4, 4.4],
  yRange: [0, 0.52],
});

function paintS36(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tFwd = on(b, 'forward', 48);
  const tBells = on(b, 'bells', 58);
  const tParams = on(b, 'params', 52);
  const tCoin = on(b, 'coin', 56);
  const tRatio = on(b, 'ratio7030', 58);
  const tSelect = on(b, 'selectZ', 56);
  const tDraw = on(b, 'drawX', 52);

  // Top-left sparse English anchor
  safeText(g, 'Forward Model', 170, 108, 28, 'anchor', {
    color: P.lightCyan,
    a: Math.max(intro * 0.72, tFwd) * 0.94,
    align: 'left',
    weight: 700,
  });

  // Crisp horizontal real line x in R
  g.line([S36_AX.x0, S36_AX.y0, S36_AX.x1 + 18, S36_AX.y0], P.gloss, 2.6, intro * 0.92, true, true);
  for (const xt of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) {
    const sx = S36_AX.px(xt);
    g.line([sx, S36_AX.y0 - 6, sx, S36_AX.y0 + 7], P.axis, 1.8, intro * 0.75);
  }
  g.tex('x \\in \\mathbb{R}', S36_AX.x1 + 26, S36_AX.y0 + 38, 28, 'formula', {
    color: P.gloss,
    a: intro * 0.9,
    align: 'right',
  });

  // Two smooth Gaussian bell curves resting above the real line
  const bellScale = Math.max(intro * 0.25, tBells);
  drawBell1D(g, S36_AX, MU1_1D, SIG1_1D, 0.72 * bellScale, P.cyan, {
    a: Math.max(intro * 0.65, tBells),
    fillAlpha: 0.16,
    st: 3.4,
    glow: 11,
    main: true,
  });
  drawBell1D(g, S36_AX, MU2_1D, SIG2_1D, 0.56 * bellScale, P.coral, {
    a: Math.max(intro * 0.65, tBells),
    fillAlpha: 0.16,
    st: 3.4,
    glow: 11,
    main: true,
  });

  // Mean drop-lines & Gaussian parameter formulas
  const m1x = S36_AX.px(MU1_1D);
  const m2x = S36_AX.px(MU2_1D);
  const peak1Y = S36_AX.py(0.72 * bellScale * normalPdf1D(MU1_1D, MU1_1D, SIG1_1D));
  const peak2Y = S36_AX.py(0.56 * bellScale * normalPdf1D(MU2_1D, MU2_1D, SIG2_1D));

  if (tParams > 0.01) {
    g.line([m1x, peak1Y, m1x, S36_AX.y0], P.cyan, 1.8, tParams * 0.65, false, false, true);
    g.line([m2x, peak2Y, m2x, S36_AX.y0], P.coral, 1.8, tParams * 0.65, false, false, true);
    g.tex(`\\mu_1, \\sigma_1^2`, m1x, peak1Y - 40, 30, 'formula', {color: P.cyan, a: tParams * 0.96});
    g.tex(`\\mu_2, \\sigma_2^2`, m2x, peak2Y - 40, 30, 'formula', {color: P.coral, a: tParams * 0.96});
    g.tex(`\\mu_1`, m1x, S36_AX.y0 + 36, 26, 'formula', {color: P.cyan, a: tParams * 0.9});
    g.tex(`\\mu_2`, m2x, S36_AX.y0 + 36, 26, 'formula', {color: P.coral, a: tParams * 0.9});
  }

  // Glowing top biased coin-flip dial (morphs smoothly from 0.60/0.40 -> 0.70/0.30, deterministic spin -> lock!)
  const dialX = 960;
  const dialY = 205;
  const dialR = 72;
  const dialA = Math.max(intro * 0.3, tCoin);
  if (dialA > 0.01) {
    const frac1 = mix(0.6, 0.7, tRatio);
    const startA = -Math.PI * 0.5;
    const splitA = startA + Math.PI * 2 * frac1;

    drawSector(g, dialX, dialY, dialR, startA, splitA, P.cyan, {
      line: P.cyan,
      st: 2.2,
      a: dialA * 0.94,
      fillAlpha: 0.24,
      glow: 8,
      main: true,
    });
    drawSector(g, dialX, dialY, dialR, splitA, startA + Math.PI * 2, P.coral, {
      line: P.coral,
      st: 2.2,
      a: dialA * 0.94,
      fillAlpha: 0.24,
      glow: 8,
      main: true,
    });
    drawRing(g, dialX, dialY, dialR + 6, P.gold, {st: 2.0, a: dialA * 0.65, glow: 8});

    // Deterministic eased spin (starts at coin=1638, finishes cleanly by frame 2320 -> 0 shimmer!)
    const spinT = ease(clamp((b.frame - 1660) / 620));
    const needleAng = startA + spinT * (Math.PI * 6 + 0.85);
    const nx = dialX + Math.cos(needleAng) * (dialR - 10);
    const ny = dialY + Math.sin(needleAng) * (dialR - 10);
    g.line([dialX, dialY, nx, ny], P.gold, 3.6, dialA * 0.98, true, false, false, 12);
    g.dot(dialX, dialY, 6, P.white, dialA * 0.96);

    // Proportions readout beside dial
    const [a60, a70] = crossfade(tRatio);
    if (a60 > 0.01) {
      safeText(g, '0.60', dialX - dialR - 56, dialY, 24, 'number', {color: P.cyan, a: dialA * a60 * 0.94, weight: 700});
      safeText(g, '0.40', dialX + dialR + 56, dialY, 24, 'number', {color: P.coral, a: dialA * a60 * 0.94, weight: 700});
    }
    if (a70 > 0.01) {
      safeText(g, '0.70', dialX - dialR - 56, dialY, 24, 'number', {color: P.cyan, a: dialA * a70 * 0.96, weight: 700});
      safeText(g, '0.30', dialX + dialR + 56, dialY, 24, 'number', {color: P.coral, a: dialA * a70 * 0.96, weight: 700});
    }

    g.tex(`z^{(i)}`, dialX, dialY - dialR - 30, 30, 'formula', {
      color: P.gold,
      a: Math.max(dialA * 0.6, tSelect),
    });

    // Smooth generative flow arcs from dial to each bell peak
    const flowT = Math.max(tCoin * 0.4, tSelect);
    g.bezier([dialX - dialR - 6, dialY + 24], [dialX - 240, dialY + 50], [m1x + 60, peak1Y - 95], [m1x + 12, peak1Y - 68], P.cyan, {
      st: 2.6,
      a: flowT * 0.82,
      t: flowT,
      arrow: true,
      glow: 8,
    });
    g.bezier([dialX + dialR + 6, dialY + 24], [dialX + 240, dialY + 50], [m2x - 60, peak2Y - 95], [m2x - 12, peak2Y - 68], P.coral, {
      st: 2.6,
      a: flowT * 0.82,
      t: flowT,
      arrow: true,
      glow: 8,
    });
  }

  // Luminous sample dots dropping straight down from bell curves onto the horizontal real line
  for (const s of SAMPLES_1D) {
    const dropT = onAt(b, s.dropStart, 44);
    if (dropT <= 0.005) continue;

    const sx = S36_AX.px(s.x);
    const yTop = S36_AX.py(s.curveY * (s.z === 0 ? 1.02 : 1.85));
    const yCur = mix(yTop, S36_AX.y0, dropT);
    const col = s.z === 0 ? P.cyan : P.coral;

    // Faint vertical fall streak during drop (fades cleanly to 0 upon landing!)
    const streakA = dropT * (1 - dropT) * 2.6;
    if (streakA > 0.01) {
      g.line([sx, yTop, sx, yCur], col, 1.8, clamp(streakA) * 0.72, false, false, false, 6);
    }

    drawGlowDot(g, sx, yCur, 6.2, col, {a: clamp(dropT * 2.2) * 0.96, glow: 10});
  }

  // Clean sampling label when drawX hits
  if (tDraw > 0.05) {
    g.tex(`x^{(i)} \\mid z^{(i)}{=}j \\sim \\mathcal{N}(\\mu_j, \\sigma_j^2)`, 1740, 108, 28, 'formula', {
      color: P.gold,
      a: tDraw * 0.92,
      align: 'right',
    });
  }
}

// ===========================================================================
// s37 · Graphical Model & Section 11.1 Formal Joint Distribution (2963f)
// ===========================================================================
function paintS37(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tSec = on(b, 'sec11', 46);
  const wJoint = on(b, 'joint', 54);
  const tMult = on(b, 'multinomial', 56);
  const wMult = on(b, 'multinomial', 54);
  const tKMinus = on(b, 'kMinus1', 48);
  const tGauss = on(b, 'gaussian', 54);
  const wGauss = on(b, 'gaussian', 52);
  const tLatent = on(b, 'latent', 24); // finishes by frame 2904, well before stableFrames[1]=2930!

  // --- Upper Plate: Clean Graphical Model z^(i) -> x^(i) ---
  const plateX = 620;
  const plateY = 128;
  const plateW = 680;
  const plateH = 290;
  g.rect([plateX, plateY, plateW, plateH], P.axis, 1.8, intro * 0.72, true, false);
  g.tex(`i = 1, \\dots, n`, plateX + plateW - 22, plateY + plateH - 28, 22, 'formula', {
    color: P.gloss,
    a: intro * 0.82,
    align: 'right',
  });

  // Latent node z^(i): dashed translucent gold circle
  const zx = 795;
  const zy = 258;
  const nodeR = 56;
  drawEllipse(g, zx, zy, nodeR, nodeR, {
    fill: P.gold,
    a: intro * 0.92,
    fillAlpha: mix(0.08, 0.2, tLatent),
    glow: 8 + tLatent * 10,
    main: true,
  });
  drawDashedEllipse(g, zx, zy, nodeR, nodeR, P.gold, {
    st: 3.0,
    a: intro * 0.96,
    glow: 10 + tLatent * 10,
  });
  if (tLatent > 0.01) {
    drawRing(g, zx, zy, nodeR + 12, P.gold, {st: 2.2, a: tLatent * 0.85, glow: 14});
  }
  g.tex(`z^{(i)}`, zx, zy, 34, 'formula', {color: P.gold, a: intro * 0.98});
  safeText(g, 'Latent', zx, zy + 86, 24, 'anchor', {color: P.gold, a: intro * 0.92, weight: 700});

  // Observed node x^(i): solid glowing cyan circle
  const xx = 1125;
  const xy = 258;
  drawEllipse(g, xx, xy, nodeR, nodeR, {
    fill: P.cyan,
    line: P.cyan,
    st: 3.2,
    a: intro * 0.96,
    fillAlpha: 0.22,
    glow: 12,
    main: true,
  });
  g.tex(`x^{(i)}`, xx, xy, 34, 'formula', {color: P.white, a: intro * 0.98});
  safeText(g, 'Observed', xx, xy + 86, 24, 'anchor', {color: P.cyan, a: intro * 0.92, weight: 700});

  // Generative directed arrow z^(i) -> x^(i)
  g.line([zx + nodeR + 10, zy, xx - nodeR - 14, xy], P.white, 3.2, intro * 0.95, true, true, false, 8);

  // Flanking parameter nodes feeding into the plate
  const phiNodeA = Math.max(intro * 0.35, tMult);
  drawGlowDot(g, 465, zy, 12, P.gold, {a: phiNodeA * 0.95, glow: 12, main: true});
  g.tex(`\\phi`, 465, zy - 44, 34, 'formula', {color: P.gold, a: phiNodeA * 0.96});
  g.line([485, zy, zx - nodeR - 14, zy], P.gold, 2.4, phiNodeA * 0.88, true, true, false, 6);

  const paramNodeA = Math.max(intro * 0.35, tGauss);
  drawGlowDot(g, 1455, zy, 12, P.cyan, {a: paramNodeA * 0.95, glow: 12, main: true});
  g.tex(`\\mu_j, \\Sigma_j`, 1455, zy - 44, 32, 'formula', {color: P.cyan, a: paramNodeA * 0.96});
  g.line([1435, zy, xx + nodeR + 14, zy], P.cyan, 2.4, paramNodeA * 0.88, true, true, false, 6);

  // Left Wing Visual Anchor: mini probability simplex bars (showing k - 1 free parameters)
  if (phiNodeA > 0.02) {
    const sx0 = 190;
    const sBaseY = 755;
    const sw = 44;
    g.line([sx0 - 12, sBaseY, sx0 + 210, sBaseY], P.axis, 1.8, phiNodeA * 0.78, false, true);
    const hs = [148, 86, 46];
    const cols = [P.gold, P.orange, P.axis];
    for (let i = 0; i < 3; i++) {
      const bx = sx0 + i * 66;
      g.gradRect([bx, sBaseY - hs[i], sw, hs[i]], cols[i], i === 2 ? P.gloss : P.gold, {
        dir: 'y',
        line: i === 2 ? P.gloss : P.gold,
        st: 1.4,
        a: phiNodeA * (i === 2 ? 0.55 : 0.92),
        glow: i < 2 ? 6 : 0,
        main: true,
      });
    }
    if (tKMinus > 0.05) {
      g.tex(`k - 1\\text{ free}`, sx0 + 96, sBaseY + 38, 24, 'formula', {
        color: P.gold,
        a: tKMinus * 0.92,
      });
    }
  }

  // Right Wing Visual Anchor: mini rotated Gaussian contour glyph
  if (paramNodeA > 0.02) {
    const gx = 1615;
    const gy = 655;
    for (const [rx, ry, fa] of [
      [38, 18, 0.22],
      [74, 35, 0.1],
      [108, 52, 0.04],
    ] as const) {
      drawEllipse(g, gx, gy, rx, ry, {
        rot: -0.45,
        fill: P.cyan,
        line: P.cyan,
        st: rx === 38 ? 2.2 : 1.5,
        a: paramNodeA * 0.9,
        fillAlpha: fa,
        glow: 6,
        main: rx === 108,
      });
    }
    drawGlowDot(g, gx, gy, 4.5, P.white, {a: paramNodeA * 0.96, glow: 6});
    g.tex(`\\mathcal{N}(\\mu_j, \\Sigma_j)`, gx, gy + 100, 24, 'formula', {
      color: P.lightCyan,
      a: paramNodeA * 0.92,
    });
  }

  // --- Centerpiece Stacked Section 11.1 Equations (y = 515..785) ---
  if (wJoint > 0.005) {
    g.tex(`p(x^{(i)}, \\textcolor{${P.gold}}{z^{(i)}}) = p(x^{(i)} \\mid \\textcolor{${P.gold}}{z^{(i)}})\\,p(\\textcolor{${P.gold}}{z^{(i)}})`, 960, 520, 36, 'formula', {
      a: clamp(wJoint * 1.8),
      write: wJoint,
      glow: 10,
    });
  }

  if (wMult > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{z^{(i)}} \\sim \\mathrm{Multinomial}(\\textcolor{${P.gold}}{\\phi}), \\quad \\sum_{j=1}^k \\phi_j = 1`, 960, 632, 32, 'formula', {
      a: clamp(wMult * 1.8),
      write: wMult,
      glow: 8,
    });
  }

  if (wGauss > 0.005) {
    g.tex(`x^{(i)} \\mid \\textcolor{${P.gold}}{z^{(i)}}{=}j \\sim \\mathcal{N}(\\textcolor{${P.cyan}}{\\mu_j}, \\textcolor{${P.lightCyan}}{\\Sigma_j})`, 960, 738, 32, 'formula', {
      a: clamp(wGauss * 1.8),
      write: wGauss,
      glow: 8,
    });
  }

  // Subtle source attribution cleanly above y=890
  if (tSec > 0.05) {
    safeText(g, 'CS229 Notes · Section 11.1', 180, 862, 19, 'source', {
      color: P.gloss,
      a: tSec * 0.72,
      align: 'left',
    });
  }
}

// ===========================================================================
// s38 · Hidden z vs Oracle z Observed (GDA) (3054f)
// ===========================================================================
const S38_TOP_AX = createAxes2D({
  x0: 185,
  y0: 330,
  x1: 1735,
  y1: 120,
  xRange: [-4.4, 4.4],
  yRange: [0, 0.52],
});

const S38_BOT_AX = createAxes2D({
  x0: 185,
  y0: 706,
  x1: 1735,
  y1: 486,
  xRange: [-4.4, 4.4],
  yRange: [0, 0.52],
});

function paintS38(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tHidden = on(b, 'hidden', 56);
  const tOracle = on(b, 'oracle', 52);
  const tGda = on(b, 'gda', 62);
  const wSplits = on(b, 'splits', 52);
  const tClosed = on(b, 'closedForm', 48);

  // --- TOP HALF: z Hidden (bare unlabeled scatter on 1D line) ---
  safeText(g, 'z Hidden', 185, 118, 28, 'anchor', {
    color: P.gloss,
    a: intro * 0.94,
    align: 'left',
    weight: 700,
  });

  // Faint ghost bells above the top line that fade away when "completely hidden" hits
  const ghostBellA = intro * 0.28 * (1 - tHidden);
  if (ghostBellA > 0.01) {
    drawBell1D(g, S38_TOP_AX, MU1_1D, SIG1_1D, 0.7, P.gloss, {
      a: ghostBellA,
      fillAlpha: 0,
      st: 2.0,
      dashed: true,
      glow: 0,
      main: false,
    });
    drawBell1D(g, S38_TOP_AX, MU2_1D, SIG2_1D, 0.56, P.gloss, {
      a: ghostBellA,
      fillAlpha: 0,
      st: 2.0,
      dashed: true,
      glow: 0,
      main: false,
    });
  }

  g.line([S38_TOP_AX.x0, S38_TOP_AX.y0, S38_TOP_AX.x1 + 16, S38_TOP_AX.y0], P.gloss, 2.4, intro * 0.9, true, true);
  for (const s of SAMPLES_1D) {
    drawGlowDot(g, S38_TOP_AX.px(s.x), S38_TOP_AX.y0, 6.0, P.white, {
      a: intro * 0.92,
      glow: 7,
      coreRatio: 0,
    });
  }
  g.tex(`x^{(1)}, \\dots, x^{(n)}`, S38_TOP_AX.x1, S38_TOP_AX.y0 + 34, 24, 'formula', {
    color: P.gloss,
    a: intro * 0.85,
    align: 'right',
  });

  // Subtle horizontal divider separating Top (Hidden) & Bottom (Oracle GDA)
  g.line([185, 412, 1735, 412], P.axis, 1.4, intro * 0.45, false, false, true);

  // --- BOTTOM HALF: z Observed (Oracle GDA) ---
  const botA = Math.max(intro * 0.32, tOracle);
  safeText(g, 'z Observed (GDA)', 185, 456, 28, 'anchor', {
    color: P.gold,
    a: botA * 0.96,
    align: 'left',
    weight: 700,
  });

  g.line([S38_BOT_AX.x0, S38_BOT_AX.y0, S38_BOT_AX.x1 + 16, S38_BOT_AX.y0], P.gloss, 2.4, botA * 0.92, true, true);

  // Golden Oracle sweep beam scanning smoothly from left to right across frames 1160..1460
  const sweepT = ease(clamp((b.frame - 1160) / 300));
  const sweepX = mix(S38_BOT_AX.x0 - 20, S38_BOT_AX.x1 + 20, sweepT);
  const beamA = windowAt(b, 1150, 1490, 24, 34);
  if (beamA > 0.01) {
    g.line([sweepX, S38_BOT_AX.y1 + 20, sweepX, S38_BOT_AX.y0 + 20], P.gold, 3.2, beamA * 0.9, false, false, false, 14);
  }

  // Empirical fitted closed-form GDA bell curves rising smoothly after oracle colors the dots
  if (tGda > 0.01) {
    drawBell1D(g, S38_BOT_AX, GDA_FIT_1.mu, GDA_FIT_1.sig, 0.72 * tGda, P.cyan, {
      a: tGda * 0.94,
      fillAlpha: 0.16,
      st: 3.4,
      glow: 11,
      main: true,
    });
    drawBell1D(g, S38_BOT_AX, GDA_FIT_2.mu, GDA_FIT_2.sig, 0.56 * tGda, P.coral, {
      a: tGda * 0.94,
      fillAlpha: 0.16,
      st: 3.4,
      glow: 11,
      main: true,
    });

    const m1x = S38_BOT_AX.px(GDA_FIT_1.mu);
    const m2x = S38_BOT_AX.px(GDA_FIT_2.mu);
    const peak1Y = S38_BOT_AX.py(0.72 * normalPdf1D(GDA_FIT_1.mu, GDA_FIT_1.mu, GDA_FIT_1.sig));
    const peak2Y = S38_BOT_AX.py(0.56 * normalPdf1D(GDA_FIT_2.mu, GDA_FIT_2.mu, GDA_FIT_2.sig));
    g.line([m1x, S38_BOT_AX.y0, m1x, peak1Y], P.cyan, 1.8, tGda * 0.6, false, false, true);
    g.line([m2x, S38_BOT_AX.y0, m2x, peak2Y], P.coral, 1.8, tGda * 0.6, false, false, true);
    g.tex(`\\hat{\\mu}_1, \\hat{\\sigma}_1^2`, m1x, peak1Y - 36, 26, 'formula', {
      color: P.cyan,
      a: tGda * 0.94,
    });
    g.tex(`\\hat{\\mu}_2, \\hat{\\sigma}_2^2`, m2x, peak2Y - 36, 26, 'formula', {
      color: P.coral,
      a: tGda * 0.94,
    });
  }

  // Bottom dots: crossfade smoothly from white to cyan/coral as the oracle beam passes each dot
  for (const s of SAMPLES_1D) {
    const px = S38_BOT_AX.px(s.x);
    const normX = (px - S38_BOT_AX.x0) / (S38_BOT_AX.x1 - S38_BOT_AX.x0);
    const dotReveal = ease(clamp((sweepT - normX * 0.86) / 0.14));
    const [aW, aCol] = crossfade(dotReveal);
    const col = s.z === 0 ? P.cyan : P.coral;
    if (aW > 0.01) {
      drawGlowDot(g, px, S38_BOT_AX.y0, 5.8, P.white, {a: botA * aW * 0.88, glow: 5, coreRatio: 0});
    }
    if (aCol > 0.01) {
      drawGlowDot(g, px, S38_BOT_AX.y0, 6.2, col, {a: botA * aCol * 0.98, glow: 10});
    }
  }

  // Closed-form decoupled joint log-likelihood equation cleanly at y = 795
  if (wSplits > 0.005) {
    g.tex(`\\ell = \\sum_{i=1}^n \\Big[\\log p(x^{(i)} \\mid \\textcolor{${P.gold}}{z^{(i)}}) + \\log p(\\textcolor{${P.gold}}{z^{(i)}})\\Big]`, 960, 795, 32, 'formula', {
      a: clamp(wSplits * 1.8),
      write: wSplits,
      glow: 10,
    });
  }

  // Closed-form MLE triad glowing subtly top-right of bottom lane
  if (tClosed > 0.05) {
    g.tex(`\\textcolor{${P.green}}{\\hat{\\phi}_j,\\; \\hat{\\mu}_j,\\; \\hat{\\Sigma}_j}`, 1730, 468, 30, 'formula', {
      a: tClosed * 0.96,
      align: 'right',
      glow: 10,
    });
  }
}

// ===========================================================================
// s39 · Question #3 — Why No Closed-Form MLE? (2878f + 180f Hold)
// CRITICAL: Keep (960, 760..890) 100% CLEAR for post-speech 180f Golden Countdown Arc!
// ===========================================================================
function paintS39(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tMarg = on(b, 'marginalize', 56);
  const tSum = on(b, 'summing', 54);
  const wEq = on(b, 'marginalLog', 64);
  const tLogSum = on(b, 'logSum', 54);
  const tDiff = on(b, 'diff', 56);
  const tZero = on(b, 'zero', 44);

  // Sparse top label
  safeText(g, 'Marginal Log-Likelihood', 960, 96, 30, 'anchor', {
    color: P.gold,
    a: intro * 0.95,
    weight: 700,
  });

  // Subtle architectural framing brackets (y = 140..725, leaving y = 740..890 100% open!)
  drawBracket(g, 148, 150, 710, 'left', {color: P.axis, st: 2.0, a: intro * 0.55, hook: 24, main: true});
  drawBracket(g, 1772, 150, 710, 'right', {color: P.axis, st: 2.0, a: intro * 0.55, hook: 24, main: true});

  // --- Upper Stage (y = 170..325): Marginalization Fan (summing out hidden z^(i) = 1..k) ---
  const fanA = Math.max(intro * 0.72, tMarg);
  const branchYs = [180, 240, 300] as const;
  const branchCols = [P.cyan, P.gold, P.coral] as const;
  const branchTex = [`z^{(i)} = 1`, `z^{(i)} = 2`, `z^{(i)} = k`] as const;
  const srcX = 560;
  const obsX = 1140;
  const obsY = 240;

  for (let i = 0; i < 3; i++) {
    const by = branchYs[i];
    drawDashedEllipse(g, srcX, by, 22, 22, branchCols[i], {st: 2.2, a: fanA * 0.85, glow: 6});
    g.tex(branchTex[i], srcX - 42, by, 24, 'formula', {
      color: branchCols[i],
      a: fanA * 0.9,
      align: 'right',
    });
    const arcT = Math.max(intro * 0.45, tSum);
    g.bezier(
      [srcX + 28, by],
      [mix(srcX, obsX, 0.45), by],
      [mix(srcX, obsX, 0.58), obsY],
      [obsX - 36, obsY],
      branchCols[i],
      {st: 2.4, a: fanA * 0.82, t: arcT, arrow: true, glow: 8},
    );
  }

  // Central summation collector node -> observed x^(i)
  drawEllipse(g, obsX, obsY, 32, 32, {
    fill: P.cyan,
    line: P.cyan,
    st: 2.8,
    a: fanA * 0.95,
    fillAlpha: 0.2,
    glow: 10,
    main: true,
  });
  g.tex(`x^{(i)}`, obsX, obsY, 28, 'formula', {color: P.white, a: fanA * 0.98});

  // Compact marginal density identity right of x^(i)
  if (tSum > 0.05) {
    g.tex(`p(x^{(i)}) = \\sum_{z^{(i)}=1}^k p(x^{(i)}, z^{(i)})`, 1210, obsY, 26, 'formula', {
      color: P.lightCyan,
      a: tSum * 0.92,
      align: 'left',
    });
  }

  // --- Centerpiece Large Single-Call Marginal Log-Likelihood Formula (y = 452) ---
  const eqY = 452;
  if (wEq > 0.005) {
    g.tex(`\\ell(\\phi, \\mu, \\Sigma) = \\sum_{i=1}^n \\textcolor{${P.gold}}{\\log \\sum_{z^{(i)}=1}^k} p(x^{(i)} \\mid z^{(i)}; \\mu, \\Sigma)\\,p(z^{(i)}; \\phi)`, 960, eqY, 36, 'formula', {
      a: clamp(wEq * 1.8),
      write: wEq,
      glow: 10,
    });
  }

  // Glowing Gold Spotlight Bracket framing "\log \sum_{z^{(i)}=1}^k" precisely (x = 814..954, y = 376..534)
  if (tLogSum > 0.01) {
    const bx0 = 814;
    const bx1 = 954;
    const by0 = 376;
    const by1 = 534;
    drawBracket(g, bx0, by0, by1, 'left', {color: P.gold, st: 3.4, a: tLogSum * 0.96, hook: 16, glow: 14});
    drawBracket(g, bx1, by0, by1, 'right', {color: P.gold, st: 3.4, a: tLogSum * 0.96, hook: 16, glow: 14});
    g.line([bx0 + 4, by0 + 10, bx0 + 4, by1 - 10], P.gold, 2.2, tLogSum * 0.45, false, false, true, 10);
  }

  // --- Lower-Left Derivative Operator Bouncing Off the Outer Logarithm Wall (strictly y <= 695!) ---
  // Leaves (960, 760..890) 100% pure black velvet for the 180f Golden Countdown Arc!
  if (tDiff > 0.01) {
    const opX = 560;
    const opY = 636;
    g.tex(`\\nabla_{\\mu_j} \\ell = 0`, opX, opY, 34, 'formula', {
      color: P.coral,
      a: tDiff * 0.96,
      glow: 10,
    });

    // Incoming derivative ray hitting the outer log barrier at (808, 504)
    const rayInT = ease(clamp((b.frame - 2510) / 56));
    g.bezier([opX + 100, opY - 12], [705, 610], [765, 562], [808, 506], P.coral, {
      st: 3.0,
      a: tDiff * 0.94,
      t: rayInT,
      arrow: true,
      glow: 10,
    });

    // Deflected bounce ray recoiling down-left (zero intrusion into x=880..1040, y>720!)
    const bounceT = ease(clamp((b.frame - 2575) / 56));
    if (bounceT > 0.01) {
      g.bezier([808, 506], [792, 570], [776, 616], [748, 662], P.coral, {
        st: 2.8,
        a: tDiff * 0.9,
        t: bounceT,
        arrow: true,
        dashed: true,
        glow: 10,
      });
      drawCross(g, 808, 506, 10, P.coral, {st: 3.0, a: bounceT * 0.95, glow: 12});
    }
  }

  // Compact right-wing balance tag when "solve in closed form?" lands (y = 636, x = 1365 -> well clear of (960, 831)!)
  if (tZero > 0.01) {
    g.tex(`\\text{Closed Form?}`, 1365, 636, 32, 'formula', {
      color: P.gold,
      a: tZero * 0.94,
      glow: 10,
    });
  }
}

// ===========================================================================
// s40 · Reveal — Closed Form vs Coupled Sum Inside Log (2847f)
// ===========================================================================
function paintS40(g: Stage, b: Clock) {
  const intro = b.intro(0.6);
  const tObs = on(b, 'observed', 54);
  const wObs = on(b, 'observed', 50);
  const tSplit = on(b, 'splitting', 56);
  const tIso = on(b, 'isolated', 56);
  const wQuad = on(b, 'isolated', 48);
  const tHid = on(b, 'hidden', 54);
  const wHid = on(b, 'hidden', 50);
  const tPrev = on(b, 'prevents', 52);
  const tDiff = on(b, 'diff', 56);
  const wDiff = on(b, 'diff', 56);
  const tTang = on(b, 'tangled', 56);
  const tNoClosed = on(b, 'noClosed', 48);
  const tIter = on(b, 'iterative', 54);

  // Subtle horizontal midline separating Top Lane (Closed Form) and Bottom Lane (Coupled Sum)
  g.line([140, 442, 1780, 442], P.axis, 1.8, intro * 0.52, false, true, true);

  // =========================================================================
  // TOP LANE (y = 110..410): z Observed -> log cancels exp -> Closed Form
  // =========================================================================
  const topA = Math.max(intro * 0.65, tObs);
  g.line([132, 118, 132, 405], P.green, 3.2, topA * 0.82, false, true, false, 8);
  safeText(g, 'Closed Form', 155, 132, 30, 'anchor', {
    color: P.green,
    a: topA * 0.96,
    align: 'left',
    weight: 700,
  });
  g.tex(`z^{(i)}\\text{ observed}`, 155, 176, 24, 'formula', {
    color: P.gloss,
    a: topA * 0.85,
    align: 'left',
  });

  // Left-top: log(exp(...))
  if (wObs > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\log}\\!\\Big(\\textcolor{${P.green}}{\\exp}\\!\\big(-\\tfrac{1}{2}(x^{(i)}{-}\\mu_j)^\\top \\Sigma_j^{-1}(x^{(i)}{-}\\mu_j)\\big)\\Big)`, 725, 210, 30, 'formula', {
      a: clamp(wObs * 1.8),
      write: wObs,
      glow: 8,
    });
  }

  // Green cancellation diagonal strikes precisely over \log and \exp at "splitting cleanly"
  if (tSplit > 0.01) {
    g.line([456, 224, 504, 192], P.green, 3.2, tSplit * 0.94, false, false, false, 10);
    g.line([526, 224, 576, 192], P.green, 3.2, tSplit * 0.94, false, false, false, 10);
  }

  // Smooth downward arrow to decoupled quadratic
  if (tIso > 0.01) {
    g.bezier([725, 250], [725, 282], [725, 294], [725, 326], P.green, {
      st: 2.8,
      a: tIso * 0.92,
      t: tIso,
      arrow: true,
      glow: 8,
    });
  }
  if (wQuad > 0.005) {
    g.tex(`-\\tfrac{1}{2}(x^{(i)} - \\textcolor{${P.cyan}}{\\mu_j})^\\top \\textcolor{${P.lightCyan}}{\\Sigma_j}^{-1}(x^{(i)} - \\textcolor{${P.cyan}}{\\mu_j})`, 725, 374, 32, 'formula', {
      a: clamp(wQuad * 1.8),
      write: wQuad,
      glow: 10,
    });
  }

  // Right-top: Cleanly decoupled independent component nodes (zero cross-edges!)
  const decX = 1480;
  const decNodes: readonly [number, number, string, string][] = [
    [decX - 115, 272, P.cyan, `\\mu_1, \\Sigma_1`],
    [decX + 25, 272, P.gold, `\\mu_2, \\Sigma_2`],
    [decX + 165, 272, P.green, `\\mu_k, \\Sigma_k`],
  ];
  const decA = Math.max(topA * 0.4, tIso);
  for (const [nx, ny, col, lbl] of decNodes) {
    drawRing(g, nx, ny, 38, col, {st: 2.4, a: decA * 0.9, glow: 8, main: true});
    g.tex(lbl, nx, ny, 22, 'formula', {color: col, a: decA * 0.96});
  }
  if (tIso > 0.05) {
    safeText(g, 'Decoupled', decX + 25, 178, 24, 'anchor', {color: P.green, a: tIso * 0.92, weight: 700});
  }

  // =========================================================================
  // BOTTOM LANE (y = 480..835): z Hidden -> Sum Trapped Inside Log -> Coupled
  // =========================================================================
  const botA = Math.max(intro * 0.45, tHid);
  g.line([132, 488, 132, 808], P.coral, 3.2, botA * 0.82, false, true, false, 8);
  safeText(g, 'Coupled Sum', 155, 508, 30, 'anchor', {
    color: P.coral,
    a: botA * 0.96,
    align: 'left',
    weight: 700,
  });
  g.tex(`z^{(i)}\\text{ hidden}`, 155, 552, 24, 'formula', {
    color: P.gloss,
    a: botA * 0.85,
    align: 'left',
  });

  // Trapped log-sum expression
  if (wHid > 0.005) {
    g.tex(`\\log\\!\\left(\\textcolor{${P.gold}}{\\sum_{j=1}^k} \\phi_j\\,\\mathcal{N}(x^{(i)}; \\mu_j, \\Sigma_j)\\right)`, 725, 560, 34, 'formula', {
      a: clamp(wHid * 1.8),
      write: wHid,
      glow: 10,
    });
  }

  // Glowing golden spotlight brackets isolating \sum_{j=1}^k inside \log(...) without touching "("
  if (tPrev > 0.01) {
    drawBracket(g, 591, 502, 622, 'left', {color: P.gold, st: 2.8, a: tPrev * 0.94, hook: 12, glow: 12});
    drawBracket(g, 654, 502, 622, 'right', {color: P.gold, st: 2.8, a: tPrev * 0.94, hook: 12, glow: 12});
  }

  // Coupled nonlinear derivative equation (y = 735)
  if (wDiff > 0.005) {
    g.tex(`\\frac{\\partial \\ell}{\\partial \\mu_j} = \\sum_{i=1}^n \\frac{\\phi_j\\,\\mathcal{N}_j(x^{(i)})}{\\textcolor{${P.coral}}{\\sum_{m=1}^k \\phi_m\\,\\mathcal{N}_m(x^{(i)})}}\\,\\Sigma_j^{-1}(x^{(i)} - \\mu_j) = 0`, 740, 740, 28, 'formula', {
      a: clamp(wDiff * 1.8),
      write: wDiff,
      glow: 8,
    });
  }

  // Right-bottom: Tangled coupled parameter web (all phi_j, mu_j, Sigma_j interconnected!)
  const webCx = 1505;
  const webCy = 640;
  const webNodes: readonly [number, number, string, string][] = [
    [webCx - 115, webCy - 68, P.cyan, `\\mu_1, \\Sigma_1`],
    [webCx + 115, webCy - 68, P.gold, `\\mu_2, \\Sigma_2`],
    [webCx, webCy + 96, P.coral, `\\phi_j, \\mu_k`],
  ];
  const webA = Math.max(botA * 0.45, tTang);
  if (webA > 0.01) {
    // Tangled bidirectional coupling edges
    const pairs: readonly [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 0],
    ];
    for (const [u, v] of pairs) {
      const p0: Point = [webNodes[u][0], webNodes[u][1]];
      const p1: Point = [webNodes[v][0], webNodes[v][1]];
      const midX = 0.5 * (p0[0] + p1[0]);
      const midY = 0.5 * (p0[1] + p1[1]);
      g.bezier(p0, [midX + 18, midY - 18], [midX - 18, midY + 18], p1, P.coral, {
        st: 2.6,
        a: webA * 0.88,
        t: Math.max(0.3, tTang),
        glow: 10,
        main: true,
      });
    }
    for (const [nx, ny, col, lbl] of webNodes) {
      drawEllipse(g, nx, ny, 48, 48, {
        fill: P.bg,
        line: col,
        st: 2.6,
        a: webA * 0.96,
        fillAlpha: 0.92,
        glow: 10,
        main: true,
      });
      g.tex(lbl, nx, ny, 21, 'formula', {color: col, a: webA * 0.98});
    }
  }

  // Foreshadowing iterative EM cycle badge on right when "iterative strategy" lands
  if (tIter > 0.01) {
    safeText(g, 'Iterative EM', webCx, 804, 26, 'anchor', {
      color: P.gold,
      a: tIter * 0.96,
      weight: 700,
    });
  }

  // Subtle page 151 source attribution cleanly above y = 890
  if (tNoClosed > 0.05) {
    safeText(g, 'CS229 Notes · p. 151', 155, 862, 19, 'source', {
      color: P.gloss,
      a: tNoClosed * 0.72,
      align: 'left',
    });
  }
}

// ===========================================================================
// Act 4 Scene Dispatch Table
// ===========================================================================
const scenes: Record<string, Draw> = {
  s31: paintS31,
  s32: paintS32,
  s33: paintS33,
  s34: paintS34,
  s35: paintS35,
  s36: paintS36,
  s37: paintS37,
  s38: paintS38,
  s39: paintS39,
  s40: paintS40,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
