import {P, Stage, at, ease, fraction, heading, math, mix, openPoint, span, term, type Scene} from './ink';
import {W, bytes, capacity, fit, readings} from './model';
import {cacheStairs, interceptY, memoryAxes, memoryPlot, weightStrip} from './memory';
import {cursor, departure, plotReadings, plots, points, requests, station} from './plots';

const one = readings(1), sixtyFour = readings(64), projected = readings(256);
const batchLabel = (g: Stage, batch: number, a = 1) =>
  math(g, 'B = ' + Math.round(batch), 1700, 96, 36, P.white, a, 'right');

export const bandwidth: Scene = (g, b) => {
  heading(g, b, ['显存带宽', 'Bandwidth'], ['步时', 'Step time'], 'seconds');
  const convert = at(b, 'bandwidth'), seconds = at(b, 'seconds');
  const change = at(b, 'each', 74);
  const old = 1 - ease(change / .61), transfer = ease((change - .40) / .60);
  weightStrip(g, old);
  memoryAxes(g, old, 1 - convert, seconds);
  cacheStairs(g, 2, old, old);
  const scan = span(b, 'weights', 'caches');
  const scanY = mix(memoryPlot.base, interceptY, scan);
  g.line([memoryPlot.strip - 4, scanY, memoryPlot.strip + memoryPlot.stripWidth + 4, scanY],
    P.gold, 3, old * at(b, 'read') * (1 - at(b, 'divide')));
  const divide = at(b, 'divide');
  math(g, 'M = W + BC', 1530, 267, 44, P.white, (1 - divide) * old);
  math(g, 't =', 1418, 370, 40, P.white, divide * old, 'right');
  fraction(g, 1595, 370, 275, 'W + BC', 'β', divide * old);
  math(g, 'β = 3.35 TB/s', 1535, 558, 37, P.lightCyan, convert * old);
  const batch = mix(2, 8, span(b, 'another', 'linear'));
  const read = b.frame < b.row.cues.frequency ? span(b, 'each', 'token') : span(b, 'frequency', 'speechEnd');
  requests(g, batch, {a: transfer, read, output: at(b, 'token', 12)});
  plots(g, 0, batch, 0, transfer, 0);
  cursor(g, batch, 0, transfer, 0);
  points(g, batch, 0, transfer, 0);
  math(g, '1 token / request', 453, 803, 34, P.gold, at(b, 'token') * transfer);
  math(g, 't = (W + BC) / β', 1332, 580, 44, P.white, transfer);
  math(g, 'Δt = C / β', 1332, 685, 37, P.purple, at(b, 'linear'));
  batchLabel(g, batch, transfer);
};

export const batchOverTime: Scene = (g, b) => {
  heading(g, b, ['单步产量', 'Tokens per step'], ['整批吞吐', 'Batch throughput'], 'divide');
  const small = span(b, 'small', 'weights'), share = span(b, 'share', 'larger');
  const double = span(b, 'double', 'gain');
  const batch = 8 - 6 * small + 30 * share + 32 * double;
  const count = span(b, 'one', 'members');
  requests(g, batch, {output: 1, sweep: count, read: span(b, 'step', 'one')});
  const lower = at(b, 'divide');
  plots(g, 0, batch, 0, 1, lower);
  cursor(g, batch, 0, .8, lower);
  points(g, batch, 0, 1, lower);
  // This is a count across the simultaneous column; the time bracket underneath stays in place.
  const counted = Math.round(mix(1, 8, count));
  math(g, counted + ' tokens / step', 452, 806, 36, P.lightCyan, at(b, 'one') * (1 - ease(2 * lower)));
  math(g, 'R(B) = B / t', 450, 806, 40, P.lightCyan, ease(2 * lower - 1));
  batchLabel(g, batch);
};

export const singleRequest: Scene = (g, b) => {
  term(g, ['单请求', 'Single request'], b.intro());
  const batch = mix(64, 1, span(b, 'with', 'one'));
  const moving = 1 + span(b, 'move', 'speechEnd');
  requests(g, batch, {output: 1, read: span(b, 'cache', 'bytes')});
  plots(g, 0, 64, 0, 1, 1);
  cursor(g, moving, 0, at(b, 'one'));
  const t = at(b, 'millis', 14), r = at(b, 'rate', 14);
  points(g, 1, 0, t, r);
  plotReadings(g, one.time, one.output, t, r);
  math(g, one.memory, 462, 804, 43, P.lightCyan, at(b, 'bytes', 14));
  const equal = at(b, 'same');
  math(g, 'R = 1 / t', 455, 521, 44, P.white, equal);
  batchLabel(g, 1, at(b, 'one', 12));
};

export const whichClock: Scene = (g, b) => {
  heading(g, b, ['一人计时', "One user's clock"], ['全机计数', 'Server count'], 'counter');
  const grow = span(b, 'batch', 'history'), batch = mix(1, 64, grow);
  requests(g, batch, {output: 1, read: span(b, 'wait', 'caches')});
  const sharedRead = span(b, 'share', 'weights'), x = mix(219, 619, sharedRead);
  g.line([x, 173, x, 205], P.gold, 3, at(b, 'share', 12) * (1 - at(b, 'weights')));
  const reference = at(b, 'fill', 65);
  plots(g, 0, mix(64, 1, reference), 0, 1, 1);
  points(g, 1, 0, 1, 1);
  cursor(g, mix(2, 64, grow), 0, .7);
  points(g, 64, 0, grow, grow, 'question');
  plotReadings(g, '? ms/步', '? tokens/s', at(b, 'clock'), at(b, 'counter'), P.white);
  math(g, 'S = 1024', 442, 806, 35, P.lightCyan, at(b, 'history'));
  batchLabel(g, 64, at(b, 'batch', 12));
};

// A single vehicle arrives at the same stop as the column of tokens.
function bus(g: Stage, x: number, a: number) {
  g.rect([x, 160, 233, 62], P.lightCyan, 2, a, true);
  g.data([x, 206, 198, 15], P.cyan, .86 * a);
  for (let i = 0; i < 6; i++) g.data([x + 13 + i * 32, 169, 23, 24], P.lightCyan, .83 * a);
  g.rect([x + 204, 170, 18, 44], P.cyan, 1.5, a);
  for (const offset of [46, 181]) openPoint(g, x + offset, 224, 10, P.white, a);
}

export const riders: Scene = (g, b) => {
  heading(g, b, ['整批产量', 'Batch output'], ['单人间隔', 'Per-user time'], 'single');
  const coach = at(b, 'bus'), count = span(b, 'total', 'improves');
  const personal = span(b, 'nobody', 'single');
  const take = span(b, 'passenger', 'leave');
  requests(g, 64, {output: 1, sweep: count, individual: .78 * personal, weight: 1 - coach, take});
  bus(g, mix(258, station - 233, span(b, 'carrying', 'efficient')), coach);
  const t = at(b, 'millis', 14), r = at(b, 'rate', 14);
  plots(g, 0, mix(1, 64, span(b, 'total', 'improves')), 0, 1, 1);
  points(g, 1, 0, 1, 1);
  cursor(g, 64, 0, .8);
  points(g, 64, 0, 1 - t, 1 - r, 'question');
  points(g, 64, 0, t, r);
  plotReadings(g, sixtyFour.time, sixtyFour.output, t, r);
  const byte = at(b, 'bytes', 12);
  math(g, '64 tokens / step', 446, 806, 36, P.lightCyan, count * (1 - ease(2 * byte)));
  math(g, sixtyFour.memory, 446, 806, 42, P.lightCyan, ease(2 * byte - 1) * (1 - ease(personal * 2)));
  math(g, '1 token / step', 446, 806, 38, P.gold, ease(personal * 2 - 1));
  const passenger = at(b, 'passenger');
  g.line([departure(64), 284, station, 284], P.gold, 3, passenger, false, true);
  g.path([[117, 235], [117, 247], [147, 247], [147, 235]], P.gold, 2, passenger, true);
  batchLabel(g, 64);
};

const memoryY = (n: number) => 710 - 1.91 * n / 1e9;

export const capacityLimit: Scene = (g, b) => {
  heading(g, b, ['容量边界', 'Capacity limit'], ['外推', 'Extrapolation'], 'predicted');
  const zoom = span(b, 'batch', 'throughput'), batch = mix(64, 256, zoom);
  const capY = memoryY(capacity), base = memoryY(0);
  // All three stacks have exactly one cyan footprint down to W; only KV extends.
  for (const [i, n] of [1, 64, batch].entries()) {
    const x = [260, 428, 604][i], width = 67;
    const total = bytes(n), solidY = memoryY(Math.min(total, capacity));
    g.data([x, memoryY(W), width, base - memoryY(W)], P.cyan, .86);
    g.data([x, solidY, width, memoryY(W) - solidY], P.purple, .86);
    if (total > capacity) g.rect([x, memoryY(total), width, capY - memoryY(total)], P.coral, 2.5, 1, true, true);
    math(g, String(Math.round(n)), x + width / 2, 762, 29);
  }
  g.line([209, base + 2, 754, base + 2], P.axis, 1.5, 1, false, true);
  g.line([210, capY, 755, capY], P.coral, 2.2, 1, false, true, true);
  math(g, '80 GB · H100', 215, capY - 44, 30, P.coral, 1, 'left');
  math(g, 'B', 196, 762, 30);
  math(g, projected.memory, 447, 197, 42, P.coral, at(b, 'bytes', 12));
  const shift = at(b, 'boundary');
  g.line([767, capY, 767, mix(capY, 417, shift)], P.lightCyan, 2, shift, true, true);
  math(g, 'B200', 767, 378, 32, P.lightCyan, at(b, 'b200'));
  plots(g, zoom, Math.min(fit, batch), batch, 1, 1);
  points(g, 1, zoom, 1, 1);
  points(g, 64, zoom, 1, 1);
  cursor(g, batch, zoom, .52);
  points(g, batch, zoom, zoom, zoom, 'beyond');
  plotReadings(g, projected.time, projected.output, at(b, 'longer'), at(b, 'smaller'), P.coral);
  batchLabel(g, 256, at(b, 'batch', 12));
};
