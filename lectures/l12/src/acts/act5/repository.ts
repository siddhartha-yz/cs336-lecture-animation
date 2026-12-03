import {mix, type Bounds, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {at, between, bracket, check, lettering, packet, slot, term, trace, type Painter, type Point} from './geometry';

export const fromTextToAction: Painter = (g, b) => {
  const task = at(b, 'task'), change = at(b, 'change', 70), repo = at(b, 'software');
  const agent = at(b, 'agent', 48), scaffold = at(b, 'scaffold');
  const information = at(b, 'information'), tools = at(b, 'tools');
  const state = at(b, 'state', 52), output = at(b, 'output');
  const reply = 1 - .82 * change + .4 * at(b, 'message') * (1 - state);
  // Take the open Output socket from Act 4, then dock it at the message port.
  const dock = between(b, 'judged', 'said');
  const mx = mix(1380, 1134, dock), my = mix(752, 185, dock);
  const mw = mix(298, 444, dock), mh = mix(81, 98, dock);
  const portX = mx + .52 * mw;
  const messagePath: Point[] = [[745, 466], [924, 466], [mx - 76, my - 62],
    [portX, my - 62], [portX, my]];
  g.path(messagePath, P.blue, 2, reply, true);
  g.path([[mx + mw, my], [mx, my], [mx, my + mh], [mx + mw, my + mh]], P.cyan, 2.7, 1 - dock, true);
  lettering(g, 'Output', 1333, 791, 30, 1 - at(b, 'judged', 18), {align:'right'});
  slot(g, [mx, my, mw, mh], 'Message', P.blue, reply * dock, 40);

  g.rect([242, 203, 646, 508], P.blue, 2, agent, true);
  lettering(g, term(g, '运行框架', 'Scaffold'), 278, 249, 32, scaffold, {align:'left', rise:scaffold});
  slot(g, [405, 408, 340, 116], 'Model', P.blue, 1, 46);
  const request: Point[] = [[953, 192], [953, 384], [1070, 384]];
  trace(g, request, task, P.blue, .66);
  slot(g, [844, 104, 218, 84], 'Task', P.blue, task, 30, task);
  const action: Point[] = [[745, 466], [965, 466], [1012, 523], [1070, 523]];
  trace(g, action, change, P.green);
  packet(g, action, between(b, 'change', 'software'), P.green, change * (1 - repo));

  const repoBox: Bounds = [1070, 384, 572, 332];
  g.rect(repoBox, P.blue, 2, change, true);
  lettering(g, 'Repository', 1102, 430, 35, repo, {align:'left', rise:repo});
  const rows = [['HEAD', 523], ['Working tree', 632]] as const;
  for (const [name, y] of rows) {
    lettering(g, name, 1102, y, 27, repo, {align:'left', font:'mono'});
    g.line([1355, y, 1587, y], P.blue, 2, repo);
    const common = mix(.86, .18, state) * repo;
    g.data([1371, y - 10, 56, 20], P.blue, common);
    g.data([1456, y - 10, 60, 20], P.blue, name === 'HEAD' ? common : .86 * (1 - state) * repo);
  }
  g.data([1456, 622, mix(60, 130, state), 20], P.green, .86 * state);
  lettering(g, term(g, '行动结果', 'Outcome'), 1356, 770, 34, output, {rise:output});

  const inputs: [string, number, number][] = [['Information', 297, information], ['Tools', 610, tools]];
  for (const [name, x, a] of inputs) {
    slot(g, [x, 599, 218, 72], name, P.blue, a, 28, a);
    trace(g, [[x + 109, 599], [x + 109, 566], [575, 566], [575, 524]], a, P.blue, a);
  }
  const call: Point[] = [[358, 328], [551, 328], [575, 352], [575, 406]];
  trace(g, call, at(b, 'call'), P.blue);
  packet(g, call, between(b, 'call', 'information'), P.gold, at(b, 'call', 10) * (1 - information));
  const focus = between(b, 'change', 'software');
  bracket(g, [mix(mx - 18, 1052, focus), mix(my - 18, 366, focus),
    mix(mw + 36, 608, focus), mix(mh + 36, 368, focus)], at(b, 'judged', 24));
  packet(g, messagePath, between(b, 'judged', 'said'), P.gold, at(b, 'judged') * (1 - at(b, 'said')));
  g.line([1355, 661, 1587, 661], P.green, 2, at(b, 'left', 18));
};

// Only the hunk positions carry ink. A specific filename, line of Python or
// issue number would identify an example that the lecture never specified.
function patch(g: Stage, x: number, y: number, a: number, edit: number) {
  g.glass([x, y, 424, 211], P.cyan, a);
  lettering(g, term(g, '代码补丁', 'Patch'), x + 30, y + 38, 31, a, {align:'left'});
  lettering(g, '−', x + 51, y + 104, 33, a, {font:'mono'});
  lettering(g, '+', x + 51, y + 159, 33, a, {font:'mono'});
  g.data([x + 100, y + 97, 162, 14], P.coral, .86 * a);
  g.data([x + 100, y + 152, mix(162, 254, edit), 14], P.green, .86 * a);
}

export const repositoryAndIssue: Painter = (g, b) => {
  const total = at(b, 'total', 12), twelve = at(b, 'dozen', 46);
  const select = at(b, 'codebase', 54), issue = at(b, 'issue', 30);
  const diff = at(b, 'patch', 42), apply = at(b, 'applied', 48);
  lettering(g, 'SWE-bench', 254, 157, 47, 1, {align:'left'});
  lettering(g, '12 Python repositories', 254, 219, 30, at(b, 'dozen', 12), {align:'left'});
  lettering(g, 'Tasks', 912, 174, 28, total);
  lettering(g, '2,294', 912, 244, 57, total, {color:P.gold, role:'number'});
  bracket(g, [786, 201, 252, 89], total);

  const selected = 5, jointX = 987, jointY = 447;
  for (let i = 0; i < 12; i++) {
    const on = i === selected ? 1 : twelve * mix(1, .18, select);
    const y = mix(jointY, 277 + i * 34, twelve);
    g.data([256, y - 4, 326, 8], P.gold, .86 * on);
    g.path([[582, y], [680, y], [813, mix(y, jointY, .77)], [878, jointY]], P.gold, 1.5, on, true);
  }
  g.path([[878, jointY], [912, 413], [912, 290]], P.gold, 1.7, total * (1 - .82 * select));
  g.line([878, jointY, jointX, jointY], P.gold, 2.5, select);
  const issueBox: Bounds = [1160, 264, 424, 99];
  g.glass(issueBox, P.cyan, mix(.18, 1, issue));
  lettering(g, term(g, '问题单', 'GitHub issue'), 1372, 313, 36, issue, {rise:issue});
  const pair: Point[] = [[1160, 313], [1076, 313], [jointX, 401], [jointX, jointY]];
  trace(g, pair, issue, P.cyan);
  g.data([jointX - 7, jointY - 7, 14, 14], P.gold, .86 * issue);
  lettering(g, 'Codebase', 884, 594, 31, select, {rise:select});
  const patchX = mix(1132, 1160, diff);
  const toPatch: Point[] = [[jointX, jointY], [jointX, 578], [patchX, 578]];
  trace(g, toPatch, at(b, 'deliverable'), P.cyan);
  g.rect([patchX, 473, 424, 211], P.cyan, 1.5, .2 * (1 - diff), true);
  const explain = at(b, 'diagnosis') * (1 - at(b, 'edit'));
  patch(g, patchX, 473, diff * (1 - .55 * explain), at(b, 'edit'));
  bracket(g, [1140, 454, 464, 249], at(b, 'pull'));
  lettering(g, 'git apply', 1229, 756, 28, apply, {font:'mono'});
  g.line([1342, 756, 1480, 756], P.green, 2, apply, true);
  check(g, 1539, 756, at(b, 'checked', 22));
  g.path([[256, 715], [256, 738], [582, 738], [582, 715]], P.gold, 1.8, at(b, 'original') * (1 - .82 * select), true);
};

export const repairWithoutRegression: Painter = (g, b) => {
  const before = at(b, 'before'), fail = at(b, 'fail', 12), applying = at(b, 'apply', 48);
  const passed = at(b, 'pass', 14), existing = at(b, 'already', 16), still = at(b, 'still', 14);
  const alternate = at(b, 'alternate', 40), credit = at(b, 'credit', 26);
  const rows = [
    {y:391, title:term(g, '修复测试', 'Fail to pass'), initial:P.coral, left:fail, right:passed},
    {y:622, title:term(g, '回归测试', 'Pass to pass'), initial:P.green, left:before, right:still},
  ];
  lettering(g, 'Test suite', 254, 171, 45, 1, {align:'left'});
  lettering(g, 'Before', 767, 284, 34, before);
  lettering(g, 'After', 1500, 284, 34, applying);
  g.glass([948, 188, 262, 83], P.cyan, mix(.18, 1, at(b, 'suite')));
  lettering(g, 'Patch', 1079, 229, 34);
  g.line([1079, 271, 1079, 689], P.blue, 2, applying, false, true);
  // Different edit positions, same test fixtures, same output column.
  const stampY = mix(303, 688, between(b, 'apply', 'pass'));
  const rerunY = mix(303, 688, between(b, 'alternate', 'credit'));
  const stamp = (y: number, offset: number, alpha: number) => {
    g.data([1026 + offset, y - 7, 58, 10], P.coral, .86 * alpha);
    g.data([1060 - offset, y + 9, 69, 10], P.green, .86 * alpha);
  };
  stamp(stampY, 0, applying * (1 - alternate));
  stamp(rerunY, 26, alternate);
  for (const [i, row] of rows.entries()) {
    const {y} = row;
    slot(g, [254, y - 55, 370, 110], row.title, P.blue, 1, 30);
    g.line([624, y, 1517, y], P.blue, 1.5, .65, false, true);
    g.rect([743, y - 24, 48, 48], P.blue, 2);
    g.rect([1476, y - 24, 48, 48], P.blue, 2);
    g.data([750, y - 17, 34, 34], row.initial, .86 * row.left);
    if (i === 0) g.data([1483, y - 17, 34, 34], P.coral, .86 * fail * (1 - passed));
    g.data([1483, y - 17, 34, 34], P.green, .86 * (i === 0 ? passed : before));
    trace(g, [[1110, y], [1448, y]], row.right, P.green, .85);
    packet(g, [[1110, y], [1448, y]], between(b, 'alternate', 'credit'), P.green, alternate * (1 - credit), 13);
    packet(g, [[1110, y], [1448, y]], between(b, 'behavior', 'checked'), P.gold,
      at(b, 'behavior', 15) * (1 - at(b, 'checked', 18)), 13);
    check(g, 1565, y, row.right, 1, 11);
  }
  bracket(g, [1444, 326, 163, 361], at(b, 'both'));
  lettering(g, 'Tests passed', 1507, 751, 33, credit, {rise:credit});
  const regression = between(b, 'breaking', 'alternate');
  trace(g, [[767, 678], [767, 712], [1390, 712], [1390, 660]], regression, P.green, 1 - alternate);
  bracket(g, [730, 584, 74, 76], existing * (1 - at(b, 'both')), 10);
};

export const verifiedTimeSeries: Painter = (g, b) => {
  const verified = at(b, 'verified'), early = at(b, 'early', 12), later = at(b, 'recent', 12);
  const resolved = at(b, 'resolved', 42), tests = at(b, 'tests', 35);
  slot(g, [242, 147, 583, 88], term(g, '复核题集', 'SWE-bench Verified'), P.blue, mix(.18, 1, verified), 36);
  check(g, 871, 190, at(b, 'reviewed'));
  const base = 680, span = 374, xAxis = 419;
  const yAt = (percent: number) => base - span * percent / 100;
  lettering(g, term(g, '解决率', 'Resolved rate'), xAxis + 32, 279, 30, at(b, 'board'), {align:'left'});
  g.line([xAxis, base, 1255, base], P.axis, 2, 1, false, true);
  g.line([xAxis, base, xAxis, yAt(100)], P.axis, 2, 1, false, true);
  for (const tick of [0, 50, 100]) {
    const y = yAt(tick);
    g.line([xAxis - 10, y, xAxis, y], P.axis, 1.6);
    lettering(g, tick + '%', xAxis - 36, y, 26, 1, {align:'right', role:'number'});
  }
  // Only the two observations were reported. Each has its own stem.
  for (const [x, value, a] of [[676,16,early],[1058,93,later]]) {
    const y = yAt(value);
    g.line([x, base, x, y], P.gold, 2.5, a, false, true);
    g.line([xAxis + 5, y, x - 18, y], P.axis, 1.3, a, false, false, true);
    g.data([x - 11, y - 11, 22, 22], P.gold, .86 * a);
    lettering(g, '≈ ' + value + '%', x + 34, y, 43, a, {color:P.gold, align:'left', role:'number'});
  }
  lettering(g, '2024', 676, 736, 33, at(b, 'year', 12));
  lettering(g, term(g, '录课时', 'Lecture'), 1058, 736, 30, at(b, 'later'));

  const testBox: Bounds = [1357, 393, 287, 203];
  g.glass(testBox, P.blue, mix(.18, 1, tests));
  lettering(g, 'Test suite', 1500, 441, 34, tests, {rise:tests});
  check(g, 1447, 529, tests);
  check(g, 1553, 529, tests);
  const audit: Point[] = [[1058, yAt(93) + 14], [1058, 393], [1292, 393], [1292, 494], [1357, 494]];
  trace(g, audit, between(b, 'resolved', 'tests'), P.gold, resolved);
  bracket(g, [1338, 373, 325, 243], tests);
  lettering(g, 'Proposed fix', 1500, 709, 28, at(b, 'paragraph') * (1 - .82 * at(b, 'fix')));
  g.path([[1394, 665], [1394, 648], [1605, 648], [1605, 665]], P.blue, 1.7, at(b, 'paragraph') * .4);
};
