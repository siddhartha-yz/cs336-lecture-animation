import {Clock, Stage, P, anchor, between, brick, ease, math, measure, mix, on, portion, rail,
  railEnd, railY, requestX, signal, tile, until, type XY} from './drawing';

const dailyTokens = 8.6, trainingTokens = 32, matchDay = trainingTokens / dailyTokens;
const dayX = (day: number) => requestX + 245 * day;
const countY = (trillions: number) => railY - 12.15 * trillions;

export function fourDays(g: Stage, b: Clock) {
  const daily = on(b, 'daily', 16), training = on(b, 'training', 16);
  const crossing = on(b, 'crossing', 12);
  const match = matchDay.toFixed(2);
  const day = between(b, 'daily', 'openai') + (matchDay - 1) * between(b, 'rate', 'crossing')
    + (4 - matchDay) * between(b, 'four', 'dayEnd');
  const x = dayX(day), y = countY(day * dailyTokens);
  g.line([requestX, railY, dayX(4.37), railY], P.axis, 2, 1, true, true);
  g.line([requestX, railY, requestX, countY(38)], P.axis, 2, 1, true, true);
  math(g, '10¹² tokens', requestX, 147, 38, 1, P.white, 'left');
  math(g, 'days', dayX(4.37), 729, 31);
  for (const value of [0, 8, 16, 24, 32]) {
    const tick = countY(value);
    g.line([requestX - 9, tick, requestX, tick], P.axis, 1.6);
    math(g, String(value), requestX - 34, tick, 26, 1, P.white, 'right');
  }
  for (const d of [1, 2, 3, 4]) {
    const px = dayX(d);
    g.line([px, railY, px, railY + 10], P.axis, 1.8);
    math(g, String(d), px, railY + 49, 28);
  }
  g.line([requestX, countY(trainingTokens), dayX(4.27), countY(trainingTokens)],
    P.gold, 2.6, training, false, true, true);
  g.line([requestX, railY, x, y], P.cyan, 5, daily, false, true);
  g.line([x, y + 10, x, railY - 3], P.lightCyan, 1.6, .60 * daily, false, true, true);
  g.dot(x, y, 9, P.cyan, daily, true);
  g.dot(x, y, 3, P.white, daily);
  g.dot(dayX(matchDay), countY(trainingTokens), 9, P.gold, crossing, true);
  g.dot(dayX(matchDay), countY(trainingTokens), 3, P.bg, crossing);
  // The intersection is a coordinate on the very same two axes as the running total.
  const col = 1394;
  anchor(g, '日处理量 · Daily tokens', col, 227, on(b, 'scale') * until(b, 'training'), 'left', 32);
  anchor(g, '训练量 · Training tokens', col, 227, training, 'left', 32);
  math(g, 'OpenAI', col, 336, 31, on(b, 'openai'), P.white, 'left');
  math(g, '8.6 × 10¹² / day', col, 392, 37, daily, P.lightCyan, 'left');
  math(g, 'DeepSeek-V4', col, 493, 31, on(b, 'deepseek'), P.white, 'left');
  math(g, '32 × 10¹²', col, 549, 37, training, P.gold, 'left');
  math(g, '32 / 8.6 ≈ ' + match, col, 669, 39, crossing, P.white, 'left');
  const live = daily * until(b, 'units');
  math(g, 'd = ' + day.toFixed(2), requestX, 804, 36, live, P.white, 'left');
  math(g, 'T = ' + (dailyTokens * day).toFixed(1) + ' × 10¹²', dayX(2), 804, 36, live, P.lightCyan, 'left');
  const units = on(b, 'units') * until(b, 'tomorrow');
  measure(g, requestX, dayX(matchDay), 768, P.gold, units);
  math(g, match + ' days', (requestX + dayX(matchDay)) / 2, 821, 32, units, P.gold);
  signal(g, [[requestX, countY(trainingTokens)], [dayX(matchDay), countY(trainingTokens)]],
    between(b, 'generated', 'same'), P.gold);
  const tomorrow = on(b, 'tomorrow');
  g.path([[dayX(3), countY(3 * dailyTokens)], [dayX(4), countY(3 * dailyTokens)],
    [dayX(4), countY(4 * dailyTokens)]], P.lightCyan, 2, tomorrow, true, true);
  signal(g, [[dayX(3), countY(3 * dailyTokens)], [dayX(4), countY(4 * dailyTokens)]],
    between(b, 'tomorrow', 'again'), P.cyan);
}

const visibleTokens = ['a', 'language', 'model'];
export function readerAndAgent(g: Stage, b: Clock) {
  const agent = on(b, 'agent', 40), work = between(b, 'work', 'ceiling');
  const difficult = between(b, 'difficult', 'need');
  const reading = on(b, 'reading'), visible = on(b, 'visible', 16);
  rail(g);
  // A segment of the cumulative line settles into the reader's output axis.
  const settle = on(b, 'chat', 44);
  g.line([requestX, railY, mix(dayX(4), railEnd, settle), mix(countY(4 * dailyTokens), railY, settle)],
    P.cyan, 5, 1 - agent, false, true);
  anchor(g, '可见回答 · Visible answer', 1170, 758, on(b, 'chat'), 'left', 34);
  const widths = [80, 171, 136], left = [1170, 1270, 1461];
  visibleTokens.forEach((word, i) => {
    const u = ease((b.frame - b.row.cues.stream - 25 * i) / 22);
    const a = u * (1 - agent) + visible * agent;
    tile(g, [left[i], 556, widths[i], 70], word, P.cyan, a, 30);
    g.line([left[i] + widths[i] / 2, 636, left[i] + widths[i] / 2, 675], P.cyan, 2, a);
  });
  measure(g, 1170, 1597, 709, P.lightCyan, reading * (1 - agent) + visible * agent);

  const y = 336, entry = 412, tool = 756 + 87 * work, result = 962 + 98 * work;
  const end = 1110 + 89 * work + 72 * difficult;
  const rise: XY[] = [[requestX, railY - 16], [requestX, y], [entry, y]];
  const plateau: XY[] = [[entry, y], [end, y]];
  const reply: XY[] = [[end, y], [end, 473], [1210, 473], [1210, 556]];
  g.path(rise, P.cyan, 2, mix(.18, .78, agent), true);
  g.path(plateau, P.purple, 2.5, mix(.18, 1, agent), true);
  const delivery = between(b, 'shows', 'visible');
  g.path(portion(reply, delivery), P.gold, 2.4, on(b, 'shows'), true);
  anchor(g, '内部轨迹 · Internal trace', entry, 190, agent, 'left', 34);
  // Time spent inside the trace only changes its upper rail. The three returned words stay put.
  const reason = on(b, 'reason'), call = on(b, 'tool'), back = on(b, 'result');
  for (let i = 0; i < 5; i++) {
    const px = entry + i * (43 + 9 * work);
    brick(g, px, y, 22, 38, P.purple, reason * ease((b.frame - b.row.cues.reason - i * 8) / 19));
  }
  math(g, 'reason', entry + 60, y + 73, 30, reason);
  const trip: XY[] = [[tool, y], [tool, 262], [result, 262], [result, y]];
  g.path(trip, P.gold, 2, call, true, true);
  math(g, 'tool', (tool + result) / 2, 213, 30, call, P.gold);
  signal(g, trip, between(b, 'tool', 'resume'), P.gold);
  brick(g, result, y, 22, 38, P.lightCyan, back);
  math(g, 'result', result, y + 73, 30, back);
  for (let i = 0; i < 4; i++) {
    const px = mix(result, end, (i + 1) / 4);
    brick(g, px, y, 16, 30, P.purple, on(b, 'resume') * ease((b.frame - b.row.cues.resume - i * 8) / 18));
  }
  signal(g, reply, delivery, P.gold);
  signal(g, plateau, between(b, 'human', 'need'), P.purple, agent);
}

const engines = [
  {name: 'vLLM', use: 'General serving', cue: 'generalEngine', next: 'agentEngine', color: P.cyan},
  {name: 'SGLang', use: 'Tool calls', cue: 'agentEngine', next: 'nvidia', color: P.purple},
  {name: 'TensorRT-LLM', use: 'GPU', cue: 'gpuEngine', next: 'local', color: P.gold},
  {name: 'llama.cpp', use: 'CPU', cue: 'cpuEngine', next: 'compare', color: P.lightCyan},
];
export function inferenceEngines(g: Stage, b: Clock) {
  rail(g);
  const x = requestX, bus = 612, top = 220, laneGap = 113;
  const closed = on(b, 'closed') * until(b, 'software');
  const open = on(b, 'open') * until(b, 'uses');
  tile(g, [x - 42, 326, 240, 80], 'API', P.cyan, closed, 36);
  tile(g, [x - 42, 463, 240, 80], 'open weights', P.purple, open, 30);
  g.path([[x + 198, 366], [bus - 69, 366], [bus - 69, railY]], P.cyan, 2.2, closed, true);
  g.path([[x + 198, 503], [bus - 112, 503], [bus - 112, railY]], P.purple, 2.2, open, true, true);
  anchor(g, '服务引擎 · Serving engine', 831, 141, on(b, 'software') * until(b, 'local'), 'left', 35);
  anchor(g, '本机处理器 · CPU', 831, 141, on(b, 'local') * until(b, 'compare'), 'left', 35);
  const end = 1680;
  engines.forEach(({name, use, cue, next, color}, i) => {
    const y = top + i * laneGap, fork = bus + i * 35;
    const focus = on(b, cue, 18) * until(b, next);
    const a = mix(.18, 1, focus);
    const input: XY[] = [[x, railY], [fork, railY], [fork, y], [858, y]];
    g.path(input, color, 2.1, a, true, i % 2 === 1);
    // Unselected lanes have ports, but no opaque box or benchmark length.
    g.line([858, y, 1226, y], color, 1.6, .18 * (1 - focus), false, true, i % 2 === 1);
    tile(g, [858, y - 38, 368, 76], name, color, focus, 38);
    g.line([1226, y, 1312, y], color, 2.3, a, true);
    math(g, use, 1354, y, 32, focus, P.white, 'left');
    g.line([1612, y, end, y], color, 2.3, a);
    brick(g, end, y, 16, 16, color, a);
    signal(g, input, between(b, cue, ['general', 'agent', 'local', 'choice'][i]), color, focus);
  });
  const clock = on(b, 'compare'), cursor = mix(x, railEnd, between(b, 'compare', 'clock'));
  g.dot(cursor, railY, 8, P.gold, clock, true);
  math(g, 't₀', x, 725, 34, clock, P.cyan);
}
