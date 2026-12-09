// CS229 Spring 2026 Lecture 13 · Act 1 (s01–s10):
// Completing the Diffusion ELBO: Mean Matching to Noise Prediction
// True 3B1B v4 Gold Standard: 100% pure English canvas, zero CJK, zero text clutter, zero camera jitter.
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  drawAxes2D,
  drawGlowDot,
  drawRing,
  offAt,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {texWithGloss} from '../../instruments';
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// Deterministic PRNG for reproducible particle clouds (zero Math.random, zero flicker).
function seeded(i: number, salt = 1): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Deterministic Box-Muller standard normal pair for 2D Gaussian particle clouds.
function gauss2D(i: number, salt = 1): readonly [number, number] {
  const u1 = Math.max(1e-4, seeded(i * 2 + 1, salt));
  const u2 = seeded(i * 2 + 2, salt + 17);
  const r = Math.sqrt(-2 * Math.log(u1));
  const th = 2 * Math.PI * u2;
  return [r * Math.cos(th), r * Math.sin(th)];
}

// Evaluate cubic Bezier point at parameter u in [0, 1].
function bezierAt(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const m = 1 - t;
  return [
    m * m * m * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * p1[0],
    m * m * m * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * p1[1],
  ];
}

// Draw a 1D normal density curve + shaded area on a 2D coordinate stage.
function drawGaussianBell(
  g: Stage,
  ax: ReturnType<typeof createAxes2D>,
  mu: number,
  sigma: number,
  scaleH: number,
  color: string,
  {
    a = 1,
    fillAlpha = 0.22,
    st = 3.4,
    glow = 10,
    steps = 88,
    main = true,
  }: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    steps?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const [xMin, xMax] = ax.xRange;
  const curvePts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const xv = mix(xMin, xMax, i / steps);
    const z = (xv - mu) / sigma;
    const yv = scaleH * Math.exp(-0.5 * z * z);
    curvePts.push([ax.px(xv), ax.py(yv)]);
  }
  const polyPts: Point[] = [[ax.px(xMin), ax.y0], ...curvePts, [ax.px(xMax), ax.y0]];
  g.poly(polyPts, {fill: color, a: a * fillAlpha, fillAlpha: 1, main: false});
  g.path(curvePts, color, st, a, main, false, glow);
}

// Draw a compact luminous neural-network layer motif (pure geometry, zero boxes).
function drawMiniNet(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
  a: number,
  main = false,
): void {
  if (a <= 0.005) return;
  const layers = [3, 4, 3];
  const xs = [cx - w * 0.5, cx, cx + w * 0.5];
  const nodes: Point[][] = layers.map((count, li) => {
    const arr: Point[] = [];
    for (let j = 0; j < count; j++) {
      const frac = count === 1 ? 0.5 : j / (count - 1);
      arr.push([xs[li], cy - h * 0.5 + frac * h]);
    }
    return arr;
  });
  for (let li = 0; li < layers.length - 1; li++) {
    for (const p0 of nodes[li]) {
      for (const p1 of nodes[li + 1]) {
        g.line([p0[0], p0[1], p1[0], p1[1]], color, 1.3, a * 0.42, false, false);
      }
    }
  }
  for (const col of nodes) {
    for (const [nx, ny] of col) {
      drawGlowDot(g, nx, ny, 5.2, color, {a, glow: 8, coreRatio: 0.45, main});
    }
  }
}

// ============================================================================
// Scene 01: s01_diffusion_to_foundation_arc (frames=2992, stable=[1378, 2543])
// ============================================================================
const s01_diffusion_to_foundation_arc: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const spineA = intro * 0.85;
  const pivotX = 760;
  const pivotY = 445;

  // Left half: Diffusion II particle cloud coalescing into a crisp geometric rose manifold.
  const diffCx = 415;
  const diffCy = 445;
  const diffR = 165;
  const coalesce = ease((f - 280) / 860);
  const leftHighlight = mix(0.65, 1.0, onAt(b, 474, 48)) * mix(1.0, 0.58, onAt(b, 1460, 60));

  drawRing(g, diffCx, diffCy, diffR + 28, P.blue, {st: 1.5, a: intro * 0.28 * leftHighlight, glow: 0, segs: 48, main: true});
  drawRing(g, diffCx, diffCy, diffR * 0.56, P.axis, {st: 1.1, a: intro * 0.24 * leftHighlight, glow: 0, segs: 36, main: false});

  const rosePts: Point[] = [];
  const roseSteps = 120;
  for (let i = 0; i <= roseSteps; i++) {
    const th = (i / roseSteps) * Math.PI * 2;
    const rad = diffR * (0.42 + 0.52 * Math.cos(3 * th) * Math.cos(3 * th));
    rosePts.push([diffCx + Math.cos(th) * rad, diffCy + Math.sin(th) * rad]);
  }
  g.path(rosePts, P.cyan, 2.6, intro * coalesce * 0.85 * leftHighlight, true, false, 10);

  const nParticles = 84;
  for (let i = 0; i < nParticles; i++) {
    const [gx, gy] = gauss2D(i, 11);
    const sx = diffCx + gx * 88;
    const sy = diffCy + gy * 88;
    const th = (i / nParticles) * Math.PI * 2;
    const rad = diffR * (0.42 + 0.52 * Math.cos(3 * th) * Math.cos(3 * th));
    const tx = diffCx + Math.cos(th) * rad;
    const ty = diffCy + Math.sin(th) * rad;
    const px = mix(sx, tx, coalesce);
    const py = mix(sy, ty, coalesce);
    const col = i % 3 === 0 ? P.lightCyan : P.cyan;
    g.dot(px, py, mix(3.4, 4.4, coalesce), col, intro * leftHighlight * mix(0.52, 0.92, coalesce), false, 6);
  }

  safeText(g, 'Diffusion II', diffCx, 185, 32, 'anchor', {color: P.cyan, a: intro * leftHighlight, weight: 700});
  const revTexA = onAt(b, 800, 36) * leftHighlight;
  g.tex(`\\textcolor{${P.lightCyan}}{p_\\theta(x_{t-1} \\mid x_t)} = \\mathcal{N}(\\mu_\\theta,\\, \\tilde{\\beta}_t I)`, diffCx, 720, 27, 'formula', {
    color: P.white,
    a: revTexA,
    write: onAt(b, 800, 48),
  });

  // Center golden turning-point spine & hub.
  const pivotOn = onAt(b, 310, 42);
  g.bezier(
    [diffCx + diffR + 30, diffCy],
    [645, diffCy],
    [690, pivotY],
    [pivotX - 24, pivotY],
    P.cyan,
    {st: 3.0, a: spineA * leftHighlight, t: ease((f - 160) / 70), arrow: true, main: true, glow: 8},
  );
  drawRing(g, pivotX, pivotY, 24, P.gold, {st: 2.8, a: intro * mix(0.35, 1, pivotOn), glow: 12, main: true});
  drawGlowDot(g, pivotX, pivotY, 9, P.gold, {a: intro * mix(0.35, 1, pivotOn), glow: 14, coreRatio: 0.45, main: true});

  // Right half: 4 constellation nodes for the upcoming Foundation Models arc.
  const fmOn = onAt(b, 1480, 48);
  const subTopic1 = onAt(b, 1910, 36);
  const subTopic2 = onAt(b, 1990, 36);
  const subTopic3 = onAt(b, 2050, 36);
  const arOn = onAt(b, 2240, 48);
  const rlOn = onAt(b, 2480, 48);
  const gpuOn = onAt(b, 2740, 48);

  const nodes: readonly {
    x: number;
    y: number;
    label: string;
    color: string;
    on: number;
    labelDy: number;
  }[] = [
    {x: 1055, y: 315, label: 'Foundation Models', color: P.gold, on: fmOn, labelDy: -64},
    {x: 1390, y: 230, label: 'Autoregressive LLMs', color: P.purple, on: arOn, labelDy: -62},
    {x: 1385, y: 575, label: 'Post-Training RL', color: P.green, on: rlOn, labelDy: 66},
    {x: 1685, y: 410, label: 'GPU Systems', color: P.orange, on: gpuOn, labelDy: 68},
  ];

  const edges: readonly [Point, Point, Point, Point, string, number][] = [
    [[pivotX + 24, pivotY], [855, 425], [935, 330], [1055 - 30, 315], P.gold, mix(0.24, 0.95, fmOn)],
    [[1055 + 30, 305], [1180, 280], [1265, 245], [1390 - 30, 230], P.purple, mix(0.22, 0.92, arOn)],
    [[1055 + 26, 338], [1160, 420], [1240, 550], [1385 - 30, 575], P.green, mix(0.22, 0.92, rlOn)],
    [[1390 + 28, 248], [1515, 295], [1585, 355], [1685 - 28, 395], P.orange, mix(0.20, 0.88, gpuOn)],
    [[1385 + 28, 560], [1510, 520], [1585, 465], [1685 - 28, 426], P.orange, mix(0.20, 0.88, gpuOn)],
  ];
  for (const [p0, c1, c2, p1, col, ea] of edges) {
    g.bezier(p0, c1, c2, p1, col, {st: 2.6, a: intro * ea, t: 1, arrow: true, main: true, glow: ea > 0.5 ? 10 : 0});
  }

  for (const nd of nodes) {
    const na = intro * mix(0.28, 1.0, nd.on);
    drawRing(g, nd.x, nd.y, 28, nd.color, {st: 2.6, a: na, glow: nd.on > 0.3 ? 12 : 0, main: true});
    drawRing(g, nd.x, nd.y, 40, nd.color, {st: 1.2, a: na * 0.42, glow: 0, main: true});
    drawGlowDot(g, nd.x, nd.y, 10, nd.color, {a: na, glow: nd.on > 0.3 ? 14 : 4, coreRatio: 0.45, main: true});
    safeText(g, nd.label, nd.x, nd.y + nd.labelDy, 26, 'anchor', {
      color: nd.on > 0.3 ? nd.color : P.gloss,
      a: intro * mix(0.32, 1.0, nd.on),
      weight: 700,
    });
  }

  const fmSub: readonly [number, number, string, number][] = [
    [940, 495, 'Linear Probe', subTopic1],
    [1060, 565, 'Finetuning', subTopic2],
    [1185, 495, 'LoRA', subTopic3],
  ];
  for (const [sx, sy, lbl, sa] of fmSub) {
    const a = intro * sa;
    if (a > 0.005) {
      g.line([1055, 345, sx, sy - 10], P.gold, 1.5, a * 0.55, false, false, true);
      drawGlowDot(g, sx, sy, 6.5, P.gold, {a, glow: 9, coreRatio: 0.4, main: false});
      safeText(g, lbl, sx, sy + 30, 21, 'gloss', {color: P.white, a});
    }
  }

  const railA = intro * mix(0.22, 0.72, fmOn);
  g.line([185, 785, 1735, 785], P.axis, 1.8, railA, true, true);
  g.dot(pivotX, 785, 5.5, P.gold, railA, false, 6);
  safeText(g, 'Today: Turning Point', pivotX, 825, 22, 'gloss', {color: P.gold, a: intro * pivotOn * 0.9});
};

// ============================================================================
// Scene 02: s02_forward_reverse_chain_recap (frames=2570, stable=[1210, 2184])
// ============================================================================
const s02_forward_reverse_chain_recap: Draw = (g, b) => {
  const intro = b.intro(0.45);

  const xs = [265, 555, 845, 1345, 1655] as const;
  const topY = 275;
  const botY = 535;
  const nodeR = 54;

  const fwd0 = onAt(b, 380, 36);
  const fwd1 = onAt(b, 680, 36);
  const fwd2 = onAt(b, 770, 36);
  const fwdT = onAt(b, 875, 42);
  const stdNormOn = onAt(b, 1050, 42);
  const revOn = onAt(b, 1380, 48);
  const netOn = onAt(b, 1780, 45);
  const meanHi = onAt(b, 2120, 36);
  const covHi = onAt(b, 2370, 36);

  for (let i = 0; i < xs.length; i++) {
    const ca = intro * mix(0.18, 0.34, revOn);
    g.line([xs[i], topY + nodeR + 12, xs[i], botY - nodeR - 12], P.axis, 1.4, ca, false, false, true);
  }

  texWithGloss(g, 'Forward Chain', 'q', 265, 145, 28, {
    align: 'center',
    glossColor: P.cyan,
    texColor: P.lightCyan,
    a: intro * mix(0.55, 1.0, fwd0),
    weight: 700,
  });
  texWithGloss(g, 'Reverse Model', 'p_\\theta', 265, 650, 28, {
    align: 'center',
    glossColor: P.gold,
    texColor: P.gold,
    a: intro * mix(0.28, 1.0, revOn),
    weight: 700,
  });

  const drawStateDisc = (cx: number, cy: number, noiseAmt: number, ringCol: string, a: number, main: boolean) => {
    if (a <= 0.005) return;
    drawRing(g, cx, cy, nodeR, ringCol, {st: 2.6, a, glow: a > 0.5 ? 8 : 0, segs: 40, main});
    const cleanA = a * (1 - noiseAmt * 0.92);
    if (cleanA > 0.04) {
      const pts: Point[] = [];
      for (let k = 0; k <= 48; k++) {
        const th = (k / 48) * Math.PI * 2;
        const r = nodeR * 0.62 * (0.45 + 0.55 * Math.cos(3 * th) * Math.cos(3 * th));
        pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
      }
      g.path(pts, P.white, 2.2, cleanA, false, false, 5);
    }
    const nDots = 34;
    for (let k = 0; k < nDots; k++) {
      const [gx, gy] = gauss2D(k, Math.round(cx));
      const th = (k / nDots) * Math.PI * 2;
      const r0 = nodeR * 0.58 * (0.45 + 0.55 * Math.cos(3 * th) * Math.cos(3 * th));
      const cleanX = cx + Math.cos(th) * r0;
      const cleanY = cy + Math.sin(th) * r0;
      const noisyX = cx + Math.max(-nodeR * 0.82, Math.min(nodeR * 0.82, gx * nodeR * 0.36));
      const noisyY = cy + Math.max(-nodeR * 0.82, Math.min(nodeR * 0.82, gy * nodeR * 0.36));
      const px = mix(cleanX, noisyX, noiseAmt);
      const py = mix(cleanY, noisyY, noiseAmt);
      g.dot(px, py, mix(2.2, 2.9, noiseAmt), ringCol, a * mix(0.25, 0.82, noiseAmt), false, 0);
    }
  };

  const topNodes: readonly {noise: number; latex: string; a: number}[] = [
    {noise: 0.0, latex: 'x_0', a: mix(0.42, 1.0, fwd0)},
    {noise: 0.24, latex: 'x_1', a: mix(0.32, 1.0, fwd1)},
    {noise: 0.48, latex: 'x_2', a: mix(0.30, 1.0, fwd2)},
    {noise: 0.78, latex: 'x_t', a: mix(0.28, 1.0, fwdT)},
    {noise: 1.0, latex: 'x_T', a: mix(0.32, 1.0, fwdT)},
  ];

  for (let i = 0; i < xs.length; i++) {
    drawStateDisc(xs[i], topY, topNodes[i].noise, P.cyan, intro * topNodes[i].a, true);
    g.tex(topNodes[i].latex, xs[i], topY - nodeR - 28, 28, 'formula', {
      color: P.lightCyan,
      a: intro * topNodes[i].a,
    });
  }

  const fwdArcs: readonly [number, number, number][] = [
    [0, 1, fwd1],
    [1, 2, fwd2],
    [3, 4, fwdT],
  ];
  for (const [ia, ib, aa] of fwdArcs) {
    const xA = xs[ia] + nodeR + 10;
    const xB = xs[ib] - nodeR - 10;
    const mid = (xA + xB) * 0.5;
    g.bezier([xA, topY - 12], [mid - 35, topY - 62], [mid + 35, topY - 62], [xB, topY - 12], P.cyan, {
      st: 3.0,
      a: intro * mix(0.25, 0.95, aa),
      t: 1,
      arrow: true,
      main: true,
      glow: aa > 0.4 ? 8 : 0,
    });
  }
  for (let k = -1; k <= 1; k++) {
    g.dot(1095 + k * 28, topY, 4.2, P.cyan, intro * mix(0.3, 0.9, fwdT), false, 4);
  }
  const snA = intro * stdNormOn;
  drawRing(g, xs[4], topY, nodeR + 16, P.lightCyan, {st: 1.8, a: snA * 0.65, glow: 10, segs: 40});
  safeText(g, 'Standard Normal', xs[4], 108, 24, 'anchor', {color: P.lightCyan, a: snA, weight: 700});
  g.tex('\\mathcal{N}(0, I)', xs[4], 144, 24, 'formula', {color: P.white, a: snA});

  const botNodes: readonly {latex: string}[] = [
    {latex: 'x_0'},
    {latex: 'x_1'},
    {latex: 'x_{t-1}'},
    {latex: 'x_t'},
    {latex: 'x_T'},
  ];
  const botA = intro * mix(0.24, 1.0, revOn);
  for (let i = 0; i < xs.length; i++) {
    drawStateDisc(xs[i], botY, topNodes[i].noise, P.gold, botA, true);
    g.tex(botNodes[i].latex, xs[i], botY + nodeR + 30, 28, 'formula', {
      color: P.gold,
      a: botA,
    });
  }
  const revArcs: readonly [number, number][] = [
    [4, 3],
    [2, 1],
    [1, 0],
  ];
  for (const [ia, ib] of revArcs) {
    const xA = xs[ia] - nodeR - 10;
    const xB = xs[ib] + nodeR + 10;
    const mid = (xA + xB) * 0.5;
    g.bezier([xA, botY + 12], [mid + 35, botY + 62], [mid - 35, botY + 62], [xB, botY + 12], P.gold, {
      st: 3.0,
      a: botA * 0.92,
      t: 1,
      arrow: true,
      main: true,
      glow: revOn > 0.4 ? 8 : 0,
    });
  }

  const stepX0 = xs[3] - nodeR - 12;
  const stepX1 = xs[2] + nodeR + 12;
  const stepMid = (stepX0 + stepX1) * 0.5;
  g.bezier([stepX0, botY - 8], [stepMid + 75, botY - 78], [stepMid - 75, botY - 78], [stepX1, botY - 8], P.gold, {
    st: 3.6,
    a: botA,
    t: 1,
    arrow: true,
    main: true,
    glow: 12,
  });
  drawMiniNet(g, stepMid, botY + 8, 128, 72, P.gold, intro * netOn, true);
  g.tex(`\\textcolor{${P.gold}}{p_\\theta(x_{t-1} \\mid x_t)}`, stepMid, botY - 72, 26, 'formula', {
    color: P.gold,
    a: intro * revOn,
  });

  const heroA = onAt(b, 1875, 36);
  g.tex(`\\textcolor{${P.gold}}{p_\\theta(x_{t-1} \\mid x_t)} = \\mathcal{N}\\!\\left(x_{t-1};\\; \\textcolor{${P.gold}}{\\mu_\\theta(x_t, t)},\\; \\textcolor{${P.lightCyan}}{\\tilde{\\beta}_t I}\\right)`, 960, 775, 40, 'formula', {
    color: P.white,
    a: heroA,
    write: onAt(b, 1880, 54),
  });
  if (meanHi > 0.01) {
    g.line([1048, 818, 1188, 818], P.gold, 3.0, meanHi * 0.9, false, false, false, 10);
  }
  if (covHi > 0.01) {
    g.line([1212, 818, 1278, 818], P.lightCyan, 3.0, covHi * 0.9, false, false, false, 10);
  }
};

// ============================================================================
// Scene 03: s03_elbo_three_parts_decomposition (frames=2540, stable=[1192, 2159])
// ============================================================================
const s03_elbo_three_parts_decomposition: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const [eq1Out, eq2In] = phaseSwap((f - 905) / 85);

  if (eq1Out > 0.005) {
    g.tex(`\\log \\textcolor{${P.gold}}{p_\\theta(x_0)} = \\log \\int p_\\theta(x_{0:T})\\,dx_{1:T}`, 960, 148, 40, 'formula', {
      color: P.white,
      a: intro * eq1Out,
      write: onAt(b, 48, 50),
    });
  }
  if (eq2In > 0.005) {
    g.tex(`\\log p_\\theta(x_0) \\;\\ge\\; \\textcolor{${P.cyan}}{\\mathcal{L}_{\\mathrm{ELBO}}(x_0; q)} = \\mathbb{E}_{\\textcolor{${P.cyan}}{q}}\\!\\left[\\log \\frac{p_\\theta(x_{0:T})}{q(x_{1:T} \\mid x_0)}\\right]`, 960, 148, 36, 'formula', {
      color: P.white,
      a: eq2In,
    });
  }

  const [trajOut, treeIn] = phaseSwap((f - 1555) / 95);

  if (trajOut > 0.005) {
    const ta = intro * trajOut;
    const xLeft = 240;
    const xRight = 1680;
    const midY = 515;
    const qHighlight = onAt(b, 1140, 48);

    for (let k = -5; k <= 5; k++) {
      const spread = k * 34;
      const isCenter = Math.abs(k) <= 1;
      const col = isCenter && qHighlight > 0.2 ? P.cyan : k % 2 === 0 ? P.blue : P.purple;
      const la = ta * (isCenter ? mix(0.45, 0.92, qHighlight) : mix(0.48, 0.24, qHighlight));
      g.bezier(
        [xLeft, midY],
        [620, midY + spread * 1.15],
        [1260, midY - spread * 0.95],
        [xRight, midY + spread * 0.85],
        col,
        {st: isCenter ? 3.2 : 1.8, a: la, t: ease((f - 200) / 140), main: isCenter, glow: isCenter ? 8 : 0},
      );
    }

    const tNodes: readonly {x: number; latex: string}[] = [
      {x: 240, latex: 'x_0'},
      {x: 560, latex: 'x_1'},
      {x: 880, latex: 'x_2'},
      {x: 1280, latex: 'x_t'},
      {x: 1680, latex: 'x_T'},
    ];
    for (let i = 0; i < tNodes.length; i++) {
      g.line([tNodes[i].x, 305, tNodes[i].x, 725], P.axis, 1.3, ta * 0.42, false, i === 0 || i === 4, true);
      g.tex(tNodes[i].latex, tNodes[i].x, 762, 27, 'formula', {
        color: i === 0 ? P.gold : P.lightCyan,
        a: ta * 0.92,
      });
    }
    drawGlowDot(g, xLeft, midY, 11, P.gold, {a: ta, glow: 14, coreRatio: 0.45, main: true});
    safeText(g, 'ELBO Bound', 960, 272, 26, 'anchor', {color: P.cyan, a: ta * onAt(b, 1020, 40), weight: 700});
    g.tex(`\\textcolor{${P.cyan}}{q(x_{1:T} \\mid x_0)}`, 960, 820, 30, 'formula', {
      color: P.cyan,
      a: ta * qHighlight,
    });
  }

  if (treeIn > 0.005) {
    const cols: readonly {
      x: number;
      color: string;
      title: string;
      sym: {latex: string};
      eq: {latex: string};
      on: number;
      writeStart: number;
    }[] = [
      {
        x: 315,
        color: P.coral,
        title: 'Prior',
        sym: {latex: 'L_T'},
        eq: {latex: '\\mathrm{KL}\\!\\big(q(x_T \\mid x_0) \\,\\|\\, p_\\theta(x_T)\\big)'},
        on: onAt(b, 1880, 42),
        writeStart: 1900,
      },
      {
        x: 960,
        color: P.cyan,
        title: 'Denoising',
        sym: {latex: '\\sum_{t=2}^T L_{t-1}'},
        eq: {latex: '\\mathrm{KL}\\!\\big(q(x_{t-1} \\mid x_t, x_0) \\,\\|\\, p_\\theta(x_{t-1} \\mid x_t)\\big)'},
        on: onAt(b, 2060, 42),
        writeStart: 2075,
      },
      {
        x: 1605,
        color: P.gold,
        title: 'Reconstruction',
        sym: {latex: 'L_0'},
        eq: {latex: '-\\mathbb{E}_q\\!\\left[\\log p_\\theta(x_0 \\mid x_{1:T})\\right]'},
        on: onAt(b, 2375, 42),
        writeStart: 2385,
      },
    ];

    const hubY = 232;
    drawGlowDot(g, 960, hubY, 8, P.white, {a: treeIn, glow: 10, main: true});

    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      const ca = treeIn * mix(0.32, 1.0, c.on);
      g.bezier(
        [960, hubY],
        [mix(960, c.x, 0.35), 315],
        [c.x, 325],
        [c.x, 415],
        c.color,
        {st: 3.2, a: ca, t: ease((f - 1615) / 72), arrow: true, main: true, glow: c.on > 0.3 ? 10 : 0},
      );

      g.line([c.x - 165, 442, c.x + 165, 442], c.color, 2.6, ca * 0.85, false, true, false, c.on > 0.3 ? 8 : 0);

      safeText(g, c.title, c.x, 478, 26, 'anchor', {color: c.color, a: ca, weight: 700});
      g.tex(c.sym.latex, c.x, 565, i === 1 ? 38 : 44, 'formula', {
        color: c.color,
        a: ca,
      });

      const wProg = onAt(b, c.writeStart, 42);
      g.tex(c.eq.latex, c.x, 678, i === 1 ? 23 : 24, 'formula', {
        color: P.white,
        a: treeIn * c.on,
        write: wProg,
      });

      const iconY = 768;
      if (i === 0) {
        drawRing(g, c.x, iconY, 26, P.coral, {st: 2.2, a: ca * 0.8, glow: 6, main: true});
        for (let d = 0; d < 12; d++) {
          const [gx, gy] = gauss2D(d, 41);
          g.dot(c.x + gx * 9, iconY + gy * 9, 2.3, P.coral, ca * 0.75, false, 0);
        }
      } else if (i === 1) {
        for (let k = -2; k <= 2; k++) {
          const nx = c.x + k * 54;
          drawGlowDot(g, nx, iconY, 7.5, P.cyan, {a: ca * 0.88, glow: 8, coreRatio: 0.4, main: true});
          if (k < 2) g.line([nx + 12, iconY, nx + 42, iconY], P.lightCyan, 2.0, ca * 0.72, true, false);
        }
      } else {
        drawRing(g, c.x, iconY, 26, P.gold, {st: 2.4, a: ca * 0.85, glow: 8, main: true});
        drawGlowDot(g, c.x, iconY, 8.5, P.white, {a: ca * 0.9, glow: 10, coreRatio: 0.5, main: true});
      }
    }
  }
};

// ============================================================================
// Scene 04: s04_prior_kl_vanishes (frames=2408, stable=[1120, 2047])
// 3D cinema3d.ts dual overlapping Gaussian bell surfaces!
// ============================================================================
const s04_prior_kl_vanishes: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const [topOut, topIn] = phaseSwap((f - 2210) / 80);
  if (topOut > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{L_T} = \\mathrm{KL}\\!\\Big(\\textcolor{${P.cyan}}{q(x_T \\mid x_0)} \\;\\Big\\|\\; \\textcolor{${P.gold}}{p_\\theta(x_T)}\\Big)`, 960, 106, 38, 'formula', {
      color: P.white,
      a: intro * topOut,
      write: onAt(b, 130, 48),
    });
  }
  if (topIn > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{L_T} = \\mathrm{KL}\\!\\Big(\\textcolor{${P.cyan}}{q(x_T \\mid x_0)} \\;\\Big\\|\\; \\textcolor{${P.gold}}{p_\\theta(x_T)}\\Big) \\;\\longrightarrow\\; \\textcolor{${P.green}}{0}`, 960, 106, 38, 'formula', {
      color: P.white,
      a: topIn,
    });
  }

  const mergeT = ease((f - 1650) / 580);
  const fact1On = onAt(b, 980, 45);
  const fact2On = onAt(b, 1650, 45);
  const klZeroOn = onAt(b, 2240, 42);

  const yaw = mix(-0.74, -0.48, ease(f / 2408));
  const cam = makeCam3D({
    yaw,
    pitch: 0.44,
    dist: 6.8,
    cx: 715,
    cy: 495,
    scale: 760,
    target: [0, 0, 0.58],
  });

  drawGrid3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    z: 0,
    stepX: 0.55,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.68,
    st: 1.2,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    zRange: [0, 2.25],
    origin: [-2.2, -2.2, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.72,
    st: 1.9,
    main: true,
  });

  const mux = 1.02 * (1 - mergeT);
  const muy = -0.45 * (1 - mergeT);
  const sigQ = mix(0.60, 1.0, mergeT);
  const peakQ = mix(2.05, 1.55, mergeT);
  const peakP = 1.55;

  drawSurfaces3D(g, cam, [
    {
      fn: (u, v) => peakP * Math.exp(-(u * u + v * v) / 2.0),
      uRange: [-2.2, 2.2],
      vRange: [-2.2, 2.2],
      opts: {
        nu: 20,
        nv: 20,
        color: P.gold,
        color2: P.orange,
        wireColor: P.gold,
        wireSt: 0.65,
        a: intro * 0.52,
        shadeStrength: 0.50,
        yMaxScreen: 850,
        main: true,
      },
    },
    {
      fn: (u, v) => {
        const du = u - mux;
        const dv = v - muy;
        return peakQ * Math.exp(-(du * du + dv * dv) / (2 * sigQ * sigQ));
      },
      uRange: [-2.2, 2.2],
      vRange: [-2.2, 2.2],
      opts: {
        nu: 20,
        nv: 20,
        color: P.cyan,
        color2: P.blue,
        wireColor: P.lightCyan,
        wireSt: 0.65,
        a: intro * 0.56,
        shadeStrength: 0.50,
        yMaxScreen: 850,
        main: true,
      },
    },
  ]);

  const ridgeP: Vec3[] = [];
  const ridgeQ: Vec3[] = [];
  for (let i = 0; i <= 48; i++) {
    const u = mix(-2.2, 2.2, i / 48);
    ridgeP.push([u, 0, peakP * Math.exp(-(u * u) / 2.0) + 0.02]);
    const du = u - mux;
    ridgeQ.push([u, muy, peakQ * Math.exp(-(du * du) / (2 * sigQ * sigQ)) + 0.02]);
  }
  drawCurve3D(g, cam, ridgeP, P.gold, {st: 3.0, a: intro * 0.92, glow: 8, main: false});
  drawCurve3D(g, cam, ridgeQ, P.lightCyan, {st: 3.0, a: intro * 0.95, glow: 8, main: false});

  const rx = 1585;

  const f1A = intro * mix(0.28, 1.0, fact1On);
  g.line([1385, 240, 1785, 240], P.gold, 2.4, f1A * 0.8, false, true);
  safeText(g, 'Fixed Prior', rx, 274, 27, 'anchor', {color: P.gold, a: f1A, weight: 700});
  g.tex(`p_\\theta(x_T) = \\mathcal{N}(0, I)`, rx, 332, 28, 'formula', {color: P.white, a: f1A});
  g.tex(`\\nabla_\\theta L_T = 0`, rx, 392, 28, 'formula', {
    color: P.gold,
    a: intro * onAt(b, 1360, 40),
  });

  const f2A = intro * mix(0.26, 1.0, fact2On);
  g.line([1385, 470, 1785, 470], P.cyan, 2.4, f2A * 0.8, false, true);
  safeText(g, 'Signal Washed Out', rx, 506, 27, 'anchor', {color: P.cyan, a: f2A, weight: 700});

  const alphaBar = mix(0.45, 0.0, mergeT);
  const barX = 1410;
  const barW = 350;
  const barY = 568;
  g.line([barX, barY, barX + barW, barY], P.axis, 4.0, f2A * 0.55, false, false);
  if (alphaBar > 0.004) {
    g.line([barX, barY, barX + barW * (alphaBar / 0.45), barY], P.cyan, 5.5, f2A, false, false, false, 8);
  }
  drawGlowDot(g, barX + barW * (alphaBar / 0.45), barY, 7, P.lightCyan, {a: f2A, glow: 10});
  g.tex(`\\bar{\\alpha}_T \\to 0`, rx, 616, 28, 'formula', {color: P.lightCyan, a: f2A});

  const klVal = Math.pow(1 - mergeT, 2.2);
  const klY = 708;
  g.line([barX, klY, barX + barW, klY], P.axis, 4.0, intro * 0.5, false, true);
  if (klVal > 0.004) {
    g.line([barX, klY, barX + barW * klVal, klY], P.coral, 6.0, intro * 0.92, false, false, false, 8);
  }
  // Smooth crossfade from L_T to KL -> 0 (zero 1-frame ternary flip).
  const [klOldA, klNewA] = phaseSwap((f - 2220) / 70);
  if (klOldA > 0.005) {
    g.tex(`\\textcolor{${P.coral}}{L_T}`, rx, 760, 30, 'formula', {color: P.white, a: intro * 0.95 * klOldA});
  }
  if (klNewA > 0.005) {
    g.tex(`\\textcolor{${P.green}}{\\mathrm{KL} \\to 0}`, rx, 760, 30, 'formula', {color: P.white, a: intro * 0.95 * klNewA});
  }
  void klZeroOn;
};

// ============================================================================
// Scene 05: s05_joint_gaussian_posterior (frames=2194, stable=[1030, 1865])
// ============================================================================
const s05_joint_gaussian_posterior: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const [eq1Out, eq2In] = phaseSwap((f - 905) / 85);
  if (eq1Out > 0.005) {
    g.tex(`L_{t-1} = \\mathrm{KL}\\!\\Big(\\textcolor{${P.cyan}}{q(x_{t-1} \\mid x_t, x_0)} \\;\\Big\\|\\; \\textcolor{${P.gold}}{p_\\theta(x_{t-1} \\mid x_t)}\\Big)`, 960, 104, 36, 'formula', {
      color: P.white,
      a: intro * eq1Out,
      write: onAt(b, 60, 48),
    });
  }
  if (eq2In > 0.005) {
    g.tex(`\\textcolor{${P.cyan}}{q(x_{t-1} \\mid x_t, x_0)} = \\mathcal{N}\\!\\Big(\\textcolor{${P.gold}}{\\tilde{\\mu}_t(x_t, x_0)},\\; \\textcolor{${P.lightCyan}}{\\tilde{\\beta}_t I}\\Big)`, 960, 104, 38, 'formula', {
      color: P.white,
      a: eq2In,
    });
  }

  const pinOn = onAt(b, 1020, 42);
  const scaleNoiseOn = onAt(b, 1280, 45);
  const jointOn = onAt(b, 1620, 48);
  const sliceOn = onAt(b, 1880, 48);

  const pinX = 225;
  const pinY = 495;
  const pinA = intro * mix(0.45, 1.0, pinOn);
  drawRing(g, pinX, pinY, 34, P.white, {st: 1.8, a: pinA * 0.45, glow: 0, main: true});
  drawRing(g, pinX, pinY, 20, P.lightCyan, {st: 2.5, a: pinA * 0.85, glow: 10, main: true});
  drawGlowDot(g, pinX, pinY, 9.5, P.white, {a: pinA, glow: 14, coreRatio: 0.5, main: true});
  texWithGloss(g, 'Condition on', 'x_0', pinX, 392, 26, {
    align: 'center',
    glossColor: P.white,
    texColor: P.lightCyan,
    a: pinA,
    weight: 700,
  });

  const rayA = intro * mix(0.28, 0.92, scaleNoiseOn);
  g.bezier([pinX + 36, pinY - 12], [380, 445], [470, 405], [585, 425], P.cyan, {
    st: 2.6,
    a: rayA,
    t: 1,
    arrow: true,
    main: true,
    glow: scaleNoiseOn > 0.3 ? 8 : 0,
  });
  g.bezier([pinX + 36, pinY + 12], [380, 545], [470, 585], [585, 565], P.lightCyan, {
    st: 2.6,
    a: rayA,
    t: 1,
    arrow: true,
    main: false,
    glow: scaleNoiseOn > 0.3 ? 8 : 0,
  });
  g.tex(`x_t = \\sqrt{\\alpha_t}\\,x_{t-1} + \\sqrt{\\beta_t}\\,\\epsilon_t`, 345, 685, 24, 'formula', {
    color: P.lightCyan,
    a: intro * scaleNoiseOn,
  });

  const ax = createAxes2D({
    x0: 630,
    y0: 780,
    x1: 1260,
    y1: 260,
    xRange: [-3.2, 3.2],
    yRange: [-3.2, 3.2],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.88,
    xTicks: [-2, 0, 2],
    yTicks: [-2, 0, 2],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex('x_t', ax.x1 + 42, ax.y0 + 2, 28, 'formula', {color: P.cyan, a: intro * 0.92});
  g.tex('x_{t-1}', ax.x0 - 44, ax.y1 - 8, 28, 'formula', {color: P.lightCyan, a: intro * 0.92});

  const jA = intro * mix(0.45, 1.0, jointOn);
  const rho = 0.78;
  const sig1 = 1.12;
  const sig2 = 1.05;
  const cX = 0.15;
  const cY = 0.15;
  const levels = [2.45, 1.85, 1.25, 0.68] as const;
  const fills = [0.09, 0.14, 0.21, 0.30] as const;
  for (let li = 0; li < levels.length; li++) {
    const r = levels[li];
    const pts: Point[] = [];
    const nSeg = 72;
    for (let k = 0; k <= nSeg; k++) {
      const th = (k / nSeg) * Math.PI * 2;
      const z1 = r * Math.cos(th);
      const z2 = r * Math.sin(th);
      const xv = cX + sig1 * z1;
      const yv = cY + sig2 * (rho * z1 + Math.sqrt(1 - rho * rho) * z2);
      pts.push([ax.px(xv), ax.py(yv)]);
    }
    g.poly(pts, {
      fill: li >= 2 ? P.cyan : P.blue,
      line: li === 0 || li === 2 ? P.lightCyan : P.cyan,
      st: li === 2 ? 2.4 : 1.5,
      a: jA,
      fillAlpha: fills[li],
      main: li === 0,
      glow: li === 2 && jointOn > 0.3 ? 8 : 0,
    });
  }
  safeText(g, 'Joint Gaussian', (ax.x0 + ax.x1) * 0.5, 192, 27, 'anchor', {
    color: P.cyan,
    a: intro * mix(0.35, 1.0, jointOn),
    weight: 700,
  });

  const sliceEnter = ease((f - 1700) / 140);
  const xSlice = mix(0.15, 1.05, sliceEnter);
  const sx = ax.px(xSlice);
  const condMu = cY + rho * (sig2 / sig1) * (xSlice - cX);
  const condSig = sig2 * Math.sqrt(1 - rho * rho);
  const sliceLineA = intro * mix(0.25, 1.0, sliceOn);

  g.line([sx, ax.y0, sx, ax.y1 - 8], P.gold, 3.0, sliceLineA, false, true, false, sliceOn > 0.3 ? 12 : 0);
  drawGlowDot(g, sx, ax.py(condMu), 7.5, P.gold, {a: sliceLineA, glow: 12, coreRatio: 0.45});
  g.tex('x_t', sx + 24, ax.y1 + 14, 25, 'formula', {color: P.gold, a: sliceLineA});

  const sliceBaseX = 1420;
  const sliceAmpW = 325;
  const sliceCurvePts: Point[] = [];
  const sliceSteps = 84;
  for (let i = 0; i <= sliceSteps; i++) {
    const yv = mix(-3.0, 3.0, i / sliceSteps);
    const z = (yv - condMu) / condSig;
    const density = Math.exp(-0.5 * z * z);
    sliceCurvePts.push([sliceBaseX + density * sliceAmpW, ax.py(yv)]);
  }
  const slicePolyPts: Point[] = [[sliceBaseX, ax.py(-3.0)], ...sliceCurvePts, [sliceBaseX, ax.py(3.0)]];

  g.line([sliceBaseX, ax.y0, sliceBaseX, ax.y1], P.gloss, 2.0, sliceLineA * 0.85, true, true);
  g.line([sx, ax.py(condMu), sliceBaseX + sliceAmpW, ax.py(condMu)], P.gold, 1.6, sliceLineA * 0.65, false, false, true);
  g.line([sx, ax.py(condMu + condSig), sliceBaseX + sliceAmpW * 0.606, ax.py(condMu + condSig)], P.gold, 1.2, sliceLineA * 0.38, false, false, true);
  g.line([sx, ax.py(condMu - condSig), sliceBaseX + sliceAmpW * 0.606, ax.py(condMu - condSig)], P.gold, 1.2, sliceLineA * 0.38, false, false, true);

  g.poly(slicePolyPts, {fill: P.gold, a: sliceLineA * 0.28, fillAlpha: 1, main: false});
  g.path(sliceCurvePts, P.gold, 3.4, sliceLineA, true, false, sliceOn > 0.3 ? 12 : 0);

  safeText(g, 'Gaussian Slice', sliceBaseX + 155, 192, 27, 'anchor', {
    color: P.gold,
    a: sliceLineA,
    weight: 700,
  });
  g.tex('\\tilde{\\mu}_t', sliceBaseX + sliceAmpW + 34, ax.py(condMu), 26, 'formula', {
    color: P.gold,
    a: sliceLineA,
  });
};

// ============================================================================
// Scene 06: s06_equal_variance_kl_means (frames=2287, stable=[1072, 1944])
// ============================================================================
const s06_equal_variance_kl_means: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const linOn = onAt(b, 820, 42);
  const betaOn = onAt(b, 1080, 42);
  const matchVarT = ease((f - 1510) / 170);
  const closeGapT = ease((f - 1880) / 310);

  const ax = createAxes2D({
    x0: 130,
    y0: 610,
    x1: 1120,
    y1: 205,
    xRange: [-3.8, 3.4],
    yRange: [0, 1.25],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.88,
    xTicks: [-3, -2, -1, 0, 1, 2, 3],
    yTicks: [0.5, 1.0],
    gridAlpha: 0.12,
    main: true,
  });

  const muTilde = 0.95;
  const sigTrue = 0.86;
  drawGaussianBell(g, ax, muTilde, sigTrue, 1.02, P.cyan, {
    a: intro * 0.95,
    fillAlpha: 0.22,
    st: 3.4,
    glow: 10,
    main: true,
  });

  const muTheta = mix(-1.45, -0.15, closeGapT);
  const sigModel = mix(1.24, sigTrue, matchVarT);
  const hModel = mix(0.76, 1.02, matchVarT);
  drawGaussianBell(g, ax, muTheta, sigModel, hModel, P.gold, {
    a: intro * 0.95,
    fillAlpha: 0.22,
    st: 3.4,
    glow: 10,
    main: true,
  });

  const sxTrue = ax.px(muTilde);
  const sxModel = ax.px(muTheta);
  const pyTrue = ax.py(1.02);
  const pyModel = ax.py(hModel);
  g.line([sxTrue, ax.y0, sxTrue, pyTrue], P.cyan, 1.8, intro * 0.72, false, false, true);
  g.line([sxModel, ax.y0, sxModel, pyModel], P.gold, 1.8, intro * 0.72, false, false, true);
  g.tex('\\tilde{\\mu}_t', sxTrue, pyTrue - 28, 30, 'formula', {color: P.cyan, a: intro});
  g.tex('\\mu_\\theta', sxModel, pyModel - 28, 30, 'formula', {color: P.gold, a: intro});

  if (matchVarT > 0.05) {
    const calY = ax.py(0.61);
    const halfPx = ax.px(sigTrue) - ax.px(0);
    g.line([sxTrue - halfPx, calY, sxTrue + halfPx, calY], P.lightCyan, 2.4, matchVarT * 0.85, false, false);
    g.line([sxModel - halfPx, calY, sxModel + halfPx, calY], P.gold, 2.4, matchVarT * 0.85, false, false);
    safeText(g, 'Matched Variance', 625, 114, 27, 'anchor', {color: P.lightCyan, a: matchVarT, weight: 700});
  }

  const distA = intro * onAt(b, 1800, 42);
  if (distA > 0.01) {
    const dy = ax.py(1.22);
    g.line([sxModel + 10, dy, sxTrue - 10, dy], P.coral, 3.2, distA, true, false, false, 10);
    g.line([sxTrue - 10, dy, sxModel + 10, dy], P.coral, 3.2, distA, true, false, false, 10);
    safeText(g, 'Mean Distance', (sxModel + sxTrue) * 0.5, dy - 28, 24, 'anchor', {
      color: P.coral,
      a: distA,
      weight: 700,
    });
  }

  const rx = 1525;
  const segA = intro * mix(0.32, 1.0, linOn);
  safeText(g, 'Linear Interpolation', rx, 190, 26, 'anchor', {color: P.lightCyan, a: segA, weight: 700});

  const pX0: Point = [1275, 315];
  const pXt: Point = [1775, 255];
  const pMu: Point = [mix(pX0[0], pXt[0], 0.58), mix(pX0[1], pXt[1], 0.58)];
  g.line([pX0[0], pX0[1], pXt[0], pXt[1]], P.lightCyan, 3.0, segA * 0.88, false, true, false, 6);
  drawGlowDot(g, pX0[0], pX0[1], 8.5, P.white, {a: segA, glow: 10, main: true});
  drawGlowDot(g, pXt[0], pXt[1], 8.5, P.cyan, {a: segA, glow: 10, main: true});
  drawGlowDot(g, pMu[0], pMu[1], 9.5, P.gold, {a: segA, glow: 14, coreRatio: 0.45, main: true});
  g.tex('x_0', pX0[0], pX0[1] + 32, 26, 'formula', {color: P.white, a: segA});
  g.tex('x_t', pXt[0], pXt[1] + 32, 26, 'formula', {color: P.cyan, a: segA});
  g.tex('\\tilde{\\mu}_t', pMu[0], pMu[1] - 32, 26, 'formula', {color: P.gold, a: segA});

  g.tex(`\\tilde{\\mu}_t = \\frac{\\sqrt{\\bar{\\alpha}_{t-1}}\\,\\beta_t}{1-\\bar{\\alpha}_t}\\,x_0 + \\frac{\\sqrt{\\alpha_t}(1-\\bar{\\alpha}_{t-1})}{1-\\bar{\\alpha}_t}\\,x_t`, rx, 420, 22, 'formula', {
    color: P.white,
    a: intro * linOn,
    write: onAt(b, 860, 48),
  });

  g.line([1265, 488, 1785, 488], P.axis, 1.6, intro * betaOn * 0.7, false, true);
  g.tex(`\\textcolor{${P.lightCyan}}{\\tilde{\\beta}_t} = \\frac{1 - \\bar{\\alpha}_{t-1}}{1 - \\bar{\\alpha}_t}\\,\\beta_t = \\textcolor{${P.gold}}{\\sigma_t^2}`, rx, 555, 27, 'formula', {
    color: P.white,
    a: intro * betaOn,
    write: onAt(b, 1085, 48),
  });

  const heroA = onAt(b, 1850, 36);
  g.tex(`L_{t-1} = \\mathbb{E}_q\\!\\left[\\frac{1}{2\\textcolor{${P.lightCyan}}{\\tilde{\\beta}_t}}\\,\\Big\\|\\textcolor{${P.cyan}}{\\tilde{\\mu}_t(x_t, x_0)} - \\textcolor{${P.gold}}{\\mu_\\theta(x_t, t)}\\Big\\|_2^2\\right]`, 960, 765, 38, 'formula', {
    color: P.white,
    a: heroA,
    write: onAt(b, 1855, 50),
  });
};

// ============================================================================
// Scene 07: s07_reparameterize_to_noise (frames=2221, stable=[1030, 1888])
// ============================================================================
const s07_reparameterize_to_noise: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const fwdOn = onAt(b, 220, 40);
  const invOn = onAt(b, 735, 40);
  const subArcT = ease((f - 820) / 110);
  const hardcodeOn = onAt(b, 1680, 42);
  const netOn = onAt(b, 1920, 42);

  g.tex(`\\textcolor{${P.cyan}}{x_t} = \\sqrt{\\bar{\\alpha}_t}\\,\\textcolor{${P.coral}}{x_0} + \\sqrt{1 - \\bar{\\alpha}_t}\\,\\textcolor{${P.green}}{\\hat{\\epsilon}_t}`, 520, 185, 34, 'formula', {
    color: P.white,
    a: intro * mix(0.25, 1.0, fwdOn),
    write: onAt(b, 240, 48),
  });
  g.line([170, 265, 870, 265], P.cyan, 2.0, intro * 0.55, false, true);
  g.line([1050, 265, 1750, 265], P.gold, 2.0, intro * mix(0.22, 0.72, invOn), false, true);

  g.bezier([855, 185], [925, 130], [995, 130], [1055, 185], P.gold, {
    st: 3.0,
    a: intro * invOn,
    t: ease((f - 735) / 55),
    arrow: true,
    main: true,
    glow: 10,
  });
  texWithGloss(g, 'Eliminate', 'x_0', 960, 102, 25, {
    align: 'center',
    glossColor: P.coral,
    texColor: P.coral,
    a: intro * invOn,
    weight: 700,
  });

  g.tex(`\\textcolor{${P.coral}}{x_0} = \\frac{1}{\\sqrt{\\bar{\\alpha}_t}}\\!\\left(\\textcolor{${P.cyan}}{x_t} - \\sqrt{1 - \\bar{\\alpha}_t}\\,\\textcolor{${P.green}}{\\hat{\\epsilon}_t}\\right)`, 1400, 185, 34, 'formula', {
    color: P.white,
    a: intro * invOn,
    write: onAt(b, 750, 46),
  });

  if (subArcT > 0.01) {
    g.bezier([1400, 275], [1400, 355], [1160, 345], [1060, 395], P.gold, {
      st: 3.0,
      a: intro * subArcT * 0.9,
      t: subArcT,
      arrow: true,
      main: true,
      glow: 10,
    });
  }

  const [muOldOut, muNewIn] = phaseSwap((f - 870) / 85);
  if (muOldOut > 0.005) {
    g.tex(`\\tilde{\\mu}_t(x_t, \\textcolor{${P.coral}}{x_0}) = \\frac{\\sqrt{\\bar{\\alpha}_{t-1}}\\,\\beta_t}{1 - \\bar{\\alpha}_t}\\,\\textcolor{${P.coral}}{x_0} + \\frac{\\sqrt{\\alpha_t}(1 - \\bar{\\alpha}_{t-1})}{1 - \\bar{\\alpha}_t}\\,\\textcolor{${P.cyan}}{x_t}`, 960, 465, 34, 'formula', {
      color: P.white,
      a: intro * muOldOut,
    });
  }
  if (muNewIn > 0.005) {
    g.tex(`\\tilde{\\mu}_t(x_t, x_0) = \\frac{1}{\\sqrt{\\alpha_t}}\\!\\left(\\textcolor{${P.cyan}}{x_t} - \\frac{\\beta_t}{\\sqrt{1 - \\bar{\\alpha}_t}}\\,\\textcolor{${P.green}}{\\hat{\\epsilon}_t}\\right)`, 960, 465, 42, 'formula', {
      color: P.white,
      a: muNewIn,
    });
  }

  const railBottomY = 795;
  g.line([185, 575, 625, 575], P.axis, 1.4, intro * mix(0.25, 0.50, hardcodeOn), false, true, true);
  g.line([1560, 575, 1735, 575], P.axis, 1.4, intro * mix(0.25, 0.50, hardcodeOn), false, true, true);
  g.line([185, railBottomY, 1735, railBottomY], P.axis, 1.4, intro * mix(0.22, 0.52, hardcodeOn), false, true);

  if (hardcodeOn > 0.01) {
    g.line([954, 520, 954, 628], P.cyan, 2.8, hardcodeOn * 0.9, true, true, false, 8);
    texWithGloss(g, 'Known', 'x_t', 896, 575, 25, {
      align: 'right',
      glossColor: P.cyan,
      texColor: P.cyan,
      a: hardcodeOn,
      weight: 700,
    });

    g.line([1226, 520, 1226, 628], P.gold, 2.8, hardcodeOn * 0.9, true, true, false, 10);
    texWithGloss(g, 'Noise Network', '\\epsilon_\\theta', 1284, 575, 25, {
      align: 'left',
      glossColor: P.gold,
      texColor: P.gold,
      a: hardcodeOn,
      weight: 700,
    });
  }

  g.tex(`\\textcolor{${P.gold}}{\\mu_\\theta(x_t, t)} = \\frac{1}{\\sqrt{\\alpha_t}}\\!\\left(\\textcolor{${P.cyan}}{x_t} - \\frac{\\beta_t}{\\sqrt{1 - \\bar{\\alpha}_t}}\\,\\textcolor{${P.gold}}{\\epsilon_\\theta(x_t, t)}\\right)`, 960, 700, 42, 'formula', {
    color: P.white,
    a: hardcodeOn,
    write: onAt(b, 1760, 52),
  });

  drawMiniNet(g, 1650, 700, 118, 76, P.gold, intro * netOn, true);
};

// ============================================================================
// Scene 08: s08_boundary_l0_unification_plate (frames=2229, stable=[1042, 1895])
// 300gsm Archival Cotton-Paper Derivation Plate #1 — 100% PURE ENGLISH, ZERO CJK!
// ============================================================================
const s08_boundary_l0_unification_plate: Draw = (g, b) => {
  const intro = b.intro(0.45);

  // FIRST mark emitted: 300gsm archival cotton-rag sheet (w = 84.4%, h = 84.0%, bottom y = 840 <= 875).
  g.paper([150, 92, 1620, 748], intro, 1308);

  g.booktabsRule(210, 1710, 114, PAPER_INK.carbon, {a: intro, t: onAt(b, 12, 34), double: true, seed: 801});
  texWithGloss(g, 'Boundary Term', 'L_0 \\; (t = 1)', 220, 148, 25, {
    align: 'left',
    glossColor: PAPER_INK.carbon,
    texColor: PAPER_INK.prussian,
    a: intro,
    weight: 700,
  });
  safeText(g, 'Markov Property & Unification', 1700, 148, 22, 'gloss', {
    align: 'right',
    color: PAPER_INK.sepia,
    a: intro,
  });
  g.booktabsRule(210, 1710, 178, PAPER_INK.faintRule, {a: intro, t: onAt(b, 20, 34), double: false, seed: 802});

  const markovOn = onAt(b, 480, 40);
  const nllOn = onAt(b, 1295, 42);
  const defMuOn = onAt(b, 1715, 42);
  const unifyOn = onAt(b, 2005, 42);

  g.watercolor([215, 202, 1490, 86], PAPER_INK.prussianWash, {
    a: intro * markovOn * 0.24,
    t: onAt(b, 490, 42),
    style: 'wash',
    seed: 811,
  });
  safeText(g, 'Markov Property', 235, 245, 22, 'anchor', {
    align: 'left',
    color: PAPER_INK.prussian,
    a: intro * mix(0.35, 1.0, markovOn),
    weight: 700,
  });
  g.tex(`p_\\theta(x_0 \\mid x_{1:T}) = \\textcolor{${PAPER_INK.prussian}}{p_\\theta(x_0 \\mid x_1)} = \\mathcal{N}\\!\\left(x_0;\\; \\textcolor{${PAPER_INK.ochre}}{\\mu_\\theta(x_1, 1)},\\; \\sigma_1^2 I\\right)`, 1055, 245, 30, 'formula', {
    color: PAPER_INK.carbon,
    a: intro * markovOn,
    write: onAt(b, 530, 48),
    ink: 'fountain',
  });

  safeText(g, 'Negative Log-Density', 235, 362, 22, 'anchor', {
    align: 'left',
    color: PAPER_INK.vermilion,
    a: intro * nllOn,
    weight: 700,
  });
  g.tex(`\\textcolor{${PAPER_INK.vermilion}}{L_0} = \\frac{1}{2\\sigma_1^2}\\,\\mathbb{E}_q\\!\\left[\\big\\|\\textcolor{${PAPER_INK.prussian}}{x_0} - \\textcolor{${PAPER_INK.ochre}}{\\mu_\\theta(x_1, 1)}\\big\\|_2^2\\right] + \\frac{d}{2}\\log(2\\pi\\sigma_1^2)`, 1065, 362, 29, 'formula', {
    color: PAPER_INK.carbon,
    a: intro * nllOn,
    write: onAt(b, 1320, 48),
    ink: 'fountain',
  });

  g.booktabsRule(210, 1710, 434, PAPER_INK.faintRule, {a: intro * 0.85, t: onAt(b, 120, 40), double: false, seed: 803});

  // Lower Half Phase A (through stableFrame 1042, fades cleanly before Eq 3 enters at 1715):
  const diagA = intro * offAt(b, 1615, 48);
  if (diagA > 0.005) {
    const chainY = 588;
    const chainNodes: readonly {x: number; latex: string}[] = [
      {x: 430, latex: 'x_T'},
      {x: 690, latex: 'x_3'},
      {x: 950, latex: 'x_2'},
      {x: 1230, latex: 'x_1'},
      {x: 1490, latex: 'x_0'},
    ];
    const fadedMarkov = mix(1.0, 0.30, markovOn);

    for (let i = 0; i < chainNodes.length; i++) {
      const isTail = i < 3;
      const col = i === 4 ? PAPER_INK.vermilion : i === 3 ? PAPER_INK.prussian : PAPER_INK.sepia;
      const na = diagA * (isTail ? fadedMarkov : 1.0);
      drawRing(g, chainNodes[i].x, chainY, 34, col, {st: 2.3, a: na, glow: 0, segs: 36});
      g.tex(chainNodes[i].latex, chainNodes[i].x, chainY + 2, 28, 'formula', {color: col, a: na});
      if (i < chainNodes.length - 1) {
        const arrowCol = i === 3 ? PAPER_INK.prussian : PAPER_INK.sepia;
        const aa = diagA * (i < 3 ? fadedMarkov : 1.0);
        g.inkLine([chainNodes[i].x + 40, chainY, chainNodes[i + 1].x - 40, chainY], arrowCol, {
          st: i === 3 ? 3.0 : 2.0,
          a: aa,
          arrow: true,
          dashed: i === 0,
          seed: 820 + i,
        });
      }
    }
    g.inkBezier([1230, 540], [1310, 482], [1410, 482], [1490, 540], PAPER_INK.prussian, {
      st: 2.5,
      a: diagA * markovOn,
      t: markovOn,
      arrow: true,
      seed: 830,
    });
    g.tex(`p_\\theta(x_0 \\mid x_1)`, 1360, 476, 25, 'formula', {color: PAPER_INK.prussian, a: diagA * markovOn});
    texWithGloss(g, 'Independent given', 'x_1', 690, 670, 22, {
      align: 'center',
      glossColor: PAPER_INK.sepia,
      texColor: PAPER_INK.sepia,
      a: diagA * markovOn * 0.9,
    });
    safeText(g, 'Active Boundary Step', 1360, 670, 22, 'anchor', {
      color: PAPER_INK.prussian,
      a: diagA * markovOn,
      weight: 700,
    });
  }

  // Lower Half Phase B (writes 1730..1778, finished before stableFrame 1895!):
  if (defMuOn > 0.005) {
    safeText(g, 'Boundary Mean', 235, 508, 22, 'anchor', {
      align: 'left',
      color: PAPER_INK.emerald,
      a: intro * defMuOn,
      weight: 700,
    });
    g.tex(`\\tilde{\\mu}_1(x_1, x_0) \\;=\\; \\textcolor{${PAPER_INK.prussian}}{x_0} \\;=\\; \\frac{1}{\\sqrt{\\alpha_1}}\\!\\left(x_1 - \\sqrt{\\beta_1}\\,\\textcolor{${PAPER_INK.emerald}}{\\hat{\\epsilon}_1}\\right)`, 1055, 508, 30, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * defMuOn,
      write: onAt(b, 1730, 48),
      ink: 'fountain',
    });
  }

  if (unifyOn > 0.005) {
    g.inkBezier([1055, 558], [1055, 588], [1055, 608], [1055, 634], PAPER_INK.vermilion, {
      st: 2.6,
      a: intro * unifyOn,
      t: unifyOn,
      arrow: true,
      seed: 840,
    });
    g.watercolor([215, 646, 1490, 102], PAPER_INK.goldWash, {
      a: intro * unifyOn * 0.34,
      t: unifyOn,
      style: 'wash',
      seed: 812,
    });
    safeText(g, 'Unified Noise Form', 235, 696, 22, 'anchor', {
      align: 'left',
      color: PAPER_INK.vermilion,
      a: intro * unifyOn,
      weight: 700,
    });
    g.tex(`\\textcolor{${PAPER_INK.vermilion}}{L_0} = \\frac{\\beta_1}{2\\sigma_1^2 \\alpha_1}\\,\\mathbb{E}_q\\!\\left[\\big\\|\\textcolor{${PAPER_INK.emerald}}{\\hat{\\epsilon}_1} - \\textcolor{${PAPER_INK.ochre}}{\\epsilon_\\theta(x_1, 1)}\\big\\|_2^2\\right] + \\mathrm{const}`, 1065, 696, 31, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * unifyOn,
      write: onAt(b, 2030, 48),
      ink: 'fountain',
    });
  }

  safeText(g, 'Ma & Ng, CS229 Notes, Ch. 14.3, pp. 186–187', 1710, 804, 19, 'source', {
    align: 'right',
    color: PAPER_INK.sepia,
    a: intro * 0.92,
  });
};

// ============================================================================
// Scene 09: s09_dropping_weights_marginal_noise (frames=2691, stable=[1252, 2287])
// ============================================================================
const s09_dropping_weights_marginal_noise: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const cancelOn = onAt(b, 40, 40);
  const weightedOn = onAt(b, 620, 42);
  const dropOn = onAt(b, 1595, 42);
  const corrOn = onAt(b, 1920, 42);
  const spotOn = onAt(b, 2175, 45);
  const margOn = onAt(b, 2250, 42);

  const lx = 580;

  g.tex(`\\tilde{\\mu}_t - \\mu_\\theta = \\frac{\\beta_t}{\\sqrt{\\alpha_t(1-\\bar{\\alpha}_t)}}\\,\\Big(\\textcolor{${P.gold}}{\\epsilon_\\theta(x_t, t)} - \\textcolor{${P.green}}{\\hat{\\epsilon}_t}\\Big)`, lx, 180, 29, 'formula', {
    color: P.white,
    a: intro * cancelOn * mix(1.0, 0.52, weightedOn),
    write: onAt(b, 55, 48),
  });
  g.line([150, 248, 1010, 248], P.axis, 1.4, intro * 0.55, false, true);

  g.tex(`L_{t-1} = \\textcolor{${P.coral}}{\\frac{\\beta_t^2}{2\\tilde{\\beta}_t \\alpha_t (1 - \\bar{\\alpha}_t)}}\\,\\mathbb{E}_q\\!\\left[\\big\\|\\textcolor{${P.green}}{\\hat{\\epsilon}_t} - \\textcolor{${P.gold}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2\\right]`, lx, 385, 32, 'formula', {
    color: P.white,
    a: intro * weightedOn,
    write: onAt(b, 640, 52),
  });

  if (dropOn > 0.01) {
    const sx0 = 396;
    const sy0 = 436;
    const sx1 = mix(sx0, 588, dropOn);
    const sy1 = mix(sy0, 338, dropOn);
    g.line([sx0, sy0, sx1, sy1], P.coral, 3.8, dropOn * 0.95, false, false, false, 10);
    safeText(g, 'Drop Weights', 492, 298, 25, 'anchor', {color: P.coral, a: dropOn, weight: 700});

    g.bezier([lx, 465], [lx, 510], [lx, 540], [lx, 588], P.gold, {
      st: 3.0,
      a: dropOn * 0.92,
      t: dropOn,
      arrow: true,
      main: true,
      glow: 10,
    });
  }

  const [subOut, cleanIn] = phaseSwap((f - 2500) / 85);
  if (dropOn > 0.005 && subOut > 0.005) {
    g.tex(`\\mathcal{L}_{\\mathrm{simple}}(\\theta) = \\mathbb{E}_{t, x_0, \\hat{\\epsilon}_t}\\!\\left[\\big\\|\\textcolor{${P.green}}{\\hat{\\epsilon}_t} - \\textcolor{${P.gold}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2\\right]`, lx, 675, 33, 'formula', {
      color: P.white,
      a: dropOn * subOut,
      write: onAt(b, 1730, 48),
    });
  }
  if (cleanIn > 0.005) {
    g.tex(`\\mathcal{L}_{\\mathrm{simple}}(\\theta) = \\mathbb{E}_{t, x_0, \\epsilon}\\!\\left[\\big\\|\\textcolor{${P.green}}{\\epsilon} - \\textcolor{${P.gold}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2\\right]`, lx, 675, 35, 'formula', {
      color: P.white,
      a: cleanIn,
    });
    texWithGloss(g, 'Clean', '\\epsilon', lx, 760, 26, {
      align: 'center',
      glossColor: P.green,
      texColor: P.green,
      a: cleanIn,
      weight: 700,
    });
  }

  g.line([1085, 165, 1085, 795], P.axis, 1.4, intro * 0.42, false, true, true);

  const epsChain: readonly {x: number; latex: string}[] = [
    {x: 1190, latex: '\\hat{\\epsilon}_1'},
    {x: 1330, latex: '\\hat{\\epsilon}_2'},
    {x: 1470, latex: '\\hat{\\epsilon}_t'},
    {x: 1610, latex: '\\hat{\\epsilon}_{t+1}'},
    {x: 1750, latex: '\\hat{\\epsilon}_T'},
  ];
  const chainY = 305;
  const chainBaseA = intro * mix(0.32, 1.0, corrOn);

  const corrArcA = chainBaseA * mix(0.85, 0.16, spotOn);
  for (let i = 0; i < epsChain.length - 1; i++) {
    const mid = (epsChain[i].x + epsChain[i + 1].x) * 0.5;
    g.bezier([epsChain[i].x + 18, chainY - 12], [mid, chainY - 58], [mid, chainY - 58], [epsChain[i + 1].x - 18, chainY - 12], P.purple, {
      st: 2.2,
      a: corrArcA,
      t: 1,
      main: false,
      glow: corrOn > 0.3 && spotOn < 0.5 ? 6 : 0,
    });
  }
  g.bezier([epsChain[0].x + 14, chainY - 18], [1360, chainY - 110], [1580, chainY - 110], [epsChain[4].x - 14, chainY - 18], P.purple, {
    st: 1.7,
    a: corrArcA * 0.65,
    t: 1,
    dashed: true,
    main: true,
  });

  for (let i = 0; i < epsChain.length; i++) {
    const isSpot = i === 2;
    const na = chainBaseA * (isSpot ? 1.0 : mix(0.88, 0.24, spotOn));
    const col = isSpot ? P.green : P.lightCyan;
    drawGlowDot(g, epsChain[i].x, chainY, isSpot ? 11 : 8, col, {
      a: na,
      glow: isSpot && spotOn > 0.3 ? 14 : 6,
      coreRatio: 0.45,
      main: true,
    });
    g.tex(epsChain[i].latex, epsChain[i].x, chainY + 38, 25, 'formula', {color: col, a: na});
  }

  if (spotOn > 0.01) {
    drawRing(g, epsChain[2].x, chainY, 26, P.gold, {st: 3.0, a: spotOn, glow: 14, main: true});
    g.line([epsChain[2].x, chainY + 62, epsChain[2].x, 444], P.green, 2.4, spotOn * 0.85, true, false, true, 8);
  }

  const bellAx = createAxes2D({
    x0: 1175,
    y0: 760,
    x1: 1765,
    y1: 500,
    xRange: [-3.4, 3.4],
    yRange: [0, 1.2],
  });
  const bellA = intro * mix(0.32, 1.0, margOn);
  drawAxes2D(g, bellAx, {
    a: bellA * 0.85,
    xTicks: [-2, 0, 2],
    yTicks: [],
    gridAlpha: 0.10,
    main: true,
  });
  drawGaussianBell(g, bellAx, 0, 1.0, 1.02, P.green, {
    a: bellA,
    fillAlpha: 0.24,
    st: 3.4,
    glow: margOn > 0.3 ? 10 : 0,
    main: true,
  });
  texWithGloss(g, 'Marginal', '\\mathcal{N}(0, I)', 1470, 480, 26, {
    align: 'center',
    glossColor: P.green,
    texColor: P.white,
    a: bellA,
    weight: 700,
  });
};

// ============================================================================
// Scene 10: s10_denoising_is_generation_bridge (frames=2581, stable=[1204, 2194])
// ============================================================================
const s10_denoising_is_generation_bridge: Draw = (g, b) => {
  const intro = b.intro(0.45);
  const f = b.frame;

  const bridgeGrow = ease((f - 45) / 110);
  const leftOn = onAt(b, 230, 42);
  const p1On = onAt(b, 585, 38);
  const p2On = onAt(b, 690, 38);
  const p3On = onAt(b, 945, 38);
  const p4On = onAt(b, 1185, 38);
  const p5On = onAt(b, 1515, 38);
  const rightOn = onAt(b, 1610, 42);
  const crestOn = onAt(b, 1940, 44);
  const flowOn = onAt(b, 2210, 48);

  const deckY = 500;
  const xStart = 325;
  const xMid = 960;
  const xEnd = 1595;

  const deckEndX = mix(xStart, xEnd, bridgeGrow);
  g.line([xStart, deckY, deckEndX, deckY], P.lightCyan, 3.6, intro * 0.9, false, true, false, 8);
  g.line([xStart, deckY + 8, deckEndX, deckY + 8], P.gold, 1.8, intro * 0.55, false, false);

  const leftArchP0: Point = [xStart + 20, deckY];
  const leftArchC1: Point = [475, 225];
  const leftArchC2: Point = [785, 225];
  const leftArchP1: Point = [xMid, deckY];

  const rightArchP0: Point = [xMid, deckY];
  const rightArchC1: Point = [1135, 225];
  const rightArchC2: Point = [1445, 225];
  const rightArchP1: Point = [xEnd - 20, deckY];

  g.bezier(leftArchP0, leftArchC1, leftArchC2, leftArchP1, P.cyan, {
    st: 4.0,
    a: intro * 0.92,
    t: bridgeGrow,
    main: true,
    glow: 12,
  });
  g.bezier(rightArchP0, rightArchC1, rightArchC2, rightArchP1, P.gold, {
    st: 4.0,
    a: intro * 0.92,
    t: bridgeGrow,
    main: true,
    glow: 12,
  });

  g.bezier([xStart + 20, deckY], [640, 175], [1280, 175], [xEnd - 20, deckY], P.lightCyan, {
    st: 2.0,
    a: intro * 0.42 * mix(0.5, 1.0, crestOn),
    t: bridgeGrow,
    main: true,
    glow: 6,
  });

  for (let k = 1; k <= 7; k++) {
    const u = k / 8;
    const lp = bezierAt(leftArchP0, leftArchC1, leftArchC2, leftArchP1, u);
    const rp = bezierAt(rightArchP0, rightArchC1, rightArchC2, rightArchP1, u);
    g.line([lp[0], lp[1], lp[0], deckY], P.cyan, 1.2, intro * bridgeGrow * 0.34, false, false);
    g.line([rp[0], rp[1], rp[0], deckY], P.gold, 1.2, intro * bridgeGrow * 0.34, false, false);
  }

  const piers: readonly {x: number; yText: number; on: number; col: string; kind: 'text' | 'texGloss'; label: string; latex?: string}[] = [
    {x: 490, yText: 584, on: p1On, col: P.cyan, kind: 'text', label: 'ELBO'},
    {x: 725, yText: 660, on: p2On, col: P.lightCyan, kind: 'text', label: 'Matched Variance'},
    {x: 960, yText: 584, on: p3On, col: P.gold, kind: 'texGloss', label: 'Eliminate', latex: 'x_0'},
    {x: 1195, yText: 660, on: p4On, col: P.gold, kind: 'texGloss', label: 'Unify', latex: 'L_0'},
    {x: 1430, yText: 584, on: p5On, col: P.green, kind: 'text', label: 'Unweighted MSE'},
  ];

  for (const pr of piers) {
    const pa = intro * mix(0.24, 1.0, pr.on);
    g.line([pr.x, deckY, pr.x, pr.yText - 24], pr.col, 1.8, pa * 0.72, false, true);
    drawGlowDot(g, pr.x, deckY, 8.5, pr.col, {a: pa, glow: pr.on > 0.3 ? 12 : 4, coreRatio: 0.45, main: true});
    if (pr.kind === 'text') {
      safeText(g, pr.label, pr.x, pr.yText, 23, 'anchor', {color: pr.col, a: pa, weight: 700});
    } else {
      texWithGloss(g, pr.label, pr.latex!, pr.x, pr.yText, 23, {
        align: 'center',
        glossColor: pr.col,
        texColor: pr.col,
        a: pa,
        weight: 700,
      });
    }
  }

  // Subtle architectural abutment foundations beneath left & right banks (grounds apparatus height ~52%).
  g.line([xStart, deckY + 20, xStart, 655], P.coral, 2.0, intro * 0.42, false, true);
  g.line([xEnd, deckY + 20, xEnd, 655], P.green, 2.0, intro * 0.42, false, true);

  const lA = intro * mix(0.35, 1.0, leftOn);
  drawRing(g, xStart, deckY, 18, P.coral, {st: 2.8, a: lA, glow: 10, main: true});
  safeText(g, 'Likelihood', 205, 252, 28, 'anchor', {color: P.coral, a: lA, weight: 700});
  g.tex(`\\log p_\\theta(x_0)`, 205, 336, 36, 'formula', {
    color: P.coral,
    a: lA,
    write: onAt(b, 255, 48),
  });
  safeText(g, '1,000 Latents', 205, 404, 21, 'gloss', {color: P.gloss, a: lA * 0.88});

  const rA = intro * mix(0.26, 1.0, rightOn);
  drawRing(g, xEnd, deckY, 18, P.green, {st: 2.8, a: rA, glow: 10, main: true});
  safeText(g, 'Noise MSE', 1715, 252, 28, 'anchor', {color: P.green, a: rA, weight: 700});
  g.tex(`\\big\\|\\epsilon - \\epsilon_\\theta(x_t, t)\\big\\|_2^2`, 1715, 336, 29, 'formula', {
    color: P.green,
    a: intro * rightOn,
    write: onAt(b, 1620, 48),
  });
  safeText(g, 'Predict Noise', 1715, 404, 21, 'gloss', {color: P.gloss, a: intro * rightOn * 0.88});

  if (flowOn > 0.01) {
    const nFlow = 14;
    for (let i = 0; i < nFlow; i++) {
      const u = ((f * 0.0045 + i / nFlow) % 1 + 1) % 1;
      const pt =
        u < 0.5
          ? bezierAt(leftArchP0, leftArchC1, leftArchC2, leftArchP1, u * 2)
          : bezierAt(rightArchP0, rightArchC1, rightArchC2, rightArchP1, (u - 0.5) * 2);
      const col = u < 0.5 ? P.cyan : P.gold;
      const edgeFade = Math.sin(u * Math.PI);
      drawGlowDot(g, pt[0], pt[1], 5.2, col, {a: flowOn * edgeFade * 0.95, glow: 10, coreRatio: 0.5});
    }
  }

  safeText(g, 'Denoising = Generation', xMid, 126, 40, 'anchor', {
    color: P.gold,
    a: intro * crestOn,
    weight: 700,
  });

  g.tex(`\\textcolor{${P.coral}}{\\log p_\\theta(x_0)} \\;\\ge\\; \\mathrm{const} - \\sum_{t=1}^T w_t\\,\\mathbb{E}\\!\\left[\\big\\|\\textcolor{${P.green}}{\\epsilon} - \\textcolor{${P.gold}}{\\epsilon_\\theta(x_t, t)}\\big\\|_2^2\\right]`, xMid, 775, 30, 'formula', {
    color: P.white,
    a: intro * flowOn,
    write: onAt(b, 2230, 48),
  });
};

const scenes: Record<string, Draw> = {
  s01_diffusion_to_foundation_arc,
  s02_forward_reverse_chain_recap,
  s03_elbo_three_parts_decomposition,
  s04_prior_kl_vanishes,
  s05_joint_gaussian_posterior,
  s06_equal_variance_kl_means,
  s07_reparameterize_to_noise,
  s08_boundary_l0_unification_plate,
  s09_dropping_weights_marginal_noise,
  s10_denoising_is_generation_bridge,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
