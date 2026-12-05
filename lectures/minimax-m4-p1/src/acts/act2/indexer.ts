// The same 16 index heads run through projection, pooling and block selection.
import {Clock, Stage, P, arrow, at, between, brace, hash, ink, mix, off, on, ramp, type XY} from './kit';

export function indexHeads(g:Stage, b:Clock) {
  const f = b.frame, start = ramp(f, 0, 30);
  ink(g, '主干查询头 · 128 Main Queries', 388, 312, 28, start, P.cyan);
  ink(g, '共享选块集合 · A_i', 388, 806, 26, on(b, 'share'), P.gold);
  ink(g, '索引查询头 · H_I = 16', 940, 312, 28, on(b, 'h16'), P.purple);
  const eq = on(b, 'eq3');
  ink(g, 'Eq 3 · 索引投影 · Index Projection', 960, 155, 30, eq);
  ink(g, '[q^I_(1,i) ; … ; q^I_(16,i)] = RoPE(Norm(W^IQ x^I_i))', 575, 226, 28, eq, P.purple, 'center', 'formula');
  ink(g, 'k^I_j = RoPE(Norm(W^IK x^I_j))', 1450, 226, 28, on(b, 'single'), P.lightCyan, 'center', 'formula');

  // Each row is a disjoint group of 8 main heads, paired with its own index head.
  for (let h = 0; h < 16; h++) {
    const y = 376+25*h;
    const group = ramp(f, at(b, 'map')+h*4, 32);
    for (let j = 0; j < 8; j++) {
      const x = 205+j*49, a = ramp(f, at(b, 'q128')+h*1.4+j*.7, 25);
      g.data([x, y-6, 30, 12], h%2 ? P.lightCyan : P.cyan, a*.87);
    }
    arrow(g, 600, y, 870, y, h%2 ? P.lightCyan : P.purple, 1.6, group, group);
    const head = ramp(f, at(b, 'h16')+h*2, 30);
    g.data([895, y-7, 88, 14], P.purple, head*.9);
    g.line([985, y, 1318, 565], P.purple, 1.4, .55*on(b, 'single'));
  }
  ink(g, '8 : 1 分组 · Grouped Heads', 946, 806, 26, on(b, 'eight'), P.purple);
  g.data([1320, 540, 380, 50], P.lightCyan, .86*on(b, 'single'));
  g.data([1320, 540, 190, 50], P.orange, .9*on(b, 'rope'));
  ink(g, '1 个索引键头 · Shared Index Key', 1510, 476, 26, on(b, 'single'), P.lightCyan);
  brace(g, 1320, 1510, 609, 14, P.orange, on(b, 'd64'));
  ink(g, 'RoPE · 64', 1415, 665, 24, on(b, 'd64'), P.orange);
  ink(g, '头维 · d_I = 128', 1510, 744, 26, on(b, 'd128'), P.white);
  ink(g, '多元检索模式 · Diverse Retrieval Patterns', 1510, 806, 22, on(b, 'diverse'), P.gloss);
}

export function poolKeys(g:Stage, b:Clock) {
  const f = b.frame, start = ramp(f, 0, 30), reduction = between(b, 'cuts', 'x4');
  // Both meters measure index work for the identical block of source tokens.
  for (const [i, label] of ['索引算力 · Index Compute', '索引缓存 · Index Cache'].entries()) {
    const x = 220+870*i;
    ink(g, label, x, 180, 26, start, P.white, 'left');
    g.rect([x, 225, 610, 28], P.axis, 2, start, true);
    g.data([x, 225, mix(610, 152.5, reduction), 28], P.purple, .88*start);
    ink(g, '1/4', x+640, 238, 24, on(b, 'x4'), P.gold, 'left', 'number');
  }
  ink(g, '1M 词元 · 逐词元扫描 · Quadratic Scan', 960, 320, 28, on(b, 'million')*off(b, 'eq4'), P.gloss);
  ink(g, 'Eq 4 · 同文档内池化 · Within-Document Pooling', 960, 320, 30, on(b, 'eq4'));
  const sweep = between(b, 'learned', 'x4');
  const centres = [385, 770, 1155, 1540];
  for (const [w, cx] of centres.entries()) {
    const window = ramp(f, at(b, 'window')+w*6, 24);
    const logits = Array.from({length:4}, (_, j) => 3*hash(w+1, j+5));
    const exp = logits.map(v => Math.exp(v)), sum = exp.reduce((a, v) => a+v, 0);
    for (let j = 0; j < 4; j++) {
      const x = cx+(j-1.5)*66;
      g.data([x-22, 459, 44, 54], P.lightCyan, .86*ramp(f, at(b, 'scoring')+4*w+j, 24));
      const a = on(b, 'pooled'), weight = exp[j]/sum;
      g.line([x, 530, cx, 618], P.green, 1.5+6*weight, a*mix(.45, .95, on(b, 'softmax')));
    }
    g.rect([cx-146, 440, 292, 92], P.axis, 1.5, window, true, true);
    g.data([cx-48, 620, 96, 36], P.green, .9*on(b, 'rep'));
  }
  // A single learned vector visits the windows; the input keys stay in place.
  const scanX = mix(centres[0], centres[3], sweep);
  ink(g, 'q', scanX, 396, 32, on(b, 'qhat'), P.gold, 'center', 'formula');
  const marker:XY[] = [[scanX-12, 365], [scanX, 357], [scanX+12, 365]];
  g.path(marker, P.gold, 3, on(b, 'learned'));
  ink(g, 'w_j = softmax_(j∈W)(q · k^I_j)', 585, 718, 30, on(b, 'softmax'), P.gold, 'center', 'formula');
  ink(g, 'q ∈ ℝ¹²⁸ · 每层可学习查询', 585, 793, 24, on(b, 'learned'), P.gold);
  ink(g, 'K_W = Σ_(j∈W) w_j k^I_j', 1390, 718, 30, on(b, 'rep'), P.green, 'center', 'formula');
  ink(g, '主干保留原始 KV · Uncompressed Main KV', 1390, 793, 25, on(b, 'main'), P.cyan);
}

const blockDots = Array.from({length:16}, (_, block) =>
  Array.from({length:16}, (_, head) =>
    Array.from({length:4}, (_, window) => hash(head+2+block*16, window+9))));
const candidateScores = blockDots.map(dots => Math.max(...dots.flat()));
const topCandidates = candidateScores.map((score, block) => ({score, block}))
  .sort((a, b) => b.score-a.score).slice(0, 3).map(({block}) => block);
const sampleBlock = topCandidates[0];

// Columns are heads, rows are compressed windows. Marginal maxima are computed
// from the displayed dot products, so both reductions select the same entry.
export function scoreBlocks(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 30), training = on(b, 'training');
  ink(g, 'Eq 5 · 推理打分 · Inference', 530, 168, 32, intro);
  ink(g, 's_b = max_h max_(W∈b) (q^I_h · K_W) / √d_I', 530, 233, 29, on(b, 'eq5'), P.purple, 'center', 'formula');
  ink(g, '16 个头 × 4 个窗 · Scaled Dot Products', 530, 310, 25, on(b, 'scores'), P.gloss);
  const best:number[] = [];
  for (let h = 0; h < 16; h++) {
    const scores = blockDots[sampleBlock][h];
    const max = Math.max(...scores);
    best.push(max);
    const x = 186+h*44;
    for (const [w, score] of scores.entries()) {
      const a = ramp(f, at(b, 'cand')+h*2+w, 25);
      g.data([x, 366+w*31, 35, 22], score === max ? P.purple : P.blue, (.32+.6*score)*a);
    }
    g.data([x, 550-42*max, 35, 42*max], P.purple, .86*on(b, 'max'));
  }
  const bestHead = best.indexOf(Math.max(...best));
  g.rect([184+bestHead*44, 500, 39, 54], P.gold, 2.5, on(b, 'windows'), true);
  ink(g, 'TopK_b · 首块与局部块常驻', 530, 616, 26, on(b, 'topk'));
  for (let i = 0; i < 16; i++) {
    const x = 186+i*44, selected = topCandidates.includes(i);
    g.rect([x, 666, 35, 37], P.axis, 1.5, on(b, 'topk'), true);
    if (selected) g.data([x, 666, 35, 37], P.purple, .85*on(b, 'topk'));
    if (i === 0 || i >= 14) g.data([x, 666, 35, 37], P.gold, .9*on(b, i === 0 ? 'sink' : 'local'));
  }
  ink(g, '× exp()', 320, 790, 30, on(b, 'zero'), P.coral);
  ink(g, '0 指数运算 · Exp-Free', 665, 790, 26, on(b, 'exps'), P.white);
  g.line([970, 170, 970, 824], P.axis, 1.5, training);
  ink(g, '训练对齐 · Training', 1398, 168, 32, training);
  ink(g, '8 个主干查询头 · Mean Attention', 1398, 253, 26, training, P.cyan);
  // A normalized target distribution over the selected tokens.
  const target = [1, 2, 5, 3, 6, 4, 2, 1], initial = [3, 4, 2, 2, 2, 3, 5, 3];
  for (let j = 0; j < target.length; j++) {
    const x = 1160+j*61, h = 18*target[j];
    g.data([x, 435-h, 41, h], P.cyan, .88*training);
    const fitted = 18*mix(initial[j], target[j], between(b, 'aligning', 'heads'));
    g.data([x, 724-fitted, 41, fitted], P.purple, .88*on(b, 'kl'));
  }
  g.line([1080, 475, 1720, 475], P.white, 2, on(b, 'detach'), false, false, true);
  ink(g, '主干梯度断开 · Stop-Grad', 1398, 522, 24, on(b, 'detach'), P.gloss);
  arrow(g, 1700, 570, 1700, 710, P.purple, 3, on(b, 'kl'), on(b, 'kl'));
  ink(g, 'KL 对齐 · Index Head', 1398, 790, 27, on(b, 'kl'), P.purple);
}
