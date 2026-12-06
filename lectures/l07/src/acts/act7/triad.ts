import {Stage, Clock, P, type Ink, type Point, ease, on, between, along, heading, label, wire, current, light} from './drawing';

export const peak: Point = [960, 267];
const radius = 293;
export const local: Point = [peak[0] - radius, peak[1] + Math.sqrt(3) * radius];
export const remote: Point = [peak[0] + radius, local[1]];
const vertices = [peak, local, remote], colors = [P.gold, P.cyan, P.green];

function tensor(g: Stage, x: number, y: number, cell: number, ink: Ink, a: number) {
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
    g.data([x + (c - 1.5) * cell + 2, y + (r - 1.5) * cell + 2, cell - 4, cell - 4], ink, a);
}
function triangle(g: Stage, amount: number[], frame: number, flow: number, build = 1) {
  vertices.forEach((p, i) => {
    const q = vertices[(i + 1) % 3];
    const a = amount[i], edge = ease((build - .11 * i) / .77);
    wire(g, along(p, q, .07), along(p, q, .07 + .85 * edge), colors[i], .26 + .68 * a, 3, true);
    wire(g, along(q, p, .82), along(q, p, .92), colors[i], edge * (.26 + .68 * a), 3, true);
    current(g, along(p, q, .09), along(p, q, .90), frame, 175, colors[i], flow * a, i / 3, 5);
    g.dot(...p, 21, colors[i], .10 + .16 * a, true);
    g.dot(...p, 9, colors[i], .48 + .52 * a, true);
  });
}
function sides(g: Stage, store: number, send: number) {
  label(g, 'Store locally', 361, 563, 37, P.cyan);
  label(g, 'SRAM / HBM', 361, 618, 28, P.gloss);
  g.glass([235, 672, 252, 96], P.blue, .52 + .42 * store);
  for (let j = 0; j < 6; j++)
    g.data([258 + j * 36, 698, 23, 45], P.cyan, .38 + .55 * store);
  label(g, 'Communicate remotely', 1558, 563, 32, P.green);
  label(g, 'NVLink / IB', 1558, 618, 28, P.gloss);
  g.glass([1430, 672, 254, 96], P.green, .45 + .5 * send);
  tensor(g, 1480, 722, 15, P.green, .38 + .55 * send);
  for (let j = 0; j < 4; j++) g.data([1544 + 28 * j, 698, 16, 45], P.blue, .38 + .55 * send);
  g.path([[508, 720], [575, 720], [620, local[1]], [643, local[1]]], P.cyan, 2.5, .45 + .45 * store, true);
  g.path([[1277, remote[1]], [1300, remote[1]], [1348, 720], [1408, 720]], P.green, 2.5, .45 + .45 * send, true);
}

export function triad(g: Stage, b: Clock) {
  heading(g, b);
  const compute = on(b, 'recompute'), store = on(b, 'store'), send = on(b, 'remote');
  const trade = on(b, 'trade'), y = 570;
  triangle(g, [compute, store, send], b.frame, trade, between(b, 'open', 'triad'));
  label(g, 'Recompute', 960, 172, 39, P.gold);
  label(g, 'FLOPs', 960, 219, 25, P.gloss, .4 + .6 * compute);
  sides(g, store, send);
  const center: Point = [960, y];
  g.glass([902, y - 58, 116, 116], P.blue, .52 + .40 * on(b, 'core'));
  tensor(g, 960, y, 24, P.lightCyan, .44 + .51 * on(b, 'tensor'));
  label(g, 'Tensor', 960, y + 91, 27, P.white);
  // Three ways to obtain this very same tile: evaluate, load, or fetch.
  const into: Point[] = [[960, 489], [879, 590], [1041, 590]];
  const active = [compute * (1 - store), store * (1 - send), send];
  vertices.forEach((p, i) => {
    const start = along(p, into[i], .15);
    wire(g, start, into[i], colors[i], .65 * active[i], 2, true);
    current(g, start, into[i], b.frame, 91, colors[i], active[i], 0, 6);
  });
}

function ownerBanks(g: Stage, x: number, y: number, sharded: boolean, a: number) {
  for (let r = 0; r < 4; r++) {
    const yy = y + r * 22;
    g.rect([x, yy, 180, 15], P.axis, 1.4, a * .7, true);
    for (let c = 0; c < 4; c++)
      g.data([x + 3 + 44 * c, yy + 3, 41, 9], colorsForState[c], a * (sharded && r !== c ? .10 : .86));
  }
}
const colorsForState = [P.cyan, P.green, P.gold, P.purple];
function pin(g: Stage, p: Point, color: Ink, a: number) {
  g.dot(...p, 16, color, .26 * a, true);
  light(g, p, color, a, 7.5);
}
export function trades(g: Stage, b: Clock) {
  heading(g, b);
  const ddp = on(b, 'ddp'), fsdp = on(b, 'fsdp'), cp = on(b, 'checkpoint'), tp = on(b, 'tp');
  triangle(g, [1, 1, 1], b.frame, .34);
  label(g, 'FLOPs', 960, 209, 34, P.gold);
  label(g, 'HBM', 616, 815, 29, P.cyan);
  label(g, 'NVLink', 1320, 815, 29, P.green);
  const d = along(local, peak, .10), f = along(local, remote, .62);
  const a = along(local, peak, .48), t = along(remote, peak, .16);
  // Four points accumulate on a single scale. Callouts occupy the exterior;
  // the tensor inside the triangle is always the same size.
  const bankAlpha = .20 + .77 * ddp;
  label(g, 'DDP', 255, 550, 38, P.cyan, bankAlpha, 'left');
  label(g, 'Optimizer × W', 255, 603, 28, P.white, bankAlpha, 'left');
  ownerBanks(g, 257, 650, false, bankAlpha);
  label(g, '0 optimizer bytes', 255, 783, 25, P.cyan, on(b, 'zero'), 'left');
  g.path([[462, 697], [552, 697], [592, d[1]], [d[0] - 24, d[1]]], P.cyan, 2, ddp, true);
  pin(g, d, P.cyan, ddp);
  label(g, 'FSDP / ZeRO', 1418, 316, 37, P.purple, .24 + .76 * fsdp, 'left');
  label(g, 'state / W', 1418, 368, 29, P.white, .24 + .76 * fsdp, 'left');
  ownerBanks(g, 1422, 416, true, .20 + .77 * fsdp);
  label(g, '+50% traffic', 1418, 546, 27, P.purple, on(b, 'traffic'), 'left');
  pin(g, f, P.purple, fsdp);
  label(g, 'FSDP', f[0], f[1] + 64, 27, P.purple, fsdp);
  label(g, 'Checkpointing', 256, 339, 34, P.gold, cp, 'left');
  label(g, 'FLOPs ≈ +33%', 256, 391, 28, P.white, on(b, 'forward'), 'left');
  g.path([[470, 390], [637, 390], [737, a[1]], [a[0] - 24, a[1]]], P.gold, 2, cp, true);
  pin(g, a, P.gold, cp);
  label(g, 'TP / SP', 1420, 612, 37, P.green, tp, 'left');
  label(g, 'NVLink bandwidth', 1420, 665, 27, P.white, on(b, 'nvlink'), 'left');
  g.path([[t[0] + 24, t[1]], [1293, t[1]], [1343, 650], [1390, 650]], P.green, 2, tp, true);
  pin(g, t, P.green, tp);
  tensor(g, 960, 548, 21, P.lightCyan, .85);
  g.tex('3F \\to 4F', 960, 657, 28, 'formula', {color: P.gold, a: cp * (1 - tp)});
  label(g, 'shard / device', 960, 657, 27, P.green, on(b, 'nvlink'));
}
