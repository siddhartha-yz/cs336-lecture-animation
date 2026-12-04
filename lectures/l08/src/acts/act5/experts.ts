import {type Painter, type Point, P, between, bracket, ease, mix, on, pulse,
  source, sub, term, text} from './marks';

const tokenColors = [P.cyan, P.gold, P.purple, P.lightCyan];
const destinations = [1, 3, 0, 2];
const expertSlots = [0, 1, 1, 0];
const gpuX = (rank: number) => 366 + 396 * rank;

export const placement: Painter = (g, b) => {
  const router = on(b, 'router'), experts = between(b, 'dense', 'focus');
  const whole = on(b, 'whole', 60), more = on(b, 'bandwidth', 75);
  const activate = on(b, 'activations', 45);
  term(g, '专家并行', 'Expert parallelism', 220, 96, 41);
  text(g, 'MoE', 1702, 94, 41, P.green, 1, 'right');
  const travel = between(b, 'routed', 'device') + between(b, 'device', 'bandwidth')
    + between(b, 'bandwidth', 'params') + between(b, 'params', 'speechEnd');
  g.glass([678, 232, 564, 76], P.blue, .4 + .6 * router);
  term(g, '路由', 'Top-k router', 960, 270, 33, .4 + .6 * router, 'center', P.white, 1);
  for (let t = 0; t < 4; t++) {
    const inlet = 759 + t * 134, rank = destinations[t], dock = gpuX(rank) - 84 + 168 * expertSlots[t];
    text(g, 'x' + sub(t), inlet, 152, 25, tokenColors[t], on(b, 'sparse'));
    for (let d = 0; d < 4; d++) g.data([inlet - 38 + d * 20, 188, 15, 17], tokenColors[t], .86);
    g.line([inlet, 208, inlet, 231], tokenColors[t], 2, router, true, true);
    const wire: Point[] = [[inlet, 309], [inlet, 331 + t * 16], [dock, 404], [dock, 436]];
    g.path(wire, tokenColors[t], 2.4, router * .81, true);
    const port: Point = [dock, 567 - 47 * more];
    g.line([dock, 437, ...port], tokenColors[t], 2.2, whole * .82, false, true);
    const u = (travel + t * .16) % 1;
    pulse(g, [...wire, port], u, tokenColors[t], whole);
  }
  for (let r = 0; r < 4; r++) {
    const cx = gpuX(r), x = cx - 154;
    g.rect([x, 447, 308, 310], P.lightCyan, 2, .78, true);
    text(g, 'GPU ' + r, cx, 480, 31);
    const old = 1 - ease(experts / .49);
    g.glass([x + 25, 558, 258, 84], P.green, old);
    text(g, 'FFN', cx, 600, 35, P.white, old);
    const token = destinations.indexOf(r);
    for (let e = 0; e < 4; e++) {
      const row = Math.trunc(e / 2), xx = x + 23 + e % 2 * 140;
      // Open the second pair in each bank as the signed captions enumerate
      // E1..E4 on GPU 0 and E5..E8 on GPU 1.
      const yy = 567 - 47 * more + 91 * row;
      const a = ease((experts - .39) / .61) * (row ? more : 1);
      g.glass([xx, yy, 122, 68], P.green, a);
      if (e === expertSlots[token]) {
        const u = (travel + token * .16) % 1;
        const arrived = ease((u - .78) / .13) * ease((1 - u) / .07);
        g.rect([xx, yy, 122, 68], tokenColors[token], 3.5, a * whole * arrived);
      }
      text(g, 'E' + sub(r * 4 + e + 1), xx + 61, yy + 34, 32, P.white, a);
    }
    const color = tokenColors[token];
    for (let c = 0; c < 6; c++) {
      g.data([x + 62 + 32 * c, 713, 24, 15], color, activate * ease((activate * 8 - c) / 2));
    }
  }
  term(g, '整座专家', 'Whole FFNs', 218, 821, 29, whole, 'left', P.green);
  text(g, 'x₀ → E₅', 960, 822, 32, P.cyan, on(b, 'weights'));
  text(g, 'W  +  X', 1706, 822, 32, P.white, activate, 'right');
};

export const matrix: Painter = (g, b) => {
  const narrow = on(b, 'focus', 82);
  const split = .32 * between(b, 'cut', 'eight') + .68 * between(b, 'eight', 'skinny');
  const starve = on(b, 'starve', 60), keep = on(b, 'whole', 62), sparse = on(b, 'sparse');
  term(g, '专家矩阵', 'Expert weights', 220, 99, 42);
  source(g, 'NVIDIA Megatron-Core', on(b, 'prefer'));
  for (const [side, cx] of [559, 1300].entries()) {
    const ep = side === 1, color = ep ? P.green : P.coral;
    const w = mix(51, 34, narrow), gap = ep ? 2 : mix(2, 19, split);
    const left = cx - (8 * w + 7 * gap) / 2;
    text(g, ep ? 'MoE  /  EP = 8' : 'MoE  /  TP = 8', cx, 192, 39, color,
      .45 + .55 * on(b, ep ? 'expert' : 'tensor'));
    for (let c = 0; c < 8; c++) {
      const xx = left + c * (w + gap);
      for (let r = 0; r < 6; r++) {
        const active = ep ? .69 + .31 * keep : 1 - (c ? .52 : 0) * starve;
        g.data([xx, 269 + r * 39, w, 36], color, active);
      }
    }
    const measured = ep ? 8 * w + 7 * gap : mix(8 * w + 7 * gap, w, split);
    bracket(g, left, left + measured, 536, color);
    if (ep) text(g, 'dₑ', cx, 578, 33);
    else {
      text(g, 'dₑ', cx, 578, 33, P.white, 1 - ease(split / .42));
      text(g, 'dₑ / 8', left + w / 2, 578, 33, P.white, ease((split - .48) / .52));
    }
    text(g, 'Tensor Cores', cx, 656, 30, P.white, .32 + .68 * on(b, 'intensity'));
    for (let lane = 0; lane < 8; lane++) {
      const xx = cx - 178 + lane * 45;
      const ink = ep || !lane ? 1 : 1 - starve;
      g.rect([xx, 698, 38, 62], color, 1.8, .45, true);
      for (let tile = 0; tile < 3; tile++)
        g.data([xx + 5, 705 + tile * 17, 28, 12], color, ink * (.3 + .7 * on(b, 'intensity')));
    }
    if (ep) {
      const entry: Point[] = [[1697, 386], [cx + (cx - left) + 21, 386]];
      g.line([...entry[0], ...entry[1]], P.cyan, 2, sparse, true, true);
      const t = between(b, 'sparse', 'token') + between(b, 'token', 'target') + between(b, 'target', 'speechEnd');
      for (let i = 0; i < 3; i++) pulse(g, entry, (t + i / 3) % 1, P.cyan, sparse, 6);
      text(g, 'xᵢ', 1650, 340, 30, P.cyan, sparse);
    }
  }
};
