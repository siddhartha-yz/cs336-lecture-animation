import {type Stage, type Clock, type Point, P, ranks, ease, on, between, mix, along,
  heading, label, wire, light, current} from './drawing';
import {peak, local, remote} from './triad';

const colors = [P.lightCyan, P.cyan, P.green, P.gold];
const steps = ['Kernel benchmark + compile', 'DDP from collectives', 'Async gradient buckets', 'ZeRO-1 optimizer'];
const starts: Point[] = [[749, 698], [900, 583], [1051, 468], [1202, 353]];
const folds = [local, along(local, peak, .25), along(local, peak, .60), peak,
  along(peak, remote, .25), along(peak, remote, .50), along(peak, remote, .75), remote];
const stair = starts.flatMap(([x, y], i) =>
  [[x - 18, i ? starts[i - 1][1] - 12 : y + 79], [x - 18, y - 12]] as Point[]);

function benchmark(g: Stage, a: number, elapsed: number) {
  label(g, 'CUDA events', 234, 319, 34, P.lightCyan, a, 'left');
  const x1 = 302, x2 = 609, y = 486;
  wire(g, [238, y], [657, y], P.axis, a, 2, true);
  for (const x of [x1, x2]) g.line([x, y - 48, x, y + 52], P.lightCyan, 2, a, false, true, true);
  label(g, 'start', x1, y - 84, 25, P.gloss, a);
  label(g, 'end', x2, y - 84, 25, P.gloss, a);
  g.data([x1 + 3, y - 19, 301, 38], P.blue, a * .34);
  if (elapsed > 0) g.data([x1 + 3, y - 19, 301 * elapsed, 38], P.cyan, a);
  light(g, [mix(x1, x2, elapsed), y], P.lightCyan, a);
  g.tex('\\Delta t = \\text{end} - \\text{start}', 449, 592, 29, 'formula', {color: P.white, a});
  label(g, 'torch.compile', 449, 662, 24, P.lightCyan, a, 'center', 'mono');
}
function gradients(g: Stage, b: Clock, a: number, bucket: number) {
  label(g, 'All-Reduce', 232, 319, 36, P.cyan, a, 'left');
  for (let i = 0; i < 4; i++) {
    const y = 395 + 85 * i, x = 365 + (1 - bucket) * 35 * i;
    label(g, 'g' + i, 259, y, 29, P.gloss, a);
    for (let j = 0; j < 3; j++)
      g.data([x + 26 * j, y - 13, 23, 26], ranks[i], a);
    const end: Point = [640, y];
    wire(g, [x + 92, y], end, P.green, a * .65, 2, true);
    current(g, [x + 92, y], end, b.frame, 82, P.green, a, i * .24);
  }
  wire(g, [660, 394], [660, 650], P.green, a, 3);
  label(g, 'async_op=True', 448, 730, 26, P.green, a * bucket, 'center', 'mono');
}
function optimizer(g: Stage, a: number, sharded: number) {
  label(g, 'Adam states', 232, 319, 36, P.gold, a, 'left');
  for (let i = 0; i < 4; i++) {
    const y = 387 + 86 * i;
    label(g, 'R' + i, 260, y + 24, 25, P.gloss, a);
    for (let j = 0; j < 4; j++) {
      const x = 317 + 77 * j, own = i === j ? 1 : 1 - sharded;
      g.rect([x, y, 56, 47], P.axis, 1.4, .59 * a, true, true);
      g.data([x + 5, y + 5, 46, 16], ranks[j], own * a);
      g.data([x + 5, y + 26, 46, 16], ranks[j], own * a * .72);
    }
  }
  label(g, 'm, v', 466, 733, 30, P.gold, a);
}

export function assignment(g: Stage, b: Clock) {
  heading(g, b);
  const fold = between(b, 'open', 'assignment');
  g.path(folds.map((p, i) => along(p, stair[i], fold)), P.gold, 2.5, 1 - .48 * fold, true);
  wire(g, along(local, remote, ease(fold / .55)), remote, P.cyan, 1 - ease(fold / .55), 3);
  const show = ease((fold - .82) / .18);
  const ddp = on(b, 'ddp', 35), hook = on(b, 'hooks'), zero = on(b, 'zero', 42);
  const enter = [on(b, 'benchmark'), ddp, hook, zero], leave = [ddp, hook, zero, 0];
  starts.forEach(([x, y], i) => {
    const extend = ease((fold - .19 - .08 * i) / .52);
    const a = .35 + .49 * enter[i] + .16 * (1 - leave[i]);
    g.glass([x, y, 487 * extend, 74], colors[i], extend * a);
    label(g, steps[i], x + 26, y + 37, 31, P.white, show * a, 'left');
    g.data([x, y + 79, 487 * extend, 5], colors[i], extend * a * .76);
  });
  label(g, 'Raw primitives', 1686, 265, 30, P.lightCyan, on(b, 'wrappers'), 'right');
  // Clear the previous experiment before reusing its work surface and labels.
  benchmark(g, ease((fold - .12) / .56) * (1 - ease(2 * ddp)), between(b, 'assignment', 'kernel'));
  gradients(g, b, show * ease(2 * ddp - 1) * (1 - ease(2 * zero)), between(b, 'hooks', 'packed'));
  optimizer(g, show * ease(2 * zero - 1), between(b, 'zero', 'scratch'));
}
