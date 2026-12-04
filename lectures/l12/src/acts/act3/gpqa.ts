import {Clock, Stage, P, anchor, arc, between, bracket, ease, glass, ink, mix, on, pin,
  route, source, tile, until, type Color, type Point} from './apparatus';

function internet(g: Stage, a: number) {
  // A single source with two output ports. The silhouette is a closed
  // cubic path; the internal graph is shared by both downstream readers.
  const start: Point = [840, 267];
  const outline: Point[] = [start];
  const segments: [Point, Point, Point][] = [
    [[789, 268], [785, 207], [832, 200]], [[834, 155], [892, 143], [918, 169]],
    [[940, 109], [1046, 127], [1049, 178]], [[1117, 166], [1143, 246], [1092, 265]],
    [[1069, 276], [871, 268], start],
  ];
  for (const [c, d, end] of segments) {
    const [x, y] = outline[outline.length - 1];
    for (let i = 1; i <= 14; i++) {
      const t = i / 14, s = 1 - t;
      outline.push([s ** 3 * x + 3*s*s*t*c[0] + 3*s*t*t*d[0] + t**3*end[0],
        s ** 3 * y + 3*s*s*t*c[1] + 3*s*t*t*d[1] + t**3*end[1]]);
    }
  }
  g.path(outline, P.lightCyan, 2.5, 1, true);
  const web: Point[] = [[850, 228], [905, 198], [930, 235], [982, 172], [1024, 224], [1070, 210]];
  for (const [i,j] of [[0,1],[0,2],[1,2],[1,3],[2,3],[2,4],[3,4],[4,5]]) g.path([web[i],web[j]], P.blue, 1.8, .74, true);
  web.forEach(p => pin(g, ...p, 5, P.cyan, .92 + .08*a));
}

function roughStone(g: Stage, a: number, facets: number) {
  const vertices: Point[] = [[848, 476], [903, 421], [1009, 412], [1070, 456], [1090, 524],
    [973, 620], [885, 585], [848, 476]];
  g.path(vertices, P.lightCyan, 3.2, .76 + .24*a, true);
  const inner: Point[] = [[889, 482], [920, 454], [989, 449], [1031, 481], [1012, 540], [952, 568], [899, 540], [889, 482]];
  g.path(inner, P.blue, 1.9, .48 + .50*facets, true);
  for (const [i,j] of [[0,0],[1,1],[2,2],[3,3],[4,4],[5,5],[6,6]]) g.path([vertices[i],inner[j]], P.blue, 1.7, .43 + .54*facets, true);
  ink(g, '?', 960, 507, 76, 1, P.gold, 'center', 'question');
}

export function googleProof(g: Stage, b: Clock) {
  const search = on(b, 'search'), train = on(b, 'train'), found = on(b, 'found'), easy = on(b, 'easy');
  const vet = on(b, 'vet'), ask = on(b, 'ask');
  internet(g, on(b, 'web'));
  ink(g, 'Open internet', 960, 93, 39, 1);
  const ports: [Point[], Color, number, number][] = [
    [[[907, 271], [907, 313], [445, 313], [445, 395]], P.cyan, between(b, 'search','web'), search],
    [[[1013, 271], [1013, 313], [1475, 313], [1475, 395]], P.green, between(b, 'train','shared'), train],
  ];
  ports.forEach(([p, color, travel, a]) => {
    route(g, p, color, travel, .55 + .45*a);
    g.line([p[3][0], 375, p[3][0], 397], color, 2.5, .85, true);
  });
  glass(g, [220, 417, 455, 99], P.cyan);
  arc(g, 268, 456, 14, 0, 2*Math.PI, P.lightCyan, 2.3);
  g.line([279, 467, 294, 482], P.lightCyan, 3, 1);
  ink(g, 'Google search', 331, 467, 36, 1, P.white, 'left');
  const webResult = on(b, 'gpqa');
  ink(g, 'Indexed pages', 449, 561, 26, webResult, P.lightCyan);
  for (let j = 0; j < 3; j++) tile(g, [320 + 91*j, 600, 69, 10], P.cyan);
  g.line([583, 591, 605, 613], P.coral, 4, easy);
  g.line([605, 591, 583, 613], P.coral, 4, easy);
  ink(g, 'Too easy', 449, 664, 34, easy, P.coral);
  glass(g, [1245, 417, 455, 99], P.green);
  ink(g, 'LLM pretraining', 1472, 467, 36);
  ink(g, 'Training corpus', 1472, 561, 26, .9, P.lightCyan);
  for (let r = 0; r < 3; r++) {
    const widths = [39, 58, 28, 72, 48];
    let x = 1330;
    widths.forEach((w, j) => {
      tile(g, [x, 601 + 17*r, w, 9], (r+j)%3 === 0 ? P.lightCyan : P.green, .92 + .08*train);
      x += w + 8;
    });
  }
  g.line([699, 481, 797, 481], P.coral, 2.5, found, false, true, true);
  g.line([797, 481, 820, 481], P.coral, 2.5, found, true);
  g.line([1220, 481, 1136, 481], P.green, 2.5, train, false, true, true);
  g.line([1136, 481, 1112, 481], P.green, 2.5, train, true);
  roughStone(g, ask, .62*on(b, 'key') + .38*on(b,'diamond',23));
  bracket(g, 849, 1090, 653, 13, vet);
  ink(g, 'GPQA', 960, 356, 31, on(b, 'gpqa')*until(b,'proof'), P.lightCyan);
  ink(g, 'Unambiguous key', 960, 356, 29, on(b,'proof')*until(b,'ask'), P.lightCyan);
  ink(g, 'How do you vet a truly Google-proof PhD question?', 960, 360, 30, ask);
  anchor(g, b, '可被搜到即难测真功 · Googleable = Too Easy', 226, 741, 'easy', 'phd');
  anchor(g, b, '博士级原创题极难把关 · Hard to Vet PhD Items', 960, 730, 'phd', 'ask', 'center');
  anchor(g, b, '如何铸造防搜索钻石题？ · How to Build GPQA Diamond?', 960, 735, 'ask', 'deserves', 'center', 39);
  // The signed question spans two subtitle windows. Set the entire sentence
  // in the stone's reading area before the final pose is frozen for the hold.
  const question = b.row.captions.slice(-2).map(c => c[2]).join('');
  ink(g, question, 960, 735, 32, on(b,'deserves',24), P.white, 'center', 'question');
  // The compositor freezes this stone and supplies the sole timer at (960, 831).
}

export function diamondReview(g: Stage, b: Clock) {
  g.paper([221, 152, 1478, 616]);
  const inkBlack = P.bg, rule = P.axis;
  const print = (s: string, x: number, y: number, size: number, a = 1, align: 'left'|'center'|'right' = 'left') =>
    ink(g, s, x, y, size, a, inkBlack, align);
  const authors = on(b, 'authors'), first = on(b, 'first'), second = on(b, 'second'), agree = on(b, 'agree');
  print('GPQA', 266, 210, 59);
  print('Review record', 1653, 210, 37, 1, 'right');
  g.line([265, 258, 1653, 258], inkBlack, 1.7);
  g.line([644, 280, 644, 649], rule, 1.1, .7);
  print('61', 266, 337, 71, authors);
  print('PhD contractors', 268, 412, 35, authors);
  print('Upwork', 268, 463, 25, on(b, 'labor'));
  const authorY = [528, 609];
  g.line([278, 541, 278, 593], inkBlack, 1.7, on(b, 'revise'), true);
  ['Write item', 'Revise item'].forEach((s,i) => {
    const a = on(b,i ? 'revise' : 'write');
    g.rect([270, authorY[i] - 8, 16, 16], inkBlack, 1.6, a, true);
    print(s, 310, authorY[i], 29, a);
  });
  print('Expert feedback', 311, 569, 22, on(b,'feedback'));

  // Rein et al., Fig. 1. The first expert initially chose A; agreement on B
  // came after reading the rationale. Keep both columns for both experts.
  const ex = 690, answer = 1106, key = 1476;
  print('Reviewer', ex, 301, 26);
  print('First answer', answer, 301, 26, 1, 'center');
  print('After explanation', key, 301, 26, 1, 'center');
  g.line([ex, 332, 1653, 332], rule, 1.1, .8);
  const records = [
    ['Expert 1', 'A', 378, first, on(b,'attempt'), on(b,'feedback')],
    ['Expert 2', 'B', 459, second, on(b,'validate'), agree],
  ] as const;
  records.forEach(([label, initial, yy, nameA, answerA, keyA]) => {
    print(label, ex, yy, 31, nameA);
    print(initial, answer, yy, 38, answerA, 'center');
    g.line([1185, yy, 1342, yy], rule, 1.6, keyA, true);
    print('B', key, yy, 38, keyA, 'center');
    g.path([[1533, yy], [1541, yy+8], [1557, yy-12]], inkBlack, 2, keyA);
  });
  g.line([ex, 509, 1653, 509], inkBlack, 1.4);
  const outsiders = on(b, 'outsiders'), google = on(b, 'google'), one = on(b, 'one');
  print('Non-experts', ex, 552, 31, outsiders);
  print('Google · ≈30 min', ex, 611, 24, google);
  ['C', 'B', 'A'].forEach((s,i) => {
    const x = 1000 + i * 94;
    g.rect([x, 549, 67, 70], rule, 1.4, google, true);
    print(s, x + 33.5, 584, 32, google, 'center');
    if (i === 1) bracket(g, x, x+67, 635, 5, one, inkBlack);
  });
  print('≤ 1 correct', 1469, 584, 34, one, 'center');
  g.line([265, 662, 1653, 662], rule, 1.1, .88);
  const entry = on(b, 'entry'), cut = on(b, 'diamond', 22);
  g.path([[272, 703], [284, 687], [311, 687], [323, 703], [298, 732], [272, 703]], inkBlack, 1.7, entry, true);
  g.path([[272, 703], [323, 703]], inkBlack, 1.4, cut);
  g.path([[284, 687], [291, 703], [298, 732], [307, 703], [311, 687]], inkBlack, 1.3, cut);
  print('GPQA Diamond', 349, 710, 30, entry);
  source(g, 'Rein et al., 2023', 1, 1654, 727, inkBlack);
  anchor(g, b, '61 位博士重人力出题 · 61 PhD Contractors', 228, 95, 'authors', 'second', 'left', 31);
  anchor(g, b, '双专家复核认可答案键 · 2 Experts Agree on Key', 1688, 96, 'both', 'one', 'right', 31);
  anchor(g, b, '谷歌外行至多一人答对 · ≤ 1 Google Non-Expert Correct', 1688, 823, 'one', undefined, 'right', 32);
  // The outgoing frozen question occupies the future table rulings. Let its
  // 26-frame join clear before exposing ink or the edge of the stock.
  const paperInk = ease((b.frame - 24) / 18) * ease((b.remaining - 1) / 19);
  if (paperInk < 1) for (const m of g.items) m.a *= paperInk;
}

export function gpqaBaselines(g: Stage, b: Clock) {
  const L = 719, R = 1519, width = R-L;
  const rows = [
    {y: 325, label: 'Non-experts + Google', detail: '≈30 min', named: 'outside', detailCue: 'search', score: 34, value: '34%', cue: 'outsideScore', color: P.gloss},
    {y: 422, label: 'GPT-4', detail: '2023', named: 'model', detailCue: 'model', score: 39, value: '39%', cue: 'modelScore', color: P.cyan},
    {y: 519, label: 'Domain PhDs', detail: 'Experts', named: 'expert', detailCue: 'expert', score: 65, value: '65%', cue: 'expertScore', color: P.gold},
    {y: 687, label: 'Leaderboard top', detail: '2026', named: 'today', detailCue: 'today', score: 94, value: '≈94%', cue: 'top', color: P.green},
  ];
  ink(g, 'GPQA', 230, 142, 54, .76+.24*on(b,'gpqa'), P.white, 'left');
  ink(g, 'Accuracy', L, 132, 31, 1, P.lightCyan, 'left');
  ink(g, '2023 study', 232, 224, 30, on(b,'year'), P.lightCyan, 'left');
  for (let i = 0; i <= 20; i++) {
    const x = L + i*width/20, major = i%5 === 0;
    g.line([x, 228-(major ? 13 : 6), x, 234], P.gloss, major ? 1.8 : 1.2, .85);
    if (major) ink(g, (5*i)+'%', x, 185, 24, 1, P.white, 'center', 'number');
  }
  g.line([L, 228, R, 228], P.axis, 1.4, 1, false, true);
  rows.forEach(r => {
    const a = on(b, r.cue, 40), yy = r.y;
    g.rect([L, yy-13, width, 26], P.axis, 1.25, 1, true);
    tile(g, [L, yy-13, width*r.score/100*a, 26], r.color, a);
    ink(g, r.label, 249, yy-10, 30, .72 + .28*on(b,r.named), P.white, 'left');
    ink(g, r.detail, 250, yy+38, 21, on(b,r.detailCue), P.lightCyan, 'left');
    ink(g, r.value, 1696, yy, 45, a, r.color === P.gloss ? P.white : r.color, 'right', 'number');
  });
  // The three original groups share a baseline. The later classroom reading
  // has its own rail: the source does not certify an identical test split.
  const chance = on(b, 'chance'), xx = L + .25*width;
  g.line([xx, 251, xx, 563], P.white, 1.6, chance, false, true, true);
  g.path([[218, 274], [197, 274], [197, 562], [218, 562]], P.blue, 2.6, .55 + .45*on(b,'year'), true);
  g.line([222, 598, 1695, 598], P.axis, 1.3, 1);
  ink(g, 'Classroom snapshot', 1694, 635, 22, on(b, 'today'), P.lightCyan, 'right');
  bracket(g, L, R, 742, 10, on(b, 'scaling'));
  ink(g, 'Scaling curves', 230, 810, 29, on(b,'scaling'), P.green, 'left');
  anchor(g, b, '博士 65% 外行 34% · PhDs 65% vs Google 34%', 229, 808, 'outsideScore', 'top', 'left', 32);
  anchor(g, b, 'GPT-4 39% 今飙 ~94% · GPT-4 39% → Live ~94%', 1697, 808, 'top', 'small', 'right', 32);
  anchor(g, b, '饱和卷仍助小模型迭代 · Still Useful for Small Models', 1697, 808, 'small', undefined, 'right', 32);
}
