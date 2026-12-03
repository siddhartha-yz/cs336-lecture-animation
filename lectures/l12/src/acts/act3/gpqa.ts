import {type Painter, type Point, type Stage, at, between, block, brackets, ease, face, headings,
  ink, mix, P, span, trace} from './marks';

const readers = ['Writer', 'Expert validator', 'Nonexpert'];
const readerY = [265, 451, 637];
const fromItem = (i: number): Point[] => {
  const port = 451+(i-1)*38;
  return [[1243,port],[1173,port],[1173,readerY[i]],[1087,readerY[i]]];
};
const toGate = (i: number): Point[] => {
  const port = 451+(i-1)*38;
  return [[700,readerY[i]],[612,readerY[i]],[612,port],[546,port]];
};

function readersAndGate(g: Stage, light: number[], gate: number, search: number, a = 1) {
  g.glass([1256,358,355,186], P.blue, .95*a);
  ink(g, 'Q', 1433, 451, 80, {a, role: 'sample'});
  ink(g, 'GPQA', 1433, 299, 37, {a});
  for (const [i, name] of readers.entries()) {
    const focus = a*light[i];
    g.path(fromItem(i), P.blue, 2, focus, true);
    g.path(toGate(i), P.blue, 1.7, a*mix(.18, .68, gate), true);
    face(g, [714,readerY[i]-43,360,86], name, P.blue, focus, 32);
  }
  ink(g, 'Search access', 894, 733, 28, {a: search*a});
  brackets(g, [280,347,250,208], a*mix(.28, 1, gate), P.gold, 27);
  ink(g, 'Diamond', 405, 294, 35, {a: gate*a});
}

export const googleProof: Painter = (g, b) => {
  headings(g, b, ['专家复核', 'Expert validation'], ['钻石子集', 'Diamond'], 'whose');
  const expert = at(b, 'expert'), search = at(b, 'search'), writer = at(b, 'write');
  const compare = at(b, 'compare', 55);
  const focus = (i: number) => {
    const emphasis = i === 0 ? writer : i === 1 ? expert : search;
    return mix(.18, 1, Math.max(emphasis, compare));
  };
  readersAndGate(g, [focus(0), focus(1), focus(2)], at(b, 'diamond', 18), search);
  trace(g, fromItem(1), at(b, 'expert', 65), P.lightCyan);
  trace(g, fromItem(2), between(b, 'search', 'page'), P.lightCyan);
  trace(g, fromItem(0), at(b, 'write', 56), P.gold);
  trace(g, fromItem(1), at(b, 'check', 50), P.lightCyan);
  trace(g, [...fromItem(0)].reverse(), at(b, 'intended', 64), P.gold);
  trace(g, fromItem(1), between(b, 'assumption', 'second'), P.gold);
  const count = at(b, 'specialists', 14)*(1-at(b, 'writer', 36));
  ink(g, '61 PhD', 1422, 115, 39, {a: count, color: P.gold, role: 'number'});
  ink(g, 'Upwork', 1590, 116, 29, {a: at(b, 'upwork')*count});
  for (let i = 0; i < 3; i++) trace(g, toGate(i), compare, P.gold);
  // The gate stays empty. story.ts freezes this pose and adds the timer on the first hold frame.
};

export const diamondReview: Painter = (g, b) => {
  const before = 1-ease((b.frame-b.row.cues.paper+28)/30);
  const page = at(b, 'paper', 18)*(1-at(b, 'return', 22));
  const after = at(b, 'return', 38);
  headings(g, b, ['同行一致', 'Expert agreement'], ['外行命中', 'Nonexpert success'], 'limit');
  const outsider = at(b, 'outside', 45);
  readersAndGate(g, [1-.82*outsider, 1-.82*outsider, mix(.18,1,outsider)], .7, outsider, before);
  trace(g, fromItem(0), at(b, 'draft', 48), P.gold, before);
  trace(g, [...fromItem(1)].reverse(), at(b, 'feedback', 60), P.gold, before);
  trace(g, fromItem(0), at(b, 'revise', 55), P.gold, before);
  trace(g, fromItem(1), at(b, 'review', 62), P.green, before);
  trace(g, fromItem(2), between(b, 'outside', 'search'), P.lightCyan, before);

  // Rein et al., Fig. 1: two initial choices, two post-feedback acceptances,
  // and three independent search-enabled attempts against the writer's key B.
  g.paper([219,183,1084,570], page);
  const imprint = ease((page-.32)/.68);
  const print = (s: string, x: number, y: number, size: number,
      align: 'center'|'left'|'right' = 'center') =>
    ink(g, s, x, y, size, {color: P.bg, a: imprint, align, role: 'sample'});
  print('GPQA  /  Diamond', 295, 246, 41, 'left');
  print('Answer key', 1042, 247, 28);
  print('B', 1184, 247, 42);
  g.rect([1147,207,74,79], P.bg, 1.6, imprint);
  print('Reader', 298, 330, 28, 'left');
  print('First answer', 741, 330, 28);
  print('After review', 1041, 330, 28);
  g.line([292,372,1209,372], P.bg, 1.4, imprint);
  const agree = at(b, 'agree', 14), hit = at(b, 'limit', 14);
  for (const [i, first] of ['A','B'].entries()) {
    const y = 424+82*i;
    print('Validator '+(i+1), 298, y, 30, 'left');
    print(first, 741, y, 39);
    print('B', 1041, y, 39);
  }
  brackets(g, [988,389,106,151], imprint*agree, P.bg, 15);
  g.line([292,554,1209,554], P.bg, 1.4, imprint);
  print('Nonexperts', 298, 619, 30, 'left');
  for (const [i, value] of ['C', 'B', 'A'].entries()) print(value, 676+146*i, 619, 39);
  brackets(g, [783,580,78,78], imprint*hit, P.bg, 12);
  ink(g, 'Rein et al., 2023', 1261, 709, 25,
    {a: imprint, color: P.bg, align: 'right', role: 'source'});

  // The two counted results sit on black even while the document is visible.
  const experts = at(b, 'experts', 20), limit = at(b, 'limit', 14);
  ink(g, 'Expert agreement', 1481, 244, 31, {a: experts});
  for (let i = 0; i < 2; i++) {
    const x = 1428+67*i;
    g.rect([x,300,40,40], P.blue, 1.8, experts, true);
    block(g, [x,300,40,40], P.green, i === 0 ? experts : agree);
  }
  ink(g, '2 / 2', 1481, 398, 48, {a: agree, role: 'number'});
  ink(g, 'Nonexpert hits', 1481, 499, 31, {a: limit});
  for (let i = 0; i < 3; i++) {
    const x = 1394+67*i;
    g.rect([x,554,40,40], P.blue, 1.8, limit, true);
    if (i === 1) block(g, [x,554,40,40], P.green, hit);
  }
  ink(g, '1 / 3', 1481, 652, 48, {a: hit, role: 'number'});
  ink(g, '≤ 1 correct', 1481, 785, 29, {a:limit*(1-at(b,'return',22)), role:'formula'});
  span(g, 1389, 1572, 451, P.gold, agree, -12);
  span(g, 1389, 1572, 714, P.gold, hit, -12);

  const dark = ease((after-.65)/.35), admission = at(b, 'admission', 54);
  face(g, [286,371,385,161], 'Diamond', P.blue, dark, 48, dark*admission);
  const resultLines: Point[][] = [
    [[1367,320],[955,320],[955,417],[688,417]],
    [[1367,574],[955,574],[955,486],[688,486]],
  ];
  resultLines.forEach(p => g.path(p, P.blue, 2, dark, true));
  trace(g, resultLines[0], at(b, 'readings', 85), P.green, dark);
  trace(g, resultLines[1], between(b, 'readings', 'admission'), P.green, dark);
  ink(g, 'Both agree', 1143, 265, 29, {a: dark});
  ink(g, '≤ 1 correct', 1143, 624, 29, {a: dark, role: 'formula'});
  brackets(g, [269,354,419,195], admission, P.gold, 22);
  span(g, 315, mix(315,642,between(b,'readers','solve')), 575, P.green, admission, -10);
};

// A later leaderboard reading has a separate ruler and a date-context label.
// Both stay in place when the next shot asks what the score can tell us.
export function laterReading(g: Stage, scale: number, value: number, active = 1) {
  const x = 1376, base = 696, height = 395, top = base-height;
  ink(g, 'Later leaderboard', 1511, 231, 31, {a: scale});
  g.rect([x, top, 56, height], P.blue, 1.8, scale, true);
  block(g, [x, base-.94*height, 56, .94*height], P.purple, value*active);
  ink(g, '≈ 94%', 1548, 400, 44, {a: value, role: 'number'});
  span(g, 1356, 1640, 752, P.blue, scale, -12);
}

export const baselines: Painter = (g, b) => {
  headings(g, b, ['人类基线', 'Human baseline'], ['录课时读数', 'Lecture snapshot'], 'lecture');
  const x = 618, width = 664, base = 732, later = at(b, 'later', 43);
  const small = at(b, 'smaller', 39), first = 1-.58*later*(1-small);
  const chance = x+.25*width;
  ink(g, 'Original comparison', 221, 212, 30, {a:at(b,'original',24)*first, align:'left'});
  const guide = at(b, 'guess', 44), quarter = at(b, 'chance', 13);
  g.line([chance,258,chance,700], P.gold, 2, mix(.18, 1, guide)*first, false, true, true);
  ink(g, '25%', chance, 213, 31, {a: quarter*first, color: P.gold, role: 'number'});
  const entries = [
    ['PhD experts', 65, 'expert', 'expertScore', P.cyan],
    ['Nonexperts', 34, 'lay', 'layScore', P.cyan],
    ['GPT-4', 39, 'model', 'modelScore', P.purple],
  ] as const;
  entries.forEach(([name, pct, person, beat, color], i) => {
    const y = 305+150*i, reveal = at(b, beat, 32), read = at(b, beat, 13);
    face(g, [218,y-13,318,79], name, P.blue, mix(.18,1,at(b,person))*first, 30);
    g.line([x,y+57,x+width,y+57], P.axis, 1.4, first, false, true);
    block(g, [x,y+3,width*pct/100*reveal,45], color, reveal*first);
    ink(g, pct+'%', x+width*pct/100+27, y+24, 35, {a: read*first, align: 'left', role: 'number'});
  });
  ink(g, '≈ 30 min', 319, 558, 24, {a: at(b,'time',14)*first});
  ink(g, 'Google', 442, 558, 24, {a: at(b,'google',18)*first});
  g.line([x,base,x+width,base], P.axis, 1.8, first, false, true);
  for (const [dx, val] of [[0, '0'], [width, '100%']] as const) {
    g.line([x+dx,base-8,x+dx,base+9], P.axis, 1.6, first);
    ink(g, val, x+dx, base+55, 24, {a: first, role: 'number'});
  }
  span(g, chance, x+.39*width, 801, P.gold, small, -10);
  const ceiling = at(b,'strongest',22)*(1-small);
  g.path([[1447,301],[1464,301],[1464,301+.06*395],[1447,301+.06*395]], P.gold, 2.2, ceiling, true);
  g.line([1300,253,1300,753], P.blue, 1.6, later*.7, false, true);
  laterReading(g, later, at(b, 'snapshot', 14), mix(1,.48,small));
};
