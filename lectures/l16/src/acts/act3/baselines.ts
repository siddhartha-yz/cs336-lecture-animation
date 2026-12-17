import {anchor, axes, bracket, cue, mix, P, tag, text, trace, type Draw} from './ink';
import {texWithGloss} from '../../instruments';

// The same mean-gradient vector is the center of both clouds.
export const contract: Draw = (g, b) => {
  const training = cue(b, 'training', 235), source = cue(b, 'source');
  const baseline = cue(b, 'baseline', 120), shrink = cue(b, 'variance', 58);
  g.glass([232, 256, 474, 460], P.blue);
  text(g, '经验回报', 466, 181, 34);
  axes(g, 305, 614, 338, 256);
  trace(g, t => [316 + 306*t, 591 - 170*t - 12*Math.sin(8*t)*Math.sin(Math.PI*t)], training, P.lightCyan);
  text(g, '训练步数', 485, 666, 23, P.gloss);
  g.glass([758, 256, 930, 460], P.cyan);
  text(g, '期望奖励的梯度', 1208, 181, 34);
  tag(g, [814, 306, 102, 62], 'x', P.blue);
  g.line([936, 337, 1034, 337], P.cyan, 3, baseline, true);
  tag(g, [1057, 306, 151, 62], 'b(x)', P.cyan, mix(.48, 1, baseline));
  anchor(g, '状态基线 · State Baseline b(x)', 1032, 422);
  tag(g, [833, 552, 110, 62], 'y', P.purple);
  text(g, '采样回答', 889, 659, 22, P.gloss);
  text(g, 'Sutton & Barto §13.4', 1242, 770, 24, P.lightCyan, source, 'source');
  const cx = 1482, cy = 448;
  g.line([1200, 625, 1599, 625], P.axis, 2);
  g.line([1258, 664, 1258, 384], P.axis, 2);
  for (let i = 0; i < 24; i++) {
    const phi = i * 2.39996, r = 23 + 75*Math.sqrt(i/23);
    const dx = r*Math.cos(phi), dy = r*Math.sin(phi);
    g.dot(cx + dx*mix(1,.32,shrink), cy + dy*mix(1,.32,shrink), 4.5, P.lightCyan, .75, true);
  }
  g.line([1258, 625, cx, cy], P.gold, 5, 1, true, true);
  anchor(g, '方向不变 · Unbiased Direction', 1436, 319);
  anchor(g, '压缩方差 · Variance Reduction', 1440, 663);
};

export const zeroBias: Draw = (g, b) => {
  const pull = cue(b,'factor',180), identity = cue(b,'identity',110);
  const collect = cue(b,'probability',100), zero = cue(b,'zero',72);
  anchor(g,'提出常数 · Pull Out b(x)',480,174);
  g.glass([234,239,1452,126],P.blue);
  // Two complete unified equations with non-overlapping sequential handoff (zero floating gaps, zero ghosting)
  const prePull = Math.max(0, Math.min(1, 1 - pull * 2.4));
  const postPull = Math.max(0, Math.min(1, (pull - 0.52) * 2.2));
  g.tex(
    `\\mathbb{E}_y\\!\\left[\\textcolor{${P.cyan}}{b(x)}\\,\\nabla\\log\\pi(y \\mid x)\\right] = \\sum_y \\textcolor{${P.cyan}}{b(x)}\\,\\pi(y \\mid x)\\nabla\\log\\pi(y \\mid x)`,
    960,
    301,
    34,
    'formula',
    {color: P.white, a: prePull},
  );
  g.tex(
    `\\mathbb{E}_y\\!\\left[\\textcolor{${P.cyan}}{b(x)}\\,\\nabla\\log\\pi(y \\mid x)\\right] = \\textcolor{${P.cyan}}{b(x)} \\sum_y \\pi(y \\mid x)\\nabla\\log\\pi(y \\mid x)`,
    960,
    301,
    34,
    'formula',
    {color: P.white, a: postPull},
  );
  const mass = [0.16,0.26,0.36,0.22], colors = [P.blue,P.lightCyan,P.cyan,P.gold];
  anchor(g,'概率归一 · Sum of π Equals 1',573,446);
  let left = 279;
  mass.forEach((v,i) => {
    const x = mix(309+i*140,left,collect), w = mix(70,600*v,collect);
    const h = mix(340*v,34,collect);
    g.data([x,603-h,w,h],colors[i]);
    left += 600*v;
  });
  bracket(g,279,879,633,13,P.gold,collect);
  g.tex('\\sum_y \\pi(y \\mid x) = 1', 579, 689, 30, 'formula', {color: P.gold, a: collect});
  g.line([949,418,949,729],P.axis,2);
  anchor(g,'零偏恒等 · Exact Zero Bias',1301,446);
  const preCol = identity * Math.max(0, Math.min(1, 1 - collect * 2.4));
  const postCol = Math.max(0, Math.min(1, (collect - 0.52) * 2.2));
  g.tex('b(x)\\sum_y \\nabla\\pi(y \\mid x)', 1301, 524, 32, 'formula', {color: P.lightCyan, a: preCol});
  g.tex('b(x)\\nabla\\sum_y \\pi(y \\mid x)', 1301, 524, 32, 'formula', {color: P.lightCyan, a: postCol});
  g.glass([1047,583,505,113],P.green);
  g.tex('b(x) \\cdot \\nabla(1) = 0', 1301, 639, 40, 'formula', {color: P.white, a: zero, write: zero});
};

export const finiteGroup: Draw = (g,b) => {
  const own = cue(b,'own',75), split = cue(b,'split',160), factor = cue(b,'factor',110);
  const harmless = cue(b,'harmless',90);
  texWithGloss(g, '留一拆分 · Leave-One-Out', '\\mu_{(-i)}', 575, 169, 25, {glossColor: P.white, texColor: P.lightCyan, texSize: 27});
  g.glass([234,235,795,304],P.blue);
  text(g,'同题独立采样 · G',630,287,30);
  const colors = [P.gold,P.cyan,P.blue,P.lightCyan];
  ['R_i','R_j','\\dots','R_k'].forEach((r,i) => {
    const x = 336+i*177+(i===0?-23:12)*split;
    g.data([x-46,382,92,28],colors[i]);
    g.tex(r, x, 347, 30, 'formula', {color: P.white});
  });
  g.line([422,322,422,441],P.gold,2.5,own,false,true,true);
  bracket(g,462,953,448,16,P.lightCyan,split);
  g.tex('(G - 1)\\,\\mu_{(-i)}', 704, 494, 30, 'formula', {color: P.lightCyan, a: split});
  g.line([1063,244,1063,530],P.axis,2);
  texWithGloss(g, '固定倍率 · Constant', '\\frac{G-1}{G}', 1376, 169, 25, {glossColor: P.white, texColor: P.gold, texSize: 22});
  g.glass([1103,235,577,304],P.gold);
  g.tex('G\\mu = R_i + (G - 1)\\,\\mu_{(-i)}', 1392, 326, 32, 'formula', {color: P.white, a: split});
  g.tex(
    `R_i - \\mu = \\textcolor{${P.gold}}{\\frac{G-1}{G}}\\,\\textcolor{${P.lightCyan}}{(R_i - \\mu_{(-i)})}`,
    1392,
    444,
    30,
    'formula',
    {color: P.white, a: Math.max(split, factor), write: Math.max(split, factor)},
  );
  g.line([234,599,1680,599],P.axis,1.5);
  anchor(g,'非真偏差 · Harmless Scaling',648,679);
  // Common origin, parallel reference vectors. Only the magnitude changes.
  g.line([945,661,1507,661],P.cyan,4,1,true,true);
  g.line([945,715,mix(1507,1373,factor),715],P.gold,4,1,true,true);
  text(g,'同方向',1585,715,23,P.gold,harmless);
};
