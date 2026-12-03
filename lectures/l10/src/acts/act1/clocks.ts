import {Clock, Stage, P, anchor, between, brick, ease, math, measure, mix, on, rail,
  railEnd, railY, requestX, signal, tile, until} from './drawing';

const arrivals = [910, 1126, 1338, 1550];
const stream = ['time', 'to', 'first', 'token'];

function outputToken(g: Stage, i: number, y: number, a: number) {
  tile(g, [arrivals[i] - 76, y - 39, 152, 78], stream[i], i ? P.cyan : P.gold, a, 35);
}

export function firstToken(g: Stage, b: Clock) {
  const y = 321, first = arrivals[0];
  const send = on(b, 'send', 15), arrival = on(b, 'appears', 12);
  const x = mix(requestX, first, between(b, 'send', 'appears'));
  rail(g);
  g.line([requestX, y - 22, requestX, railY - 18], P.lightCyan, 2, .62, false, true, true);
  g.line([requestX, y, first - 76, y], P.axis, 1.8, 1, false, true);
  g.line([first - 76, y, railEnd, y], P.axis, 1.8, until(b, 'appears', 18), false, true);
  // The moving end of the bracket uses precisely the coordinate used by the first event.
  g.line([x, y + 43, x, railY - 18], P.gold, 2, send * (1 - arrival), false, true, true);
  g.dot(x, railY, 8, P.gold, send);
  measure(g, requestX, x, 733, P.gold, send, 15);
  math(g, 't₀', requestX, 790, 36, on(b, 'clock'), P.lightCyan);
  math(g, 't₁', first, 790, 36, arrival, P.gold);
  anchor(g, '首词元延迟 · Time to first token', requestX, 191, on(b, 'metric'), 'left', 38);
  math(g, 't₁ − t₀', (requestX + first) / 2, 795, 43, on(b, 'metric'), P.gold);
  const show = [arrival, on(b, 'answer'), on(b, 'produces'), on(b, 'next')];
  arrivals.forEach((px, i) => {
    outputToken(g, i, y, show[i]);
    g.line([px, y + 39, px, railY - 20], i ? P.cyan : P.gold, 1.5, show[i] * .62, false, true, true);
    brick(g, px, railY, 13, 34, i ? P.cyan : P.gold, show[i]);
  });
  const blank = on(b, 'blank') * until(b, 'answer');
  g.line([requestX + 5, railY, first - 8, railY], P.gold, 3, blank, false, true);
  signal(g, [[requestX + 5, railY], [first - 8, railY]], between(b, 'blank', 'read'), P.gold);
  const reader = on(b, 'reading');
  const eye = mix(first, arrivals[1], between(b, 'reading', 'next'));
  g.path([[eye - 10, y + 79], [eye, y + 67], [eye + 10, y + 79]], P.gold, 3, reader);
  const two = on(b, 'waits');
  measure(g, first, arrivals[1], 570, P.lightCyan, two);
  math(g, 'Δt', (first + arrivals[1]) / 2, 521, 37, two, P.lightCyan);
}

// Absolute positions on one shared time axis. The counting window never changes on a refocus.
const eventRows = [
  [442, 620, 910, 1126, 1338, 1550],
  [512, 688, 870, 1036, 1240, 1384],
  [470, 756, 1014, 1196, 1414, 1630],
];
export const windowLeft = 806, windowRight = 1298;
export function twoRates(g: Stage, b: Clock) {
  const aggregate = on(b, 'compare', 39), offline = on(b, 'batch'), reader = on(b, 'reader');
  const spread = between(b, 'one', 'started');
  const y = mix(321, 274, spread);
  const window = on(b, 'count', 38);
  const hi = mix(.18, 1, aggregate * (1 - reader));
  const top = 1 - .72 * aggregate * (1 - reader);
  anchor(g, '词元间隔 · Inter-token latency', requestX, 148, until(b, 'count'), 'left', 36);
  anchor(g, '总吞吐 · Throughput', requestX, 148, window * until(b, 'reader'), 'left', 36);
  anchor(g, '词元间隔 · Inter-token latency', requestX, 148, reader, 'left', 36);
  g.line([requestX, y, arrivals[0] - 76, y], P.axis, 2, 1, false, true);
  g.line([requestX, y - 13, requestX, y + 13], P.cyan, 2.5, 1, false, true);
  arrivals.forEach((_, i) => outputToken(g, i, y, top));
  const bracket = mix(arrivals[0], arrivals[1], between(b, 'measure', 'successive'));
  measure(g, arrivals[0], bracket, 379, P.gold, on(b, 'measure') * top);
  math(g, 'Δt', (arrivals[0] + arrivals[1]) / 2, 421, 34, on(b, 'interval') * top, P.gold);
  const rowsY = [505, 603, 701];
  const sweep = mix(windowLeft, windowRight, between(b, 'count', 'second'));
  const focusFinish = on(b, 'finish') * (1 - reader);
  const tally = window * until(b, 'petabyte');
  let previousCount = 0;
  eventRows.forEach((events, i) => {
    const yy = rowsY[i], a = hi * (1 - (i === 2 ? 0 : .80 * focusFinish));
    math(g, ['b₀', 'b₁', 'b₂'][i], 211, yy, 30, mix(.36, 1, a), P.lightCyan);
    g.line([requestX, yy, events[events.length - 1], yy], i === 1 ? P.purple : P.axis, 2, a, false, true, i === 1);
    let localCount = 0;
    for (const px of events) {
      const selected = px >= windowLeft && px < windowRight;
      const counted = selected ? ease((sweep - px + 6) / 21) * window : 0;
      brick(g, px, yy, 18, 31, i === 1 ? P.purple : P.lightCyan, a * (1 - .68 * counted));
      brick(g, px, yy, 18, 31, P.gold, a * counted);
      if (selected) {
        const column = previousCount + localCount++;
        brick(g, 1392 + 33 * column + 19 * i, 153, 18, 27, P.gold, counted * tally);
      }
    }
    previousCount += localCount;
    const finish = events[events.length - 1];
    g.line([finish, yy - 25, finish, yy + 25], i === 2 ? P.gold : P.lightCyan, 3, offline * a);
  });
  math(g, 'Σ', 1327, 153, 37, tally, P.gold);
  for (const px of [windowLeft, windowRight])
    g.line([px, 462, px, 750], P.gold, 2, window * mix(.8, .28, reader), false, true, true);
  g.line([sweep, 470, sweep, 736], P.gold, 2.5, window * until(b, 'latency'), false, true);
  measure(g, windowLeft, windowRight, 760, P.gold, window);
  math(g, '1 s', (windowLeft + windowRight) / 2, 808, 34, on(b, 'second'), P.gold);
  math(g, 'Σ nᵢ / 1 s', 1524, 410, 36, on(b, 'throughput') * until(b, 'petabyte'), P.gold);
  math(g, '1 PB', 1524, 410, 38, on(b, 'petabyte') * until(b, 'reader'), P.white);
  const latest = eventRows[2][eventRows[2].length - 1];
  g.path([[latest - 20, 758], [latest, 738], [latest + 20, 758]], P.gold, 3.5, focusFinish);
  signal(g, [[arrivals[0], 379], [arrivals[1], 379]], between(b, 'next', 'preference'), P.gold);
}
