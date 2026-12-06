// Act 6.10–6.12 · Candid Audit of Table 2, Appendix B Protocol Transparency, and 3D Bridge to Act 7 Real-World Feats.
import {drawGrid3D, makeCam3D} from '../../cinema3d';
import {
  P, check, clamp, counted, cycle, header, hPath, ink, lin, mix, mono, packet, panel, ramp,
  type Draw, type Ink, type XY,
} from './kit';

// ── Scene 10 · open_vs_proprietary_gap_honest_audit (frames = 2133, stableFrames = [1000, 1813]) ──
const RADAR_AXES: readonly [label: string, m4: number, prop: number, gapFocus: boolean][] = [
  ['Finance (64.1)', .95, .97, false],
  ['Chip Eng (94.3)', .94, .98, false],
  ['Design HTML', .96, .97, false],
  ['OSWorld (80.0)', .92, .94, false],
  ['Research & Sys', .84, .92, false],
  ['Multi-File Coding', .56, .96, true],
];

const CODING_GAPS: readonly [name: string, m4: number, prop: number, startF: number][] = [
  ['SWE-Marathon v1.2', 44.0, 73.3, 1116],
  ['Frontier SWE-v2', 38.8, 69.9, 1392],
  ['Code++ (Internal)', 50.3, 86.5, 1668],
];

export const candidAudit: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'Candid Audit of Table 2 · 冷静审计：开源领跑 vs 前沿差距',
    'Honest Frontier Map: Vertical Parity & Leads vs Remaining Multi-File Coding Gap',
    intro,
    P.coral,
    470,
  );

  // ── Left Stage: 6-Axis Luminous Frontier Radar (x=110..924, y=184..840) ──
  const radA = Math.max(intro * .4, ramp(f, 120, 34));
  const m4PolyT = ramp(f, 216, 48);
  const propPolyT = ramp(f, 438, 48);
  const gapHi = ramp(f, 810, 44);

  panel(g, [110, 184, 814, 656], P.cyan, P.purple, radA, {glassAlpha: .24, glow: 10});
  ink(g, '能力前沿六维对比雷达 · Frontier Radar', 138, 222, 24, radA, P.white, 'left', 'anchor', 700);

  // Clean top legend row inside radar panel (y = 258, well above top radar label!)
  g.dot(154, 258, 6, P.green, radA, false, 6);
  ink(g, 'MiniMax-M4 (开源)', 172, 258, 20, radA, P.green, 'left', 'anchor', 700);
  g.dot(414, 258, 6, P.purple, radA, false, 6);
  ink(g, '顶尖闭源前沿', 432, 258, 20, radA, P.purple, 'left', 'anchor', 700);
  g.dot(622, 258, 6, P.coral, Math.max(.35 * radA, gapHi), false, 6);
  ink(g, '超难软工差距', 640, 258, 20, Math.max(.35 * radA, gapHi), P.coral, 'left', 'anchor', 700);

  const cx = 518;
  const cy = 546;
  const R = 196;

  // Concentric hexagonal guide rings (25%, 50%, 75%, 100%)
  for (const frac of [.25, .5, .75, 1.0]) {
    const ring: XY[] = RADAR_AXES.map((_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      return [cx + R * frac * Math.cos(ang), cy + R * frac * Math.sin(ang)];
    });
    g.poly(ring, {line: P.axis, st: frac === 1 ? 1.5 : 1, a: (frac === 1 ? .6 : .32) * radA, fillAlpha: 0, main: false});
  }

  // Spokes and cleanly padded outer axis labels (zero overlap with rings or panel borders)
  RADAR_AXES.forEach(([lbl, , , isGap], i) => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
    const x1 = cx + R * Math.cos(ang);
    const y1 = cy + R * Math.sin(ang);
    g.line([cx, cy, x1, y1], isGap ? P.coral : P.axis, isGap ? 2 : 1.2, (isGap ? mix(.45, .95, gapHi) : .45) * radA);

    const lx = cx + (R + 30) * Math.cos(ang);
    const ly = cy + (R + 28) * Math.sin(ang);
    const align: 'left' | 'center' | 'right' = Math.abs(Math.cos(ang)) < .2 ? 'center' : Math.cos(ang) > 0 ? 'left' : 'right';
    const xPad = align === 'left' ? 6 : align === 'right' ? -6 : 0;
    const yPad = Math.sin(ang) < -.8 ? -8 : Math.sin(ang) > .8 ? 10 : 0;
    ink(g, lbl, lx + xPad, ly + yPad, 20, radA, isGap ? P.coral : P.white, align, 'anchor', isGap ? 700 : 400);
  });

  // Proprietary Frontier Polygon (purple translucent layer)
  if (propPolyT > .01) {
    const propPts: XY[] = RADAR_AXES.map(([, , pv], i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const r = R * pv * propPolyT;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    });
    g.poly(propPts, {fill: P.purple, line: P.magenta, st: 2.4, a: .9 * propPolyT, fillAlpha: .18, glow: 6, main: false});
  }

  // MiniMax-M4 Polygon (green-cyan luminous layer)
  if (m4PolyT > .01) {
    const m4Pts: XY[] = RADAR_AXES.map(([, mv], i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const r = R * mv * m4PolyT;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    });
    g.poly(m4Pts, {fill: P.green, fill2: P.cyan, line: P.gold, st: 3, a: .95 * m4PolyT, fillAlpha: .26, glow: 12, main: false});
    m4Pts.forEach(([px, py]) => g.dot(px, py, 5.5, P.gold, m4PolyT, false, 8));
  }

  // Explicit coral gap wedge highlighting Axis 5 (Multi-File Coding)
  if (gapHi > .01) {
    const ang = -Math.PI / 2 + (5 * Math.PI * 2) / 6;
    const pM4: XY = [cx + R * .56 * Math.cos(ang), cy + R * .56 * Math.sin(ang)];
    const pPr: XY = [cx + R * .96 * Math.cos(ang), cy + R * .96 * Math.sin(ang)];
    g.line([pM4[0], pM4[1], pPr[0], pPr[1]], P.coral, 4.5, gapHi, true, false, false, 12 * gapHi);
    g.dot(pM4[0], pM4[1], 7, P.coral, gapHi, false, 10);
  }

  // ── Right Top Card: Open Dominance & Vertical Frontier Parity (x=954..1810, y=184..468) ──
  const strA = Math.max(intro * .3, ramp(f, 252, 34));
  panel(g, [954, 184, 856, 284], P.green, P.gold, strA, {glassAlpha: .30, glow: 11});
  ink(g, '优势与逼平前沿 · Strengths & Frontier Parity', 982, 222, 24, strA, P.green, 'left', 'anchor', 700);

  const strengths: readonly [string, number][] = [
    ['27 / 30 项开源权重 SOTA · 全面领跑开源同行', 294],
    ['Frontier Finance 64.1 · 超越 Opus 5.5 与 GPT-6.2 Sol', 516],
    ['DesignArena 1440 / Razavi 94.3 · 逼平或胜出闭源旗舰', 552],
    ['OSWorld v2.1 达 80.0 · 距 Claude Opus 5.5 仅差 1.8 分', 696],
  ];
  strengths.forEach(([line, st], i) => {
    const la = Math.max(strA * .25, ramp(f, st, 28));
    const ly = 276 + i * 48;
    check(g, 986, ly, 16, P.green, la, 6);
    ink(g, line, 1018, ly, 21, la, P.white, 'left', 'anchor', i === 0 ? 700 : 400);
  });

  // ── Right Bottom Card: Candid Gap on Ultra-Hard Multi-File Coding (x=954..1810, y=496..840) ──
  const gapCardA = Math.max(intro * .24, ramp(f, 810, 36));
  panel(g, [954, 496, 856, 344], P.coral, P.orange, gapCardA, {glassAlpha: .30, glow: 12});
  ink(g, '坦诚差距：超难多文件编码基准 · Proprietary Gap', 982, 534, 24, gapCardA, P.coral, 'left', 'anchor', 700);

  const gx = 1206;
  const gw = 434;
  CODING_GAPS.forEach(([name, m4v, pv, st], i) => {
    const ry = 582 + i * 74;
    const t = ramp(f, st, 42);
    const a = Math.max(gapCardA * .28, t);

    ink(g, name, gx - 18, ry + 20, 20, a, P.white, 'right', 'anchor', 700);
    // Background track
    g.rect([gx, ry + 2, gw, 36], P.axis, 1, .3 * a, false);
    // Proprietary frontier full extent (purple-coral translucent)
    const pW = (pv / 100) * gw * t;
    const mW = (m4v / 100) * gw * t;
    if (pW > 1) g.gradRect([gx, ry + 2, pW, 36], P.purple, P.coral, {a: .42 * t, line: P.coral, st: 1.4, main: false});
    // M4 score bar (solid cyan-gold foreground)
    if (mW > 1) g.gradRect([gx, ry + 2, mW, 36], P.cyan, P.gold, {a: .94 * t, line: P.white, st: 1.4, glow: 8 * t, main: false});
    // Score comparison readout cleanly to the right
    mono(g, `${counted(m4v, t, 1)} vs ${counted(pv, t, 1)}`, gx + gw + 16, ry + 20, 21, t, P.coral, 'left', 700);
  });

  ink(g, '如实呈现优势与短板，方为科学评估之道 · Honest Audit', 1382, 812, 20, ramp(f, 1872, 34), P.gold, 'center', 'anchor', 700);
};

// ── Scene 11 · eval_protocols_transparency_app_b (frames = 1878, stableFrames = [862, 1596]) ──
type ProtocolCard = {
  num: string;
  en: string;
  zh: string;
  b1: string;
  b2: string;
  c1: Ink;
  c2: Ink;
  startF: number;
};

const APP_B_CARDS: readonly ProtocolCard[] = [
  {
    num: '01',
    en: 'Exact Harness & Prompt Source',
    zh: '逐项归档执行框架与判分器',
    b1: '30 / 30 项基准公开完整测试框架与来源',
    b2: '统一采样：T = 1.0 · top-p = 0.95 · Max 力度',
    c1: P.cyan,
    c2: P.blue,
    startF: 174,
  },
  {
    num: '02',
    en: 'AutoEval vs Human-Voted Arenas',
    zh: '严格分轨自动评测与人类盲投',
    b1: '27 项确定性自动化测试套件（可复现判分）',
    b2: '3 项人类盲测 Elo 竞技场（Code / Design / Agent）',
    c1: P.green,
    c2: P.cyan,
    startF: 582,
  },
  {
    num: '03',
    en: 'Explicit Cross-Protocol Footnotes',
    zh: '显式标注跨口径评测差异',
    b1: 'OSWorld v2.1 明确注明 Claude Fable 5.2 (89.3)',
    b2: '采用 Offline Set 口径，不与完整实时集混比',
    c1: P.gold,
    c2: P.orange,
    startF: 882,
  },
  {
    num: '04',
    en: 'Dynamic Snapshot Alignment',
    zh: '动态基线快照如实记录',
    b1: '如实记录 Agent Arena 跨图表动态基线更新',
    b2: '严禁挑选数字，确保跨期口径可核查',
    c1: P.purple,
    c2: P.pink,
    startF: 1278,
  },
];

export const appendixBTransparency: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    'Appendix B · 评测协议与口径全透明',
    'Scientific Rigor Behind Table 2 · Every Harness, Prompt Source & Protocol Footnote Documented',
    intro,
    P.cyan,
    470,
  );

  // ── 2x2 Blueprint Grid (x=114..1806, y=184..756) ──
  const cw = 810;
  const ch = 266;
  const gx = 72;
  const gy = 38;
  const hubX = 960;
  const hubY = 184 + ch + gy / 2;

  APP_B_CARDS.forEach((card, i) => {
    const colIdx = i % 2;
    const rowIdx = Math.floor(i / 2);
    const x = 114 + colIdx * (cw + gx);
    const y = 184 + rowIdx * (ch + gy);
    const a = Math.max(intro * .26, ramp(f, card.startF, 34));

    panel(g, [x, y, cw, ch], card.c1, card.c2, a, {glassAlpha: .30, glow: 11});

    // Number badge (top-left)
    g.rect([x + 22, y + 22, 54, 40], card.c1, 1.8, .9 * a, false);
    mono(g, card.num, x + 49, y + 42, 23, a, card.c1, 'center', 700);

    // Titles with generous padding
    ink(g, card.en, x + 94, y + 36, 24, a, P.white, 'left', 'anchor', 700);
    ink(g, card.zh, x + 94, y + 70, 21, a, card.c1, 'left', 'gloss');

    g.line([x + 22, y + 102, x + cw - 22, y + 102], P.axis, 1.2, .45 * a);

    // Two crisp bullet rows with generous vertical rhythm
    check(g, x + 28, y + 144, 16, P.green, a, 6);
    ink(g, card.b1, x + 58, y + 144, 21, a, P.white, 'left');
    check(g, x + 28, y + 206, 16, card.c1, a, 6);
    ink(g, card.b2, x + 58, y + 206, 21, a, P.gloss, 'left');

    // Subtle glowing bus connector into center hub (runs through gutters ONLY, never crosses text!)
    const port: XY = [colIdx === 0 ? x + cw : x, y + ch * .5];
    const bus = hPath(port, [hubX, hubY], 20);
    g.path(bus, card.c1, 1.8, .5 * a, false);
    packet(g, bus, cycle(f, 96, i * .25), card.c1, .9 * a, 4.5);
  });

  // Central Appendix B Rigor Seal (sits cleanly inside the 72x38 center gutter!)
  const hubA = Math.max(intro * .45, ramp(f, 504, 30));
  g.dot(hubX, hubY, 24, P.bg, .92 * hubA);
  g.dot(hubX, hubY, 24, P.gold, .24 * hubA, false, 14 * hubA);
  g.rect([hubX - 24, hubY - 18, 48, 36], P.gold, 2, .95 * hubA, false);
  mono(g, 'B', hubX, hubY, 24, hubA, P.gold, 'center', 700);

  // ── Bottom Principle Banner (x=114..1806, y=780..842) ──
  const footA = Math.max(intro * .25, ramp(f, 1608, 36));
  panel(g, [114, 780, 1692, 62], P.gold, P.cyan, footA, {glassAlpha: .32, glow: 10, stripeH: 3});
  ink(
    g,
    '可复现的评测口径与头条分数同等重要 · Reproducible Benchmark Reporting Matters as Much as Headline Scores',
    960,
    811,
    22,
    footA,
    P.gold,
    'center',
    'anchor',
    700,
  );
};

// ── Scene 12 · benchmarks_to_real_world_bridge (frames = 1707, stableFrames = [802, 1451]) ──
type FrontierPillar = readonly [en: string, zh: string, detail: string, c1: Ink, c2: Ink, startF: number];
const FRONTIER_PILLARS: readonly FrontierPillar[] = [
  ['3D / Game / Video', '物理几何与渲染', '5 m 石拱 · LiDAR 0.30 m', P.cyan, P.lightCyan, 810],
  ['Cryptanalysis', '密码分析与审计', '556 漏洞 · Lean 4 证明', P.purple, P.magenta, 882],
  ['Inst. Finance', '百份文件数据库', '621,255 行精算 · 0 错误', P.gold, P.orange, 960],
  ['7 nm Chip EDA', '全栈 RTL-to-GDS', 'ASAP7 7 工具链闭环', P.green, P.cyan, 1092],
  ['Live FPGA Silicon', '100 MHz 实片运行', 'MiniMax-H3 联调出片', P.coral, P.gold, 1158],
];

export const realWorldBridge: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  const openT = ramp(f, 468, 96); // leaderboard wings part smoothly to reveal real-world pillars
  const act7A = ramp(f, 1260, 40);

  header(
    g,
    'Beyond Standard Leaderboards · 从标准考场迈向真实世界',
    'From 10-Minute Bounded Unit Tests to Hours-Long, Multi-Tool Industrial Production Chains',
    intro,
    P.gold,
    470,
  );

  // ── 3D Perspective Stage (cinema3d.ts): parting standardized leaderboard floor grid ──
  const cam = makeCam3D({
    yaw: mix(-0.18, 0.0, openT),
    pitch: mix(0.46, 0.34, openT),
    dist: mix(5.8, 5.1, openT),
    cx: 960,
    cy: 472,
    scale: 880,
    target: [0, 0, 0],
  });
  // Left & Right parting 3D grid wings (smooth float shift outward as Act 7 opens)
  const wingShift = mix(0.0, 0.85, openT);
  const gridAlpha = mix(.55, .28, openT) * intro;
  drawGrid3D(g, cam, {
    xRange: [-2.6 - wingShift, -0.08 - wingShift],
    yRange: [-1.4, 1.4],
    z: -0.65,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: gridAlpha,
    borderAlpha: gridAlpha * 1.4,
    main: true,
  });
  drawGrid3D(g, cam, {
    xRange: [0.08 + wingShift, 2.6 + wingShift],
    yRange: [-1.4, 1.4],
    z: -0.65,
    stepX: 0.5,
    stepY: 0.5,
    color: P.blue,
    borderColor: P.cyan,
    a: gridAlpha,
    borderAlpha: gridAlpha * 1.4,
    main: true,
  });

  // Top transition ribbon: Bounded Leaderboard -> Multi-Hour Production Chain (y=182..238)
  const topA = Math.max(intro * .55, ramp(f, 180, 32));
  panel(g, [144, 182, 680, 56], P.blue, P.cyan, topA * mix(1, .55, openT), {glassAlpha: .24, glow: 5, stripeH: 3, main: false});
  ink(g, '标准榜单 · 10 分钟有界考题 (Table 2)', 484, 210, 21, topA * mix(1, .6, openT), P.gloss, 'center');

  // Luminous bridge arrow between left and right top headers
  g.line([846, 210, 1074, 210], P.gold, 3, Math.max(.35 * intro, openT), true, false, false, 10 * openT);
  ink(g, '真实工程跃迁', 960, 190, 20, Math.max(.3 * intro, openT), P.gold, 'center', 'anchor', 700);

  const rightHeadA = Math.max(intro * .25, ramp(f, 552, 34));
  panel(g, [1096, 182, 680, 56], P.gold, P.coral, rightHeadA, {glassAlpha: .32, glow: 10, stripeH: 3, main: false});
  ink(g, '真实世界 · 数小时级多工具生产链 (Act 7)', 1436, 210, 21, rightHeadA, P.gold, 'center', 'anchor', 700);

  // ── 5 Real-World Production Pillars (x=114..1806, y=274..612) ──
  const pw = 314;
  const pgap = 30;
  FRONTIER_PILLARS.forEach(([en, zh, detail, c1, c2, st], i) => {
    const x = 114 + i * (pw + pgap);
    const a = Math.max(intro * .22, ramp(f, st - 40, 36));
    const lit = ramp(f, st, 36);

    // Zoom ribbon converging from each pillar down into the Act 7 portal bar (signature [xLeft, xRight, y]!)
    const ribT = ramp(f, st + 24, 40);
    if (ribT > .01) {
      const dstX = mix(420, 1500, i / 4);
      g.zoomRibbon([x + 68, x + pw - 68, 612], [dstX - 44, dstX + 44, 712], c1, {
        fill2: c2, line: c1, st: 1.5, a: .72 * ribT, fillAlpha: .20, t: ribT, glow: 6, main: false,
      });
    }

    panel(g, [x, 274, pw, 338], c1, c2, a, {glassAlpha: mix(.22, .36, lit), glow: mix(6, 14, lit)});

    // Step emblem
    g.dot(x + pw / 2, 338, 28, c1, .22 * a, false, 10 * lit);
    g.rect([x + pw / 2 - 22, 316, 44, 44], c1, 2, .92 * a, false);
    mono(g, `0${i + 1}`, x + pw / 2, 338, 23, a, c1, 'center', 700);

    ink(g, en, x + pw / 2, 412, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, zh, x + pw / 2, 454, 21, a, c1, 'center', 'gloss');

    g.line([x + 26, 492, x + pw - 26, 492], P.axis, 1.2, .45 * a);
    ink(g, detail, x + pw / 2, 540, 20, Math.max(.35 * a, lit), P.gloss, 'center');
    ink(g, 'Hours-Long Chain', x + pw / 2, 582, 20, .75 * lit, c2, 'center');
  });

  // ── Bottom Act 7 Portal Bar (x=220..1700, y=714..838) ──
  const portalA = Math.max(intro * .25, act7A);
  panel(g, [220, 714, 1480, 124], P.gold, P.coral, portalA, {glassAlpha: .36, glow: 16, stripeH: 5});
  ink(g, 'Next · Act 7：真实世界前沿实测与坦诚局限', 960, 756, 30, portalA, P.gold, 'center', 'anchor', 700);
  ink(
    g,
    'Real-World Frontier Evaluations (3D · Security · Finance · 7 nm EDA · FPGA) & Candid §7 Limitations',
    960,
    804,
    21,
    portalA,
    P.white,
    'center',
    'gloss',
  );
};
