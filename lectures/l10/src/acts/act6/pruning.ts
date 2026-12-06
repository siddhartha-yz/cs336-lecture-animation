import {Clock, Stage, P, anchor, before, between, ease, glass, ink, mix, on, pin, signal,
  tile, trace, wire, type Point} from './apparatus';

function scissors(g: Stage, x: number, y: number, close: number, a: number) {
  const angle = mix(.50, .13, close);
  for (const sign of [-1, 1]) {
    const dx = Math.cos(angle), dy = sign * Math.sin(angle);
    trace(g, t => [x - 30 * dx + 10 * Math.cos(2 * Math.PI * t), y - 30 * dy + 9 * Math.sin(2 * Math.PI * t)], P.gold, a, 1, 2.7);
    g.line([x - 20 * dx, y - 20 * dy, x + 47 * dx, y + 47 * dy], P.gold, 3, a, false, true);
  }
  pin(g, x, y, P.gold, a, 4);
}

export function pruneAndHeal(g: Stage, b: Clock) {
  const score = on(b, 'score'), cut = on(b, 'cut', 55), broken = on(b, 'broken', 38);
  const heal = on(b, 'heal'), repair = between(b, 'recover', 'compute');
  anchor(g, '15B 剪枝瘦身 8B · Structured Prune: 15B → 8B', 216, 116, 32,
    on(b, 'fifteen') * before(b, 'distill'));
  ink(g, 'Score & prune', 216, 179, 36, on(b, 'prune'));
  ink(g, '15B', 877, 177, 50, on(b, 'fifteen') * before(b, 'eight'), 'right', P.lightCyan);
  ink(g, '15B → 8B', 877, 177, 44, on(b, 'eight'), 'right', P.gold);
  const groups = [
    {name: 'Hidden units', n: 12, pitch: 38, cue: 'units', low: [1, 4, 7, 8, 11]},
    {name: 'Attention heads', n: 6, pitch: 76, cue: 'heads', low: [1, 4]},
    {name: 'Layers', n: 4, pitch: 114, cue: 'layers', low: [2]},
  ];
  groups.forEach(({name, n, pitch, cue, low}, j) => {
    const y = 257 + 136 * j, view = on(b, cue);
    ink(g, name, 216, y + 25, 26);
    for (let i = 0; i < n; i++) {
      const x = 441 + i * pitch, drop = low.includes(i);
      const fill = drop ? 1 - cut : 1;
      g.rect([x, y, pitch - 7, 53], drop ? P.gloss : P.cyan, 1.35, drop ? mix(.52, .37, cut) : .42, true, drop);
      tile(g, [x + 3, y + 3, pitch - 13, 47], drop ? P.blue : P.cyan, fill);
      if (j === 1) {
        for (let h = 0; h < 3; h++) g.line([x + 13, y + 14 + h * 12, x + pitch - 20, y + 14 + h * 12], P.white, 1.3, fill);
      }
      if (j === 2) {
        for (let h = 1; h <= 4; h++) g.line([x + 17 + 16 * h, y + 9, x + 17 + 16 * h, y + 44], P.white, 1.3, fill);
      }
      const scoreWidth = (pitch - 7) * (drop ? .22 : .77 + .14 * (i % 2));
      tile(g, [x, y + 67, scoreWidth, 8], drop ? P.coral : P.green, score * view);
    }
  });
  const cal = on(b, 'calibration');
  ink(g, 'Calibration set', 216, 687, 25, cal);
  const calPath: Point[] = [[660, 688], [857, 688], [857, 652]];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) tile(g, [435 + 40 * i, 678 + 8 * j, 29 - 4 * ((i + j) % 3), 5], P.green, cal);
  }
  wire(g, calPath, P.green, cal, 1.7, true);
  signal(g, calPath, between(b, 'calibration', 'cut'), P.green, cal);
  const slide = between(b, 'cut', 'eight');
  scissors(g, mix(433, 890, slide), 636, Math.sin(Math.PI * slide) ** 2, on(b, 'calibration') * before(b, 'heal'));
  anchor(g, '剪除低分头与整层 · Drop Units, Heads & Layers', 216, 753, 29, on(b, 'layers'));

  const x = 1011, end = 1695, refY = 291, lowY = 493;
  ink(g, 'Accuracy', x, 177, 38);
  g.line([x, 543, end, 543], P.axis, 1.8, 1, true, true);
  g.line([x, 543, x, 222], P.axis, 1.8, 1, true, true);
  ink(g, '15B reference', end, refY - 42, 25, on(b, 'fifteen'), 'right');
  g.line([x + 16, refY, end, refY], P.lightCyan, 1.8, .78, false, true, true);
  const dropX = x + 231, startX = x + 38;
  g.line([startX, refY, dropX - 45, refY], P.cyan, 3.7, 1, false, true);
  trace(g, t => [mix(dropX - 45, dropX, t), mix(refY, lowY, ease(t))], P.coral, broken, broken, 4);
  pin(g, dropX, lowY, P.coral, broken, 7);
  const recovery = (t: number): Point => [mix(dropX + 1, end - 22, t), lowY - (lowY - refY - 10) * (1 - (1 - t) ** 3)];
  trace(g, recovery, P.green, repair, repair, 4);
  pin(g, ...recovery(repair), P.green, repair, 7);
  ink(g, 'Broken Frankenstein', x, 590, 26, broken * before(b, 'compute'), 'left', P.coral);
  // A narrow repair stream and the teacher both feed the surviving 8B structure.
  glass(g, [x, 647, 166, 82], P.cyan, mix(.42 * on(b, 'distillIntro'), 1, heal));
  ink(g, 'Teacher', x + 83, 688, 29, heal, 'center');
  const route: Point[] = [[x + 183, 688], [end - 228, 688]];
  wire(g, route, P.green, heal, 2.3, true);
  signal(g, route, (b.frame - b.row.cues.heal) % 118 / 118, P.green, heal);
  ink(g, 'Post-train & distill', 1320, 642, 24, on(b, 'distill'), 'center');
  glass(g, [end - 206, 647, 206, 82], P.green, heal);
  ink(g, 'Student 8B', end - 103, 688, 28, heal, 'center');
  anchor(g, '少量蒸馏快速疗伤 · Cheap Distillation Healing', end, 788, 28, on(b, 'distill'), 'right');
  ink(g, 'Muralidharan et al., 2024 · NVIDIA', end, 852, 18, on(b, 'author'), 'right', P.white, 'source');
}

const prompts = [648, 809, 970, 1131];
function constantTrace(g: Stage, shown: number, run: number, y: number, a: number) {
  const last = mix(prompts[0], prompts[3], run);
  g.line([prompts[0], y, last, y], P.gold, 4, shown, false, true);
  for (let i = 0; i < prompts.length; i++) {
    const x = prompts[i], lit = shown * ease((run * 3 - i + .15) / .15);
    pin(g, x, y, P.gold, lit * a, 8);
  }
}

export function constantQuestion(g: Stage, b: Clock) {
  const dead = on(b, 'dead'), high = on(b, 'hundred'), scan = between(b, 'hundred', 'rule');
  anchor(g, '近零死神经元可删 · Near-Zero Dead Units', 216, 130, 30, dead * before(b, 'ask'));
  const x = 220, cy = 500;
  ink(g, 'Dead unit', x, 246, 34, on(b, 'score'));
  g.line([x, cy, 456, cy], P.axis, 2, 1, false, true);
  g.line([x, cy + 54, x, 287], P.axis, 1.7, 1, true, true);
  trace(g, u => [x + 10 + 218 * u, cy - 4 - 3 * Math.sin(u * Math.PI * 7)], P.cyan, 1, 1, 2.8);
  ink(g, '≈ 0', 342, 560, 40, dead, 'center', P.lightCyan);
  const crossX = 440;
  g.line([crossX - 14, cy - 16, crossX + 14, cy + 16], P.coral, 3.7, dead);
  g.line([crossX - 14, cy + 16, crossX + 14, cy - 16], P.coral, 3.7, dead);
  ink(g, 'Magnitude', x, 671, 25, on(b, 'magnitude'));
  g.rect([x, 712, 234, 22], P.cyan, 1.6, .68, true);
  tile(g, [x, 712, mix(118, 5, dead), 22], P.cyan);

  anchor(g, '恒定输出 100 反例 · Constant Output ≡ 100', 604, 199, 29, high);
  ink(g, 'One neuron', 604, 268, 31, on(b, 'neuron'));
  const base = 577, top = 361, readPrompts = on(b, 'prompts', 44);
  g.line([602, base, 1182, base], P.axis, 1.8, 1, true, true);
  g.line([602, base, 602, 307], P.axis, 1.8, 1, true, true);
  for (let i = 0; i <= 4; i++) {
    const yy = mix(base, top, i / 4);
    g.line([595, yy, 609, yy], P.white, 1.4, .8);
  }
  ink(g, '0', 569, base, 24, 1, 'right');
  ink(g, '100', 569, top, 28, high, 'right', P.gold);
  prompts.forEach((px, i) => {
    g.line([px, base + 1, px, base + 12], P.axis, 1.5);
    g.line([px, base - 6, px, mix(base - 6, top + 14, readPrompts)], P.axis, 1.3, .55 * readPrompts, false, false, true);
    ink(g, 'Prompt ' + (i + 1), px, 626, 23, on(b, 'calibrate'), 'center');
  });
  constantTrace(g, on(b, 'constant'), scan, top, 1);
  glass(g, [662, 678, 451, 74], P.gold, high);
  ink(g, 'Output ≡ 100.0', 887.5, 715, 35, high, 'center');

  const calibration = before(b, 'example') * on(b, 'score');
  ink(g, 'Calibration set', 1243, 258, 35, calibration);
  ink(g, 'Activation magnitude', 1243, 332, 27, calibration);
  const gateX = 1449;
  for (let i = 0; i < 4; i++) {
    const y = 405 + i * 59, length = [332, 27, 268, 14][i];
    const reveal = on(b, 'calibrate', 55);
    g.rect([1243, y, 452, 24], P.blue, 1.4, calibration, true);
    tile(g, [1243, y, length * reveal, 24], i % 2 ? P.blue : P.cyan, calibration);
  }
  g.line([gateX, 379, gateX, 623], P.gold, 2.2, calibration * on(b, 'magnitude'), false, true, true);
  const ask = on(b, 'ask'), card = on(b, 'example');
  glass(g, [1242, 274, 453, 374], P.gold, card);
  ink(g, '?', 1468.5, 345, 79, card, 'center', P.gold);
  const question = ['Does always outputting', 'one hundred really mean',
    'that neuron carries useful', 'information we must keep', 'as a full unit?'];
  question.forEach((line, i) => ink(g, line, 1468.5, 418 + 45 * i, 27, ask, 'center', P.white, 'question'));
  anchor(g, '高幅度必有信息量？ · Does 100 Mean Useful?', 1695, 720, 26, on(b, 'useful'), 'right');
  // story.ts freezes this pose and places its only timer at (960,831) after speech.
}

export function foldBias(g: Stage, b: Clock) {
  const mean = on(b, 'mean'), variance = on(b, 'variance'), fold = between(b, 'fold', 'bias');
  anchor(g, '高均值零方差无信息 · High Mean, Zero Variance', 218, 116, 31, mean * before(b, 'fold'));
  // The same four samples and the same horizontal 100 line carry across the question.
  const cy = mix(361, 277, on(b, 'neuron', 64));
  for (let i = 0; i < 4; i++) {
    g.line([prompts[i], cy + 15, prompts[i], cy + 35], P.gold, 1.5);
    ink(g, '100', prompts[i], cy + 70, 25, on(b, 'hundred'), 'center');
  }
  glass(g, [218, 208, 300, 112], P.gold);
  g.tex('\\mu = 100', 368, 264, 38, 'formula', {a: mean, color: P.white});
  glass(g, [1281, 208, 414, 112], P.green);
  g.tex('\\sigma^2 = 0', 1488, 264, 40, 'formula', {a: variance, color: P.white});
  ink(g, 'No input discrimination', 1695, 366, 26, on(b, 'distinguish'), 'right');
  const inspect = between(b, 'inspect', 'fold');
  signal(g, [[prompts[0], cy], [prompts[3], cy]], inspect, P.white, before(b, 'fold'), 10);
  const del = on(b, 'delete'), zero = on(b, 'zero', 42), broken = on(b, 'break');
  anchor(g, '粗暴归零会毁掉下游 · Blind Deletion Breaks Math', 218, 451, 27, del);
  ink(g, 'Set to 0', 222, 518, 32, del, 'left', P.coral);
  ink(g, 'Expected output', 799, 518, 24, on(b, 'downstream'), 'right');
  const base = [112, 169, 100], term = [247, 165, 225];
  for (let r = 0; r < 3; r++) {
    const y = 579 + r * 65, x = 228;
    tile(g, [x, y, base[r], 31], P.cyan);
    tile(g, [x + base[r], y, term[r] * (1 - zero), 31], P.gold);
    g.rect([x + base[r], y, term[r], 31], P.coral, 2.1, zero, true, true);
    const expected = x + base[r] + term[r];
    g.line([expected, y + 15, 790, y + 15], P.axis, 1.4, .8, false, true, true);
    const cx = 810;
    g.line([cx - 8, y + 7, cx + 8, y + 23], P.coral, 2.7, broken);
    g.line([cx - 8, y + 23, cx + 8, y + 7], P.coral, 2.7, broken);
  }

  anchor(g, '常数吸收进下游偏置 · Fold Constant Into Bias', 1695, 451, 29, on(b, 'fold'), 'right');
  ink(g, 'b', 1004, 520, 33, before(b, 'bias'), 'left', P.lightCyan);
  ink(g, 'b′', 1004, 520, 33, on(b, 'bias'), 'left', P.green);
  ink(g, '100 wₒᵤₜ', 1378, 520, 33, before(b, 'eliminate'), 'left', P.gold);
  const sealed = on(b, 'bias', 38);
  for (let r = 0; r < 3; r++) {
    const y = 579 + r * 65, x = 1006, seam = x + base[r], endpoint = seam + term[r];
    tile(g, [x, y, base[r], 31], P.cyan, 1 - sealed);
    tile(g, [mix(1390, seam, fold), y, term[r], 31], P.gold, 1 - sealed);
    tile(g, [x, y, base[r] + term[r], 31], P.green, sealed);
    g.line([seam, y + 2, seam, y + 29], P.white, 1.5, sealed);
    g.line([endpoint, y + 45, 1690, y + 45], P.axis, 1.4, .9, false, true, true);
    pin(g, endpoint, y + 45, P.green, sealed);
    wire(g, [[1660, y + 9], [1669, y + 19], [1689, y - 3]], P.green, sealed, 3.2);
  }
  ink(g, 'b′ = b + 100 wₒᵤₜ', 1010, 802, 40, on(b, 'bias'), 'left', P.green);
  ink(g, 'y′ = y', 1695, 802, 36, on(b, 'eliminate'), 'right', P.white);
  pin(g, 1500, 802, P.green, on(b, 'math', 14), 6);
  // Only the constant trace belongs to both poses. Let the held question clear
  // before new instruments can be projected through the words of the question.
  const entering = ease((b.frame - 25) / 25);
  if (entering < 1) for (const m of g.items) m.a *= entering;
  constantTrace(g, 1, 1, cy, 1);
}
