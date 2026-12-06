import {P, at, between, boxText, ease, mix, tensor, term, text, wire, type Point, type Scene} from './ink';

const lanes = [P.cyan, P.lightCyan];
const sub = ['₁', '₂'];

export const naive: Scene = (g, b) => {
  // The two stripes in the chapter apparatus become the two row shards in place.
  const chapter = 1 - ease((b.frame - 208) / 32);
  const move = ease((b.frame - 218) / 116);
  const x = mix(1174, 285, move), w = mix(384, 234, move);
  const split = at(b, 'slice', 112), rowCut = at(b, 'focus', 60);
  const nonlinear = at(b, 'gelu'), stall = at(b, 'stall'), second = at(b, 'second');
  const first = between(b, 'partial', 'gelu'), secondPass = between(b, 'stall', 'second');

  term(g, '第四幕', 'Act IV', 261, 278, 34, chapter, 'left', P.gold);
  g.text('张量与序列并行', 256, 384, 78, 'anchor', {align: 'left', a: chapter, rise: b.intro(.45)});
  text(g, 'Tensor & Sequence Parallelism', 261, 480, 43, P.lightCyan, chapter, 'left');
  term(g, '矩阵分片', 'Width sharding', 222, 112, 41, move * (1 - at(b, 'mlp')));
  term(g, '非线性屏障', 'GeLU barrier', 222, 112, 41, at(b, 'equation'));
  g.tex('Z = \\operatorname{GeLU}(XA)\\,B', 1690, 112, 42, 'formula', {color: P.gold, a: at(b, 'equation'), align: 'right', write: at(b, 'equation', 44)});

  const mlp = at(b, 'mlp', 80), ports = at(b, 'block', 80);
  for (const [i, color] of lanes.entries()) {
    const sign = i ? 1 : -1, y = 456 + sign * (85 + 35 * split);
    tensor(g, [x, y - 83, w, 166], 3, 6, color, 1);
    g.tex(`A_${i + 1}`, x - 29, y, 36, 'formula', {color, a: move, align: 'right'});
    const branch = ports * (.28 + .72 * at(b, 'partial'));
    g.line([540, y, 579, y], color, 2, ports, true, true);
    g.tex(`X_${i + 1} A_${i + 1}`, 653, y, 33, 'formula', {color: P.white, a: ports});
    wire(g, [[729, y], [780, y], [818, 456]], color, first, branch);
    wire(g, [[1060, 456], [1098, 456], [1135, y], [1172, y]], color, secondPass, .72 * mlp);
    tensor(g, [1192, y - 77, 192, 154], 3, 5, color, .82 * mlp);
    g.tex(`B_${i + 1}`, 1288, y + sign * 107, 30, 'formula', {color: P.white, a: mlp});
    wire(g, [[1405, y], [1451, y], [1505, 456]], color, between(b, 'second', 'speechEnd'), mlp);
  }
  g.tex('XA = X_1 A_1 + X_2 A_2', 961, 782, 46, 'formula', {color: P.white, a: ports * (1 - rowCut)});
  boxText(g, [884, 402, 156, 108], 'GeLU', P.green, mlp, 39);
  g.line([831, 456, 864, 456], P.white, 2, mlp, true);
  g.line([1521, 456, 1584, 456], P.white, 2, mlp, true, true);
  text(g, 'Z', 1634, 456, 56, P.white, mlp);
  for (const [xx, on] of [[818, stall], [1505, second]]) {
    g.line([xx, 244, xx, 680], P.coral, 2.5, on, false, true, true);
    g.dot(xx, 456, 18, P.coral, on * (.27 + .15 * Math.sin((b.frame - b.row.cues.stall) / 28)));
    g.dot(xx, 456, 8, P.coral, on);
  }
  text(g, 'Σ', 818, 198, 43, P.coral, stall);
  text(g, 'Σ', 1505, 198, 43, P.coral, second);
  g.tex('\\operatorname{GeLU}(a + b) \\neq \\operatorname{GeLU}(a) + \\operatorname{GeLU}(b)', 960, 782, 44, 'formula', {color: P.coral, a: nonlinear, write: at(b, 'gelu', 44)});
};

export const paired: Scene = (g, b) => {
  const open = between(b, 'columns', 'gelu'), local = at(b, 'gelu');
  const pair = at(b, 'pair'), row = between(b, 'rows', 'products'), sum = at(b, 'sum');
  term(g, '列切与行切', 'Megatron MLP', 222, 112, 41);
  g.tex('Z = \\operatorname{GeLU}(XA)\\,B', 1690, 112, 42, 'formula', {color: P.gold, a: 1, align: 'right'});
  const jointY = 465;
  text(g, 'X', 228, jointY, 55, P.white);
  g.tex('A = [A_1 \\mid A_2]', 490, 179, 32, 'formula', {color: P.lightCyan, a: pair});
  g.tex('B = [B_1 \\,;\\, B_2]', 1219, 179, 32, 'formula', {color: P.lightCyan, a: at(b, 'rows')});
  for (const [i, color] of lanes.entries()) {
    const sign = i ? 1 : -1, y = jointY + sign * 152 * open;
    // Clear the full shard height before bringing the two columns onto one x coordinate.
    const x = mix(414 + i * 151, 487, ease((open - .75) / .25));
    // A column shard keeps its tall aspect as it leaves its sibling for its own GPU.
    tensor(g, [x - 56, y - 99, 112, 198], 6, 3, color);
    text(g, 'A' + sub[i], x, y + 137, 29, color, .85);
    const supply: Point[] = [[277, jointY], [315, jointY], [350, y], [x - 75, y]];
    wire(g, supply, color, between(b, 'copies', 'gelu'), ease((open-.71)/.29));
    const by = jointY + sign * mix(43, 152, row);
    const out: Point[] = [[1345, by], [1419, by], [1484, jointY]];
    wire(g, [[x + 73, y], [666, y]], color, between(b, 'gelu', 'focus'), open);
    boxText(g, [686, y - 43, 278, 86], 'GeLU / SwiGLU', P.green, local, 30);
    text(g, 'Y' + sub[i], 1028, y, 37, color, at(b, 'focus'));
    g.line([964, y, 981, y], color, 2, local, true);
    g.line([1070, y, 1096, y], color, 2, row, true);
    tensor(g, [1118, by - 36, 207, 72], 2, 6, color, mix(.20, 1, row));
    text(g, 'B' + sub[i], 1221, by + sign * 67, 29, color, at(b, 'rows'));
    wire(g, out, color, between(b, 'products', 'sum'), row);
  }
  text(g, '0 Comm', 830, jointY, 56, P.gold, at(b, 'zero'));
  g.dot(1484, jointY, 9, P.gold, sum, true);
  g.line([1504, jointY, 1587, jointY], P.gold, 3, sum, true, true);
  text(g, 'Z', 1640, jointY, 58, P.gold, sum);
  text(g, 'g · All-Reduce', 1509, 703, 30, P.gold, sum);
  g.tex('Y_1 B_1 + Y_2 B_2', 1509, 258, 32, 'formula', {color: P.white, a: at(b, 'products')});
  text(g, 'Shoeybi et al., 2019', 1689, 821, 21, P.white, 1, 'right', 'source');
};

export const dual: Scene = (g, b) => {
  const forward = at(b, 'forward'), back = at(b, 'back'), identity = at(b, 'identity');
  term(g, '共轭算子', 'Megatron autograd', 222, 112, 41);
  text(g, 'f  ↔  g', 1690, 112, 41, P.gold, at(b, 'operators') * (1 - forward), 'right');
  g.tex('\\frac{\\partial L}{\\partial X} = dX_1 + dX_2', 1690, 112, 34, 'formula', {color: P.gold, a: at(b, 'reduce'), align: 'right', write: at(b, 'reduce', 44)});
  for (const reverse of [false, true]) {
    const y = reverse ? 647 : 337, sign = reverse ? -1 : 1;
    const color = reverse ? P.orange : P.green;
    const a = reverse ? mix(.19, 1, back) : mix(1, .38, back);
    const left = 415, right = 1505;
    const u = reverse ? between(b, 'pass', 'reduce') : between(b, 'input', 'focus');
    const v = reverse ? between(b, 'reduce', 'speechEnd') : between(b, 'focus', 'back');
    for (const [i, dy] of [-68, 68].entries()) {
      const yy = y + dy;
      const l: Point[] = [[left, y], [517, y], [623, yy], [739, yy]];
      const r: Point[] = [[1179, yy], [1295, yy], [1402, y], [right, y]];
      wire(g, reverse ? r.reverse() : l, color, u, a);
      wire(g, reverse ? l.reverse() : r, color, v, a);
      boxText(g, [760, yy - 36, 398, 72],
        reverse ? 'dX' + sub[i] : 'XA' + sub[i] + '  →  Y' + sub[i] + 'B' + sub[i], lanes[i], a, 34);
    }
    const onLeft = reverse ? at(b, 'reduce') : at(b, 'copy');
    const onRight = reverse ? identity : at(b, 'focus');
    if (!reverse) {
      const names = at(b, 'entry') * (1 - forward);
      text(g, 'f', left + 35, y - 122, 36, color, names);
      text(g, 'g', right - 35, y - 122, 36, color, names);
    }
    g.dot(left, y, 9, color, a); g.dot(right, y, 9, color, a);
    text(g, reverse ? 'dX' : 'X', 290, y, 43, P.white, a);
    text(g, reverse ? 'dZ' : 'Z', 1616, y, 43, P.white, a);
    g.line([reverse ? 390 : 345, y, reverse ? 345 : 390, y], color, 2, a, true, true);
    g.line([reverse ? 1572 : 1530, y, reverse ? 1530 : 1572, y], color, 2, a, true, true);
    text(g, reverse ? 'f* = All-Reduce' : 'f = Identity', left + 35, y - sign * 122, 33,
      color, a * onLeft);
    text(g, reverse ? 'g* = Identity' : 'g = All-Reduce', right - 35, y - sign * 122, 33,
      color, a * onRight);
    text(g, reverse ? '←  Backward' : 'Forward  →', 960, y, 28, color,
      a * (reverse ? back : forward));
  }
};
