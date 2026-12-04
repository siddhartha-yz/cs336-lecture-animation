import {Clock, Stage, P, brace, facet, grid, ink, lens, mix, on, pin, travel, type Ink, type Point} from './geometry';

function sieve(g: Stage, cx: number, ry: number, color: Ink, light: number, spread: number) {
  const cy = 424, rx = 53;
  lens(g, cx, cy, rx, ry, color, light, 3.2);
  lens(g, cx + 9, cy, rx, ry, color, .56 * light, 1.6);
  // The chords end on the ellipse. As the shells part, their mesh opens with them.
  for (let i = -3; i <= 3; i++) {
    const u = i / 4, v = Math.sqrt(1 - u * u);
    g.line([cx + rx * u, cy - ry * v, cx + rx * u, cy + ry * v], color, 1.3, .7 * light);
    g.line([cx - rx * v, cy + ry * u, cx + rx * v, cy + ry * u], color, 1.2, .6 * light);
  }
  for (const sign of [-1, 1]) {
    const y = cy + sign * (ry + 13);
    g.line([cx - 22 - spread * 8, y, cx + 24, y], color, 2, light, false, true);
    pin(g, cx + 9, cy + sign * ry, color, light, 4.5);
  }
}

export function reasoningWithoutFacts(g: Stage, b: Clock) {
  const peel = travel(b, 'strip', 'isolate'), core = on(b, 'fluid', 38);
  const xLanguage = mix(555, 433, peel), xFacts = mix(782, 680, peel);
  const memory = mix(1, .20, peel);
  for (const [i, item] of ['PPL', 'Exams', 'Code'].entries()) {
    const y = 334 + 89 * i;
    const cue = ['perplexity', 'exams', 'coding'][i];
    const selected = on(b, cue, 65);
    ink(g, item, 287, y, 25, mix(.68, 1, selected), P.white, 'right');
    const ports: Point[] = [[322, y], [xLanguage - 68, y], [xFacts + 66, 424 + 40 * (i - 1)], [913, 424 + 20 * (i - 1)]];
    g.path(ports, P.blue, 1.55, .67 * memory, true);
    pin(g, 322, y, P.lightCyan, .9, 5);
    const probe = on(b, cue, 125);
    pin(g, mix(ports[1][0], ports[2][0], probe), mix(ports[1][1], ports[2][1], probe),
      P.lightCyan, Math.sin(Math.PI * probe), 5.8);
  }
  sieve(g, xLanguage, 186, P.magenta, memory, peel);
  sieve(g, xFacts, 150, P.purple, memory, peel);
  ink(g, 'Language Fluency', xLanguage, 661, 29, mix(.75, 1, on(b, 'fluency')));
  ink(g, 'Memorized World Facts', xFacts + 66, 649, 28, mix(.75, 1, on(b, 'facts')));
  brace(g, 306, 837, 701, 11, P.blue, .75);
  ink(g, '剥离语言与事实 · Strip Language & Trivia', 572, 770, 31, on(b, 'language'));
  const cx = 1060, cy = 424;
  lens(g, cx, cy, 127, 127, P.blue, .85, 1.6);
  const focus = travel(b, 'turn', 'reasoning');
  lens(g, cx, cy, 113, 113, P.lightCyan, mix(.48, 1, core), 3.2,
    (-1.35 + .63 * focus) * Math.PI, (1.12 + .33 * focus) * Math.PI);
  // A spatial object survives both sieves. Its facets meet on the same diagonal.
  const top: Point = [cx, cy - 81], right: Point = [cx + 80, cy], bottom: Point = [cx, cy + 81];
  const left: Point = [cx - 80, cy], joint: Point = [cx + 9, cy - 9];
  facet(g, [top, right, joint], P.lightCyan, mix(.56, 1, core));
  facet(g, [right, bottom, joint], P.blue);
  facet(g, [bottom, left, joint], P.cyan);
  facet(g, [left, top, joint], P.blue);
  ink(g, '流体智力 · Isolate Fluid Intelligence', cx + 12, 589, 30, on(b, 'isolate'), P.lightCyan);
  ink(g, '2019', 303, 157, 61, on(b, 'year'), P.gold, 'left', 'number');
  ink(g, 'GPT-2 era', 482, 163, 33, on(b, 'era'), P.white, 'left');
  ink(g, 'ARC-AGI', cx, 213, 42, on(b, 'arc'));
  const goal = on(b, 'goal', 54), gx = 1505;
  g.line([1210, cy, 1338, cy], P.lightCyan, 2, .6, true, true);
  const start = .75 * Math.PI, arc = 1.5 * Math.PI;
  lens(g, gx, cy, 138, 138, P.axis, 1, 2, start, arc);
  for (let i = 0; i <= 16; i++) {
    const t = start + arc * i / 16, r = i % 4 === 0 ? 151 : 146;
    g.line([gx + 135 * Math.cos(t), cy + 135 * Math.sin(t), gx + r * Math.cos(t), cy + r * Math.sin(t)],
      P.lightCyan, 1.5, .8);
  }
  lens(g, gx, cy, 125, 125, P.green, goal, 5, start, arc * goal);
  ink(g, '100%', gx, cy + 3, 71, goal, P.white, 'center', 'number');
  ink(g, '设计目标 · 100% Human-Solvable Goal', gx, 639, 27, goal);
  ink(g, 'Chollet, 2019 · ARC-AGI', 1698, 835, 18, on(b, 'arc'), P.white, 'right', 'source');
}

export function reasoningModels(g: Stage, b: Clock) {
  const left = 300, base = 646, hinge = 1067, end = 1442;
  g.line([left, base, 1690, base], P.axis, 2, 1, true, true);
  g.line([left, base, left, 167], P.axis, 2, 1, true, true);
  ink(g, 'ARC-AGI', left, 114, 43, 1, P.white, 'left');
  ink(g, '0%', left - 31, base, 28, 1, P.white, 'right', 'number');
  for (let i = 0; i <= 5; i++) {
    const x = mix(left + 20, hinge, i / 5);
    g.line([x, base, x, base + 10], P.axis, 1.6);
    if (i === 0 || i === 4 || i === 5) ink(g, String(2019 + i), x, base + 41, 26, i === 5 ? on(b, 'year') : 1);
  }
  const flat = travel(b, 'start', 'floor'), flatX = mix(left + 20, hinge, flat);
  g.path([[left + 20, base - 8], [flatX, base - 8 - 5 * flat]], P.blue, 4.5, 1, true);
  pin(g, flatX, base - 8 - 5 * flat, P.lightCyan, 1, 7);
  ink(g, 'GPT-3', 598, 567, 35, on(b, 'gpt'), P.lightCyan);
  ink(g, '预训练近零 · Pretraining Flat Near 0%', 667, 481, 34, on(b, 'floor'));
  const dated = on(b, 'year', 60), height = mix(base - 16, 177, dated);
  g.line([hinge, base - 17, hinge, height], P.gold, 2.4, dated, false, true, true);
  ink(g, '推理拐点 · 2024 o1/o3 Inflection', hinge, 119, 32, on(b, 'o1'), P.gold);
  // The source gives a floor, an inflection and two outcomes. Only the x-axis
  // is calendrical; the later v2 trace starts separately and has no invented score.
  function trajectory(x0: number, x1: number, y0: number, y1: number, u: number, color: Ink, a: number) {
    const at = (t: number): Point => [mix(x0, x1, t), mix(y0, y1, t * t * (3 - 2 * t))];
    const points = Array.from({length: 49}, (_, i) => at(u * i / 48));
    g.path(points, color, 4.6, a, true);
    pin(g, ...at(u), color, a, 7);
  }
  trajectory(hinge, end, base - 13, 236, travel(b, 'surge', 'solved'), P.green, on(b, 'surge'));
  trajectory(hinge + 150, end + 22, 545, 449, on(b, 'advance', 70), P.cyan, on(b, 'v2'));
  ink(g, 'ARC-AGI-1', end + 39, 235, 32, on(b, 'solved'), P.green, 'left');
  ink(g, 'ARC-AGI-2', end + 60, 447, 32, on(b, 'v2'), P.cyan, 'left');
  ink(g, '一代近解，二代进展 · v1 Near Solved, v2 Climbing', 1690, 790, 28, on(b, 'advance'), P.white, 'right');
  const bed = on(b, 'foundation', 52);
  brace(g, left + 20, hinge - 12, 724, 13, P.blue, mix(.28, 1, bed));
  ink(g, 'Pretraining foundation', (left + 20 + hinge - 12) / 2, 797, 31, bed, P.lightCyan);
}

export function humanPrior(g: Stage, b: Clock) {
  const x = 251, y = 280, pitch = 27;
  const focus = on(b, 'priors');
  // The same L can be recognized as an object and reflected around a visible axis.
  for (const [i, caption] of ['Object', 'Symmetry', 'Geometry'].entries()) {
    const xx = x + i * 205;
    grid(g, xx, y, 5, 5, pitch, .85);
    const cells: Point[] = i === 2 ? [[1, 1], [1, 2], [1, 3], [2, 3], [3, 3]] : [[0, 1], [0, 2], [1, 2]];
    for (const [col, row] of cells)
      g.data([xx + col * pitch + 1, y + row * pitch + 1, pitch - 2, pitch - 2], P.blue, .87);
    if (i === 1) {
      g.line([xx + 2.5 * pitch, y - 16, xx + 2.5 * pitch, y + 5 * pitch + 16], P.gold, 1.7, 1, false, true, true);
      for (const [col, row] of cells)
        g.data([xx + (4 - col) * pitch + 1, y + row * pitch + 1, pitch - 2, pitch - 2], P.lightCyan, .87 * on(b, 'symmetry'));
    }
    if (i === 2) g.path([[xx + 1.5 * pitch, y + 1.5 * pitch], [xx + 3.5 * pitch, y + 3.5 * pitch]],
      P.gold, 2.8, on(b, 'geometry'), true);
    ink(g, caption, xx + 2.5 * pitch, 474, 28, mix(.65, 1, focus));
  }
  brace(g, x, x + 545, 523, 14, P.blue, .96);
  ink(g, '视觉先验 · Built on Human Visual Priors', 525, 602, 33, on(b, 'limits'));
  const border = 1252, level = 684, cap = on(b, 'solvable');
  const range: Point[] = [[860, level], [932, 610], [987, 626], [1078, 523], [1150, 571], [border, 454]];
  range.slice(1).forEach((end, i) => {
    const start = range[i];
    facet(g, [start, end, [end[0], level], [start[0], level]], P.blue, .52, P.blue, .25);
  });
  g.path(range, P.lightCyan, 3.3, .95, true);
  g.line([860, level, 1706, level], P.axis, 1.8, 1, true, true);
  g.line([border, 220, border, level], P.gold, 2.5, mix(.45, 1, cap), false, true, true);
  pin(g, border, 454, P.gold, cap, 7);
  ink(g, '人类可解上限 · Capped at Human Solvability', border - 67, 167, 33, on(b, 'target'), P.gold);
  const frontier = on(b, 'frontier', 62);
  const peaks: Point[] = [[border + 24, 463], [1337, 496], [1429, 311], [1495, 401], [1598, 213], [1685, 366]];
  g.path(peaks, P.purple, 3.2, mix(.35, 1, frontier), true);
  g.path([[1429, 311], [1449, 389], [1468, 364]], P.purple, 1.7, frontier);
  g.path([[1598, 213], [1579, 304], [1559, 284]], P.purple, 1.7, frontier);
  ink(g, 'IMO gold', 1411, 256, 27, on(b, 'imo'));
  ink(g, 'Open math', 1622, 162, 27, on(b, 'open'));
  ink(g, '超人前沿 · Excludes Superhuman Frontiers', 1288, 593, 26, frontier, P.white, 'left');
  brace(g, 866, border - 12, 712, 10, P.gold, cap);
}
