import {type Painter, type Point, type Stage, P, between, ease, on, pulse, sub, term, text} from './marks';

// One routing decision per token. The return edge reverses the very same
// decision, so combine restores the originating sequence position.
const routes = [[0, 0], [0, 2], [0, 3], [1, 1], [1, 2], [2, 0], [2, 2], [2, 3], [3, 1], [3, 2]];
const tokenInk = [P.cyan, P.gold, P.lightCyan, P.purple];
const rowY = (rank: number) => 275 + rank * 133;
const incoming = (src: number, dest: number): Point[] =>
  [[386, rowY(src)], [836, rowY(dest)]];
const returning = (src: number, dest: number): Point[] =>
  [[1084, rowY(dest)], [1534, rowY(src)]];

function batch(g: Stage, t: number, slow: boolean, a: number) {
  const nextSlot = [0, 0, 0, 0];
  for (const [src, dest] of routes) {
    const slot = nextSlot[dest]++, color = tokenInk[src];
    const depart = .012 + src * .021 + slot * .016;
    const arrive = .34 + slot * (slow && dest === 2 ? .094 : .028);
    const result = (slow ? .78 : .58) + slot * .021;
    pulse(g, incoming(src, dest), (t - depart) / (arrive - depart), color, a, 8);
    const queued = ease((t - arrive + .018) / .036) * (1 - ease((t - result) / .036));
    g.data([897 + slot * 33, rowY(dest) + 11, 24, 18], color, a * queued);
    pulse(g, returning(src, dest), (t - result) / .26, color, a, 8);
  }
}

export const exchange: Painter = (g, b) => {
  const all = on(b, 'collective', 68), dispatch = on(b, 'dispatch', 45), combine = on(b, 'combine', 50);
  const slow = .25 * between(b, 'wait', 'focus') + .42 * between(b, 'focus', 'tail')
    + .33 * between(b, 'tail', 'speechEnd'), skew = on(b, 'skew', 64);
  term(g, '全对全通信', 'All-to-all', 218, 95, 42);
  text(g, 'MoE', 1694, 96, 40, P.green, 1, 'right');
  term(g, '派发', 'Dispatch', 611, 182, 33, .44 + .56 * all, 'center', P.white, 1);
  term(g, '合并', 'Combine', 1309, 182, 33, .44 + .56 * combine, 'center', P.white, 1);
  const sample = between(b, 'layer', 'chosen'), mesh = between(b, 'warn', 'collective');
  for (let r = 0; r < 4; r++) {
    const y = rowY(r);
    for (let dest = 0; dest < 4; dest++) {
      const [l0, l1] = incoming(r, dest), [r0, r1] = returning(r, dest);
      const picked = routes.some(([s, d]) => s === r && d === dest);
      const beam = .10 + (picked ? .27 : .04) * mesh;
      g.line([...l0, ...l1], P.orange, picked ? 2.5 : 1.4, beam + (picked ? .22 * dispatch : 0), true, true);
      g.line([...r0, ...r1], P.orange, picked ? 2.5 : 1.4, beam + (picked ? .22 * combine : 0), true, true);
    }
    g.glass([205, y - 41, 158, 82], tokenInk[r]);
    text(g, 'x' + sub(r), 284, y, 35);
    g.glass([1557, y - 41, 158, 82], tokenInk[r], .48 + .52 * combine);
    text(g, 'x′' + sub(r), 1636, y, 35);
    g.glass([858, y - 55, 204, 110], P.green, .62);
    const stopped = skew * (r === 2 ? 0 : 1);
    g.rect([858, y - 55, 204, 110], r === 2 ? P.gold : P.coral, 3.5, r === 2 ? skew : stopped, true);
    text(g, 'GPU ' + r, 960, y - 20, 28);
    for (let j = 0; j < (r === 2 ? 4 : 2); j++)
      g.rect([897 + j * 33, y + 11, 24, 18], P.green, 1.5, .7, true);
  }
  pulse(g, incoming(0, 2), between(b, 'warn', 'messy'), P.cyan);
  pulse(g, returning(0, 2), between(b, 'messy', 'collective'), P.cyan);
  const regular = .54 * between(b, 'dispatch', 'combine') + .31 * between(b, 'combine', 'home')
    + .15 * between(b, 'home', 'wait');
  batch(g, regular, false, dispatch);
  batch(g, .67 * slow, true, on(b, 'wait'));
  text(g, 'Top-k', 612, 753, 28, P.orange, sample * (1 - skew));
  term(g, '等待派发', 'Waiting on dispatch', 218, 817, 30, skew, 'left', P.coral);
  text(g, 'n₂ = 2n₀', 1696, 814, 34, P.gold, skew, 'right');
};

const nvPath: Point[] = [[1686, 322], [1194, 322], [1102, 389], [978, 389]];
const bypassPath: Point[] = [[978, 552], [1124, 552], [1222, 620], [1365, 620]];
const rdmaPath: Point[] = [[1501, 620], [1694, 620]];

export const forwarding: Painter = (g, b) => {
  const dedicated = between(b, 'dedicate', 'focus'), link = on(b, 'nvlink', 45), rdma = on(b, 'rdma', 48);
  const trick = on(b, 'ptx', 45), bypass = between(b, 'bypass', 'tail');
  term(g, '通信内核', 'Communication kernels', 218, 98, 40);
  text(g, 'HybridEP', 1430, 100, 33, P.white, on(b, 'hybrid'), 'right');
  text(g, 'DeepEP', 1695, 100, 34, P.lightCyan, on(b, 'deep'), 'right');
  g.rect([233, 223, 777, 513], P.green, 2.3, .88, true);
  term(g, '计算', 'Compute SMs', 272, 266, 31);
  const sweep = between(b, 'libraries', 'generic') + between(b, 'generic', 'overlap')
    + between(b, 'overlap', 'ptx') + between(b, 'ptx', 'speechEnd');
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
    const x = 272 + 83 * c, y = 319 + 76 * r, comm = c === 7 && r > 0 && r < 4;
    const wave = .82 + .18 * Math.cos(2 * Math.PI * (sweep - (r + c) / 12));
    g.data([x, y, 60, 51], P.green, wave * (comm ? 1 - dedicated : 1));
    if (comm) {
      g.data([x, y, 60, 51], P.gold, dedicated);
      g.line([x + 60, y + 25.5, 978, y + 25.5], P.gold, 2.5, dedicated, false, true);
    }
  }
  g.line([978, 389, 978, 572.5], P.gold, 3, dedicated, false, true);
  term(g, '转发', 'Comm SMs', 1009, 784, 30, dedicated, 'right', P.gold);
  g.path(nvPath, P.cyan, 3, .29 + .71 * link, true);
  g.line([1049, 389, 1009, 389], P.cyan, 3, link, true);
  text(g, 'NVLink', 1472, 269, 36, P.cyan, .44 + .56 * link);
  const t = between(b, 'overlap', 'rdma') + between(b, 'rdma', 'ptx')
    + between(b, 'ptx', 'cache') + between(b, 'cache', 'speechEnd');
  for (let i = 0; i < 3; i++) pulse(g, nvPath, (t + i / 3) % 1, P.cyan, link);
  // The cache path and the direct forwarding path have separate ports and labels.
  const cached = (.20 + .70 * on(b, 'generic')) * (1 - .83 * bypass);
  g.path([[978, 552], [1078, 552], [1144, 465], [1218, 465]], P.blue, 2, cached, true);
  g.glass([1220, 430, 122, 70], P.blue, cached);
  text(g, 'L2', 1281, 465, 31, P.white, cached);
  g.path([[1344, 465], [1433, 465], [1433, 584]], P.blue, 2, cached, true);
  g.path(bypassPath, P.lightCyan, 3, .20 + .8 * trick, true);
  g.glass([1375, 584, 116, 72], P.gold, .4 + .6 * rdma);
  text(g, 'NIC', 1433, 620, 30);
  g.line([...rdmaPath[0], ...rdmaPath[1]], P.gold, 3, .39 + .61 * rdma, true, true);
  text(g, 'RDMA', 1612, 565, 35, P.gold, .45 + .55 * rdma);
  for (let i = 0; i < 3; i++) {
    pulse(g, bypassPath, (t + i / 3) % 1, P.lightCyan, trick);
    pulse(g, rdmaPath, (t + i / 3 + .37) % 1, P.gold, rdma);
  }
  term(g, '未公开指令', 'Undocumented PTX', 1376, 751, 30, trick, 'center', P.lightCyan);
};
