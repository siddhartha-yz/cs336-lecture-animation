import {Clock, Stage, P, between, bracket, clamp, cursor, glass, ink, mix, on,
  tensor, until, type Color, type Point} from './geometry';

const balance = 295;
// Fixed history in the lecture's single-H100 example. Both sides of the
// comparison use it, so changing the number of users never changes S.
const historyLength = 1024;

function ruler(g: Stage, left: number, right: number, y: number, maximum: number,
    value: number, color: Color, a: number, showBalance: number) {
  const x = (n: number) => mix(left, right, n / maximum);
  g.line([left, y, right, y], P.white, 1.8, 1, false, true);
  for (let i = 0; i <= 16; i++) {
    const xx = mix(left, right, i / 16);
    g.line([xx, y, xx, y + (i % 4 ? 7 : 13)], P.white, 1.4, .8);
  }
  g.line([x(balance), y - 42, x(balance), y + 17], P.coral, 2.4, showBalance, false, true, true);
  ink(g, '295', x(balance), y + 57, 26, showBalance, P.coral);
  ink(g, '0', left, y + 57, 24);
  g.data([left, y - 6, x(value) - left, 6], color, .85 * a);
  cursor(g, x(value), y, color, a);
}

export function prefillAxes(g: Stage, b: Clock) {
  const pre = on(b, 'prefill'), prompt = on(b, 'prompt'), gen = on(b, 'generation');
  const collapse = on(b, 'one', 46), lever = on(b, 'lever');
  const oneUser = on(b, 'single'), lift = between(b, 'lever', 'only');
  const batch = mix(1, 64, lift);
  ink(g, 'Prefill', 235, 145, 36, until(b, 'prefill'), P.white, 'left');
  ink(g, 'Generation', 1668, 145, 36, until(b, 'generation'), P.white, 'right');
  ink(g, '预填充前馈达 BS · Prefill MLP: B · S', 235, 145, 31, pre, P.white, 'left');
  ink(g, '解码前馈仅剩 B · Decode MLP: B', 1668, 145, 31, gen, P.white, 'right');
  for (const [i, x] of [239, 1034].entries()) {
    const c = i ? P.gold : P.green, a = i ? gen : pre;
    const full = 285, w = i ? mix(full, full / 8, collapse) : full, y = 315, h = 134;
    ink(g, i ? 'T = 1' : 'T = S', x + w / 2, 231, 31, i ? collapse : prompt);
    ink(g, 'B', x - 59, 382, 28, i ? gen : pre);
    bracket(g, x, x + w, y - 34, c);
    // Eight positions in each of four sequence rows. Seven positions retire
    // on decode. The surviving query column retains its own physical width.
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) {
      const xx = x + k * full / 8, yy = y + r * 36, opacity = i && k ? 1 - collapse : 1;
      g.rect([xx, yy, full / 8 - 5, h / 4 - 6], c, 1.35, .56 * opacity, true);
      const focus = r ? mix(1, .2, oneUser * (1 - (i ? lift : 0))) : 1;
      g.data([xx, yy, full / 8 - 5, h / 4 - 6], c, .86 * a * opacity * focus);
    }
    const result = i ? on(b, 'alone') : on(b, 'longProduct');
    g.tex(i ? 'I \\approx B' : 'I \\approx B \\cdot S', x + 473, 369, 44, 'formula', {a: result, color: c, write: i ? on(b, 'alone', 42) : on(b, 'longProduct', 42)});
    g.path([[x - 11, y], [x - 20, y], [x - 20, y + h], [x - 11, y + h]], c, 1.8, 1, true);
  }
  const lx = 1636, low = 464, high = 263;
  g.line([lx, low, lx, high], P.gold, 2, lever, true, true);
  for (let j = 0; j < 5; j++) g.line([lx - 8, low - j * 43, lx + 8, low - j * 43], P.gold, 1.3, lever);
  g.data([lx - 18, mix(low - 14, high + 65, lift), 36, 12], P.gold, .85 * lever);
  ink(g, 'B', lx, 218, 33, lever, P.gold);
  ink(g, '批量成唯一救命杆 · Batch B Is Only Lever', 1674, 518, 27, lever, P.white, 'right');

  const x = 228, right = 1681, y = 676, threshold = mix(x, right, balance / historyLength);
  const rise = between(b, 'push', 'balance'), above = between(b, 'balance', 'compute');
  const prefill = 1 + (balance - 1) * rise + (historyLength - balance) * above;
  const value = mix(prefill, batch, collapse);
  ink(g, 'MLP intensity  ·  FLOPs / byte', x, 570, 29, on(b, 'product'), P.white, 'left');
  ink(g, 'B = ' + Math.round(batch) + '     S = 1024', x, 621, 25, oneUser, P.lightCyan, 'left');
  ink(g, 'Compute-bound', right, 593, 27, on(b, 'compute'), P.green, 'right');
  g.data([threshold, y + 18, right - threshold, 9], P.green, .84 * on(b, 'balance'));
  ruler(g, x, right, y, historyLength, value, P.green, (1 - gen) * prompt, on(b, 'balance'));
  cursor(g, mix(x, right, value / historyLength), y, P.gold, gen);
  g.data([x, y - 6, (right - x) * value / historyLength, 6], P.gold, .85 * gen);
  ink(g, '1024', right, y + 57, 26, oneUser, P.white, 'right');
  ink(g, 'H100 balance', threshold, 772, 25, on(b, 'balance'));
}

export function batchSupply(g: Stage, b: Clock) {
  const offline = on(b, 'offline'), live = on(b, 'live'), full = between(b, 'hundreds', 'full');
  ink(g, '离线批量可控凑满 · Offline: Controllable B', 235, 140, 30,
    offline * until(b, 'salvage'), P.white, 'left');
  ink(g, '线上并发剧烈波动 · Online: Fluctuating B', 1683, 140, 30, live, P.white, 'right');
  const x = 240, y = 281, w = 611, h = 232;
  ink(g, 'Offline batch', x, 215, 33, 1, P.white, 'left');
  const count = 1 + 319 * full;
  ink(g, 'B = ' + Math.round(count), x + w, 215, 37, on(b, 'batch'), P.green, 'right');
  // Exactly 320 sequence slots. Fill by sequence count, with a continuous
  // leading edge in the receiving slot while the integer counter advances.
  for (let r = 0; r < 16; r++) {
    const n = clamp((count - 20 * r) / 20);
    if (n > 0) g.data([x, y + r * h / 16, w * n, h / 16], P.green, .86);
  }
  g.rect([x, y, w, h], P.green, 1.6, 1, true);
  for (let r = 1; r < 16; r++) g.line([x, y + h * r / 16, x + w, y + h * r / 16], P.white, 1.1, .76);
  for (let c = 1; c < 20; c++) g.line([x + w * c / 20, y, x + w * c / 20, y + h], P.white, 1.1, .76);
  ruler(g, x, x + w, 588, 320, count, P.green, on(b, 'control'), on(b, 'control'));
  ink(g, '320 > 295', x, 704, 33, on(b, 'full'), P.green, 'left');
  const left = 1013, right = 1679, top = 275, base = 518;
  ink(g, 'Live chatbot', left, 215, 33, 1, P.white, 'left');
  g.line([left, base, right + 1, base], P.white, 1.7, 1, true, true);
  g.line([left, base, left, top], P.white, 1.7, 1, true, true);
  const levels = [3, 48, 12, 190], cues = ['users', 'instant', 'fluctuate', 'time'];
  const knots: Point[] = levels.map((value, i) => [left + 61 + i * 187, base - value * 1.15]);
  const head = {x: knots[0][0], y: knots[0][1], count: levels[0]};
  for (const [i, [xx, yy]] of knots.entries()) {
    if (i) {
      const last = knots[i - 1], u = between(b, cues[i - 1], cues[i]);
      const to: Point = [mix(last[0], xx, u), mix(last[1], yy, u)];
      g.line([...last, ...to], P.cyan, 3.3, u, false, true);
      head.x += (xx - last[0]) * u; head.y += (yy - last[1]) * u;
      head.count += (levels[i] - levels[i - 1]) * u;
    }
    const appeared = on(b, cues[i], 18);
    g.line([xx, base + 1, xx, yy], P.lightCyan, 1.5, .6 * appeared, false, true, true);
    g.dot(xx, yy, 5, P.white, appeared);
    ink(g, String(levels[i]), xx, i % 2 ? yy - 45 : base + 42, 24, appeared);
  }
  g.dot(head.x, head.y, 8, P.cyan, on(b, 'users'), true);
  ink(g, 'B = ' + Math.round(head.count), right, 215, 37, live, P.cyan, 'right');
  ink(g, 't', right + 13, 556, 25, live);
  ink(g, 'Concurrent users', left, 611, 27, live, P.white, 'left');
  ink(g, 'Act 7 · Continuous Batching', left, 664, 28, on(b, 'schedule'), P.cyan, 'left');
  const next = on(b, 'attention'), rescue = on(b, 'salvage');
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const box: [number, number, number, number] = [1014 + 39 * c, 716 + 24 * r, 33, 18];
    g.rect(box, r ? P.cyan : P.gold, 1.5, 1, true);
    g.data(box, r ? P.cyan : P.gold, .86 * (r ? next : rescue * (1 - next)));
  }
  ink(g, '前馈可救再看注意力 · MLP Salvageable, Next Attn', 1114, 737, 25, rescue, P.white, 'left');
}

export function batchQuestion(g: Stage, b: Clock) {
  const a = between(b, 'add', 'batch'), toBalance = between(b, 'cross', 'balance');
  const beyond = between(b, 'balance', 'attention');
  const batch = 1 + 63 * a + (balance - 64) * toBalance + (512 - balance) * beyond;
  const fixed = on(b, 'below'), asked = on(b, 'ask');
  for (const [i, x] of [239, 1037].entries()) {
    const w = 641, c = i ? P.coral : P.green;
    const lit = i ? on(b, 'attention') : on(b, 'mlp');
    ink(g, i ? 'Generation Attention' : 'Generation MLP', x, 151, 39, 1, P.white, 'left');
    const y = 284, read = on(b, 'stare');
    ink(g, 'B = ' + Math.round(batch), x + w, 224, 35, read, P.gold, 'right');
    const sliderX = mix(x, x + w, (batch - 1) / 511);
    // Each division holds sixteen users. A single continuous fill drives
    // both banks, while the independent intensity pointers sit below.
    g.rect([x, y - 10, w, 20], P.gold, 1.5, read, true);
    g.data([x, y - 10, w * batch / 512, 20], P.gold, .85 * read);
    for (let j = 1; j < 32; j++) {
      const xx = x + w * j / 32;
      g.line([xx, y - 10, xx, y + 10], P.white, 1.15, .74 * read);
    }
    g.rect([sliderX - 4, y - 17, 8, 34], P.white, 2, read, true);
    for (const n of [1, 64, 512]) {
      const xx = mix(x, x + w, (n - 1) / 511);
      g.line([xx, y + 3, xx, y + 14], P.gold, 1.6, read);
      ink(g, String(n), xx, y + 48, 23, read);
    }
    ink(g, i ? '堆用户救不了注意力 · Attention Stuck < 1' : '堆用户救活前馈层 · More Users Rescue MLP',
      x, 406, 28, lit * (i ? 1 : until(b, 'ask')), P.white, 'left');
    if (!i) ink(g, 'MLP intensity  ·  FLOPs / byte', x, 406, 28, asked, P.white, 'left');
    // Both rulers have identical FLOP/byte units. On the right the physical
    // distance from zero is < 1/512 of the ruler, independent of the slider.
    const intensity = i ? historyLength / (historyLength + 1) : batch;
    ruler(g, x, x + w, 496, 512, intensity, c, read, on(b, 'cross'));
    g.tex(i ? 'I = \\frac{S}{S+1} < 1' : 'I \\approx B', i ? x + w : x + 198, 568, 26, 'formula',
      {a: i ? fixed : on(b, 'linear'), color: c, align: i ? 'right' : 'center', write: i ? on(b, 'below', 42) : 1});
    if (i) ink(g, '< 1', x + 64, 457, 27, on(b, 'vanish'), P.coral);
  }
  const box: [number, number, number, number] = [294, 643, 1332, 123];
  ink(g, '为何出现冰火反差？ · Why the Stark Split?', 960, 603, 27, asked, P.gold);
  glass(g, box, P.gold, mix(.66, 1, asked));
  const units = until(b, 'ask');
  ink(g, 'T = 1', 491, 705, 44, units, P.gold);
  ink(g, 'I = FLOPs / HBM byte', 1046, 705, 42, until(b, 'thousand'));
  ink(g, 'Attention   I(B = 1) = I(B = 1000)', 1060, 705, 36, on(b, 'thousand', 15) * units, P.coral);
  ink(g, '为什么增加并发用户能在生成阶段拯救 MLP，却对注意力的算术强度毫无办法？',
    960, 679, 30, asked, P.white, 'center', 'question');
  ink(g, 'Why Does B Rescue MLP Yet Fail Attention?', 960, 732, 29, asked, P.white, 'center', 'question');
  // The shared compositor freezes this pose and owns the sole countdown at (960, 831).
}
