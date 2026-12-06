// Act 2 · Scenes 10–12: Fig 16 Warm .paper() Card #1 (Joint vs Length-Only Pareto),
// Multi-Harness Mixing / Verifiable Rewards / Partial Segments, and Fig 17 4-Domain RL Scaling.
import {
  P, card, check, clamp, cycle, ease, header, hPath, ink, mix, mono, packet, ramp,
  tex, trace, type Draw, type Ink, type XY,
} from './kit';

// ── Scene 10: Fig 16 Pareto Frontier — WARM #F2F1EC .paper() CARD #1 ────────
// The ONLY .paper() card in Act 2! Dark ink (P.bg / P.blue / P.coral / P.green) on #F2F1EC.
type ParetoPt = readonly [tokRel: number, pass1: number, lbl: string];

// Qualitative Fig 16 Pareto curves on DeepSWE v1.1 (low -> max across both harnesses):
// Joint Penalty achieves higher pass@1 at every effort tier with ~20% fewer total output tokens.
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

function drawPaperPanel(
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
) {
  ink(g, title, ox, oy - ph - 36, 24, base, P.bg, 'left', 'anchor', 700);

  // Subtle horizontal + vertical reference grid on warm paper
  for (let i = 1; i <= 4; i++) {
    const gy = oy - ph * (i / 4);
    g.line([ox, gy, ox + pw, gy], P.axis, 1.0, 0.24 * base);
    const gx = ox + pw * (i / 4);
    g.line([gx, oy, gx, oy - ph], P.axis, 1.0, 0.18 * base);
  }
  // Crisp dark-ink axes
  g.line([ox, oy, ox + pw + 12, oy], P.bg, 2.2, base, true, true);
  g.line([ox, oy, ox, oy - ph - 14], P.bg, 2.2, base, true, true);

  ink(g, 'Pass@1 · 解题率', ox + 12, oy - ph - 12, 20, base, P.bg, 'left');
  ink(g, 'Relative Output Tokens · 总输出词元', ox + pw * 0.5, oy + 40, 20, base, P.bg);

  // X ticks: 0.4x, 0.6x, 0.8x, 1.0x
  for (const tk of [0.4, 0.6, 0.8, 1.0]) {
    const tx = ox + pw * ((tk - 0.28) / 0.80);
    g.line([tx, oy - 4, tx, oy + 5], P.bg, 1.8, base * 0.85);
    mono(g, `${tk.toFixed(1)}×`, tx, oy + 20, 20, base * 0.85, P.bg);
  }

  const mapPt = ([tok, p1]: ParetoPt): XY => [
    ox + pw * ((tok - 0.28) / 0.80),
    oy - ph * ((p1 - 0.24) / 0.68),
  ];

  const lenXY = lenPts.map(mapPt);
  const jointXY = jointPts.map(mapPt);

  // Shaded Pareto dominance region between curves
  if (gapOn > 0.01) {
    const polyPts: XY[] = [...jointXY, ...[...lenXY].reverse()];
    g.poly(polyPts, {fill: P.green, a: 0.16 * gapOn * base, line: P.green, st: 0});
  }

  // Dashed Coral Length-Only baseline curve
  if (lenT > 0.01) {
    g.path(trace(lenXY, lenT), P.coral, 3.2, base * 0.92, true, true);
    lenXY.forEach(([x, y], idx) => {
      const da = clamp((lenT - idx * 0.16) / 0.25);
      if (da <= 0.01) return;
      g.dot(x, y, 7, P.coral, base * da, true);
      g.dot(x, y, 2.8, P.paper, base * da);
      if (idx === 0 || idx === 4) {
        ink(g, lenPts[idx][2], x + 10, y + 22, 20, base * da, P.coral, 'left');
      }
    });
  }

  // Solid Deep-Blue Joint Penalty Pareto frontier strictly dominating above & left!
  if (jointT > 0.01) {
    g.path(trace(jointXY, jointT), P.blue, 4.2, base, true, false);
    jointXY.forEach(([x, y], idx) => {
      const da = clamp((jointT - idx * 0.16) / 0.25);
      if (da <= 0.01) return;
      g.dot(x, y, 8.5, P.blue, base * da, true);
      g.dot(x, y, 3.2, P.paper, base * da);
      const yOff = idx === 4 ? -22 : -20;
      const xOff = idx === 0 ? -6 : 0;
      ink(g, jointPts[idx][2], x + xOff, y + yOff, 20, base * da, P.bg, 'center', 'anchor', 700);
    });
  }

  // Horizontal ~20% token-saving arrow at max effort tier!
  if (gapOn > 0.02) {
    const [lx, ly] = lenXY[4];
    const [jx, jy] = jointXY[4];
    const arrowY = jy + 12;
    g.line([lx, ly - 10, lx, arrowY], P.axis, 1.4, gapOn * 0.7, false, false, true);
    g.line([lx - 4, arrowY, jx + 14, arrowY], P.green, 3.0, gapOn, true);
    ink(g, '−20% Tokens', (lx + jx) * 0.5 + 14, arrowY + 26, 20, gapOn, P.green, 'center', 'number', 700);
  }
}

export const jointPenaltyParetoPaper: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);

  // Warm #F2F1EC paper slice #1 (w = 88.5% <= 92%, h = 84.9% <= 86%, bottom y = 864 <= 885)
  g.paper([110, 108, 1700, 756], base);

  // Beat timings (stableFrames = [952, 1725])
  const lenT = Math.max(base * 0.3, ramp(f, 360, 96));
  const jointT = Math.max(base * 0.25, ramp(f, 840, 110));
  const gapOn = ramp(f, 1100, 56);
  const turnsOn = ramp(f, 1218, 42);
  const depthOn = ramp(f, 1314, 42);
  const saveOn = ramp(f, 1760, 44);

  // Paper Header & Legend
  ink(
    g,
    'Fig 16 · DeepSWE v1.1 联合惩罚帕累托实测 · Joint vs Length-Only',
    154,
    158,
    30,
    base,
    P.bg,
    'left',
    'anchor',
    700,
  );

  // Top-right legend cleanly clear of title
  g.line([1190, 158, 1244, 158], P.blue, 4.0, base);
  g.dot(1217, 158, 6, P.blue, base);
  ink(g, 'Joint Penalty', 1258, 158, 21, base, P.bg, 'left', 'anchor', 700);

  g.line([1458, 158, 1514, 158], P.coral, 3.2, base, false, false, true);
  g.dot(1486, 158, 5.5, P.coral, base);
  ink(g, 'Length-Only', 1528, 158, 21, base, P.coral, 'left', 'anchor', 700);

  g.line([154, 190, 1766, 190], P.axis, 1.1, base * 0.42);

  // Dual Publication Panels (a) mini-SWE-agent & (b) OpenCode
  const OY = 636, PW = 650, PH = 350;
  drawPaperPanel(
    g,
    '(a) mini-SWE-agent · DeepSWE v1.1',
    208,
    OY,
    PW,
    PH,
    MINI_SWE_LEN,
    MINI_SWE_JOINT,
    base,
    lenT,
    jointT,
    gapOn,
  );
  drawPaperPanel(
    g,
    '(b) OpenCode · DeepSWE v1.1',
    1064,
    OY,
    PW,
    PH,
    OPENCODE_LEN,
    OPENCODE_JOINT,
    base,
    lenT,
    jointT,
    gapOn,
  );

  // Bottom Evidence Strip inside paper (y = 720..796, plenty of margin above source footnote y=836)
  const cards: readonly [string, string, Ink, number][] = [
    ['Interaction Turns ↓', '交互轮数断崖骤降', P.blue, turnsOn],
    ['Tokens / Turn ↑', '单轮推理更充实深入', P.purple, depthOn],
    ['~20% Fewer Total Tokens', '全五档 Pass@1 全面胜出', P.green, saveOn],
  ];
  cards.forEach(([topTxt, botTxt, c, active], idx) => {
    const cx = 158 + idx * 546;
    const cw = 514;
    const ca = Math.max(base * 0.42, active);
    g.rect([cx, 718, cw, 78], c, 2.2, ca, true);
    check(g, cx + 32, 757, 17, c, ca);
    ink(g, topTxt, cx + 60, 742, 22, ca, P.bg, 'left', 'anchor', 700);
    ink(g, botTxt, cx + 60, 772, 20, ca * 0.9, c, 'left');
  });

  // Source Footnote (18px, role='source', dark ink on paper)
  ink(g, 'MiniMax-M4 §6.2.3 · Fig 16 (DeepSWE v1.1 across mini-SWE-agent & OpenCode)', 1766, 834, 18, base, P.bg, 'right', 'source');
};

// ── Scene 11: Multi-Harness Mixing, Verifiable Rewards & Partial Segments ───
export const multiHarnessRewardsPartialSegments: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.012, ramp(f, 640, 1200)), 0, 0, [960, 460]);

  header(
    g,
    '多框架共训、可验证奖励与长程片段续训 · Portable RL Systems',
    'Zero Protocol Lock-In',
    base,
    P.cyan,
  );

  // Beat timings (stableFrames = [1132, 2063])
  const harnOn = ramp(f, 240, 44);
  const rewOn = ramp(f, 650, 44);
  const kernOn = ramp(f, 1260, 44);
  const ruleOn = ramp(f, 1520, 42);
  const cuaOn = ramp(f, 1840, 44);
  const segOn = ramp(f, 2080, 48);

  const QW = 834, QH = 348, GX = 108, GY1 = 118, GY2 = 496, RX = 978;

  // ── Q1 (Top-Left): Multi-Harness Mixing ──
  const q1A = Math.max(base * 0.6, harnOn);
  card(g, [GX, GY1, QW, QH], P.cyan, q1A, {
    fillAlpha: 0.14,
    borderAlpha: 0.85,
    accentBar: true,
    glow: 10 * harnOn,
  });
  ink(g, 'Multi-Harness Mixing · 多外部框架联合采样', GX + 26, GY1 + 32, 23, q1A, P.cyan, 'left', 'anchor', 700);
  ink(g, 'Prevents Protocol Lock-In · 消除单一协议绑定', GX + 26, GY1 + 64, 20, q1A * 0.88, P.gloss, 'left');

  // Policy core on left radiating to 4 diverse external CLI/agent harnesses on right
  const polX = GX + 44, polY = GY1 + 148, polW = 216, polH = 120;
  g.gradRect([polX, polY, polW, polH], P.cyan, P.blue, {
    dir: 'y',
    a: q1A * 0.42,
    line: P.white,
    st: 2.0,
    glow: 12 * harnOn,
  });
  ink(g, 'RL Specialist', polX + polW * 0.5, polY + 46, 22, q1A, P.white, 'center', 'anchor', 700);
  ink(g, 'Policy Weights', polX + polW * 0.5, polY + 80, 20, q1A, P.gold);

  const harnesses: readonly [string, Ink][] = [
    ['CLI Shell Harness', P.cyan],
    ['mini-SWE-agent', P.green],
    ['OpenCode Agent', P.gold],
    ['Custom Tool APIs', P.purple],
  ];
  harnesses.forEach(([hName, colH], i) => {
    const hy = GY1 + 98 + i * 58;
    const hx = GX + 498, hw = 304, hh = 46;
    const p = hPath([polX + polW + 4, polY + polH * 0.5], [hx - 4, hy + hh * 0.5], 22);
    g.path(p, colH, 2.2, q1A * 0.8);
    if (harnOn > 0.1) packet(g, p, cycle(f, 78, i * 0.25), colH, q1A, 5.5);
    g.gradRect([hx, hy, hw, hh], colH, P.bg, {
      dir: 'x',
      a: q1A * 0.30,
      line: colH,
      st: 1.6,
    });
    ink(g, hName, hx + hw * 0.5, hy + hh * 0.5, 20, q1A, P.white, 'center', 'anchor', 700);
  });

  // ── Q2 (Top-Right): Verifiable Rewards + Rule-Based Penalties ──
  const q2A = Math.max(base * 0.55, rewOn);
  card(g, [RX, GY1, QW, QH], P.green, q2A, {
    fillAlpha: 0.14,
    borderAlpha: 0.85,
    accentBar: true,
    glow: 10 * kernOn,
  });
  ink(g, 'Verifiable Domain Rewards · 分域可验证结果奖励', RX + 26, GY1 + 32, 23, q2A, P.green, 'left', 'anchor', 700);

  const verifiers: readonly [string, string, Ink, number][] = [
    ['Coding', 'Unit Tests Pass · 单元测试', P.cyan, 744],
    ['Cowork', 'State Assertions & Rubrics', P.lightCyan, 882],
    ['Computer Use', 'Final Env State Check', P.gold, 1002],
    ['Cybersecurity', 'Objective Completion', P.purple, 1134],
    ['GPU Kernel', 'Correctness Gate → Speedup', P.green, 1260],
  ];
  verifiers.forEach(([dom, desc, c, bt], idx) => {
    const vy = GY1 + 66 + idx * 41;
    const vLit = ramp(f, bt, 32);
    const a = Math.max(q2A * 0.52, vLit);
    g.gradRect([RX + 24, vy, QW - 48, 35], c, P.bg, {
      dir: 'x',
      a: a * mix(0.12, 0.28, vLit),
      line: c,
      st: mix(1.0, 1.8, vLit),
      glow: idx === 4 ? 10 * kernOn : 0,
    });
    check(g, RX + 44, vy + 17, 13, c, a);
    ink(g, dom, RX + 64, vy + 18, 20, a, P.white, 'left', 'anchor', 700);
    ink(g, desc, RX + QW - 36, vy + 18, 20, a, c, 'right');
  });

  // Bottom coral rule-based penalty strip inside Q2
  const rPenA = Math.max(q2A * 0.4, ruleOn);
  g.gradRect([RX + 24, GY1 + 280, QW - 48, 48], P.coral, P.bg, {
    dir: 'x',
    a: rPenA * 0.28,
    line: P.coral,
    st: 1.8,
    glow: 8 * ruleOn,
  });
  ink(g, 'Rule Penalties: Invalid Tool Calls · Redundant Scans · 行为罚分', RX + QW * 0.5, GY1 + 304, 20, rPenA, P.coral, 'center', 'anchor', 700);

  // ── Q3 (Bottom-Left): CUA Screenshot Memory Prioritization ──
  const q3A = Math.max(base * 0.48, cuaOn);
  card(g, [GX, GY2, QW, QH], P.purple, q3A, {
    fillAlpha: 0.12,
    borderAlpha: mix(0.6, 0.92, cuaOn),
    accentBar: true,
    glow: 12 * cuaOn,
  });
  ink(g, 'CUA Visual Context · 桌面任务优先保留近期截图', GX + 26, GY2 + 32, 23, q3A, P.purple, 'left', 'anchor', 700);
  ink(g, 'Ultra-Long Desktop Horizons · 压低旧帧聚焦当前屏幕', GX + 26, GY2 + 64, 20, q3A * 0.88, P.gloss, 'left');

  // 6 visual screenshot frames from old (dim/dropped) -> recent (luminous active window)
  const frY = GY2 + 124, frH = 128, frW = 112, frGap = 18;
  for (let i = 0; i < 6; i++) {
    const fx = GX + 36 + i * (frW + frGap);
    const isRecent = i >= 3;
    const emphasis = isRecent ? Math.max(0.55, cuaOn) : mix(0.45, 0.18, cuaOn);
    const c = isRecent ? P.purple : P.axis;
    g.gradRect([fx, frY, frW, frH], c, P.bg, {
      dir: 'y',
      a: q3A * emphasis * (isRecent ? 0.50 : 0.25),
      line: isRecent ? P.cyan : P.axis,
      st: isRecent ? 2.0 : 1.2,
      glow: isRecent ? 10 * cuaOn : 0,
    });
    // Miniature desktop window bars inside screenshot frame
    g.data([fx + 10, frY + 14, frW - 20, 14], isRecent ? P.cyan : P.axis, q3A * emphasis * 0.8);
    g.data([fx + 10, frY + 38, frW - 36, 44], isRecent ? P.purple : P.axis, q3A * emphasis * 0.55);
    mono(g, i === 5 ? 't' : `t-${5 - i}`, fx + frW * 0.5, frY + frH - 18, 20, q3A * Math.max(0.45, emphasis), isRecent ? P.white : P.gloss);
  }
  // Active window bracket over recent 3 screenshots
  const winX0 = GX + 36 + 3 * (frW + frGap) - 8;
  const winW = 3 * frW + 2 * frGap + 16;
  g.rect([winX0, frY - 12, winW, frH + 24], P.gold, 2.2, Math.max(q3A * 0.35, cuaOn), false, true, 8 * cuaOn);
  ink(g, 'Pruned History · 压缩旧帧', GX + 210, GY2 + 298, 20, q3A * 0.8, P.gloss);
  ink(g, 'High-Priority Recent Frames · 保留近期帧', winX0 + winW * 0.5, GY2 + 298, 20, Math.max(q3A * 0.45, cuaOn), P.gold, 'center', 'anchor', 700);

  // ── Q4 (Bottom-Right): Stateless Partial Trajectory Segments + Prompt Pool ──
  const q4A = Math.max(base * 0.48, segOn);
  card(g, [RX, GY2, QW, QH], P.orange, q4A, {
    fillAlpha: 0.12,
    borderAlpha: mix(0.6, 0.92, segOn),
    accentBar: true,
    glow: 12 * segOn,
  });
  ink(g, 'Partial Trajectory Segments · 局部片段 + 状态回池', RX + 26, GY2 + 32, 23, q4A, P.orange, 'left', 'anchor', 700);
  ink(g, 'Stateless Long-Horizon Resumption · 无状态接力续训', RX + 26, GY2 + 64, 20, q4A * 0.88, P.gloss, 'left');

  // 3 segmented trajectory blocks
  const segY = GY2 + 114, segH = 76, segW = 216, segGap = 54;
  for (let i = 0; i < 3; i++) {
    const sx = RX + 44 + i * (segW + segGap);
    const sLit = ramp(f, 2090 + i * 52, 34);
    const sa = Math.max(q4A * 0.55, sLit);
    const colS = i === 0 ? P.cyan : i === 1 ? P.gold : P.green;
    g.gradRect([sx, segY, segW, segH], colS, P.bg, {
      dir: 'x',
      a: sa * 0.36,
      line: colS,
      st: 2.0,
      glow: 10 * sLit,
    });
    ink(g, `Segment ${i + 1}`, sx + segW * 0.5, segY + 26, 21, sa, P.white, 'center', 'anchor', 700);
    ink(g, i < 2 ? 'Save State' : 'Complete', sx + segW * 0.5, segY + 54, 20, sa, colS);
    if (i < 2) {
      g.line([sx + segW + 6, segY + segH * 0.5, sx + segW + segGap - 6, segY + segH * 0.5], P.white, 2.2, sa, true);
    }
  }

  // Prompt Pool box below + curved feedback loop saving intermediate checkpoints back to pool
  const poolX = RX + 178, poolY = GY2 + 244, poolW = 478, poolH = 74;
  g.gradRect([poolX, poolY, poolW, poolH], P.cyan, P.blue, {
    dir: 'x',
    a: q4A * 0.28,
    line: P.cyan,
    st: 2.0,
    glow: 10 * segOn,
  });
  ink(g, 'Prompt Pool · 中间检查点回写任务池续跑', poolX + poolW * 0.5, poolY + 37, 21, q4A, P.white, 'center', 'anchor', 700);

  // Curved return arrow from Segment 2 -> Prompt Pool -> Segment 3
  const retFrom: XY = [RX + 44 + segW + segGap + segW * 0.5, segY + segH + 4];
  const retTo: XY = [poolX + poolW * 0.5, poolY - 4];
  g.line([retFrom[0], retFrom[1], retTo[0], retTo[1]], P.gold, 2.6, Math.max(q4A * 0.45, segOn), true, false, false, 8 * segOn);
  g.bezier([poolX + poolW + 6, poolY + poolH * 0.5], [RX + QW - 26, poolY + poolH * 0.5], [RX + QW - 26, segY + segH + 24], [RX + 44 + 2 * (segW + segGap) + segW * 0.5, segY + segH + 4], P.green, {
    st: 2.4,
    a: Math.max(q4A * 0.45, segOn),
    arrow: true,
    glow: 8 * segOn,
  });
};

// ── Scene 12: Fig 17 4-Domain Multi-Stage RL Scaling (~400 Steps) + Bridge ──
type BenchSpec = {
  name: string;
  zh: string;
  beat: number;
  score: readonly [number, number, number, number, number];
  length: readonly [number, number, number, number, number];
};

// Qualitative Fig 17 trajectories over ~400 cumulative RL steps:
// Early unconstrained climb -> mid/late joint curbs bend length flat/down while score keeps rising!
const BENCHMARKS: readonly BenchSpec[] = [
  {
    name: 'DeepSWE v1.1',
    zh: '软件工程修复',
    beat: 426,
    score: [0.22, 0.52, 0.68, 0.80, 0.90],
    length: [0.34, 0.72, 0.88, 0.66, 0.58],
  },
  {
    name: 'ProgramBench',
    zh: '算法程序合成',
    beat: 528,
    score: [0.18, 0.48, 0.66, 0.78, 0.89],
    length: [0.30, 0.68, 0.84, 0.68, 0.62],
  },
  {
    name: 'AutomationBench',
    zh: '多步工作流自动化',
    beat: 570,
    score: [0.20, 0.54, 0.70, 0.82, 0.92],
    length: [0.36, 0.74, 0.86, 0.62, 0.54],
  },
  {
    name: 'OSWorld v2.1',
    zh: '桌面操作系统控制',
    beat: 708,
    score: [0.24, 0.56, 0.72, 0.83, 0.93],
    length: [0.38, 0.76, 0.84, 0.68, 0.60],
  },
];

function sampleSmooth(vals: readonly [number, number, number, number, number], u: number): number {
  const s = clamp(u) * 4;
  const i = Math.min(3, Math.floor(s));
  const t = ease(s - i);
  return mix(vals[i], vals[i + 1], t);
}

export const fourDomainRlScalingFig17: Draw = (g, b) => {
  const f = b.frame;
  const base = clamp(f / 20);
  g.camera(mix(1, 1.015, ramp(f, 800, 1200)), 0, 0, [960, 460]);

  header(
    g,
    'Fig 17 · 四大领域 ~400 步多阶段 RL 扩展 · 4-Domain RL Scaling',
    'Score ↑ · Length ↓',
    base,
    P.green,
  );

  // Beat timings (stableFrames = [1060, 1937])
  const earlyT = ramp(f, 770, 220); // sweeps 0 -> 0.52 (unconstrained climb)
  const lateT = ramp(f, 1140, 420); // sweeps 0.52 -> 1.0 (joint curbs bend length down while score rises!)
  const curveProgress = mix(0.18, 0.52, earlyT) + 0.48 * lateT;
  const curbZoneA = ramp(f, 1150, 48);
  const bridgeOn = ramp(f, 1700, 120);

  // Top-right compact legend above the 2×2 grid (y=114)
  g.line([1140, 114, 1196, 114], P.green, 4.0, base, false, false, false, 8);
  ink(g, 'Benchmark Score · 基准得分', 1208, 114, 20, base, P.green, 'left', 'anchor', 700);
  g.line([1496, 114, 1552, 114], P.orange, 3.2, base, false, false, true);
  ink(g, 'Output Length · 输出长度', 1564, 114, 20, base, P.orange, 'left', 'anchor', 700);

  // ── 2×2 Dual-Axis Scaling Monitors (y = 136..776) ──
  const MW = 834, MH = 304, GX = 108, GY1 = 136, GY2 = 464, RX = 978;

  BENCHMARKS.forEach((bm, idx) => {
    const px = idx % 2 === 0 ? GX : RX;
    const py = idx < 2 ? GY1 : GY2;
    const lit = ramp(f, bm.beat, 36);
    const a = Math.max(base * 0.48, lit);

    card(g, [px, py, MW, MH], P.cyan, a, {
      fillAlpha: 0.11,
      borderAlpha: mix(0.55, 0.88, lit),
      accentBar: true,
      glow: 8 * lateT,
    });

    ink(g, bm.name, px + 24, py + 28, 23, a, P.white, 'left', 'anchor', 700);
    ink(g, bm.zh, px + MW - 24, py + 28, 20, a * 0.85, P.gloss, 'right');

    const ox = px + 62, oy = py + 252, cw = 720, ch = 186;
    const splitX = ox + cw * 0.52;

    // Late efficiency curb shaded region (right half)
    if (curbZoneA > 0.01) {
      g.gradRect([splitX, oy - ch, cw * 0.48, ch], P.cyan, P.bg, {
        dir: 'y',
        a: curbZoneA * 0.16 * a,
        line: P.cyan,
        st: 0,
      });
      g.line([splitX, oy, splitX, oy - ch], P.gold, 1.8, curbZoneA * 0.85, false, false, true);
      ink(g, 'Joint Curbs', splitX + 12, oy - ch + 18, 20, curbZoneA * a, P.gold, 'left');
    }
    ink(g, 'Unconstrained', ox + 12, oy - ch + 18, 20, a * 0.8, P.gloss, 'left');

    // Grid & axes
    for (let k = 1; k <= 3; k++) {
      const gy = oy - ch * (k / 3);
      g.line([ox, gy, ox + cw, gy], P.axis, 1.0, 0.25 * a);
    }
    g.line([ox, oy, ox + cw + 8, oy], P.white, 2.0, a, true);
    g.line([ox, oy, ox, oy - ch - 8], P.white, 2.0, a, true);

    // X ticks: 0, 200, 400 RL steps
    for (const [u, txt] of [
      [0, '0'],
      [0.5, '200'],
      [1.0, '~400'],
    ] as const) {
      mono(g, txt, ox + cw * u, oy + 24, 20, a * 0.85, P.gloss);
    }

    // Smooth dual curves (Score in green solid, Output Length in orange dashed)
    const N = 48;
    const scorePts: XY[] = Array.from({length: N + 1}, (_, i) => {
      const u = i / N;
      return [ox + cw * u, oy - ch * sampleSmooth(bm.score, u)] as XY;
    });
    const lenPts: XY[] = Array.from({length: N + 1}, (_, i) => {
      const u = i / N;
      return [ox + cw * u, oy - ch * sampleSmooth(bm.length, u)] as XY;
    });

    const curS = trace(scorePts, curveProgress);
    const curL = trace(lenPts, curveProgress);

    g.path(curL, P.orange, 3.0, a * 0.92, true, true);
    g.path(curS, P.green, 3.8, a, true, false, 10 * lateT);

    // Glowing tips at leading edge
    if (curS.length > 0) {
      const [sx, sy] = curS[curS.length - 1];
      g.dot(sx, sy, 6.5, P.green, a, false, 10);
      g.dot(sx, sy, 2.8, P.white, a);
    }
    if (curL.length > 0) {
      const [lx, ly] = curL[curL.length - 1];
      g.dot(lx, ly, 5.5, P.orange, a);
    }
  });

  // ── Bottom Convergence Bridge: 28 Experts Converging into Act 3 Scale-In MOPD (y = 790..872) ──
  const brA = Math.max(base * 0.25, bridgeOn);
  const cy = 832;
  const hubX = 960;

  // 28 fine luminous convergence streams (14 from left, 14 from right) sweeping into center hub!
  const streamCols: readonly Ink[] = [P.cyan, P.green, P.gold, P.purple, P.lightCyan, P.coral, P.pink];
  for (let i = 0; i < 14; i++) {
    const c = streamCols[i % streamCols.length];
    const yOff = mix(-28, 28, i / 13);
    const pL = hPath([112, cy + yOff], [hubX - 280, cy], 18);
    const pR = hPath([1808, cy + yOff], [hubX + 280, cy], 18);
    g.path(trace(pL, brA), c, 1.4, brA * 0.58);
    g.path(trace(pR, brA), c, 1.4, brA * 0.58);
    if (bridgeOn > 0.2 && i % 3 === 0) {
      packet(g, pL, cycle(f, 70, i * 0.17), c, bridgeOn, 4.5);
      packet(g, pR, cycle(f, 70, i * 0.17 + 0.5), c, bridgeOn, 4.5);
    }
  }

  // Central Act 3 Scale-In MOPD convergence pill
  g.gradRect([hubX - 274, cy - 30, 548, 60], P.gold, P.cyan, {
    dir: 'x',
    a: brA * 0.28,
    line: P.gold,
    st: 2.2,
    glow: 14 * bridgeOn,
  });
  ink(
    g,
    '28 Experts Ready → Act 3: Scale-In MOPD · 归一蒸馏',
    hubX,
    cy,
    22,
    brA,
    P.white,
    'center',
    'anchor',
    700,
  );
};
