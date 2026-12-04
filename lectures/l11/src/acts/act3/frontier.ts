import {Clock, Stage, P, ink, on, through, until, mix, ease, stroke, point,
  inscriptions, type Point} from './ink';

const offices = ['MiniCPM', 'DeepSeek', 'Kimi', 'Llama 3', 'MiniMax'];
const topics = ['μP + WSD', 'LR, Batch', '384 / 8', 'NLL → Acc.', 'Attention'];
const keys = ['mini', 'deep', 'kimi', 'llama', 'minimax'];

function suspension(g: Stage, a: number, span = 1) {
  const at = (u: number): Point => [mix(829, 1091, u), 400 - 102 * Math.sin(Math.PI * u)];
  stroke(g, at, P.gold, 2.9, a, .415 * span, 0, true);
  stroke(g, u => at(1 - u), P.gold, 2.9, a, .415 * span, 0, true);
}

export function posttraining(g: Stage, b: Clock) {
  const a = on(b, 'opening'), stack = on(b, 'stack'), post = on(b, 'post');
  const top = 188, height = 476;
  g.glass([184, top, 618, height], P.cyan, a);
  g.rect([1118, top, 618, height], P.gold, 2.3, a, true);
  ink(g, 'Pretraining Stage', 493, 238, 38, a);
  for (let j = 0; j < 5; j++) {
    const yy = 318 + j * 69, p = on(b, keys[j], 30);
    // Independent reports settle onto the same pretraining rail. The reports
    // keep their quantities and do not become five interchangeable icons.
    const x = mix(281 + (j % 2) * 49, 241, p);
    const xx = x + 313;
    point(g, x - 23, yy, P.cyan, a * mix(.45, 1, p), 5.8);
    ink(g, offices[j], x, yy, 31, a * mix(.72, 1, p), 'left');
    ink(g, topics[j], xx, yy, 27, p, 'left');
  }
  g.line([218, 317, 218, 594], P.cyan, 2.4, stack, false, true);
  // Door leaves slide along their tracks. The centre becomes a passage only
  // once the student names post-training; labels sit inside the opening.
  const door = through(b, 'post', 'standardized');
  const w = mix(199, 54, door), xL = 1150, xR = 1704;
  g.glass([xL, 281, w, 346], P.gold, a);
  g.glass([xR - w, 281, w, 346], P.gold, a);
  ink(g, 'Post-Training & RL Stage', 1427, 238, 35, post);
  const inside = on(b, 'standardized');
  ink(g, 'Post-Training', 1427, 398, 38, inside);
  ink(g, 'Reinforcement Learning', 1427, 505, 30, inside);
  g.line([1427, 435, 1427, 464], P.gold, 2.3, inside, true, true);
  const ask = on(b, 'how');
  suspension(g, on(b, 'when'), through(b, 'when', 'impact'));
  ink(g, '?', 960, 258, 58, ask, 'center', P.gold, 'question');
  ink(g, 'How Does Post-Training Change Pretraining Laws?', 960, 726, 37, ask);
  inscriptions(g, b, [
    ['examined', '现有报告全锁预训练 · Reports Cover Pretraining'],
    ['post', '后训练已成标准环节 · Standardized Post-Training'],
    ['how', '后训练会改写定律吗？ · Impact on Scaling Laws?'],
  ], 187, 809);
  // The shared compositor holds this pose, retains the last caption and mounts
  // its sole timer at (960,831) on [1901,2081). This lane stays clear.
}

export function coverage(g: Stage, b: Clock) {
  const a = on(b, 'opening'), law = on(b, 'integrated');
  const panel: [number, number, number, number] = [490, 149, 940, 135];
  g.glass(panel, P.orange, a);
  ink(g, 'Major Open Research Frontier', 960, 196, 46, a);
  ink(g, 'No Unified Law Yet', 960, 251, 31, on(b, 'open'));
  g.line([203, 320, 491, 242], P.gold, 2, a, false, true, true);
  g.line([1429, 242, 1717, 320], P.gold, 2, a, false, true, true);
  const l = 211, r = 1709;
  ink(g, 'Base model', l, 384, 32, a, 'left');
  ink(g, 'Post-training', r, 384, 32, a, 'right');
  g.line([l, 432, 744, 432], P.cyan, 2, a, false, true);
  g.line([1176, 432, r, 432], P.gold, 2, a, false, true);
  g.line([763, 432, 1157, 432], P.orange, 2.6, a, false, true, true);
  const attempt = through(b, 'jointly', 'post'), change = through(b, 'changes', 'base');
  // Carry the two estimates towards one another. A change in the downstream
  // target moves its terminal and leaves an unresolved gap in the forecast.
  const leftEnd = mix(444, 875, attempt), rightEnd = mix(1500, 1045, attempt) + 64 * change;
  point(g, leftEnd, 432, P.cyan, on(b, 'jointly'), 7);
  point(g, rightEnd, 432, P.gold, on(b, 'jointly'), 7);
  ink(g, '?', 960, 378, 49, law, 'center', P.orange);
  const early = on(b, 'early'), routes = through(b, 'early', 'coverage');
  // A local lattice of possible completions: the independent paths terminate
  // at different outputs. No empirical probability or success rate is implied.
  const ys = [516, 579, 642, 705];
  const palette = [P.cyan, P.purple, P.green, P.gold] as const;
  for (let i = 0; i < 4; i++) {
    const yy = ys[i];
    g.line([246, yy, 698, yy], P.cyan, 1.5, a * .37, false, true, true);
    g.line([1235, yy, 1680, yy], P.green, 1.5, a * .37, false, true, true);
    const from: Point = [282, 610], to: Point = [648, yy];
    const curve = (u: number): Point =>
      [mix(from[0], to[0], u), mix(from[1], to[1], ease(u))];
    stroke(g, curve, palette[i], 2.8, early, routes);
    point(g, ...to, P.green, routes, 7);
  }
  const second = on(b, 'diversity'), explore = through(b, 'rl', 'explore');
  for (let i = 0; i < 2; i++) {
    const midY = 556 + 110 * i;
    stroke(g, u => [mix(1290, 1446, u), mix(611, midY, ease(u))], P.green, 3, second, second);
    point(g, 1446, midY, P.green, second, 6);
    for (let k = 0; k < 2; k++) {
      const yy = ys[2 * i + k];
      stroke(g, u => [mix(1446, 1644, u), mix(midY, yy, ease(u))], P.green, 2.7, second, explore);
      point(g, 1644, yy, P.green, explore, 6);
    }
  }
  point(g, 282, 610, P.green, a, 9);
  point(g, 1290, 611, P.green, a, 9);
  ink(g, 'Pretraining Coverage', 450, 481, 31, on(b, 'output'));
  ink(g, 'Pass@k potential', 468, 761, 29, on(b, 'coverage'));
  ink(g, 'Output Diversity', 1460, 481, 31, second);
  ink(g, 'RL exploration', 1460, 761, 29, on(b, 'rl'));
  // At the joint no shared frontier has been measured; leave the connection open.
  g.path([[723, 611], [799, 611], [841, 565]], P.green, 2, early, true, true);
  g.path([[1199, 611], [1122, 611], [1080, 565]], P.green, 2, second, true, true);
  ink(g, 'Joint scaling?', 960, 546, 29, law * until(b, 'nascent'));
  ink(g, 'Open', 960, 525, 37, on(b, 'nascent'), 'center', P.orange);
  // Leave an unmeasured contour between the two branches. The incoming
  // hyperparameter landscape can inherit its curved cross-sections.
  const contour = through(b, 'nascent', 'consensus');
  for (let j = 0; j < 3; j++) {
    stroke(g, u => [799 + 322 * u, 639 + 22 * j - (196 - 17 * j) * (u - .54) ** 2],
      j === 0 ? P.orange : P.gold, 2.1, contour, contour, 0, true);
  }
  inscriptions(g, b, [
    ['integrated', '联合缩放仍属空白 · No Integrated Law Yet'],
    ['coverage', '覆盖度与输出多样性 · Coverage & Diversity', 'center'],
    ['nascent', '前沿开放研究方向 · Nascent Frontier Topic'],
  ]);
}
