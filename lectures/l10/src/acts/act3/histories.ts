import {Clock, Stage, P, between, ease, flow, glass, ink, mix, on, packet, tensor, until,
  type Color, type Point} from './geometry';

const colors: Color[] = [P.cyan, P.gold, P.purple, P.pink];
const shared = [287, 464, 641, 818], privatePorts = [1078, 1255, 1432, 1609];

export function privateHistories(g: Stage, b: Clock) {
  const mlp = on(b, 'mlp'), users = on(b, 'users'), attn = on(b, 'attention');
  const kv = on(b, 'kv'), extra = on(b, 'extra'), traffic = on(b, 'traffic'), zero = on(b, 'zero');
  ink(g, '前馈权重全员共享 · Shared MLP Weights', 222, 148, 31, mlp * until(b, 'zero'), P.white, 'left');
  ink(g, 'Shared MLP weights', 222, 148, 31, zero, P.white, 'left');
  ink(g, '缓存历史每人私有 · Private Per-User KV', 1679, 148, 31, attn, P.white, 'right');
  const toShared = between(b, 'users', 'same'), toOwn = between(b, 'private', 'traffic');
  for (const [i, c] of colors.entries()) {
    const lx = shared[i], rx = privatePorts[i];
    const a = i === 3 ? extra : 1;
    for (const [x, visible] of [[lx, mix(.5, 1, users)], [rx, mix(.40, 1, attn) * mix(.2, 1, a)]]) {
      ink(g, 'User ' + (i + 1), x, 227, 25, visible);
      tensor(g, [x - 54, 270, 108, 31], 1, 4, c, visible);
    }
    const dest = 414 + 92 * i;
    const path: Point[] = [[lx, 302], [lx, 349], [dest, 448], [dest, 500]];
    flow(g, path, c, mix(.45, 1, users), ease(toShared * 1.35 - .1 * i));
    const paired = on(b, 'private'), rightA = mix(.32, 1, paired) * mix(.34, 1, a);
    const qPath: Point[] = [[rx - 18, 316], [rx - 18, 404]];
    g.line([rx - 18, 316, rx - 18, 404], P.blue, 2.6, rightA, true, true);
    packet(g, qPath, ease(toOwn * 1.4 - .12 * i), c, rightA);
    // A cache behind one HBM port belongs to exactly one query. The two
    // coloured ribbons are its K and V history, each with its own token cells.
    const top = 508, port = on(b, 'private'), cacheA = mix(.37, 1, kv) * mix(.28, 1, a);
    glass(g, [rx - 75, top, 150, 138], c, cacheA);
    ink(g, 'User ' + (i + 1) + ' KV', rx, top + 33, 22, cacheA);
    for (let k = 0; k < 2; k++) {
      const yy = top + 68 + 30 * k, lane = rx - 54;
      tensor(g, [lane, yy, 108, 18], 1, 6, c, cacheA);
      // Origin tags identify positions within different histories. They never
      // cross to another user's SRAM operand as a new sequence joins.
      const pos = (2 * i + k) % 6;
      g.data([lane + 18 * pos, yy, 18, 18], k ? P.green : P.blue, .86 * cacheA);
    }
    g.line([rx + 16, top - 12, rx + 16, 449], c, 2.4, rightA, true, true);
    packet(g, [[rx + 16, top - 12], [rx + 16, 449]],
      i === 3 ? between(b, 'traffic', 'together') : between(b, 'kv', 'extra'), c, rightA);
    g.path([[rx - 41, 423], [rx + 41, 423]], P.blue, 5.5, rightA, true);
    g.dot(rx, 423, 8, P.white, port * a);
  }
  const same = on(b, 'same'), read = on(b, 'read'), share = on(b, 'share');
  glass(g, [235, 500, 640, 147], P.green, mix(.48, 1, same));
  for (const [i, label] of ['Up', 'Gate', 'Down'].entries()) {
    const x = 260 + 203 * i;
    ink(g, label, x + 90, 533, 26, same);
    tensor(g, [x, 568, 181, 55], i === 2 ? 5 : 3, i === 2 ? 3 : 5, P.green, mix(.5, 1, same));
  }
  const load: Point[] = [[239, 717], [467, 717], [505, 674], [548, 674]];
  flow(g, load, P.green, mix(.44, 1, read), between(b, 'read', 'once'));
  g.line([548, 674, 548, 650], P.green, 2.4, read, true);
  ink(g, 'HBM · 1 read', 243, 766, 27, read, P.white, 'left');
  ink(g, 'Reuse = B×', 875, 729, 40, share, P.green, 'right');
  const paired = on(b, 'blue');
  g.path([[937, 282], [954, 282], [954, 646], [937, 646]], P.blue, 2.3, paired, true);
  ink(g, 'B', 954, 229, 38, paired, P.cyan);
  g.line([1006, 680, 1683, 680], P.cyan, 2.2, mix(.45, 1, traffic), false, true);
  for (const [i, x] of privatePorts.entries()) {
    g.line([x, 680, x, 647], colors[i], 2, i === 3 ? traffic : kv);
  }
  ink(g, '1:1 Private Traffic', 1344, 730, 32, kv);
  ink(g, '无跨用户复用红利 · Zero Cross-User Reuse', 1344, 796, 28, zero, P.white);
}
