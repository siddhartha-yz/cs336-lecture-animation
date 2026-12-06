import {Stage, Clock, P, ranks, mix, ease, on, between, heading, label, indexed,
  axes, wire, light, current, type Point} from './drawing';

const gpuX = [870, 1110, 1350, 1590];

export function sequence(g: Stage, b: Clock) {
  heading(g, b);
  const axis = on(b, 'axis'), chop = on(b, 'chop', 45);
  const split = on(b, 'split', 101), ring = on(b, 'attention', 42);
  axes(g, [1332, 150], axis, 0, 1, 83, between(b, 'open', 'fiveD'));
  const grow = between(b, 'contexts', 'longContext');
  const size = mix(149, 240, grow), pitch = size / 8;
  label(g, 'Causal attention', 361, 263, 34);
  // Only the causal half is populated. After sharding, row colour denotes
  // the owner of Q; the global attention problem still has the same extent.
  const owners = [0, 0, 1, 1, 2, 2, 3, 3];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c <= r; c++) {
      const box: [number, number, number, number] = [236 + c * pitch, 315 + r * pitch, pitch - 3, pitch - 3];
      g.data(box, P.lightCyan, .68 * (1 - split));
      g.data(box, ranks[owners[r]], .86 * split);
    }
  }
  g.path([[227, 303], [227, 566], [489, 566]], P.axis, 2, .85, true);
  g.tex('O(S^2)', 358, 610, 42, 'formula', {color: P.lightCyan, a: on(b, 'quadratic'), write: on(b, 'quadratic', 36)});
  label(g, 'B = 1', 358, 686, 30, P.gloss, on(b, 'batch'));
  // A fixed HBM ceiling. Cutting S reduces the local footprint, not S itself.
  const overflow = on(b, 'overflow', 47), used = mix(105 + 173 * grow, 95, split);
  g.rect([561, 366, 66, 198], P.axis, 1.7, .82, true);
  g.data([576, 564 - used, 36, used], P.cyan, .83);
  g.line([541, 366, 646, 366], P.coral, 3, .38 + .62 * overflow);
  label(g, 'HBM', 594, 605, 29);
  label(g, 'OOM', 594, 246, 30, P.coral, overflow * (1 - split));
  label(g, 'S', 775, 263, 36, P.lightCyan);
  wire(g, [820, 264], [1686, 264], P.lightCyan, .62 + .38 * axis, 2.6, true);
  for (const x of [1080, 1550])
    g.line([x, 256, x, 272], P.lightCyan, 2, on(b, 'contexts'));
  label(g, '128K', 1080, 227, 29, P.lightCyan, on(b, 'shortContext'));
  label(g, '1M tokens', 1550, 227, 31, P.lightCyan, on(b, 'longContext'));

  gpuX.forEach((dest, i) => {
    const packed = 916 + 204 * i;
    const x = mix(packed, dest, split), y = mix(364, 552, split);
    // Exactly four equal slices. Every token keeps its colour and its index.
    g.glass([dest - 103, 457, 206, 196], P.blue, .45 + .45 * split);
    label(g, 'GPU ' + i, dest, 607, 26);
    for (let j = 0; j < 6; j++)
      g.data([x - 96 + j * 33, y - 19, 27, 38], ranks[i], .88);
    indexed(g, 'S', String(i), packed + 3, 306, 27, P.white, chop * (1 - ease(split / .15)));
    indexed(g, 'S', String(i), dest + 3, 494, 27, P.white, on(b, 'peers'));
    if (i < 3) {
      const blade = packed + 102;
      g.line([blade, 311, blade, 399], P.lightCyan, 3, chop * (1 - split), false, true, true);
    }
    const norm = on(b, 'norm');
    label(g, 'LayerNorm', dest, 699, 24, P.lightCyan, norm);
    // A separate lane under the labels closes the ring from GPU 3 to GPU 0.
    const lo: Point = [dest, 739], hi: Point = [gpuX[(i + 1) % 4], 739];
    if (i < 3) {
      wire(g, [lo[0] + 14, lo[1]], [hi[0] - 15, hi[1]], P.green, ring, 2.5, true);
      current(g, lo, hi, b.frame - b.row.cues.attention, 95, P.green, ring);
    }
    g.dot(...lo, 7, ranks[i], ring, true);
  });
  g.path([[1590, 753], [1590, 784], [870, 784], [870, 753]], P.green, 2.5, ring, true);
  wire(g, [870, 779], [870, 753], P.green, ring, 2.5, true);
  current(g, [1590, 784], [870, 784], b.frame - b.row.cues.attention, 95, P.green, ring);
  label(g, 'K / V', 1230, 825, 28, P.green, ring);
}

const expertInk = [P.cyan, P.green, P.gold, P.purple, P.orange, P.blue, P.magenta, P.lightCyan];
const rankCenters = [365, 760, 1155, 1550];
const ports = rankCenters.flatMap(x => [x - 74, x + 74]);
// One selected route per displayed token. The same permutation is inverted
// after the FFNs finish, restoring the original token order.
const destination = [4, 3, 1, 7, 0, 6, 2, 5];
function route(sender: number, u: number): Point {
  return [mix(ports[sender], ports[destination[sender]], ease(u / .78)), mix(353, 643, u)];
}
const routes = destination.map((_, i) => Array.from({length: 28}, (__, j) => route(i, j / 27)));

export function experts(g: Stage, b: Clock) {
  heading(g, b);
  const fifth = on(b, 'expert'), local = between(b, 'place', 'ranks'), gate = on(b, 'gate');
  axes(g, [1332, 150], 1, fifth);
  label(g, 'Top-k gate', 229, 242, 31, P.white, .56 + .44 * gate, 'left');
  label(g, 'DeepSeek  /  Mixtral', 1686, 242, 27, P.gloss, on(b, 'models'), 'right');
  const offset = [0, 21, 42, 8, 32, 48, 14, 35];
  const travel = (from: string, to: string, delay: number) =>
    ease((b.frame - b.row.cues[from] - delay) / (b.row.cues[to] - b.row.cues[from] - 38));
  const outbound = offset.map(delay => travel('dispatch', 'owner', delay));
  const returning = offset.map(delay => travel('gather', 'back', delay));
  const wires = on(b, 'inspect', 35);
  for (let i = 0; i < 8; i++) {
    const x = ports[i], owner = destination[i], col = expertInk[owner];
    const y = 319;
    // The winning bar and token match the destination expert, even at a crossing.
    g.rect([x - 42, y - 32, 84, 57], P.axis, 1.5, .63, true);
    for (let j = 0; j < 4; j++) {
      const high = j === owner % 4;
      const h = high ? 30 : 8 + ((i + j) % 3) * 4;
      g.data([x - 27 + 15 * j, y + 12 - h, 9, h], high ? col : P.blue, .23 + .67 * gate);
    }
    g.path(routes[i], P.purple, 2.6, wires * (.35 + .27 * outbound[i] * (1 - returning[i])), true);
  }
  rankCenters.forEach((x, r) => {
    g.glass([x - 160, 593, 320, 175], P.blue, .65 + .25 * local);
    label(g, 'GPU ' + r, x, 625, 26);
    for (let j = 0; j < 2; j++) {
      const e = 2 * r + j, xx = ports[e], ink = expertInk[e];
      const sender = destination.indexOf(e);
      const working = ease((outbound[sender] - .84) / .16) * (1 - returning[sender]);
      const resident = .53 + .47 * on(b, 'networks');
      g.glass([xx - 55, 655, 110, 73], ink, resident);
      indexed(g, 'E', String(e), xx + 4, 688, 30, P.white, resident);
      for (let k = 0; k < 3; k++) {
        const h = [9, 17, 9][k];
        g.data([xx - 26 + k * 20, 751 - h, 13, h], ink, .39 + .59 * working);
      }
    }
  });
  for (let i = 0; i < 8; i++) {
    const p = route(i, outbound[i] * (1 - returning[i]));
    light(g, p, expertInk[destination[i]], .96, 9);
    // A returned activation has been through its FFN.
    g.rect([p[0] - 13, p[1] - 13, 26, 26], expertInk[destination[i]], 1.5, returning[i]);
  }
  label(g, 'All-to-All', 960, 819, 38, P.purple, wires);
  label(g, 'Dispatch', 745, 819, 28, P.lightCyan, on(b, 'dispatch') * (1 - on(b, 'gather')));
  label(g, 'Combine', 1175, 819, 28, P.green, on(b, 'gather'));
}
