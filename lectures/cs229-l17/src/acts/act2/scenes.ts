import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawBracket,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
  onAt,
  phaseSwap,
  safeText,
} from '../../kit';
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  makeCam3D,
  type Vec3,
} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

function evalCubic(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

function drawStateNode(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  a: number,
  {glow = 10, fillAlpha = 0.22, st = 2.8, main = false}: {glow?: number; fillAlpha?: number; st?: number; main?: boolean} = {},
) {
  if (a <= 0) return;
  g.dot(x, y, r, color, a * fillAlpha, main, glow * 0.5);
  drawRing(g, x, y, r, color, {st, a, glow, main});
}

function drawSubtleDivider(g: Stage, x: number, y0: number, y1: number, a: number) {
  if (a <= 0) return;
  g.line([x, y0, x, y1], P.axis, 1.4, a * 0.55, false, false, true);
}

// ---------------------------------------------------------------------------
// s11: Value Function V^\pi(s) — Stochastic Rollout Fan -> Expected Return Bar
// ---------------------------------------------------------------------------
const S11_TRAJ_SEEDS = [
  [0.0, 0.35, 0.72, 0.55, 0.88, 1.05, 0.92, 1.18],
  [0.0, -0.22, 0.14, 0.42, 0.25, 0.58, 0.46, 0.62],
  [0.0, 0.52, 0.38, 0.85, 1.12, 0.95, 1.28, 1.38],
  [0.0, -0.45, -0.68, -0.35, -0.52, -0.28, -0.42, -0.18],
  [0.0, 0.18, -0.15, 0.28, 0.54, 0.36, 0.66, 0.74],
  [0.0, 0.64, 0.92, 1.18, 0.96, 1.24, 1.42, 1.52],
  [0.0, -0.14, 0.24, 0.05, 0.38, 0.64, 0.52, 0.78],
  [0.0, -0.58, -0.32, -0.64, -0.44, -0.72, -0.55, -0.66],
  [0.0, 0.28, 0.46, 0.32, 0.62, 0.84, 0.78, 0.96],
  [0.0, -0.34, -0.08, -0.26, 0.04, -0.12, 0.18, 0.24],
  [0.0, 0.44, 0.16, 0.56, 0.74, 0.62, 0.94, 1.08],
  [0.0, -0.05, -0.42, -0.18, -0.36, -0.04, 0.12, 0.06],
  [0.0, 0.76, 0.58, 0.94, 1.22, 1.14, 1.34, 1.46],
  [0.0, -0.28, -0.54, -0.48, -0.22, -0.40, -0.16, -0.32],
  [0.0, 0.12, 0.36, 0.64, 0.48, 0.76, 0.86, 0.90],
  [0.0, -0.66, -0.46, -0.78, -0.62, -0.84, -0.74, -0.82],
];

const s11: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tYard = on(b, 'yardstick', 42);
  const tVpi = on(b, 'vpi', 42);
  const tDefWrite = on(b, 'defEq', 48);
  const tSum = on(b, 'focus', 48);
  const tS0 = on(b, 's0', 48);
  const tPi = on(b, 'pi', 48);
  const tCond = on(b, 'cond', 48);
  const tSingle = on(b, 'singleNum', 54);

  // Sparse top labels
  safeText(g, 'Value Function', 110, 88, 25, 'anchor', {color: P.cyan, a: intro * tYard * 0.92, align: 'left'});
  safeText(g, 'Expected Return', 1810, 88, 25, 'anchor', {color: P.gold, a: tSingle * 0.95, align: 'right'});

  // Hero equation (written smoothly at defEq=1128..1176; stableFrames=[1440,2320])
  if (tDefWrite > 0) {
    g.tex(`\\textcolor{${P.cyan}}{V^{\\pi}(s)} = \\mathbb{E}\\!\\left[\\sum_{t=0}^{\\infty} \\textcolor{${P.gold}}{\\gamma^t} \\textcolor{${P.green}}{R(s_t)} \\;\\middle|\\; s_0 = s,\\, \\pi\\right]`, 960, 142, 39, 'formula', {color: P.white, a: intro, write: tDefWrite, glow: 5});
  }

  // Geometry coordinates
  const sx = 228;
  const sy = 535;
  const xEnd = 1235;
  const yBase = 780;
  const yTop = 250;
  const meanY = 445;

  // Time axis along bottom of rollout fan
  g.line([sx, yBase, xEnd + 30, yBase], P.axis, 2.0, intro * 0.85, true, true);
  for (let t = 0; t <= 6; t++) {
    const tx = mix(sx, xEnd, t / 6);
    g.line([tx, yBase - 6, tx, yBase + 6], P.gloss, 1.6, intro * 0.75, false, false);
    if (t <= 5) {
      g.tex(`t=${t}`, tx, yBase + 32, 22, 'number', {color: P.gloss, a: intro * 0.82});
    } else {
      g.tex(`\\cdots`, tx, yBase + 32, 24, 'number', {color: P.gloss, a: intro * 0.82});
    }
  }

  // Stochastic rollout trajectories fanning from s_0 = s
  const fanFade = mix(1, 0.36, tSingle);
  const gamma = 0.74;
  for (let i = 0; i < S11_TRAJ_SEEDS.length; i++) {
    const seq = S11_TRAJ_SEEDS[i];
    const delay = i * 9;
    const grow = ease((b.frame - (220 + delay)) / 180);
    if (grow <= 0.01) continue;

    const pts: Point[] = [];
    const totalSegs = seq.length - 1;
    const reach = grow * totalSegs;
    const steps = 42;
    for (let k = 0; k <= steps; k++) {
      const f = (k / steps) * reach;
      const idx = Math.min(totalSegs - 1, Math.floor(f));
      const frac = f - idx;
      const u = ease(frac);
      const val = mix(seq[idx], seq[idx + 1], u);
      const px = mix(sx, xEnd, f / totalSegs);
      const py = sy - val * 145;
      pts.push([px, Math.max(yTop, Math.min(yBase - 24, py))]);
    }
    const isHighlight = i === 0 || i === 2 || i === 8 || i === 10;
    const col = isHighlight ? P.lightCyan : P.blue;
    const alpha = intro * (isHighlight ? 0.62 : 0.34) * fanFade;
    g.path(pts, col, isHighlight ? 2.4 : 1.7, alpha, i < 6, false, isHighlight ? 4 : 0);

    // Discounted reward pulses along trajectories
    if (tSum > 0 && i % 2 === 0) {
      for (let t = 1; t <= 6; t++) {
        if (reach < t) continue;
        const px = mix(sx, xEnd, t / totalSegs);
        const py = Math.max(yTop, Math.min(yBase - 24, sy - seq[t] * 145));
        const wDecay = Math.pow(gamma, t);
        const rDot = mix(2.2, 6.2, wDecay);
        g.dot(px, py, rDot, P.green, tSum * (0.28 + 0.62 * wDecay) * fanFade, false, wDecay * 8);
      }
    }

    // Endpoint return bead & convergence ribbon to expectation bar
    if (grow > 0.96) {
      const endY = Math.max(yTop, Math.min(yBase - 24, sy - seq[totalSegs] * 145));
      const endA = ease((grow - 0.96) / 0.04);
      g.dot(xEnd, endY, 4.4, P.cyan, endA * 0.85 * fanFade, false, 5);

      if (tPi > 0) {
        g.bezier(
          [xEnd + 6, endY],
          [xEnd + 110, endY],
          [1395, meanY],
          [1475, meanY],
          isHighlight ? P.gold : P.cyan,
          {st: isHighlight ? 2.2 : 1.4, a: tPi * endA * (isHighlight ? 0.55 : 0.24), t: tPi, glow: isHighlight ? 5 : 0},
        );
      }
    }
  }

  // Vertical return distribution histogram / density curve at xEnd + 24
  if (tCond > 0) {
    const distPts: Point[] = [];
    for (let k = 0; k <= 40; k++) {
      const py = mix(270, 745, k / 40);
      const z = (py - meanY) / 115;
      const dx = Math.exp(-0.5 * z * z) * 92 * tCond;
      distPts.push([xEnd + 22 + dx, py]);
    }
    const polyPts: Point[] = [[xEnd + 22, 270], ...distPts, [xEnd + 22, 745]];
    g.poly(polyPts, {fill: P.cyan, line: P.lightCyan, st: 2.0, a: tCond * 0.72, fillAlpha: 0.2, main: true});
    g.line([xEnd + 22, meanY, 1495, meanY], P.gold, 2.4, tCond * 0.92, true, false, true, 6);
  }

  // Right luminous Value Column rising above state s baseline
  const barX = 1520;
  const barW = 148;
  const barGrow = clamp(0.18 * tVpi + 0.52 * tPi + 0.30 * tSingle);
  const fullH = yBase - meanY;
  const curH = fullH * ease(barGrow);
  g.line([1470, yBase, 1730, yBase], P.gloss, 2.2, intro * 0.9, false, true);
  if (curH > 4) {
    g.gradRect([barX, yBase - curH, barW, curH], P.cyan, P.gold, {
      dir: 'y',
      line: P.gold,
      st: 2.2,
      a: intro * (0.65 + 0.35 * tSingle),
      glow: 8 + 10 * tSingle,
      main: true,
    });
    drawGlowDot(g, barX + barW * 0.5, yBase - curH, 7.5, P.gold, {a: tPi, glow: 14});
    g.tex(`\\textcolor{${P.gold}}{V^{\\pi}(s)}`, barX + barW * 0.5, yBase - curH - 36, 34, 'formula', {
      color: P.gold,
      a: tPi,
      glow: 6 * tSingle,
    });
  }
  g.tex(`\\mathbb{E}[\\cdot]`, 1392, meanY - 30, 26, 'formula', {color: P.gold, a: tCond * 0.95});
  g.tex(`s`, barX + barW * 0.5, yBase + 34, 28, 'formula', {color: P.cyan, a: intro * 0.95});

  // Left origin state node s_0 = s (drawn on top of trajectories)
  drawStateNode(g, sx, sy, 36, P.cyan, intro, {glow: 12 + 8 * tS0, fillAlpha: 0.26, st: 3.2, main: true});
  g.tex(`s`, sx, sy, 34, 'formula', {color: P.white, a: intro});
  g.tex(`s_0 = s`, sx, sy + 64, 26, 'formula', {color: P.lightCyan, a: intro * (0.45 + 0.55 * tS0)});
  g.tex(`\\pi`, sx + 120, sy - 115, 30, 'formula', {color: P.cyan, a: tVpi * 0.9});
};

// ---------------------------------------------------------------------------
// s12: Optimal Value Function V*(s) — 3D Policy Value Family & Gold Envelope
// ---------------------------------------------------------------------------
const S12_POLICY_FNS: ReadonlyArray<{
  y: number;
  color: string;
  color2: string;
  fn: (s: number) => number;
  label: string;
}> = [
  {
    y: -1.15,
    color: P.blue,
    color2: P.cyan,
    fn: (s) => 0.72 + 0.95 * Math.exp(-((s + 1.35) ** 2) / 0.85) + 0.24 * Math.exp(-((s - 0.8) ** 2) / 1.4),
    label: '\\pi_1',
  },
  {
    y: -0.4,
    color: P.cyan,
    color2: P.lightCyan,
    fn: (s) => 0.65 + 1.18 * Math.exp(-((s + 0.15) ** 2) / 0.78) + 0.25 * Math.exp(-((s - 1.4) ** 2) / 1.2),
    label: '\\pi_2',
  },
  {
    y: 0.35,
    color: P.purple,
    color2: P.magenta,
    fn: (s) => 0.68 + 1.08 * Math.exp(-((s - 1.15) ** 2) / 0.72) + 0.32 * Math.exp(-((s + 0.9) ** 2) / 1.5),
    label: '\\pi_3',
  },
  {
    y: 1.1,
    color: P.green,
    color2: P.lightCyan,
    fn: (s) => 0.78 + 0.62 * Math.exp(-((s + 0.85) ** 2) / 1.1) + 0.82 * Math.exp(-((s - 0.55) ** 2) / 0.65),
    label: '\\pi_4',
  },
];

function s12OptVal(s: number): number {
  let m = -Infinity;
  for (const p of S12_POLICY_FNS) m = Math.max(m, p.fn(s));
  return m;
}

const s12: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tPol = on(b, 'policies', 48);
  const tVpi = on(b, 'vpi', 48);
  const tVstar = on(b, 'vstar', 54);
  const tEq = on(b, 'eq', 52);
  const tFocus = on(b, 'focus', 54);
  const tIntuit = on(b, 'intuit', 54);
  const tExtract = on(b, 'extract', 60);
  const tPistar = on(b, 'pistar', 54);

  // Sparse top-left / top-right labels
  safeText(g, 'Optimal Value', 110, 86, 25, 'anchor', {color: P.gold, a: intro * tVstar * 0.95, align: 'left'});
  safeText(g, 'Optimal Policy', 1810, 86, 25, 'anchor', {color: P.gold, a: tPistar * 0.95, align: 'right'});

  // Hero equation written cleanly at eq=978..1030 (stableFrames=[1260, 2320])
  if (tEq > 0) {
    g.tex(
      `\\textcolor{${P.gold}}{V^*(s)} = \\max_{\\pi} \\textcolor{${P.cyan}}{V^{\\pi}(s)}, \\qquad \\textcolor{${P.gold}}{\\pi^*} = \\arg\\max_{\\pi} \\textcolor{${P.cyan}}{V^{\\pi}}`,
      960,
      118,
      38,
      'formula',
      {color: P.white, a: intro, write: tEq, glow: 5},
    );
  }

  // Smooth monotonic 3D camera orbit that settles completely still before frame 1900 (0 shimmer on holds)
  const orbitT = ease(b.frame / 1850);
  const cam = makeCam3D({
    yaw: mix(-0.46, -0.32, orbitT),
    pitch: mix(0.28, 0.25, orbitT),
    dist: 6.2,
    cx: 930,
    cy: 472,
    scale: 1080,
    target: [0, 0, 0.88],
  });

  // Base 3D grid & axes
  drawGrid3D(g, cam, {
    xRange: [-2.45, 2.45],
    yRange: [-1.35, 1.3],
    z: 0,
    stepX: 0.7,
    stepY: 0.66,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.78,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.45, 2.45],
    yRange: [-1.35, 1.3],
    zRange: [0, 2.15],
    origin: [-2.45, -1.35, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.88,
    main: true,
  });

  // Axis mathematical labels
  const pS = cam.project([2.64, -1.35, 0]);
  const pPi = cam.project([-2.68, 1.56, 0]);
  const pZ = cam.project([-2.45, -1.35, 2.3]);
  if (pS.visible) g.tex(`s`, pS.x, pS.y, 28, 'formula', {color: P.white, a: intro * 0.9});
  if (pPi.visible) g.tex(`\\pi`, pPi.x - 14, pPi.y, 28, 'formula', {color: P.lightCyan, a: intro * 0.9});
  if (pZ.visible) g.tex(`V(s)`, pZ.x - 16, pZ.y, 26, 'formula', {color: P.gold, a: intro * 0.9, align: 'right'});

  // Painter-sorted translucent policy curtains in 3D
  const curtainDim = mix(1, 0.48, tFocus);
  const surfaces = S12_POLICY_FNS.map((pol, idx) => {
    const enter = ease((b.frame - (50 + idx * 42)) / 65);
    return {
      fn: (u: number, v: number): Vec3 => [u, pol.y, v * pol.fn(u * 0.86) * enter],
      uRange: [-2.35, 2.35] as const,
      vRange: [0, 1] as const,
      opts: {
        nu: 26,
        nv: 6,
        color: pol.color,
        color2: pol.color2,
        a: intro * tPol * enter * 0.42 * curtainDim,
        shadeStrength: 0.35,
        main: true,
      },
    };
  });
  drawSurfaces3D(g, cam, surfaces);

  // Crisp top ridge curves for each policy V^{\pi_k}(s)
  for (let idx = 0; idx < S12_POLICY_FNS.length; idx++) {
    const pol = S12_POLICY_FNS[idx];
    const enter = ease((b.frame - (50 + idx * 42)) / 65);
    if (enter <= 0.01) continue;
    const pts3: Vec3[] = [];
    for (let k = 0; k <= 52; k++) {
      const s = mix(-2.35, 2.35, k / 52);
      pts3.push([s, pol.y, pol.fn(s * 0.86) * enter]);
    }
    drawCurve3D(g, cam, pts3, pol.color2, {
      st: 2.8,
      a: intro * enter * mix(0.92, 0.55, tFocus),
      glow: 6 * tVpi * curtainDim,
      main: true,
    });
    const tip = cam.project([2.52, pol.y, pol.fn(2.35 * 0.86) * enter]);
    if (tip.visible) {
      g.tex(`V^{${pol.label}}`, tip.x + 36, tip.y - (idx === 2 ? 14 : 0), 24, 'formula', {
        color: pol.color2,
        a: intro * enter * mix(0.9, 0.65, tFocus),
        align: 'left',
      });
    }
  }

  // Projected ghost shadows of all policy curves on the front plane y = -1.35
  if (tVstar > 0) {
    for (const pol of S12_POLICY_FNS) {
      const ptsProj: Vec3[] = [];
      for (let k = 0; k <= 52; k++) {
        const s = mix(-2.35, 2.35, k / 52);
        ptsProj.push([s, -1.35, pol.fn(s * 0.86)]);
      }
      drawCurve3D(g, cam, ptsProj, pol.color, {
        st: 1.8,
        a: tVstar * 0.42,
        dashed: true,
      });
    }
  }

  // Brilliant Warm Gold Upper Envelope V^*(s) sweeping across the front plane y = -1.35
  const envProgress = clamp(0.45 * tVstar + 0.55 * tFocus);
  if (envProgress > 0.01) {
    const envPts: Vec3[] = [];
    const nSteps = 84;
    const maxS = mix(-2.35, 2.35, ease(envProgress));
    for (let k = 0; k <= nSteps; k++) {
      const s = mix(-2.35, maxS, k / nSteps);
      envPts.push([s, -1.35, s12OptVal(s * 0.86) + 0.03]);
    }
    drawCurve3D(g, cam, envPts, P.gold, {
      st: 4.8,
      a: intro * 0.98,
      glow: 14,
      main: true,
    });

    // Vertical golden support pillars dropping from V^*(s) to the winning policy curve
    if (tIntuit > 0) {
      const sampleStates = [-1.65, -0.85, -0.1, 0.65, 1.45];
      for (let j = 0; j < sampleStates.length; j++) {
        const ss = sampleStates[j];
        const aPillar = ease((b.frame - (1314 + j * 28)) / 42);
        if (aPillar <= 0.01) continue;
        let bestY = -1.15;
        let bestV = -Infinity;
        for (const pol of S12_POLICY_FNS) {
          const val = pol.fn(ss * 0.86);
          if (val > bestV) {
            bestV = val;
            bestY = pol.y;
          }
        }
        const pTop = cam.project([ss, -1.35, bestV + 0.03]);
        const pSrc = cam.project([ss, bestY, bestV]);
        const pBase = cam.project([ss, -1.35, 0]);
        if (pTop.visible && pSrc.visible && pBase.visible) {
          g.line([pSrc.x, pSrc.y, pTop.x, pTop.y], P.gold, 2.0, aPillar * 0.72, true, false, true, 5);
          g.line([pTop.x, pTop.y, pBase.x, pBase.y], P.gold, 1.6, aPillar * 0.45, false, false, true);
          drawGlowDot(g, pTop.x, pTop.y, 6.2, P.gold, {a: aPillar, glow: 12});
        }
      }
    }

    // Gliding golden probe along V^*(s) during "extract" -> "pistar", settling cleanly at s = 0.05
    if (tExtract > 0) {
      const scanT = ease((b.frame - 1962) / 240);
      const sProbe = mix(-1.8, 0.05, scanT);
      const vProbe = s12OptVal(sProbe * 0.86) + 0.03;
      const pDot = cam.project([sProbe, -1.35, vProbe]);
      if (pDot.visible) {
        drawGlowDot(g, pDot.x, pDot.y, 9.5, P.gold, {a: tExtract, glow: 18});
        g.tex(`\\textcolor{${P.gold}}{V^*(s)}`, pDot.x, pDot.y - 42, 30, 'formula', {
          color: P.gold,
          a: tExtract,
          glow: 6,
        });
      }
    }
  }
};

// ---------------------------------------------------------------------------
// s13: Self-Similar Geometric Recursion: 1 + \gamma + \gamma^2 + ... = 1/(1-\gamma)
// ---------------------------------------------------------------------------
const s13: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tBellman = on(b, 'bellman', 42);
  const tGeom = on(b, 'geom', 48);
  const tEq1 = on(b, 'focus', 48);
  const tPeel = on(b, 'peel', 60);
  const tFactor = on(b, 'factor', 64);
  const tIdent = on(b, 'ident', 54);
  const tRecSwap = on(b, 'rec', 56);
  const tSolve = on(b, 'solve', 52);

  // Sparse top labels
  safeText(g, 'Self-Similar Recursion', 110, 92, 26, 'anchor', {color: P.gold, a: intro * tBellman * 0.95, align: 'left'});
  safeText(g, 'Geometric Series', 1810, 92, 26, 'anchor', {color: P.lightCyan, a: tGeom * 0.92, align: 'right'});

  const gamma = 0.68;
  const xOrigin = 290;
  const w0 = 428; // Total infinite width = 428 / (1 - 0.68) = 1337.5 -> right edge ~1627.5
  const totalInfW = w0 / (1 - gamma);
  const yRow1 = 208;
  const hBar = 138;
  const yRow2 = 486;

  // Early partial-sum staircase below Row 1 (visualizes cumulative geometric sum before peel)
  const stairFade = intro * (1 - on(b, 'factor', 48));
  if (stairFade > 0.01) {
    const axS = createAxes2D({
      x0: xOrigin,
      y0: 632,
      x1: xOrigin + totalInfW,
      y1: 420,
      xRange: [0, 10],
      yRange: [0, 3.4],
    });
    drawAxes2D(g, axS, {
      a: stairFade * 0.72,
      xTicks: [1, 3, 5, 7, 9],
      yTicks: [1, 2, 3],
      gridAlpha: 0.1,
      main: true,
    });
    // Dashed asymptote y = 1 / (1 - gamma) = 3.125
    const asymY = axS.py(1 / (1 - gamma));
    g.line([axS.x0, asymY, axS.x1, asymY], P.gold, 2.0, stairFade * 0.72, false, false, true);
    let cum = 0;
    const pts: Point[] = [[axS.px(0), axS.py(0)]];
    for (let k = 0; k < 10; k++) {
      const stepEnter = ease((b.frame - (80 + k * 24)) / 42);
      if (stepEnter <= 0.01) break;
      const nextCum = cum + Math.pow(gamma, k) * stepEnter;
      pts.push([axS.px(k), axS.py(nextCum)]);
      pts.push([axS.px(k + 1), axS.py(nextCum)]);
      cum = nextCum;
    }
    if (pts.length >= 2) {
      g.path(pts, P.lightCyan, 3.0, stairFade * 0.9, true, false, 6);
    }
  }

  // Peel animation shifts block 0 gently left by 72px to separate 1 from gamma + gamma^2 + ...
  const peelShift = 72 * tPeel;
  const nBlocks = 11;

  // Top bracket spanning V
  const vLeft = xOrigin - peelShift;
  const vRight = xOrigin + totalInfW;
  g.line([vLeft, yRow1 - 26, vRight, yRow1 - 26], P.gold, 2.2, intro * (0.55 + 0.45 * tGeom), false, false);
  g.line([vLeft, yRow1 - 26, vLeft, yRow1 - 12], P.gold, 2.2, intro * (0.55 + 0.45 * tGeom), false, false);
  g.line([vRight, yRow1 - 26, vRight, yRow1 - 12], P.gold, 2.2, intro * (0.55 + 0.45 * tGeom), false, false);
  g.tex(`\\textcolor{${P.gold}}{V}`, (vLeft + vRight) * 0.5, yRow1 - 56, 38, 'formula', {
    color: P.gold,
    a: intro * (0.4 + 0.6 * tGeom),
    glow: 6,
  });

  // Draw original infinite geometric strip (Row 1)
  let curX = xOrigin;
  const tailStartX = xOrigin + w0;
  for (let k = 0; k < nBlocks; k++) {
    const bw = w0 * Math.pow(gamma, k);
    const enter = ease((b.frame - (80 + k * 24)) / 42);
    const drawX = k === 0 ? curX - peelShift : curX;
    if (enter > 0.01) {
      if (k === 0) {
        // Crossfade block 0 from gold/cyan to crisp green when peeled off
        const [aGold, aGreen] = crossfade(tPeel);
        g.gradRect([drawX, yRow1, bw - 4, hBar], P.gold, P.orange, {
          dir: 'x',
          line: P.white,
          st: 1.8,
          a: intro * enter * aGold,
          glow: 6,
          main: true,
        });
        g.gradRect([drawX, yRow1, bw - 4, hBar], P.green, P.cyan, {
          dir: 'x',
          line: P.white,
          st: 2.2,
          a: intro * enter * aGreen,
          glow: 12,
          main: true,
        });
      } else {
        const col1 = k % 2 === 1 ? P.cyan : P.blue;
        const col2 = k % 2 === 1 ? P.lightCyan : P.cyan;
        g.gradRect([drawX, yRow1, Math.max(3, bw - 3), hBar], col1, col2, {
          dir: 'x',
          line: P.white,
          st: 1.4,
          a: intro * enter * (0.92 - k * 0.04),
          glow: k <= 2 ? 4 : 0,
          main: true,
        });
      }

      if (k === 0) {
        g.tex(`1`, drawX + bw * 0.5, yRow1 + hBar * 0.5, 42, 'formula', {color: P.bg, a: intro * enter});
      } else if (k === 1) {
        g.tex(`\\gamma`, drawX + bw * 0.5, yRow1 + hBar * 0.5, 36, 'formula', {color: P.bg, a: intro * enter});
      } else if (k === 2) {
        g.tex(`\\gamma^2`, drawX + bw * 0.5, yRow1 + hBar * 0.5, 32, 'formula', {color: P.bg, a: intro * enter});
      } else if (k === 3) {
        g.tex(`\\gamma^3`, drawX + bw * 0.5, yRow1 + hBar * 0.5, 26, 'formula', {color: P.bg, a: intro * enter});
      } else if (k === 4) {
        g.tex(`\\cdots`, drawX + bw * 0.5 + 14, yRow1 + hBar * 0.5, 26, 'formula', {color: P.white, a: intro * enter * 0.9});
      }
    }
    curX += bw;
  }

  // Plus sign appearing cleanly in the peeled gap
  if (tPeel > 0) {
    g.tex(`+`, tailStartX - peelShift * 0.5, yRow1 + hBar * 0.5, 38, 'formula', {
      color: P.white,
      a: tPeel,
    });
  }

  // Rescaling 1/\gamma projection ribbon & expanded clone of the tail (Row 2)
  if (tFactor > 0) {
    const scaleFactor = mix(1, 1 / gamma, tFactor);
    const clonedStartX = mix(tailStartX, xOrigin, tFactor);
    const clonedEndX = clonedStartX + (totalInfW - w0) * scaleFactor;
    const clonedY = mix(yRow1 + 20, yRow2, tFactor);

    // Zoom ribbon connecting the original tail to the 1/\gamma rescaled copy
    g.zoomRibbon([tailStartX, xOrigin + totalInfW, yRow1 + hBar + 4], [clonedStartX, clonedEndX, clonedY - 4], P.gold, {
      fill2: P.cyan,
      line: P.gold,
      st: 2.0,
      a: tFactor * 0.85,
      fillAlpha: 0.16,
      t: tFactor,
      main: true,
    });

    // Factor label \times 1/\gamma cleanly left of the zoom ribbon curve (zero crossing)
    g.tex(`\\times\\,\\frac{1}{\\gamma}`, (tailStartX + clonedStartX) * 0.5 - 110, (yRow1 + hBar + clonedY) * 0.5 - 16, 28, 'formula', {
      color: P.gold,
      a: tFactor * 0.95,
    });

    // Draw rescaled infinite tail blocks (pixel-for-pixel congruent with original V!)
    let c2x = clonedStartX;
    for (let k = 1; k < nBlocks; k++) {
      const bw = w0 * Math.pow(gamma, k) * scaleFactor;
      const col1 = k === 1 ? P.gold : k % 2 === 0 ? P.cyan : P.blue;
      const col2 = k === 1 ? P.orange : P.lightCyan;
      g.gradRect([c2x, clonedY, Math.max(3, bw - 3), hBar], col1, col2, {
        dir: 'x',
        line: P.gold,
        st: k === 1 ? 2.0 : 1.4,
        a: tFactor * (0.94 - k * 0.04),
        glow: k === 1 ? 8 * tIdent : 0,
        main: true,
      });
      if (k === 1) {
        g.tex(`1`, c2x + bw * 0.5, clonedY + hBar * 0.5, 42, 'formula', {color: P.bg, a: tFactor});
      } else if (k === 2) {
        g.tex(`\\gamma`, c2x + bw * 0.5, clonedY + hBar * 0.5, 36, 'formula', {color: P.bg, a: tFactor});
      } else if (k === 3) {
        g.tex(`\\gamma^2`, c2x + bw * 0.5, clonedY + hBar * 0.5, 32, 'formula', {color: P.bg, a: tFactor});
      } else if (k === 4) {
        g.tex(`\\gamma^3`, c2x + bw * 0.5, clonedY + hBar * 0.5, 26, 'formula', {color: P.bg, a: tFactor});
      } else if (k === 5) {
        g.tex(`\\cdots`, c2x + bw * 0.5 + 14, clonedY + hBar * 0.5, 26, 'formula', {color: P.white, a: tFactor * 0.9});
      }
      c2x += bw;
    }

    // Left \gamma \cdot multiplier and right = V identity badge
    g.tex(`\\textcolor{${P.gold}}{\\gamma}\\,\\cdot`, clonedStartX - 66, clonedY + hBar * 0.5, 38, 'formula', {
      color: P.gold,
      a: tFactor,
    });
    g.tex(`= \\textcolor{${P.gold}}{V}`, clonedEndX + 74, clonedY + hBar * 0.5, 40, 'formula', {
      color: P.gold,
      a: tIdent,
      glow: 8,
    });

    // Vertical congruence dashed guides confirming exact alignment between Row 1 and Row 2
    if (tIdent > 0) {
      g.line([xOrigin, yRow1 + hBar + 6, xOrigin, clonedY - 6], P.gold, 2.0, tIdent * 0.72, false, false, true);
      g.line([xOrigin + totalInfW, yRow1 + hBar + 6, xOrigin + totalInfW, clonedY - 6], P.gold, 2.0, tIdent * 0.72, false, false, true);
    }
  }

  // Bottom Equation Stage (strict phaseSwap: zero overlap, zero half-written on stableFrames)
  // Phase 1: focus(1170) -> rec(2022); Phase 2: rec(2022) -> solve(2358) -> end
  // stableFrames = [1360, 2460]
  const [eq1Out, eq2In] = phaseSwap(tRecSwap);
  if (tEq1 > 0 && eq1Out > 0) {
    g.tex(`\\textcolor{${P.gold}}{V} = 1 + \\gamma + \\gamma^2 + \\gamma^3 + \\cdots`, 960, 748, 44, 'formula', {color: P.white, a: eq1Out, write: tEq1});
  }
  const [eq2Out, eq3In] = phaseSwap(tSolve);
  if (eq2In > 0 && eq2Out > 0) {
    g.tex(`\\textcolor{${P.gold}}{V} = \\textcolor{${P.green}}{1} + \\textcolor{${P.gold}}{\\gamma}\\,\\textcolor{${P.gold}}{V}`, 960, 748, 46, 'formula', {color: P.white, a: eq2In * eq2Out, glow: 6});
  }
  if (eq3In > 0) {
    g.tex(`\\textcolor{${P.gold}}{V} = \\textcolor{${P.green}}{1} + \\textcolor{${P.gold}}{\\gamma}\\,\\textcolor{${P.gold}}{V} \\;\\Longrightarrow\\; \\textcolor{${P.gold}}{V} = \\frac{1}{1 - \\gamma}`, 960, 748, 44, 'formula', {color: P.white, a: eq3In, glow: 8});
  }
};

// ---------------------------------------------------------------------------
// s14: Peeling Step Zero on the MDP Timeline
// ---------------------------------------------------------------------------
const s14: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tIntro = on(b, 'peelIntro', 42);
  const tDef = on(b, 'defStart', 48);
  const tTerms = on(b, 'terms', 48);
  const tCond = on(b, 'focus', 48);
  const tFixed = on(b, 'fixedS0', 48);
  const tPull = on(b, 'pullOut', 62);
  const tFactor = on(b, 'factorG', 60);
  const tShift = on(b, 'shiftS1', 54);

  // Sparse labels
  safeText(g, 'Peel Zero', 110, 82, 24, 'anchor', {color: P.cyan, a: intro * tIntro * 0.9, align: 'left'});
  safeText(g, 'Immediate', 300, 826, 25, 'anchor', {color: P.green, a: tPull * 0.95});
  safeText(g, 'Discounted Future', 1210, 826, 25, 'anchor', {color: P.gold, a: tFactor * 0.95});

  // Top Hero Equation with strict phaseSwap (defStart=564..612, pullOut=1596..1658; stableFrames=[1220, 2360])
  const [eqA, eqB] = phaseSwap(tPull);
  if (tDef > 0 && eqA > 0) {
    g.tex(`\\textcolor{${P.cyan}}{V^{\\pi}(s)} = \\mathbb{E}\\!\\left[\\textcolor{${P.green}}{R(s_0)} + \\textcolor{${P.gold}}{\\gamma} R(s_1) + \\textcolor{${P.gold}}{\\gamma^2} R(s_2) + \\cdots \\;\\middle|\\; s_0 = s\\right]`, 960, 142, 36, 'formula', {color: P.white, a: eqA, write: tDef});
  }
  if (eqB > 0) {
    g.tex(`\\textcolor{${P.cyan}}{V^{\\pi}(s)} = \\textcolor{${P.green}}{R(s)} + \\textcolor{${P.gold}}{\\gamma}\\,\\mathbb{E}\\!\\left[R(s_1) + \\textcolor{${P.gold}}{\\gamma} R(s_2) + \\cdots \\;\\middle|\\; s_0 = s\\right]`, 960, 142, 36, 'formula', {color: P.white, a: eqB, glow: 5});
  }

  // Timeline node coordinates
  const baseXs = [360, 680, 1000, 1320, 1640];
  const nodeY = 385;
  const blockY = 540;
  const blockW = 205;
  const blockH = 112;

  // s_0 slides left when pulled outside expectation; s_1..s_4 shift slightly right to open space for \gamma E[...]
  const xs = baseXs.map((x, i) => (i === 0 ? x - 115 * tPull : x + 65 * tPull));

  // Glowing Expectation Enclosure Box: starts wrapping ALL states s_0..s_4, then shrinks to s_1..s_4!
  const encLeft = mix(xs[0] - 125, xs[1] - 132, tPull);
  const encRight = xs[4] + 115;
  const encTop = 278;
  const encH = 445;
  g.rect([encLeft, encTop, encRight - encLeft, encH], P.cyan, 2.4, intro * (0.42 + 0.48 * tCond), true, true, 6);

  // Label \mathbb{E}[ ... | s_0 = s ] anchored to the top-left of the expectation enclosure
  const eLabelX = encLeft + 18;
  const [aBeforeG, aAfterG] = crossfade(tFactor);
  if (aBeforeG > 0) {
    g.tex(`\\mathbb{E}[\\,\\cdots \\mid s_0 = s\\,]`, eLabelX, encTop - 26, 26, 'formula', {
      color: P.lightCyan,
      a: intro * tCond * aBeforeG,
      align: 'left',
    });
  }
  if (aAfterG > 0) {
    g.tex(`\\textcolor{${P.gold}}{\\gamma}\\,\\mathbb{E}[\\,\\cdots \\mid s_0 = s\\,]`, eLabelX, encTop - 26, 28, 'formula', {
      color: P.gold,
      a: tFactor * aAfterG,
      align: 'left',
      glow: 6,
    });
  }

  // Vertical golden slice beam between s_0 and s_1 during pullOut
  const sliceX = (xs[0] + xs[1]) * 0.5 - 32;
  const sliceAlpha = tPull * (1 - 0.55 * tShift);
  if (sliceAlpha > 0.01) {
    g.line([sliceX, 255, sliceX, 745], P.gold, 2.6, sliceAlpha * 0.8, false, false, true, 10);
    g.tex(`+`, sliceX, blockY + blockH * 0.5, 40, 'formula', {color: P.white, a: tPull});
  }

  // Extracted \gamma multiplier floating cleanly just outside the shrunk enclosure
  if (tFactor > 0) {
    g.tex(`\\textcolor{${P.gold}}{\\gamma}`, encLeft - 38, blockY + blockH * 0.5, 44, 'formula', {
      color: P.gold,
      a: tFactor,
      glow: 10,
    });
  }

  // Draw transition arcs between consecutive states s_i -> s_{i+1}
  for (let i = 0; i < 4; i++) {
    const enter = ease((b.frame - (140 + i * 55)) / 50);
    if (enter <= 0.01) continue;
    const xA = xs[i] + 38;
    const xB = xs[i + 1] - 38;
    const midX = (xA + xB) * 0.5;
    const arcCol = i === 0 ? P.gold : P.blue;
    g.bezier([xA, nodeY - 8], [midX, nodeY - 68], [midX, nodeY - 68], [xB, nodeY - 8], arcCol, {
      st: 2.6,
      a: intro * enter * (i === 0 ? 0.92 : 0.72),
      t: enter,
      arrow: true,
      dashed: i > 0,
    });
    if (i === 0) {
      g.tex(`P_{s\\pi(s)}`, midX, nodeY - 68, 22, 'formula', {color: P.gold, a: intro * enter * 0.88});
    }
  }

  // Draw the 5 state nodes and their reward blocks beneath
  const stateTex = [
    {latex: 's_0 = s'},
    {latex: 's_1'},
    {latex: 's_2'},
    {latex: 's_3'},
    {latex: '\\cdots'},
  ];
  const rewardRaw = [
    {latex: 'R(s_0)'},
    {latex: '\\gamma R(s_1)'},
    {latex: '\\gamma^2 R(s_2)'},
    {latex: '\\gamma^3 R(s_3)'},
  ];
  const rewardShifted = [
    {latex: 'R(s)'},
    {latex: 'R(s_1)'},
    {latex: '\\gamma R(s_2)'},
    {latex: '\\gamma^2 R(s_3)'},
  ];

  for (let i = 0; i < 5; i++) {
    const enter = ease((b.frame - (80 + i * 52)) / 48);
    if (enter <= 0.01) continue;
    const nx = xs[i];

    if (i === 0) {
      const [aC, aG] = crossfade(tFixed);
      drawStateNode(g, nx, nodeY, 36, P.cyan, intro * enter * aC, {glow: 10, main: true});
      drawStateNode(g, nx, nodeY, 36, P.green, intro * enter * aG, {glow: 16, main: true});
      g.tex(`s_0`, nx, nodeY, 30, 'formula', {color: P.white, a: intro * enter});
      g.tex(stateTex[0].latex, nx, nodeY - 56, 24, 'formula', {color: P.green, a: intro * enter * (0.45 + 0.55 * tFixed)});
    } else if (i < 4) {
      // Stochastic random future nodes with soft outer uncertainty ring
      drawRing(g, nx, nodeY, 44, P.lightCyan, {st: 1.4, a: intro * enter * 0.35 * (0.4 + 0.6 * tFixed), glow: 4});
      if (i === 1) {
        const [aC1, aG1] = crossfade(tShift);
        drawStateNode(g, nx, nodeY, 34, P.cyan, intro * enter * aC1, {glow: 8, main: true});
        drawStateNode(g, nx, nodeY, 34, P.gold, intro * enter * aG1, {glow: 16, main: true});
      } else {
        drawStateNode(g, nx, nodeY, 34, P.cyan, intro * enter, {glow: 6, main: true});
      }
      g.tex(stateTex[i].latex, nx, nodeY, 28, 'formula', {color: P.white, a: intro * enter});
    } else {
      g.tex(`\\cdots`, nx, nodeY, 38, 'formula', {color: P.gloss, a: intro * enter * 0.85});
    }

    // Reward block below s_0..s_3
    if (i < 4) {
      const bEnter = tTerms * ease((b.frame - (650 + i * 48)) / 48);
      if (bEnter <= 0.01) continue;
      const bx = nx - blockW * 0.5;
      g.line([nx, nodeY + 38, nx, blockY - 8], i === 0 ? P.green : P.gold, 2.0, bEnter * 0.72, true, false);

      if (i === 0) {
        const [aC, aG] = crossfade(tPull);
        g.gradRect([bx, blockY, blockW, blockH], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.8,
          a: bEnter * aC,
          main: true,
        });
        g.gradRect([bx, blockY, blockW, blockH], P.green, P.cyan, {
          dir: 'y',
          line: P.green,
          st: 2.6,
          a: bEnter * aG,
          glow: 12,
          main: true,
        });
      } else {
        const wScale = Math.pow(0.84, i - 1);
        const hScaled = blockH * mix(wScale, Math.min(1, wScale / 0.84), tFactor);
        const yScaled = blockY + (blockH - hScaled) * 0.5;
        g.gradRect([bx, yScaled, blockW, hScaled], P.blue, P.cyan, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.8,
          a: bEnter * 0.9,
          glow: i === 1 ? 8 * tShift : 0,
          main: true,
        });
      }

      // Smooth phaseSwap of exponent text when \gamma is factored out
      const swapT = i === 0 ? tPull : tFactor;
      const [aOld, aNew] = phaseSwap(swapT);
      if (aOld > 0) {
        g.tex(rewardRaw[i].latex, nx, blockY + blockH * 0.5, 29, 'formula', {color: P.white, a: bEnter * aOld});
      }
      if (aNew > 0) {
        g.tex(rewardShifted[i].latex, nx, blockY + blockH * 0.5, 30, 'formula', {
          color: i === 0 ? P.bg : P.white,
          a: bEnter * aNew,
        });
      }
    }
  }

  // Highlight shifted stream starting at s_1
  if (tShift > 0) {
    g.line([xs[1] - 96, blockY + blockH + 26, xs[4] + 85, blockY + blockH + 26], P.gold, 2.4, tShift * 0.9, true, false, false, 6);
    g.tex(`V^{\\pi}(s_1)`, (xs[1] + xs[3]) * 0.5, blockY + blockH + 56, 30, 'formula', {
      color: P.gold,
      a: tShift,
      glow: 6,
    });
  }
};

// ---------------------------------------------------------------------------
// s15: Bellman Equation for V^\pi — One-Step Expectation Backup Tree
// ---------------------------------------------------------------------------
const S15_BRANCHES = [
  {label: "s'_1", p: 0.12, v: 2.8, y: 268},
  {label: "s'_2", p: 0.34, v: 6.4, y: 394},
  {label: "s'_3", p: 0.28, v: 5.1, y: 520},
  {label: "s'_4", p: 0.18, v: 7.2, y: 646},
  {label: "s'_5", p: 0.08, v: 3.6, y: 772},
] as const;

const s15: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tRand = on(b, 's1Rand', 42);
  const tAct = on(b, 'action', 48);
  const tDist = on(b, 'dist', 54);
  const tFocus = on(b, 'focus', 48);
  const tMarkov = on(b, 'markov', 54);
  const tVprime = on(b, 'vpisPrime', 54);
  const tEq = on(b, 'bellmanEq', 52);

  // Sparse top labels
  safeText(g, 'One-Step Expectation', 110, 86, 24, 'anchor', {color: P.lightCyan, a: intro * tRand * 0.9, align: 'left'});
  safeText(g, 'Bellman Equation', 1810, 86, 24, 'anchor', {color: P.gold, a: tEq * 0.95, align: 'right'});

  // Hero Equation written cleanly at bellmanEq=1812..1864 (stableFrames=[1280, 2240])
  if (tEq > 0) {
    g.tex(
      `\\textcolor{${P.cyan}}{V^{\\pi}(s)} = \\textcolor{${P.green}}{R(s)} + \\textcolor{${P.gold}}{\\gamma} \\sum_{s' \\in S} \\textcolor{${P.lightCyan}}{P_{s\\pi(s)}(s')}\\, \\textcolor{${P.cyan}}{V^{\\pi}(s')}`,
      960,
      128,
      38,
      'formula',
      {color: P.white, a: intro, write: tEq, glow: 5},
    );
  }

  const rootX = 310;
  const rootY = 520;
  const actX = 610;
  const actY = 520;
  const succX = 1110;
  const barX0 = 1215;
  const maxBarW = 470;

  // Immediate reward green column beside root state s
  const rBarW = 54;
  const rBarH = 190;
  g.gradRect([148, rootY - rBarH * 0.5, rBarW, rBarH], P.green, P.cyan, {
    dir: 'y',
    line: P.green,
    st: 2.0,
    a: intro * 0.9,
    glow: 8,
    main: true,
  });
  g.tex(`R(s)`, 175, rootY + rBarH * 0.5 + 34, 28, 'formula', {color: P.green, a: intro * 0.95});
  g.line([208, rootY, rootX - 44, rootY], P.green, 2.4, intro * 0.85, true, false);

  // Action edge s -> a_0 = \pi(s)
  if (tAct > 0) {
    g.bezier([rootX + 42, rootY], [440, rootY], [485, actY], [actX - 28, actY], P.gold, {
      st: 3.4,
      a: intro * tAct * 0.95,
      t: tAct,
      arrow: true,
      glow: 6,
      main: true,
    });
    g.tex(`a_0 = \\pi(s)`, (rootX + actX) * 0.5, rootY - 38, 28, 'formula', {color: P.gold, a: tAct});
    drawGlowDot(g, actX, actY, 18, P.gold, {a: tAct, glow: 14, main: true});
    g.tex(`\\gamma`, actX, actY + 46, 28, 'formula', {color: P.gold, a: tVprime * 0.95});
  }

  // Transition probability branches a_0 -> s'_i and successor value bars V^\pi(s'_i)
  const backflowPhase = ease((b.frame - 1640) / 340);
  for (let i = 0; i < S15_BRANCHES.length; i++) {
    const br = S15_BRANCHES[i];
    const enter = tDist * ease((b.frame - (760 + i * 38)) / 52);
    if (enter <= 0.01) continue;

    const p0: Point = [actX + 20, actY];
    const c1: Point = [actX + 185, actY];
    const c2: Point = [succX - 195, br.y];
    const p1: Point = [succX - 36, br.y];
    const st = 1.6 + br.p * 14;

    g.bezier(p0, c1, c2, p1, P.lightCyan, {
      st,
      a: intro * enter * (0.42 + br.p * 1.4),
      t: enter,
      arrow: true,
      glow: br.p >= 0.25 ? 6 : 0,
      main: true,
    });

    // Edge probability label along curve
    const midPt = evalCubic(p0, c1, c2, p1, 0.54);
    g.text(br.p.toFixed(2), midPt[0], midPt[1] - 20, 22, 'number', {
      color: P.lightCyan,
      a: tFocus * enter * 0.92,
    });

    // Successor state node s'_i
    drawStateNode(g, succX, br.y, 30, P.cyan, intro * enter, {glow: 8 + 6 * tMarkov, main: true});
    g.tex(br.label, succX, br.y, 26, 'formula', {color: P.white, a: intro * enter});

    // Successor value bar V^\pi(s'_i) extending right
    const vGrow = tMarkov * ease((b.frame - (1392 + i * 30)) / 50);
    if (vGrow > 0.01) {
      const bw = (br.v / 8.0) * maxBarW * vGrow;
      g.gradRect([barX0, br.y - 24, bw, 48], P.cyan, P.gold, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.6,
        a: vGrow * 0.9,
        glow: 6 * tVprime,
        main: true,
      });
      g.text(br.v.toFixed(1), barX0 + bw + 18, br.y, 24, 'number', {
        color: P.gold,
        a: vGrow * 0.95,
        align: 'left',
      });
    }

    // Glowing weighted backflow bead traveling s'_i -> a_0 -> s smoothly and settling at s
    if (backflowPhase > 0.01 && backflowPhase < 0.98) {
      const beadT = 1 - backflowPhase;
      const bp = evalCubic(p0, c1, c2, p1, beadT);
      const bAlpha = Math.sin(backflowPhase * Math.PI);
      drawGlowDot(g, bp[0], bp[1], 5.5 + br.p * 12, P.gold, {a: bAlpha * 0.95, glow: 14});
    }
  }

  // Column header above successor value bars
  g.tex(`\\textcolor{${P.cyan}}{V^{\\pi}(s')}`, barX0 + 180, 212, 28, 'formula', {color: P.cyan, a: tMarkov * 0.95});
  g.tex(`P_{s\\pi(s)}(s')`, (actX + succX) * 0.5, 212, 26, 'formula', {color: P.lightCyan, a: tFocus * 0.92});

  // Root state node s (drawn cleanly on top, glowing brighter once backflow arrives)
  drawStateNode(g, rootX, rootY, 40, P.cyan, intro, {glow: 10 + 14 * backflowPhase, fillAlpha: 0.28, st: 3.4, main: true});
  if (backflowPhase > 0.1) {
    drawRing(g, rootX, rootY, 50, P.gold, {st: 2.6, a: backflowPhase * 0.85, glow: 12});
  }
  g.tex(`s`, rootX, rootY, 36, 'formula', {color: P.white, a: intro});
  g.tex(`\\textcolor{${P.cyan}}{V^{\\pi}(s)}`, rootX, rootY + 74, 30, 'formula', {
    color: P.cyan,
    a: intro * (0.4 + 0.6 * tEq),
  });
};

// ---------------------------------------------------------------------------
// s16: Linear System (I - \gamma P^\pi) V^\pi = R — n Equations, n Unknowns
// ---------------------------------------------------------------------------
const S16_MAT = [
  [0.86, -0.32, -0.18, 0.0, 0.0],
  [-0.24, 0.82, -0.28, -0.10, 0.0],
  [0.0, -0.22, 0.88, -0.34, -0.12],
  [0.0, -0.08, -0.20, 0.84, -0.36],
  [0.0, 0.0, -0.14, -0.26, 0.90],
] as const;
const S16_REWARDS = [0.2, 0.5, 1.0, 1.6, 2.4] as const;
const S16_SOLVED = [2.9, 4.1, 5.4, 6.8, 7.6] as const;

const s16: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tN = on(b, 'nStates', 48);
  const tCoupled = on(b, 'coupled', 48);
  const tUnknowns = on(b, 'unknowns', 48);
  const tVals = on(b, 'focus', 48);
  const tKnowns = on(b, 'knowns', 54);
  const tLinear = on(b, 'linear', 48);
  const tClosed = on(b, 'closed', 52);

  // Sparse top labels
  safeText(g, 'Linear System', 110, 86, 25, 'anchor', {color: P.cyan, a: intro * tN * 0.92, align: 'left'});
  safeText(g, 'Closed Form', 1810, 86, 25, 'anchor', {color: P.gold, a: tClosed * 0.95, align: 'right'});

  // Hero matrix equation (written cleanly at linear=2106..2154; stableFrames=[1280, 2280])
  if (tLinear > 0) {
    g.tex(
      `\\left(\\textcolor{${P.lightCyan}}{I - \\gamma P^{\\pi}}\\right) \\textcolor{${P.gold}}{V^{\\pi}} = \\textcolor{${P.green}}{R}`,
      960,
      122,
      44,
      'formula',
      {color: P.white, a: intro, write: tLinear, glow: 6},
    );
  } else if (tCoupled > 0) {
    // Early phase subtle subtitle formula (completely faded before linear arrives via smooth off)
    const earlyA = tCoupled * (1 - onAt(b, 2040, 48));
    if (earlyA > 0) {
      g.tex(
        `n \\text{ equations}, \\quad n \\text{ unknowns}`,
        960,
        122,
        36,
        'formula',
        {color: P.gloss, a: earlyA},
      );
    }
  }

  const N = 5;
  const matX = 215;
  const matY = 250;
  const cell = 94;
  const matW = N * cell;
  const matH = N * cell;

  // Row index labels s = 0 .. n-1
  for (let r = 0; r < N; r++) {
    const ry = matY + r * cell + cell * 0.5;
    const rowEnter = ease((b.frame - (180 + r * 36)) / 42);
    g.tex(r < 4 ? `${r}` : `n\\!-\\!1`, matX - 58, ry, 25, 'formula', {color: P.gloss, a: intro * rowEnter * 0.9});
  }

  // Matrix (I - \gamma P^\pi) brackets & cells
  drawBracket(g, matX - 14, matY - 8, matY + matH + 8, 'left', {color: P.lightCyan, a: intro * tN, main: true});
  drawBracket(g, matX + matW + 14, matY - 8, matY + matH + 8, 'right', {color: P.lightCyan, a: intro * tN, main: true});

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const val = S16_MAT[r][c];
      const cellEnter = ease((b.frame - (260 + r * 30 + c * 18)) / 45);
      if (cellEnter <= 0.01) continue;
      const cx = matX + c * cell;
      const cy = matY + r * cell;
      const isDiag = r === c;
      const isNonZero = Math.abs(val) > 0.001;

      if (isDiag) {
        g.gradRect([cx + 5, cy + 5, cell - 10, cell - 10], P.cyan, P.blue, {
          dir: 'y',
          line: P.lightCyan,
          st: 1.6,
          a: intro * cellEnter * (0.55 + 0.35 * tKnowns),
          glow: 4 * tKnowns,
          main: true,
        });
      } else if (isNonZero) {
        g.data([cx + 5, cy + 5, cell - 10, cell - 10], P.blue, intro * cellEnter * (0.28 + 0.42 * tCoupled));
      } else {
        g.rect([cx + 5, cy + 5, cell - 10, cell - 10], P.axis, 1.0, intro * cellEnter * 0.32);
      }

      const txt = isNonZero ? val.toFixed(2) : '0';
      g.text(txt, cx + cell * 0.5, cy + cell * 0.5, 22, 'number', {
        color: isDiag ? P.white : isNonZero ? P.lightCyan : P.axis,
        a: intro * cellEnter * (isNonZero ? 0.95 : 0.45),
      });
    }
  }
  g.tex(`\\textcolor{${P.lightCyan}}{I - \\gamma P^{\\pi}}`, matX + matW * 0.5, matY + matH + 54, 30, 'formula', {
    color: P.lightCyan,
    a: intro * tKnowns,
  });

  // Multiply symbol
  const vecX = 755;
  const vecW = 128;
  g.dot(722, matY + matH * 0.5, 5, P.white, intro * tUnknowns * 0.9);

  // Unknown Vector V^\pi
  drawBracket(g, vecX - 12, matY - 8, matY + matH + 8, 'left', {color: P.gold, a: intro * tUnknowns, main: true});
  drawBracket(g, vecX + vecW + 12, matY - 8, matY + matH + 8, 'right', {color: P.gold, a: intro * tUnknowns, main: true});

  const solveSweep = ease((b.frame - 2106) / 210);
  for (let r = 0; r < N; r++) {
    const cy = matY + r * cell;
    const vEnter = tUnknowns * ease((b.frame - (820 + r * 34)) / 42);
    if (vEnter <= 0.01) continue;
    const rowSolved = clamp((solveSweep * N - r) * 1.4);
    const [aUnk, aSol] = crossfade(rowSolved);

    // Unsolved outlined gold cell -> Solved filled glowing gold cell
    g.rect([vecX + 6, cy + 6, vecW - 12, cell - 12], P.gold, 2.2, vEnter * aUnk, true, true, 6);
    g.gradRect([vecX + 6, cy + 6, vecW - 12, cell - 12], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 2.0,
      a: vEnter * aSol,
      glow: 10,
      main: true,
    });
    const labelTex = r < 4 ? `V^{\\pi}(${r})` : `V^{\\pi}(n\\!-\\!1)`;
    if (aUnk > 0.01) {
      g.tex(labelTex, vecX + vecW * 0.5, cy + cell * 0.5, 22, 'formula', {color: P.gold, a: vEnter * aUnk * (0.8 + 0.2 * tVals)});
    }
    if (aSol > 0.01) {
      g.tex(labelTex, vecX + vecW * 0.5, cy + cell * 0.5, 22, 'formula', {color: P.bg, a: vEnter * aSol});
    }
  }
  g.tex(`\\textcolor{${P.gold}}{V^{\\pi}}`, vecX + vecW * 0.5, matY + matH + 54, 30, 'formula', {
    color: P.gold,
    a: tUnknowns,
  });

  // Equals sign
  const rVecX = 975;
  const rVecW = 114;
  g.tex(`=`, 932, matY + matH * 0.5, 38, 'formula', {color: P.white, a: intro * tUnknowns});

  // Known Reward Vector R (visible subtly from tCoupled, brightening on tKnowns)
  const rFrameA = intro * (0.35 * tCoupled + 0.65 * tKnowns);
  drawBracket(g, rVecX - 12, matY - 8, matY + matH + 8, 'left', {color: P.green, a: rFrameA, main: true});
  drawBracket(g, rVecX + rVecW + 12, matY - 8, matY + matH + 8, 'right', {color: P.green, a: rFrameA, main: true});
  for (let r = 0; r < N; r++) {
    const cy = matY + r * cell;
    const rEnter = ease((b.frame - (740 + r * 30)) / 42);
    if (rEnter <= 0.01) continue;
    const ra = rEnter * (0.32 + 0.55 * tKnowns);
    g.gradRect([rVecX + 6, cy + 6, rVecW - 12, cell - 12], P.green, P.cyan, {
      dir: 'x',
      line: P.green,
      st: 1.6,
      a: ra,
      main: true,
    });
    g.text(S16_REWARDS[r].toFixed(1), rVecX + rVecW * 0.5, cy + cell * 0.5, 24, 'number', {
      color: P.bg,
      a: ra,
      weight: 700,
    });
  }
  g.tex(`\\textcolor{${P.green}}{R}`, rVecX + rVecW * 0.5, matY + matH + 54, 30, 'formula', {
    color: P.green,
    a: rFrameA,
  });

  // Gaussian Elimination Sweep Beam + Solved Bar Chart on Right (x = 1255 .. 1750)
  if (solveSweep > 0.01) {
    const beamY = mix(matY, matY + matH, solveSweep);
    const beamA = Math.sin(solveSweep * Math.PI);
    g.line([matX - 16, beamY, rVecX + rVecW + 24, beamY], P.gold, 3.2, beamA * 0.9, false, false, false, 14);
  }

  const solX = 1255;
  const solMaxW = 420;
  // Arrow from linear system to solved profile
  g.line([1135, matY + matH * 0.5, solX - 30, matY + matH * 0.5], P.gold, 2.8, tLinear * 0.9, true, false, false, 6);

  // Axis for solved V^\pi bars (faint guide appears at tCoupled, full at tLinear)
  g.line([solX, matY - 12, solX, matY + matH + 12], P.gloss, 2.0, intro * (0.28 * tCoupled + 0.6 * tLinear), false, true);
  for (let r = 0; r < N; r++) {
    const cy = matY + r * cell + cell * 0.5;
    const rowSolved = ease((b.frame - (2120 + r * 34)) / 48);
    if (rowSolved <= 0.01) continue;
    const bw = (S16_SOLVED[r] / 8.5) * solMaxW * rowSolved;
    g.gradRect([solX + 4, cy - 26, bw, 52], P.gold, P.cyan, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: rowSolved * 0.92,
      glow: 8 * tClosed,
      main: true,
    });
    g.text(S16_SOLVED[r].toFixed(1), solX + bw + 20, cy, 24, 'number', {
      color: P.gold,
      a: rowSolved,
      align: 'left',
    });
  }
  g.tex(`(I - \\gamma P^{\\pi})^{-1} R`, solX + 205, matY + matH + 54, 28, 'formula', {
    color: P.gold,
    a: tClosed,
    glow: 6,
  });
};

// ---------------------------------------------------------------------------
// s17: Bellman Optimality Equation — Max Over Action Transition Fans
// ---------------------------------------------------------------------------
const S17_ACTIONS = [
  {
    latex: 'a_1',
    color: P.cyan,
    color2: P.lightCyan,
    hubY: 295,
    score: 4.2,
    winner: false,
    succ: [
      {y: 235, p: 0.45, v: 3.8},
      {y: 295, p: 0.35, v: 4.6},
      {y: 355, p: 0.20, v: 4.4},
    ],
  },
  {
    latex: 'a_2',
    color: P.gold,
    color2: P.orange,
    hubY: 515,
    score: 7.8,
    winner: true,
    succ: [
      {y: 455, p: 0.25, v: 6.4},
      {y: 515, p: 0.55, v: 8.6},
      {y: 575, p: 0.20, v: 7.3},
    ],
  },
  {
    latex: 'a_3',
    color: P.purple,
    color2: P.magenta,
    hubY: 735,
    score: 5.4,
    winner: false,
    succ: [
      {y: 675, p: 0.30, v: 5.0},
      {y: 735, p: 0.40, v: 6.1},
      {y: 795, p: 0.30, v: 4.9},
    ],
  },
] as const;

const s17: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tExt = on(b, 'extend', 42);
  const tVstar = on(b, 'vstar', 48);
  const tImm = on(b, 'immR', 48);
  const tPick = on(b, 'focus', 54);
  const tFuture = on(b, 'future', 54);
  const tEq = on(b, 'optEq', 54);
  const tMax = on(b, 'maxA', 58);

  // Sparse top labels
  safeText(g, 'Bellman Optimality', 110, 84, 24, 'anchor', {color: P.gold, a: intro * tExt * 0.92, align: 'left'});
  safeText(g, 'Max Over Actions', 1810, 84, 24, 'anchor', {color: P.gold, a: tMax * 0.95, align: 'right'});

  // Hero Equation written cleanly at optEq=1956..2010 (stableFrames=[1320, 2340])
  if (tEq > 0) {
    g.tex(
      `\\textcolor{${P.gold}}{V^*(s)} = \\textcolor{${P.green}}{R(s)} + \\max_{a \\in A}\\, \\textcolor{${P.gold}}{\\gamma} \\sum_{s' \\in S} P_{sa}(s')\\, \\textcolor{${P.gold}}{V^*(s')}`,
      960,
      126,
      38,
      'formula',
      {color: P.white, a: intro, write: tEq, glow: 6},
    );
  }

  const rootX = 285;
  const rootY = 515;
  const hubX = 590;
  const succX = 1095;
  const barX0 = 1320;
  const maxBarW = 360;

  // Immediate reward R(s) column on far left
  const rH = 180;
  g.gradRect([125, rootY - rH * 0.5, 52, rH], P.green, P.cyan, {
    dir: 'y',
    line: P.green,
    st: 2.0,
    a: intro * (0.45 + 0.55 * tImm),
    glow: 10 * tImm,
    main: true,
  });
  g.tex(`R(s)`, 151, rootY + rH * 0.5 + 34, 28, 'formula', {color: P.green, a: intro * (0.5 + 0.5 * tImm)});
  g.line([184, rootY, rootX - 44, rootY], P.green, 2.4, intro * (0.45 + 0.55 * tImm), true, false);

  // Three Action Fans (a_1 cyan, a_2 gold [winner], a_3 purple)
  for (let ai = 0; ai < S17_ACTIONS.length; ai++) {
    const act = S17_ACTIONS[ai];
    const enter = ease((b.frame - (540 + ai * 70)) / 56);
    if (enter <= 0.01) continue;

    // Dim non-winning actions smoothly when maxA locks on
    const dim = act.winner ? 1 : mix(1, 0.28, tMax);
    const aFan = intro * enter * dim;

    // Edge s -> a_k
    g.bezier([rootX + 40, rootY], [rootX + 145, rootY], [hubX - 135, act.hubY], [hubX - 28, act.hubY], act.color, {
      st: act.winner ? 3.2 + 1.8 * tMax : 2.6,
      a: aFan * 0.94,
      t: enter,
      arrow: true,
      glow: act.winner ? 6 + 12 * tMax : 3,
      main: true,
    });

    // Action hub node a_k
    drawGlowDot(g, hubX, act.hubY, act.winner ? 19 + 4 * tMax : 16, act.color, {
      a: aFan,
      glow: act.winner ? 14 + 10 * tMax : 8,
      main: true,
    });
    g.tex(act.latex, hubX, act.hubY - 36, 26, 'formula', {color: act.color, a: aFan});

    // Transition probability fan a_k -> s'
    const fanGrow = tPick * ease((b.frame - (960 + ai * 64)) / 52);
    if (fanGrow > 0.01) {
      for (let si = 0; si < act.succ.length; si++) {
        const sc = act.succ[si];
        g.bezier(
          [hubX + 20, act.hubY],
          [hubX + 150, act.hubY],
          [succX - 150, sc.y],
          [succX - 18, sc.y],
          act.color,
          {
            st: 1.5 + sc.p * 8.5,
            a: aFan * fanGrow * (0.45 + sc.p * 0.9),
            t: fanGrow,
            arrow: true,
            glow: act.winner ? 6 * tMax : 0,
            main: true,
          },
        );
        // Successor dot & compact V*(s') mini-bar
        drawGlowDot(g, succX, sc.y, 8.5, P.gold, {a: aFan * fanGrow, glow: act.winner ? 10 : 4});
        const miniW = (sc.v / 9.5) * 145 * tFuture;
        if (miniW > 2) {
          g.gradRect([succX + 18, sc.y - 10, miniW, 20], P.gold, act.color, {
            dir: 'x',
            line: P.gold,
            st: 1.0,
            a: aFan * tFuture * 0.86,
            main: true,
          });
        }
      }
    }

    // Action expected value summary bar on right
    const sumGrow = tFuture * ease((b.frame - (1550 + ai * 48)) / 52);
    if (sumGrow > 0.01) {
      const bw = (act.score / 8.6) * maxBarW * sumGrow;
      g.gradRect([barX0, act.hubY - 26, bw, 52], act.color, act.color2, {
        dir: 'x',
        line: act.winner ? P.white : act.color,
        st: act.winner ? 2.4 : 1.5,
        a: aFan * sumGrow * 0.92,
        glow: act.winner ? 10 + 10 * tMax : 0,
        main: true,
      });
      g.text(act.score.toFixed(1), barX0 + bw + 18, act.hubY, 26, 'number', {
        color: act.winner ? P.gold : act.color,
        a: aFan * sumGrow,
        align: 'left',
        weight: act.winner ? 700 : 400,
      });
    }
  }

  // Max spotlight arc & winner highlight at maxA (2166)
  if (tMax > 0) {
    // Crisp golden bracket framing the three candidate scores
    drawBracket(g, barX0 - 22, 250, 780, 'left', {color: P.gold, st: 2.6, a: tMax * 0.85, hook: 16, glow: 8});
    g.tex(`\\max_{a}`, barX0 - 66, 515, 28, 'formula', {color: P.gold, a: tMax, glow: 8});

    // Winning backup wave gliding from a_2 back into root state s
    const backT = ease((b.frame - 2200) / 180);
    if (backT > 0.01 && backT < 0.99) {
      const bx = mix(hubX - 24, rootX + 42, backT);
      drawGlowDot(g, bx, rootY, 10, P.gold, {a: Math.sin(backT * Math.PI), glow: 18});
    }
  }

  // Column labels
  g.tex(`V^*(s')`, succX + 86, 200, 26, 'formula', {color: P.gold, a: tFuture * 0.9});
  g.tex(`\\mathbb{E}[V^*(s')\\mid s,a]`, barX0 + 185, 200, 26, 'formula', {color: P.white, a: tFuture * 0.9});

  // Root state s (drawn on top)
  drawStateNode(g, rootX, rootY, 40, P.gold, intro * (0.65 + 0.35 * tVstar), {
    glow: 12 + 12 * tMax,
    fillAlpha: 0.25,
    st: 3.4,
    main: true,
  });
  g.tex(`s`, rootX, rootY, 36, 'formula', {color: P.white, a: intro});
  g.tex(`\\textcolor{${P.gold}}{V^*(s)}`, rootX, rootY + 74, 30, 'formula', {
    color: P.gold,
    a: intro * (0.4 + 0.6 * tVstar),
  });
};

// ---------------------------------------------------------------------------
// s18: QUESTION #1 (kind="question", holdFrames=180)
// Pure geometric collision tension between \pi^{(1)} (s=1) and \pi^{(15)} (s=15)
// CRITICAL: Keep (880..1040, 770..885) SPOTLESS PURE BLACK for the 180f gold timer arc!
// All artwork strictly above y = 745!
// ---------------------------------------------------------------------------
const s18: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tVstar = on(b, 'vstar', 42);
  const tCell1 = on(b, 'cell1', 48);
  const tCell15 = on(b, 'cell15', 48);
  const tStrat1 = on(b, 'focus', 64);
  const tStrat15 = on(b, 'strat15', 64);
  const tWhy = on(b, 'whyUniv', 58);
  const tPistar = on(b, 'pistar', 54);
  const tEvery = on(b, 'everyS', 54);

  // Sparse top framing labels (NO text question sentence!)
  safeText(g, 'Any Initial State', 120, 88, 26, 'anchor', {color: P.gloss, a: intro * tVstar * 0.92, align: 'left'});
  safeText(g, 'Universal Policy', 1735, 88, 26, 'anchor', {color: P.gold, a: tPistar * 0.95, align: 'right'});
  g.tex(`\\pi^*`, 1785, 88, 30, 'formula', {color: P.gold, a: tPistar * 0.95});

  // 15-cell horizontal MDP tape strictly at y = 595 .. 685 (100% above y = 750!)
  const nCells = 15;
  const tapeX0 = 165;
  const tapeW = 1590;
  const cellW = tapeW / nCells; // 106px
  const tapeY = 596;
  const tapeH = 88;
  const cell1Cx = tapeX0 + cellW * 0.5;
  const cell15Cx = tapeX0 + (nCells - 0.5) * cellW;

  for (let i = 0; i < nCells; i++) {
    const cx = tapeX0 + i * cellW;
    const cellEnter = ease((b.frame - (40 + i * 14)) / 36);
    if (cellEnter <= 0.01) continue;
    const isOne = i === 0;
    const isFifteen = i === nCells - 1;
    const isGoal = i === 7; // central target cell

    if (isOne) {
      g.gradRect([cx + 3, tapeY, cellW - 6, tapeH], P.cyan, P.blue, {
        dir: 'y',
        line: P.cyan,
        st: 2.6,
        a: intro * cellEnter * (0.35 + 0.65 * tCell1),
        glow: 14 * tCell1,
        main: true,
      });
    } else if (isFifteen) {
      g.gradRect([cx + 3, tapeY, cellW - 6, tapeH], P.coral, P.orange, {
        dir: 'y',
        line: P.coral,
        st: 2.6,
        a: intro * cellEnter * (0.35 + 0.65 * tCell15),
        glow: 14 * tCell15,
        main: true,
      });
    } else if (isGoal) {
      g.rect([cx + 3, tapeY, cellW - 6, tapeH], P.gold, 2.2, intro * cellEnter * (0.4 + 0.45 * tWhy), true, false, 8 * tWhy);
    } else {
      g.rect([cx + 3, tapeY, cellW - 6, tapeH], P.gloss, 1.5, intro * cellEnter * 0.52, true);
    }

    // Subtle cell numbers (1, 5, 8, 11, 15) inside the cells
    if (i === 0 || i === 4 || i === 7 || i === 10 || i === 14) {
      g.text(String(i + 1), cx + cellW * 0.5, tapeY + tapeH * 0.5, 24, 'number', {
        color: isOne || isFifteen ? P.bg : isGoal ? P.gold : P.gloss,
        a: intro * cellEnter * 0.92,
        weight: isOne || isFifteen ? 700 : 400,
      });
    }
  }

  // Start state markers far left (x=218) and far right (x=1702) at y=720 (well clear of (880..1040, 770..885)!)
  if (tCell1 > 0) {
    drawGlowDot(g, cell1Cx, tapeY - 18, 9, P.cyan, {a: tCell1, glow: 14});
    g.tex(`\\textcolor{${P.cyan}}{s = 1}`, cell1Cx, 720, 28, 'formula', {color: P.cyan, a: tCell1});
  }
  if (tCell15 > 0) {
    drawGlowDot(g, cell15Cx, tapeY - 18, 9, P.coral, {a: tCell15, glow: 14});
    g.tex(`\\textcolor{${P.coral}}{s = 15}`, cell15Cx, 720, 28, 'formula', {color: P.coral, a: tCell15});
  }

  // Cyan Strategy Cloud \pi^{(1)} blooming from cell 1 upward & rightward into the collision zone
  if (tStrat1 > 0) {
    const cyanArcs: ReadonlyArray<[number, number, number, number]> = [
      [420, 200, 820, 268],
      [455, 255, 920, 305],
      [485, 310, 880, 336],
      [500, 415, 895, 422],
      [460, 465, 960, 455],
      [390, 512, 850, 498],
      [540, 225, 1080, 295],
    ];
    for (let k = 0; k < cyanArcs.length; k++) {
      const [cx1, cy1, ex, ey] = cyanArcs[k];
      const grow = ease((b.frame - (972 + k * 24)) / 65);
      if (grow <= 0.01) continue;
      g.bezier(
        [cell1Cx + 12, tapeY - 16],
        [cx1, cy1],
        [(cx1 + ex) * 0.5, cy1 + 22],
        [ex, ey],
        k % 2 === 0 ? P.cyan : P.lightCyan,
        {st: k === 2 ? 3.2 : 2.2, a: intro * grow * (k === 2 ? 0.85 : 0.55), t: grow, arrow: true, glow: 6, main: k < 4},
      );
    }
    g.tex(`\\textcolor{${P.cyan}}{\\pi^{(1)}}`, 425, 195, 42, 'formula', {color: P.cyan, a: tStrat1, glow: 8});
  }

  // Coral Strategy Cloud \pi^{(15)} blooming from cell 15 upward & leftward into the collision zone
  if (tStrat15 > 0) {
    const coralArcs: ReadonlyArray<[number, number, number, number]> = [
      [1500, 200, 1100, 268],
      [1465, 255, 1000, 305],
      [1435, 310, 1040, 336],
      [1420, 415, 1025, 422],
      [1460, 465, 960, 455],
      [1530, 512, 1070, 498],
      [1380, 225, 840, 295],
    ];
    for (let k = 0; k < coralArcs.length; k++) {
      const [cx1, cy1, ex, ey] = coralArcs[k];
      const grow = ease((b.frame - (1320 + k * 22)) / 62);
      if (grow <= 0.01) continue;
      g.bezier(
        [cell15Cx - 12, tapeY - 16],
        [cx1, cy1],
        [(cx1 + ex) * 0.5, cy1 + 22],
        [ex, ey],
        k % 2 === 0 ? P.coral : P.orange,
        {st: k === 2 ? 3.2 : 2.2, a: intro * grow * (k === 2 ? 0.85 : 0.55), t: grow, arrow: true, glow: 6, main: k < 4},
      );
    }
    g.tex(`\\textcolor{${P.coral}}{\\pi^{(15)}}`, 1495, 195, 42, 'formula', {color: P.coral, a: tStrat15, glow: 8});
  }

  // Central Geometric Tension Zone around (960, 368) — pure visual suspense (no text question)
  if (tWhy > 0) {
    const haloR = mix(86, 124, tWhy);
    drawRing(g, 960, 368, haloR, P.gold, {st: 3.0, a: tWhy * 0.88, glow: 14, main: true});
    drawRing(g, 960, 368, haloR + 22, P.gold, {st: 1.5, a: tPistar * 0.42, glow: 6});

    // Opposing cyan/coral mini-vectors locked inside the tension zone (clear of central \pi^*)
    const offsets: ReadonlyArray<[number, number]> = [
      [-66, -54],
      [66, -54],
      [-70, 56],
      [70, 56],
    ];
    for (const [ox, oy] of offsets) {
      g.line([960 + ox - 18, 368 + oy - 6, 960 + ox + 18, 368 + oy - 6], P.cyan, 2.2, tWhy * 0.72, true, false);
      g.line([960 + ox + 18, 368 + oy + 8, 960 + ox - 18, 368 + oy + 8], P.coral, 2.2, tWhy * 0.72, true, false);
    }

    // Glowing \pi^* emblem at center of the tension halo (100% unobstructed)
    g.tex(`\\textcolor{${P.gold}}{\\pi^*}`, 960, 368, 58, 'formula', {
      color: P.gold,
      a: tPistar,
      glow: 14,
    });
  }

  // Subtle upward connection arrows from interior cells toward the universal halo at everyS
  if (tEvery > 0) {
    for (let i = 2; i <= 12; i += 2) {
      const cx = tapeX0 + (i + 0.5) * cellW;
      g.line([cx, tapeY - 12, cx, tapeY - 46], P.gold, 1.8, tEvery * 0.48, true, false, false);
    }
  }
};

// ---------------------------------------------------------------------------
// s19: Greedy Extraction & Universal Optimality — Unified Gold Field + Envelope
// ---------------------------------------------------------------------------
const S19_GRID_VALS = [
  [3.4, 4.6, 5.9, 7.3, 8.8],
  [2.9, 4.2, 5.6, 7.1, 8.5],
  [2.3, 3.6, 5.0, 6.4, 7.6],
  [1.8, 3.0, 4.3, 5.6, 6.7],
] as const;

// Optimal greedy direction [dx, dy] per cell pointing toward top-right goal (0, 4)
const S19_GOLD_DIRS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[1, 0], [1, 0], [1, 0], [1, 0], [0, 0]],
  [[1, -0.4], [1, -0.4], [1, -0.45], [0.9, -0.6], [0, -1]],
  [[0.85, -0.55], [0.9, -0.5], [0.9, -0.5], [0.75, -0.7], [0, -1]],
  [[0.75, -0.65], [0.8, -0.6], [0.8, -0.6], [0.65, -0.78], [0, -1]],
];

const s19: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tMarkov = on(b, 'markov', 42);
  const tGreedy = on(b, 'greedy', 48);
  const tDefPi = on(b, 'defPi', 48);
  const tArgmax = on(b, 'argmax', 48);
  const tFocus = on(b, 'focus', 52);
  const tCurr = on(b, 'onlyCurr', 52);
  const tActG = on(b, 'actGreedy', 58);
  const tGuar = on(b, 'eqGuar', 58);
  const tSimul = on(b, 'simul', 52);

  // Sparse top-left / top-right labels
  safeText(g, 'Greedy Extraction', 110, 76, 23, 'anchor', {color: P.gold, a: intro * tGreedy * 0.92, align: 'left'});
  safeText(g, 'Universal Optimality', 1810, 76, 23, 'anchor', {color: P.gold, a: tGuar * 0.95, align: 'right'});

  // Top Hero Equation with strict phaseSwap (defPi=432..480, eqGuar=1722..1780; stableFrames=[1220, 2120])
  const [eq1Out, eq2In] = phaseSwap(tGuar);
  if (tDefPi > 0 && eq1Out > 0) {
    g.tex(
      `\\textcolor{${P.gold}}{\\pi^*(s)} = \\arg\\max_{a \\in A} \\sum_{s' \\in S} P_{sa}(s')\\, \\textcolor{${P.gold}}{V^*(s')}`,
      960,
      126,
      36,
      'formula',
      {color: P.white, a: eq1Out, write: tDefPi, glow: 5},
    );
  }
  if (eq2In > 0) {
    g.tex(
      `\\textcolor{${P.gold}}{\\pi^*(s)} = \\arg\\max_{a \\in A} \\sum_{s' \\in S} P_{sa}(s')\\, V^*(s'), \\quad \\textcolor{${P.gold}}{V^{\\pi^*}(s)} = \\textcolor{${P.gold}}{V^*(s)} \\ge \\textcolor{${P.cyan}}{V^{\\pi}(s)}`,
      960,
      126,
      31,
      'formula',
      {color: P.white, a: eq2In, glow: 6},
    );
  }

  // Left Panel: 5 x 4 State Space Grid transforming from conflicting clouds to Unified Gold Vector Field \pi^*
  const gx0 = 115;
  const gy0 = 235;
  const cols = 5;
  const rows = 4;
  const cw = 166;
  const ch = 132;
  const unifyT = clamp(0.45 * tArgmax + 0.55 * tActG);
  const [aConflict, aGold] = crossfade(unifyT);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = gx0 + c * cw;
      const cy = gy0 + r * ch;
      const midX = cx + cw * 0.5;
      const midY = cy + ch * 0.5;
      const val = S19_GRID_VALS[r][c];
      const norm = (val - 1.5) / 7.5;
      const isGoal = r === 0 && c === 4;

      // V*(s) subtle value heatmap fill
      g.data([cx + 4, cy + 4, cw - 8, ch - 8], isGoal ? P.gold : P.blue, intro * (0.12 + 0.34 * norm * tFocus));
      g.rect([cx + 4, cy + 4, cw - 8, ch - 8], isGoal ? P.gold : P.axis, isGoal ? 2.4 : 1.3, intro * (isGoal ? 0.95 : 0.6), true);

      // Compact V*(s) value readout in top-right corner of cell
      g.text(val.toFixed(1), cx + cw - 16, cy + 24, 20, 'number', {
        color: isGoal ? P.gold : P.gloss,
        a: intro * (0.45 + 0.5 * tFocus),
        align: 'right',
      });

      if (isGoal) {
        drawGlowDot(g, midX, midY + 8, 16, P.gold, {a: intro, glow: 16});
        g.tex(`V^*`, midX, midY + 8, 22, 'formula', {color: P.bg, a: intro});
      } else {
        // Early conflicting tentative arrows (cyan vs coral) fading out smoothly
        if (aConflict > 0.01) {
          g.line([midX - 24, midY + 12, midX + 24, midY - 4], P.cyan, 2.4, intro * aConflict * 0.72, true, false);
          g.line([midX + 22, midY + 18, midX - 22, midY + 4], P.coral, 2.4, intro * aConflict * 0.68, true, false);
        }
        // Unified Gold optimal policy vector \pi^*(s)
        if (aGold > 0.01) {
          const [dx, dy] = S19_GOLD_DIRS[r][c];
          const len = Math.hypot(dx, dy) || 1;
          const ux = (dx / len) * 34;
          const uy = (dy / len) * 34;
          g.line([midX - ux * 0.65, midY + 10 - uy * 0.65, midX + ux, midY + 10 + uy], P.gold, 3.2, intro * aGold * 0.96, true, false, false, 8);
        }
      }
    }
  }

  // Markov property highlight at cell (r=2, c=2): two different histories dissolve into same optimal outgoing arrow!
  if (tCurr > 0) {
    const fx = gx0 + 2.5 * cw;
    const fy = gy0 + 2.5 * ch + 10;
    const markovFade = tCurr * (1 - 0.35 * tSimul);
    drawRing(g, fx, fy, 48, P.lightCyan, {st: 2.6, a: markovFade * 0.9, glow: 12});
    // History path from s=1 (bottom-left) and s=15 (bottom-right) arriving at current state s
    g.bezier([gx0 + 40, gy0 + 3.6 * ch], [gx0 + 180, gy0 + 3.6 * ch], [fx - 120, fy + 40], [fx - 38, fy + 16], P.cyan, {
      st: 2.2,
      a: markovFade * 0.62,
      dashed: true,
      arrow: true,
    });
    g.bezier([gx0 + 4.6 * cw, gy0 + 3.6 * ch], [gx0 + 3.8 * cw, gy0 + 3.6 * ch], [fx + 120, fy + 40], [fx + 38, fy + 16], P.coral, {
      st: 2.2,
      a: markovFade * 0.62,
      dashed: true,
      arrow: true,
    });
    g.tex(`s`, fx - 54, fy - 34, 24, 'formula', {color: P.lightCyan, a: markovFade});
  }

  // Divider
  drawSubtleDivider(g, 1020, 225, 800, intro * 0.7);

  // Right Panel: Pointwise Envelope Verification Plot (V^{\pi^*}(s) === V^*(s) >= V^\pi(s))
  const ax = createAxes2D({
    x0: 1125,
    y0: 760,
    x1: 1805,
    y1: 265,
    xRange: [0, 15],
    yRange: [0, 10],
  });
  drawAxes2D(g, ax, {
    a: intro * (0.4 + 0.6 * tMarkov),
    xTicks: [1, 5, 10, 15],
    yTicks: [0, 5, 10],
    gridAlpha: 0.14,
    main: true,
  });
  g.tex(`s`, ax.x1 + 26, ax.y0 + 2, 26, 'formula', {color: P.white, a: intro * 0.9});
  g.tex(`V(s)`, ax.x0 - 18, ax.y1 - 24, 26, 'formula', {color: P.gold, a: intro * 0.9});

  const c1 = (x: number) => 2.2 + 4.8 * Math.exp(-((x - 3.5) ** 2) / 18) + 1.1 * Math.exp(-((x - 12) ** 2) / 22);
  const c2 = (x: number) => 2.4 + 5.6 * Math.exp(-((x - 8.2) ** 2) / 16) + 0.8 * Math.exp(-((x - 2) ** 2) / 18);
  const c3 = (x: number) => 2.1 + 5.9 * Math.exp(-((x - 13.0) ** 2) / 15) + 1.2 * Math.exp(-((x - 6) ** 2) / 24);
  const cOpt = (x: number) => Math.max(c1(x), c2(x), c3(x)) + 0.35;

  drawCurve2D(g, ax, c1, {color: P.blue, st: 2.5, a: intro * 0.65, t: tFocus, glow: 3});
  drawCurve2D(g, ax, c2, {color: P.cyan, st: 2.5, a: intro * 0.68, t: tFocus, glow: 3});
  drawCurve2D(g, ax, c3, {color: P.purple, st: 2.5, a: intro * 0.65, t: tFocus, glow: 3});

  // Upper envelope V^*(s) dashed reference + luminous V^{\pi^*}(s) sweeping onto exact coincidence!
  drawCurve2D(g, ax, cOpt, {color: P.gold, st: 2.2, a: tActG * 0.52, t: tActG, dashed: true});
  if (tGuar > 0) {
    drawCurve2D(g, ax, cOpt, {color: P.gold, st: 4.8, a: 0.98, t: tGuar, glow: 14, main: true});
    const touchXs = [1, 4, 8, 12, 15];
    for (let i = 0; i < touchXs.length; i++) {
      const tx = touchXs[i];
      const dotA = ease((b.frame - (1760 + i * 42)) / 36);
      if (dotA > 0.01) {
        drawGlowDot(g, ax.px(tx), ax.py(cOpt(tx)), 6.5, P.gold, {a: dotA, glow: 12});
      }
    }
    g.tex(`\\textcolor{${P.gold}}{V^{\\pi^*}(s) = V^*(s)}`, ax.px(8.5), ax.py(9.2), 28, 'formula', {
      color: P.gold,
      a: tGuar,
      glow: 6,
    });
    g.tex(`\\textcolor{${P.cyan}}{V^{\\pi}(s)}`, ax.px(11.8), ax.py(3.0), 26, 'formula', {
      color: P.cyan,
      a: tFocus * 0.9,
    });
  }
};

// ---------------------------------------------------------------------------
// s20: Linear Plane vs. 3D Polyhedral Nonlinear Max & Fixed-Point Iteration
// ---------------------------------------------------------------------------
function s20MaxSurf(u: number, v: number): number {
  const p1 = 0.55 + 0.55 * u - 0.25 * v;
  const p2 = 0.55 - 0.50 * u - 0.28 * v;
  const p3 = 0.58 + 0.05 * u + 0.62 * v;
  return Math.max(p1, p2, p3);
}

const s20: Draw = (g, b) => {
  const intro = b.intro(0.6);
  const tIdent = on(b, 'identical', 42);
  const tLinear = on(b, 'linear', 48);
  const tMaxOp = on(b, 'maxOp', 48);
  const tNonlin = on(b, 'nonlinear', 48);
  const tNoInv = on(b, 'focus', 52);
  const tIter = on(b, 'iterDP', 58);
  const tFixed = on(b, 'fixedPt', 54);
  const tViPi = on(b, 'viPi', 52);

  // Top comparison equations (maxOp=768..816; stableFrames=[1220, 2120])
  g.tex(
    `\\textcolor{${P.cyan}}{V^{\\pi}} = (I - \\gamma P^{\\pi})^{-1} R`,
    475,
    108,
    34,
    'formula',
    {color: P.white, a: intro * (0.35 + 0.65 * tIdent)},
  );
  if (tMaxOp > 0) {
    g.tex(`\\textcolor{${P.gold}}{V^*} = \\max_{a \\in A} \\big(R + \\gamma P_a \\textcolor{${P.gold}}{V^*}\\big)`, 1430, 108, 34, 'formula', {color: P.white, a: intro, write: tMaxOp, glow: 6});
  }

  // Center subtle divider
  drawSubtleDivider(g, 955, 190, 825, intro * 0.72);

  // Smooth monotonic 3D camera yaw settling by frame 1700 (0 static shimmer)
  const orbit = ease(b.frame / 1680);
  const yaw = mix(-0.72, -0.54, orbit);

  // ---- LEFT 3D STAGE: Smooth Linear Plane (One-Shot Direct Matrix Inverse) ----
  const camL = makeCam3D({
    yaw,
    pitch: 0.40,
    dist: 5.2,
    cx: 470,
    cy: 475,
    scale: 780,
    target: [0, 0, 0.75],
  });

  drawGrid3D(g, camL, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.725,
    stepY: 0.725,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.28,
    borderAlpha: intro * 0.72,
    main: true,
  });
  drawAxes3D(g, camL, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.9],
    origin: [-1.45, -1.45, 0],
    ticks: 3,
    color: P.gloss,
    a: intro * 0.82,
    main: true,
  });

  drawSurface3D(g, camL, (u, v) => 0.68 + 0.24 * u + 0.18 * v, [-1.35, 1.35], [-1.35, 1.35], {
    nu: 16,
    nv: 16,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: intro * 0.62,
    shadeStrength: 0.42,
    main: true,
  });

  // Straight direct linear solver ray hitting V^\pi cleanly
  if (tLinear > 0) {
    const pStart = camL.project([-1.25, -1.1, 1.85]);
    const pHit = camL.project([0.15, 0.1, 0.68 + 0.24 * 0.15 + 0.18 * 0.1]);
    if (pStart.visible && pHit.visible) {
      const rx = mix(pStart.x, pHit.x, tLinear);
      const ry = mix(pStart.y, pHit.y, tLinear);
      g.line([pStart.x, pStart.y, rx, ry], P.lightCyan, 3.2, tLinear * 0.94, true, false, false, 10);
      if (tLinear > 0.85) {
        const da = ease((tLinear - 0.85) / 0.15);
        drawGlowDot(g, pHit.x, pHit.y, 9, P.cyan, {a: da, glow: 16});
        g.tex(`V^{\\pi}`, pHit.x + 36, pHit.y - 24, 28, 'formula', {color: P.cyan, a: da});
      }
    }
  }
  safeText(g, 'Linear Solve', 470, 816, 25, 'anchor', {color: P.cyan, a: intro * (0.45 + 0.55 * tLinear)});

  // ---- RIGHT 3D STAGE: Nonlinear Polyhedral Kinked Max Surface + Fixed-Point Iteration ----
  const camR = makeCam3D({
    yaw,
    pitch: 0.40,
    dist: 5.2,
    cx: 1435,
    cy: 475,
    scale: 780,
    target: [0, 0, 0.75],
  });

  drawGrid3D(g, camR, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    z: 0,
    stepX: 0.725,
    stepY: 0.725,
    color: P.purple,
    borderColor: P.gold,
    a: intro * 0.28,
    borderAlpha: intro * 0.72,
    main: true,
  });
  drawAxes3D(g, camR, {
    xRange: [-1.45, 1.45],
    yRange: [-1.45, 1.45],
    zRange: [0, 1.9],
    origin: [-1.45, -1.45, 0],
    ticks: 3,
    color: P.gloss,
    a: intro * 0.82,
    main: true,
  });

  // Polyhedral piecewise-linear upper envelope surface
  const surfGrow = clamp(0.35 + 0.65 * tMaxOp);
  drawSurface3D(g, camR, (u, v) => s20MaxSurf(u, v) * surfGrow, [-1.35, 1.35], [-1.35, 1.35], {
    nu: 20,
    nv: 20,
    color: P.gold,
    color2: P.purple,
    wireColor: P.gold,
    wireSt: 0.7,
    a: intro * (0.38 + 0.36 * tMaxOp),
    shadeStrength: 0.52,
    main: true,
  });

  // Crisp glowing kink ridge seams along the 3 polyhedral creases
  if (tNonlin > 0) {
    const ridge1: Vec3[] = [];
    const ridge2: Vec3[] = [];
    const ridge3: Vec3[] = [];
    for (let k = 0; k <= 24; k++) {
      const f = k / 24;
      // Seam p1 = p2 => u = 0, v <= 0.03
      const v1 = mix(-1.35, 0.02, f);
      ridge1.push([0, v1, s20MaxSurf(0, v1) + 0.025]);
      // Seam p1 = p3 => 0.50 u - 0.87 v = 0.03 -> u > 0
      const u2 = mix(0, 1.35, f);
      const v2 = (0.50 * u2 - 0.03) / 0.87;
      if (v2 <= 1.35) ridge2.push([u2, v2, s20MaxSurf(u2, v2) + 0.025]);
      // Seam p2 = p3 => -0.55 u - 0.90 v = 0.03 -> u < 0
      const u3 = mix(0, -1.35, f);
      const v3 = (-0.55 * u3 - 0.03) / 0.90;
      if (v3 <= 1.35) ridge3.push([u3, v3, s20MaxSurf(u3, v3) + 0.025]);
    }
    drawCurve3D(g, camR, ridge1, P.coral, {st: 3.4, a: tNonlin * 0.95, glow: 10});
    drawCurve3D(g, camR, ridge2, P.coral, {st: 3.4, a: tNonlin * 0.95, glow: 10});
    drawCurve3D(g, camR, ridge3, P.coral, {st: 3.4, a: tNonlin * 0.95, glow: 10});
  }

  // Refracted direct-inverse ray bouncing off the nonlinear kink (fade softly once iterative DP takes over)
  if (tNoInv > 0) {
    const refractA = tNoInv * (1 - 0.65 * tFixed);
    const pIn = camR.project([-1.15, -1.1, 1.85]);
    const pKink = camR.project([0.0, -0.55, s20MaxSurf(0.0, -0.55) + 0.03]);
    const pDefl = camR.project([1.05, -0.95, 1.65]);
    if (pIn.visible && pKink.visible && pDefl.visible) {
      g.line([pIn.x, pIn.y, pKink.x, pKink.y], P.cyan, 2.8, refractA * 0.88, true, false);
      g.line([pKink.x, pKink.y, pDefl.x, pDefl.y], P.coral, 2.6, refractA * 0.92, true, false, true, 8);
      drawGlowDot(g, pKink.x, pKink.y, 7.5, P.coral, {a: refractA, glow: 14});
    }
  }

  // Iterative Dynamic Programming Spiral Contraction Trajectory -> Unique Fixed Point V*
  if (tIter > 0) {
    const spiralT = ease((b.frame - 1476) / 360);
    const spiralPts: Vec3[] = [];
    const nPts = 64;
    for (let k = 0; k <= nPts; k++) {
      const f = (k / nPts) * spiralT;
      const r = 1.25 * Math.pow(0.14, f);
      const ang = -2.4 + f * 6.8;
      const u = r * Math.cos(ang);
      const v = r * Math.sin(ang);
      spiralPts.push([u, v, s20MaxSurf(u, v) + 0.055]);
    }
    drawCurve3D(g, camR, spiralPts, P.gold, {st: 4.2, a: tIter * 0.98, glow: 14, main: true});

    // Discrete iteration steps V^(0), V^(1), V^(2), ... along the contraction path
    const stepFracs = [0.0, 0.24, 0.48, 0.72, 0.92];
    for (let si = 0; si < stepFracs.length; si++) {
      const sf = stepFracs[si];
      if (spiralT < sf) continue;
      const r = 1.25 * Math.pow(0.14, sf);
      const ang = -2.4 + sf * 6.8;
      const u = r * Math.cos(ang);
      const v = r * Math.sin(ang);
      const pr = camR.project([u, v, s20MaxSurf(u, v) + 0.06]);
      if (pr.visible) {
        drawGlowDot(g, pr.x, pr.y, 6.2, P.lightCyan, {a: tIter * 0.95, glow: 10});
      }
    }

    // Unique Fixed Point V* glowing at the polyhedral vertex (0, 0, s20MaxSurf(0,0))
    if (tFixed > 0) {
      const fp = camR.project([0, 0, s20MaxSurf(0, 0) + 0.07]);
      if (fp.visible) {
        drawRing(g, fp.x, fp.y, 18, P.gold, {st: 2.8, a: tFixed, glow: 14});
        drawGlowDot(g, fp.x, fp.y, 9.5, P.gold, {a: tFixed, glow: 20});
        g.line([fp.x, fp.y - 22, fp.x, fp.y - 108], P.gold, 2.0, tFixed * 0.8, false, false, true);
        g.tex(`\\textcolor{${P.gold}}{V^*}`, fp.x, fp.y - 134, 34, 'formula', {
          color: P.gold,
          a: tFixed,
          glow: 10,
        });
      }
    }
  }

  // Right bottom labels transitioning cleanly to Act 3 pillars
  const [aNonlinLbl, aPillarsLbl] = phaseSwap(tViPi);
  if (aNonlinLbl > 0) {
    safeText(g, 'Nonlinear Max', 1435, 816, 25, 'anchor', {color: P.coral, a: tNonlin * aNonlinLbl * 0.95});
  }
  if (aPillarsLbl > 0) {
    safeText(g, 'Value Iteration', 1240, 816, 25, 'anchor', {color: P.gold, a: aPillarsLbl * 0.96});
    safeText(g, 'Policy Iteration', 1625, 816, 25, 'anchor', {color: P.cyan, a: aPillarsLbl * 0.96});
  }
};

const scenes: Record<string, Draw> = {
  s11,
  s12,
  s13,
  s14,
  s15,
  s16,
  s17,
  s18,
  s19,
  s20,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
