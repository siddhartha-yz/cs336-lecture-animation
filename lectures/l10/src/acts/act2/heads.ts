import {Clock, Stage, P, type XY, anchor, before, bracket, glass, ink, mix, on,
  point, pulse, travel} from './geometry';

export function headsPerGroup(g: Stage, b: Clock) {
  const groups = on(b, 'groups'), heads = on(b, 'heads');
  const k = on(b, 'k'), q = on(b, 'query'), total = on(b, 'total');
  anchor(g, '分组查询精确口径 · Clean GQA Convention', 230, 125, 34, before(b, 'total'));
  ink(g, 'Q Heads', 240, 219, 32, 1, P.lightCyan, 'left');
  const groupCount = 3, perGroup = 4;
  const groupLeft = (i: number) => 263 + i * 307;
  for (let j = 0; j < groupCount; j++) {
    const start = groupLeft(j), hub = start + 109;
    for (let i = 0; i < perGroup; i++) {
      const x = start + i * 60;
      g.data([x, 285, 38, 60], P.cyan, .85);
      for (let t = 0; t < 3; t++)
        g.line([x+8, 298+t*13, x+30, 298+t*13], P.white, 1.35, .82);
      const wire: XY[] = [[x+19, 351], [x+19, 381], [hub+(i-1.5)*11, 454], [hub+(i-1.5)*11, 478]];
      g.path(wire, P.lightCyan, 2, mix(.45, 1, q), true);
      pulse(g, wire, travel(b, 'g', 'total'), P.cyan, q, 6);
    }
    bracket(g, start-5, start+223, 261, 10, P.cyan, mix(.28, 1, heads));
    glass(g, [hub-83, 486, 166, 92], P.gold, mix(.72, 1, on(b, 'kv')));
    ink(g, 'K', hub-39, 532, 35);
    ink(g, 'V', hub+39, 532, 35);
    g.line([hub, 507, hub, 557], P.gold, 1.6, .85);
    point(g, hub, 482, 5, P.gold, k);
    g.line([hub, 580, hub, 609], P.gold, 2, mix(.36, 1, groups));
  }
  bracket(g, groupLeft(0)-12, groupLeft(2)+230, 632, -13, P.gold, mix(.48, 1, k));
  pulse(g, [[groupLeft(0)-7, 632], [groupLeft(2)+225, 632]], travel(b, 'swapped', 'groups'), P.gold);
  pulse(g, [[groupLeft(2), 261], [groupLeft(2)+220, 261]], travel(b, 'groups', 'heads'), P.cyan);
  ink(g, 'K Groups', 682, 685, 35, k, P.gold);
  ink(g, 'G Queries / Group', 984, 212, 27, on(b, 'g'), P.lightCyan);
  anchor(g, 'K 组键值与每组 G 头 · K Groups, G Queries Each', 236, 773, 31, k);

  // Rotating the same incidence relation onto the page makes the factors
  // independently countable: one row per KV group, one contact per query.
  const gx = 1352, gy = 286, dx = 77, dy = 50;
  g.line([1191, 213, 1191, 635], P.axis, 1.5, 1, false, true);
  ink(g, 'GQA', 1269, 205, 44, mix(.70, 1, on(b, 'grouped')), P.white, 'left');
  const tick = on(b, 'thanks');
  g.rect([1570, 167, 83, 71], P.green, 1.5, .62*on(b, 'fix'), true);
  g.path([[1591, 206], [1602, 217], [1627, 189]], P.green, 3.3, tick, true);
  for (let r = 0; r < groupCount; r++) {
    const y = gy + r * dy;
    g.line([gx-24, y, gx+3*dx+21, y], P.gold, 1.8, mix(.30, .95, on(b, 'clean')), false, true);
    for (let c = 0; c < perGroup; c++)
      point(g, gx+c*dx, y, mix(8, 10, on(b, 'n')), P.cyan, mix(.43, 1, q));
  }
  g.path([[1308, gy-10], [1297, gy-10], [1297, gy+2*dy+10], [1308, gy+2*dy+10]],
    P.gold, 2, k, true);
  bracket(g, gx-10, gx+3*dx+10, 437, -10, P.cyan, q);
  ink(g, 'K', 1254, 336, 30, k, P.gold);
  ink(g, 'G', 1467, 475, 29, q, P.cyan);

  ink(g, 'N', 1280, 583, 63, total);
  ink(g, '=', 1377, 583, 57, total*mix(.75, 1, on(b, 'equals')));
  ink(g, 'K', 1472, 583, 63, total*mix(.75, 1, on(b, 'factorK', 14)), P.gold);
  ink(g, '·', 1542, 583, 55, total);
  ink(g, 'G', 1613, 583, 63, total*mix(.75, 1, on(b, 'factorG', 14)), P.cyan);
  anchor(g, '总查询头数 N 等于 KG · Exact Identity N = K·G', 1696, 690, 26, total, 'right');
}
