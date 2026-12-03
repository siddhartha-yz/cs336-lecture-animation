import {type Stage, type Clock, P, on, between, mix, ease, clamp, heading, label, indexed, wire, light} from './drawing';

const origin = 563, layerWidth = 161, bucketWidth = 121;
const serialEnd = origin + 4 * (layerWidth + bucketWidth);
const asyncEnd = origin + 4 * layerWidth + bucketWidth;

function task(g: Stage, x: number, y: number, width: number, name: string,
              color: typeof P.green | typeof P.blue, fill: number, alpha: number) {
  g.glass([x + 3, y, width - 6, 74], color, (.32 + .60 * fill) * alpha);
  // A separate strip shows partial work without distorting the task label.
  if (fill > 0) g.data([x + 4, y + 65, (width - 8) * fill, 6], color, alpha);
  label(g, name, x + width / 2, y + 32, 25, P.white, alpha);
}
export function overlap(g: Stage, b: Clock) {
  heading(g, b);
  const naive = on(b, 'naive'), hooks = on(b, 'hooks');
  const setup = between(b, 'open', 'overlap');
  const oldTime = mix(origin, origin + 4 * layerWidth, between(b, 'naive', 'done')) +
    4 * bucketWidth * between(b, 'done', 'reduce');
  const newTime = mix(origin, origin + layerWidth, between(b, 'hooks', 'ready')) +
    bucketWidth * between(b, 'ready', 'next') +
    3 * layerWidth * between(b, 'next', 'one');
  label(g, 'DDP', 230, 262, 39, P.white, 1, 'left');
  label(g, 'Backward hook', 230, 546, 37, P.gold, .46 + .54 * hooks, 'left');
  label(g, 'async_op=True', 1670, 548, 25, P.gold, on(b, 'async'), 'right', 'mono');
  for (const [i, base] of [317, 597].entries()) {
    const lower = i === 1, a = lower ? .35 + .65 * hooks : 1;
    const clock = lower ? newTime : oldTime;
    label(g, 'Tensor cores', 229, base + 32, 30, P.lightCyan, a, 'left');
    label(g, 'NIC', 229, base + 135, 31, P.green, a, 'left');
    const nicY = base + 135;
    const idleTrack = (from: number, to: number) =>
      g.line([from, nicY, to, nicY], P.axis, 1.5, a * .63, false, true, true);
    if (lower) idleTrack(origin, origin + layerWidth - 16);
    for (let j = 0; j < 4; j++) {
      const x = origin + j * layerWidth, amount = clamp((clock - x) / layerWidth);
      const built = .22 + .78 * ease(4 * setup - j);
      task(g, x, base, layerWidth, 'Layer ' + (3 - j), P.blue, amount, built * a);
      if (lower) {
        const start = x + layerWidth, sent = clamp((clock - start) / bucketWidth);
        task(g, start, base + 103, bucketWidth, 'Grad ' + (3 - j), P.green, sent, a);
        const ready = a * clamp((clock - start + 8) / 16);
        wire(g, [start, base + 77], [start, base + 99], P.gold, ready, 2.5, true);
        light(g, [start, base + 84], P.gold, ready, 4);
      }
    }
    if (!lower) {
      const start = origin + 4 * layerWidth;
      const mid = (origin + start) / 2;
      idleTrack(origin, mid - 51);
      idleTrack(mid + 51, start - 17);
      task(g, start, base + 103, 4 * bucketWidth, 'All-Reduce', P.green,
        clamp((clock - start) / (4 * bucketWidth)), 1);
      label(g, 'idle', mid, nicY, 25, P.gloss, on(b, 'idle'));
    }
    const running = lower ? hooks : naive;
    g.line([clock, base - 24, clock, base - 11], P.gold, 3, running);
    light(g, [clock, base - 25], P.gold, running, 5);
  }
  const saved = on(b, 'stream');
  g.path([[asyncEnd, 794], [asyncEnd, 815], [serialEnd, 815], [serialEnd, 794]], P.gold, 2.4, saved, true);
  label(g, 'Overlap', (asyncEnd + serialEnd) / 2, 852, 28, P.gold, saved);
}

const groupX = [323, 526, 729, 932];
export function transformer(g: Stage, b: Clock) {
  heading(g, b);
  const attention = on(b, 'attention'), heads = on(b, 'heads'), shard = on(b, 'devices');
  const qkv = on(b, 'qkv'), reduce = on(b, 'reduce');
  label(g, 'Multi-head attention', 226, 272, 36, P.white, .48 + .52 * attention, 'left');
  label(g, '32 / 8 = 4', 1013, 274, 33, P.lightCyan, heads, 'right');
  // Rank is a box; each of its four complete heads is one horizontal lane.
  for (let r = 0; r < 8; r++) {
    const x = groupX[r % 4], y = r < 4 ? 385 : 581;
    const a = .38 + .62 * shard;
    g.glass([x - 86, y - 66, 172, 132], P.blue, a * (r === 3 ? 1 : .72));
    label(g, 'GPU ' + r, x, y - 28, 25, P.white, a);
    for (let j = 0; j < 4; j++)
      g.data([x - 58 + 31 * j, y + 9, 22, 31], [P.cyan, P.green, P.gold, P.purple][j], .33 + .60 * heads);
  }
  const x = 1087;
  g.path([[1027, 385], [1049, 385], [1049, 342], [1072, 342]], P.lightCyan, 2, shard);
  g.rect([x, 303, 612, 326], P.blue, 1.8, .70, true);
  label(g, 'GPU 3', 1123, 346, 30, P.gloss, 1, 'left');
  label(g, '4 heads', 1664, 346, 30, P.lightCyan, on(b, 'four'), 'right');
  for (let j = 0; j < 3; j++) {
    const yy = 416 + j * 72;
    chipLane(g, 1121, yy, ['Q', 'K', 'V'][j], on(b, ['qkv', 'key', 'value'][j]));
  }
  wire(g, [1246, 482], [1307, 482], P.lightCyan, qkv, 2.4, true);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j <= i; j++)
      g.data([1332 + j * 19, 429 + i * 19, 15, 15], P.green, .23 + .69 * qkv);
  label(g, 'Causal', 1377, 566, 25, P.gloss, qkv);
  wire(g, [1444, 482], [1493, 482], P.lightCyan, on(b, 'local'), 2.4, true);
  g.glass([1516, 442, 145, 79], P.purple, .26 + .65 * reduce);
  indexed(g, 'W', 'O', 1597, 479, 36, P.white, .5 + .5 * reduce);
  label(g, 'All-Reduce', 1584, 567, 25, P.purple, reduce);
  for (const xx of groupX) {
    g.path([[xx, 457], [xx, 471], [xx + 96, 471], [xx + 96, 668]], P.purple, 1.5, reduce * .66, true);
    wire(g, [xx, 652], [xx, 668], P.purple, reduce, 1.8);
  }
  wire(g, [groupX[0], 668], [1515, 668], P.purple, reduce, 2.6, true);
  const partial = between(b, 'reduce', 'embed');
  light(g, [mix(groupX[0], 1515, partial), 668], P.purple, reduce * (1 - on(b, 'embed')), 5);
  indexed(g, 'Σ O', 'r', 1606, 665, 31, P.purple, reduce);

  // Three obligations outside head-local attention: sharded tables, a
  // vocabulary-wide reduction, and matching dropout streams across ranks.
  const extra = [
    {x: 250, name: 'Vocab embedding', cue: 'embed', color: P.cyan},
    {x: 770, name: 'Cross-entropy', cue: 'loss', color: P.purple},
    {x: 1290, name: 'RNG seeds', cue: 'rng', color: P.gold},
  ];
  extra.forEach(({x: left, name, cue, color}, index) => {
    const a = on(b, cue);
    g.glass([left, 705, 385, 95], color, a * .82);
    for (let j = 0; j < 3; j++) {
      const xx = left + 26 + 18 * j;
      if (index === 0) g.data([xx, 736, 11, 34], color, a);
      if (index === 1) {
        g.dot(xx, 739, 4, color, a);
        wire(g, [xx, 746], [left + 44, 767], color, a, 1.4);
      }
      if (index === 2) {
        g.dot(xx, 740, 4, color, a);
        g.dot(xx, 759, 4, color, a);
      }
    }
    label(g, name, left + 102, 752, 27, P.white, a, 'left');
  });
  // The starting MLP is replaced in a separate band above the device optics.
  const mlp = (1 - attention) * (.46 + .54 * on(b, 'mlp'));
  for (let i = 0; i < 4; i++) {
    const xx = 1102 + i * 151;
    g.glass([xx, 225, 99, 58], P.blue, mlp);
    label(g, 'MLP', xx + 49, 254, 23, P.white, mlp);
    if (i < 3) wire(g, [xx + 107, 254], [xx + 142, 254], P.blue, mlp, 1.8, true);
  }
}
function chipLane(g: Stage, x: number, y: number, name: string, a: number) {
  g.glass([x, y - 32, 103, 64], P.blue, .22 + .70 * a);
  label(g, name, x + 51, y, 26, P.white, .36 + .64 * a);
}
