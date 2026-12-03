import {type Painter, type Point, type Stage, P, bracket, between, math, mix, node, on, packet, source, term} from './ink';

export const latentHeads: Painter = (g, b) => {
  const latent = between(b, 'project', 'latent'), decode = on(b, 'keys', 34);
  const pos = on(b, 'rotary', 48), savedPos = on(b, 'positionWidth', 30);
  term(g, '共享潜变量', 'Shared latent', 226, 102, 1 - on(b, 'rotary', 27));
  term(g, '位置键', 'Position key', 226, 102, on(b, 'rotary', 30, 27));
  math(g, 'DeepSeek-V2', 1708, 104, 31, 1, P.white, 'right');

  const left = 238, top = 222, pitch = 32;
  const inlet = 453, unit = 47, bank = 446, bankLeft = inlet, bankRight = inlet + unit * 8;
  // One content vector. The eight equal sections are also the scale of the RoPE strip.
  for (let i = 0; i < 32; i++) {
    const x = left + i * pitch;
    const target = inlet + (i + .5) * (unit * 8) / 32;
    g.data([x, top, 22, 45], P.cyan, .87);
    const y = mix(top + 53, bank - 13, latent);
    g.line([x + 11, top + 49, mix(x + 11, target, latent), y], P.cyan, 1.55, .58 * latent, false, true);
  }
  math(g, 'hₜ', left - 44, top + 22, 34, 1, P.white, 'right');
  for (let i = 0; i < 8; i++) {
    g.data([bankLeft + unit * i, bank, unit - 3, 41], P.purple, .91 * latent);
  }
  const bankMid = (bankLeft + bankRight) / 2;
  // The read ports are present before projection. Both are fed by the same stored vector.
  const ports = [[376, 'K'], [939, 'V']] as const;
  for (const [x, label] of ports) {
    const wire: Point[] = [[bankMid, bank + 43], [bankMid, 573], [x, 626], [x, 687]];
    g.path(wire, P.purple, 3, .82 * decode, true);
    packet(g, wire, between(b, label === 'K' ? 'keys' : 'values', 'needed'), P.gold, 1);
    packet(g, wire, between(b, 'stored', 'layer'), P.gold, .9);
    node(g, label, x - 62, 689, 124, 76, P.cyan, mix(.55, 1, decode), 36);
  }
  math(g, 'NH = 16,384', 1696, 241, 47, on(b, 'fullWidth', 14), P.white, 'right');
  math(g, '512', 1696, 446, 55, on(b, 'compressed', 16), P.purple, 'right');

  // The decoupled position key has its own route to K; V has no RoPE input.
  const positionX = bankRight + 55;
  const positionRoute: Point[] = [[positionX + unit - 2, bank + 20], [1208, bank + 20],
    [1208, 822], [376, 822], [376, 769]];
  g.path(positionRoute, P.lightCyan, 2.3, .82 * pos, true, true);
  g.data([positionX, bank, unit - 3, 41], P.lightCyan, .91 * pos);
  math(g, 'RoPE', 1158, bank - 47, 29, pos);
  packet(g, positionRoute, between(b, 'positionWidth', 'stored'), P.lightCyan);
  math(g, '+ 64', 1696, 525, 45, savedPos, P.lightCyan, 'right');
  const sum = on(b, 'sum', 16);
  // Leave a gap in the dimension bracket for the live content read below it.
  g.path([[bankLeft, 506], [bankLeft, 523], [bankMid - 14, 523]], P.gold, 2.4, sum, true);
  g.path([[bankMid + 14, 523], [positionX + unit - 3, 523], [positionX + unit - 3, 506]], P.gold, 2.4, sum, true);
  g.line([1466, 590, 1696, 590], P.gold, 2, sum, false, true);
  math(g, '= 576', 1696, 658, 76, sum, P.gold, 'right');
  math(g, 'per token, per layer', 1696, 752, 34, on(b, 'stored'), P.white, 'right');
};

function scores(g: Stage, dense: boolean, a: number, fills: number[], focus: number) {
  if (a <= 0) return;
  const left = 369, right = 1612, base = 697, top = 230;
  const y = (mmlu: number) => mix(base, top, mmlu / 60);
  const rows = dense ? [['MQA', 37.9], ['GQA', 41.2], ['MHA', 45.2]] as const :
    [['MHA', 57.5], ['MLA', 59.0]] as const;
  term(g, '同组消融', 'Within-study ablation', 226, 98, a);
  math(g, dense ? '7B dense' : 'Large MoE', 1688, 98, 36, a, P.white, 'right');
  math(g, 'MMLU (%)', left, 161, 32, a, P.white, 'left');
  g.line([left, top, left, base], P.axis, 2.2, a, false, true);
  g.line([left, base, right, base], P.axis, 2.2, a, false, true);
  for (const n of [0, 20, 40, 60]) {
    g.line([left - 10, y(n), left, y(n)], P.axis, 2, a);
    math(g, String(n), left - 33, y(n), 27, a, P.white, 'right');
  }
  rows.forEach(([name, score], i) => {
    const x = left + (right - left) * (i + .5) / rows.length;
    const ink = a * (name === 'MQA' ? mix(1, .2, focus) : 1);
    const color = name === 'MHA' ? P.cyan : name === 'MLA' ? P.gold : P.purple;
    const height = (base - y(score) - 2) * fills[i];
    g.data([x - 76, base - 2 - height, 152, height], color, .87 * ink * fills[i]);
    if (name === 'MLA') g.line([x - 96, y(score), x + 96, y(score)], P.gold, 2.5, a * focus);
    math(g, score.toFixed(1), x, y(score) - 46, 38, ink * fills[i]);
    math(g, name, x, base + 54, 37, ink);
  });
  source(g, 'DeepSeek-AI, 2024', a);
}

export const whereToSqueeze: Painter = (g, b) => {
  const dense = 1 - on(b, 'whereas', 34);
  const moe = on(b, 'whereas', 32, 35) * (1 - on(b, 'student', 32));
  scores(g, true, dense, [on(b, 'study', 36), on(b, 'grouped', 39), on(b, 'ordinary', 42)], on(b, 'ordinary', 36));
  scores(g, false, moe, [1, on(b, 'latent', 43)], on(b, 'better', 24));
  const model = on(b, 'student', 34, 33);
  if (model <= 0) return;
  term(g, '模型宽度', 'Model width', 226, 98, model);
  const whole = between(b, 'reduce', 'width') * (1 - on(b, 'squeeze', 60));
  const history = between(b, 'squeeze', 'representation');
  const left = 348, span = 980, y0 = 262;
  const width = span * mix(1, .68, whole);
  bracket(g, left, left + width, 204, P.gold, model, 15);
  math(g, 'D', left + width / 2, 152, 38, model, P.gold);
  for (let row = 0; row < 3; row++) {
    const y = y0 + row * 122;
    math(g, ['h₀', 'h₁', 'h₂'][row], left - 39, y + 24, 33, model, P.white, 'right');
    g.rect([left, y, span, 49], P.cyan, 1.5, .45 * model, true, true);
    for (let j = 0; j < 16; j++)
      g.data([left + j * width / 16, y, width / 16 - 3, 49], P.cyan, model * mix(.85, .23, history));
    if (row < 2) g.line([left + width / 2, y + 54, left + width / 2, y + 103], P.lightCyan, 2, .8 * model, true, true);
  }
  const kvY = 695, kvWidth = width * mix(1, .38, history);
  g.rect([left, kvY, span, 47], P.purple, 1.8, .52 * model, true, true);
  g.data([left, kvY, kvWidth, 47], P.purple, model * (.56 + .34 * history));
  math(g, 'KV', left - 39, kvY + 24, 33, model, P.white, 'right');
  // The papers contain no measured MMLU outcome for this control.
  math(g, 'MMLU (%)', 1536, 384, 39, model);
  g.line([1422, 486, 1650, 486], P.axis, 1.6, model * on(b, 'untested'));
};
