import {mix, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, between, bracket, lettering, packet, slot, term, trace, type Painter, type Point} from './geometry';

// The final partial row is significant: these are the actual two populations.
function tally(g: Stage, x: number, count: number, a: number) {
  if (a <= 0) return;
  for (let row = 0; row * 10 < count; row++) {
    for (let col = 0; col < 10 && row * 10 + col < count; col++) {
      g.data([x + col * 20, 344 + row * 17, 12, 10], P.cyan, .86 * a);
    }
  }
}

export const terminalEnvironment: Painter = (g, b) => {
  const dock = between(b, 'broaden', 'repository'), shell = at(b, 'interface');
  const people = at(b, 'people', 12), tasks = at(b, 'taskCount', 12);
  const human = at(b, 'human'), hour = at(b, 'hour', 12), over = at(b, 'over', 28);
  g.glass([250, 185, 612, 414], P.blue, mix(.18, 1, at(b, 'terminal', 28)));
  lettering(g, term(g, '终端环境', 'Terminal Bench'), 287, 243, 35, 1, {align:'left'});
  g.line([250, 292, 862, 292], P.blue, 1.5);
  slot(g, [mix(419, 647, dock), 328, mix(286, 162, dock), 75], 'repo', P.blue, 1, 28);
  lettering(g, '>', 298, 479, 42, shell, {font:'mono'});
  g.rect([352, 436, 457, 85], P.lightCyan, 1.8, shell, true);
  const cursor = between(b, 'tasks', 'same');
  g.data([mix(382, 501, cursor), 467, 7, 27], P.cyan, .86 * shell);
  const terminalOut: Point[] = [[862, 478], [914, 478], [914, 551], [1641, 551]];
  trace(g, terminalOut, at(b, 'same', 62), P.blue, .63, 1.7);

  for (const [x, n, title, a] of [[1021, 93, 'Contributors', people], [1378, 89, 'Tasks', tasks]] as const) {
    g.path([[x - 22, 327], [x - 22, 520], [x + 209, 520], [x + 209, 327]],
      P.cyan, 1.7, mix(.18, .85, a), true);
    lettering(g, title, x + 94, 208, 30, a, {rise:a});
    lettering(g, String(n), x + 94, 275, 58, a, {color:P.white, role:'number'});
    tally(g, x, n, a);
  }
  lettering(g, '2.0', 798, 243, 29, at(b, 'version', 12), {role:'number'});
  const y = 715, start = 463, week = 1369;
  lettering(g, term(g, '人类工时', 'Human completion time'), 250, 645, 32, human, {align:'left', rise:human});
  g.line([start, y, 1594, y], P.axis, 2, human, true, true);
  g.line([start, y - 20, start, y + 18], P.cyan, 2, hour);
  g.data([start, y - 6, mix(8, week - start, over), 12], P.cyan, .86 * hour);
  g.line([week, y - 19, week, y + 18], P.cyan, 2, at(b, 'week', 12));
  trace(g, [[week, y], [1539, y], [1525, y - 10]], at(b, 'week', 27), P.cyan);
  g.line([1525, y + 10, 1539, y], P.cyan, 2.5, at(b, 'week', 27));
  lettering(g, '≈ 1 hour', start, 778, 36, hour);
  lettering(g, '> 1 week', week, 778, 36, at(b, 'week', 12));
  bracket(g, [404, 690, 1175, 49], at(b, 'experience', 46) * (1 - .82 * at(b, 'chat')));
};

type Comparison = {
  tasks: number; model: number; ends: number; weights: number; mask: number; attribution: number;
  agentName: number; reveal: number; paths: [number, number]; travel: [number, number];
  rails: number; result: number; choice: number; score: number;
};

// Both shots paint this same table. In particular, the answer starts on the
// exact last pose of the question, with the two model sockets in register.
function terminalRows(g: Stage, s: Comparison) {
  const {reveal} = s;
  lettering(g, 'Terminal-Bench 2.0', 252, 166, 42, 1, {align:'left'});
  lettering(g, 'Task set', 385, 228, 29, s.tasks);
  lettering(g, term(g, '相同权重', 'Same weights'), 1173, 228, 30, s.weights);
  lettering(g, 'Outcome', 1553, 228, 30, s.ends);
  lettering(g, term(g, '差异归因', 'Attribution'), 730, 762, 30, s.attribution * (1 - reveal));
  lettering(g, term(g, '框架选择', 'Agent scaffold'), 730, 228, 30, reveal, {rise:reveal});
  lettering(g, term(g, '系统组合', 'Model plus scaffold'), 954, 772, 33, s.score, {rise:s.score});
  const rows = [{y:343, end:1535, side:1, name:'Scaffold α'}, {y:643, end:1622, side:-1, name:'Scaffold β'}];
  for (const [i, {y, end, side, name}] of rows.entries()) {
    slot(g, [250, y - 52, 270, 104], 'Terminal tasks', P.blue, mix(.18, 1, s.tasks), 29);
    g.line([520, y, 603, y], P.blue, 2, s.tasks);
    const maskBox: [number, number, number, number] = [603, y - 52, 254, 104];
    g.rect(maskBox, P.gold, 2.1, s.mask * (1 - reveal) * (1 - s.agentName), true, true);
    slot(g, maskBox, 'Agent', P.purple, s.agentName, 31, s.agentName);
    slot(g, maskBox, name, P.purple, reveal, 31, reveal);
    const path = s.paths[i];
    g.line([857, y, 1042, y], P.blue, 1.6, mix(.63, .18, path));
    const via = (sign: number): Point[] => [[857, y], [884, y], [914, y + sign * 45],
      [982, y + sign * 45], [1012, y], [1042, y]];
    g.path(via(-side), P.purple, 1.5, .18 * path);
    const route = via(side);
    trace(g, route, path, P.purple);
    packet(g, route, s.travel[i], P.green, path * (1 - s.choice));
    slot(g, [1042, y - 52, 262, 104], 'Model θ', P.blue, mix(.18, 1, s.model), 38);
    const out: Point[] = [[1304, y], [end - 18, y]];
    g.path(out, P.blue, 1.6, s.rails, true);
    trace(g, out, s.choice, P.green);
    const endBox: [number, number, number, number] = [end - 11, y - 11, 22, 22];
    g.data(endBox, P.gold, .86 * s.ends * (1 - s.result));
    g.data(endBox, P.green, .86 * s.result);
  }
  bracket(g, [1022, 271, 302, 444], s.weights * (1 - s.attribution) * (1 - reveal));
  bracket(g, [582, 271, 296, 444], s.attribution * (1 - reveal));
  bracket(g, [582, 271, 743, 444], s.score);
}

export const sameModelQuestion: Painter = (g, b) => {
  const model = at(b, 'model'), same = at(b, 'same'), mask = at(b, 'arrangement');
  terminalRows(g, {
    tasks:mix(.48, 1, at(b, 'terminals')), model:mix(.6 * model, 1, same),
    ends:at(b, 'accuracy', 18), weights:at(b, 'weights'), mask:mix(.18, .8, mask) + .2 * at(b, 'check', 16),
    attribution:at(b, 'other'), agentName:0, reveal:0, paths:[0, 0], travel:[0, 0],
    rails:mix(.18 * at(b, 'board'), 1, at(b, 'accuracy')), result:0, choice:0, score:0,
  });
  const compare = between(b, 'rows', 'accuracy');
  trace(g, [[1430, 343], [1430, 643]], compare, P.gold, (1 - at(b, 'terminals')) * .66, 1.5);
  const different = at(b, 'different', 23) * (1 - at(b, 'credit', 27));
  bracket(g, [1509, 316, 52, 54], different, 9);
  bracket(g, [1596, 616, 52, 54], different, 9);
  // At the voice boundary story.ts adds the timer below both rows.
};

export const scaffoldChangesResult: Painter = (g, b) => {
  const reveal = at(b, 'scaffold', 42), paths = at(b, 'information', 66);
  terminalRows(g, {
    tasks:1, model:1, ends:1, weights:1, mask:1, attribution:1, reveal,
    agentName:at(b, 'agent', 24) * (1 - between(b, 'agent', 'scaffold')),
    paths:[paths, at(b, 'chooses', 60)], travel:[between(b, 'information', 'nextCall'), between(b, 'chooses', 'decision')],
    rails:1, result:at(b, 'work', 24), choice:at(b, 'decision', 55), score:at(b, 'rows', 52),
  });
  const system = at(b, 'systems', 44), next = at(b, 'nextCall', 55);
  bracket(g, [1492, 302, 181, 382], system * (1 - paths));
  bracket(g, [1022, 271, 302, 444], at(b, 'same') * (1 - at(b, 'work')));
  g.line([1042, 722, 1304, 722], P.green, 2, next * (1 - at(b, 'rows')));
  trace(g, [[1310, 728], [1535, 728], [1535, 684]], between(b, 'weights', 'score'), P.gold);
};
