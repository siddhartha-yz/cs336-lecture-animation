// Stanford CS229 L04 · Act 4 (Generalized Linear Models: 3 Axioms, 3 Parameter Spaces, OLS/Logistic Derivation, Universal Rule & 3D Generative Stages)
// 10 Refined 3B1B Cinema v3 scenes (l04_31..l04_40) — 100% VISUAL_CONSTITUTION_v3 compliant.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {texRow, texWithGloss} from '../../instruments';
import {
  bilingualAnchor,
  breatheCam,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawProbe2D,
  drawRing,
  on,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {
  BATCH_GA_TRAJ,
  BERN_SAMPLES_3D,
  BERN_STATION_XS,
  BERN_TRACK_Y0,
  BERN_TRACK_Y1,
  BERN_TRUE_CENTER,
  BERN_TRUE_SLOPE,
  BERN_Z_SCALE,
  GAUSS_SAMPLES_3D,
  GAUSS_SLICE_XS,
  GAUSS_TRUE_INTERCEPT,
  GAUSS_TRUE_SLOPE,
  NEWTON_TRAJ,
  OPT_CENTER,
  POISSON_COUNTS,
  STORE_FEATURES,
  bernPhi,
  gaussDensityZ,
  gaussMeanY,
  poissonPMF,
  prefixPath2D,
  sigmoid,
} from './data';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Vector Cinema v3 Primitives (100% PALETTE compliant, zero glass)
// ---------------------------------------------------------------------------

function cubicPt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = clamp(t);
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0],
    v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1],
  ];
}

/** Smooth horizontal cubic-bezier translucent ribbon with glowing top/bottom borders. */
function drawHorizRibbon(
  g: Stage,
  x0: number,
  y0Top: number,
  y0Bot: number,
  x1: number,
  y1Top: number,
  y1Bot: number,
  fill: string,
  fill2: string,
  {
    a = 1,
    fillAlpha = 0.22,
    line = fill,
    st = 2.2,
    t = 1,
    glow = 8,
    main = true,
    steps = 28,
  }: {
    a?: number;
    fillAlpha?: number;
    line?: string;
    st?: number;
    t?: number;
    glow?: number;
    main?: boolean;
    steps?: number;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.01) return;
  const xm = (x0 + x1) * 0.5;
  const topPts: Point[] = [];
  const botPts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * u;
    topPts.push(cubicPt([x0, y0Top], [xm, y0Top], [xm, y1Top], [x1, y1Top], s));
    botPts.push(cubicPt([x0, y0Bot], [xm, y0Bot], [xm, y1Bot], [x1, y1Bot], s));
  }
  const polyPts: Point[] = [...topPts, ...botPts.slice().reverse()];
  g.poly(polyPts, {fill, fill2, a, fillAlpha, st: 0, main});
  g.path(topPts, line, st, a * 0.92, main, false, glow);
  g.path(botPts, line, st, a * 0.92, main, false, glow);
}

/** Crisp rotating vector gear ring (pure smooth floating-point angle, zero snap). */
function drawGearRing(
  g: Stage,
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  teeth: number,
  angle: number,
  color: string,
  {st = 2.4, a = 1, glow = 10, main = true}: {st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const th = angle + i * step;
    const a0 = th;
    const a1 = th + step * 0.22;
    const a2 = th + step * 0.34;
    const a3 = th + step * 0.66;
    const a4 = th + step * 0.78;
    pts.push([cx + Math.cos(a0) * rInner, cy + Math.sin(a0) * rInner]);
    pts.push([cx + Math.cos(a1) * rInner, cy + Math.sin(a1) * rInner]);
    pts.push([cx + Math.cos(a2) * rOuter, cy + Math.sin(a2) * rOuter]);
    pts.push([cx + Math.cos(a3) * rOuter, cy + Math.sin(a3) * rOuter]);
    pts.push([cx + Math.cos(a4) * rInner, cy + Math.sin(a4) * rInner]);
  }
  pts.push(pts[0]);
  g.path(pts, color, st, a, main, false, glow);
}

/** Regular polygon contour (octagon prism for natural parameter eta). */
function drawPolygonRing(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rot: number,
  color: string,
  {st = 2.6, a = 1, glow = 10, main = true}: {st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  for (let i = 0; i <= sides; i++) {
    const th = rot + (i / sides) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

/** Horizontal curly-like mathematical bracket spanning [x0, x1] at y, opening up or down. */
function drawHBracket(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 'up' | 'down',
  color: string,
  {a = 1, st = 2.0, tick = 10, glow = 6, main = false}: {a?: number; st?: number; tick?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || x1 - x0 < 12) return;
  const s = dir === 'down' ? 1 : -1;
  const xm = (x0 + x1) * 0.5;
  g.path(
    [
      [x0, y - s * tick],
      [x0, y],
      [xm - 8, y],
      [xm, y + s * tick * 0.85],
      [xm + 8, y],
      [x1, y],
      [x1, y - s * tick],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
}

/** Miniature Gaussian bell silhouette for compact visual glyphs. */
function drawMiniBell(
  g: Stage,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  color: string,
  {a = 1, glow = 8, main = true}: {a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1;
    const z = u * 2.7;
    const x = cx + u * (w * 0.5);
    const y = baseY - h * Math.exp(-0.5 * z * z);
    pts.push([x, y]);
  }
  const fillPts: Point[] = [[cx - w * 0.5, baseY], ...pts, [cx + w * 0.5, baseY]];
  g.poly(fillPts, {fill: color, fill2: P.blue, a, fillAlpha: 0.22, st: 0, main});
  g.line([cx - w * 0.54, baseY, cx + w * 0.54, baseY], P.axis, 1.5, a * 0.7, false, main);
  g.path(pts, color, 2.8, a, main, false, glow);
}

/** Miniature Bernoulli twin-bar glyph. */
function drawMiniBernoulli(
  g: Stage,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  phi: number,
  {a = 1, glow = 6, main = true}: {a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const bw = w * 0.28;
  const gap = w * 0.16;
  const h0 = Math.max(4, h * (1 - phi));
  const h1 = Math.max(4, h * phi);
  g.line([cx - w * 0.54, baseY, cx + w * 0.54, baseY], P.axis, 1.5, a * 0.7, false, main);
  g.gradRect([cx - gap * 0.5 - bw, baseY - h0, bw, h0], P.coral, P.orange, {
    dir: 'y',
    line: P.coral,
    st: 1.5,
    a: a * 0.9,
    glow,
    main,
  });
  g.gradRect([cx + gap * 0.5, baseY - h1, bw, h1], P.green, P.cyan, {
    dir: 'y',
    line: P.green,
    st: 1.5,
    a,
    glow,
    main,
  });
}

/** Miniature Poisson count comb glyph. */
function drawMiniPoisson(
  g: Stage,
  cx: number,
  baseY: number,
  w: number,
  h: number,
  color: string,
  {a = 1, glow = 6, main = true}: {a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const ks = [0, 1, 2, 3, 4, 5, 6];
  const maxP = poissonPMF(2, 2.6);
  const bw = (w * 0.72) / ks.length;
  g.line([cx - w * 0.54, baseY, cx + w * 0.54, baseY], P.axis, 1.5, a * 0.7, false, main);
  ks.forEach((k, idx) => {
    const f = idx / (ks.length - 1);
    const x = cx - w * 0.44 + f * (w * 0.88) - bw * 0.5;
    const bh = Math.max(4, h * (poissonPMF(k, 2.6) / maxP));
    g.gradRect([x, baseY - bh, bw * 0.78, bh], color, P.blue, {
      dir: 'y',
      line: color,
      st: 1.2,
      a: a * 0.92,
      glow: idx === 2 ? glow : 0,
      main,
    });
  });
}

/** Vertical translucent 3D bar standing on (x, y, z0..z1) for Scene 40 local Bernoulli bars. */
function draw3DColumn(
  g: Stage,
  cam: Cam3D,
  x: number,
  y: number,
  z0: number,
  z1: number,
  halfW: number,
  color: string,
  color2: string,
  {a = 1, glow = 6, main = true}: {a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || z1 - z0 < 0.015) return;
  const corners: Vec3[] = [
    [x - halfW, y - halfW, z0],
    [x + halfW, y - halfW, z0],
    [x + halfW, y + halfW, z0],
    [x - halfW, y + halfW, z0],
    [x - halfW, y - halfW, z1],
    [x + halfW, y - halfW, z1],
    [x + halfW, y + halfW, z1],
    [x - halfW, y + halfW, z1],
  ];
  const proj = corners.map(c => cam.project(c));
  if (proj.some(p => !p.visible)) return;
  const pt = (i: number): Point => [proj[i].x, proj[i].y];
  const faces: {idxs: readonly [number, number, number, number]; alpha: number}[] = [
    {idxs: [0, 1, 5, 4], alpha: 0.72},
    {idxs: [1, 2, 6, 5], alpha: 0.56},
    {idxs: [2, 3, 7, 6], alpha: 0.44},
    {idxs: [3, 0, 4, 7], alpha: 0.56},
    {idxs: [4, 5, 6, 7], alpha: 0.92},
  ];
  const sorted = faces
    .map(f => ({
      pts: f.idxs.map(pt),
      depth: (proj[f.idxs[0]].depth + proj[f.idxs[1]].depth + proj[f.idxs[2]].depth + proj[f.idxs[3]].depth) * 0.25,
      alpha: f.alpha,
    }))
    .sort((u, v) => v.depth - u.depth);
  for (const f of sorted) {
    g.poly(f.pts, {
      fill: color,
      fill2: color2,
      line: color,
      st: 1.2,
      a: a * f.alpha,
      fillAlpha: 0.65,
      glow: f.alpha > 0.85 ? glow : 0,
      main,
    });
  }
}

/** Smoothly glowing elliptical contour ring around center (cx, cy) tilted by angle rot. */
function drawTiltedEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  color: string,
  {st = 1.6, a = 0.45, dashed = false, glow = 0, main = true}: {st?: number; a?: number; dashed?: boolean; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI * 2;
    const lx = Math.cos(th) * rx;
    const ly = Math.sin(th) * ry;
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

// ===========================================================================
// Scene 31 (A4S01): Store Visitors Motivation -> Standardized GLM Factory
// ===========================================================================
function draw31StoreVisitors(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const featT = on(b, 'features', 44);
  const predT = on(b, 'predict', 44);
  const focusT = on(b, 'focus', 44);
  const poissT = on(b, 'poisson', 48);
  const gapT = on(b, 'gap', 40);
  const factT = on(b, 'factory', 48);

  // Left: Feature vector x with mathematical brackets and real horizontal magnitude bars
  const vecX0 = 128;
  const vecX1 = 508;
  const vecY0 = 216;
  const vecY1 = 672;
  const brA = intro * mix(0.35, 1.0, featT);
  drawBracket(g, vecX0, vecY0, vecY1, 'left', {color: P.cyan, st: 2.8, a: brA, hook: 18, glow: 8, main: true});
  drawBracket(g, vecX1, vecY0, vecY1, 'right', {color: P.cyan, st: 2.8, a: brA, hook: 18, glow: 8, main: true});

  const barColors: readonly [string, string][] = [
    [P.cyan, P.lightCyan],
    [P.blue, P.cyan],
    [P.lightCyan, P.green],
    [P.gold, P.orange],
  ];
  const rowYs = [276, 386, 496, 606];
  STORE_FEATURES.forEach((feat, i) => {
    const rowT = on(b, 'features', 36, i * 26);
    const a = intro * mix(0.18, 1.0, rowT);
    const ry = rowYs[i];
    safeText(g, feat.zh, 156, ry - 14, 24, 'anchor', {color: P.white, a, align: 'left', weight: 700});
    safeText(g, feat.en, 276, ry - 14, 21, 'gloss', {color: P.gloss, a: a * 0.9, align: 'left'});
    safeText(g, feat.val, 480, ry - 14, 24, 'number', {color: barColors[i][0], a, align: 'right', weight: 700});

    const barMaxW = 324;
    const barW = Math.max(8, barMaxW * feat.fill * mix(0.25, 1.0, rowT));
    g.line([156, ry + 26, 156 + barMaxW, ry + 26], P.axis, 1.4, a * 0.45, false, false);
    g.gradRect([156, ry + 11, barW, 14], barColors[i][0], barColors[i][1], {
      dir: 'x',
      line: barColors[i][0],
      st: 1.2,
      a: a * 0.92,
      glow: 6,
      main: true,
    });
  });

  g.tex(`\\textcolor{${P.cyan}}{x} \\in \\mathbb{R}^n`, 318, 728, 34, 'formula', {
    a: intro * mix(0.2, 1.0, featT),
    glow: 6,
  });

  // Center: 4 glowing bezier channels converging into the central GLM assembly node
  const hubX = 752;
  const hubY = 444;
  const hubR = 72;

  const [preFactA, postFactA] = crossfade(factT);
  const conduitT = mix(0.18, 1.0, predT);
  rowYs.forEach((ry, i) => {
    const p0: Point = [vecX1 + 14, ry];
    const p1: Point = [hubX - hubR - 14, hubY + (i - 1.5) * 14];
    const c1: Point = [vecX1 + 98, ry];
    const c2: Point = [hubX - hubR - 92, hubY + (i - 1.5) * 28];
    const a = intro * mix(0.14, 0.88, predT);
    g.bezier(p0, c1, c2, p1, P.cyan, {st: 2.4, a: a * preFactA, t: conduitT, glow: 6, main: true});
    g.bezier(p0, c1, c2, p1, P.gold, {st: 2.6, a: a * postFactA, t: conduitT, glow: 10, main: true});

    // Smooth traveling signal bead along each bezier channel
    if (predT > 0.15) {
      const phase = ((b.frame * 0.011 + i * 0.25) % 1);
      const pt = cubicPt(p0, c1, c2, p1, phase);
      drawGlowDot(g, pt[0], pt[1], 4.5, postFactA > 0.5 ? P.gold : P.lightCyan, {
        a: intro * predT * Math.sin(phase * Math.PI) * 0.9,
        glow: 10,
      });
    }
  });

  // Hub transitions smoothly: cyan-axis ring -> coral gap warning -> radiant gold GLM factory gear
  const [gapOff, gapOn] = crossfade(gapT);
  const hubBaseA = intro * mix(0.3, 1.0, predT);
  drawRing(g, hubX, hubY, hubR, P.cyan, {st: 2.8, a: hubBaseA * gapOff * preFactA, glow: 10, main: true});
  drawRing(g, hubX, hubY, hubR, P.coral, {st: 3.0, a: hubBaseA * gapOn * preFactA, glow: 14, main: true});
  drawRing(g, hubX, hubY, hubR, P.gold, {st: 3.2, a: hubBaseA * postFactA, glow: 16, main: true});
  drawGearRing(g, hubX, hubY, hubR + 8, hubR + 20, 12, b.frame * 0.014, P.gold, {
    st: 2.0,
    a: hubBaseA * postFactA * 0.9,
    glow: 10,
    main: true,
  });

  // Mutually exclusive hub interior labels (phaseSwap prevents overlap!)
  const [hubOutA, hubInA] = phaseSwap(factT);
  const gapLblA = hubBaseA * hubOutA;
  if (gapLblA > 0.01) {
    g.tex(`\\textcolor{${P.white}}{h_{\\theta}(x)}`, hubX, hubY - 14, 27, 'formula', {
      a: gapLblA * (0.45 + 0.55 * gapOn),
    });
    safeText(g, '待组装', hubX, hubY + 26, 22, 'gloss', {
      color: P.coral,
      a: gapLblA * gapOn,
      weight: 700,
    });
  }
  if (hubBaseA * hubInA > 0.01) {
    safeText(g, 'GLM', hubX, hubY - 10, 36, 'anchor', {
      color: P.gold,
      a: hubBaseA * hubInA,
      weight: 700,
    });
    safeText(g, '统一工厂', hubX, hubY + 28, 22, 'gloss', {
      color: P.yellow,
      a: hubBaseA * hubInA,
    });
  }

  // Outgoing arrow from hub to Poisson histogram
  const outP0: Point = [hubX + hubR + 22, hubY];
  const outP1: Point = [988, hubY];
  g.line([outP0[0], outP0[1], mix(outP0[0], outP1[0], conduitT), outP1[1]], P.cyan, 2.8, hubBaseA * preFactA, true, true, false, 8);
  g.line([outP0[0], outP0[1], mix(outP0[0], outP1[0], conduitT), outP1[1]], P.green, 3.2, hubBaseA * postFactA, true, true, false, 12);

  // Right: True 2D Poisson PMF histogram for hourly store visitor counts y in {0..9}
  const ax = createAxes2D({
    x0: 1055,
    y0: 684,
    x1: 1790,
    y1: 238,
    xRange: [-0.6, 9.6],
    yRange: [0, 0.25],
  });
  drawAxes2D(g, ax, {
    a: intro * mix(0.28, 1.0, predT),
    xTicks: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    yTicks: [0.05, 0.10, 0.15, 0.20],
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });

  // Bars & glowing PMF envelope
  const [barBlueA, barGreenA] = crossfade(poissT);
  const envPts: Point[] = [];
  const barW = 46;
  POISSON_COUNTS.forEach(({k, p}, idx) => {
    const bt = on(b, 'predict', 34, idx * 10);
    const hPx = (ax.y0 - ax.py(p)) * mix(0.12, 1.0, bt);
    const sx = ax.px(k);
    const sy = ax.y0 - hPx;
    const isPeak = k === 3;
    const ba = intro * mix(0.25, 1.0, bt);
    if (barBlueA > 0.01) {
      g.gradRect([sx - barW * 0.5, sy, barW, hPx], P.cyan, P.blue, {
        dir: 'y',
        line: P.lightCyan,
        st: 1.4,
        a: ba * barBlueA * (isPeak ? 1 : 0.82),
        glow: isPeak ? 10 : 0,
        main: true,
      });
    }
    if (barGreenA > 0.01) {
      g.gradRect([sx - barW * 0.5, sy, barW, hPx], P.green, P.cyan, {
        dir: 'y',
        line: P.green,
        st: 1.5,
        a: ba * barGreenA * (isPeak ? 1 : 0.84),
        glow: isPeak ? 14 : 4,
        main: true,
      });
    }
    envPts.push([sx, sy]);
  });

  // Smooth Poisson envelope & peak readout
  if (poissT > 0.05) {
    g.path(envPts, P.gold, 2.6, intro * poissT * 0.9, false, true, 8);
    POISSON_COUNTS.forEach(({k, p}) => {
      const sx = ax.px(k);
      const sy = ax.py(p);
      drawGlowDot(g, sx, sy, k === 3 ? 6.5 : 4.2, k === 3 ? P.gold : P.green, {
        a: intro * poissT,
        glow: k === 3 ? 12 : 6,
      });
    });
    safeText(g, '0.219', ax.px(3), ax.py(POISSON_COUNTS[3].p) - 24, 21, 'number', {
      color: P.gold,
      a: intro * poissT,
      weight: 700,
    });
  }

  // Top-right unified formula above histogram
  g.tex(
    `\\textcolor{${P.cyan}}{y} \\in \\{0, 1, 2, \\dots\\}, \\qquad \\textcolor{${P.green}}{P(y;\\lambda) = \\frac{e^{-\\lambda}\\lambda^{y}}{y!}}`,
    1422,
    148,
    34,
    'formula',
    {a: intro * mix(0.15, 1.0, focusT), write: on(b, 'poisson', 48), glow: 6},
  );

  // Understated bottom bilingual anchors (well above y=890 subtitle band)
  bilingualAnchor(g, 'Visitor Counts', '每小时访客计数', 1422, 766, intro * predT, {
    size: 23,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });
  bilingualAnchor(g, 'Standardized GLM Factory', '标准化 GLM 组装工厂', 960, 824, intro * factT, {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
  });
}

// ===========================================================================
// Scene 32 (A4S02): Three GLM Assumptions & Design Choice (Clean Axiom Spine)
// ===========================================================================
function draw32ThreeAssumptions(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const a1T = on(b, 'a1', 46);
  const a2T = on(b, 'a2', 46);
  const tyT = on(b, 'tyEqY', 44);
  const a3T = on(b, 'a3', 46);
  const desT = on(b, 'design', 44);
  const linT = on(b, 'etaLin', 44);

  const spineX = 228;
  const ys = [208, 438, 686];
  const nodeR = 34;

  // Slender luminous golden vertical spine threading cleanly ring-to-ring (zero overshoot)
  const spineGrowth = mix(0.12, 1.0, ease((b.frame - 80) / 1180));
  const spineStartY = ys[0] + nodeR + 2;
  const spineEndY = mix(spineStartY + 18, ys[2] - nodeR - 2, Math.max(spineGrowth, a3T));
  g.line([spineX, spineStartY, spineX, spineEndY], P.gold, 2.4, intro * 0.78, false, true, false, 8);

  // Subtle full-width horizontal horizon rules grounding each row (zero card boxes!)
  const ruleA = [
    intro * mix(0.2, 0.36, a1T),
    intro * mix(0.14, 0.36, a2T),
    intro * mix(0.14, 0.42, a3T),
  ];
  g.line([286, 318, 1756, 318], P.axis, 1.2, ruleA[0], false, true);
  g.line([286, 566, 1756, 566], P.axis, 1.2, ruleA[1], false, true);

  // Smooth spotlight: active row is 1.0, others gently stay clear (0.72 -> 1.0 at finale)
  const allLift = on(b, 'etaLin', 48);
  const dim1 = mix(1.0, mix(0.68, 1.0, allLift), a2T * 0.8);
  const dim2 = mix(1.0, mix(0.72, 1.0, allLift), a3T * 0.7);

  // --- Row 1: Assumption 1 — Exponential Family Conditional Distribution ---
  const r1A = intro * mix(0.22, 1.0, a1T) * dim1;
  drawRing(g, spineX, ys[0], nodeR, P.cyan, {st: 3.0, a: r1A, glow: 12, main: true});
  g.dot(spineX, ys[0], nodeR - 4, P.bg, r1A);
  safeText(g, '1', spineX, ys[0], 30, 'number', {color: P.cyan, a: r1A, weight: 700});

  g.tex(
    `\\textcolor{${P.white}}{y \\mid x;\\,} \\textcolor{${P.gold}}{\\theta} \\;\\sim\\; \\operatorname{ExpFamily}\\!\\left(\\textcolor{${P.cyan}}{\\eta}\\right)`,
    316,
    ys[0],
    44,
    'formula',
    {a: r1A, align: 'left', write: on(b, 'a1', 48), glow: 6},
  );
  drawMiniBell(g, 1418, ys[0] + 34, 156, 72, P.cyan, {a: r1A * a1T, glow: 10, main: true});
  bilingualAnchor(g, 'Exp. Family', '指数族分布', 1756, ys[0], r1A * a1T, {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
    align: 'right',
  });

  // --- Row 2: Assumption 2 — Expected Sufficient Statistic Output ---
  const r2A = intro * mix(0.14, 1.0, a2T) * dim2;
  drawRing(g, spineX, ys[1], nodeR, P.green, {st: 3.0, a: r2A, glow: 12, main: true});
  g.dot(spineX, ys[1], nodeR - 4, P.bg, r2A);
  safeText(g, '2', spineX, ys[1], 30, 'number', {color: P.green, a: r2A, weight: 700});

  g.tex(
    `\\textcolor{${P.green}}{h_{\\theta}(x)} \\;=\\; \\mathbb{E}\\!\\left[\\,\\textcolor{${P.lightCyan}}{T(y)} \\mid x;\\,\\textcolor{${P.gold}}{\\theta}\\,\\right]`,
    316,
    ys[1] - 18,
    44,
    'formula',
    {a: r2A, align: 'left', write: on(b, 'a2', 48), glow: 6},
  );
  g.tex(
    `\\textcolor{${P.gloss}}{T(y) = y \\quad\\Longrightarrow\\quad} \\textcolor{${P.green}}{h_{\\theta}(x) = \\mathbb{E}[y \\mid x;\\,\\theta]}`,
    344,
    ys[1] + 54,
    30,
    'formula',
    {a: intro * tyT * dim2, align: 'left', write: on(b, 'tyEqY', 44)},
  );

  // Miniature expectation crosshair marker on right
  const exX = 1418;
  const exY = ys[1] - 6;
  if (a2T > 0.05) {
    g.line([exX - 66, exY + 26, exX + 66, exY + 26], P.axis, 1.6, r2A * a2T * 0.7, false, true);
    g.line([exX, exY - 34, exX, exY + 26], P.green, 2.8, r2A * a2T, false, true, true, 8);
    drawGlowDot(g, exX, exY - 12, 8.5, P.green, {a: r2A * a2T, glow: 12, main: true});
  }
  bilingualAnchor(g, 'Expected Output', '期望输出', 1756, ys[1] - 6, r2A * a2T, {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
    align: 'right',
  });

  // --- Row 3: Assumption 3 — Linear Design Choice ---
  const r3A = intro * mix(0.14, 1.0, a3T);
  drawRing(g, spineX, ys[2], nodeR, P.gold, {st: 3.4, a: r3A, glow: 14, main: true});
  drawRing(g, spineX, ys[2], nodeR + 9, P.orange, {st: 1.8, a: r3A * desT * 0.75, glow: 10});
  g.dot(spineX, ys[2], nodeR - 4, P.bg, r3A);
  safeText(g, '3', spineX, ys[2], 30, 'number', {color: P.gold, a: r3A, weight: 700});

  g.tex(
    `\\textcolor{${P.cyan}}{\\eta} \\;=\\; \\textcolor{${P.gold}}{\\theta}^{\\top}\\textcolor{${P.lightCyan}}{x}`,
    316,
    ys[2],
    48,
    'formula',
    {a: r3A, align: 'left', write: on(b, 'a3', 48), glow: 8},
  );

  // Amber glowing design-choice callout arc & miniature linear slope glyph
  if (desT > 0.02) {
    g.bezier([628, ys[2]], [705, ys[2] - 28], [765, ys[2] - 28], [842, ys[2]], P.orange, {
      st: 2.6,
      a: intro * desT * 0.9,
      t: desT,
      arrow: true,
      glow: 10,
      main: true,
    });
    bilingualAnchor(g, 'Design Choice', '设计选择', 868, ys[2], intro * desT, {
      size: 26,
      enColor: P.gold,
      zhColor: P.orange,
      align: 'left',
      weight: 700,
    });
  }

  // Miniature glowing linear ramp plot on right of Row 3
  const linAx = createAxes2D({
    x0: 1352,
    y0: ys[2] + 40,
    x1: 1492,
    y1: ys[2] - 46,
    xRange: [-1, 1],
    yRange: [-1, 1],
  });
  if (a3T > 0.05) {
    g.line([linAx.x0, linAx.py(0), linAx.x1, linAx.py(0)], P.axis, 1.4, r3A * 0.65, false, true);
    g.line([linAx.px(0), linAx.y0, linAx.px(0), linAx.y1], P.axis, 1.4, r3A * 0.65, false, true);
    drawCurve2D(g, linAx, x => 0.85 * x, {
      color: P.gold,
      st: 3.2,
      a: r3A,
      t: Math.max(0.15, linT),
      glow: 12,
      main: true,
    });
    bilingualAnchor(g, 'Linear Map', '线性连接', 1756, ys[2], r3A * linT, {
      size: 23,
      enColor: P.gold,
      zhColor: P.gloss,
      align: 'right',
    });
  }

  // Subtle bottom unified anchor
  bilingualAnchor(g, 'Three GLM Construction Axioms', '广义线性模型三条核心公理', 960, 818, intro * a1T * 0.9, {
    size: 22,
    enColor: P.gloss,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// Scene 33 (A4S03): Three Parameter Spaces (theta -> eta -> mu/phi/lambda)
// ===========================================================================
function draw33ThreeParameterSpaces(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const spT = on(b, 'spaces', 42);
  const leftT = on(b, 'leftTheta', 46);
  const midT = on(b, 'midEta', 48);
  const notL = on(b, 'notLearned', 40);
  const rightT = on(b, 'rightCanon', 46);
  const phiT = on(b, 'bernPhi', 36);
  const muT = on(b, 'gaussMu', 36);
  const lamT = on(b, 'poissLam', 36);

  const cy = 466;
  const xTheta = 345;
  const xEta = 935;
  const xCanon = 1460;

  // Vertical dashed spatial boundary lines with clean breaks around floating operator formulas
  const railA = intro * mix(0.15, 0.52, spT);
  g.line([640, 152, 640, 336], P.gold, 1.8, railA, false, true, true, 6);
  g.line([640, 422, 640, 772], P.gold, 1.8, railA, false, true, true, 6);
  g.line([1215, 152, 1215, 178], P.axis, 1.5, railA * 0.85, false, true, true);
  g.line([1215, 248, 1215, 772], P.axis, 1.5, railA * 0.85, false, true, true);

  // Top Model vs Distribution domain brackets (explicitly drawing the boundary!)
  drawHBracket(g, 148, 616, 134, 'up', P.gold, {a: intro * spT * 0.9, glow: 8, main: true});
  bilingualAnchor(g, 'Linear Model', '线性模型空间', 382, 92, intro * spT, {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });

  drawHBracket(g, 668, 1784, 134, 'up', P.cyan, {a: intro * spT * 0.9, glow: 8, main: true});
  bilingualAnchor(g, 'Exponential Family Distribution', '指数族概率分布空间', 1226, 92, intro * spT, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });

  // --- ZONE 1 (LEFT): Model Parameter theta (ONLY learned parameter, rotating golden gear) ---
  const z1A = intro * mix(0.28, 1.0, leftT);
  const gearAngle = b.frame * 0.013;
  drawGearRing(g, xTheta, cy, 108, 126, 14, gearAngle, P.gold, {st: 2.6, a: z1A * 0.95, glow: 12, main: true});
  drawRing(g, xTheta, cy, 94, P.yellow, {st: 2.0, a: z1A * 0.65, glow: 8, main: true});
  drawRing(g, xTheta, cy, 108, P.gold, {st: 2.4, a: z1A, glow: 10});

  g.tex(`\\textcolor{${P.gold}}{\\theta}`, xTheta, cy - 6, 72, 'formula', {
    a: z1A,
    glow: 10,
  });
  g.tex(`\\textcolor{${P.gloss}}{\\in \\mathbb{R}^n}`, xTheta, cy + 52, 26, 'formula', {
    a: z1A * leftT,
  });
  bilingualAnchor(g, 'Model Params', '模型参数', xTheta, 646, z1A, {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });
  bilingualAnchor(g, 'Only Learned by GD', '唯一被梯度优化学习', xTheta, 694, z1A * leftT, {
    size: 21,
    enColor: P.yellow,
    zhColor: P.gold,
  });

  // --- RIBBON 1: theta -> eta (horizontal luminous gold-to-cyan ribbon) ---
  const r1T = midT;
  const r1A = intro * mix(0.14, 0.95, r1T);
  drawHorizRibbon(g, xTheta + 132, cy - 42, cy + 42, xEta - 116, cy - 26, cy + 26, P.gold, P.cyan, {
    a: r1A,
    fillAlpha: 0.24,
    line: P.lightCyan,
    st: 2.2,
    t: Math.max(0.18, r1T),
    glow: 8,
    main: true,
  });
  // Arrowhead & animated light pulse along Ribbon 1
  if (r1T > 0.2) {
    const px = mix(xTheta + 138, xEta - 122, (b.frame * 0.015) % 1);
    drawGlowDot(g, px, cy, 5.5, P.yellow, {a: r1A * r1T * 0.9, glow: 12});
  }
  g.tex(`\\textcolor{${P.gold}}{\\theta}^{\\top}\\textcolor{${P.lightCyan}}{x}`, 640, cy - 86, 38, 'formula', {
    a: intro * r1T,
    write: on(b, 'midEta', 44),
    glow: 8,
  });

  // --- ZONE 2 (CENTER): Natural Parameter eta (octagon prism, computed output) ---
  const z2A = intro * mix(0.22, 1.0, midT);
  drawPolygonRing(g, xEta, cy, 102, 8, Math.PI / 8, P.cyan, {st: 3.2, a: z2A, glow: 14, main: true});
  drawPolygonRing(g, xEta, cy, 86, 8, Math.PI / 8, P.lightCyan, {st: 1.6, a: z2A * 0.6, glow: 6});
  g.tex(`\\textcolor{${P.cyan}}{\\eta}`, xEta, cy - 4, 72, 'formula', {
    a: z2A,
    glow: 10,
  });
  bilingualAnchor(g, 'Natural Param', '自然参数', xEta, 646, z2A, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });
  bilingualAnchor(g, 'Computed Output', '函数输出 · 非直接学习', xEta, 694, z2A * notL, {
    size: 21,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });

  // --- RIBBON 2 FAN: eta -> three canonical parameter orbs (phi, mu, lambda) ---
  const canonNodes: readonly {
    readonly y: number;
    readonly color: string;
    readonly latex: string;
    readonly en: string;
    readonly zh: string;
    readonly cueT: number;
  }[] = [
    {y: 286, color: P.green, latex: `\\textcolor{${P.green}}{\\phi}`, en: 'Bernoulli', zh: '伯努利', cueT: phiT},
    {y: 466, color: P.cyan, latex: `\\textcolor{${P.cyan}}{\\mu}`, en: 'Gaussian', zh: '高斯', cueT: muT},
    {y: 646, color: P.purple, latex: `\\textcolor{${P.purple}}{\\lambda}`, en: 'Poisson', zh: '泊松', cueT: lamT},
  ];

  // g(eta) operator label cleanly floating above the fan at y=224
  g.tex(`\\textcolor{${P.green}}{g}(\\textcolor{${P.cyan}}{\\eta})`, 1215, 212, 36, 'formula', {
    a: intro * rightT,
    write: on(b, 'rightCanon', 42),
    glow: 8,
  });

  canonNodes.forEach((nd, idx) => {
    const branchT = Math.max(rightT * 0.55, nd.cueT);
    const ba = intro * mix(0.14, 1.0, branchT);
    const p0: Point = [xEta + 106, cy + (idx - 1) * 18];
    const p1: Point = [xCanon - 60, nd.y];
    const c1: Point = [xEta + 235, cy + (idx - 1) * 32];
    const c2: Point = [xCanon - 185, nd.y];

    drawHorizRibbon(g, p0[0], p0[1] - 12, p0[1] + 12, p1[0], p1[1] - 16, p1[1] + 16, P.cyan, nd.color, {
      a: ba * 0.85,
      fillAlpha: 0.2,
      line: nd.color,
      st: 2.0,
      t: Math.max(0.18, rightT),
      glow: 6,
      main: true,
    });
    if (branchT > 0.25) {
      const u = ((b.frame * 0.013 + idx * 0.33) % 1);
      const pt = cubicPt(p0, c1, c2, p1, u);
      drawGlowDot(g, pt[0], pt[1], 4.8, nd.color, {a: ba * Math.sin(u * Math.PI) * 0.9, glow: 10});
    }

    // Glowing canonical parameter orb
    const orbR = 48;
    drawRing(g, xCanon, nd.y, orbR, nd.color, {st: 3.0, a: ba, glow: 14, main: true});
    g.dot(xCanon, nd.y, orbR - 3, nd.color, ba * 0.14);
    g.tex(nd.latex, xCanon, nd.y - 2, 46, 'formula', {a: ba, glow: 8});

    // Crisp right-hand distribution anchor
    bilingualAnchor(g, nd.en, nd.zh, xCanon + 76, nd.y, ba, {
      size: 24,
      enColor: nd.color,
      zhColor: P.white,
      align: 'left',
    });
  });

  bilingualAnchor(g, 'Canonical Params', '常规分布参数', 1546, 742, intro * rightT, {
    size: 24,
    enColor: P.green,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// Scene 34 (A4S04): Canonical Response g(eta) & Canonical Link g^-1(mu)
// ===========================================================================
function draw34ResponseAndLink(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const brT = on(b, 'bridge', 42);
  const respT = on(b, 'response', 48);
  const gradT = on(b, 'gradA', 46);
  const linkT = on(b, 'link', 48);
  const footT = on(b, 'footnote', 42);

  const leftX = 392;
  const rightX = 1528;
  const cy = 442;
  const orbR = 96;

  // Left Orb: Natural Parameter eta
  drawPolygonRing(g, leftX, cy, orbR, 8, Math.PI / 8, P.cyan, {st: 3.2, a: intro, glow: 14, main: true});
  drawPolygonRing(g, leftX, cy, orbR - 14, 8, Math.PI / 8, P.lightCyan, {st: 1.5, a: intro * 0.55});
  g.tex(`\\textcolor{${P.cyan}}{\\eta}`, leftX, cy - 4, 68, 'formula', {a: intro, glow: 10});
  bilingualAnchor(g, 'Natural Param', '自然参数', leftX, cy + 142, intro * mix(0.4, 1, brT), {
    size: 23,
    enColor: P.cyan,
    zhColor: P.gloss,
  });

  // Right Orb: Distribution Mean mu
  drawRing(g, rightX, cy, orbR, P.green, {st: 3.2, a: intro, glow: 14, main: true});
  drawRing(g, rightX, cy, orbR - 14, P.lightCyan, {st: 1.5, a: intro * 0.55});
  g.tex(`\\textcolor{${P.green}}{\\mu}`, rightX, cy - 4, 68, 'formula', {a: intro, glow: 10});
  bilingualAnchor(g, 'Distribution Mean', '分布均值', rightX, cy + 142, intro * mix(0.4, 1, brT), {
    size: 23,
    enColor: P.green,
    zhColor: P.gloss,
  });

  // --- UPPER FORWARD ARCH: Canonical Response Function g(eta) ---
  const upP0: Point = [leftX + 86, cy - 68];
  const upC1: Point = [725, 176];
  const upC2: Point = [1195, 176];
  const upP1: Point = [rightX - 86, cy - 68];
  const upT = Math.max(0.18 * brT, respT);
  const upA = intro * mix(0.2, 1.0, respT);

  g.bezier(upP0, upC1, upC2, upP1, P.green, {
    st: 4.2,
    a: upA,
    t: Math.max(0.08, upT),
    arrow: true,
    glow: 14,
    main: true,
  });
  if (respT > 0.25) {
    const ph = (b.frame * 0.011) % 1;
    const pt = cubicPt(upP0, upC1, upC2, upP1, ph);
    drawGlowDot(g, pt[0], pt[1], 6.5, P.gold, {a: upA * Math.sin(ph * Math.PI), glow: 14});
  }

  // Upper apex formula (two clean non-overlapping rows: definition above arch, grad(a) inside arch)
  g.tex(
    `\\textcolor{${P.green}}{g}(\\textcolor{${P.cyan}}{\\eta}) \\;=\\; \\mathbb{E}\\!\\left[\\,T(y);\\,\\textcolor{${P.cyan}}{\\eta}\\,\\right]`,
    960,
    94,
    44,
    'formula',
    {a: intro * respT, write: on(b, 'response', 48), glow: 8},
  );
  bilingualAnchor(g, 'Canonical Response', '规范响应函数', 960, 166, intro * respT, {
    size: 24,
    enColor: P.green,
    zhColor: P.white,
    weight: 700,
  });

  // Inside upper arch: gradient identity g(eta) = nabla_eta a(eta)
  g.tex(
    `\\textcolor{${P.gold}}{g(\\eta) \\;=\\; \\nabla_{\\eta}\\, a(\\eta)}`,
    960,
    314,
    40,
    'formula',
    {a: intro * gradT, write: on(b, 'gradA', 46), glow: 10},
  );
  bilingualAnchor(g, 'Log-Partition Gradient', '对数配分函数梯度', 960, 376, intro * gradT, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });

  // --- LOWER REVERSE ARCH: Canonical Link Function g^-1(mu) ---
  const loP0: Point = [rightX - 86, cy + 68];
  const loC1: Point = [1195, 704];
  const loC2: Point = [725, 704];
  const loP1: Point = [leftX + 86, cy + 68];
  const loT = Math.max(0.12 * brT, linkT);
  const loA = intro * mix(0.16, 1.0, linkT);

  // Subtle dashed guide framing the two-way orbital symmetry before the reverse link illuminates
  g.bezier(loP0, loC1, loC2, loP1, P.axis, {
    st: 1.8,
    a: intro * mix(0.28, 0.0, linkT),
    t: 1,
    dashed: true,
    main: true,
  });
  g.bezier(loP0, loC1, loC2, loP1, P.purple, {
    st: 4.2,
    a: loA,
    t: Math.max(0.08, loT),
    arrow: true,
    glow: 14,
    main: true,
  });
  if (linkT > 0.25) {
    const ph = (b.frame * 0.011 + 0.5) % 1;
    const pt = cubicPt(loP0, loC1, loC2, loP1, ph);
    drawGlowDot(g, pt[0], pt[1], 6.5, P.purple, {a: loA * Math.sin(ph * Math.PI), glow: 14});
  }

  g.tex(
    `\\textcolor{${P.purple}}{g^{-1}}(\\textcolor{${P.green}}{\\mu}) \\;=\\; \\textcolor{${P.cyan}}{\\eta}`,
    960,
    556,
    42,
    'formula',
    {a: intro * linkT, write: on(b, 'link', 48), glow: 8},
  );
  bilingualAnchor(g, 'Canonical Link', '规范连接函数', 960, 718, intro * linkT, {
    size: 24,
    enColor: P.purple,
    zhColor: P.white,
    weight: 700,
  });

  // --- Bottom CS229 Notation Footnote (via texRow for spotless MathJax g / g^-1) ---
  if (footT > 0.01) {
    g.line([430, 782, 1490, 782], P.axis, 1.2, intro * footT * 0.45);
    texRow(
      g,
      [
        {kind: 'text', value: 'CS229 记号约定：部分统计学教材互换', size: 21, color: P.gloss, role: 'source'},
        {kind: 'tex', latex: `\\textcolor{${P.green}}{g}`, size: 24, role: 'formula'},
        {kind: 'text', value: '与', size: 21, color: P.gloss, role: 'source'},
        {kind: 'tex', latex: `\\textcolor{${P.purple}}{g^{-1}}`, size: 24, role: 'formula'},
        {kind: 'text', value: '，本课程统一保持上图定义', size: 21, color: P.gloss, role: 'source'},
      ],
      960,
      826,
      21,
      {a: intro * footT, gap: 10},
    );
  }
}

// ===========================================================================
// Scene 35 (A4S05): Deriving OLS Linear Regression Automatically from GLM
// ===========================================================================
function draw35DerivingOLS(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const gT = on(b, 'gaussian', 46);
  const s1T = on(b, 'step1', 46);
  const s2T = on(b, 'step2', 46);
  const s3T = on(b, 'step3', 46);
  const s4T = on(b, 'step4', 46);
  const idT = on(b, 'identity', 46);

  // --- LEFT ZONE: Vertical Gaussian GLM Track (using vertical g.zoomRibbon!) + Identity Plot ---
  const trackX = 420;
  const nY1 = 148;
  const nY2 = 278;
  const nY3 = 408;

  // Vertical zoomRibbons linking theta -> eta -> mu (Gaussian cyan track)
  g.zoomRibbon([trackX - 24, trackX + 24, nY1 + 38], [trackX - 28, trackX + 28, nY2 - 38], P.gold, {
    fill2: P.cyan,
    line: P.cyan,
    st: 1.8,
    a: intro * mix(0.25, 0.9, gT),
    fillAlpha: 0.24,
    t: Math.max(0.2, gT),
    glow: 6,
    main: true,
  });
  g.zoomRibbon([trackX - 28, trackX + 28, nY2 + 38], [trackX - 32, trackX + 32, nY3 - 38], P.cyan, {
    fill2: P.lightCyan,
    line: P.lightCyan,
    st: 1.8,
    a: intro * mix(0.25, 0.9, s2T),
    fillAlpha: 0.24,
    t: Math.max(0.2, gT),
    glow: 8,
    main: true,
  });

  // 3 compact track orbs
  drawRing(g, trackX, nY1, 36, P.gold, {st: 2.8, a: intro, glow: 10, main: true});
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, trackX, nY1 - 2, 34, 'formula', {a: intro});
  safeText(g, '模型参数', trackX - 60, nY1, 21, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'right'});

  drawPolygonRing(g, trackX, nY2, 36, 8, Math.PI / 8, P.cyan, {st: 2.8, a: intro * mix(0.4, 1, gT), glow: 10, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\eta}`, trackX, nY2 - 2, 34, 'formula', {a: intro * mix(0.4, 1, gT)});
  safeText(g, '自然参数', trackX - 60, nY2, 21, 'gloss', {color: P.gloss, a: intro * gT * 0.85, align: 'right'});

  drawRing(g, trackX, nY3, 36, P.lightCyan, {st: 3.0, a: intro * mix(0.35, 1, gT), glow: 12, main: true});
  g.tex(`\\textcolor{${P.lightCyan}}{\\mu}`, trackX, nY3 - 2, 34, 'formula', {a: intro * mix(0.35, 1, gT)});
  safeText(g, '高斯均值', trackX - 60, nY3, 21, 'gloss', {color: P.cyan, a: intro * gT * 0.95, align: 'right'});

  // Miniature Gaussian bell glyph to the right of mu orb
  drawMiniBell(g, trackX + 148, nY3 + 22, 132, 62, P.cyan, {a: intro * gT, glow: 10, main: true});
  g.tex(`\\mathcal{N}(\\mu, 1)`, trackX + 148, nY3 - 54, 24, 'formula', {color: P.lightCyan, a: intro * gT});

  // Lower-left: Identity Response 2D Plot g(eta) = eta
  const ax = createAxes2D({
    x0: 170,
    y0: 760,
    x1: 682,
    y1: 528,
    xRange: [-3, 3],
    yRange: [-3, 3],
  });
  const plotA = intro * mix(0.2, 1.0, Math.max(gT * 0.6, s3T));
  drawAxes2D(g, ax, {
    a: plotA,
    xTicks: [-2, 0, 2],
    yTicks: [-2, 0, 2],
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\eta}`, ax.x1 + 36, ax.y0, 26, 'formula', {a: plotA});
  g.tex(`\\textcolor{${P.lightCyan}}{\\mu}`, ax.x0, ax.y1 - 30, 26, 'formula', {a: plotA});

  const lineDraw = Math.max(0.15 * gT, s3T);
  drawCurve2D(g, ax, x => x, {
    color: P.cyan,
    st: 3.8,
    a: plotA,
    t: Math.max(0.06, lineDraw),
    glow: 12,
    main: true,
  });
  if (s3T > 0.35) {
    const probeX = 1.65 * Math.sin(b.frame * 0.018);
    drawProbe2D(g, ax, probeX, probeX, {
      a: plotA * s3T,
      vProgress: 1,
      hProgress: 1,
      color: P.gold,
      glow: 10,
    });
  }
  texWithGloss(g, '恒等响应', `\\textcolor{${P.cyan}}{g(\\eta) = \\eta}`, 426, 488, 24, {
    texSize: 28,
    glossColor: P.gloss,
    a: intro * Math.max(s3T, idT),
  });

  // Subtle vertical stage divider
  g.line([780, 128, 780, 796], P.axis, 1.4, intro * 0.38, false, true);

  // --- RIGHT ZONE: 4-Step Unified Waterfall Derivation ---
  bilingualAnchor(g, 'Gaussian GLM', '高斯广义线性模型', 1315, 118, intro * mix(0.35, 1, gT), {
    size: 26,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });

  const eqX = 852;
  const tagX = 1528;
  const rYs = [228, 356, 484, 612];

  // Row 1: h_theta(x) = E[y | x; theta]
  if (s1T > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{h_{\\theta}(x)} \\;=\\; \\mathbb{E}\\!\\left[\\,y \\mid x;\\,\\textcolor{${P.gold}}{\\theta}\\,\\right]`,
      eqX,
      rYs[0],
      42,
      'formula',
      {a: intro * s1T, align: 'left', write: on(b, 'step1', 46), glow: 6},
    );
    g.line([1335, rYs[0], tagX - 18, rYs[0]], P.green, 1.8, intro * s1T * 0.65, false, true, true);
    drawRing(g, tagX, rYs[0], 18, P.green, {st: 2.2, a: intro * s1T, glow: 8, main: true});
    safeText(g, '2', tagX, rYs[0], 20, 'number', {color: P.green, a: intro * s1T, weight: 700});
    safeText(g, '期望输出假设', tagX + 32, rYs[0], 22, 'gloss', {color: P.gloss, a: intro * s1T, align: 'left'});
  }

  // Row 2: = mu
  if (s2T > 0.01) {
    g.tex(
      `\\phantom{h_{\\theta}(x)} \\;=\\; \\textcolor{${P.lightCyan}}{\\mu}`,
      eqX,
      rYs[1],
      42,
      'formula',
      {a: intro * s2T, align: 'left', write: on(b, 'step2', 44), glow: 6},
    );
    g.line([1135, rYs[1], tagX - 18, rYs[1]], P.lightCyan, 1.8, intro * s2T * 0.65, false, true, true);
    drawGlowDot(g, tagX, rYs[1], 7, P.lightCyan, {a: intro * s2T, glow: 10, main: true});
    safeText(g, '高斯分布均值', tagX + 32, rYs[1], 22, 'gloss', {color: P.lightCyan, a: intro * s2T, align: 'left'});
  }

  // Row 3: = eta
  if (s3T > 0.01) {
    g.tex(
      `\\phantom{h_{\\theta}(x)} \\;=\\; \\textcolor{${P.cyan}}{\\eta}`,
      eqX,
      rYs[2],
      42,
      'formula',
      {a: intro * s3T, align: 'left', write: on(b, 'step3', 44), glow: 8},
    );
    g.line([1135, rYs[2], tagX - 18, rYs[2]], P.cyan, 1.8, intro * s3T * 0.65, false, true, true);
    drawRing(g, tagX, rYs[2], 18, P.cyan, {st: 2.2, a: intro * s3T, glow: 8, main: true});
    safeText(g, '1', tagX, rYs[2], 20, 'number', {color: P.cyan, a: intro * s3T, weight: 700});
    safeText(g, '高斯指数族匹配', tagX + 32, rYs[2], 22, 'gloss', {color: P.cyan, a: intro * s3T, align: 'left'});
  }

  // Row 4: = theta^T x
  if (s4T > 0.01) {
    g.tex(
      `\\phantom{h_{\\theta}(x)} \\;=\\; \\textcolor{${P.gold}}{\\theta}^{\\top}\\textcolor{${P.lightCyan}}{x}`,
      eqX,
      rYs[3],
      44,
      'formula',
      {a: intro * s4T, align: 'left', write: on(b, 'step4', 46), glow: 10},
    );
    g.line([1195, rYs[3], tagX - 18, rYs[3]], P.gold, 1.8, intro * s4T * 0.7, false, true, true);
    drawRing(g, tagX, rYs[3], 18, P.gold, {st: 2.2, a: intro * s4T, glow: 10, main: true});
    safeText(g, '3', tagX, rYs[3], 20, 'number', {color: P.gold, a: intro * s4T, weight: 700});
    safeText(g, '线性设计选择', tagX + 32, rYs[3], 22, 'gloss', {color: P.gold, a: intro * s4T, align: 'left'});
  }

  // Conclusion glow rule + OLS bilingual anchor (aligned symmetrically across right derivation stage)
  if (s4T > 0.35) {
    const conclA = intro * ease((s4T - 0.35) / 0.65);
    g.line([852, 680, 1730, 680], P.gold, 2.4, conclA * 0.85, false, true, false, 10);
    g.tex(
      `\\textcolor{${P.green}}{h_{\\theta}(x)} \\;=\\; \\textcolor{${P.gold}}{\\theta}^{\\top}\\textcolor{${P.lightCyan}}{x}`,
      1315,
      732,
      40,
      'formula',
      {a: conclA, glow: 10},
    );
    bilingualAnchor(g, 'Ordinary Least Squares', '普通最小二乘回归', 1315, 812, intro * idT, {
      size: 25,
      enColor: P.gold,
      zhColor: P.white,
      weight: 700,
    });
  }
}

// ===========================================================================
// Scene 36 (A4S06): Deriving Logistic Regression Automatically from GLM
// ===========================================================================
function draw36DerivingLogistic(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const bernT = on(b, 'bernoulli', 44);
  const s1T = on(b, 'step1', 46);
  const s2T = on(b, 'step2', 46);
  const s3T = on(b, 'step3', 48);
  const s4T = on(b, 'step4', 48);
  const sigDone = on(b, 'sigmoidDone', 46);

  // --- LEFT ZONE: Isomorphic Vertical Bernoulli GLM Track + Live Sigmoid Plot ---
  const trackX = 420;
  const nY1 = 148;
  const nY2 = 278;
  const nY3 = 408;

  g.zoomRibbon([trackX - 24, trackX + 24, nY1 + 38], [trackX - 28, trackX + 28, nY2 - 38], P.gold, {
    fill2: P.cyan,
    line: P.cyan,
    st: 1.8,
    a: intro * mix(0.28, 0.9, bernT),
    fillAlpha: 0.24,
    t: Math.max(0.25, bernT),
    glow: 6,
    main: true,
  });
  g.zoomRibbon([trackX - 28, trackX + 28, nY2 + 38], [trackX - 32, trackX + 32, nY3 - 38], P.purple, {
    fill2: P.green,
    line: P.green,
    st: 2.0,
    a: intro * mix(0.28, 0.92, bernT),
    fillAlpha: 0.26,
    t: Math.max(0.25, bernT),
    glow: 8,
    main: true,
  });

  drawRing(g, trackX, nY1, 36, P.gold, {st: 2.8, a: intro, glow: 10, main: true});
  g.tex(`\\textcolor{${P.gold}}{\\theta}`, trackX, nY1 - 2, 34, 'formula', {a: intro});
  safeText(g, '模型参数', trackX - 60, nY1, 21, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'right'});

  drawPolygonRing(g, trackX, nY2, 36, 8, Math.PI / 8, P.cyan, {st: 2.8, a: intro * mix(0.4, 1, bernT), glow: 10, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\eta}`, trackX, nY2 - 2, 34, 'formula', {a: intro * mix(0.4, 1, bernT)});
  safeText(g, '自然参数', trackX - 60, nY2, 21, 'gloss', {color: P.gloss, a: intro * bernT * 0.85, align: 'right'});

  drawRing(g, trackX, nY3, 36, P.green, {st: 3.0, a: intro * mix(0.35, 1, bernT), glow: 12, main: true});
  g.tex(`\\textcolor{${P.green}}{\\phi}`, trackX, nY3 - 2, 34, 'formula', {a: intro * mix(0.35, 1, bernT)});
  safeText(g, '伯努利概率', trackX - 60, nY3, 21, 'gloss', {color: P.green, a: intro * bernT * 0.95, align: 'right'});

  // Miniature Bernoulli bars oscillating gently with live probe phi
  const probeEta = 2.6 * Math.sin(b.frame * 0.017);
  const livePhi = s3T > 0.3 ? sigmoid(probeEta) : 0.68;
  drawMiniBernoulli(g, trackX + 148, nY3 + 22, 118, 66, livePhi, {a: intro * bernT, glow: 8, main: true});
  g.tex(`\\operatorname{Bern}(\\phi)`, trackX + 148, nY3 - 54, 24, 'formula', {color: P.green, a: intro * bernT});

  // Lower-left: Live 2D Sigmoid Curve g(eta) = 1 / (1 + e^-eta)
  const ax = createAxes2D({
    x0: 170,
    y0: 760,
    x1: 682,
    y1: 528,
    xRange: [-5, 5],
    yRange: [0, 1.08],
  });
  const plotA = intro * mix(0.2, 1.0, Math.max(bernT * 0.55, s3T));
  drawAxes2D(g, ax, {
    a: plotA,
    xTicks: [-4, -2, 0, 2, 4],
    yTicks: [0, 0.5, 1],
    yFmt: v => (v === 0.5 ? '0.5' : String(v)),
    gridAlpha: 0.12,
    axisColor: P.gloss,
    main: true,
  });
  g.tex(`\\textcolor{${P.cyan}}{\\eta}`, ax.x1 + 34, ax.y0, 26, 'formula', {a: plotA});
  g.tex(`\\textcolor{${P.green}}{\\phi}`, ax.x0, ax.y1 - 28, 26, 'formula', {a: plotA});

  // Asymptote lines y=1 and y=0.5
  g.line([ax.x0, ax.py(1), ax.x1, ax.py(1)], P.axis, 1.3, plotA * 0.55, false, false, true);
  g.line([ax.px(0), ax.y0, ax.px(0), ax.py(1)], P.axis, 1.2, plotA * 0.45, false, false, true);

  drawCurve2D(g, ax, x => sigmoid(x), {
    color: P.green,
    st: 4.0,
    a: plotA,
    t: Math.max(0.08, s3T),
    glow: 14,
    main: true,
  });
  // Highlight (0, 0.5) anchor dot
  drawGlowDot(g, ax.px(0), ax.py(0.5), 6.0, P.gold, {a: plotA * s3T, glow: 12});
  if (s3T > 0.35) {
    drawProbe2D(g, ax, probeEta, sigmoid(probeEta), {
      a: plotA * s3T,
      vProgress: 1,
      hProgress: 1,
      color: P.gold,
      glow: 10,
    });
  }
  texWithGloss(g, 'Sigmoid 响应', `\\textcolor{${P.green}}{\\sigma(\\eta)}`, 426, 488, 24, {
    texSize: 28,
    glossColor: P.gloss,
    a: intro * Math.max(s3T, sigDone),
  });

  // Subtle vertical divider
  g.line([780, 128, 780, 796], P.axis, 1.4, intro * 0.38, false, true);

  // --- RIGHT ZONE: Identical 4-Step Waterfall Derivation (Generous Fraction Spacing!) ---
  bilingualAnchor(g, 'Bernoulli GLM', '伯努利广义线性模型', 1315, 118, intro * mix(0.35, 1, bernT), {
    size: 26,
    enColor: P.green,
    zhColor: P.white,
    weight: 700,
  });

  const eqX = 852;
  const tagX = 1528;
  const rYs = [220, 336, 474, 628];

  // Row 1: h_theta(x) = E[y | x; theta]
  if (s1T > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{h_{\\theta}(x)} \\;=\\; \\mathbb{E}\\!\\left[\\,y \\mid x;\\,\\textcolor{${P.gold}}{\\theta}\\,\\right]`,
      eqX,
      rYs[0],
      40,
      'formula',
      {a: intro * s1T, align: 'left', write: on(b, 'step1', 46), glow: 6},
    );
    g.line([1335, rYs[0], tagX - 18, rYs[0]], P.green, 1.8, intro * s1T * 0.65, false, true, true);
    drawRing(g, tagX, rYs[0], 18, P.green, {st: 2.2, a: intro * s1T, glow: 8, main: true});
    safeText(g, '2', tagX, rYs[0], 20, 'number', {color: P.green, a: intro * s1T, weight: 700});
    safeText(g, '期望输出假设', tagX + 32, rYs[0], 22, 'gloss', {color: P.gloss, a: intro * s1T, align: 'left'});
  }

  // Row 2: = phi
  if (s2T > 0.01) {
    g.tex(
      `\\phantom{h_{\\theta}(x)} \\;=\\; \\textcolor{${P.green}}{\\phi}`,
      eqX,
      rYs[1],
      40,
      'formula',
      {a: intro * s2T, align: 'left', write: on(b, 'step2', 44), glow: 6},
    );
    g.line([1135, rYs[1], tagX - 18, rYs[1]], P.green, 1.8, intro * s2T * 0.65, false, true, true);
    drawGlowDot(g, tagX, rYs[1], 7, P.green, {a: intro * s2T, glow: 10, main: true});
    safeText(g, '伯努利概率参数', tagX + 32, rYs[1], 22, 'gloss', {color: P.green, a: intro * s2T, align: 'left'});
  }

  // Row 3: = 1 / (1 + e^-eta)
  if (s3T > 0.01) {
    g.tex(
      `\\phantom{h_{\\theta}(x)} \\;=\\; \\frac{1}{1 + e^{-\\textcolor{${P.cyan}}{\\eta}}}`,
      eqX,
      rYs[2],
      42,
      'formula',
      {a: intro * s3T, align: 'left', write: on(b, 'step3', 48), glow: 8},
    );
    g.line([1260, rYs[2], tagX - 18, rYs[2]], P.purple, 1.8, intro * s3T * 0.7, false, true, true);
    drawRing(g, tagX, rYs[2], 18, P.purple, {st: 2.2, a: intro * s3T, glow: 8, main: true});
    safeText(g, '1', tagX, rYs[2], 20, 'number', {color: P.purple, a: intro * s3T, weight: 700});
    safeText(g, '指数族反向映射', tagX + 32, rYs[2], 22, 'gloss', {color: P.purple, a: intro * s3T, align: 'left'});
  }

  // Row 4: = 1 / (1 + e^(-theta^T x))
  if (s4T > 0.01) {
    g.tex(
      `\\phantom{h_{\\theta}(x)} \\;=\\; \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\theta}^{\\top}\\textcolor{${P.lightCyan}}{x}}}`,
      eqX,
      rYs[3],
      44,
      'formula',
      {a: intro * s4T, align: 'left', write: on(b, 'step4', 48), glow: 10},
    );
    g.line([1310, rYs[3], tagX - 18, rYs[3]], P.gold, 1.8, intro * s4T * 0.75, false, true, true);
    drawRing(g, tagX, rYs[3], 18, P.gold, {st: 2.2, a: intro * s4T, glow: 10, main: true});
    safeText(g, '3', tagX, rYs[3], 20, 'number', {color: P.gold, a: intro * s4T, weight: 700});
    safeText(g, '线性设计选择', tagX + 32, rYs[3], 22, 'gloss', {color: P.gold, a: intro * s4T, align: 'left'});
  }

  // Final radiant confirmation
  if (sigDone > 0.02) {
    g.line([852, 728, 1730, 728], P.green, 2.2, intro * sigDone * 0.7, false, true, false, 8);
    bilingualAnchor(g, 'Logistic Regression Emerges Naturally', '逻辑回归自然涌现', 1315, 782, intro * sigDone, {
      size: 25,
      enColor: P.green,
      zhColor: P.white,
      weight: 700,
    });
  }
}

// ===========================================================================
// Scene 37 (A4S07): Universal GLM Gradient Update Rule (Cathedral Convergence)
// ===========================================================================
function draw37UniversalRule(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const mleT = on(b, 'mle', 48);
  const gradT = on(b, 'gradAscent', 44);
  const triT = on(b, 'triStreams', 48);
  const uniT = on(b, 'universal', 48);
  const swapT = on(b, 'swapH', 42);

  // --- TOP: Maximum Likelihood Objective ---
  g.tex(
    `\\max_{\\textcolor{${P.gold}}{\\theta}} \\;\\sum_{i=1}^{m} \\log p\\!\\left(y^{(i)} \\mid x^{(i)};\\,\\textcolor{${P.gold}}{\\theta}\\right)`,
    960,
    92,
    38,
    'formula',
    {a: intro * mix(0.25, 1.0, mleT), write: on(b, 'mle', 48), glow: 8},
  );
  bilingualAnchor(g, 'Maximum Likelihood Training', '极大似然参数学习', 960, 174, intro * mleT, {
    size: 22,
    enColor: P.gold,
    zhColor: P.gloss,
  });
  g.line([580, 202, 1340, 202], P.axis, 1.4, intro * mleT * 0.42, false, true);

  // --- UPPER-MID: Three Distribution Terminals (Gaussian, Bernoulli, Poisson) ---
  const hubX = 960;
  const hubY = 474;
  const hubR = 58;

  const streams: readonly {
    readonly x: number;
    readonly color: string;
    readonly en: string;
    readonly zh: string;
    readonly latex: string;
    readonly delay: number;
  }[] = [
    {
      x: 340,
      color: P.cyan,
      en: 'Gaussian',
      zh: '高斯',
      latex: `\\textcolor{${P.cyan}}{\\theta^{\\top}x}`,
      delay: 0,
    },
    {
      x: 960,
      color: P.green,
      en: 'Bernoulli',
      zh: '伯努利',
      latex: `\\textcolor{${P.green}}{\\sigma(\\theta^{\\top}x)}`,
      delay: 28,
    },
    {
      x: 1580,
      color: P.purple,
      en: 'Poisson',
      zh: '泊松',
      latex: `\\textcolor{${P.purple}}{e^{\\theta^{\\top}x}}`,
      delay: 56,
    },
  ];

  // Smooth cycling highlight index during swapH phase (pure continuous cosine weights, ZERO hard step!)
  const cyclePhase = swapT > 0 ? (b.frame - 1940) * 0.045 : 0;
  const weights = streams.map((_, i) => {
    const base = 1.0;
    if (swapT <= 0.01) return base;
    const wave = 0.5 + 0.5 * Math.cos(cyclePhase - i * ((Math.PI * 2) / 3));
    return mix(base, 0.35 + 0.65 * wave, swapT);
  });

  streams.forEach((st, i) => {
    const stT = on(b, 'triStreams', 42, st.delay);
    const a = intro * mix(0.18, 1.0, stT) * weights[i];
    const ny = 294;
    const nodeR = 46;

    // Clean borderless distribution node: spacious glowing ring + bilingual label above + hypothesis inside
    bilingualAnchor(g, st.en, st.zh, st.x, 228, a, {
      size: 23,
      enColor: st.color,
      zhColor: P.white,
      weight: 700,
    });
    drawRing(g, st.x, ny, nodeR, st.color, {st: 2.8, a, glow: 12, main: true});
    g.dot(st.x, ny, nodeR - 4, st.color, a * 0.14);
    g.tex(st.latex, st.x, ny - 2, 22, 'formula', {a, glow: 6});

    // Converging luminous bezier curves from each distribution into the Golden Gradient Operator
    const p0: Point = [st.x, ny + nodeR + 4];
    const p1: Point = [hubX + (i - 1) * 32, hubY - hubR - 8];
    const c1: Point = [st.x, 396];
    const c2: Point = [hubX + (i - 1) * 145, 382];
    g.bezier(p0, c1, c2, p1, st.color, {
      st: 3.2,
      a: a * 0.92,
      t: Math.max(0.16, stT),
      arrow: true,
      glow: 10,
      main: true,
    });

    // Traveling glowing light droplet gliding down into the gradient operator
    if (stT > 0.2) {
      const ph = ((b.frame * 0.013 + i * 0.33) % 1);
      const pt = cubicPt(p0, c1, c2, p1, ph);
      drawGlowDot(g, pt[0], pt[1], 5.5, st.color, {
        a: a * Math.sin(ph * Math.PI) * 0.95,
        glow: 12,
      });
    }
  });

  // --- CENTER: Golden Gradient Ascent Operator ---
  const opA = intro * mix(0.22, 1.0, gradT);
  drawGearRing(g, hubX, hubY, hubR, hubR + 12, 12, b.frame * 0.012, P.gold, {
    st: 2.2,
    a: opA * 0.9,
    glow: 12,
    main: true,
  });
  drawRing(g, hubX, hubY, hubR - 6, P.yellow, {st: 2.0, a: opA * 0.7, glow: 8, main: true});
  g.dot(hubX, hubY, hubR - 8, P.bg, opA);
  g.tex(`\\textcolor{${P.gold}}{\\nabla_{\\theta}\\,\\ell}`, hubX, hubY - 2, 34, 'formula', {
    a: opA,
    glow: 10,
  });

  // --- LOWER BEAM: Radiant Vertical Golden Funnel Unveiling Universal Update Rule ---
  const beamA = intro * mix(0.24, 1.0, uniT);
  g.zoomRibbon([hubX - 24, hubX + 24, hubY + hubR + 14], [hubX - 240, hubX + 240, 628], P.gold, {
    fill2: P.green,
    line: P.gold,
    st: 2.0,
    a: beamA * 0.85,
    fillAlpha: 0.2,
    t: Math.max(0.45, uniT),
    glow: 10,
    main: true,
  });

  // --- HERO FULL-WIDTH UNIVERSAL GLM UPDATE RULE ---
  // Crisp glowing underline bracket under h_theta(x^(i)) cycling smoothly cyan / green / purple on swapH
  const eqY = 694;
  if (uniT > 0.2) {
    const wSum = weights[0] + weights[1] + weights[2] || 1;
    streams.forEach((st, i) => {
      const ca = intro * uniT * (weights[i] / wSum) * mix(0.65, 1.0, swapT);
      drawHBracket(g, 1054, 1218, 742, 'down', st.color, {
        a: ca,
        st: 2.6,
        tick: 8,
        glow: 10,
      });
    });
  }

  g.tex(
    `\\textcolor{${P.gold}}{\\theta_{j}} \\;:=\\; \\textcolor{${P.gold}}{\\theta_{j}} \\;+\\; \\alpha \\Big(\\,y^{(i)} - \\textcolor{${P.green}}{h_{\\theta}(x^{(i)})}\\,\\Big) \\textcolor{${P.lightCyan}}{x_{j}^{(i)}}`,
    960,
    eqY,
    48,
    'formula',
    {a: intro * uniT, write: on(b, 'universal', 48), glow: 10},
  );

  // Subtle horizontal golden underline & bottom bilingual anchor
  g.line([430, 772, 1490, 772], P.gold, 1.8, intro * uniT * 0.55, false, true, false, 8);
  const [uOut, uIn] = phaseSwap(swapT);
  bilingualAnchor(g, 'Universal GLM Update Rule', '统一梯度上升更新法则', 960, 822, intro * uniT * uOut, {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });
  bilingualAnchor(g, 'Swap Only the Hypothesis Function', '切换分布只需替换假设函数', 960, 822, intro * uniT * uIn, {
    size: 24,
    enColor: P.green,
    zhColor: P.white,
    weight: 700,
  });
}

// ===========================================================================
// Scene 38 (A4S08): Batch GA vs Newton's Method & Task -> Distribution Router
// ===========================================================================
function draw38BatchNewtonQA(g: Stage, b: Clock): void {
  breatheCam(g, b, {ampScale: 0.004, ampY: 2.0});
  const intro = b.intro(0.5);
  const batchT = on(b, 'batch', 64);
  const newtT = on(b, 'newton', 56);
  const dimT = on(b, 'dimLimit', 42);
  const qa2T = on(b, 'qa2', 44);
  const houseT = on(b, 'house', 42);
  const binT = on(b, 'binary', 42);
  const poissT = on(b, 'poisson', 42);

  // --- LEFT ZONE: Concave Log-Likelihood Contours (Batch GA vs Newton) ---
  bilingualAnchor(g, 'First-Order vs. Newton', '一阶批量梯度 vs. 牛顿法', 515, 96, intro, {
    size: 25,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });

  // Top batch gradient ascent equation
  g.tex(`\\textcolor{${P.cyan}}{\\theta_{j} := \\theta_{j} + \\alpha \\sum_{i=1}^{m}\\big(y^{(i)} - h_{\\theta}(x^{(i)})\\big)x_{j}^{(i)}}`, 515, 162, 27, 'formula', {
    a: intro * mix(0.25, 1.0, on(b, 'batch', 40)),
    write: on(b, 'batch', 46),
  });

  // Elliptical log-likelihood contours centered at OPT_CENTER
  const radii: readonly [number, number][] = [
    [76, 40],
    [146, 76],
    [220, 114],
    [296, 152],
    [372, 190],
  ];
  radii.forEach(([rx, ry], idx) => {
    drawTiltedEllipse(g, OPT_CENTER[0], OPT_CENTER[1], rx, ry, -0.34, P.blue, {
      st: idx === 0 ? 2.0 : 1.4,
      a: intro * (0.48 - idx * 0.06),
      main: true,
    });
  });

  // Optimum star marker theta^*
  drawRing(g, OPT_CENTER[0], OPT_CENTER[1], 13, P.gold, {st: 2.6, a: intro, glow: 14, main: true});
  drawGlowDot(g, OPT_CENTER[0], OPT_CENTER[1], 5, P.white, {a: intro, glow: 8});
  g.tex(`\\textcolor{${P.gold}}{\\theta^*}`, OPT_CENTER[0] + 34, OPT_CENTER[1] - 24, 30, 'formula', {
    a: intro,
    glow: 6,
  });

  // Starting point
  drawGlowDot(g, BATCH_GA_TRAJ[0][0], BATCH_GA_TRAJ[0][1], 6, P.gloss, {a: intro});

  // Batch Gradient Ascent trajectory (12 zigzag steps in cyan)
  const gaPts = prefixPath2D(BATCH_GA_TRAJ, Math.max(0.06, batchT));
  if (gaPts.length >= 2) {
    g.path(gaPts, P.cyan, 3.0, intro * 0.9, true, false, 8);
    const tip = gaPts[gaPts.length - 1];
    drawGlowDot(g, tip[0], tip[1], 5.5, P.cyan, {a: intro * batchT, glow: 10});
  }
  safeText(g, '批量梯度上升 (多步折线)', 228, 632, 21, 'gloss', {
    color: P.cyan,
    a: intro * on(b, 'batch', 36),
    align: 'left',
  });

  // Newton's Method trajectory (3 bold golden leaps!)
  if (newtT > 0.02) {
    const nwPts = prefixPath2D(NEWTON_TRAJ, newtT);
    if (nwPts.length >= 2) {
      g.path(nwPts, P.gold, 4.2, intro * 0.98, true, false, 14);
      // Mark intermediate Newton jumps
      NEWTON_TRAJ.forEach((pt, idx) => {
        const threshold = idx / (NEWTON_TRAJ.length - 1);
        const da = ease((newtT - threshold + 0.08) / 0.16);
        if (da > 0.02) drawGlowDot(g, pt[0], pt[1], 6.5, P.gold, {a: intro * da, glow: 14});
      });
    }
  }

  // Newton equation & dimension rule below contour map
  g.tex(
    `\\textcolor{${P.gold}}{\\theta \\;:=\\; \\theta - H^{-1}\\nabla_{\\theta}\\ell(\\theta)}`,
    515,
    700,
    34,
    'formula',
    {a: intro * newtT, write: on(b, 'newton', 46), glow: 8},
  );
  bilingualAnchor(g, 'Newton · d < Few Thousand', '牛顿法首选 · 维数低于几千', 515, 774, intro * dimT, {
    size: 23,
    enColor: P.gold,
    zhColor: P.yellow,
    weight: 700,
  });

  // --- SUBTLE VERTICAL DIVIDER ---
  g.line([956, 118, 956, 806], P.axis, 1.4, intro * 0.4, false, true);

  // --- RIGHT ZONE: Task Data Type -> Exponential Family Router ---
  const rBaseA = intro * mix(0.24, 1.0, qa2T);
  bilingualAnchor(g, 'Task Picks Family', '数据类型决定指数族', 1422, 96, rBaseA, {
    size: 25,
    enColor: P.lightCyan,
    zhColor: P.white,
    weight: 700,
  });

  const rows: readonly {
    readonly y: number;
    readonly color: string;
    readonly taskZh: string;
    readonly taskEn: string;
    readonly domainTex: string;
    readonly distZh: string;
    readonly distEn: string;
    readonly cueT: number;
    readonly kind: 'gauss' | 'bern' | 'poiss';
  }[] = [
    {
      y: 266,
      color: P.cyan,
      taskZh: '房价回归',
      taskEn: 'Housing',
      domainTex: `\\textcolor{${P.cyan}}{y \\in \\mathbb{R}}`,
      distZh: '高斯分布',
      distEn: 'Gaussian',
      cueT: houseT,
      kind: 'gauss',
    },
    {
      y: 468,
      color: P.green,
      taskZh: '二分类',
      taskEn: 'Binary',
      domainTex: `\\textcolor{${P.green}}{y \\in \\{0, 1\\}}`,
      distZh: '伯努利分布',
      distEn: 'Bernoulli',
      cueT: binT,
      kind: 'bern',
    },
    {
      y: 670,
      color: P.purple,
      taskZh: '访客计数',
      taskEn: 'Counts',
      domainTex: `\\textcolor{${P.purple}}{y \\in \\mathbb{Z}_{\\ge 0}}`,
      distZh: '泊松分布',
      distEn: 'Poisson',
      cueT: poissT,
      kind: 'poiss',
    },
  ];

  rows.forEach(row => {
    const a = intro * mix(0.16, 1.0, Math.max(qa2T * 0.45, row.cueT));
    // Left task text + exact domain LaTeX
    safeText(g, row.taskZh, 1020, row.y - 24, 26, 'anchor', {color: P.white, a, align: 'left', weight: 700});
    safeText(g, row.taskEn, 1142, row.y - 24, 21, 'gloss', {color: P.gloss, a: a * 0.9, align: 'left'});
    g.tex(row.domainTex, 1020, row.y + 24, 28, 'formula', {a, align: 'left'});

    // Glowing horizontal flow arrow
    const arrT = Math.max(0.22, row.cueT);
    g.bezier([1242, row.y], [1305, row.y], [1345, row.y], [1408, row.y], row.color, {
      st: 3.4,
      a,
      t: arrT,
      arrow: true,
      glow: 10,
      main: true,
    });

    // Miniature distribution silhouette glyph
    const gx = 1506;
    if (row.kind === 'gauss') {
      drawMiniBell(g, gx, row.y + 34, 134, 68, row.color, {a, glow: 10, main: true});
    } else if (row.kind === 'bern') {
      drawMiniBernoulli(g, gx, row.y + 34, 118, 68, 0.72, {a, glow: 8, main: true});
    } else {
      drawMiniPoisson(g, gx, row.y + 34, 136, 68, row.color, {a, glow: 8, main: true});
    }

    // Right distribution label
    safeText(g, row.distEn, 1612, row.y - 16, 25, 'anchor', {color: row.color, a, align: 'left', weight: 700});
    safeText(g, row.distZh, 1612, row.y + 22, 22, 'gloss', {color: P.white, a: a * 0.92, align: 'left'});
  });

  bilingualAnchor(g, 'Regression & Classification Unified', '回归与分类统一于 GLM', 1422, 774, intro * poissT, {
    size: 23,
    enColor: P.lightCyan,
    zhColor: P.gloss,
  });
}

// ===========================================================================
// Scene 39 (A4S09): 3D Gaussian GLM Generative Ridge & MLE Reverse Fit (cinema3d.ts)
// ===========================================================================
function draw39Gaussian3D(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const st3dT = on(b, 'stage3d', 46);
  const lineT = on(b, 'meanLine', 48);
  const ridgeT = on(b, 'ridge', 56);
  const dropT = on(b, 'sampleDrop', 190);
  const revT = on(b, 'mleReverse', 54);
  const revSearch = on(b, 'mleReverse', 180, 34);

  // Smooth 3D orbital camera (widescreen 16:9 framing; tilts slightly higher during MLE reverse-fit)
  const orbitU = ease(b.frame / Math.max(1, b.row.frames));
  const yaw = mix(-0.46, -0.30, orbitU);
  const pitch = mix(0.38, 0.52, revT);
  const cam: Cam3D = makeCam3D({
    yaw,
    pitch,
    dist: 7.35,
    scale: 1120,
    cx: 960,
    cy: 468,
    target: [0, 0, 0.36],
  });

  // Base (x, y) grid plane & 3D coordinate axes
  const gridA = intro * mix(0.45, 1.0, st3dT);
  drawGrid3D(g, cam, {
    xRange: [-2.75, 2.75],
    yRange: [-1.85, 1.85],
    z: 0,
    stepX: 0.916,
    stepY: 0.74,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.24 * gridA,
    borderAlpha: 0.68 * gridA,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.75, 2.75],
    yRange: [-1.85, 1.85],
    zRange: [0, 1.52],
    origin: [-2.75, -1.85, 0],
    ticks: 5,
    color: P.gloss,
    a: 0.86 * gridA,
    st: 2.2,
    main: true,
  });

  // 3D Projected Axis Labels (positioned in pure black negative space outside the translucent ridge)
  const pxTip = cam.project([3.02, -1.85, 0]);
  const pyTip = cam.project([-3.12, 2.15, 0]);
  const pzTip = cam.project([-2.75, -1.85, 1.72]);
  if (pxTip.visible) {
    g.tex(`\\textcolor{${P.cyan}}{x}`, clampScreenX(pxTip.x), clampScreenY(pxTip.y), 30, 'formula', {a: gridA});
  }
  if (pyTip.visible) {
    g.tex(`\\textcolor{${P.white}}{y}`, clampScreenX(pyTip.x), clampScreenY(pyTip.y), 30, 'formula', {a: gridA});
  }
  if (pzTip.visible) {
    g.tex(`\\textcolor{${P.lightCyan}}{p(y\\mid x;\\theta)}`, clampScreenX(pzTip.x + 52), clampScreenY(pzTip.y), 25, 'formula', {a: gridA * ridgeT});
  }

  // Current candidate line slope/intercept: steady at true MLE during generative phase,
  // then smoothly oscillates and locks onto true MLE during reverse-fit demonstration!
  const damp = Math.pow(1 - revSearch, 1.7) * Math.sin(revSearch * Math.PI * 2.5);
  const curSlope = GAUSS_TRUE_SLOPE - 0.34 * revT * damp;
  const curIntercept = GAUSS_TRUE_INTERCEPT + 0.34 * revT * damp;

  // Glowing golden mean line y = theta^T x = eta = mu on the base z = 0 plane
  const linePts: Vec3[] = [];
  const lineSteps = 34;
  for (let i = 0; i <= lineSteps; i++) {
    const f = (i / lineSteps) * Math.max(0.08, lineT);
    const x = mix(-2.6, 2.6, f);
    const y = gaussMeanY(x, curSlope, curIntercept);
    if (y >= -1.85 && y <= 1.85) linePts.push([x, y, 0.015]);
  }
  drawCurve3D(g, cam, linePts, P.gold, {st: 4.2, a: intro * mix(0.2, 1.0, lineT), glow: 14, main: true});

  // 3D Translucent Gaussian Density Ridge rising along the mean line
  // During reverse-fit, ridge gracefully dims while scatter stays bright, then softly glows back on lock!
  const ridgePresence = ridgeT * mix(1.0, mix(0.18, 0.42, ease((revSearch - 0.65) / 0.35)), revT);
  if (ridgePresence > 0.02) {
    drawSurface3D(
      g,
      cam,
      (u, v) => gaussDensityZ(u, v, curSlope, curIntercept) * ridgeT,
      [-2.58, 2.58],
      [-1.82, 1.82],
      {
        nu: 32,
        nv: 26,
        color: P.cyan,
        color2: P.green,
        wireColor: P.lightCyan,
        wireSt: 0.52,
        a: intro * ridgePresence * 0.72,
        shadeStrength: 0.44,
        yMaxScreen: 860,
        opacityFn: (_u, _v, z, shade) => {
          const zNorm = clamp(z / 1.32);
          if (zNorm < 0.045) return 0;
          return intro * ridgePresence * 0.66 * Math.pow(zNorm, 0.62) * shade;
        },
        main: true,
      },
    );

    // 5 luminous cross-section Gaussian bell slices perpendicular to x
    GAUSS_SLICE_XS.forEach((sx, idx) => {
      const slT = on(b, 'ridge', 40, idx * 14);
      if (slT <= 0.02) return;
      const bellPts: Vec3[] = [];
      for (let j = 0; j <= 36; j++) {
        const y = mix(-1.82, 1.82, j / 36);
        const z = gaussDensityZ(sx, y, curSlope, curIntercept) * slT;
        if (z > 0.018) bellPts.push([sx, y, z]);
      }
      drawCurve3D(g, cam, bellPts, idx === 2 ? P.gold : P.lightCyan, {
        st: idx === 2 ? 2.8 : 2.1,
        a: intro * ridgePresence * slT * 0.92,
        glow: idx === 2 ? 12 : 6,
      });
    });

    // Glowing crest spine along peak of the ridge (y = mu(x))
    const crestPts: Vec3[] = [];
    for (let i = 0; i <= 34; i++) {
      const x = mix(-2.58, 2.58, i / 34);
      const y = gaussMeanY(x, curSlope, curIntercept);
      if (y >= -1.82 && y <= 1.82) crestPts.push([x, y, 1.32 * ridgeT]);
    }
    drawCurve3D(g, cam, crestPts, P.green, {st: 2.8, a: intro * ridgePresence * 0.9, glow: 10});
  }

  // Falling luminous data particles from Gaussian bells down onto z = 0 scatter plane
  if (dropT > 0.01) {
    GAUSS_SAMPLES_3D.forEach(pt => {
      const localT = clamp((dropT - pt.delay * 0.72) / 0.28);
      if (localT <= 0.005) return;
      const zPeak = gaussDensityZ(pt.x, pt.y, GAUSS_TRUE_SLOPE, GAUSS_TRUE_INTERCEPT);
      const curZ = mix(zPeak, 0.02, ease(localT));
      const pTop = cam.project([pt.x, pt.y, zPeak]);
      const pCur = cam.project([pt.x, pt.y, curZ]);
      const pBase = cam.project([pt.x, pt.y, 0.02]);

      // Vertical drop trail during descent
      if (localT < 0.95 && pTop.visible && pCur.visible) {
        g.line([pTop.x, pTop.y, pCur.x, pCur.y], P.lightCyan, 1.6, intro * (1 - localT) * 0.75, false, false, true);
      }
      // During MLE reverse-fit, show glowing residual stems between scatter point & candidate line
      if (revT > 0.1 && pBase.visible) {
        const yHat = gaussMeanY(pt.x, curSlope, curIntercept);
        const pHat = cam.project([pt.x, yHat, 0.02]);
        if (pHat.visible) {
          g.line([pBase.x, pBase.y, pHat.x, pHat.y], P.coral, 1.6, intro * revT * 0.65, false, false, true);
        }
      }
      if (pCur.visible) {
        drawGlowDot(g, pCur.x, pCur.y, localT >= 0.95 ? 6.2 : 5.2, P.gold, {
          a: intro * Math.min(1, localT * 2.5),
          glow: 12,
          core: P.white,
        });
      }
    });
  }

  // Top floating unified equation with mutually exclusive phaseSwap at mleReverse
  const [eqOut, eqIn] = phaseSwap(revT);
  if (eqOut > 0.01) {
    g.tex(`\\textcolor{${P.white}}{y \\mid x;\\theta} \\;\\sim\\; \\mathcal{N}\\!\\big(\\,\\textcolor{${P.gold}}{\\mu = \\eta = \\theta^{\\top}x},\\;\\sigma^{2} = 1\\,\\big)`, 960, 96, 38, 'formula', {
      a: intro * mix(0.25, 1.0, lineT) * eqOut,
      write: on(b, 'meanLine', 46),
      glow: 8,
    });
  }
  if (eqIn > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\hat{\\theta}_{\\mathrm{MLE}}} \\;=\\; \\arg\\max_{\\textcolor{${P.gold}}{\\theta}} \\;\\prod_{i=1}^{m} \\mathcal{N}\\!\\big(\\,y^{(i)};\\,\\textcolor{${P.gold}}{\\theta^{\\top}x^{(i)}},\\;1\\,\\big)`,
      960,
      96,
      36,
      'formula',
      {a: intro * eqIn, glow: 8},
    );
  }

  // Clean bottom bilingual anchors (strictly mutually exclusive via phaseSwap)
  bilingualAnchor(g, 'Unit-Variance Gaussian Ridge', '单位方差三维高斯密度脊', 960, 826, intro * ridgeT * eqOut, {
    size: 24,
    enColor: P.cyan,
    zhColor: P.white,
    weight: 700,
  });
  bilingualAnchor(g, 'MLE Reverse Fit from Scatter', '仅凭散点极大似然反推斜线', 960, 826, intro * eqIn, {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });
}

// ===========================================================================
// Scene 40 (A4S10): 3D Bernoulli GLM Sigmoid Probability Wall & Coin Sampling
// ===========================================================================
function draw40Bernoulli3D(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const etaT = on(b, 'etaLine', 44);
  const wallT = on(b, 'sigmoidWall', 54);
  const halfT = on(b, 'halfPoint', 42);
  const coinT = on(b, 'coins', 52);
  const sampT = on(b, 'sample01', 150);
  const recT = on(b, 'mleRecover', 48);
  const recSearch = on(b, 'mleRecover', 170, 28);

  // Smooth cinematic 3D orbit (widescreen 16:9 framing)
  const orbitU = ease(b.frame / Math.max(1, b.row.frames));
  const yaw = mix(-0.44, -0.28, orbitU);
  const pitch = mix(0.36, 0.44, orbitU);
  const cam: Cam3D = makeCam3D({
    yaw,
    pitch,
    dist: 7.35,
    scale: 1120,
    cx: 960,
    cy: 472,
    target: [0, 0, 0.44],
  });

  // Base plane grid & 3D axes
  drawGrid3D(g, cam, {
    xRange: [-2.75, 2.75],
    yRange: [-1.28, 1.28],
    z: 0,
    stepX: 0.916,
    stepY: 0.64,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.22 * intro,
    borderAlpha: 0.65 * intro,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.75, 2.75],
    yRange: [-1.28, 1.28],
    zRange: [0, 1.48],
    origin: [-2.75, -1.28, 0],
    ticks: 5,
    color: P.gloss,
    a: 0.84 * intro,
    st: 2.1,
    main: true,
  });

  // Projected 3D axis labels
  const pxEnd = cam.project([2.98, -1.28, 0]);
  const pzEnd = cam.project([-2.75, -1.28, 1.66]);
  if (pxEnd.visible) {
    g.tex(`\\textcolor{${P.cyan}}{x}`, clampScreenX(pxEnd.x), clampScreenY(pxEnd.y), 30, 'formula', {a: intro});
  }
  if (pzEnd.visible) {
    g.tex(`\\textcolor{${P.green}}{\\phi(x)}`, clampScreenX(pzEnd.x + 28), clampScreenY(pzEnd.y), 26, 'formula', {a: intro * wallT});
  }

  // Class y=1 (green back rail) and y=0 (coral front rail)
  drawCurve3D(g, cam, [[-2.68, BERN_TRACK_Y1, 0.01], [2.68, BERN_TRACK_Y1, 0.01]], P.green, {
    st: 2.2,
    a: intro * 0.65,
    dashed: true,
  });
  drawCurve3D(g, cam, [[-2.68, BERN_TRACK_Y0, 0.01], [2.68, BERN_TRACK_Y0, 0.01]], P.coral, {
    st: 2.2,
    a: intro * 0.65,
    dashed: true,
  });
  const py1Lbl = cam.project([3.32, BERN_TRACK_Y1, 0.04]);
  const py0Lbl = cam.project([2.92, BERN_TRACK_Y0, 0.04]);
  if (py1Lbl.visible) {
    g.tex(`\\textcolor{${P.green}}{y = 1}`, clampScreenX(py1Lbl.x + 12), clampScreenY(py1Lbl.y), 24, 'formula', {a: intro * 0.92});
  }
  if (py0Lbl.visible) {
    g.tex(`\\textcolor{${P.coral}}{y = 0}`, clampScreenX(py0Lbl.x + 12), clampScreenY(py0Lbl.y), 24, 'formula', {a: intro * 0.92});
  }

  // Central eta = theta^T x linear axis spine along y = 0
  drawCurve3D(g, cam, [[-2.68, 0, 0.015], [mix(-2.68, 2.68, Math.max(0.15, etaT)), 0, 0.015]], P.gold, {
    st: 3.4,
    a: intro * mix(0.3, 1.0, etaT),
    glow: 10,
    main: true,
  });

  // Candidate Sigmoid parameters (sweeps smoothly during MLE recovery, then locks to true MLE)
  const damp = Math.pow(1 - recSearch, 1.7) * Math.sin(recSearch * Math.PI * 2.5);
  const curCenter = BERN_TRUE_CENTER + 0.92 * recT * damp;
  const curSlope = BERN_TRUE_SLOPE * (1 - 0.35 * recT * Math.abs(damp));

  // Luminous 3D Sigmoid Probability Curtain Wall along y = 0
  if (wallT > 0.02) {
    drawSurface3D(
      g,
      cam,
      (u, v): Vec3 => [u, 0, v * wallT * BERN_Z_SCALE * bernPhi(u, curSlope, curCenter)],
      [-2.64, 2.64],
      [0, 1],
      {
        nu: 38,
        nv: 12,
        color: P.green,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: intro * wallT * 0.72,
        shadeStrength: 0.36,
        yMaxScreen: 860,
        opacityFn: (_u, v, _z, shade) => intro * wallT * (0.28 + 0.52 * v) * shade,
        main: true,
      },
    );

    // Radiant top Sigmoid ridge curve
    const sigPts: Vec3[] = [];
    for (let i = 0; i <= 50; i++) {
      const x = mix(-2.64, 2.64, i / 50);
      sigPts.push([x, 0, wallT * BERN_Z_SCALE * bernPhi(x, curSlope, curCenter)]);
    }
    drawCurve3D(g, cam, sigPts, P.green, {st: 4.2, a: intro * wallT, glow: 14, main: true});
  }

  // Highlighted decision crossing eta = 0 -> phi = 0.5
  if (halfT > 0.02) {
    const zHalf = BERN_Z_SCALE * 0.5;
    drawCurve3D(g, cam, [[curCenter, 0, 0], [curCenter, 0, zHalf]], P.gold, {
      st: 3.0,
      a: intro * halfT,
      dashed: true,
      glow: 10,
    });
    // Decision slice across base plane y in [-1.05, 1.05]
    drawCurve3D(g, cam, [[curCenter, -1.05, 0.02], [curCenter, 1.05, 0.02]], P.gold, {
      st: 2.6,
      a: intro * Math.max(halfT * 0.65, recT),
      glow: 10,
    });
    const pHalf = cam.project([curCenter, 0, zHalf]);
    if (pHalf.visible) {
      const lblX = clampScreenX(pHalf.x - 160);
      const lblY = clampScreenY(pHalf.y - 165);
      drawGlowDot(g, pHalf.x, pHalf.y, 7.5, P.gold, {a: intro * halfT, glow: 16, core: P.white});
      g.bezier([lblX + 54, lblY + 26], [lblX + 108, lblY + 62], [pHalf.x - 24, pHalf.y - 46], [pHalf.x - 8, pHalf.y - 12], P.gold, {
        st: 2.0,
        a: intro * halfT * (1 - recT * 0.55) * 0.85,
        arrow: true,
        glow: 6,
      });
      g.tex(`\\textcolor{${P.gold}}{\\eta = 0 \\;\\to\\; \\phi = 0.5}`, lblX, lblY, 26, 'formula', {
        a: intro * halfT * (1 - recT * 0.55),
        glow: 8,
      });
    }
  }

  // Local Bernoulli Twin-Bars at 5 discrete stations: P(y=1)=phi (green) and P(y=0)=1-phi (coral)
  const barVis = coinT * mix(1.0, 0.35, recT);
  if (barVis > 0.02) {
    BERN_STATION_XS.forEach((sx, idx) => {
      const stT = on(b, 'coins', 36, idx * 14);
      if (stT <= 0.01) return;
      const phi = bernPhi(sx, curSlope, curCenter);
      const h1 = BERN_Z_SCALE * phi * stT;
      const h0 = BERN_Z_SCALE * (1 - phi) * stT;
      draw3DColumn(g, cam, sx, BERN_TRACK_Y1, 0, h1, 0.075, P.green, P.cyan, {
        a: intro * barVis * stT * 0.9,
        glow: 8,
        main: true,
      });
      draw3DColumn(g, cam, sx, BERN_TRACK_Y0, 0, h0, 0.075, P.coral, P.orange, {
        a: intro * barVis * stT * 0.9,
        glow: 8,
        main: true,
      });
    });
  }

  // Sampled 0/1 training observations along the two class tracks
  if (sampT > 0.01) {
    BERN_SAMPLES_3D.forEach(sp => {
      const lt = clamp((sampT - sp.delay * 0.7) / 0.3);
      if (lt <= 0.01) return;
      const ty = (sp.label === 1 ? BERN_TRACK_Y1 : BERN_TRACK_Y0) + sp.yJitter;
      const pr = cam.project([sp.x, ty, 0.035]);
      if (!pr.visible) return;
      const sa = intro * ease(lt);
      if (sp.label === 1) {
        drawGlowDot(g, pr.x, pr.y, 7.2, P.green, {a: sa, glow: 12, core: P.white});
      } else {
        drawRing(g, pr.x, pr.y, 7.2, P.coral, {st: 3.0, a: sa, glow: 12});
      }
    });
  }

  // Top floating unified equation (strictly mutually exclusive phaseSwap at mleRecover)
  const [eqOut, eqIn] = phaseSwap(recT);
  if (eqOut > 0.01) {
    g.tex(
      `\\textcolor{${P.green}}{\\phi(x)} \\;=\\; \\frac{1}{1 + e^{-\\textcolor{${P.gold}}{\\theta}^{\\top}\\textcolor{${P.cyan}}{x}}}, \\qquad y \\mid x \\;\\sim\\; \\operatorname{Bernoulli}\\!\\big(\\textcolor{${P.green}}{\\phi(x)}\\big)`,
      960,
      98,
      36,
      'formula',
      {a: intro * mix(0.25, 1.0, wallT) * eqOut, write: on(b, 'sigmoidWall', 48), glow: 8},
    );
  }
  if (eqIn > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{\\hat{\\theta}_{\\mathrm{MLE}}} \\;=\\; \\arg\\max_{\\textcolor{${P.gold}}{\\theta}} \\;\\prod_{i=1}^{m} \\textcolor{${P.green}}{\\phi(x^{(i)})}^{y^{(i)}} \\big(1 - \\textcolor{${P.green}}{\\phi(x^{(i)})}\\big)^{1 - y^{(i)}}`,
      960,
      98,
      34,
      'formula',
      {a: intro * eqIn, glow: 8},
    );
  }

  // Clean bottom bilingual anchors (strictly mutually exclusive via phaseSwap)
  bilingualAnchor(g, 'Sigmoid Wall & Local Bernoulli Coins', 'Sigmoid 概率幕墙与局部伯努利硬币', 960, 826, intro * wallT * eqOut, {
    size: 24,
    enColor: P.green,
    zhColor: P.white,
    weight: 700,
  });
  bilingualAnchor(g, 'MLE Recovers Decision Boundary', '极大似然反推最优决策边界', 960, 826, intro * eqIn, {
    size: 24,
    enColor: P.gold,
    zhColor: P.white,
    weight: 700,
  });
}

function clampScreenX(x: number): number {
  return Math.max(96, Math.min(1824, x));
}
function clampScreenY(y: number): number {
  return Math.max(150, Math.min(820, y));
}

// ===========================================================================
// Act 4 Scene Registry
// ===========================================================================
const scenes: Record<string, Draw> = {
  l04_31_glm_store_visitors_motivation: draw31StoreVisitors,
  l04_32_three_glm_assumptions: draw32ThreeAssumptions,
  l04_33_three_parameter_spaces: draw33ThreeParameterSpaces,
  l04_34_response_and_link_functions: draw34ResponseAndLink,
  l04_35_deriving_ols_from_glm: draw35DerivingOLS,
  l04_36_deriving_logistic_from_glm: draw36DerivingLogistic,
  l04_37_glm_training_universal_rule: draw37UniversalRule,
  l04_38_batch_gd_and_newton_qa: draw38BatchNewtonQA,
  l04_39_visualizing_glm_regression_3d: draw39Gaussian3D,
  l04_40_visualizing_glm_classification_3d: draw40Bernoulli3D,
};

export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
