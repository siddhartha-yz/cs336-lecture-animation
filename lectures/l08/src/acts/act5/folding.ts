import {type Painter, type Stage, P, between, ease, mix, on, source, term, text} from './marks';

type Layers = {heads: number; experts: number; uniform: number; warning: number; scan: number};
function layers(g: Stage, {heads, experts, uniform, warning, scan}: Layers, a: number) {
  if (a <= 0) return;
  const x = 404, w = 820;
  text(g, 'Attention', x - 58, 313, 31, P.white, a, 'right');
  text(g, 'Q / K / V', x - 58, 365, 25, P.cyan, a, 'right');
  text(g, 'MoE', x - 58, 572, 38, P.white, a, 'right');
  text(g, 'FFN', x - 58, 628, 28, P.green, a, 'right');
  g.rect([x - 11, 257, w + 22, 152], P.cyan, 2, a, true);
  for (let h = 0; h < 8; h++) {
    const gap = mix(1, 12, heads);
    const xx = x + h * w / 8 + gap / 2;
    for (let r = 0; r < 3; r++) {
      const light = .82 + .18 * Math.cos((scan - h / 8) * 2 * Math.PI);
      g.data([xx, 268 + 45 * r, w / 8 - gap, 39], P.cyan, a * light);
    }
  }
  const bladeY = mix(199, 236, heads);
  g.line([x - 8, bladeY, x + w + 8, bladeY], P.gold, 3, a * heads, false, true);
  for (let h = 1; h < 8; h++) {
    const xx = x + h * w / 8;
    g.line([xx, bladeY, xx, mix(bladeY, 404, heads)], P.gold, 2, a * heads);
  }
  g.rect([x - 11, 517, w + 22, 176], P.green, 2, a, true);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 32; c++) {
    const gap = mix(.7, 5.8, experts);
    const xx = x + w * c / 32 + gap / 2, yy = 529 + r * 82;
    g.data([xx, yy, w / 32 - gap, mix(79, 68, experts)], P.green, a * .95);
  }
  // Inspect the rightmost FFN of the first row. The gold comb cuts a full
  // attention group above; applying that same degree *inside* this FFN is the conflict.
  const lastX = x + w * 31 / 32;
  g.rect([lastX - 2, 524, w / 32 + 4, 78], P.coral, 3.3, a * warning, true);
  g.line([x + w + 22, 563, 1387, 563], P.coral, 2, a * warning, true, true);
  text(g, 'E₃₁', 1540, 478, 32, P.white, a * experts);
  g.rect([1413, 528, 258, 148], P.green, 1.7, a * experts, true, true);
  for (let i = 0; i < 8; i++) {
    const gap = mix(0, 11, warning);
    const box: [number, number, number, number] =
      [1421 + i * 30 + gap / 2, 538, 30 - gap, 128];
    g.data(box, P.green, a * experts * (1 - warning));
    g.data(box, P.coral, a * warning);
  }
  text(g, 'TP = 8', 1540, 309, 42, P.gold, a * heads);
  term(g, '统一切分', 'Uniform TP', 1540, 375, 28, a * uniform, 'center');
  text(g, 'EP = 64', x + w / 2, 754, 34, P.green, a * experts);
}

export const question: Painter = (g, b) => {
  term(g, '不对称子层', 'Asymmetric sublayers', 218, 96, 40);
  const warn = between(b, 'ask', 'uniform');
  layers(g, {heads: .65 * between(b, 'high', 'focus') + .35 * between(b, 'focus', 'projection'),
    experts: between(b, 'moe', 'experts'),
    uniform: on(b, 'uniform'), warning: warn,
    scan: between(b, 'conflict', 'moe') + between(b, 'replace', 'dense') + between(b, 'high', 'experts')}, 1);
};

export const folding: Painter = (g, b) => {
  const elapsed = b.frame - b.row.cues.older;
  const model = 1 - ease(elapsed / 36), mesh = ease((elapsed - 24) / 44);
  const modern = on(b, 'fold', 62), ep = between(b, 'independent', 'wide');
  const oldTitle = 1 - on(b, 'modern');
  term(g, '不对称子层', 'Asymmetric sublayers', 218, 96, 40, oldTitle);
  term(g, '解耦并行折叠', 'Parallel folding', 218, 96, 40, on(b, 'fold', 46));
  const focus = between(b, 'dense', 'high');
  layers(g, {heads: 1, experts: 1, uniform: 1 - .65 * focus,
    warning: 1 - .72 * focus * (1 - between(b, 'experts', 'slivers')),
    scan: 2 + between(b, 'dense', 'experts') + between(b, 'experts', 'older')}, model);
  if (!mesh) return;
  text(g, '64 GPUs', 1698, 97, 37, P.white, mesh, 'right');
  const x = 262, dx = mix(99, 94, ep), pitch = mix(70, 64, ep);
  const firstY = 473 - 3.5 * pitch - 26, lastY = firstY + 7 * pitch;
  // At fixed TP rank, the DP replicas run down a column. This is the
  // historical bound on expert groups; a TP communication group runs across.
  for (let c = 0; c < 8; c++) {
    g.rect([x + c * dx - 6, firstY - 9, 90, lastY - firstY + 70], P.orange, 2,
      mesh * on(b, 'lock') * (1 - modern) * (c ? .33 : 1), true, true);
  }
  for (let r = 0; r < 8; r++) {
    const yy = firstY + r * pitch;
    const group = [x - 12, yy - 7, 7 * dx + 102, 66] as const;
    const rowInk = .36 + .64 * ease(8 * between(b, 'attention', 'replica') - r);
    g.rect([...group], P.cyan, 2.3, mesh * modern * (1 - ep) * rowInk, true);
    for (let c = 0; c < 8; c++) {
      const box: [number, number, number, number] = [x + c * dx, yy - 4, 78, 60];
      g.glass(box, P.cyan, mesh * (1 - ep));
      g.glass(box, P.gold, mesh * ep);
      text(g, String(8 * r + c), box[0] + 39, yy + 26, 23, P.white, mesh);
    }
  }
  g.rect([x - 15, firstY - 15, 7 * dx + 108, lastY - firstY + 82], P.gold, 3, mesh * ep, true);
  const sidebar = 1201;
  term(g, '注意力', 'Attention', sidebar, 240, 32, mesh, 'left', P.cyan);
  text(g, 'TP = 8     DP = 8', sidebar, 313, 36, P.white, mesh, 'left');
  for (let h = 0; h < 8; h++) g.data([sidebar + h * 55, 369, 45, 56], P.cyan, mesh);
  term(g, '专家层', 'MoE', sidebar, 502, 32, mesh, 'left', P.gold);
  text(g, 'EP ⊆ DP', sidebar, 575, 38, P.coral, mesh * (1 - modern), 'left');
  text(g, 'EP = 64', sidebar, 575, 36, P.white, mesh * ep, 'left');
  text(g, 'TP = 1', sidebar + 217, 575, 36, P.white, mesh * on(b, 'unit', 24), 'left');
  const width = 432, gap = mix(15, 0, ep);
  for (let i = 0; i < 8; i++) {
    const xx = sidebar + i * width / 8;
    g.data([xx + gap / 2, 633, width / 8 - gap, 80], P.coral, mesh * (1 - ease(ep / .73)));
  }
  g.glass([sidebar, 633, width, 80], P.green, mesh * ease((ep - .57) / .43));
  text(g, 'Whole FFN', sidebar + width / 2, 673, 33, P.white, mesh * ease((ep - .74) / .26));
  source(g, 'NVIDIA Megatron-Core', modern);
};
