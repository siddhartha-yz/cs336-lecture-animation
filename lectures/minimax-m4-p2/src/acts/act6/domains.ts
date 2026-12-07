// Scenes 3–7 · Refined 3B1B Cinema Domain Charts on Velvet Black (adjacent-hue gradBar, outward ticks, 0.24 spotlight dimming).
import type {Stage} from '../../stage';
import {
  P, along, checkMark, clamp, col, counted, cycle, gradBar, ink, inkCross, lin, mix, mono, monoCross,
  pieGauge, ramp, spotlight, surround, tex, xAxisTicks, yAxisTicks,
  type Draw, type Ink, type XY,
} from './kit';

// ── Scene 3 · agentic_coding_10_of_11 (frames = 2778, stableFrames = [1302, 2361]) ──
type CodingBar = readonly [name: string, score: number, delta: string, startF: number, endF: number, c1: Ink, c2: Ink];
const CODING_BARS: readonly CodingBar[] = [
  ['FrontierCode-AA 2.0', 33.0, '+4.8', 258, 448, P.blue, P.lightCyan],
  ['SWE-Marathon v1.2', 44.0, '+4.8', 456, 640, P.blue, P.lightCyan],
  ['SWE-SWEEP', 3.9, 'OW #1', 648, 784, P.blue, P.cyan],
  ['Frontier SWE-v2', 38.8, 'OW #1', 792, 940, P.cyan, P.lightCyan],
  ['ProgramBench', 40.0, '+8.5', 948, 1072, P.blue, P.green],
  ['NL2Repo-Pro', 44.3, 'OW #1', 1080, 1240, P.cyan, P.lightCyan],
  ['Vibe Code Bench v1.1.1', 76.4, 'OW #1', 1248, 1412, P.gold, P.orange],
  ['Code++ (Internal)', 50.3, 'OW #1', 1422, 1560, P.gold, P.orange],
];

const DESIGN_ARENA: readonly [name: string, score: number, c1: Ink, c2: Ink, startF: number, hero: boolean][] = [
  ['Opus 5.5', 1445, P.purple, P.magenta, 2010, false],
  ['MiniMax-M4', 1440, P.gold, P.orange, 1824, true],
  ['Gemini 4 Neon', 1437, P.blue, P.lightCyan, 2202, false],
];

export const agenticCoding: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  // Quiet source citation (no pill, no box)
  ink(g, 'Table 2', 1780, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');

  // Floating centered concept anchor + LaTeX tally (writes 180..226 << stableFrame 1302)
  const tallyW = ramp(f, 180, 46);
  ink(g, 'Agentic Coding · 代码智能体', 815, 76, 30, intro, P.white, 'right', 'anchor', 700);
  tex(g, `${col(P.gold, '10')} / 11\\;\\mathrm{OW\\text{-}SOTA}`, 850, 76, 30, {
    a: Math.max(0.001, tallyW),
    write: tallyW,
    align: 'left',
  });

  // ── Left Hero Chart: 8 Matte Horizontal Bars directly on Pure Black (x = 428..938, y = 148..768) ──
  const BX = 428;
  const BW = 510;
  const leftCalm = mix(1, 0.42, ramp(f, 1580, 40) * (1 - ramp(f, 2700, 36)));

  // Pure 3B1B matte baseline + crisp bottom x-axis ticks (zero background gridlines slicing through numbers!)
  const leftAxisA = intro * mix(0.6, 1, leftCalm);
  g.line([BX, 148, BX, 764], P.white, 1.5, 0.78 * leftAxisA, false, true);
  xAxisTicks(g, BX, BX + BW, 764, [0, 25, 50, 75, 100], 100, leftAxisA, {labelY: 792});

  const allCodingDone = ramp(f, 1545, 36);
  CODING_BARS.forEach(([name, score, delta, st, en, c1, c2], i) => {
    const rowY = 166 + i * 74;
    const grow = ramp(f, st, 42);
    const active = clamp(ramp(f, st, 22) * (1 - ramp(f, en, 24)));
    // Spotlight dimming: 1.0 when active, 0.24 when neighbors speak, smoothly balanced after 1545
    const env = spotlight(f, st, en, {low: 0.24, pad: 22, restore: allCodingDone * 0.56}) * leftCalm;
    const rowA = Math.max(intro * 0.22 * leftCalm, env * ramp(f, st - 14, 24));
    const barW = Math.max(grow > 0.01 ? 8 : 0, (score / 100) * BW * grow);

    inkCross(g, name, BX - 20, rowY + 18, 21, rowA, P.gloss, P.white, active, 'right', 'anchor', 400);
    if (barW > 1) {
      gradBar(g, BX, rowY + 2, barW, 32, c1, c2, rowA * grow, {dir: 'x', outline: P.white, st: 1, main: true});
      if (active > 0.02) {
        surround(g, BX - 4, rowY - 2, barW + 8, 40, P.gold, 0.85 * active * leftCalm * grow, 1.5);
      }
    }
    const valX = BX + barW + 18;
    monoCross(g, counted(score, grow, 1), valX, rowY + 18, 22, rowA * grow, P.white, P.gold, active, 'left', 700);
    if (delta.startsWith('+')) {
      ink(g, delta, BX + BW + 18, rowY + 18, 20, rowA * grow, P.green, 'left', 'anchor', 700);
    }
  });

  // ── Right Upper: Human-Vote Blind Arenas floating directly on Pure Black (x = 1160..1770, y = 160..484) ──
  const arenaSpot = spotlight(f, 1590, 2310, {low: 0.24, pad: 28, restore: 0});
  const arenaA = Math.max(intro * 0.28, ramp(f, 1590, 32) * arenaSpot);
  const codeArenaT = ramp(f, 1662, 46);

  ink(g, 'Human-Vote Blind Arenas', 1170, 168, 22, arenaA, P.gloss, 'left', 'anchor', 700);
  ink(g, '盲测竞技场', 1770, 168, 20, 0.8 * arenaA, P.gloss, 'right', 'gloss');
  g.line([1170, 192, 1770, 192], P.axis, 1.2, Math.max(0.22 * intro, 0.45 * arenaA), false, true);

  // Code Arena WebDev: 1,725 Elo
  const caSpot = spotlight(f, 1640, 1810, {low: 0.36, pad: 24, restore: 0});
  ink(g, 'Code Arena (WebDev)', 1170, 232, 22, arenaA * caSpot, P.white, 'left', 'anchor', 700);
  mono(g, counted(1725, codeArenaT, 0), 1770, 232, 28, arenaA * caSpot * Math.max(0.25, codeArenaT), P.gold, 'right', 700);
  const caBarW = 540 * (1725 / 1850) * codeArenaT;
  if (caBarW > 1) gradBar(g, 1170, 256, caBarW, 28, P.gold, P.orange, arenaA * caSpot * codeArenaT, {dir: 'x', outline: P.white, st: 1, main: true});
  ink(g, 'OW #1', 1770, 270, 20, arenaA * caSpot * codeArenaT, P.green, 'right', 'anchor', 700);

  // DesignArena (HTML): zoomed baseline 1400..1460 so 1445 / 1440 / 1437 proximity is crystal clear
  const daA = Math.max(arenaA * 0.3, ramp(f, 1824, 30) * arenaSpot);
  ink(g, 'DesignArena (HTML, Elo)', 1170, 330, 22, daA, P.white, 'left', 'anchor', 700);
  const daX = 1366;
  const daW = 310;
  g.line([daX, 356, daX, 488], P.white, 1.4, 0.72 * daA, false, true);
  xAxisTicks(g, daX, daX + daW, 488, [1400, 1430, 1460], 1460, daA, {minVal: 1400, labelY: 512});
  DESIGN_ARENA.forEach(([name, val, c1, c2, st, hero], i) => {
    const dy = 364 + i * 42;
    const t = ramp(f, st, 40);
    const bw = Math.max(4, ((val - 1400) / 60) * daW * t);
    ink(g, name, daX - 16, dy + 14, 20, daA * Math.max(0.35, t), hero ? P.gold : P.white, 'right', 'anchor', hero ? 700 : 400);
    if (t > 0.01) gradBar(g, daX, dy, bw, 28, c1, c2, daA * t, {dir: 'x', outline: P.white, st: 1, main: true});
    if (hero) surround(g, daX - 4, dy - 4, bw + 8, 36, P.gold, daA * t, 1.5);
    mono(g, counted(val, t, 0), daX + daW + 16, dy + 14, 21, daA * t, hero ? P.gold : P.white, 'left', 700);
  });

  // ── Right Lower: Candid Audit — Terminal Bench 4.1 (floating directly on pure black, y = 576..788) ──
  const tbSpot = spotlight(f, 2320, 2800, {low: 0.24, pad: 28, restore: 0});
  const tbA = Math.max(intro * 0.2, ramp(f, 2320, 34)) * tbSpot;
  const tbM4 = ramp(f, 2560, 40);
  const tbKimi = ramp(f, 2630, 40);

  g.line([1170, 550, 1770, 550], P.axis, 1, 0.35 * tbA);
  ink(g, 'Terminal Bench 4.1', 1170, 586, 22, tbA, P.lightCyan, 'left', 'anchor', 700);
  ink(g, '坦诚对照', 1770, 586, 20, 0.8 * tbA, P.gloss, 'right', 'gloss');

  const tbX = 1366;
  const tbW = 310;
  g.line([tbX, 622, tbX, 742], P.white, 1.4, 0.7 * tbA, false, true);

  // M4 = 56.6
  ink(g, 'MiniMax-M4', tbX - 16, 650, 21, tbA, P.white, 'right', 'anchor', 700);
  const wM4 = (56.6 / 100) * tbW * tbM4;
  if (wM4 > 1) gradBar(g, tbX, 634, wM4, 32, P.blue, P.lightCyan, tbA * tbM4, {dir: 'x', outline: P.white, st: 1, main: true});
  mono(g, counted(56.6, tbM4, 1), tbX + wM4 + 14, 650, 22, tbA * tbM4, P.white, 'left', 700);

  // Kimi K3.1 Pro = 68.2
  ink(g, 'Kimi K3.1 Pro', tbX - 16, 712, 21, tbA, P.lightCyan, 'right', 'anchor', 700);
  const wKimi = (68.2 / 100) * tbW * tbKimi;
  if (wKimi > 1) gradBar(g, tbX, 696, wKimi, 32, P.blue, P.cyan, tbA * tbKimi, {dir: 'x', outline: P.lightCyan, st: 1, main: true});
  mono(g, counted(68.2, tbKimi, 1), tbX + wKimi + 14, 712, 22, tbA * tbKimi, P.lightCyan, 'left', 700);

  // Clean gap annotation
  ink(g, 'Kimi +11.6 pts (1 / 11)', 1170, 774, 20, tbA * tbKimi, P.gloss, 'left');
};

// ── Scene 4 · research_systems_eng_5_of_6 (frames = 2562, stableFrames = [1174, 2178]) ──
export const researchSystems: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  ink(g, 'Table 2', 1760, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');

  // Floating centered concept anchor + LaTeX tally (writes 160..206 << 1174)
  const tallyW = ramp(f, 160, 46);
  ink(g, 'Research & Systems · 科研与系统', 835, 76, 30, intro, P.white, 'right', 'anchor', 700);
  tex(g, `${col(P.gold, '5')} / 6\\;\\mathrm{OW\\text{-}SOTA}`, 870, 76, 30, {
    a: Math.max(0.001, tallyW),
    write: tallyW,
    align: 'left',
  });

  // ── Upper Left Hero: FrontierCS 2 (FCI) = 46.6 (+12.6 vs next open 34.0) ──
  const fcsSpot = spotlight(f, 440, 780, {low: 0.24, pad: 28, restore: ramp(f, 2480, 40)});
  const fcsA = Math.max(intro * 0.28, ramp(f, 440, 32)) * fcsSpot;
  const fcsM4 = ramp(f, 462, 44);
  const fcsPeer = ramp(f, 690, 40);
  const fcsDelta = ramp(f, 618, 42); // writes 618..660 << stableFrame 1174!

  ink(g, 'FrontierCS 2 (FCI)', 220, 168, 26, fcsA, P.white, 'left', 'anchor', 700);
  const fx = 390;
  const fw = 450;
  const fMax = 55;
  g.line([fx, 212, fx, 384], P.white, 1.5, 0.75 * fcsA, false, true);
  // M4 = 46.6
  ink(g, 'MiniMax-M4', fx - 18, 260, 21, fcsA, P.gold, 'right', 'anchor', 700);
  const wFcsM4 = (46.6 / fMax) * fw * fcsM4;
  if (wFcsM4 > 1) {
    gradBar(g, fx, 240, wFcsM4, 40, P.gold, P.orange, fcsA * fcsM4, {dir: 'x', outline: P.white, st: 1, main: true});
    surround(g, fx - 4, 236, wFcsM4 + 8, 48, P.gold, 0.85 * fcsA * fcsM4, 1.5);
  }
  mono(g, counted(46.6, fcsM4, 1), fx + wFcsM4 + 16, 260, 26, fcsA * fcsM4, P.gold, 'left', 700);
  // Next open = 34.0
  ink(g, 'Next Open', fx - 18, 336, 21, fcsA, P.gloss, 'right', 'anchor');
  const wFcsPeer = (34.0 / fMax) * fw * fcsPeer;
  if (wFcsPeer > 1) gradBar(g, fx, 318, wFcsPeer, 36, P.blue, P.lightCyan, 0.88 * fcsA * fcsPeer, {dir: 'x', outline: P.white, st: 1, main: true});
  mono(g, counted(34.0, fcsPeer, 1), fx + wFcsPeer + 16, 336, 22, fcsA * fcsPeer, P.gloss, 'left', 700);
  // Margin arrow & LaTeX +12.6
  if (fcsDelta > 0.01) {
    const x1 = fx + (34.0 / fMax) * fw;
    const x2 = fx + (46.6 / fMax) * fw;
    g.line([x1, 232, x1, 316], P.gold, 1.2, 0.5 * fcsDelta * fcsSpot, false, false, true);
    g.line([x1, 218, x2, 218], P.gold, 2.2, fcsDelta * fcsSpot, true);
    tex(g, col(P.gold, '+12.6'), (x1 + x2) * 0.5, 190, 25, {a: fcsDelta * fcsSpot, write: fcsDelta});
  }

  // ── Upper Right Hero: RSI-Infra Bench = 22.5 (+8.3 vs next open 14.2, edges GPT-6.2 Sol 22.2) ──
  const rsiSpot = spotlight(f, 780, 1240, {low: 0.24, pad: 28, restore: ramp(f, 2480, 40)});
  const rsiA = Math.max(intro * 0.25, ramp(f, 780, 32)) * rsiSpot;
  const rsiM4 = ramp(f, 798, 44);
  const rsiPeer = ramp(f, 960, 40);
  const rsiSol = ramp(f, 1080, 40);
  const rsiDelta = ramp(f, 960, 42); // writes 960..1002 << stableFrame 1174!

  ink(g, 'RSI-Infra Bench', 1040, 168, 26, rsiA, P.white, 'left', 'anchor', 700);
  const rx = 1210;
  const rw = 440;
  const rMax = 28;
  g.line([rx, 212, rx, 396], P.white, 1.5, 0.75 * rsiA, false, true);

  const rsiRows: readonly [string, number, number, Ink, Ink, Ink][] = [
    ['MiniMax-M4', 22.5, rsiM4, P.blue, P.green, P.gold],
    ['GPT-6.2 Sol', 22.2, rsiSol, P.blue, P.lightCyan, P.white],
    ['Next Open', 14.2, rsiPeer, P.axis, P.blue, P.gloss],
  ];
  rsiRows.forEach(([lbl, val, t, c1, c2, tc], idx) => {
    const ry = 236 + idx * 54;
    ink(g, lbl, rx - 18, ry + 16, 20, rsiA, idx === 0 ? P.gold : P.white, 'right', 'anchor', idx === 0 ? 700 : 400);
    const bw = (val / rMax) * rw * t;
    if (bw > 1) {
      gradBar(g, rx, ry, bw, 32, c1, c2, rsiA * t, {dir: 'x', outline: P.white, st: 1, main: true});
      if (idx === 0) surround(g, rx - 4, ry - 4, bw + 8, 40, P.gold, 0.85 * rsiA * t, 1.5);
    }
    mono(g, counted(val, t, 1), rx + bw + 14, ry + 16, idx === 0 ? 24 : 21, rsiA * t, tc, 'left', 700);
  });
  if (rsiDelta > 0.01) {
    const xPeer = rx + (14.2 / rMax) * rw;
    const xM4 = rx + (22.5 / rMax) * rw;
    g.line([xPeer, 218, xM4, 218], P.green, 2.2, rsiDelta * rsiSpot, true);
    tex(g, col(P.green, '+8.3'), (xPeer + xM4) * 0.5, 190, 25, {a: rsiDelta * rsiSpot, write: rsiDelta});
  }

  // ── Lower Stage: 4 Vertical Luminous Gradient Pillars on a Shared Baseline (y = 480..750) ──
  const BASE_Y = 746;
  const MAX_H = 240;
  const lowStageA = Math.max(intro * 0.24, ramp(f, 1300, 34));
  // Pure 3B1B crisp left y-axis with outward ticks (zero horizontal gridlines slicing through numbers!)
  yAxisTicks(g, 200, BASE_Y, MAX_H, [25, 50, 75, 100], 100, lowStageA, {labelX: 184, labelSize: 20});
  g.line([200, BASE_Y, 1720, BASE_Y], P.white, 1.6, 0.78 * lowStageA, false, true);

  type Pillar = readonly [name: string, score: number, topC: Ink, botC: Ink, st: number, en: number];
  const pillars: readonly Pillar[] = [
    ['Terminal Bench Science', 42.9, P.lightCyan, P.blue, 1368, 1488],
    ['FrontierRSI v1.1', 15.8, P.cyan, P.blue, 1494, 1704],
    ['Posttrain Bench v1.2', 38.2, P.green, P.blue, 1722, 1900],
  ];
  const xs = [350, 710, 1070];
  const restoreAll = ramp(f, 2480, 40);

  pillars.forEach(([name, score, topC, botC, st, en], i) => {
    const cx = xs[i];
    const t = ramp(f, st, 44);
    const sp = spotlight(f, st, en, {low: 0.24, pad: 24, restore: restoreAll});
    const pa = Math.max(intro * 0.2, ramp(f, st - 16, 26)) * sp;
    const h = (score / 100) * MAX_H * t;
    if (h > 1) gradBar(g, cx - 44, BASE_Y - h, 88, h, topC, botC, pa * t, {dir: 'y', outline: P.white, st: 1, main: true});
    mono(g, counted(score, t, 1), cx, BASE_Y - h - 24, 26, pa * t, P.gold, 'center', 700);
    ink(g, name, cx, BASE_Y + 30, 20, pa, P.white, 'center', 'anchor', 400);
    checkMark(g, cx - 34, BASE_Y + 62, 13, P.green, pa * t, t);
    ink(g, 'OW #1', cx + 10, BASE_Y + 62, 20, pa * t, P.green, 'center', 'anchor', 700);
  });

  // 4th Column: PMPP-Hard (GPU) paired comparison (85.5 vs 86.9 Kimi/Opus)
  const pmCx = 1480;
  const pmSpot = spotlight(f, 1920, 2560, {low: 0.24, pad: 26, restore: restoreAll});
  const pmA = Math.max(intro * 0.2, ramp(f, 1910, 30)) * pmSpot;
  const pmM4 = ramp(f, 2064, 44);
  const pmTop = ramp(f, 2292, 44);

  const hM4 = (85.5 / 100) * MAX_H * pmM4;
  const hTop = (86.9 / 100) * MAX_H * pmTop;
  if (hM4 > 1) gradBar(g, pmCx - 86, BASE_Y - hM4, 76, hM4, P.lightCyan, P.blue, pmA * pmM4, {dir: 'y', outline: P.white, st: 1, main: true});
  if (hTop > 1) gradBar(g, pmCx + 10, BASE_Y - hTop, 76, hTop, P.magenta, P.purple, pmA * pmTop, {dir: 'y', outline: P.white, st: 1, main: true});
  mono(g, counted(85.5, pmM4, 1), pmCx - 48, BASE_Y - hM4 - 24, 24, pmA * pmM4, P.white, 'center', 700);
  mono(g, counted(86.9, pmTop, 1), pmCx + 48, BASE_Y - hTop - 24, 24, pmA * pmTop, P.lightCyan, 'center', 700);
  ink(g, 'PMPP-Hard (GPU)', pmCx, BASE_Y + 30, 20, pmA, P.white, 'center', 'anchor', 700);
  ink(g, 'M4 vs Kimi / Opus (-1.4)', pmCx, BASE_Y + 62, 20, pmA * pmTop, P.lightCyan, 'center');
};

// ── Scene 5 · general_agent_and_osworld_80 (frames = 2197, stableFrames = [1020, 1867]) ──
export const generalAgent: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  ink(g, 'Table 2', 1760, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');

  // Floating centered anchor + tally (writes 200..246 << 1020)
  const tallyW = ramp(f, 200, 46);
  ink(g, 'General Agent · 通用智能体', 855, 76, 30, intro, P.white, 'right', 'anchor', 700);
  tex(g, `${col(P.gold, '3')} / 4\\;\\mathrm{OW\\text{-}SOTA}`, 890, 76, 30, {
    a: Math.max(0.001, tallyW),
    write: tallyW,
    align: 'left',
  });

  // ── Left Flank: Agent Arena & Vals Index floating directly on Pure Black (x = 180..510) ──
  const leftSpot = spotlight(f, 276, 650, {low: 0.24, pad: 28, restore: ramp(f, 2120, 36)});
  const agT = ramp(f, 288, 46);
  const vlT = ramp(f, 468, 46);
  const agA = Math.max(intro * 0.25, ramp(f, 276, 28)) * leftSpot;
  const vlA = Math.max(intro * 0.22, ramp(f, 456, 28)) * leftSpot;

  // Agent Arena (1,194)
  pieGauge(g, 224, 344, 34, 0.88 * agT, P.cyan, agA, true);
  ink(g, 'Agent Arena', 284, 318, 23, agA, P.white, 'left', 'anchor', 700);
  mono(g, counted(1194, agT, 0), 284, 362, 42, agA * Math.max(0.25, agT), P.gold, 'left', 700);
  ink(g, 'OW #1', 450, 362, 20, agA * agT, P.green, 'left', 'anchor', 700);

  g.line([184, 452, 500, 452], P.axis, 1, 0.3 * leftSpot * intro);

  // Vals Index v2.2 (61.7)
  pieGauge(g, 224, 566, 34, 0.617 * vlT, P.green, vlA, true);
  ink(g, 'Vals Index v2.2', 284, 540, 23, vlA, P.white, 'left', 'anchor', 700);
  mono(g, counted(61.7, vlT, 1), 284, 584, 42, vlA * Math.max(0.25, vlT), P.gold, 'left', 700);
  ink(g, 'OW #1', 450, 584, 20, vlA * vlT, P.green, 'left', 'anchor', 700);

  // ── Center Hero: OSWorld v2.1 Vertical Luminous Bars directly on Pure Black (x = 640..1280) ──
  const osSpot = spotlight(f, 660, 1590, {low: 0.24, pad: 30, restore: ramp(f, 2120, 36)});
  const osA = Math.max(intro * 0.32, ramp(f, 660, 32)) * osSpot;
  const osM4 = ramp(f, 678, 48);
  const osOpus = ramp(f, 1158, 44);
  const osGap = ramp(f, 1080, 36);
  const osFable = ramp(f, 1374, 44);

  ink(g, 'OSWorld v2.1', 960, 166, 27, osA, P.white, 'center', 'anchor', 700);
  ink(g, '桌面操控', 960, 198, 20, 0.78 * osA, P.gloss, 'center', 'gloss');

  const OS_BASE = 708;
  const OS_H = 420;
  // Pure 3B1B crisp left y-axis with ticks (zero full-width horizontal gridlines slicing through numbers!)
  yAxisTicks(g, 676, OS_BASE, OS_H, [20, 40, 60, 80, 100], 100, osA, {labelX: 658, labelSize: 20});
  g.line([676, OS_BASE, 1264, OS_BASE], P.white, 1.8, 0.85 * osA, false, true);

  // Bar 1: MiniMax-M4 = 80.0
  const m4H = (80.0 / 100) * OS_H * osM4;
  if (m4H > 1) {
    gradBar(g, 734, OS_BASE - m4H, 108, m4H, P.gold, P.orange, osA * osM4, {dir: 'y', outline: P.white, st: 1, main: true});
    surround(g, 730, OS_BASE - m4H - 4, 116, m4H + 8, P.gold, 0.88 * osA * osM4, 1.5);
  }
  mono(g, counted(80.0, osM4, 1), 788, OS_BASE - m4H - 26, 32, osA * osM4, P.gold, 'center', 700);
  ink(g, 'MiniMax-M4', 788, OS_BASE + 34, 21, osA, P.gold, 'center', 'anchor', 700);

  // Bar 2: Claude Opus 5.5 = 81.8
  const opusH = (81.8 / 100) * OS_H * osOpus;
  if (opusH > 1) gradBar(g, 922, OS_BASE - opusH, 108, opusH, P.magenta, P.purple, osA * osOpus, {dir: 'y', outline: P.white, st: 1, main: true});
  mono(g, counted(81.8, osOpus, 1), 976, OS_BASE - opusH - 26, 26, osA * osOpus, P.white, 'center', 700);
  ink(g, 'Opus 5.5', 976, OS_BASE + 34, 21, osA, P.white, 'center', 'anchor');

  // Gap hairline at 80.0 + concise "1.8 pts" callout
  if (osGap > 0.01) {
    const y80 = OS_BASE - 0.8 * OS_H;
    g.line([844, y80, 920, y80], P.gold, 1.6, osGap * osSpot, false, false, true);
    ink(g, '1.8 pts', 882, 314, 22, osGap * osSpot, P.gold, 'center', 'anchor', 700);
  }

  // Bar 3: Claude Fable 5.2* = 89.3 (Offline Set -> crisp hollow dashed matte outline!)
  const fableH = (89.3 / 100) * OS_H * osFable;
  if (fableH > 1) {
    g.rect([1110, OS_BASE - fableH, 108, fableH], P.lightCyan, 2, 0.9 * osA * osFable, true, true);
  }
  mono(g, counted(89.3, osFable, 1) + '*', 1164, OS_BASE - fableH - 26, 24, osA * osFable, P.lightCyan, 'center', 700);
  ink(g, 'Fable 5.2*', 1164, OS_BASE + 34, 21, osA, P.lightCyan, 'center', 'anchor');

  // Subtle quiet Appendix B note directly below axis (zero box!)
  const noteA = ramp(f, 1320, 34) * osSpot;
  ink(g, '* Appendix B: Fable 5.2 (89.3) uses Offline Set', 970, 796, 18, 0.72 * noteA, P.gloss, 'center', 'source');

  // ── Right Flank: Candid GDPx v1.0 (x = 1380..1760, scale 0..20, ZERO outer boxes!) ──
  const gdSpot = spotlight(f, 1610, 2220, {low: 0.24, pad: 28, restore: ramp(f, 2120, 36)});
  const gdA = Math.max(intro * 0.22, ramp(f, 1610, 32)) * gdSpot;
  const gdM4 = ramp(f, 1716, 40);
  const gdKimi = ramp(f, 1848, 40);
  const gdProp = ramp(f, 1998, 42);

  ink(g, 'GDPx v1.0', 1396, 236, 23, gdA, P.lightCyan, 'left', 'anchor', 700);
  ink(g, '坦诚对照', 1396, 266, 20, 0.78 * gdA, P.gloss, 'left', 'gloss');
  const gx0 = 1396;
  const gw = 290;
  const gMax = 20;
  // Pure 3B1B matte baseline + crisp bottom x-axis ticks (zero vertical gridlines slicing through labels/bars!)
  g.line([gx0, 296, gx0, 622], P.white, 1.5, 0.72 * gdA, false, true);
  xAxisTicks(g, gx0, gx0 + gw, 622, [0, 5, 10, 15, 20], gMax, gdA, {labelY: 648});

  // M4 = 5.3
  ink(g, 'MiniMax-M4', gx0 + 10, 330, 20, gdA, P.white, 'left', 'anchor', 700);
  const wGdM4 = (5.3 / gMax) * gw * gdM4;
  if (wGdM4 > 1) gradBar(g, gx0, 350, wGdM4, 30, P.blue, P.lightCyan, gdA * gdM4, {dir: 'x', outline: P.white, st: 1, main: true});
  mono(g, counted(5.3, gdM4, 1), gx0 + wGdM4 + 14, 365, 22, gdA * gdM4, P.gold, 'left', 700);

  // Kimi K3.1 Pro = 6.3
  ink(g, 'Kimi K3.1 Pro', gx0 + 10, 428, 20, gdA, P.lightCyan, 'left', 'anchor', 700);
  const wGdKimi = (6.3 / gMax) * gw * gdKimi;
  if (wGdKimi > 1) gradBar(g, gx0, 448, wGdKimi, 30, P.blue, P.cyan, gdA * gdKimi, {dir: 'x', outline: P.lightCyan, st: 1, main: true});
  mono(g, counted(6.3, gdKimi, 1), gx0 + wGdKimi + 14, 463, 22, gdA * gdKimi, P.lightCyan, 'left', 700);

  // Proprietary range: 10.1 – 16.4
  ink(g, 'Proprietary (10.1–16.4)', gx0 + 10, 526, 20, gdA, P.purple, 'left', 'anchor', 700);
  if (gdProp > 0.01) {
    const px0 = gx0 + (10.1 / gMax) * gw;
    const pw = ((16.4 - 10.1) / gMax) * gw * gdProp;
    gradBar(g, px0, 546, pw, 30, P.purple, P.magenta, gdA * gdProp, {dir: 'x', outline: P.white, st: 1, main: true});
    mono(g, '16.4', px0 + pw + 12, 561, 21, gdA * gdProp, P.pink, 'left', 700);
  }
};

// ── Scene 6 · chip_engineering_2_of_2 (frames = 2330, stableFrames = [1132, 1980]) ──
// Zero chapter-number meta-text anywhere in this scene.
function drawMinimalScope(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  f: number,
  c1: Ink,
  c2: Ink,
  a: number,
  damped: boolean,
) {
  if (a <= 0.004) return;
  // Clean matte zero-line & minimal vertical ticks (NO outer box!)
  g.line([x, y + h * 0.5, x + w, y + h * 0.5], P.axis, 1, 0.35 * a, false, true);
  for (let i = 0; i <= 4; i++) {
    const tx = x + (w * i) / 4;
    g.line([tx, y + h * 0.5 - 6, tx, y + h * 0.5 + 6], P.axis, 1, 0.35 * a);
  }
  const pts1: XY[] = [];
  const pts2: XY[] = [];
  const phase = f * 0.045;
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    const px = x + u * w;
    const env = damped ? Math.exp(-2.1 * u) : 1;
    const y1 = y + h * 0.5 - Math.sin(u * Math.PI * 5 + phase) * (h * 0.42) * env;
    const y2 = y + h * 0.5 - Math.cos(u * Math.PI * 3.2 - phase * 0.65) * (h * 0.28) * env;
    pts1.push([px, y1]);
    pts2.push([px, y2]);
  }
  g.path(pts2, c2, 1.5, 0.48 * a, false);
  g.path(pts1, c1, 2.5, 0.94 * a, true);
  // Single moving hero oscilloscope beam dot (restrained focal accent glow = 6)
  const uBeam = cycle(f, 130, damped ? 0.45 : 0);
  const [bx, by] = along(pts1, uBeam);
  const beamEnv = clamp(uBeam / 0.08) * clamp((1 - uBeam) / 0.08) * a;
  if (beamEnv > 0.01) {
    g.dot(bx, by, 5.5, c1, beamEnv, false, 6);
    g.dot(bx, by, 2.2, P.white, beamEnv);
  }
}

export const chipEngineering: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  ink(g, 'Table 2', 1760, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');

  // Floating centered anchor + tally (writes 400..446 << 1132)
  const tallyW = ramp(f, 400, 46);
  ink(g, 'Chip Engineering · 芯片工程', 855, 76, 30, intro, P.white, 'right', 'anchor', 700);
  tex(g, `${col(P.gold, '2')} / 2\\;\\mathrm{OW\\text{-}SOTA}`, 890, 76, 30, {
    a: Math.max(0.001, tallyW),
    write: tallyW,
    align: 'left',
  });

  // Quiet vertical hairline between the two circuit benchmarks
  g.line([960, 156, 960, 760], P.axis, 1, 0.35 * intro);

  // ── Left: Analog Design Bench (spotlighted 576..1150) ──
  const anSpot = spotlight(f, 576, 1160, {low: 0.24, pad: 28, restore: ramp(f, 2150, 40)});
  const anA = Math.max(intro * 0.3, ramp(f, 576, 30)) * anSpot;
  const anM4 = ramp(f, 720, 44);
  const anKimi = ramp(f, 816, 40);
  const anDS = ramp(f, 1008, 40);

  ink(g, 'Analog Design Bench', 515, 166, 26, anA, P.white, 'center', 'anchor', 700);
  drawMinimalScope(g, 160, 200, 710, 96, f, P.cyan, P.green, anA, false);

  const anX = 350;
  const anW = 430;
  g.line([anX, 368, anX, 672], P.white, 1.5, 0.78 * anA, false, true);
  xAxisTicks(g, anX, anX + anW, 672, [0, 25, 50, 75, 100], 100, anA, {labelY: 700});
  const anRows: readonly [string, number, number, Ink, Ink, boolean][] = [
    ['MiniMax-M4', 88.7, anM4, P.gold, P.orange, true],
    ['Kimi K3.1 Pro', 88.0, anKimi, P.blue, P.lightCyan, false],
    ['DS-V4.1-Flash', 77.3, anDS, P.axis, P.blue, false],
  ];
  anRows.forEach(([name, val, t, c1, c2, hero], i) => {
    const ry = 398 + i * 94;
    ink(g, name, anX - 18, ry + 18, 21, anA, hero ? P.gold : P.white, 'right', 'anchor', hero ? 700 : 400);
    const bw = (val / 100) * anW * t;
    if (bw > 1) gradBar(g, anX, ry, bw, 36, c1, c2, anA * t, {dir: 'x', outline: P.white, st: 1, main: true});
    if (hero && t > 0.05) surround(g, anX - 4, ry - 4, bw + 8, 44, P.gold, anA * t, 1.5);
    mono(g, counted(val, t, 1), anX + anW + 18, ry + 18, hero ? 26 : 22, anA * t, hero ? P.gold : P.white, 'left', 700);
  });

  // ── Right Hero: Razavi-Bench = 94.3 (spotlighted 1180..2330) ──
  const rzSpot = spotlight(f, 1180, 2360, {low: 0.24, pad: 28, restore: ramp(f, 2150, 40)});
  const rzA = Math.max(intro * 0.28, ramp(f, 1180, 32) * rzSpot);
  const rzM4 = ramp(f, 1332, 44);
  const rzKimi = ramp(f, 1440, 40);
  const rzSol = ramp(f, 1632, 40);
  const rzOpus = ramp(f, 1902, 40);

  ink(g, 'Razavi-Bench', 1405, 166, 26, rzA, P.white, 'center', 'anchor', 700);
  drawMinimalScope(g, 1050, 200, 710, 96, f, P.gold, P.purple, rzA, true);

  const rzX = 1236;
  const rzW = 434;
  g.line([rzX, 356, rzX, 692], P.white, 1.5, 0.78 * rzA, false, true);
  xAxisTicks(g, rzX, rzX + rzW, 692, [0, 25, 50, 75, 100], 100, rzA, {labelY: 720});

  const rzRows: readonly [string, number, number, Ink, Ink, boolean][] = [
    ['Opus 5.5', 97.7, rzOpus, P.purple, P.magenta, false],
    ['MiniMax-M4', 94.3, rzM4, P.gold, P.orange, true],
    ['GPT-6.2 Sol', 92.7, rzSol, P.blue, P.lightCyan, false],
    ['Kimi K3.1 Pro', 84.8, rzKimi, P.blue, P.cyan, false],
  ];
  rzRows.forEach(([name, val, t, c1, c2, hero], i) => {
    const ry = 374 + i * 78;
    ink(g, name, rzX - 18, ry + 18, 21, rzA, hero ? P.gold : P.white, 'right', 'anchor', hero ? 700 : 400);
    const bw = (val / 100) * rzW * t;
    if (bw > 1) gradBar(g, rzX, ry, bw, 36, c1, c2, rzA * t, {dir: 'x', outline: P.white, st: 1, main: true});
    if (hero && t > 0.05) surround(g, rzX - 4, ry - 4, bw + 8, 44, P.gold, rzA * t, 1.5);
    mono(g, counted(val, t, 1), rzX + rzW + 18, ry + 18, hero ? 26 : 22, rzA * t, hero ? P.gold : P.white, 'left', 700);
  });

  // Crisp dashed vertical reference line at M4 = 94.3 (cleanly clear of right-aligned score column!)
  if (rzM4 > 0.05) {
    const x94 = rzX + (94.3 / 100) * rzW;
    g.line([x94, 360, x94, 690], P.gold, 1.5, 0.72 * rzM4 * rzSpot, false, false, true);
  }

  // Clean margin summary floating directly on black (zero middot spam, vector dot separators!)
  const sumNoteA = ramp(f, 1518, 36) * rzSpot;
  ink(g, '+9.5 vs Kimi', 1148, 782, 21, sumNoteA, P.gold, 'center', 'anchor', 700);
  g.dot(1258, 782, 2.8, P.axis, 0.75 * sumNoteA);
  ink(g, '+1.6 vs GPT-6.2 Sol', 1405, 782, 21, sumNoteA, P.gold, 'center', 'anchor', 700);
  g.dot(1548, 782, 2.8, P.axis, 0.75 * sumNoteA);
  ink(g, '−3.4 vs Opus 5.5', 1666, 782, 21, sumNoteA, P.gold, 'center', 'anchor', 700);
};

// ── Scene 7 · finance_business_7_of_7_sweep (frames = 2421, stableFrames = [1119, 2058]) ──
type FinTick = readonly [name: string, score: number, topC: Ink, botC: Ink, st: number, en: number];
const FIN_TICKS: readonly FinTick[] = [
  ['Finance Agent v2', 66.7, P.gold, P.orange, 1566, 1700],
  ['Vals Finance', 63.7, P.lightCyan, P.blue, 1710, 1860],
  ['Banker Tool Bench', 75.5, P.green, P.blue, 1872, 1988],
  ['EMB', 72.8, P.cyan, P.blue, 1998, 2124],
  ['Tax Agent Bench', 44.5, P.magenta, P.purple, 2136, 2280],
];

export const financeSweep: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  const sweepAll = ramp(f, 2284, 42);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  ink(g, 'Table 2', 1760, 74, 18, 0.4 * intro, P.gloss, 'right', 'source');

  // Floating centered anchor + tally (writes 90..136 << 1119)
  const tallyW = ramp(f, 90, 46);
  ink(g, 'Finance & Business · 金融与商业', 840, 76, 30, intro, P.white, 'right', 'anchor', 700);
  tex(g, `${col(P.gold, '7')} / 7\\;\\mathrm{Sweep}`, 876, 76, 30, {
    a: Math.max(0.001, tallyW),
    write: tallyW,
    align: 'left',
  });

  // ── Upper-Left Hero: Frontier Finance = 64.1 (spotlighted 410..1180) ──
  const ffSpot = spotlight(f, 410, 1180, {low: 0.24, pad: 28, restore: sweepAll});
  const ffA = Math.max(intro * 0.32, ramp(f, 410, 32)) * ffSpot;
  const ffM4 = ramp(f, 522, 44);
  const ffOpus = ramp(f, 642, 40);
  const ffSol = ramp(f, 798, 40);
  const ffNeon = ramp(f, 1050, 40);

  ink(g, 'Frontier Finance', 180, 168, 26, ffA, P.white, 'left', 'anchor', 700);
  ink(g, '+6.9 vs Opus 5.5, +17.1 vs Sol', 1020, 168, 20, ffA * Math.max(0.3, ffSol), P.green, 'right', 'anchor', 700);

  const ffX = 376;
  const ffW = 556;
  const ffMax = 75;
  g.line([ffX, 206, ffX, 456], P.white, 1.5, 0.78 * ffA, false, true);
  xAxisTicks(g, ffX, ffX + ffW, 456, [0, 25, 50, 75], ffMax, ffA, {labelY: 482, labelSize: 20});

  const ffRows: readonly [string, number, number, Ink, Ink, boolean][] = [
    ['Gemini 4 Neon', 66.6, ffNeon, P.blue, P.lightCyan, false],
    ['MiniMax-M4', 64.1, ffM4, P.gold, P.orange, true],
    ['Claude Opus 5.5', 57.2, ffOpus, P.purple, P.magenta, false],
    ['GPT-6.2 Sol', 47.0, ffSol, P.blue, P.cyan, false],
  ];
  ffRows.forEach(([name, val, t, c1, c2, hero], i) => {
    const ry = 216 + i * 60;
    ink(g, name, ffX - 18, ry + 16, 21, ffA, hero ? P.gold : P.white, 'right', 'anchor', hero ? 700 : 400);
    const bw = (val / ffMax) * ffW * t;
    if (bw > 1) gradBar(g, ffX, ry, bw, 32, c1, c2, ffA * t, {dir: 'x', outline: P.white, st: 1, main: true});
    if (hero && t > 0.05) surround(g, ffX - 4, ry - 4, bw + 8, 40, P.gold, ffA * t, 1.5);
    // Right-aligned score column strictly clear of the dashed M4 = 64.1 reference line!
    mono(g, counted(val, t, 1), ffX + ffW + 18, ry + 16, hero ? 26 : 22, ffA * t, hero ? P.gold : P.white, 'left', 700);
  });
  if (ffM4 > 0.05) {
    const x64 = ffX + (64.1 / ffMax) * ffW;
    g.line([x64, 208, x64, 454], P.gold, 1.5, 0.72 * ffM4 * ffSpot, false, false, true);
  }

  // ── Upper-Right Hero: YC-Bench = $2.9M Tying Opus 5.5 (spotlighted 1200..1530) ──
  const ycSpot = spotlight(f, 1200, 1530, {low: 0.24, pad: 28, restore: sweepAll});
  const ycA = Math.max(intro * 0.25, ramp(f, 1200, 32)) * ycSpot;
  const ycM4 = ramp(f, 1302, 42);
  const ycOpus = ramp(f, 1404, 42);

  ink(g, 'YC-Bench (Net Worth)', 1480, 168, 26, ycA, P.white, 'center', 'anchor', 700);
  const YC_BASE = 424;
  const YC_H = 176;
  g.line([1240, YC_BASE, 1720, YC_BASE], P.white, 1.6, 0.8 * ycA, false, true);

  // Twin equal-height luminous pillars
  const h1 = YC_H * ycM4;
  if (h1 > 1) {
    gradBar(g, 1306, YC_BASE - h1, 108, h1, P.gold, P.orange, ycA * ycM4, {dir: 'y', outline: P.white, st: 1, main: true});
    surround(g, 1302, YC_BASE - h1 - 4, 116, h1 + 8, P.gold, 0.85 * ycA * ycM4, 1.5);
  }
  mono(g, '$' + counted(2.9, ycM4, 1) + 'M', 1360, YC_BASE - h1 - 24, 26, ycA * ycM4, P.gold, 'center', 700);
  ink(g, 'MiniMax-M4', 1360, YC_BASE + 30, 21, ycA, P.gold, 'center', 'anchor', 700);

  const h2 = YC_H * ycOpus;
  if (h2 > 1) gradBar(g, 1546, YC_BASE - h2, 108, h2, P.magenta, P.purple, ycA * ycOpus, {dir: 'y', outline: P.white, st: 1, main: true});
  mono(g, '$' + counted(2.9, ycOpus, 1) + 'M', 1600, YC_BASE - h2 - 24, 26, ycA * ycOpus, P.white, 'center', 700);
  ink(g, 'Opus 5.5', 1600, YC_BASE + 30, 21, ycA, P.white, 'center', 'anchor');

  if (ycOpus > 0.05) {
    g.line([1418, YC_BASE - YC_H, 1542, YC_BASE - YC_H], P.gold, 1.8, ycOpus * ycSpot, false, false, true);
    ink(g, '= 追平', 1480, YC_BASE - YC_H - 22, 21, ycOpus * ycSpot, P.green, 'center', 'anchor', 700);
  }

  // ── Lower Minimalist Score Ticks: 5 Remaining Finance Sweep Benchmarks (y = 540..792) ──
  const BASE_Y = 740;
  const MAX_H = 186;
  const lowA = Math.max(intro * 0.24, ramp(f, 1520, 32));
  // Pure 3B1B crisp left y-axis with outward ticks (zero horizontal gridlines slicing through numbers!)
  yAxisTicks(g, 180, BASE_Y, MAX_H, [25, 50, 75], 100, lowA, {labelX: 164, labelSize: 20});
  g.line([180, BASE_Y, 1740, BASE_Y], P.white, 1.6, 0.8 * lowA, false, true);

  FIN_TICKS.forEach(([name, score, topC, botC, st, en], i) => {
    const cx = 310 + i * 325;
    const t = ramp(f, st, 42);
    const sp = spotlight(f, st, en, {low: 0.24, pad: 24, restore: sweepAll});
    const pa = Math.max(intro * 0.2, ramp(f, st - 16, 26)) * sp;
    const bh = (score / 100) * MAX_H * t;

    if (bh > 1) gradBar(g, cx - 36, BASE_Y - bh, 72, bh, topC, botC, pa * t, {dir: 'y', outline: P.white, st: 1, main: true});
    mono(g, counted(score, t, 1), cx, BASE_Y - bh - 24, 26, pa * t, P.gold, 'center', 700);
    ink(g, name, cx, BASE_Y + 30, 20, pa, P.white, 'center', 'anchor', 400);
    checkMark(g, cx - 32, BASE_Y + 62, 13, P.green, pa * t, t);
    ink(g, 'OW #1', cx + 10, BASE_Y + 62, 20, pa * t, P.green, 'center', 'anchor', 700);
  });
};
