import {Clock, Stage, P, anchor, before, between, glass, ink, mix, on, pin,
  signal, symbols, tile, token, wire, type Point} from './apparatus';

// The two-token construction in sources.md has p(A)>q(A). One free distance
// sets the illustrative bars; exact complementary masses carry into the next shot.
const excess = 1 / 6, pA = .5 + excess, qA = .5 - excess;
const masses = [{name: 'A', p: pA, q: qA}, {name: 'B', p: 1 - pA, q: 1 - qA}];

function ruler(g: Stage, x: number, y: number, w: number, a: number) {
  g.line([x, y, x + w, y], P.axis, 1.7, a, false, true);
  for (let i = 0; i <= 8; i++) {
    const xx = x + w * i / 8;
    g.line([xx, y, xx, y + (i % 4 ? 7 : 13)], P.white, 1.35, a);
  }
  ink(g, '0', x, y + 43, 23, a, 'center');
  ink(g, '1', x + w, y + 43, 23, a, 'center');
}

export function acceptRatio(g: Stage, b: Clock) {
  const walk = on(b, 'walk'), focus = between(b, 'left', 'token'), draft = on(b, 'draft');
  const ratio = on(b, 'ratio'), rule = on(b, 'min'), certain = on(b, 'certain'), less = on(b, 'lower');
  anchor(g, '从左至右顺次核查 · Verify Left to Right', 218, 115, 33, walk * before(b, 'certain'));
  for (let i = 0; i < 4; i++) {
    const x = 220 + i * 153;
    token(g, symbols[i], [x, 173, 103, 75], P.cyan, 1, 33);
    if (i < 3) g.line([x + 115, 210, x + 141, 210], P.cyan, 1.9, 1, true, true);
  }
  const fx = 271.5 + 3 * focus * 153;
  g.line([271.5, 260, 730.5, 260], P.gold, 1.4, .65 * walk, false, true);
  pin(g, fx, 260, P.gold, walk, 5.5);
  g.tex('\\frac{q(x)}{p(x)}', 1696, 115, 32, 'formula', {a: ratio * before(b, 'min'), align: 'right', color: P.gold});
  anchor(g, '接受率取 1 与比值小 · α(x) = min(1, q(x)/p(x))', 1696, 115, 33, rule, 'right');
  g.tex('p(x) > 0', 1015, 211, 34, 'formula', {a: draft, align: 'left', color: P.white});
  g.tex('u \\sim \\operatorname{Uniform}(0, 1)', 1696, 211, 30, 'formula', {a: on(b, 'prob'), align: 'right', color: P.white});
  const chosen = on(b, 'target'), ruleOn = on(b, 'rule');
  const top = 334, base = 634;
  for (const [i, mass] of [masses[1], masses[0]].entries()) {
    const x = i ? 995 : 219;
    const caseOn = i ? less : on(b, 'higher');
    g.tex(i ? 'q(x) < p(x)' : 'q(x) \\ge p(x)', x, 296, 30, 'formula', {a: caseOn, align: 'left', color: P.white});
    g.line([x + 20, base, x + 20, top], P.axis, 1.7, 1, true, true);
    g.line([x + 20, base, x + 295, base], P.axis, 1.7, 1, true, true);
    for (let j = 0; j <= 4; j++) {
      const yy = mix(base, top + 8, j / 4);
      g.line([x + 13, yy, x + 23, yy], P.white, 1.3);
    }
    for (const [j, v] of [mass.p, mass.q].entries()) {
      const bx = x + 66 + j * 112, h = (base - top - 8) * v, color = j ? P.gold : P.cyan;
      g.rect([bx, base - h, 65, h], color, 1.5, mix(.4, .9, j ? chosen : draft), true);
      tile(g, [bx, base - h, 65, h], color, j ? ratio : draft);
      g.tex(j ? 'q(x)' : 'p(x)', bx + 32.5, base + 49, 28, 'formula', {color});
    }
    const rx = x + 341, w = i ? 351 : 313, yy = 500, alpha = Math.min(1, mass.q / mass.p);
    g.tex(i ? '\\alpha = \\frac{q(x)}{p(x)}' : '\\alpha = 1', rx + w / 2, 381, 30, 'formula', {a: caseOn, color: P.white, write: caseOn});
    g.rect([rx, yy - 32, w, 31], P.white, 1.4, mix(.4, .8, ruleOn), true);
    tile(g, [rx, yy - 32, w * alpha, 31], P.green, caseOn);
    if (alpha < 1) tile(g, [rx + w * alpha, yy - 32, w * (1 - alpha), 31], P.coral, less);
    ruler(g, rx, yy, w, 1);
    const threshold = rx + w * alpha;
    g.line([threshold, yy - 51, threshold, yy + 3], P.gold, 2.6, caseOn, false, true);
    if (i) {
      // Two positions on the same uniform ruler demonstrate both outcomes without
      // repeatedly throwing a deterministic "die" and suggesting empirical odds.
      const trial = on(b, 'partial', 42);
      pin(g, rx + w * alpha * .50, yy - 16, P.white, trial, 6);
      pin(g, rx + w * (alpha + (1 - alpha) * .50), yy - 16, P.white, trial, 6);
      g.tex('u \\le \\alpha', rx + w * .24, 594, 28, 'formula', {a: trial, color: P.green});
      g.tex('u > \\alpha', rx + w * .76, 594, 28, 'formula', {a: trial, color: P.coral});
      ink(g, 'Accept', rx + w * .24, 649, 28, trial, 'center');
      ink(g, 'Reject', rx + w * .76, 649, 28, trial, 'center');
    } else {
      ink(g, '100% accept', rx + w / 2, 611, 39, certain, 'center', P.green);
      wire(g, [[rx + 102, 674], [rx + 119, 691], [rx + 154, 653]], P.green, certain, 4);
    }
  }
  anchor(g, '目标更看好必放行 · q ≥ p ⇒ Always Accept', 219, 777, 31, certain);
  g.tex('p(x)\\,\\alpha(x) = \\min(p(x),\\, q(x))', 1697, 777, 30, 'formula', {a: on(b, 'partial'), align: 'right', color: P.white, write: on(b, 'partial', 42)});
}

export function positiveResidual(g: Stage, b: Clock) {
  const reject = on(b, 'reject'), position = on(b, 'position'), replace = on(b, 'replace');
  const norm = on(b, 'norm'), positive = on(b, 'positive'), drop = on(b, 'drop', 48);
  const drawn = on(b, 'shortfall'), all = on(b, 'pass'), bonus = on(b, 'bonus'), exact = on(b, 'exact');
  const lx = 216, base = 527, h = 286;
  anchor(g, '正残差分布精确补抽 · Sample max(q − p, 0)', lx, 117, 32, norm * before(b, 'exact'));
  ink(g, 'Vocabulary', lx, 184, 32);
  for (const [i, label] of ['p(y)', 'q(y)'].entries()) {
    const x = 575 + i * 131, color = i ? P.gold : P.cyan;
    g.line([x, 190, x + 35, 190], color, 3, 1, false, false, !i);
    ink(g, label, x + 55, 190, 26);
  }
  g.line([lx + 25, base, 858, base], P.axis, 1.7, 1, true, true);
  g.line([lx + 25, base, lx + 25, 224], P.axis, 1.7, 1, true, true);
  ink(g, '1', lx - 2, base - h, 22, 1, 'right');
  for (let k = 0; k <= 4; k++) {
    const y = base - k * h / 4;
    g.line([lx + 19, y, lx + 31, y], P.white, 1.3);
  }
  const leftovers = masses.map(m => Math.max(m.q - m.p, 0));
  const total = leftovers.reduce((s, v) => s + v, 0);
  for (const [i, m] of masses.entries()) {
    const x = 320 + i * 288, w = 157;
    const py = base - m.p * h, qy = base - m.q * h, common = Math.min(m.p, m.q);
    tile(g, [x, base - common * h, w, h * common], P.blue, 1);
    if (leftovers[i]) {
      tile(g, [x, qy, w, h * leftovers[i]], P.green, norm);
      wire(g, [[x + w + 13, py], [x + w + 26, py], [x + w + 26, qy], [x + w + 13, qy]], P.green, drawn);
    }
    g.rect([x, qy, w, base - qy], P.gold, 2.8, 1, true);
    g.rect([x - 3, py, w + 6, base - py], P.cyan, 2.5, 1, true, true);
    ink(g, m.name, x + w / 2, base + 45, 34, 1, 'center');
    ink(g, i ? 'q > p' : 'p > q', x + w / 2, 285, 27, reject, 'center', i ? P.green : P.coral);
  }
  // The numerator is a mass, the denominator sums it over the vocabulary.
  g.tex('r(y) = \\frac{\\max(q(y) - p(y),\\, 0)}{\\sum_{v} \\max(q(v) - p(v),\\, 0)}', lx, 696, 30, 'formula', {a: norm, align: 'left', color: P.white, write: on(b, 'norm', 42)});
  g.tex('r(A) = ' + leftovers[0] / total, 357, 811, 28, 'formula', {a: on(b, 'zero'), color: P.white});
  g.tex('r(B) = ' + leftovers[1] / total, 680, 811, 28, 'formula', {a: positive, color: P.green});

  const right = 1698, tape = 978, step = 140, w = 102;
  ink(g, 'All K pass', tape, 207, 29, all);
  for (let i = 0; i < 4; i++) {
    const x = tape + i * step;
    g.rect([x, 261, w, 62], P.green, 1.3, mix(.34, 1, all), true, true);
    token(g, symbols[i], [x, 261, w, 62], P.green, all, 28);
  }
  const bx = tape + 4 * step;
  token(g, '+1', [bx, 249, 150, 87], P.gold, bonus, 35);
  ink(g, 'Bonus from q', right, 375, 27, bonus, 'right', P.gold);
  g.rect([bx - 4, 245, 158, 95], P.gold, 1.6, on(b, 'logits'), true);
  ink(g, 'First rejection', tape, 455, 31, reject);
  for (let i = 0; i < 4; i++) {
    const x = tape + i * step, slot: [number, number, number, number] = [x, 505, w, 77];
    if (i === 1) {
      glass(g, slot, P.coral, (1 - replace) * reject);
      g.rect([x - 5, 500, w + 10, 87], P.gold, 2.1, reject * (1 - drawn), true, true);
      glass(g, slot, P.green, drawn);
      ink(g, 'A', x + w / 2, 543, 36, before(b, 'replace'), 'center');
      ink(g, 'B', x + w / 2, 543, 36, drawn, 'center');
    } else {
      const alpha = i > 1 ? mix(1, .19, drop) : 1;
      token(g, symbols[i], slot, i === 0 ? P.green : P.cyan, alpha);
      if (i > 1) {
        const y = 612;
        g.line([x, y, x + w, y], P.coral, 1.9, drop, false, true);
        g.line([x + w / 2 - 6, y - 7, x + w / 2 + 6, y + 7], P.coral, 2.3, drop);
      }
    }
  }
  const cx = tape + step + w / 2;
  const route: Point[] = [[tape, 660], [cx, 660], [cx, 603]];
  wire(g, route, P.green, reject * mix(.47, 1, position), 2.2, true);
  signal(g, route, between(b, 'norm', 'shortfall'), P.green, 1, 6);
  ink(g, 'B ~ r', tape, 711, 30, drawn, 'left', P.green);
  anchor(g, '丢弃拒点后续草稿 · Drop Remaining Drafts', right, 690, 26, drop, 'right');
  anchor(g, '严格无损等价目标分布 · Exact Target Distribution q', right, 800, 29, exact, 'right');
  wire(g, [[tape, 756], [tape, 746], [right, 746], [right, 756]], P.green, on(b, 'lossless'), 2.2);
}
