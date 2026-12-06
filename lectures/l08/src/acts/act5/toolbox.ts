import {type Painter, type Point, type Stage, P, between, ease, mix, on, pointOn, pulse, term, text} from './marks';

const axes = [
  {name: 'DP / FSDP', zh: '样本', en: 'Batch · 16Ψ', color: P.green},
  {name: 'PP', zh: '深度', en: 'Depth', color: P.orange},
  {name: 'TP + SP', zh: '宽度', en: 'Width · Norm', color: P.cyan},
  {name: 'CP', zh: '序列', en: 'KV ring', color: P.lightCyan},
  {name: 'EP', zh: '专家', en: 'Sparse FFN', color: P.gold},
];
const cx = (i: number) => 318 + i * 321;

// Each axis keeps its own physical operation as the five drawings move from
// the blackboard to the five unknowns of the cluster configuration.
function apparatus(g: Stage, i: number, x: number, y: number, s: number, a: number, t: number) {
  const ink = axes[i].color;
  const pt = (u: number, v: number): Point => [x + s * u, y + s * v];
  const block = (u: number, v: number, w: number, h: number, alpha = 1) =>
    g.data([...pt(u, v), w * s, h * s], ink, a * alpha);
  const wire = (u: number, v: number, U: number, V: number, alpha = 1) =>
    g.line([...pt(u, v), ...pt(U, V)], ink, 2 * s, a * alpha, false, true);
  const dot = (u: number, v: number, r: number) => g.dot(...pt(u, v), s * r, ink, a, true);
  switch (i) {
    case 0: {
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) block(-92 + 47 * c, 8 + 32 * r, 40, 24);
      for (const sign of [-1, 1]) {
        wire(24 * sign, 85, 58 * sign, 153);
        for (let j = 0; j < 4; j++) block(58 * sign - 39, 172 + 36 * j, 78, 29,
          j === (sign < 0 ? 0 : 1) ? 1 : .27);
        dot(mix(24, 58, t) * sign, mix(85, 153, t), 5);
      }
      break;
    }
    case 1: {
      for (let r = 0; r < 4; r++) {
        const u = -97 + 43 * r, v = 9 + 83 * r;
        block(u, v, 67, 48, .76 + .24 * Math.cos(2 * Math.PI * (t - r / 4)));
        if (r < 3) wire(u + 34, v + 55, u + 76, v + 77);
      }
      break;
    }
    case 2: {
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 5; r++) block(-98 + c * 52, 10 + r * 35, 41, 30);
      }
      wire(0, 202, 0, 231);
      for (let r = 0; r < 4; r++) block(-96, 246 + r * 21, 192, 15);
      break;
    }
    case 3: {
      const ring: Point[] = [[0, 28], [83, 155], [0, 283], [-83, 155], [0, 28]];
      g.path(ring.map(([u, v]) => pt(u, v)), ink, 3 * s, a, true);
      for (const [u, v] of ring.slice(0, 4)) block(u - 17, v - 17, 34, 34);
      const [u, v] = pointOn(ring, t);
      g.dot(...pt(u, v), 9 * s, P.gold, a);
      break;
    }
    case 4: {
      for (let v = 0; v < 4; v++) block(-77 + v * 42, 14, 30, 25);
      wire(-57, 50, -23, 108);
      wire(57, 50, 23, 108);
      block(-66, 119, 132, 34);
      for (let e = 0; e < 3; e++) {
        const dest = (e - 1) * 74, alpha = e === 1 ? .22 : 1;
        wire(0, 165, dest, 251, alpha);
        block(dest - 26, 266, 52, 48, alpha);
        if (e !== 1) dot(dest * t, mix(165, 251, t), 5);
      }
      break;
    }
  }
}

function bank(g: Stage, fold: number, light: number[], travel: number[]) {
  const y = mix(222, 153, fold), size = mix(1.18, .37, fold);
  axes.forEach(({name, zh, en, color}, i) => {
    const x = cx(i), a = light[i];
    apparatus(g, i, x, y, size, a, travel[i]);
    text(g, name, x, mix(653, 311, fold), 34, color, a);
    term(g, zh, en, x, 725, 26, a * (1 - ease(fold / .38)), 'center', P.white, 1);
  });
}

export const recap: Painter = (g, b) => {
  term(g, '五大并行维度', 'Five parallel axes', 218, 98, 42);
  const cues = ['data', 'pipeline', 'tensor', 'context', 'expert', 'complete'];
  const detail = ['state', 'focus', 'width', 'ring', 'sparse'];
  const ready = between(b, 'sparse', 'complete'), light: number[] = [], travel: number[] = [];
  for (let i = 0; i < 5; i++) {
    const enter = on(b, cues[i]), leave = i === 4 ? 0 : on(b, cues[i + 1]);
    const idle = .21 + .06 * on(b, 'axes');
    light.push(mix(idle + (1 - idle) * enter * (1 - .81 * leave), 1, ready));
    travel.push(.48 * between(b, cues[i], detail[i]) + .52 * between(b, detail[i], cues[i + 1]));
  }
  bank(g, 0, light, travel);
};

export const bridge: Painter = (g, b) => {
  const fold = between(b, 'axes', 'cluster'), table = on(b, 'next', 75);
  const network = ease((fold - .77) / .23), select = between(b, 'choose', 'focus');
  term(g, '五大并行维度', 'Five parallel axes', 218, 98, 42, 1 - ease(fold / .43));
  term(g, '集群拓扑', 'Cluster topology', 218, 98, 40, ease((fold - .44) / .56));
  text(g, '16,384 H100', 1697, 98, 37, P.lightCyan, network, 'right');
  bank(g, fold, axes.map(() => 1), axes.map(() => 1));
  const dials = on(b, 'cluster', 42), railY = 383;
  for (let i = 0; i < 5; i++) {
    const x = cx(i);
    g.line([x - 90, railY, x - 26, railY], axes[i].color, 2, dials, false, true);
    g.line([x + 26, railY, x + 90, railY], axes[i].color, 2, dials, false, true);
    for (const d of [-90, -45, 45, 90]) g.line([x + d, railY - 7, x + d, railY + 7], axes[i].color, 1.8, dials);
    g.glass([x - 26, railY - 31, 52, 62], axes[i].color, dials);
    text(g, '?', x, railY, 28, P.white, dials);
  }
  const nodes = [321, 584, 947], Y = mix(581, 542, network);
  const busY = Y - 59, width = 194;
  g.line([nodes[0], busY, nodes[2], busY], P.blue, 2.5, network, false, true);
  text(g, 'Fabric', nodes[0], busY - 34, 28, P.lightCyan, network, 'left');
  for (const [r, x] of nodes.entries()) {
    g.line([x, busY, x, Y], P.blue, 2.5, network, false, true);
    g.rect([x - width / 2, Y, width, 133], P.lightCyan, 2, network, true);
    const localY = Y + 66;
    g.line([x - 70, localY, x + 70, localY], P.green, 2, network, false, true);
    for (let c = 0; c < 4; c++) {
      const xx = x - 64 + 43 * c;
      for (let k = 0; k < 2; k++) {
        g.line([xx, localY, xx, localY + (k ? 24 : -24)], P.green, 1.6, network);
        g.data([xx - 16, Y + 21 + k * 67, 32, 24], P.green, network);
      }
    }
    if (r < 2) {
      const t = (between(b, 'topology', 'bandwidth') + between(b, 'bandwidth', 'degrees')
        + between(b, 'degrees', 'table')) % 1;
      g.dot(mix(x, nodes[r + 1], t), busY, 5, P.gold, network);
    }
  }
  text(g, '⋯', 765, Y + 64, 40, P.white, network);
  text(g, 'NVLink', 584, Y + 179, 29, P.green, network);
  const target = network * (1 - ease(table / .46));
  term(g, '目标模型', 'Target model', 1408, 461, 31, target, 'center');
  g.glass([1217, 513, 382, 68], P.cyan, target);
  text(g, 'Attention', 1408, 547, 31, P.white, target);
  const sparse = on(b, 'model', 72);
  for (let e = 0; e < 8; e++) {
    const gap = mix(1, 13, sparse);
    g.data([1217 + 48 * e + gap / 2, 614, 47 - gap, 65], P.green, target);
  }
  text(g, '3D / 4D', 1408, 737, 33, P.gold, target * select);
  const enter = ease((table - .36) / .64);
  const left = 1290, top = 509, rowStep = 41, colStep = 99;
  const sweep = between(b, 'table', 'playbook');
  const columns = ['HBM', 'Act.', 'Batch', 'BW'];
  columns.forEach((name, c) => text(g, name, left + c * colStep + 34, top - 36, 24, P.white, enter));
  ['DDP', 'ZeRO', 'FSDP', 'PP', 'TP + SP', 'CP / EP'].forEach((name, r) => {
    const y = top + r * rowStep;
    text(g, name, left - 27, y + 14, 23, P.white, enter, 'right');
    for (let c = 0; c < 4; c++)
      g.rect([left + c * colStep, y, 68, 28], P.lightCyan, 1.6, .75 * enter, true);
  });
  const beamY = mix(top + 14, top + 5 * rowStep + 14, sweep);
  const link: Point[] = [[1045, Y + 67], [1092, Y + 67], [1092, 772], [left, 772], [left, 746]];
  g.path(link, P.gold, 2, enter * .78, true);
  pulse(g, link, between(b, 'next', 'table'), P.gold, enter);
  g.line([left, beamY, left + 3 * colStep + 68, beamY], P.gold, 2, enter * .81);
  g.dot(left + 3 * colStep + 68, beamY, 5, P.gold, enter);
  g.tex('T_{\\text{comp}} \\ge T_{\\text{comm}}', 225, 810, 30, 'formula', {color: P.white, a: on(b, 'roof'), align: 'left'});
  term(g, '第六幕', '4D playbook', 1673, 811, 31, enter, 'right', P.gold);
};
