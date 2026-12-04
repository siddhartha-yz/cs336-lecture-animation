import {Clock, Stage, P, ease, ink, lens, mix, on, pin, travel, type Ink, type Point} from './geometry';

function setting(g: Stage, x: number, y: number, name: string, color: Ink, a: number) {
  // Each site is drawn as a small working object with its own reading geometry.
  const cx = x, cy = y - 23;
  if (name === 'Clinic') {
    g.path([[cx - 67, cy], [cx - 33, cy], [cx - 23, cy - 12], [cx - 14, cy + 5],
      [cx - 4, cy - 29], [cx + 7, cy + 20], [cx + 18, cy], [cx + 65, cy]], color, 3, a, true);
  } else if (name === 'Courtroom') {
    g.path([[cx - 13, cy + 23], [cx + 13, cy + 23], [cx, cy + 17], [cx, cy - 21]], color, 2.4, a, true);
    g.line([cx - 55, cy - 10, cx + 55, cy - 23], color, 2.4, a);
    for (const [dx, dy] of [[-45, -11], [45, -22]]) {
      g.path([[cx + dx - 14, cy + dy + 29], [cx + dx, cy + dy], [cx + dx + 14, cy + dy + 29],
        [cx + dx - 14, cy + dy + 29]], color, 1.8, a, true);
    }
  } else if (name === 'Finance') {
    for (const [i, v] of [11, 20, 13, 24, 16].entries()) {
      const px = cx - 45 + 23 * i;
      g.line([px, cy - v - 8, px, cy + 23], color, 1.8, a);
      g.data([px - 5, cy - v, 10, v + 10], color, .86 * a);
    }
  } else {
    g.rect([cx - 55, cy - 26, 110, 49], color, 1.6, a, true);
    g.path([[cx - 33, cy + 13], [cx - 5, cy - 15], [cx + 24, cy + 13], [cx - 33, cy + 13]], color, 2, a);
    g.line([cx - 5, cy - 15, cx - 5, cy + 13], color, 1.2, a, false, false, true);
  }
  ink(g, name, x, y + 49, 29, mix(.76, 1, a));
}

export function situatedRisk(g: Stage, b: Clock) {
  const change = travel(b, 'shift', 'cultures');
  const points: [number, number, string, Ink, string][] = [
    [335, 224, 'Clinic', P.green, 'clinic'], [1570, 224, 'Courtroom', P.purple, 'court'],
    [335, 599, 'Finance', P.gold, 'domains'], [1570, 599, 'Classroom', P.lightCyan, 'classroom'],
  ];
  const leads: Point[][] = [
    [[427, 202], [575, 202], [655, 286], [734, 318]],
    [[1475, 202], [1343, 202], [1260, 286], [1192, 320]],
    [[427, 577], [571, 577], [665, 494], [742, 478]],
    [[1475, 577], [1348, 577], [1263, 495], [1181, 479]],
  ];
  points.forEach(([x, y, domain, color, cue], i) => {
    const lit = on(b, cue);
    setting(g, x, y, domain, color, mix(.55, 1, lit));
    g.path(leads[i], color, 1.75, mix(.45, 1, lit), true);
    pin(g, ...leads[i][0], color, 1, 5.3);
  });
  ink(g, '情境安全 · Safety Is Deeply Contextual', 960, 123, 39, mix(.63, 1, on(b, 'context')));
  const lobes: [number, number, Ink, Ink, string, string][] = [
    [881, 370, P.purple, P.lightCyan, 'Politics', 'politics'],
    [1037, 370, P.lightCyan, P.green, 'Laws', 'laws'],
    [959, 486, P.green, P.purple, 'Social norms', 'norms'],
  ];
  for (const [cx, cy, original, next, name, cue] of lobes) {
    const a = mix(.65, 1, on(b, cue)), opening = travel(b, 'safety', 'context');
    const arc = 2 * Math.PI * mix(.64, 1, opening);
    lens(g, cx, cy, 143, 126, original, a * (1 - change), 3.6, -Math.PI / 2, arc);
    lens(g, cx, cy, 143, 126, next, a * change, 3.6, -Math.PI / 2, arc);
    const side = name === 'Politics' ? -1 : name === 'Laws' ? 1 : 0;
    ink(g, name, cx + side * 58, cy + (side ? -25 : 52), 30, a);
  }
  const context = on(b, 'cultures');
  ink(g, '地域差异 · Norms Vary Across Regions', 961, 665, 30, context, P.lightCyan);
  const binary = on(b, 'binary');
  ink(g, 'Block', 375, 757, 27, binary);
  ink(g, 'Allow', 623, 757, 27, binary);
  g.line([442, 757, 552, 757], P.axis, 2, binary, false, true);
  lens(g, 444, 757, 7, 7, P.coral, binary, 2);
  lens(g, 551, 757, 7, 7, P.green, binary, 2);
  ink(g, '超越二元开关 · Far Beyond a Binary Switch', 1558, 757, 31, binary, P.white, 'right');
}

function fork(g: Stage, points: Point[], t: number, color: Ink, a: number, width: number) {
  // Move the tip by path length so it keeps its speed across the bend.
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let walk = t * lengths.reduce((total, d) => total + d, 0);
  const line: Point[] = [points[0]];
  for (let i = 0; i < lengths.length; i++) {
    const u = Math.min(1, walk / lengths[i]);
    line.push([mix(points[i][0], points[i + 1][0], u), mix(points[i][1], points[i + 1][1], u)]);
    walk -= lengths[i];
    if (walk <= 0) break;
  }
  g.path(line, color, width, a, true);
  const tip = line[line.length - 1], start = line[line.length - 2];
  const angle = Math.atan2(tip[1] - start[1], tip[0] - start[0]);
  const head = 15 * Math.min(1, t * 16);
  g.path([[tip[0] - head * Math.cos(angle - .46), tip[1] - head * Math.sin(angle - .46)], tip,
    [tip[0] - head * Math.cos(angle + .46), tip[1] - head * Math.sin(angle + .46)]], color, width, a);
}

export function riskDirection(g: Stage, b: Clock) {
  const capability = travel(b, 'skill', 'accurate'), top = travel(b, 'hallucinations', 'together');
  const splitInk = travel(b, 'ability', 'directions');
  const x = 251, base = 547;
  for (let i = 0; i < 7; i++) {
    const h = 22 + 18 * i, filled = ease((capability * 8 - i) / 2);
    g.rect([x + 39 * i, base - h, 29, h], P.blue, 1.45, .76, true);
    g.data([x + 39 * i + 1, base - h * filled, 27, h * filled], P.lightCyan, .86 * filled);
  }
  ink(g, 'Capability', 391, 607, 37);
  const hub: Point = [740, 430];
  g.path([[532, 474], [597, 474], [654, 430], hub], P.lightCyan, 3.5, 1, true);
  pin(g, ...hub, P.lightCyan, 1, 8);
  const high: Point[] = [hub, [821, 430], [986, 264], [1603, 264]];
  g.path(high, P.green, 2, mix(.18, .38, splitInk), true);
  fork(g, high, top, P.green, on(b, 'hallucinations'), 4.4);
  ink(g, '少幻觉 · Hallucinations Drop With Skill', 1289, 148, 35, on(b, 'hallucinations'));
  for (const [i, domain] of ['Medical', 'Legal', 'Finance'].entries()) {
    const px = 1057 + i * 203;
    pin(g, px, 264, P.green, on(b, 'hallucinations'), 6);
    ink(g, domain, px, 218, 29, mix(.72, 1, top));
  }
  const split = on(b, 'contrast'), names = ['Sycophancy', 'Abetting crimes', 'Inequality', 'Loss of critical thinking'];
  const cues = ['sycophancy', 'crimes', 'inequality', 'thinking'];
  for (const [i, name] of names.entries()) {
    const endY = 407 + i * 81, active = on(b, cues[i], 42);
    const branch: Point[] = [hub, [835, 430], [936, 497], [1013, 497], [1117, endY], [1234, endY]];
    g.path(branch, P.orange, 1.45, mix(.14, .36, splitInk), true);
    fork(g, branch, active, P.orange, active, 3.0);
    ink(g, name, 1272, endY, 30, mix(.64, 1, active), P.white, 'left');
  }
  ink(g, '迎合与滥用 · Sycophancy & Misuse Diverge', 228, 297, 29, split, P.orange, 'left');
  const ruler = on(b, 'ruler');
  for (const [start, end] of [[250, 916], [997, 1668]]) {
    g.line([start, 735, end, 735], P.axis, 2.2, .88, false, true);
    for (let i = 0; i <= 18; i++) {
      const xx = mix(start, end, i / 18), h = i % 3 ? 7 : 15;
      g.line([xx, 735, xx, 735 + h], P.axis, 1.4, .85);
    }
  }
  g.path([[931, 751], [947, 720]], P.gold, 2.5, ruler, true);
  g.path([[955, 751], [971, 720]], P.gold, 2.5, ruler, true);
  ink(g, '单一标尺的局限 · No Single Safety Ruler', 957, 811, 31, ruler);
}
