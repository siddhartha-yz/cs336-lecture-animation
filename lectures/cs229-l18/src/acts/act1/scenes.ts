// Stanford CS229 Spring 2026 — Lecture 18 (Series Finale), Act 1:
// Policy Gradient Intuition, Zero-Score Lemma & Causality Proof (True 3B1B v4 Gold Standard)
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {PAPER_INK} from '../../paper-texture';
import {
  on,
  onAt,
  phaseSwap,
  crossfade,
  createAxes2D,
  drawAxes2D,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  drawCross,
  safeText,
} from '../../kit';
import {
  makeCam3D,
  drawGrid3D,
  drawAxes3D,
  drawSurface3D,
  drawCurve3D,
  type Vec3,
} from '../../cinema3d';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Shared Pure-Vector Geometric Primitives (100% PALETTE compliant)
// ---------------------------------------------------------------------------

function drawDashedRing(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 1.8, a = 1, glow = 0, segs = 40, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([x + Math.cos(th) * r, y + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, true, glow);
}

function drawArc(
  g: Stage,
  x: number,
  y: number,
  r: number,
  a0: number,
  a1: number,
  color: string,
  {st = 2.6, a = 1, glow = 0, segs = 28, main = false, dashed = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.4 || Math.abs(a1 - a0) < 1e-4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(a0, a1, i / segs);
    pts.push([x + Math.cos(th) * r, y + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

function drawCheck(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 10, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.4) return;
  g.path(
    [
      [x - r * 0.46, y + r * 0.02],
      [x - r * 0.12, y + r * 0.36],
      [x + r * 0.50, y - r * 0.34],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
}

function drawPadlock(
  g: Stage,
  x: number,
  y: number,
  s: number,
  color: string,
  a: number,
): void {
  if (a <= 0.01) return;
  const w = 22 * s;
  const h = 17 * s;
  // Curved shackle arch
  g.bezier(
    [x - w * 0.32, y - h * 0.1],
    [x - w * 0.32, y - h * 0.92],
    [x + w * 0.32, y - h * 0.92],
    [x + w * 0.32, y - h * 0.1],
    color,
    {st: 2.2 * s, a, main: false},
  );
  // Crisp geometric body
  g.rect([x - w * 0.5, y - h * 0.1, w, h], color, 2.0 * s, a, false);
  g.dot(x, y + h * 0.36, 2.3 * s, color, a, false);
}

function drawArrowHead(
  g: Stage,
  x: number,
  y: number,
  angle: number,
  len: number,
  color: string,
  a: number,
  st = 2.6,
  glow = 0,
): void {
  if (a <= 0.01) return;
  const spread = 0.46;
  const x1 = x - len * Math.cos(angle - spread);
  const y1 = y - len * Math.sin(angle - spread);
  const x2 = x - len * Math.cos(angle + spread);
  const y2 = y - len * Math.sin(angle + spread);
  g.path([[x1, y1], [x, y], [x2, y2]], color, st, a, false, false, glow);
}

function gaussian(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

// ---------------------------------------------------------------------------
// Scene 01: Quarter Finale Roadmap (Three Converging Energy Rails)
// ---------------------------------------------------------------------------
function s01QuarterFinaleRoadmap(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tGoals = on(b, 'goals', 44);
  const tG1 = on(b, 'goal1', 42);
  const tFocus = on(b, 'focus', 44);
  const tG2 = on(b, 'goal2', 42);
  const tPpo = on(b, 'ppo', 38);
  const tCispo = on(b, 'cispo', 38);
  const tG3 = on(b, 'goal3', 42);
  const tRlvr = on(b, 'rlvr', 44);

  // Subtle focus emphasis weights for the three lanes (smoothly highlight active lane without popping)
  const w1 = mix(0.45, 1.0, tG1) * mix(1.0, 0.72, tG2 * 0.55) * mix(1.0, 1.25, tRlvr * 0.4);
  const w2 = mix(0.32, 1.0, tG2) * mix(1.0, 0.78, tG3 * 0.45) * mix(1.0, 1.2, tRlvr * 0.4);
  const w3 = mix(0.32, 1.0, tG3);

  const a1 = clamp(intro * mix(0.35, clamp(w1), tGoals));
  const a2 = clamp(intro * mix(0.35, clamp(w2), tGoals));
  const a3 = clamp(intro * mix(0.35, clamp(w3), tGoals));

  const srcX = 148;
  const srcY = 450;
  const coreX = 1732;
  const coreY = 450;

  // Origin node on left
  drawRing(g, srcX, srcY, 24, P.white, {st: 2.2, a: intro * 0.85, glow: 8, main: true});
  drawGlowDot(g, srcX, srcY, 7, P.lightCyan, {a: intro, glow: 12});

  // Three sweeping Bezier energy rails from origin -> middle apparatus -> right Reasoning Star Core
  const railT = ease(intro * 0.65 + tGoals * 0.35);

  // Upper rail: Cyan (Policy Gradient)
  g.bezier(
    [srcX + 24, srcY - 12],
    [320, 200],
    [410, 195],
    [520, 205],
    P.cyan,
    {st: 3.0, a: a1, t: railT, glow: 10 * a1, main: true},
  );
  g.bezier(
    [1360, 205],
    [1520, 205],
    [1590, 315],
    [coreX - 66, coreY - 34],
    P.cyan,
    {st: 3.0, a: a1, t: railT, arrow: true, glow: 10 * a1, main: true},
  );

  // Middle rail: Gold (PPO & CISPO)
  g.bezier(
    [srcX + 24, srcY],
    [320, 450],
    [400, 450],
    [520, 450],
    P.gold,
    {st: 3.0, a: a2, t: railT, glow: 10 * a2, main: true},
  );
  g.bezier(
    [1360, 450],
    [1500, 450],
    [1570, 450],
    [coreX - 74, coreY],
    P.gold,
    {st: 3.0, a: a2, t: railT, arrow: true, glow: 10 * a2, main: true},
  );

  // Lower rail: Emerald Green (Long CoT & RLVR)
  g.bezier(
    [srcX + 24, srcY + 12],
    [320, 700],
    [410, 705],
    [520, 695],
    P.green,
    {st: 3.0, a: a3, t: railT, glow: 10 * a3, main: true},
  );
  g.bezier(
    [1360, 695],
    [1520, 695],
    [1590, 585],
    [coreX - 66, coreY + 34],
    P.green,
    {st: 3.0, a: a3, t: railT, arrow: true, glow: 10 * a3, main: true},
  );

  // --- Track 1 Geometry (y = 205): Policy Gradient Vector Field + Baseline Balance ---
  const t1A = clamp(intro * (0.25 + 0.75 * tG1));
  // Subtle vector field arrows converging toward parameter peak
  const vfCx = 685;
  const vfCy = 205;
  drawDashedRing(g, vfCx, vfCy, 72, P.blue, {st: 1.4, a: t1A * 0.55, main: true});
  drawDashedRing(g, vfCx, vfCy, 40, P.cyan, {st: 1.4, a: t1A * 0.65});
  const vfAngles = [-2.55, -1.75, -0.95, -0.25, 0.55, 1.35, 2.25, 2.95];
  for (let i = 0; i < vfAngles.length; i++) {
    const ang = vfAngles[i];
    const r0 = 72;
    const r1 = 36 + 8 * tFocus;
    const x0 = vfCx + Math.cos(ang) * r0;
    const y0 = vfCy + Math.sin(ang) * r0;
    const x1 = vfCx + Math.cos(ang - 0.14) * r1;
    const y1 = vfCy + Math.sin(ang - 0.14) * r1;
    g.line([x0, y0, x1, y1], P.cyan, 2.2, t1A * 0.85, true, false, false, 6);
  }
  drawGlowDot(g, vfCx, vfCy, 6.5, P.cyan, {a: t1A, glow: 14});

  // Baseline balance beam to the right of vector field (levels out on focus cue)
  const balX = 960;
  const balY = 232;
  const tilt = mix(0.24, 0.0, tFocus);
  const arm = 84;
  const lx = balX - arm * Math.cos(tilt);
  const ly = balY - 22 - arm * Math.sin(tilt);
  const rx = balX + arm * Math.cos(tilt);
  const ry = balY - 22 + arm * Math.sin(tilt);
  // Fulcrum triangle
  g.poly(
    [[balX, balY - 22], [balX - 18, balY + 12], [balX + 18, balY + 12]],
    {fill: P.blue, line: P.cyan, st: 1.8, a: t1A * 0.85, fillAlpha: 0.28, main: true},
  );
  g.line([lx, ly, rx, ry], P.lightCyan, 3.0, t1A, false, true, false, 6);
  drawGlowDot(g, lx, ly - 10, 8, P.cyan, {a: t1A, glow: 10});
  drawGlowDot(g, rx, ry - 10, 8, P.purple, {a: t1A, glow: 10});

  // Track 1 sparse label + crisp tex
  safeText(g, 'Policy Gradient', 1190, 180, 28, 'anchor', {color: P.cyan, a: t1A, align: 'center', weight: 700});
  g.tex(`\\nabla_\\theta \\eta(\\theta)`, 1190, 232, 30, 'formula', {color: P.lightCyan, a: t1A * 0.95});

  // --- Track 2 Geometry (y = 450): PPO / CISPO Clipped Ramp Function ---
  const t2A = clamp(intro * (0.22 + 0.78 * tG2));
  const rampX0 = 590;
  const rampX1 = 1045;
  const rampMidX = 818;
  const rampY0 = 515;
  const rampY1 = 385;
  const rampMidY = 450;
  // Minimalist axes
  g.line([rampX0, rampMidY, rampX1, rampMidY], P.axis, 1.6, t2A * 0.7, true, true);
  g.line([rampMidX, rampY0 + 10, rampMidX, rampY1 - 14], P.axis, 1.6, t2A * 0.7, true, false);
  // Dashed unclipped diagonal
  g.line([rampX0 + 35, rampY0 + 6, rampX1 - 35, rampY1 - 6], P.axis, 1.8, t2A * 0.55, false, false, true);
  // Clip boundary guides
  const clipLeftX = rampMidX - 96;
  const clipRightX = rampMidX + 96;
  const clipLowY = rampMidY + 42;
  const clipHighY = rampMidY - 42;
  g.line([clipLeftX, rampY0 + 4, clipLeftX, rampY1 - 4], P.gold, 1.4, t2A * 0.45 * tPpo, false, false, true);
  g.line([clipRightX, rampY0 + 4, clipRightX, rampY1 - 4], P.gold, 1.4, t2A * 0.45 * tPpo, false, false, true);
  // Piecewise clipped ramp curve (smoothly transitions from unclipped to flat-top clipped plateau)
  const platYHigh = mix(rampY1 - 2, clipHighY, tPpo);
  const platYLow = mix(rampY0 + 2, clipLowY, tPpo);
  const rampPts: Point[] = [
    [rampX0 + 35, platYLow],
    [clipLeftX, clipLowY],
    [clipRightX, clipHighY],
    [rampX1 - 35, platYHigh],
  ];
  g.path(rampPts, P.gold, 3.6, t2A, true, false, 12 * t2A);
  drawGlowDot(g, clipLeftX, clipLowY, 6, P.gold, {a: t2A * tPpo, glow: 10});
  drawGlowDot(g, clipRightX, clipHighY, 6, P.gold, {a: t2A * tPpo, glow: 10});
  // CISPO accent ring on the flat cap
  if (tCispo > 0.01) {
    g.line([clipRightX + 8, clipHighY - 12, rampX1 - 40, clipHighY - 12], P.orange, 2.4, t2A * tCispo * 0.9, false, false, false, 8);
  }
  safeText(g, 'PPO & CISPO', 1190, 426, 28, 'anchor', {color: P.gold, a: t2A, align: 'center', weight: 700});
  g.tex(`\\mathrm{clip}\\!\\left(r_t(\\theta), 1\\pm\\varepsilon\\right)`, 1190, 478, 25, 'formula', {color: P.white, a: t2A * 0.92});

  // --- Track 3 Geometry (y = 695): Autoregressive CoT Token Stream + Verifier Check ---
  const t3A = clamp(intro * (0.22 + 0.78 * tG3));
  const tokCount = 6;
  const tokX0 = 595;
  const tokStep = 66;
  const tokY = 695;
  for (let i = 0; i < tokCount; i++) {
    const tx = tokX0 + i * tokStep;
    const tokReveal = clamp(t3A * 1.4 - i * 0.09);
    if (i < tokCount - 1) {
      g.bezier(
        [tx + 16, tokY - 4],
        [tx + tokStep * 0.5, tokY - 30],
        [tx + tokStep * 0.5, tokY - 30],
        [tx + tokStep - 16, tokY - 4],
        P.green,
        {st: 2.0, a: tokReveal * 0.85, arrow: true, glow: 6, main: true},
      );
    }
    const isThink = i >= 1 && i <= 4;
    const col = isThink ? P.lightCyan : P.green;
    drawRing(g, tx, tokY, 15, col, {st: 2.4, a: tokReveal, glow: 8, main: true});
    g.dot(tx, tokY, 4.5, col, tokReveal * 0.9);
  }
  // Verifier checkmark ring at end of chain
  const verX = tokX0 + tokCount * tokStep + 18;
  const verA = t3A * (0.45 + 0.55 * tRlvr);
  drawRing(g, verX, tokY, 26, P.green, {st: 3.0, a: verA, glow: 14 * tRlvr, main: true});
  drawCheck(g, verX, tokY, 22, P.green, {st: 3.4, a: verA, glow: 14 * tRlvr});

  safeText(g, 'Long CoT & RLVR', 1190, 672, 28, 'anchor', {color: P.green, a: t3A, align: 'center', weight: 700});
  g.tex(`R_{\\mathrm{ver}}(x, y) \\in \\{0, 1\\}`, 1190, 722, 25, 'formula', {color: P.lightCyan, a: t3A * 0.92});

  // --- Right-hand Luminous Reasoning Star Core ---
  const coreA = intro * mix(0.55, 1.0, tRlvr);
  drawRing(g, coreX, coreY, 64, P.gold, {st: 2.4, a: coreA * 0.85, glow: 14, main: true});
  drawDashedRing(g, coreX, coreY, 44, P.cyan, {st: 1.8, a: coreA * 0.8});
  drawRing(g, coreX, coreY, 24, P.green, {st: 2.2, a: coreA * 0.9, glow: 10});
  // Deterministic 8-point starburst spokes
  for (let k = 0; k < 8; k++) {
    const th = (k / 8) * Math.PI * 2;
    const rIn = k % 2 === 0 ? 12 : 18;
    const rOut = k % 2 === 0 ? 54 : 36;
    g.line(
      [coreX + Math.cos(th) * rIn, coreY + Math.sin(th) * rIn, coreX + Math.cos(th) * rOut, coreY + Math.sin(th) * rOut],
      k % 2 === 0 ? P.gold : P.lightCyan,
      k % 2 === 0 ? 2.2 : 1.5,
      coreA * 0.85,
    );
  }
  drawGlowDot(g, coreX, coreY, 10, P.white, {a: coreA, glow: 18});
}

// ---------------------------------------------------------------------------
// Scene 02: Finite-Horizon Expected Return Objective & Markov Trajectory Chain
// ---------------------------------------------------------------------------
function s02ExpectedReturnObjective(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tTraj = on(b, 'traj', 40);
  const tS0 = on(b, 's0', 34);
  const tS1 = on(b, 's1', 34);
  const tST = on(b, 'focus', 38);
  const tMu = on(b, 'mu', 38);
  const tPi = on(b, 'pi', 40);
  const tEnv = on(b, 'env', 40);
  const tObj = on(b, 'obj', 42);
  const tRet = on(b, 'ret', 44);

  // Top single-call colored display equation (starts cleanly at obj cue, write 0 -> 1 in 42f)
  if (tObj > 0.005) {
    g.tex(`\\eta(\\theta) = \\mathbb{E}_{\\tau \\sim \\textcolor{${P.cyan}}{P_\\theta}}\\!\\left[\\sum_{t=0}^{T-1} \\textcolor{${P.gold}}{\\gamma^t R(s_t, a_t)}\\right]`, 960, 138, 38, 'formula', {
      color: P.white,
      a: intro * clamp(tObj * 1.4),
      write: tObj,
    });
  }

  // Sparse top-left / top-right orientation cues
  safeText(g, 'Finite Horizon', 235, 92, 24, 'anchor', {color: P.gloss, a: intro * 0.85, align: 'left'});
  g.tex(`T`, 404, 92, 26, 'formula', {color: P.cyan, a: intro * 0.9, align: 'left'});
  safeText(g, 'Expected Return', 1685, 92, 24, 'anchor', {color: P.gold, a: intro * tRet, align: 'right'});

  // Horizontal Markov Chain Spine (y = 448)
  const cy = 448;
  const muX = 128;
  const nodes: Array<{x: number; kind: 's' | 'a'; latex: string; reveal: number}> = [
    {x: 278, kind: 's', latex: 's_0', reveal: clamp(intro * 0.35 + tS0 * 0.65)},
    {x: 444, kind: 'a', latex: 'a_0', reveal: clamp(intro * 0.3 + tS0 * 0.7)},
    {x: 610, kind: 's', latex: 's_1', reveal: clamp(intro * 0.25 + tS1 * 0.75)},
    {x: 776, kind: 'a', latex: 'a_1', reveal: clamp(intro * 0.25 + tS1 * 0.75)},
    {x: 1068, kind: 's', latex: 's_{T-1}', reveal: clamp(intro * 0.2 + tST * 0.8)},
    {x: 1234, kind: 'a', latex: 'a_{T-1}', reveal: clamp(intro * 0.2 + tST * 0.8)},
    {x: 1400, kind: 's', latex: 's_T', reveal: clamp(intro * 0.2 + tST * 0.8)},
  ];

  // Subtle horizontal guide rail behind chain (ensures continuous geometry)
  g.line([164, cy, 1435, cy], P.axis, 1.4, intro * 0.35, false, true, true);

  // Initial state distribution mu ring (leftmost)
  const muA = intro * mix(0.38, 1.0, tMu);
  drawRing(g, muX, cy, 34, P.blue, {st: 2.8, a: muA, glow: 12 * tMu, main: true});
  g.tex(`\\mu`, muX, cy, 32, 'formula', {color: P.lightCyan, a: muA});
  g.bezier(
    [muX + 36, cy],
    [muX + 74, cy - 34],
    [278 - 74, cy - 34],
    [278 - 36, cy],
    P.blue,
    {st: 2.6, a: muA, t: clamp(intro * 0.4 + tMu * 0.6), arrow: true, glow: 8 * tMu, main: true},
  );

  // Draw ellipsis dots between a_1 (776) and s_{T-1} (1068)
  const ellA = intro * clamp(tTraj * 0.6 + tST * 0.4);
  for (let k = 0; k < 3; k++) {
    g.dot(888 + k * 34, cy, 4.2, P.gloss, ellA * 0.8);
  }

  // Policy arcs (cyan upper curves: s_t -> a_t)
  const piPairs: Array<[number, number, number]> = [
    [278, 444, clamp(intro * 0.3 + tPi * 0.7)],
    [610, 776, clamp(intro * 0.25 + tPi * 0.75)],
    [1068, 1234, clamp(intro * 0.2 + tPi * 0.8)],
  ];
  for (const [xA, xB, pa] of piPairs) {
    g.bezier(
      [xA + 22, cy - 26],
      [mix(xA, xB, 0.32), cy - 118],
      [mix(xA, xB, 0.68), cy - 118],
      [xB - 22, cy - 26],
      P.cyan,
      {st: 3.0, a: pa, t: clamp(intro * 0.5 + tPi * 0.5), arrow: true, glow: 12 * tPi, main: true},
    );
  }
  g.tex(`\\pi_\\theta(a_t \\mid s_t)`, 693, cy - 134, 28, 'formula', {color: P.cyan, a: intro * tPi});

  // Environment transition arcs (purple upper-mid curves: a_t -> s_{t+1})
  const envPairs: Array<[number, number, number]> = [
    [444, 610, clamp(intro * 0.28 + tEnv * 0.72)],
    [1234, 1400, clamp(intro * 0.22 + tEnv * 0.78)],
  ];
  for (const [xA, xB, ea] of envPairs) {
    g.bezier(
      [xA + 22, cy - 24],
      [mix(xA, xB, 0.32), cy - 92],
      [mix(xA, xB, 0.68), cy - 92],
      [xB - 22, cy - 24],
      P.purple,
      {st: 2.8, a: ea, t: clamp(intro * 0.4 + tEnv * 0.6), arrow: true, glow: 10 * tEnv, main: true},
    );
  }
  g.tex(`P_{s_t a_t}(s_{t+1})`, 527, cy - 102, 25, 'formula', {color: P.purple, a: intro * tEnv});

  // State and Action nodes along the chain
  for (const nd of nodes) {
    const isState = nd.kind === 's';
    const r = isState ? 34 : 28;
    const col = isState ? P.lightCyan : P.cyan;
    if (isState) {
      drawRing(g, nd.x, cy, r, col, {st: 2.8, a: nd.reveal, glow: 8, main: true});
    } else {
      // Action diamond polygon (clean distinction between state circle & action diamond)
      g.poly(
        [[nd.x, cy - r], [nd.x + r, cy], [nd.x, cy + r], [nd.x - r, cy]],
        {fill: P.cyan, line: P.cyan, st: 2.4, a: nd.reveal, fillAlpha: 0.14, glow: 8, main: true},
      );
    }
    g.tex(nd.latex, nd.x, cy, nd.latex.length > 3 ? 22 : 28, 'formula', {color: P.white, a: nd.reveal});
  }

  // --- Lower Discounted Reward Pulses flowing into Right Total Return Column f(\tau) ---
  const rewBaseY = 748;
  const rewPairs = [
    {x: 361, h: 158, latex: 'R(s_0, a_0)'},
    {x: 693, h: 122, latex: '\\gamma R(s_1, a_1)'},
    {x: 1151, h: 82, latex: '\\gamma^{T-1} R_{T-1}'},
  ];
  const rewA = intro * mix(0.28, 1.0, tRet);
  const colX = 1612;
  const colW = 128;
  const colMaxH = 380;
  const colBotY = 758;
  const colFillH = colMaxH * mix(0.24, 0.88, tRet);

  for (let i = 0; i < rewPairs.length; i++) {
    const rp = rewPairs[i];
    const barH = rp.h * mix(0.35, 1.0, tRet);
    // Drop stem from (s_t, a_t) midpoint down to reward bar
    g.line([rp.x, cy + 38, rp.x, rewBaseY - barH - 12], P.gold, 1.8, rewA * 0.7, true, false, true);
    // Luminous golden discounted reward bar
    g.gradRect(
      [rp.x - 28, rewBaseY - barH, 56, barH],
      P.gold,
      P.orange,
      {dir: 'y', line: P.gold, st: 1.8, a: rewA, glow: 10 * tRet, main: true},
    );
    g.tex(rp.latex, rp.x, rewBaseY + 34, 22, 'formula', {color: P.gold, a: rewA});
    // Bezier stream feeding into right-hand Total Return column f(\tau)
    g.bezier(
      [rp.x + 28, rewBaseY - barH * 0.45],
      [mix(rp.x, colX, 0.52), rewBaseY + 42 - i * 16],
      [colX - 80, colBotY - colFillH * (0.25 + i * 0.26)],
      [colX - 8, colBotY - colFillH * (0.25 + i * 0.26)],
      P.gold,
      {st: 2.2, a: rewA * 0.8, t: clamp(intro * 0.25 + tRet * 0.75), arrow: true, glow: 6},
    );
  }

  // Right-hand Total Return Accumulator Column f(\tau)
  g.rect([colX, colBotY - colMaxH, colW, colMaxH], P.axis, 2.0, intro * 0.75, true);
  g.gradRect(
    [colX + 4, colBotY - colFillH, colW - 8, colFillH],
    P.gold,
    P.orange,
    {dir: 'y', line: P.gold, st: 2.0, a: rewA, glow: 14 * tRet, main: true},
  );
  g.tex(`f(\\tau)`, colX + colW * 0.5, colBotY - colMaxH - 34, 34, 'formula', {color: P.gold, a: rewA});
  safeText(g, 'Trajectory', 693, 250, 23, 'anchor', {color: P.gloss, a: intro * tTraj * 0.85});
  g.tex(`\\tau`, 776, 250, 26, 'formula', {color: P.lightCyan, a: intro * tTraj * 0.9});
}

// ---------------------------------------------------------------------------
// Scene 03: Expectation Gradient Trap — HERO 3D cinema3d.ts Scene
// ---------------------------------------------------------------------------
function s03ExpectationGradientTrap(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tObj = on(b, 'obj', 40);
  const tObs = on(b, 'obstacle', 40);
  const tDist = on(b, 'dist', 75);
  const tNaive = on(b, 'naive', 44);
  const tZero = on(b, 'zero', 38);
  const tVae = on(b, 'vae', 40);
  const tFails = on(b, 'fails', 36);

  // Top equation: smooth phaseSwap from compact objective to inequality gradient trap
  const [eq1A, eq2A] = phaseSwap(tNaive);
  if (eq1A > 0.01 && tObj > 0.005) {
    g.tex(`\\eta(\\theta) = \\mathbb{E}_{\\tau \\sim \\textcolor{${P.cyan}}{P_\\theta}}\\!\\left[\\textcolor{${P.gold}}{f(\\tau)}\\right]`, 960, 104, 40, 'formula', {
      color: P.white,
      a: intro * eq1A * clamp(tObj * 1.4),
      write: tObj,
    });
  }
  if (eq2A > 0.01) {
    g.tex(`\\textcolor{${P.coral}}{\\nabla_\\theta}\\,\\mathbb{E}_{\\tau \\sim \\textcolor{${P.cyan}}{P_\\theta}}\\!\\left[\\textcolor{${P.gold}}{f(\\tau)}\\right] \\;\\neq\\; \\mathbb{E}_{\\tau \\sim \\textcolor{${P.cyan}}{P_\\theta}}\\!\\left[\\textcolor{${P.coral}}{\\nabla_\\theta}\\,\\textcolor{${P.gold}}{f(\\tau)}\\right] = 0`, 960, 104, 36, 'formula', {
      color: P.white,
      a: intro * eq2A,
    });
  }

  // Deterministic slow 3D camera pan (zero sine oscillation, strictly smooth monotonic drift)
  const panU = ease(b.frame / Math.max(1, b.row.frames));
  const cam = makeCam3D({
    yaw: mix(-0.70, -0.46, panU),
    pitch: 0.44,
    dist: 6.8,
    cx: 760,
    cy: 498,
    scale: 840,
    target: [0, 0, 0.72],
  });

  // 3D base grid & axes in trajectory space (u, v)
  drawGrid3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-2.1, 2.1],
    z: 0,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: intro * 0.34,
    borderAlpha: intro * 0.85,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.1, 2.25],
    yRange: [-2.1, 2.25],
    zRange: [0, 2.25],
    origin: [-2.1, -2.1, 0],
    ticks: 4,
    color: P.gloss,
    a: intro * 0.88,
    st: 2.0,
    main: true,
  });

  // Shifting probability density surface P_\theta(\tau) as \theta moves!
  const muU = mix(-0.62, 0.74, tDist);
  const muV = mix(-0.36, 0.42, tDist);
  const pSurf = (u: number, v: number): number => {
    const d1 = ((u - muU) ** 2 + (v - muV) ** 2) / 1.15;
    const d2 = ((u + 0.85 - muU * 0.35) ** 2 + (v - 0.75 + muV * 0.25) ** 2) / 1.4;
    return 1.68 * Math.exp(-d1) + 0.58 * Math.exp(-d2);
  };

  drawSurface3D(g, cam, pSurf, [-2.0, 2.0], [-2.0, 2.0], {
    nu: 18,
    nv: 18,
    color: P.cyan,
    color2: P.blue,
    wireColor: P.lightCyan,
    wireSt: 0.65,
    a: intro * 0.68,
    shadeStrength: 0.48,
    yMaxScreen: 860,
    main: true,
  });

  // Ridge highlight curve across peak of P_\theta(\tau)
  const ridgePts: Vec3[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = mix(-1.95, 1.95, i / 28);
    ridgePts.push([u, muV, pSurf(u, muV) + 0.03]);
  }
  drawCurve3D(g, cam, ridgePts, P.lightCyan, {st: 2.8, a: intro * 0.9, glow: 10});

  // Fixed golden reward pillars f(\tau): completely rigid in height as P_\theta slides!
  const pillars: Array<[number, number, number]> = [
    [-1.4, -1.2, 0.72],
    [-1.2, 0.9, 1.35],
    [-0.4, -0.5, 1.08],
    [0.0, 1.2, 1.82],
    [0.5, -1.3, 0.95],
    [0.9, 0.3, 2.05],
    [1.4, -0.4, 1.48],
    [1.3, 1.3, 1.18],
  ];
  const pilA = intro * mix(0.75, 1.0, tObs);
  for (const [pu, pv, ph] of pillars) {
    const base = cam.project([pu, pv, 0]);
    const top = cam.project([pu, pv, ph]);
    if (base.visible && top.visible && base.y <= 865 && top.y >= 130) {
      g.line([base.x, base.y, top.x, top.y], P.gold, 5.2, pilA * 0.92, false, true, false, 8);
      drawGlowDot(g, top.x, top.y, 6.2, P.gold, {a: pilA, glow: 12});
      g.dot(base.x, base.y, 3.5, P.orange, pilA * 0.75);
    }
  }

  // Sparse 3D labels (high-contrast velvet black placement: zero overlap with 3D pillars at any frame)
  const fLabel = cam.project([0.9, 0.3, 2.38]);
  if (fLabel.visible) {
    g.tex(`f(\\tau)`, fLabel.x + 22, Math.max(185, fLabel.y - 8), 28, 'formula', {
      color: P.gold,
      a: pilA,
    });
  }
  safeText(g, 'Sampling Distribution', 370, 804, 24, 'anchor', {color: P.cyan, a: intro * mix(0.55, 1.0, tDist)});
  g.tex(`P_\\theta(\\tau)`, 370, 844, 28, 'formula', {color: P.lightCyan, a: intro * 0.95});

  // --- Right Panel (x = 1360..1830): Shield Bounce + Crossed-Out VAE Branch ---
  const rx = 1585;
  const shieldY = 395;
  const trapA = intro * mix(0.32, 1.0, tObs);

  // Golden "Zero theta-dependence" Shield Arc protecting f(\tau)
  drawArc(g, rx + 58, shieldY, 84, Math.PI * 0.65, Math.PI * 1.35, P.gold, {
    st: 4.0,
    a: trapA,
    glow: 12 * tNaive,
    main: true,
  });
  drawRing(g, rx + 112, shieldY, 44, P.gold, {st: 2.6, a: trapA, glow: 10, main: true});
  g.tex(`f(\\tau)`, rx + 112, shieldY, 30, 'formula', {color: P.gold, a: trapA});

  // Coral \nabla_\theta dart advancing toward the shield and bouncing off to "= 0"
  const approach = ease(tNaive);
  const bounce = ease(tZero);
  const dartX = mix(1375, rx - 38, approach) - bounce * 42;
  const dartY = shieldY + bounce * 68;
  g.line([1355, shieldY, dartX, shieldY], P.coral, 3.0, trapA * (0.4 + 0.6 * tNaive), true, true, false, 10 * tNaive);
  g.tex(`\\nabla_\\theta`, 1396, shieldY - 38, 30, 'formula', {color: P.coral, a: trapA * (0.4 + 0.6 * tNaive)});

  // Deflected bounce arrow -> "= 0"
  if (bounce > 0.02) {
    g.bezier(
      [rx - 30, shieldY + 6],
      [rx - 52, shieldY + 54],
      [rx - 22, shieldY + 104],
      [rx + 20, shieldY + 118],
      P.coral,
      {st: 2.8, a: bounce, t: bounce, arrow: true, glow: 10},
    );
    g.tex(`= 0`, rx + 76, shieldY + 118, 34, 'formula', {color: P.coral, a: bounce});
  }
  // Subtle spark dot at shield impact
  if (tNaive > 0.5) {
    const sparkA = clamp((tNaive - 0.5) * 2) * (1 - bounce * 0.45);
    drawGlowDot(g, rx - 26, shieldY, 7, P.gold, {a: sparkA, glow: 16});
  }
  // Suppress unused dartY lint cleanly by using it for a trailing coral spark
  if (bounce > 0.05) {
    g.dot(dartX, dartY, 3.5, P.coral, bounce * 0.55);
  }

  // Lower right: VAE Reparameterization dashed path crossed out
  const vaeY = 716;
  const vaeA = intro * mix(0.22, 1.0, tVae);
  g.line([1390, vaeY, 1780, vaeY], P.purple, 2.2, vaeA * 0.7, true, true, true);
  safeText(g, 'VAE Reparameterization', 1585, vaeY - 36, 22, 'anchor', {color: P.gloss, a: vaeA});
  safeText(g, 'Unknown Dynamics', 1585, vaeY + 46, 23, 'anchor', {color: P.coral, a: vaeA * (0.35 + 0.65 * tFails)});
  if (tFails > 0.01) {
    drawCross(g, 1585, vaeY, 26, P.coral, {st: 3.8, a: tFails, glow: 12});
  }
}

// ---------------------------------------------------------------------------
// Scene 04: REINFORCE Log-Derivative Trick & Dynamics Cancellation
// ---------------------------------------------------------------------------
function s04ReinforceLogDerivative(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tLogD = on(b, 'logderiv', 42);
  const tInt = on(b, 'integral', 42);
  const tRew = on(b, 'rewrite', 44);
  const tFac = on(b, 'factor', 42);
  const tLogSum = on(b, 'logsum', 44);
  const tElim = on(b, 'elim', 58);

  // Sparse orientation tags
  safeText(g, 'Log-Derivative Trick', 210, 82, 24, 'anchor', {color: P.cyan, a: intro * mix(0.45, 1.0, tLogD), align: 'left'});
  safeText(g, 'Dynamics Cancel', 1710, 82, 24, 'anchor', {color: P.green, a: intro * tElim, align: 'right'});

  // --- Row 1 (y = 165): Log-Derivative Identity ---
  if (tLogD > 0.005) {
    g.tex(`\\nabla_\\theta P_\\theta(\\tau) = P_\\theta(\\tau)\\,\\textcolor{${P.cyan}}{\\nabla_\\theta \\log P_\\theta(\\tau)}`, 960, 168, 38, 'formula', {
      color: P.white,
      a: intro * clamp(tLogD * 1.4),
      write: tLogD,
    });
  }

  // --- Row 2 (y = 295): Integral -> Expectation (smooth phaseSwap) ---
  const [intA, expA] = phaseSwap(tRew);
  if (intA > 0.01 && tInt > 0.005) {
    g.tex(`\\nabla_\\theta \\int P_\\theta(\\tau)\\,f(\\tau)\\,d\\tau = \\int \\nabla_\\theta P_\\theta(\\tau)\\,f(\\tau)\\,d\\tau`, 960, 295, 34, 'formula', {
      color: P.gloss,
      a: intro * intA * clamp(tInt * 1.4),
      write: tInt,
    });
  }
  if (expA > 0.01) {
    g.tex(`= \\int P_\\theta(\\tau)\\,\\textcolor{${P.cyan}}{\\nabla_\\theta \\log P_\\theta(\\tau)}\\,f(\\tau)\\,d\\tau = \\mathbb{E}_{\\tau \\sim P_\\theta}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_\\theta \\log P_\\theta(\\tau)}\\,f(\\tau)\\right]`, 960, 295, 31, 'formula', {
      color: P.white,
      a: intro * expA,
    });
  }

  // --- Row 3 (y = 425): Trajectory Factorization -> Surviving Policy Score Sum ---
  const [facA, sumA] = phaseSwap(tLogSum);
  if (facA > 0.01 && tFac > 0.005) {
    g.tex(`P_\\theta(\\tau) = \\textcolor{${P.purple}}{\\mu(s_0)} \\prod_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\pi_\\theta(a_t \\mid s_t)}\\,\\textcolor{${P.purple}}{P_{s_t a_t}(s_{t+1})}`, 960, 425, 35, 'formula', {
      color: P.white,
      a: intro * facA * clamp(tFac * 1.4),
      write: tFac,
    });
  }
  if (sumA > 0.01) {
    g.tex(`\\nabla_\\theta \\log P_\\theta(\\tau) = \\sum_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)}`, 960, 425, 38, 'formula', {
      color: P.white,
      a: intro * sumA,
    });
  }

  // --- Bottom Geometric Apparatus (y = 545..785, x = 155..1765): Factor Rail & Scanner ---
  const railY = 652;
  const railA = intro * mix(0.45, 1.0, tFac);
  // Continuous structural guide line & vertical bracket accents
  g.line([155, 222, 155, 760], P.axis, 1.6, intro * 0.35, false, true);
  g.line([1765, 222, 1765, 760], P.axis, 1.6, intro * 0.35, false, true);
  g.line([175, railY, 1745, railY], P.axis, 1.8, railA * 0.55, false, true);

  const blocks: Array<{cx: number; w: number; latex: string; hasTheta: boolean}> = [
    {cx: 278, w: 170, latex: '\\mu(s_0)', hasTheta: false},
    {cx: 538, w: 215, latex: '\\pi_\\theta(a_0\\mid s_0)', hasTheta: true},
    {cx: 822, w: 222, latex: 'P(s_1\\mid s_0,a_0)', hasTheta: false},
    {cx: 1106, w: 215, latex: '\\pi_\\theta(a_1\\mid s_1)', hasTheta: true},
    {cx: 1390, w: 222, latex: 'P(s_2\\mid s_1,a_1)', hasTheta: false},
    {cx: 1656, w: 174, latex: '\\pi_\\theta(a_{T-1}\\mid s_{T-1})', hasTheta: true},
  ];

  // Sweeping \nabla_\theta scanner beam across x = 160 -> 1760 on elim cue
  const scanX = mix(165, 1755, tElim);
  if (tElim > 0.01 && tElim < 0.99) {
    const beamA = Math.sin(Math.PI * tElim);
    g.line([scanX, 536, scanX, 768], P.cyan, 3.2, beamA * 0.95, false, false, false, 16);
    g.tex(`\\nabla_\\theta`, scanX, 514, 28, 'formula', {color: P.cyan, a: beamA});
  }

  // Operators between blocks: crossfade from multiplication dot to gold '+' on logsum
  const [mulOpA, addOpA] = crossfade(tLogSum);
  for (let i = 0; i < blocks.length - 1; i++) {
    const mx = 0.5 * (blocks[i].cx + blocks[i].w * 0.5 + blocks[i + 1].cx - blocks[i + 1].w * 0.5);
    if (mulOpA > 0.01) {
      g.dot(mx, railY, 4.5, P.gloss, railA * mulOpA);
    }
    if (addOpA > 0.01) {
      g.line([mx - 9, railY, mx + 9, railY], P.gold, 2.6, railA * addOpA);
      g.line([mx, railY - 9, mx, railY + 9], P.gold, 2.6, railA * addOpA);
    }
  }

  // Paint each factor block with smooth crossfade elimination of non-\theta terms
  for (const blk of blocks) {
    const passed = clamp((scanX - (blk.cx - 40)) / 90) * (tElim > 0.01 ? 1 : 0);
    const bx = blk.cx - blk.w * 0.5;
    const by = railY - 46;
    const bh = 92;

    if (blk.hasTheta) {
      // Policy factor: glows brighter cyan as scanner confirms \theta-dependence
      g.gradRect([bx, by, blk.w, bh], P.cyan, P.blue, {
        dir: 'y',
        line: P.cyan,
        st: 2.4,
        a: railA * mix(0.68, 0.98, passed),
        glow: 14 * passed,
        main: true,
      });
      g.tex(blk.latex, blk.cx, railY, blk.w < 190 ? 20 : 24, 'formula', {
        color: P.white,
        a: railA,
      });
      if (passed > 0.02) {
        g.tex(`\\theta`, blk.cx, by - 22, 22, 'formula', {color: P.cyan, a: railA * passed});
      }
    } else {
      // Transition / initial state factor: crossfades from purple to dim axis gray + coral cancel slash
      const [aliveA, deadA] = crossfade(passed);
      if (aliveA > 0.01) {
        g.gradRect([bx, by, blk.w, bh], P.purple, P.magenta, {
          dir: 'y',
          line: P.purple,
          st: 2.0,
          a: railA * aliveA * 0.72,
          main: true,
        });
      }
      if (deadA > 0.01) {
        g.rect([bx, by, blk.w, bh], P.axis, 1.6, railA * deadA * 0.45, true, true);
        // Diagonal coral cancellation slash
        g.line([bx + 14, by + bh - 12, bx + blk.w - 14, by + 12], P.coral, 2.8, railA * deadA * 0.9, false, false, false, 8);
        g.tex(`\\to 0`, blk.cx, by + bh + 30, 23, 'formula', {color: P.coral, a: railA * deadA});
      }
      g.tex(blk.latex, blk.cx, railY, 22, 'formula', {
        color: P.white,
        a: railA * mix(0.95, 0.28, passed),
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Scene 05: Weighted Maximum-Likelihood Intuition (Radial Parameter Field + Return Bars)
// ---------------------------------------------------------------------------
function s05WeightedLikelihoodIntuition(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tEq = on(b, 'formula', 42);
  const tScore = on(b, 'score', 42);
  const tWeight = on(b, 'weight', 44);
  const tHigh = on(b, 'high', 48);
  const tZero = on(b, 'zero', 44);

  // Top floating single colored policy gradient formula
  if (tEq > 0.005) {
    g.tex(`\\nabla_\\theta \\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_\\theta}\\!\\left[\\left(\\sum_{t=0}^{T-1}\\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)}\\right)\\textcolor{${P.gold}}{f(\\tau)}\\right]`, 960, 118, 36, 'formula', {
      color: P.white,
      a: intro * clamp(tEq * 1.4),
      write: tEq,
    });
  }

  // Left Panel: Parameter Space \theta Radial Score Vectors
  const cx = 530;
  const cy = 538;
  drawDashedRing(g, cx, cy, 108, P.axis, {st: 1.5, a: intro * 0.5, main: true});
  drawDashedRing(g, cx, cy, 208, P.axis, {st: 1.5, a: intro * 0.45, main: true});
  drawDashedRing(g, cx, cy, 298, P.blue, {st: 1.6, a: intro * 0.38, main: true});
  // Crosshair axes in parameter space
  g.line([cx - 318, cy, cx + 318, cy], P.axis, 1.3, intro * 0.35);
  g.line([cx, cy - 306, cx, cy + 298], P.axis, 1.3, intro * 0.35);
  safeText(g, 'Trajectory Score', cx, 845, 24, 'anchor', {color: P.cyan, a: intro * mix(0.5, 1.0, tScore)});

  type RaySpec = {
    latex: string;
    angle: number;
    ret: number;
    retLabel: string;
    color: string;
    targetLen: number;
  };
  const rays: RaySpec[] = [
    {latex: '\\tau_1', angle: -0.52, ret: 9.4, retLabel: '+9.4', color: P.green, targetLen: 276},
    {latex: '\\tau_2', angle: -2.42, ret: 3.2, retLabel: '+3.2', color: P.cyan, targetLen: 128},
    {latex: '\\tau_3', angle: 0.66, ret: 1.1, retLabel: '+1.1', color: P.gold, targetLen: 64},
    {latex: '\\tau_4', angle: 2.52, ret: 0.0, retLabel: '0.0', color: P.axis, targetLen: 0},
  ];

  const baseLen = 136;
  const vecA = intro * mix(0.42, 1.0, tScore);

  let netDx = 0;
  let netDy = 0;

  for (let i = 0; i < rays.length; i++) {
    const r = rays[i];
    const scaleProg = i === 0 ? tHigh : i === 3 ? tZero : tWeight;
    const len = mix(baseLen, r.targetLen, scaleProg);
    const ux = Math.cos(r.angle);
    const uy = Math.sin(r.angle);

    // Faint ghost of original unweighted unit score vector
    if (scaleProg > 0.05) {
      g.line([cx, cy, cx + ux * baseLen, cy + uy * baseLen], P.axis, 1.5, vecA * 0.42 * scaleProg, false, false, true);
    }

    if (len > 4) {
      const ex = cx + ux * len;
      const ey = cy + uy * len;
      const st = i === 0 ? mix(3.2, 5.8, tHigh) : 3.2;
      const glow = i === 0 ? 16 * tHigh : 8 * tWeight;
      g.line([cx, cy, ex, ey], r.color, st, vecA, true, true, false, glow);
      drawGlowDot(g, ex, ey, i === 0 ? mix(5, 8.5, tHigh) : 5, r.color, {a: vecA, glow});
      // Label near tip
      const lx = cx + ux * (len + 32);
      const ly = cy + uy * (len + 32);
      g.tex(r.latex, lx, ly, 26, 'formula', {color: r.color, a: vecA});
      netDx += ux * len * 0.24;
      netDy += uy * len * 0.24;
    } else {
      // Zero-reward trajectory collapses cleanly to stationary dim marker
      const zx = cx + ux * 42;
      const zy = cy + uy * 42;
      g.tex(r.latex, zx, zy, 24, 'formula', {color: P.axis, a: vecA * 0.7});
    }
  }

  // Animated parameter point \theta pulled smoothly toward high-reward trajectory
  const thetaShift = tHigh * 0.85;
  const tx = cx + netDx * thetaShift;
  const ty = cy + netDy * thetaShift;
  if (thetaShift > 0.02) {
    g.line([cx, cy, tx, ty], P.white, 3.0, vecA * thetaShift, true, false, false, 14);
  }
  drawRing(g, cx, cy, 11, P.gloss, {st: 2.0, a: intro * 0.75});
  drawGlowDot(g, tx, ty, 10, P.white, {a: intro, glow: 16});
  g.tex(`\\theta`, tx - 24, ty + 24, 28, 'formula', {color: P.white, a: intro});

  // --- Right Panel (x = 1040..1810): Scalar Return Weight Bars f(\tau) ---
  const barX0 = 1148;
  const barMaxW = 540;
  const barY0 = 330;
  const barGap = 118;
  const barA = intro * mix(0.45, 1.0, tWeight);

  safeText(g, 'Reward Weighting', 1435, 268, 25, 'anchor', {color: P.gold, a: barA, weight: 700});
  g.line([barX0, barY0 - 24, barX0, barY0 + 3 * barGap + 62], P.gloss, 2.2, barA * 0.85, false, true);

  for (let i = 0; i < rays.length; i++) {
    const r = rays[i];
    const by = barY0 + i * barGap;
    const wProg = i === 0 ? tHigh : i === 3 ? tZero : tWeight;
    const barW = (r.ret / 9.4) * barMaxW * mix(0.28, 1.0, wProg);

    // Track line
    g.line([barX0, by + 24, barX0 + barMaxW, by + 24], P.axis, 1.2, barA * 0.45);
    g.tex(`f(${r.latex})`, barX0 - 64, by + 24, 26, 'formula', {color: r.color, a: barA, align: 'center'});

    if (barW > 3) {
      g.gradRect([barX0 + 2, by + 2, barW, 44], r.color, i === 0 ? P.cyan : r.color, {
        dir: 'x',
        line: r.color,
        st: 1.8,
        a: barA * mix(0.65, 0.98, wProg),
        glow: i === 0 ? 14 * tHigh : 6,
        main: true,
      });
    } else {
      // Zero bar indicator tick
      g.line([barX0 + 4, by + 6, barX0 + 4, by + 42], P.axis, 4.0, barA * 0.8);
    }

    safeText(g, r.retLabel, barX0 + Math.max(barW, 10) + 18, by + 24, 25, 'number', {
      color: i === 0 ? P.green : i === 3 ? P.axis : P.white,
      a: barA,
      align: 'left',
      weight: i === 0 ? 700 : 400,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 06: Zero Expected Score Lemma (Density Conservation Area=1 + Proof)
// ---------------------------------------------------------------------------
function s06ZeroExpectedScoreLemma(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tScore = on(b, 'score', 42);
  const tFocus = on(b, 'focus', 52);
  const tExpand = on(b, 'expand', 42);
  const tCancel = on(b, 'cancel', 38);
  const tPull = on(b, 'pull', 42);
  const tZero = on(b, 'zero', 36);

  // Sparse left/right header labels
  safeText(g, 'Zero Expected Score', 495, 96, 26, 'anchor', {color: P.cyan, a: intro * 0.9, weight: 700});
  safeText(g, 'Area = 1', 795, 224, 25, 'anchor', {color: P.gold, a: intro * mix(0.55, 1.0, tFocus)});

  // --- Left Half: Probability Density Curve p_\theta(x) & Signed Mass Cancellation ---
  const ax = createAxes2D({
    x0: 132,
    y0: 668,
    x1: 882,
    y1: 212,
    xRange: [-3.4, 4.2],
    yRange: [0, 0.52],
  });
  drawAxes2D(g, ax, {
    a: intro * 0.9,
    xTicks: [-2, 0, 2],
    yTicks: [0.2, 0.4],
    gridAlpha: 0.12,
    main: true,
  });
  g.tex(`x`, ax.x1 + 26, ax.y0, 26, 'formula', {color: P.gloss, a: intro * 0.9});
  g.tex(`p_\\theta(x)`, ax.x0 + 54, ax.y1 - 8, 26, 'formula', {color: P.cyan, a: intro * 0.95});

  const sigma = 0.98;
  const mu0 = 0.0;
  const mu1 = mix(0.0, 0.72, tFocus);

  // Base density filled polygon under p_\theta(x) (area = 1)
  const basePts: Point[] = [[ax.px(-3.3), ax.y0]];
  for (let i = 0; i <= 72; i++) {
    const xv = mix(-3.3, 4.0, i / 72);
    basePts.push([ax.px(xv), ax.py(gaussian(xv, mu0, sigma))]);
  }
  basePts.push([ax.px(4.0), ax.y0]);
  g.poly(basePts, {fill: P.cyan, fill2: P.blue, a: intro * 0.95, fillAlpha: 0.16, main: true});

  // Signed difference regions between p_{\theta+\Delta\theta}(x) and p_\theta(x)
  if (mu1 > 0.02) {
    const midX = 0.5 * (mu0 + mu1);
    // Left wing (coral negative mass loss where p_new < p_old)
    const negPts: Point[] = [];
    for (let i = 0; i <= 36; i++) {
      const xv = mix(-3.2, midX, i / 36);
      negPts.push([ax.px(xv), ax.py(gaussian(xv, mu0, sigma))]);
    }
    for (let i = 36; i >= 0; i--) {
      const xv = mix(-3.2, midX, i / 36);
      negPts.push([ax.px(xv), ax.py(gaussian(xv, mu1, sigma))]);
    }
    g.poly(negPts, {fill: P.coral, a: intro * tFocus, fillAlpha: 0.46, main: true});

    // Right wing (emerald positive mass gain where p_new > p_old)
    const posPts: Point[] = [];
    for (let i = 0; i <= 36; i++) {
      const xv = mix(midX, 3.9, i / 36);
      posPts.push([ax.px(xv), ax.py(gaussian(xv, mu1, sigma))]);
    }
    for (let i = 36; i >= 0; i--) {
      const xv = mix(midX, 3.9, i / 36);
      posPts.push([ax.px(xv), ax.py(gaussian(xv, mu0, sigma))]);
    }
    g.poly(posPts, {fill: P.green, a: intro * tFocus, fillAlpha: 0.46, main: true});
  }

  // Original density curve p_\theta(x)
  drawCurve2D(g, ax, x => gaussian(x, mu0, sigma), {
    color: P.cyan,
    st: 3.6,
    a: intro,
    glow: 10,
    main: true,
  });

  // Shifted density curve p_{\theta+\Delta\theta}(x)
  if (mu1 > 0.01) {
    drawCurve2D(g, ax, x => gaussian(x, mu1, sigma), {
      color: P.white,
      st: 3.0,
      a: intro * tFocus * 0.92,
      dashed: true,
      glow: 6,
      main: false,
    });
  }

  // Lower symmetric cancellation gauge (-ΔA + +ΔA = 0)
  const gaugeY = 768;
  const gaugeMid = 507;
  const halfBar = 148 * tFocus;
  g.line([280, gaugeY, 734, gaugeY], P.axis, 1.6, intro * 0.65, false, true);
  g.line([gaugeMid, gaugeY - 22, gaugeMid, gaugeY + 22], P.white, 2.2, intro * 0.85);
  if (halfBar > 3) {
    g.gradRect([gaugeMid - halfBar, gaugeY - 14, halfBar, 28], P.coral, P.orange, {
      dir: 'x',
      line: P.coral,
      st: 1.5,
      a: intro * tFocus * 0.9,
      main: true,
    });
    g.gradRect([gaugeMid, gaugeY - 14, halfBar, 28], P.green, P.lightCyan, {
      dir: 'x',
      line: P.green,
      st: 1.5,
      a: intro * tFocus * 0.9,
      main: true,
    });
    g.tex(`-\\Delta A`, gaugeMid - halfBar * 0.5, gaugeY + 42, 24, 'formula', {color: P.coral, a: intro * tFocus});
    g.tex(`+\\Delta A`, gaugeMid + halfBar * 0.5, gaugeY + 42, 24, 'formula', {color: P.green, a: intro * tFocus});
  }

  // Subtle vertical separator & minimalist top/bottom hairlines framing the right proof column
  g.line([948, 170, 948, 792], P.axis, 1.5, intro * 0.45, false, true);
  g.line([1015, 170, 1785, 170], P.axis, 1.4, intro * 0.35, false, true);
  g.line([1015, 792, 1785, 792], P.axis, 1.4, intro * 0.35, false, true);

  // --- Right Half: 3-Line Clean Algebraic Proof (x = 990..1845) ---
  const px = 1405;

  // Line 1: E[grad log p] = 0
  if (tScore > 0.005) {
    g.tex(`\\mathbb{E}_{x \\sim p_\\theta}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_\\theta \\log p_\\theta(x)}\\right] = 0`, px, 242, 36, 'formula', {
      color: P.white,
      a: intro * clamp(tScore * 1.4),
      write: tScore,
    });
  }

  // Line 2: Integral expansion + golden cancellation slashes across p_\theta(x)
  if (tExpand > 0.005) {
    g.tex(`= \\int \\textcolor{${P.gold}}{p_\\theta(x)}\\,\\frac{\\nabla_\\theta p_\\theta(x)}{\\textcolor{${P.gold}}{p_\\theta(x)}}\\,dx`, px, 458, 38, 'formula', {
      color: P.white,
      a: intro * clamp(tExpand * 1.4),
      write: tExpand,
    });
  }
  if (tCancel > 0.02) {
    // Crisp golden diagonal cancellation slashes over numerator & denominator p_\theta(x)
    const slash1 = (u: number): [number, number, number, number] => [
      1296,
      478,
      mix(1296, 1384, u),
      mix(478, 436, u),
    ];
    const slash2 = (u: number): [number, number, number, number] => [
      1412,
      510,
      mix(1412, 1504, u),
      mix(510, 466, u),
    ];
    g.line(slash1(tCancel), P.gold, 3.6, intro * tCancel, false, true, false, 14);
    g.line(slash2(tCancel), P.gold, 3.6, intro * tCancel, false, true, false, 14);
  }

  // Line 3: Pull gradient outside integral of 1 -> derivative of constant 1 is 0
  if (tPull > 0.005) {
    g.tex(`= \\nabla_\\theta \\int p_\\theta(x)\\,dx = \\nabla_\\theta(1) = \\textcolor{${P.green}}{0}`, px, 674, 35, 'formula', {
      color: P.white,
      a: intro * clamp(tPull * 1.4),
      write: tPull,
    });
  }
  if (tZero > 0.01) {
    // Luminous emerald underline directly beneath the final "= 0"
    g.line(
      [1578, 706, mix(1578, 1632, tZero), 706],
      P.green,
      3.8,
      intro * tZero,
      false,
      true,
      false,
      14,
    );
  }
}

// ---------------------------------------------------------------------------
// Scene 07: DESIGNATED 300gsm Archival Cotton-Paper Plate #1 (Causality Proof)
// ONLY scene in Act 1 with g.paper + PAPER_INK. ZERO CJK. y <= 875.
// ---------------------------------------------------------------------------
function s07CausalityProofPlate(g: Stage, b: Clock): void {
  const intro = b.intro(0.55);
  const tSplit = on(b, 'split', 42);
  const tPast = on(b, 'past', 38);
  const tFuture = on(b, 'future', 38);
  const tTower = on(b, 'tower', 42);
  const tMarkov = on(b, 'markov', 42);
  const tCancel = on(b, 'cancel', 40);

  // 1) MUST paint g.paper FIRST so onPaper=true enables PAPER_INK palette!
  // Box: [126, 82, 1668, 742] -> w = 86.9%, h = 83.4% (safely within [48..92%] x [38..86%]), y1 = 824 <= 875
  g.paper([126, 82, 1668, 742], intro, 22918);

  // 2) Archival Header & Double Booktabs Rule
  g.text('Causality & Reward-to-Go', 186, 128, 34, 'anchor', {
    color: PAPER_INK.carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  g.text('Policy Gradient Causality', 1734, 128, 22, 'gloss', {
    color: PAPER_INK.sepia,
    a: intro * 0.9,
    align: 'right',
  });
  g.booktabsRule(186, 1734, 156, PAPER_INK.faintRule, {
    a: intro * 0.95,
    t: onAt(b, 8, 38),
    double: true,
    seed: 701,
  });

  // 3) Upper Archival Causal Timeline Split (y = 180..336)
  const tlY = 266;
  const splitX = 918;

  // Watercolor washes for Past (vermilion) and Future (emerald)
  if (tPast > 0.01) {
    g.watercolor([214, 186, 678, 126], PAPER_INK.vermilionWash, {
      a: intro * 0.85 * tPast,
      t: tPast,
      style: 'wash',
      seed: 711,
      pooling: 1.0,
    });
  }
  if (tFuture > 0.01) {
    g.watercolor([944, 186, 756, 126], PAPER_INK.emeraldWash, {
      a: intro * 0.85 * tFuture,
      t: tFuture,
      style: 'wash',
      seed: 712,
      pooling: 1.0,
    });
  }

  // Main fountain-pen timeline spine & vertical split at t
  g.inkLine([228, tlY, 1684, tlY], PAPER_INK.carbon, {
    st: 2.2,
    a: intro * 0.92,
    t: onAt(b, 14, 42),
    arrow: true,
    seed: 721,
  });
  g.inkLine([splitX, 182, splitX, 286], PAPER_INK.prussian, {
    st: 2.2,
    a: intro * mix(0.4, 1.0, tSplit),
    t: clamp(intro * 0.5 + tSplit * 0.5),
    dashed: true,
    seed: 722,
  });

  // Discrete past & future reward nodes along ink timeline
  const pastXs = [292, 434, 576, 718];
  const futXs = [918, 1082, 1246, 1410, 1574];
  for (let i = 0; i < pastXs.length; i++) {
    const px = pastXs[i];
    g.inkLine([px, tlY - 12, px, tlY + 12], PAPER_INK.vermilion, {st: 2.0, a: intro * 0.85, seed: 730 + i});
    g.dot(px, tlY, 5.2, PAPER_INK.vermilion, intro * mix(0.85, 0.35, tCancel));
    if (tCancel > 0.05) {
      g.inkLine([px - 10, tlY + 10, px + 10, tlY - 10], PAPER_INK.vermilion, {
        st: 2.2,
        a: intro * tCancel * 0.88,
        t: tCancel,
        seed: 740 + i,
      });
    }
  }
  for (let i = 0; i < futXs.length; i++) {
    const fx = futXs[i];
    const isNow = i === 0;
    g.inkLine([fx, tlY - 14, fx, tlY + 14], isNow ? PAPER_INK.prussian : PAPER_INK.emerald, {
      st: isNow ? 2.6 : 2.0,
      a: intro * 0.92,
      seed: 750 + i,
    });
    g.dot(fx, tlY, isNow ? 6.8 : 5.4, isNow ? PAPER_INK.prussian : PAPER_INK.emerald, intro);
  }

  // Crisp archival labels above & below timeline
  g.text('Past Rewards', 480, 212, 23, 'anchor', {
    color: PAPER_INK.vermilion,
    a: intro * mix(0.55, 1.0, tPast),
    align: 'center',
    weight: 700,
  });
  g.tex(`t' < t`, 664, 212, 25, 'formula', {
    color: PAPER_INK.vermilion,
    a: intro * mix(0.55, 1.0, tPast),
    ink: 'fountain',
  });
  g.text('Future Rewards', 1245, 212, 23, 'anchor', {
    color: PAPER_INK.emerald,
    a: intro * mix(0.55, 1.0, tFuture),
    align: 'center',
    weight: 700,
  });
  g.tex(`t' \\ge t`, 1445, 212, 25, 'formula', {
    color: PAPER_INK.emerald,
    a: intro * mix(0.55, 1.0, tFuture),
    ink: 'fountain',
  });
  g.tex(`s_t, a_t`, splitX, 310, 24, 'formula', {
    color: PAPER_INK.prussian,
    a: intro,
    ink: 'fountain',
  });

  // Mid Booktabs Divider
  g.booktabsRule(186, 1734, 342, PAPER_INK.faintRule, {
    a: intro * 0.8,
    t: onAt(b, 24, 38),
    double: false,
    seed: 702,
  });

  // 4) Center 3-Line Complete Proof (single-call colored g.tex, ink: 'fountain')
  // Line 1: Split inner reward sum at split cue
  if (tSplit > 0.005) {
    g.tex(`\\nabla_\\theta \\eta(\\theta) = \\sum_{t=0}^{T-1} \\mathbb{E}_{\\tau}\\!\\left[\\textcolor{${PAPER_INK.prussian}}{\\nabla_\\theta \\log \\pi_\\theta(a_t\\mid s_t)}\\left(\\textcolor{${PAPER_INK.vermilion}}{\\sum_{t'<t} \\gamma^{t'} R_{t'}} + \\textcolor{${PAPER_INK.emerald}}{\\sum_{t'\\ge t} \\gamma^{t'} R_{t'}}\\right)\\right]`, 960, 412, 29, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * clamp(tSplit * 1.4),
      write: tSplit,
      ink: 'fountain',
    });
  }

  // Line 2: Law of Total Expectation (conditioning on history)
  if (tTower > 0.005) {
    g.text('Law of Total Expectation', 186, 500, 20, 'gloss', {
      color: PAPER_INK.sepia,
      a: intro * clamp(tTower * 1.3),
      align: 'left',
      weight: 700,
    });
    g.tex(`\\mathbb{E}_{s_{0:t},a_{0:t-1}}\\!\\left[\\left(\\textcolor{${PAPER_INK.vermilion}}{\\sum_{t'<t} \\gamma^{t'} R_{t'}}\\right)\\,\\mathbb{E}_{a_t \\mid s_{0:t},a_{0:t-1}}\\!\\left[\\textcolor{${PAPER_INK.prussian}}{\\nabla_\\theta \\log \\pi_\\theta(a_t\\mid s_t)}\\right]\\right]`, 988, 546, 29, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * clamp(tTower * 1.4),
      write: tTower,
      ink: 'fountain',
    });
  }

  // Line 3: Markov Property + Zero-Score Identity -> = 0
  if (tMarkov > 0.005) {
    g.text('Markov Property', 186, 636, 20, 'gloss', {
      color: PAPER_INK.emerald,
      a: intro * clamp(tMarkov * 1.3),
      align: 'left',
      weight: 700,
    });
    g.tex(`= \\mathbb{E}_{s_{0:t},a_{0:t-1}}\\!\\left[\\left(\\textcolor{${PAPER_INK.vermilion}}{\\sum_{t'<t} \\gamma^{t'} R_{t'}}\\right) \\cdot \\underset{\\textcolor{${PAPER_INK.emerald}}{=\\,0}}{\\mathbb{E}_{a_t \\sim \\pi_\\theta(\\cdot\\mid s_t)}\\!\\left[\\textcolor{${PAPER_INK.prussian}}{\\nabla_\\theta \\log \\pi_\\theta(a_t\\mid s_t)}\\right]}\\right] = \\textcolor{${PAPER_INK.emerald}}{0}`, 988, 680, 28, 'formula', {
      color: PAPER_INK.carbon,
      a: intro * clamp(tMarkov * 1.4),
      write: tMarkov,
      ink: 'fountain',
    });
  }

  // Watercolor underline beneath final "= 0"
  if (tCancel > 0.02) {
    g.watercolor([1298, 694, 72, 18], PAPER_INK.emeraldWash, {
      a: intro * 0.9 * tCancel,
      t: tCancel,
      style: 'underline',
      seed: 719,
    });
  }

  // 5) Bottom Booktabs Rule & Archival Literature Citation (y <= 824 <= 875)
  g.booktabsRule(186, 1734, 762, PAPER_INK.faintRule, {
    a: intro * 0.8,
    t: onAt(b, 20, 36),
    double: false,
    seed: 703,
  });
  g.text('Ma & Ng, CS229 Notes, Ch. 21 §21.1, Eq. 21.10, p. 261', 1734, 792, 19, 'source', {
    color: PAPER_INK.sepia,
    a: intro * 0.92,
    align: 'right',
  });
}

// ---------------------------------------------------------------------------
// Scene 08: Tower Property Clarification (Naive Factorization vs Nested Conditioning)
// ---------------------------------------------------------------------------
function s08TowerPropertyClarification(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tWrong = on(b, 'wrong', 42);
  const tFalse = on(b, 'false', 38);
  const tTower = on(b, 'tower', 42);
  const tCond = on(b, 'cond', 44);
  const tFixed = on(b, 'fixed', 48);
  const tPull = on(b, 'pull', 56);

  // Subtle center vertical axis divider
  g.line([960, 152, 960, 814], P.axis, 1.6, intro * 0.55, false, true);

  // === LEFT SIDE: Naive Factorization Fallacy (x = 130..890) ===
  const lCx = 505;
  const lCy = 520;
  const leftA = intro * mix(1.0, 0.58, tTower * 0.65);

  if (tWrong > 0.005) {
    g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{A} \\cdot \\textcolor{${P.gold}}{B}] \\;\\textcolor{${P.coral}}{\\neq}\\; \\mathbb{E}[\\textcolor{${P.cyan}}{A}]\\,\\mathbb{E}[\\textcolor{${P.gold}}{B}]`, lCx, 195, 36, 'formula', {
      color: P.white,
      a: leftA * clamp(tWrong * 1.4),
      write: tWrong,
    });
  }

  // Two coupled/overlapping rings A (cyan) and B (gold)
  const sep = mix(0, 16, tWrong * (1 - tFalse * 0.6));
  const ringAx = lCx - 86 - sep;
  const ringBx = lCx + 86 + sep;
  drawRing(g, ringAx, lCy, 134, P.cyan, {st: 3.2, a: leftA * 0.9, glow: 8, main: true});
  drawRing(g, ringBx, lCy, 134, P.gold, {st: 3.2, a: leftA * 0.9, glow: 8, main: true});

  // Coral correlation links binding the overlap region
  for (let k = -1; k <= 1; k++) {
    const yy = lCy + k * 34;
    g.bezier(
      [lCx - 42, yy - 12],
      [lCx, yy + (k % 2 === 0 ? 18 : -18)],
      [lCx, yy + (k % 2 === 0 ? -18 : 18)],
      [lCx + 42, yy + 12],
      P.coral,
      {st: 2.4, a: leftA * mix(0.45, 0.95, tFalse), glow: 8 * tFalse},
    );
  }
  g.tex(`A`, ringAx - 36, lCy, 36, 'formula', {color: P.cyan, a: leftA});
  g.tex(`B`, ringBx + 36, lCy, 36, 'formula', {color: P.gold, a: leftA});

  // Bold coral warning cross over the invalid split
  if (tFalse > 0.01) {
    drawCross(g, lCx, lCy, 42, P.coral, {st: 4.8, a: leftA * tFalse, glow: 14});
  }
  safeText(g, 'Correlated Variables', lCx, 774, 24, 'anchor', {color: P.coral, a: leftA * mix(0.4, 1.0, tFalse)});

  // === RIGHT SIDE: Tower Property Nested Conditioning Rings (x = 1030..1800) ===
  const rCx = 1415;
  const rCy = 524;
  const rightA = intro * mix(0.35, 1.0, tTower);

  if (tTower > 0.005) {
    g.tex(`\\mathbb{E}[\\textcolor{${P.cyan}}{A}\\cdot\\textcolor{${P.gold}}{B}] = \\mathbb{E}_{H}\\!\\left[\\textcolor{${P.gold}}{B}\\,\\mathbb{E}[\\textcolor{${P.cyan}}{A}\\mid H]\\right]`, rCx, 195, 34, 'formula', {
      color: P.white,
      a: rightA * clamp(tTower * 1.4),
      write: tTower,
    });
  }

  // Outer Emerald Ring: Conditioned History H = (s_0, ..., s_t)
  const outerR = 216;
  drawRing(g, rCx, rCy, outerR, P.green, {
    st: 3.4,
    a: rightA,
    glow: 14 * tCond,
    main: true,
  });
  // Crisp tick notches along outer ring to signify frozen history
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * Math.PI * 2;
    g.line(
      [
        rCx + Math.cos(th) * (outerR - 6),
        rCy + Math.sin(th) * (outerR - 6),
        rCx + Math.cos(th) * (outerR + 6),
        rCy + Math.sin(th) * (outerR + 6),
      ],
      P.green,
      1.8,
      rightA * tCond * 0.75,
    );
  }
  g.tex(`H = (s_0, \\dots, s_t)`, rCx, rCy - outerR + 36, 24, 'formula', {
    color: P.green,
    a: rightA * mix(0.45, 1.0, tCond),
  });

  // Inner Cyan Ring: Inner Conditional Expectation over a_t
  const innerCx = rCx - 38;
  const innerCy = rCy + 24;
  const innerR = 114;
  drawRing(g, innerCx, innerCy, innerR, P.cyan, {
    st: 3.2,
    a: rightA,
    glow: 12 * tCond,
    main: true,
  });
  g.tex(`\\mathbb{E}[\\cdot \\mid H]`, innerCx, innerCy - innerR + 30, 22, 'formula', {
    color: P.lightCyan,
    a: rightA * mix(0.45, 1.0, tCond),
  });

  // A stays inside inner cyan ring; once B exits, inner expectation resolves to = 0
  g.tex(`A`, innerCx - 24, innerCy + 16, 36, 'formula', {color: P.cyan, a: rightA});
  if (tPull > 0.35) {
    const zeroInnerA = ease((tPull - 0.35) / 0.65);
    g.tex(`\\to 0`, innerCx + 34, innerCy + 16, 30, 'formula', {
      color: P.green,
      a: rightA * zeroInnerA,
    });
  }

  // Golden constant block B: starts inside inner ring, hardens on fixed, smoothly slides out across inner boundary on pull!
  const bX = mix(innerCx + 42, rCx + 142, tPull);
  const bY = mix(innerCy + 14, rCy + 18, tPull);
  const bSize = 60;
  // Trail arrow showing B pulling straight out of inner expectation
  if (tPull > 0.05) {
    g.line(
      [innerCx + 58, innerCy + 14, bX - bSize * 0.5 - 8, bY],
      P.gold,
      2.6,
      rightA * tPull * 0.85,
      true,
      false,
      true,
      8,
    );
  }
  g.gradRect([bX - bSize * 0.5, bY - bSize * 0.5, bSize, bSize], P.gold, P.orange, {
    dir: 'y',
    line: P.gold,
    st: 2.6,
    a: rightA * mix(0.75, 1.0, tFixed),
    glow: 14 * tFixed,
    main: true,
  });
  g.tex(`B`, bX, bY, 32, 'formula', {color: P.bg, a: rightA});

  safeText(g, 'Tower Property', rCx - 115, 774, 24, 'anchor', {color: P.green, a: rightA, align: 'center', weight: 700});
  safeText(g, 'Conditioned Constant', rCx + 122, 774, 23, 'anchor', {color: P.gold, a: rightA * tFixed, align: 'center'});
}

// ---------------------------------------------------------------------------
// Scene 09: Reward-to-Go Intuition (Sliding Causal Cursor + Past Locks + Future Accumulator)
// ---------------------------------------------------------------------------
function s09RewardToGoIntuition(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tCausal = on(b, 'causal', 42);
  const tScore = on(b, 'score', 38);
  const tRtg = on(b, 'rtg', 42);
  const tPast = on(b, 'past', 48);
  const tFuture = on(b, 'future', 44);

  // Top Causal Policy Gradient Formula
  if (tCausal > 0.005) {
    g.tex(`\\nabla_\\theta \\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_\\theta}\\!\\left[\\sum_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)}\\;\\textcolor{${P.gold}}{R_{\\ge t}}\\right]`, 960, 128, 36, 'formula', {
      color: P.white,
      a: intro * clamp(tCausal * 1.4),
      write: tCausal,
    });
  }

  // Luminous Central Timeline Ribbon (T = 8 steps: j = 0..7)
  const N = 8;
  const x0 = 198;
  const x1 = 1722;
  const tlY = 468;
  const stepX = (x1 - x0) / (N - 1);

  // Smooth continuous floating-point cursor gliding along decision step t (1.5 -> 3.0 -> 4.0)
  const tCur = mix(1.6, 3.0, tScore) + mix(0.0, 1.0, tPast);
  const curX = x0 + tCur * stepX;

  // Past timeline rail (dim axis gray) & Future timeline rail (luminous emerald green)
  g.line([x0 - 28, tlY, curX, tlY], P.axis, 3.2, intro * 0.7, false, true);
  g.line([curX, tlY, x1 + 32, tlY], P.green, 4.0, intro * 0.95, true, true, false, 12);

  // Golden Accumulator Vessel centered under the future side
  const accX = mix(1210, 1340, tPast);
  const accY = 678;
  const accW = 248;
  const accH = 68;
  const accA = intro * mix(0.45, 1.0, tRtg);
  g.gradRect([accX - accW * 0.5, accY - accH * 0.5, accW, accH], P.gold, P.orange, {
    dir: 'x',
    line: P.gold,
    st: 2.6,
    a: accA,
    glow: 14 * tFuture,
    main: true,
  });
  g.tex(`R_{\\ge t}`, accX, accY, 32, 'formula', {color: P.bg, a: accA});

  // Discrete step nodes & reward stems
  const rewardHeights = [82, 108, 72, 118, 94, 128, 86, 114];
  for (let j = 0; j < N; j++) {
    const nx = x0 + j * stepX;
    // Continuous smooth blend: 0 = future (emerald), 1 = past (locked gray)
    const pastBlend = clamp((tCur - j - 0.15) / 0.55);
    const [futA, pastA] = crossfade(pastBlend);
    const rh = rewardHeights[j];

    // Past side: dimmed stem + sleek vector padlock above
    if (pastA > 0.01) {
      g.line([nx, tlY, nx, tlY - rh * 0.72], P.axis, 2.2, intro * pastA * 0.55, false, true);
      g.dot(nx, tlY, 7.5, P.axis, intro * pastA * 0.75);
      drawPadlock(g, nx, tlY - rh * 0.72 - 22, 1.05, P.axis, intro * pastA * 0.85);
    }

    // Future side: glowing emerald stem + convergence Bezier arc down into golden accumulator
    if (futA > 0.01) {
      g.line([nx, tlY, nx, tlY - rh], P.green, 3.2, intro * futA * 0.92, false, true, false, 10 * tFuture);
      drawGlowDot(g, nx, tlY - rh, 7.5, P.green, {a: intro * futA, glow: 12});
      drawGlowDot(g, nx, tlY, 8.0, P.lightCyan, {a: intro * futA, glow: 10});

      // Flowing emerald Bezier arc from below step index into golden accumulator
      g.bezier(
        [nx, tlY + 54],
        [nx, tlY + 128],
        [mix(nx, accX, 0.7), accY - accH * 0.5 - 34],
        [accX + clamp((j - tCur) / 4 - 0.5) * 90 - 20, accY - accH * 0.5 - 4],
        P.green,
        {st: 2.2, a: intro * futA * mix(0.45, 0.92, tRtg), arrow: true, glow: 8 * tFuture, main: true},
      );
    }

    // Step index label cleanly nestled below timeline and above Bezier takeoff
    g.tex(j === N - 1 ? 'T-1' : String(j), nx, tlY + 32, 22, 'number', {
      color: pastBlend > 0.5 ? P.axis : P.gloss,
      a: intro * 0.85,
    });
  }

  // Golden Decision Cursor at current step t (stops cleanly above step index)
  g.line([curX, 272, curX, tlY - 22], P.gold, 2.8, intro * 0.92, false, true, true, 10);
  drawRing(g, curX, tlY, 22, P.gold, {st: 3.4, a: intro, glow: 14, main: true});
  g.tex(`t`, curX, 248, 30, 'formula', {color: P.gold, a: intro});

  // Sparse left / right directional labels
  safeText(g, 'Past Locked', 355, 290, 25, 'anchor', {color: P.axis, a: intro * mix(0.55, 1.0, tPast), weight: 700});
  safeText(g, 'Reward-to-Go', 1425, 290, 25, 'anchor', {color: P.green, a: intro * mix(0.55, 1.0, tFuture), weight: 700});

  // Lower Reward-to-Go definition formula (well above y = 890 subtitle band)
  if (tRtg > 0.005) {
    g.tex(`\\textcolor{${P.gold}}{R_{\\ge t}} = \\sum_{j=t}^{T-1} \\gamma^{j-t}\\,\\textcolor{${P.green}}{R(s_j, a_j)}`, 565, 786, 34, 'formula', {
      color: P.white,
      a: intro * clamp(tRtg * 1.4),
      write: tRtg,
    });
  }
}

// ---------------------------------------------------------------------------
// Scene 10: State-Dependent Baseline Invariance Setup (Zero Bias Proof)
// ---------------------------------------------------------------------------
function s10BaselineInvarianceSetup(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tBase = on(b, 'base', 42);
  const tNoDep = on(b, 'nodep', 40);
  const tFocus = on(b, 'focus', 42);
  const tPull = on(b, 'pull', 42);
  const tZero = on(b, 'zero', 38);
  const tSub = on(b, 'sub', 44);
  const tUnb = on(b, 'unbiased', 40);

  // Top Equation: smooth phaseSwap from causal gradient to baseline-subtracted gradient
  const [preA, postA] = phaseSwap(tSub);
  if (preA > 0.01) {
    g.tex(`\\nabla_\\theta \\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_\\theta}\\!\\left[\\sum_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)}\\;\\textcolor{${P.gold}}{R_{\\ge t}}\\right]`, 960, 138, 36, 'formula', {
      color: P.white,
      a: intro * preA,
    });
  }
  if (postA > 0.01) {
    g.tex(`\\nabla_\\theta \\eta(\\theta) = \\mathbb{E}_{\\tau \\sim P_\\theta}\\!\\left[\\sum_{t=0}^{T-1} \\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)}\\Big(\\textcolor{${P.gold}}{R_{\\ge t}} - \\textcolor{${P.purple}}{B(s_t)}\\Big)\\right]`, 960, 138, 35, 'formula', {
      color: P.white,
      a: intro * postA,
    });
  }

  // Smooth purple Bezier glide arc bringing -B(s_t) up toward the parentheses on sub cue
  if (tBase > 0.02) {
    g.bezier(
      [625, 386],
      [780, 265],
      [1210, 252],
      [1370, 178],
      P.purple,
      {
        st: 2.6,
        a: intro * mix(0.22, 0.85, tSub) * (1 - tUnb * 0.45),
        t: clamp(tBase * 0.45 + tSub * 0.55),
        arrow: true,
        dashed: true,
        glow: 10 * tSub,
      },
    );
  }

  // === LEFT PANEL (x = 150..935, y = 310..790): State-Only Dependency Graph ===
  const sX = 252;
  const sY = 556;
  const bX = 590;
  const bY = 412;
  const aX = 590;
  const aY = 688;
  const rX = 842;
  const rY = 688;

  // State s_t node
  drawRing(g, sX, sY, 44, P.lightCyan, {st: 3.2, a: intro, glow: 12, main: true});
  g.tex(`s_t`, sX, sY, 34, 'formula', {color: P.white, a: intro});

  // Upper purple dependency arrow: s_t -> B(s_t)
  const baseA = intro * mix(0.38, 1.0, tBase);
  g.bezier(
    [sX + 38, sY - 24],
    [sX + 128, bY + 8],
    [bX - 135, bY],
    [bX - 64, bY],
    P.purple,
    {st: 3.4, a: baseA, t: clamp(intro * 0.4 + tBase * 0.6), arrow: true, glow: 12 * tBase, main: true},
  );
  // Purple baseline node B(s_t)
  g.gradRect([bX - 60, bY - 36, 120, 72], P.purple, P.magenta, {
    dir: 'x',
    line: P.purple,
    st: 2.6,
    a: baseA,
    glow: 14 * tBase,
    main: true,
  });
  g.tex(`B(s_t)`, bX, bY, 28, 'formula', {color: P.white, a: baseA});
  safeText(g, 'State Baseline', bX, bY - 58, 24, 'anchor', {color: P.purple, a: baseA, weight: 700});

  // Lower cyan policy arrow: s_t -> a_t -> R_{\ge t}
  g.bezier(
    [sX + 38, sY + 24],
    [sX + 128, aY - 8],
    [aX - 135, aY],
    [aX - 46, aY],
    P.cyan,
    {st: 3.0, a: intro * 0.92, arrow: true, glow: 8, main: true},
  );
  drawRing(g, aX, aY, 40, P.cyan, {st: 3.0, a: intro * 0.95, glow: 10, main: true});
  g.tex(`a_t`, aX, aY, 32, 'formula', {color: P.white, a: intro * 0.95});
  g.tex(`\\pi_\\theta`, 408, 668, 26, 'formula', {color: P.cyan, a: intro * 0.85});

  // Action -> Future Return R_{\ge t}
  g.line([aX + 44, aY, rX - 54, rY], P.gold, 2.8, intro * 0.9, true, true, false, 8);
  drawRing(g, rX, rY, 44, P.gold, {st: 2.8, a: intro * 0.92, glow: 10, main: true});
  g.tex(`R_{\\ge t}`, rX, rY, 28, 'formula', {color: P.gold, a: intro * 0.95});

  // Dashed coral separation + Cross between a_t and B(s_t) (zero dependence on a_t!)
  const sepA = intro * tNoDep;
  if (sepA > 0.01) {
    g.line([bX, bY + 46, aX, aY - 48], P.coral, 2.4, sepA * 0.85, false, true, true);
    drawCross(g, bX, 0.5 * (bY + aY), 22, P.coral, {st: 3.8, a: sepA, glow: 12});
    safeText(g, 'Independent', bX + 98, 0.5 * (bY + aY), 22, 'anchor', {color: P.coral, a: sepA, align: 'left'});
  }

  // === RIGHT PANEL (x = 1005..1830, y = 320..790): Isomorphic Zero-Bias Proof ===
  // Refined luminous vertical accent rule & sleek open top/bottom hairlines (no box/card!)
  g.line([1005, 336, 1005, 774], P.purple, 3.2, intro * mix(0.45, 0.95, tFocus), false, true, false, 10 * tFocus);
  g.line([1005, 336, 1745, 336], P.axis, 1.4, intro * 0.35, false, true);
  g.line([1005, 774, 1745, 774], P.axis, 1.4, intro * 0.35, false, true);

  const prX = 1418;
  // Line 1: Expectation of score times B(s_t)
  if (tFocus > 0.005) {
    g.tex(`\\mathbb{E}_{\\tau}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)}\\,\\textcolor{${P.purple}}{B(s_t)}\\right]`, prX, 392, 33, 'formula', {
      color: P.white,
      a: intro * clamp(tFocus * 1.4),
      write: tFocus,
    });
  }

  // Line 2: Pull B(s_t) outside inner expectation over a_t -> = 0
  if (tPull > 0.005) {
    g.tex(`= \\mathbb{E}_{s_t}\\!\\left[\\textcolor{${P.purple}}{B(s_t)}\\,\\underset{\\textcolor{${P.green}}{=\\,0}}{\\mathbb{E}_{a_t \\sim \\pi_\\theta(\\cdot\\mid s_t)}\\!\\left[\\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t\\mid s_t)}\\right]}\\right] = \\textcolor{${P.green}}{0}`, prX, 556, 27, 'formula', {
      color: P.white,
      a: intro * clamp(tPull * 1.4),
      write: tPull,
    });
  }

  // Bottom right: Emerald Zero-Bias confirmation ring + checkmark
  const unbA = intro * mix(0.0, 1.0, clamp(tZero * 0.45 + tUnb * 0.55));
  if (unbA > 0.01) {
    const chkX = 1322;
    const chkY = 724;
    drawRing(g, chkX, chkY, 28, P.green, {st: 3.2, a: unbA, glow: 14, main: true});
    drawCheck(g, chkX, chkY, 22, P.green, {st: 3.6, a: unbA, glow: 14});
    safeText(g, 'Zero Bias', chkX + 116, chkY, 30, 'anchor', {
      color: P.green,
      a: unbA,
      align: 'center',
      weight: 700,
    });
    // subtle luminous arrow head at right edge of proof bar to balance main width
    drawArrowHead(g, 1742, chkY, 0, 12, P.green, unbA * 0.5, 2.2, 6);
    g.line([1524, chkY, 1740, chkY], P.green, 2.0, unbA * 0.55, false, true, true);
  }
}

// ---------------------------------------------------------------------------
// Act 1 Registry & Export
// ---------------------------------------------------------------------------
const scenes: Record<string, Draw> = {
  s01_quarter_finale_roadmap: s01QuarterFinaleRoadmap,
  s02_expected_return_objective: s02ExpectedReturnObjective,
  s03_expectation_gradient_trap: s03ExpectationGradientTrap,
  s04_reinforce_log_derivative: s04ReinforceLogDerivative,
  s05_weighted_likelihood_intuition: s05WeightedLikelihoodIntuition,
  s06_zero_expected_score_lemma: s06ZeroExpectedScoreLemma,
  s07_causality_proof_plate: s07CausalityProofPlate,
  s08_tower_property_clarification: s08TowerPropertyClarification,
  s09_reward_to_go_intuition: s09RewardToGoIntuition,
  s10_baseline_invariance_setup: s10BaselineInvarianceSetup,
};

export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
