import {P, before, bracket, cell, chip, ease, ink, mix, on, span, term, trace, under,
  type Point, type Scene, type Stage} from './ink';

const occupations = [
  ['护士','Nurse','nurse'], ['地产经纪','Real estate agent','estate'], ['影视剪辑师','Film editor','editor'],
] as const;
function occupation(g: Stage, i: number, y: number, a: number) {
  g.glass([1147,y-35,432,70],P.blue,a);
  ink(g,occupations[i][0],1234,y,27,a);
  ink(g,occupations[i][1],1446,y,29,a);
}

export const nineSectors: Scene = (g, b) => {
  const survey = on(b, 'survey', 40), people = on(b, 'people', 42);
  // Act 6 leaves its setting-of-use line at (1019,446) → (1618,446).
  const unfold = on(b, 'work', 74);
  const edge = mix(446, 710, unfold);
  g.path([[1019, 446], [1019, edge], [1618, edge], [1618, 446]], P.gold, 3, 1, true);
  bracket(g, [1019, 225, 599, 485], .22+.78*unfold, 23);
  term(g, '生态效度', 'Ecological validity', 280, 155, before(b, 'survey'));
  term(g, '行业任务', 'GDPval', 280, 155, survey);
  ink(g, '实际工作', 1058, 263, 35, 1, P.white, 'left');

  const sources = before(b, 'use', 32);
  for (const [i, [value, cue]] of [['Exam', 'exam'], ['Arena prompts', 'arena']].entries()) {
    const y = 347 + 163 * i, focus = on(b, cue);
    const a = sources * (.18 + .82 * focus) * (1 - .82 * (i ? on(b, 'mix') : on(b, 'arena')));
    cell(g, [284, y-43, 296, 86], value, a, 39);
    g.path([[604, y], [739, y], [842, 446]], P.blue, 2, a, true, true);
    trace(g, [[605, y], [739, y], [841, 446]], focus, P.cyan, a, 2.5, true);
  }
  g.line([846, 446, 992, 446], P.gold, 2.3, sources * (.25 + .75 * survey), true, true, true);
  const requested = before(b,'nine') * ease((edge-506)/50);
  g.line([1019,446,1163,446], P.gold, 2.4, requested, true, true);
  cell(g,[1176,402,321,88], 'Use case', requested*(.45+.55*on(b,'work')), 40);
  bracket(g,[1161,387,351,118], on(b,'use')*requested);
  under(g,284,580,573,on(b,'mix')*sources);
  const economic = on(b,'use',32)*before(b,'people');
  ink(g,'U.S. economic output',284,357,41,economic,P.white,'left');
  const samplingLine: Point[] = [[284,420],[701,420],[859,344],[1018,344]];
  g.path(samplingLine,P.blue,2,economic,true);
  trace(g,samplingLine,ease(span(b,'nine','output')),P.cyan,economic,2.5,true);

  // Equal positions identify sectors. Occupations branch from their collected
  // work, so a nurse or editor never becomes a sector or a quantitative weight.
  const nine = on(b, 'nine', 16), sectors = on(b, 'sectors', 34);
  for (let i = 0; i < 9; i++) {
    const x = 1063 + i * 64;
    chip(g, x, 344, 30, 32, P.cyan, nine);
    g.line([x, 364, x, 384], P.blue, 2, sectors);
  }
  g.path([[1063, 384], [1575, 384]], P.blue, 2, sectors, true);
  ink(g, '9 sectors', 1577, 265, 36, nine, P.cyan, 'right', 'number');
  g.line([1118, 384, 1118, 644], P.blue, 2, on(b, 'design'), false, true);
  for (const [i, job] of occupations.entries()) {
    const y = 440 + i * 102, a = on(b, job[2], 16);
    trace(g, [[1118, y], [1147, y]], a, P.lightCyan, a, 2.3);
    occupation(g,i,y,a);
  }

  // An independent ruler belongs to the task authors, not the tasks.
  ink(g, 'Task authors', 287, 352, 38, people, P.white, 'left');
  const years = on(b, 'years', 14);
  ink(g, '≈ 14 years', 286, 463, 66, years, P.gold, 'left', 'number');
  ink(g, 'Mean experience', 289, 548, 30, people, P.white, 'left');
  g.line([287, 617, 777, 617], P.blue, 2.4, people, false, true);
  for (let i = 0; i <= 14; i++) {
    const x = 287 + i * 35;
    g.line([x, 617, x, 617 + (i % 7 ? 12 : 25)], P.axis, 2, years);
  }
  trace(g, [[287, 616], [777, 616]], on(b, 'years', 38), P.gold, years, 3, true);
  under(g, 287, 777, 675, on(b, 'mean'));
};

export const clinicalTasks: Scene = (g, b) => {
  const med = on(b, 'med'), people = on(b, 'clinicians', 14), tasks = on(b, 'tasks', 14);
  term(g, '临床任务', 'Clinical tasks', 280, 148, before(b, 'med'));
  term(g, '临床应用评测', 'MedHELM', 280, 148, med);

  const exam = on(b, 'passing'), harder = on(b, 'harder');
  const examInk = mix(1, .18, med) + .82 * harder;
  g.glass([280, 304, 378, 268], P.blue, examInk);
  ink(g, 'Medical exam', 469, 369, 41, examInk);
  for (const [i, value] of ['A','B','C','D'].entries()) {
    const x = 334 + i * 90;
    ink(g, value, x, 457, 29, examInk * (.38 + .62 * exam));
    g.rect([x-15, 499, 30, 27], P.lightCyan, 1.8, examInk * (.38 + .62 * exam));
  }
  under(g, 290, 648, 607, examInk * on(b,'exam'));
  ink(g, 'Exam response', 469, 661, 28, examInk * exam);
  const distance = on(b, 'distance', 48) * before(b, 'med');
  g.line([683, 436, 1077, 436], P.blue, 2.2, distance, false, true, true);
  trace(g, [[683,436],[1077,436]], ease(span(b,'distance','patients')), P.gold, distance, 2.5, true);
  cell(g, [1102, 383, 446, 106], 'Patient care', on(b,'medicine') * before(b, 'med') * (.18 + .82 * on(b, 'patients')), 44);
  // Preserve the clinical profession from the previous shot as the first source.
  occupation(g,0,440,before(b, 'medicine'));
  const populationStart = g.items.length, adapt = on(b,'med',55);
  bracket(g, [mix(1091,1159,adapt), mix(239,432,adapt), mix(530,429,adapt), mix(469,288,adapt)],
    .34 + .44*tasks, 23, P.blue);

  g.glass([742, 204, 866, 163], P.blue, med);
  ink(g, '29', 775, 257, 68, people, P.white, 'left', 'number');
  ink(g, 'clinicians', 887, 268, 36, people, P.white, 'left');
  for (let i = 0; i < 29; i++) chip(g, 783 + 28 * i, 337, 8, 35, P.cyan, people);
  under(g, 775, 1576, 385, people, P.lightCyan);
  const output = on(b, 'identify', 34);
  g.path([[1175, 386], [1175, 412], [1374, 412], [1374, 441]], P.blue, 2.6, output, true);
  ink(g, '121', 849, 515, 76, tasks, P.green, 'left', 'number');
  ink(g, 'clinical tasks', 849, 593, 36, tasks, P.white, 'left');
  const fill = on(b, 'tasks', 46);
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const a = ease((fill * 1.52 - (x + y) * .026) / .98);
    chip(g, 1189 + x * 37, 461 + y * 23, 26, 15, P.green, a);
  }
  bracket(g, [1147, 420, 453, 312], tasks * (.23*on(b,'language')+.77*on(b,'sampling')), 18);
  for (let i=populationStart; i<g.items.length; i++) g.items[i].a *= 1-.82*harder;
};

const sessionYs = [308, 459, 610];
const categoryYs = [293, 459, 625];
const outlet: Point = [990, 459];
function categoryPath(y: number): Point[] {
  return [outlet, [1118, 459], [1210, y], [1370, y]];
}

export const privacyPatterns: Scene = (g, b) => {
  const clio = on(b, 'clio'), groups = on(b, 'conversations', 40);
  const privateTrace = on(b, 'private', 36), detail = on(b, 'detail', 28);
  term(g, '隐私边界', 'Privacy', 286, 143, before(b, 'clio') + on(b, 'realism'));
  term(g, '使用模式', 'Clio', 286, 143, clio * before(b, 'realism'));
  ink(g, 'Provider', 970, 179, 26, on(b, 'provider'), P.lightCyan, 'right');
  g.line([982, 218, 982, 434], P.blue, 3, 1, false, true);
  g.line([982, 484, 982, 736], P.blue, 3, 1, false, true);
  bracket(g, [278, 244, 628, 434], .8, 24, P.blue);
  for (const [i, y] of sessionYs.entries()) {
    const a = (.18 + .82 * groups) * (1 - .82 * detail);
    const x = 324 + (i === 1 ? 38 : 0);
    g.glass([x, y-34, 446, 68], P.blue, a);
    ink(g, ['c₁','cᵢ','cₙ'][i], x+59, y, 34, a, P.white, 'center', 'formula');
    ink(g, 'Request', x+190, y, 30, a);
    ink(g, 'Reply', x+347, y, 30, a);
    const path: Point[] = [[x+447, y], [845, y], [937, 459], [974, 459]];
    g.path(path, P.blue, 1.8, .55 * a, true);
    trace(g, path, ease(span(b, 'analyze', 'patterns')), P.cyan, a * on(b, 'analyze') * (1-privateTrace), 2.5);
  }
  chip(g, 982, 459, 14, 30, P.gold, .35+.65*clio);
  ink(g, 'Task categories', 1369, 197, 39, .36 + .64 * clio, P.white, 'left');
  const patterns = on(b, 'patterns'), summary = on(b, 'aggregate');
  for (const [i, y] of categoryYs.entries()) {
    const a = i === 1 ? 1 : 1 - .82 * privateTrace;
    const path = categoryPath(y);
    g.path(path, P.blue, 2, a*(.25 + .48 * patterns), true);
    trace(g, path, ease(span(b, 'patterns', 'individual')), P.cyan, a*patterns*(1-privateTrace), 2.6, true);
    chip(g, 1393, y, 32, 32, P.cyan, a*patterns);
    ink(g, ['n₁','nₖ','nₘ'][i], 1493, y, 46, a*patterns, P.white, 'center', 'formula');
  }
  under(g, 1356, 1596, 708, on(b,'often'));
  ink(g, 'Σ', 1608, 462, 53, summary * (1-privateTrace), P.gold, 'center', 'formula');
  // The reverse trace follows the very same outlet. It cannot identify cᵢ.
  const reverse = categoryPath(categoryYs[1]).reverse();
  trace(g, reverse, ease(span(b, 'private', 'failure')), P.gold, privateTrace, 3.5, true);
  g.line([983, 431, 983, 487], P.gold, 4, detail, false, true);
  bracket(g,[957,421,52,76],on(b,'privacy'),12);
};
