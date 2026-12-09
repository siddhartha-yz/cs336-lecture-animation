import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  SAFE,
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCurve2D,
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
  drawSurface3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Deterministic pseudo-random & math helpers (pure, zero frame jitter)
// ---------------------------------------------------------------------------

function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function gauss(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

function cubicPoint(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

function drawPolygonGear(
  g: Stage,
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  teeth: number,
  angle: number,
  color: string,
  a: number,
  glow = 8,
): void {
  if (a <= 0.01) return;
  const pts: Point[] = [];
  const total = teeth * 4;
  for (let i = 0; i < total; i++) {
    const th = angle + (i / total) * Math.PI * 2;
    const mod = i % 4;
    const r = mod === 1 || mod === 2 ? rOuter : rInner;
    pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.poly(pts, {fill: color, line: color, st: 2.2, a, fillAlpha: 0.14, glow, main: true});
  drawRing(g, cx, cy, rInner * 0.56, color, {st: 2.2, a: a * 0.9, glow: glow * 0.6, main: false});
}

function drawNoisePatch(
  g: Stage,
  x0: number,
  y0: number,
  size: number,
  gridN: number,
  clarity: number,
  a: number,
  seedOffset = 0,
): void {
  if (a <= 0.01) return;
  const cell = size / gridN;
  const gap = 2.5;
  const c = clamp(clarity);
  for (let r = 0; r < gridN; r++) {
    for (let col = 0; col < gridN; col++) {
      const u = (col + 0.5) / gridN - 0.5;
      const v = (r + 0.5) / gridN - 0.5;
      const dist = Math.hypot(u, v);
      const ang = Math.atan2(v, u);
      // Clean geometric lotus/star silhouette inside the pixel grid
      const starR = 0.30 + 0.10 * Math.cos(4 * ang);
      const inRing = Math.abs(dist - starR) < 0.075;
      const inCore = dist < 0.12;
      const cleanSignal = inCore ? 1.0 : inRing ? 0.85 : 0.05;
      const noiseVal = hash01((r * gridN + col + 1) * 19.3 + seedOffset);
      const val = mix(noiseVal, cleanSignal, c);
      const fill =
        c > 0.55 && inCore
          ? P.gold
          : c > 0.45 && inRing
            ? P.cyan
            : val > 0.62
              ? P.lightCyan
              : val > 0.36
                ? P.gloss
                : P.axis;
      const cellA = a * clamp(0.14 + 0.78 * val);
      g.data([x0 + col * cell, y0 + r * cell, cell - gap, cell - gap], fill, cellA, inCore && c > 0.6 ? 8 : 0);
    }
  }
  g.rect([x0 - 8, y0 - 8, size + 16, size + 16], c > 0.5 ? P.cyan : P.axis, 2, a * 0.85, true);
}

// ===========================================================================
// s11: Five-Step Diffusion Training Loop (frames: 2784, stable: [1294, 2366])
// ===========================================================================
function s11TrainingLoop(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const f = b.frame;

  // Step activation ramps locked to exact word timings
  const s1 = onAt(b, 408, 36); // First: sample x_0
  const s2 = onAt(b, 630, 36); // Second: sample t ~ Unif{1..T}
  const s2Pick = onAt(b, 876, 48); // sample one timestep t uniformly
  const s3 = onAt(b, 1338, 36); // Third: sample epsilon ~ N(0, I)
  const s4 = onAt(b, 1704, 36); // Fourth: construct x_t
  const s5 = onAt(b, 2298, 36); // Fifth: evaluate epsilon_theta & grad step
  const loopLive = onAt(b, 2480, 42);

  // Five orbital node centers forming a balanced pentagonal computation ring
  // Spans x in [290, 1630] (70% width), y in [155, 760] (68% height)
  const nodes: readonly {x: number; y: number; r: number; col: string; act: number}[] = [
    {x: 330, y: 365, r: 58, col: P.cyan, act: s1},
    {x: 960, y: 205, r: 56, col: P.gold, act: s2},
    {x: 1590, y: 365, r: 58, col: P.orange, act: s3},
    {x: 1365, y: 705, r: 58, col: P.purple, act: s4},
    {x: 555, y: 705, r: 58, col: P.green, act: s5},
  ];

  // Curved clockwise bezier conduits between consecutive nodes
  const edges: readonly [number, number, Point, Point, number][] = [
    [0, 1, [470, 210], [720, 185], s2],
    [1, 2, [1200, 185], [1450, 210], s3],
    [2, 3, [1605, 520], [1510, 645], s4],
    [3, 4, [1135, 770], [785, 770], s5],
    [4, 0, [410, 645], [315, 520], loopLive],
  ];

  for (let i = 0; i < edges.length; i++) {
    const [u, v, c1, c2, act] = edges[i];
    const nu = nodes[u];
    const nv = nodes[v];
    // Trim start/end outside node rings
    const d1 = Math.hypot(c1[0] - nu.x, c1[1] - nu.y) || 1;
    const d2 = Math.hypot(nv.x - c2[0], nv.y - c2[1]) || 1;
    const p0: Point = [nu.x + ((c1[0] - nu.x) / d1) * (nu.r + 14), nu.y + ((c1[1] - nu.y) / d1) * (nu.r + 14)];
    const p1: Point = [nv.x - ((nv.x - c2[0]) / d2) * (nv.r + 16), nv.y - ((nv.y - c2[1]) / d2) * (nv.r + 16)];

    // Base faint structural orbit
    g.bezier(p0, c1, c2, p1, P.axis, {st: 2.0, a: intro * 0.45, t: 1, dashed: true, main: true});
    // Luminous active conduit
    if (act > 0.01) {
      g.bezier(p0, c1, c2, p1, nv.col, {st: 3.4, a: act * 0.92, t: act, arrow: true, glow: 10, main: true});
      // Flowing light particle along active segment
      const uPart = ((f * 0.011 + i * 0.21) % 1);
      const pt = cubicPoint(p0, c1, c2, p1, uPart);
      if (act > 0.7) {
        drawGlowDot(g, pt[0], pt[1], 6.5, nv.col, {a: ease((act - 0.7) / 0.3) * 0.95, glow: 12});
      }
    }
  }

  // Paint all 5 orbital nodes with crisp geometry & short English + TeX labels
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const baseA = intro * mix(0.32, 1.0, n.act);
    drawRing(g, n.x, n.y, n.r, n.col, {st: mix(2.2, 3.8, n.act), a: baseA, glow: n.act * 14, main: true});
    drawRing(g, n.x, n.y, n.r - 11, n.col, {st: 1.2, a: baseA * 0.45, glow: 0});
  }

  // Node 1: x_0 (clean data)
  g.tex('x_0', 330, 365, 38, 'formula', {color: P.cyan, a: intro * mix(0.4, 1, s1), write: 1});
  safeText(g, '1. Sample Data', 218, 272, 24, 'anchor', {color: P.cyan, a: intro * mix(0.35, 1, s1)});
  g.tex('x_0 \\sim p_{\\mathrm{data}}', 218, 462, 24, 'formula', {color: P.gloss, a: s1 * 0.95, write: 1});

  // Node 2: t ~ Unif{1..T} + stochastic T-bar strip above top node
  g.tex('t', 960, 205, 40, 'formula', {color: P.gold, a: intro * mix(0.4, 1, s2), write: 1});
  safeText(g, '2. Stochastic Timestep', 960, 122, 24, 'anchor', {color: P.gold, a: intro * mix(0.35, 1, s2)});
  // T-term sum bar strip above/beside node 2
  const barCount = 19;
  const barSpan = 520;
  const barX0 = 960 - barSpan / 2;
  const pickedIdx = 12;
  const sumVis = onAt(b, 710, 36);
  for (let k = 0; k < barCount; k++) {
    const bx = barX0 + (k / (barCount - 1)) * barSpan;
    const isPick = k === pickedIdx;
    const dimOther = isPick ? 1 : mix(1, 0.22, s2Pick);
    const barH = isPick ? mix(18, 34, s2Pick) : 18;
    const col = isPick ? P.gold : P.lightCyan;
    g.line([bx, 90 - barH * 0.5, bx, 90 + barH * 0.5], col, isPick ? 4.2 : 2.2, sumVis * dimOther * 0.92, false, false, false, isPick ? 12 * s2Pick : 0);
  }
  g.tex('1', barX0 - 24, 90, 20, 'number', {color: P.gloss, a: sumVis * 0.85, write: 1});
  g.tex('T', barX0 + barSpan + 24, 90, 20, 'number', {color: P.gloss, a: sumVis * 0.85, write: 1});
  g.tex('t \\sim \\mathrm{Unif}\\{1,\\dots,T\\}', 960, 294, 24, 'formula', {color: P.gold, a: s2Pick * 0.95, write: 1});

  // Node 3: epsilon ~ N(0, I) with mini Gaussian dot cloud
  g.tex('\\epsilon', 1590, 365, 42, 'formula', {color: P.orange, a: intro * mix(0.4, 1, s3), write: 1});
  safeText(g, '3. Draw Noise', 1705, 272, 24, 'anchor', {color: P.orange, a: intro * mix(0.35, 1, s3)});
  g.tex('\\epsilon \\sim \\mathcal{N}(0, I)', 1715, 462, 24, 'formula', {color: P.gloss, a: s3 * 0.95, write: 1});
  if (s3 > 0.05) {
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2 + 0.3;
      const rad = 72 + 18 * hash01(k * 7.1);
      g.dot(1590 + Math.cos(ang) * rad, 365 + Math.sin(ang) * rad, 3.2, P.orange, s3 * 0.55);
    }
  }

  // Node 4: Build x_t
  g.tex('x_t', 1365, 705, 38, 'formula', {color: P.purple, a: intro * mix(0.4, 1, s4), write: 1});
  safeText(g, '4. Build Input', 1365, 796, 24, 'anchor', {color: P.purple, a: intro * mix(0.35, 1, s4)});

  // Node 5: Gradient Step
  g.tex('\\theta', 555, 705, 40, 'formula', {color: P.green, a: intro * mix(0.4, 1, s5), write: 1});
  safeText(g, '5. Gradient Step', 555, 796, 24, 'anchor', {color: P.green, a: intro * mix(0.35, 1, s5)});

  // Central Formula Stage (strictly mutually exclusive via phaseSwap: zero overlap!)
  // Phase A (730..1710): Stochastic sum estimate -> stable at f=1294
  // Phase B (1760..2265): Direct closed-form noisy input x_t
  // Phase C (2315..2784): Noise-prediction loss L_t(theta) & update -> stable at f=2366
  const [outAB, inAB] = phaseSwap(onAt(b, 1705, 55));
  const [outBC, inBC] = phaseSwap(onAt(b, 2260, 52));

  const aPhaseA = onAt(b, 730, 32) * outAB;
  if (aPhaseA > 0.01) {
    g.tex(`\\frac{1}{T}\\sum_{t=1}^{T} L_t(\\theta) \\;\\approx\\; \\textcolor{${P.gold}}{L_t(\\theta)}`, 960, 472, 40, 'formula', {
      color: P.white,
      a: aPhaseA,
      write: onAt(b, 730, 48),
    });
    safeText(g, 'Stochastic Estimate of Full Sum', 960, 542, 23, 'gloss', {color: P.gloss, a: aPhaseA * onAt(b, 1140, 36)});
  }

  const aPhaseB = inAB * outBC;
  if (aPhaseB > 0.01) {
    g.tex(`x_t = \\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}\\,x_0} + \\textcolor{${P.orange}}{\\sqrt{1-\\bar{\\alpha}_t}\\,\\epsilon}`, 960, 482, 42, 'formula', {
      color: P.white,
      a: aPhaseB,
      write: onAt(b, 1850, 52),
    });
    safeText(g, 'Closed-Form Noisy State', 960, 552, 23, 'gloss', {color: P.purple, a: aPhaseB * 0.9});
  }

  const aPhaseC = inBC;
  if (aPhaseC > 0.01) {
    g.tex(`L_t(\\theta) = \\|\\textcolor{${P.orange}}{\\epsilon} - \\textcolor{${P.green}}{\\epsilon_\\theta(x_t, t)}\\|_2^2`, 960, 462, 42, 'formula', {
      color: P.white,
      a: aPhaseC,
      write: onAt(b, 2315, 42),
    });
    const updA = onAt(b, 2650, 36);
    if (updA > 0.01) {
      g.tex(`\\theta \\leftarrow \\theta - \\eta\\,\\nabla_\\theta L_t(\\theta)`, 960, 544, 32, 'formula', {
        color: P.green,
        a: updA,
        write: onAt(b, 2650, 42),
      });
    }
  }
}

// ===========================================================================
// s12: Reverse-Time Sampling Loop (frames: 2651, stable: [1216, 2253])
// ===========================================================================
function s12SamplingLoop(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const f = b.frame;

  const priorOn = onAt(b, 650, 42);
  const revRun = onAt(b, 950, 1450); // smooth right-to-left sampling progress
  const netOn = onAt(b, 1240, 42);
  const muOn = onAt(b, 1620, 42);
  const xiOn = onAt(b, 1900, 42);

  // Top reverse-time axis: right (t=T) -> left (t=1)
  const axL = 220;
  const axR = 1700;
  const axY = 128;
  g.line([axR, axY, axL, axY], P.gloss, 2.6, intro * 0.85, true, true);
  for (let k = 0; k <= 20; k++) {
    const tx = mix(axR, axL, k / 20);
    g.line([tx, axY - 6, tx, axY + 6], P.axis, 1.6, intro * 0.75);
  }
  g.tex('t = T', axR, axY - 30, 26, 'formula', {color: P.orange, a: intro, write: 1});
  g.tex('t = 1', axL, axY - 30, 26, 'formula', {color: P.green, a: intro, write: 1});
  safeText(g, 'Reverse Sampling', 960, axY - 36, 26, 'anchor', {color: P.lightCyan, a: intro * 0.92});

  // Smoothly moving reverse-time cursor along top axis
  const curX = mix(axR, axL, revRun);
  drawGlowDot(g, curX, axY, 9, P.gold, {a: intro * mix(0.4, 1, priorOn), glow: 14});
  g.line([axR, axY, curX, axY], P.gold, 3.8, intro * revRun * 0.9, false, false, false, 8);

  // Right patch: pure white Gaussian noise x_T
  drawNoisePatch(g, 1510, 240, 220, 10, 0.0, intro * mix(0.45, 1, priorOn), 17);
  g.tex('x_T \\sim \\mathcal{N}(0, I)', 1620, 496, 26, 'formula', {color: P.orange, a: intro * mix(0.4, 1, priorOn), write: 1});
  safeText(g, 'Pure Noise', 1620, 206, 23, 'gloss', {color: P.gloss, a: intro * mix(0.4, 1, priorOn)});

  // Left patch: denoised sample emerging progressively as reverse cursor moves left
  const clarity = ease(clamp((revRun - 0.08) / 0.85));
  drawNoisePatch(g, 190, 240, 220, 10, clarity, intro, 17);
  g.tex('x_{t-1} \\to x_0', 300, 496, 26, 'formula', {color: P.cyan, a: intro, write: 1});
  safeText(g, 'Emerging Sample', 300, 206, 23, 'gloss', {color: P.cyan, a: intro * mix(0.45, 1, clarity)});

  // Central Denoising Neural Network schematic (x = 910..1150, y = 230..410)
  const netA = intro * mix(0.45, 1, netOn);
  const layerXs = [935, 1030, 1125];
  const layerYs = [
    [262, 315, 368],
    [245, 292, 338, 385],
    [262, 315, 368],
  ];
  for (let l = 0; l < 2; l++) {
    for (const y1 of layerYs[l]) {
      for (const y2 of layerYs[l + 1]) {
        g.line([layerXs[l], y1, layerXs[l + 1], y2], P.blue, 1.4, netA * 0.45);
      }
    }
  }
  for (let l = 0; l < 3; l++) {
    for (const yn of layerYs[l]) {
      drawGlowDot(g, layerXs[l], yn, 7.5, l === 1 ? P.cyan : P.lightCyan, {a: netA, glow: netOn * 10});
    }
  }
  g.rect([895, 215, 270, 200], P.cyan, 2.2, netA * 0.85, true, false, netOn * 8);
  g.tex('\\epsilon_\\theta(x_t, t)', 1030, 448, 28, 'formula', {color: P.cyan, a: netA, write: 1});

  // Reverse Mean Combiner Node at (670, 365)
  const combX = 670;
  const combY = 365;
  const combA = intro * mix(0.35, 1, muOn);
  drawRing(g, combX, combY, 36, P.gold, {st: 3.2, a: combA, glow: muOn * 12, main: true});
  g.tex('\\mu_\\theta', combX, combY, 28, 'formula', {color: P.gold, a: combA, write: 1});

  // Flow conduits right-to-left:
  // 1) x_T -> network input
  g.bezier([1495, 315], [1360, 295], [1260, 295], [1175, 315], P.lightCyan, {
    st: 3.0,
    a: intro * 0.85,
    t: 1,
    arrow: true,
    glow: 6,
    main: true,
  });
  // 2) Skip arc x_t -> combiner (lower path)
  g.bezier([1495, 405], [1250, 515], [900, 515], [combX + 34, combY + 26], P.gloss, {
    st: 2.2,
    a: intro * 0.65,
    t: 1,
    dashed: true,
    arrow: true,
  });
  // 3) Network output -> combiner
  g.line([890, 325, combX + 40, combY - 12], P.cyan, 3.0, netA, true, true, false, netOn * 8);
  // 4) Stochastic noise injection from below into combiner output
  const sumNodeX = 525;
  const sumNodeY = 365;
  g.line([combX - 38, combY, sumNodeX + 26, sumNodeY], P.gold, 3.0, combA, true, true, false, muOn * 8);
  drawRing(g, sumNodeX, sumNodeY, 22, P.orange, {st: 2.8, a: intro * mix(0.3, 1, xiOn), glow: xiOn * 10});
  g.tex('+', sumNodeX, sumNodeY, 28, 'formula', {color: P.orange, a: intro * mix(0.3, 1, xiOn), write: 1});
  g.line([sumNodeX, 515, sumNodeX, sumNodeY + 26], P.orange, 3.0, xiOn, true, false, false, xiOn * 10);
  g.tex('\\sigma_t \\xi', sumNodeX, 545, 28, 'formula', {color: P.orange, a: xiOn, write: 1});
  // 5) Final denoised output -> left sample patch
  g.line([sumNodeX - 26, sumNodeY, 424, 365], P.green, 3.2, intro * mix(0.4, 1, revRun), true, true, false, 8);

  // Traveling pulse bead circulating cleanly along active conduit wires
  if (revRun > 0.02 && revRun < 0.99) {
    const uCycle = (f * 0.022) % 1;
    let bx: number;
    let by: number;
    if (uCycle < 0.36) {
      const pt = cubicPoint([1495, 315], [1360, 295], [1260, 295], [1175, 315], uCycle / 0.36);
      bx = pt[0];
      by = pt[1];
    } else if (uCycle < 0.66) {
      const u = (uCycle - 0.36) / 0.30;
      bx = mix(890, combX + 40, u);
      by = mix(325, combY - 12, u);
    } else {
      const u = (uCycle - 0.66) / 0.34;
      bx = mix(combX - 38, 424, u);
      by = 365;
    }
    drawGlowDot(g, bx, by, 6, P.gold, {a: 0.92, glow: 12});
  }

  // Lower Formula Stage (y = 665..795): clean phaseSwap between mu_theta closed form and x_{t-1} update
  const [outMu, inUpd] = phaseSwap(onAt(b, 1860, 56));
  const aMuEq = onAt(b, 1515, 32) * outMu;
  if (aMuEq > 0.01) {
    g.tex(`\\mu_\\theta(x_t, t) = \\frac{1}{\\sqrt{\\alpha_t}}\\left(x_t - \\frac{1-\\alpha_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\textcolor{${P.cyan}}{\\epsilon_\\theta(x_t, t)}\\right)`, 960, 695, 36, 'formula', {
      color: P.white,
      a: aMuEq,
      write: onAt(b, 1520, 50),
    });
  }
  if (inUpd > 0.01) {
    g.tex(`x_{t-1} = \\textcolor{${P.gold}}{\\mu_\\theta(x_t, t)} + \\textcolor{${P.orange}}{\\sigma_t \\xi}`, 960, 682, 44, 'formula', {
      color: P.white,
      a: inUpd,
      write: onAt(b, 1920, 48),
    });
    const subA = onAt(b, 2310, 36);
    if (subA > 0.01) {
      g.tex(`\\xi \\sim \\mathcal{N}(0, I), \\qquad \\sigma_t = \\sqrt{\\tilde{\\beta}_t}`, 960, 768, 30, 'formula', {
        color: P.gloss,
        a: subA,
        write: onAt(b, 2310, 46),
      });
    }
  }
}

// ===========================================================================
// s13: Why Add Noise in Reverse? (frames: 2606, stable: [1204, 2215])
// ===========================================================================
function s13WhyAddNoise(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const topEqOn = onAt(b, 170, 32);
  const upperFlow = onAt(b, 1210, 290); // collapses trajectories onto mean
  const lowerFlow = onAt(b, 1940, 290); // preserves bimodal spread
  const lastStepMark = onAt(b, 670, 42);

  // Top equation
  g.tex(`x_{t-1} = \\mu_\\theta(x_t, t) + \\textcolor{${P.orange}}{\\sigma_t \\xi} \\qquad (\\xi = 0 \\text{ at } t = 1)`, 960, 98, 34, 'formula', {
    color: P.white,
    a: topEqOn,
    write: onAt(b, 180, 52),
  });

  // Shared horizontal layout for dual-track comparison
  const xLeft = 285;
  const xRight = 1635;
  const drawTrackFrame = (yTop: number, yBot: number, aTrack: number, modeGlow: number, colMode: string) => {
    const yMid = (yTop + yBot) * 0.5;
    const halfH = (yBot - yTop) * 0.5;
    // Track baseline
    g.line([xRight, yMid, xLeft, yMid], P.axis, 1.4, aTrack * 0.45, false, true, true);
    // Right vertical Gaussian prior p(x_T)
    const priorPts: Point[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = mix(-1, 1, i / 40);
      const density = gauss(u, 0, 0.34);
      priorPts.push([xRight + density * 95, yMid + u * halfH]);
    }
    g.path(priorPts, P.gloss, 2.4, aTrack * 0.85, true);
    g.line([xRight, yTop, xRight, yBot], P.axis, 1.8, aTrack * 0.75, false, true);

    // Left vertical bimodal data distribution p_data(x_0)
    const dataPts: Point[] = [];
    const dataPoly: Point[] = [[xLeft, yTop]];
    for (let i = 0; i <= 60; i++) {
      const u = mix(-1, 1, i / 60);
      const density = 0.88 * gauss(u, -0.52, 0.21) + 0.88 * gauss(u, 0.52, 0.21);
      const px = xLeft - density * 125;
      const py = yMid + u * halfH;
      dataPts.push([px, py]);
      dataPoly.push([px, py]);
    }
    dataPoly.push([xLeft, yBot]);
    g.poly(dataPoly, {fill: colMode, a: aTrack * (0.14 + 0.16 * modeGlow), fillAlpha: 1, main: true});
    g.path(dataPts, colMode, 3.0, aTrack * 0.92, true, false, modeGlow * 8);
    g.line([xLeft, yTop, xLeft, yBot], P.axis, 1.8, aTrack * 0.75, false, true);
  };

  // --- UPPER TRACK: sigma_t = 0 (Mean Collapse) ---
  const upY0 = 195;
  const upY1 = 445;
  const upMid = (upY0 + upY1) * 0.5;
  const upA = intro * mix(0.65, 1, onAt(b, 1160, 36));
  drawTrackFrame(upY0, upY1, upA, 0, P.orange);

  safeText(g, 'Mean Collapse', 210, upY0 - 16, 24, 'anchor', {color: P.orange, a: upA, align: 'left'});
  g.tex('\\sigma_t = 0', 1735, upY0 - 14, 26, 'formula', {color: P.orange, a: upA, align: 'right', write: 1});

  // 12 deterministic trajectories funneling right-to-left into the blurry middle trough!
  const nUp = 12;
  const steps = 48;
  for (let k = 0; k < nUp; k++) {
    const startU = mix(-0.78, 0.78, k / (nUp - 1));
    const endU = (hash01(k * 13.7 + 1) - 0.5) * 0.14; // trapped in hollow mean
    const pts: Point[] = [];
    const curSteps = Math.max(2, Math.floor(steps * upperFlow));
    for (let s = 0; s <= curSteps; s++) {
      const p = (s / steps) * (curSteps === steps ? 1 : (steps * upperFlow) / curSteps);
      const frac = clamp(p);
      const sx = mix(xRight, xLeft, frac);
      // Smooth exponential decay toward conditional expectation (mean)
      const u = mix(startU, endU, ease(Math.pow(frac, 0.72)));
      pts.push([sx, upMid + u * 118]);
    }
    if (upperFlow > 0.01) {
      g.path(pts, P.orange, 2.0, upA * 0.72, false, false, 3);
      const last = pts[pts.length - 1];
      g.dot(last[0], last[1], 4.2, P.coral, upA * 0.9);
    }
  }
  // Highlight the hollow collapsed mean zone once trajectories arrive
  const collapseHit = onAt(b, 1460, 42);
  if (collapseHit > 0.01) {
    drawRing(g, xLeft, upMid, 24, P.coral, {st: 3.0, a: collapseHit * 0.95, glow: 12});
    g.line([xLeft + 18, upMid + 18, xLeft + 62, upMid + 56], P.coral, 1.8, collapseHit * 0.8);
    safeText(g, 'Blurry Mean', xLeft + 74, upMid + 64, 22, 'gloss', {color: P.coral, a: collapseHit * 0.95, align: 'left'});
  }

  // Subtle horizontal divider with reverse direction indicator
  g.line([210, 488, 1710, 488], P.axis, 1.2, intro * 0.45, false, false, true);
  g.line([1040, 488, 880, 488], P.gold, 2.4, intro * 0.85, true);
  g.tex('t = T \\to 1', 960, 466, 22, 'formula', {color: P.gold, a: intro * 0.85, write: 1});

  // --- LOWER TRACK: sigma_t = sqrt(beta_tilde_t) (Stochastic Reverse) ---
  const loY0 = 535;
  const loY1 = 795;
  const loMid = (loY0 + loY1) * 0.5;
  const loA = intro * mix(0.45, 1, onAt(b, 1900, 36));
  const loHit = onAt(b, 2190, 48);
  drawTrackFrame(loY0, loY1, loA, loHit, P.cyan);

  safeText(g, 'Stochastic Reverse', 210, loY0 - 18, 24, 'anchor', {color: P.green, a: loA, align: 'left'});
  g.tex('\\sigma_t = \\sqrt{\\tilde{\\beta}_t}', 1740, loY0 - 28, 26, 'formula', {color: P.cyan, a: loA, align: 'right', write: 1});

  // 16 stochastic reverse paths branching organically into BOTH modes of p_data!
  const nLo = 16;
  for (let k = 0; k < nLo; k++) {
    const startU = mix(-0.76, 0.76, k / (nLo - 1));
    const upperBranch = k % 2 === 0;
    const targetMode = (upperBranch ? -0.52 : 0.52) + (hash01(k * 23.1 + 5) - 0.5) * 0.24;
    const pts: Point[] = [];
    const curSteps = Math.max(2, Math.floor(steps * lowerFlow));
    for (let s = 0; s <= curSteps; s++) {
      const frac = clamp((s / steps) * (curSteps === steps ? 1 : (steps * lowerFlow) / curSteps));
      const sx = mix(xRight, xLeft, frac);
      // Branching drift + tapered stochastic Brownian fluctuation (vanishing at t=1)
      const drift = mix(startU, targetMode, ease(frac));
      const noiseEnv = Math.sin(frac * Math.PI) * (1 - 0.55 * frac);
      const jitter =
        0.16 * noiseEnv * Math.sin(frac * 14.0 + k * 2.17) +
        0.09 * noiseEnv * Math.cos(frac * 27.0 + k * 4.31);
      pts.push([sx, loMid + (drift + jitter) * 124]);
    }
    if (lowerFlow > 0.01) {
      const col = upperBranch ? P.cyan : P.green;
      g.path(pts, col, 2.0, loA * 0.78, false, false, 4);
      const last = pts[pts.length - 1];
      drawGlowDot(g, last[0], last[1], 4.8, col, {a: loA * 0.95, glow: 8});
    }
  }

  // Final-step xi = 0 vertical dashed marker near xLeft
  const xLast = xLeft + 52;
  g.line([xLast, loY0, xLast, loY1], P.gold, 2.0, lastStepMark * loA * 0.85, false, false, true);
  g.tex('\\xi = 0 \\text{ at } t = 1', xLast + 12, loY1 + 26, 22, 'formula', {
    color: P.gold,
    a: lastStepMark * loA * 0.95,
    align: 'left',
    write: 1,
  });
}

// ===========================================================================
// s14: Modern ML Modular Stack (frames: 2603, stable: [1234, 2213])
// ===========================================================================
function s14ModularStack(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const f = b.frame;

  const topOn = onAt(b, 640, 42);
  const midOn = onAt(b, 1180, 42);
  const botOn = onAt(b, 1650, 42);
  const transferOn = onAt(b, 2000, 48);

  // Domain selector emphasis across speech
  const domDiff = 1 - onAt(b, 1060, 26) + onAt(b, 2150, 26) - onAt(b, 2245, 26) + onAt(b, 2360, 32);
  const domLLM = onAt(b, 1060, 26) * offAt(b, 1160, 26) + onAt(b, 2245, 26);
  const domLin = onAt(b, 2080, 26) * offAt(b, 2160, 26) + onAt(b, 2360, 32);

  // Three domain pills across the top (y = 84..140)
  const domains: readonly {label: string; x: number; col: string; act: number}[] = [
    {label: 'Linear Regression', x: 460, col: P.lightCyan, act: clamp(domLin)},
    {label: 'Diffusion Models', x: 960, col: P.cyan, act: clamp(domDiff)},
    {label: 'Language Models', x: 1460, col: P.purple, act: clamp(domLLM)},
  ];
  for (const d of domains) {
    const da = intro * mix(0.32, 1.0, d.act);
    g.rect([d.x - 165, 76, 330, 56], d.col, mix(1.6, 3.0, d.act), da, false, false, d.act * 10);
    safeText(g, d.label, d.x, 104, 24, 'anchor', {color: d.act > 0.5 ? P.white : P.gloss, a: da});
    // Transfer vertical beam from domain pill into top stratum
    g.line([d.x, 134, d.x, 186], d.col, mix(1.8, 3.4, d.act), da * mix(0.4, 0.95, transferOn), true, false, false, d.act * 8);
  }

  // Three horizontal gradient strata (x = 210..1710, width 1500 = 78% W; y = 190..800, height 610 = 68.5% ART_BOTTOM)
  const x0 = 210;
  const w = 1500;

  // --- STRATUM 1 (TOP): Task-Specific Layer ---
  const y1 = 190;
  const h1 = 165;
  const a1 = intro * mix(0.55, 1, topOn);
  g.gradRect([x0, y1, w, h1], P.cyan, P.blue, {dir: 'x', line: P.cyan, st: 2.2, a: a1 * 0.24, glow: topOn * 8, main: true});
  g.rect([x0, y1, w, h1], P.cyan, 2.2, a1 * 0.9, true);

  safeText(g, 'Task-Specific Layer', x0 + 28, y1 + 36, 25, 'anchor', {color: P.cyan, a: a1, align: 'left', weight: 700});
  const cols = ['Data', 'Architecture', 'Loss', 'Training'];
  for (let i = 0; i < cols.length; i++) {
    const cx = x0 + 230 + i * 335;
    if (i > 0) g.line([cx - 165, y1 + 68, cx - 165, y1 + 148], P.cyan, 1.2, a1 * 0.35);
    safeText(g, cols[i], cx, y1 + 92, 23, 'anchor', {color: P.white, a: a1 * 0.92});
  }
  // Live loss formula inside top layer
  g.tex(`L(\\theta) = \\mathbb{E}\\,\\|\\epsilon - \\epsilon_\\theta(x_t, t)\\|_2^2`, x0 + w - 40, y1 + 36, 26, 'formula', {
    color: P.white,
    a: a1,
    align: 'right',
    write: onAt(b, 250, 48),
  });

  // Conduit Top -> Middle
  const flow12 = intro * mix(0.35, 1, midOn);
  g.line([960, y1 + h1 + 4, 960, 412], P.gold, 3.2, flow12, true, false, false, midOn * 10);
  g.tex('L(\\theta)', 995, 386, 24, 'formula', {color: P.gold, a: flow12, align: 'left', write: 1});

  // --- STRATUM 2 (MIDDLE): Autodiff & Backpropagation ---
  const y2 = 418;
  const h2 = 160;
  const a2 = intro * mix(0.35, 1, midOn);
  g.gradRect([x0, y2, w, h2], P.gold, P.orange, {dir: 'x', line: P.gold, st: 2.2, a: a2 * 0.22, glow: midOn * 8, main: true});
  g.rect([x0, y2, w, h2], P.gold, 2.2, a2 * 0.9, true);

  safeText(g, 'Autodiff & Backprop', x0 + 28, y2 + 40, 26, 'anchor', {color: P.gold, a: a2, align: 'left', weight: 700});
  safeText(g, 'Universal Differentiation', x0 + 28, y2 + 82, 21, 'gloss', {color: P.gloss, a: a2 * 0.85, align: 'left'});

  // Mini computation DAG with reverse chain-rule pulses
  const dagNodes: readonly Point[] = [
    [660, y2 + 88],
    [820, y2 + 52],
    [820, y2 + 124],
    [990, y2 + 88],
    [1160, y2 + 88],
  ];
  const dagEdges: readonly [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
    [3, 4],
  ];
  for (const [u, v] of dagEdges) {
    const pA = dagNodes[u];
    const pB = dagNodes[v];
    g.line([pA[0], pA[1], pB[0], pB[1]], P.gold, 2.2, a2 * 0.72);
    if (midOn > 0.3) {
      // Reverse gradient pulse right-to-left
      const uRev = (f * 0.018 + u * 0.23) % 1;
      const px = mix(pB[0], pA[0], uRev);
      const py = mix(pB[1], pA[1], uRev);
      drawGlowDot(g, px, py, 5.2, P.coral, {a: midOn * 0.95, glow: 10});
    }
  }
  for (const [nx, ny] of dagNodes) {
    drawGlowDot(g, nx, ny, 9.5, P.gold, {a: a2, glow: midOn * 10});
  }
  g.tex('\\nabla_\\theta L(\\theta)', 1470, y2 + 84, 34, 'formula', {
    color: P.coral,
    a: midOn,
    write: onAt(b, 1430, 42),
  });

  // Conduit Middle -> Bottom
  const flow23 = intro * mix(0.3, 1, botOn);
  g.line([960, y2 + h2 + 4, 960, 634], P.green, 3.2, flow23, true, false, false, botOn * 10);
  g.tex('\\nabla_\\theta L', 995, 608, 24, 'formula', {color: P.green, a: flow23, align: 'left', write: 1});

  // --- STRATUM 3 (BOTTOM): Universal Optimizers (SGD / Adam) ---
  const y3 = 640;
  const h3 = 160;
  const a3 = intro * mix(0.32, 1, botOn);
  g.gradRect([x0, y3, w, h3], P.green, P.blue, {dir: 'x', line: P.green, st: 2.2, a: a3 * 0.22, glow: botOn * 8, main: true});
  g.rect([x0, y3, w, h3], P.green, 2.2, a3 * 0.92, true);

  safeText(g, 'Universal Optimizers', x0 + 28, y3 + 42, 26, 'anchor', {color: P.green, a: a3, align: 'left', weight: 700});
  safeText(g, 'SGD · Momentum · Adam', x0 + 28, y3 + 84, 22, 'gloss', {color: P.lightCyan, a: a3 * 0.9, align: 'left'});

  g.tex(`\\theta_{k+1} = \\theta_k - \\eta\\,\\mathrm{Opt}(\\nabla_\\theta L)`, 1220, y3 + 82, 34, 'formula', {
    color: P.white,
    a: botOn,
    write: onAt(b, 1740, 48),
  });

  // Feedback update loop arc on the right side returning updated theta to Top Layer
  const fbA = botOn * 0.9;
  if (fbA > 0.01) {
    g.bezier([x0 + w + 8, y3 + 80], [1815, y3 + 60], [1815, y1 + 100], [x0 + w + 8, y1 + 82], P.green, {
      st: 3.0,
      a: fbA,
      t: botOn,
      arrow: true,
      glow: 10,
      main: false,
    });
    const uFb = (f * 0.012) % 1;
    const fpt = cubicPoint([x0 + w + 8, y3 + 80], [1815, y3 + 60], [1815, y1 + 100], [x0 + w + 8, y1 + 82], uFb);
    drawGlowDot(g, fpt[0], fpt[1], 6, P.green, {a: fbA, glow: 12});
  }
}

// ===========================================================================
// s15: Question #1 — Why 1000 Tiny Steps? (kind=question, frames: 2352, hold: 180)
// CRITICAL: Keep (880..1040, 770..885) spotless for #FFD43B countdown arc!
// ===========================================================================
function s15WhyThousandStepsQuestion(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const f = b.frame;

  const oneStepOn = onAt(b, 350, 42);
  const chainOn = onAt(b, 810, 56);
  const seqRun = onAt(b, 1180, 900);
  const questionOn = onAt(b, 1735, 48);

  // --- UPPER TRACK (y = 115..330): 1-Step Direct Learned Map ---
  const uY = 225;
  const xL = 290;
  const xR = 1630;
  const aUp = intro * mix(0.45, 1, oneStepOn);

  drawRing(g, xL, uY, 52, P.cyan, {st: 3.4, a: aUp, glow: 10, main: true});
  g.tex('x_0', xL, uY, 36, 'formula', {color: P.cyan, a: aUp, write: 1});
  drawRing(g, xR, uY, 52, P.purple, {st: 3.4, a: aUp, glow: 10, main: true});
  g.tex('z', xR, uY, 38, 'formula', {color: P.purple, a: aUp, write: 1});

  // Two massive sweeping 1-step arcs across 1200px
  g.bezier([xL + 62, uY - 22], [720, 108], [1200, 108], [xR - 62, uY - 22], P.orange, {
    st: 4.4,
    a: aUp * 0.92,
    t: ease(clamp(0.15 + 0.85 * oneStepOn)),
    arrow: true,
    glow: 10,
    main: true,
  });
  g.bezier([xR - 62, uY + 22], [1200, 342], [720, 342], [xL + 62, uY + 22], P.magenta, {
    st: 4.4,
    a: aUp * 0.92,
    t: ease(clamp(0.15 + 0.85 * oneStepOn)),
    arrow: true,
    glow: 10,
    main: true,
  });

  safeText(g, 'Learned Encoder', 960, 100, 24, 'anchor', {color: P.orange, a: aUp});
  safeText(g, '1-Step Direct Leap', 960, uY, 26, 'gloss', {color: P.gloss, a: aUp * 0.9});
  safeText(g, 'Learned Decoder', 960, 348, 24, 'anchor', {color: P.magenta, a: aUp});

  // Clean horizontal divider
  g.line([210, 400, 1710, 400], P.axis, 1.4, intro * 0.45, false, false, true);

  // --- LOWER TRACK (y = 445..665): T = 1000 Tiny Steps Chain ---
  const lY = 550;
  const cL = 240;
  const cR = 1680;
  const aLo = intro * mix(0.32, 1, chainOn);

  drawRing(g, cL, lY, 44, P.cyan, {st: 3.2, a: aLo, glow: chainOn * 10, main: true});
  g.tex('x_0', cL, lY, 32, 'formula', {color: P.cyan, a: aLo, write: 1});
  drawRing(g, cR, lY, 44, P.orange, {st: 3.2, a: aLo, glow: chainOn * 10, main: true});
  g.tex('x_T', cR, lY, 32, 'formula', {color: P.orange, a: aLo, write: 1});

  // Dense 1000-step timeline backbone + 45 crisp vertical micro-step ticks
  const lineL = cL + 54;
  const lineR = cR - 54;
  g.line([lineL, lY, lineR, lY], P.blue, 2.2, aLo * 0.8, false, true);
  const nTicks = 45;
  for (let i = 0; i <= nTicks; i++) {
    const frac = i / nTicks;
    const tx = mix(lineL, lineR, frac);
    const vis = ease(clamp((chainOn * 1.15 - frac * 0.4) / 0.6));
    const major = i % 5 === 0;
    const hTick = major ? 28 : 14;
    // Highlight ticks already swept by sequential reverse evaluation
    const revFrac = 1 - frac;
    const swept = revFrac <= seqRun;
    const col = swept && seqRun > 0.02 ? P.gold : major ? P.lightCyan : P.blue;
    g.line([tx, lY - hTick, tx, lY + hTick], col, major ? 2.4 : 1.5, aLo * vis * 0.88);
  }

  // Forward fixed micro-hops above & reverse sequential network pulse below
  g.line([lineL + 30, lY - 52, lineR - 30, lY - 52], P.lightCyan, 2.2, aLo * 0.85, true);
  g.tex('T = 1000 \\text{ Fixed Steps}', 960, lY - 82, 28, 'formula', {color: P.lightCyan, a: aLo, write: 1});

  // Active reverse sequential sweep line & glowing pulse moving right-to-left
  const revX = mix(lineR, lineL, seqRun);
  if (seqRun > 0.01) {
    g.line([lineR, lY + 52, revX, lY + 52], P.gold, 3.2, aLo * 0.95, true, false, false, 10);
    drawGlowDot(g, revX, lY, 9.5, P.gold, {a: aLo, glow: 14});
  }
  safeText(g, '1000 Sequential Network Calls', 960, lY + 86, 24, 'anchor', {
    color: P.gold,
    a: aLo * mix(0.4, 1, onAt(b, 1220, 42)),
  });

  // Socratic question line cleanly positioned at y = 716 (bottom <= 744, leaving y=770..885 spotless!)
  if (questionOn > 0.01) {
    safeText(g, 'Why are 1000 tiny steps easier to learn?', 960, 718, 34, 'question', {
      color: P.gold,
      a: questionOn,
      weight: 700,
    });
  }
  // Keep subtle progress indicator inside f so pose stays smooth right up to hold freeze
  void f;
}

// ===========================================================================
// s16: Fixed Forward Halves Burden (frames: 2575, stable: [1204, 2189])
// ===========================================================================
function s16FixedForwardHalvesBurden(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const f = b.frame;

  const leftOn = onAt(b, 1180, 42);
  const rightOn = onAt(b, 620, 42);
  const budgetOn = onAt(b, 1840, 48);

  // Vertical center divider
  g.line([960, 125, 960, 815], P.axis, 1.6, intro * 0.55, false, false, true);

  // ==================== LEFT HALF: Coupled Two-Sided Learning ====================
  const lx = 505;
  const la = intro * mix(0.55, 1, leftOn);
  safeText(g, 'Coupled Networks', lx, 112, 28, 'anchor', {color: P.orange, a: la, weight: 700});

  // Two interlocking wobbling gears chasing each other
  const theta1 = f * 0.014 + 0.16 * Math.sin(f * 0.031);
  const theta2 = -theta1 + 0.14;
  drawPolygonGear(g, 375, 360, 88, 108, 10, theta1, P.orange, la, 8);
  drawPolygonGear(g, 612, 360, 88, 108, 10, theta2, P.coral, la, 8);
  g.tex('q_\\phi', 375, 360, 34, 'formula', {color: P.white, a: la, write: 1});
  g.tex('p_\\theta', 612, 360, 34, 'formula', {color: P.white, a: la, write: 1});

  // Lower-left optimization plot: erratic trajectory chasing a moving target
  const lBoxX = 185;
  const lBoxY = 535;
  const lBoxW = 640;
  const lBoxH = 225;
  g.rect([lBoxX, lBoxY, lBoxW, lBoxH], P.axis, 1.6, la * 0.65, true);

  const chaseT = clamp(f / 2575);
  const driftPts: Point[] = [];
  const targPts: Point[] = [];
  for (let i = 0; i <= 60; i++) {
    const u = (i / 60) * chaseT;
    const tx = lBoxX + 320 + 185 * Math.cos(u * 5.2) * (0.55 + 0.35 * Math.sin(u * 2.1));
    const ty = lBoxY + 112 + 72 * Math.sin(u * 4.4);
    targPts.push([tx, ty]);
    const px = tx - 78 * Math.cos(u * 8.5 + 0.8);
    const py = ty - 46 * Math.sin(u * 7.2 + 0.4);
    driftPts.push([clamp((px - lBoxX) / lBoxW) * lBoxW + lBoxX, clamp((py - lBoxY) / lBoxH) * lBoxH + lBoxY]);
  }
  if (targPts.length >= 2) {
    g.path(targPts, P.orange, 2.0, la * 0.55, false, true);
    g.path(driftPts, P.coral, 2.8, la * 0.9, false, false, 6);
    const tLast = targPts[targPts.length - 1];
    const pLast = driftPts[driftPts.length - 1];
    drawRing(g, tLast[0], tLast[1], 14, P.orange, {st: 2.6, a: la, glow: 8});
    drawGlowDot(g, pLast[0], pLast[1], 7, P.coral, {a: la, glow: 10});
  }
  safeText(g, 'Moving Target', lx, 800, 24, 'anchor', {color: P.coral, a: la});

  // ==================== RIGHT HALF: Fixed Forward q + One-Sided Learning ====================
  const rx = 1415;
  const ra = intro * mix(0.45, 1, rightOn);
  safeText(g, 'One-Sided Learning', rx, 112, 28, 'anchor', {color: P.cyan, a: ra, weight: 700});

  // Rigid stationary steel-blue forward rail
  const railL = 1095;
  const railR = 1735;
  const railY = 265;
  g.gradRect([railL, railY - 22, railR - railL, 44], P.blue, P.cyan, {
    dir: 'x',
    line: P.lightCyan,
    st: 2.4,
    a: ra * 0.25,
    main: true,
  });
  g.line([railL, railY - 22, railR, railY - 22], P.lightCyan, 2.8, ra * 0.95, false, true);
  g.line([railL, railY + 22, railR, railY + 22], P.lightCyan, 2.8, ra * 0.95, false, true);
  for (let i = 0; i < 6; i++) {
    const cx = mix(railL + 45, railR - 45, i / 5);
    g.line([cx - 12, railY - 10, cx + 8, railY], P.lightCyan, 2.2, ra * 0.8);
    g.line([cx - 12, railY + 10, cx + 8, railY], P.lightCyan, 2.2, ra * 0.8);
  }
  g.tex(`q(x_t \\mid x_0) = \\mathcal{N}(\\sqrt{\\bar{\\alpha}_t}\\,x_0,\\,(1-\\bar{\\alpha}_t)I)`, rx, 208, 24, 'formula', {
    color: P.lightCyan,
    a: ra,
    write: onAt(b, 990, 50),
  });
  safeText(g, 'Fixed Forward', rx, 314, 22, 'gloss', {color: P.lightCyan, a: ra * 0.9});

  // Single learned reverse network bar with focused golden gradient beams
  const revY = 435;
  g.line([railR - 20, revY, railL + 20, revY], P.green, 4.2, ra * mix(0.45, 1, budgetOn), true, true, false, budgetOn * 12);
  g.tex('p_\\theta(x_{t-1} \\mid x_t)', rx, revY - 34, 28, 'formula', {
    color: P.green,
    a: ra * mix(0.4, 1, budgetOn),
    write: onAt(b, 1920, 46),
  });
  if (budgetOn > 0.02) {
    // 5 golden gradient arrows focusing entire budget onto p_theta
    for (let k = -2; k <= 2; k++) {
      const gx = rx + k * 95;
      g.line([gx, revY + 58, gx, revY + 14], P.gold, 2.6, budgetOn * 0.9, true, false, false, 8);
    }
  }

  // Lower-right optimization plot: smooth straight convergence to stationary fixed optimum
  const rBoxX = 1095;
  const rBoxY = 535;
  const rBoxW = 640;
  const rBoxH = 225;
  g.rect([rBoxX, rBoxY, rBoxW, rBoxH], P.axis, 1.6, ra * 0.65, true);

  const starX = rBoxX + 490;
  const starY = rBoxY + 112;
  // Concentric convex contour rings strictly inside the optimization box
  for (let c = 1; c <= 4; c++) {
    drawRing(g, starX, starY, c * 24, P.cyan, {st: 1.4, a: ra * (0.48 - c * 0.08)});
  }
  drawGlowDot(g, starX, starY, 8, P.cyan, {a: ra, glow: 12});

  const convT = onAt(b, 1450, 520);
  const convPts: Point[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * convT;
    const px = mix(rBoxX + 75, starX, ease(u));
    const py = mix(rBoxY + 185, starY, ease(u)) - 22 * Math.sin(u * Math.PI);
    convPts.push([px, py]);
  }
  if (convT > 0.01 && convPts.length >= 2) {
    g.path(convPts, P.gold, 3.2, ra * 0.95, false, false, 10);
    const pEnd = convPts[convPts.length - 1];
    drawGlowDot(g, pEnd[0], pEnd[1], 7.5, P.gold, {a: ra, glow: 14});
  }
  safeText(g, 'Stationary Optimum', rx, 800, 24, 'anchor', {color: P.green, a: ra});
}

// ===========================================================================
// s17: Coarse-to-Fine Local Refinements (frames: 2462, stable: [1150, 2093])
// ===========================================================================
function s17CoarseToFine(g: Stage, b: Clock) {
  const intro = b.intro(0.5);

  const stageRight = onAt(b, 560, 48); // t ~ 1000 global contour
  const stageMid = onAt(b, 1190, 48); // t ~ 500 structure
  const stageLeft = onAt(b, 1520, 48); // t -> 0 fine details
  const diffStrip = onAt(b, 1790, 52); // bottom curvature comparison

  // Three right-to-left spectral progression viewports (each 340x300 at y = 175..475)
  const vpY = 175;
  const vpW = 340;
  const vpH = 300;
  const xs = [190, 790, 1390]; // Left (t->0), Center (t~500), Right (t~1000)

  // --- RIGHT VIEWPORT: t ~ 1000 (Global Contour from noise) ---
  const aR = intro * mix(0.45, 1, stageRight);
  g.rect([xs[2], vpY, vpW, vpH], P.orange, 2.2, aR * 0.85, true);
  g.tex('t \\approx 1000', xs[2] + vpW / 2, vpY - 30, 28, 'formula', {color: P.orange, a: aR, write: 1});
  safeText(g, 'Global Contour', xs[2] + vpW / 2, vpY + vpH + 34, 24, 'anchor', {color: P.orange, a: aR});
  // Sparse white-noise speckles + soft broad low-frequency contour wave
  for (let k = 0; k < 55; k++) {
    const sx = xs[2] + 18 + hash01(k * 11.3 + 2) * (vpW - 36);
    const sy = vpY + 18 + hash01(k * 23.7 + 9) * (vpH - 36);
    g.dot(sx, sy, 2.4, k % 3 === 0 ? P.gloss : P.axis, aR * 0.65);
  }
  const contourPts: Point[] = [];
  for (let i = 0; i <= 48; i++) {
    const th = (i / 48) * Math.PI * 2;
    const rx = 92 + 12 * Math.cos(2 * th);
    const ry = 82 + 10 * Math.sin(3 * th);
    contourPts.push([xs[2] + vpW / 2 + Math.cos(th) * rx, vpY + vpH / 2 + Math.sin(th) * ry]);
  }
  g.poly(contourPts, {fill: P.lightCyan, line: P.lightCyan, st: 2.6, a: aR * 0.55, fillAlpha: 0.14, glow: 8, main: false});

  // --- CENTER VIEWPORT: t ~ 500 (Coherent Shapes & Structure) ---
  const aM = intro * mix(0.35, 1, stageMid);
  g.rect([xs[1], vpY, vpW, vpH], P.gold, 2.2, aM * 0.88, true);
  g.tex('t \\approx 500', xs[1] + vpW / 2, vpY - 30, 28, 'formula', {color: P.gold, a: aM, write: 1});
  safeText(g, 'Coarse Structure', xs[1] + vpW / 2, vpY + vpH + 34, 24, 'anchor', {color: P.cyan, a: aM});
  // Minimal residual speckles + clear geometric polyhedral crystal structure
  for (let k = 0; k < 18; k++) {
    const sx = xs[1] + 22 + hash01(k * 17.1 + 5) * (vpW - 44);
    const sy = vpY + 22 + hash01(k * 31.3 + 4) * (vpH - 44);
    g.dot(sx, sy, 1.8, P.axis, aM * 0.45);
  }
  const mcx = xs[1] + vpW / 2;
  const mcy = vpY + vpH / 2;
  const hexOuter: Point[] = [];
  const hexInner: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const th = (i / 6) * Math.PI * 2 - Math.PI / 2;
    hexOuter.push([mcx + Math.cos(th) * 96, mcy + Math.sin(th) * 96]);
    hexInner.push([mcx + Math.cos(th + Math.PI / 6) * 52, mcy + Math.sin(th + Math.PI / 6) * 52]);
  }
  g.poly(hexOuter, {fill: P.blue, line: P.cyan, st: 3.0, a: aM * 0.88, fillAlpha: 0.18, glow: 8, main: false});
  g.poly(hexInner, {fill: P.cyan, line: P.lightCyan, st: 2.2, a: aM * 0.85, fillAlpha: 0.16, main: false});
  for (let i = 0; i < 6; i++) {
    g.line([hexOuter[i][0], hexOuter[i][1], hexInner[i][0], hexInner[i][1]], P.cyan, 1.8, aM * 0.7);
  }

  // --- LEFT VIEWPORT: t -> 0 (Fine Textures & Crisp Edges) ---
  const aL = intro * mix(0.32, 1, stageLeft);
  g.rect([xs[0], vpY, vpW, vpH], P.green, 2.4, aL * 0.92, true, false, stageLeft * 8);
  g.tex('t \\to 0', xs[0] + vpW / 2, vpY - 30, 28, 'formula', {color: P.green, a: aL, write: 1});
  safeText(g, 'Fine Details', xs[0] + vpW / 2, vpY + vpH + 34, 24, 'anchor', {color: P.green, a: aL});
  const lcx = xs[0] + vpW / 2;
  const lcy = vpY + vpH / 2;
  const fineOuter: Point[] = [];
  const fineInner: Point[] = [];
  const fineStar: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const th = (i / 6) * Math.PI * 2 - Math.PI / 2;
    fineOuter.push([lcx + Math.cos(th) * 98, lcy + Math.sin(th) * 98]);
    fineInner.push([lcx + Math.cos(th + Math.PI / 6) * 54, lcy + Math.sin(th + Math.PI / 6) * 54]);
  }
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? 78 : 26;
    fineStar.push([lcx + Math.cos(th) * rad, lcy + Math.sin(th) * rad]);
  }
  g.poly(fineOuter, {fill: P.cyan, line: P.white, st: 2.8, a: aL * 0.95, fillAlpha: 0.16, glow: 10, main: false});
  g.poly(fineStar, {fill: P.green, line: P.gold, st: 2.2, a: aL * 0.92, fillAlpha: 0.24, glow: 8, main: false});
  g.poly(fineInner, {line: P.lightCyan, st: 1.8, a: aL * 0.85, fillAlpha: 0, main: false});
  for (let i = 0; i < 6; i++) {
    g.line([lcx, lcy, fineOuter[i][0], fineOuter[i][1]], P.white, 1.5, aL * 0.72);
    drawGlowDot(g, fineOuter[i][0], fineOuter[i][1], 5, P.gold, {a: aL, glow: 8});
  }
  drawGlowDot(g, lcx, lcy, 7, P.white, {a: aL, glow: 12});

  // Right-to-left connecting refinement arrows between viewports
  g.bezier([xs[2] - 18, vpY + vpH / 2], [1300, vpY + vpH / 2 - 22], [1220, vpY + vpH / 2 - 22], [xs[1] + vpW + 18, vpY + vpH / 2], P.gold, {
    st: 3.4,
    a: aM,
    t: ease(clamp(0.2 + 0.8 * stageMid)),
    arrow: true,
    glow: 8,
  });
  g.bezier([xs[1] - 18, vpY + vpH / 2], [700, vpY + vpH / 2 - 22], [620, vpY + vpH / 2 - 22], [xs[0] + vpW + 18, vpY + vpH / 2], P.green, {
    st: 3.4,
    a: aL,
    t: ease(clamp(0.2 + 0.8 * stageLeft)),
    arrow: true,
    glow: 8,
  });

  // Bottom Spectral Difficulty / Curvature Strip (y = 580..800)
  const ax = createAxes2D({
    x0: 210,
    y0: 785,
    x1: 1710,
    y1: 590,
    xRange: [0, 1],
    yRange: [0, 1],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.8,
    xTicks: [0, 0.5, 1],
    xFmt: (v) => (v === 0 ? 't = 0' : v === 0.5 ? 't = 500' : 't = 1000'),
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });

  // One-step global jump (steep towering coral spike) vs 1000 local refinements (low gentle green band)
  drawCurve2D(
    g,
    ax,
    (x) => 0.10 + 0.82 * gauss(x, 0.5, 0.085),
    {color: P.coral, st: 3.0, a: intro * mix(0.25, 0.92, diffStrip), t: 1, dashed: true, glow: diffStrip * 8, main: true},
  );
  drawCurve2D(
    g,
    ax,
    (x) => 0.18 + 0.05 * Math.sin(x * Math.PI * 10),
    {color: P.green, st: 3.6, a: intro * mix(0.45, 1, diffStrip), t: ease(clamp(0.25 + 0.75 * diffStrip)), glow: 10, main: true},
  );
  safeText(g, '1-Step Global Leap', 960, 588, 22, 'anchor', {color: P.coral, a: intro * mix(0.25, 0.95, diffStrip)});
  safeText(g, 'Per-Step Local Difficulty', 1530, 725, 22, 'anchor', {color: P.green, a: intro * mix(0.45, 1, diffStrip)});
}

// ===========================================================================
// s18: Expressivity vs Learnability (3D Cinema Loss Landscapes, frames: 2606)
// ===========================================================================
function s18RepresentationAndLearnability(g: Stage, b: Clock) {
  const intro = b.intro(0.5);
  const f = b.frame;

  const leftOn = onAt(b, 270, 50);
  const rightOn = onAt(b, 1140, 50);
  const ballLeftT = onAt(b, 920, 720);
  const ballRightT = onAt(b, 1480, 620);
  const synthOn = onAt(b, 1860, 48);

  // Smooth monotonic camera yaw glide (zero periodic oscillation, settles cleanly by f=2100)
  const yaw = mix(-0.74, -0.54, ease(clamp(f / 2100)));

  // --- LEFT 3D STAGE: Rugged Non-Convex 1-Step Landscape ---
  const camL = makeCam3D({
    yaw,
    pitch: 0.48,
    dist: 5.9,
    cx: 500,
    cy: 446,
    scale: 880,
    target: [0, 0, 0.25],
  });
  const zRugged = (u: number, v: number): number =>
    0.22 * (u * u + v * v) +
    0.42 * Math.sin(2.5 * u) * Math.cos(2.3 * v) +
    0.24 * Math.cos(3.6 * u + 1.5 * v) -
    0.72 * Math.exp(-((u - 0.72) ** 2 + (v + 0.58) ** 2) / 0.16);

  const aL = intro * mix(0.45, 1, leftOn);
  drawGrid3D(g, camL, {xRange: [-1.4, 1.4], yRange: [-1.4, 1.4], z: -0.65, color: P.axis, borderColor: P.orange, a: aL * 0.22, borderAlpha: aL * 0.55});
  drawSurface3D(g, camL, zRugged, [-1.35, 1.35], [-1.35, 1.35], {
    nu: 16,
    nv: 16,
    color: P.orange,
    color2: P.coral,
    wireColor: P.magenta,
    wireSt: 0.75,
    a: aL * 0.76,
    zClip: [-0.65, 1.45],
    yMaxScreen: 850,
    main: true,
  });
  drawAxes3D(g, camL, {xRange: [-1.4, 1.4], yRange: [-1.4, 1.4], zRange: [-0.65, 1.25], origin: [-1.4, -1.4, -0.65], ticks: 4, color: P.gloss, a: aL * 0.65, st: 1.6, main: false});

  // Hidden global optimum marker on left (exists in principle -> Expressivity!)
  const optL = camL.project([0.72, -0.58, zRugged(0.72, -0.58) + 0.08]);
  if (optL.visible) {
    drawRing(g, optL.x, optL.y, 13, P.cyan, {st: 2.8, a: aL * 0.95, glow: 10});
    g.dot(optL.x, optL.y, 4.5, P.white, aL);
  }

  // Trapped gradient descent path on left rugged landscape
  const trapPath: Vec3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * ballLeftT;
    // Slides into a high-loss local crater near (-0.52, 0.52) and stalls
    const pu = mix(-1.12, -0.52, ease(clamp(u * 1.45))) + 0.06 * Math.sin(u * 12) * (1 - u);
    const pv = mix(1.05, 0.52, ease(clamp(u * 1.45))) + 0.05 * Math.cos(u * 11) * (1 - u);
    trapPath.push([pu, pv, zRugged(pu, pv) + 0.06]);
  }
  if (ballLeftT > 0.01) {
    drawCurve3D(g, camL, trapPath, P.gold, {st: 3.4, a: aL * 0.95, glow: 10});
    const lastL = camL.project(trapPath[trapPath.length - 1]);
    if (lastL.visible) drawGlowDot(g, lastL.x, lastL.y, 8.5, P.gold, {a: aL, glow: 14});
  }

  safeText(g, '1-Step Global Map', 500, 102, 28, 'anchor', {color: P.orange, a: aL, weight: 700});
  safeText(g, 'Trapped in Local Minima', 500, 146, 22, 'gloss', {color: P.coral, a: aL * onAt(b, 1000, 40)});

  // Subtle vertical split
  g.line([960, 120, 960, 770], P.axis, 1.4, intro * 0.45, false, false, true);

  // --- RIGHT 3D STAGE: Smooth Convex Quadratic Bowl (Local Regression) ---
  const camR = makeCam3D({
    yaw,
    pitch: 0.48,
    dist: 5.9,
    cx: 1420,
    cy: 446,
    scale: 880,
    target: [0, 0, 0.25],
  });
  const zSmooth = (u: number, v: number): number => 0.42 * (u * u + v * v) - 0.35;

  const aR = intro * mix(0.32, 1, rightOn);
  drawGrid3D(g, camR, {xRange: [-1.4, 1.4], yRange: [-1.4, 1.4], z: -0.65, color: P.axis, borderColor: P.cyan, a: aR * 0.22, borderAlpha: aR * 0.55});
  drawSurface3D(g, camR, zSmooth, [-1.35, 1.35], [-1.35, 1.35], {
    nu: 16,
    nv: 16,
    color: P.cyan,
    color2: P.green,
    wireColor: P.lightCyan,
    wireSt: 0.75,
    a: aR * 0.78,
    zClip: [-0.65, 1.45],
    yMaxScreen: 850,
    main: true,
  });
  drawAxes3D(g, camR, {xRange: [-1.4, 1.4], yRange: [-1.4, 1.4], zRange: [-0.65, 1.25], origin: [-1.4, -1.4, -0.65], ticks: 4, color: P.gloss, a: aR * 0.65, st: 1.6, main: false});

  // Global minimum at center (0, 0)
  const optR = camR.project([0, 0, zSmooth(0, 0) + 0.06]);
  if (optR.visible) {
    drawRing(g, optR.x, optR.y, 13, P.green, {st: 2.8, a: aR * 0.95, glow: 12});
  }

  // Smooth direct gradient descent trajectory rolling straight into (0, 0)
  const smoothPath: Vec3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * ballRightT;
    const pu = mix(-1.12, 0, ease(u));
    const pv = mix(1.05, 0, ease(u));
    smoothPath.push([pu, pv, zSmooth(pu, pv) + 0.06]);
  }
  if (ballRightT > 0.01) {
    drawCurve3D(g, camR, smoothPath, P.gold, {st: 3.4, a: aR * 0.95, glow: 12});
    const lastR = camR.project(smoothPath[smoothPath.length - 1]);
    if (lastR.visible) drawGlowDot(g, lastR.x, lastR.y, 8.5, P.gold, {a: aR, glow: 14});
  }

  safeText(g, 'Multi-Step Local Regression', 1420, 102, 28, 'anchor', {color: P.green, a: aR, weight: 700});
  g.tex(`\\min_\\theta \\; \\mathbb{E}\\,\\|\\epsilon - \\epsilon_\\theta(x_t, t)\\|_2^2`, 1420, 152, 26, 'formula', {
    color: P.lightCyan,
    a: synthOn,
    write: onAt(b, 1920, 48),
  });

  // Bottom Conceptual Synthesis: Expressivity != Learnability
  const bA = intro * mix(0.3, 1, synthOn);
  safeText(g, 'Expressivity', 500, 818, 30, 'anchor', {color: P.orange, a: bA, weight: 700});
  g.tex('\\neq', 960, 818, 38, 'formula', {color: P.white, a: bA, write: 1});
  safeText(g, 'Learnability', 1420, 818, 30, 'anchor', {color: P.green, a: bA, weight: 700});
}

// ===========================================================================
// s19: Gaussian Reverse Assumption Puzzle (frames: 2416, stable: [1132, 2054])
// ===========================================================================
function s19GaussianReversePuzzle(g: Stage, b: Clock) {
  const intro = b.intro(0.5);

  const gaussModelOn = onAt(b, 510, 48);
  const dataOn = onAt(b, 1340, 48);
  const condOn = onAt(b, 1690, 42);
  const mismatchOn = onAt(b, 1930, 56);

  // Top assumed Gaussian reverse parameterization
  g.tex(`p_\\theta(x_{t-1} \\mid x_t) = \\mathcal{N}\\big(\\textcolor{${P.gold}}{\\mu_\\theta(x_t, t)},\\; \\textcolor{${P.cyan}}{\\sigma_t^2 I}\\big)`, 960, 102, 36, 'formula', {
    color: P.white,
    a: intro * mix(0.4, 1, gaussModelOn),
    write: onAt(b, 520, 52),
  });

  // --- LEFT PLOT: Wildly Multimodal Data Distribution p_data(x_0) ---
  const axL = createAxes2D({
    x0: 150,
    y0: 710,
    x1: 745,
    y1: 270,
    xRange: [-3.5, 3.5],
    yRange: [0, 1.15],
  });
  const aL = intro * mix(0.5, 1, dataOn);
  drawAxes2D(g, axL, {a: aL * 0.85, xTicks: [-2, 0, 2], yTicks: [], gridAlpha: 0.1, main: true});

  const pData = (x: number) =>
    0.58 * gauss(x, -2.15, 0.42) + 0.98 * gauss(x, 0.08, 0.52) + 0.74 * gauss(x, 2.05, 0.36);

  // Translucent filled area under multimodal curve
  const polyL: Point[] = [[axL.px(-3.5), axL.py(0)]];
  for (let i = 0; i <= 80; i++) {
    const xv = mix(-3.5, 3.5, i / 80);
    polyL.push([axL.px(xv), axL.py(pData(xv))]);
  }
  polyL.push([axL.px(3.5), axL.py(0)]);
  g.poly(polyL, {fill: P.cyan, fill2: P.blue, a: aL * 0.24, fillAlpha: 1, main: true});
  drawCurve2D(g, axL, pData, {color: P.cyan, st: 3.6, a: aL, t: 1, glow: 10, main: true});

  g.tex('p_{\\mathrm{data}}(x_0)', 448, 224, 30, 'formula', {color: P.cyan, a: aL, write: 1});
  safeText(g, 'Multimodal Data', 448, 795, 25, 'anchor', {color: P.cyan, a: aL});

  // --- CENTER BRIDGE: Large-Step Transition Arc ---
  const brA = intro * mix(0.4, 1, condOn);
  g.bezier([765, 490], [875, 415], [1045, 415], [1155, 490], mismatchOn > 0.3 ? P.coral : P.gold, {
    st: 3.2,
    a: brA * 0.9,
    t: 1,
    dashed: true,
    arrow: true,
    glow: 8,
  });
  safeText(g, 'Large Step', 960, 410, 23, 'anchor', {color: mismatchOn > 0.3 ? P.coral : P.gold, a: brA});

  // Conditional vs Marginal distinction cleanly stacked in middle bridge (zero overlap)
  if (condOn > 0.01) {
    g.tex('q(x_{t-1} \\mid x_t, x_0) = \\mathcal{N}', 960, 565, 24, 'formula', {
      color: P.green,
      a: condOn * 0.95,
      write: onAt(b, 1710, 44),
    });
  }
  if (mismatchOn > 0.01) {
    g.tex('q(x_{t-1} \\mid x_t) \\neq \\mathcal{N}', 960, 628, 26, 'formula', {
      color: P.coral,
      a: mismatchOn,
      write: onAt(b, 1960, 44),
    });
  }

  // --- RIGHT PLOT: Single-Peak Gaussian Assumption vs Skewed Bimodal True Marginal ---
  const axR = createAxes2D({
    x0: 1175,
    y0: 710,
    x1: 1770,
    y1: 270,
    xRange: [-3.5, 3.5],
    yRange: [0, 1.15],
  });
  const aR = intro * mix(0.45, 1, gaussModelOn);
  drawAxes2D(g, axR, {a: aR * 0.85, xTicks: [-2, 0, 2], yTicks: [], gridAlpha: 0.1, main: true});

  const pGauss = (x: number) => 0.86 * gauss(x, 0.0, 1.08);
  const qMarginal = (x: number) => 0.88 * gauss(x, -1.18, 0.62) + 0.66 * gauss(x, 1.25, 0.56);

  // Symmetric Gaussian model curve (Gold)
  const polyG: Point[] = [[axR.px(-3.5), axR.py(0)]];
  for (let i = 0; i <= 70; i++) {
    const xv = mix(-3.5, 3.5, i / 70);
    polyG.push([axR.px(xv), axR.py(pGauss(xv))]);
  }
  polyG.push([axR.px(3.5), axR.py(0)]);
  g.poly(polyG, {fill: P.gold, a: aR * 0.18, fillAlpha: 1, main: true});
  drawCurve2D(g, axR, pGauss, {color: P.gold, st: 3.4, a: aR, t: 1, glow: 10, main: true});

  // True skewed bimodal marginal reverse posterior (Coral) + highlighted mismatch gap
  if (mismatchOn > 0.01) {
    // Vertical mismatch bars between pGauss and qMarginal
    for (let i = 4; i < 66; i += 2) {
      const xv = mix(-3.1, 3.1, i / 70);
      const yG = axR.py(pGauss(xv));
      const yQ = axR.py(qMarginal(xv));
      if (Math.abs(yG - yQ) > 8) {
        g.line([axR.px(xv), yG, axR.px(xv), yQ], P.coral, 2.0, mismatchOn * 0.35);
      }
    }
    drawCurve2D(g, axR, qMarginal, {
      color: P.coral,
      st: 3.8,
      a: mismatchOn,
      t: ease(clamp(0.15 + 0.85 * mismatchOn)),
      glow: 12,
      main: true,
    });
  }

  g.tex('p_\\theta(x_{t-1} \\mid x_t)', 1355, 224, 28, 'formula', {color: P.gold, a: aR, write: 1});
  g.tex('q(x_{t-1} \\mid x_t)', 1625, 224, 28, 'formula', {color: P.coral, a: mismatchOn, write: 1});
  safeText(g, mismatchOn > 0.3 ? 'Large-Step Mismatch' : 'Gaussian Assumption', 1472, 795, 25, 'anchor', {
    color: mismatchOn > 0.3 ? P.coral : P.gold,
    a: aR,
  });
}

// ===========================================================================
// s20: Bridge to Continuous Time & 1982 Reverse SDE (frames: 2381, stable: [1108, 2024])
// ===========================================================================
function s20BridgeToContinuousTime(g: Stage, b: Clock) {
  const intro = b.intro(0.5);

  const refineT = onAt(b, 600, 740); // discrete T=5 -> 20 -> 80 -> continuous SDE
  const limitOn = onAt(b, 730, 42);
  const sdeOn = onAt(b, 1400, 46);
  const revSdeOn = onAt(b, 1850, 48);
  const lensOn = onAt(b, 1880, 56);

  // Main continuous-time coordinate stage (fixed total time t in [0, 1])
  const ax = createAxes2D({
    x0: 190,
    y0: 700,
    x1: 1730,
    y1: 235,
    xRange: [0, 1],
    yRange: [-1.4, 1.4],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.85,
    xTicks: [0, 0.25, 0.5, 0.75, 1],
    xFmt: (v) => (v === 0 ? '0' : v === 1 ? '1' : v.toFixed(2)),
    yTicks: [],
    gridAlpha: 0.1,
    main: true,
  });
  g.tex('X_t', 152, 240, 28, 'formula', {color: P.gloss, a: intro * 0.9, write: 1});
  g.tex('t \\in [0, 1]', 1775, 700, 26, 'formula', {color: P.gloss, a: intro * 0.9, align: 'left', write: 1});

  // Deterministic multiscale Brownian-like trajectory on [0, 1]
  const samplePath = (u: number, phase = 0): number =>
    0.52 * Math.sin(u * Math.PI * 1.9 + 0.4 + phase) +
    0.26 * Math.cos(u * Math.PI * 5.3 + 1.1 + phase * 1.7) +
    0.14 * Math.sin(u * Math.PI * 13.7 + 0.7 + phase * 2.3) +
    0.075 * Math.cos(u * Math.PI * 29.1 + 2.0 + phase * 3.1) +
    0.04 * Math.sin(u * Math.PI * 61.3 + 0.3 + phase * 4.1);

  // Smooth crossfade weights across 4 dyadic step refinements: T=5 -> T=20 -> T=80 -> Continuous
  const [w5, w20in] = crossfade(clamp(refineT * 3));
  const [w20out, w80in] = crossfade(clamp(refineT * 3 - 1));
  const [w80out, wInf] = crossfade(clamp(refineT * 3 - 2));
  const a5 = intro * w5;
  const a20 = intro * w20in * w20out;
  const a80 = intro * w80in * w80out;
  const aInf = intro * wInf;

  const paintDiscreteChain = (stepsN: number, alpha: number, dotR: number, color: string) => {
    if (alpha <= 0.01) return;
    const pts: Point[] = [];
    for (let i = 0; i <= stepsN; i++) {
      const u = i / stepsN;
      pts.push([ax.px(u), ax.py(samplePath(u))]);
    }
    g.path(pts, color, stepsN <= 20 ? 3.2 : 2.6, alpha * 0.92, true, false, 6);
    if (dotR > 0.5) {
      for (let i = 0; i <= stepsN; i++) {
        const [px, py] = pts[i];
        drawGlowDot(g, px, py, dotR, color, {a: alpha, glow: dotR * 1.4});
        // Dynamic tick marks along fixed time axis [0, 1]
        g.line([px, ax.y0 - 7, px, ax.y0 + 7], color, 1.6, alpha * 0.65);
      }
    }
  };

  paintDiscreteChain(5, a5, 7.5, P.orange);
  paintDiscreteChain(20, a20, 4.8, P.gold);
  paintDiscreteChain(80, a80, 2.2, P.lightCyan);

  // Continuous Brownian SDE trajectory (256 smooth segments + subtle companion paths)
  if (aInf > 0.01) {
    // 3 faint companion diffusion paths showing the stochastic ensemble
    for (let c = 1; c <= 3; c++) {
      const compPts: Point[] = [];
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        compPts.push([ax.px(u), ax.py(samplePath(u, c * 1.45) * 0.85)]);
      }
      g.path(compPts, P.blue, 1.5, aInf * 0.24);
    }
    const finePts: Point[] = [];
    for (let i = 0; i <= 256; i++) {
      const u = i / 256;
      finePts.push([ax.px(u), ax.py(samplePath(u))]);
    }
    g.path(finePts, P.cyan, 3.2, aInf * 0.96, true, false, 12);
  }

  // Infinitesimal Reverse Gaussian Lens at t* = 0.64 (illustrating why dt -> 0 is automatically Gaussian!)
  if (lensOn > 0.01) {
    const uStar = 0.64;
    const px = ax.px(uStar);
    const py = ax.py(samplePath(uStar));
    drawRing(g, px, py, 16, P.gold, {st: 2.8, a: lensOn, glow: 12});

    // Zoom ribbon upward to a clean local infinitesimal Gaussian inset (x = 1365..1705, y = 260..395)
    const boxX = 1365;
    const boxY = 260;
    const boxW = 340;
    const boxH = 135;
    g.zoomRibbon([px - 12, px + 12, py - 14], [boxX + 20, boxX + boxW - 20, boxY + boxH], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 1.6,
      a: lensOn * 0.72,
      fillAlpha: 0.14,
      t: lensOn,
      main: false,
    });
    g.rect([boxX, boxY, boxW, boxH], P.gold, 2.0, lensOn * 0.88, false, false, 8);
    // Crisp Gaussian bell inside the infinitesimal lens
    const bellPts: Point[] = [];
    const bellBaseY = boxY + boxH - 18;
    for (let i = 0; i <= 50; i++) {
      const z = mix(-3, 3, i / 50);
      bellPts.push([mix(boxX + 28, boxX + boxW - 28, i / 50), bellBaseY - 62 * gauss(z, 0, 0.95)]);
    }
    g.path(bellPts, P.gold, 3.0, lensOn * 0.95, false, false, 10);
    g.tex('dt \\to 0 \\Rightarrow \\mathcal{N}', boxX + boxW / 2, boxY + 24, 24, 'formula', {
      color: P.gold,
      a: lensOn,
      write: 1,
    });
  }

  // Top-left limit formula
  g.tex(`\\beta_t \\to 0, \\quad T \\to \\infty, \\quad h \\to 0`, 455, 118, 32, 'formula', {
    color: P.cyan,
    a: intro * mix(0.35, 1, limitOn),
    write: onAt(b, 740, 48),
  });

  // Top-right SDE & 1982 Reverse SDE formula (mutually exclusive via phaseSwap)
  const [outFwd, inRev] = phaseSwap(onAt(b, 1790, 56));
  const aFwd = sdeOn * outFwd;
  if (aFwd > 0.01) {
    g.tex(`dX_t = f(X_t, t)\\,dt + g(t)\\,dW_t`, 1380, 118, 34, 'formula', {
      color: P.lightCyan,
      a: aFwd,
      write: onAt(b, 1410, 48),
    });
  }
  if (inRev > 0.01) {
    safeText(g, 'Anderson · 1982', 1730, 80, 22, 'anchor', {color: P.gold, a: inRev * 0.92, align: 'right'});
    g.tex(`d\\bar{X}_t = \\big[f - g^2\\,\\textcolor{${P.gold}}{\\nabla\\log p_t}\\big]dt + g\\,d\\bar{W}_t`, 1330, 130, 32, 'formula', {
      color: P.white,
      a: inRev,
      write: onAt(b, 1860, 50),
    });
  }

  // Bottom minimalist 3-anchor strip (well inside y <= 820)
  safeText(g, 'Continuous Time', 310, 805, 25, 'anchor', {color: P.cyan, a: intro * mix(0.45, 1, aInf)});
  g.tex('h \\to 0, \\; T \\to \\infty', 960, 805, 26, 'formula', {color: P.gloss, a: intro * 0.9, write: 1});
  safeText(g, 'Reverse SDE', 1610, 805, 25, 'anchor', {color: P.gold, a: intro * mix(0.25, 1, revSdeOn)});

  // Ensure SAFE import is used cleanly
  void SAFE;
}

const scenes: Record<string, Draw> = {
  s11_training_loop_five_steps: s11TrainingLoop,
  s12_sampling_loop_reverse_time: s12SamplingLoop,
  s13_why_add_noise_in_reverse: s13WhyAddNoise,
  s14_loss_architecture_optimizer_stack: s14ModularStack,
  s15_why_thousand_steps_question: s15WhyThousandStepsQuestion,
  s16_fixed_forward_halves_burden: s16FixedForwardHalvesBurden,
  s17_local_easy_coarse_to_fine: s17CoarseToFine,
  s18_representation_and_learnability: s18RepresentationAndLearnability,
  s19_gaussian_reverse_assumption_puzzle: s19GaussianReversePuzzle,
  s20_bridge_to_continuous_time: s20BridgeToContinuousTime,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
