// Act 2 · Scenes 10–12 (True 3B1B v4 Pure-English Cinema):
// 10. Fig 16 Pareto Frontier — 300gsm Archival Cotton Paper Card #1 (PAPER_INK + booktabsRule + watercolor)
// 11. Multi-Harness Mixing, Verifiable Rewards, CUA Window & Partial Segments (Jewel Gradients)
// 12. Fig 17 Four-Domain ~400-Step RL Scaling & 28-Thread Causal Convergence (Zero "Act 3" text)
import {PAPER_INK} from '../../paper-texture';
import {
  P, along, axes2D, bez, check, cite, clamp, cross, cycle, dimTo, fall, focalDot, gradBox, hPath,
  ink, matteBox, mix, mono, pulseDot, ramp, surround, trace,
  type Draw, type Ink, type XY,
} from './kit';

// ── Scene 10: Fig 16 Pareto Frontier — Warm #F2F1EC .paper() Card #1 ────────
type ParetoPt = readonly [tokRel: number, pass1: number, lbl: string];

// Qualitative Fig 16 Pareto frontiers on DeepSWE v1.1 (low -> max across both harnesses):
// Joint Penalty achieves higher pass@1 at every effort level with ~20% fewer total output tokens.
const MINI_SWE_LEN: readonly ParetoPt[] = [
  [0.48, 0.36, 'low'],
  [0.64, 0.50, 'med'],
  [0.80, 0.62, 'high'],
  [0.92, 0.68, 'xhigh'],
  [1.00, 0.72, 'max'],
];
const MINI_SWE_JOINT: readonly ParetoPt[] = [
  [0.37, 0.44, 'low'],
  [0.50, 0.58, 'med'],
  [0.63, 0.70, 'high'],
  [0.73, 0.77, 'xhigh'],
  [0.80, 0.82, 'max'],
];

const OPENCODE_LEN: readonly ParetoPt[] = [
  [0.46, 0.38, 'low'],
  [0.63, 0.52, 'med'],
  [0.79, 0.63, 'high'],
  [0.91, 0.69, 'xhigh'],
  [1.00, 0.73, 'max'],
];
const OPENCODE_JOINT: readonly ParetoPt[] = [
  [0.36, 0.46, 'low'],
  [0.49, 0.60, 'med'],
  [0.62, 0.72, 'high'],
  [0.72, 0.79, 'xhigh'],
  [0.80, 0.84, 'max'],
];

function drawPaperPlot(
  g: Parameters<Draw>[0],
  title: string,
  ox: number,
  oy: number,
  pw: number,
  ph: number,
  lenPts: readonly ParetoPt[],
  jointPts: readonly ParetoPt[],
  base: number,
  lenT: number,
  jointT: number,
  gapOn: number,
  seedBase: number,
) {
  ink(g, title, ox, oy - ph - 38, 24, base, PAPER_INK.carbon, 'left', 'anchor', 700);

  // Archival cotton-paper gridlines + carbon fountain-pen axes
  axes2D(g, ox, oy, pw, ph, base, {
    gridY: 4,
    gridX: 4,
    axisColor: PAPER_INK.carbon,
    gridColor: PAPER_INK.faintRule,
    gridAlpha: 0.28,
    arrow: true,
    main: true,
  });

  ink(g, 'Pass@1', ox + 12, oy - ph - 12, 20, base, PAPER_INK.carbon, 'left');
  ink(g, 'Relative Output Tokens', ox + pw * 0.5, oy + 46, 20, base * 0.90, PAPER_INK.sepia);

  for (const tk of [0.4, 0.6, 0.8, 1.0]) {
    const tx = ox + pw * ((tk - 0.28) / 0.80);
    g.line([tx, oy - 4, tx, oy + 5], PAPER_INK.carbon, 1.5, base * 0.85);
    mono(g, `${tk.toFixed(1)}×`, tx, oy + 22, 20, base * 0.85, PAPER_INK.sepia);
  }

  const mapPt = ([tok, p1]: ParetoPt): XY => [
    ox + pw * ((tok - 0.28) / 0.80),
    oy - ph * ((p1 - 0.24) / 0.68),
  ];

  const lenXY = lenPts.map(mapPt);
  const jointXY = jointPts.map(mapPt);

  // Subtle archival watercolor Pareto dominance wedge between curves
  if (gapOn > 0.01) {
    g.poly([...jointXY, ...[...lenXY].reverse()], {
      fill: PAPER_INK.emeraldWash,
      fill2: PAPER_INK.prussianWash,
      a: base * gapOn,
      fillAlpha: 0.22,
      st: 0,
      main: false,
    });
  }

  // Dashed Vermilion Length-Only baseline
  if (lenT > 0.01) {
    g.path(trace(lenXY, lenT), PAPER_INK.vermilion, 2.8, base * 0.92, true, true);
    lenXY.forEach(([x, y], idx) => {
      const da = clamp((lenT - idx * 0.15) / 0.24);
      if (da <= 0.01) return;
      g.dot(x, y, 6, PAPER_INK.vermilion, base * da, true);
      g.dot(x, y, 2.5, P.paper, base * da);
      if (idx === 0 || idx === 4) {
        ink(g, lenPts[idx][2], x + 10, y + 22, 20, base * da, PAPER_INK.vermilion, 'left');
      }
    });
  }

  // Solid Prussian-blue Joint Penalty frontier dominating above & left
  if (jointT > 0.01) {
    g.path(trace(jointXY, jointT), PAPER_INK.prussian, 3.6, base, true, false);
    jointXY.forEach(([x, y], idx) => {
      const da = clamp((jointT - idx * 0.15) / 0.24);
      if (da <= 0.01) return;
      g.dot(x, y, 7.5, PAPER_INK.prussian, base * da, true);
      g.dot(x, y, 2.8, P.paper, base * da);
      ink(g, jointPts[idx][2], x, y - 20, 20, base * da, PAPER_INK.carbon, 'center', 'anchor', 700);
    });
  }

  // Fountain-pen emerald ~20% token-saving arrow + soft watercolor wash at max effort tier
  if (gapOn > 0.02) {
    const [lx, ly] = lenXY[4];
    const [jx, jy] = jointXY[4];
    const arrowY = jy + 14;
    const tagX = (lx + jx) * 0.5 + 12;
    g.line([lx, ly - 8, lx, arrowY], PAPER_INK.faintRule, 1.2, gapOn * 0.72, false, false, true);
    g.inkLine([lx - 4, arrowY, jx + 14, arrowY], PAPER_INK.emerald, {
      st: 2.8,
      a: gapOn,
      t: gapOn,
      arrow: true,
      seed: seedBase + 1,
    });
    g.watercolor([tagX - 68, arrowY + 13, 136, 26], PAPER_INK.emeraldWash, {
      a: gapOn * 0.34,
      t: gapOn,
      style: 'wash',
      seed: seedBase + 2,
    });
    ink(g, '−20% Tokens', tagX, arrowY + 26, 20, gapOn, PAPER_INK.emerald, 'center', 'number', 700);
  }
}

export const jointPenaltyParetoPaper: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);

  // 300gsm archival warm cotton paper card #1 (sole paper card in Act 2! Generous >= 64px margins)
  g.paper([120, 96, 1680, 764], base, 210);

  // Beat timings (stableFrames = [1020, 1847])
  const lenT = Math.max(base * 0.28, ramp(f, 380, 110)); // length-only@408
  const jointT = Math.max(base * 0.22, ramp(f, 880, 120)); // effort@936 -> dominates@1158
  const gapOn = ramp(f, 1120, 52);
  const turnsOn = ramp(f, 1290, 42); // interaction turns@1308
  const depthOn = ramp(f, 1392, 42); // tokens per turn@1440
  const saveOn = ramp(f, 1692, 44); // higher pass@1@1692 -> 20% fewer@1962

  // Archival cotton-paper header + watercolor title brush + inline fountain-pen legend
  g.watercolor([180, 162, 518, 12], PAPER_INK.prussianWash, {
    a: base * 0.42,
    t: Math.max(base * 0.35, ramp(f, 8, 36)),
    style: 'underline',
    seed: 213,
  });
  ink(g, 'Figure 16: DeepSWE v1.1 Pareto Frontier', 184, 152, 28, base, PAPER_INK.carbon, 'left', 'anchor', 700);

  g.line([1206, 152, 1260, 152], PAPER_INK.prussian, 3.6, base);
  g.dot(1233, 152, 5.5, PAPER_INK.prussian, base);
  ink(g, 'Joint Penalty', 1274, 152, 20, base, PAPER_INK.carbon, 'left', 'anchor', 700);

  g.line([1470, 152, 1524, 152], PAPER_INK.vermilion, 2.8, base, false, false, true);
  g.dot(1497, 152, 5, PAPER_INK.vermilion, base);
  ink(g, 'Length-Only', 1538, 152, 20, base, PAPER_INK.vermilion, 'left', 'anchor', 700);

  g.booktabsRule(184, 1736, 184, PAPER_INK.carbon, {
    a: base * 0.85,
    t: Math.max(base * 0.4, ramp(f, 6, 36)),
    double: true,
    seed: 211,
  });

  // Dual archival plots (generous spacing, zero clutter)
  const OY = 638, PW = 620, PH = 356;
  drawPaperPlot(g, '(a) mini-SWE-agent', 228, OY, PW, PH, MINI_SWE_LEN, MINI_SWE_JOINT, base, lenT, jointT, gapOn, 230);
  drawPaperPlot(g, '(b) OpenCode', 1072, OY, PW, PH, OPENCODE_LEN, OPENCODE_JOINT, base, lenT, jointT, gapOn, 240);

  // Archival booktabs midrule + pure-English watercolor summary strip (y = 750..784)
  g.booktabsRule(184, 1736, 714, PAPER_INK.faintRule, {
    a: base * 0.78,
    t: Math.max(base * 0.4, ramp(f, 16, 36)),
    double: false,
    seed: 212,
  });

  const notes: readonly [string, string, Ink, Ink, number, number, number, number][] = [
    ['Interaction Turns ↓', 'Fewer Retries', PAPER_INK.prussian, PAPER_INK.prussianWash, turnsOn, 404, 212, 251],
    ['Tokens / Turn ↑', 'Deeper Reasoning', PAPER_INK.iris, PAPER_INK.irisWash, depthOn, 960, 184, 252],
    ['Pass@1 ↑, −20% Tokens', 'All 5 Effort Tiers', PAPER_INK.emerald, PAPER_INK.emeraldWash, saveOn, 1506, 246, 253],
  ];
  for (const [en, sub, inkCol, washCol, on, cx, w, seed] of notes) {
    const na = Math.max(base * 0.35, on);
    if (on > 0.02) {
      g.watercolor([cx - w * 0.5, 756, w, 10], washCol, {
        a: on * 0.46,
        t: on,
        style: 'underline',
        seed,
      });
    }
    ink(g, en, cx, 748, 21, na, PAPER_INK.carbon, 'center', 'anchor', 700);
    ink(g, sub, cx, 782, 20, na * 0.92, inkCol);
  }

  // Quiet academic source line inside bottom-right of paper
  ink(g, 'MiniMax-M4 §6.2.3, Fig 16', 1736, 834, 18, base * 0.78, PAPER_INK.sepia, 'right', 'source');
};

// ── Scene 11: Multi-Harness, Verifiable Rewards, CUA & Partial Segments ─────
export const multiHarnessRewardsPartialSegments: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);

  // Beat timings (stableFrames = [1174, 2140]) — spotlight dimming across 4 floating vignettes!
  const v1Active = fall(f, 620, 42); // 0..640: multi-harness@312..582
  const v2Active = ramp(f, 630, 42) * fall(f, 1850, 42); // 648..1850: verifiable rewards + kernel gate + rules
  const v3Active = ramp(f, 1860, 42) * fall(f, 2120, 42); // 1878..2124: CUA recent screenshots
  const v4Active = ramp(f, 2124, 42); // 2148..2517: partial trajectory segments -> prompt pool

  const a1 = base * dimTo(v1Active, 0.24);
  const a2 = base * dimTo(v2Active, 0.24);
  const a3 = base * dimTo(v3Active, 0.24);
  const a4 = base * dimTo(v4Active, 0.24);

  // Subtle open crosshair hairlines dividing the black canvas gently (ZERO box borders!)
  g.line([960, 118, 960, 810], P.axis, 1.0, base * 0.22);
  g.line([164, 468, 1756, 468], P.axis, 1.0, base * 0.22);

  // ── Vignette 1 (Top-Left): Multi-Harness Streams Merging ──
  ink(g, 'Multi-Harness Mixing', 180, 134, 23, a1, P.cyan, 'left', 'anchor', 700);
  const harnesses: readonly [string, number, Ink][] = [
    ['CLI', 202, P.cyan],
    ['Claude Code', 260, P.gold],
    ['OpenCode', 318, P.green],
    ['Custom Harness', 376, P.purple],
  ];
  const polX = 768, polY = 289;
  harnesses.forEach(([name, hy, c], idx) => {
    const hT = Math.max(0.35, ramp(f, 240 + idx * 34, 42));
    ink(g, name, 344, hy, 20, a1, c, 'right');
    const path = hPath([364, hy], [polX - 42, polY], 24);
    g.path(trace(path, hT), c, 2.0, a1 * 0.8, true);
    pulseDot(g, path, cycle(f, 76, idx * 0.25), c, a1, 4.8);
  });
  g.dot(polX, polY, 40, P.cyan, a1 * 0.92, true, 5 * v1Active);
  g.dot(polX, polY, 34, P.bg, a1);
  ink(g, 'Policy', polX, polY, 21, a1, P.white, 'center', 'anchor', 700);
  ink(g, 'No Protocol Lock-In', polX, polY + 62, 20, a1 * 0.85, P.gloss);

  // ── Vignette 2 (Top-Right): Verifiable Rewards + Correctness → Speedup Gate ──
  ink(g, 'Verifiable Rewards', 1020, 134, 23, a2, P.green, 'left', 'anchor', 700);
  const domains: readonly [string, string, number, Ink][] = [
    ['Coding', 'Unit Tests', 750, P.cyan],
    ['Cowork', 'Assertions & Rubrics', 906, P.gold],
    ['CUA', 'Final Env State', 1086, P.purple],
    ['Security', 'Objective Complete', 1242, P.lightCyan],
  ];
  domains.forEach(([dom, desc, beat, c], idx) => {
    const dy = 196 + idx * 48;
    const on = Math.max(0.35, ramp(f, beat, 34));
    check(g, 1034, dy, 15, P.green, a2 * on);
    ink(g, dom, 1058, dy, 20, a2 * on, c, 'left', 'anchor', 700);
    ink(g, desc, 1170, dy, 20, a2 * on * 0.88, P.white, 'left');
  });

  // Rule-based penalty line under domain checks
  const ruleOn = Math.max(0.3, ramp(f, 1590, 38));
  cross(g, 1034, 398, 14, P.coral, a2 * ruleOn);
  ink(g, 'Penalty: Invalid / Redundant Calls', 1058, 398, 20, a2 * ruleOn, P.coral, 'left');

  // Right side of Vignette 2: Correctness -> Speedup Gated Meter
  const gx = 1446;
  const corrPass = ramp(f, 1464, 42); // functional correctness passes@1494
  const speedFill = ramp(f, 1510, 62);
  ink(g, 'Kernel Gate', gx, 196, 20, a2 * Math.max(0.4, ramp(f, 1350, 36)), P.gold, 'left', 'anchor', 700);

  // Gate 1: Correctness bar (jewel cyan -> green gradient)
  g.rect([gx, 222, 260, 34], P.axis, 1.4, a2, true);
  if (corrPass > 0.01) {
    gradBox(g, [gx, 222, 260 * corrPass, 34], P.cyan, P.green, a2 * corrPass, {
      dir: 'x',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.2,
      main: true,
    });
  }
  ink(g, '1. Correctness Pass', gx + 130, 239, 20, a2, P.white, 'center', 'anchor', 700);

  // Gate arrow down
  g.line([gx + 130, 262, gx + 130, 294], P.green, 2.2, a2 * Math.max(0.3, corrPass), true);

  // Gate 2: Speedup bar unlocks only after correctness passes (jewel blue -> lightCyan gradient)
  g.rect([gx, 302, 260, 34], P.axis, 1.4, a2, true);
  if (speedFill > 0.01) {
    gradBox(g, [gx, 302, 260 * speedFill * 0.84, 34], P.blue, P.lightCyan, a2 * speedFill, {
      dir: 'x',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.2,
      main: true,
    });
  }
  ink(g, '2. Speedup Award', gx + 130, 319, 20, a2, P.white, 'center', 'anchor', 700);
  ink(g, 'Correctness Gates Speedup', gx + 130, 360, 20, a2 * Math.max(0.35, corrPass), P.gloss);

  // ── Vignette 3 (Bottom-Left): CUA Sliding Recent-Screenshot Window ──
  ink(g, 'CUA Visual Memory', 180, 520, 23, a3, P.purple, 'left', 'anchor', 700);
  const fX0 = 186, fY = 582, fW = 84, fH = 108, fGap = 16;
  const winSlide = ramp(f, 1980, 88); // prioritize recent screenshots@2034..2082

  for (let i = 0; i < 7; i++) {
    const sx = fX0 + i * (fW + fGap);
    const recent = i >= 4;
    const frameA = recent ? a3 : a3 * mix(0.75, 0.22, winSlide);
    if (recent) {
      gradBox(g, [sx, fY, fW, fH], P.lightCyan, P.blue, frameA, {
        dir: 'y',
        fillAlpha: 0.30,
        line: P.cyan,
        st: 1.4,
        main: true,
      });
    } else {
      matteBox(g, [sx, fY, fW, fH], P.axis, frameA, {
        fillAlpha: 0.16,
        line: P.axis,
        st: 1.0,
        main: true,
      });
    }
    // Minimal wireframe inside each screenshot tile
    g.line([sx + 10, fY + 24, sx + fW - 10, fY + 24], recent ? P.white : P.axis, 1.2, frameA * 0.7);
    g.line([sx + 10, fY + 48, sx + fW - 22, fY + 48], recent ? P.lightCyan : P.axis, 1.2, frameA * 0.6);
    mono(g, i === 6 ? 't' : `t−${6 - i}`, sx + fW * 0.5, fY + fH + 26, 20, frameA, recent ? P.cyan : P.gloss);
  }
  // Thin 1.6px yellow SurroundingRectangle gliding onto the 3 most recent screenshots
  const winX = mix(fX0 - 8, fX0 + 4 * (fW + fGap) - 8, winSlide);
  const winW = 3 * fW + 2 * fGap + 16;
  surround(g, [winX, fY - 10, winW, fH + 20], P.yellow, a3 * Math.max(0.4, winSlide), 1.5);
  ink(g, 'Recent Window Kept', winX + winW * 0.5, fY + fH + 64, 20, a3 * Math.max(0.35, winSlide), P.gold, 'center', 'anchor', 700);

  // ── Vignette 4 (Bottom-Right): Partial Trajectory Segments -> Prompt Pool Loop ──
  ink(g, 'Partial Segments → Prompt Pool', 1020, 520, 23, a4, P.gold, 'left', 'anchor', 700);
  const poolX = 1094, poolY = 640;
  gradBox(g, [poolX - 70, poolY - 46, 140, 92], P.gold, P.orange, a4, {
    dir: 'y',
    fillAlpha: 0.22,
    line: P.gold,
    st: 1.5,
    main: true,
  });
  ink(g, 'Prompt', poolX, poolY - 12, 21, a4, P.gold, 'center', 'anchor', 700);
  ink(g, 'Pool', poolX, poolY + 16, 21, a4, P.white, 'center', 'anchor', 700);

  // Arrow from Prompt Pool into 3 jewel-gradient trajectory segments
  g.line([poolX + 74, poolY, 1218, poolY], P.cyan, 2.0, a4, true);

  const segPairs: readonly (readonly [Ink, Ink])[] = [
    [P.blue, P.lightCyan],
    [P.blue, P.green],
    [P.cyan, P.green],
  ];
  const segX0 = 1228, segW = 148, segGap = 24, segH = 68;
  for (let i = 0; i < 3; i++) {
    const sx = segX0 + i * (segW + segGap);
    const sPop = Math.max(0.35, ramp(f, 2210 + i * 36, 36));
    gradBox(g, [sx, poolY - segH * 0.5, segW, segH], segPairs[i][0], segPairs[i][1], a4 * sPop, {
      dir: 'x',
      fillAlpha: 0.88,
      line: P.white,
      st: 1.2,
      main: true,
    });
    ink(g, `Seg ${i + 1}`, sx + segW * 0.5, poolY, 21, a4 * sPop, P.bg, 'center', 'anchor', 700);
    if (i < 2) {
      g.line([sx + segW + 4, poolY, sx + segW + segGap - 4, poolY], P.white, 1.6, a4 * sPop, true);
    }
  }

  // Graceful curved feedback loop carrying intermediate state back to Prompt Pool (focal bead glow = 6)
  const loopT = Math.max(0.35, ramp(f, 2340, 56)); // save intermediate states back@2346..2466
  const p0: XY = [segX0 + segW + segGap * 0.5, poolY + segH * 0.5 + 8];
  const c1: XY = [segX0 + segW, poolY + 136];
  const c2: XY = [poolX + 40, poolY + 136];
  const p1: XY = [poolX, poolY + 52];
  const loopPts: XY[] = Array.from({length: 33}, (_, i) => bez(p0, c1, c2, p1, i / 32));
  g.path(trace(loopPts, loopT), P.gold, 2.4, a4 * loopT, true);
  if (loopT > 0.75) {
    const uLoop = cycle(f, 78, 0);
    const env = clamp(uLoop / 0.08) * clamp((1 - uLoop) / 0.08) * a4;
    if (env > 0.01) {
      const [lx, ly] = along(loopPts, uLoop);
      focalDot(g, lx, ly, 5.5, P.gold, env, {glow: 6, main: false});
    }
  }
  ink(g, 'Intermediate State Saved Back', (p0[0] + p1[0]) * 0.5 + 32, poolY + 138, 20, a4 * loopT, P.gold, 'center', 'anchor', 700);
};

// ── Scene 12: Fig 17 Four-Domain ~400-Step Scaling + 28-Thread Convergence ──
type BenchCurve = {
  readonly name: string;
  readonly beat: number;
  readonly scores: readonly number[];
  readonly lengths: readonly number[];
};

// Qualitative Fig 17 multi-stage RL trajectories over ~400 cumulative steps:
// Early stage (0..200): unconstrained scaling lifts score & length;
// Mid/late stage (200..400): joint penalty bends output length flat/down while score keeps climbing.
const FIG17_BENCHES: readonly BenchCurve[] = [
  {
    name: 'DeepSWE v1.1',
    beat: 414,
    scores: [0.22, 0.36, 0.49, 0.58, 0.65, 0.72, 0.78, 0.84, 0.89],
    lengths: [0.26, 0.44, 0.64, 0.80, 0.86, 0.76, 0.68, 0.62, 0.58],
  },
  {
    name: 'ProgramBench',
    beat: 522,
    scores: [0.18, 0.31, 0.44, 0.54, 0.63, 0.70, 0.77, 0.83, 0.88],
    lengths: [0.24, 0.42, 0.62, 0.78, 0.84, 0.78, 0.72, 0.66, 0.62],
  },
  {
    name: 'AutomationBench',
    beat: 564,
    scores: [0.25, 0.38, 0.50, 0.59, 0.67, 0.74, 0.80, 0.85, 0.90],
    lengths: [0.28, 0.48, 0.66, 0.82, 0.85, 0.75, 0.66, 0.60, 0.56],
  },
  {
    name: 'OSWorld v2.1',
    beat: 714,
    scores: [0.24, 0.39, 0.52, 0.61, 0.69, 0.75, 0.81, 0.86, 0.91],
    lengths: [0.25, 0.45, 0.64, 0.80, 0.83, 0.74, 0.65, 0.59, 0.55],
  },
];

// Exact 28-expert domain colors matching Table 1 (9+6+4+2+2+2+1+2 = 28)
const THREAD_COLORS: readonly Ink[] = [
  ...Array(9).fill(P.cyan),
  ...Array(6).fill(P.green),
  ...Array(4).fill(P.gold),
  ...Array(2).fill(P.purple),
  ...Array(2).fill(P.lightCyan),
  ...Array(2).fill(P.blue),
  P.coral,
  ...Array(2).fill(P.pink),
];

export const fourDomainRlScalingFig17: Draw = (g, b) => {
  const f = b.frame;
  const base = b.intro(0.42);

  // Phase 1 (f = 0..1800): Four minimal dual-line plots directly on pure black
  const plotsA = base * fall(f, 1775, 56);
  const earlyT = ramp(f, 820, 260); // early stages@834 -> deeper@1116 (0..0.52 of curve)
  const lateT = ramp(f, 1180, 460); // mid/late@1182 -> climbing@1632 (0.52..1.0 of curve)
  const curveT = clamp(0.22 + 0.30 * earlyT + 0.48 * lateT);
  const splitMark = ramp(f, 1180, 40);

  if (plotsA > 0.005) {
    // Clean inline centered legend at top (NO box, NO header bar!)
    g.line([672, 66, 718, 66], P.green, 3.2, plotsA);
    ink(g, 'Score', 730, 66, 21, plotsA, P.green, 'left', 'anchor', 700);
    g.line([848, 66, 894, 66], P.coral, 2.6, plotsA, false, false, true);
    ink(g, 'Output Length', 906, 66, 21, plotsA, P.coral, 'left', 'anchor', 700);
    ink(g, '~400 RL Steps', 1110, 66, 20, plotsA * 0.72, P.gloss, 'left');

    const PW = 640, PH = 266;
    const colsX = [208, 1072];
    const rowsY = [416, 774];

    FIG17_BENCHES.forEach((bench, idx) => {
      const ox = colsX[idx % 2];
      const oy = rowsY[Math.floor(idx / 2)];
      const pop = Math.max(0.45, ramp(f, bench.beat - 40, 42));
      const a = plotsA * pop;

      ink(g, bench.name, ox, oy - PH - 28, 22, a, P.white, 'left', 'anchor', 700);

      axes2D(g, ox, oy, PW, PH, a, {gridY: 3, gridAlpha: 0.24, arrow: true, main: true});
      mono(g, '0', ox, oy + 22, 20, a * 0.7, P.gloss);
      mono(g, '200', ox + PW * 0.5, oy + 22, 20, a * 0.7, P.gloss);
      mono(g, '~400', ox + PW, oy + 22, 20, a * 0.7, P.gloss);

      // Subtle vertical dashed line + translucent cyan->blue gradient wash where joint penalty enters
      const midX = ox + PW * 0.5;
      if (splitMark > 0.01) {
        gradBox(g, [midX, oy - PH, PW * 0.5, PH], P.cyan, P.blue, a * splitMark, {
          dir: 'y',
          fillAlpha: 0.09,
          line: undefined,
          st: 0,
          main: false,
        });
      }
      g.line([midX, oy, midX, oy - PH], P.gold, 1.3, a * Math.max(0.22, splitMark) * 0.7, false, false, true);
      if (idx < 2 && splitMark > 0.05) {
        ink(g, 'Joint Penalty On', midX + 10, oy - PH + 16, 20, a * splitMark * 0.85, P.gold, 'left');
      }

      const toXY = (vals: readonly number[]): XY[] =>
        vals.map((v, k) => [ox + PW * (k / (vals.length - 1)), oy - PH * v] as XY);

      const sPts = toXY(bench.scores);
      const lPts = toXY(bench.lengths);

      // Dashed coral Output Length bending flat/down after step 200
      const lTr = trace(lPts, curveT);
      if (lTr.length >= 2) {
        g.path(lTr, P.coral, 2.6, a * 0.92, true, true);
        const [lx, ly] = lTr[lTr.length - 1];
        g.dot(lx, ly, 5, P.coral, a);
      }

      // Solid emerald Score climbing steadily to peak + jewel green->cyan under-curve wash
      const sTr = trace(sPts, curveT);
      if (sTr.length >= 2) {
        const [sx, sy] = sTr[sTr.length - 1];
        g.poly([[ox, oy], ...sTr, [sx, oy]], {
          fill: P.green,
          fill2: P.cyan,
          a,
          fillAlpha: 0.11,
          st: 0,
          main: false,
        });
        g.path(sTr, P.green, 3.4, a, true, false);
        if (idx === 0 || idx === 3) {
          focalDot(g, sx, sy, 6.2, P.green, a, {glow: 6, main: true});
        } else {
          g.dot(sx, sy, 6, P.green, a, true);
          g.dot(sx, sy, 2.6, P.white, a);
        }
      }
    });

    cite(g, 'Fig 17, Four-Domain RL Scaling (~400 Steps)', plotsA);
  }

  // Phase 2 (f >= 1785): 28 colored threads smoothly converging to ONE unified center point!
  // Pure causal continuity — ZERO "Act 3" or chapter meta-text!
  const convA = ramp(f, 1788, 56);
  const pullT = ramp(f, 1860, 340); // 28 specialists@1812 -> consolidating into one unified model@2148..2292

  if (convA > 0.005) {
    const cx = 960, cy = 460;
    const rx = 680, ry = 278;

    THREAD_COLORS.forEach((c, idx) => {
      const ang = (idx / 28) * Math.PI * 2 - Math.PI * 0.5;
      const ox = cx + Math.cos(ang) * rx;
      const oy = cy + Math.sin(ang) * ry;

      // Graceful curved Bezier thread flowing inward to center
      const bend = 0.22 * Math.sin(idx * 1.7);
      const c1: XY = [mix(ox, cx, 0.38) - Math.sin(ang) * 90 * bend, mix(oy, cy, 0.38) + Math.cos(ang) * 90 * bend];
      const c2: XY = [mix(ox, cx, 0.72), mix(oy, cy, 0.72)];
      const pts: XY[] = Array.from({length: 25}, (_, k) => bez([ox, oy], c1, c2, [cx, cy], k / 24));

      const thT = clamp(0.35 + 0.65 * pullT);
      g.path(trace(pts, thT), c, 1.8, convA * 0.78, true);

      // Outer specialist node (matte dot)
      g.dot(ox, oy, 7.5, c, convA, true);
      g.dot(ox, oy, 3.0, P.white, convA);

      // Inward-flowing matte pulse dot along each thread
      if (pullT > 0.15) {
        pulseDot(g, pts, cycle(f, 88, idx / 28), c, convA * pullT, 4.6);
      }
    });

    // Unified center point emerging cleanly as all 28 threads meet (restrained focal glow = 7 on core bead)
    const coreR = mix(18, 48, pullT);
    g.dot(cx, cy, coreR, P.white, convA * mix(0.45, 0.95, pullT), true);
    g.dot(cx, cy, coreR - 4, P.bg, convA);
    focalDot(g, cx, cy, mix(6, 16, pullT), P.cyan, convA, {glow: 7 * pullT, main: false, core: true});

    ink(g, '28 Specialists → 1 Unified Model', cx, 118, 28, convA * ramp(f, 1980, 48), P.white, 'center', 'anchor', 700);
    ink(g, 'Scale-In Consolidation', cx, 814, 22, convA * ramp(f, 2040, 48) * 0.9, P.gold);
  }
};
