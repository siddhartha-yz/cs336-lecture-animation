import {Stage, Clock, P, between, caliper, cell, ease, glass, ink, mix, on, packet,
  solid, until, type Point} from './drafting';

export function twoLedgers(g: Stage, b: Clock) {
  const arena = on(b, 'arena'), vote = on(b, 'votes'), paid = on(b, 'pay'), economic = on(b, 'economic');
  ink(g, 'Arena 匿名偏好投票 · Arena Preference Votes', 217, 117, 34,
    arena * until(b, 'preference'), 'left');
  ink(g, 'Arena AI  /  Chatbot Arena', 1699, 123, 29, on(b, 'former'), 'right', P.purple);
  const upper = mix(.65, 1, arena);
  cell(g, [218, 239, 279, 84], 'Same prompt', P.blue, 31, upper);
  // A and B inherit the very same prompt. Both answers are anonymous at the ballot.
  for (let i = 0; i < 2; i++) {
    const y = 221 + i * 119;
    const fork: Point[] = [[497, 281], [549, 281], [591, y], [637, y]];
    const merge: Point[] = [[870, y], [919, y], [963, 281], [1015, 281]];
    g.path(fork, P.purple, 2, upper, true);
    g.path(merge, P.purple, 2, upper, true);
    cell(g, [637, y - 37, 233, 74], i ? 'Answer B' : 'Answer A', P.purple, 31, upper);
    packet(g, fork, between(b, 'humans', 'headToHead'), P.purple, upper);
    if (i === 0) {
      caliper(g, 637, 870, y - 59, 10, vote);
      packet(g, merge, (b.frame - b.row.cues.votes) / 42, P.gold, vote);
    }
  }
  glass(g, [1015, 225, 200, 112], P.purple, upper);
  ink(g, 'Ballot', 1115, 259, 29, upper);
  g.rect([1101, 291, 28, 28], P.white, 1.3, upper);
  g.path([[1107, 304], [1113, 311], [1126, 295]], P.gold, 2.5, vote);
  g.line([1234, 281, 1321, 281], P.purple, 2.2, upper, true, true);
  glass(g, [1340, 181, 359, 196], P.purple, upper);
  ink(g, 'Preference ranking', 1519, 223, 31, upper);
  for (let i = 0; i < 3; i++) {
    const y = 264 + 34 * i;
    g.rect([1392, y, 232, 12], P.purple, 1.2, upper);
    solid(g, [1392, y, (202 - 45 * i) * vote, 12], P.purple, vote);
  }

  const lower = mix(.40, 1, economic);
  ink(g, '经济学付费使用视角 · Paid Production Lens', 218, 542, 32, economic, 'left');
  cell(g, [218, 610, 279, 105], 'Production call', P.green, 31, lower);
  const path: Point[] = [[519, 663], [976, 663]];
  g.line([519, 663, 976, 663], P.green, 2.3, lower, true, true);
  glass(g, [997, 596, 236, 134], P.green, lower);
  ink(g, '$', 1115, 632, 39, paid, 'center', P.gold);
  ink(g, 'Paid call', 1115, 689, 28, lower);
  g.line([1254, 663, 1321, 663], P.green, 2.2, lower, true, true);
  glass(g, [1340, 582, 359, 163], P.green, lower);
  ink(g, 'Production traffic', 1519, 620, 31, lower);
  const receipt: Point[] = [[1254, 663], [1321, 663]];
  for (let i = 0; i < 13; i++) {
    const age = b.frame - b.row.cues.choose - i * 25;
    packet(g, path, age / 47, P.green, 1);
    packet(g, receipt, (age - 47) / 25, P.green, paid);
    const x = 1372 + i * 23, logged = ease((age - 72) / 14);
    g.rect([x, 677, 13, 34], P.green, 1.25, lower, true);
    solid(g, [x, 711 - 34 * logged, 13, 34 * logged], P.green, logged);
  }
  caliper(g, 1340, 1699, 773, -13, on(b, 'traffic'));

  const distinct = on(b, 'preference');
  g.line([218, 454, 594, 454], P.axis, 1.6, economic, false, true);
  g.line([1330, 454, 1699, 454], P.axis, 1.6, economic, false, true);
  ink(g, '投票与真实用量分轨 · Votes ≠ Actual Usage', 960, 454, 33, distinct, 'center', P.gold);
}

const providers = ['A', 'B', 'C'];
const calls = [0, 1, 0, 2, 1, 0, 0, 2, 1, 0, 1, 2, 0] as const;
const inkByProvider = [P.lightCyan, P.green, P.purple] as const;

// The register counts only the packets that reach an observed provider port.
// A, B and C are unnamed ports. Bar lengths are counts of the packets on screen.
export function router(g: Stage, b: Clock) {
  const unified = on(b, 'unified'), ranking = on(b, 'rankings'), caveat = on(b, 'single');
  ink(g, 'OpenRouter 统一路由口 · Unified Router Endpoint', 216, 112, 35,
    on(b, 'router') * until(b, 'single'), 'left');
  const boundary = mix(.49, 1, on(b, 'captures'));
  g.rect([516, 232, 1182, 400], P.lightCyan, 1.75, boundary, true, true);
  ink(g, 'Requests', 218, 261, 33, mix(.65, 1, unified), 'left');
  const ys = [334, 429, 524];
  for (const [i, y] of ys.entries()) {
    const inlet: Point[] = [[218, y], [405, y], [493, 429], [592, 429]];
    g.path(inlet, P.blue, 2, .79, true);
    for (let j = 0; j < i + 2; j++) solid(g, [229 + j * 23, y - 8, 13, 16], P.blue);
  }
  glass(g, [592, 365, 285, 128], P.cyan);
  ink(g, 'OpenRouter', 734.5, 406, 36);
  for (let i = 0; i < 7; i++) solid(g, [644 + i * 28, 455, 16, 13], P.cyan, mix(.45, 1, unified));
  ink(g, 'Provider', 1110, 271, 26, on(b, 'providers'));
  ink(g, 'Calls in view', 1488, 271, 27, on(b, 'observes'));
  const since = b.frame - b.row.cues.routing;
  const counts = [0, 0, 0];
  calls.forEach((dest, i) => {
    const age = since - i * 83, side = i % 3;
    const inlet: Point[] = [[304, ys[side]], [405, ys[side]], [493, 429], [592, 429]];
    packet(g, inlet, age / 47, inkByProvider[dest], 1);
    const out: Point[] = [[877, 429], [922, 429], [1000, ys[dest]], [1052, ys[dest]]];
    packet(g, out, (age - 47) / 64, inkByProvider[dest], 1);
    counts[dest] += ease((age - 111) / 20);
  });
  for (const [i, y] of ys.entries()) {
    const c = inkByProvider[i];
    g.path([[877, 429], [922, 429], [1000, y], [1052, y]], c, 1.8, .9, true);
    cell(g, [1052, y - 32, 116, 64], providers[i], c, 25);
    g.line([1193, y, 1276, y], c, 1.5, ranking, true);
    g.rect([1296, y - 11, 335, 22], c, 1.3, .72, true);
    solid(g, [1296, y - 11, counts[i] * 50, 22], c);
  }
  ink(g, '实时观测平台调用榜 · Live Platform Rankings', 1660, 592, 30, ranking, 'right');

  // The dashed routes never enter the sampling window, so they never increment the register.
  const bypass = on(b, 'guard');
  for (const [i, y] of [676, 732].entries()) {
    const path: Point[] = [[220, y - 26], [351, y - 26], [403, y], [1574, y], [1626, y - 22], [1698, y - 22]];
    g.path(path, P.purple, 1.9, mix(.32, .9, bypass), true, true);
    for (let k = 0; k < 3; k++) packet(g, path, (b.frame / 273 + k / 3 + i * .13) % 1, P.purple, bypass, true);
  }
  ink(g, 'Global usage outside OpenRouter', 220, 797, 29, on(b, 'global'), 'left');
  ink(g, '单平台不代全球总量 · Sample ≠ All World Usage', 1700, 803, 32, caveat, 'right', P.gold);
  caliper(g, 516, 1698, 199, 15, caveat);
}
