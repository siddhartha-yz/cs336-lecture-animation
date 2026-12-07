// Scenes 1–2 · Refined 3B1B Cinema 30-Benchmark Proportional Strip & Clean Archival Warm .paper() Card #3 (Table 2).
import {
  P, braceH, checkMark, clamp, col, gradBar, gradPair, ink, lin, mix, mono, ramp, surround, tex,
  type Draw, type Ink, type Stage,
} from './kit';

// ── Scene 1 · eval_setup_30_benchmarks (frames = 2667, stableFrames = [1239, 2267]) ──
type DomainSpan = readonly [
  en: string,
  zh: string,
  count: number,
  color: Ink,
  topGrad: Ink,
  botGrad: Ink,
  startIdx: number,
  startF: number,
];
const DOMAIN_SPANS: readonly DomainSpan[] = [
  ['Coding', '代码', 11, P.cyan, P.lightCyan, P.blue, 0, 264],
  ['Research', '科研', 6, P.lightCyan, P.lightCyan, P.cyan, 11, 336],
  ['Agent', '通用', 4, P.green, P.green, P.blue, 17, 408],
  ['Chip', '芯片', 2, P.purple, P.magenta, P.purple, 21, 462],
  ['Finance', '金融', 7, P.gold, P.gold, P.orange, 23, 510],
];

// The 3 human-vote blind arenas among the 30 benchmarks:
// Code Arena (#8), DesignArena (#9) in Coding, and Agent Arena (#17) in General Agent.
const ARENA_INDICES: readonly number[] = [8, 9, 17];

const OPEN_MODELS: readonly [name: string, startF: number, hero: boolean][] = [
  ['MiniMax-M4', 1476, true],
  ['Kimi K3.1 Pro', 1524, false],
  ['DS-V4.1-Flash-1017', 1644, false],
  ['GLM-5.3', 1866, false],
];

const PROP_MODELS: readonly [name: string, color: Ink, startF: number][] = [
  ['Claude Fable 5.2', P.purple, 2190],
  ['Claude Opus 5.5', P.magenta, 2298],
  ['GPT-6.2 Sol', P.blue, 2400],
  ['Gemini 4 Neon', P.cyan, 2532],
];

export const evalSetup: Draw = (g, b) => {
  const f = b.frame;
  const intro = ramp(f, 0, 28);
  g.camera(mix(1, 1.008, lin(f, 0, b.row.frames)), 0, 0, [960, 445]);

  // Subtle quiet citation (no pill, no box)
  ink(g, '§6.5, Table 2', 1740, 82, 18, 0.42 * intro, P.gloss, 'right', 'source');

  // ── Floating Centered Domain Sum Equation on Pure Black (finishes at 300 << stableFrame 1239) ──
  const sumW = ramp(f, 252, 48);
  const eq =
    `${col(P.cyan, '11')} + ${col(P.lightCyan, '6')} + ${col(P.green, '4')} + ` +
    `${col(P.purple, '2')} + ${col(P.gold, '7')} = ${col(P.white, '30')}`;
  tex(g, eq, 960, 92, 42, {a: Math.max(0.001, sumW), write: sumW});

  // ── Hero Proportional 5-Color Strip of 30 Matte Unit Blocks (p1_14.png aesthetic) ──
  const stripX = 180;
  const stripY = 204;
  const blockW = 52; // 30 * 52 = 1560px (x = 180..1740)
  const blockH = 74;
  const arenaA = ramp(f, 600, 36);

  // Subtle top callout for the 3 blind arenas
  if (arenaA > 0.004) {
    ink(g, '3 Human-Vote Blind Arenas · 3 项盲测竞技场', 734, 154, 21, arenaA, P.gold, 'center', 'anchor', 400);
  }

  // Spotlight dimming on the strip when lineup takes focus after f = 1320
  const stripDim = mix(1, 0.56, ramp(f, 1340, 40));

  for (const [en, zh, count, color, topGrad, botGrad, startIdx, st] of DOMAIN_SPANS) {
    const domA = Math.max(intro * 0.25, ramp(f, st, 32));
    for (let k = 0; k < count; k++) {
      const idx = startIdx + k;
      const bx = stripX + idx * blockW;
      const cellT = ramp(f, st + k * 4, 22);
      const isArena = ARENA_INDICES.includes(idx);
      const cellA = Math.max(intro * 0.2, cellT) * (isArena ? mix(stripDim, 1, arenaA * (1 - ramp(f, 1340, 40))) : stripDim);
      // Luminous smooth adjacent-hue jewel block with crisp 1px bright border (glow = 0)
      gradBar(g, bx, stripY, blockW, blockH, topGrad, botGrad, 0.9 * cellA, {dir: 'y', outline: P.white, st: 1, main: true});

      if (isArena && arenaA > 0.01) {
        const cx = bx + blockW * 0.5;
        g.line([cx, stripY - 34, cx, stripY - 6], P.gold, 1.5, arenaA * stripDim);
        g.dot(cx, stripY - 34, 4, P.gold, arenaA * stripDim);
      }
    }

    // Clean Manim curly brace & concise bilingual domain label beneath each contiguous span
    const x0 = stripX + startIdx * blockW + 4;
    const x1 = stripX + (startIdx + count) * blockW - 4;
    const xm = (x0 + x1) * 0.5;
    braceH(g, x0, x1, stripY + blockH + 10, 1, color, 0.85 * domA * stripDim, 11);
    ink(g, `${en} ${count}`, xm, stripY + blockH + 40, 21, domA * stripDim, color, 'center', 'anchor', 700);
    ink(g, zh, xm, stripY + blockH + 68, 20, 0.8 * domA * stripDim, P.gloss, 'center', 'gloss');
  }

  // ── Floating Sampling Protocol Line directly on Pure Black (all write finishes <= 1104 << 1239) ──
  const tTemp = ramp(f, 834, 44);
  const tTopP = ramp(f, 906, 44);
  const tMax = ramp(f, 1056, 44);
  const protoY = 414;
  const protoDim = mix(1, 0.62, ramp(f, 1340, 40));

  tex(g, `T = ${col(P.gold, '1.0')}`, 550, protoY, 31, {a: tTemp * protoDim, write: tTemp});
  g.dot(745, protoY, 3, P.axis, 0.6 * tTopP * protoDim);
  tex(g, `\\mathrm{top}\\text{-}p = ${col(P.cyan, '0.95')}`, 960, protoY, 31, {a: tTopP * protoDim, write: tTopP});
  g.dot(1185, protoY, 3, P.axis, 0.6 * tMax * protoDim);
  tex(g, `\\mathrm{Effort} = ${col(P.gold, '\\mathrm{Max}')}`, 1380, protoY, 31, {a: tMax * protoDim, write: tMax});

  // ── Lower Stage: Clean Two-Sided Lineup directly on Pure Black (zero outer dashboard walls!) ──
  const openStage = Math.max(intro * 0.36, ramp(f, 1356, 36));
  const propStage = Math.max(intro * 0.36, ramp(f, 2058, 36));
  const splitLineA = Math.max(openStage, propStage) * 0.45;

  // Quiet hairline vertical divider between the two lineups
  g.line([960, 502, 960, 816], P.axis, 1.2, splitLineA, false, true);

  // Left: 4 Open-Weight Models (x = 240..880)
  const openDim = mix(1, 0.45, ramp(f, 2058, 40) * (1 - ramp(f, 2560, 36)));
  ink(g, '4 Open-Weight', 240, 514, 24, openStage * openDim, P.cyan, 'left', 'anchor', 700);
  ink(g, '开源权重', 880, 514, 20, 0.82 * openStage * openDim, P.gloss, 'right', 'gloss');
  g.line([240, 540, 880, 540], P.cyan, 1.4, 0.5 * openStage * openDim, false, true);

  OPEN_MODELS.forEach(([name, st, hero], i) => {
    const ry = 588 + i * 62;
    const lit = ramp(f, st, 28);
    const ma = Math.max(openStage * 0.55, lit) * openDim;
    const [sc1, sc2] = hero ? [P.gold, P.orange] : [P.blue, P.lightCyan];
    // Crisp jewel gradient swatch square (main: true ensures stable vertical coverage on stableFrames)
    gradBar(g, 244, ry - 9, 18, 18, sc1, sc2, ma, {dir: 'x', outline: P.white, st: 1, main: true});
    ink(g, name, 284, ry, hero ? 27 : 24, ma, hero ? P.gold : P.white, 'left', 'anchor', hero ? 700 : 400);
    if (hero) {
      ink(g, '本报告模型', 876, ry, 20, ma, P.gold, 'right', 'gloss');
      surround(g, 232, ry - 22, 656, 44, P.gold, 0.85 * lit * openDim, 1.5);
    }
  });

  // Right: 4 Frontier Proprietary Models (x = 1040..1680)
  ink(g, '4 Proprietary Frontier', 1040, 514, 24, propStage, P.purple, 'left', 'anchor', 700);
  ink(g, '闭源前沿', 1680, 514, 20, 0.82 * propStage, P.gloss, 'right', 'gloss');
  g.line([1040, 540, 1680, 540], P.purple, 1.4, 0.5 * propStage, false, true);

  PROP_MODELS.forEach(([name, color, st], i) => {
    const ry = 588 + i * 62;
    const lit = ramp(f, st, 28);
    const ma = Math.max(propStage * 0.55, lit);
    const [pc1, pc2] = gradPair(color);
    gradBar(g, 1044, ry - 9, 18, 18, pc1, pc2, ma, {dir: 'x', outline: P.white, st: 1, main: true});
    ink(g, name, 1084, ry, 24, ma, P.white, 'left', 'anchor', 400);
  });
};

// ── Scene 2 · table2_27_of_30_panorama_paper (Warm #F2F1EC .paper() Card #3 · frames = 2086, stableFrames = [998, 1773]) ──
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
  ['Code Arena (WebDev)', '1,725', true],
  ['DesignArena (HTML)', '1,440', true],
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
  ['Agent Arena', '1,194', true],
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
  zh: string,
  tally: string,
  rows: readonly BenchRow[],
  a: number,
  litT: number,
  kimiT: number,
) {
  if (a <= 0.002) return;
  // Crisp textbook section header rule (English left, quiet Chinese gloss + tally right — zero middot clutter)
  g.line([x, y + 34, x + w, y + 34], P.bg, 1.8, a);
  ink(g, title, x + 4, y + 16, 21, a, P.bg, 'left', 'anchor', 700);
  ink(g, zh, x + w - 92, y + 16, 20, 0.68 * a, P.bg, 'right', 'gloss');
  mono(g, tally, x + w - 4, y + 16, 20, Math.max(0.45 * a, a * litT), P.bg, 'right', 700);

  rows.forEach(([name, score, owLead, note], idx) => {
    const ry = y + 38 + idx * rowH;
    const cy = ry + rowH * 0.5;
    const rowLit = clamp(litT * rows.length - idx * 0.65);

    if (owLead && rowLit > 0.01) {
      g.poly(
        [
          [x + 1, ry + 2],
          [x + w - 1, ry + 2],
          [x + w - 1, ry + rowH - 2],
          [x + 1, ry + rowH - 2],
        ],
        {fill: P.gold, a: a * rowLit, fillAlpha: 0.2, main: false},
      );
    } else if (!owLead && kimiT > 0.01) {
      g.poly(
        [
          [x + 1, ry + 2],
          [x + w - 1, ry + 2],
          [x + w - 1, ry + rowH - 2],
          [x + 1, ry + rowH - 2],
        ],
        {fill: P.blue, line: P.blue, st: 1.4, a: a * kimiT, fillAlpha: 0.16, main: false},
      );
    }
    g.line([x, ry + rowH, x + w, ry + rowH], P.axis, 0.75, 0.32 * a);

    // Marker: crisp green checkmark for OW-SOTA, cobalt dot for Kimi lead
    if (owLead) {
      if (rowLit > 0.05) checkMark(g, x + 10, cy + 1, 13, P.green, a, rowLit);
      else g.dot(x + 16, cy, 3.2, P.axis, 0.4 * a);
    } else {
      g.dot(x + 16, cy, 4.8, P.blue, a * Math.max(0.4, kimiT));
    }

    ink(g, name, x + 34, cy, 20, a, P.bg, 'left', 'anchor', owLead ? 400 : 700);

    if (!owLead && note && kimiT > 0.05) {
      mono(g, score, x + w - 122, cy, 20, a, P.bg, 'right', 700);
      ink(g, note, x + w - 8, cy, 20, a * kimiT, P.blue, 'right', 'anchor', 700);
    } else {
      mono(g, score, x + w - 8, cy, 20, a, owLead ? P.bg : P.blue, 'right', 700);
    }
  });
}

export const table2Paper: Draw = (g, b) => {
  const f = b.frame;
  const a = ramp(f, 0, 24);

  // Warm #F2F1EC .paper() Card #3 (sole paper card in this act; generous 62px horizontal margins!)
  g.paper([110, 96, 1700, 756], a);

  const tallyA = ramp(f, 522, 34);
  const codingT = ramp(f, 630, 58);
  const researchT = ramp(f, 762, 54);
  const generalT = ramp(f, 924, 48);
  const chipT = ramp(f, 1086, 44);
  const financeT = ramp(f, 1230, 56);
  const kimiT = ramp(f, 1494, 48);

  // Clean textbook title row inside paper margins (x = 172..1748)
  ink(g, 'Table 2 — 30-Benchmark Evaluation Panorama', 172, 146, 31, a, P.bg, 'left', 'anchor', 700);

  // Clean typographic summary on top-right (zero heavy clutter)
  const sumA = Math.max(0.35 * a, tallyA);
  checkMark(g, 1188, 146, 14, P.green, sumA, 1);
  ink(g, '27 / 30 Open-Weight SOTA', 1212, 146, 22, sumA, P.bg, 'left', 'anchor', 700);
  g.dot(1532, 146, 5, P.blue, Math.max(0.3 * a, kimiT));
  ink(g, '3 Kimi K3.1 Pro Leads', 1548, 146, 21, Math.max(0.3 * a, kimiT), P.blue, 'left', 'anchor', 700);

  g.line([172, 178, 1748, 178], P.bg, 1.4, 0.55 * a);

  // ── 3-Column Museum-Grade Publication Grid (x = 172..1748, colW = 502, gutter = 35) ──
  const COL_W = 502;
  const X1 = 172;
  const X2 = X1 + COL_W + 35;
  const X3 = X2 + COL_W + 35;

  // Column 1: Agentic Coding (11 rows * 42px = 462px, y = 196..696)
  drawPaperTableBlock(g, X1, 196, COL_W, 42, 'Agentic Coding', '代码', '10 / 11', CODING_ROWS, a, codingT, kimiT);

  // Column 2 Top: Research & Systems (6 rows * 42px = 252px, y = 196..486)
  drawPaperTableBlock(g, X2, 196, COL_W, 42, 'Research & Systems', '科研', '5 / 6', RESEARCH_ROWS, a, researchT, kimiT);

  // Column 2 Bottom: Chip Engineering (2 rows * 44px = 88px, y = 534..660)
  drawPaperTableBlock(g, X2, 534, COL_W, 44, 'Chip Engineering', '芯片', '2 / 2', CHIP_ROWS, a, chipT, kimiT);

  // Column 3 Top: Finance & Business (7 rows * 38px = 266px, y = 196..500)
  drawPaperTableBlock(g, X3, 196, COL_W, 38, 'Finance & Business', '金融', '7 / 7', FINANCE_ROWS, a, financeT, kimiT);

  // Column 3 Bottom: General Agent (4 rows * 38px = 152px, y = 534..724)
  drawPaperTableBlock(g, X3, 534, COL_W, 38, 'General Agent', '通用', '3 / 4', GENERAL_ROWS, a, generalT, kimiT);

  // ── Candid Footer Rule for the 3 Kimi Leads (y = 752..798) ──
  const candA = Math.max(0.2 * a, kimiT);
  g.line([172, 744, 1748, 744], P.blue, 1.4, 0.75 * candA);
  ink(g, '3 Kimi K3.1 Pro Leads:', 172, 774, 21, candA, P.blue, 'left', 'anchor', 700);
  ink(g, 'Terminal Bench 4.1 (56.6 vs 68.2)', 652, 774, 20, Math.max(candA * 0.4, ramp(f, 1704, 28)), P.bg, 'center', 'anchor', 700);
  ink(g, 'PMPP-Hard (85.5 vs 86.9)', 1110, 774, 20, Math.max(candA * 0.4, ramp(f, 1806, 28)), P.bg, 'center', 'anchor', 700);
  ink(g, 'GDPx v1.0 (5.3 vs 6.3)', 1554, 774, 20, Math.max(candA * 0.4, ramp(f, 1932, 28)), P.bg, 'center', 'anchor', 700);

  // Quiet right-aligned academic source citation (18px, role = 'source')
  ink(g, 'MiniMax-M4 §6.5, Table 2 (T = 1.0, top-p = 0.95, Max Effort)', 1748, 824, 18, 0.75 * a, P.bg, 'right', 'source');
};
