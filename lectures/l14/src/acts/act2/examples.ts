import {
  type Point, type Scene, P, between, bracket, cell, glass, head, ink, mix, numberOn,
  packet, since, solid, terms, until,
} from './ink';

export const positiveExamples: Scene = (g, b) => {
  terms(g, b, ['正例', 'Positive'], ['被引网页', 'Cited page'], 'reference');
  const handover = since(b, 'change', 54);
  const gpt = 1 - handover;
  const names = ['Wikipedia', 'WebText2', 'Books1', 'Books2'];
  const cues = ['wiki', 'web', 'books', 'books'];
  const following = ['web', 'books', 'negative', 'negative'];
  names.forEach((name, i) => {
    const y = 209 + i * 107;
    const on = since(b, cues[i], 14), focus = on * until(b, following[i], 12);
    const a = .18 + .82 * Math.max(focus, i === 0 ? handover : 0);
    cell(g, [216, y, 336, 78], name, P.blue, a, 36);
    const route: Point[] = [[552, y + 39], [616, y + 39], [751, 392], [1290, 392]];
    g.path(route, P.blue, 2, gpt * (.18 + .68 * on));
    packet(g, route, since(b, i === 1 ? 'reddit' : cues[i], 72, i === 3 ? 12 : 0), P.gold, gpt);
  });

  const negative = since(b, 'negative');
  cell(g, [216, 681, 336, 91], 'Common Crawl', P.coral, .18 + .82 * negative, 36);
  const negRoute: Point[] = [[552, 726], [739, 726], [1032, 495], [1290, 495]];
  g.path(negRoute, P.coral, 2, .18 + .70 * negative);
  packet(g, negRoute, since(b, 'crawl', 83), P.coral);

  glass(g, [1290, 316, 414, 253], P.blue);
  ink(g, '+', 1344, 392, 44, 1, P.white, 'center', 'formula');
  ink(g, '−', 1344, 495, 44, 1, P.white, 'center', 'formula');
  ink(g, 'GPT-3', 1510, 395, 49, numberOn(b, 'gpt') * until(b, 'llama'));
  ink(g, 'LLaMA', 1510, 395, 49, since(b, 'llama'));
  ink(g, 'word classifier', 1506, 486, 31, since(b, 'linear') * until(b, 'llama'));
  ink(g, 'positive pages', 1506, 486, 31, since(b, 'cited'));

  const chance = since(b, 'linear') * until(b, 'llama');
  g.line([1497, 569, 1497, 659], P.green, 2, chance, true);
  glass(g, [1322, 667, 350, 126], P.green, chance);
  ink(g, 'P(keep)', 1497, 709, 42, chance, P.white, 'center', 'formula');
  head(g, mix(1390, 1594, between(b, 'score', 'kept')), 758, chance);

  // Wikipedia's position is invariant. The bracket first follows the href,
  // then the new positive flows from the cited page to the very same + port.
  const external = since(b, 'reference');
  g.line([552, 248, 778, 248], P.gold, 2.5, external, true);
  packet(g, [[552, 248], [778, 248]], between(b, 'editor', 'outward'), P.gold);
  ink(g, 'citation', 665, 208, 27, external, P.gold);
  glass(g, [788, 187, 332, 123], P.green, external);
  ink(g, 'Cited page', 954, 248, 40, external);
  const travel = between(b, 'reference', 'cited');
  const l = mix(216, 788, travel), r = mix(552, 1120, travel), y = mix(306, 332, travel);
  g.path([[l, y - 12], [l, y], [r, y], [r, y - 12]], P.gold, 3, handover, true);
  const refRoute: Point[] = [[1120, 248], [1187, 248], [1246, 392], [1290, 392]];
  g.path(refRoute, P.green, 2.5, since(b, 'cited'));
  packet(g, refRoute, between(b, 'outward', 'example'), P.gold);
};

export const educationalCode: Scene = (g, b) => {
  terms(g, b, ['教育价值', 'Educational value'], ['教师标签', 'Teacher labels'], 'judgment');
  const py = since(b, 'python'), sample = numberOn(b, 'sample');
  glass(g, [216, 224, 399, 492], P.cyan);
  ink(g, 'The Stack', 415, 287, 52);
  g.line([252, 346, 579, 346], P.cyan, 1.5, .65);
  ink(g, '*.py', 271, 428, 42, 1, P.white, 'left', 'sample', 'mono');
  ink(g, 'Python', 550, 428, 36, py, P.white, 'right');
  ink(g, '…', 303, 559, 44, .24);
  head(g, mix(306, 508, between(b, 'examples', 'python')), 481, .92, 58);
  bracket(g, 238, 384, 355, 129, py);
  ink(g, 'Phi-1', 1704, 103, 36, since(b, 'phi'), P.lightCyan, 'right');

  const toTeacher: Point[] = [[615, 428], [666, 428], [716, 319], [762, 319]];
  const toFeatures: Point[] = [[615, 428], [666, 428], [716, 650], [762, 650]];
  g.path(toTeacher, P.cyan, 2, .25 + .75 * py);
  g.path(toFeatures, P.cyan, 2, .18 + .82 * since(b, 'features'));
  packet(g, toTeacher, between(b, 'ask', 'value'), P.gold);
  packet(g, toTeacher, between(b, 'teacher', 'judgment'), P.gold);
  packet(g, toFeatures, between(b, 'features', 'codegen'), P.cyan);

  const ask = since(b, 'ask');
  glass(g, [762, 203, 476, 268], P.blue, .18 + .82 * ask);
  ink(g, 'educational value', 1000, 262, 41, since(b, 'value'), P.white, 'center', 'sample');
  ink(g, 'basic coding concepts', 1000, 329, 34, since(b, 'basic'), P.white, 'center', 'sample');
  g.line([792, 381, 1208, 381], P.blue, 1.5, ask);
  ink(g, 'GPT-4', 797, 428, 34, since(b, 'gpt', 16), P.white, 'left');
  ink(g, '100K samples', 1205, 428, 34, sample, P.white, 'right', 'number');
  glass(g, [762, 576, 476, 147], P.cyan, .18 + .82 * since(b, 'features'));
  ink(g, 'CodeGen', 1000, 623, 43, since(b, 'codegen'));
  ink(g, 'output embedding', 1000, 683, 30, since(b, 'features'));

  const upper: Point[] = [[1238, 319], [1282, 319], [1344, 419], [1390, 419]];
  const lower: Point[] = [[1238, 650], [1282, 650], [1344, 541], [1390, 541]];
  const labels = since(b, 'judgment');
  g.path(upper, P.gold, 2.5, .18 + .82 * labels);
  g.path(lower, P.cyan, 2.5, .18 + .82 * since(b, 'features'));
  packet(g, upper, between(b, 'labels', 'forest'), P.gold);
  packet(g, lower, since(b, 'codegen', 64), P.cyan);

  const forest = since(b, 'forest');
  glass(g, [1390, 351, 314, 246], P.blue, .18 + .82 * forest);
  ink(g, 'Random forest', 1547, 407, 36, forest);
  // Three branching votes receive the labels and the embeddings at separate ports.
  for (const x of [1461, 1547, 1633]) {
    g.path([[x - 22, 537], [x, 487], [x + 22, 537]], P.lightCyan, 2.3, forest);
    solid(g, x - 4, 482, 8, 8, P.cyan, forest);
    solid(g, x - 27, 532, 9, 9, P.green, forest);
    solid(g, x + 18, 532, 9, 9, P.blue, forest);
  }
};

export const humanevalSteps: Scene = (g, b) => {
  terms(g, b, ['训练步数', 'Steps'], ['通过率', 'HumanEval'], 'reports');
  const scan = until(b, 'compare'), compare = since(b, 'compare');
  const left = [655, 1239], length = 445;
  ink(g, 'Training steps', left[0], 222, 38, .24 + .76 * compare, P.cyan, 'left');
  ink(g, 'HumanEval (%)', left[1], 222, 38, .24 + .76 * compare, P.green, 'left');
  const stepGrowth = [between(b, 'baseScore', 'baseSteps'), between(b, 'filteredScore', 'filteredSteps')];
  const scoreGrowth = [between(b, 'reports', 'baseScore'), between(b, 'subset', 'filteredScore')];

  const paired = since(b, 'compare') * until(b, 'reports');
  g.path([[201, 302], [183, 302], [183, 665], [201, 665]], P.gold, 2, paired, true);

  for (const i of [0, 1]) {
    const y = 396 + i * 217;
    glass(g, [216, y - 94, 339, 146], P.blue);
    ink(g, i ? 'Filtered' : 'The Stack', 385, y - 52, 37);
    ink(g, 'Python', 385, y + 7, 40);
    const route: Point[] = [[553, y - 20], [642, y - 20]];
    g.path(route, P.blue, 2, .3 + .7 * compare);
    head(g, mix(268, 508, between(b, 'rest', 'unseen')), y + 75, scan * (i ? .20 : 1));
    const values = [i ? '36K' : '96K', i ? '17.68%' : '12.19%'];
    const cues = [i ? 'filteredSteps' : 'baseSteps', i ? 'filteredScore' : 'baseScore'];
    const widths = [length * (i ? 36000 : 96000) / 100000, length * (i ? 17.68 : 12.19) / 20];
    for (const j of [0, 1]) {
      const x = left[j], color = j ? P.green : P.cyan;
      const u = j ? scoreGrowth[i] : stepGrowth[i];
      g.line([x, y, x + length, y], P.axis, 2, 1, false, true);
      for (let tick = 0; tick <= 4; tick++) {
        const xt = x + length * tick / 4;
        g.line([xt, y + 7, xt, y + 20], P.axis, 1.5);
      }
      ink(g, '0', x, y + 52, 26, 1, P.white, 'center', 'number');
      solid(g, x, y - 22, widths[j] * u, 22, color);
      ink(g, values[j], x + widths[j], y - 74, 43, numberOn(b, cues[j]), color, 'center', 'number');
    }
  }
  const model = since(b, 'model');
  glass(g, [630, 715, 491, 94], P.blue, .18 + .82 * model);
  ink(g, '1.3B parameters', 875, 762, 37, numberOn(b, 'parameters'), P.white, 'center', 'number');
  const higher = since(b, 'higher'), fewer = since(b, 'fewer');
  head(g, left[1] + length * 17.68 / 20, 656, higher);
  head(g, left[0] + length * .36, 656, fewer);
};

export const talkPageLabels: Scene = (g, b) => {
  terms(g, b, ['讨论页', 'Talk page'], ['粗俗用语', 'Obscenity'], 'obscene');
  ink(g, 'Jigsaw · Wikipedia', 216, 190, 32, since(b, 'jigsaw'), P.lightCyan, 'left');
  const group = since(b, 'groups'), reading = until(b, 'code');
  const focuses = [
    Math.max(since(b, 'categories', 16) * until(b, 'insult', 14),
      since(b, 'threat', 10) * until(b, 'obscene', 12)),
    since(b, 'insult', 9) * until(b, 'threat', 9),
    since(b, 'obscene', 16),
  ];
  ['threat', 'insult', 'obscene'].forEach((name, i) => {
    const y = 239 + i * 112;
    const level = .18 + .82 * focuses[i] * reading;
    cell(g, [216, y, 358, 84], name, P.blue, level, 39);
    head(g, 395, y + 92, focuses[i] * until(b, 'groups'), 65);
  });
  const branches: Point[][] = [
    [[574, 505], [738, 505], [927, 301], [1108, 301]],
    [[574, 505], [738, 505], [927, 508], [1108, 508]],
  ];
  branches.forEach((route, i) => {
    const on = since(b, i ? 'nsfw' : 'hate');
    g.path(route, P.blue, 2.5, .18 + .82 * group * reading, true);
    packet(g, route, since(b, i ? 'nsfw' : 'hate', 56), P.gold);
    const y = i ? 438 : 231;
    glass(g, [1108, y, 596, 144], P.blue, .18 + .82 * on * reading);
    const text = on * (.18 + .82 * reading);
    ink(g, i ? 'NSFW classifier' : 'hate classifier', 1160, y + 40, 38, text, P.white, 'left');
    ink(g, i ? 'train +  {obscene}' : 'train +  {unlabeled, obscene}', 1160, y + 99,
      32, text, P.white, 'left', 'formula');
  });
  ink(g, 'Dolma · fastText', 1704, 177, 32, since(b, 'dolma') * reading, P.lightCyan, 'right');

  const sample = since(b, 'code'), taxonomy = since(b, 'talk') * until(b, 'code');
  glass(g, [216, 651, 1488, 141], P.blue, .18 + .82 * Math.max(taxonomy, sample));
  ink(g, '{toxic, severe_toxic, obscene, threat, insult, identity_hate}',
    960, 718, 31, taxonomy, P.white, 'center', 'sample', 'mono');
  const fixed = sample * (1 - .82 * between(b, 'negative', 'exchange'));
  ink(g, 'I', 685, 710, 51, fixed, P.white, 'center', 'sample');
  ink(g, 'love', 766, 710, 51, sample * until(b, 'hateWord', 12), P.white, 'center', 'sample');
  ink(g, 'hate', 766, 710, 51, since(b, 'hateWord', 12), P.white, 'center', 'sample');
  ink(g, 'strawberries', 1005, 710, 51, fixed, P.white, 'center', 'sample');
  head(g, 766, 759, since(b, 'love'), 96);
};
