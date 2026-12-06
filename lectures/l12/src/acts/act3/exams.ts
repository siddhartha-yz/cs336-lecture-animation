import {Clock, Stage, P, anchor, arc, between, bracket, choices, ease, glass, ink, mix,
  on, pin, polar, route, source, tile, until, type Point} from './apparatus';

function dial(g: Stage, x: number, y: number, position: number, a: number) {
  const start = .76 * Math.PI, end = 2.24 * Math.PI;
  const angle = mix(start, end, position);
  arc(g, x, y, 119, start, end, P.blue, 2, .83);
  arc(g, x, y, 100, start, end, P.lightCyan, 1.4, .52);
  arc(g, x, y, 110, start, angle, P.cyan, 7, .92);
  for (let i = 0; i <= 30; i++) {
    const v = mix(start, end, i / 30), major = i % 5 === 0;
    g.line([...polar(x, y, 123, v), ...polar(x, y, major ? 140 : 130, v)],
      major ? P.white : P.blue, major ? 2.2 : 1.35, .9, false, true);
  }
  g.line([x, y, ...polar(x, y, 84, angle)], P.lightCyan, 4.5, 1, false, true);
  pin(g, x, y, 12, P.blue);
  pin(g, ...polar(x, y, 104, angle), 6.8, P.gold, a);
}

export function examControls(g: Stage, b: Clock) {
  const x = [488, 960, 1432], y = 414;
  const subject = on(b, 'subject', 64), difficulty = on(b, 'difficulty', 57), key = on(b, 'key', 40);
  const human = on(b, 'human', 30), model = on(b, 'model', 52), grade = on(b, 'grade', 45);
  ink(g, 'Standardized exam', 225, 142, 49, 1, P.white, 'left');
  ink(g, 'Human examinee', 1695, 146, 32, on(b, 'exams') * until(b, 'model'), P.lightCyan, 'right');
  ink(g, 'Language model', 1695, 146, 32, model, P.lightCyan, 'right');
  const rail: Point[] = [[225, 192], [1695, 192]];
  route(g, rail, P.blue, between(b, 'human', 'toolkit'), .84);
  route(g, rail, P.gold, between(b, 'toolkit', 'model'), human * until(b, 'model'));
  x.forEach(cx => {
    g.line([cx, 192, cx, 244], P.blue, 2.1, .8, false, true);
    pin(g, cx, 192, 5, P.blue);
  });
  const sweep = .09 * between(b, 'exams', 'toolkit');
  dial(g, x[0], y, .17 + sweep + .47 * subject, subject);
  dial(g, x[1], y, .23 + sweep + .56 * difficulty, difficulty);
  dial(g, x[2], y, .12 + sweep + .39 * key, key);
  ['Subject coverage', 'Difficulty dial', 'Answer key'].forEach((s, i) => ink(g, s, x[i], 557, 36));
  // Each pointer drives its own readable output: a subject, a level, or a single keyed letter.
  const subjects = ['Math', 'History', 'Law'];
  subjects.forEach((s, i) => ink(g, s, 345 + 144 * i, 643, 27));
  const left = mix(305, 593, subject);
  bracket(g, left, left + 80, 690, 8);
  for (let i = 0; i < 8; i++) {
    const h = 10 + 7 * i, xx = 824 + 35 * i;
    g.rect([xx, 683 - h, 26, h], P.blue, 1.3, .8, true);
    tile(g, [xx, 683 - h, 26, h], P.cyan, ease((.29 + .71 * difficulty - i / 9) * 8));
  }
  choices(g, 1287, 611, 4, 75, 65, 64, 1, 1, key);
  const lead: Point[] = [[1394.5, 696], [1394.5, 744], [1484, 744]];
  route(g, lead, P.green, between(b, 'grade', 'culture'), grade);
  ink(g, 'B = B', 1563, 744, 32, grade, P.white, 'center', 'formula');
  g.path([[1656, 743], [1668, 755], [1691, 727]], P.green, 4, grade, true);
  bracket(g, 225, 1695, 723, 13, on(b, 'three') * until(b, 'key'));
  anchor(g, b, '人类考试移入模型评测 · Human Exams for LMs', 225, 818, 'exams', 'three');
  anchor(g, b, '学科难度答案三重可控 · Subject, Difficulty & Keys', 960, 793, 'three', 'grade', 'center');
  anchor(g, b, '清晰答案键易自动批改 · Painless Automated Grading', 1695, 819, 'grade', undefined, 'right');
}

export function mmluPrompt(g: Stage, b: Clock) {
  const x = 552, y = 535, open = between(b, 'mmlu', 'subjects');
  const subjects = on(b, 'subjects', 33), prompt = on(b, 'prompt');
  const start = mix(-2.03, -3.06, open), end = mix(-1.10, -.08, open);
  ink(g, 'MMLU', 227, 151, 56, 1, P.white, 'left');
  ink(g, '2020', 432, 151, 43, on(b, 'year'), P.gold, 'left', 'number');
  // One radial division per subject. Every spoke has the same scale.
  for (const radius of [151, 235, 264]) arc(g, x, y, radius, start, end, P.blue, 1.5, .72);
  for (let i = 0; i < 57; i++) {
    const theta = mix(start, end, i / 56), major = i % 7 === 0;
    g.line([...polar(x, y, major ? 155 : 220, theta), ...polar(x, y, major ? 282 : 270, theta)],
      major ? P.lightCyan : P.cyan, major ? 2.2 : 1.35, 1, false, true);
    pin(g, ...polar(x, y, 275, theta), major ? 4.2 : 2.6, P.lightCyan, .95);
  }
  const pointer = mix(start, end, between(b, 'sources', 'header'));
  g.line([...polar(x, y, 152, pointer), ...polar(x, y, 292, pointer)], P.gold, 3, on(b, 'sources'), false, true);
  ink(g, '57', x, 482, 85, subjects, P.gold, 'center', 'number');
  ink(g, 'subjects', x, 550, 33, subjects);
  ['Mathematics', 'US history', 'Law', 'Morality'].forEach((s, i) => {
    const xx = 312 + (i % 2) * 282, yy = i < 2 ? 624 : 688;
    pin(g, xx - 38, yy, 5.8, P.blue, on(b, 'mmlu'));
    ink(g, s, xx, yy, 28, on(b, 'mmlu'), P.white, 'left');
  });

  // MMLU's high-school-mathematics dev set, in order. These are the two
  // known examples; the third answer is withheld from the prompt.
  const left = 1002, right = 1694, cx = (left + right) / 2;
  ink(g, 'GPT-3', left, 155, 41, on(b, 'model'), P.white, 'left');
  ink(g, 'Prompt', right, 155, 31, prompt, P.lightCyan, 'right');
  // The first dev item is also Fig. 39 of Hendrycks et al.: lights with
  // periods of 2, 3 and 5 seconds. Fold one common cycle into its Q/A row.
  const sheet = until(b, 'prompt'), fold = on(b, 'prompt', 64);
  glass(g, [left, 211, right-left, 382], P.blue, sheet);
  ink(g, 'Blink cycles', left+30, 253, 34, sheet, P.white, 'left');
  ink(g, 'Together in 7 min?', right-28, 253, 27, sheet, P.white, 'right');
  const t0 = mix(1185, 1264, fold), t1 = mix(1647, 1451, fold);
  const ticks = [P.coral, P.gold, P.cyan];
  for (const [i, period] of [2, 3, 5].entries()) {
    const yy = mix(331+i*80, 330+i*15, fold);
    ink(g, period+' s', left+38, yy, 29, sheet, P.white, 'left');
    g.line([t0, yy, t1, yy], ticks[i], 1.3, .86, false, true);
    for (let sec=0; sec<=30; sec+=period) {
      const xx=mix(t0,t1,sec/30), h=mix(20,7,fold);
      g.line([xx,yy-h,xx,yy+2],ticks[i],mix(3,1.6,fold),1,false,true);
    }
  }
  const scanner = mix(t0,t1,between(b,'mmlu','subjects'));
  g.line([scanner,305,scanner,508],P.white,1.4,sheet*.78,false,true,true);
  ink(g, '0 s', 1185, 548, 23, sheet);
  ink(g, '30 s', 1647, 548, 23, sheet);
  ink(g, 'Answer:', left+29, 647, 30, sheet, P.white, 'left');
  g.line([1170,662,1278,662],P.lightCyan,1.6,sheet);
  const rows = [
    {y: 211, h: 76, a: on(b, 'header'), l: 'Subject', r: 'High school mathematics'},
    {y: 309, h: 74, a: on(b, 'example'), l: 'Blink cycles', r: 'Key  B'},
    {y: 398, h: 74, a: on(b, 'context'), l: 'Compound interest', r: 'Key  C'},
    {y: 494, h: 74, a: on(b, 'fresh'), l: 'Direct variation', r: 'New question'},
  ];
  rows.forEach(({y: top, h, a, l, r}, i) => {
    glass(g, [left, top, right - left, h], i === 3 ? P.gold : P.blue, prompt);
    ink(g, l, left + 30, top + h / 2, 30, a, P.white, 'left');
    ink(g, r, right - 30, top + h / 2, 26, a, P.white, 'right');
  });
  ink(g, '6 years → ×2', 1416, 435, 23, on(b,'context'), P.lightCyan, 'center', 'sample');
  g.tex('x \\propto y^2', 1357, 531, 27, 'formula', {color: P.gold, a: on(b, 'fresh')});
  g.path([[left - 37, 309], [left - 55, 309], [left - 55, 472], [left - 37, 472]], P.gold, 2.5, on(b, 'example'), true);
  const q = on(b, 'choices');
  choices(g, left, 604, 4, 75, 61, 60, q);
  g.line([1317, 634, 1384, 634], P.gold, 2.5, q, true, true);
  glass(g, [1405, 604, 289, 60], P.gold, q);
  ink(g, 'Predicted option', 1550, 634, 29, q);
  bracket(g, left, right, 718, 12, .7 + .3 * prompt);
  const generator = on(b, 'fluent') * until(b, 'prompt');
  ink(g, 'English text completion', cx, 766, 27, generator, P.lightCyan);
  anchor(g, b, '57 门学科广博知识 · 57 Academic Subjects', 220, 800, 'subjects', 'prompt');
  anchor(g, b, '少样本上下文提示作答 · GPT-3 Few-Shot Prompting', right, 784, 'prompt', 'knowledge', 'right', 31);
  anchor(g, b, '实测世界知识与推理 · Tests Knowledge & Reasoning', 225, 795, 'knowledge');
  source(g, 'Hendrycks et al., 2020 · MMLU', on(b, 'year'));
}
