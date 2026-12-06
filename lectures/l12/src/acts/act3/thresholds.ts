import {Clock, Stage, P, along, anchor, arc, between, bracket, choices, curve, ease, glass, ink, mix,
  on, pin, route, source, tile, until, type Point} from './apparatus';

export function mmluCeiling(g: Stage, b: Clock) {
  const L = 278, R = 1144, top = 209, base = 698, chanceY = 600;
  const chance = on(b, 'chance'), ceiling = on(b, 'nineties'), look = on(b, 'inspect');
  ink(g, 'MMLU', 228, 144, 51, 1, P.white, 'left');
  ink(g, 'Accuracy', 440, 148, 30, 1, P.lightCyan, 'left');
  g.line([L, base, R, base], P.axis, 2, 1, true, true);
  g.line([L, base, L, top], P.axis, 2, 1, true, true);
  const points = [325, 526, 739, 898, 1082];
  // Intermediate releases establish order only. There are deliberately no
  // vertical readings or measured dots for GPT-3.5 Turbo or GPT-4.
  const phases = [on(b, 'small'), on(b, 'large'), on(b, 'turbo'), on(b, 'four'), on(b, 'frontier')];
  ['Small models', 'GPT-3', 'GPT-3.5 Turbo', 'GPT-4', 'Frontier'].forEach((s, i) => {
    g.line([points[i], base - 5, points[i], base + 11], P.axis, 1.7, 1);
    ink(g, s, points[i], 746, 23, phases[i]);
  });
  g.line([L + 7, chanceY, R, chanceY], P.gloss, 2.2, chance, false, true, true);
  g.tex('\\frac{1}{4} = 25\\%', 310, 649, 26, 'formula', {align: 'left', color: P.white, a: chance});
  const band: [number, number, number, number] = [L + 8, 217, R - L - 9, 48];
  g.rect(band, P.coral, 1.6, .36 + .64 * ceiling, true, true);
  tile(g, band, P.coral, ceiling);
  ink(g, '90s', R - 13, 173, 34, ceiling, P.coral, 'right', 'number');

  const progress = .26 * on(b, 'large', 94) + .28 * on(b, 'turbo', 78) + .21 * on(b, 'four', 65)
    + .25 * between(b, 'frontier', 'nineties');
  const trend = (u: number): Point => [mix(points[0], points[4], u), mix(chanceY - 4, 244, u * u * (3 - 2 * u))];
  curve(g, trend, P.cyan, 4, on(b, 'large'), progress);
  pin(g, ...trend(0), 7.5, P.blue, phases[0]);
  pin(g, ...trend(progress), 8.5, P.gold, on(b, 'large'));

  // The magnifier opens the same public blink-cycle item as the preceding prompt.
  // Show the grading predicate, without attributing a fabricated prediction to a model.
  const cx = 1466, cy = 442;
  arc(g, cx, cy, 173, 0, 2 * Math.PI, P.blue, 2.8, .76 + .24 * look);
  arc(g, cx, cy, 160, .08 * Math.PI, .90 * Math.PI, P.lightCyan, 1.4, .66);
  g.line([1589, 571, 1685, 668], P.blue, 7, .86, false, true);
  ink(g, 'Few-shot item', cx, 215, 30, on(b,'prompt')*until(b,'helm'), P.lightCyan);
  ink(g, 'HELM', cx, 215, 36, on(b, 'helm'), P.white);
  ink(g, 'Blink cycles', cx, 345, 30, .86);
  ['3', '15', '6', '5'].forEach((s, i) => {
    const x = cx - 98 + i * 66;
    ink(g, s, x, 420, 34, .95, P.white, 'center', 'number');
    ink(g, 'ABCD'[i], x, 480, 23, .86, P.lightCyan);
  });
  bracket(g, cx - 56, cx - 8, 510, 8, look);
  ink(g, 'Key  B', cx, 549, 26, look);
  ink(g, 'Prediction ≠ key', cx, 722, 31, on(b, 'helm'), P.coral, 'center', 'formula');
  anchor(g, b, '四选一蒙题线 25% · 25% Chance Baseline', 237, 821, 'chance', 'nineties', 'left', 31);
  anchor(g, b, '原版 MMLU 冲进 90+ 见顶 · Saturated Into the 90s', 605, 112, 'nineties', 'inspect', 'left', 30);
  anchor(g, b, '逐题翻看预测仍具启发 · Inspect Per-Question Errors', 1695, 814, 'inspect', undefined, 'right', 31);
}

export function proBench(g: Stage, b: Clock) {
  const noisy = on(b, 'noisy', 54), trivial = on(b, 'trivial', 58);
  const ten = on(b, 'ten', 60), old = on(b, 'oldChance'), chance = on(b, 'chance');
  ink(g, 'MMLU', 232, 154, 49, 1, P.white, 'left');
  g.line([422, 153, 508, 153], P.blue, 2.3, on(b, 'harden'), true, true);
  ink(g, 'MMLU-Pro', 546, 154, 49, on(b, 'pro'), P.white, 'left');
  ink(g, '2024', 1695, 153, 34, on(b, 'year'), P.lightCyan, 'right', 'number');

  // Cards pass the mesh; question defects take a separate physical exit.
  const meshX = 563, x = 258;
  ink(g, 'Item screening', 227, 250, 34, 1, P.white, 'left');
  const rejects = [noisy, trivial];
  ['Noisy', 'Trivial', 'Retained'].forEach((s, i) => {
    const yy = 341 + 89 * i;
    glass(g, [x, yy - 31, 198, 62], i === 2 ? P.green : P.blue, i===2 ? 1 : 1-.26*rejects[i]);
    ink(g, s, x + 99, yy, 28);
    const progress = i < 2 ? rejects[i] : on(b, 'scrub', 72);
    const xx = mix(479, meshX - 14, progress);
    g.line([472, yy, meshX - 8, yy], P.axis, 1.5, 1);
    tile(g, [xx - 7, yy - 7, 14, 14], i === 2 ? P.green : P.coral, progress);
    if (i < 2) {
      g.line([meshX + 22, yy - 8, meshX + 38, yy + 8], P.coral, 3, progress);
      g.line([meshX + 38, yy - 8, meshX + 22, yy + 8], P.coral, 3, progress);
    }
  });
  ink(g, 'Item pool', 228, 660, 26, on(b,'easy')*until(b,'scrub'), P.lightCyan, 'left');
  ink(g, 'Excluded', 259, 660, 26, trivial, P.coral, 'left');
  const discard: Point[] = [[539,430],[503,467],[503,660],[416,660]];
  route(g,discard,P.coral,between(b,'trivial','four'),trivial);
  for (let i = 0; i < 5; i++) g.line([meshX - 6, 288 + i * 47, meshX + 7, 354 + i * 47], P.lightCyan, 2.2, .85, false, true);
  route(g, [[571, 519], [622, 519], [622, 569], [676, 569]], P.green, between(b, 'scrub', 'four'), .93);

  const bx = 692;
  ink(g, 'Answer space', bx, 250, 34, 1, P.white, 'left');
  choices(g, bx, 302, 4, 60, 55, 60);
  g.tex('\\frac{1}{4} = 25\\%', 1198, 331, 26, 'formula', {align: 'right', color: P.lightCyan, a: old});
  g.line([bx, 396, 1216, 396], P.axis, 1.3, .9);
  const four = on(b, 'four');
  for (let i = 0; i < 10; i++) {
    const a = i < 4 ? four : ease((ten - (i - 4) * .062) / .65);
    const xx = bx + i % 5 * 61, yy = i < 5 ? 427 : 504;
    glass(g, [xx, yy, 55, 58], i < 4 ? P.blue : P.green, a);
    ink(g, 'ABCDEFGHIJ'[i], xx + 27.5, yy + 29, 25, a);
  }
  g.tex('\\frac{1}{10}', 1117, 451, 32, 'formula', {color: P.white, a: ten});
  ink(g, '= 10%', 1117, 524, 38, chance, P.gold, 'center', 'number');
  bracket(g, bx, 1209, 605, 12, ten);
  const chain = on(b, 'chain');
  ink(g, 'Rationale', bx, 681, 31, chain, P.white, 'left');
  g.line([852, 682, 976, 682], P.gold, 2, on(b, 'steps'), true, true);
  for (const x of [863, 901, 939]) pin(g, x, 682, 5, P.gold, on(b,'steps'));
  ink(g, 'Answer', 1021, 682, 31, chain, P.white, 'left');

  // This is a *difference* scale in percentage points, not a new test accuracy.
  const axisX = 1364, zero = 320, unit = 9;
  ink(g, 'Accuracy change', 1504, 250, 32);
  g.line([axisX, zero, axisX, 700], P.axis, 1.7, .9, false, true);
  for (let i = 0; i <= 8; i++) g.line([axisX - 8, zero + i * 45, axisX + (i % 2 ? 8 : 17), zero + i * 45], P.gloss, 1.4, .74);
  ink(g, '0 pp', axisX + 45, zero, 26, 1, P.white, 'left', 'number');
  const low = on(b, 'low'), high = on(b, 'high', 38);
  for (const [xx, value, a] of [[1640,16,low],[1676,33,high]]) {
    g.line([xx+7,zero,xx+7,zero+unit*40],P.axis,1.3,.85,false,true);
    tile(g,[xx,zero,14,value*unit*a],P.coral,a);
  }
  const y1 = zero + 16 * unit, y2 = mix(y1, zero + 33 * unit, high);
  g.path([[axisX + 13, y1], [axisX + 32, y1], [axisX + 32, y2], [axisX + 13, y2]], P.gold, 3.2, low, true);
  ink(g, '−16 pp', 1554, y1, 43, low, P.gold);
  ink(g, '−33 pp', 1554, zero + 33 * unit, 43, high, P.gold);
  anchor(g, b, '4 选 1 猛扩成 10 选 1 · 4 Choices → Up to 10 (10% Chance)', 982, 762, 'chance', 'chain', 'center', 30);
  anchor(g, b, '允许思维链分步推理 · Chain-of-Thought Enabled', 660, 760, 'chain', 'drop', 'left', 30);
  anchor(g, b, '跨卷正确率降 16%–33% · 16%–33% Drop vs MMLU', 1694, 763, 'high', undefined, 'right', 31);
  source(g, 'Wang et al., 2024 · MMLU-Pro', on(b, 'pro'));
}

export function movingTarget(g: Stage, b: Clock) {
  const L = 303, R = 1054, top = 222, base = 724;
  const py = (v: number) => mix(base, top, v / 100);
  const x1 = 447, x2 = 947;
  ink(g, 'MMLU-Pro', 230, 148, 51, .78+.22*on(b,'pro'), P.white, 'left');
  ink(g, 'Accuracy', 607, 151, 32, 1, P.lightCyan, 'left');
  g.line([L, base, R, base], P.axis, 2, 1, true, true);
  g.line([L, base, L, top], P.axis, 2, 1, true, true);
  for (const v of [0, 25, 50, 75, 100]) {
    g.line([L - 7, py(v), L + 7, py(v)], P.axis, 1.5);
    ink(g, String(v) + '%', L - 32, py(v), 23, 1, P.white, 'right', 'number');
  }
  const a = on(b, 'start'), live = on(b, 'live');
  const progress = .46*between(b, 'years', 'climb') + .54*between(b, 'climb', 'live');
  const trend = (u: number): Point => [mix(x1, x2, u), mix(py(33), py(88), u)];
  g.line([x1,base-8,x1,py(33)+16],P.blue,1.4,a*.67,false,true,true);
  g.line([x2,base-8,x2,py(88)+97],P.blue,1.4,live*.67,false,true,true);
  curve(g, trend, P.blue, 3, a, progress, true);
  pin(g, x1, py(33), 9, P.cyan, a);
  pin(g, ...trend(progress), 9, P.gold, on(b, 'years'));
  ink(g, '≈33%', x1+15, py(33)-75, 47, a, P.cyan, 'right');
  ink(g, '≈88%', x2+30, py(88)+63, 47, live, P.gold, 'left');
  for (const [xx, label, reveal] of [[x1, 'Launch · 2024', on(b, 'launch')], [x2, 'Classroom · 2026', on(b, 'years')]] as const) {
    g.line([xx, base - 4, xx, base + 10], P.gloss, 1.7, 1);
    ink(g, label, xx, 772, 27, reveal);
  }
  const space = on(b, 'headroom') * until(b, 'years');
  g.path([[557, top + 7], [576, top + 7], [576, py(33)], [557, py(33)]], P.gold, 2.2, space, true);
  ink(g, 'Headroom', 611, 395, 27, space, P.gold, 'left');
  g.line([L + 14, py(90), R, py(90)], P.coral, 1.8, on(b, 'ninety'), false, true, true);
  ink(g, '90%', R, py(90) - 37, 25, on(b, 'ninety'), P.coral, 'right');
  g.path([[x2+18,py(88)],[1013,py(88)],[1013,py(90)],[x2+18,py(90)]],P.gold,2,on(b,'ceiling'),true);

  const stairs: Point[] = [[1200, 712], [1200, 623], [1304, 623], [1304, 531],
    [1408, 531], [1408, 439], [1512, 439], [1512, 347], [1694, 347]];
  g.path(stairs, P.blue, 3, .88, true);
  for (let i = 0; i < 4; i++)
    tile(g, [1209 + i * 104, 635 - i * 92, 83, 11], P.blue, .95);
  ink(g, 'Undergraduate', 1205, 759, 28, .76+.24*on(b,'undergrad'), P.white, 'left');
  ink(g, 'Doctoral level', 1694, 222, 33, on(b, 'phd'), P.gold, 'right');
  route(g, stairs, P.gold, between(b, 'stairs', 'phd'), on(b, 'stairs'));
  const walk: Point[] = [...stairs.slice(0,-1),[1608,347]];
  const [sx,sy] = along(walk,between(b,'stairs','phd')), sheet=on(b,'exam');
  glass(g,[sx-41,sy-95,82,66],P.blue,sheet);
  for(let i=0;i<4;i++) tile(g,[sx-22+i%2*27,sy-82+(i<2?0:23),17,14],P.cyan,sheet);
  g.line([sx,sy-27,sx,sy-6],P.lightCyan,1.7,sheet,false,true);
  anchor(g, b, '初版难度打回约 33% · MMLU-Pro Launch: ~33%', 228, 838, 'start', 'live', 'left', 30);
  anchor(g, b, '两年狂奔逼近约 88% · Climbed Back to ~88%', 233, 837, 'live', 'stairs', 'left', 30);
  anchor(g, b, '迫使考卷直奔博士深水区 · Escalating to PhD Territory', 1694, 836, 'stairs', undefined, 'right', 30);
}
