import {P, at, between, clamp, ease, mix, tensor, term, text, type Scene, type Stage} from './ink';

const components = [
  {name: 'MLP / QKV', weight: '24 sbh', color: P.cyan},
  {name: 'Norm / residual', weight: '10 sbh', color: P.coral},
  {name: 'Softmax / dropout', weight: '5 as²b', color: P.purple},
] as const;

// Measure lengths in s₀ b h on a common byte scale, with s₀ = 2h/a.
// Doubling s doubles the first two lengths and quadruples the softmax length.
const byteLengths = (s: number) => [24 * s, 10 * s, 10 * s * s];
const scale = 17, left = 617, top = (i: number) => 276 + 166 * i;

function byteAxis(g: Stage) {
  const y = 231;
  g.tex('s_0 = \\frac{2h}{a}', 544, y - 48, 22, 'formula', {color: P.white, a: 1, align: 'right'});
  g.tex('\\text{Bytes} / (s_0 b h)', 544, y, 25, 'formula', {color: P.white, a: 1, align: 'right'});
  g.line([left, y, left + 60 * scale, y], P.axis, 1.7, 1, true, true);
  for (const n of [0, 12, 24, 36, 48, 60]) {
    const x = left + n * scale;
    g.line([x, y - 9, x, y + 5], P.axis, 1.6);
    text(g, String(n), x, y - 41, 24);
  }
}

function byteRow(g: Stage, i: number, length: number, label: string, strength: number, guide = 0, guideAlpha = 0) {
  const y = top(i), {name, color} = components[i];
  text(g, name, 544, y + 36, 32, P.white, .72 + .28 * strength, 'right');
  g.line([left - 23, y - 11, left - 23, y + 83], P.axis, 1.6, .8);
  if (guide > 0) g.rect([left, y, guide, 72], color, 1.6, .54 * guideAlpha, true, true);
  g.data([left, y, length, 72], color, strength);
  text(g, label, left + length + 25, y + 36, 31, color, strength, 'left');
}

export const exactBytes: Scene = (g, b) => {
  const start = at(b, 'baseline'), expression = at(b, 'units');
  const stretch = between(b, 'maps', 'speechEnd'), s = 1 + stretch;
  const lengths = byteLengths(s);
  term(g, '单层激活', 'Bytes per layer', 222, 112, 41);
  text(g, 'sbh', 1691, 112, 49, P.gold, expression * (1 - at(b, 'focus')), 'right');
  g.tex('sbh\\!\\left(34 + \\frac{5as}{h}\\right)', 1691, 112, 36, 'formula', {color: P.gold, a: at(b, 'quadratic'), align: 'right', write: at(b, 'quadratic', 48)});
  byteAxis(g);
  const terms = ['s · Sequence', 'b · Microbatch', 'h · Hidden', 'a · Heads'];
  const cues = ['sequence', 'batch', 'hidden', 'heads'];
  for (const [i, name] of terms.entries()) {
    text(g, name, 364 + i * 321, 771, 28, P.white,
      start * (1 - at(b, 'projections')) * mix(.32, 1, at(b, cues[i])), 'left');
  }
  for (const [i, cue] of ['projections', 'norm', 'maps'].entries()) {
    const a = mix(.30 + .34 * at(b, 'focus'), 1, at(b, cue));
    byteRow(g, i, lengths[i] * scale, components[i].weight, a);
  }
  const x = 618, travel = 388, y = 772;
  const slider = at(b, 'norm');
  text(g, 's', x - 66, y, 36, P.white, slider, 'right');
  g.line([x, y, x + travel, y], P.axis, 2, slider, false, true);
  for (const [i, label] of ['s₀', '2s₀'].entries()) {
    g.line([x + i * travel, y + 7, x + i * travel, y + 14], P.axis, 2, slider);
    text(g, label, x + i * travel, y + 42, 26, P.white, slider);
  }
  g.dot(x + travel * stretch, y, 8, P.gold, slider);
  text(g, 'Korthikanti et al., 2022', 1690, 821, 21, P.white, at(b, 'bytes'), 'right', 'source');
};

export const floorQuestion: Scene = (g, b) => {
  const lengths = byteLengths(2).map(n => n * scale);
  const wider = between(b, 'pods', 'persist');
  const tp = at(b, 'tp'), highlighted = at(b, 'floor'), asked = at(b, 'question', 42);
  term(g, '张量并行', 'Bytes per GPU', 222, 112, 41);
  g.tex('10\\,sbh + \\frac{24\\,sbh + 5as^2 b}{T}', 1690, 112, 32, 'formula', {color: P.gold, a: tp, align: 'right', write: at(b, 'tp', 48)});
  byteAxis(g);
  for (const [i, part] of components.entries()) {
    // Each eligible term starts shrinking when it is named; both reach 1/T together.
    const compress = between(b, i === 2 ? 'attention' : 'projection', 'divisor');
    const fraction = mix(1, 1/4, compress) * mix(1, 4/64, wider);
    const eligible = i !== 1, progress = eligible ? compress : highlighted;
    const length = lengths[i] * (eligible ? fraction : 1), y = top(i) + 36;
    const a = eligible ? mix(.94, .32, highlighted) : mix(.80, 1, highlighted);
    // Retire the old measure before the new one occupies the end of the same bar.
    byteRow(g, i, length, eligible ? '' : part.weight, a, eligible ? lengths[i] : 0, ease((compress-.43)/.4));
    if (eligible) {
      text(g, part.weight, left + length + 25, y, 31, part.color, a * (1 - ease(progress / .4)), 'left');
      const label = part.weight + ' / T';
      text(g, label, left + length + 25, y, 30, part.color, ease((progress - .45) / .55), 'left');
    }
  }
  const copied = at(b, 'replica', 70);
  for (let i = 0; i < 4; i++) {
    g.data([1198 + 91 * i, 457, 70, 32], P.coral, copied);
  }
  text(g, 'LayerNorm / Dropout', 1370, 418, 25, P.white, at(b, 'focus'));
  text(g, '× T GPUs', 1370, 530, 29, P.coral, copied);
  g.tex('\\frac{10\\,sbh}{T}\\,?', 806, 752, 33, 'formula', {color: P.gold, a: asked});
  g.tex('\\Delta\\,\\text{Comm} = 0\\,?', 1114, 752, 36, 'formula', {color: P.gold, a: at(b, 'free')});
};

export const recompute: Scene = (g, b) => {
  const t = 4, attn = 5 * 4, unit = 8.2, width = 176, bottom = 684;
  const retain = at(b, 'mlp'), selective = at(b, 'focus'), subtract = between(b, 'drop', 'gone');
  const bound = at(b, 'exact');
  term(g, '选择性重算', 'Selective recomputation', 222, 112, 40);
  g.tex('T = 4 \\qquad s = \\frac{4h}{a}', 1688, 113, 28, 'formula', {color: P.white, a: 1, align: 'right'});
  const data = [[24, 10, attn], [24/t, 10, attn/t], [24/t, 10/t, attn/t], [24/t, 10/t, attn/t]];
  const names = ['Baseline', '+ TP', '+ SP', '+ FlashAttention'];
  const formulas = ['34 + \\frac{5as}{h}', '10 + \\frac{24 + 5as/h}{T}', '\\frac{34 + 5as/h}{T}', '\\frac{34}{T}'];
  g.line([228, bottom + 14, 1690, bottom + 14], P.axis, 2, 1, false, true);
  for (const [i, terms] of data.entries()) {
    const cx = 380 + i * 386;
    const appear = [1, at(b, 'tp'), at(b, 'sp'), selective][i];
    let y = bottom;
    for (const [j, n] of terms.entries()) {
      const height = n * unit;
      if (i === 3 && j === 2) {
        const remaining = height * (1 - subtract);
        if (remaining > 0) g.data([cx - width/2, y - remaining, width, remaining], P.purple, appear);
        g.rect([cx - width/2, y - height, width, height], P.gold, 2, subtract * at(b, 'quadratic'), true, true);
      } else {
        g.data([cx - width/2, y - height, width, height], components[j].color, mix(.20, 1, appear));
      }
      y -= height;
    }
    if (i === 3) {
      const keep = 34/t * unit;
      g.rect([cx - width/2, bottom - keep, width, keep], P.gold, 2, at(b, 'bound'), true);
      g.data([cx - width/2, bottom - keep, width, keep], P.gold, bound);
    }
    text(g, names[i], cx, 741, 34, P.white, mix(.45, 1, appear));
    g.tex(formulas[i], cx, 810, 24, 'formula', {color: i === 3 ? P.gold : P.white, a: i === 3 ? bound : appear});
  }
  text(g, 'Bytes / sbh', 235, 203, 27, P.white, 1, 'left');
  // The projections stay in HBM. Only the active softmax tile materializes again.
  text(g, 'MLP / QKV', 857, 238, 31, P.cyan, retain);
  tensor(g, [762, 284, 190, 88], 4, 7, P.cyan, retain);
  text(g, 'Retain', 857, 419, 28, P.white, retain);
  const tiles = at(b, 'softmax'), tileScan = between(b, 'redo', 'gone');
  text(g, 'Softmax', 1174, 238, 31, P.purple, tiles);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c <= r; c++) {
      const index = r * (r+1)/2 + c;
      const x = 1125 + 38*c, y = 280 + 36*r;
      g.rect([x, y, 31, 29], P.purple, 1.8, tiles, true);
      const active = ease(clamp(1-Math.abs(5*tileScan-index)));
      g.data([x, y, 31, 29], P.purple, tiles * mix(1, active, selective));
    }
  }
  text(g, 'Recompute', 1174, 419, 28, P.white, selective);
  g.tex('\\frac{34\\,sbh}{T}', 1504, 420, 42, 'formula', {color: P.gold, a: bound, write: at(b, 'exact', 42)});
  g.line([1504, 477, 1504, 523], P.gold, 2, bound, true, true);
};
