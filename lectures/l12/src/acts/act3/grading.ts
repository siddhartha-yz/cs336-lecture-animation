import {type Painter, type Point, at, between, block, brackets, ease, face, ink,
  lettering, mix, P, routeAt, span, term} from './marks';

export const gradeLetter: Painter = (g, b) => {
  const example = at(b, 'student', 55), grid = 1-example;
  const leave = at(b, 'dissolve', 48), [old, sheet] = lettering(leave), grader = example*old;
  const [extract, equal] = lettering(at(b, 'compare', 30));
  term(g, '答案提取', 'Answer extraction', 254, 111, 40, extract*old);
  term(g, '精确匹配', 'Exact match', 254, 111, 40, equal*old);
  const fieldX = 319, fieldWidth = 1080;
  brackets(g, [285,219,1148,519], mix(.72, .29, example)*old, P.blue, 25);
  ink(g, 'Multiple choice', 326, 266, 34, {align:'left', a:grid});
  for (let i = 0; i < 4; i++) {
    const x = fieldX+289*i;
    face(g, [x,328,213,93], 'ABCD'[i], P.cyan, grid, 39);
  }
  span(g, fieldX, fieldX+fieldWidth, 458, P.gold, grid*at(b,'restrict',36), -12);
  const open = at(b,'open',52);
  ink(g, 'Open request', 340, 544, 32, {a: open*grid, align:'left'});
  g.rect([fieldX,588,fieldWidth,93], P.cyan, 2, grid*mix(.18,1,open), true, true);

  // Only the sampled letter is carried out of each response. The two alternatives
  // occupy the same comparison socket in succession.
  const upper = between(b,'extract','compare'), lower = between(b,'compare','key');
  const direct = at(b,'letter',16), reason = at(b,'reason',33), last = at(b,'final',30);
  const routes: Point[][] = [
    [[665,344],[790,344],[940,449],[1057,449]],
    [[665,603],[790,603],[940,449],[1057,449]],
  ];
  ink(g, 'Direct', 342, 344, 35, {a: grader*at(b,'direct'), align:'left'});
  face(g, [329,554,250,98], 'Reasoning …', P.purple, grader*reason, 30);
  const tracking = grader*at(b,'accuracy',26);
  g.path([[728,278],[838,278],[974,379],[1130,379]], P.cyan, 2, tracking*mix(.18,1,direct), true);
  g.path([[728,670],[838,670],[974,519],[1130,519]], P.cyan, 2, tracking*mix(.18,1,reason), true);
  ink(g, 'Extracted choice', 1057, 316, 28, {a:grader*at(b,'extract',22)});
  const token = (route: Point[], t: number, a: number) => {
    const [x,y] = routeAt(route,t).at(-1)!;
    face(g, [x-44,y-43,88,86], 'C', P.cyan, a*grader, 41);
  };
  token(routes[0], upper, direct*(1-ease((lower-.06)/.26)));
  token(routes[1], lower, last);
  brackets(g, [608,548,114,110], grader*last*(1-at(b,'extract',32)), P.gold, 12);

  const keyFace = old*(1-.82*at(b,'single',36)*(1-at(b,'accuracy',26)));
  ink(g, 'Answer key', 1568, 320, 32, {a: keyFace});
  face(g, [1461,386,214,126], 'C', P.blue, keyFace, 55);
  const match = at(b, 'key', 13)*grader;
  ink(g, '=', 1251, 449, 57, {a: match, color:P.green, role:'formula'});
  block(g, [1239,530,24,24], P.green, match);
  span(g, 1000, 1114, 551, P.gold, grader*at(b,'sensitivity',38), -10);

  // Keep the four-option span, clear its partitions, then open it for an unrestricted answer.
  const inscription = at(b,'ordinary',28);
  g.glass([fieldX,282,fieldWidth,mix(301,425,sheet)], P.cyan, .95*sheet);
  ink(g, 'Which herbs work well in a beet salad?', 386, 360, 43, {a: sheet*inscription, align:'left', role:'sample'});
  g.line([381,434,1337,434], P.cyan, 1.6, sheet);
  ink(g, 'Open response', 389, 506, 31, {a: at(b,'conversation',16)*sheet, align:'left'});
  brackets(g, [fieldX-21,263,fieldWidth+42,464], sheet, P.gold, 24);
};
