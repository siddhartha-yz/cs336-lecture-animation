// Act 6.1–6.2 · Evaluation arena setup (30 benchmarks across 5 domains) & Warm .paper() Card #3 (Table 2 Panorama).
import {
  P, check, clamp, col, cycle, header, hPath, ink, lin, mix, mono, packet, panel, ramp, starDot, tex,
  type Draw, type Ink, type Stage,
} from './kit';

// ── Scene 1 · eval_setup_30_benchmarks (frames = 2527, stableFrames = [1174, 2148]) ──
const DOMAINS: readonly [en: string, zh: string, count: number, c1: Ink, c2: Ink, startF: number][] = [
  ['Agentic Coding', '代码智能体', 11, P.cyan, P.gold, 280],
  ['Research & Sys', '科研与系统', 6, P.lightCyan, P.green, 324],
  ['General Agent', '通用智能体', 4, P.green, P.cyan, 368],
  ['Chip Eng', '芯片工程', 2, P.purple, P.pink, 412],
  ['Finance & Biz', '金融与商业', 7, P.gold, P.orange, 456],
];

const OPEN_MODELS: readonly [name: string, tag: string, startF: number, hero: boolean][] = [
  ['MiniMax-M4', '开源主力 · 本报告模型', 1332, true],
  ['Kimi K3.1 Pro', '开源权重对照', 1416, false],
  ['DS-V4.1-Flash-1017', '开源权重对照', 1644, false],
  ['GLM-5.3', '开源权重对照', 1782, false],
];

const PROP_MODELS: readonly [name: string, tag: string, startF: number, color: Ink][] = [
  ['Claude Fable 5.2', '闭源前沿对照', 2046, P.purple],
  ['Claude Opus 5.5', '闭源前沿对照', 2148, P.magenta],
  ['GPT-6.2 Sol', '闭源前沿对照', 2268, P.blue],
  ['Gemini 4 Neon', '闭源前沿对照', 2430, P.cyan],
];

export const evalSetup: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 26);
  // Subtle Cinema v3 camera breath (keeps all marks strictly within y <= 875).
  g.camera(mix(1, 1.012, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  header(
    g,
    '§6.5 · 30 项标准基准评估全景',
    'Standard Benchmarks Across 5 Domains · Unified Protocol',
    intro,
    P.cyan,
    430,
  );

  // ── Top Protocol Bar (y = 180..244, x = 136..1784) ──
  const protoA = Math.max(intro * .32, ramp(f, 624, 34));
  const tTemp = ramp(f, 726, 36);
  const tTopP = ramp(f, 804, 36);
  const tMax = ramp(f, 966, 36);
  const tArena = ramp(f, 510, 32);

  panel(g, [136, 180, 1648, 66], P.blue, P.cyan, protoA, {glassAlpha: .28, glow: 8, stripeH: 3});
  ink(g, '统一采样协议 · Unified Protocol', 164, 213, 22, protoA, P.gloss, 'left', 'anchor', 700);

  // Three clean LaTeX protocol pills (all write animations finish by frame 1002 << stableFrame 1174!).
  tex(g, `T = ${col(P.gold, '1.0')}`, 636, 213, 25, {a: tTemp, write: tTemp, glow: 6});
  g.line([744, 196, 744, 230], P.axis, 1.4, .55 * protoA);
  tex(g, `\\text{top-}p = ${col(P.cyan, '0.95')}`, 886, 213, 25, {a: tTopP, write: tTopP, glow: 6});
  g.line([1034, 196, 1034, 230], P.axis, 1.4, .55 * protoA);
  ink(g, 'Max 推理力度', 1174, 213, 24, Math.max(.3 * protoA, tMax), P.gold, 'center', 'anchor', 700);
  g.line([1314, 196, 1314, 230], P.axis, 1.4, .55 * protoA);
  ink(g, '含 3 项盲测竞技场 · 3 Blind Arenas', 1546, 213, 22, Math.max(.3 * protoA, tArena), P.lightCyan, 'center', 'anchor', 700);

  // ── Middle Band: 5 Domain Arena Cards (y = 272..446, x = 136..1784) ──
  const cardW = 308;
  const gap = 27;
  const sumY = 482;
  const sumA = ramp(f, 210, 36);

  DOMAINS.forEach(([en, zh, count, c1, c2, st], i) => {
    const x = 136 + i * (cardW + gap);
    const a = Math.max(intro * .25, ramp(f, st, 32));
    panel(g, [x, 272, cardW, 166], c1, c2, a, {glassAlpha: .32, glow: 9});
    ink(g, en, x + cardW / 2, 310, 23, a, P.white, 'center', 'anchor', 700);
    ink(g, zh, x + cardW / 2, 344, 20, a, P.gloss, 'center', 'gloss');
    mono(g, String(count), x + cardW / 2 - 44, 396, 40, a, c1, 'center', 700);
    ink(g, '项基准', x + cardW / 2 + 28, 398, 22, a, P.white, 'center', 'anchor');

    // Converging luminous branch from each domain down to the 30-benchmark hub.
    const brA = ramp(f, st + 30, 28);
    if (brA > .005) {
      const p0: [number, number] = [x + cardW / 2, 438];
      const p1: [number, number] = [960, sumY - 18];
      const path = hPath(p0, p1, 20);
      g.path(path, c1, 1.8, .45 * brA, false);
      packet(g, path, cycle(f, 110, i * .19), c1, .85 * brA, 4.5);
    }
  });

  // Central 30-Benchmark Sum Badge (y = 462..510).
  panel(g, [676, 460, 568, 48], P.gold, P.orange, sumA, {glassAlpha: .34, glow: 12, stripeH: 3});
  ink(g, '11 + 6 + 4 + 2 + 7 = 30 项高难基准同台评测', 960, 484, 23, sumA, P.gold, 'center', 'anchor', 700);

  // ── Lower Arena: 4 Open-Weight vs 4 Frontier Proprietary Models (y = 532..844) ──
  const openStage = Math.max(intro * .22, ramp(f, 1236, 36));
  const propStage = Math.max(intro * .22, ramp(f, 1926, 36));

  // Left Box: 4 Open-Weight Models (x = 136..900, w = 764, h = 308)
  panel(g, [136, 534, 764, 308], P.cyan, P.gold, openStage, {glassAlpha: .26, glow: 10});
  ink(g, '4 款开源权重旗舰 · Open-Weight', 164, 568, 24, openStage, P.cyan, 'left', 'anchor', 700);

  OPEN_MODELS.forEach(([name, tag, st, hero], i) => {
    const colIdx = i % 2;
    const rowIdx = Math.floor(i / 2);
    const bx = 160 + colIdx * 364;
    const by = 600 + rowIdx * 114;
    const ma = Math.max(openStage * .28, ramp(f, st, 28));
    if (hero) {
      panel(g, [bx, by, 344, 96], P.gold, P.coral, ma, {glassAlpha: .44, glow: 14, stripeH: 4, main: false});
      starDot(g, bx + 26, by + 36, 9, P.gold, ma, 8);
      ink(g, name, bx + 48, by + 36, 24, ma, P.gold, 'left', 'anchor', 700);
      ink(g, tag, bx + 24, by + 70, 20, ma, P.white, 'left', 'gloss');
    } else {
      panel(g, [bx, by, 344, 96], P.blue, P.lightCyan, ma, {glassAlpha: .28, glow: 5, stripeH: 3, main: false});
      ink(g, name, bx + 22, by + 36, 22, ma, P.white, 'left', 'anchor', 700);
      ink(g, tag, bx + 22, by + 70, 20, ma, P.gloss, 'left', 'gloss');
    }
  });

  // Center VS Bridge (x = 900..1020)
  const vsA = Math.max(openStage * .3, ramp(f, 1896, 30));
  g.dot(960, 688, 34, P.gold, .22 * vsA, false, 12 * vsA);
  g.rect([926, 654, 68, 68], P.gold, 2, .85 * vsA, false);
  ink(g, 'VS', 960, 688, 28, vsA, P.gold, 'center', 'anchor', 700);

  // Right Box: 4 Frontier Proprietary Models (x = 1020..1784, w = 764, h = 308)
  panel(g, [1020, 534, 764, 308], P.purple, P.magenta, propStage, {glassAlpha: .26, glow: 10});
  ink(g, '4 款闭源前沿旗舰 · Proprietary Frontier', 1048, 568, 24, propStage, P.purple, 'left', 'anchor', 700);

  PROP_MODELS.forEach(([name, tag, st, c], i) => {
    const colIdx = i % 2;
    const rowIdx = Math.floor(i / 2);
    const bx = 1044 + colIdx * 364;
    const by = 600 + rowIdx * 114;
    const ma = Math.max(propStage * .28, ramp(f, st, 28));
    panel(g, [bx, by, 344, 96], c, P.magenta, ma, {glassAlpha: .30, glow: 6, stripeH: 3, main: false});
    ink(g, name, bx + 22, by + 36, 22, ma, P.white, 'left', 'anchor', 700);
    ink(g, tag, bx + 22, by + 70, 20, ma, P.gloss, 'left', 'gloss');
  });
};

// ── Scene 2 · table2_27_of_30_panorama_paper (Warm #F2F1EC .paper() Card #3! frames = 2002, stableFrames = [958, 1702]) ──
type BenchRow = readonly [name: string, score: string, owLead: boolean, note?: string];

const CODING_ROWS: readonly BenchRow[] = [
  ['FrontierCode-AA 2.0', '33.0', true],
  ['SWE-Marathon v1.2', '44.0', true],
  ['SWE-SWEEP', '3.9', true],
  ['Frontier SWE-v2', '38.8', true],
  ['ProgramBench', '40.0', true],
  ['NL2Repo-Pro', '44.3', true],
  ['Vibe Code Bench v1.1.1', '76.4', true],
  ['Code++ (Internal)', '50.3', true],
  ['Code Arena (WebDev)', '1725.0', true],
  ['DesignArena (HTML)', '1440.0', true],
  ['Terminal Bench 4.1', '56.6', false, 'Kimi 68.2'],
];

const RESEARCH_ROWS: readonly BenchRow[] = [
  ['Terminal Bench Science', '42.9', true],
  ['FrontierCS 2 (FCI)', '46.6', true],
  ['FrontierRSI v1.1', '15.8', true],
  ['Posttrain Bench v1.2', '38.2', true],
  ['RSI-Infra Bench', '22.5', true],
  ['PMPP-Hard (GPU)', '85.5', false, 'Kimi 86.9'],
];

const CHIP_ROWS: readonly BenchRow[] = [
  ['Analog Design Bench', '88.7', true],
  ['Razavi-Bench', '94.3', true],
];

const FINANCE_ROWS: readonly BenchRow[] = [
  ['Finance Agent v2', '66.7', true],
  ['Vals Finance Index', '63.7', true],
  ['Frontier Finance', '64.1', true],
  ['Banker Tool Bench', '75.5', true],
  ['EMB', '72.8', true],
  ['Tax Agent Bench', '44.5', true],
  ['YC-Bench', '$2.9M', true],
];

const GENERAL_ROWS: readonly BenchRow[] = [
  ['Agent Arena', '1194.0', true],
  ['Vals Index v2.2', '61.7', true],
  ['OSWorld v2.1', '80.0', true],
  ['GDPx v1.0', '5.3', false, 'Kimi 6.3'],
];

function drawPaperTableBlock(
  g: Stage,
  x: number,
  y: number,
  w: number,
  rowH: number,
  title: string,
  badge: string,
  rows: readonly BenchRow[],
  a: number,
  litT: number,
  kimiT: number,
) {
  if (a <= .002) return;
  // Crisp publication section header bar
  g.line([x, y + 36, x + w, y + 36], P.bg, 2.2, a);
  ink(g, title, x + 8, y + 18, 22, a, P.bg, 'left', 'anchor', 700);
  // Domain tally pill (dark ink on gold tint)
  g.data([x + w - 118, y + 4, 114, 28], P.gold, .55 * a * litT);
  g.rect([x + w - 118, y + 4, 114, 28], P.bg, 1.2, .75 * a, false);
  mono(g, badge, x + w - 61, y + 18, 20, a, P.bg, 'center', 700);

  rows.forEach(([name, score, owLead, note], idx) => {
    const ry = y + 40 + idx * rowH;
    const cy = ry + rowH * .5;
    const rowLit = clamp(litT * rows.length - idx * .65);

    // Subtle alternating publication band or highlight fill
    if (owLead && rowLit > .01) {
      g.data([x + 2, ry + 2, w - 4, rowH - 4], P.gold, .22 * a * rowLit);
    } else if (!owLead && kimiT > .01) {
      g.data([x + 2, ry + 2, w - 4, rowH - 4], P.blue, .22 * a * kimiT);
      g.rect([x + 2, ry + 2, w - 4, rowH - 4], P.blue, 1.5, .85 * a * kimiT, false);
    }
    g.line([x, ry + rowH, x + w, ry + rowH], P.axis, .8, .35 * a);

    // Marker icon: green check for M4 OW-SOTA, cobalt dot for Kimi lead
    if (owLead) {
      if (rowLit > .05) check(g, x + 12, cy + 1, 14, P.green, a * rowLit, 0);
      else g.dot(x + 19, cy, 4, P.axis, .45 * a);
    } else {
      g.dot(x + 19, cy, 5.5, P.blue, a * Math.max(.4, kimiT));
    }

    // Benchmark name (crisp dark ink, generous clearance >= 18px from right score)
    ink(g, name, x + 38, cy, 20, a, P.bg, 'left', 'anchor', owLead ? 400 : 700);

    // Score & optional candid Kimi note
    if (!owLead && note && kimiT > .05) {
      mono(g, score, x + w - 134, cy, 20, a, P.bg, 'right', 700);
      ink(g, note, x + w - 10, cy, 20, a * kimiT, P.blue, 'right', 'anchor', 700);
    } else {
      mono(g, score, x + w - 12, cy, 20, a, owLead ? P.bg : P.blue, 'right', 700);
    }
  });
}

export const table2Paper: Draw = (g, b) => {
  const f = b.frame;
  const a = ramp(f, 0, 22);

  // Warm #F2F1EC .paper() Card #3 (the ONLY .paper() card in Act 6; height = 754/890 = 84.7% <= 86%).
  g.paper([104, 102, 1712, 754], a);

  const titleA = Math.max(a * .85, ramp(f, 48, 28));
  const tallyA = ramp(f, 462, 34);
  const codingT = ramp(f, 588, 60);
  const researchT = ramp(f, 714, 54);
  const generalT = ramp(f, 864, 50);
  const chipT = ramp(f, 1020, 44);
  const financeT = ramp(f, 1152, 56);
  const kimiT = ramp(f, 1368, 48);

  // Publication Header Row (y = 142)
  ink(g, 'Table 2 · 30 项标准基准全景矩阵', 138, 146, 33, titleA, P.bg, 'left', 'anchor', 700);

  // Right-side summary badges on paper (crisp dark ink over soft tinted swatches)
  g.data([1178, 122, 306, 46], P.gold, .48 * Math.max(a * .35, tallyA));
  g.rect([1178, 122, 306, 46], P.bg, 1.6, Math.max(a * .45, tallyA), false);
  check(g, 1196, 145, 16, P.green, Math.max(a * .45, tallyA), 0);
  ink(g, '27 / 30 开源 SOTA', 1346, 145, 23, Math.max(a * .45, tallyA), P.bg, 'center', 'anchor', 700);

  g.data([1502, 122, 282, 46], P.blue, .22 * Math.max(a * .25, kimiT));
  g.rect([1502, 122, 282, 46], P.blue, 1.8, Math.max(a * .35, kimiT), false);
  g.dot(1524, 145, 5.5, P.blue, Math.max(a * .35, kimiT));
  ink(g, '3 项 Kimi 领先', 1654, 145, 22, Math.max(a * .35, kimiT), P.blue, 'center', 'anchor', 700);

  g.line([136, 180, 1784, 180], P.bg, 1.4, .45 * a);

  // ── 3-Column Publication Table Grid (x = 136..1784, each col w = 532, gutter = 26) ──
  const COL_W = 532;
  const X1 = 136;
  const X2 = X1 + COL_W + 26;
  const X3 = X2 + COL_W + 26;

  // Column 1: Agentic Coding (11 rows * 44px = 484px, y = 194..718)
  drawPaperTableBlock(g, X1, 194, COL_W, 44, 'Agentic Coding · 代码', '10 / 11', CODING_ROWS, a, codingT, kimiT);

  // Column 2 Top: Research & Systems (6 rows * 44px = 264px, y = 194..498)
  drawPaperTableBlock(g, X2, 194, COL_W, 44, 'Research & Systems · 科研', '5 / 6', RESEARCH_ROWS, a, researchT, kimiT);

  // Column 2 Bottom: Chip Engineering (2 rows * 46px = 92px, y = 540..672) + Highlight Callout
  drawPaperTableBlock(g, X2, 540, COL_W, 46, 'Chip Engineering · 芯片', '2 / 2', CHIP_ROWS, a, chipT, kimiT);
  const chipNoteA = Math.max(a * .25, chipT);
  g.rect([X2, 686, COL_W, 38], P.green, 1.4, .75 * chipNoteA, false);
  ink(g, '2/2 开源全胜 · Razavi 超越 GPT-6.2 Sol', X2 + COL_W / 2, 705, 20, chipNoteA, P.bg, 'center', 'anchor', 700);

  // Column 3 Top: Finance & Business (7 rows * 39px = 273px, y = 194..507)
  drawPaperTableBlock(g, X3, 194, COL_W, 39, 'Finance & Business · 金融', '7 / 7', FINANCE_ROWS, a, financeT, kimiT);

  // Column 3 Bottom: General Agent (4 rows * 39px = 156px, y = 532..728)
  drawPaperTableBlock(g, X3, 532, COL_W, 39, 'General Agent · 通用', '3 / 4', GENERAL_ROWS, a, generalT, kimiT);

  // ── Bottom Candid Callout Strip (y = 746..804) ──
  const candA = Math.max(a * .2, kimiT);
  g.data([136, 746, 1648, 56], P.blue, .14 * candA);
  g.rect([136, 746, 1648, 56], P.blue, 1.8, candA, false);
  ink(g, '坦诚标注 3 项 Kimi K3.1 Pro 领先：', 160, 774, 22, candA, P.blue, 'left', 'anchor', 700);
  ink(g, 'Terminal Bench 4.1 (56.6 vs 68.2)', 694, 774, 21, Math.max(candA * .4, ramp(f, 1626, 28)), P.bg, 'center', 'anchor', 700);
  ink(g, 'PMPP-Hard (85.5 vs 86.9)', 1146, 774, 21, Math.max(candA * .4, ramp(f, 1734, 28)), P.bg, 'center', 'anchor', 700);
  ink(g, 'GDPx v1.0 (5.3 vs 6.3)', 1554, 774, 21, Math.max(candA * .4, ramp(f, 1866, 28)), P.bg, 'center', 'anchor', 700);

  // Source footnote (18px, role = 'source')
  ink(g, 'MiniMax-M4 §6.5 · Table 2 (T = 1.0, top-p = 0.95, Max Effort)', 1784, 834, 18, a, P.bg, 'right', 'source');
};
