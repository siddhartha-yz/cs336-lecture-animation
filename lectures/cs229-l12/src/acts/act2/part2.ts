// CS229-L12 Act 2 Part 2: Scenes s16..s20 (True 3B1B v4 · Pure English Canvas).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  drawAxes2D,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  onAt,
  phaseSwap,
} from '../../kit';
import {
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';
import {
  drawGear,
  drawNeuralNet,
  evalCubic,
  mulberry32,
  randnPair,
} from './helpers';

// ---------------------------------------------------------------------------
// Precomputed 16x16 clean geometric emblem + fixed Gaussian noise for s16
// ---------------------------------------------------------------------------
const GRID_N = 16;
const S16_CLEAN: number[][] = [];
const S16_NOISE: number[][] = [];
(() => {
  const rng = mulberry32(22916);
  for (let r = 0; r < GRID_N; r++) {
    const cRow: number[] = [];
    const nRow: number[] = [];
    for (let c = 0; c < GRID_N; c++) {
      const u = (c - 7.5) / 6.5;
      const v = (r - 7.5) / 6.5;
      const rad = Math.hypot(u, v);
      const ring = Math.exp(-Math.pow((rad - 0.72) / 0.16, 2));
      const core = Math.exp(-Math.pow(rad / 0.28, 2));
      const clean = clamp(ring * 0.95 + core * 0.85);
      cRow.push(clean);
      const [g0] = randnPair(rng);
      nRow.push(clamp(0.5 + 0.28 * g0));
    }
    S16_CLEAN.push(cRow);
    S16_NOISE.push(nRow);
  }
})();

// ===========================================================================
// s16: Exponential Decay of \bar{\alpha}_t & Live Noise Morphing Plot
// frames = 2389, stableFrames = [1108, 2031]
// ===========================================================================
export function drawS16(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Left main 2D Coordinate Plot (t in [0, 1000], y in [0, 1])
  const ax = createAxes2D({
    x0: 155,
    y0: 785,
    x1: 1225,
    y1: 185,
    xRange: [0, 1000],
    yRange: [0, 1],
  });

  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 200, 400, 600, 800, 1000],
    yTicks: [0, 0.25, 0.5, 0.75, 1.0],
    xFmt: v => String(v),
    yFmt: v => v.toFixed(2),
    gridAlpha: 0.14,
  });
  g.tex('t', ax.x1 + 36, ax.y0, 28, 'formula', {color: P.gloss, a: intro});

  // Curves drawn across f = 820..1030 (complete well before stableFrame 1108)
  const curveT = onAt(b, 820, 210);
  const alphaBarAt = (t: number) => Math.pow(0.99, t);
  const sigWAt = (t: number) => Math.sqrt(alphaBarAt(t));
  const noiWAt = (t: number) => Math.sqrt(1 - alphaBarAt(t));

  // Faint dashed reference \bar{\alpha}_t
  drawCurve2D(g, ax, alphaBarAt, {
    steps: 120,
    color: P.lightCyan,
    st: 2.0,
    a: intro * 0.45,
    t: curveT,
    glow: 0,
    dashed: true,
    main: false,
  });
  // Primary cyan signal weight \sqrt{\bar{\alpha}_t}
  drawCurve2D(g, ax, sigWAt, {
    steps: 140,
    color: P.cyan,
    st: 4.0,
    a: intro,
    t: curveT,
    glow: 10,
    main: true,
  });
  // Primary coral noise weight \sqrt{1 - \bar{\alpha}_t}
  drawCurve2D(g, ax, noiWAt, {
    steps: 140,
    color: P.coral,
    st: 4.0,
    a: intro,
    t: curveT,
    glow: 10,
    main: true,
  });

  // Crisp legends in open quadrants (complete before stableFrame 1108)
  const legA = onAt(b, 920, 44);
  if (legA > 0) {
    g.tex(`\\textcolor{${P.coral}}{\\sqrt{1 - \\bar{\\alpha}_t}}`, 880, 232, 32, 'formula', {
      a: legA,
      write: onAt(b, 920, 48), // done at 968 < 1108
    });
    g.tex(`\\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_t}}`, 520, 625, 32, 'formula', {
      a: legA,
      write: onAt(b, 960, 48), // done at 1008 < 1108
    });
    g.tex(`\\bar{\\alpha}_t`, 315, 705, 24, 'formula', {color: P.lightCyan, a: legA * 0.7});
  }

  // Smooth floating-point vertical gold scanner gliding t = 0 -> 1000
  const scanProg = onAt(b, 1120, 1160);
  const tScan = mix(0, 1000, scanProg);
  const sx = ax.px(tScan);
  const sySig = ax.py(sigWAt(tScan));
  const syNoi = ax.py(noiWAt(tScan));
  const scanA = onAt(b, 1040, 40);

  if (scanA > 0) {
    g.line([sx, ax.y0, sx, ax.y1 - 8], P.gold, 2.2, scanA * 0.85, false, false, true, 6);
    drawGlowDot(g, sx, sySig, 7.5, P.cyan, {a: scanA, glow: 12});
    drawGlowDot(g, sx, syNoi, 7.5, P.coral, {a: scanA, glow: 12});
    const tLabelX = Math.max(ax.x0 + 52, Math.min(ax.x1 - 52, sx));
    g.text(`t = ${Math.round(tScan)}`, tLabelX, ax.y1 - 30, 23, 'number', {
      color: P.gold,
      a: scanA,
    });
  }

  // --- RIGHT INSPECTOR COLUMN (x = 1320..1830, y = 135..805) ---
  const rCx = 1580;

  // Top schedule numbers (words@312..804)
  const betaA = onAt(b, 380, 42);
  if (betaA > 0) {
    g.tex(`\\beta_s \\in [10^{-4},\\, 10^{-2}]`, rCx, 148, 30, 'formula', {
      color: P.lightCyan,
      a: betaA,
      write: onAt(b, 420, 50), // done at 470 < 1108
    });
  }
  const alphaA = onAt(b, 650, 42);
  if (alphaA > 0) {
    g.tex(`\\alpha_s = 1 - \\beta_s \\approx 0.99`, rCx, 210, 30, 'formula', {
      color: P.cyan,
      a: alphaA,
      write: onAt(b, 680, 50), // done at 730 < 1108
    });
  }

  // Exponential plunge callout (words@1344..1930)
  const expA = onAt(b, 1480, 42);
  if (expA > 0) {
    g.tex(`0.99^{1000} \\approx 4.3 \\times 10^{-5}`, rCx, 278, 31, 'formula', {
      color: P.gold,
      a: expA,
      write: onAt(b, 1520, 54), // done at 1574 < 2031
    });
  }

  // Live 16x16 Morphing Pixel-Grid following Eq. (14.5) at t = tScan
  const gridSize = 320;
  const gx0 = rCx - gridSize * 0.5;
  const gy0 = 342;
  const cell = gridSize / GRID_N;
  const wSig = sigWAt(tScan);
  const wNoi = noiWAt(tScan);
  const gridA = intro;

  g.rect([gx0 - 4, gy0 - 4, gridSize + 8, gridSize + 8], P.axis, 1.8, gridA * 0.8, true);
  for (let r = 0; r < GRID_N; r++) {
    for (let c = 0; c < GRID_N; c++) {
      const sigVal = S16_CLEAN[r][c] * wSig;
      const noiVal = S16_NOISE[r][c] * wNoi;
      const px = gx0 + c * cell;
      const py = gy0 + r * cell;
      // Dual-layer continuous crossfade: cyan clean signal + coral/gloss static noise (zero discrete color flips!)
      if (sigVal > 0.04) {
        g.data([px + 1, py + 1, cell - 2, cell - 2], P.cyan, gridA * clamp(sigVal * 0.95));
      }
      if (noiVal > 0.04) {
        const noiseCol = (r + c) % 3 === 0 ? P.coral : P.gloss;
        g.data([px + 1, py + 1, cell - 2, cell - 2], noiseCol, gridA * clamp(noiVal * 0.78));
      }
    }
  }

  // Bottom live signal / noise weight readouts below the grid
  const barX = gx0;
  const barW = gridSize;
  const barY1 = gy0 + gridSize + 44;
  const barY2 = barY1 + 52;

  g.rect([barX, barY1, barW, 16], P.axis, 1.2, gridA * 0.55);
  g.gradRect([barX, barY1, Math.max(2, barW * wSig), 16], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.2,
    a: gridA * 0.95,
    main: true,
  });
  g.text(`Signal  ${wSig.toFixed(3)}`, barX + barW, barY1 - 18, 21, 'number', {
    color: P.cyan,
    a: gridA,
    align: 'right',
  });

  g.rect([barX, barY2, barW, 16], P.axis, 1.2, gridA * 0.55);
  g.gradRect([barX, barY2, Math.max(2, barW * wNoi), 16], P.orange, P.coral, {
    dir: 'x',
    line: P.coral,
    st: 1.2,
    a: gridA * 0.95,
    main: true,
  });
  g.text(`Noise  ${wNoi.toFixed(3)}`, barX + barW, barY2 - 18, 21, 'number', {
    color: P.coral,
    a: gridA,
    align: 'right',
  });
}

// ===========================================================================
// s17: 3D Density Funnel — Three Clean Inputs Converging onto One N(0, I) Dome
// frames = 2464, stableFrames = [1150, 2094]
// ===========================================================================
export function drawS17(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Top single-call equation with strict phaseSwap (Phase A done before 1150; Phase B write=1)
  const eqA = onAt(b, 600, 38);
  const eqW = onAt(b, 635, 56); // done at 691 < 1150
  const [outA, inA] = phaseSwap(onAt(b, 1410, 72));

  if (eqA * outA > 0) {
    g.tex(`q(x_T \\mid x_0) = \\mathcal{N}\\!\\left(x_T;\\; \\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_T}\\,x_0},\\; \\textcolor{${P.coral}}{(1-\\bar{\\alpha}_T)\\,I}\\right)`, 960, 96, 36, 'formula', {a: eqA * outA, write: eqW});
  }
  if (inA > 0) {
    g.tex(`q(x_T \\mid x_0) \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\mathcal{N}(x_T;\\, 0, I)} \\qquad\\Longrightarrow\\qquad q(x_T) \\approx \\textcolor{${P.gold}}{\\mathcal{N}(0, I)}`, 960, 96, 35, 'formula', {a: inA, write: 1});
  }

  // Smooth monotonic 3D camera settling well before stableFrame 2094 (zero sine jitter!)
  const camSettle = onAt(b, 0, 1800);
  const cam = makeCam3D({
    yaw: mix(-0.34, -0.26, camSettle),
    pitch: mix(0.45, 0.42, camSettle),
    dist: 6.4,
    cx: 960,
    cy: 495,
    scale: 940,
    target: [0, 0, 0.35],
  });

  // Base 3D plane grid: u in [-3.6, 3.6] (time t: 0 -> T), v in [-1.7, 1.7] (state space)
  drawGrid3D(g, cam, {
    xRange: [-3.6, 3.6],
    yRange: [-1.7, 1.7],
    z: 0,
    stepX: 0.9,
    stepY: 0.566,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.72,
    st: 1.2,
    main: true,
  });

  // Forward evolution progress along u from t=0 (-3.6) to t=T (+3.6)
  const waveT = mix(0.18, 1.0, onAt(b, 260, 1280));
  const uMax = mix(-3.6, 3.6, waveT);
  const domeGlow = onAt(b, 1520, 90);

  const modes: readonly {y0: number; color: string; color2: string; latex: string}[] = [
    {y0: 1.18, color: P.cyan, color2: P.lightCyan, latex: 'x_0^{(1)}'},
    {y0: 0.04, color: P.green, color2: P.lightCyan, latex: 'x_0^{(2)}'},
    {y0: -1.14, color: P.magenta, color2: P.pink, latex: 'x_0^{(3)}'},
  ];

  // Density formula for mode k at normalized time s in [0, 1]
  const modeZ = (y0: number, s: number, v: number): number => {
    const aBar = Math.exp(-5.4 * s);
    const mu = Math.sqrt(aBar) * y0;
    const varS = 0.045 + 0.36 * (1 - aBar);
    const amp = mix(1.42, 0.76, ease(s));
    return amp * Math.exp(-Math.pow(v - mu, 2) / (2 * varS));
  };

  // Unified painter-sorted 3D surfaces for all 3 diffusing density ridges
  const surfaces = modes.map(m => ({
    fn: (u: number, v: number): number => {
      const s = clamp((u + 3.6) / 7.2);
      return modeZ(m.y0, s, v);
    },
    uRange: [-3.6, uMax] as const,
    vRange: [-1.7, 1.7] as const,
    opts: {
      nu: 24,
      nv: 22,
      color: m.color,
      color2: m.color2,
      wireColor: m.color2,
      wireSt: 0.45,
      a: intro * 0.56,
      shadeStrength: 0.42,
      yMaxScreen: 868,
      opacityFn: (_u: number, _v: number, z: number, shade: number) =>
        z < 0.04 ? 0 : clamp(intro * 0.54 * shade * Math.min(1, z * 2.4)),
      main: true,
    },
  }));

  drawSurfaces3D(g, cam, surfaces);

  // Mean trajectory curves funneling from the 3 clean modes into origin at t = T
  for (const m of modes) {
    const pts: Vec3[] = [];
    for (let i = 0; i <= 40; i++) {
      const f = i / 40;
      const u = mix(-3.6, uMax, f);
      const s = clamp((u + 3.6) / 7.2);
      const aBar = Math.exp(-5.4 * s);
      const mu = Math.sqrt(aBar) * m.y0;
      pts.push([u, mu, 0.02]);
    }
    drawCurve3D(g, cam, pts, m.color, {st: 2.8, a: intro * 0.92, glow: 6, main: true});

    // Starting spike marker + clean outer label in pure black left margin (t = 0)
    const pStart = cam.project([-3.6, m.y0, 0]);
    if (pStart.visible) {
      drawGlowDot(g, pStart.x, pStart.y, 7, m.color, {a: intro, glow: 10});
      const lblX = 142;
      g.line([lblX + 42, pStart.y, pStart.x - 14, pStart.y], m.color, 1.5, intro * 0.55, false, false, true);
      g.tex(m.latex, lblX, pStart.y - 2, 26, 'formula', {color: m.color, a: intro});
    }
  }

  // Terminal unified standard normal profile at u = +3.6 (glowing gold)
  if (domeGlow > 0.01) {
    const bellPts: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const v = mix(-1.68, 1.68, i / 48);
      const z = 0.92 * Math.exp(-(v * v) / (2 * 0.41));
      bellPts.push([3.6, v, z]);
    }
    drawCurve3D(g, cam, bellPts, P.gold, {st: 4.2, a: domeGlow, glow: 14, main: true});

    // Terminal Gaussian dome label
    const pEnd = cam.project([3.6, 0, 1.05]);
    if (pEnd.visible) {
      g.tex(`\\mathcal{N}(0, I)`, Math.min(1800, pEnd.x + 86), pEnd.y - 24, 30, 'formula', {
        color: P.gold,
        a: domeGlow,
      });
    }
  }

  // Axis time anchors at bottom front edge
  const pT0 = cam.project([-3.6, -1.92, 0]);
  const pTT = cam.project([3.6, -1.92, 0]);
  if (pT0.visible) {
    g.tex('t = 0', pT0.x, Math.min(845, pT0.y + 18), 26, 'formula', {color: P.cyan, a: intro});
  }
  if (pTT.visible) {
    g.tex('t = T', pTT.x, Math.min(845, pTT.y + 18), 26, 'formula', {color: P.gold, a: intro});
  }
}

// ===========================================================================
// s18: Direct Closed-Form Teleportation (t = 700 in 1 Op) vs 700-Step Crawl
// frames = 2461, stableFrames = [1138, 2092]
// ===========================================================================
export function drawS18(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // Horizontal diffusion timeline axis (y = 585, x = 160..1760)
  const yAxis = 585;
  const x0 = 165;
  const xEnd = 1755;
  const xTarget = mix(x0, xEnd, 0.7); // t = 700 -> x = 1278

  g.line([x0, yAxis, xEnd, yAxis], P.axis, 2.4, intro * 0.7, false, true);

  // Tick marks every 100 steps
  for (let t = 0; t <= 1000; t += 100) {
    const tx = mix(x0, xEnd, t / 1000);
    g.line([tx, yAxis - 7, tx, yAxis + 7], P.axis, 1.8, intro * 0.75);
  }

  // Anchor nodes: x_0, x_{700}, x_{1000} (labels placed cleanly below sequential hop waves)
  drawGlowDot(g, x0, yAxis, 12, P.cyan, {a: intro, glow: 12, main: true});
  g.tex('x_0', x0, yAxis + 86, 30, 'formula', {color: P.cyan, a: intro});

  const targetHi = onAt(b, 720, 48);
  drawRing(g, xTarget, yAxis, 22, P.gold, {st: 3.0, a: intro * (0.45 + 0.55 * targetHi), glow: 12, main: true});
  drawGlowDot(g, xTarget, yAxis, 9, P.gold, {a: intro * (0.45 + 0.55 * targetHi), glow: 12});
  g.tex('x_{700}', xTarget, yAxis + 86, 30, 'formula', {color: P.gold, a: intro});

  drawRing(g, xEnd, yAxis, 11, P.gloss, {st: 2.2, a: intro * 0.7, glow: 0, main: true});
  g.tex('x_{1000}', xEnd, yAxis + 86, 28, 'formula', {color: P.gloss, a: intro * 0.8});

  // --- LOWER TRACK: Slow Sequential 700-Step Crawl (words@834..1290) ---
  const seqA = onAt(b, 840, 46);
  const seqCrawl = onAt(b, 870, 420);
  const seqDim = mix(1, 0.35, onAt(b, 1420, 60));

  if (seqA > 0) {
    const hopCount = 22;
    const visibleHops = seqCrawl * hopCount;
    for (let i = 0; i < hopCount; i++) {
      const ha = clamp(visibleHops - i);
      if (ha <= 0.01) break;
      const hx0 = mix(x0, xTarget, i / hopCount);
      const hx1 = mix(x0, xTarget, (i + 1) / hopCount);
      const hm = (hx0 + hx1) * 0.5;
      g.bezier([hx0, yAxis + 14], [hm, yAxis + 66], [hm, yAxis + 66], [hx1, yAxis + 14], P.coral, {
        st: 2.0,
        a: seqA * seqDim * ha * 0.82,
        t: ha,
        main: true,
      });
    }
    const beadX = mix(x0, xTarget, seqCrawl);
    drawGlowDot(g, beadX, yAxis + 32, 6, P.coral, {a: seqA * seqDim, glow: 8});

    g.tex(`700\\text{ sequential steps }\\; O(t)`, (x0 + xTarget) * 0.5, 764, 30, 'formula', {
      color: P.coral,
      a: seqA * seqDim,
      write: onAt(b, 940, 52), // done at 992 < 1138
    });
  }

  // --- UPPER ARC: Single-Step Vectorized Teleportation via Eq. (14.5) (words@1302..2420) ---
  const jumpA = onAt(b, 1340, 48);
  const arcT = onAt(b, 1460, 720); // smooth sweeping leap from x_0 to x_{700}

  const p0: Point = [x0, yAxis - 18];
  const c1: Point = [x0 + 250, 128];
  const c2: Point = [xTarget - 250, 128];
  const p1: Point = [xTarget, yAxis - 18];

  // Subtle ghost arc footprint early so stableFrame 1138 has tall, confident vertical framing
  g.bezier(p0, c1, c2, p1, P.cyan, {
    st: 1.6,
    a: intro * 0.16 * (1 - jumpA * 0.7),
    t: 1,
    dashed: true,
    main: true,
  });

  if (jumpA > 0) {
    // Glowing outer cyan + inner gold teleportation arc
    g.bezier(p0, c1, c2, p1, P.cyan, {
      st: 5.0,
      a: jumpA * 0.92,
      t: arcT,
      arrow: arcT > 0.92,
      glow: 16,
      main: true,
    });
    g.bezier(p0, c1, c2, p1, P.gold, {
      st: 2.2,
      a: jumpA * 0.95,
      t: arcT,
      glow: 8,
      main: false,
    });

    // Traveling luminous pulse along the bezier curve
    if (arcT > 0.02) {
      const [px, py] = evalCubic(p0, c1, c2, p1, arcT);
      drawGlowDot(g, px, py, 10, P.gold, {a: jumpA, glow: 18});
    }

    // Expanding landing halo once pulse arrives at x_{700}
    const landT = onAt(b, 2140, 80);
    if (landT > 0.01) {
      drawRing(g, xTarget, yAxis, mix(22, 62, landT), P.gold, {
        st: 2.8,
        a: (1 - landT * 0.55) * 0.85,
        glow: 12,
      });
    }

    // Eq. (14.5) centered cleanly above the apex
    g.tex(`x_{700} \\;=\\; \\textcolor{${P.cyan}}{\\sqrt{\\bar{\\alpha}_{700}}}\\,x_0 \\;+\\; \\textcolor{${P.coral}}{\\sqrt{1 - \\bar{\\alpha}_{700}}}\\,\\hat{\\epsilon}_{700}`, (x0 + xTarget) * 0.5, 128, 38, 'formula', {a: jumpA, write: onAt(b, 1450, 58)});

    // Inside arch: single Gaussian draw & O(1) callout
    const innerA = onAt(b, 1850, 46);
    if (innerA > 0) {
      g.tex(`1\\text{ vectorized op }\\; O(1)`, (x0 + xTarget) * 0.5, 428, 34, 'formula', {
        color: P.gold,
        a: innerA,
        write: onAt(b, 1880, 50), // done at 1930 < 2092
      });
    }
  }

  // Right speedup comparison bars (x = 1430..1765, y = 240..445)
  const cmpA = onAt(b, 1940, 48);
  if (cmpA > 0) {
    const bx = 1435;
    const bw = 320;
    g.text('Sequential', bx, 276, 22, 'anchor', {color: P.coral, a: cmpA, align: 'left'});
    g.gradRect([bx, 294, bw, 28], P.orange, P.coral, {dir: 'x', line: P.coral, st: 1.4, a: cmpA * 0.85, main: true});
    g.text('700 ops', bx + bw, 276, 22, 'number', {color: P.coral, a: cmpA, align: 'right'});

    g.text('Closed-Form', bx, 376, 22, 'anchor', {color: P.green, a: cmpA, align: 'left'});
    g.rect([bx, 394, bw, 28], P.axis, 1.2, cmpA * 0.45);
    g.data([bx, 394, 14, 28], P.green, cmpA, 10);
    g.text('1 op', bx + bw, 376, 22, 'number', {color: P.green, a: cmpA, align: 'right'});
  }
}

// ===========================================================================
// s19: Architectural Contrast — VAE vs Diffusion (Fixed q vs Learned p_\theta)
// frames = 2489, stableFrames = [1156, 2116]
// ===========================================================================
export function drawS19(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);

  // --- UPPER LANE: VAE (Learned Encoder q_\phi + Learned Decoder p_\theta) ---
  const vaeA = intro * onAt(b, 320, 48);
  const yVae = 232;

  if (vaeA > 0) {
    g.text('VAE', 125, yVae, 34, 'anchor', {color: P.gloss, a: vaeA, align: 'left', weight: 700});

    // Clean input x_0
    drawGlowDot(g, 330, yVae, 14, P.cyan, {a: vaeA, glow: 10, main: true});
    g.tex('x_0', 330, yVae + 44, 28, 'formula', {color: P.cyan, a: vaeA});

    // Connector into Encoder
    g.line([350, yVae, 468, yVae], P.purple, 2.4, vaeA * 0.85, true);

    // Learned Encoder neural mesh (funnel inward: 5 -> 4 -> 3)
    drawNeuralNet(g, 485, 765, yVae, 165, [5, 4, 3], P.purple, {a: vaeA, glow: 8, main: true});
    g.tex(`\\textcolor{${P.purple}}{q_\\phi(z \\mid x_0)}`, 625, yVae + 118, 28, 'formula', {
      a: vaeA,
      write: onAt(b, 580, 48), // done at 628 < 1156
    });

    // Connector Encoder -> Latent z
    g.line([785, yVae, 912, yVae], P.purple, 2.4, vaeA * 0.85, true);
    drawRing(g, 955, yVae, 26, P.white, {st: 2.6, a: vaeA, glow: 6, main: true});
    g.tex('z', 955, yVae, 28, 'formula', {color: P.white, a: vaeA});

    // Connector Latent z -> Decoder
    g.line([992, yVae, 1118, yVae], P.gold, 2.4, vaeA * 0.85, true);

    // Learned Decoder neural mesh (funnel outward: 3 -> 4 -> 5)
    drawNeuralNet(g, 1135, 1415, yVae, 165, [3, 4, 5], P.gold, {a: vaeA, glow: 8, main: true});
    g.tex(`\\textcolor{${P.gold}}{p_\\theta(x_0 \\mid z)}`, 1275, yVae + 118, 28, 'formula', {
      a: vaeA,
      write: onAt(b, 860, 48), // done at 908 < 1156
    });

    // Output \hat{x}_0
    g.line([1435, yVae, 1552, yVae], P.cyan, 2.4, vaeA * 0.85, true);
    drawGlowDot(g, 1580, yVae, 14, P.cyan, {a: vaeA, glow: 10, main: true});
    g.tex('\\hat{x}_0', 1580, yVae + 44, 28, 'formula', {color: P.cyan, a: vaeA});

    // Right split capacity bar (50% purple / 50% gold)
    g.data([1695, yVae - 62, 24, 60], P.purple, vaeA * 0.85);
    g.data([1695, yVae + 2, 24, 60], P.gold, vaeA * 0.85);
    g.text('Split', 1765, yVae, 21, 'gloss', {color: P.gloss, a: vaeA * 0.85});
  }

  // Crisp horizontal divider
  g.line([120, 412, 1800, 412], P.axis, 1.5, intro * 0.45, false, false);

  // --- LOWER LANE: Diffusion (Fixed Crystalline Clockwork q + 100% Learned p_\theta) ---
  const diffA = onAt(b, 1060, 52);
  const yFwd = 552;
  const yRev = 724;
  const yMid = 638;

  // Early subtle guide so stableFrame 1156 has solid geometry even during diffA rise
  if (diffA > 0) {
    g.text('Diffusion', 125, yMid, 34, 'anchor', {color: P.white, a: diffA, align: 'left', weight: 700});

    // Left clean data x_0 & Right pure noise x_T
    drawGlowDot(g, 330, yMid, 15, P.cyan, {a: diffA, glow: 12, main: true});
    g.tex('x_0', 330, yMid + 46, 28, 'formula', {color: P.cyan, a: diffA});

    drawGlowDot(g, 1580, yMid, 15, P.coral, {a: diffA, glow: 12, main: true});
    g.tex('x_T', 1580, yMid + 46, 28, 'formula', {color: P.coral, a: diffA});

    // --- Forward Fixed Crystalline Clockwork (x_0 -> x_T along upper track yFwd) ---
    g.bezier([348, yMid - 14], [460, yFwd], [610, yFwd], [765, yFwd], P.cyan, {
      st: 2.6,
      a: diffA * 0.9,
      t: diffA,
      arrow: true,
      main: true,
    });
    g.bezier([1145, yFwd], [1300, yFwd], [1450, yFwd], [1562, yMid - 14], P.cyan, {
      st: 2.6,
      a: diffA * 0.9,
      t: diffA,
      arrow: true,
      main: true,
    });

    // Smooth monotonic gear rotation slowing gently to rest before end of scene (meshed teeth!)
    const gearAngle = mix(0, 1.65, onAt(b, 1080, 1280));
    drawGear(g, 848, yFwd, 50, 39, 12, gearAngle, P.cyan, {a: diffA * 0.95, st: 2.3, glow: 8, main: true});
    drawGear(g, 955, yFwd, 62, 50, 14, -gearAngle * (12 / 14) + 0.22, P.lightCyan, {
      a: diffA * 0.95,
      st: 2.4,
      glow: 8,
      main: true,
    });
    drawGear(g, 1062, yFwd, 50, 39, 12, gearAngle, P.cyan, {a: diffA * 0.95, st: 2.3, glow: 8, main: true});

    // Fixed forward label (words@1488..1896)
    const fwdTexA = onAt(b, 1460, 42);
    if (fwdTexA > 0) {
      g.tex(`\\textcolor{${P.cyan}}{q(x_{1:T} \\mid x_0)} \\quad (\\text{fixed } \\beta_t,\\; 0\\text{ params})`, 955, 466, 28, 'formula', {a: fwdTexA, write: onAt(b, 1480, 52)});
    }

    // --- Reverse 100% Learned Neural Denoiser (x_T -> x_0 along lower track yRev) ---
    const revA = onAt(b, 1940, 50);
    const revBoost = onAt(b, 2080, 80);
    if (revA > 0) {
      g.bezier([1562, yMid + 14], [1490, yRev], [1420, yRev], [1345, yRev], P.gold, {
        st: 3.0,
        a: revA * 0.95,
        t: revA,
        arrow: true,
        glow: 10,
        main: true,
      });
      g.bezier([575, yRev], [495, yRev], [420, yRev], [348, yMid + 14], P.gold, {
        st: 3.0,
        a: revA * 0.95,
        t: revA,
        arrow: true,
        glow: 10,
        main: true,
      });

      drawNeuralNet(g, 600, 1315, yRev, 118, [4, 5, 5, 5, 4], P.gold, {
        a: revA,
        glow: 12,
        pulse: revBoost,
        main: true,
      });

      g.tex(`\\textcolor{${P.gold}}{p_\\theta(x_{t-1} \\mid x_t)} \\quad (100\\%\\text{ neural capacity})`, 955, 832, 30, 'formula', {a: revA, write: onAt(b, 2000, 52)});

      // Right 100% gold capacity meter
      const meterH = 148;
      g.rect([1695, yMid - meterH * 0.5, 24, meterH], P.axis, 1.4, revA * 0.6);
      g.gradRect(
        [1695, yMid + meterH * 0.5 - meterH * revBoost, 24, Math.max(2, meterH * revBoost)],
        P.orange,
        P.gold,
        {dir: 'y', line: P.gold, st: 1.5, a: revA, glow: 12, main: true},
      );
      g.text('100%', 1765, yMid, 24, 'number', {color: P.gold, a: revA * revBoost});
    }
  }
}

// ===========================================================================
// s20: 3D Elevation Contrast — 1-Step Cliff vs 1,000 Gentle Local Steps
// frames = 2343, stableFrames = [1096, 1992]
// ===========================================================================
export function drawS20(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const camSettle = onAt(b, 0, 1750);

  // Center hairline vertical divider
  g.line([960, 96, 960, 845], P.axis, 1.4, intro * 0.45, false, false);

  // --- LEFT 3D STAGE: Sheer 1-Step Cliff (T = 1) ---
  const camL = makeCam3D({
    yaw: mix(-0.62, -0.52, camSettle),
    pitch: 0.42,
    dist: 5.5,
    cx: 495,
    cy: 486,
    scale: 725,
    target: [0, 0, 0.7],
  });

  // Sheer cliff surface: high Gaussian noise plateau for u < -0.15, abrupt drop to bimodal p_data for u > 0.15
  const cliffFn = (u: number, v: number): number => {
    const step = 1 / (1 + Math.exp(12 * u)); // razor-sharp cliff around u = 0
    const plateau = 1.85 * Math.exp(-0.18 * v * v);
    const valley =
      0.66 * Math.exp(-((u - 1.15) ** 2 + (v - 0.72) ** 2) / 0.18) +
      0.56 * Math.exp(-((u - 1.25) ** 2 + (v + 0.78) ** 2) / 0.22);
    return step * plateau + (1 - step) * valley;
  };

  drawGrid3D(g, camL, {
    xRange: [-1.8, 1.8],
    yRange: [-1.6, 1.6],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.axis,
    borderColor: P.coral,
    a: intro * 0.22,
    borderAlpha: intro * 0.55,
    main: true,
  });

  drawSurface3D(g, camL, cliffFn, [-1.8, 1.8], [-1.6, 1.6], {
    nu: 24,
    nv: 20,
    color: P.coral,
    color2: P.orange,
    wireColor: P.coral,
    wireSt: 0.5,
    a: intro * 0.62,
    shadeStrength: 0.48,
    yMaxScreen: 865,
    main: true,
  });

  // Left heading (done at 610 < 1096)
  const leftTitleA = onAt(b, 520, 42);
  if (leftTitleA > 0) {
    g.tex(`T = 1\\; (\\text{1-step leap})`, 495, 114, 34, 'formula', {
      color: P.coral,
      a: leftTitleA,
      write: onAt(b, 560, 50),
    });
  }

  // Steep impossible jump arrow bouncing off cliff (words@1254..1605)
  const failT = onAt(b, 1260, 140);
  if (failT > 0.01) {
    const jumpPts: Vec3[] = [];
    const nSeg = 32;
    const maxI = Math.max(2, Math.floor(failT * nSeg));
    for (let i = 0; i <= maxI; i++) {
      const f = i / nSeg;
      if (f <= 0.58) {
        // Attempt leap from noise plateau toward cliff edge
        const q = f / 0.58;
        const u = mix(-1.2, 0.02, q);
        const v = mix(0.0, 0.4, q);
        const z = mix(1.88, 2.25, Math.sin(q * Math.PI * 0.72));
        jumpPts.push([u, v, z]);
      } else {
        // Deflect / bounce back in chaos
        const q = (f - 0.58) / 0.42;
        const u = mix(0.02, -0.45, q);
        const v = mix(0.4, 1.25, q);
        const z = mix(2.15, 1.15, q);
        jumpPts.push([u, v, z]);
      }
    }
    drawCurve3D(g, camL, jumpPts, P.gold, {st: 3.6, a: failT, glow: 12, main: true});

    const impactA = onAt(b, 1340, 42);
    const pImpact = camL.project([0.02, 0.4, 2.15]);
    if (impactA > 0 && pImpact.visible) {
      drawCross(g, pImpact.x, pImpact.y, 18, P.coral, {st: 4.0, a: impactA, glow: 14});
    }
    g.tex(`x_T \\;\\not\\longrightarrow\\; x_0`, 495, 834, 32, 'formula', {
      color: P.coral,
      a: impactA,
      write: onAt(b, 1340, 48), // done at 1388 < 1992
    });
  }

  // --- RIGHT 3D STAGE: Gentle 1,000-Step Terraced Descent (T = 1000) ---
  const camR = makeCam3D({
    yaw: mix(-0.62, -0.52, camSettle),
    pitch: 0.42,
    dist: 5.5,
    cx: 1425,
    cy: 486,
    scale: 725,
    target: [0, 0, 0.7],
  });

  // Gentle smooth terraced ramp from Gaussian plateau (u = -1.8) down to data manifold (u = +1.8)
  const gentleFn = (u: number, v: number): number => {
    const s = clamp((u + 1.8) / 3.6); // 0 at noise, 1 at data
    const rampZ = 1.82 * Math.pow(1 - s, 1.25) * Math.exp(-0.22 * v * v);
    const terrace = 0.05 * Math.sin(s * Math.PI * 10) * (1 - s);
    const dataValleys =
      s *
      (0.68 * Math.exp(-((u - 1.25) ** 2 + (v - 0.68) ** 2) / 0.24) +
        0.58 * Math.exp(-((u - 1.32) ** 2 + (v + 0.72) ** 2) / 0.26));
    return Math.max(0.02, rampZ + terrace + dataValleys);
  };

  drawGrid3D(g, camR, {
    xRange: [-1.8, 1.8],
    yRange: [-1.6, 1.6],
    z: 0,
    stepX: 0.6,
    stepY: 0.6,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.26,
    borderAlpha: intro * 0.62,
    main: true,
  });

  const rightSurfA = intro * mix(0.45, 0.72, onAt(b, 1580, 60));
  drawSurface3D(g, camR, gentleFn, [-1.8, 1.8], [-1.6, 1.6], {
    nu: 24,
    nv: 20,
    color: P.cyan,
    color2: P.green,
    wireColor: P.lightCyan,
    wireSt: 0.45,
    a: rightSurfA,
    shadeStrength: 0.45,
    yMaxScreen: 865,
    main: true,
  });

  // Right heading (words@1614..2310)
  const rightTitleA = onAt(b, 1620, 42);
  if (rightTitleA > 0) {
    g.tex(`T = 1000\\; (\\text{gentle local steps})`, 1425, 114, 34, 'formula', {
      color: P.green,
      a: rightTitleA,
      write: onAt(b, 1650, 50), // done at 1700 < 1992
    });
  }

  // Smooth multi-step descent curve & glowing local-step beads along gentle ramp
  const descT = onAt(b, 1640, 560);
  if (descT > 0.01) {
    const pathPts: Vec3[] = [];
    const nSteps = 60;
    const maxI = Math.max(2, Math.floor(descT * nSteps));
    for (let i = 0; i <= maxI; i++) {
      const s = i / nSteps;
      const u = mix(-1.45, 1.25, s);
      const v = mix(-0.15, 0.68, s) + 0.34 * Math.sin(s * Math.PI * 3) * (1 - s);
      const z = gentleFn(u, v) + 0.06;
      pathPts.push([u, v, z]);
    }
    drawCurve3D(g, camR, pathPts, P.gold, {st: 3.8, a: 0.95, glow: 12, main: true});

    // Crisp evenly spaced local denoising beads along the path
    const beadCount = 12;
    for (let k = 0; k <= beadCount; k++) {
      const s = k / beadCount;
      if (s > descT) break;
      const u = mix(-1.45, 1.25, s);
      const v = mix(-0.15, 0.68, s) + 0.34 * Math.sin(s * Math.PI * 3) * (1 - s);
      const pr = camR.project([u, v, gentleFn(u, v) + 0.07]);
      if (pr.visible) {
        const col = k === beadCount ? P.cyan : k === 0 ? P.coral : P.gold;
        drawGlowDot(g, pr.x, pr.y, k === beadCount ? 8.5 : 5.2, col, {a: 0.95, glow: 8});
      }
    }

    const eqBotA = onAt(b, 1810, 42);
    if (eqBotA > 0) {
      g.tex(`x_T \\to x_{T-1} \\to \\cdots \\to x_0`, 1425, 834, 32, 'formula', {
        color: P.cyan,
        a: eqBotA,
        write: onAt(b, 1840, 50), // done at 1890 < 1992
      });
    }
  }

  // Endpoint labels on both 3D landscapes
  const pLNoise = camL.project([-1.35, -0.2, 2.02]);
  const pLData = camL.project([1.25, 0.72, 0.85]);
  if (pLNoise.visible) g.tex('x_T', pLNoise.x, pLNoise.y - 16, 26, 'formula', {color: P.coral, a: intro});
  if (pLData.visible) g.tex('x_0', pLData.x + 28, pLData.y - 10, 26, 'formula', {color: P.cyan, a: intro});

  const pRNoise = camR.project([-1.45, -0.2, 1.98]);
  const pRData = camR.project([1.25, 0.68, 0.88]);
  if (pRNoise.visible) g.tex('x_T', pRNoise.x, pRNoise.y - 16, 26, 'formula', {color: P.coral, a: intro});
  if (pRData.visible) g.tex('p_{\\text{data}}', pRData.x + 42, pRData.y - 12, 26, 'formula', {color: P.cyan, a: intro});
}
