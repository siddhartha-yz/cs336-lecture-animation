// Act 6.3–6.7 · Domain-by-domain Cinema v3 score showcases (Coding 10/11, Research 5/6, General Agent 3/4, Chip 2/2, Finance 7/7).
import type {Stage} from '../../stage';
import {
  P, check, clamp, col, counted, crossPanel, dial, header, ink, intervals, lin, mix, mono, panel, ramp, tex,
  type Draw, type Ink, type XY,
} from './kit';

// ── Scene 3 · agentic_coding_10_of_11 (frames = 2941, stableFrames = [1378, 2500]) ──
type CodingBar = readonly [name: string, score: number, delta: string, startF: number, c1: Ink, c2: Ink];
const CODING_BARS: readonly CodingBar[] = [
  ['FrontierCode-AA 2.0', 33.0, '+4.8', 252, P.coral, P.gold],
  ['SWE-Marathon v1.2', 44.0, '+4.8', 468, P.cyan, P.gold],
  ['SWE-SWEEP', 3.9, 'OW #1', 690, P.blue, P.cyan],
  ['Frontier SWE-v2', 38.8, 'OW #1', 834, P.cyan, P.lightCyan],
  ['ProgramBench', 40.0, '+8.5', 1032, P.green, P.gold],
  ['NL2Repo-Pro', 44.3, 'OW #1', 1164, P.lightCyan, P.cyan],
  ['Vibe Code Bench v1.1.1', 76.4, 'OW #1', 1338, P.gold, P.orange],
  ['Code++ (Internal)', 50.3, 'OW #1', 1518, P.gold, P.coral],
];

const DESIGN_ARENA: readonly [name: string, score: number, c1: Ink, c2: Ink, startF: number, hi: boolean][] = [
  ['Claude Opus 5.5', 1445.0, P.purple, P.magenta, 2130, false],
  ['MiniMax-M4', 1440.0, P.gold, P.coral, 1938, true],
  ['Gemini 4 Neon', 1437.0, P.cyan, P.blue, 2292, false],
];

export const agenticCoding: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'Agentic Coding · 代码智能体 10 / 11 开源第一',
    'Table 2 Coding Suite · 8 Automated Benchmarks + 2 Blind Arenas + Candid Gap',
    intro,
    P.gold,
    460,
  );

  // ── Left Main Panel: 8 Volumetric Horizontal Coding Bars (x=110..1180, y=182..842) ──
  panel(g, [110, 182, 1070, 660], P.cyan, P.gold, intro, {glassAlpha: .24, glow: 10});
  ink(g, '8 项自动化编码基准 · Open-Weight SOTA', 138, 218, 24, intro, P.white, 'left', 'anchor', 700);
  ink(g, '百分比得分 · Score (%)', 1152, 218, 20, .85 * intro, P.gloss, 'right', 'gloss');

  const BX = 442;
  const BW = 540;
  // Subtle vertical scale gridlines (0, 25, 50, 75, 100)
  for (const tick of [0, 25, 50, 75, 100]) {
    const gx = BX + (tick / 100) * BW;
    g.line([gx, 248, gx, 786], P.axis, tick === 0 ? 1.8 : 1, (tick === 0 ? .7 : .32) * intro, false, false, tick > 0);
    mono(g, String(tick), gx, 810, 20, .72 * intro, P.gloss, 'center');
  }

  CODING_BARS.forEach(([name, score, delta, st, c1, c2], i) => {
    const rowY = 262 + i * 65;
    const grow = ramp(f, st, 42);
    const rowA = Math.max(intro * .28, ramp(f, st - 12, 26));
    const barW = Math.max(grow > .01 ? 8 : 0, (score / 100) * BW * grow);

    ink(g, name, BX - 18, rowY + 18, 20, rowA, P.white, 'right', 'anchor', i === 6 ? 700 : 400);
    // Faint track
    g.rect([BX, rowY + 3, BW, 30], P.axis, 1, .28 * rowA, false);
    if (barW > 1) {
      g.gradRect([BX, rowY + 3, barW, 30], c1, c2, {
        a: .94 * grow, line: P.white, st: 1.2, glow: 10 * grow, main: false,
      });
    }
    // Score & delta badge cleanly positioned to the right of the track (zero bar overlap)
    mono(g, counted(score, grow, 1), BX + BW + 18, rowY + 18, 22, Math.max(.2 * rowA, grow), P.gold, 'left', 700);
    ink(g, delta, 1156, rowY + 18, 20, grow, delta.startsWith('+') ? P.green : P.lightCyan, 'right', 'anchor', 700);
  });

  // ── Right Top Panel: 2 Human-Vote Coding Arenas (x=1210..1810, y=182..556) ──
  const arenaA = Math.max(intro * .25, ramp(f, 1686, 36));
  const codeArenaT = ramp(f, 1770, 44);
  panel(g, [1210, 182, 600, 374], P.purple, P.gold, arenaA, {glassAlpha: .28, glow: 10});
  ink(g, '人类盲测竞技场 · Human-Vote Arenas', 1236, 218, 23, arenaA, P.white, 'left', 'anchor', 700);

  // Code Arena WebDev (1725.0 Elo)
  ink(g, 'Code Arena (WebDev)', 1236, 264, 21, arenaA, P.lightCyan, 'left', 'anchor', 700);
  mono(g, counted(1725, codeArenaT, 0), 1784, 264, 30, Math.max(.2 * arenaA, codeArenaT), P.gold, 'right', 700);
  intervals(g, [1236, 288, 548, 22], 12, arenaA, {
    c1: P.blue, c2: P.cyan, hi1: P.cyan, hi2: P.gold, base: .25,
    lit: idx => clamp(codeArenaT * 12 * .94 - idx), glow: 8,
  });
  check(g, 1236, 330, 15, P.green, codeArenaT, 6);
  ink(g, '开源权重第一 · Open-Weight #1', 1264, 330, 20, codeArenaT, P.green, 'left');

  g.line([1236, 356, 1784, 356], P.axis, 1.2, .45 * arenaA);

  // DesignArena (HTML) head-to-head
  ink(g, 'DesignArena (HTML) · 紧贴闭源旗舰', 1236, 386, 21, Math.max(.35 * arenaA, ramp(f, 1938, 28)), P.white, 'left', 'anchor', 700);
  DESIGN_ARENA.forEach(([name, val, c1, c2, st, hi], i) => {
    const dy = 418 + i * 42;
    const t = ramp(f, st, 38);
    const barMax = 290;
    const bw = (val / 1500) * barMax * t;
    ink(g, name, 1396, dy + 13, 20, Math.max(.3 * arenaA, t), hi ? P.gold : P.gloss, 'right', 'anchor', hi ? 700 : 400);
    g.rect([1410, dy, barMax, 26], P.axis, 1, .3 * arenaA, false);
    if (bw > 1) {
      g.gradRect([1410, dy, bw, 26], c1, c2, {
        a: (hi ? .96 : .76) * t, line: hi ? P.gold : P.white, st: hi ? 1.8 : 1, glow: hi ? 12 * t : 4 * t, main: false,
      });
    }
    mono(g, counted(val, t, 0), 1784, dy + 13, 21, Math.max(.2 * arenaA, t), hi ? P.gold : P.white, 'right', 700);
  });

  // ── Right Bottom Panel: Candid Callout · Terminal Bench 4.1 (x=1210..1810, y=584..842) ──
  const tbA = Math.max(intro * .22, ramp(f, 2406, 36));
  const tbM4 = ramp(f, 2580, 38);
  const tbKimi = ramp(f, 2628, 38);
  panel(g, [1210, 584, 600, 258], P.blue, P.coral, tbA, {glassAlpha: .30, glow: 9});
  ink(g, 'Terminal Bench 4.1 · 坦诚对照', 1236, 620, 23, tbA, P.lightCyan, 'left', 'anchor', 700);
  ink(g, 'Coding 唯一落后项', 1784, 620, 20, tbA, P.coral, 'right', 'anchor', 700);

  const tbTrackX = 1412;
  const tbTrackW = 286;
  // M4 row
  ink(g, 'MiniMax-M4', 1396, 682, 21, tbA, P.white, 'right', 'anchor', 700);
  g.rect([tbTrackX, 668, tbTrackW, 28], P.axis, 1, .32 * tbA, false);
  if (tbM4 > .01) g.gradRect([tbTrackX, 668, (56.6 / 100) * tbTrackW * tbM4, 28], P.cyan, P.gold, {a: .9 * tbM4, line: P.white, st: 1.2, main: false});
  mono(g, counted(56.6, tbM4, 1), 1784, 682, 23, Math.max(.25 * tbA, tbM4), P.white, 'right', 700);

  // Kimi row
  ink(g, 'Kimi K3.1 Pro', 1396, 738, 21, tbA, P.lightCyan, 'right', 'anchor', 700);
  g.rect([tbTrackX, 724, tbTrackW, 28], P.axis, 1, .32 * tbA, false);
  if (tbKimi > .01) g.gradRect([tbTrackX, 724, (68.2 / 100) * tbTrackW * tbKimi, 28], P.blue, P.cyan, {a: .94 * tbKimi, line: P.lightCyan, st: 1.6, glow: 8 * tbKimi, main: false});
  mono(g, counted(68.2, tbKimi, 1), 1784, 738, 23, Math.max(.25 * tbA, tbKimi), P.lightCyan, 'right', 700);

  ink(g, 'Kimi K3.1 Pro 领先 +11.6 分（其余 10/11 均由 M4 领先）', 1510, 804, 20, Math.max(.3 * tbA, tbKimi), P.gloss, 'center');
};

// ── Scene 4 · research_systems_eng_5_of_6 (frames = 2706, stableFrames = [1240, 2300]) ──
type ResCard = readonly [name: string, zh: string, score: number, fillFrac: number, c1: Ink, c2: Ink, startF: number, candid: boolean];
const RES_CARDS: readonly ResCard[] = [
  ['Terminal Bench Science', '科研终端基准 · 开源第一', 42.9, .78, P.cyan, P.green, 1446, false],
  ['FrontierRSI v1.1', '前沿科研推理 · 开源第一', 15.8, .66, P.blue, P.cyan, 1572, false],
  ['Posttrain Bench v1.2', '后训练工程 · 开源第一', 38.2, .82, P.green, P.gold, 1818, false],
  ['PMPP-Hard (GPU)', '紧贴 Kimi / Opus 86.9', 85.5, .96, P.blue, P.purple, 2058, true],
];

export const researchSystems: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'Research & Systems Engineering · 科研与系统工程 5 / 6 开源第一',
    'Commanding Leads in Frontier Algorithms & Infra + Candid GPU Kernel Audit',
    intro,
    P.lightCyan,
    470,
  );

  // ── Top-Left Hero: FrontierCS 2 (FCI) = 46.6 (+12.6 vs next open 34.0) ──
  const fcsA = Math.max(intro * .3, ramp(f, 522, 34));
  const fcsM4 = ramp(f, 522, 46);
  const fcsPeer = ramp(f, 708, 42);
  const fcsDelta = ramp(f, 740, 38); // finishes by frame 778 << stableFrame 1240!

  panel(g, [112, 182, 826, 326], P.gold, P.coral, fcsA, {glassAlpha: .30, glow: 12});
  ink(g, 'FrontierCS 2 (FCI)', 142, 222, 28, fcsA, P.white, 'left', 'anchor', 700);
  ink(g, '前沿算法基准 · 开源领先 +12.6 分', 142, 258, 21, fcsA, P.gloss, 'left', 'gloss');

  const fcsX = 338;
  const fcsW = 472;
  const fcsMax = 55;
  // M4 bar
  ink(g, 'MiniMax-M4', 320, 340, 22, fcsA, P.gold, 'right', 'anchor', 700);
  g.rect([fcsX, 318, fcsW, 44], P.axis, 1, .3 * fcsA, false);
  const fcsM4W = (46.6 / fcsMax) * fcsW * fcsM4;
  if (fcsM4W > 1) g.gradRect([fcsX, 318, fcsM4W, 44], P.coral, P.gold, {a: .96 * fcsM4, line: P.gold, st: 1.8, glow: 14 * fcsM4, main: false});
  mono(g, counted(46.6, fcsM4, 1), fcsX + fcsW + 20, 340, 30, fcsM4, P.gold, 'left', 700);

  // Next open bar (34.0)
  ink(g, '次优开源模型', 320, 418, 21, fcsA, P.gloss, 'right', 'anchor');
  g.rect([fcsX, 396, fcsW, 40], P.axis, 1, .3 * fcsA, false);
  const fcsPeerW = (34.0 / fcsMax) * fcsW * fcsPeer;
  if (fcsPeerW > 1) g.gradRect([fcsX, 396, fcsPeerW, 40], P.blue, P.lightCyan, {a: .78 * fcsPeer, line: P.lightCyan, st: 1.2, main: false});
  mono(g, counted(34.0, fcsPeer, 1), fcsX + fcsW + 20, 418, 24, fcsPeer, P.gloss, 'left', 700);

  // Glowing +12.6 gap bracket placed cleanly in the gap between y=274 and y=312 (zero text overlap)
  if (fcsDelta > .01) {
    const x1 = fcsX + (34.0 / fcsMax) * fcsW;
    const x2 = fcsX + (46.6 / fcsMax) * fcsW;
    g.line([x1, 312, x1, 394], P.gold, 1.4, .55 * fcsDelta, false, false, true);
    g.line([x1, 298, x2, 298], P.gold, 2.4, fcsDelta, true, false, false, 8);
    tex(g, col(P.gold, '+12.6'), (x1 + x2) / 2, 272, 24, {a: fcsDelta, write: fcsDelta, glow: 8});
  }
  ink(g, '大幅拉开开源代差 · Clear Algorithmic Lead', 525, 476, 20, fcsDelta, P.green, 'center');

  // ── Top-Right Hero: RSI-Infra Bench = 22.5 (+8.3 vs next open 14.2; edges GPT-6.2 Sol 22.2) ──
  const rsiA = Math.max(intro * .28, ramp(f, 912, 34));
  const rsiM4 = ramp(f, 912, 42);
  const rsiPeer = ramp(f, 1050, 40);
  const rsiSol = ramp(f, 1152, 40); // finishes by 1192 << stableFrame 1240!
  const rsiDelta = ramp(f, 1080, 36); // finishes by 1116 << 1240!

  panel(g, [982, 182, 826, 326], P.cyan, P.green, rsiA, {glassAlpha: .30, glow: 12});
  ink(g, 'RSI-Infra Bench', 1012, 222, 28, rsiA, P.white, 'left', 'anchor', 700);
  ink(g, '系统基础设施基准 · 超越 GPT-6.2 Sol', 1012, 258, 21, rsiA, P.gloss, 'left', 'gloss');

  const rsiX = 1212;
  const rsiW = 468;
  const rsiMax = 28;
  const rsiRows: readonly [string, number, number, Ink, Ink, Ink][] = [
    ['MiniMax-M4', 22.5, rsiM4, P.green, P.gold, P.gold],
    ['GPT-6.2 Sol', 22.2, rsiSol, P.blue, P.cyan, P.cyan],
    ['次优开源模型', 14.2, rsiPeer, P.axis, P.blue, P.gloss],
  ];
  rsiRows.forEach(([lbl, val, t, c1, c2, tc], idx) => {
    const ry = 310 + idx * 54;
    ink(g, lbl, rsiX - 18, ry + 16, 20, rsiA, idx === 0 ? P.gold : P.white, 'right', 'anchor', idx === 0 ? 700 : 400);
    g.rect([rsiX, ry, rsiW, 32], P.axis, 1, .3 * rsiA, false);
    const bw = (val / rsiMax) * rsiW * t;
    if (bw > 1) {
      g.gradRect([rsiX, ry, bw, 32], c1, c2, {
        a: (idx === 0 ? .96 : .82) * t, line: idx === 0 ? P.gold : P.white, st: idx === 0 ? 1.8 : 1.1, glow: idx === 0 ? 12 * t : 4 * t, main: false,
      });
    }
    mono(g, counted(val, t, 1), rsiX + rsiW + 18, ry + 16, idx === 0 ? 26 : 22, t, tc, 'left', 700);
  });
  if (rsiDelta > .01) {
    const xPeer = rsiX + (14.2 / rsiMax) * rsiW;
    const xM4 = rsiX + (22.5 / rsiMax) * rsiW;
    g.line([xPeer, 292, xM4, 292], P.green, 2.2, rsiDelta, true, false, false, 8);
    tex(g, col(P.green, '+8.3'), (xPeer + xM4) / 2, 268, 23, {a: rsiDelta, write: rsiDelta, glow: 8});
  }
  ink(g, '领先次优开源 +8.3 分 · 小幅超越闭源 GPT-6.2 Sol (22.2)', 1395, 480, 20, rsiSol, P.lightCyan, 'center');

  // ── Bottom Row: 4 Luminous Telemetry Cards (x=112..1808, y=536..840) ──
  const cw = 402;
  const cgap = 30;
  RES_CARDS.forEach(([name, zh, score, frac, c1, c2, st, candid], i) => {
    const x = 112 + i * (cw + cgap);
    const a = Math.max(intro * .24, ramp(f, st - 16, 30));
    const t = ramp(f, st, 44);
    panel(g, [x, 536, cw, 304], c1, c2, a, {glassAlpha: candid ? .30 : .34, glow: 9});
    ink(g, name, x + 22, 576, 22, a, P.white, 'left', 'anchor', 700);
    ink(g, zh, x + 22, 610, 20, a, candid ? P.lightCyan : P.gloss, 'left', 'gloss');

    mono(g, counted(score, t, 1), x + 24, 682, 52, Math.max(.22 * a, t), candid ? P.lightCyan : P.gold, 'left', 700);

    if (!candid) {
      check(g, x + 216, 684, 18, P.green, t, 8);
      ink(g, 'OW #1', x + 248, 684, 22, t, P.green, 'left', 'anchor', 700);
      intervals(g, [x + 22, 744, cw - 44, 18], 10, a, {
        c1: P.axis, c2: P.axis, hi1: c1, hi2: c2, base: .25,
        lit: idx => clamp(t * 10 * frac - idx), glow: 7,
      });
      ink(g, '开源权重第一 · Open SOTA', x + cw / 2, 798, 20, t, P.gloss, 'center');
    } else {
      const gapT = ramp(f, 2298, 36);
      ink(g, '-1.4 pts', x + cw - 22, 684, 22, gapT, P.coral, 'right', 'anchor', 700);
      // Mini dual comparison bar: M4 85.5 vs Kimi/Opus 86.9
      const barW = cw - 44;
      g.rect([x + 22, 738, barW, 14], P.axis, 1, .3 * a, false);
      if (t > .01) g.gradRect([x + 22, 738, barW * .855 * t, 14], P.cyan, P.gold, {a: .92 * t, line: P.white, st: 1, main: false});
      g.rect([x + 22, 760, barW, 14], P.axis, 1, .3 * a, false);
      if (gapT > .01) g.gradRect([x + 22, 760, barW * .869 * gapT, 14], P.blue, P.purple, {a: .92 * gapT, line: P.lightCyan, st: 1, main: false});
      ink(g, 'Kimi & Opus 5.5 均为 86.9', x + cw / 2, 804, 20, gapT, P.lightCyan, 'center');
    }
  });
};

// ── Scene 5 · general_agent_and_osworld_80 (frames = 2284, stableFrames = [1060, 1941]) ──
export const generalAgent: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'General Agent Capabilities · 通用智能体 3 / 4 开源第一',
    'OSWorld v2.1 Desktop Control Hits 80.0 (Within 1.8 of Opus 5.5) + Candid GDPx Comparison',
    intro,
    P.green,
    460,
  );

  // ── Left Stack (x=110..580, y=184..840): Agent Arena & Vals Index v2.2 ──
  const agentA = Math.max(intro * .3, ramp(f, 288, 32));
  const agentT = ramp(f, 288, 46);
  panel(g, [110, 184, 470, 312], P.cyan, P.green, agentA, {glassAlpha: .32, glow: 10});
  ink(g, 'Agent Arena', 136, 224, 26, agentA, P.white, 'left', 'anchor', 700);
  ink(g, '智能体盲测竞技场 · 开源第一', 136, 258, 20, agentA, P.gloss, 'left', 'gloss');
  dial(g, 204, 356, 46, .88 * agentT, P.cyan, agentA, agentT);
  mono(g, 'OW#1', 204, 356, 20, agentT, P.gold, 'center', 700);
  mono(g, counted(1194, agentT, 0), 282, 344, 52, Math.max(.25 * agentA, agentT), P.gold, 'left', 700);
  ink(g, 'Elo 积分 · 领跑开源', 284, 392, 20, agentT, P.green, 'left');
  intervals(g, [136, 446, 418, 16], 10, agentA, {
    c1: P.axis, c2: P.axis, hi1: P.cyan, hi2: P.green, base: .25,
    lit: idx => clamp(agentT * 10 * .90 - idx), glow: 6,
  });

  const valsA = Math.max(intro * .28, ramp(f, 450, 32));
  const valsT = ramp(f, 450, 46);
  panel(g, [110, 524, 470, 316], P.green, P.lightCyan, valsA, {glassAlpha: .32, glow: 10});
  ink(g, 'Vals Index v2.2', 136, 564, 26, valsA, P.white, 'left', 'anchor', 700);
  ink(g, '通用代理综合指标 · 开源第一', 136, 598, 20, valsA, P.gloss, 'left', 'gloss');
  mono(g, counted(61.7, valsT, 1), 138, 676, 58, Math.max(.25 * valsA, valsT), P.gold, 'left', 700);
  check(g, 330, 678, 20, P.green, valsT, 8);
  ink(g, 'Open SOTA', 364, 678, 23, valsT, P.green, 'left', 'anchor', 700);
  intervals(g, [136, 756, 418, 18], 10, valsA, {
    c1: P.axis, c2: P.axis, hi1: P.green, hi2: P.gold, base: .25,
    lit: idx => clamp(valsT * 10 * .74 - idx), glow: 7,
  });
  ink(g, '稳居开源权重阵营首位', 345, 804, 20, valsT, P.gloss, 'center');

  // ── Center Hero Panel: OSWorld v2.1 = 80.0 (x=612..1326, y=184..840) ──
  const osA = Math.max(intro * .32, ramp(f, 672, 34));
  const osM4 = ramp(f, 672, 48);
  const osOpus = ramp(f, 1152, 44);
  const osGap = ramp(f, 1086, 36);
  const osFable = ramp(f, 1398, 44);

  panel(g, [612, 184, 714, 656], P.gold, P.coral, osA, {glassAlpha: .28, glow: 14});
  ink(g, 'OSWorld v2.1 · 桌面操作系统操控', 640, 224, 27, osA, P.white, 'left', 'anchor', 700);
  ink(g, 'Desktop GUI Control Benchmark', 640, 258, 20, osA, P.gloss, 'left', 'gloss');

  // Minimalist desktop chrome status strip (y = 282..318, cleanly above chart area)
  g.rect([640, 282, 658, 34], P.axis, 1.2, .55 * osA, false);
  g.dot(660, 299, 5, P.coral, .9 * osA);
  g.dot(680, 299, 5, P.gold, .9 * osA);
  g.dot(700, 299, 5, P.green, .9 * osA);
  mono(g, 'desktop-env://osworld-v2.1', 724, 299, 20, .82 * osA, P.lightCyan, 'left');

  // Vertical volumetric bar chart (BASE = 682, scale 0..100 -> 300px tall -> top 382)
  const OS_BASE = 682;
  const OS_H = 300;
  for (const v of [20, 40, 60, 80, 100]) {
    const yy = OS_BASE - (v / 100) * OS_H;
    g.line([696, yy, 1290, yy], P.axis, 1, .34 * osA, false, false, true);
    mono(g, String(v), 684, yy, 20, .7 * osA, P.gloss, 'right');
  }
  g.line([696, OS_BASE, 1290, OS_BASE], P.white, 2, osA, false, true);

  // Bar 1: MiniMax-M4 80.0
  const m4H = (80.0 / 100) * OS_H * osM4;
  if (m4H > 1) {
    g.gradRect([756, OS_BASE - m4H, 108, m4H], P.coral, P.gold, {
      dir: 'y', a: .96 * osM4, line: P.gold, st: 2.2, glow: 16 * osM4, main: false,
    });
  }
  mono(g, counted(80.0, osM4, 1), 810, OS_BASE - m4H - 24, 30, osM4, P.gold, 'center', 700);
  ink(g, 'MiniMax-M4', 810, 712, 21, osA, P.gold, 'center', 'anchor', 700);

  // Bar 2: Claude Opus 5.5 81.8
  const opusH = (81.8 / 100) * OS_H * osOpus;
  if (opusH > 1) {
    g.gradRect([946, OS_BASE - opusH, 108, opusH], P.purple, P.magenta, {
      dir: 'y', a: .88 * osOpus, line: P.purple, st: 1.6, glow: 8 * osOpus, main: false,
    });
  }
  mono(g, counted(81.8, osOpus, 1), 1000, OS_BASE - opusH - 24, 26, osOpus, P.white, 'center', 700);
  ink(g, 'Opus 5.5', 1000, 712, 21, osA, P.white, 'center', 'anchor');

  // Gap callout (Δ = 1.8) cleanly placed ABOVE both bars (y = 352)
  if (osGap > .01) {
    const y80 = OS_BASE - .80 * OS_H;
    g.line([866, y80, 944, y80], P.gold, 1.8, osGap, false, false, true);
    ink(g, '仅差 1.8 分', 905, 356, 22, osGap, P.gold, 'center', 'anchor', 700);
  }

  // Bar 3: Claude Fable 5.2* (89.3, Offline Set -> dashed hollow glass silhouette)
  const fableH = (89.3 / 100) * OS_H * osFable;
  if (fableH > 1) {
    g.glass([1136, OS_BASE - fableH, 108, fableH], P.cyan, .26 * osFable, 4 * osFable);
    g.rect([1136, OS_BASE - fableH, 108, fableH], P.lightCyan, 2, .9 * osFable, false, true);
  }
  mono(g, counted(89.3, osFable, 1) + '*', 1190, OS_BASE - fableH - 24, 24, osFable, P.lightCyan, 'center', 700);
  ink(g, 'Fable 5.2*', 1190, 712, 21, osA, P.lightCyan, 'center', 'anchor');

  // Appendix B Offline Set explicit footnote inside center card (y = 752..814)
  const noteA = ramp(f, 1344, 34);
  g.rect([640, 750, 658, 64], P.lightCyan, 1.5, .75 * noteA, false, true);
  ink(g, '* 附录 B 显式注明：Fable 5.2 (89.3) 评测口径为 Offline Set', 969, 782, 20, noteA, P.lightCyan, 'center', 'anchor', 700);

  // ── Right Candid Panel: GDPx v1.0 (x=1358..1810, y=184..840) ──
  const gdA = Math.max(intro * .24, ramp(f, 1668, 36));
  const gdM4 = ramp(f, 1776, 40);
  const gdKimi = ramp(f, 1908, 40);
  const gdProp = ramp(f, 2070, 42);

  panel(g, [1358, 184, 452, 656], P.blue, P.coral, gdA, {glassAlpha: .28, glow: 9});
  ink(g, 'GDPx v1.0 · 坦诚对照', 1384, 224, 25, gdA, P.lightCyan, 'left', 'anchor', 700);
  ink(g, '极难综合任务 · 0–20 刻度', 1384, 258, 20, gdA, P.gloss, 'left', 'gloss');

  const GD_X = 1388;
  const GD_W = 330;
  const GD_MAX = 20;
  for (const t of [0, 5, 10, 15, 20]) {
    const gx = GD_X + (t / GD_MAX) * GD_W;
    g.line([gx, 306, gx, 648], P.axis, 1, .34 * gdA, false, false, t > 0);
    mono(g, String(t), gx, 672, 20, .72 * gdA, P.gloss, 'center');
  }

  // M4 = 5.3
  ink(g, 'MiniMax-M4', GD_X, 342, 21, gdA, P.white, 'left', 'anchor', 700);
  g.rect([GD_X, 362, GD_W, 34], P.axis, 1, .3 * gdA, false);
  if (gdM4 > .01) g.gradRect([GD_X, 362, (5.3 / GD_MAX) * GD_W * gdM4, 34], P.cyan, P.gold, {a: .92 * gdM4, line: P.white, st: 1.4, main: false});
  mono(g, counted(5.3, gdM4, 1), GD_X + GD_W + 16, 379, 24, gdM4, P.gold, 'left', 700);

  // Kimi K3.1 Pro = 6.3 (OW #1)
  ink(g, 'Kimi K3.1 Pro (开源第一)', GD_X, 444, 21, gdA, P.lightCyan, 'left', 'anchor', 700);
  g.rect([GD_X, 464, GD_W, 34], P.axis, 1, .3 * gdA, false);
  if (gdKimi > .01) g.gradRect([GD_X, 464, (6.3 / GD_MAX) * GD_W * gdKimi, 34], P.blue, P.lightCyan, {a: .94 * gdKimi, line: P.lightCyan, st: 1.6, glow: 8 * gdKimi, main: false});
  mono(g, counted(6.3, gdKimi, 1), GD_X + GD_W + 16, 481, 24, gdKimi, P.lightCyan, 'left', 700);

  // Proprietary Range = 10.1 – 16.4
  ink(g, '闭源前沿区间 (10.1 – 16.4)', GD_X, 548, 21, gdA, P.magenta, 'left', 'anchor', 700);
  g.rect([GD_X, 568, GD_W, 34], P.axis, 1, .3 * gdA, false);
  if (gdProp > .01) {
    const px0 = GD_X + (10.1 / GD_MAX) * GD_W;
    const pw = ((16.4 - 10.1) / GD_MAX) * GD_W * gdProp;
    g.gradRect([px0, 568, pw, 34], P.purple, P.magenta, {a: .88 * gdProp, line: P.pink, st: 1.5, glow: 10 * gdProp, main: false});
  }
  mono(g, '16.4', GD_X + GD_W + 16, 585, 22, gdProp, P.pink, 'left', 700);

  g.rect([1384, 728, 400, 86], P.axis, 1.4, .65 * gdA, false);
  ink(g, '开源阵营紧追 Kimi (差 1.0 分)', 1584, 756, 20, gdKimi, P.white, 'center');
  ink(g, '距顶尖闭源仍存显著追赶空间', 1584, 790, 20, gdProp, P.gloss, 'center');
};

// ── Scene 6 · chip_engineering_2_of_2 (frames = 2466, stableFrames = [1198, 2096]) ──
function drawOscilloscope(g: Stage, x: number, y: number, w: number, h: number, f: number, c1: Ink, c2: Ink, a: number, damped: boolean) {
  if (a <= .005) return;
  g.rect([x, y, w, h], P.axis, 1.2, .55 * a, false);
  // Subtle scope grid
  for (let i = 1; i < 6; i++) g.line([x + (w * i) / 6, y, x + (w * i) / 6, y + h], P.axis, .8, .25 * a);
  g.line([x, y + h / 2, x + w, y + h / 2], P.axis, 1, .4 * a, false, false, true);

  const pts1: XY[] = [];
  const pts2: XY[] = [];
  const phase = f * .045;
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const px = x + 8 + u * (w - 16);
    const env = damped ? Math.exp(-2.2 * u) : 1;
    const y1 = y + h / 2 - Math.sin(u * Math.PI * 5 + phase) * (h * .34) * env;
    const y2 = y + h / 2 - Math.cos(u * Math.PI * 3.5 - phase * .7) * (h * .24) * env;
    pts1.push([px, y1]);
    pts2.push([px, y2]);
  }
  g.path(pts2, c2, 1.8, .52 * a, false);
  g.path(pts1, c1, 2.6, .92 * a, false, false, 8 * a);
}

export const chipEngineering: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'Chip Engineering · 芯片工程 2 / 2 开源全胜',
    'Specialized Vertical RL Tracks Sweep Both Circuit Benchmarks & Surpass GPT-6.2 Sol',
    intro,
    P.purple,
    460,
  );

  // ── Left Silicon Card: Analog Design Bench (x=112..886, y=184..840) ──
  const anA = Math.max(intro * .3, ramp(f, 606, 34));
  const anM4 = ramp(f, 738, 44);
  const anKimi = ramp(f, 846, 40);
  const anDS = ramp(f, 1050, 40);

  panel(g, [112, 184, 774, 656], P.cyan, P.green, anA, {glassAlpha: .28, glow: 11});
  ink(g, 'Analog Design Bench', 140, 224, 28, anA, P.white, 'left', 'anchor', 700);
  ink(g, '模拟电路设计基准 · 开源第一', 140, 258, 21, anA, P.gloss, 'left', 'gloss');
  drawOscilloscope(g, 140, 282, 718, 76, f, P.cyan, P.green, anA, false);

  const anX = 332;
  const anW = 432;
  const anRows: readonly [string, number, number, Ink, Ink, boolean][] = [
    ['MiniMax-M4', 88.7, anM4, P.green, P.gold, true],
    ['Kimi K3.1 Pro', 88.0, anKimi, P.blue, P.lightCyan, false],
    ['DS-V4.1-Flash', 77.3, anDS, P.axis, P.cyan, false],
  ];
  for (const tk of [0, 25, 50, 75, 100]) {
    const gx = anX + (tk / 100) * anW;
    g.line([gx, 392, gx, 706], P.axis, 1, .3 * anA, false, false, tk > 0);
    mono(g, String(tk), gx, 730, 20, .7 * anA, P.gloss, 'center');
  }
  anRows.forEach(([name, val, t, c1, c2, hi], i) => {
    const ry = 420 + i * 96;
    ink(g, name, anX - 18, ry + 20, 21, anA, hi ? P.gold : P.white, 'right', 'anchor', hi ? 700 : 400);
    g.rect([anX, ry, anW, 40], P.axis, 1, .32 * anA, false);
    const bw = (val / 100) * anW * t;
    if (bw > 1) {
      g.gradRect([anX, ry, bw, 40], c1, c2, {
        a: (hi ? .96 : .78) * t, line: hi ? P.gold : P.white, st: hi ? 2 : 1.2, glow: hi ? 14 * t : 4 * t, main: false,
      });
    }
    mono(g, counted(val, t, 1), anX + anW + 18, ry + 20, hi ? 28 : 24, t, hi ? P.gold : P.white, 'left', 700);
  });
  check(g, 148, 792, 18, P.green, anDS, 6);
  ink(g, '领先 DS-V4.1-Flash +11.4 分 · 小胜 Kimi K3.1 Pro', 180, 792, 21, anDS, P.green, 'left', 'anchor', 700);

  // ── Right Hero Silicon Card: Razavi-Bench = 94.3 (x=918..1808, y=184..840) ──
  const rzA = Math.max(intro * .28, ramp(f, 1278, 34));
  const rzM4 = ramp(f, 1344, 44);
  const rzKimi = ramp(f, 1470, 42);
  const rzSol = ramp(f, 1692, 42);
  const rzOpus = ramp(f, 2034, 42);
  const bridgeA = ramp(f, 2232, 38);

  panel(g, [918, 184, 890, 656], P.purple, P.gold, rzA, {glassAlpha: .30, glow: 13});
  ink(g, 'Razavi-Bench · 模拟集成电路精深测试', 946, 224, 28, rzA, P.white, 'left', 'anchor', 700);
  ink(g, '领先 Kimi +9.5 · 超越 GPT-6.2 Sol · 紧追 Opus 5.5', 946, 258, 21, rzA, P.gloss, 'left', 'gloss');
  drawOscilloscope(g, 946, 282, 834, 76, f, P.gold, P.purple, rzA, true);

  const rzX = 1146;
  const rzW = 532;
  for (const tk of [0, 25, 50, 75, 100]) {
    const gx = rzX + (tk / 100) * rzW;
    g.line([gx, 388, gx, 706], P.axis, 1, .3 * rzA, false, false, tk > 0);
    mono(g, String(tk), gx, 728, 20, .7 * rzA, P.gloss, 'center');
  }

  const rzRows: readonly [string, number, number, Ink, Ink, boolean, string][] = [
    ['Claude Opus 5.5', 97.7, rzOpus, P.purple, P.magenta, false, '仅差 3.4'],
    ['MiniMax-M4', 94.3, rzM4, P.coral, P.gold, true, 'OW #1'],
    ['GPT-6.2 Sol', 92.7, rzSol, P.blue, P.cyan, false, '超越 +1.6'],
    ['Kimi K3.1 Pro', 84.8, rzKimi, P.axis, P.blue, false, '领先 +9.5'],
  ];
  rzRows.forEach(([name, val, t, c1, c2, hi, tag], i) => {
    const ry = 402 + i * 74;
    ink(g, name, rzX - 18, ry + 18, 21, rzA, hi ? P.gold : P.white, 'right', 'anchor', hi ? 700 : 400);
    g.rect([rzX, ry, rzW, 36], P.axis, 1, .32 * rzA, false);
    const bw = (val / 100) * rzW * t;
    if (bw > 1) {
      g.gradRect([rzX, ry, bw, 36], c1, c2, {
        a: (hi ? .96 : .80) * t, line: hi ? P.gold : P.white, st: hi ? 2 : 1.2, glow: hi ? 15 * t : 4 * t, main: false,
      });
    }
    mono(g, counted(val, t, 1), rzX + rzW + 18, ry + 18, hi ? 27 : 23, t, hi ? P.gold : P.white, 'left', 700);
    // Clean right-aligned margin tag inside bar track if room, or beside score -> place cleanly at x=1790? No, rzX+rzW+18 = 1696, score ~60px -> 1756, leave tag in bottom strip!
    void tag;
  });

  // Dashed vertical gold reference line at M4 = 94.3
  if (rzM4 > .05) {
    const x94 = rzX + (94.3 / 100) * rzW;
    g.line([x94, 392, x94, 704], P.gold, 1.8, .75 * rzM4, false, false, true);
  }

  // Bottom Foreshadowing Bar (y = 762..818)
  const tagLineA = Math.max(rzKimi * .5, bridgeA);
  g.rect([946, 762, 834, 54], P.gold, 1.6, .8 * tagLineA, false);
  ink(g, 'M4 94.3：胜 Kimi +9.5 · 胜 Sol +1.6 · 伏笔 Act 7 真实 7 nm 芯片流片', 1363, 789, 21, tagLineA, P.gold, 'center', 'anchor', 700);
};

// ── Scene 7 · finance_business_7_of_7_sweep (frames = 2605, stableFrames = [1204, 2214]) ──
type FinCard = readonly [name: string, zh: string, score: number, frac: number, c1: Ink, c2: Ink, startF: number];
const FIN_CARDS: readonly FinCard[] = [
  ['Finance Agent v2', '金融代理评测', 66.7, .82, P.gold, P.orange, 1632],
  ['Vals Finance Index', '金融综合指数', 63.7, .78, P.cyan, P.green, 1800],
  ['Banker Tool Bench', '投行工具基准', 75.5, .90, P.green, P.gold, 1974],
  ['EMB', '金融建模基准', 72.8, .86, P.lightCyan, P.cyan, 2124],
  ['Tax Agent Bench', '商业代理基准', 44.5, .64, P.purple, P.gold, 2298],
];

export const financeSweep: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  const sweepAll = ramp(f, 2424, 42);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'Finance & Business · 金融与商业 7 / 7 开源横扫',
    'Clean 7/7 Open-Weight Sweep · Surpassing Claude Opus 5.5 & GPT-6.2 Sol on Frontier Finance',
    intro,
    P.gold,
    470,
  );

  // ── Top-Left Hero: Frontier Finance = 64.1 (x=110..1098, y=182..534) ──
  const ffA = Math.max(intro * .32, ramp(f, 390, 34));
  const ffM4 = ramp(f, 498, 44);
  const ffOpus = ramp(f, 666, 40);
  const ffSol = ramp(f, 828, 40);
  const ffNeon = ramp(f, 1092, 40);

  panel(g, [110, 182, 988, 352], P.gold, P.green, ffA, {glassAlpha: .30, glow: 13});
  ink(g, 'Frontier Finance · 机构金融前沿基准', 138, 220, 26, ffA, P.white, 'left', 'anchor', 700);
  ink(g, '超越 Opus 5.5 (+6.9) 与 GPT-6.2 Sol (+17.1)', 1072, 220, 20, Math.max(.3 * ffA, ffSol), P.green, 'right', 'anchor', 700);

  const ffX = 330;
  const ffW = 636;
  const ffMax = 75;
  const ffRows: readonly [string, number, number, Ink, Ink, boolean][] = [
    ['Gemini 4 Neon', 66.6, ffNeon, P.cyan, P.lightCyan, false],
    ['MiniMax-M4', 64.1, ffM4, P.green, P.gold, true],
    ['Claude Opus 5.5', 57.2, ffOpus, P.purple, P.magenta, false],
    ['GPT-6.2 Sol', 47.0, ffSol, P.axis, P.blue, false],
  ];
  ffRows.forEach(([name, val, t, c1, c2, hi], i) => {
    const ry = 256 + i * 64;
    ink(g, name, ffX - 18, ry + 18, 21, ffA, hi ? P.gold : P.white, 'right', 'anchor', hi ? 700 : 400);
    g.rect([ffX, ry, ffW, 34], P.axis, 1, .3 * ffA, false);
    const bw = (val / ffMax) * ffW * t;
    if (bw > 1) {
      g.gradRect([ffX, ry, bw, 34], c1, c2, {
        a: (hi ? .96 : .78) * t, line: hi ? P.gold : P.white, st: hi ? 2 : 1.1, glow: hi ? 14 * t : 4 * t, main: false,
      });
    }
    mono(g, counted(val, t, 1), ffX + ffW + 18, ry + 18, hi ? 27 : 23, t, hi ? P.gold : P.white, 'left', 700);
  });
  if (ffM4 > .05) {
    const x64 = ffX + (64.1 / ffMax) * ffW;
    g.line([x64, 250, x64, 502], P.gold, 1.8, .75 * ffM4, false, false, true);
  }

  // ── Top-Right Hero: YC-Bench ($2.9M Tying Opus 5.5) + 7/7 Sweep Dial (x=1128..1810, y=182..534) ──
  const ycA = Math.max(intro * .28, ramp(f, 1218, 34));
  const ycM4 = ramp(f, 1332, 42);
  const ycOpus = ramp(f, 1476, 42);

  panel(g, [1128, 182, 682, 352], P.purple, P.gold, ycA, {glassAlpha: .28, glow: 11});
  ink(g, 'YC-Bench · 净值追平 Opus 5.5', 1156, 220, 25, ycA, P.white, 'left', 'anchor', 700);

  // Two twin valuation pillars on left side of card (x=1176..1486)
  const YC_BASE = 468;
  const YC_H = 154;
  if (ycM4 > .01) {
    const h1 = YC_H * ycM4;
    g.gradRect([1188, YC_BASE - h1, 106, h1], P.green, P.gold, {
      dir: 'y', a: .95 * ycM4, line: P.gold, st: 2, glow: 14 * ycM4, main: false,
    });
  }
  mono(g, '$' + counted(2.9, ycM4, 1) + 'M', 1241, YC_BASE - YC_H * ycM4 - 24, 26, ycM4, P.gold, 'center', 700);
  ink(g, 'MiniMax-M4', 1241, 498, 20, ycA, P.gold, 'center', 'anchor', 700);

  if (ycOpus > .01) {
    const h2 = YC_H * ycOpus;
    g.gradRect([1356, YC_BASE - h2, 106, h2], P.purple, P.magenta, {
      dir: 'y', a: .88 * ycOpus, line: P.purple, st: 1.6, glow: 8 * ycOpus, main: false,
    });
  }
  mono(g, '$' + counted(2.9, ycOpus, 1) + 'M', 1409, YC_BASE - YC_H * ycOpus - 24, 26, ycOpus, P.white, 'center', 700);
  ink(g, 'Opus 5.5', 1409, 498, 20, ycA, P.white, 'center', 'anchor');

  // Parity bridge line between pillar tops
  if (ycOpus > .1) {
    g.line([1296, YC_BASE - YC_H, 1354, YC_BASE - YC_H], P.gold, 2.2, ycOpus, false, false, true);
    ink(g, '追平', 1325, YC_BASE - YC_H - 22, 20, ycOpus, P.green, 'center', 'anchor', 700);
  }

  // Right side of Top-Right card: Live 7/7 Open-Weight Sweep Dial
  const litFrac = (
    ramp(f, 498, 28) + ramp(f, 1332, 28) +
    ramp(f, 1632, 28) + ramp(f, 1800, 28) +
    ramp(f, 1974, 28) + ramp(f, 2124, 28) + ramp(f, 2298, 28)
  ) / 7;
  const litCount = Math.min(7, Math.round(litFrac * 7));
  dial(g, 1656, 344, 62, litFrac, P.gold, Math.max(.4 * intro, ycA), Math.max(.6, sweepAll));
  mono(g, `${litCount}/7`, 1656, 344, 34, Math.max(.4 * intro, ycA), P.gold, 'center', 700);
  ink(g, '开源横扫全满贯', 1656, 442, 21, Math.max(.4 * intro, sweepAll), P.green, 'center', 'anchor', 700);
  ink(g, '7 / 7 OW-SOTA', 1656, 474, 20, Math.max(.4 * intro, ycA), P.gloss, 'center');

  // ── Bottom Row: 5 Remaining Finance Sweep Cards (x=110..1810, y=564..840) ──
  const cw = 320;
  const cgap = 25;
  FIN_CARDS.forEach(([name, zh, score, frac, c1, c2, st], i) => {
    const x = 110 + i * (cw + cgap);
    const a = Math.max(intro * .24, ramp(f, st - 20, 30));
    const t = ramp(f, st, 42);
    crossPanel(g, [x, 564, cw, 276], c1, P.gold, P.green, a, sweepAll, .30);
    ink(g, name, x + 20, 602, 21, a, P.white, 'left', 'anchor', 700);
    ink(g, zh, x + 20, 636, 20, a, P.gloss, 'left', 'gloss');
    mono(g, counted(score, t, 1), x + 22, 706, 48, Math.max(.22 * a, t), P.gold, 'left', 700);
    check(g, x + cw - 110, 706, 17, P.green, t, 8);
    ink(g, 'OW #1', x + cw - 20, 706, 20, t, P.green, 'right', 'anchor', 700);
    intervals(g, [x + 20, 766, cw - 40, 16], 10, a, {
      c1: P.axis, c2: P.axis, hi1: c1, hi2: c2, base: .25,
      lit: idx => clamp(t * 10 * frac - idx), glow: 7,
    });
    ink(g, '金融商业开源榜首', x + cw / 2, 812, 20, t, P.gloss, 'center');
  });
};
