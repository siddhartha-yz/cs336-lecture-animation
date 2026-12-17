import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCross,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawRing,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  offAt,
  onAt,
  phaseSwap,
  safeText,
  type Axes2D,
  type Cam3D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Geometry Mathematical Helpers (Zero g.rect(), Zero Box Slop)
// ---------------------------------------------------------------------------

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

function normalPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return (INV_SQRT_2PI / sigma) * Math.exp(-0.5 * z * z);
}

/** Normalized asymmetric 1D density on [0, 6] (integral approx 1.000). */
function recapPdf1D(x: number): number {
  return 0.56 * normalPdf(x, 2.05, 0.72) + 0.44 * normalPdf(x, 4.08, 0.78);
}

/** Smooth bimodal 2D joint probability surface over [-2.4, 2.4]^2 (height scaled for 3D cinema). */
function jointSurfaceZ(x: number, y: number): number {
  const dx1 = x + 0.52;
  const dy1 = y + 0.34;
  const p1 = 1.62 * Math.exp(-0.46 * (dx1 * dx1 + dy1 * dy1 - 0.32 * dx1 * dy1));
  const dx2 = x - 0.88;
  const dy2 = y - 0.68;
  const p2 = 1.12 * Math.exp(-0.62 * (dx2 * dx2 + dy2 * dy2 + 0.28 * dx2 * dy2));
  return p1 + p2;
}

/** Smooth normalized bivariate Gaussian mixture (exact analytical marginal f_X(x) for s07!). */
function jointMix2D(x: number, y: number): number {
  const g1 =
    0.58 *
    (1 / (2 * Math.PI * 0.78 * 0.82)) *
    Math.exp(-0.5 * (((x + 0.62) / 0.78) ** 2 + ((y + 0.36) / 0.82) ** 2));
  const g2 =
    0.42 *
    (1 / (2 * Math.PI * 0.74 * 0.76)) *
    Math.exp(-0.5 * (((x - 0.86) / 0.74) ** 2 + ((y - 0.56) / 0.76) ** 2));
  return g1 + g2;
}

/** Exact analytical marginal f_X(x) = \int_{-\infty}^{\infty} jointMix2D(x, y) dy. */
function marginalMixX(x: number): number {
  return 0.58 * normalPdf(x, -0.62, 0.78) + 0.42 * normalPdf(x, 0.86, 0.74);
}

/** Smooth closed circle points for circular loupes and rings. */
function circlePts(cx: number, cy: number, r: number, segs = 64): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  return pts;
}

/** Organic Fourier-perturbed closed event contour S in (x, y) coordinates. */
function eventContour2D(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  segs = 48,
  phase = 0,
): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const mod =
      1 +
      0.11 * Math.sin(2 * th + 0.5 + phase) +
      0.07 * Math.cos(3 * th - 0.8) +
      0.04 * Math.sin(4 * th + 0.3);
    pts.push([cx + Math.cos(th) * rx * mod, cy + Math.sin(th) * ry * mod]);
  }
  return pts;
}

/** Filled polygon area beneath fn(x) over [xFrom, xTo] relative to baseline yRef. */
function drawAreaUnder(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xFrom: number,
  xTo: number,
  color: string,
  {
    yRef = ax.yRange[0],
    fillAlpha = 0.28,
    a = 1,
    steps = 72,
    lineColor,
    st = 2.4,
    glow = 8,
    fill2,
  }: {
    yRef?: number;
    fillAlpha?: number;
    a?: number;
    steps?: number;
    lineColor?: string;
    st?: number;
    glow?: number;
    fill2?: string;
  } = {},
): void {
  if (a <= 0.008 || xTo - xFrom <= 1e-4) return;
  const yBase = ax.py(yRef);
  const pts: Point[] = [[ax.px(xFrom), yBase]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xFrom, xTo, i / steps);
    const sy = Math.max(ax.y1 - 8, Math.min(ax.y0 + 6, ax.py(fn(xv))));
    pts.push([ax.px(xv), sy]);
  }
  pts.push([ax.px(xTo), yBase]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: true});
  if (lineColor) {
    const topPts = pts.slice(1, -1);
    if (topPts.length >= 2) {
      g.path(topPts, lineColor, st, a * 0.96, true, false, glow);
    }
  }
}

/** Painter-sorted translucent vertical curtain walls rising from a 2D closed contour up to z = heightFn(x,y). */
function draw3DExtrudedWalls(
  g: Stage,
  cam: Cam3D,
  contour: readonly [number, number][],
  heightFn: (x: number, y: number) => number,
  {
    fill = P.gold as string,
    fill2 = P.cyan as string,
    edgeColor = P.gold as string,
    fillAlpha = 0.26,
    a = 1,
    grow = 1,
    yMaxScreen = 855,
  }: {
    fill?: string;
    fill2?: string;
    edgeColor?: string;
    fillAlpha?: number;
    a?: number;
    grow?: number;
    yMaxScreen?: number;
  } = {},
): void {
  if (a <= 0.008 || grow <= 0.008 || contour.length < 3) return;
  const quads: {pts: Point[]; depth: number}[] = [];
  const topPts: Vec3[] = [];
  for (let i = 0; i < contour.length; i++) {
    const [x, y] = contour[i];
    topPts.push([x, y, Math.max(0.01, heightFn(x, y) * grow)]);
  }
  for (let i = 0; i < contour.length - 1; i++) {
    const [x0, y0] = contour[i];
    const [x1, y1] = contour[i + 1];
    const z0 = topPts[i][2];
    const z1 = topPts[i + 1][2];
    const b0 = cam.project([x0, y0, 0.01]);
    const b1 = cam.project([x1, y1, 0.01]);
    const t1 = cam.project([x1, y1, z1]);
    const t0 = cam.project([x0, y0, z0]);
    if (!b0.visible || !b1.visible || !t1.visible || !t0.visible) continue;
    if (b0.y > yMaxScreen || b1.y > yMaxScreen || t1.y > yMaxScreen || t0.y > yMaxScreen) continue;
    quads.push({
      pts: [
        [b0.x, b0.y],
        [b1.x, b1.y],
        [t1.x, t1.y],
        [t0.x, t0.y],
      ],
      depth: (b0.depth + b1.depth + t1.depth + t0.depth) * 0.25,
    });
  }
  quads.sort((p, q) => q.depth - p.depth);
  for (const q of quads) {
    g.poly(q.pts, {fill, fill2, fillAlpha, a, st: 0, main: true});
  }
  // Subtle vertical ribs around the curtain perimeter
  const ribStride = Math.max(4, Math.floor(contour.length / 8));
  for (let i = 0; i < contour.length - 1; i += ribStride) {
    const [x, y] = contour[i];
    drawCurve3D(
      g,
      cam,
      [
        [x, y, 0.01],
        [x, y, topPts[i][2]],
      ],
      edgeColor,
      {st: 1.5, a: a * 0.52, glow: 4},
    );
  }
  // Radiant golden top intersection contour on the 3D surface
  drawCurve3D(g, cam, topPts, edgeColor, {st: 3.2, a: a * 0.96, glow: 10, main: true});
}

/** Painter-sorted 3D rectangular prism (base [x0,x1] x [y0,y1], roof zFn(u,v) where u,v in [0,1]). */
function draw3DRectPrism(
  g: Stage,
  cam: Cam3D,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  zFn: (u: number, v: number) => number,
  {
    wallColor = P.gold as string,
    wallColor2 = P.cyan as string,
    roofColor = P.gold as string,
    edgeColor = P.gold as string,
    wallAlpha = 0.28,
    roofAlpha = 0.56,
    a = 1,
    yMaxScreen = 855,
  }: {
    wallColor?: string;
    wallColor2?: string;
    roofColor?: string;
    edgeColor?: string;
    wallAlpha?: number;
    roofAlpha?: number;
    a?: number;
    yMaxScreen?: number;
  } = {},
): void {
  if (a <= 0.008) return;
  const c00: Vec3 = [x0, y0, 0.008];
  const c10: Vec3 = [x1, y0, 0.008];
  const c11: Vec3 = [x1, y1, 0.008];
  const c01: Vec3 = [x0, y1, 0.008];
  const t00: Vec3 = [x0, y0, zFn(0, 0)];
  const t10: Vec3 = [x1, y0, zFn(1, 0)];
  const t11: Vec3 = [x1, y1, zFn(1, 1)];
  const t01: Vec3 = [x0, y1, zFn(0, 1)];

  type Face = {verts: Vec3[]; fill: string; fill2?: string; fillAlpha: number; line: string; st: number};
  const faces: Face[] = [
    {verts: [c00, c10, c11, c01], fill: wallColor, fillAlpha: wallAlpha * 0.55, line: edgeColor, st: 1.6},
    {verts: [c00, c10, t10, t00], fill: wallColor, fill2: wallColor2, fillAlpha: wallAlpha, line: edgeColor, st: 1.8},
    {verts: [c10, c11, t11, t10], fill: wallColor, fill2: wallColor2, fillAlpha: wallAlpha * 0.9, line: edgeColor, st: 1.8},
    {verts: [c11, c01, t01, t11], fill: wallColor, fill2: wallColor2, fillAlpha: wallAlpha * 0.85, line: edgeColor, st: 1.8},
    {verts: [c01, c00, t00, t01], fill: wallColor, fill2: wallColor2, fillAlpha: wallAlpha * 0.92, line: edgeColor, st: 1.8},
    {verts: [t00, t10, t11, t01], fill: roofColor, fill2: wallColor2, fillAlpha: roofAlpha, line: edgeColor, st: 2.6},
  ];

  const projected: {pts: Point[]; depth: number; face: Face}[] = [];
  for (const face of faces) {
    const ps = face.verts.map((v) => cam.project(v));
    if (ps.some((p) => !p.visible || p.y > yMaxScreen)) continue;
    const depth = ps.reduce((acc, p) => acc + p.depth, 0) / ps.length;
    projected.push({
      pts: ps.map((p) => [p.x, p.y] as Point),
      depth,
      face,
    });
  }
  projected.sort((p, q) => q.depth - p.depth);
  for (const item of projected) {
    g.poly(item.pts, {
      fill: item.face.fill,
      fill2: item.face.fill2,
      fillAlpha: item.face.fillAlpha,
      line: item.face.line,
      st: item.face.st,
      a,
      main: true,
    });
  }
}

/** Smooth 2D bimodal topographic contour map (concentric glowing ellipses around both modes). */
function drawBimodalContours2D(
  g: Stage,
  ax: Axes2D,
  a: number,
  {
    color1 = P.cyan as string,
    color2 = P.purple as string,
    center1 = [-0.62, -0.36] as readonly [number, number],
    center2 = [0.86, 0.56] as readonly [number, number],
  } = {},
): void {
  if (a <= 0.008) return;
  const rings = [0.42, 0.78, 1.15, 1.54];
  const drawMode = (cx: number, cy: number, rxBase: number, ryBase: number, tilt: number, col: string) => {
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    rings.forEach((sc, idx) => {
      const pts: Point[] = [];
      const rx = rxBase * sc;
      const ry = ryBase * sc;
      for (let i = 0; i <= 56; i++) {
        const th = (i / 56) * Math.PI * 2;
        const lx = Math.cos(th) * rx;
        const ly = Math.sin(th) * ry;
        const wx = cx + lx * ct - ly * st;
        const wy = cy + lx * st + ly * ct;
        const sx = Math.max(ax.x0 + 2, Math.min(ax.x1 - 2, ax.px(wx)));
        const sy = Math.max(ax.y1 + 2, Math.min(ax.y0 - 2, ax.py(wy)));
        pts.push([sx, sy]);
      }
      const ringA = a * (0.58 - idx * 0.11);
      g.poly(pts, {fill: col, fillAlpha: 0.075 - idx * 0.012, a: ringA, st: 0, main: false});
      g.path(pts, col, idx === 0 ? 2.2 : 1.5, ringA * 1.15, false, false, idx === 0 ? 6 : 0);
    });
  };
  drawMode(center1[0], center1[1], 0.86, 0.78, 0.25, color1);
  drawMode(center2[0], center2[1], 0.76, 0.72, -0.22, color2);
}

/** Hand-inked smooth fountain-pen contour loop on archival cotton paper (strictly PAPER_INK). */
function drawInkEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  {a = 1, st = 1.8, segs = 24, seed = 101}: {a?: number; st?: number; segs?: number; seed?: number} = {},
): void {
  if (a <= 0.008) return;
  for (let i = 0; i < segs; i++) {
    const t0 = (i / segs) * Math.PI * 2;
    const t1 = ((i + 1) / segs) * Math.PI * 2;
    g.inkLine(
      [cx + Math.cos(t0) * rx, cy + Math.sin(t0) * ry, cx + Math.cos(t1) * rx, cy + Math.sin(t1) * ry],
      color,
      {st, a, wobble: 0.22, wetTip: false, seed: seed + i * 5},
    );
  }
}

// ---------------------------------------------------------------------------
// Act 1 Scenes: s01_l09_opening_roadmap .. s08_joint_marginal_plate
// ---------------------------------------------------------------------------

const SCENES: Record<string, Draw> = {
  // -------------------------------------------------------------------------
  // s01: From One Variable to Many (4500f, maxAnimFinish <= 4446)
  // -------------------------------------------------------------------------
  s01_l09_opening_roadmap: (g, b) => {
    const intro = b.intro(0.5);
    const t3DHint = onAt(b, 415, 108); // "into multiple dimensions" (415..506)
    const tSingle1D = onAt(b, 745, 96); // "probability density function of a single continuous random variable" (745..966)
    const tDisc = onAt(b, 1146, 96); // "for discrete random variables in Chapter Two" (1146..1277)
    const tFlow1 = onAt(b, 1314, 96); // "build its continuous counterpart" (1314..1400)
    const tBridgeIds = onAt(b, 1660, 96); // "cumulative distribution function and expected value" (1660..1814)
    const tDictSwap = onAt(b, 1908, 84); // "translation dictionary" (1908..2044)
    const tSumInt = onAt(b, 2111, 84); // "discrete sums become integrals" (2111..2219)
    const tPmfPdf = onAt(b, 2238, 84); // "probability mass functions become probability density functions" (2238..2423)

    const tPillarsSwap = onAt(b, 2623, 84); // "three essential new pillars" (2623..2759)
    const tP1 = onAt(b, 2874, 84); // "joint density function" (2874..2972)
    const tP2 = onAt(b, 3263, 84); // "conditional density" (3263..3349)
    const tP3 = onAt(b, 3614, 84); // "conditional density given an event" (3614..3764)
    const tSnap = onAt(b, 4315, 96); // "all three pieces snap cleanly into place" (4315..4435, settles 4411 <= 4446)

    const [stageOut, pillarsIn] = phaseSwap(tPillarsSwap);
    const [headOut, dictIn] = phaseSwap(tDictSwap);

    // ---- PHASE A (f = 0 .. 2660): Discrete -> 1D -> Multi-D Transformation & Dictionary ----
    if (intro > 0.004 && stageOut > 0.004) {
      const aStage = intro * stageOut;

      // Top Header swapping cleanly into the Discrete -> Continuous Dictionary
      if (headOut > 0.005) {
        const aH = aStage * headOut;
        safeText(g, 'MIT 6.041  ·  Lecture 9', 960, 74, 22, 'gloss', {
          color: P.gloss,
          a: aH * 0.9,
          weight: 700,
        });
        safeText(g, 'Multiple Continuous Random Variables', 960, 124, 40, 'anchor', {
          color: P.cyan,
          a: aH,
          weight: 700,
        });
      }

      if (dictIn > 0.005) {
        const aD = aStage * dictIn;
        safeText(g, 'Translation Dictionary', 960, 72, 24, 'gloss', {
          color: P.gold,
          a: aD * 0.92,
          weight: 700,
        });
        if (tSumInt > 0.005) {
          g.tex(
            `\\textcolor{${P.lightCyan}}{\\sum} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\int}`,
            585,
            134,
            46,
            'formula',
            {a: aD * clamp(tSumInt * 1.4), write: tSumInt, glow: 10},
          );
        }
        if (tPmfPdf > 0.005) {
          g.tex(
            `\\textcolor{${P.lightCyan}}{p_X(x)} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{f_X(x)}`,
            1335,
            134,
            44,
            'formula',
            {a: aD * clamp(tPmfPdf * 1.4), write: tPmfPdf, glow: 10},
          );
        }
      }

      // LEFT STAGE: Discrete Chapter 2 PMF Lollipops
      const axL = createAxes2D({
        x0: 118,
        x1: 562,
        y0: 660,
        y1: 350,
        xRange: [-0.5, 5.5],
        yRange: [0, 0.36],
      });
      if (tDisc > 0.005) {
        const aDisc = aStage * tDisc;
        drawAxes2D(g, axL, {a: aDisc * 0.85, xTicks: [0, 1, 2, 3, 4, 5], yTicks: [], gridAlpha: 0.08});
        const pmf = [0.06, 0.16, 0.31, 0.26, 0.14, 0.07];
        pmf.forEach((p, k) => {
          const rise = ease(clamp(tDisc * 1.4 - k * 0.07));
          const sx = axL.px(k);
          const sy = axL.py(p * rise);
          const col = k === 2 ? P.gold : P.lightCyan;
          g.line([sx, axL.y0, sx, sy], col, 3.8, aDisc * rise * 0.92, false, true, false, 8);
          drawGlowDot(g, sx, sy, 7.5, col, {a: aDisc * rise, glow: 12, main: true});
        });
        g.tex(`\\textcolor{${P.lightCyan}}{p_X(x)}`, 340, 292, 30, 'formula', {a: aDisc, glow: 8});
        safeText(g, 'Discrete Ch. 2', 340, 742, 23, 'anchor', {color: P.lightCyan, a: aDisc, weight: 700});
      }

      // CENTER STAGE: Continuous 1D Density Wave f_X(x)
      const axC = createAxes2D({
        x0: 715,
        x1: 1205,
        y0: 660,
        y1: 350,
        xRange: [0, 6],
        yRange: [0, 0.44],
      });
      if (tSingle1D > 0.005) {
        const a1D = aStage * tSingle1D;
        drawAxes2D(g, axC, {a: a1D * 0.88, xTicks: [], yTicks: [], gridAlpha: 0.08});
        drawAreaUnder(g, axC, recapPdf1D, 0.25, 5.75, P.cyan, {
          fill2: P.purple,
          fillAlpha: 0.24,
          a: a1D,
          steps: 72,
        });
        drawCurve2D(g, axC, recapPdf1D, {
          color: P.cyan,
          st: 4.0,
          a: a1D,
          t: clamp(tSingle1D * 1.3),
          glow: 12,
          steps: 96,
        });
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 960, 292, 32, 'formula', {a: a1D, glow: 8});
        safeText(g, '1D Density', 960, 742, 23, 'anchor', {color: P.cyan, a: a1D, weight: 700});
      }

      // Golden Curved Streamlines bridging Discrete -> 1D -> Multi-D
      if (tFlow1 > 0.005) {
        drawCalloutArc(g, [576, 488], [704, 488], {
          bend: -0.26,
          color: P.gold,
          st: 2.8,
          a: aStage * tFlow1 * 0.9,
          t: tFlow1,
          arrow: true,
          glow: 10,
        });
        drawCalloutArc(g, [1218, 488], [1338, 488], {
          bend: -0.26,
          color: P.gold,
          st: 2.8,
          a: aStage * tFlow1 * 0.9,
          t: tFlow1,
          arrow: true,
          glow: 10,
        });
      }

      // Bridging ideas: CDF & Expected Value floating gently along bottom-center
      if (tBridgeIds > 0.005) {
        g.tex(
          `\\textcolor{${P.green}}{F_X(x)} \\quad\\cdot\\quad \\textcolor{${P.gold}}{\\mathbb{E}[X]}`,
          960,
          814,
          30,
          'formula',
          {a: aStage * clamp(tBridgeIds * 1.4), write: tBridgeIds, glow: 8},
        );
      }

      // RIGHT STAGE: Luminous 3D Multi-Dimensional Wireframe Surface Preview (cinema3d)
      if (t3DHint > 0.005) {
        const a3D = aStage * t3DHint;
        const yawPreview = mix(-0.82, -0.52, ease(tFlow1));
        const camR = makeCam3D({
          yaw: yawPreview,
          pitch: 0.46,
          dist: 8.6,
          cx: 1585,
          cy: 530,
          scale: 520,
          target: [0, 0, 0.45],
        });
        drawGrid3D(g, camR, {
          xRange: [-2.2, 2.2],
          yRange: [-2.2, 2.2],
          z: 0,
          stepX: 1.1,
          stepY: 1.1,
          color: P.blue,
          borderColor: P.cyan,
          a: a3D * 0.28,
          borderAlpha: a3D * 0.58,
          st: 1.0,
        });
        drawSurface3D(g, camR, (u, v) => jointSurfaceZ(u, v) * ease(t3DHint), [-2.1, 2.1], [-2.1, 2.1], {
          nu: 16,
          nv: 16,
          color: P.cyan,
          color2: P.purple,
          wireColor: P.lightCyan,
          wireSt: 0.65,
          a: a3D * 0.66,
          shadeStrength: 0.48,
          yMaxScreen: 760,
        });
        g.tex(`\\textcolor{${P.purple}}{f_{X,Y}(x,y)}`, 1585, 292, 32, 'formula', {a: a3D, glow: 8});
        safeText(g, 'Multiple Dimensions', 1585, 742, 23, 'anchor', {color: P.purple, a: a3D, weight: 700});
      }
    }

    // ---- PHASE B (f = 2670 .. 4500): Three Floating Pillars of Lecture 9 ----
    if (pillarsIn > 0.004) {
      safeText(g, 'Three Essential Pillars Today', 960, 88, 36, 'anchor', {
        color: P.gold,
        a: pillarsIn,
        weight: 700,
      });

      // Pillar 1 (Left, cx = 350): Joint Density f_{X,Y}(x,y) — live miniature 3D mountain
      if (tP1 > 0.005) {
        const a1 = pillarsIn * tP1;
        drawRing(g, 350, 495, 224, P.cyan, {st: 1.5, a: a1 * 0.28, glow: 6, segs: 64});
        const cam1 = makeCam3D({
          yaw: mix(-0.74, -0.58, ease(tSnap)),
          pitch: 0.48,
          dist: 8.6,
          cx: 350,
          cy: 538,
          scale: 460,
          target: [0, 0, 0.42],
        });
        drawGrid3D(g, cam1, {
          xRange: [-2.1, 2.1],
          yRange: [-2.1, 2.1],
          z: 0,
          stepX: 1.05,
          stepY: 1.05,
          color: P.blue,
          borderColor: P.cyan,
          a: a1 * 0.26,
          borderAlpha: a1 * 0.56,
          st: 0.9,
        });
        drawSurface3D(g, cam1, (u, v) => jointSurfaceZ(u, v) * ease(tP1), [-2.0, 2.0], [-2.0, 2.0], {
          nu: 14,
          nv: 14,
          color: P.cyan,
          color2: P.purple,
          wireColor: P.lightCyan,
          wireSt: 0.6,
          a: a1 * 0.68,
          yMaxScreen: 715,
        });
        g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, 350, 212, 36, 'formula', {
          a: clamp(a1 * 1.4),
          write: tP1,
          glow: 8,
        });
        safeText(g, 'Joint Density', 350, 766, 26, 'anchor', {color: P.cyan, a: a1, weight: 700});
      }

      // Pillar 2 (Center, cx = 960): Conditional Density f_{X|Y}(x|y) — 3D surface sliced at Y=y
      if (tP2 > 0.005) {
        const a2 = pillarsIn * tP2;
        drawRing(g, 960, 495, 224, P.green, {st: 1.5, a: a2 * 0.28, glow: 6, segs: 64});
        const cam2 = makeCam3D({
          yaw: mix(-0.74, -0.58, ease(tSnap)),
          pitch: 0.48,
          dist: 8.6,
          cx: 960,
          cy: 538,
          scale: 460,
          target: [0, 0, 0.42],
        });
        drawGrid3D(g, cam2, {
          xRange: [-2.1, 2.1],
          yRange: [-2.1, 2.1],
          z: 0,
          stepX: 1.05,
          stepY: 1.05,
          color: P.axis,
          borderColor: P.green,
          a: a2 * 0.22,
          borderAlpha: a2 * 0.48,
          st: 0.9,
        });
        drawSurface3D(g, cam2, (u, v) => jointSurfaceZ(u, v) * ease(tP2), [-2.0, 2.0], [-2.0, 2.0], {
          nu: 14,
          nv: 14,
          color: P.blue,
          color2: P.purple,
          wireColor: P.axis,
          wireSt: 0.45,
          a: a2 * 0.34,
          yMaxScreen: 715,
        });
        // Luminous vertical conditional slice curtain along y = -0.30
        const ySlice = -0.30;
        const slicePts: Vec3[] = [];
        const curtain2D: Point[] = [];
        const pS0 = cam2.project([-2.0, ySlice, 0]);
        if (pS0.visible) curtain2D.push([pS0.x, pS0.y]);
        for (let i = 0; i <= 32; i++) {
          const xv = mix(-2.0, 2.0, i / 32);
          const zv = jointSurfaceZ(xv, ySlice) * ease(tP2);
          slicePts.push([xv, ySlice, zv]);
          const pr = cam2.project([xv, ySlice, zv]);
          if (pr.visible) curtain2D.push([pr.x, pr.y]);
        }
        const pS1 = cam2.project([2.0, ySlice, 0]);
        if (pS1.visible) curtain2D.push([pS1.x, pS1.y]);
        if (curtain2D.length >= 3) {
          g.poly(curtain2D, {fill: P.green, fillAlpha: 0.38, a: a2, st: 0, main: true});
        }
        drawCurve3D(g, cam2, slicePts, P.green, {st: 3.8, a: a2, glow: 12, main: true});
        g.tex(`\\textcolor{${P.green}}{f_{X|Y}(x \\mid y)}`, 960, 212, 36, 'formula', {
          a: clamp(a2 * 1.4),
          write: tP2,
          glow: 8,
        });
        safeText(g, 'Conditional on Y', 960, 766, 26, 'anchor', {color: P.green, a: a2, weight: 700});
      }

      // Pillar 3 (Right, cx = 1570): Conditional Density Given Event f_{X|A}(x)
      if (tP3 > 0.005) {
        const a3 = pillarsIn * tP3;
        drawRing(g, 1570, 495, 224, P.gold, {st: 1.5, a: a3 * 0.28, glow: 6, segs: 64});
        const ax3 = createAxes2D({
          x0: 1388,
          x1: 1752,
          y0: 598,
          y1: 355,
          xRange: [0, 6],
          yRange: [0, 0.62],
        });
        drawAxes2D(g, ax3, {a: a3 * 0.84, xTicks: [], yTicks: [], gridAlpha: 0});
        // Ghosted original density curve
        drawCurve2D(g, ax3, recapPdf1D, {color: P.axis, st: 2.0, a: a3 * 0.55, dashed: true, steps: 64});
        // Renormalized trimmed density over event A = [1.8, 4.4]
        const boost = 1.45;
        drawAreaUnder(g, ax3, (x) => recapPdf1D(x) * boost, 1.8, 4.4, P.gold, {
          fillAlpha: 0.34,
          a: a3,
          steps: 44,
          lineColor: P.gold,
          st: 3.8,
          glow: 12,
        });
        drawBrace(g, ax3.px(1.8), ax3.px(4.4), ax3.y0 + 12, {dir: 'down', depth: 12, color: P.gold, st: 2.0, a: a3});
        g.tex(`\\textcolor{${P.gold}}{A}`, ax3.px(3.1), ax3.y0 + 48, 24, 'formula', {a: a3, glow: 6});
        g.tex(`\\textcolor{${P.gold}}{f_{X|A}(x)}`, 1570, 212, 36, 'formula', {
          a: clamp(a3 * 1.4),
          write: tP3,
          glow: 8,
        });
        safeText(g, 'Given an Event', 1570, 766, 26, 'anchor', {color: P.gold, a: a3, weight: 700});
      }

      // Snap-together connecting golden arcs on tSnap (settles 4411 <= 4446)
      if (tSnap > 0.005) {
        const aS = pillarsIn * tSnap;
        drawCalloutArc(g, [578, 495], [732, 495], {
          bend: -0.22,
          color: P.gold,
          st: 2.6,
          a: aS * 0.85,
          t: tSnap,
          arrow: true,
          glow: 10,
        });
        drawCalloutArc(g, [1188, 495], [1342, 495], {
          bend: -0.22,
          color: P.gold,
          st: 2.6,
          a: aS * 0.85,
          t: tSnap,
          arrow: true,
          glow: 10,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s02: Single-Variable Density Recap (4162f, maxAnimFinish <= 4108)
  // -------------------------------------------------------------------------
  s02_single_rv_recap: (g, b) => {
    const intro = b.intro(0.5);
    const tCurve = onAt(b, 631, 84); // "density function f sub X of x" (631..758)
    const tArea = onAt(b, 830, 84); // "interval probability as area under the curve" (830..982)
    const tDefEq = onAt(b, 1004, 84); // "written as the definite integral from a to b" (1004..1246)
    const tProp1 = onAt(b, 1650, 72); // "non negative f_X(x) >= 0" (1650..1873)
    const tAreaABOut = offAt(b, 1980, 60); // gently fade [a,b] curtain when full-line wash begins
    const tProp2 = onAt(b, 2004, 144); // "integrating across the entire real line ... total area equal to one" (2004..2372)
    const tProp2Eq = onAt(b, 2137, 84); // "from minus infinity to plus infinity" (2137..2372)
    const tFullOut = offAt(b, 2440, 60); // fade full-line wash before single-point pinch
    const tPinch = onAt(b, 2483, 120); // "letting a equal b collapses ... single point" (2483..2732)
    const tProp3Eq = onAt(b, 2675, 72); // "any single point carries probability zero" (2675..2782)
    const tPinchOut = offAt(b, 2875, 54); // clear pinch before delta-strip focus

    const tSwapDelta = onAt(b, 2890, 72); // "Intuitively focus on a narrow delta strip" (2875..3013)
    const tDeltaStrip = onAt(b, 2970, 96); // "narrow delta strip from x to x plus delta" (2970..3209)
    const tDeltaFlat = onAt(b, 3164, 72); // "curve is nearly flat" (3164..3230)
    const tDeltaApprox = onAt(b, 3328, 84); // "approximately f_X(x) times delta" (3328..3448)
    const tProbLen = onAt(b, 3510, 72); // "density probability per unit length" (3510..3643)

    const tSwapEV = onAt(b, 3710, 72); // "Finally the Expected Value Rule" (3698..3796)
    const tEVStalks = onAt(b, 3818, 120); // "averages g(x) weighted by f_X(x) dx" (3818..4098, settles 3938 <= 4108)

    const [eq1Out, eq2In] = phaseSwap(tSwapDelta);
    const [eq2Out, eq3In] = phaseSwap(tSwapEV);

    // ---- Top Hero Equation across 3 clean phases (y = 88) ----
    if (tDefEq > 0.005 && eq1Out > 0.005) {
      g.tex(
        `P(\\textcolor{${P.gold}}{a} \\le X \\le \\textcolor{${P.gold}}{b}) = \\int_{\\textcolor{${P.gold}}{a}}^{\\textcolor{${P.gold}}{b}} \\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        960,
        88,
        40,
        'formula',
        {a: clamp(tDefEq * 1.4) * eq1Out, write: tDefEq, glow: 10},
      );
    }
    if (eq2In > 0.005 && eq2Out > 0.005) {
      g.tex(
        `P(x \\le X \\le x + \\textcolor{${P.gold}}{\\delta}) \\;\\approx\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{\\delta}`,
        960,
        88,
        40,
        'formula',
        {a: eq2In * eq2Out, glow: 10},
      );
    }
    if (eq3In > 0.005) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{g(X)}] = \\int_{-\\infty}^{\\infty} \\textcolor{${P.gold}}{g(x)}\\,\\textcolor{${P.cyan}}{f_X(x)}\\,dx`,
        960,
        88,
        42,
        'formula',
        {a: eq3In, glow: 12},
      );
    }

    // ---- LEFT 2D COORDINATE STAGE ----
    const ax = createAxes2D({
      x0: 118,
      x1: 1068,
      y0: 660,
      y1: 235,
      xRange: [-0.3, 6.3],
      yRange: [0, 0.44],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.9,
      xTicks: [0, 1, 2, 3, 4, 5, 6],
      yTicks: [0.1, 0.2, 0.3, 0.4],
      gridAlpha: 0.10,
    });

    // Non-negativity emerald floor glow along y = 0 (on tProp1)
    if (tProp1 > 0.005 && eq1Out > 0.005) {
      const aFloor = tProp1 * eq1Out;
      g.line([ax.x0, ax.y0, ax.x1, ax.y0], P.green, 3.8, aFloor * 0.92, false, true, false, 12);
      for (const xt of [0.8, 2.0, 3.2, 4.4, 5.4]) {
        const sx = ax.px(xt);
        g.line([sx, ax.y0, sx, ax.y0 - 18], P.green, 2.2, aFloor * 0.85, true);
      }
    }

    // Beat 1: Shaded Area under [a, b] = [1.45, 4.15]
    if (tArea > 0.005 && tAreaABOut > 0.005) {
      const aAB = tArea * tAreaABOut;
      drawAreaUnder(g, ax, recapPdf1D, 1.45, 4.15, P.gold, {
        fillAlpha: 0.32,
        a: aAB,
        steps: 64,
      });
      g.line([ax.px(1.45), ax.y0, ax.px(1.45), ax.py(recapPdf1D(1.45))], P.gold, 2.2, aAB * 0.9, false, false, true);
      g.line([ax.px(4.15), ax.y0, ax.px(4.15), ax.py(recapPdf1D(4.15))], P.gold, 2.2, aAB * 0.9, false, false, true);
      drawBrace(g, ax.px(1.45), ax.px(4.15), ax.y0 + 52, {dir: 'down', depth: 14, color: P.gold, st: 2.0, a: aAB});
      g.tex(`\\textcolor{${P.gold}}{[a,\\,b]}`, ax.px(2.8), ax.y0 + 96, 26, 'formula', {a: aAB, glow: 6});
    }

    // Beat 2: Full-line normalization sweep (Area = 1)
    if (tProp2 > 0.005 && tFullOut > 0.005) {
      const aFull = tProp2 * tFullOut;
      const halfSpan = mix(0.05, 3.15, ease(tProp2));
      drawAreaUnder(g, ax, recapPdf1D, 3.0 - halfSpan, 3.0 + halfSpan, P.green, {
        fill2: P.cyan,
        fillAlpha: 0.30,
        a: aFull,
        steps: 80,
      });
    }

    // Beat 3: Pinching [a, b] -> single point x = 2.75 (P(X = a) = 0)
    if (tPinch > 0.005 && tPinchOut > 0.005) {
      const aP = tPinch * tPinchOut;
      const pU = ease(tPinch);
      const aNow = mix(1.45, 2.75, pU);
      const bNow = mix(4.15, 2.75, pU);
      if (bNow - aNow > 0.02) {
        drawAreaUnder(g, ax, recapPdf1D, aNow, bNow, P.gold, {fillAlpha: 0.32, a: aP * (1 - pU * 0.5), steps: 40});
      }
      const xPin = ax.px(2.75);
      const yPinTop = ax.py(recapPdf1D(2.75));
      g.line([ax.px(aNow), ax.y0, ax.px(aNow), ax.py(recapPdf1D(aNow))], P.coral, 2.6, aP * 0.9, false, true, false, 8);
      g.line([ax.px(bNow), ax.y0, ax.px(bNow), ax.py(recapPdf1D(bNow))], P.coral, 2.6, aP * 0.9, false, true, false, 8);
      if (pU > 0.6) {
        const beamA = aP * ease((pU - 0.6) / 0.4);
        g.line([xPin, ax.y0, xPin, yPinTop], P.coral, 4.0, beamA, false, true, false, 14);
        drawGlowDot(g, xPin, ax.y0, 6.5, P.coral, {a: beamA, glow: 12});
        g.tex(`\\textcolor{${P.coral}}{a = b}`, xPin, ax.y0 + 78, 24, 'formula', {a: beamA, glow: 6});
      }
    }

    // Beat 4: Narrow delta-strip [x, x+delta] highlighted on macro axis
    const xd0 = 2.15;
    const xd1 = 2.43;
    if (tDeltaStrip > 0.005 && eq2Out > 0.005) {
      const aD = tDeltaStrip * eq2Out;
      drawAreaUnder(g, ax, recapPdf1D, xd0, xd1, P.gold, {
        fillAlpha: 0.48,
        a: aD,
        steps: 16,
        lineColor: P.gold,
        st: 3.0,
        glow: 12,
      });
      drawBrace(g, ax.px(xd0), ax.px(xd1), ax.y0 + 52, {dir: 'down', depth: 12, color: P.gold, st: 2.0, a: aD});
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, ax.px((xd0 + xd1) * 0.5), ax.y0 + 92, 24, 'formula', {a: aD, glow: 6});
    }

    // Beat 5: Expected Value Rule weighted stalks g(x) * f_X(x)
    if (tEVStalks > 0.005) {
      const gFn = (x: number) => 0.10 + 0.042 * (x - 0.4) * (x - 0.4) * 0.25 + 0.045 * Math.sin(x * 0.9);
      const nStalks = 22;
      for (let i = 0; i <= nStalks; i++) {
        const xv = mix(0.45, 5.55, i / nStalks);
        const fVal = recapPdf1D(xv);
        const gVal = gFn(xv);
        const prog = ease(clamp(tEVStalks * 1.45 - (i / nStalks) * 0.35));
        const sx = ax.px(xv);
        const syTop = ax.py(fVal * (0.4 + 2.2 * gVal) * prog);
        g.line([sx, ax.y0, sx, syTop], P.gold, 3.0, tEVStalks * prog * 0.72, false, false, false, 6);
        drawGlowDot(g, sx, syTop, 4.2, P.gold, {a: tEVStalks * prog * 0.9, glow: 8});
      }
      drawCurve2D(g, ax, gFn, {color: P.gold, st: 2.6, a: tEVStalks * 0.85, t: tEVStalks, dashed: true, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{g(x)}`, ax.px(5.35), ax.py(gFn(5.35)) - 34, 26, 'formula', {
        a: tEVStalks,
        glow: 8,
      });
    }

    // Main 1D PDF curve f_X(x) on top of shading
    if (tCurve > 0.005) {
      drawCurve2D(g, ax, recapPdf1D, {
        color: P.cyan,
        st: 4.2,
        a: tCurve,
        t: clamp(tCurve * 1.3),
        glow: 12,
        steps: 108,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax.px(1.2), ax.py(recapPdf1D(1.85)) - 42, 30, 'formula', {
        a: tCurve,
        glow: 8,
      });
    }

    // ---- RIGHT PANEL (3 clean mutually exclusive phases via phaseSwap!) ----
    // Phase R1: Three Formal Properties
    if (eq1Out > 0.005) {
      if (tProp1 > 0.005) {
        const a1 = tProp1 * eq1Out;
        safeText(g, '1 · Non-Negative', 1170, 250, 22, 'gloss', {color: P.green, a: a1, align: 'left', weight: 700});
        g.tex(`\\textcolor{${P.cyan}}{f_X(x)} \\ge \\textcolor{${P.green}}{0}`, 1480, 314, 34, 'formula', {
          a: clamp(tProp1 * 1.4) * eq1Out,
          write: tProp1,
          glow: 8,
        });
      }
      if (tProp2Eq > 0.005) {
        const a2 = tProp2Eq * eq1Out;
        safeText(g, '2 · Unit Total Area', 1170, 424, 22, 'gloss', {color: P.gold, a: a2, align: 'left', weight: 700});
        g.tex(`\\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_X(x)}\\,dx = \\textcolor{${P.gold}}{1}`, 1480, 496, 34, 'formula', {
          a: clamp(tProp2Eq * 1.4) * eq1Out,
          write: tProp2Eq,
          glow: 8,
        });
      }
      if (tProp3Eq > 0.005) {
        const a3 = tProp3Eq * eq1Out;
        safeText(g, '3 · Zero Point Mass', 1170, 616, 22, 'gloss', {color: P.coral, a: a3, align: 'left', weight: 700});
        g.tex(`P(X = a) = \\textcolor{${P.coral}}{0}`, 1480, 680, 34, 'formula', {
          a: clamp(tProp3Eq * 1.4) * eq1Out,
          write: tProp3Eq,
          glow: 8,
        });
      }
    }

    // Phase R2: Magnified Circular Delta-Strip Loupe (zero g.rect()!)
    if (eq2In > 0.005 && eq2Out > 0.005 && tDeltaStrip > 0.005) {
      const aL = eq2In * eq2Out * tDeltaStrip;
      const lCx = 1490;
      const lCy = 468;
      const lR = 224;
      const srcX = ax.px((xd0 + xd1) * 0.5);
      const srcY = ax.py(recapPdf1D((xd0 + xd1) * 0.5) * 0.65);

      drawRing(g, srcX, srcY, 36, P.gold, {st: 2.4, a: aL * 0.9, glow: 8});
      g.line([srcX + 26, srcY - 24, lCx - lR * 0.78, lCy - lR * 0.62], P.gold, 1.5, aL * 0.45, false, false, true);
      g.line([srcX + 26, srcY + 24, lCx - lR * 0.78, lCy + lR * 0.62], P.gold, 1.5, aL * 0.45, false, false, true);

      const disc = circlePts(lCx, lCy, lR, 64);
      g.poly(disc, {fill: P.bg, fillAlpha: 0.96, a: aL, st: 0, main: false});
      g.poly(disc, {fill: P.cyan, fillAlpha: 0.05, a: aL, st: 0, main: false});
      drawRing(g, lCx, lCy, lR, P.gold, {st: 3.2, a: aL * 0.96, glow: 12, segs: 64, main: true});

      const baseY = lCy + 118;
      const sxL = lCx - 58;
      const sxR = lCx + 58;
      const topLY = lCy - 104;
      const topRY = lCy - 90;

      g.line([lCx - 178, baseY, lCx + 178, baseY], P.gloss, 2.0, aL * 0.85, true);
      g.poly(
        [
          [sxL, baseY],
          [sxL, topLY],
          [sxR, topRY],
          [sxR, baseY],
        ],
        {fill: P.gold, fill2: P.cyan, fillAlpha: 0.34, line: P.gold, st: 2.4, a: aL, glow: 8, main: true},
      );
      g.bezier([lCx - 180, topLY - 22], [sxL - 15, topLY - 5], [sxR + 15, topRY + 8], [lCx + 180, topRY + 36], P.cyan, {
        st: 4.0,
        a: aL,
        glow: 10,
      });

      if (tDeltaFlat > 0.005) {
        g.line([sxL, topLY, sxR, topLY], P.green, 2.8, aL * tDeltaFlat * 0.95, false, true, true, 8);
      }
      drawBrace(g, sxL, sxR, baseY + 12, {dir: 'down', depth: 14, color: P.gold, st: 2.2, a: aL});
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, lCx, baseY + 52, 26, 'formula', {a: aL, glow: 6});

      if (tDeltaApprox > 0.005) {
        g.tex(`f_X(x)\\,\\delta`, lCx, (baseY + topLY) * 0.5 + 10, 24, 'formula', {
          color: P.white,
          a: aL * tDeltaApprox,
          glow: 8,
        });
      }
      if (tProbLen > 0.005) {
        safeText(g, 'Probability per Unit Length', lCx, 756, 25, 'anchor', {
          color: P.green,
          a: aL * tProbLen,
          weight: 700,
        });
      }
    }

    // Phase R3: Expected Value Rule Visual Key
    if (eq3In > 0.005 && tEVStalks > 0.005) {
      const aE = eq3In * tEVStalks;
      safeText(g, 'Weighted Average', 1490, 326, 28, 'anchor', {color: P.gold, a: aE, weight: 700});
      g.tex(`\\textcolor{${P.gold}}{g(x)} \\;\\times\\; \\textcolor{${P.cyan}}{f_X(x)\\,dx}`, 1490, 428, 36, 'formula', {
        a: aE,
        glow: 10,
      });
      safeText(g, 'Value  ×  Local Mass', 1490, 520, 24, 'gloss', {color: P.gloss, a: aE * 0.9});
      drawCalloutArc(g, [1305, 428], [1085, 465], {
        bend: -0.18,
        color: P.gold,
        st: 2.2,
        a: aE * 0.85,
        t: tEVStalks,
        arrow: true,
        glow: 8,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s03: Jointly Continuous RVs & 3D Volume — HERO cinema3d STAGE #1!
  // (4346f, maxAnimFinish <= 4292)
  // -------------------------------------------------------------------------
  s03_joint_pdf_3d_surface: (g, b) => {
    const intro = b.intro(0.5);
    const tPair = onAt(b, 338, 72); // "capital X and capital Y" (338..470)
    const tJointLbl = onAt(b, 846, 72); // "jointly continuous" (846..926)
    const tFxy = onAt(b, 1255, 84); // "f sub X comma Y of x and y" (1255..1387)
    const tOpenPlane = onAt(b, 1660, 260); // "one dimensional real axis opens out into the flat two dimensional xy plane" (1660..2052)
    const t1DOut = offAt(b, 1740, 72); // dissolve initial 1D slice smoothly as 2D floor unfolds
    const tEventS = onAt(b, 2174, 96); // "event capital S ... subset carved directly onto that floor" (2174..2480)
    const tSurface = onAt(b, 2554, 160); // "Hovering above the plane sits the joint density ... smooth 3D surface" (2554..2989)
    const tOrbit = onAt(b, 2650, 1100); // silky deterministic camera orbit settling cleanly at f=3750
    const tWalls = onAt(b, 3389, 150); // "raise vertical walls straight up from the boundary of S" (3389..3668)
    const tVol = onAt(b, 3738, 96); // "trapped three dimensional volume equals our probability" (3738..3920)
    const tDoubleInt = onAt(b, 3966, 96); // "double integral over S of f_{X,Y}(x,y) dx dy" (3966..4295, settles 4062 <= 4292)

    const [hdr1Out, hdr2In] = phaseSwap(onAt(b, 3940, 66));
    const [pairOut, fxyIn] = phaseSwap(onAt(b, 1215, 72));

    // ---- Top Hero Equation / Header (y = 88) ----
    if (intro > 0.005 && hdr1Out > 0.005) {
      const aH1 = intro * hdr1Out;
      safeText(g, 'Jointly Continuous Random Variables', 960, 74, 24, 'gloss', {
        color: P.gloss,
        a: aH1 * mix(0.65, 1.0, tJointLbl),
        weight: 700,
      });
      if (tPair > 0.005 && pairOut > 0.005) {
        g.tex(`(\\textcolor{${P.cyan}}{X},\\, \\textcolor{${P.green}}{Y})`, 960, 126, 36, 'formula', {
          a: tPair * hdr1Out * pairOut,
          glow: 8,
        });
      }
      if (fxyIn > 0.005 && tFxy > 0.005) {
        g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, 960, 126, 38, 'formula', {
          a: clamp(tFxy * 1.4) * hdr1Out * fxyIn,
          write: tFxy,
          glow: 10,
        });
      }
    }
    if (hdr2In > 0.005 && tDoubleInt > 0.005) {
      g.tex(
        `P\\bigl((X,Y) \\in \\textcolor{${P.gold}}{S}\\bigr) = \\iint_{\\textcolor{${P.gold}}{S}} \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dx\\,dy`,
        960,
        92,
        42,
        'formula',
        {a: clamp(tDoubleInt * 1.4) * hdr2In, write: tDoubleInt, glow: 12},
      );
    }

    // ---- HERO 3D STAGE (cinema3d.ts) ----
    const openU = ease(tOpenPlane);
    const orbitU = ease(tOrbit);
    const yaw = mix(-0.08, -0.66, openU) + mix(0, 0.24, orbitU);
    const pitch = mix(0.18, 0.45, openU);

    const cam = makeCam3D({
      yaw,
      pitch,
      dist: 8.5,
      cx: 740,
      cy: 552,
      scale: 840,
      target: [0, 0, 0.50],
      lightDir: [0.46, -0.58, 0.68],
    });

    // 1D X-axis line always visible from intro
    drawCurve3D(
      g,
      cam,
      [
        [-2.6, 0, 0],
        [2.6, 0, 0],
      ],
      P.cyan,
      {st: 2.8, a: intro * 0.9, glow: 8, main: true},
    );

    // Initial 1D profile hovering along y=0 before unfolding into 2D xy-plane
    if (t1DOut > 0.005) {
      const a1D = intro * t1DOut;
      const line1D: Vec3[] = [];
      const poly1D: Point[] = [];
      const sA = cam.project([-2.4, 0, 0]);
      if (sA.visible) poly1D.push([sA.x, sA.y]);
      for (let i = 0; i <= 48; i++) {
        const xv = mix(-2.4, 2.4, i / 48);
        const zv = jointSurfaceZ(xv, 0) * 0.92;
        line1D.push([xv, 0, zv]);
        const pr = cam.project([xv, 0, zv]);
        if (pr.visible) poly1D.push([pr.x, pr.y]);
      }
      const sB = cam.project([2.4, 0, 0]);
      if (sB.visible) poly1D.push([sB.x, sB.y]);
      if (poly1D.length >= 3) {
        g.poly(poly1D, {fill: P.cyan, fillAlpha: 0.22, a: a1D, st: 0, main: false});
      }
      drawCurve3D(g, cam, line1D, P.cyan, {st: 3.6, a: a1D, glow: 10});
    }

    // 2D (x, y) Floor Grid & Full 3D Axes unfolding on tOpenPlane
    if (tOpenPlane > 0.005) {
      const aPlane = ease(tOpenPlane);
      drawGrid3D(g, cam, {
        xRange: [-2.4, 2.4],
        yRange: [-2.4, 2.4],
        z: 0,
        stepX: 0.8,
        stepY: 0.8,
        color: P.blue,
        borderColor: P.cyan,
        a: aPlane * 0.28,
        borderAlpha: aPlane * 0.64,
        st: 1.1,
      });
      drawAxes3D(g, cam, {
        xRange: [-2.6, 2.6],
        yRange: [-2.6, 2.6],
        zRange: [0, 2.1],
        origin: [0, 0, 0],
        ticks: 0,
        color: P.gloss,
        a: aPlane * 0.85,
        st: 2.0,
      });

      const pX = cam.project([2.85, 0, 0]);
      const pY = cam.project([0, 3.22, 0]);
      const pZ = cam.project([0, 0, 2.32]);
      if (pX.visible) g.tex(`x`, Math.max(80, Math.min(1820, pX.x)), Math.min(820, pX.y), 26, 'formula', {color: P.cyan, a: aPlane});
      if (pY.visible) g.tex(`y`, Math.max(80, Math.min(1820, pY.x)), Math.min(820, pY.y), 26, 'formula', {color: P.green, a: aPlane});
      if (pZ.visible) g.tex(`z`, pZ.x, Math.max(158, pZ.y), 26, 'formula', {color: P.gold, a: aPlane});
    }

    // Organic Event Subset S carved onto the (x, y) floor
    const contourS = eventContour2D(-0.48, -0.26, 0.92, 0.78, 44, 0.3);
    if (tEventS > 0.005) {
      const aS = ease(tEventS);
      const floorPts: Point[] = [];
      const floorVecs: Vec3[] = [];
      for (const [cx, cy] of contourS) {
        floorVecs.push([cx, cy, 0.014]);
        const pr = cam.project([cx, cy, 0.014]);
        if (pr.visible && pr.y < 850) floorPts.push([pr.x, pr.y]);
      }
      if (floorPts.length >= 3) {
        g.poly(floorPts, {fill: P.gold, fillAlpha: 0.34, a: aS, st: 0, main: true});
      }
      drawCurve3D(g, cam, floorVecs, P.gold, {st: 3.0, a: aS * 0.96, glow: 10, main: true});
      const pSC = cam.project([-0.48, -0.26, 0.02]);
      if (pSC.visible) {
        g.tex(`\\textcolor{${P.gold}}{S}`, pSC.x, Math.min(820, pSC.y), 32, 'formula', {a: aS, glow: 8});
      }
    }

    // Luminous Translucent 3D Joint Density Surface z = f_{X,Y}(x, y)
    if (tSurface > 0.005) {
      const sU = ease(tSurface);
      drawSurface3D(g, cam, (u, v) => jointSurfaceZ(u, v) * sU, [-2.35, 2.35], [-2.35, 2.35], {
        nu: 24,
        nv: 24,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: mix(0.0, 0.56, sU),
        shadeStrength: 0.50,
        yMaxScreen: 855,
      });
    }

    // Vertical Translucent Golden Curtain Walls extruding from boundary of S up to the 3D surface!
    if (tWalls > 0.005) {
      const wU = ease(tWalls);
      draw3DExtrudedWalls(g, cam, contourS, jointSurfaceZ, {
        fill: P.gold,
        fill2: P.cyan,
        edgeColor: P.gold,
        fillAlpha: mix(0.24, 0.38, ease(tVol)),
        a: wU,
        grow: wU,
        yMaxScreen: 855,
      });
      // Luminous golden roof cap patch right over S
      if (tVol > 0.005) {
        const roofPts: Point[] = [];
        for (const [cx, cy] of contourS) {
          const pr = cam.project([cx, cy, jointSurfaceZ(cx, cy) + 0.015]);
          if (pr.visible && pr.y < 850) roofPts.push([pr.x, pr.y]);
        }
        if (roofPts.length >= 3) {
          g.poly(roofPts, {fill: P.gold, fillAlpha: 0.34, a: ease(tVol), st: 0, main: true});
        }
      }
    }

    // Right-Side Callouts (generous breathing room, zero overlap)
    if (tEventS > 0.005) {
      safeText(g, 'Event Region on Floor', 1545, 290, 24, 'gloss', {
        color: P.gold,
        a: tEventS * 0.92,
        weight: 700,
      });
      g.tex(`\\textcolor{${P.gold}}{S} \\subset \\mathbb{R}^2`, 1545, 344, 30, 'formula', {
        a: tEventS,
        glow: 6,
      });
    }
    if (tSurface > 0.005) {
      safeText(g, 'Density Surface', 1545, 452, 24, 'gloss', {
        color: P.cyan,
        a: tSurface * 0.92,
        weight: 700,
      });
      g.tex(`z = \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, 1545, 506, 30, 'formula', {
        a: tSurface,
        glow: 8,
      });
    }
    if (tVol > 0.005) {
      const aV = ease(tVol);
      safeText(g, 'Trapped 3D Volume', 1545, 622, 26, 'anchor', {
        color: P.gold,
        a: aV,
        weight: 700,
      });
      safeText(g, '= Event Probability', 1545, 668, 24, 'gloss', {
        color: P.green,
        a: aV,
        weight: 700,
      });
      const volAnchor = cam.project([-0.1, -0.2, 0.95]);
      if (volAnchor.visible) {
        drawCalloutArc(g, [1375, 635], [volAnchor.x + 56, volAnchor.y], {
          bend: 0.22,
          color: P.gold,
          st: 2.4,
          a: aV * 0.88,
          t: aV,
          arrow: true,
          glow: 8,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s04: One Pound of Mass Across the Plane — HERO cinema3d STAGE #2!
  // (3790f, maxAnimFinish <= 3736)
  // -------------------------------------------------------------------------
  s04_joint_axioms_and_mass: (g, b) => {
    const intro = b.intro(0.5);
    const tDip = onAt(b, 880, 96); // "non negativity forbids the surface from ever dipping beneath the plane" (880..1054)
    const tDipHeal = onAt(b, 1082, 96); // "so f_{X,Y} is at least zero everywhere" (1082..1253)
    const tAx1 = onAt(b, 1094, 84); // Axiom 1 write-on
    const tNorm = onAt(b, 1375, 160); // "normalization demands total probability one across the entire plane" (1375..1621)
    const tAx2 = onAt(b, 1672, 96); // "double integral ... equals exact volume one" (1672..2014)
    const tPound = onAt(b, 2412, 84); // "exactly one pound of probability mass" (2412..2616)
    const tPeaks = onAt(b, 2700, 84); // "Tall mountain peaks ... highly likely" (2700..2940)
    const tValleys = onAt(b, 2986, 84); // "shallow valleys ... much less often" (2986..3125)
    const tCalloutsOut = offAt(b, 3260, 66); // dissolve mountain peak/valley pins before morphing to uniform
    const tMorphUnif = onAt(b, 3354, 180); // "uniform distribution on the unit square ... flat tabletop" (3354..3553)
    const tSwapUnif = onAt(b, 3420, 72); // swap mass label into Uniform tabletop identity
    const tTableLbl = onAt(b, 3526, 78); // "tabletop of height one" (3526..3690, settles 3604 <= 3736)

    const [massOut, unifIn] = phaseSwap(tSwapUnif);

    // Smooth deterministic camera orbit settling cleanly before 3700
    const yaw = mix(-0.74, -0.50, ease(onAt(b, 200, 3200)));
    const cam = makeCam3D({
      yaw,
      pitch: mix(0.45, 0.42, ease(tMorphUnif)),
      dist: 8.5,
      cx: 650,
      cy: 545,
      scale: 820,
      target: [0, 0, 0.46],
      lightDir: [0.46, -0.58, 0.68],
    });

    // Top Hero Header
    safeText(g, 'Joint Density Axioms  ·  One Pound of Mass', 960, 82, 32, 'anchor', {
      color: P.gold,
      a: intro,
      weight: 700,
    });

    // Base (x, y) Plane Grid & Axes
    const dipAmt = ease(tDip) * (1 - ease(tDipHeal));
    const floorGreen = ease(tDipHeal) * (1 - ease(tMorphUnif) * 0.5);
    drawGrid3D(g, cam, {
      xRange: [-2.3, 2.3],
      yRange: [-2.3, 2.3],
      z: 0,
      stepX: 0.7667,
      stepY: 0.7667,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.28,
      borderAlpha: intro * 0.60,
      st: 1.1,
    });
    if (floorGreen > 0.01) {
      drawGrid3D(g, cam, {
        xRange: [-2.3, 2.3],
        yRange: [-2.3, 2.3],
        z: 0.005,
        stepX: 1.15,
        stepY: 1.15,
        color: P.green,
        borderColor: P.green,
        a: floorGreen * 0.24,
        borderAlpha: floorGreen * 0.72,
        st: 1.4,
      });
    }
    drawAxes3D(g, cam, {
      xRange: [-2.5, 2.5],
      yRange: [-2.5, 2.5],
      zRange: [0, 2.05],
      origin: [0, 0, 0],
      ticks: 0,
      color: P.gloss,
      a: intro * 0.85,
      st: 2.0,
    });

    const pX = cam.project([2.72, 0, 0]);
    const pY = cam.project([0, 2.72, 0]);
    const pZ = cam.project([0, 0, 2.25]);
    if (pX.visible) g.tex(`x`, Math.max(70, pX.x), Math.min(820, pX.y), 24, 'formula', {color: P.cyan, a: intro});
    if (pY.visible) g.tex(`y`, Math.max(70, pY.x), Math.min(820, pY.y), 24, 'formula', {color: P.green, a: intro});
    if (pZ.visible) g.tex(`f_{X,Y}`, pZ.x, Math.max(145, pZ.y), 24, 'formula', {color: P.gold, a: intro});

    // Normalization translucent base sweep wash on tNorm
    if (tNorm > 0.005) {
      const aSweep = ease(tNorm) * (1 - ease(tMorphUnif) * 0.85);
      const rSpan = mix(0.25, 2.25, ease(tNorm));
      const corners: Vec3[] = [
        [-rSpan, -rSpan, 0.012],
        [rSpan, -rSpan, 0.012],
        [rSpan, rSpan, 0.012],
        [-rSpan, rSpan, 0.012],
      ];
      const pts2: Point[] = [];
      for (const c of corners) {
        const pr = cam.project(c);
        if (pr.visible && pr.y < 850) pts2.push([pr.x, pr.y]);
      }
      if (pts2.length === 4 && aSweep > 0.01) {
        g.poly(pts2, {fill: P.gold, fill2: P.cyan, fillAlpha: 0.14, line: P.gold, st: 1.8, a: aSweep, main: false});
      }
    }

    // Sculpted Bimodal Mountain Surface fading smoothly out as Uniform Tabletop rises
    const morphU = ease(tMorphUnif);
    const mtnAlpha = intro * (1 - morphU);
    const dipSurface = (u: number, v: number) => {
      const base = jointSurfaceZ(u, v);
      const negPit = -0.68 * Math.exp(-1.5 * ((u - 0.15) ** 2 + (v + 1.25) ** 2));
      return base + dipAmt * negPit;
    };

    if (mtnAlpha > 0.008) {
      drawSurface3D(g, cam, dipSurface, [-2.25, 2.25], [-2.25, 2.25], {
        nu: 24,
        nv: 24,
        color: P.cyan,
        color2: P.purple,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: mtnAlpha * 0.62,
        shadeStrength: 0.50,
        yMaxScreen: 855,
      });
    }

    // Brief coral warning halo where surface tries to dip below z = 0
    if (dipAmt > 0.04) {
      const pDip = cam.project([0.15, -1.25, -0.35 * dipAmt]);
      if (pDip.visible) {
        drawRing(g, pDip.x, pDip.y, 34 * dipAmt, P.coral, {st: 2.8, a: dipAmt * 0.95, glow: 12});
        safeText(g, 'Forbidden Dip', pDip.x + 115, pDip.y + 18, 22, 'anchor', {
          color: P.coral,
          a: dipAmt,
          weight: 700,
        });
      }
    }

    // Tall Peak & Shallow Valley Beacons on Mountain Range
    if (tPeaks > 0.005 && tCalloutsOut > 0.005) {
      const aPk = ease(tPeaks) * tCalloutsOut;
      const zPk = jointSurfaceZ(-0.52, -0.34);
      const pPk = cam.project([-0.52, -0.34, zPk + 0.04]);
      drawCurve3D(
        g,
        cam,
        [
          [-0.52, -0.34, 0],
          [-0.52, -0.34, zPk],
        ],
        P.gold,
        {st: 2.6, a: aPk * 0.9, dashed: true, glow: 8},
      );
      if (pPk.visible) {
        drawGlowDot(g, pPk.x, pPk.y, 7.5, P.gold, {a: aPk, glow: 14});
        safeText(g, 'Likely Peak', pPk.x - 108, pPk.y - 34, 22, 'anchor', {
          color: P.gold,
          a: aPk,
          weight: 700,
        });
      }
    }
    if (tValleys > 0.005 && tCalloutsOut > 0.005) {
      const aVl = ease(tValleys) * tCalloutsOut;
      const zVl = jointSurfaceZ(1.55, -1.35);
      const pVl = cam.project([1.55, -1.35, zVl + 0.04]);
      if (pVl.visible) {
        drawGlowDot(g, pVl.x, pVl.y, 6.5, P.lightCyan, {a: aVl, glow: 10});
        safeText(g, 'Rare Valley', pVl.x + 128, pVl.y + 44, 22, 'anchor', {
          color: P.lightCyan,
          a: aVl,
          weight: 700,
        });
      }
    }

    // Crisp Flat Uniform Unit-Square Tabletop [0, 1]^2 (scaled to [-1.1, 1.1]^2, height 1.0)
    if (morphU > 0.008) {
      const hTable = 1.05 * morphU;
      draw3DRectPrism(g, cam, -1.1, 1.1, -1.1, 1.1, () => hTable, {
        wallColor: P.cyan,
        wallColor2: P.blue,
        roofColor: P.gold,
        edgeColor: P.cyan,
        wallAlpha: 0.28,
        roofAlpha: 0.44,
        a: morphU,
        yMaxScreen: 855,
      });
      const pRoof = cam.project([0, 0, hTable + 0.08]);
      if (pRoof.visible && tTableLbl > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{h = 1}`, pRoof.x, pRoof.y - 24, 28, 'formula', {
          a: ease(tTableLbl),
          glow: 10,
        });
      }
      const pSide = cam.project([1.28, -1.1, 0]);
      if (pSide.visible) {
        g.tex(`[0,1]^2`, Math.min(1100, pSide.x + 42), Math.min(820, pSide.y + 12), 24, 'formula', {
          color: P.lightCyan,
          a: morphU,
        });
      }
    }

    // ---- RIGHT COLUMN: Two Axioms + Physical Metaphor / Uniform Tabletop ----
    if (tAx1 > 0.005) {
      safeText(g, 'Axiom 1  ·  Non-Negativity', 1175, 222, 23, 'gloss', {
        color: P.green,
        a: tAx1,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} \\ge \\textcolor{${P.green}}{0}`, 1495, 286, 36, 'formula', {
        a: clamp(tAx1 * 1.4),
        write: tAx1,
        glow: 8,
      });
    }

    if (tAx2 > 0.005) {
      safeText(g, 'Axiom 2  ·  Unit Total Volume', 1175, 396, 23, 'gloss', {
        color: P.gold,
        a: tAx2,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\int_{-\\infty}^{\\infty}\\!\\!\\int_{-\\infty}^{\\infty} \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dx\\,dy = \\textcolor{${P.gold}}{1}`,
        1495,
        476,
        31,
        'formula',
        {a: clamp(tAx2 * 1.4), write: tAx2, glow: 10},
      );
    }

    // Bottom-right dynamic block: 1 Pound of Mass -> Uniform Unit-Square Tabletop (mutually exclusive via phaseSwap)
    if (tPound > 0.005 && massOut > 0.005) {
      const aM = tPound * massOut;
      safeText(g, 'Physical Picture', 1175, 608, 22, 'gloss', {color: P.gloss, a: aM, align: 'left', weight: 700});
      safeText(g, '1 lb of Mass Across Plane', 1495, 668, 28, 'anchor', {color: P.gold, a: aM, weight: 700});
      safeText(g, 'Peaks = Likely  ·  Valleys = Rare', 1495, 720, 22, 'gloss', {color: P.lightCyan, a: aM * 0.9});
    }
    if (unifIn > 0.005) {
      safeText(g, 'Uniform Unit Square', 1175, 608, 22, 'gloss', {color: P.cyan, a: unifIn, align: 'left', weight: 700});
      g.tex(
        `\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} = \\textcolor{${P.gold}}{1} \\quad (x,y) \\in [0,1]^2`,
        1495,
        674,
        29,
        'formula',
        {a: unifIn, glow: 10},
      );
      if (tTableLbl > 0.005) {
        safeText(g, 'Flat Tabletop  ·  Volume = 1', 1495, 738, 23, 'anchor', {
          color: P.green,
          a: unifIn * tTableLbl,
          weight: 700,
        });
      }
    }
  },

  // -------------------------------------------------------------------------
  // s05: Microscopic delta x delta Prism & Probability per Unit Area
  // (3650f, maxAnimFinish <= 3596)
  // -------------------------------------------------------------------------
  s05_delta_square_area_rate: (g, b) => {
    const intro = b.intro(0.5);
    const tXInt = onAt(b, 737, 84); // "small interval from x to x plus delta along the horizontal axis" (737..938)
    const tYInt = onAt(b, 1040, 84); // "matching interval from y to y plus delta along the vertical axis" (1040..1237)
    const tPatch = onAt(b, 1541, 84); // "defines a tiny delta by delta square" (1541..1715)
    const tColumn = onAt(b, 1854, 120); // "volume standing directly above that microscopic patch" (1854..2044)
    const tZoomPrism = onAt(b, 1900, 120); // enlarged close-up prism unfolds on right
    const tRoofFlat = onAt(b, 2264, 120); // "smooth density surface barely changes across its roof" (2264..2426)
    const tConstH = onAt(b, 2500, 96); // "Treating height as constant at f_{X,Y}(x,y)" (2500..2719)
    const tBaseArea = onAt(b, 2801, 72); // "height times base area" (2801..2892)
    const tEq1 = onAt(b, 2929, 84); // "probability approximately f_{X,Y}(x,y) times delta squared" (2929..3215)
    const tUnitsSwap = onAt(b, 3311, 78); // "units of a joint density" (3311..3386)
    const tRateLbl = onAt(b, 3410, 72); // "probability per unit area" (3410..3524, settles 3482 <= 3596)

    const [hdr0Out, eq1Ready] = phaseSwap(onAt(b, 2870, 72));
    const [eq1Out, eq2In] = phaseSwap(tUnitsSwap);

    // ---- Top Hero Equation across 3 clean mutually exclusive phases (y = 88) ----
    if (intro > 0.005 && hdr0Out > 0.005) {
      safeText(g, 'Microscopic Event  ·  Local Density Meaning', 960, 84, 30, 'anchor', {
        color: P.cyan,
        a: intro * hdr0Out,
        weight: 700,
      });
    }
    if (eq1Ready > 0.005 && tEq1 > 0.005 && eq1Out > 0.005) {
      g.tex(
        `P\\bigl(x \\le X \\le x+\\delta,\\; y \\le Y \\le y+\\delta\\bigr) \\;\\approx\\; \\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,\\textcolor{${P.gold}}{\\delta^2}`,
        960,
        88,
        36,
        'formula',
        {a: clamp(tEq1 * 1.4) * eq1Ready * eq1Out, write: tEq1, glow: 10},
      );
    }
    if (eq2In > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_{X,Y}(x,y)} \\;\\approx\\; \\frac{P\\bigl((X,Y) \\in \\delta \\times \\delta\\text{ square}\\bigr)}{\\textcolor{${P.gold}}{\\delta^2}}`,
        960,
        90,
        38,
        'formula',
        {a: eq2In, glow: 12},
      );
    }

    // ---- LEFT STAGE: Macro 3D Joint Surface with tiny [x, x+delta] x [y, y+delta] column ----
    const camL = makeCam3D({
      yaw: mix(-0.68, -0.56, ease(onAt(b, 589, 1400))),
      pitch: 0.47,
      dist: 8.6,
      cx: 520,
      cy: 552,
      scale: 740,
      target: [0, 0, 0.48],
      lightDir: [0.46, -0.58, 0.68],
    });

    drawGrid3D(g, camL, {
      xRange: [-2.2, 2.2],
      yRange: [-2.2, 2.2],
      z: 0,
      stepX: 0.7333,
      stepY: 0.7333,
      color: P.blue,
      borderColor: P.cyan,
      a: intro * 0.28,
      borderAlpha: intro * 0.60,
      st: 1.0,
    });
    drawAxes3D(g, camL, {
      xRange: [-2.4, 2.4],
      yRange: [-2.4, 2.4],
      zRange: [0, 2.0],
      origin: [-2.2, -2.2, 0],
      ticks: 0,
      color: P.gloss,
      a: intro * 0.85,
      st: 1.9,
    });

    const pxT = camL.project([2.6, -2.2, 0]);
    const pyT = camL.project([-2.2, 2.6, 0]);
    const pzT = camL.project([-2.2, -2.2, 2.18]);
    if (pxT.visible) g.tex(`x`, Math.max(65, pxT.x), Math.min(820, pxT.y), 24, 'formula', {color: P.cyan, a: intro});
    if (pyT.visible) g.tex(`y`, Math.max(65, pyT.x), Math.min(820, pyT.y), 24, 'formula', {color: P.green, a: intro});
    if (pzT.visible) g.tex(`f_{X,Y}`, pzT.x, Math.max(152, pzT.y), 24, 'formula', {color: P.gold, a: intro});

    const x0 = -0.58;
    const x1 = -0.24;
    const y0 = -0.44;
    const y1 = -0.10;

    // Interval [x, x+delta] along front x-axis + floor track
    if (tXInt > 0.005) {
      const aX = ease(tXInt);
      drawCurve3D(
        g,
        camL,
        [
          [x0, -2.2, 0.015],
          [x1, -2.2, 0.015],
        ],
        P.cyan,
        {st: 5.5, a: aX, glow: 12},
      );
      const trackX: Vec3[] = [
        [x0, -2.2, 0.012],
        [x1, -2.2, 0.012],
        [x1, 2.2, 0.012],
        [x0, 2.2, 0.012],
      ];
      const ptsX = trackX.map((v) => camL.project(v)).filter((p) => p.visible);
      if (ptsX.length === 4) {
        g.poly(
          ptsX.map((p) => [p.x, p.y] as Point),
          {fill: P.cyan, fillAlpha: 0.16, a: aX, st: 0, main: false},
        );
      }
    }

    // Interval [y, y+delta] along left y-axis + floor track
    if (tYInt > 0.005) {
      const aY = ease(tYInt);
      drawCurve3D(
        g,
        camL,
        [
          [-2.2, y0, 0.015],
          [-2.2, y1, 0.015],
        ],
        P.green,
        {st: 5.5, a: aY, glow: 12},
      );
      const trackY: Vec3[] = [
        [-2.2, y0, 0.012],
        [2.2, y0, 0.012],
        [2.2, y1, 0.012],
        [-2.2, y1, 0.012],
      ];
      const ptsY = trackY.map((v) => camL.project(v)).filter((p) => p.visible);
      if (ptsY.length === 4) {
        g.poly(
          ptsY.map((p) => [p.x, p.y] as Point),
          {fill: P.green, fillAlpha: 0.16, a: aY, st: 0, main: false},
        );
      }
    }

    // Translucent 3D joint surface hovering above
    drawSurface3D(g, camL, jointSurfaceZ, [-2.15, 2.15], [-2.15, 2.15], {
      nu: 22,
      nv: 22,
      color: P.cyan,
      color2: P.purple,
      wireColor: P.lightCyan,
      wireSt: 0.6,
      a: intro * mix(0.56, 0.34, ease(tColumn)),
      shadeStrength: 0.48,
      yMaxScreen: 855,
    });

    // Tiny golden delta x delta patch & rising microscopic prism column
    if (tPatch > 0.005) {
      const aP = ease(tPatch);
      const sqPts = [
        camL.project([x0, y0, 0.02]),
        camL.project([x1, y0, 0.02]),
        camL.project([x1, y1, 0.02]),
        camL.project([x0, y1, 0.02]),
      ].filter((p) => p.visible);
      if (sqPts.length === 4) {
        g.poly(
          sqPts.map((p) => [p.x, p.y] as Point),
          {fill: P.gold, fillAlpha: 0.72, line: P.gold, st: 2.4, a: aP, glow: 10, main: true},
        );
      }
    }
    if (tColumn > 0.005) {
      const cU = ease(tColumn);
      draw3DRectPrism(
        g,
        camL,
        x0,
        x1,
        y0,
        y1,
        (u, v) => jointSurfaceZ(mix(x0, x1, u), mix(y0, y1, v)) * cU,
        {
          wallColor: P.gold,
          wallColor2: P.cyan,
          roofColor: P.gold,
          edgeColor: P.gold,
          wallAlpha: 0.44,
          roofAlpha: 0.78,
          a: cU,
          yMaxScreen: 855,
        },
      );
    }

    // ---- RIGHT STAGE: Magnified 3D Slender Prism Showcase (zero g.rect()!) ----
    if (tZoomPrism > 0.005) {
      const zU = ease(tZoomPrism);
      const camR = makeCam3D({
        yaw: -0.62,
        pitch: 0.36,
        dist: 6.2,
        cx: 1445,
        cy: 500,
        scale: 610,
        target: [0, 0, 1.05],
        lightDir: [0.42, -0.58, 0.70],
      });

      const srcTop = camL.project([(x0 + x1) * 0.5, (y0 + y1) * 0.5, jointSurfaceZ((x0 + x1) * 0.5, (y0 + y1) * 0.5)]);
      const srcBot = camL.project([(x0 + x1) * 0.5, (y0 + y1) * 0.5, 0]);
      const dstTop = camR.project([-0.55, 0.55, 2.02]);
      const dstBot = camR.project([-0.55, -0.55, 0.0]);
      if (srcTop.visible && srcBot.visible && dstTop.visible && dstBot.visible) {
        g.line([srcTop.x + 18, srcTop.y, dstTop.x - 12, dstTop.y], P.gold, 1.5, zU * 0.45, false, false, true);
        g.line([srcBot.x + 18, srcBot.y, dstBot.x - 12, dstBot.y], P.gold, 1.5, zU * 0.45, false, false, true);
      }

      // Local subtle reference floor tile around zoomed prism
      drawGrid3D(g, camR, {
        xRange: [-1.15, 1.15],
        yRange: [-1.15, 1.15],
        z: 0,
        stepX: 0.575,
        stepY: 0.575,
        color: P.axis,
        borderColor: P.axis,
        a: zU * 0.22,
        borderAlpha: zU * 0.35,
        st: 1.0,
      });

      // Slightly tilted organic roof smoothly flattening into constant height f_{X,Y}(x,y)!
      const flatU = ease(tRoofFlat);
      const tiltAmp = mix(0.24, 0.0, flatU);
      const prismH = 2.02;
      draw3DRectPrism(
        g,
        camR,
        -0.55,
        0.55,
        -0.55,
        0.55,
        (u, v) => prismH + tiltAmp * (0.55 * (u - 0.5) - 0.42 * (v - 0.5)),
        {
          wallColor: P.gold,
          wallColor2: P.cyan,
          roofColor: P.gold,
          edgeColor: P.gold,
          wallAlpha: 0.30,
          roofAlpha: 0.56,
          a: zU,
          yMaxScreen: 830,
        },
      );

      // Base edge annotations cleanly outside prism silhouette: delta (cyan) & delta (green)
      const pEdgeX = camR.project([0.05, -0.88, 0]);
      const pEdgeY = camR.project([0.92, -0.05, 0]);
      if (pEdgeX.visible) {
        g.tex(`\\textcolor{${P.cyan}}{\\delta}`, pEdgeX.x - 22, pEdgeX.y + 20, 28, 'formula', {a: zU, glow: 6});
      }
      if (pEdgeY.visible) {
        g.tex(`\\textcolor{${P.green}}{\\delta}`, pEdgeY.x + 24, pEdgeY.y + 18, 28, 'formula', {a: zU, glow: 6});
      }

      // Base area callout: delta^2
      if (tBaseArea > 0.005) {
        const pBaseMid = camR.project([0, 0, 0.02]);
        if (pBaseMid.visible) {
          g.tex(`\\text{Area} = \\textcolor{${P.gold}}{\\delta^2}`, pBaseMid.x, Math.min(765, pBaseMid.y + 92), 26, 'formula', {
            a: ease(tBaseArea),
            glow: 8,
          });
        }
      }

      // Vertical Height Caliper cleanly to the right of the zoomed prism: f_{X,Y}(x,y)
      if (tConstH > 0.005) {
        const aH = ease(tConstH);
        const hBot = camR.project([0.55, 0.55, 0]);
        const hTop = camR.project([0.55, 0.55, prismH]);
        if (hBot.visible && hTop.visible) {
          const calX = Math.min(1630, Math.max(hBot.x, hTop.x) + 46);
          g.line([calX, hBot.y, calX, hTop.y], P.cyan, 2.6, aH * 0.92, true, true, false, 8);
          g.line([calX - 8, hBot.y, calX + 8, hBot.y], P.cyan, 2.0, aH * 0.85);
          g.line([calX - 8, hTop.y, calX + 8, hTop.y], P.cyan, 2.0, aH * 0.85);
          g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, calX + 94, (hBot.y + hTop.y) * 0.5, 28, 'formula', {
            a: aH,
            glow: 8,
          });
        }
      }
    }

    // Bottom semantic takeaway: Probability per Unit Area
    if (tRateLbl > 0.005) {
      safeText(g, 'Probability per Unit Area', 1445, 818, 28, 'anchor', {
        color: P.green,
        a: ease(tRateLbl),
        weight: 700,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s06: Two-Dimensional Expected Value Rule (3644f, maxAnimFinish <= 3590)
  // -------------------------------------------------------------------------
  s06_2d_expected_value_rule: (g, b) => {
    const intro = b.intro(0.5);
    const tFnG = onAt(b, 518, 84); // "function g of X and Y" (518..688)
    const tDetour = onAt(b, 833, 96); // "One clumsy route would first derive the entire distribution" (833..1108)
    const tDetour2 = onAt(b, 1211, 84); // "apply the ordinary single variable definition of expectation" (1211..1386)
    const tSwapHdr = onAt(b, 1494, 72); // "Far cleaner is the two dimensional Expected Value Rule" (1494..1638)
    const tDetourFade = offAt(b, 1660, 72); // "skips that detour completely" (1679..1740)
    const tDirectArc = onAt(b, 1900, 96); // "expected value of g(X,Y) straight from the joint density" (1900..2077)
    const tHeroEq = onAt(b, 2150, 96); // "Integrate g(x,y) times f_{X,Y} dx dy over the entire xy plane" (2150..2546)
    const tPatchGrid = onAt(b, 2177, 140); // dx dy patch weighting sweeps across plane
    const tLim = onAt(b, 2669, 72); // "from minus infinity to plus infinity" (2669..2767)
    const tDiscEq = onAt(b, 2903, 96); // "exact parallel with our discrete formula ... double sum and a joint PMF" (2903..3115)
    const tIntuition = onAt(b, 3292, 96); // "averaging each value by its local patch probability" (3292..3421, settles 3388 <= 3590)

    const [hdr1Out, hdr2In] = phaseSwap(tSwapHdr);

    // ---- Top Hero Header (y = 84) ----
    if (intro > 0.005 && hdr1Out > 0.005) {
      safeText(g, 'Computing Expectations from Joint Density', 960, 84, 32, 'anchor', {
        color: P.cyan,
        a: intro * hdr1Out,
        weight: 700,
      });
    }
    if (hdr2In > 0.005) {
      safeText(g, 'Two-Dimensional Expected Value Rule', 960, 84, 34, 'anchor', {
        color: P.gold,
        a: hdr2In,
        weight: 700,
      });
    }

    // ---- LEFT STAGE: 2D (x, y) Contour Plane + Infinitesimal dx dy Patch Needles ----
    const ax = createAxes2D({
      x0: 118,
      x1: 888,
      y0: 718,
      y1: 205,
      xRange: [-2.5, 2.5],
      yRange: [-2.2, 2.2],
    });
    drawAxes2D(g, ax, {
      a: intro * 0.88,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [-2, -1, 0, 1, 2],
      gridAlpha: 0.09,
    });
    g.tex(`x`, ax.x1 + 28, ax.y0, 24, 'formula', {color: P.cyan, a: intro * 0.9});
    g.tex(`y`, ax.x0, ax.y1 - 30, 24, 'formula', {color: P.green, a: intro * 0.9});

    drawBimodalContours2D(g, ax, intro * 0.95);
    g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, ax.px(-1.42), ax.py(1.75), 26, 'formula', {
      a: intro,
      glow: 6,
    });

    // Translucent dx dy micro-patch mosaic sweeping over contour plane on tPatchGrid
    if (tPatchGrid > 0.005) {
      const pU = ease(tPatchGrid);
      const nx = 9;
      const ny = 8;
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < ny; j++) {
          const xc = mix(-2.0, 2.0, (i + 0.5) / nx);
          const yc = mix(-1.75, 1.75, (j + 0.5) / ny);
          const dens = jointMix2D(xc, yc);
          if (dens < 0.015) continue;
          const localU = ease(clamp(pU * 1.5 - (i / nx) * 0.35));
          const sx0 = ax.px(xc - 0.19);
          const sx1 = ax.px(xc + 0.19);
          const sy0 = ax.py(yc - 0.18);
          const sy1 = ax.py(yc + 0.18);
          const alphaCell = clamp(dens * 3.8) * 0.42 * localU;
          g.poly(
            [
              [sx0, sy0],
              [sx1, sy0],
              [sx1, sy1],
              [sx0, sy1],
            ],
            {fill: P.gold, fill2: P.cyan, fillAlpha: alphaCell, line: P.gold, st: 0.9, a: localU * 0.72, main: false},
          );
        }
      }
    }

    // Sample value needles g(x, y) rising from representative patches on tFnG
    if (tFnG > 0.005) {
      const samplePts: readonly [number, number, number][] = [
        [-1.15, -0.75, 42],
        [-0.55, -0.35, 64],
        [-0.15, 0.25, 36],
        [0.45, -0.55, 28],
        [0.85, 0.55, 58],
        [1.35, 0.95, 38],
        [0.25, 1.15, 32],
      ];
      samplePts.forEach(([wx, wy, hPx], idx) => {
        const u = ease(clamp(tFnG * 1.45 - idx * 0.08));
        const sx = ax.px(wx);
        const sy = ax.py(wy);
        g.line([sx, sy, sx, sy - hPx * u], P.gold, 2.6, u * 0.9, false, true, false, 8);
        drawGlowDot(g, sx, sy - hPx * u, 5.2, P.gold, {a: u, glow: 10});
        // Discrete PMF lattice echo dots on tDiscEq
        if (tDiscEq > 0.005) {
          drawRing(g, sx, sy, 9.5, P.lightCyan, {st: 2.0, a: tDiscEq * 0.85, glow: 6});
        }
      });
      g.tex(`\\textcolor{${P.gold}}{g(x,y)}`, ax.px(1.52), ax.py(1.98), 26, 'formula', {
        a: tFnG,
        glow: 8,
      });
    }

    // ---- RIGHT STAGE: Detour Dissolution + Direct Route + Continuous vs. Discrete Parallel ----
    // Upper-Right Detour vs. Direct Path Diagram (y in [165..315], zero boxes!)
    if (tDetour > 0.005 && tDetourFade > 0.005) {
      const aDet = tDetour * tDetourFade;
      g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}}`, 1075, 252, 28, 'formula', {a: aDet});
      g.tex(`\\textcolor{${P.coral}}{f_{g(X,Y)}}`, 1410, 192, 28, 'formula', {a: aDet});
      drawCalloutArc(g, [1128, 238], [1345, 198], {
        bend: -0.22,
        color: P.coral,
        st: 2.2,
        a: aDet * 0.85,
        t: tDetour,
        dashed: true,
        arrow: true,
      });
      if (tDetour2 > 0.005) {
        g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[g(X,Y)]}`, 1720, 252, 28, 'formula', {a: aDet * tDetour2});
        drawCalloutArc(g, [1478, 198], [1625, 238], {
          bend: -0.22,
          color: P.coral,
          st: 2.2,
          a: aDet * tDetour2 * 0.85,
          t: tDetour2,
          dashed: true,
          arrow: true,
        });
      }
      // Subtle coral X strike as detour fades out on "skips that detour completely"
      if (tDetourFade < 0.92) {
        drawCross(g, 1410, 192, 24, P.coral, {st: 3.0, a: aDet * 1.1, glow: 10});
      }
    }

    // Radiant Direct Route Arc (replaces detour cleanly!)
    if (tDirectArc > 0.005) {
      const aDir = ease(tDirectArc);
      g.tex(`\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}`, 1110, 238, 30, 'formula', {a: aDir, glow: 8});
      g.tex(`\\textcolor{${P.gold}}{\\mathbb{E}[g(X,Y)]}`, 1715, 238, 30, 'formula', {a: aDir, glow: 10});
      drawCalloutArc(g, [1222, 238], [1595, 238], {
        bend: 0.0,
        color: P.gold,
        st: 3.2,
        a: aDir * 0.96,
        t: aDir,
        arrow: true,
        glow: 10,
      });
      safeText(g, 'Direct Route', 1408, 200, 22, 'anchor', {color: P.green, a: aDir, weight: 700});
    }

    // Center-Right Hero Continuous 2D Expected Value Equation (y = 415)
    if (tHeroEq > 0.005) {
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{g(X,Y)}] = \\int_{-\\infty}^{\\infty}\\!\\!\\int_{-\\infty}^{\\infty} \\textcolor{${P.gold}}{g(x,y)}\\,\\textcolor{${P.cyan}}{f_{X,Y}(x,y)}\\,dx\\,dy`,
        1420,
        412,
        30,
        'formula',
        {a: clamp(tHeroEq * 1.4), write: tHeroEq, glow: 10},
      );
    }

    if (tLim > 0.005) {
      const aLim = ease(tLim);
      drawBrace(g, 1314, 1414, 472, {dir: 'down', depth: 12, color: P.green, st: 2.0, a: aLim});
      safeText(g, 'Entire (x, y) Plane', 1364, 514, 21, 'gloss', {color: P.green, a: aLim, weight: 700});
    }

    // Lower-Right Discrete Double-Sum Twin (y = 636)
    if (tDiscEq > 0.005) {
      safeText(g, 'Discrete Chapter 2 Twin', 1420, 578, 22, 'gloss', {
        color: P.lightCyan,
        a: tDiscEq * 0.9,
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${P.gold}}{g(X,Y)}] = \\sum_{x}\\sum_{y} \\textcolor{${P.gold}}{g(x,y)}\\,\\textcolor{${P.lightCyan}}{p_{X,Y}(x,y)}`,
        1420,
        646,
        30,
        'formula',
        {a: clamp(tDiscEq * 1.4), write: tDiscEq, glow: 8},
      );
      drawCalloutArc(g, [1110, 622], [1110, 446], {
        bend: -0.26,
        color: P.gold,
        st: 2.2,
        a: tDiscEq * 0.78,
        t: tDiscEq,
        dashed: true,
        arrow: true,
        glow: 6,
      });
    }

    if (tIntuition > 0.005) {
      safeText(g, 'Value  ×  Local Patch Probability', 1420, 774, 25, 'anchor', {
        color: P.gold,
        a: ease(tIntuition),
        weight: 700,
      });
    }
  },

  // -------------------------------------------------------------------------
  // s07: Integrating Out Y via a Thin Strip (Tsitsiklis's Exact Proof!)
  // (3844f, maxAnimFinish <= 3790)
  // -------------------------------------------------------------------------
  s07_marginal_pdf_thin_strip: (g, b) => {
    const intro = b.intro(0.5);
    const tXBand = onAt(b, 776, 96); // "falling between x and x plus delta" (776..923)
    const tWay1 = onAt(b, 1195, 84); // "that probability is approximately f_X(x) times delta" (1195..1420)
    const tStripFull = onAt(b, 1625, 160); // "vertical strip of width delta ... stretching along y from -inf to +inf" (1625..1997)
    const tWay2 = onAt(b, 2057, 84); // "Integrating f_{X,Y} over this strip" (2057..2172)
    const tFixY = onAt(b, 2220, 84); // "hold y fixed and integrate across x first" (2220..2371)
    const tSwapInner = onAt(b, 2561, 78); // "that inner integral equals delta times f_{X,Y}(x,y)" (2561..2832)
    const tSweepY = onAt(b, 2892, 240); // "Integrating over all y" (2892..3132)
    const tCancel = onAt(b, 2993, 72); // "canceling delta from both sides" (2993..3094)
    const tFinalFx = onAt(b, 3235, 96); // "f_X(x) equals the integral of f_{X,Y}(x,y) dy" (3235..3530)
    const tFinalFy = onAt(b, 3593, 96); // "symmetrically integrating out x recovers f_Y(y)" (3593..3794, settles 3689 <= 3790)

    const [step2aOut, step2bIn] = phaseSwap(tSwapInner);

    // Top Hero Header
    safeText(g, 'Marginal Density  ·  Thin-Strip Derivation', 960, 78, 32, 'anchor', {
      color: P.cyan,
      a: intro,
      weight: 700,
    });

    // ---- UPPER-LEFT STAGE: 2D (x, y) Plane with Infinite Vertical Strip [x, x+delta] ----
    const ax2D = createAxes2D({
      x0: 132,
      x1: 868,
      y0: 540,
      y1: 162,
      xRange: [-2.6, 2.6],
      yRange: [-2.3, 2.3],
    });
    drawAxes2D(g, ax2D, {
      a: intro * 0.88,
      xTicks: [],
      yTicks: [-2, -1, 0, 1, 2],
      gridAlpha: 0.08,
    });
    g.tex(`y`, ax2D.x0 - 26, ax2D.y1 - 22, 24, 'formula', {color: P.green, a: intro * 0.9});
    g.tex(`\\textcolor{${P.purple}}{f_{X,Y}(x,y)}`, ax2D.px(-1.55), ax2D.py(1.88), 26, 'formula', {
      a: intro,
      glow: 6,
    });

    drawBimodalContours2D(g, ax2D, intro * 0.94, {color1: P.cyan, color2: P.purple});

    const xS0 = 0.28;
    const xS1 = 0.56;
    const sx0 = ax2D.px(xS0);
    const sx1 = ax2D.px(xS1);

    // Infinite vertical strip [x, x+delta] x (-inf, +inf)
    if (tXBand > 0.005) {
      const hFrac = mix(0.28, 1.0, ease(tStripFull));
      const yMid = (ax2D.y0 + ax2D.y1) * 0.5;
      const yTop = mix(yMid, ax2D.y1, hFrac);
      const yBot = mix(yMid, ax2D.y0, hFrac);
      const aSt = ease(tXBand);
      g.poly(
        [
          [sx0, yBot],
          [sx1, yBot],
          [sx1, yTop],
          [sx0, yTop],
        ],
        {fill: P.gold, fillAlpha: 0.28, line: P.gold, st: 2.0, a: aSt, glow: 8, main: true},
      );
      if (tStripFull > 0.25) {
        const aInf = ease((tStripFull - 0.25) / 0.5);
        g.line([(sx0 + sx1) * 0.5, ax2D.y1 + 26, (sx0 + sx1) * 0.5, ax2D.y1 - 14], P.gold, 2.2, aInf, true);
        g.line([(sx0 + sx1) * 0.5, ax2D.y0 - 26, (sx0 + sx1) * 0.5, ax2D.y0 + 14], P.gold, 2.2, aInf, true);
        g.tex(`+\\infty`, (sx0 + sx1) * 0.5 + 48, ax2D.y1 + 6, 21, 'formula', {color: P.gold, a: aInf});
        g.tex(`-\\infty`, (sx0 + sx1) * 0.5 + 48, ax2D.y0 - 12, 21, 'formula', {color: P.gold, a: aInf});
      }
      drawBrace(g, sx0, sx1, ax2D.y1 - 8, {dir: 'up', depth: 12, color: P.gold, st: 2.0, a: aSt});
      g.tex(`\\textcolor{${P.gold}}{\\delta}`, (sx0 + sx1) * 0.5, ax2D.y1 - 38, 24, 'formula', {a: aSt, glow: 6});
    }

    // Fixed-y slice cursor -> sweeping along all y from -2.2 to +2.2 summing the strip!
    if (tFixY > 0.005) {
      const yCur = mix(0.42, 2.15, ease(tSweepY)) * (tSweepY > 0.005 ? 1 : 1) +
        (tSweepY > 0.005 ? mix(-2.15 - 0.42, 0, ease(tSweepY)) * (1 - ease(tSweepY)) : 0);
      // Clean monotonic sweep: hold at y = 0.42 during tFixY, then sweep smoothly -2.15 -> +2.15 during tSweepY
      const ySweepPos = tSweepY > 0.001 ? mix(-2.15, 2.15, ease(tSweepY)) : 0.42;
      const yRender = mix(0.42, ySweepPos, ease(clamp(tSweepY * 5)));
      void yCur;
      const syC = ax2D.py(yRender);
      const aFix = ease(tFixY);
      g.line([ax2D.x0, syC, sx1 + 14, syC], P.green, 2.0, aFix * 0.72, false, false, true);
      g.line([sx0, syC, sx1, syC], P.white, 4.4, aFix, false, true, false, 12);
      drawGlowDot(g, ax2D.x0, syC, 5.2, P.green, {a: aFix, glow: 10});

      // Luminous side profile ribbon along right edge of strip showing y -> f_{X,Y}(x_0, y) accumulated as y sweeps!
      if (tSweepY > 0.01) {
        const yMaxNow = mix(-2.15, 2.15, ease(tSweepY));
        const ribPts: Point[] = [[sx1, ax2D.py(-2.15)]];
        for (let i = 0; i <= 48; i++) {
          const yv = mix(-2.15, yMaxNow, i / 48);
          const fVal = jointMix2D((xS0 + xS1) * 0.5, yv);
          ribPts.push([sx1 + fVal * 720, ax2D.py(yv)]);
        }
        ribPts.push([sx1, ax2D.py(yMaxNow)]);
        g.poly(ribPts, {fill: P.purple, fill2: P.cyan, fillAlpha: 0.42, line: P.cyan, st: 2.4, a: 0.92, glow: 8, main: true});
      }
    }

    // ---- LOWER-LEFT ALIGNED STAGE: 1D Marginal Density f_X(x) Directly Underneath ----
    const ax1D = createAxes2D({
      x0: 132,
      x1: 868,
      y0: 816,
      y1: 630,
      xRange: [-2.6, 2.6],
      yRange: [0, 0.38],
    });
    drawAxes2D(g, ax1D, {
      a: intro * 0.88,
      xTicks: [-2, -1, 0, 1, 2],
      yTicks: [],
      gridAlpha: 0.08,
    });
    g.tex(`x`, ax1D.x1 + 28, ax1D.y0, 24, 'formula', {color: P.cyan, a: intro * 0.9});

    // Vertical projection rails dropping from strip [x, x+delta] straight to 1D marginal sliver
    if (tXBand > 0.005) {
      g.line([sx0, ax2D.y0, sx0, ax1D.y0], P.gold, 1.6, tXBand * 0.55, false, false, true);
      g.line([sx1, ax2D.y0, sx1, ax1D.y0], P.gold, 1.6, tXBand * 0.55, false, false, true);
    }

    // 1D Marginal curve f_X(x) + highlighted narrow sliver f_X(x)*delta
    const aMarg = Math.max(intro * 0.32, ease(tWay1));
    drawCurve2D(g, ax1D, marginalMixX, {
      color: P.cyan,
      st: 3.8,
      a: aMarg,
      t: clamp(intro * 1.4),
      glow: 10,
      steps: 96,
    });
    if (tWay1 > 0.005) {
      drawAreaUnder(g, ax1D, marginalMixX, xS0, xS1, P.gold, {
        fillAlpha: mix(0.42, 0.72, ease(tSweepY)),
        a: ease(tWay1),
        steps: 14,
        lineColor: P.gold,
        st: 2.8,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, ax1D.px(-1.75), ax1D.py(0.28), 26, 'formula', {
        a: ease(tWay1),
        glow: 8,
      });
    }

    // ---- RIGHT STAGE: Step-by-Step Algebraic Equality & Delta Cancellation ----
    // Step 1 (Upper-Right): Way 1 via 1D marginal
    if (tWay1 > 0.005) {
      safeText(g, 'Way 1  ·  1D Marginal Density', 980, 176, 22, 'gloss', {
        color: P.cyan,
        a: tWay1,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `P(x \\le X \\le x+\\delta) \\;\\approx\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{\\delta}`,
        1420,
        236,
        34,
        'formula',
        {a: clamp(tWay1 * 1.4), write: tWay1, glow: 8},
      );
    }

    // Step 2 (Mid-Right): Way 2 via Strip Double Integral -> Inner Collapse + Animated Delta Cancellation
    if (tWay2 > 0.005) {
      safeText(g, 'Way 2  ·  Integrate Vertical Strip', 980, 326, 22, 'gloss', {
        color: P.gold,
        a: tWay2,
        align: 'left',
        weight: 700,
      });
    }
    if (tWay2 > 0.005 && step2aOut > 0.005) {
      g.tex(
        `P = \\int_{-\\infty}^{\\infty}\\!\\!\\left[\\int_{x}^{x+\\delta} \\textcolor{${P.purple}}{f_{X,Y}(t,y)}\\,dt\\right]dy`,
        1420,
        406,
        31,
        'formula',
        {a: clamp(tWay2 * 1.4) * step2aOut, write: tWay2, glow: 8},
      );
    }
    if (step2bIn > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.gold}}{\\delta} \\;\\approx\\; \\textcolor{${P.gold}}{\\delta}\\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{f_{X,Y}(x,y)}\\,dy`,
        1420,
        406,
        32,
        'formula',
        {a: step2bIn, glow: 10},
      );
      // Clean animated coral diagonal cancellation slashes centered precisely on both delta glyphs!
      if (tCancel > 0.005) {
        const cU = ease(tCancel);
        const s1x = 1304.7;
        const s2x = 1379.4;
        const sy = 401.8;
        g.line([s1x - 13, sy + 17, mix(s1x - 13, s1x + 13, cU), mix(sy + 17, sy - 17, cU)], P.coral, 3.4, cU, false, true, false, 10);
        g.line([s2x - 13, sy + 17, mix(s2x - 13, s2x + 13, cU), mix(sy + 17, sy - 17, cU)], P.coral, 3.4, cU, false, true, false, 10);
      }
    }

    // Step 3 (Lower-Right): Hero Marginal Laws f_X(x) and f_Y(y)
    if (tFinalFx > 0.005) {
      g.tex(
        `\\textcolor{${P.cyan}}{f_X(x)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{f_{X,Y}(x,y)}\\,dy`,
        1420,
        594,
        38,
        'formula',
        {a: clamp(tFinalFx * 1.4), write: tFinalFx, glow: 12},
      );
      drawCalloutArc(g, [1115, 616], [892, 704], {
        bend: 0.18,
        color: P.cyan,
        st: 2.2,
        a: ease(tFinalFx) * 0.78,
        t: tFinalFx,
        arrow: true,
        glow: 8,
      });
    }
    if (tFinalFy > 0.005) {
      g.tex(
        `\\textcolor{${P.green}}{f_Y(y)} = \\int_{-\\infty}^{\\infty} \\textcolor{${P.purple}}{f_{X,Y}(x,y)}\\,dx`,
        1420,
        742,
        38,
        'formula',
        {a: clamp(tFinalFy * 1.4), write: tFinalFy, glow: 10},
      );
    }
  },

  // -------------------------------------------------------------------------
  // s08: 300gsm Archival Cotton-Paper Plate #1 (§3.4)
  // ALL animations settle STRICTLY BEFORE f = 2819 = Math.floor(4208 * 0.67)
  // (last cue tLaw4 finishes at f = 2796 < 2819 -> exact 60f shimmer = 0!)
  // -------------------------------------------------------------------------
  s08_joint_marginal_plate: (g, b) => {
    const intro = b.intro(0.5); // settles f = 30
    if (intro <= 0.004) return;

    const tLedger = onAt(b, 457, 72); // "Four foundational equations" (settles f = 529)
    const tLaw1a = onAt(b, 830, 72); // "First stand the joint axioms: non negative" (settles f = 902)
    const tLaw1b = onAt(b, 1194, 72); // "double integral ... exact unit volume one" (settles f = 1266)
    const tLaw2a = onAt(b, 1523, 72); // "Second sits the volume law: double integral over S" (settles f = 1595)
    const tLaw2b = onAt(b, 1919, 72); // "microscopic square probability approx f_{X,Y} delta^2" (settles f = 1991)
    const tLaw3a = onAt(b, 2302, 72); // "Third come the twin marginalization integrals ... f_X(x)" (settles f = 2374)
    const tLaw3b = onAt(b, 2638, 64); // "symmetrically integrating out x to recover f_Y(y)" (settles f = 2702)
    const tLaw4 = onAt(b, 2724, 72); // Completes Row 4 + Rosetta Discrete Twin summary (settles f = 2796 < 2819!)

    // 300gsm Archival Cotton-Paper Sheet: g.paper([110, 74, 1700, 780], intro) -> y in [74, 854]
    const px = 110;
    const py = 74;
    const pw = 1700;
    const ph = 780;
    g.paper([px, py, pw, ph], intro, 49);

    // Header & double booktabs top rule
    safeText(g, 'Archival Plate I  ·  Joint & Marginal Density Laws', px + 48, py + 42, 28, 'anchor', {
      color: INK.carbon,
      a: intro,
      align: 'left',
      weight: 700,
    });
    safeText(g, 'MIT 6.041  ·  Lecture 9', px + pw - 48, py + 42, 22, 'gloss', {
      color: INK.prussian,
      a: intro * 0.88,
      align: 'right',
    });
    g.booktabsRule(px + 44, px + pw - 44, py + 70, INK.carbon, {a: intro * 0.92, double: true, seed: 11});

    // Column Headers & Hairline Spine (settles f = 529)
    if (tLedger > 0.005) {
      safeText(g, 'Continuous Laws  ·  § 3.4', px + 50, py + 98, 21, 'gloss', {
        color: INK.prussian,
        a: tLedger,
        align: 'left',
        weight: 700,
      });
      safeText(g, 'Geometric Sketch', px + 1020, py + 98, 20, 'gloss', {
        color: INK.ochre,
        a: tLedger * 0.9,
        align: 'center',
        weight: 700,
      });
      safeText(g, 'Discrete Twin  ·  Ch. 2', px + 1425, py + 98, 21, 'gloss', {
        color: INK.sepia,
        a: tLedger * 0.92,
        align: 'center',
        weight: 700,
      });
      g.booktabsRule(px + 46, px + pw - 46, py + 118, INK.faintRule, {a: tLedger * 0.78, double: false, seed: 13});
      // Vertical archival margin divider separating Continuous+Sketches from Discrete Twins
      g.inkLine([px + 1180, py + 84, px + 1180, py + 712], INK.faintRule, {
        st: 1.3,
        a: tLedger * 0.58,
        wobble: 0.25,
        seed: 19,
      });
    }

    // =========================================================================
    // ROW 1: (1) Joint Density Axioms (y: py + 124 .. py + 240)
    // =========================================================================
    if (tLaw1a > 0.005) {
      g.watercolor([px + 48, py + 128, 1110, 104], INK.emeraldWash, {a: tLaw1a * 0.14, seed: 23});
      safeText(g, '(1) Joint Axioms', px + 54, py + 154, 21, 'gloss', {
        color: INK.emerald,
        a: tLaw1a,
        align: 'left',
        weight: 700,
      });
      g.tex(`\\textcolor{${INK.emerald}}{f_{X,Y}(x,y) \\ge 0}`, px + 265, py + 190, 26, 'formula', {
        color: INK.carbon,
        a: clamp(tLaw1a * 1.3),
        write: tLaw1a,
        ink: 'fountain',
      });
    }
    if (tLaw1b > 0.005) {
      g.tex(
        `\\int_{-\\infty}^{\\infty}\\!\\!\\int_{-\\infty}^{\\infty} \\textcolor{${INK.prussian}}{f_{X,Y}(x,y)}\\,dx\\,dy = \\textcolor{${INK.ochre}}{1}`,
        px + 755,
        py + 190,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tLaw1b * 1.3), write: tLaw1b, ink: 'fountain'},
      );
      g.tex(
        `p_{X,Y} \\ge 0,\\;\\; \\sum_{x}\\sum_{y} p_{X,Y}(x,y) = 1`,
        px + 1425,
        py + 190,
        22,
        'formula',
        {color: INK.sepia, a: tLaw1b * 0.92, ink: 'fountain'},
      );
      g.booktabsRule(px + 46, px + pw - 46, py + 244, INK.faintRule, {a: tLaw1b * 0.68, double: false, seed: 29});
    }

    // =========================================================================
    // ROW 2: (2) Event Volume & Area Rate + Hand-Inked 3D Volume Prism Sketch
    // (y: py + 250 .. py + 402)
    // =========================================================================
    if (tLaw2a > 0.005) {
      g.watercolor([px + 48, py + 256, 845, 138], INK.goldWash, {a: tLaw2a * 0.16, seed: 31});
      safeText(g, '(2) Event Volume', px + 54, py + 282, 21, 'gloss', {
        color: INK.ochre,
        a: tLaw2a,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `P\\bigl((X,Y)\\in \\textcolor{${INK.ochre}}{S}\\bigr) = \\iint_{\\textcolor{${INK.ochre}}{S}} \\textcolor{${INK.prussian}}{f_{X,Y}(x,y)}\\,dx\\,dy`,
        px + 475,
        py + 312,
        25,
        'formula',
        {color: INK.carbon, a: clamp(tLaw2a * 1.3), write: tLaw2a, ink: 'fountain'},
      );

      // Hand-inked Mini-Sketch 1: 3D Volume Column over patch S (px + 920 .. px + 1140)
      const sX = px + 1020;
      const sY = py + 340;
      g.watercolor([sX - 44, sY - 56, 88, 72], INK.goldWash, {a: tLaw2a * 0.38, seed: 37});
      // Perspective floor parallelogram
      g.inkLine([sX - 96, sY + 26, sX + 42, sY + 42], INK.carbon, {st: 1.7, a: tLaw2a * 0.85, wobble: 0.3, seed: 41});
      g.inkLine([sX - 96, sY + 26, sX - 52, sY - 10], INK.carbon, {st: 1.7, a: tLaw2a * 0.85, wobble: 0.3, seed: 43});
      g.inkLine([sX + 42, sY + 42, sX + 86, sY + 6], INK.carbon, {st: 1.7, a: tLaw2a * 0.85, wobble: 0.3, seed: 47});
      g.inkLine([sX - 52, sY - 10, sX + 86, sY + 6], INK.carbon, {st: 1.7, a: tLaw2a * 0.85, wobble: 0.3, seed: 53});
      // Base patch S + vertical prism walls + curved top surface arch
      drawInkEllipse(g, sX - 4, sY + 18, 34, 13, INK.ochre, {a: tLaw2a * 0.92, st: 1.8, segs: 18, seed: 59});
      g.inkLine([sX - 38, sY + 18, sX - 38, sY - 40], INK.ochre, {st: 1.8, a: tLaw2a * 0.88, wobble: 0.25, seed: 61});
      g.inkLine([sX + 30, sY + 18, sX + 30, sY - 36], INK.ochre, {st: 1.8, a: tLaw2a * 0.88, wobble: 0.25, seed: 67});
      g.inkBezier([sX - 74, sY - 16], [sX - 28, sY - 76], [sX + 26, sY - 72], [sX + 74, sY - 22], INK.prussian, {
        st: 2.3,
        a: tLaw2a * 0.95,
        wobble: 0.3,
        seed: 71,
      });
      g.tex(`S`, sX - 4, sY + 18, 18, 'formula', {color: INK.ochre, a: tLaw2a, ink: 'fountain'});
    }
    if (tLaw2b > 0.005) {
      g.tex(
        `P\\bigl(x \\le X \\le x+\\delta,\\; y \\le Y \\le y+\\delta\\bigr) \\approx \\textcolor{${INK.prussian}}{f_{X,Y}(x,y)}\\,\\textcolor{${INK.ochre}}{\\delta^2}`,
        px + 475,
        py + 368,
        22,
        'formula',
        {color: INK.carbon, a: tLaw2b, ink: 'fountain'},
      );
      g.tex(
        `P\\bigl((X,Y)\\in S\\bigr) = \\sum_{(x,y)\\in S} p_{X,Y}(x,y)`,
        px + 1425,
        py + 332,
        22,
        'formula',
        {color: INK.sepia, a: tLaw2b * 0.92, ink: 'fountain'},
      );
      g.booktabsRule(px + 46, px + pw - 46, py + 406, INK.faintRule, {a: tLaw2b * 0.68, double: false, seed: 73});
    }

    // =========================================================================
    // ROW 3: (3) Twin Marginals + Hand-Inked Vertical Thin-Strip Sketch
    // (y: py + 412 .. py + 562)
    // =========================================================================
    if (tLaw3a > 0.005) {
      g.watercolor([px + 48, py + 418, 845, 136], INK.prussianWash, {a: tLaw3a * 0.14, seed: 79});
      safeText(g, '(3) Marginals', px + 54, py + 446, 21, 'gloss', {
        color: INK.prussian,
        a: tLaw3a,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\textcolor{${INK.prussian}}{f_X(x)} = \\int_{-\\infty}^{\\infty} f_{X,Y}(x,y)\\,dy`,
        px + 505,
        py + 466,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tLaw3a * 1.3), write: tLaw3a, ink: 'fountain'},
      );

      // Hand-inked Mini-Sketch 2: (x, y) Plane with Vertical Thin Strip [x, x+delta]
      const mX = px + 1020;
      const mY = py + 492;
      // Axes
      g.inkLine([mX - 88, mY + 46, mX + 88, mY + 46], INK.carbon, {st: 1.8, a: tLaw3a * 0.88, arrow: true, wobble: 0.28, seed: 83});
      g.inkLine([mX - 66, mY + 56, mX - 66, mY - 56], INK.carbon, {st: 1.8, a: tLaw3a * 0.88, arrow: true, wobble: 0.28, seed: 89});
      // Concentric ink contours of f_{X,Y}
      drawInkEllipse(g, mX + 4, mY - 2, 54, 34, INK.prussian, {a: tLaw3a * 0.55, st: 1.4, segs: 20, seed: 97});
      drawInkEllipse(g, mX + 4, mY - 2, 30, 19, INK.prussian, {a: tLaw3a * 0.72, st: 1.5, segs: 16, seed: 101});
      // Vertical thin watercolor strip & ink borders
      g.watercolor([mX + 10, mY - 50, 18, 96], INK.ochreWash, {a: tLaw3a * 0.48, seed: 103});
      g.inkLine([mX + 10, mY - 50, mX + 10, mY + 46], INK.vermilion, {st: 1.8, a: tLaw3a * 0.9, wobble: 0.22, seed: 107});
      g.inkLine([mX + 28, mY - 50, mX + 28, mY + 46], INK.vermilion, {st: 1.8, a: tLaw3a * 0.9, wobble: 0.22, seed: 109});
      g.tex(`\\delta`, mX + 19, mY - 62, 18, 'formula', {color: INK.vermilion, a: tLaw3a, ink: 'fountain'});
    }
    if (tLaw3b > 0.005) {
      g.tex(
        `\\textcolor{${INK.emerald}}{f_Y(y)} = \\int_{-\\infty}^{\\infty} f_{X,Y}(x,y)\\,dx`,
        px + 505,
        py + 528,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tLaw3b * 1.3), write: tLaw3b, ink: 'fountain'},
      );
      g.tex(
        `p_X(x) = \\sum_{y} p_{X,Y}(x,y),\\;\\; p_Y(y) = \\sum_{x} p_{X,Y}(x,y)`,
        px + 1425,
        py + 494,
        20,
        'formula',
        {color: INK.sepia, a: tLaw3b * 0.92, ink: 'fountain'},
      );
      g.booktabsRule(px + 46, px + pw - 46, py + 566, INK.faintRule, {a: tLaw3b * 0.68, double: false, seed: 113});
    }

    // =========================================================================
    // ROW 4: (4) 2D Expected Value Rule (settles f = 2796 < 2819 -> 0 shimmer!)
    // (y: py + 572 .. py + 706)
    // =========================================================================
    if (tLaw4 > 0.005) {
      g.watercolor([px + 48, py + 580, 1110, 118], INK.irisWash, {a: tLaw4 * 0.14, seed: 127});
      safeText(g, '(4) Expected Value', px + 54, py + 610, 21, 'gloss', {
        color: INK.iris,
        a: tLaw4,
        align: 'left',
        weight: 700,
      });
      g.tex(
        `\\mathbb{E}[\\textcolor{${INK.ochre}}{g(X,Y)}] = \\int_{-\\infty}^{\\infty}\\!\\!\\int_{-\\infty}^{\\infty} \\textcolor{${INK.ochre}}{g(x,y)}\\,\\textcolor{${INK.prussian}}{f_{X,Y}(x,y)}\\,dx\\,dy`,
        px + 655,
        py + 652,
        26,
        'formula',
        {color: INK.carbon, a: clamp(tLaw4 * 1.3), write: tLaw4, ink: 'fountain'},
      );
      g.tex(
        `\\mathbb{E}[g(X,Y)] = \\sum_{x}\\sum_{y} g(x,y)\\,p_{X,Y}(x,y)`,
        px + 1425,
        py + 652,
        21,
        'formula',
        {color: INK.sepia, a: tLaw4 * 0.92, ink: 'fountain'},
      );
    }

    // Bottom archival double booktabs rule & pure-English textbook citation (y = 824 <= 838!)
    g.booktabsRule(px + 44, px + pw - 44, py + ph - 60, INK.carbon, {a: intro * 0.9, double: true, seed: 131});
    safeText(g, 'Continuous Integrals  ·  Chapter 2 Discrete Twins', px + 48, py + ph - 30, 20, 'source', {
      color: INK.sepia,
      a: intro * 0.88,
      align: 'left',
    });
    safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, § 3.4', px + pw - 48, py + ph - 30, 20, 'source', {
      color: INK.sepia,
      a: intro * 0.92,
      align: 'right',
    });
  },
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
