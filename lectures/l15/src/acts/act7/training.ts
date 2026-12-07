import {Stage, Clock, P, on, between, mix, trace, type Point} from './geometry';

export function outerLoop(g: Stage, b: Clock) {
  const open = on(b, 'open', 38);
  const repeat = on(b, 'repeat', 72);
  const orbitA = on(b, 'orbit', 38);

  const stations: readonly [string, string, string, string, string][] = [
    ['SFT', '指令微调', P.cyan, P.blue, 'sft'],
    ['DPO', '偏好优化', P.green, P.cyan, 'core'],
    ['拒绝采样', '筛选新候选', P.purple, P.magenta, 'reject'],
    ['迭代更新', '回流数据集', P.gold, P.orange, 'repeat'],
  ];

  const orbit = (angle: number, level = 0): Point => [
    960 + (570 + level * 48) * Math.sin(angle),
    468 - (245 + level * 34) * Math.cos(angle),
  ];

  const turn =
    between(b, 'sft', 'dpo') +
    between(b, 'dpo', 'reject') +
    between(b, 'reject', 'repeat') +
    on(b, 'repeat', 84);

  // Inner primary orbital track and outer Round-2 emerald spiral rail.
  for (let i = 0; i < 4; i++) {
    const phase = (i * Math.PI) / 2;
    const start = phase + (i % 2 === 0 ? 0.34 : 0.38);
    const end = phase + Math.PI / 2 - 0.38;
    const pt = (u: number) => orbit(mix(start, end, u));
    trace(g, pt, P.gold, 1, 0.72 * open, 3.2, false, 0, true);
    const a = pt(0.56);
    const z = pt(0.65);
    g.line([a[0], a[1], z[0], z[1]], P.gold, 3.2, 0.9 * open, true, false);
    trace(g, u => orbit(mix(start, end, u), 1), P.green, repeat, 0.75, 2.4, false, 0, true);
  }

  // Hero glowing pulse dot circulating around the orbit and climbing to the outer rail.
  const [cx, cy] = orbit((turn * Math.PI) / 2, on(b, 'repeat', 84));
  g.dot(cx, cy, 12, P.gold, orbitA, true, 7);
  g.dot(cx, cy, 5.5, P.white, orbitA, false);

  // Clean luminous station nodes (top gradient accent bar + subtle border, zero glass cards).
  for (let i = 0; i < 4; i++) {
    const [x, y] = orbit((i * Math.PI) / 2);
    const [title, detail, c1, c2, cue] = stations[i];
    const active = on(b, cue, 36);
    const a = 0.55 + 0.45 * active;
    g.gradRect([x - 146, y - 54, 292, 6], c1, c2, {line: c1, st: 0, a, main: true});
    g.rect([x - 146, y - 48, 292, 102], c1, 1.5, a * 0.65, true);
    g.gradRect([x - 146, y - 48, 292, 102], c1, c2, {line: c1, st: 0, a: a * 0.11, main: false});
    g.text(title, x, y - 10, 34, 'anchor', {color: P.white, a});
    g.text(detail, x, y + 32, 23, 'sample', {color: P.gloss, a});
  }

  // Center chamber: Llama 3 title + offline pairs morphing cleanly into rejection-sampled winners.
  const collect = on(b, 'generate', 52);
  const select = on(b, 'reject', 44);
  const archived = (1 - collect) * open;
  const tokens = between(b, 'open', 'scale');

  g.text('Llama 3', 960, 370, 46, 'formula', {font: 'math', color: P.white, a: on(b, 'llama', 36)});

  if (archived > 0.005) {
    for (let i = 0; i < 6; i++) {
      const reveal = Math.max(0, Math.min(1, 6 * tokens - i));
      const x = 716 + i * 44;
      g.gradRect([x, 442, 32, 14], P.green, P.cyan, {line: P.white, st: 0.7, a: archived * reveal, main: false});
      if (i < 5) {
        g.gradRect([x, 480, 32, 14], P.coral, P.orange, {line: P.white, st: 0.7, a: archived * reveal, main: false});
      }
    }
    g.bezier([994, 468], [1028, 468], [1044, 468], [1078, 468], P.gold, {
      st: 2.5,
      a: archived,
      arrow: true,
    });
    g.tex(`-\\log \\sigma(\\textcolor{${P.gold}}{m})`, 1164, 468, 29, 'formula', {color: P.white, a: archived});
    g.text('离线偏好对', 860, 540, 24, 'sample', {color: P.gloss, a: archived});
  }

  if (collect > 0.005) {
    for (let i = 0; i < 5; i++) {
      const kept = i === 1 || i === 3;
      const barA = collect * (kept ? 1 : 1 - 0.82 * select);
      const x = 774 + i * 82;
      g.gradRect([x, 444, 44, 22], kept ? P.green : P.cyan, kept ? P.cyan : P.blue, {
        line: P.white,
        st: 0.9,
        a: barA,
        main: false,
      });
      g.line([x, 484, x + 44, 484], kept ? P.green : P.axis, 2.2, barA);
    }
    g.text('高质量新候选回流下一轮', 960, 542, 25, 'sample', {color: P.green, a: select});
  }
}

export function variants(g: Stage, b: Clock) {
  const open = on(b, 'open', 40);
  const length = on(b, 'length', 42);
  const ruler = on(b, 'ruler', 44);
  const sim = on(b, 'simpo', 42);
  const remove = on(b, 'remove', 72);
  const target = on(b, 'target', 42);

  // Clean column headers & thin structural header rule.
  g.text('优化方法', 295, 114, 26, 'anchor', {color: P.gloss, a: open});
  g.text('偏好边际目标', 980, 114, 26, 'anchor', {color: P.gloss, a: open});
  g.text('参考模型显存', 1615, 114, 26, 'anchor', {color: P.gloss, a: open});
  g.line([140, 146, 1780, 146], P.axis, 1.5, 0.7 * open, false, true);

  // Helper to paint one luminous comparison lane (gradient left spine + subtle tinted lane + VRAM indicator).
  const paintLane = (
    y: number,
    name: string,
    sub: string,
    subRole: 'sample' | 'source',
    c1: string,
    c2: string,
    a: number,
  ) => {
    const h = 166;
    const mid = y + h / 2;
    g.gradRect([140, y, 8, h], c1, c2, {dir: 'y', line: c1, st: 0, a, main: true});
    g.gradRect([148, y, 1632, h], c1, c2, {dir: 'x', line: c1, st: 0, a: a * 0.08, main: true});
    g.gradRect([140, y + h - 2, 1640, 2], c1, c2, {dir: 'x', line: c1, st: 0, a: a * 0.55, main: true});
    g.line([465, y + 26, 465, y + h - 26], P.axis, 1.2, a * 0.65, false, false);
    g.line([1460, y + 26, 1460, y + h - 26], P.axis, 1.2, a * 0.65, false, false);
    g.text(name, 304, mid - 20, name.length > 10 ? 27 : 34, 'anchor', {color: P.white, a});
    g.text(sub, 304, mid + 28, 22, subRole, {color: P.gloss, a});
    return mid;
  };

  // Row 1: Standard DPO — ONE complete, unified, color-coded g.tex equation!
  const mid1 = paintLane(190, 'DPO', '标准基线', 'sample', P.purple, P.magenta, open);
  g.tex(`\\beta\\!\\left[\\textcolor{${P.green}}{h(y_w)} - \\textcolor{${P.coral}}{h(y_l)}\\right]`, 962, mid1, 38, 'formula', {color: P.white, a: open, write: open});
  for (let j = 0; j < 3; j++) {
    g.gradRect([1528 + j * 54, mid1 - 36, 38, 48], P.purple, P.magenta, {
      dir: 'y',
      line: P.white,
      st: 1,
      a: open,
      main: true,
    });
  }
  g.tex('\\pi_{\\text{ref}}', 1609, mid1 + 42, 26, 'formula', {color: P.lightCyan, a: open});

  // Row 2: Length-Norm DPO — ONE complete, unified, color-coded g.tex equation!
  const a2 = 0.24 + 0.76 * length;
  const mid2 = paintLane(416, 'Length-Norm DPO', '按长度归一化', 'sample', P.cyan, P.blue, a2);
  g.tex(`\\beta\\!\\left[\\frac{\\textcolor{${P.green}}{h(y_w)}}{\\textcolor{${P.cyan}}{|y_w|}} - \\frac{\\textcolor{${P.coral}}{h(y_l)}}{\\textcolor{${P.cyan}}{|y_l|}}\\right]`, 962, mid2, 36, 'formula', {color: P.white, a: a2});
  g.gradRect([795, mid2 + 64, 334 * ruler, 3], P.cyan, P.blue, {line: P.cyan, st: 0, a: ruler, main: false});
  for (let j = 0; j < 3; j++) {
    g.gradRect([1528 + j * 54, mid2 - 36, 38, 48], P.cyan, P.blue, {
      dir: 'y',
      line: P.white,
      st: 1,
      a: a2,
      main: true,
    });
  }
  g.tex('\\pi_{\\text{ref}}', 1609, mid2 + 42, 26, 'formula', {color: P.lightCyan, a: a2});

  // Row 3: SimPO (Meng et al., 2024) — ONE complete, unified, color-coded g.tex equation!
  const a3 = 0.24 + 0.76 * sim;
  const mid3 = paintLane(642, 'SimPO', 'Meng et al., 2024', 'source', P.green, P.cyan, a3);
  g.tex(`\\beta\\!\\left[\\frac{\\textcolor{${P.green}}{\\log \\pi_\\theta(y_w \\mid x)}}{\\textcolor{${P.cyan}}{|y_w|}} - \\frac{\\textcolor{${P.coral}}{\\log \\pi_\\theta(y_l \\mid x)}}{\\textcolor{${P.cyan}}{|y_l|}}\\right] - \\textcolor{${P.gold}}{\\gamma}`, 962, mid3, 31, 'formula', {color: P.white, a: a3});
  g.gradRect([1166, mid3 + 42, 70 * target, 3], P.gold, P.orange, {line: P.gold, st: 0, a: target, main: false});

  // Memory blocks smoothly dissolve and free up as SimPO drops pi_ref.
  const refStay = a3 * (1 - remove);
  for (let j = 0; j < 3; j++) {
    const shrink = 1 - 0.55 * remove;
    const bh = 48 * shrink;
    g.gradRect([1528 + j * 54, mid3 - bh / 2 - 12, 38, bh], P.purple, P.magenta, {
      dir: 'y',
      line: P.white,
      st: 1,
      a: refStay,
      main: false,
    });
  }
  g.tex('\\pi_{\\text{ref}}', 1609, mid3 + 42, 26, 'formula', {color: P.lightCyan, a: refStay});

  g.rect([1514, mid3 - 42, 194, 84], P.green, 1.8, remove, true, true);
  g.text('已释放显存', 1611, mid3, 25, 'anchor', {color: P.green, a: remove});
}

type Score = readonly [label: string, value: number, cue: string, c1: string, c2: string, winner?: boolean];

function scorePanel(
  g: Stage,
  b: Clock,
  x: number,
  title: string,
  accent1: string,
  accent2: string,
  base: number,
  range: number,
  entries: readonly Score[],
  panelAlpha: number,
) {
  const w = 680;
  const y0 = 690;
  const top = 300;

  // Clean top title rule (no murky glass box).
  g.gradRect([x + 30, 174, w - 60, 4], accent1, accent2, {line: accent1, st: 0, a: panelAlpha, main: true});
  g.text(title, x + w / 2, 224, 34, 'anchor', {color: P.white, a: panelAlpha});

  // Horizontal scale gridlines.
  for (let i = 0; i <= 3; i++) {
    const y = mix(y0, top, i / 3);
    g.line([x + 88, y, x + w - 24, y], i === 0 ? P.gloss : P.axis, i === 0 ? 2 : 1.1, i === 0 ? 0.9 * panelAlpha : 0.42 * panelAlpha, false, i === 0, i !== 0);
    g.text(String(base + (i * range) / 3), x + 48, y, 23, 'number', {font: 'math', color: P.gloss, a: panelAlpha});
  }

  // Luminous adjacent-hue gradient bars growing cleanly from baseline.
  const plotW = w - 124;
  entries.forEach(([label, v, cue, c1, c2, isWinner], i) => {
    const mid = x + 94 + ((i + 0.5) * plotW) / entries.length;
    const t = on(b, cue, 44);
    const fullH = ((y0 - top) * (v - base)) / range;
    const curH = fullH * t;
    const barW = entries.length === 3 ? 98 : 118;

    // Ghost target height guide.
    g.rect([mid - barW / 2, y0 - fullH, barW, fullH], c1, 1.2, 0.22 * panelAlpha, false, true);
    if (curH > 1) {
      g.gradRect([mid - barW / 2, y0 - curH, barW, curH], c1, c2, {
        dir: 'y',
        line: P.white,
        st: 1.4,
        a: (0.25 + 0.75 * t) * panelAlpha,
        main: true,
      });
    }
    g.text(v.toFixed(1), mid, y0 - fullH - 30, 32, 'number', {
      font: 'math',
      color: isWinner ? P.gold : P.white,
      a: (0.35 + 0.65 * t) * panelAlpha,
    });
    if (isWinner) {
      g.dot(mid, y0 - fullH - 64, 6.5, P.gold, t * panelAlpha, false, 6);
    }
    g.text(label, mid, 738, 24, 'anchor', {color: P.white, a: panelAlpha});
  });
}

export function ranking(g: Stage, b: Clock) {
  const split = on(b, 'split', 38);
  const ivison = on(b, 'ivison', 36);
  const tulu = on(b, 'tulu', 36);
  const tuned = on(b, 'tuned', 40);

  g.text('Allen AI 内部两组评测', 960, 108, 28, 'anchor', {color: P.gloss, a: 0.45 + 0.55 * split});

  scorePanel(
    g,
    b,
    160,
    'Ivison et al., 2024',
    P.blue,
    P.cyan,
    60,
    3,
    [
      ['DPO', 61.0, 'dpo', P.cyan, P.blue],
      ['PPO', 62.2, 'ppo', P.blue, P.purple],
      ['PPO (Large RM)', 62.8, 'large', P.green, P.cyan, true],
    ],
    0.55 + 0.45 * ivison,
  );

  scorePanel(
    g,
    b,
    1080,
    'Tülu 3',
    P.cyan,
    P.green,
    55,
    3,
    [
      ['PPO', 55.5, 'ppoRight', P.blue, P.purple],
      ['DPO-norm', 57.3, 'norm', P.green, P.cyan, true],
    ],
    0.45 + 0.55 * tulu,
  );

  // Double hairline split showing independent benchmark scales (no cross-table comparison).
  const divA = 0.4 + 0.6 * split;
  g.line([953, 174, 953, 760], P.gloss, 1.8, divA, false, true);
  g.line([967, 174, 967, 760], P.gloss, 1.8, divA, false, true);

  g.text('仅限表内对比，胜负取决于训练配方', 960, 824, 28, 'anchor', {
    color: P.gold,
    a: 0.35 + 0.65 * Math.max(on(b, 'recipe', 38), tuned),
  });
}
