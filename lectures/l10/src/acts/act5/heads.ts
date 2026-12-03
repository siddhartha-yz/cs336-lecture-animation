import {type Painter, type Stage, P, bracket, between, ease, math, mix, on, packet, source, term} from './ink';

type Loom = {
  left: number; right: number; top: number; bottom: number; count: number; groups: number;
  grouped: number; single?: number; a?: number; focus?: number; read?: number;
};

// Query seats never move relative to their ruler. Only their lower ports coalesce.
// K and V are separate rows, with one small vertical stem for the shared pair.
export function headLoom(g: Stage, {
  left, right, top, bottom, count, groups, grouped, single = 0, a = 1, focus = 0, read = 0,
}: Loom) {
  if (a <= 0) return;
  const pitch = (right - left) / count, per = count / groups;
  const middle = (left + right) / 2;
  for (let i = 0; i < count; i++) {
    const group = Math.floor(i / per), first = group * per;
    const x = left + (i + .5) * pitch;
    const groupX = left + (first + per / 2) * pitch;
    const sink = mix(mix(x, groupX, grouped), middle, single);
    const emphasis = group === 0 ? 1 : mix(1, .2, focus);
    const ink = a * emphasis;
    const wire: [number, number][] = [];
    for (let j = 0; j <= 12; j++) {
      const t = j / 12;
      wire.push([mix(x, sink, ease(t)), mix(top + 24, bottom - 12, t)]);
    }
    g.path(wire, P.gold, count > 40 ? 1.45 : 2.2, ink * .73, true);
    g.data([x - pitch * .32, top, pitch * .64, 24], P.gold, .91 * ink);
    if (group === 0 && read > 0 && read < 1) {
      g.dot(mix(x, sink, ease(read)), mix(top + 24, bottom - 12, read), 4.5,
        P.white, a * ease(read / .08) * ease((1 - read) / .08));
    }
    const groupedPort = i === first ? 1 : 1 - grouped;
    const portInk = ink * groupedPort * (i === 0 ? 1 : 1 - single);
    const w = mix(mix(pitch * .64, Math.min(90, per * pitch * .63), grouped), 134, single);
    g.line([sink, bottom - 13, sink, bottom + 39], P.lightCyan, 2.2, portInk, false, true);
    g.data([sink - w / 2, bottom, w, 15], P.cyan, .9 * portInk);
    g.data([sink - w / 2, bottom + 25, w, 15], P.lightCyan, .9 * portInk);
  }
}

export const manyQueries: Painter = (g, b) => {
  const heads = on(b, 'ordinary', 45, 24);
  const memory = 1 - on(b, 'ordinary', 29);
  const separate = between(b, 'memory', 'grow');
  const x = 352, unit = 108, weight = 4.3 * unit;
  const top = mix(357, 277, separate), cacheY = mix(357, 469, separate);
  const cacheLeft = mix(x + weight + 3, x, separate);
  const cache = (1.6 + 1.5 * between(b, 'grow', 'batch') + 1.2 * between(b, 'batch', 'overtake') +
    5.6 * between(b, 'overtake', 'weights')) * unit;
  term(g, '显存开销', 'Memory per batch', 226, 112, memory);
  if (memory > 0) {
    math(g, 'W', x - 46, top + 24, 40, memory, P.white, 'right');
    math(g, 'B · C', x - 46, cacheY + 24, 38, memory * ease((separate - .32) / .68), P.white, 'right');
    g.data([x, top, weight, 52], P.cyan, .88 * memory);
    g.line([x + weight, top + 65, x + weight, cacheY - 16], P.cyan, 2, .64 * separate * memory, false, true, true);
    for (let i = 0; i < 10; i++) {
      const width = Math.min(unit - 4, Math.max(0, cache - i * unit - 4));
      if (width > 0) g.data([cacheLeft + i * unit, cacheY, width, 52], P.purple, .88 * memory);
    }
    const token = on(b, 'change', 60);
    const tx = cacheLeft + 1.25 * unit;
    g.path([[tx, cacheY + 58], [tx, 694], [848, 694]], P.purple, 2.3, memory * (.34 + .66 * token), true);
    for (let i = 0; i < 12; i++) {
      const cx = 870 + 46 * i;
      g.data([cx, 677, 33, 34], P.cyan, memory * mix(.22, i === 7 ? .18 : .42, token));
      if (i === 7) g.data([cx, 677, 33, 34], P.gold, memory * .92 * token);
    }
    packet(g, [[cacheLeft + cache, cacheY + 26], [tx, cacheY + 26], [tx, 694], [1208, 694]],
      between(b, 'weights', 'token'), P.gold, memory, 8);
    math(g, '1 token', 1208, 758, 33, memory * token);
  }
  const group = between(b, 'several', 'shared');
  const counting = on(b, 'count');
  term(g, '查询头', 'Query heads', 226, 96, heads);
  term(g, '键值头', 'KV heads', 226, 748, heads, 34);
  const own = on(b, 'own', 27) * (1 - on(b, 'grouped', 38));
  const read = b.frame < b.row.cues.grouped ? between(b, 'query', 'own') : between(b, 'count', 'stored');
  headLoom(g, {left: 260, right: 1652, top: 252, bottom: 621, count: 64, groups: 8,
    grouped: group, a: heads, focus: .8 * (own + counting), read});
  math(g, 'N', 1707, 264, 36, heads, P.gold);
  math(g, 'K', 1707, 641, 36, heads, P.lightCyan);
  math(g, 'K', 207, 606, 28, heads, P.cyan);
  math(g, 'V', 207, 673, 28, heads, P.lightCyan);
  const end = 260 + (1652 - 260) / 8;
  bracket(g, 260, end, 211, P.gold, group * heads, 12);
  math(g, 'N / K', (260 + end) / 2, 164, 28, group * heads);
};

// Marker centres digitized from Ainslie et al., Fig. 6. The y axis is linear in
// seconds and x is log2. Keep the original y ticks and never fit a curve.
function sampleTimes(g: Stage, a: number, first: number, eight: number, sweep: number) {
  if (a <= 0) return;
  const left = 1075, right = 1698, base = 675;
  const px = (k: number) => mix(left, right, Math.log2(k) / 6);
  const py = (imageY: number) => 273 + (imageY - 47) * 402 / 327;
  const labels = a * ease((a - .6) / .4);
  math(g, 'Time per sample (s)', left, 206, 34, labels, P.white, 'left');
  g.line([left, 273, left, base], P.axis, 2.2, a, false, true);
  g.line([left, base, right + 16, base], P.axis, 2.2, a, false, true);
  for (const [value, y] of [[1, 277], [2, 145]]) {
    const height = py(y);
    g.line([left - 8, height, right, height], P.axis, 1, .65 * a, false, false, true);
    math(g, String(value), left - 30, height, 27, labels, P.white, 'right');
  }
  const points = [[1, 345], [4, 347], [8, 342], [16, 331], [32, 304], [64, 74]];
  points.forEach(([k, pixel], i) => {
    const x = px(k), y = py(pixel);
    const show = i === 0 ? first : i <= 2 ? eight : ease((sweep * 3 - (i - 3)) / .75);
    const color = k === 1 ? P.purple : k === 64 ? P.gold : P.cyan;
    g.line([x, base, x, base + 9], P.axis, 2, a);
    math(g, String(k), x, base + 43, 25, labels);
    g.data([x - 8, y - 8, 16, 16], color, .9 * a * show);
  });
  math(g, 'GQA groups', (left + right) / 2, 776, 30, a);
  math(g, 'T5-XXL   ·   2048 in / 512 out   ·   8 TPUv4', right, 147, 27, a, P.white, 'right');
  source(g, 'Ainslie et al., 2023', a);
}

export const endpoints: Painter = (g, b) => {
  const own = between(b, 'extreme', 'heads'), merge = between(b, 'other', 'same');
  const mid = on(b, 'middle', 92), graph = on(b, 'paper', 44, 5);
  const firstPoint = between(b, 'sample', 'one');
  const eightAgain = between(b, 'remains', 'eight');
  const more = between(b, 'moreGroups', 'costly');
  const single = Math.max(merge * (1 - mid), firstPoint * (1 - eightAgain));
  const grouped = (1 - own * (1 - merge)) * (1 - more);
  const pack = on(b, 'time', 106);
  const left = mix(260, 158, pack), right = mix(1652, 1145, pack) - 235 * on(b, 'paper', 53);
  headLoom(g, {left, right, top: 252, bottom: 621, count: 64, groups: 8, grouped, single});
  // Captions and the selector travel independently of the fixed query seats.
  const labelX = 226;
  term(g, '多头', 'MHA', labelX, 112, 1 - on(b, 'other', 23) + on(b, 'costly', 23, 23));
  term(g, '多查询', 'MQA', labelX, 112, on(b, 'multiquery', 24) * (1 - on(b, 'middle', 23)) +
    on(b, 'one', 21) * (1 - on(b, 'remains', 21)));
  term(g, '分组查询', 'GQA', labelX, 112, on(b, 'middle', 26, 23) * (1 - on(b, 'sample', 25)) +
    on(b, 'eight', 23) * (1 - on(b, 'costly', 23)));
  const ruleY = 752, kx = (k: number) => mix(left, right, Math.log2(k) / 6);
  g.line([left, ruleY, right, ruleY], P.axis, 2, 1, false, true);
  for (const [k, s] of [[1, '1'], [8, '8'], [64, 'N']] as const) {
    g.line([kx(k), ruleY - 9, kx(k), ruleY + 9], P.axis, 2);
    math(g, s, kx(k), ruleY + 45, 28);
  }
  const experiments = mix(mix(.5, 0, firstPoint), .5, eightAgain);
  const chosen = mix(mix(mix(mix(.5, 1, own), 0, merge), experiments, mid), 1, more);
  const slider = mix(left, right, chosen);
  g.data([slider - 6, ruleY - 16, 12, 32], P.gold, .92);
  math(g, 'K', left - 46, ruleY, 32, 1, P.gold);
  sampleTimes(g, graph, on(b, 'one', 18), on(b, 'eight', 21), between(b, 'moreGroups', 'costly'));
};
