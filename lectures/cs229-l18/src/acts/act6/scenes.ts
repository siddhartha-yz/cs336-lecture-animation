// CS229-L18 Act 6 (s51..s60) — True 3B1B v4 Gold Standard
// Pure-English minimalist geometry canvas, zero CJK, zero camera jitter, zero text clutter.
// Cotton-Paper Plate #3: s54_unified_rlvr_derivation_plate (all other 9 scenes velvet #000000).
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {
  createAxes2D,
  crossfade,
  drawAxes2D,
  drawCross,
  drawCurve2D,
  drawGlowDot,
  drawRing,
  on,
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
import {PAPER_INK} from '../../paper-texture';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;

// ---------------------------------------------------------------------------
// Deterministic geometry helpers (zero Math.random, zero idle jitter)
// ---------------------------------------------------------------------------

function hash01(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function cubicPt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

function regularPoly(cx: number, cy: number, r: number, sides: number, rot = -Math.PI / 2): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function drawStar(
  g: Stage,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  color: string,
  a: number,
  glow = 12,
  points = 4,
): void {
  if (a <= 0 || rOuter <= 0.5) return;
  const pts: Point[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const ang = -Math.PI / 2 + (i / (points * 2)) * Math.PI * 2;
    pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
  }
  g.poly(pts, {fill: color, line: P.white, st: 0.9, a, fillAlpha: 0.92, glow, main: false});
}

function drawCheck(g: Stage, cx: number, cy: number, r: number, color: string, a: number, st = 3.2, glow = 8): void {
  if (a <= 0) return;
  g.path(
    [
      [cx - r * 0.65, cy + r * 0.05],
      [cx - r * 0.14, cy + r * 0.56],
      [cx + r * 0.72, cy - r * 0.52],
    ],
    color,
    st,
    a,
    false,
    false,
    glow,
  );
}

// ===========================================================================
// s51: Zero-Reward Cold-Start Trap
// ===========================================================================
function s51_zero_reward_cold_start_trap(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tVast = on(b, 'vast', 48);
  const tFocus = on(b, 'focus', 36);
  const tNonzero = on(b, 'nonzero', 40);
  const tRollouts = on(b, 'rollouts', 54);
  const tMean = on(b, 'mean', 36);
  const tVanish = on(b, 'vanish', 36);
  const tStall = on(b, 'stall', 40);

  // Left: Deep-space token-chain search arena (x: 96..1060, y: 120..760)
  const ox = 152;
  const oy = 445;

  // Faint geometric search lattice showing astronomically vast thought-chain space
  const treeA = intro * mix(0.32, 0.88, tVast);
  const depths = [
    {x: 325, ys: [240, 345, 445, 545, 650]},
    {x: 545, ys: [165, 245, 320, 395, 470, 545, 620, 700]},
    {x: 785, ys: [145, 210, 275, 340, 405, 470, 535, 600, 665, 730]},
    {x: 1005, ys: [150, 220, 290, 360, 430, 500, 570, 640, 710]},
  ];
  for (let d = 0; d < depths.length; d++) {
    const layer = depths[d];
    const layerA = treeA * ease((tVast * 1.35 + 0.25 - d * 0.22) / 0.45);
    if (layerA <= 0.01) continue;
    for (let j = 0; j < layer.ys.length; j++) {
      const ny = layer.ys[j];
      const prevX = d === 0 ? ox : depths[d - 1].x;
      const prevYs = d === 0 ? [oy] : depths[d - 1].ys;
      const pi = Math.min(prevYs.length - 1, Math.floor((j / layer.ys.length) * prevYs.length));
      g.line([prevX, prevYs[pi], layer.x, ny], P.blue, 1.1, layerA * 0.24, false, d === 2);
      g.dot(layer.x, ny, 2.8, P.lightCyan, layerA * 0.34, false);
    }
  }

  // Main structural framing arc of the search cone (main bounds)
  g.path(
    [
      [ox, oy],
      [420, 140],
      [1040, 128],
    ],
    P.blue,
    1.6,
    intro * 0.48,
    true,
    true,
  );
  g.path(
    [
      [ox, oy],
      [420, 748],
      [1040, 760],
    ],
    P.blue,
    1.6,
    intro * 0.48,
    true,
    true,
  );

  // Prompt origin node x
  drawGlowDot(g, ox, oy, 11, P.cyan, {a: intro, glow: 14, main: true});
  g.tex('x', ox - 28, oy + 2, 30, 'formula', {color: P.cyan, a: intro, align: 'right', write: 1});

  // Distant tiny emerald valid-reasoning island (R = 1) in upper-right void
  const tgtX = 995;
  const tgtY = 176;
  const islandA = intro * mix(0.28, 1, tFocus);
  drawRing(g, tgtX, tgtY, 34, P.green, {st: 2.2, a: islandA * mix(0.45, 0.95, tNonzero), glow: 12});
  drawRing(g, tgtX, tgtY, 18, P.green, {st: 2.6, a: islandA, glow: 14});
  drawGlowDot(g, tgtX, tgtY, 7, P.green, {a: islandA, glow: 16});
  g.tex(`\\textcolor{${P.green}}{R = 1}`, tgtX, tgtY - 52, 26, 'formula', {
    color: P.green,
    a: islandA,
    write: 1,
  });

  // 8 rollout trajectories from x: all 8 miss the tiny emerald island and end at muted 0
  const rolloutEnds: Point[] = [
    [940, 268],
    [972, 326],
    [912, 386],
    [964, 444],
    [926, 502],
    [978, 560],
    [904, 620],
    [956, 686],
  ];
  for (let i = 0; i < 8; i++) {
    const rProg = ease((tRollouts * 1.45 - i * 0.06) / 0.72);
    const end = rolloutEnds[i];
    const wobble = (hash01(5100 + i) - 0.5) * 90;
    const c1: Point = [mix(ox, end[0], 0.36), mix(oy, end[1], 0.34) + wobble];
    const c2: Point = [mix(ox, end[0], 0.72), mix(oy, end[1], 0.82) - wobble * 0.55];
    // Smooth color crossfade from searching cyan to dead-gray miss once rollout lands
    const landT = ease((rProg - 0.82) / 0.18);
    const [aSearch, aMiss] = crossfade(landT);
    const baseA = intro * mix(0.18, 0.92, tRollouts);
    if (rProg > 0.01) {
      g.bezier([ox, oy], c1, c2, end, P.lightCyan, {
        st: 2.5,
        a: baseA * aSearch * 0.85,
        t: rProg,
        glow: 6,
      });
      g.bezier([ox, oy], c1, c2, end, P.axis, {
        st: 2.4,
        a: baseA * aMiss * 0.88,
        t: rProg,
      });
    }
    if (landT > 0.01) {
      drawCross(g, end[0], end[1], 8.5, P.gloss, {st: 2.2, a: baseA * landT * 0.85, glow: 0});
      g.text('0', end[0] + 22, end[1], 21, 'number', {color: P.gloss, a: baseA * landT * 0.9, align: 'left'});
    }
  }
  safeText(g, 'All-Zero Rollouts', 560, 818, 25, 'anchor', {
    color: P.gloss,
    a: intro * mix(0.35, 1, tRollouts),
  });

  // Right Panel: GRPO Arithmetic & Zero-Gradient Lock (x: 1125..1825, y: 125..815)
  const panelX0 = 1135;
  const panelX1 = 1815;
  const zeroY = 310;

  // Baseline axis R_bar = 0
  const meanA = intro * mix(0.28, 1, tMean);
  g.line([panelX0, zeroY, panelX1, zeroY], P.white, 2.4, meanA, false, true);
  g.tex(`\\bar{R} = 0`, panelX0 + 6, zeroY - 34, 28, 'formula', {
    color: P.gloss,
    a: meanA,
    align: 'left',
    write: 1,
  });

  // 8 flat zero-height advantage bars pinned dead on zeroY
  const barStep = (panelX1 - panelX0 - 60) / 8;
  for (let i = 0; i < 8; i++) {
    const bx = panelX0 + 36 + i * barStep;
    const barW = barStep - 14;
    // Tiny dying pulse during rollout landing, strictly 0 once settled
    const settle = ease((tMean - 0.15) / 0.5);
    const residualH = mix(10, 3, settle);
    g.data([bx, zeroY - residualH * 0.5, barW, residualH], P.axis, meanA * 0.9);
    g.text(String(i + 1), bx + barW * 0.5, zeroY + 26, 20, 'number', {
      color: P.gloss,
      a: meanA * 0.82,
    });
  }

  // Crisp sequential equations (non-overlapping vertical lanes, write finishes clean outside stableFrames)
  if (tMean > 0.01) {
    g.tex(`\\bar{R} = \\frac{1}{8}\\sum_{i=1}^{8} R_i = 0`, 1475, 430, 32, 'formula', {
      color: P.white,
      a: tMean,
      write: tMean,
    });
  }
  if (tVanish > 0.01) {
    g.tex(`\\hat{A}_i = R_i - \\bar{R} = \\textcolor{${P.coral}}{0}`, 1475, 526, 36, 'formula', {
      color: P.white,
      a: tVanish,
      write: tVanish,
    });
  }

  // Bottom-Right Gradient Signal Meter (flatlines to zero)
  const meterX0 = 1150;
  const meterX1 = 1800;
  const meterY = 695;
  const meterA = intro * mix(0.32, 1, tStall);
  g.rect([meterX0, 622, meterX1 - meterX0, 146], P.axis, 1.8, meterA * 0.78, true);

  // Oscilloscope trace: subtle cyan wave smoothly damped to absolute flatline on stall
  const wavePts: Point[] = [];
  const amp = mix(28, 0, tStall);
  for (let k = 0; k <= 64; k++) {
    const f = k / 64;
    const sx = mix(meterX0 + 24, meterX1 - 24, f);
    const env = Math.sin(f * Math.PI);
    const dy = Math.sin(f * Math.PI * 6) * amp * env;
    wavePts.push([sx, meterY + dy]);
  }
  const [aLive, aDead] = crossfade(tStall);
  g.path(wavePts, P.cyan, 2.8, meterA * aLive, false, false, 8);
  g.path(wavePts, P.coral, 3.0, meterA * aDead, false, false, 10);
  if (tStall > 0.01) {
    g.tex(`\\nabla_\\theta J(\\theta) = \\textcolor{${P.coral}}{0}`, 1475, 654, 30, 'formula', {
      color: P.white,
      a: tStall,
      write: tStall,
    });
  }
  safeText(g, 'Zero Gradient', 1475, 818, 26, 'anchor', {
    color: P.coral,
    a: intro * mix(0.25, 1, tStall),
    weight: 700,
  });
}

// ===========================================================================
// s52: Llama 4 vs Qwen / DeepSeek (0/8 Stall vs 1/8 Spark -> Bootstrap)
// ===========================================================================
function s52_llama4_vs_qwen_deepseek(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tLlama = on(b, 'llama', 42);
  const tFocus = on(b, 'focus', 36);
  const tQwen = on(b, 'qwen', 40);
  const tSpark = on(b, 'spark', 42);
  const tPlus = on(b, 'plus78', 36);
  const tBoot = on(b, 'bootstrap', 60);

  // Center subtle divider
  g.line([960, 100, 960, 825], P.axis, 1.5, intro * 0.45, false, false, true);

  // ---- LEFT SIDE: No Initial Thinking (Llama 4 · Zero-Reward Stall) ----
  const leftDim = mix(1, 0.58, tQwen * 0.7);
  const lA = intro * leftDim;
  safeText(g, 'Llama 4', 480, 94, 30, 'anchor', {color: P.gloss, a: lA, weight: 700});
  safeText(g, 'Zero-Reward Stall', 480, 132, 22, 'gloss', {color: P.coral, a: lA * mix(0.4, 1, tFocus)});

  // Upper-left: 8 rollout rays, all 0/8 misses
  const lOx = 135;
  const lOy = 290;
  drawGlowDot(g, lOx, lOy, 9, P.axis, {a: lA, glow: 4, main: true});
  for (let i = 0; i < 8; i++) {
    const ty = mix(185, 395, i / 7);
    const tx = 650 + (i % 2) * 28;
    const prog = ease((tLlama * 1.4 + 0.3 - i * 0.05) / 0.7);
    const c1: Point = [mix(lOx, tx, 0.4), mix(lOy, ty, 0.35)];
    const c2: Point = [mix(lOx, tx, 0.75), ty];
    g.bezier([lOx, lOy], c1, c2, [tx, ty], P.axis, {st: 2.2, a: lA * 0.85, t: prog});
    if (prog > 0.88) {
      const mA = lA * ease((prog - 0.88) / 0.12);
      drawCross(g, tx + 16, ty, 7, P.coral, {st: 2.0, a: mA * 0.85, glow: 0});
    }
  }
  g.tex(`0/8`, 790, 290, 38, 'formula', {color: P.coral, a: lA * mix(0.35, 1, tLlama), write: 1});

  // Lower-left: 2D Iteration vs Pass Rate plot flatlined at 0
  const axL = createAxes2D({
    x0: 155,
    y0: 765,
    x1: 865,
    y1: 490,
    xRange: [0, 4],
    yRange: [0, 1],
  });
  drawAxes2D(g, axL, {
    a: lA,
    xTicks: [1, 2, 3, 4],
    yTicks: [0, 0.5, 1],
    yFmt: v => (v === 0 ? '0' : v === 1 ? '1' : '0.5'),
    gridAlpha: 0.12,
    main: true,
  });
  drawCurve2D(g, axL, () => 0.01, {
    color: P.coral,
    st: 4.0,
    a: lA * mix(0.3, 1, tLlama),
    t: mix(0.25, 1, tLlama),
    glow: 8,
  });
  for (let k = 1; k <= 4; k++) {
    const dotA = lA * ease((tLlama * 1.2 - (k - 1) * 0.2) / 0.3);
    g.dot(axL.px(k), axL.py(0.01), 6, P.coral, dotA, false, 6);
  }
  if (tFocus > 0.01) {
    g.tex(`\\bar{R} = 0,\\; \\hat{A}_i = 0`, 510, 580, 32, 'formula', {
      color: P.coral,
      a: lA * tFocus,
      write: tFocus,
    });
  }
  safeText(g, 'RL Iteration', 510, 822, 21, 'gloss', {color: P.gloss, a: lA * 0.85});

  // ---- RIGHT SIDE: Seeded Thinking (Qwen / DeepSeek · 1/8 Spark -> Bootstrap) ----
  const rA = intro * mix(0.34, 1, tQwen);
  safeText(g, 'Qwen / DeepSeek', 1440, 94, 30, 'anchor', {color: P.white, a: rA, weight: 700});
  safeText(g, '1/8 Spark -> Bootstrap', 1440, 132, 22, 'gloss', {
    color: P.green,
    a: rA * mix(0.35, 1, tSpark),
  });

  // Upper-right: 8 rollout rays; rollout #2 ignites emerald at spark, then 3/8 -> 5/8 -> 7/8 on bootstrap!
  const rOx = 1040;
  const rOy = 290;
  drawGlowDot(g, rOx, rOy, 10, P.gold, {a: rA, glow: 14, main: true});
  // Order in which rollouts flip to green as bootstrap progresses
  const greenAt = [0.22, 0.55, 0.0, 0.38, 0.72, 0.86, 0.12, 1.2];
  for (let i = 0; i < 8; i++) {
    const ty = mix(185, 395, i / 7);
    const tx = 1480 + (i % 2) * 24;
    const prog = ease((tQwen * 1.3 + 0.35 - i * 0.04) / 0.65);
    const c1: Point = [mix(rOx, tx, 0.4), mix(rOy, ty, 0.35)];
    const c2: Point = [mix(rOx, tx, 0.75), ty];

    const isSeed = i === 2;
    const winT = isSeed
      ? tSpark
      : tBoot > 0.01
        ? ease((tBoot - greenAt[i]) / 0.16)
        : 0;
    const [aFail, aWin] = crossfade(winT);

    g.bezier([rOx, rOy], c1, c2, [tx, ty], P.axis, {st: 2.2, a: rA * aFail * 0.78, t: prog});
    g.bezier([rOx, rOy], c1, c2, [tx, ty], P.green, {st: 3.2, a: rA * aWin, t: prog, glow: 12});

    if (prog > 0.85) {
      const mA = rA * ease((prog - 0.85) / 0.15);
      drawCross(g, tx + 16, ty, 6.5, P.coral, {st: 1.8, a: mA * aFail * 0.8, glow: 0});
      drawStar(g, tx + 18, ty, 10.5, 4.5, P.green, mA * aWin, 14);
    }
  }

  // Compact advantage readout beside rollouts (+7/8 vs -1/8)
  const advX = 1605;
  const advZeroY = 328;
  const advA = rA * tPlus;
  if (advA > 0.01) {
    g.line([advX, advZeroY, 1825, advZeroY], P.gloss, 1.8, advA * 0.85);
    // +7/8 tall emerald bar
    const hPos = 112 * tPlus;
    g.gradRect([advX + 12, advZeroY - hPos, 30, hPos], P.green, P.cyan, {
      dir: 'y',
      line: P.white,
      st: 1.2,
      a: advA,
      glow: 10,
      main: false,
    });
    // Seven -1/8 coral bars
    for (let j = 0; j < 7; j++) {
      const bx = advX + 52 + j * 23;
      const hNeg = 18 * tPlus;
      g.data([bx, advZeroY, 16, hNeg], P.coral, advA * 0.88);
    }
    g.tex(`\\textcolor{${P.green}}{+\\tfrac{7}{8}}`, advX + 27, advZeroY - 134, 26, 'formula', {
      color: P.green,
      a: advA,
      write: tPlus,
    });
    g.tex(`\\textcolor{${P.coral}}{-\\tfrac{1}{8}}`, advX + 132, advZeroY + 42, 24, 'formula', {
      color: P.coral,
      a: advA,
      write: tPlus,
    });
  }

  // Lower-right: Bootstrapping S-curve (1/8 -> 3/8 -> 5/8 -> 7/8)
  const axR = createAxes2D({
    x0: 1085,
    y0: 765,
    x1: 1810,
    y1: 490,
    xRange: [0, 4],
    yRange: [0, 1],
  });
  drawAxes2D(g, axR, {
    a: rA,
    xTicks: [1, 2, 3, 4],
    yTicks: [0, 0.5, 1],
    yFmt: v => (v === 0 ? '0' : v === 1 ? '1' : '0.5'),
    gridAlpha: 0.12,
    main: true,
  });

  // Smooth bootstrap curve passing through (0, 0.04) -> (1, 1/8) -> (2, 3/8) -> (3, 5/8) -> (4, 7/8)
  const bootFn = (x: number) => {
    const s = 1 / (1 + Math.exp(-1.55 * (x - 2.18)));
    return clamp(mix(0.05, 0.94, s));
  };
  const curveT = mix(0.26, 1, clamp(tSpark * 0.25 + tBoot * 0.75));

  // Translucent emerald area fill under curve
  const fillPts: Point[] = [[axR.px(0), axR.py(0)]];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const xv = mix(0, 4 * curveT, i / steps);
    fillPts.push([axR.px(xv), axR.py(bootFn(xv))]);
  }
  fillPts.push([axR.px(4 * curveT), axR.py(0)]);
  g.poly(fillPts, {fill: P.green, fill2: P.cyan, a: rA * 0.9, fillAlpha: 0.22, main: false});

  drawCurve2D(g, axR, bootFn, {
    color: P.green,
    st: 4.2,
    a: rA,
    t: curveT,
    glow: 12,
  });

  const milestones: readonly [number, number, string][] = [
    [1, 0.125, '1/8'],
    [2, 0.375, '3/8'],
    [3, 0.625, '5/8'],
    [4, 0.875, '7/8'],
  ];
  for (let k = 0; k < milestones.length; k++) {
    const [mx, my, lbl] = milestones[k];
    const mA = rA * ease((curveT * 4 - mx + 0.25) / 0.35);
    if (mA <= 0.01) continue;
    const sx = axR.px(mx);
    const sy = axR.py(my);
    drawGlowDot(g, sx, sy, 7.5, k === 0 ? P.gold : P.green, {a: mA, glow: 12});
    g.text(lbl, sx - 10, sy - 24, 21, 'number', {
      color: k === 0 ? P.gold : P.green,
      a: mA,
      align: 'right',
    });
  }
  safeText(g, 'RL Iteration', 1448, 822, 21, 'gloss', {color: P.gloss, a: rA * 0.85});
}

// ===========================================================================
// s53: SFT Self-Reflection & Pretraining Seeds -> Nonzero Seed Core
// ===========================================================================
function s53_sft_reflection_and_pretraining_seeds(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tPath = on(b, 'pathways', 36);
  const tSft = on(b, 'sft', 42);
  const tRefl = on(b, 'reflect', 44);
  const tFocus = on(b, 'focus', 36);
  const tLatch = on(b, 'latch', 42);
  const tPre = on(b, 'pretrain', 44);
  const tHab = on(b, 'habits', 44);

  // ---- UPPER-LEFT: SFT Self-Reflection Chain (x: 96..930, y: 120..405) ----
  const sftA = intro * mix(0.28, 1, tSft);
  safeText(g, 'SFT Self-Reflection', 500, 118, 28, 'anchor', {color: P.gold, a: sftA, weight: 700});

  const chainY = 278;
  const nodeXs = [150, 265, 380, 495, 610, 725, 840];
  for (let i = 0; i < nodeXs.length; i++) {
    const nx = nodeXs[i];
    const nA = sftA * ease((tSft * 1.4 + 0.3 - i * 0.08) / 0.5);
    if (i > 0) {
      g.line([nodeXs[i - 1] + 24, chainY, nx - 24, chainY], P.gloss, 2.2, nA * 0.65, true);
    }
    const isErr = i === 3;
    const isFixed = i >= 4;
    if (isErr) {
      const [aNorm, aErr] = crossfade(tRefl);
      g.rect([nx - 24, chainY - 24, 48, 48], P.lightCyan, 2.2, nA * aNorm, true);
      g.gradRect([nx - 24, chainY - 24, 48, 48], P.coral, P.orange, {
        line: P.coral,
        st: 2.4,
        a: nA * aErr,
        glow: 10,
        main: true,
      });
      drawCross(g, nx, chainY, 10, P.white, {st: 2.5, a: nA * aErr, glow: 0});
    } else if (isFixed) {
      const fixT = ease((tFocus - (i - 4) * 0.14) / 0.45);
      const [aPre, aFix] = crossfade(fixT);
      g.rect([nx - 24, chainY - 24, 48, 48], P.lightCyan, 2.2, nA * aPre, true);
      g.gradRect([nx - 24, chainY - 24, 48, 48], P.green, P.cyan, {
        line: P.green,
        st: 2.4,
        a: nA * aFix,
        glow: 10,
        main: true,
      });
      if (i === 6) drawCheck(g, nx, chainY, 11, P.white, nA * aFix, 2.8, 0);
    } else {
      g.gradRect([nx - 24, chainY - 24, 48, 48], P.blue, P.cyan, {
        line: P.lightCyan,
        st: 2.0,
        a: nA * 0.9,
        glow: 4,
        main: true,
      });
    }
  }

  // Golden Self-Reflection backtracking loop arcing from node 3 back to node 1 -> correcting forward to node 4
  if (tRefl > 0.01) {
    g.bezier([495, 248], [495, 162], [265, 162], [265, 248], P.gold, {
      st: 3.4,
      a: sftA * tRefl,
      t: tRefl,
      arrow: true,
      glow: 12,
      main: true,
    });
    safeText(g, 'Check & Correct', 380, 174, 21, 'gloss', {color: P.gold, a: sftA * tRefl});
  }
  if (tFocus > 0.01) {
    g.bezier([265, 308], [340, 386], [540, 386], [610, 308], P.green, {
      st: 3.4,
      a: sftA * tFocus,
      t: tFocus,
      arrow: true,
      glow: 12,
    });
  }

  // ---- LOWER-LEFT: Pretraining Traces River (x: 96..930, y: 495..805) ----
  const preA = intro * mix(0.28, 1, tPre);
  safeText(g, 'Pretraining Reasoning', 500, 502, 28, 'anchor', {color: P.cyan, a: preA, weight: 700});

  const laneYs = [565, 620, 675, 730, 785];
  const laneLabels = ['Proofs', 'Math', 'Code', 'Forums', 'Derivations'];
  for (let r = 0; r < laneYs.length; r++) {
    const ly = laneYs[r];
    g.line([145, ly, 895, ly], P.blue, 1.4, preA * (r === 4 ? 0.56 : 0.36), false, r === 4);
    safeText(g, laneLabels[r], 130, ly, 18, 'source', {color: P.gloss, a: preA * 0.78, align: 'right'});

    // Flowing corpus blocks with glowing latent thinking segments
    for (let c = 0; c < 7; c++) {
      const seed = 5300 + r * 31 + c * 7;
      const isLatent = (r + c) % 3 === 1;
      const bw = 64 + hash01(seed) * 34;
      const bx = 158 + c * 106;
      const segA = preA * ease((tPre * 1.4 + 0.25 - c * 0.07) / 0.55);
      if (isLatent) {
        const glowT = mix(0.35, 1, tHab);
        g.gradRect([bx, ly - 12, bw, 24], P.cyan, P.purple, {
          line: P.lightCyan,
          st: 1.5,
          a: segA * glowT,
          glow: 10 * glowT,
          main: r === 2 && c === 4,
        });
      } else {
        g.rect([bx, ly - 10, bw, 20], P.axis, 1.3, segA * 0.48, false);
      }
    }
  }

  // ---- CONVERGING ZOOM RIBBONS -> NONZERO SEED CORE ----
  const coreX = 1345;
  const coreY = 465;

  // Upper zoomRibbon (SFT -> Nonzero Seed)
  if (tLatch > 0.01) {
    g.zoomRibbon([875, 920, 278], [coreX - 88, coreX - 70, coreY - 28], P.gold, {
      fill2: P.green,
      line: P.gold,
      st: 2.2,
      a: intro * tLatch,
      fillAlpha: 0.30,
      t: tLatch,
      glow: 10,
      main: true,
    });
  }
  // Lower zoomRibbon (Pretraining -> Nonzero Seed)
  if (tHab > 0.01) {
    g.zoomRibbon([895, 935, 675], [coreX - 88, coreX - 70, coreY + 28], P.cyan, {
      fill2: P.green,
      line: P.cyan,
      st: 2.2,
      a: intro * tHab,
      fillAlpha: 0.30,
      t: tHab,
      glow: 10,
      main: true,
    });
  }

  // Nonzero Seed Reactor Core + Threshold Gate
  const coreA = intro * mix(0.32, 1, tPath);
  const ignited = clamp(tLatch * 0.55 + tHab * 0.45);
  const [aWait, aLit] = crossfade(ignited);

  drawRing(g, coreX, coreY, 84, P.axis, {st: 2.4, a: coreA * aWait * 0.85, glow: 0, main: true});
  drawRing(g, coreX, coreY, 84, P.green, {st: 3.4, a: coreA * aLit, glow: 16, main: true});
  drawRing(g, coreX, coreY, 56, P.gold, {st: 2.2, a: coreA * mix(0.3, 0.92, ignited), glow: 10});
  drawStar(g, coreX, coreY, 26 * mix(0.65, 1.05, ignited), 11, P.green, coreA * mix(0.45, 1, ignited), 16);

  safeText(g, 'Nonzero Seed', coreX, coreY + 114, 26, 'anchor', {
    color: P.green,
    a: coreA,
    weight: 700,
  });

  // Rightmost RLVR Ignition Launch Meter (x: 1500..1825)
  const barX = 1540;
  const threshY = 530;
  g.line([barX - 30, threshY, 1810, threshY], P.gold, 2.0, coreA * 0.78, false, false, true);
  g.tex(`R > 0`, 1785, threshY - 24, 24, 'formula', {color: P.gold, a: coreA, align: 'right', write: 1});

  // Sweeping RLVR Scaling Curve launching out of the Nonzero Seed
  const scalePts: Point[] = [];
  const launchT = clamp(tLatch * 0.45 + tHab * 0.55);
  for (let k = 0; k <= 36; k++) {
    const f = (k / 36) * launchT;
    const sx = mix(coreX + 86, 1805, f);
    const sy = mix(coreY, 165, ease(f) * 0.92);
    scalePts.push([sx, sy]);
  }
  if (scalePts.length >= 2) {
    g.path(scalePts, P.green, 4.2, intro * mix(0.2, 1, launchT), true, false, 14);
    const tip = scalePts[scalePts.length - 1];
    drawGlowDot(g, tip[0], tip[1], 8.5, P.green, {a: intro * launchT, glow: 16});
  }
  safeText(g, 'RLVR Scale', 1735, 128, 24, 'anchor', {
    color: P.green,
    a: intro * launchT,
    weight: 700,
  });
  if (tLatch > 0.01) {
    g.tex(`P(R=1) > 0`, coreX, 275, 30, 'formula', {
      color: P.green,
      a: intro * tLatch,
      write: tLatch,
    });
  }
}

// ===========================================================================
// s54: DESIGNATED COTTON-PAPER PLATE #3 — Unified RLVR Derivation Lineage
// (300gsm Archival Cotton Rag · PAPER_INK · Zero CJK · y <= 875)
// ===========================================================================
function s54_unified_rlvr_derivation_plate(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tRoot = on(b, 'root', 36);
  const tReinf = on(b, 'reinforce', 42);
  const tPpo = on(b, 'focus', 36); // finishes at 1278+36=1314 < 1318 stableFrame!
  const tGrpo = on(b, 'grpo', 42);
  const tCispo = on(b, 'cispo', 42); // finishes at 2310+42=2352 < 2401 stableFrame!

  // 300gsm archival cotton-paper sheet (height 754 / 890 = 84.7% <= 86%, bottom = 828 <= 875!)
  const px = 96;
  const py = 74;
  const pw = 1728;
  const ph = 754;
  g.paper([px, py, pw, ph], intro, 22954);

  const carbon = PAPER_INK.carbon;
  const sepia = PAPER_INK.sepia;
  const ruleInk = PAPER_INK.faintRule;

  // Top Header + Score-Function Root + Double Booktabs Rule
  g.text('Unified Policy Gradient Lineage', 142, 118, 33, 'anchor', {
    color: carbon,
    a: intro,
    align: 'left',
    weight: 700,
  });
  if (tRoot > 0.01) {
    g.watercolor([1466, 94, 318, 44], PAPER_INK.goldWash, {
      a: intro * tRoot * 0.42,
      t: tRoot,
      style: 'wash',
      seed: 5401,
    });
  }
  g.tex(`\\textcolor{${PAPER_INK.prussian}}{\\nabla_\\theta J(\\theta)} = \\mathbb{E}\\bigl[\\nabla_\\theta \\log \\pi_\\theta \\cdot \\Psi_t\\bigr]`, 1778, 118, 25, 'formula', {
    color: carbon,
    a: intro * mix(0.38, 1, tRoot),
    align: 'right',
    write: 1,
    ink: 'fountain',
  });
  g.booktabsRule(138, 1782, 152, ruleInk, {a: intro, t: intro, double: true, seed: 5402});

  // Left vertical evolutionary spine linking the 4 rows from one root
  const spineX = 148;
  const spineEndY = mix(226, 650, clamp(tReinf * 0.15 + tPpo * 0.28 + tGrpo * 0.28 + tCispo * 0.29));
  g.inkLine([spineX, 160, spineX, spineEndY], PAPER_INK.faintRule, {
    st: 2.0,
    a: intro * 0.72,
    t: 1,
    seed: 5403,
    wobble: 0.4,
    wetTip: false,
  });

  // Row specification: 4 generously spaced archival rows
  type RowSpec = {
    name: string;
    tag: string;
    latex: string;
    texSize: number;
    y: number;
    t: number;
    activeWindow: number;
    inkColor: string;
    washColor: string;
    seed: number;
    glyph: 'reinforce' | 'ppo' | 'grpo' | 'cispo';
  };

  const rows: RowSpec[] = [
    {
      name: 'REINFORCE + Baseline',
      tag: 'On-policy · Unbiased',
      latex: `\\textcolor{${PAPER_INK.prussian}}{\\nabla_\\theta \\log \\pi_\\theta} \\cdot \\bigl(R_{\\ge t} - B(s_t)\\bigr)`,
      texSize: 30,
      y: 224,
      t: tReinf,
      activeWindow: tReinf * (1 - tPpo * 0.65),
      inkColor: PAPER_INK.prussian,
      washColor: PAPER_INK.prussianWash,
      seed: 5411,
      glyph: 'reinforce',
    },
    {
      name: 'PPO',
      tag: 'Ratio Clip · Learned Critic',
      latex: `\\min\\!\\bigl(\\textcolor{${PAPER_INK.ochre}}{r_t}\\,\\hat{A}_t,\\; \\mathrm{clip}(\\textcolor{${PAPER_INK.ochre}}{r_t},\\,1-\\epsilon,\\,1+\\epsilon)\\,\\hat{A}_t\\bigr)`,
      texSize: 29,
      y: 364,
      t: tPpo,
      activeWindow: tPpo * (1 - tGrpo * 0.65),
      inkColor: PAPER_INK.ochre,
      washColor: PAPER_INK.ochreWash,
      seed: 5422,
      glyph: 'ppo',
    },
    {
      name: 'GRPO',
      tag: 'Ratio Clip · Group Baseline',
      latex: `J_{\\mathrm{GRPO}} = \\mathbb{E}_{i,t}[C_t^{(i)}],\\;\\; \\textcolor{${PAPER_INK.emerald}}{\\hat{A}_i} = \\frac{R_i - \\bar{R}}{s_R + \\epsilon}`,
      texSize: 27,
      y: 504,
      t: tGrpo,
      activeWindow: tGrpo * (1 - tCispo * 0.65),
      inkColor: PAPER_INK.emerald,
      washColor: PAPER_INK.emeraldWash,
      seed: 5433,
      glyph: 'grpo',
    },
    {
      name: 'CISPO',
      tag: 'Weight Clip · Live Log-Grad',
      latex: `-\\mathbb{E}_{i,t}\\!\\bigl[\\textcolor{${PAPER_INK.iris}}{\\mathrm{stopgrad}}(\\min\\{r_t,\\,\\epsilon_{\\mathrm{high}}\\})\\,\\hat{A}_i\\,\\log \\pi_\\theta\\bigr]`,
      texSize: 26,
      y: 644,
      t: tCispo,
      activeWindow: tCispo,
      inkColor: PAPER_INK.iris,
      washColor: PAPER_INK.irisWash,
      seed: 5444,
      glyph: 'cispo',
    },
  ];

  // Delicate horizontal booktabs hairlines between rows
  const ruleYs = [294, 434, 574];
  for (let i = 0; i < ruleYs.length; i++) {
    const rA = intro * mix(0.24, 0.85, rows[i + 1].t);
    g.booktabsRule(176, 1782, ruleYs[i], ruleInk, {
      a: rA,
      t: 1,
      double: false,
      seed: 5450 + i,
    });
  }

  for (const row of rows) {
    const rowA = intro * mix(0.16, 1, row.t);
    // Horizontal tick branching off left spine
    g.inkLine([spineX, row.y, spineX + 18, row.y], row.inkColor, {
      st: 2.2,
      a: rowA,
      t: 1,
      seed: row.seed + 1,
      wobble: 0.35,
      wetTip: false,
    });

    // Translucent watercolor wash band highlighting active algorithm
    if (row.activeWindow > 0.02) {
      g.watercolor([174, row.y - 49, 1608, 98], row.washColor, {
        a: intro * row.activeWindow * 0.20,
        t: clamp(row.t),
        style: 'wash',
        seed: row.seed + 2,
      });
    }
    // Crisp left watercolor vertical accent bar
    g.watercolor([172, row.y - 38, 7.5, 76], row.inkColor, {
      a: rowA * 0.92,
      t: clamp(row.t + 0.25),
      style: 'bar',
      seed: row.seed + 3,
    });

    // Left column: Algorithm title + 2-word structural signature
    g.text(row.name, 198, row.y - 13, 26, 'anchor', {
      color: row.inkColor,
      a: rowA,
      align: 'left',
      weight: 700,
    });
    g.text(row.tag, 198, row.y + 22, 20, 'gloss', {
      color: sepia,
      a: rowA * 0.92,
      align: 'left',
    });

    // Center-right: Single-line fountain-pen LaTeX derivation
    if (row.t > 0.01) {
      g.tex(row.latex, 542, row.y + 2, row.texSize, 'formula', {
        color: carbon,
        a: intro * row.t,
        align: 'left',
        write: row.t,
        ink: 'fountain',
      });
    }

    // Far-right marginalia ink glyph (x: 1656..1776) illustrating geometric mechanism
    const gx = 1664;
    const gy = row.y;
    const gA = intro * row.t;
    if (gA > 0.02) {
      if (row.glyph === 'reinforce') {
        // Ascending tangent arrow with zero-baseline tick
        g.inkLine([gx, gy + 24, gx + 96, gy + 24], ruleInk, {st: 1.5, a: gA * 0.7, seed: 5461, wetTip: false});
        g.inkBezier([gx + 8, gy + 18], [gx + 34, gy + 12], [gx + 62, gy - 8], [gx + 92, gy - 26], row.inkColor, {
          st: 2.5,
          a: gA,
          arrow: true,
          seed: 5462,
        });
      } else if (row.glyph === 'ppo') {
        // Ramp with flat horizontal clip plateau
        g.inkLine([gx, gy + 26, gx + 96, gy + 26], ruleInk, {st: 1.4, a: gA * 0.65, seed: 5463, wetTip: false});
        g.inkLine([gx + 6, gy + 24, gx + 54, gy - 18], row.inkColor, {st: 2.6, a: gA, seed: 5464});
        g.inkLine([gx + 54, gy - 18, gx + 94, gy - 18], row.inkColor, {st: 2.6, a: gA, seed: 5465});
        g.dot(gx + 54, gy - 18, 4.2, row.inkColor, gA, false);
      } else if (row.glyph === 'grpo') {
        // Group of 6 micro bars centered on group mean line
        g.inkLine([gx, gy + 4, gx + 96, gy + 4], ruleInk, {st: 1.4, a: gA * 0.75, seed: 5466, wetTip: false});
        const hs = [22, -14, 28, -10, -16, 18];
        for (let k = 0; k < hs.length; k++) {
          const bx = gx + 8 + k * 14;
          const bh = hs[k];
          const c = bh > 0 ? PAPER_INK.emerald : PAPER_INK.vermilion;
          g.watercolor([bx, bh > 0 ? gy + 4 - bh : gy + 4, 9, Math.abs(bh)], c, {
            a: gA * 0.85,
            style: 'bar',
            seed: 5470 + k,
          });
        }
      } else {
        // CISPO: clipped flat weight bar + live upward log-grad arrow
        g.inkLine([gx + 6, gy + 20, gx + 50, gy - 12], row.inkColor, {st: 2.2, a: gA * 0.75, dashed: true, seed: 5481});
        g.inkLine([gx + 50, gy - 12, gx + 94, gy - 12], row.inkColor, {st: 2.4, a: gA, seed: 5482});
        g.inkBezier([gx + 10, gy + 24], [gx + 46, gy + 14], [gx + 70, gy - 4], [gx + 94, gy - 28], PAPER_INK.emerald, {
          st: 2.6,
          a: gA,
          arrow: true,
          seed: 5483,
        });
      }
    }
  }

  // Bottom double booktabs rule + exact English scholarly citation (zero CJK)
  g.booktabsRule(138, 1782, 742, ruleInk, {a: intro, t: intro, double: true, seed: 5490});
  g.text('CS229 · Lecture 18', 142, 784, 20, 'source', {
    color: sepia,
    a: intro * 0.9,
    align: 'left',
  });
  g.text('Ma & Ng, CS229 Notes, Ch. 18 & Ch. 21, pp. 224–225, 265', 1780, 784, 20, 'source', {
    color: sepia,
    a: intro * 0.95,
    align: 'right',
  });
}

// ===========================================================================
// s55: Deterministic Verifier vs LLM-as-a-Judge
// ===========================================================================
function s55_verifiable_vs_llm_judge(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tDet = on(b, 'det', 38);
  const tChecks = on(b, 'checks', 36);
  const tOpen = on(b, 'open', 40);
  const tFocus = on(b, 'focus', 36);
  const tJudge = on(b, 'judge', 46);
  const tScore = on(b, 'score', 36);

  // Subtle center contrast divider
  g.line([960, 108, 960, 825], P.axis, 1.5, intro * mix(0.25, 0.52, tFocus), false, false, true);

  // ---- LEFT: Deterministic Verifier (Precision Cyan Geometric Lock) ----
  const lA = intro * mix(0.35, 1, tDet);
  safeText(g, 'Deterministic Verifier', 485, 108, 30, 'anchor', {color: P.cyan, a: lA, weight: 700});

  const lockX = 525;
  const lockY = 445;

  // Input channels (Math, Algebra, Unit Tests)
  const detInputs: readonly [string, number][] = [
    ['Math', 245],
    ['Algebra', 445],
    ['Unit Tests', 645],
  ];
  for (let i = 0; i < detInputs.length; i++) {
    const [lbl, iy] = detInputs[i];
    const chA = lA * ease((tChecks * 1.4 + 0.35 - i * 0.12) / 0.55);
    safeText(g, lbl, 110, iy, 23, 'anchor', {color: P.white, a: chA, align: 'left'});
    g.bezier([255, iy], [345, iy], [375, mix(iy, lockY, 0.65)], [lockX - 108, mix(iy, lockY, 0.72)], P.cyan, {
      st: 2.5,
      a: chA * 0.88,
      t: clamp(tChecks * 1.2 + 0.25),
      arrow: true,
      glow: 6,
      main: true,
    });
  }

  // Sculptural precision octagonal lock core
  const octOuter = regularPoly(lockX, lockY, 104, 8, Math.PI / 8);
  const octInner = regularPoly(lockX, lockY, 72, 8, Math.PI / 8);
  g.poly(octOuter, {fill: P.blue, line: P.cyan, st: 3.0, a: lA, fillAlpha: 0.16, glow: 12, main: true});
  g.poly(octInner, {line: P.lightCyan, st: 2.0, a: lA * 0.85, fillAlpha: 0, main: false});
  // Precision radial mechanical lock pins
  for (let k = 0; k < 8; k++) {
    const ang = (k / 8) * Math.PI * 2;
    g.line(
      [lockX + Math.cos(ang) * 76, lockY + Math.sin(ang) * 76, lockX + Math.cos(ang) * 98, lockY + Math.sin(ang) * 98],
      P.cyan,
      2.2,
      lA * 0.78,
    );
  }
  // Keyhole core
  drawRing(g, lockX, lockY - 12, 18, P.white, {st: 2.8, a: lA, glow: 8});
  g.poly(
    [
      [lockX - 9, lockY + 4],
      [lockX + 9, lockY + 4],
      [lockX + 15, lockY + 40],
      [lockX - 15, lockY + 40],
    ],
    {fill: P.cyan, line: P.white, st: 1.6, a: lA, fillAlpha: 0.82, main: false},
  );

  // Exact binary output R in {0, 1}
  g.line([lockX + 112, lockY, 738, lockY], P.cyan, 2.8, lA * mix(0.3, 1, tChecks), true, false, false, 8);
  drawGlowDot(g, 792, lockY - 46, 16, P.green, {a: lA * mix(0.35, 1, tChecks), glow: 12});
  g.text('1', 792, lockY - 46, 22, 'number', {color: P.bg, a: lA * mix(0.35, 1, tChecks), weight: 700});
  drawGlowDot(g, 792, lockY + 46, 16, P.coral, {a: lA * mix(0.35, 1, tChecks), glow: 8});
  g.text('0', 792, lockY + 46, 22, 'number', {color: P.white, a: lA * mix(0.35, 1, tChecks), weight: 700});
  if (tChecks > 0.01) {
    g.tex(`R \\in \\{0,\\, 1\\}`, 525, 688, 34, 'formula', {
      color: P.cyan,
      a: lA * tChecks,
      write: tChecks,
    });
  }
  safeText(g, 'Exact Ground Truth', 525, 766, 22, 'gloss', {color: P.gloss, a: lA * 0.85});

  // ---- RIGHT: Open-Ended Tasks -> LLM-as-a-Judge Neural Tower ----
  const rA = intro * mix(0.26, 1, tOpen);
  safeText(g, 'LLM-as-a-Judge', 1435, 108, 30, 'anchor', {
    color: P.gold,
    a: intro * mix(0.28, 1, tJudge),
    weight: 700,
  });

  const openInputs: readonly [string, number][] = [
    ['Writing', 245],
    ['Critique', 445],
    ['Synthesis', 645],
  ];
  const towerX = 1355;
  const towerW = 216;
  for (let i = 0; i < openInputs.length; i++) {
    const [lbl, iy] = openInputs[i];
    const chA = rA * ease((tOpen * 1.4 + 0.3 - i * 0.12) / 0.55);
    safeText(g, lbl, 1018, iy, 23, 'anchor', {color: P.white, a: chA, align: 'left'});
    g.bezier([1162, iy], [1235, iy - 16 + i * 16], [1268, mix(iy, 445, 0.35)], [towerX - 10, mix(iy, 445, 0.3)], P.gold, {
      st: 2.4,
      a: chA * 0.82,
      t: clamp(tOpen * 1.15 + 0.25),
      arrow: true,
      glow: 6,
      main: true,
    });
  }

  // Sculptural 5-layer Golden Neural Judge Tower (x: 1355..1571, y: 235..655)
  const jA = intro * mix(0.22, 1, tJudge);
  const layerYs = [258, 348, 438, 528, 618];
  // Dense synaptic cross-links between layers
  for (let l = 0; l < layerYs.length - 1; l++) {
    const yA = layerYs[l] + 20;
    const yB = layerYs[l + 1] - 20;
    for (let a = 0; a < 4; a++) {
      const xa = mix(towerX + 26, towerX + towerW - 26, a / 3);
      for (let c = 0; c < 4; c++) {
        const xb = mix(towerX + 26, towerX + towerW - 26, c / 3);
        g.line([xa, yA, xb, yB], P.gold, 1.0, jA * 0.24, false, false);
      }
    }
  }
  for (let l = 0; l < layerYs.length; l++) {
    const ly = layerYs[l];
    const lRise = ease((tJudge * 1.45 + 0.25 - (layerYs.length - 1 - l) * 0.1) / 0.55);
    g.gradRect([towerX, ly - 20, towerW, 40], P.gold, P.orange, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: jA * lRise * 0.88,
      glow: 8 * lRise,
      main: l === 0 || l === 4,
    });
    for (let k = 0; k < 4; k++) {
      const nx = mix(towerX + 28, towerX + towerW - 28, k / 3);
      g.dot(nx, ly, 4.2, P.white, jA * lRise * 0.9, false, 6);
    }
  }

  // Continuous Judge Score Output Gauge
  const sA = intro * mix(0.24, 1, tScore);
  g.line([towerX + towerW + 10, 445, 1695, 445], P.gold, 2.8, sA, true, false, false, 8);
  // Vertical continuous meter [0, 1] at x = 1742
  g.rect([1722, 305, 40, 280], P.axis, 1.8, sA * 0.85, true);
  const fillH = 280 * mix(0.32, 0.84, tScore);
  g.gradRect([1726, 585 - fillH, 32, fillH], P.orange, P.gold, {
    dir: 'y',
    line: P.gold,
    st: 1.4,
    a: sA,
    glow: 10,
    main: false,
  });
  g.text('0.84', 1742, 276, 24, 'number', {color: P.gold, a: sA, weight: 700});
  if (tScore > 0.01) {
    g.tex(`\\hat{R}_\\phi(x, y) \\in [0, 1]`, 1463, 704, 32, 'formula', {
      color: P.gold,
      a: intro * tScore,
      write: tScore,
    });
  }
  safeText(g, 'Learned Proxy Reward', 1463, 766, 22, 'gloss', {color: P.gloss, a: jA * 0.85});
}

// ===========================================================================
// s56: Reward Hacking Dilemma (Goodhart Bifurcation + Surface Shortcut)
// ===========================================================================
function s56_reward_hacking_dilemma(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tHack = on(b, 'hack', 40);
  const tDiv = on(b, 'diverge', 42);
  const tFocus = on(b, 'focus', 36);
  const tGames = on(b, 'games', 48);
  const tSmall = on(b, 'small4b', 40);
  const tFront = on(b, 'frontier', 42);

  // ---- UPPER-LEFT HERO PLOT: Judge Score vs True Correctness ----
  const ax = createAxes2D({
    x0: 150,
    y0: 525,
    x1: 1140,
    y1: 120,
    xRange: [0, 10],
    yRange: [0, 1],
  });
  drawAxes2D(g, ax, {
    a: intro,
    xTicks: [0, 2, 4, 6, 8, 10],
    yTicks: [0, 0.5, 1],
    yFmt: v => (v === 0 ? '0' : v === 1 ? '1.0' : '0.5'),
    gridAlpha: 0.14,
    main: true,
  });
  safeText(g, 'RL Optimization Steps', 645, 574, 21, 'gloss', {color: P.gloss, a: intro * 0.85});
  safeText(g, 'Score', 110, 108, 22, 'gloss', {color: P.gloss, a: intro * 0.85, align: 'right'});

  const judgeFn = (x: number) => clamp(0.16 + 0.82 * (1 - Math.exp(-0.34 * x)));
  const truthFn = (x: number) => {
    const rise = 0.16 + 0.48 * (1 - Math.exp(-0.55 * x));
    const decay = x > 3.2 ? 0.44 * (1 - Math.exp(-0.38 * (x - 3.2))) : 0;
    return clamp(rise - decay);
  };

  // Sweep smoothly from initial climb (tHack -> 0.35) through full bifurcation (tDiv -> 1.0)
  const sweepT = clamp(0.18 + tHack * 0.22 + tDiv * 0.60);

  // Shaded Goodhart divergence wedge between Judge Score & True Correctness for x >= 3.2
  const xEnd = 10 * sweepT;
  if (xEnd > 3.4) {
    const wedgePts: Point[] = [];
    const nW = 36;
    for (let i = 0; i <= nW; i++) {
      const xv = mix(3.2, xEnd, i / nW);
      wedgePts.push([ax.px(xv), ax.py(judgeFn(xv))]);
    }
    for (let i = nW; i >= 0; i--) {
      const xv = mix(3.2, xEnd, i / nW);
      wedgePts.push([ax.px(xv), ax.py(truthFn(xv))]);
    }
    g.poly(wedgePts, {fill: P.coral, fill2: P.gold, a: intro * tDiv, fillAlpha: 0.20, main: false});
  }

  // Curves
  drawCurve2D(g, ax, judgeFn, {color: P.gold, st: 4.2, a: intro, t: sweepT, glow: 12});
  drawCurve2D(g, ax, truthFn, {color: P.green, st: 4.2, a: intro, t: sweepT, glow: 12});

  // Tip glowing dots & sparse direct labels
  const jEndY = ax.py(judgeFn(xEnd));
  const tEndY = ax.py(truthFn(xEnd));
  const endX = ax.px(xEnd);
  drawGlowDot(g, endX, jEndY, 7.5, P.gold, {a: intro, glow: 14});
  drawGlowDot(g, endX, tEndY, 7.5, P.green, {a: intro, glow: 14});

  safeText(g, 'Judge Score', 1020, 108, 25, 'anchor', {color: P.gold, a: intro * mix(0.4, 1, tDiv), weight: 700});
  safeText(g, 'True Correctness', 1005, 474, 25, 'anchor', {
    color: P.green,
    a: intro * mix(0.4, 1, tDiv),
    weight: 700,
  });

  if (tDiv > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\hat{R}_\\phi \\uparrow} \\quad \\textcolor{${P.green}}{R_{\\mathrm{true}} \\downarrow}`, 835, 310, 32, 'formula', {
      color: P.white,
      a: intro * tDiv,
      write: tDiv,
    });
  }
  safeText(g, 'Reward Hacking', 835, 252, 24, 'anchor', {color: P.coral, a: intro * tDiv, weight: 700});

  // ---- LOWER-LEFT: Geometric Bypass Tunnel (Optimizer Games Surface Cues) ----
  const byA = intro * mix(0.26, 1, tFocus);
  const byY = 735;
  // Policy start -> Cyan Logic Lock -> True Goal vs Coral Bypass -> Proxy 1.0
  drawGlowDot(g, 175, byY, 10, P.white, {a: byA, glow: 8, main: true});
  safeText(g, 'Policy', 175, byY + 34, 21, 'gloss', {color: P.gloss, a: byA});

  // Solid Cyan Logic Barrier in center
  g.gradRect([565, byY - 46, 150, 92], P.blue, P.cyan, {
    line: P.cyan,
    st: 2.2,
    a: byA * 0.9,
    glow: 6,
    main: true,
  });
  safeText(g, 'Logic', 640, byY, 24, 'anchor', {color: P.white, a: byA, weight: 700});

  // Blocked straight path
  g.line([190, byY, 555, byY], P.axis, 2.2, byA * 0.55, true, false, true);

  // Swerving golden/coral shortcut arc around Logic into high Judge Score
  const p0: Point = [190, byY];
  const c1: Point = [350, byY + 122];
  const c2: Point = [860, byY + 122];
  const p1: Point = [1045, byY];
  g.bezier(p0, c1, c2, p1, P.coral, {
    st: 3.6,
    a: byA * mix(0.3, 1, tGames),
    t: mix(0.2, 1, tGames),
    arrow: true,
    glow: 12,
  });
  if (tGames > 0.05) {
    const pt = cubicPt(p0, c1, c2, p1, mix(0.15, 0.96, tGames));
    drawGlowDot(g, pt[0], pt[1], 8.5, P.gold, {a: byA * tGames, glow: 14});
  }
  safeText(g, 'Formatting & Style', 640, byY + 106, 22, 'anchor', {
    color: P.coral,
    a: byA * mix(0.3, 1, tGames),
    weight: 700,
  });
  drawRing(g, 1085, byY, 28, P.gold, {st: 2.8, a: byA, glow: 10});
  g.text('1.0', 1085, byY, 22, 'number', {color: P.gold, a: byA, weight: 700});

  // ---- RIGHT SCALE COMPARISON: 4B Judge vs Frontier Judge ----
  const rx = 1280;
  const rw = 530;

  // Top Card: 4B Judge (Cracked / Easily Hacked)
  const s4A = intro * mix(0.24, 1, tSmall);
  g.rect([rx, 145, rw, 275], P.coral, 2.2, s4A * 0.85, true);
  safeText(g, '4B Judge', rx + 265, 190, 28, 'anchor', {color: P.coral, a: s4A, weight: 700});
  // Small vulnerable wall penetrated by coral shortcut arrows
  g.gradRect([rx + 210, 240, 110, 96], P.orange, P.coral, {
    line: P.coral,
    st: 1.8,
    a: s4A * 0.85,
    glow: 8,
    main: false,
  });
  for (let k = 0; k < 3; k++) {
    const ay = 258 + k * 30;
    g.line([rx + 70, ay, rx + 455, ay], P.gold, 2.6, s4A * tSmall, true, false, false, 8);
  }
  safeText(g, 'Easily Hacked', rx + 265, 378, 24, 'gloss', {color: P.coral, a: s4A * tSmall});

  // Bottom Card: Frontier Judge (Open Question)
  const frA = intro * mix(0.22, 1, tFront);
  g.rect([rx, 485, rw, 315], P.purple, 2.2, frA * 0.88, true, true);
  safeText(g, 'Frontier Judge', rx + 265, 532, 28, 'anchor', {color: P.lightCyan, a: frA, weight: 700});
  // Tall crystalline multi-tier shield
  g.gradRect([rx + 175, 578, 180, 138], P.blue, P.purple, {
    dir: 'y',
    line: P.cyan,
    st: 2.2,
    a: frA * 0.9,
    glow: 12,
    main: true,
  });
  // Deflected probe arrows
  g.bezier([rx + 65, 622], [rx + 120, 622], [rx + 150, 608], [rx + 115, 574], P.gold, {
    st: 2.4,
    a: frA * tFront,
    t: tFront,
    arrow: true,
  });
  g.bezier([rx + 65, 672], [rx + 120, 672], [rx + 150, 686], [rx + 115, 720], P.gold, {
    st: 2.4,
    a: frA * tFront,
    t: tFront,
    arrow: true,
  });
  g.text('?', rx + 265, 648, 52, 'anchor', {color: P.white, a: frA * tFront, weight: 700});
  safeText(g, 'Open Question', rx + 265, 756, 24, 'gloss', {color: P.purple, a: frA * tFront});
}

// ===========================================================================
// s57: Three-Phase RLVR Compute Pipeline (Generation -> Reward Eval -> Training)
// ===========================================================================
function s57_three_phase_rlvr_compute(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tThree = on(b, 'three', 38);
  const tGen = on(b, 'gen', 42);
  const tFocus = on(b, 'focus', 36);
  const tEval = on(b, 'eval', 36);
  const tTrain = on(b, 'train', 36);
  const tLoop = on(b, 'loop', 42);

  // Three monumental stations arranged in a crisp harmonic triad
  const s1: Point = [355, 395]; // 1. Generation (Gold)
  const s2: Point = [960, 295]; // 2. Reward Eval (Emerald)
  const s3: Point = [1565, 395]; // 3. Training (Cyan)
  const R = 148;

  // ---- Conduits connecting 1 -> 2 -> 3 -> 1 ----
  const c12a: Point = [520, 318];
  const c12b: Point = [760, 286];
  const p12Start: Point = [s1[0] + R + 12, s1[1] - 46];
  const p12End: Point = [s2[0] - R - 14, s2[1] - 8];

  const c23a: Point = [1160, 286];
  const c23b: Point = [1400, 318];
  const p23Start: Point = [s2[0] + R + 12, s2[1] - 8];
  const p23End: Point = [s3[0] - R - 14, s3[1] - 46];

  // Grand sweeping lower return arc 3 -> 1 (updated policy weights)
  const p31Start: Point = [s3[0] - 45, s3[1] + R + 14];
  const p31End: Point = [s1[0] + 45, s1[1] + R + 14];
  const c31a: Point = [1320, 720];
  const c31b: Point = [600, 720];

  g.bezier(p12Start, c12a, c12b, p12End, P.gold, {
    st: 3.4,
    a: intro * mix(0.28, 1, tFocus),
    t: mix(0.25, 1, tFocus),
    arrow: true,
    glow: 10 * tFocus,
  });
  g.bezier(p23Start, c23a, c23b, p23End, P.green, {
    st: 3.4,
    a: intro * mix(0.25, 1, tEval),
    t: mix(0.2, 1, tEval),
    arrow: true,
    glow: 10 * tEval,
  });
  g.bezier(p31Start, c31a, c31b, p31End, P.cyan, {
    st: 3.6,
    a: intro * mix(0.22, 1, tLoop),
    t: mix(0.18, 1, tLoop),
    arrow: true,
    glow: 12 * tLoop,
  });

  // Traveling deterministic data pulses along active arcs
  if (tFocus > 0.2) {
    const pulse12 = clamp((b.frame - 1092) / 220);
    if (pulse12 > 0 && pulse12 < 1) {
      const pt = cubicPt(p12Start, c12a, c12b, p12End, ease(pulse12));
      drawGlowDot(g, pt[0], pt[1], 8, P.gold, {a: intro, glow: 16});
    }
  }
  if (tEval > 0.2) {
    const pulse23 = clamp((b.frame - 1440) / 240);
    if (pulse23 > 0 && pulse23 < 1) {
      const pt = cubicPt(p23Start, c23a, c23b, p23End, ease(pulse23));
      drawGlowDot(g, pt[0], pt[1], 8, P.green, {a: intro, glow: 16});
    }
  }
  if (tLoop > 0.1) {
    const pulse31 = clamp((b.frame - 2328) / 100);
    if (pulse31 > 0 && pulse31 <= 1) {
      const pt = cubicPt(p31Start, c31a, c31b, p31End, ease(pulse31));
      drawGlowDot(g, pt[0], pt[1], 9, P.cyan, {a: intro, glow: 16});
    }
  }

  // ---- STATION 1: 1. Generation (Gold Multi-Rollout Fan) ----
  const a1 = intro * mix(0.38, 1, clamp(tThree * 0.5 + tGen * 0.5));
  drawRing(g, s1[0], s1[1], R, P.gold, {st: 3.2, a: a1, glow: 12 * mix(0.4, 1, tGen), main: true});
  drawRing(g, s1[0], s1[1], R - 14, P.orange, {st: 1.4, a: a1 * 0.48, glow: 0});
  // Multi-rollout token tree inside station 1
  const gOx = s1[0] - 88;
  drawGlowDot(g, gOx, s1[1], 7.5, P.gold, {a: a1, glow: 10});
  for (let i = 0; i < 6; i++) {
    const dy = mix(-74, 74, i / 5);
    const tx = s1[0] + 82;
    const ty = s1[1] + dy;
    g.bezier([gOx, s1[1]], [s1[0] - 25, s1[1] + dy * 0.4], [s1[0] + 35, ty], [tx, ty], P.gold, {
      st: 2.2,
      a: a1 * 0.9,
      t: mix(0.25, 1, tGen),
      glow: 6,
    });
    // Token beads along trajectory
    for (let k = 1; k <= 3; k++) {
      const pt = cubicPt([gOx, s1[1]], [s1[0] - 25, s1[1] + dy * 0.4], [s1[0] + 35, ty], [tx, ty], (k / 3.4) * mix(0.25, 1, tGen));
      g.dot(pt[0], pt[1], 3.4, P.white, a1 * tGen * 0.85, false);
    }
  }
  safeText(g, '1. Generation', s1[0], s1[1] - R - 34, 28, 'anchor', {color: P.gold, a: a1, weight: 700});
  safeText(g, 'Rollout Trajectories', s1[0], s1[1] + R + 34, 21, 'gloss', {color: P.gloss, a: a1 * 0.85});

  // ---- STATION 2: 2. Reward Eval (Emerald Verifier & Group Advantages) ----
  const a2 = intro * mix(0.34, 1, clamp(tThree * 0.4 + tEval * 0.6));
  drawRing(g, s2[0], s2[1], R, P.green, {st: 3.2, a: a2, glow: 12 * mix(0.4, 1, tEval), main: true});
  drawRing(g, s2[0], s2[1], R - 14, P.cyan, {st: 1.4, a: a2 * 0.45, glow: 0});
  // Group advantage bars centered inside station 2
  g.line([s2[0] - 88, s2[1] + 6, s2[0] + 88, s2[1] + 6], P.gloss, 1.8, a2 * 0.85);
  const evalBars = [58, -32, 68, -28, 44, -36];
  for (let i = 0; i < evalBars.length; i++) {
    const bx = s2[0] - 78 + i * 27;
    const bh = evalBars[i] * mix(0.25, 1, tEval);
    const col = bh >= 0 ? P.green : P.coral;
    g.data([bx, bh >= 0 ? s2[1] + 6 - bh : s2[1] + 6, 18, Math.abs(bh)], col, a2 * 0.92, 6 * tEval);
  }
  if (tEval > 0.01) {
    g.tex(`\\hat{A}_i`, s2[0], s2[1] - 84, 28, 'formula', {color: P.green, a: a2 * tEval, write: tEval});
  }
  safeText(g, '2. Reward Eval', s2[0], s2[1] - R - 34, 28, 'anchor', {color: P.green, a: a2, weight: 700});
  safeText(g, 'Verify & Score', s2[0], s2[1] + R + 34, 21, 'gloss', {color: P.gloss, a: a2 * 0.85});

  // ---- STATION 3: 3. Training (Cyan Parallel GPU Forward / Backward Matrix) ----
  const a3 = intro * mix(0.34, 1, clamp(tThree * 0.4 + tTrain * 0.6));
  drawRing(g, s3[0], s3[1], R, P.cyan, {st: 3.2, a: a3, glow: 12 * mix(0.4, 1, tTrain), main: true});
  drawRing(g, s3[0], s3[1], R - 14, P.blue, {st: 1.4, a: a3 * 0.45, glow: 0});
  // Sleek 4x3 GPU tensor tile array inside station 3
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const tx = s3[0] - 86 + c * 46;
      const ty = s3[1] - 58 + r * 42;
      g.gradRect([tx, ty, 36, 30], P.blue, P.cyan, {
        line: P.lightCyan,
        st: 1.2,
        a: a3 * mix(0.45, 0.95, tTrain),
        glow: 6 * tTrain,
        main: false,
      });
    }
  }
  if (tTrain > 0.01) {
    g.tex(`\\nabla_\\theta J`, s3[0], s3[1] + 84, 26, 'formula', {color: P.cyan, a: a3 * tTrain, write: tTrain});
  }
  safeText(g, '3. Training', s3[0], s3[1] - R - 34, 28, 'anchor', {color: P.cyan, a: a3, weight: 700});
  safeText(g, 'Policy Update', s3[0], s3[1] + R + 34, 21, 'gloss', {color: P.gloss, a: a3 * 0.85});

  // Bottom culminating cycle equation (cleanly below return arc, y = 790)
  if (tLoop > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\pi_\\theta} \\;\\longrightarrow\\; \\textcolor{${P.gold}}{\\{\\tau_i\\}} \\;\\longrightarrow\\; \\textcolor{${P.green}}{\\hat{A}_i} \\;\\longrightarrow\\; \\textcolor{${P.cyan}}{\\pi_{\\theta'}}`, 960, 788, 36, 'formula', {color: P.white, a: intro * tLoop, write: tLoop});
  } else {
    g.tex(`\\pi_\\theta \\to \\pi_{\\theta'}`, 960, 688, 30, 'formula', {
      color: P.gloss,
      a: intro * mix(0.25, 0.8, tThree),
      write: 1,
    });
  }
}

// ===========================================================================
// s58: 3D Cinema3D Hero — Parallel Prefill vs Sequential Decoding & KV Cache
// ===========================================================================
function s58_kv_cache_and_rollout_bottleneck(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const tPre = on(b, 'pretrain', 38);
  const tPar = on(b, 'parallel', 42);
  const tFocus = on(b, 'focus', 36);
  const tDom = on(b, 'dominates', 42);
  const tSer = on(b, 'serial', 48);
  const tKv = on(b, 'kv', 42);

  // ---- TOP TRACK: Pretraining Parallel Prefill (x: 112..1808, y: 86..218) ----
  const topA = intro * mix(0.35, 1, tPre);
  safeText(g, 'Pretraining · Parallel Prefill', 118, 96, 26, 'anchor', {
    color: P.cyan,
    a: topA,
    align: 'left',
    weight: 700,
  });
  safeText(g, 'All Tokens Simultaneous', 1802, 96, 21, 'gloss', {
    color: P.lightCyan,
    a: topA * mix(0.3, 1, tPar),
    align: 'right',
  });

  // 16 token slabs lighting up simultaneously in unison
  const nTok = 16;
  const slabX0 = 118;
  const slabW = (1802 - slabX0 - (nTok - 1) * 8) / nTok;
  for (let i = 0; i < nTok; i++) {
    const sx = slabX0 + i * (slabW + 8);
    g.gradRect([sx, 126, slabW, 64], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.5,
      a: topA * mix(0.32, 0.96, tPar),
      glow: 10 * tPar,
      main: i === 0 || i === nTok - 1,
    });
  }

  // ---- MIDDLE WALL-CLOCK PROPORTION BAR (y: 224..274) ----
  const barA = intro * mix(0.24, 1, clamp(tFocus * 0.45 + tDom * 0.55));
  const genFrac = mix(0.50, 0.84, tDom);
  const totalW = 1684;
  const genW = totalW * genFrac;
  const trnW = totalW - genW - 10;
  g.gradRect([118, 224, genW, 38], P.orange, P.gold, {
    dir: 'x',
    line: P.gold,
    st: 1.6,
    a: barA,
    glow: 10 * tDom,
    main: false,
  });
  g.gradRect([118 + genW + 10, 224, trnW, 38], P.blue, P.cyan, {
    dir: 'x',
    line: P.cyan,
    st: 1.6,
    a: barA,
    glow: 6,
    main: false,
  });
  safeText(g, 'RLVR Generation (~84%)', 118 + genW * 0.5, 243, 21, 'anchor', {
    color: P.bg,
    a: barA * mix(0.35, 1, tDom),
    weight: 700,
  });
  safeText(g, 'Train', 118 + genW + 10 + trnW * 0.5, 243, 20, 'anchor', {
    color: P.white,
    a: barA,
    weight: 700,
  });

  // ---- LOWER 3D CINEMA STAGE: Sequential Decoding + Growing 3D KV Cache ----
  // Locked zero-jitter 3D perspective camera (strictly deterministic, zero oscillation)
  const cam = makeCam3D({
    yaw: -0.58,
    pitch: 0.40,
    dist: 6.4,
    cx: 960,
    cy: 575,
    scale: 1040,
    target: [0, 0, 0.45],
  });

  const stage3DA = intro * mix(0.45, 1, clamp(tFocus * 0.4 + tSer * 0.6));

  // 3D base floor grid + axes
  drawGrid3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-1.1, 1.1],
    z: 0,
    stepX: 0.55,
    stepY: 0.55,
    color: P.blue,
    borderColor: P.cyan,
    a: stage3DA * 0.26,
    borderAlpha: stage3DA * 0.65,
    st: 1.1,
    main: true,
  });
  drawAxes3D(g, cam, {
    xRange: [-2.2, 2.2],
    yRange: [-1.1, 1.1],
    zRange: [0, 1.65],
    origin: [-2.2, -1.1, 0],
    ticks: 4,
    color: P.gloss,
    a: stage3DA * 0.78,
    st: 2.0,
    main: true,
  });

  // Continuous floating-point sequential decoding progress from token 0 -> 16
  // Starts smoothly at tFocus (0.28), then marches step-by-step across tSer..speechEnd
  const decodeU = clamp(
    0.22 +
      tFocus * 0.14 +
      ease((b.frame - 1830) / 860) * 0.64,
  );
  const xCur = mix(-2.2, 2.2, decodeU);

  // Sculptural 3D Purple/Magenta KV Cache Memory Ramp (grows linearly with t!)
  const kvHeight = (x: number) => {
    const frac = clamp((x - -2.2) / 4.4);
    return 0.08 + 1.38 * frac * mix(0.45, 1.0, tKv);
  };

  if (decodeU > 0.04) {
    drawSurfaces3D(g, cam, [
      // Top glowing sloped KV cache memory surface
      {
        fn: (u, v): Vec3 => [u, v, kvHeight(u)],
        uRange: [-2.2, xCur],
        vRange: [-0.85, 0.85],
        opts: {
          nu: 18,
          nv: 8,
          color: P.purple,
          color2: P.magenta,
          wireColor: P.pink,
          wireSt: 0.9,
          a: stage3DA * mix(0.68, 0.88, tKv),
          shadeStrength: 0.42,
          yMaxScreen: 868,
          main: true,
        },
      },
      // Front vertical wall of KV cache prism (y = -0.85)
      {
        fn: (u, v): Vec3 => [u, -0.85, v * kvHeight(u)],
        uRange: [-2.2, xCur],
        vRange: [0, 1],
        opts: {
          nu: 18,
          nv: 5,
          color: P.magenta,
          color2: P.purple,
          wireColor: P.purple,
          wireSt: 0.7,
          a: stage3DA * mix(0.52, 0.72, tKv),
          shadeStrength: 0.35,
          yMaxScreen: 868,
          main: false,
        },
      },
      // Active right-edge frontier cross-section slice at x = xCur
      {
        fn: (u, v): Vec3 => [xCur, u, v * kvHeight(xCur)],
        uRange: [-0.85, 0.85],
        vRange: [0, 1],
        opts: {
          nu: 6,
          nv: 6,
          color: P.gold,
          color2: P.pink,
          wireColor: P.gold,
          wireSt: 1.0,
          a: stage3DA * 0.78,
          shadeStrength: 0.25,
          yMaxScreen: 868,
          main: false,
        },
      },
    ]);
  }

  // Sequential token beads marching 1-by-1 along the upper crest of the KV cache
  const ridgePts: Vec3[] = [];
  for (let i = 0; i <= 24; i++) {
    const xv = mix(-2.2, xCur, i / 24);
    ridgePts.push([xv, 0, kvHeight(xv) + 0.14]);
  }
  drawCurve3D(g, cam, ridgePts, P.gold, {st: 3.4, a: stage3DA, glow: 12});

  const activeTokens = Math.floor(decodeU * 14);
  for (let k = 0; k <= activeTokens; k++) {
    const xv = mix(-2.2, 2.2, k / 14);
    if (xv > xCur + 0.02) break;
    const pr = cam.project([xv, 0, kvHeight(xv) + 0.14]);
    if (pr.visible && pr.y < 860) {
      const isHead = k === activeTokens;
      drawGlowDot(g, pr.x, pr.y, isHead ? 9.5 : 5.2, isHead ? P.gold : P.lightCyan, {
        a: stage3DA,
        glow: isHead ? 16 : 6,
      });
    }
  }

  // Memory readback arcs from the active head token back to cached past KV blocks
  const headP = cam.project([xCur, 0, kvHeight(xCur) + 0.14]);
  if (headP.visible && activeTokens >= 2) {
    for (let k = 0; k < activeTokens; k += 2) {
      const xv = mix(-2.2, 2.2, k / 14);
      const pastP = cam.project([xv, -0.35, kvHeight(xv) * 0.55]);
      if (pastP.visible && pastP.y < 860) {
        g.bezier(
          [headP.x, headP.y],
          [mix(headP.x, pastP.x, 0.5), Math.min(headP.y, pastP.y) - 34],
          [mix(headP.x, pastP.x, 0.5), pastP.y - 18],
          [pastP.x, pastP.y],
          P.pink,
          {st: 1.5, a: stage3DA * mix(0.28, 0.65, tKv), glow: 4},
        );
      }
    }
  }

  // Clean sparse English labels & KV memory scaling formula in open margins
  safeText(g, 'Sequential Decoding', 280, 340, 27, 'anchor', {
    color: P.gold,
    a: stage3DA,
    weight: 700,
  });
  safeText(g, 'Token-by-Token', 280, 376, 21, 'gloss', {color: P.gloss, a: stage3DA * 0.85});

  safeText(g, 'Growing KV Cache', 1615, 355, 27, 'anchor', {
    color: P.purple,
    a: stage3DA * mix(0.35, 1, tKv),
    weight: 700,
  });
  if (tKv > 0.01) {
    g.tex(`\\mathrm{KV\\;Mem}(T) \\propto L \\cdot d \\cdot T`, 1615, 424, 28, 'formula', {
      color: P.pink,
      a: intro * tKv,
      write: tKv,
    });
  }
  const xAxisTip = cam.project([2.35, -1.1, 0]);
  if (xAxisTip.visible) {
    safeText(g, 'Time t', xAxisTip.x + 24, Math.min(845, xAxisTip.y + 8), 21, 'gloss', {
      color: P.gloss,
      a: stage3DA * 0.9,
    });
  }
  const zAxisTip = cam.project([-2.2, -1.1, 1.78]);
  if (zAxisTip.visible) {
    safeText(g, 'KV Memory', zAxisTip.x - 12, Math.max(295, zAxisTip.y - 16), 21, 'gloss', {
      color: P.purple,
      a: stage3DA * 0.9,
      align: 'right',
    });
  }
}

// ===========================================================================
// s59: The Unbroken Mathematical Bridge of Lecture 18
// ===========================================================================
function s59_arc_of_modern_ml_and_rl(g: Stage, b: Clock): void {
  const intro = b.intro(0.45);
  const t1 = on(b, 'zero', 36);
  const t2 = on(b, 'base', 36);
  const t3 = on(b, 'focus', 36); // finishes at 1332+36=1368 < 1372 stableFrame!
  const t4 = on(b, 'mdp', 36);
  const t5 = on(b, 'rlvr', 42); // finishes at 2430+42=2472 < 2517 stableFrame!

  // Sweeping parabolic golden arch: y(u) from (220, 560) up to apex (960, 235) down to (1700, 560)
  const archPt = (u: number): Point => {
    const x = mix(220, 1700, u);
    const d = (u - 0.5) * 2; // -1..1
    const y = 235 + 325 * d * d;
    return [x, y];
  };

  // Faint harmonic architectural guide arcs beneath the main bridge
  for (let band = 0; band < 3; band++) {
    const offset = (band - 1) * 18;
    const pts: Point[] = [];
    for (let k = 0; k <= 72; k++) {
      const p = archPt(k / 72);
      pts.push([p[0], p[1] + offset]);
    }
    g.path(pts, band === 1 ? P.axis : P.blue, band === 1 ? 2.0 : 1.0, intro * 0.24, band === 1);
  }

  // Luminous golden bridge lighting up progressively from Node 1 -> Node 5
  const bridgeU = clamp(
    0.04 + t1 * 0.06 + t2 * 0.22 + t3 * 0.24 + t4 * 0.22 + t5 * 0.22,
  );
  const litPts: Point[] = [];
  for (let k = 0; k <= 84; k++) {
    const u = (k / 84) * bridgeU;
    litPts.push(archPt(u));
  }
  if (litPts.length >= 2) {
    g.path(litPts, P.gold, 4.4, intro * 0.94, true, false, 14);
  }

  // 5 Mathematical Medallions along the Golden Arch
  type BridgeNode = {
    u: number;
    t: number;
    color: string;
    title: string;
    latex: string;
    texSize: number;
    labelAbove: boolean;
    icon: 'zero' | 'base' | 'clip' | 'mdp' | 'rlvr';
  };

  const nodes: BridgeNode[] = [
    {
      u: 0.0,
      t: t1,
      color: P.cyan,
      title: 'Zero Score',
      latex: `\\mathbb{E}[\\nabla \\log p] = 0`,
      texSize: 24,
      labelAbove: false,
      icon: 'zero',
    },
    {
      u: 0.25,
      t: t2,
      color: P.lightCyan,
      title: 'Baselines',
      latex: `R_{\\ge t} - B(s_t)`,
      texSize: 25,
      labelAbove: true,
      icon: 'base',
    },
    {
      u: 0.5,
      t: t3,
      color: P.gold,
      title: 'PPO & CISPO',
      latex: `\\mathrm{clip}(r_t) \\;\\&\\; \\mathrm{sg}(w_t)`,
      texSize: 25,
      labelAbove: true,
      icon: 'clip',
    },
    {
      u: 0.75,
      t: t4,
      color: P.purple,
      title: 'Token MDP',
      latex: `s_{t+1} = (s_t, a_t)`,
      texSize: 25,
      labelAbove: true,
      icon: 'mdp',
    },
    {
      u: 1.0,
      t: t5,
      color: P.green,
      title: 'RLVR & CoT',
      latex: `\\hat{A}_i \\to \\mathrm{Long\\;CoT}`,
      texSize: 24,
      labelAbove: false,
      icon: 'rlvr',
    },
  ];

  const nr = 68;
  for (const n of nodes) {
    const [cx, cy] = archPt(n.u);
    const nA = intro * mix(0.24, 1, n.t);
    // Dark velvet disc backdrop so bridge line cleanly meets the ring edge
    g.dot(cx, cy, nr - 2, P.bg, intro, false);
    drawRing(g, cx, cy, nr, n.color, {st: 3.4, a: nA, glow: 14 * n.t, main: true});
    drawRing(g, cx, cy, nr - 11, n.color, {st: 1.2, a: nA * 0.45, glow: 0});

    // Bespoke minimalist geometric icon inside each medallion
    if (n.icon === 'zero') {
      // Zero-sum balanced score vectors radiating symmetrically
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        g.line([cx, cy, cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34], P.cyan, 2.2, nA, true);
      }
      g.dot(cx, cy, 5, P.white, nA, false);
    } else if (n.icon === 'base') {
      // Causal horizon vertical split + future reward bar
      g.line([cx - 34, cy + 16, cx + 34, cy + 16], P.gloss, 1.8, nA);
      g.line([cx - 6, cy - 26, cx - 6, cy + 26], P.gold, 2.0, nA, false, false, true);
      g.data([cx + 4, cy - 18, 28, 34], P.lightCyan, nA * 0.9);
      g.data([cx - 32, cy - 4, 20, 20], P.axis, nA * 0.55);
    } else if (n.icon === 'clip') {
      // PPO ramp + flat clip plateau
      g.line([cx - 34, cy + 22, cx + 34, cy + 22], P.axis, 1.4, nA);
      g.path(
        [
          [cx - 30, cy + 20],
          [cx + 6, cy - 18],
          [cx + 34, cy - 18],
        ],
        P.gold,
        3.2,
        nA,
        false,
        false,
        8,
      );
      g.dot(cx + 6, cy - 18, 4.5, P.white, nA, false);
    } else if (n.icon === 'mdp') {
      // Deterministic token state chain
      for (let k = 0; k < 3; k++) {
        const tx = cx - 28 + k * 28;
        if (k > 0) g.line([tx - 16, cy, tx - 8, cy], P.purple, 2.0, nA, true);
        g.rect([tx - 8, cy - 10, 16, 20], P.purple, 2.2, nA, false);
      }
    } else {
      // Radiant emerald reasoning star
      drawStar(g, cx, cy, 32, 13, P.green, nA, 14);
    }

    // Labels & LaTeX carefully positioned with generous clearance
    if (n.labelAbove) {
      safeText(g, n.title, cx, cy - nr - 62, 24, 'anchor', {color: n.color, a: nA, weight: 700});
      if (n.t > 0.01) {
        g.tex(n.latex, cx, cy - nr - 24, n.texSize, 'formula', {color: P.white, a: intro * n.t, write: n.t});
      }
    } else {
      safeText(g, n.title, cx, cy + nr + 34, 24, 'anchor', {color: n.color, a: nA, weight: 700});
      if (n.t > 0.01) {
        g.tex(n.latex, cx, cy + nr + 76, n.texSize, 'formula', {color: P.white, a: intro * n.t, write: n.t});
      }
    }
  }

  // Culminating unified master equation glowing serenely under the center of the golden arch
  const masterA = intro * t5;
  if (masterA > 0.01) {
    g.line([560, 668, 1360, 668], P.gold, 1.4, masterA * 0.55);
    g.tex(`\\nabla_\\theta J(\\theta) = \\mathbb{E}\\!\\left[\\sum_t \\textcolor{${P.gold}}{w_t}\\,\\textcolor{${P.green}}{\\hat{A}_i}\\,\\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(a_t \\mid s_t)}\\right]`, 960, 746, 36, 'formula', {color: P.white, a: masterA, write: t5});
    g.line([560, 818, 1360, 818], P.gold, 1.4, masterA * 0.55);
  }
}

// ===========================================================================
// s60: GRAND FINALE — Stanford CS229 · Spring 2026 Celestial Constellation
// (frames: 2850, holdFrames: 90 — settles serene & zero-shimmer before 2850!)
// ===========================================================================
function s60_quarter_finale_closing(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const tClose = on(b, 'close', 48);
  const tLin = on(b, 'linear', 48);
  const tDeep = on(b, 'deep', 48);
  const tRl = on(b, 'rl', 52);
  const tFocus = on(b, 'focus', 48);
  const tCarry = on(b, 'carry', 64);
  const tThanks = on(b, 'thanks', 60);

  // Subtle deterministic radial expansion (pull-back effect without camera shimmer)
  const radScale = mix(0.95, 1.0, tCarry);

  // ---- 1. Deep-Space Velvet Starfield (deterministic, zero flicker, strictly y <= 865) ----
  const starA = intro * mix(0.45, 1, tClose);
  for (let i = 0; i < 68; i++) {
    const sx = mix(72, 1848, hash01(6000 + i * 3));
    const sy = mix(64, 855, hash01(6001 + i * 3));
    // Keep center title sanctuary clear for timeless elegance
    if (Math.hypot((sx - 960) * 0.55, sy - 462) < 165) continue;
    const sr = 1.2 + hash01(6002 + i * 3) * 1.9;
    const col = i % 7 === 0 ? P.gold : i % 5 === 0 ? P.lightCyan : P.white;
    g.dot(sx, sy, sr, col, starA * (0.22 + hash01(6100 + i) * 0.42), false);
  }

  // ---- 2. 3D Celestial Astrolabe Rings via cinema3d.ts (locked, zero jitter) ----
  const cam = makeCam3D({
    yaw: -0.35,
    pitch: 0.48,
    dist: 6.8,
    cx: 960,
    cy: 462,
    scale: 1120,
  });
  const astroA = intro * mix(0.18, 0.42, tClose) * mix(1, 0.72, tCarry);
  const rings3D: readonly [number, number, string][] = [
    [2.65 * radScale, 0, P.blue],
    [1.82 * radScale, 0.08, P.gold],
  ];
  for (const [rr, zOff, col] of rings3D) {
    const pts: Vec3[] = [];
    for (let k = 0; k <= 72; k++) {
      const th = (k / 72) * Math.PI * 2;
      pts.push([Math.cos(th) * rr, Math.sin(th) * rr, zOff]);
    }
    drawCurve3D(g, cam, pts, col, {st: 1.3, a: astroA, dashed: false});
  }

  // ---- 3. Five Grand CS229 Knowledge Constellations ----
  type Constellation = {
    name: string;
    sub: string;
    cx: number;
    cy: number;
    color: string;
    t: number;
    stars: readonly Point[];
    edges: readonly [number, number][];
    labelPos: Point;
    align: 'left' | 'center' | 'right';
  };

  const sc = (x: number, y: number): Point => [
    960 + (x - 960) * radScale,
    462 + (y - 462) * radScale,
  ];

  const c1 = sc(305, 650); // Linear Models
  const c2 = sc(355, 240); // Probability & Opt
  const c3 = sc(960, 145); // Deep Learning & Transformers
  const c4 = sc(1565, 240); // Unsupervised Learning
  const c5 = sc(1615, 650); // RL & Reasoning (ignited tonight!)

  const constellations: Constellation[] = [
    {
      name: 'Linear Models',
      sub: 'Regression · SVMs',
      cx: c1[0],
      cy: c1[1],
      color: P.cyan,
      t: tLin,
      stars: [
        [-68, 28],
        [-22, 6],
        [24, -14],
        [70, -34],
        [-10, 44],
        [36, 26],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [1, 4],
        [2, 5],
      ],
      labelPos: [c1[0], c1[1] + 92],
      align: 'center',
    },
    {
      name: 'Probability & Optimization',
      sub: 'MLE · EM · Convexity',
      cx: c2[0],
      cy: c2[1],
      color: P.blue,
      t: tLin,
      stars: [
        [-66, 24],
        [-32, -8],
        [0, -32],
        [32, -8],
        [66, 24],
        [0, 16],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [2, 5],
      ],
      labelPos: [c2[0], c2[1] - 86],
      align: 'center',
    },
    {
      name: 'Deep Learning & Transformers',
      sub: 'Backprop · Attention',
      cx: c3[0],
      cy: c3[1],
      color: P.purple,
      t: tDeep,
      stars: [
        [-84, 14],
        [-42, -22],
        [0, 14],
        [42, -22],
        [84, 14],
        [0, -34],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [1, 5],
        [3, 5],
        [2, 5],
      ],
      labelPos: [c3[0], c3[1] - 88],
      align: 'center',
    },
    {
      name: 'Unsupervised Learning',
      sub: 'K-Means · PCA · VAE',
      cx: c4[0],
      cy: c4[1],
      color: P.magenta,
      t: tDeep,
      stars: [
        [-58, -12],
        [-28, 22],
        [-22, -26],
        [34, -18],
        [62, 14],
        [22, 26],
      ],
      edges: [
        [0, 1],
        [1, 2],
        [2, 0],
        [3, 4],
        [4, 5],
        [5, 3],
        [2, 3],
      ],
      labelPos: [c4[0], c4[1] - 86],
      align: 'center',
    },
    {
      name: 'RL & Reasoning',
      sub: 'PPO · CISPO · RLVR',
      cx: c5[0],
      cy: c5[1],
      color: P.gold,
      t: tRl,
      stars: [
        [-64, 18],
        [-18, -22],
        [0, 0],
        [28, -32],
        [68, -6],
        [36, 34],
      ],
      edges: [
        [0, 2],
        [1, 2],
        [2, 3],
        [3, 4],
        [2, 5],
        [5, 4],
      ],
      labelPos: [c5[0], c5[1] + 92],
      align: 'center',
    },
  ];

  // Delicate luminous silk ribbons weaving all 5 constellations into one unbroken pentagon sky
  const ribbonLinks: readonly [number, number, string, number][] = [
    [0, 1, P.cyan, tLin],
    [1, 2, P.lightCyan, tDeep],
    [2, 3, P.purple, tDeep],
    [3, 4, P.gold, tRl],
    [4, 0, P.green, tRl],
  ];
  for (const [ia, ib, col, tLink] of ribbonLinks) {
    if (tLink <= 0.01) continue;
    const A = constellations[ia];
    const B = constellations[ib];
    const midX = (A.cx + B.cx) * 0.5;
    const midY = (A.cy + B.cy) * 0.5;
    // Gently bow outward from center (960, 462)
    const bowX = mix(midX, 960, -0.14);
    const bowY = mix(midY, 462, -0.14);
    g.bezier([A.cx, A.cy], [bowX, bowY], [bowX, bowY], [B.cx, B.cy], col, {
      st: 1.8,
      a: intro * tLink * 0.55,
      t: tLink,
      glow: 8,
      main: true,
    });
  }

  // Paint each constellation's star-edges, luminous stars, and crisp titles
  for (let idx = 0; idx < constellations.length; idx++) {
    const c = constellations[idx];
    const cA = intro * mix(0.14, 1, c.t);
    // Soft ambient halo ring around RL & Reasoning (tonight's newly lit star!)
    if (idx === 4 && c.t > 0.05) {
      drawRing(g, c.cx, c.cy, 76, P.gold, {st: 1.8, a: cA * 0.45, glow: 14});
      drawRing(g, c.cx, c.cy, 52, P.green, {st: 1.4, a: cA * 0.52, glow: 10});
    }
    for (const [u, v] of c.edges) {
      const su = c.stars[u];
      const sv = c.stars[v];
      g.line([c.cx + su[0], c.cy + su[1], c.cx + sv[0], c.cy + sv[1]], c.color, 1.8, cA * 0.72, false, true);
    }
    for (let s = 0; s < c.stars.length; s++) {
      const st = c.stars[s];
      const sx = c.cx + st[0];
      const sy = c.cy + st[1];
      if (idx === 4 && s === 2) {
        drawStar(g, sx, sy, 15, 6, P.gold, cA, 18);
      } else {
        drawGlowDot(g, sx, sy, s % 2 === 0 ? 5.6 : 4.2, c.color, {a: cA, glow: 10});
      }
    }
    safeText(g, c.name, c.labelPos[0], c.labelPos[1], 24, 'anchor', {
      color: c.color,
      a: cA,
      align: c.align,
      weight: 700,
    });
    safeText(g, c.sub, c.labelPos[0], c.labelPos[1] + 29, 19, 'source', {
      color: P.gloss,
      a: cA * 0.76,
      align: c.align,
    });
  }

  // ---- 4. Four Open Frontier Research Rays (shine at `focus`, fade cleanly out at `carry` for a spotless finale!) ----
  const frontA = intro * tFocus * (1 - tCarry);
  if (frontA > 0.01) {
    const frontiers: readonly [string, Point, string][] = [
      ['Off-Policy Clipping', [680, 320], P.cyan],
      ['Zero-Reward Cold Start', [1240, 320], P.gold],
      ['Reward Hacking', [680, 610], P.coral],
      ['Test-Time Compute', [1240, 610], P.green],
    ];
    for (let k = 0; k < frontiers.length; k++) {
      const [lbl, pt, col] = frontiers[k];
      const fProg = ease((tFocus * 1.4 - k * 0.1) / 0.65);
      const startX = mix(960, pt[0], 0.36);
      const startY = mix(462, pt[1], 0.36);
      const endX = mix(startX, pt[0], fProg);
      const endY = mix(startY, pt[1], fProg);
      g.line([startX, startY, endX, endY], col, 1.8, frontA * 0.72, true, false, true, 6);
      drawGlowDot(g, endX, endY, 5.2, col, {a: frontA * fProg, glow: 10});
      safeText(g, lbl, pt[0], pt[1] + (k < 2 ? -24 : 26), 21, 'gloss', {
        color: col,
        a: frontA * fProg,
      });
    }
  }

  // ---- 5. Grand Centerpiece Finale Inscription: Stanford CS229 · Spring 2026 ----
  const titleA = intro * mix(0.24, 1, clamp(tClose * 0.35 + tCarry * 0.65));
  const crestA = intro * tThanks;

  // Serene luminous golden harmonic halo framing the finale title
  if (crestA > 0.01) {
    drawRing(g, 960, 462, 232, P.gold, {st: 1.4, a: crestA * 0.34, glow: 12});
  }
  const ruleHalfW = mix(140, 295, clamp(tClose * 0.3 + tCarry * 0.7));
  g.line([960 - ruleHalfW, 404, 960 + ruleHalfW, 404], P.gold, 1.8, titleA * 0.85, false, false, false, 8);
  g.line([960 - ruleHalfW, 522, 960 + ruleHalfW, 522], P.gold, 1.8, titleA * 0.85, false, false, false, 8);

  // Corner diamond stars on the golden inscription rules
  drawStar(g, 960 - ruleHalfW - 14, 404, 7.5, 3, P.gold, titleA * 0.9, 10);
  drawStar(g, 960 + ruleHalfW + 14, 404, 7.5, 3, P.gold, titleA * 0.9, 10);
  drawStar(g, 960 - ruleHalfW - 14, 522, 7.5, 3, P.gold, titleA * 0.9, 10);
  drawStar(g, 960 + ruleHalfW + 14, 522, 7.5, 3, P.gold, titleA * 0.9, 10);

  // Iconic main title + subtitle
  safeText(g, 'Stanford CS229 · Spring 2026', 960, 446, 44, 'anchor', {
    color: P.white,
    a: titleA,
    weight: 700,
  });
  safeText(g, 'Foundations to Frontier', 960, 494, 25, 'gloss', {
    color: P.gold,
    a: titleA * mix(0.45, 1, tCarry),
  });
}

// ===========================================================================
// Export Act 6 Painter Registry
// ===========================================================================
const scenes: Record<string, Draw> = {
  s51_zero_reward_cold_start_trap,
  s52_llama4_vs_qwen_deepseek,
  s53_sft_reflection_and_pretraining_seeds,
  s54_unified_rlvr_derivation_plate,
  s55_verifiable_vs_llm_judge,
  s56_reward_hacking_dilemma,
  s57_three_phase_rlvr_compute,
  s58_kv_cache_and_rollout_bottleneck,
  s59_arc_of_modern_ml_and_rl,
  s60_quarter_finale_closing,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
