import {Stage, Clock, P, bead, between, caliper, cell, glass, ink, mix, on, packet,
  solid, trace, until, type Color, type Point} from './drafting';

// Each small drawing describes the operation named on its socket.
function pillar(g: Stage, x: number, y: number, i: number, a: number) {
  const c = P.lightCyan;
  switch (i) {
    case 0: // layer connections
      for (const dy of [-12, 12]) {
        g.line([x - 22, y + dy, x + 18, y], c, 1.5, a);
        bead(g, x - 22, y + dy, 4, c, a);
      }
      bead(g, x + 18, y, 5, c, a);
      break;
    case 1: // descent to a minimum
      g.path([[-23, -16], [-14, 0], [-4, 11], [5, 13], [14, 8], [23, -4]]
        .map(([dx, dy]) => [x + dx, y + dy]), c, 2, a);
      bead(g, x + 5, y + 13, 4, P.gold, a);
      break;
    case 2: // one pass and its back edge
      g.path([[x + 15, y - 11], [x - 20, y - 11], [x - 20, y + 12], [x + 20, y + 12], [x + 20, y]], c, 2, a);
      g.line([x + 20, y, x + 20, y - 10], c, 2, a, true);
      break;
    case 3: // a tiled kernel
      for (let j = 0; j < 6; j++) solid(g, [x - 22 + (j % 3) * 15, y - 13 + (j < 3 ? 0 : 15), 11, 11], c, a);
      break;
    case 4: // simultaneous rank lanes
      for (const dy of [-14, 0, 14]) {
        g.line([x - 23, y + dy, x + 23, y + dy], c, 1.5, a);
        solid(g, [x - 6, y + dy - 3, 12, 6], c, a);
      }
      break;
    case 5:
      g.path([[x - 24, y - 15], [x - 12, y - 1], [x + 1, y + 7], [x + 23, y + 11]], c, 2.5, a);
      break;
  }
}

export function behavior(g: Stage, b: Clock) {
  const data = on(b, 'missing'), streams = on(b, 'shapes'), purpose = on(b, 'define');
  ink(g, 'Stanford CS336 · Lecture 12', 218, 117, 39, until(b, 'built'), 'left');
  ink(g, '已齐工程六大拼图 · 6 Pillars Complete', 218, 117, 34,
    on(b, 'built') * until(b, 'shapes'), 'left');
  const pillars = [
    ['Architecture', 'architecture'], ['Optimizer', 'optimizer'], ['Loop', 'loop'],
    ['Kernels', 'kernels'], ['Parallelism', 'parallel'], ['Scaling & Inference', 'scaling'],
  ];
  pillars.forEach(([name, cue], i) => {
    const x = 216 + i % 3 * 309, y = i < 3 ? 179 : 296;
    const lit = i === 5 ? (on(b, cue, 19) + on(b, 'inference', 19)) / 2 : on(b, cue, 19);
    const a = mix(.52, 1, lit);
    glass(g, [x, y, 286, 83], P.blue, a);
    ink(g, name, x + 20, y + 41, i === 5 ? 22 : 28, mix(.72, 1, lit), 'left');
    pillar(g, x + (i === 5 ? 254 : 243), y + 41, i, a);
    g.line([x + 20, y + 75, x + 20 + 244 * lit, y + 75], P.lightCyan, 2, lit);
  });
  const gap = [1240, 179, 460, 200] as const;
  g.rect([...gap], P.gold, 2, mix(.45, 1, data), true, true);
  g.line([1136, 279, 1221, 279], P.gold, 2, mix(.4, 1, data), true, true);
  ink(g, 'Next Week', 1470, 233, 27, data);
  ink(g, 'Training Data', 1470, 307, 46, on(b, 'trainingData'), 'center', P.gold);

  ink(g, '训练数据塑造行为 · Data Shapes Behavior', 216, 448, 33, streams, 'left');
  for (const [i, [cue, color, tokens, result]] of ([
    ['code', P.green, ['def', 'f(x):', 'return', 'x'], 'Coding Model'],
    ['dna', P.orange, ['A', 'C', 'G', 'T'], 'No English'],
  ] as const).entries()) {
    const y = 538 + 133 * i, lit = on(b, cue), a = mix(.42, 1, lit);
    const input = i ? 'DNA' : 'Code Tokens';
    ink(g, input, 217, y, 28, a, 'left');
    tokens.forEach((token, j) => {
      const x = 405 + 128 * j;
      glass(g, [x, y - 33, 118, 66], color, a);
      ink(g, token, x + 59, y, 23, a, 'center', P.white, 'sample');
    });
    const path: Point[] = [[914, y], [1284, y]];
    g.line([914, y, 1284, y], color, 2.4, a, true, true);
    for (let j = 0; j < 3; j++) packet(g, path, ((b.frame / 157 + j / 3) % 1), color, lit);
    cell(g, [1306, y - 41, 394, 82], result, color, 34, a);
  }
  g.rect([1290, 481, 426, 249], P.gold, 2.2, purpose, true);
  ink(g, 'Evaluation', 1503, 439, 34, purpose, 'center', P.gold);
  caliper(g, 1306, 1700, 750, -18, purpose);
  ink(g, '先定评测再选数据 · Define Good Before Data', 1700, 806, 32, purpose, 'right', P.gold);
}

function star(g: Stage, x: number, y: number, a: number) {
  const points: Point[] = Array.from({length: 9}, (_, i) => {
    const angle = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 8 : 28;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });
  g.path(points, P.gold, 2.4, a, true);
  bead(g, x, y, 4, P.gold, a);
}

export function feedback(g: Stage, b: Clock) {
  const north = on(b, 'north'), engineers = on(b, 'engineering'), bridge = on(b, 'abstract');
  const modules = [['Prompts', 'prompts'], ['Model', 'model'], ['Responses', 'responses'], ['Accuracy', 'accuracy']];
  const xs = [218, 609, 1000, 1391], w = 309, y = 307, h = 132;
  modules.forEach(([name, cue], i) => {
    const x = xs[i], c = i === 3 ? P.gold : P.blue, a = mix(.52, 1, on(b, cue));
    glass(g, [x, y, w, h], c, a);
    ink(g, name, x + w / 2, y + 38, 34, a);
    if (i === 0 || i === 2) {
      g.tex(i ? 'r_1 \\; r_2 \\; \\dots \\; r_n' : 'q_1 \\; q_2 \\; \\dots \\; q_n', x + w / 2, y + 94, 26, 'formula', {color: P.white, a});
    } else if (i === 1) {
      for (let j = 0; j < 6; j++) solid(g, [x + 63 + j * 32, y + 84, 23, 20], P.lightCyan, a);
    } else ink(g, 'correct / scored', x + w / 2, y + 94, 25, on(b, cue));
    if (i < 3) g.line([x + w + 14, y + h / 2, xs[i + 1] - 14, y + h / 2], P.white, 2, a, true, true);
  });
  const loop: Point[] = [[1545, 290], [1545, 176], [1193, 176], [764, 176], [764, 285]];
  g.path(loop, P.gold, 1.5, .28, true, true);
  trace(g, loop, between(b, 'north', 'developers'), P.gold, north, 3.1);
  g.line([764, 248, 764, 285], P.gold, 2.6, on(b, 'developers'), true);
  packet(g, loop, (b.frame / 222) % 1, P.gold, engineers);
  star(g, 1193, 176, north);
  ink(g, '评测树立研发北极星 · Evaluation Sets North Stars', 1193, 101, 34,
    north * until(b, 'abstract'));
  ink(g, '指标反塑模型演进 · Metrics Shape Models', 632, 236, 29,
    on(b, 'metrics') * until(b, 'abstract'), 'right', P.gold);

  // Two separate constructs are carried through the bridge into tasks and then a scoring rule.
  const a = mix(.34, 1, bridge);
  cell(g, [218, 555, 371, 78], 'Conversation', P.purple, 32, a);
  cell(g, [218, 669, 371, 78], 'Reasoning', P.purple, 32, a);
  const fork: Point[] = [[589, 594], [656, 594], [713, 651], [798, 651]];
  const lower: Point[] = [[589, 708], [656, 708], [713, 651]];
  g.path(fork, P.purple, 2.4, a, true);
  g.path(lower, P.purple, 2.4, a, true);
  packet(g, fork, between(b, 'conversation', 'concrete'), P.purple, bridge);
  packet(g, [...lower, [798, 651]], between(b, 'reasoning', 'tasks'), P.purple, bridge);
  cell(g, [818, 593, 325, 116], 'Concrete Tasks', P.blue, 31, mix(.36, 1, on(b, 'concrete')));
  g.line([1165, 651, 1334, 651], P.gold, 2.6, a, true, true);
  cell(g, [1356, 593, 344, 116], 'Metrics', P.gold, 35, mix(.36, 1, on(b, 'scoring')));
  ink(g, '抽象期许化具体指标 · Construct → Concrete Metric', 1700, 797, 33, bridge, 'right');
}

function scaleSlot(g: Stage, x: number, y: number, label: string, i: number, c: Color, lit: number) {
  const a = mix(.43, 1, lit), base = y + 109;
  glass(g, [x, y, 374, 146], c, a);
  ink(g, label, x + 187, y + 36, 30, a);
  if (i === 0) {
    for (let j = 0; j < 5; j++) {
      const h = 13 + j * 7;
      solid(g, [x + 73 + 48 * j, base - h, 33, h], c, a);
    }
  } else if (i === 1) {
    const x0 = x + 61, x1 = x + 312, yy = y + 94;
    g.line([x0, yy, x1, yy], c, 2, a);
    for (let k = 0; k < 8; k++) g.line([x0 + k * 35, yy, x0 + k * 35, yy + 9], c, 1.5, a);
    bead(g, x0 + 61, yy, 7, c, a);
    bead(g, x1 - 32, yy, 7, c, a);
  } else if (i === 2) {
    cell(g, [x + 69, y + 67, 72, 59], 'A', c, 25, a);
    cell(g, [x + 232, y + 67, 72, 59], 'B', c, 25, a);
    ink(g, 'vs', x + 187, y + 96, 23, a);
  } else {
    g.line([x + 63, y + 96, x + 310, y + 96], c, 1.7, a, true);
    for (const dx of [81, 117, 180, 221]) solid(g, [x + dx, y + 86, 17, 20], c, a);
  }
}

export function fourSignals(g: Stage, b: Clock) {
  const goal = on(b, 'abstract'), observable = on(b, 'signal'), choices = on(b, 'should');
  ink(g, '抽象目标落真实信号 · From Desire to Signal', 960, 113, 36, goal * until(b, 'should'));
  ink(g, '四类截然不同标尺 · Index / Cost / Votes / Usage', 960, 113, 33, choices);
  const slots = [
    [218, 185, 'Benchmark Index', P.blue, 'index'], [1328, 185, 'Inference per Dollar', P.gold, 'cost'],
    [218, 551, 'Human Preference', P.purple, 'votes'], [1328, 551, 'Paid Real Usage', P.green, 'paid'],
  ] as const;
  slots.forEach(([x, y, name, c, cue], i) => {
    const left = i % 2 === 0, end = x + (left ? 374 : 0), cy = y + 73;
    const route: Point[] = [[left ? 746 : 1174, i < 2 ? 405 : 471],
      [left ? 701 : 1219, i < 2 ? 405 : 471], [left ? 646 : 1274, cy], [end, cy]];
    g.path(route, c, 1.8, .42, true);
    const lit = on(b, cue, 18);
    trace(g, route, lit, c, 1, 3);
    scaleSlot(g, x, y, name, i, c, lit);
  });
  glass(g, [746, 332, 428, 210], P.blue);
  ink(g, 'Conversation & Reasoning', 960, 385, 30, mix(.65, 1, on(b, 'converses')));
  ink(g, '?', 960, 472, 93, mix(.52, 1, observable), 'center', P.gold, 'question');
  caliper(g, 746, 1174, 297, 16, observable);
  ink(g, 'What observable signal proves a model is good?', 960, 623, 27, observable, 'center', P.white, 'question');
  ink(g, '何种证据才算好模型？ · What Counts as Good?', 960, 751, 37, on(b, 'proof'), 'center', P.gold, 'question');
  // The compositor holds this exact pose. Its timer occupies x=924..996, y=795..867.
}
