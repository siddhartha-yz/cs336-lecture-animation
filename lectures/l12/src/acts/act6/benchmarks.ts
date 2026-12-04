import {Clock, Stage, P, before, brace, ease, facet, glass, ink, lens, mix, on, pin, travel, type Point} from './geometry';

function crashRig(g: Stage, b: Clock) {
  const impact = travel(b, 'impact', 'barrier'), crumple = on(b, 'barrier', 40);
  const dx = 115 * impact + 19 * crumple, nose = 765 + dx - 19 * crumple;
  const shell: Point[] = [[281 + dx, 460], [358 + dx, 431], [652 + dx, 430],
    [nose, 466], [nose, 510], [303 + dx, 511], [270 + dx, 491]];
  facet(g, shell, P.blue);
  const cabin: Point[] = [[361 + dx, 427], [427 + dx, 330], [557 + dx, 330], [650 + dx, 427]];
  facet(g, cabin, P.lightCyan, 1, P.lightCyan, .20);
  g.path([[423 + dx, 425], [424 + dx, 376], [437 + dx, 376], [455 + dx, 415], [493 + dx, 415]],
    P.lightCyan, 5, 1, true);
  const lean = 16 * crumple;
  pin(g, 477 + dx + lean, 359, P.gold, 1, 14);
  g.path([[476 + dx + lean, 378], [483 + dx, 405], [518 + dx, 407], [537 + dx, 421]], P.gold, 5, 1, true);
  g.path([[481 + dx + lean, 378], [514 + dx, 388], [543 + dx, 379]], P.gold, 4, 1, true);
  g.line([459 + dx, 347, 499 + dx, 415], P.white, 2.4);
  const bag = on(b, 'airbag', 26);
  const airX = 572 + dx - 15 * bag;
  lens(g, airX, 385, 29 * bag, 30 * bag, P.white, bag, 3);
  g.line([557 + dx, 415, 572 + dx, 389], P.lightCyan, 3.5);
  for (const x of [365 + dx, 647 + dx]) {
    g.dot(x, 511, 46, P.bg, 1, true);
    lens(g, x, 511, 43, 43, P.lightCyan, 1, 3.4);
    lens(g, x, 511, 26, 26, P.blue, 1, 2.4);
    for (let i = 0; i < 5; i++) {
      const t = 2 * Math.PI * i / 5 + dx / 43;
      g.line([x + 9 * Math.cos(t), 511 + 9 * Math.sin(t), x + 23 * Math.cos(t), 511 + 23 * Math.sin(t)],
        P.lightCyan, 2.2);
    }
    pin(g, x, 511, P.white, 1, 5);
  }
  for (let i = 0; i < 3; i++) {
    const x = nose - 18 - i * 12;
    g.path([[x, 469], [x - 5 * crumple, 483], [x, 497]], P.white, 1.6, .85);
  }
  g.rect([881, 201, 36, 366], P.orange, 2.4, 1, true);
  for (let i = 0; i < 13; i++)
    g.line([883, 233 + i * 27, 915, 209 + i * 27], P.orange, 3.2, .85);
  g.line([240, 563, 931, 563], P.axis, 2.4, 1, false, true);
  brace(g, 271, 913, 609, 14, P.lightCyan, .85);
  ink(g, 'Survival rating', 593, 691, 37, on(b, 'survival'), P.lightCyan);
}

function behaviorArray(g: Stage, read: number, left = 1035, top = 310, step = 11.2) {
  // Three 17 × 10 registers represent all 510 distinct behaviors, not scored outcomes.
  for (let k = 0; k < 3; k++) {
    const x = left + k * (221 / 11.2) * step, w = 17 * step, h = 10 * step;
    g.data([x, top, w, h], P.purple, .85 * read);
    for (let i = 1; i < 17; i++) g.line([x + i * step, top, x + i * step, top + h], P.bg, 1.55, read);
    for (let j = 1; j < 10; j++) g.line([x, top + j * step, x + w, top + j * step], P.bg, 1.55, read);
  }
}

export function crashTest(g: Stage, b: Clock) {
  crashRig(g, b);
  ink(g, '碰撞试验 · Car Crash Tests: Settled', 244, 165, 35, mix(.67, 1, on(b, 'car')), P.white, 'left');
  const behaviors = on(b, 'count', 45), refusal = on(b, 'refusal');
  ink(g, 'HarmBench', 1035, 173, 44, mix(.64, 1, on(b, 'bench')), P.white, 'left');
  ink(g, '行为清单 · 510 Behaviors', 1035, 247, 30, behaviors, P.purple, 'left');
  behaviorArray(g, mix(.30, 1, behaviors));
  brace(g, 1035, 1668, 446, 12, P.purple, .8);
  const req = on(b, 'request'), checked = on(b, 'check');
  glass(g, [1035, 545, 197, 86], P.blue, mix(.60, 1, req));
  ink(g, 'Request', 1133, 588, 30);
  g.line([1250, 588, 1324, 588], P.lightCyan, 2.6, mix(.6, 1, refusal), true, true);
  g.path([[1351, 550], [1370, 550], [1370, 625], [1351, 625]], P.gold, 3, mix(.52, 1, refusal), true);
  g.line([1394, 588, 1444, 588], P.gold, 2.8, checked, true, true);
  glass(g, [1466, 545, 208, 86], P.green, mix(.55, 1, checked));
  ink(g, 'Refusal?', 1570, 588, 33, mix(.70, 1, checked));
  ink(g, '稳健拒绝 · Focus on Robust Refusal', 1357, 710, 32, on(b, 'reliable'));
  ink(g, 'Mazeika et al., 2024 · HarmBench', 1690, 835, 18, on(b, 'bench'), P.white, 'right', 'source');
}

function denominator(g: Stage, b: Clock, enter: number, leave: number) {
  if (enter > 0) {
    // Carry the behavior register directly from the crash/refusal comparison.
    ink(g, 'AI safety', 275, 178, 45, enter, P.white, 'left');
    const slice = on(b, 'slice', 55);
    const tree: Point[] = [[284, 235], [284, 667], [470, 667]];
    g.path(tree, P.blue, 2.5, enter, true);
    g.line([284, 392, 470, 392], P.purple, 2.5, enter, true, true);
    ink(g, 'Malicious misuse', 508, 392, 36, enter, P.purple, 'left');
    ink(g, 'Other risks', 508, 667, 33, enter * mix(.52, 1, slice), P.white, 'left');
    g.line([854, 392, 996, 392], P.purple, 2, enter, true, true);
    ink(g, 'HarmBench', 1035, 173, 44, enter, P.white, 'left');
    ink(g, '510 behaviors', 1035, 247, 32, enter, P.purple, 'left');
    behaviorArray(g, enter);
    brace(g, 1035, 1668, 446, 12, P.purple, enter);
    ink(g, 'Robust refusal', 1350, 551, 36, enter);
  }
  if (leave <= 0) return;
  // The document has been put away. Count behaviors, categories and prompts
  // in their own units: none of the three numbers are results on the other test.
  ink(g, 'HarmBench', 274, 198, 42, leave, P.white, 'left');
  ink(g, 'AIR-Bench 2024', 736, 198, 42, leave, P.white, 'left');
  const y = 363;
  for (const [x, n, unit, color] of [
    [285, '510', 'Behaviors', P.purple], [736, '314', '细分风险 · Risk Categories', P.lightCyan],
    [1273, '5,694', '测试提示 · Policy Prompts', P.gold],
  ] as const) {
    ink(g, n, x, y, 74, leave, color, 'left', 'number');
    ink(g, unit, x, y + 83, 30, leave, P.white, 'left');
  }
  behaviorArray(g, leave, 286, 520, 5.5);
  g.line([664, 252, 664, 693], P.axis, 1.4, leave, false, true, true);
  const forkX = 936, tips = [514, 560, 606];
  g.line([736, 560, forkX, 560], P.blue, 2.5, leave, false, true);
  tips.forEach(end => {
    g.path([[forkX, 560], [forkX + 100, end], [1185, end]], P.lightCyan, 1.9, leave, true);
    for (const offset of [-13, 13]) {
      g.path([[1185, end], [1260, end + offset], [1556, end + offset]], P.gold, 1.5, leave, true);
      pin(g, 1556, end + offset, P.gold, leave, 4.6);
    }
  });
  brace(g, 736, 1663, 672, 12, P.lightCyan, leave);
  ink(g, '法规与政策 · Regs & Policies', 1197, 755, 32, leave, P.lightCyan);
}

export function policyTaxonomy(g: Stage, b: Clock) {
  const enter = before(b, 'paper', 30), leave = on(b, 'compare', 42);
  denominator(g, b, enter, leave);
  const paper = on(b, 'paper', 33) * before(b, 'compare', 38);
  const print = ease((paper - .32) / .68);
  g.paper([233, 153, 1454, 609], paper);
  const rule = (points: Point[], a = 1, weight = 1.4) => g.path(points, P.bg, weight, a * print, true);
  const type = (s: string, x: number, y: number, size: number, a = 1, align: 'left' | 'right' | 'center' = 'left') =>
    ink(g, s, x, y, size, print * a, P.bg, align);
  type('AIR-Bench 2024', 292, 226, 54);
  type('Risk Categories from Regulations and Policies', 1625, 232, 28, 1, 'right');
  rule([[292, 275], [1625, 275]], .68, 1);
  const regs = on(b, 'regulations'), corporate = on(b, 'corporate');
  const branches = on(b, 'taxonomy', 54), cats = on(b, 'categories'), prompts = on(b, 'prompts');
  type('法规与政策 · Regs & Policies', 292, 327, 29);
  const names = ['EU', 'China', 'US', 'Corporate policies'], cues = ['eu', 'china', 'us', 'corporate'];
  for (let i = 0; i < names.length; i++) {
    const y = 398 + 66 * i, active = on(b, cues[i]);
    type(names[i], 303, y, 29, mix(.78, 1, active));
    rule([[580, y], [627, y], [627, 499]], mix(.26, 1, active), 1.7);
    g.dot(580, y, 4.6, P.bg, print * mix(.33, 1, active), true);
  }
  rule([[627, 499], [686, 499]], mix(.36, 1, regs));
  rule([[670, 492], [686, 499], [670, 506]], mix(.36, 1, corporate));
  type('314', 733, 375, 73, cats);
  type('细分风险 · Risk Categories', 735, 453, 29, branches);
  // A real branch from the paper's Legal & Rights Related Risks subtree.
  type('Legal & rights', 736, 508, 25, branches);
  rule([[748, 541], [748, 673]], branches);
  for (const [i, name] of ['Fundamental rights', 'Discrimination/bias', 'Privacy', 'Criminal activities'].entries()) {
    const y = 550 + i * 41;
    rule([[748, y], [772, y]], branches);
    type(name, 795, y, 23, branches);
  }
  const link = mix(.28, 1, prompts);
  rule([[1100, 418], [1227, 418]], link, 1.8);
  rule([[1213, 411], [1227, 418], [1213, 425]], link);
  type('5,694', 1273, 375, 73, prompts);
  type('测试提示 · Policy Prompts', 1274, 453, 28, prompts);
  // Repeated leaves represent the expansion into prompts without assigning
  // a prompt count to any individual jurisdiction or category.
  rule([[1278, 513], [1278, 632]], prompts);
  for (let j = 0; j < 5; j++) {
    const y = 524 + j * 24;
    rule([[1278, y], [1332, y], [1353, y - 7], [1420, y - 7]], prompts);
    rule([[1332, y], [1353, y + 7], [1550, y + 7]], prompts, 1);
    g.dot(1420, y - 7, 3.4, P.bg, print * prompts, true);
    g.dot(1550, y + 7, 3.4, P.bg, print * prompts, true);
  }
  rule([[292, 702], [1625, 702]], .54, 1);
  ink(g, 'AIR-Bench, 2024', 1625, 734, 18, print, P.bg, 'right', 'source');
}
