import {P, before, bracket, cell, chip, ease, ink, on, span, term, trace, under,
  type Scene} from './ink';

export const unanswerableItems: Scene = (g, b) => {
  const audit = on(b, 'audits'), curve = on(b, 'curve') * before(b, 'another');
  const socks = on(b, 'socks') * before(b, 'omission', 28);
  const revisit = on(b, 'omission');
  term(g, '题目审计', 'Item audit', 277, 140, before(b, 'item') + revisit);
  term(g, '缺失证据', 'Missing evidence', 277, 140, on(b, 'item') * before(b, 'omission'));
  const item = .18+.82*on(b, 'bad');
  g.glass([283, 316, 465, 140], P.blue, item);
  ink(g, 'Test item', 516, 386, 42, item * (before(b,'item') + revisit));
  ink(g, 'Which curve?', 516, 386, 39, curve);
  ink(g, 'Wearing socks?', 516, 386, 39, socks);
  g.line([748, 386, 991, 386], P.blue, 2.4, .72 + .28*audit, false, true);
  // Incorrect is the provisional grading mark, which the evidence audit removes.
  const reject = on(b,'curve') * before(b,'missing',18) + on(b,'socks') * before(b,'tell',24);
  g.line([782, 486, 810, 514], P.coral, 4, reject);
  g.line([810, 486, 782, 514], P.coral, 4, reject);
  ink(g, 'Marked wrong', 660, 501, 25, reject, P.coral);

  // Leave the curve slot genuinely vacant. The second item's crop contains no
  // reconstructed photograph or drawing of what the original image omitted.
  const crop = on(b, 'image', 26) * before(b, 'omission');
  g.rect([1002, 252, 594, 278], P.blue, 2.3, 1-crop, true);
  g.glass([1002, 252, 594, 278], P.blue, crop);
  ink(g, 'Evidence', 1003, 205, 32, 1, P.lightCyan, 'left');
  bracket(g, [990, 240, 618, 302], .28 + .72 * audit, 20);
  chip(g, 1580, 267, 12, 12, P.coral, on(b, 'missing') * before(b,'another') + socks);
  g.path([[1054, 419], [1054, 449], [1544, 449], [1544, 419]], P.lightCyan, 2.4, crop, true);
  ink(g, 'Visible image', 1299, 352, 34, crop);
  ink(g, 'Feet outside view', 1299, 491, 26, crop);

  // Keep the reviewed release distinct from the two unrelated faulty items.
  const bench = on(b,'bench'), history = .22+.78*(1-audit+revisit);
  cell(g, [283, 646, 386, 82], 'SWE-bench', (.18+.82*bench)*history, 35);
  cell(g, [1102, 646, 494, 82], 'SWE-bench Verified', (.18+.82*on(b,'verified'))*history, 36);
  const route: [number,number][] = [[670,687],[748,687],[796,631],[971,631],[1019,687],[1090,687]];
  g.path(route, P.blue, 2, history, true);
  trace(g, route, on(b,'verified',43), P.lightCyan, bench*history, 2.8, true);
  under(g, 286, 667, 761, on(b,'original') * before(b,'item'), P.coral);
  bracket(g, [272,635,408,104],on(b,'inadequate')*before(b,'audits'),14,P.coral);
  under(g, 1103, 1593, 761, revisit);
};

export const emptyOutput: Scene = (g, b) => {
  const empty = on(b, 'empty'), fraction = on(b, 'fraction', 14);
  const docent = on(b, 'docent');
  term(g, '空回答', 'Empty response', 275, 143, before(b, 'docent'));
  term(g, '轨迹审查', 'Docent', 275, 143, docent);
  // The submission label sits above the empty glass surface.
  const submission: [number,number,number,number] = [281, 314, 581, 181];
  g.glass(submission, P.blue, .58+.42*on(b,'agent'));
  ink(g, 'Submission', 282, 263, 35, 1, P.white, 'left');
  bracket(g, [267, 300, 609, 209], empty * (.36+.64*before(b,'success')), 20);
  g.line([879, 404, 1028, 404], P.blue, 2.5, .46+.54*on(b,'scored'), true, true);
  ink(g, 'Evaluation score', 1322, 265, 35);
  ink(g, '≈ 38%', 1322, 377, 86, fraction, P.coral, 'center', 'number');
  // The only encoded length is the reported fraction of the full scoring range.
  const left = 1065, width = 514;
  g.rect([left, 467, width, 31], P.blue, 2, .42+.58*on(b,'error'), true);
  g.data([left, 467, width*.38, 31], P.coral, .86*fraction);
  under(g, left, left+width*.38, 534, fraction, P.coral);
  // From the claimed success, walk back to the empty output and the input.
  // The individual event is separate from the aggregate percentage above.
  const success = on(b, 'success'), inspect = on(b,'inspect');
  const events = [401, 849, 1430], y = 701;
  g.line([515, y, 758, y], P.blue, 2, .28+.45*inspect, false, true);
  const check = on(b,'check');
  g.line([940, y, 1052, y], P.blue, 2, .28+.45*inspect, false, true);
  g.line([1052, y, 1213, y], P.blue, 2, (.28+.45*inspect)*(1-check), false, true);
  g.line([1213, y, 1316, y], P.blue, 2, .28+.45*inspect, false, true);
  const labels = ['Input','Output','Grader'];
  for (const [i, x] of events.entries()) {
    const a = .24+.76*inspect;
    ink(g, labels[i], x, 783, 29, a);
    if (i===1) g.glass([x-90, y-36, 180, 72], P.blue, a);
    else cell(g, [x-113, y-36, 226, 72], i===0 ? 'Task' : 'Success', i===0 ? a : success, 30);
  }
  const toOutput: [number,number][] = [[1430,660],[1430,589],[849,589],[849,660]];
  const toInput: [number,number][] = [[849,589],[401,589],[401,660]];
  trace(g, toOutput, ease(span(b, 'success', 'docent')), P.gold, success, 2.6, true);
  trace(g, toInput, ease(span(b, 'docent', 'traces')), P.gold, docent, 2.6, true);
  bracket(g, [746,653,206,96], on(b,'outputs')*before(b,'check'),13);
  // The absent check is a gap in the audit trail, not an invented grading rule.
  bracket(g, [1056, 664, 153, 73], check, 13, P.coral);
  ink(g, 'Check ?', 1133, 782, 29, check, P.coral);
  bracket(g,[1304,653,252,96],on(b,'credit'),13);
};
