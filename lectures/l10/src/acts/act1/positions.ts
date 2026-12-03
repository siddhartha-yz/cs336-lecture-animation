import {Clock, Stage, P, anchor, between, brick, ease, math, measure, mix, on, portion,
  signal, tile, until, weight, type XY} from './drawing';

import type {Bounds} from '../../stage';
import {windowLeft, windowRight} from './clocks';

// Identical column centres, W and registration ticks on both sides of the question/reveal cut.
const phrase = ['the', 'model', 'produces', 'the', 'next'];
const center = (i: number) => 714 + i * 200;
const knownY = 276, pendingY = 663, cellW = 162, cellH = 78;
const diagY = (i: number) => 347 + 41 * i;
const positionBox = (i: number, y: number): Bounds => [center(i) - cellW / 2, y - cellH / 2, cellW, cellH];

function ports(g: Stage, top: number, bottom: number) {
  weight(g, 220, 378, 310, 176);
  const branchX = 583, middle = 466;
  g.path([[530, middle], [branchX, middle], [branchX, knownY], [center(0) - cellW / 2, knownY]],
    P.lightCyan, 2.3, top, true);
  g.path([[530, middle], [branchX, middle], [branchX, pendingY], [center(0) - cellW / 2, pendingY]],
    P.purple, 2.3, bottom, true, true);
}
function knownRow(g: Stage, a: number) {
  phrase.forEach((word, i) => {
    tile(g, positionBox(i, knownY), word, P.cyan, a, 32);
  });
}
function generationRow(g: Stage, prefix: number, pending: number, sampled: number[]) {
  phrase.forEach((word, i) => {
    const box = positionBox(i, pendingY);
    if (i < 2) {
      tile(g, box, word, P.cyan, prefix, 32);
    } else {
      const fill = sampled[i - 2];
      g.rect(box, P.purple, 2, pending * (1 - fill), true, true);
      tile(g, box, word, P.gold, fill, 32);
      brick(g, center(i), pendingY + cellH / 2 + 5, cellW, 6, P.gold, fill);
    }
  });
}
function cursor(g: Stage, x: number, a: number) {
  g.path([[x - 12, pendingY + 75], [x, pendingY + 61], [x + 12, pendingY + 75]], P.gold, 3.6, a, true);
}
function diagonal(g: Stage, a: number) {
  for (let i = 0; i < phrase.length; i++) {
    const x = center(i), y = diagY(i);
    g.line([x - 6, y, x + 6, y], P.axis, 1.5, a);
    g.line([x, y - 6, x, y + 6], P.axis, 1.5, a);
  }
}

export function missingPositions(g: Stage, b: Clock) {
  const known = on(b, 'training', 37), inference = on(b, 'inference', 30);
  const ask = on(b, 'question'), wide = on(b, 'all', 35);
  // The edges of the one-second reading window open into the bounds of the two position rows.
  const zoom = between(b, 'puzzle', 'training');
  const sides = [mix(windowLeft, center(0) - cellW / 2 - 25, zoom),
    mix(windowRight, center(4) + cellW / 2 + 25, zoom)];
  for (const x of sides) {
    g.line([x, mix(462, knownY - 57, zoom), x, mix(750, pendingY + 55, zoom)],
      P.gold, 2, .28 * until(b, 'training'), false, true, true);
  }
  ports(g, mix(.18, 1, known), mix(.18, 1, inference));
  for (let i = 0; i < phrase.length; i++) {
    g.rect(positionBox(i, knownY), P.cyan, 1.6, .32 * (1 - known), true);
    if (i < 2) g.rect(positionBox(i, pendingY), P.cyan, 1.6, .32 * (1 - inference), true);
  }
  knownRow(g, known);
  generationRow(g, inference, mix(.18, .94, inference), [0, 0, 0]);
  diagonal(g, on(b, 'positions') * .66);
  anchor(g, '已知位置 · Known positions', 633, 144, on(b, 'puzzle'), 'left', 35);
  anchor(g, '待生成 · To generate', 633, 576, inference, 'left', 35);
  const group = on(b, 'sequence') * until(b, 'inference');
  const span = between(b, 'sequence', 'positions');
  measure(g, center(0) - cellW / 2, mix(center(0), center(4) + cellW / 2, span), 197, P.lightCyan, group, -9);
  const w = on(b, 'transformer') * until(b, 'matrix') + on(b, 'weights') * until(b, 'long');
  const fit = on(b, 'fit') * until(b, 'weights');
  for (let i = 0; i < phrase.length; i++) {
    const x = center(i);
    g.line([x, knownY + 47, x, knownY + 64], P.lightCyan, 2, fit);
    g.line([x, pendingY + 47, x, pendingY + 64], P.lightCyan, 2, fit);
  }
  g.rect([211, 369, 328, 194], P.cyan, 2, w, true);
  // A reading cursor can arrive at the first hole. No link or token spans any future position.
  const cursorX = mix(center(0), center(2), between(b, 'prompt', 'question'));
  cursor(g, cursorX, on(b, 'prompt'));
  const last = mix(center(2), center(4) + cellW / 2, between(b, 'all', 'parallel'));
  measure(g, center(2) - cellW / 2, last, 778, P.purple, ask * wide, 12);
}

export function knownAndUnknown(g: Stage, b: Clock) {
  const mask = on(b, 'mask', 50), gen = on(b, 'generation', 32);
  const training = mix(1, .18, gen);
  ports(g, training, 1);
  knownRow(g, training);
  const first = on(b, 'pick', 18), second = on(b, 'next', 19), third = on(b, 'dependency', 20);
  generationRow(g, 1, .94, [first, second, third]);
  diagonal(g, (1 - mask) * .66);
  anchor(g, '已知位置 · Known positions', 633, 144, until(b, 'mask'), 'left', 35);
  anchor(g, '待生成 · To generate', 633, 576, until(b, 'generation'), 'left', 35);
  anchor(g, '因果掩码 · Causal mask', 196, 293, mask * until(b, 'generation'), 'left', 32);
  anchor(g, '生成 · Generation', 633, 576, gen, 'left', 35);
  measure(g, center(2) - cellW / 2, center(4) + cellW / 2, 778, P.purple, until(b, 'text'), 12);

  // For output row r, the aperture opens from the diagonal towards earlier columns only.
  const open = between(b, 'mask', 'read');
  for (let r = 0; r < phrase.length; r++) {
    for (let c = 0; c <= r; c++) {
      const fill = ease((open * 5 - (r - c)) / .9) * mask * training;
      brick(g, center(c), diagY(r), cellW - 10, 25, r === c ? P.lightCyan : P.blue, fill);
    }
  }
  const forward = on(b, 'forward', 13) * training;
  for (let i = 0; i < phrase.length; i++) {
    g.line([center(i), knownY - cellH / 2, center(i), 204], P.cyan, 2, on(b, 'available') * training);
    brick(g, center(i), 191, 20, 20, P.lightCyan, forward);
  }
  math(g, 'X → Y', center(4), 134, 35, on(b, 'inputs') * training, P.lightCyan);
  const flow = (i: number, t: number) => {
    const source = center(i), target = center(i + 1);
    const route: XY[] = [[source + 40, pendingY + cellH / 2], [source + 40, 775],
      [target - 40, 775], [target - 40, pendingY + cellH / 2]];
    g.path(portion(route, t), P.gold, 2.5, ease(t * 6), true);
    signal(g, route, t, P.gold);
  };
  flow(2, between(b, 'input', 'next'));
  flow(3, between(b, 'serial', 'dependency'));
  const marker = center(2) + 200 * between(b, 'input', 'next') + 200 * between(b, 'serial', 'dependency');
  cursor(g, marker, 1);
  // On “does not exist” the final input port is still open, even though W is already present.
  const absent = on(b, 'until') * until(b, 'serial');
  g.line([center(4) - 33, pendingY, center(4) + 33, pendingY], P.purple, 2, absent, false, false, true);
  g.rect([center(4) - cellW / 2, pendingY - cellH / 2, cellW, cellH], P.gold, 2,
    on(b, 'absent', 12) * until(b, 'serial', 12), true, true);
  const hardware = on(b, 'machine') * until(b, 'larger', 12);
  g.rect([211, 369, 328, 194], P.cyan, 2, hardware);
}
