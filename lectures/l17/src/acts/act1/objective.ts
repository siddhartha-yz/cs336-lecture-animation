import {mix} from '../../stage';
import {arrow, caption, ellipse, formula, heading, palette as P, trace} from './geometry';
import type {Painter} from './geometry';

export const symmetricLoss: Painter = (g, b) => {
  const unit = b.fade('unit', 1.1), scale = b.fade('scale'), mean = b.fade('mean');
  heading(g, ['余弦缩放 · Cosine Logits', '对称损失 · Symmetric Loss', '可学尺度 · Learnable Log-Scale t'],
    b.fade('target'), b.fade('logits'));
  g.paper([180, 185, 1560, 620]);
  const ink = P.bg;
  g.text('Fig. 3', 255, 245, 34, 'source', {color: ink, align: 'left'});
  g.text('Radford et al., 2021', 1675, 761, 20, 'source', {color: ink, align: 'right'});
  g.line([762, 258, 762, 715], P.axis, 1);

  // Normalize the embeddings along their original rays. The angle is unchanged.
  const x = 466, y = 486, radius = 124;
  ellipse(g, x, y, radius, radius, P.axis, .74, 1.5);
  g.line([254, y, 682, y], P.axis, 1.5);
  g.line([x, 304, x, 667], P.axis, 1.5);
  const vectors = b.fade('matrices');
  for (const [label, angle, length, color] of [
    ['Iᵢ', -.98, 181, P.blue], ['Tⱼ', -.24, 193, P.purple],
  ] as const) {
    const r = mix(length, radius, unit);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    arrow(g, [x, y], [x + dx*r, y + dy*r], color, vectors);
    formula(g, label, x + dx*(r+43), y + dy*(r+43), 30, vectors, ink);
  }
  trace(g, t => [x+51*Math.cos(-.98+.74*t), y+51*Math.sin(-.98+.74*t)],
    P.blue, 3, b.fade('cosine'));
  formula(g, 'N × d', 460, 729, 32, vectors, ink);

  const line = (value: string, y: number, alpha: number) =>
    g.text(value, 837, y, 37, 'formula', {color: ink, a: alpha, align: 'left', font: 'math'});
  line('I, T = normalize(I), normalize(T)', 280, .24 + .76*unit);
  line('Sᵢⱼ = exp(t) · cos(Iᵢ, Tⱼ)', 367, .24 + .76*scale);
  line('yᵢ = i', 449, .24 + .76*b.fade('target'));
  line('CE_row = CE(S, y)', 526, .24 + .76*b.fade('rows'));
  line('CE_col = CE(Sᵀ, y)', 599, .24 + .76*b.fade('columns'));
  line('L = (CE_row + CE_col) / 2', 694, .24 + .76*mean);
  // The final annotation points back to the pre-softmax scores.
  g.line([837, 405, 1122, 405], P.blue, 3, b.fade('logits'));
  formula(g, 'softmax(S)', 1486, 367, 34, b.fade('probabilities'), ink);
};

export const pairOrigins: Painter = (g, b) => {
  const open = b.fade('open'), closed = 1 - .65*open;
  heading(g, ['私有语料 · OpenAI CLIP', '开源复现 · OpenCLIP & LAION-5B', '自举过滤 · CLIP-Filtered Data'],
    open, b.fade('bootstrap'));
  const queries = b.fade('queries'), cap = b.fade('cap'), collected = b.fade('collected');
  formula(g, 'OpenAI CLIP', 410, 229, 39, closed);
  formula(g, '≈ 500,000', 410, 330, 52, queries*closed);
  caption(g, '查询', 410, 407, 28, queries*closed);
  arrow(g, [593, 330], [751, 330], P.cyan, queries*closed);
  g.glass([780, 275, 303, 110], P.cyan, (.26+.74*cap)*closed);
  formula(g, '≤ 20,000', 932, 330, 45, cap*closed);
  caption(g, '每条上限', 932, 431, 28, cap*closed);
  caption(g, '不可相乘', 932, 484, 26, b.fade('limit')*closed, P.gold);
  arrow(g, [1112, 330], [1250, 330], P.cyan, collected*closed);
  formula(g, '400M', 1413, 330, 64, collected*closed);
  caption(g, '图文对', 1413, 429, 28, collected*closed);

  const lock = b.fade('locked', .8);
  const lockX = 1597, lockY = 340;
  trace(g, t => [lockX-18*Math.cos(Math.PI*t), lockY-16-24*Math.sin(Math.PI*t)], P.coral, 4, lock);
  g.glass([lockX-32, lockY-16, 64, 51], P.coral, lock);
  g.dot(lockX, lockY+7, 5, P.white, lock, true);
  caption(g, '未公开', lockX, 429, 26, lock);

  // Two separate rails keep the public filtering path out of the private corpus.
  g.line([245, 551, 1675, 551], P.axis, 1.5, .75, false, true);
  const filter = b.fade('filter'), corpus = b.fade('laion');
  const nodes = [
    {x: 367, name: 'Web', active: b.fade('bootstrap'), color: P.cyan},
    {x: 738, name: 'CLIP', active: filter, color: P.gold},
    {x: 1110, name: 'LAION-5B', active: corpus, color: P.green},
    {x: 1499, name: 'OpenCLIP', active: open, color: P.green},
  ];
  nodes.forEach(({x, name, active, color}, i) => {
    g.glass([x-124, 622, 248, 104], color, .25+.75*active);
    formula(g, name, x, 674, 37, .23+.77*active);
    if (i+1 < nodes.length) arrow(g, [x+147, 674], [nodes[i+1].x-148, 674], color,
      .19+.81*(i===2 ? corpus : filter));
  });
  caption(g, '过滤', 738, 786, 30, filter);
  formula(g, '≈ 5B', 1110, 786, 34, corpus, P.green);
  caption(g, '开放代码', 1499, 786, 30, b.fade('public'));
};
