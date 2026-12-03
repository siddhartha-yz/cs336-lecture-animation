import {type Painter, type Point, type Stage, P, between, bracket, ease, envelope, mix,
  on, pointOn, sub, term, text} from './marks';

const modules = [
  {x: 421, w: 171, name: 'LayerNorm'}, {x: 638, w: 213, name: 'QKV'},
  {x: 897, w: 456, name: 'Attention + MLP'}, {x: 1399, w: 171, name: 'LayerNorm'},
];

export const sequence: Painter = (g, b) => {
  // Four seconds on this shot's own clock. The little sequence cuts already
  // introduce the vertical token dimension used by both layer diagrams.
  const chapter = 1 - ease((b.frame - 212) / 28);
  if (chapter > 0) {
    const a = b.intro(.45) * chapter;
    term(g, '第五幕', 'Act V', 287, 282, 36, a, 'left', P.gold);
    g.text('上下文与专家并行', 283, 394, 78, 'anchor', {align: 'left', a, rise: a});
    text(g, 'Context & Expert Parallelism', 288, 499, 47, P.lightCyan, a, 'left');
    for (let i = 0; i < 4; i++) {
      const x = 1233 + 27 * i, y = 269 + 74 * i;
      g.data([x, y, 280, 46], i === 3 ? P.gold : P.green, a);
    }
  }
  const a = ease((b.frame - 225) / 35);
  if (!a) return;
  const sp = on(b, 'focus'), cp = on(b, 'contrast'), norm = between(b, 'shard', 'norm');
  const gather = between(b, 'gather', 'attention'), split = between(b, 'split', 'every');
  const long = on(b, 'long'), million = on(b, 'million');
  term(g, '序列切分', 'Sequence partitions', 220, 99, 40, a);
  text(g, 's = 128K', 1680, 99, 36, P.gold, a * long * (1 - ease(million / .47)), 'right');
  text(g, 's = 1M', 1680, 99, 36, P.gold, a * ease((million - .50) / .50), 'right');
  const upper = a * (.43 + .57 * sp), lower = a * (.23 + .77 * cp);
  text(g, 'SP', 260, 311, 58, P.cyan, upper);
  text(g, 'TP = 8', 260, 380, 29, P.white, upper * on(b, 'group'));
  text(g, 'CP', 260, 591, 58, P.green, lower);
  text(g, 'C GPUs', 260, 662, 27, P.white, lower * on(b, 'context'));
  modules.forEach(({x, w, name}, m) => {
    text(g, name, x + w / 2, 193, 31, P.white, a);
    if (m === 0 || m === 3) {
      for (let r = 0; r < 8; r++) {
        const gap = mix(1, 6, norm);
        g.data([x, 245 + r * 21, w, 21 - gap], P.cyan, upper * (.48 + .52 * norm));
      }
    } else {
      // Sequence extent, measured vertically, is reassembled before the matmuls.
      g.rect([x, 245, w, 167], P.coral, 1.8, upper, true);
      const h = mix(21, 167, gather);
      g.data([x, 245 + (167 - h) / 2, w, h], P.coral, upper * .92);
    }
    for (let r = 0; r < 4; r++) {
      const gap = mix(1, 9, split);
      g.data([x, 540 + r * 47, w, 47 - gap], P.green, .19 * a + .81 * lower * on(b, 'context', 55));
    }
  });
  bracket(g, 638, 1353, 439, P.coral, upper * gather);
  text(g, 'All-Gather', 996, 474, 29, P.white, upper * gather);
  for (let r = 1; r < 4; r++) {
    const t = ease((split - (r - 1) * .08) / .84), y = 540 + r * 47 - 5;
    const tip = mix(400, 1594, t);
    g.line([400, y, tip, y], P.gold, 2, envelope(t, .12) * lower, false, true);
    g.dot(tip, y, 5, P.gold, envelope(t, .12) * lower);
  }
  g.path([[1594, 245], [1606, 245], [1606, 412], [1594, 412]], P.coral, 2, upper * gather, true);
  text(g, 's', 1640, 328, 36, P.white, upper * gather, 'left');
  g.path([[1594, 540], [1606, 540], [1606, 578], [1594, 578]], P.green, 2, lower * split, true);
  text(g, 's / C', 1630, 558, 32, P.white, lower * split, 'left');
  term(g, '全层切分', 'Full layer', 995, 785, 31, between(b, 'every', 'devices'), 'center', P.green);
};

const ports: Point[] = [[480, 201], [1440, 201], [1440, 746], [480, 746]];
const hops: Point[][] = [
  [ports[0], ports[1]], [ports[1], [1674, 201], [1674, 746], ports[2]],
  [ports[2], ports[3]], [ports[3], [246, 746], [246, 201], ports[0]],
];

function kv(g: Stage, id: number, x: number, y: number, a: number) {
  g.data([x - 24, y - 11, 21, 22], P.cyan, a);
  g.data([x + 3, y - 11, 21, 22], P.lightCyan, a);
  // Keep the name outside both wires at an elbow. These offsets vary
  // continuously with position, including the instant a packet turns.
  const dx = 102 * Math.sign(x - 960) * ease((Math.abs(x - 960) - 620) / 94);
  const dy = 52 * Math.sign(y - 473.5) * ease((Math.abs(y - 473.5) - 180) / 92.5);
  text(g, 'K' + sub(id) + '  V' + sub(id), x + dx, y + dy, 28, P.white, a);
}

export const ring: Painter = (g, b) => {
  const local = on(b, 'local'), coupled = on(b, 'coupled'), ringOn = on(b, 'ring', 62);
  const q = on(b, 'focus', 44), online = on(b, 'flash');
  const lap = between(b, 'flash', 'maxima') + between(b, 'maxima', 'send')
    + between(b, 'send', 'neighbor') + between(b, 'neighbor', 'speechEnd');
  term(g, '环状注意力', 'Ring Attention', 220, 94, 41);
  text(g, 'C = 4', 1702, 95, 36, P.cyan, 1, 'right');
  for (const path of hops) g.path(path, P.cyan, 2.5, ringOn * .73, true);
  g.line([926, 201, 970, 201], P.cyan, 3, ringOn, true);
  g.line([994, 746, 950, 746], P.cyan, 3, ringOn, true);
  g.line([1674, 446, 1674, 497], P.cyan, 3, ringOn, true);
  g.line([246, 492, 246, 441], P.cyan, 3, ringOn, true);
  ports.forEach(([x, dock], rank) => {
    const top = rank < 2, y = top ? 258 : 548, h = 137;
    g.line([x, dock, x, top ? y : y + h], P.cyan, 2, ringOn, false, true);
    g.dot(x, dock, 4, P.cyan, ringOn);
    g.glass([x - 164, y, 328, h], P.blue, .53 + .32 * on(b, 'partition', 50));
    text(g, 'GPU ' + rank, x, y + 31, 29);
    const old = 1 - ease(q / .46), query = ease((q - .43) / .57);
    text(g, 's / C', x, y + 90, 35, P.white, old);
    g.glass([x - 146, y + 55, 84, 70], P.gold, query);
    text(g, 'Q' + sub(rank), x - 104, y + 90, 29, P.white, query);
    for (let j = 0; j < 4; j++) {
      const xx = x - 25 + 37 * j;
      const step = (rank - j + 4) % 4; // block j reaches this Q on hop step
      const done = ease((lap - step) / .74);
      g.rect([xx, y + 77, 26, 26], P.cyan, 1.8, query, true);
      g.data([xx, y + 77, 26, 26], P.cyan, online * done);
    }
  });
  term(g, '词元分块', 'Token chunks', 960, 415, 38, 1 - ease(ringOn / .47), 'center');
  text(g, 'QKV  ·  MLP  ·  LayerNorm', 960, 488, 35, P.green, local * (1 - ease(coupled / .47)));
  text(g, 'Self-attention', 960, 487, 36, P.cyan, ease((coupled - .50) / .50) * (1 - ringOn));
  term(g, '驻留查询', 'Stationary Q', 960, 424, 38, ease((ringOn - .50) / .50) * (1 - online), 'center', P.gold);
  text(g, 'FlashAttention', 960, 331, 37, P.gold, online);
  text(g, 'm′ = max(m, mⱼ)', 960, 427, 38, P.white, on(b, 'maxima'));
  text(g, 'Z′ = exp(m − m′) Z + exp(mⱼ − m′) Zⱼ', 960, 495, 33, P.white, on(b, 'sums'));
  term(g, '计算通信重叠', 'Compute ∥ KV', 960, 619, 28, on(b, 'hidden'), 'center', P.green);
  for (let j = 0; j < 4; j++) {
    const count = Math.trunc(lap); // discrete identity of the sending neighbour
    const pos = pointOn(hops[(j + count) % 4], lap - count);
    kv(g, j, ...pos, on(b, 'arrange', 42));
  }
  text(g, 'Liu, Zaharia & Abbeel, 2023', 1702, 849, 21, P.white, ringOn, 'right', 'source');
};
