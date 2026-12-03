import {type Painter, type Point, at, between, block, brackets, ease, face, headings, ink,
  lettering, mix, P, span, term, trace} from './marks';
import {laterReading} from './gpqa';

export const upstream: Painter = (g, b) => {
  headings(g, b, ['训练暴露', 'Prior exposure'], ['题目来源', 'Source material'], 'derived');
  laterReading(g, 1, 1, .48);
  brackets(g, [1463,358,172,82], at(b,'alone',24)*(1-at(b,'added',32)), P.gold, 12);
  g.line([1300,253,1300,753], P.blue, 1.6, .7, false, true);
  const fromScore = at(b, 'scores', 46), unknown = at(b, 'unknown', 38);
  const derived = at(b, 'derived', 55), source = at(b, 'source', 25);
  const search = at(b, 'literal', 44);
  face(g, [775,241,349,102], 'Benchmark file', P.blue, mix(.18,1,fromScore), 33);
  face(g, [775,570,349,110], 'Training set', P.blue, mix(.18,1,at(b,'train')), 33);
  ink(g, '?', 950, 747, 50, {a: unknown, color: P.gold, role: 'formula'});

  // A dashed, conditional route is all the observed score warrants.
  const direct: Point[] = [[1140,292],[1193,292],[1193,625],[1140,625]];
  g.path(direct, P.blue, 2, .18+.34*at(b,'prior'), true, true);
  ink(g, '?', 1238, 453, 38, {a: unknown, role: 'formula'});
  const copy = at(b, 'added', 67)*(1-derived);
  trace(g, direct, at(b, 'file', 59), P.blue, copy, true);
  const [knowledge, material] = lettering(at(b, 'derived', 50));
  face(g, [269,394,315,113], 'Source material', P.blue, mix(.18,1,derived), 31, material);
  ink(g, 'Knowledge?', 426, 450, 31, {a: knowledge*at(b,'knowledge',26)});
  const trunk: Point[] = [[601,451],[663,451]];
  const fork: Point[][] = [[[663,451],[663,292],[760,292]], [[663,451],[663,625],[760,625]]];
  g.path(trunk, P.blue, 2.2, mix(.18,1,derived), true);
  for (const p of fork) g.path(p, P.blue, 2.2, mix(.18,1,derived), true, true);
  block(g, [655,443,16,16], P.blue, mix(.18,1,derived));
  block(g, [655,443,16,16], P.gold, source);
  trace(g, trunk, derived, P.gold);
  trace(g, fork[0], source, P.gold, .92, true);
  trace(g, fork[1], between(b,'source','read'), P.gold, .73, true);
  brackets(g, [760,225,379,134], search*(1-.82*at(b,'miss')), P.gold);
  span(g, 286, 566, 549, P.gold, at(b,'miss',40), -10);
};

export const lastExam: Painter = (g, b) => {
  const prizesOff = at(b, 'submit', 56), review = at(b, 'reviews', 48), screen = at(b, 'screen', 54);
  const [exam, pool] = lettering(at(b,'prize',32)), [rewards, filtering] = lettering(prizesOff);
  term(g, '人类最后的考试', 'Humanity’s Last Exam', 254, 111, 40, Math.max(exam,filtering));
  term(g, '征题奖励', 'Prize pool', 254, 111, 40, pool*rewards);
  const accepted = at(b, 'total', 54), readout = at(b, 'total', 13);
  const inputs: Point[][] = [
    [[586,321],[661,321],[779,433],[838,433]],
    [[586,547],[661,547],[779,433],[838,433]],
  ];
  ['Image','Text'].forEach((name, i) => {
    const see = at(b, i === 0 ? 'image' : 'text', 26);
    face(g, [274,279+i*226,294,84], name, P.blue, mix(.23,1,see), 35);
    g.path(inputs[i], P.blue, 2.2, mix(.28,1,see), true);
    trace(g, inputs[i], at(b, i === 0 ? 'image' : 'text', 60), P.cyan);
    trace(g, inputs[i], at(b, 'submit', 95), P.cyan, .86);
  });
  // The gaps are review operations, not numerical rejection rates.
  for (const [x, caption, light] of [[860, 'Review', review], [1090, 'Frontier models', screen]] as const) {
    const a = mix(.28, 1, light);
    block(g, [x-7,291,14,111], P.lightCyan, a);
    block(g, [x-7,464,14,123], P.lightCyan, a);
    ink(g, caption, x, 236, 31, {a});
  }
  const throat: Point[] = [[879,433],[1071,433]];
  const outlet: Point[] = [[1108,433],[1233,433],[1293,386],[1382,386]];
  g.path(throat, P.blue, 2, .72, true);
  g.path(outlet, P.blue, 2, .72, true);
  trace(g, throat, between(b, 'reviews','frontier'), P.gold);
  trace(g, outlet, between(b, 'frontier','survivor'), P.cyan);

  const base = 702, x = 1400;
  g.rect([x,280,81,422], P.blue, 2, 1, true);
  for (let i = 0; i < 25; i++) {
    const lit = ease(26*accepted-i);
    block(g, [x+4,base-16.6*(i+1),73,13.8], P.cyan, lit);
  }
  ink(g, 'Accepted items', 1505, 213, 31);
  ink(g, '2,500', 1578, 412, 48, {a: readout, role: 'number'});
  brackets(g, [1385,264,111,452], at(b,'survivor',35));
  const fmt = at(b, 'short')*(1-at(b, 'prize', 36));
  ink(g, 'Short answer', 420, 680, 30, {a: fmt});
  ink(g, 'Multiple choice', 762, 680, 30, {a: at(b, 'choice', 15)*fmt});
  const [prize, authorship] = lettering(at(b,'author',30));
  ink(g, '$500,000', 476, 691, 47, {a: at(b,'pool',13)*prize*(1-prizesOff), color: P.gold, role: 'number'});
  ink(g, 'Total prize pool', 476, 753, 28, {a: at(b,'prize')*prize*(1-prizesOff)});
  ink(g, 'Coauthorship', 476, 694, 40, {a: authorship*(1-prizesOff)});
  const result = at(b,'scores',18);
  span(g, 278, mix(278,567,at(b,'writers',50)), 635, P.gold, (1-at(b,'short'))*at(b,'writers',32), -10);
  span(g, 1394, 1626, 765, P.cyan, result, -10);
};

export const privateHoldout: Painter = (g, b) => {
  headings(g, b, ['私有留出集', 'Private holdout'], ['得分余量', 'Headroom'], 'early');
  const split = at(b, 'private', 48), publish = at(b, 'publish', 45);
  const dock = between(b,'send','service'), open = at(b,'service',52), request = at(b,'request',58);
  const scoreFocus = 1-.64*at(b,'early',50);
  const y = 358, x = 689, left = 789+344*dock;
  face(g, [270,293,287,130], 'HLE', P.blue, scoreFocus, 47);
  const pub: Point[] = [[571,y],[x,y],[x,244],[777,244]];
  const priv: Point[] = [[571,y],[x,y],[x,468],[777,468]];
  g.path(pub, P.blue, 2.2, scoreFocus, true);
  g.path(priv, P.blue, 2.2, scoreFocus, true);
  trace(g, pub, publish, P.cyan, scoreFocus);
  trace(g, priv, split, P.gold, scoreFocus);
  face(g, [789,201,306,86], 'Public set', P.blue, scoreFocus*mix(.18,1,publish), 34);
  const outward: Point[] = [[1111,244],[1320,244]];
  g.line([1111,244,1320,244], P.blue, 1.8, publish*scoreFocus, true);
  trace(g, outward, at(b,'expose',54), P.cyan, scoreFocus);
  ink(g, 'Released', 1354, 244, 29, {a: publish*scoreFocus, align:'left'});

  // The flap has no opening angle during transit. Only the service receives the item.
  const w = 258, top = 420, h = 95, envelope = mix(.18,1,split)*scoreFocus;
  g.glass([left,top,w,h], P.blue, .95*envelope);
  g.path([[left,top],[left+w/2,mix(top+64,top-61,open)],[left+w,top]], P.lightCyan, 2.2, envelope, true);
  ink(g, 'Private set', left+w/2, 566, 30, {a: envelope});
  g.path([[1392,401],[1650,401],[1650,533],[1392,533]], P.blue, 2.5,
    mix(.23,1,at(b,'evaluate'))*scoreFocus, true);
  ink(g, 'Service', 1557, 352, 32, {a: mix(.23,1,at(b,'evaluate'))*scoreFocus});
  const pass = ease((open-.55)/.45);
  face(g, [mix(1402,1520,request),430,74,74], 'Q', P.cyan, pass*scoreFocus, 34);
  const early = at(b,'digits',14), later = at(b,'later',43), value = at(b,'score',14);
  const start = 338, width = 1245, base = 733;
  ink(g, 'Accuracy', start, 626, 30, {align:'left', a: mix(.55,1,at(b,'early'))});
  g.line([start,base,start+width,base], P.axis, 2, 1, false, true);
  for (const [pct, label] of [[0,'0'],[100,'100%']] as const) {
    const xx = start+width*pct/100;
    g.line([xx,base-10,xx,base+12], P.axis, 1.6);
    ink(g, label, xx, base+56, 29, {role:'number'});
  }
  // The early score is given only as a range. Draw its band without selecting a point in it.
  const singleDigits = early*(1-.82*later);
  block(g, [start+width*.01,base-33,width*.08,20], P.gold, singleDigits);
  ink(g, 'Single digits', start+229, 661, 27, {a:early*(1-later)});
  const measured = start+.647*width;
  block(g, [start,base-41,.647*width,26], P.gold, value);
  ink(g, '64.7%', measured, 643, 43, {a:value, color:P.gold, role:'number'});
  const room = at(b,'room',56);
  span(g, measured+2, mix(measured+2,start+width,room), 681, P.lightCyan, room, 13);
  g.line([start+width,base-33,start+width,base-10], P.gold, 2, at(b,'ceiling',15));
};
