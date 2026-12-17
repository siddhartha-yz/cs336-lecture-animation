import {
  Clock,
  PALETTE as P,
  PAPER_INK as INK,
  Stage,
  clamp,
  createAxes2D,
  drawAxes2D,
  drawAxes3D,
  drawBrace,
  drawCalloutArc,
  drawCurve2D,
  drawCurve3D,
  drawGlowDot,
  drawGrid3D,
  drawProbe2D,
  drawRing,
  drawSurface3D,
  ease,
  makeCam3D,
  mix,
  on,
  phaseSwap,
  safeText,
  type Axes2D,
  type Point,
  type Shot,
  type Table,
  type Vec3,
} from '../../../../core';

type Draw = (g: Stage, b: Clock, row: Shot, table: Table) => void;

// ---------------------------------------------------------------------------
// Pure Mathematical & Geometric Helpers (ZERO g.rect calls!)
// ---------------------------------------------------------------------------

function gauss(x: number, mu: number, sd: number): number {
  const z = (x - mu) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

function erfApprox(x: number): number {
  const s = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return s * (1 - poly * Math.exp(-ax * ax));
}

function fillUnderCurve(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  color: string,
  fillAlpha: number,
  a: number,
  steps = 64,
  fill2?: string,
): void {
  if (a <= 0.01 || fillAlpha <= 0.005 || xMax <= xMin) return;
  const pts: Point[] = [[ax.px(xMin), ax.py(ax.yRange[0])]];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xMax, i / steps);
    const yv = Math.max(ax.yRange[0], Math.min(ax.yRange[1], fn(xv)));
    pts.push([ax.px(xv), ax.py(yv)]);
  }
  pts.push([ax.px(xMax), ax.py(ax.yRange[0])]);
  g.poly(pts, {fill: color, fill2, fillAlpha, a, st: 0, main: false});
}

function drawPhysicalRod(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  color: string,
  a: number,
  {thickness = 10, glow = 10, dashed = false}: {thickness?: number; glow?: number; dashed?: boolean} = {},
): void {
  if (a <= 0.01 || x1 - x0 < 2) return;
  if (!dashed) {
    // Soft outer glowing halo around cylindrical stick
    g.line([x0, y, x1, y], color, thickness * 1.9, a * 0.16, false, false, false, glow);
    // Solid body
    g.line([x0, y, x1, y], color, thickness, a * 0.92, false, true, false, glow * 0.6);
    // Crisp top specular filament
    g.line([x0 + 3, y - thickness * 0.22, x1 - 3, y - thickness * 0.22], P.white, 2.0, a * 0.45, false, false, false, 0);
  } else {
    g.line([x0, y, x1, y], color, thickness * 0.55, a * 0.52, false, false, true, 0);
  }
  // Vertical end-cap ticks
  const cap = thickness * 1.15;
  g.line([x0, y - cap, x0, y + cap], color, 2.4, a * 0.92, false, false, false, 0);
  g.line([x1, y - cap, x1, y + cap], color, 2.4, a * 0.92, false, false, false, 0);
}

// Smooth strictly monotonic elastic transform h: [0, 1] -> [0, 1] for s47
// Stretches left (|h'| > 1 near x = 0.20) and compresses right (|h'| < 1 near x = 0.78)
const ELASTIC_EPS = 0.06;
const ELASTIC_POW = 0.46;
const ELASTIC_A = Math.pow(ELASTIC_EPS, ELASTIC_POW);
const ELASTIC_B = Math.pow(1 + ELASTIC_EPS, ELASTIC_POW);
const ELASTIC_SPAN = ELASTIC_B - ELASTIC_A;

function elasticG(x: number): number {
  const u = clamp(x);
  return (Math.pow(u + ELASTIC_EPS, ELASTIC_POW) - ELASTIC_A) / ELASTIC_SPAN;
}

function elasticGPrime(x: number): number {
  const u = clamp(x);
  return (ELASTIC_POW * Math.pow(u + ELASTIC_EPS, ELASTIC_POW - 1)) / ELASTIC_SPAN;
}

function elasticGInv(y: number): number {
  const v = clamp(y);
  const val = ELASTIC_A + v * ELASTIC_SPAN;
  return clamp(Math.pow(val, 1 / ELASTIC_POW) - ELASTIC_EPS);
}

function sourcePdfS47(x: number): number {
  // Smooth bell supported nicely inside [0, 1] with ample mass at both x=0.22 and x=0.76
  return 0.55 * gauss(x, 0.34, 0.16) + 0.45 * gauss(x, 0.68, 0.15);
}

function targetPdfS47(y: number): number {
  const x = elasticGInv(y);
  return sourcePdfS47(x) / elasticGPrime(x);
}

// ---------------------------------------------------------------------------
// Scene 41: Tsitsiklis's 3D Broken-Stick Hyperbolic Surface (cinema3d.ts)
// ---------------------------------------------------------------------------

function drawS41StickJointTriangle(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tFirst = on(b, 'firstBreak', 56);
  const tSecond = on(b, 'secondBreak', 56);
  const tMult = on(b, 'multiply', 56);
  const tTri = on(b, 'triangle', 56);
  const tSurf = on(b, 'surface3d', 72);
  const tRidge = on(b, 'ridge', 96);

  // Smooth deterministic 3D camera transition (zero idle sinusoidal drift!)
  const camYaw = mix(-0.92, -0.58, ease(tSurf));
  const camPitch = mix(0.64, 0.43, ease(tSurf));
  const cam = makeCam3D({
    cx: 655,
    cy: 565,
    scale: 840,
    dist: 5.7,
    yaw: camYaw,
    pitch: camPitch,
  });

  // Coordinate map: (x, y) in [0, 1]^2 -> world [-1.15, 1.15]^2
  const toU = (x: number) => (x - 0.5) * 2.3;
  const toV = (y: number) => (y - 0.5) * 2.3;
  const zHeight = (x: number) => Math.min(2.25, 0.25 / Math.max(0.095, x));

  // Base 3D grid & axes
  drawGrid3D(g, cam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.15, 1.15],
    z: 0,
    stepX: 0.46,
    stepY: 0.46,
    color: P.axis,
    borderColor: P.gloss,
    a: intro * 0.24,
    borderAlpha: intro * 0.55,
  });
  drawAxes3D(g, cam, {
    xRange: [-1.15, 1.15],
    yRange: [-1.15, 1.15],
    zRange: [0, 2.35],
    origin: [-1.15, -1.15, 0],
    ticks: 4,
    color: P.white,
    a: intro * 0.88,
    main: true,
  });

  // Projected 3D axis labels (strictly non-overlapping, safe bounds)
  const pX = cam.project([1.42, -1.22, 0]);
  const pY = cam.project([-1.25, 1.44, 0]);
  const pZ = cam.project([-1.15, -1.15, 2.58]);
  g.tex(`\\textcolor{${P.cyan}}{x}`, pX.x, pX.y, 26, 'formula', {a: intro * 0.92});
  g.tex(`\\textcolor{${P.gold}}{y}`, pY.x, pY.y, 26, 'formula', {a: intro * 0.92});
  g.tex(`\\textcolor{${P.lightCyan}}{f_{X,Y}}`, pZ.x, pZ.y, 24, 'formula', {a: intro * 0.92});

  // Active lower triangular domain 0 <= y <= x <= l vs dead upper region y > x
  const triA = clamp(tSecond * 0.55 + tTri * 0.45);
  if (triA > 0.01) {
    const c00 = cam.project([toU(0), toV(0), 0.005]);
    const c10 = cam.project([toU(1), toV(0), 0.005]);
    const c11 = cam.project([toU(1), toV(1), 0.005]);
    const c01 = cam.project([toU(0), toV(1), 0.005]);

    // Lower active triangle shaded cyan
    g.poly(
      [
        [c00.x, c00.y],
        [c10.x, c10.y],
        [c11.x, c11.y],
      ],
      {fill: P.cyan, fillAlpha: 0.22 * triA, line: P.cyan, st: 2.2, a: triA * 0.92, main: true},
    );
    // Faint zero upper triangle outline
    g.poly(
      [
        [c00.x, c00.y],
        [c11.x, c11.y],
        [c01.x, c01.y],
      ],
      {fill: P.axis, fillAlpha: 0.06 * tTri, a: tTri * 0.7, st: 0, main: false},
    );

    // Glowing diagonal y = x
    drawCurve3D(
      g,
      cam,
      [
        [toU(0), toV(0), 0.012],
        [toU(1), toV(1), 0.012],
      ],
      P.gold,
      {st: 3.0, a: triA * 0.95, glow: 8},
    );

    // Zero region anchor on upper triangle
    if (tTri > 0.05) {
      const pDead = cam.project([toU(0.24), toV(0.78), 0.04]);
      g.tex(`f_{X,Y} = 0`, pDead.x, pDead.y, 22, 'formula', {color: P.gloss, a: tTri * 0.78});
    }
  }

  // Sweeping conditional slice at X = x (slides from x = 0.70 down toward x = 0.16 as ridge rises!)
  const curX = mix(0.68, 0.16, ease(tRidge));
  if (tSecond > 0.02) {
    const sliceH = zHeight(curX) * mix(0.42, 1.0, ease(tSurf));
    const s0 = cam.project([toU(curX), toV(0), 0]);
    const s1 = cam.project([toU(curX), toV(curX), 0]);
    const s2 = cam.project([toU(curX), toV(curX), sliceH]);
    const s3 = cam.project([toU(curX), toV(0), sliceH]);
    g.poly(
      [
        [s0.x, s0.y],
        [s1.x, s1.y],
        [s2.x, s2.y],
        [s3.x, s3.y],
      ],
      {fill: P.gold, fillAlpha: 0.24 * tSecond, line: P.gold, st: 2.2, a: tSecond * 0.9, main: false},
    );
  }

  // 3D Hyperbolic Surface f_{X,Y}(x,y) = 1/(lx) parameterized cleanly over the triangle 0 <= y <= x <= l
  if (tSurf > 0.01) {
    const rise = ease(tSurf);
    drawSurface3D(
      g,
      cam,
      (s: number, t: number): Vec3 => {
        const x = s;
        const y = t * s;
        return [toU(x), toV(y), zHeight(x) * rise];
      },
      [0.105, 1.0],
      [0.0, 1.0],
      {
        nu: 20,
        nv: 14,
        color: P.cyan,
        color2: P.gold,
        wireColor: P.lightCyan,
        wireSt: 0.85,
        a: rise * 0.72,
        yMaxScreen: 860,
        main: true,
      },
    );

    // Gleaming hyperbolic ridge edges along y = 0 and y = x
    const edge0: Vec3[] = [];
    const edgeDiag: Vec3[] = [];
    for (let i = 0; i <= 32; i++) {
      const s = mix(0.105, 1.0, i / 32);
      const z = zHeight(s) * rise + 0.02;
      edge0.push([toU(s), toV(0), z]);
      edgeDiag.push([toU(s), toV(s), z]);
    }
    drawCurve3D(g, cam, edge0, P.gold, {st: 3.2, a: rise * 0.95, glow: 10});
    drawCurve3D(g, cam, edgeDiag, P.coral, {st: 3.2, a: rise * 0.92, glow: 10});

    // Ridge climax glow line along x -> 0^+
    if (tRidge > 0.05) {
      const crest: Vec3[] = [
        [toU(0.105), toV(0), zHeight(0.105) * rise + 0.03],
        [toU(0.105), toV(0.105), zHeight(0.105) * rise + 0.03],
      ];
      drawCurve3D(g, cam, crest, P.yellow, {st: 4.5, a: tRidge * 0.96, glow: 14});
    }
  }

  // Top-left concise anchor (pure English, <= 3 words)
  safeText(g, 'Broken Stick Joint PDF', 100, 86, 28, 'anchor', {
    color: P.gold,
    a: intro,
    align: 'left',
    weight: 700,
  });

  // Right Column (x = 1230..1830): Live Mini Stick + Multiplication Rule Derivation
  const rx0 = 1260;
  const rx1 = 1790;
  const rodY = 148;
  const xBreakPx = mix(rx0, rx1, curX);
  const yBreakPx = mix(rx0, xBreakPx, 0.56);

  if (intro > 0.01) {
    drawPhysicalRod(g, rx0, rx1, rodY, P.cyan, intro * 0.5, {thickness: 8, glow: 6});
    if (tFirst > 0.01) {
      drawPhysicalRod(g, rx0, xBreakPx, rodY, P.cyan, tFirst, {thickness: 9, glow: 10});
      drawGlowDot(g, xBreakPx, rodY, 7, P.cyan, {a: tFirst, glow: 12});
      g.tex(`X`, xBreakPx, rodY - 34, 24, 'formula', {color: P.cyan, a: tFirst});
    }
    if (tSecond > 0.01) {
      drawPhysicalRod(g, rx0, yBreakPx, rodY, P.gold, tSecond, {thickness: 9, glow: 12});
      drawGlowDot(g, yBreakPx, rodY, 7, P.gold, {a: tSecond, glow: 14});
      g.tex(`Y`, yBreakPx, rodY - 34, 24, 'formula', {color: P.gold, a: tSecond});
    }
    drawBrace(g, rx0, rx1, rodY + 18, {dir: 'down', depth: 14, color: P.gloss, a: intro * 0.7, glow: 0});
    g.tex(`l`, (rx0 + rx1) * 0.5, rodY + 54, 24, 'formula', {color: P.gloss, a: intro * 0.85});
  }

  // Right-side formula tower (wide vertical spacing -> 0 overlap guaranteed!)
  const fCx = 1525;
  if (tFirst > 0.01) {
    safeText(g, 'First Break', fCx, 266, 22, 'gloss', {color: P.cyan, a: tFirst, weight: 700});
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)} = \\frac{1}{l}`, fCx, 330, 36, 'formula', {
      a: clamp(tFirst * 1.4),
      write: tFirst,
      glow: 6,
    });
  }

  if (tSecond > 0.01) {
    safeText(g, 'Second Break Given X', fCx, 412, 22, 'gloss', {color: P.gold, a: tSecond, weight: 700});
    g.tex(`\\textcolor{${P.gold}}{f_{Y\\mid X}(y\\mid x)} = \\frac{1}{x}`, fCx, 476, 36, 'formula', {
      a: clamp(tSecond * 1.4),
      write: tSecond,
      glow: 6,
    });
  }

  if (tMult > 0.01) {
    g.line([1310, 534, 1740, 534], P.axis, 1.6, tMult * 0.75, false, false, false, 0);
    g.tex(
      `\\textcolor{${P.lightCyan}}{f_{X,Y}(x,y)} = \\frac{1}{\\textcolor{${P.cyan}}{l}\\,\\textcolor{${P.gold}}{x}}`,
      fCx,
      610,
      44,
      'formula',
      {a: clamp(tMult * 1.4), write: tMult, glow: 10},
    );
  }

  if (tTri > 0.01) {
    g.tex(`0 \\le \\textcolor{${P.gold}}{y} \\le \\textcolor{${P.cyan}}{x} \\le l`, fCx, 704, 30, 'formula', {
      color: P.white,
      a: tTri,
      glow: 4,
    });
  }

  if (tRidge > 0.05) {
    g.tex(`x \\to 0^{+} \\;\\Longrightarrow\\; f_{X,Y} \\to \\infty`, fCx, 790, 28, 'formula', {
      color: P.coral,
      a: clamp(tRidge * 1.4),
      write: tRidge,
      glow: 8,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 42: Question Hold — E[Y] and Shape After Two Breaks (kind: "question")
// CRITICAL: Keep (880..1040, 770..885) 100% SPOTLESS #000000 & 60f shimmer = 0!
// ALL visuals strictly placed ABOVE y = 695!
// ---------------------------------------------------------------------------

function drawS42StickExpectationQuestion(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tRod = on(b, 'fullRod', 48);
  const tCut1 = on(b, 'firstCut', 54);
  const tCut2 = on(b, 'secondCut', 54);
  const tPrompt = on(b, 'prompt', 54);

  // Top concise question (52 chars exact, strictly allowed on kind === 'question')
  if (tPrompt > 0.01) {
    safeText(g, 'After Two Random Breaks, What Is E[Y] and Its Shape?', 960, 90, 34, 'anchor', {
      color: P.gold,
      a: tPrompt,
      weight: 700,
    });
  } else if (intro > 0.01) {
    safeText(g, 'Two-Stage Stick Breaking', 960, 90, 32, 'anchor', {
      color: P.cyan,
      a: intro * (1 - clamp(tPrompt * 20)),
      weight: 700,
    });
  }

  // Row 1 (y = 216): Full original rod [0, l]
  const x0 = 240;
  const xL = 1320;
  const xHalf = (x0 + xL) * 0.5; // 780
  const xQuarter = (x0 + xHalf) * 0.5; // 510
  const r1A = clamp(intro * 0.55 + tRod * 0.45);

  safeText(g, 'Start', 132, 216, 22, 'gloss', {color: P.gloss, a: r1A, align: 'right', weight: 700});
  drawPhysicalRod(g, x0, xL, 216, P.cyan, r1A, {thickness: 10, glow: 8});
  g.tex(`0`, x0, 250, 22, 'formula', {color: P.gloss, a: r1A});
  g.tex(`l`, xL, 250, 24, 'formula', {color: P.cyan, a: r1A});
  drawBrace(g, x0, xL, 196, {dir: 'up', depth: 14, color: P.cyan, a: r1A * 0.85, glow: 4});
  g.tex(`\\text{Length } l`, (x0 + xL) * 0.5, 158, 24, 'formula', {color: P.lightCyan, a: r1A});

  // Row 2 (y = 378): First Uniform Break at X (average l/2)
  if (tCut1 > 0.01) {
    const drift1 = 36 * ease(tCut1);
    safeText(g, 'Break 1', 132, 378, 22, 'gloss', {color: P.cyan, a: tCut1, align: 'right', weight: 700});
    // Vertical break drop guide in 100% open black space!
    g.line([xHalf, 232, xHalf, 360], P.cyan, 2.0, tCut1 * 0.65, true, false, true, 0);
    // Surviving left segment [0, X]
    drawPhysicalRod(g, x0, xHalf, 378, P.cyan, tCut1, {thickness: 10, glow: 10});
    // Discarded right segment drifting softly right
    drawPhysicalRod(g, xHalf + drift1, xL + drift1, 378, P.axis, tCut1 * 0.72, {thickness: 8, dashed: true});
    drawGlowDot(g, xHalf, 378, 8, P.white, {a: tCut1, glow: 12});
    g.tex(`X`, xHalf + 26, 344, 24, 'formula', {color: P.cyan, a: tCut1});

    drawBrace(g, x0, xHalf, 358, {dir: 'up', depth: 14, color: P.cyan, a: tCut1 * 0.9, glow: 4});
    g.tex(`\\mathbb{E}[X] = \\frac{l}{2}`, (x0 + xHalf) * 0.5, 312, 28, 'formula', {color: P.cyan, a: tCut1, glow: 6});
  }

  // Row 3 (y = 538): Second Uniform Break at Y (average X/2?)
  if (tCut2 > 0.01) {
    const drift2 = 34 * ease(tCut2);
    safeText(g, 'Break 2', 132, 538, 22, 'gloss', {color: P.gold, a: tCut2, align: 'right', weight: 700});
    g.line([xQuarter, 394, xQuarter, 520], P.gold, 2.0, tCut2 * 0.72, true, false, true, 0);
    // Final surviving piece [0, Y] glowing gold!
    drawPhysicalRod(g, x0, xQuarter, 538, P.gold, tCut2, {thickness: 11, glow: 12});
    // Discarded piece (Y, X]
    drawPhysicalRod(g, xQuarter + drift2, xHalf + drift2, 538, P.axis, tCut2 * 0.72, {thickness: 8, dashed: true});
    drawGlowDot(g, xQuarter, 538, 8.5, P.gold, {a: tCut2, glow: 14});
    g.tex(`Y`, xQuarter + 26, 504, 24, 'formula', {color: P.gold, a: tCut2});

    drawBrace(g, x0, xQuarter, 558, {dir: 'down', depth: 14, color: P.gold, a: tCut2 * 0.92, glow: 6});
    g.tex(`\\mathbb{E}[Y] \\stackrel{?}{=} \\frac{l}{4}`, (x0 + xQuarter) * 0.5, 616, 32, 'formula', {
      color: P.gold,
      a: tCut2,
      glow: 8,
    });
  }

  // Right-side Shape Question Silhouettes (strictly x in [1200..1820], y in [430..670] -> 100px above timer!)
  if (tPrompt > 0.01) {
    safeText(g, 'Shape of Y?', 1510, 446, 26, 'anchor', {color: P.white, a: tPrompt, weight: 700});

    // Silhouette A: Uniform flat hypothesis (left)
    const axA = createAxes2D({x0: 1230, y0: 604, x1: 1465, y1: 492, xRange: [0, 1], yRange: [0, 1.4]});
    drawAxes2D(g, axA, {a: tPrompt * 0.75, gridAlpha: 0, main: false});
    fillUnderCurve(g, axA, () => 0.85, 0, 0.96, P.lightCyan, 0.22, tPrompt, 16);
    drawCurve2D(g, axA, () => 0.85, {xMin: 0, xMax: 0.96, color: P.lightCyan, st: 3.0, a: tPrompt, glow: 6, main: false});
    safeText(g, 'Uniform?', 1348, 646, 22, 'gloss', {color: P.lightCyan, a: tPrompt, weight: 700});

    // Silhouette B: Sharply skewed toward 0 hypothesis (right)
    const axB = createAxes2D({x0: 1555, y0: 604, x1: 1790, y1: 492, xRange: [0, 1], yRange: [0, 2.8]});
    drawAxes2D(g, axB, {a: tPrompt * 0.75, gridAlpha: 0, main: false});
    const logShape = (u: number) => Math.min(2.65, Math.log(1 / Math.max(0.055, u)));
    fillUnderCurve(g, axB, logShape, 0.055, 0.98, P.coral, 0.26, tPrompt, 42);
    drawCurve2D(g, axB, logShape, {xMin: 0.055, xMax: 0.98, color: P.coral, st: 3.2, a: tPrompt, glow: 8, main: false});
    safeText(g, 'Skewed to 0?', 1672, 646, 22, 'gloss', {color: P.coral, a: tPrompt, weight: 700});
  }
}

// ---------------------------------------------------------------------------
// Scene 43: Horizontal Integration Laser -> Diverging Log PDF & E[Y] = l/4
// ---------------------------------------------------------------------------

function drawS43StickMarginalLog(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tFixY = on(b, 'fixY', 50);
  const tLimits = on(b, 'limits', 54);
  const tLogPdf = on(b, 'logPdf', 56);
  const tAsymp = on(b, 'asymptote', 68);
  const tExp = on(b, 'expectation', 58);
  const tIter = on(b, 'iterated', 52);

  // Top Hero Equation (strictly mutually exclusive phaseSwap chain -> 0 overlap!)
  const [eq1Out, eq2In] = phaseSwap(tLogPdf);
  const [eq2Out, eq3In] = phaseSwap(tExp);

  if (tFixY > 0.005 && eq1Out > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{f_Y(y)} = \\int_{\\textcolor{${P.gold}}{y}}^{\\textcolor{${P.cyan}}{l}} \\frac{1}{l\\,x}\\,dx`,
      960,
      104,
      44,
      'formula',
      {a: clamp(tFixY * 1.4) * eq1Out, write: tFixY, glow: 8},
    );
  }
  if (eq2In > 0.005 && eq2Out > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{f_Y(y)} = \\frac{1}{l}\\ln\\!\\left(\\frac{l}{y}\\right), \\qquad 0 < y \\le l`,
      960,
      104,
      44,
      'formula',
      {a: eq2In * eq2Out, glow: 10},
    );
  }
  if (eq3In > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{\\mathbb{E}[Y]} = \\int_{0}^{l} y \\cdot \\frac{1}{l}\\ln\\!\\left(\\frac{l}{y}\\right)dy = \\textcolor{${P.gold}}{\\frac{l}{4}} = \\textcolor{${P.green}}{\\mathbb{E}\\!\\left[\\frac{X}{2}\\right]}`,
      960,
      104,
      38,
      'formula',
      {a: eq3In, glow: 10},
    );
  }

  // Sweeping horizontal level y: sweeps from 0.66 -> 0.14 during logPdf..asymptote, then lands on exact 0.25 at expectation!
  const ySweep1 = mix(0.66, 0.14, ease(clamp((tLogPdf + tAsymp) * 0.5)));
  const yLevel = mix(ySweep1, 0.25, ease(tExp));

  // LEFT STAGE: 2D Triangular Support 0 <= y <= x <= l
  const axTri = createAxes2D({
    x0: 140,
    y0: 720,
    x1: 720,
    y1: 235,
    xRange: [0, 1.05],
    yRange: [0, 1.05],
  });
  drawAxes2D(g, axTri, {
    a: intro * 0.9,
    xTicks: [1],
    yTicks: [1],
    xFmt: () => 'l',
    yFmt: () => 'l',
    gridAlpha: 0.12,
  });
  g.tex(`x`, axTri.x1 + 34, axTri.y0, 24, 'formula', {color: P.cyan, a: intro * 0.9});
  g.tex(`y`, axTri.x0, axTri.y1 - 36, 24, 'formula', {color: P.gold, a: intro * 0.9});

  // Shaded lower triangle
  g.poly(
    [
      [axTri.px(0), axTri.py(0)],
      [axTri.px(1), axTri.py(0)],
      [axTri.px(1), axTri.py(1)],
    ],
    {fill: P.cyan, fillAlpha: 0.20, line: P.cyan, st: 2.2, a: intro * 0.92, main: true},
  );
  // Diagonal y = x
  g.line([axTri.px(0), axTri.py(0), axTri.px(1), axTri.py(1)], P.gold, 2.8, intro * 0.92, false, true, false, 6);
  g.tex(`y = x`, axTri.px(0.38), axTri.py(0.56), 24, 'formula', {color: P.gold, a: intro * 0.88});
  g.tex(`f = 0`, axTri.px(0.24), axTri.py(0.84), 22, 'formula', {color: P.gloss, a: intro * 0.72});

  // Horizontal integration laser at height yLevel
  if (tFixY > 0.01) {
    const sy = axTri.py(yLevel);
    const sx0 = axTri.px(0);
    const sxDiag = axTri.px(yLevel);
    const sxL = axTri.px(1);

    // Dead dashed segment [0, y] outside support
    g.line([sx0, sy, sxDiag, sy], P.coral, 2.0, tFixY * 0.55, false, false, true, 0);
    // Glowing active integration laser [y, l]
    g.line([sxDiag, sy, sxL, sy], P.gold, 4.6, tFixY * 0.98, false, true, false, 14);
    drawGlowDot(g, sxDiag, sy, 6.5, P.gold, {a: tFixY, glow: 12});
    drawGlowDot(g, sxL, sy, 6.5, P.cyan, {a: tFixY, glow: 10});
    g.tex(`y`, sx0 - 28, sy, 22, 'formula', {color: P.gold, a: tFixY});

    if (tLimits > 0.01) {
      drawBrace(g, sxDiag, sxL, sy + 14, {dir: 'down', depth: 14, color: P.gold, a: tLimits * 0.92, glow: 6});
      g.tex(`x \\in [y, l]`, (sxDiag + sxL) * 0.5, sy + 52, 22, 'formula', {color: P.gold, a: tLimits});
    }
  }

  // Curved connection filament from left laser to right marginal curve
  if (tLogPdf > 0.05) {
    drawCalloutArc(g, [axTri.px(1) + 22, axTri.py(yLevel)], [968, 460], {
      bend: -0.12,
      color: P.gold,
      st: 2.2,
      a: tLogPdf * 0.72,
      t: tLogPdf,
      dashed: true,
      glow: 6,
    });
  }

  // RIGHT STAGE: Diverging Logarithmic Marginal PDF f_Y(y) = (1/l) ln(l/y)
  const axLog = createAxes2D({
    x0: 1015,
    y0: 710,
    x1: 1795,
    y1: 235,
    xRange: [0, 1.06],
    yRange: [0, 3.6],
  });
  drawAxes2D(g, axLog, {
    a: clamp(intro * 0.6 + tLogPdf * 0.4),
    xTicks: [1],
    xFmt: () => 'l',
    yTicks: [1, 2, 3],
    yFmt: (v) => `${v}/l`,
    gridAlpha: 0.12,
  });
  g.tex(`y`, axLog.x1 + 32, axLog.y0, 24, 'formula', {color: P.gold, a: intro * 0.9});
  g.tex(`f_Y(y)`, axLog.x0 + 46, axLog.y1 - 28, 24, 'formula', {color: P.cyan, a: intro * 0.9});

  // Logarithmic PDF curve & area fill
  const logPdfFn = (u: number) => Math.min(3.55, Math.log(1 / Math.max(0.028, u)));
  if (tLogPdf > 0.01) {
    const drawMin = mix(0.95, 0.032, ease(clamp(tLogPdf * 0.65 + tAsymp * 0.35)));
    fillUnderCurve(g, axLog, logPdfFn, drawMin, 1.0, P.cyan, 0.24, tLogPdf, 72, P.coral);
    drawCurve2D(g, axLog, logPdfFn, {
      xMin: drawMin,
      xMax: 1.0,
      steps: 110,
      color: P.gold,
      st: 3.8,
      a: tLogPdf,
      glow: 12,
    });

    // Live probe at current yLevel
    const curPdfVal = logPdfFn(yLevel);
    drawProbe2D(g, axLog, yLevel, curPdfVal, {
      a: tLogPdf * 0.92,
      vProgress: tLogPdf,
      hProgress: 0,
      color: P.gold,
      glow: 10,
    });

    // Zero at y = l and asymptote callout near y -> 0^+
    if (tAsymp > 0.05) {
      drawGlowDot(g, axLog.px(1), axLog.py(0), 6.5, P.green, {a: tAsymp, glow: 10});
      g.tex(`\\ln(1) = 0`, axLog.px(0.94), axLog.py(0.42), 22, 'formula', {color: P.green, a: tAsymp});
      // Vertical asymptote emphasis near y = 0
      g.line([axLog.px(0.032), axLog.py(0), axLog.px(0.032), axLog.py(3.5)], P.coral, 2.2, tAsymp * 0.72, false, false, true, 8);
      g.tex(`\\to \\infty`, axLog.px(0.16), axLog.py(3.25), 26, 'formula', {color: P.coral, a: tAsymp, glow: 8});
    }
  }

  // Golden Fulcrum Balance at exact E[Y] = l/4
  if (tExp > 0.01) {
    const fx = axLog.px(0.25);
    const fy = axLog.py(0);
    // Triangular golden fulcrum perched directly beneath y = l/4
    g.poly(
      [
        [fx, fy + 4],
        [fx - 26, fy + 44],
        [fx + 26, fy + 44],
      ],
      {fill: P.gold, fillAlpha: 0.85, line: P.white, st: 1.8, a: tExp, glow: 12, main: true},
    );
    g.tex(`\\mathbb{E}[Y] = \\frac{l}{4}`, fx + 18, fy + 84, 28, 'formula', {
      color: P.gold,
      a: tExp,
      glow: 8,
    });
  }

  if (tIter > 0.05) {
    safeText(g, 'Law of Iterated Expectations', 1530, 796, 22, 'gloss', {
      color: P.green,
      a: tIter,
      weight: 700,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 44: Continuous Bayes' Rule — Living Belief Update in Noise
// ---------------------------------------------------------------------------

function drawS44ContinuousBayesIntuition(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tPrior = on(b, 'prior', 54);
  const tLik = on(b, 'likelihood', 54);
  const tObs = on(b, 'observe', 54);
  const tMult = on(b, 'multiply', 56);
  const tPost = on(b, 'posterior', 68);

  // Top Hero Equation (clean phaseSwap chain -> 0 overlap)
  const [eq1Out, eq2In] = phaseSwap(tMult);
  const [eq2Out, eq3In] = phaseSwap(tPost);

  if (tPrior > 0.005 && eq1Out > 0.005) {
    g.tex(
      `\\textcolor{${P.cyan}}{f_X(x)} \\qquad \\text{and} \\qquad \\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid x)} \\quad (Y = X + W)`,
      960,
      104,
      36,
      'formula',
      {a: clamp(tPrior * 1.4) * eq1Out, write: tPrior, glow: 6},
    );
  }
  if (eq2In > 0.005 && eq2Out > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{f_{X\\mid Y}(x\\mid y)}\\,f_Y(y) = \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid x)}`,
      960,
      104,
      40,
      'formula',
      {a: eq2In * eq2Out, glow: 8},
    );
  }
  if (eq3In > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{f_{X\\mid Y}(x\\mid y)} = \\frac{\\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid x)}}{\\int \\textcolor{${P.cyan}}{f_X(t)}\\,\\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid t)}\\,dt} \\;\\propto\\; \\textcolor{${P.cyan}}{f_X(x)}\\,\\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid x)}`,
      960,
      104,
      34,
      'formula',
      {a: eq3In, glow: 10},
    );
  }

  // Grand horizontal probability axis
  const ax = createAxes2D({
    x0: 150,
    y0: 765,
    x1: 1770,
    y1: 245,
    xRange: [-4.2, 4.2],
    yRange: [0, 0.68],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [-3, -2, -1, 0, 1, 2, 3],
    yTicks: [0.2, 0.4, 0.6],
    yFmt: (v) => v.toFixed(1),
    gridAlpha: 0.12,
  });
  g.tex(`x`, ax.x1 + 32, ax.y0, 26, 'formula', {color: P.white, a: intro * 0.9});

  // Exact conjugate Normal-Normal parameters
  const mu0 = -1.0;
  const sd0 = 1.25;
  const yObs = 1.5;
  const sdN = 0.88;
  const prec0 = 1 / (sd0 * sd0);
  const precN = 1 / (sdN * sdN);
  const sdPost = 1 / Math.sqrt(prec0 + precN); // ~0.719
  const muPost = (mu0 * prec0 + yObs * precN) / (prec0 + precN); // ~0.671

  const priorFn = (x: number) => gauss(x, mu0, sd0);
  const likFn = (x: number) => gauss(x, yObs, sdN);
  const postFn = (x: number) => gauss(x, muPost, sdPost);

  // 1. Broad Cyan Prior Bell f_X(x)
  if (tPrior > 0.01) {
    const dimPrior = mix(1.0, 0.55, ease(tPost));
    fillUnderCurve(g, ax, priorFn, -4.1, 3.6, P.cyan, 0.18 * dimPrior, tPrior, 84);
    drawCurve2D(g, ax, priorFn, {
      xMin: -4.1,
      xMax: 3.6,
      color: P.cyan,
      st: 3.6,
      a: tPrior * dimPrior,
      t: tPrior,
      glow: 10,
    });
    // Left-anchored Prior callout
    safeText(g, 'Prior Belief', 330, 390, 24, 'anchor', {color: P.cyan, a: tPrior, weight: 700});
    g.tex(`\\textcolor{${P.cyan}}{f_X(x)}`, 330, 442, 30, 'formula', {a: tPrior});
    drawCalloutArc(g, [395, 442], [ax.px(mu0 - 0.35), ax.py(priorFn(mu0 - 0.35)) - 8], {
      bend: -0.18,
      color: P.cyan,
      st: 2.0,
      a: tPrior * 0.85,
      t: tPrior,
      glow: 6,
    });
  }

  // 2. Coral Sensor Observation & Likelihood Bell f_{Y|X}(y|x)
  if (tLik > 0.01) {
    const dimLik = mix(1.0, 0.58, ease(tPost));
    // Vertical glowing coral sensor needle at observed y = 1.5
    const sxObs = ax.px(yObs);
    g.line([sxObs, ax.y0, sxObs, ax.py(likFn(yObs) + 0.06)], P.coral, 2.4, tLik * 0.85, false, false, true, 8);
    drawGlowDot(g, sxObs, ax.y0, 7, P.coral, {a: tLik, glow: 14});
    g.tex(`y`, sxObs, ax.y0 + 54, 26, 'formula', {color: P.coral, a: tLik});

    fillUnderCurve(g, ax, likFn, -1.8, 4.1, P.coral, 0.16 * dimLik, tLik, 84);
    drawCurve2D(g, ax, likFn, {
      xMin: -1.8,
      xMax: 4.1,
      color: P.coral,
      st: 3.6,
      a: tLik * dimLik,
      t: tLik,
      glow: 10,
    });
    // Right-anchored Likelihood callout
    safeText(g, 'Sensor Likelihood', 1600, 340, 24, 'anchor', {color: P.coral, a: tLik, weight: 700});
    g.tex(`\\textcolor{${P.coral}}{f_{Y\\mid X}(y\\mid x)}`, 1600, 394, 30, 'formula', {a: tLik});
    drawCalloutArc(g, [1515, 394], [ax.px(yObs + 0.35), ax.py(likFn(yObs + 0.35)) - 8], {
      bend: 0.18,
      color: P.coral,
      st: 2.0,
      a: tLik * 0.85,
      t: tLik,
      glow: 6,
    });
  }

  // 3. Pointwise multiplication filaments showing overlap region where prior * likelihood concentrates
  if (tObs > 0.01) {
    const filA = tObs * mix(0.85, 0.25, ease(tPost));
    for (let k = -3; k <= 5; k++) {
      const xv = -0.7 + k * 0.36;
      const y1 = ax.py(priorFn(xv));
      const y2 = ax.py(likFn(xv));
      const sx = ax.px(xv);
      g.line([sx, y1, sx, y2], P.gold, 1.5, filA * 0.52, false, false, true, 4);
      drawGlowDot(g, sx, (y1 + y2) * 0.5, 3.2, P.gold, {a: filA * 0.8, glow: 6});
    }
  }

  // 4. Sharper, Narrower Glowing Gold Posterior Bell f_{X|Y}(x|y)
  if (tPost > 0.01) {
    const pEase = ease(tPost);
    const risingPost = (x: number) => postFn(x) * pEase;
    fillUnderCurve(g, ax, risingPost, -2.2, 3.6, P.gold, 0.28, tPost, 96);
    drawCurve2D(g, ax, risingPost, {
      xMin: -2.2,
      xMax: 3.6,
      color: P.gold,
      st: 4.4,
      a: tPost,
      glow: 14,
    });

    // Peak marker + Top-center Posterior callout
    const peakX = ax.px(muPost);
    const peakY = ax.py(postFn(muPost) * pEase);
    drawGlowDot(g, peakX, peakY, 7.5, P.gold, {a: tPost, glow: 16});

    safeText(g, 'Sharper Posterior', 960, 232, 26, 'anchor', {color: P.gold, a: tPost, weight: 700});
    drawCalloutArc(g, [960, 260], [peakX, peakY - 14], {
      bend: -0.14,
      color: P.gold,
      st: 2.4,
      a: tPost * 0.92,
      t: tPost,
      glow: 8,
    });

    // Variance shrinkage brace under posterior peak
    const xL = ax.px(muPost - sdPost);
    const xR = ax.px(muPost + sdPost);
    drawBrace(g, xL, xR, ax.y0 + 48, {dir: 'down', depth: 12, color: P.gold, a: tPost * 0.9, glow: 6});
    safeText(g, 'Tighter Belief', (xL + xR) * 0.5, ax.y0 + 82, 20, 'gloss', {color: P.gold, a: tPost, weight: 700});
  }
}

// ---------------------------------------------------------------------------
// Scene 45: 300gsm Archival Cotton-Paper Plate #3 — Continuous & Mixed Bayes
// CRITICAL: g.paper([128, 82, 1664, 778]) + PAPER_INK ONLY + 60f shimmer = 0!
// ---------------------------------------------------------------------------

function drawS45BayesPlate(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tCont = on(b, 'continuous', 52);
  const tDenom = on(b, 'denom', 48);
  const tMixed = on(b, 'mixed', 52);
  const tMixedEq = on(b, 'mixedEq', 52);
  const tSettle = on(b, 'settle', 48);

  const px = 128;
  const py = 82;
  const pw = 1664;
  const ph = 778;

  // 300gsm Archival Cotton-Paper Card (y = 82..860 <= 875, spotless below 890)
  g.paper([px, py, pw, ph], intro, 45);
  if (intro <= 0.01) return;

  // Header & double archival booktabs rule (ONLY PAPER_INK as INK!)
  safeText(g, "Theorem  ·  Continuous & Mixed Bayes' Rule", px + 52, py + 58, 30, 'anchor', {
    color: INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'Archival Plate III', px + pw - 52, py + 58, 22, 'gloss', {
    color: INK.prussian,
    a: intro * 0.88,
    align: 'right',
    weight: 700,
  });
  g.booktabsRule(px + 48, px + pw - 48, py + 88, INK.carbon, {a: intro * 0.92, double: true, seed: 451});

  // Subtle vertical divider separating formal derivations (left) from hand-inked diagrams (right)
  const divX = px + 1110;
  g.inkLine([divX, py + 112, divX, py + ph - 92], INK.faintRule, {st: 1.4, a: intro * 0.55, seed: 452, wetTip: false});

  // ---- SECTION (1): Purely Continuous Bayes' Rule ----
  if (tCont > 0.01) {
    g.watercolor([px + 66, py + 154, 1005, 168], INK.prussianWash, {a: tCont * 0.14, seed: 17});
    safeText(g, '(1) Purely Continuous Setting', px + 56, py + 132, 22, 'gloss', {
      color: INK.prussian,
      a: tCont,
      align: 'left',
      weight: 700,
    });
    g.tex(
      `\\textcolor{${INK.ochre}}{f_{X\\mid Y}(x\\mid y)} = \\frac{\\textcolor{${INK.prussian}}{f_X(x)}\\,\\textcolor{${INK.vermilion}}{f_{Y\\mid X}(y\\mid x)}}{\\displaystyle\\int_{-\\infty}^{\\infty} \\textcolor{${INK.prussian}}{f_X(t)}\\,\\textcolor{${INK.vermilion}}{f_{Y\\mid X}(y\\mid t)}\\,dt}`,
      px + 565,
      py + 236,
      36,
      'formula',
      {color: INK.carbon, a: clamp(tCont * 1.4), write: tCont, ink: 'fountain'},
    );
  }

  if (tDenom > 0.01) {
    safeText(g, 'Marginal evidence normalizes area to 1', px + 565, py + 344, 20, 'gloss', {
      color: INK.sepia,
      a: tDenom * 0.88,
    });
  }

  // Middle hairline rule inside left derivation column
  g.booktabsRule(px + 54, divX - 36, py + 382, INK.faintRule, {a: tMixed * 0.75, double: false, seed: 453});

  // ---- SECTION (2): Mixed Discrete-Continuous Bayes' Rule ----
  if (tMixed > 0.01) {
    safeText(g, '(2) Discrete Event A & Continuous Sensor Y', px + 56, py + 422, 22, 'gloss', {
      color: INK.emerald,
      a: tMixed,
      align: 'left',
      weight: 700,
    });
  }
  if (tMixedEq > 0.01) {
    g.watercolor([px + 120, py + 452, 890, 132], INK.goldWash, {a: tMixedEq * 0.24, seed: 31});
    g.tex(
      `\\textcolor{${INK.emerald}}{P(A\\mid Y = y)} = \\frac{\\textcolor{${INK.prussian}}{P(A)}\\,\\textcolor{${INK.vermilion}}{f_{Y\\mid A}(y)}}{\\textcolor{${INK.carbon}}{f_Y(y)}}`,
      px + 565,
      py + 518,
      40,
      'formula',
      {color: INK.carbon, a: clamp(tMixedEq * 1.4), write: tMixedEq, ink: 'fountain'},
    );
    g.tex(
      `f_Y(y) = \\sum_{i} \\textcolor{${INK.prussian}}{P(A_i)}\\,\\textcolor{${INK.vermilion}}{f_{Y\\mid A_i}(y)}`,
      px + 565,
      py + 628,
      28,
      'formula',
      {color: INK.sepia, a: tMixedEq * 0.94, ink: 'fountain'},
    );
  }

  // ---- RIGHT MARGIN: Hand-Inked Fountain-Pen Bayesian Sketches ----
  const skX0 = divX + 42;
  const skX1 = px + pw - 52;

  // Upper Sketch: Continuous Prior / Likelihood / Posterior Bells
  if (tCont > 0.01) {
    const baseY1 = py + 332;
    safeText(g, 'Continuous Update', (skX0 + skX1) * 0.5, py + 132, 21, 'gloss', {
      color: INK.carbon,
      a: tCont,
      weight: 700,
    });
    g.inkLine([skX0, baseY1, skX1, baseY1], INK.carbon, {st: 1.8, a: tCont * 0.85, arrow: true, seed: 454});

    const bellPts = (mu: number, sd: number, amp: number): Point[] => {
      const pts: Point[] = [];
      for (let i = 0; i <= 56; i++) {
        const u = i / 56;
        const x = mix(skX0 + 8, skX1 - 12, u);
        const z = (u - mu) / sd;
        const y = baseY1 - amp * Math.exp(-0.5 * z * z);
        pts.push([x, y]);
      }
      return pts;
    };

    g.path(bellPts(0.32, 0.16, 86), INK.prussian, 2.4, tCont * 0.92, false, false, 0);
    g.path(bellPts(0.70, 0.12, 108), INK.vermilion, 2.4, tCont * 0.92, false, false, 0);
    // Posterior bell shaded softly & taller
    const postPts = bellPts(0.54, 0.095, 148);
    g.poly([[skX0 + 8, baseY1], ...postPts, [skX1 - 12, baseY1]], {
      fill: INK.goldWash,
      fillAlpha: 0.24,
      a: tCont,
      st: 0,
      main: false,
    });
    g.path(postPts, INK.ochre, 3.0, tCont * 0.98, false, false, 0);

    // Clean non-overlapping ink labels
    g.tex(`f_X`, mix(skX0, skX1, 0.22), baseY1 - 104, 21, 'formula', {color: INK.prussian, a: tCont});
    g.tex(`f_{Y\\mid X}`, mix(skX0, skX1, 0.82), baseY1 - 124, 21, 'formula', {color: INK.vermilion, a: tCont});
    g.tex(`f_{X\\mid Y}`, mix(skX0, skX1, 0.54), baseY1 - 166, 22, 'formula', {color: INK.ochre, a: tCont});
  }

  // Lower Sketch: Hybrid Binary Hypothesis A=0 vs A=1 with Continuous Reading y
  if (tMixed > 0.01) {
    const baseY2 = py + 644;
    safeText(g, 'Binary Bit in Noise', (skX0 + skX1) * 0.5, py + 422, 21, 'gloss', {
      color: INK.emerald,
      a: tMixed,
      weight: 700,
    });
    g.inkLine([skX0, baseY2, skX1, baseY2], INK.carbon, {st: 1.8, a: tMixed * 0.85, arrow: true, seed: 455});

    const bitPts = (mu: number, amp: number): Point[] => {
      const pts: Point[] = [];
      for (let i = 0; i <= 52; i++) {
        const u = i / 52;
        const x = mix(skX0 + 8, skX1 - 12, u);
        const z = (u - mu) / 0.13;
        pts.push([x, baseY2 - amp * Math.exp(-0.5 * z * z)]);
      }
      return pts;
    };

    const p0 = bitPts(0.32, 128);
    const p1 = bitPts(0.68, 128);
    g.path(p0, INK.prussian, 2.6, tMixed * 0.92, false, false, 0);
    g.path(p1, INK.vermilion, 2.6, tMixed * 0.92, false, false, 0);

    // Observed voltage y = 0.57 vertical emerald sensor line
    const obsX = mix(skX0 + 8, skX1 - 12, 0.57);
    g.inkLine([obsX, baseY2, obsX, baseY2 - 148], INK.emerald, {st: 2.4, a: tMixed * 0.95, dashed: true, seed: 456});
    g.dot(obsX, baseY2 - 128 * Math.exp(-0.5 * ((0.57 - 0.68) / 0.13) ** 2), 5.0, INK.vermilion, tMixed);
    g.dot(obsX, baseY2 - 128 * Math.exp(-0.5 * ((0.57 - 0.32) / 0.13) ** 2), 5.0, INK.prussian, tMixed);

    g.tex(`A=0`, mix(skX0, skX1, 0.28), baseY2 - 150, 21, 'formula', {color: INK.prussian, a: tMixed});
    g.tex(`A=1`, mix(skX0, skX1, 0.74), baseY2 - 150, 21, 'formula', {color: INK.vermilion, a: tMixed});
    g.tex(`Y=y`, obsX, baseY2 + 26, 21, 'formula', {color: INK.emerald, a: tMixed});
  }

  // Bottom booktabs rule & pure-English archival citation (strictly inside plate)
  g.booktabsRule(px + 48, px + pw - 48, py + ph - 68, INK.carbon, {a: intro * 0.9, double: true, seed: 457});
  safeText(g, 'Delta-slab bridge between mass and density', px + 52, py + ph - 36, 20, 'gloss', {
    color: INK.sepia,
    a: clamp(intro * 0.7 + tSettle * 0.3) * 0.85,
    align: 'left',
  });
  safeText(g, 'Bertsekas & Tsitsiklis, Introduction to Probability, §§ 3.4–3.5', px + pw - 52, py + ph - 36, 20, 'source', {
    color: INK.sepia,
    a: intro * 0.88,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 46: Universal Two-Step CDF Method for Y = g(X) (Parabolic Y = X^2)
// ---------------------------------------------------------------------------

function drawS46DerivedCdfMethod(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tTrans = on(b, 'transform', 54);
  const tWarn = on(b, 'warn', 50);
  const tStep1 = on(b, 'step1', 64);
  const tStep2 = on(b, 'step2', 64);

  // Top Hero Formula (mutually exclusive phaseSwap chain -> 0 overlap)
  const [eq1Out, eq2In] = phaseSwap(tStep1);
  const [eq2Out, eq3In] = phaseSwap(tStep2);

  if (intro > 0.005 && eq1Out > 0.005) {
    g.tex(
      `\\textcolor{${P.gold}}{Y} = g(\\textcolor{${P.cyan}}{X}) \\qquad \\bigl(\\text{e.g. } \\textcolor{${P.gold}}{Y} = \\textcolor{${P.cyan}}{X}^2\\bigr)`,
      960,
      98,
      40,
      'formula',
      {a: clamp(intro * 1.4) * eq1Out, write: intro, glow: 8},
    );
  }
  if (eq2In > 0.005 && eq2Out > 0.005) {
    g.tex(
      `\\text{Step 1:}\\quad \\textcolor{${P.green}}{F_Y(y)} = P(X^2 \\le y) = \\textcolor{${P.cyan}}{F_X(\\sqrt{y}) - F_X(-\\sqrt{y})}`,
      960,
      98,
      38,
      'formula',
      {a: eq2In * eq2Out, glow: 8},
    );
  }
  if (eq3In > 0.005) {
    g.tex(
      `\\text{Step 2:}\\quad \\textcolor{${P.gold}}{f_Y(y)} = \\frac{d}{dy}\\textcolor{${P.green}}{F_Y(y)} = \\frac{1}{2\\sqrt{y}}\\bigl(\\textcolor{${P.cyan}}{f_X(\\sqrt{y}) + f_X(-\\sqrt{y})}\\bigr)`,
      960,
      98,
      36,
      'formula',
      {a: eq3In, glow: 10},
    );
  }

  // Sweeping threshold y: sweeps cleanly during step1 from 0.25 -> 1.85, settles at 1.44 (sqrt(y) = 1.2)
  const yVal = mix(0.36, 1.44, ease(tStep1));
  const sqY = Math.sqrt(yVal);

  // LEFT-TOP: Source PDF f_X(x) = N(0, 1)
  const axX = createAxes2D({
    x0: 120,
    y0: 445,
    x1: 840,
    y1: 215,
    xRange: [-3.0, 3.0],
    yRange: [0, 0.48],
  });
  drawAxes2D(g, axX, {
    a: intro * 0.9,
    xTicks: [-2, -1, 0, 1, 2],
    gridAlpha: 0.12,
  });
  const stdNorm = (x: number) => gauss(x, 0, 1);
  drawCurve2D(g, axX, stdNorm, {color: P.cyan, st: 3.4, a: intro, t: intro, glow: 8});
  g.tex(`f_X(x)`, axX.px(-2.25), axX.y1 + 26, 26, 'formula', {color: P.cyan, a: intro});

  // Glowing preimage [-sqrt(y), +sqrt(y)] shaded under f_X(x)
  if (tStep1 > 0.01) {
    fillUnderCurve(g, axX, stdNorm, -sqY, sqY, P.green, 0.30, tStep1, 64, P.cyan);
    const sxL = axX.px(-sqY);
    const sxR = axX.px(sqY);
    g.line([sxL, axX.y0, sxL, axX.py(stdNorm(-sqY))], P.gold, 2.4, tStep1 * 0.9, false, false, true, 6);
    g.line([sxR, axX.y0, sxR, axX.py(stdNorm(sqY))], P.gold, 2.4, tStep1 * 0.9, false, false, true, 6);
    drawBrace(g, sxL, sxR, axX.y0 + 36, {dir: 'down', depth: 12, color: P.gold, a: tStep1 * 0.92, glow: 6});
    g.tex(`[-\\sqrt{y},\\;+\\sqrt{y}]`, axX.px(0), axX.y0 + 70, 22, 'formula', {color: P.gold, a: tStep1});
  }

  // LEFT-BOTTOM: Parabolic Map y = x^2 aligned horizontally with f_X(x)
  const axMap = createAxes2D({
    x0: 120,
    y0: 805,
    x1: 840,
    y1: 565,
    xRange: [-3.0, 3.0],
    yRange: [0, 4.5],
  });
  if (tTrans > 0.01) {
    drawAxes2D(g, axMap, {a: tTrans * 0.85, xTicks: [-2, 0, 2], yTicks: [2, 4], gridAlpha: 0.10});
    drawCurve2D(g, axMap, (x) => x * x, {
      xMin: -2.1,
      xMax: 2.1,
      color: P.purple,
      st: 3.4,
      a: tTrans,
      t: tTrans,
      glow: 10,
    });
    g.tex(`y = x^2`, axMap.px(2.45), axMap.py(3.6), 26, 'formula', {color: P.purple, a: tTrans});

    // Horizontal threshold line y on parabola + vertical preimage drops
    if (tStep1 > 0.01) {
      const pyMap = axMap.py(yVal);
      const sxL = axMap.px(-sqY);
      const sxR = axMap.px(sqY);
      g.line([sxL, pyMap, sxR, pyMap], P.gold, 2.8, tStep1 * 0.92, false, false, false, 8);
      drawGlowDot(g, sxL, pyMap, 6, P.gold, {a: tStep1, glow: 12});
      drawGlowDot(g, sxR, pyMap, 6, P.gold, {a: tStep1, glow: 12});
      // Vertical connector from parabola up to f_X axis
      g.line([sxL, axX.y0, sxL, pyMap], P.gold, 1.5, tStep1 * 0.45, false, false, true, 0);
      g.line([sxR, axX.y0, sxR, pyMap], P.gold, 1.5, tStep1 * 0.45, false, false, true, 0);
    }
  }

  // Concise warning callout before Step 1 (swaps out cleanly when Step 1 arrives!)
  const [warnOut, rightPlotIn] = phaseSwap(tStep1);
  if (tWarn > 0.01 && warnOut > 0.01) {
    safeText(g, 'Never Plug Directly Into PDF', 1420, 440, 28, 'anchor', {
      color: P.coral,
      a: tWarn * warnOut,
      weight: 700,
    });
    g.tex(`f_Y(y) \\neq f_X(\\sqrt{y})`, 1420, 512, 42, 'formula', {
      color: P.coral,
      a: tWarn * warnOut,
      glow: 10,
    });
  }

  // RIGHT STAGE: Step 1 CDF F_Y(y) -> Step 2 Derived PDF f_Y(y)
  const axRight = createAxes2D({
    x0: 1050,
    y0: 760,
    x1: 1810,
    y1: 245,
    xRange: [0, 4.2],
    yRange: [0, 1.25],
  });
  if (rightPlotIn > 0.01) {
    drawAxes2D(g, axRight, {
      a: rightPlotIn * 0.9,
      xTicks: [1, 2, 3, 4],
      yTicks: [0.5, 1.0],
      yFmt: (v) => v.toFixed(1),
      gridAlpha: 0.12,
    });
    g.tex(`y`, axRight.x1 + 28, axRight.y0, 24, 'formula', {color: P.gold, a: rightPlotIn});

    const cdfY = (y: number) => (y <= 0 ? 0 : erfApprox(Math.sqrt(y / 2)));
    const pdfY = (y: number) => (y <= 0.04 ? 1.22 : Math.min(1.22, Math.exp(-0.5 * y) / Math.sqrt(2 * Math.PI * y)));

    // Step 1: Sweeping CDF curve F_Y(y) in emerald (dims gently in Step 2 so derived PDF shines!)
    const cdfDim = mix(1.0, 0.42, ease(tStep2));
    drawCurve2D(g, axRight, cdfY, {
      xMin: 0,
      xMax: mix(0.2, 4.1, ease(tStep1)),
      color: P.green,
      st: 3.6,
      a: rightPlotIn * cdfDim,
      glow: 8,
    });
    drawProbe2D(g, axRight, yVal, cdfY(yVal), {
      a: rightPlotIn * cdfDim,
      vProgress: rightPlotIn,
      color: P.green,
      glow: 8,
    });
    g.tex(`\\textcolor{${P.green}}{F_Y(y)}`, axRight.px(3.55), axRight.py(cdfY(3.55)) - 34, 28, 'formula', {
      a: rightPlotIn * cdfDim,
    });

    // Step 2: Tangent slope indicator on CDF + Derived Chi-Square PDF f_Y(y) = F_Y'(y)
    if (tStep2 > 0.01) {
      // Tangent line to F_Y at yVal
      const slope = pdfY(yVal);
      const y0Tan = cdfY(yVal);
      g.line(
        [axRight.px(yVal - 0.55), axRight.py(y0Tan - slope * 0.55), axRight.px(yVal + 0.55), axRight.py(y0Tan + slope * 0.55)],
        P.gold,
        2.4,
        tStep2 * 0.85,
        false,
        false,
        true,
        6,
      );

      // Derived PDF curve f_Y(y) soaring smoothly near y -> 0^+ (no flat cap ledge!)
      const risePdf = (y: number) => pdfY(y) * ease(tStep2);
      fillUnderCurve(g, axRight, risePdf, 0.095, 4.1, P.gold, 0.24, tStep2, 84, P.coral);
      drawCurve2D(g, axRight, risePdf, {
        xMin: 0.095,
        xMax: 4.1,
        steps: 100,
        color: P.gold,
        st: 4.0,
        a: tStep2,
        glow: 12,
      });
      g.tex(`\\textcolor{${P.gold}}{f_Y(y) = F_Y'(y)}`, axRight.px(1.85), axRight.py(0.46), 30, 'formula', {
        a: tStep2,
        glow: 8,
      });
      drawCalloutArc(g, [axRight.px(1.55), axRight.py(0.42)], [axRight.px(0.55), axRight.py(pdfY(0.55)) - 6], {
        bend: -0.18,
        color: P.gold,
        st: 2.2,
        a: tStep2 * 0.9,
        t: tStep2,
        glow: 6,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 47: Elastic-Band Probability Conservation & 1D Jacobian Stretch
// ---------------------------------------------------------------------------

function drawS47JacobianElasticStretch(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tForm = on(b, 'formula', 56);
  const tElastic = on(b, 'elastic', 54);
  const tSlice = on(b, 'slice', 56);
  const tStretch = on(b, 'stretch', 56);
  const tComp = on(b, 'compress', 56);

  // Top Hero Change-of-Variables Equation
  const formA = clamp(intro * 0.4 + tForm * 0.6);
  if (tForm > 0.01) {
    g.tex(
      `\\textcolor{${P.gold}}{f_Y(y)} = \\textcolor{${P.cyan}}{f_X\\!\\bigl(g^{-1}(y)\\bigr)} \\cdot \\textcolor{${P.coral}}{\\Bigl|\\frac{d}{dy}g^{-1}(y)\\Bigr|} = \\frac{\\textcolor{${P.cyan}}{f_X(x)}}{\\textcolor{${P.coral}}{|g'(x)|}}`,
      960,
      96,
      40,
      'formula',
      {a: clamp(tForm * 1.4), write: tForm, glow: 10},
    );
  } else if (intro > 0.01) {
    g.tex(`y = g(x) \\quad (\\text{strictly monotonic})`, 960, 96, 36, 'formula', {
      color: P.lightCyan,
      a: intro * (1 - clamp(tForm * 20)),
    });
  }

  // UPPER AXIS: Source PDF f_X(x) on x in [0, 1]
  const axTop = createAxes2D({
    x0: 210,
    y0: 412,
    x1: 1710,
    y1: 205,
    xRange: [0, 1],
    yRange: [0, 2.2],
  });
  drawAxes2D(g, axTop, {a: intro * 0.9, xTicks: [0, 0.25, 0.5, 0.75, 1], gridAlpha: 0.10});
  fillUnderCurve(g, axTop, sourcePdfS47, 0.01, 0.99, P.cyan, 0.14, intro, 88);
  drawCurve2D(g, axTop, sourcePdfS47, {xMin: 0.01, xMax: 0.99, color: P.cyan, st: 3.4, a: intro, t: intro, glow: 8});
  g.tex(`f_X(x)`, axTop.x0 - 52, axTop.y1 + 40, 26, 'formula', {color: P.cyan, a: intro});

  // LOWER AXIS: Transformed PDF f_Y(y) = f_X(g^{-1}(y)) / |g'(g^{-1}(y))|
  const axBot = createAxes2D({
    x0: 210,
    y0: 792,
    x1: 1710,
    y1: 565,
    xRange: [0, 1],
    yRange: [0, 2.6],
  });
  const botA = clamp(formA * 0.5 + tElastic * 0.5);
  if (botA > 0.01) {
    drawAxes2D(g, axBot, {a: botA * 0.9, xTicks: [0, 0.25, 0.5, 0.75, 1], gridAlpha: 0.10});
    fillUnderCurve(g, axBot, targetPdfS47, 0.01, 0.99, P.gold, 0.14, botA, 88);
    drawCurve2D(g, axBot, targetPdfS47, {xMin: 0.01, xMax: 0.99, color: P.gold, st: 3.6, a: botA, t: botA, glow: 10});
    g.tex(`f_Y(y)`, axBot.x0 - 52, axBot.y1 + 40, 26, 'formula', {color: P.gold, a: botA});
  }

  // MIDDLE ELASTIC MAPPING FILAMENTS (17 smooth Bezier strands showing x -> y = g(x) warping!)
  if (tElastic > 0.01) {
    const N = 16;
    for (let i = 1; i < N; i++) {
      const xv = i / N;
      const yv = elasticG(xv);
      const sx = axTop.px(xv);
      const tx = axBot.px(yv);
      g.bezier([sx, axTop.y0 + 4], [sx, 476], [tx, 514], [tx, axBot.y1 - 8], P.axis, {
        st: 1.4,
        a: tElastic * 0.42,
        t: tElastic,
      });
    }
    safeText(g, 'y = g(x)', 106, 495, 22, 'gloss', {color: P.lightCyan, a: tElastic, align: 'center', weight: 700});
  }

  // SLICE A (STRETCH ZONE, left: x in [0.17, 0.24], |g'| ≈ 1.46 > 1 -> wider dy, shorter f_Y!)
  const sxA0 = 0.17;
  const sxA1 = 0.24;
  const syA0 = elasticG(sxA0);
  const syA1 = elasticG(sxA1);
  const aSliceA = clamp(tSlice * 0.65 + tStretch * 0.35);

  if (aSliceA > 0.01) {
    // Top narrow cyan-gold slice dx
    fillUnderCurve(g, axTop, sourcePdfS47, sxA0, sxA1, P.gold, 0.56, aSliceA, 20);
    g.line([axTop.px(sxA0), axTop.y0, axTop.px(sxA0), axTop.py(sourcePdfS47(sxA0))], P.gold, 2.2, aSliceA, false, false, false, 6);
    g.line([axTop.px(sxA1), axTop.y0, axTop.px(sxA1), axTop.py(sourcePdfS47(sxA1))], P.gold, 2.2, aSliceA, false, false, false, 6);
    drawBrace(g, axTop.px(sxA0), axTop.px(sxA1), axTop.y1 + 28, {dir: 'up', depth: 10, color: P.gold, a: aSliceA, glow: 6});
    g.tex(`dx`, axTop.px((sxA0 + sxA1) * 0.5), axTop.y1 + 2, 22, 'formula', {color: P.gold, a: aSliceA});

    // Fanning glowing zoomRibbon connecting narrow dx -> wide dy
    g.zoomRibbon([axTop.px(sxA0), axTop.px(sxA1), axTop.y0 + 2], [axBot.px(syA0), axBot.px(syA1), axBot.y0], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      a: aSliceA * 0.72,
      fillAlpha: 0.20,
      st: 2.0,
      t: aSliceA,
      glow: 8,
    });

    // Bottom stretched wider, shorter slice dy
    fillUnderCurve(g, axBot, targetPdfS47, syA0, syA1, P.gold, 0.52, aSliceA, 24);
    g.line([axBot.px(syA0), axBot.y0, axBot.px(syA0), axBot.py(targetPdfS47(syA0))], P.gold, 2.2, aSliceA, false, false, false, 6);
    g.line([axBot.px(syA1), axBot.y0, axBot.px(syA1), axBot.py(targetPdfS47(syA1))], P.gold, 2.2, aSliceA, false, false, false, 6);
    drawBrace(g, axBot.px(syA0), axBot.px(syA1), axBot.y0 + 34, {dir: 'down', depth: 12, color: P.gold, a: aSliceA, glow: 6});

    if (tStretch > 0.05) {
      g.tex(`|g'| > 1:\\; dy > dx \\implies f_Y \\downarrow`, axBot.px((syA0 + syA1) * 0.5) - 60, axBot.y0 + 68, 22, 'formula', {
        color: P.gold,
        a: tStretch,
        glow: 6,
      });
    }
  }

  // SLICE B (COMPRESS ZONE, right: x in [0.74, 0.81], |g'| ≈ 0.64 < 1 -> narrower dy, spiking f_Y!)
  const sxB0 = 0.74;
  const sxB1 = 0.81;
  const syB0 = elasticG(sxB0);
  const syB1 = elasticG(sxB1);

  if (tComp > 0.01) {
    // Top coral slice dx (same width 0.07 as Slice A!)
    fillUnderCurve(g, axTop, sourcePdfS47, sxB0, sxB1, P.coral, 0.56, tComp, 20);
    g.line([axTop.px(sxB0), axTop.y0, axTop.px(sxB0), axTop.py(sourcePdfS47(sxB0))], P.coral, 2.2, tComp, false, false, false, 6);
    g.line([axTop.px(sxB1), axTop.y0, axTop.px(sxB1), axTop.py(sourcePdfS47(sxB1))], P.coral, 2.2, tComp, false, false, false, 6);
    drawBrace(g, axTop.px(sxB0), axTop.px(sxB1), axTop.y1 + 28, {dir: 'up', depth: 10, color: P.coral, a: tComp, glow: 6});
    g.tex(`dx`, axTop.px((sxB0 + sxB1) * 0.5), axTop.y1 + 2, 22, 'formula', {color: P.coral, a: tComp});

    // Pinching coral zoomRibbon connecting dx -> narrower dy
    g.zoomRibbon([axTop.px(sxB0), axTop.px(sxB1), axTop.y0 + 2], [axBot.px(syB0), axBot.px(syB1), axBot.y0], P.coral, {
      fill2: P.magenta,
      line: P.coral,
      a: tComp * 0.76,
      fillAlpha: 0.22,
      st: 2.0,
      t: tComp,
      glow: 8,
    });

    // Bottom compressed narrower, TALLER spiking slice dy
    fillUnderCurve(g, axBot, targetPdfS47, syB0, syB1, P.coral, 0.58, tComp, 24);
    g.line([axBot.px(syB0), axBot.y0, axBot.px(syB0), axBot.py(targetPdfS47(syB0))], P.coral, 2.2, tComp, false, false, false, 6);
    g.line([axBot.px(syB1), axBot.y0, axBot.px(syB1), axBot.py(targetPdfS47(syB1))], P.coral, 2.2, tComp, false, false, false, 6);
    drawBrace(g, axBot.px(syB0), axBot.px(syB1), axBot.y0 + 34, {dir: 'down', depth: 12, color: P.coral, a: tComp, glow: 6});
    g.tex(`|g'| < 1:\\; dy < dx \\implies f_Y \\uparrow`, axBot.px((syB0 + syB1) * 0.5) - 65, axBot.y0 + 68, 22, 'formula', {
      color: P.coral,
      a: tComp,
      glow: 6,
    });
  }

  // Conservation law anchor in clean mid-channel space
  if (tSlice > 0.2) {
    const cA = ease((tSlice - 0.2) / 0.8);
    g.tex(`\\textcolor{${P.gold}}{f_Y(y)\\,dy} = \\textcolor{${P.cyan}}{f_X(x)\\,dx}`, 1010, 496, 28, 'formula', {
      a: cA,
      glow: 8,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 48: Grand Visual Cathedral Finale — 4-Quadrant Luminous Constellation
// ---------------------------------------------------------------------------

function drawS48Ch03GrandSynthesis(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tCont = on(b, 'continuous', 52);
  const tSums = on(b, 'sumsToInt', 56);
  const tBell = on(b, 'bell', 52);
  const tBuffon = on(b, 'buffon', 52);
  const tSlice = on(b, 'slice3d', 54);
  const tJac = on(b, 'jacobian', 54);
  const tFinale = on(b, 'finale', 64);

  const cx = 960;
  const cy = 448;

  // Crown Title (strictly clean, <= 4 words)
  safeText(g, 'The Calculus of Uncertainty', cx, 82, 38, 'anchor', {color: P.gold, a: intro, weight: 700});
  safeText(g, 'MIT 6.041 · Chapter 3 Synthesis', cx, 130, 22, 'gloss', {color: P.gloss, a: intro * 0.88});

  // Central Glowing Cathedral Sanctuary Rings (ZERO rectangles!)
  drawRing(g, cx, cy, 248, P.gold, {st: 2.2, a: intro * 0.55 + tFinale * 0.3, glow: 10, segs: 64});
  drawRing(g, cx, cy, 274, P.axis, {st: 1.2, a: intro * 0.35, glow: 0, segs: 64});

  // ---- MEDALLION 1 (Top-Left, cx=330, cy=255): Standard Normal Bell ----
  const m1x = 330;
  const m1y = 255;
  const mR = 122;
  if (tBell > 0.01) {
    drawRing(g, m1x, m1y, mR, P.cyan, {st: 2.4, a: tBell * 0.9, glow: 10, segs: 48});
    drawRing(g, m1x, m1y, mR + 12, P.blue, {st: 1.2, a: tBell * 0.4, glow: 0, segs: 48});
    const axM1 = createAxes2D({x0: m1x - 86, y0: m1y + 42, x1: m1x + 86, y1: m1y - 68, xRange: [-3, 3], yRange: [0, 0.46]});
    g.line([axM1.x0, axM1.y0, axM1.x1, axM1.y0], P.gloss, 1.6, tBell * 0.7);
    fillUnderCurve(g, axM1, (x) => gauss(x, 0, 1), -1, 1, P.gold, 0.34, tBell, 28);
    drawCurve2D(g, axM1, (x) => gauss(x, 0, 1), {color: P.cyan, st: 2.8, a: tBell, t: tBell, glow: 8, main: false});
    safeText(g, 'Gaussian', m1x, m1y + 72, 20, 'gloss', {color: P.cyan, a: tBell, weight: 700});
    // Golden Bezier filament converging to central sanctuary
    g.bezier([m1x + mR + 8, m1y + 24], [585, 305], [645, 365], [cx - 248, cy - 52], P.gold, {
      st: 2.4,
      a: tBell * 0.85,
      t: tBell,
      arrow: true,
      glow: 8,
    });
  }

  // ---- MEDALLION 2 (Top-Right, cx=1590, cy=255): Buffon's Sine Arch ----
  const m2x = 1590;
  const m2y = 255;
  if (tBuffon > 0.01) {
    drawRing(g, m2x, m2y, mR, P.green, {st: 2.4, a: tBuffon * 0.9, glow: 10, segs: 48});
    drawRing(g, m2x, m2y, mR + 12, P.cyan, {st: 1.2, a: tBuffon * 0.4, glow: 0, segs: 48});
    const axM2 = createAxes2D({
      x0: m2x - 86,
      y0: m2y + 44,
      x1: m2x + 86,
      y1: m2y - 62,
      xRange: [0, Math.PI],
      yRange: [0, 1.2],
    });
    g.line([axM2.x0, axM2.y0, axM2.x1, axM2.y0], P.gloss, 1.6, tBuffon * 0.7);
    fillUnderCurve(g, axM2, (th) => Math.sin(th), 0, Math.PI, P.green, 0.28, tBuffon, 36);
    drawCurve2D(g, axM2, (th) => Math.sin(th), {color: P.green, st: 2.8, a: tBuffon, t: tBuffon, glow: 8, main: false});
    safeText(g, 'Buffon & Pi', m2x, m2y + 72, 20, 'gloss', {color: P.green, a: tBuffon, weight: 700});
    g.bezier([m2x - mR - 8, m2y + 24], [1335, 305], [1275, 365], [cx + 248, cy - 52], P.gold, {
      st: 2.4,
      a: tBuffon * 0.85,
      t: tBuffon,
      arrow: true,
      glow: 8,
    });
  }

  // ---- MEDALLION 3 (Bottom-Left, cx=330, cy=645): 3D Joint Surface Slice ----
  const m3x = 330;
  const m3y = 645;
  if (tSlice > 0.01) {
    drawRing(g, m3x, m3y, mR, P.purple, {st: 2.4, a: tSlice * 0.9, glow: 10, segs: 48});
    drawRing(g, m3x, m3y, mR + 12, P.pink, {st: 1.2, a: tSlice * 0.4, glow: 0, segs: 48});
    const miniCam = makeCam3D({cx: m3x, cy: m3y + 20, scale: 295, dist: 5.5, yaw: -0.68, pitch: 0.48});
    drawSurface3D(
      g,
      miniCam,
      (u, v) => 0.95 * Math.exp(-0.9 * (u * u + v * v)),
      [-1.15, 1.15],
      [-1.15, 1.15],
      {nu: 10, nv: 10, color: P.purple, color2: P.cyan, wireColor: P.lightCyan, wireSt: 0.65, a: tSlice * 0.72, main: false},
    );
    // Glowing golden conditional slice curve across the 3D mountain
    const slicePts: Vec3[] = [];
    for (let i = 0; i <= 20; i++) {
      const u = mix(-1.15, 1.15, i / 20);
      slicePts.push([u, 0.25, 0.95 * Math.exp(-0.9 * (u * u + 0.0625)) + 0.04]);
    }
    drawCurve3D(g, miniCam, slicePts, P.gold, {st: 3.0, a: tSlice * 0.96, glow: 8});
    safeText(g, '3D Slices', m3x, m3y + 76, 20, 'gloss', {color: P.purple, a: tSlice, weight: 700});
    g.bezier([m3x + mR + 8, m3y - 24], [585, 590], [645, 530], [cx - 248, cy + 52], P.gold, {
      st: 2.4,
      a: tSlice * 0.85,
      t: tSlice,
      arrow: true,
      glow: 8,
    });
  }

  // ---- MEDALLION 4 (Bottom-Right, cx=1590, cy=645): Elastic Jacobian Curve ----
  const m4x = 1590;
  const m4y = 645;
  if (tJac > 0.01) {
    drawRing(g, m4x, m4y, mR, P.coral, {st: 2.4, a: tJac * 0.9, glow: 10, segs: 48});
    drawRing(g, m4x, m4y, mR + 12, P.orange, {st: 1.2, a: tJac * 0.4, glow: 0, segs: 48});
    const axM4 = createAxes2D({x0: m4x - 84, y0: m4y + 42, x1: m4x + 84, y1: m4y - 62, xRange: [0, 1], yRange: [0, 2.4]});
    g.line([axM4.x0, axM4.y0, axM4.x1, axM4.y0], P.gloss, 1.6, tJac * 0.7);
    drawCurve2D(g, axM4, sourcePdfS47, {xMin: 0.04, xMax: 0.96, color: P.cyan, st: 2.2, a: tJac * 0.65, dashed: true, main: false});
    fillUnderCurve(g, axM4, targetPdfS47, 0.04, 0.96, P.coral, 0.25, tJac, 36);
    drawCurve2D(g, axM4, targetPdfS47, {xMin: 0.04, xMax: 0.96, color: P.coral, st: 2.8, a: tJac, t: tJac, glow: 8, main: false});
    safeText(g, 'Jacobian', m4x, m4y + 76, 20, 'gloss', {color: P.coral, a: tJac, weight: 700});
    g.bezier([m4x - mR - 8, m4y - 24], [1335, 590], [1275, 530], [cx + 248, cy + 52], P.gold, {
      st: 2.4,
      a: tJac * 0.85,
      t: tJac,
      arrow: true,
      glow: 8,
    });
  }

  // ---- CENTRAL CATHEDRAL UNIFICATION FORMULAS (strictly spaced, 0 overlap) ----
  const row1A = clamp(tCont * 0.4 + tSums * 0.6);
  const row2A = tSums;
  const row3A = clamp(tSums * 0.35 + tSlice * 0.65);

  if (row1A > 0.01) {
    g.tex(`\\textcolor{${P.cyan}}{\\text{Sums}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\text{Integrals}}`, cx, 362, 34, 'formula', {
      a: row1A,
      glow: 8,
    });
  }
  if (row2A > 0.01) {
    g.tex(`\\textcolor{${P.green}}{\\text{Masses}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\text{Densities}}`, cx, 448, 34, 'formula', {
      a: row2A,
      glow: 8,
    });
  }
  if (row3A > 0.01) {
    g.tex(`\\textcolor{${P.purple}}{\\text{Slices}} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\text{Conditioning}}`, cx, 534, 34, 'formula', {
      a: row3A,
      glow: 8,
    });
  }

  // Bottom Radiant Unification Integral (y = 788, well above y = 865!)
  if (tFinale > 0.01) {
    g.tex(
      `\\int\\!\\cdots\\!\\int \\textcolor{${P.cyan}}{f_{X_1,\\dots,X_n}(x)}\\,dx = \\textcolor{${P.gold}}{1}`,
      cx,
      788,
      36,
      'formula',
      {a: clamp(tFinale * 1.4), write: tFinale, glow: 12},
    );
  }
}

const SCENES: Record<string, Draw> = {
  s41_stick_joint_triangle: drawS41StickJointTriangle,
  s42_stick_expectation_question: drawS42StickExpectationQuestion,
  s43_stick_marginal_log: drawS43StickMarginalLog,
  s44_continuous_bayes_intuition: drawS44ContinuousBayesIntuition,
  s45_bayes_plate: drawS45BayesPlate,
  s46_derived_cdf_method: drawS46DerivedCdfMethod,
  s47_jacobian_elastic_stretch: drawS47JacobianElasticStretch,
  s48_ch03_grand_synthesis: drawS48Ch03GrandSynthesis,
};

export function paintAct(g: Stage, b: Clock, row: Shot, table: Table): void {
  const fn = SCENES[row.id];
  if (!fn) throw new Error(`Missing painter for scene ${row.id}`);
  fn(g, b, row, table);
}
