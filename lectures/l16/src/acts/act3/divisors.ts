import {anchor, bracket, cue, ease, mix, P, tag, text, type Draw} from './ink';
import {texWithGloss} from '../../instruments';

export const rulers: Draw = (g,b) => {
  const shift = cue(b,'subtract',175), stretch = cue(b,'rescale',170);
  const weights = cue(b,'weights',138);
  const scales = [.60,1.00,1.38], colors = [P.cyan,P.gold,P.purple];
  anchor(g,'平移无偏 · Shift Origin −μ',588,171);
  anchor(g,'逐题改尺 · Prompt-Specific /σ',1330,171);
  [235,994].forEach(x => g.glass([x,238,690,365],P.blue));
  for (let i=0; i<3; i++) {
    const y = 316+i*100;
    for (const right of [false,true]) {
      const panel = right ? 994 : 235;
      const center = panel+380+(right ? 0 : [-42,-20,-58][i]*shift);
      const spacing = 39*(right ? mix(1,scales[i],stretch) : 1);
      g.tex(['x_1','x_2','x_3'][i], panel + 64, y, 26, 'formula', {color: colors[i]});
      g.line([panel+133,y,panel+644,y],P.axis,2,1,true,true);
      for (let j=-4; j<=4; j++) {
        const x = center+j*spacing;
        const h = j===0 ? 18 : 9;
        g.line([x,y-h,x,y+h],colors[i],j===0?3:2);
      }
      g.data([center-5,y-5,10,10],colors[i]);
      g.data([center+spacing*2-5,y-5,10,10],colors[i]);
      bracket(g,center,center+spacing*2,y+28,7,colors[i]);
    }
  }
  anchor(g,'目标偏移 · Reweighted Objective',667,701);
  g.glass([991,648,690,102],P.coral,mix(.38,1,weights));
  texWithGloss(g, '每道题的权重', '\\propto \\frac{1}{\\sigma(x)}', 1336, 699, 30, {glossColor: P.white, texColor: P.white, texSize: 26});
};

export const lengthWeights: Draw = (g,b) => {
  const sum = cue(b,'sum',170), divide = cue(b,'divide',230), bias = cue(b,'depends',115);
  const oneOut = cue(b,'divide',40), fracIn = ease((b.frame - (b.row.cues.divide + 46)) / 48);
  anchor(g,'整答求和 · Token Sum Gradient',719,166);
  texWithGloss(g, '逐答除长 · Per-Response', '\\frac{1}{L_i}', 1434, 166, 25, {glossColor: P.white, texColor: P.lightCyan, texSize: 22});
  text(g,'同题回答 y',388,166,22,P.gloss);
  g.glass([232,235,1456,347],P.blue);
  g.tex('\\sum_t \\nabla\\log\\pi(y_t \\mid x, y_1 \\dots y_{t-1})', 814, 287, 29, 'formula', {color: P.white});
  text(g,'逐词系数',1462,287,25,P.gloss);
  // Both strips use the same unit length. An answer ten times as long
  // contains ten times as many boxes. Each box represents ten tokens.
  [40,400].forEach((length,i) => {
    const y = 388+i*109, x = 527, n = length/10;
    g.tex(i === 0 ? 'L_1 = 40' : 'L_2 = 400', 378, y, 32, 'formula', {color: P.white});
    for(let j=0;j<n;j++) {
      g.data([x+j*16,y-13,13,26],i===0?P.gold:P.lightCyan,mix(.60,1,sum));
    }
    g.line([1254,y,1309,y],P.axis,2,1,true);
    const area = mix(1, i===0 ? 1 : .1, divide);
    const side = 48*Math.sqrt(area);
    g.line([1358,y-35,1358,y],P.gloss,2);
    g.data([1358-side/2,y,side,side],i===0?P.gold:P.lightCyan);
    text(g,'1',1529,y,37,P.white,1-oneOut);
    g.tex(i === 0 ? '\\frac{1}{40}' : '\\frac{1}{400}', 1529, y, 29, 'formula', {color: P.white, a: fracIn});
  });
  text(g,'每格 10 tokens',648,547,21,P.gloss);
  anchor(g,'梯度扭曲 · Length-Dependent Bias',607,689);
  g.glass([961,635,724,109],P.coral,mix(.43,1,bias));
  g.tex('y \\;\\to\\; L_i \\;\\to\\; \\frac{1}{L_i}', 1323, 689.5, 31, 'formula', {color: P.white});
};

export const correction: Draw = (g,b) => {
  const compare = cue(b,'compare',90), mean = cue(b,'mean',80);
  const length = cue(b,'length',58), sigma = cue(b,'sigma',66);
  const budget = cue(b,'budget',108), online = cue(b,'online',120);
  // The clipped surrogate is positively homogeneous in A. Isolating 1/σ
  // outside it makes both removed factors separately addressable on paper.
  g.paper([173,98,1574,713]);
  texWithGloss(g, '删双分母 · Drop', '\\frac{1}{L_i} \\text{ \\& } \\frac{1}{\\sigma}', 501, 165, 25, {glossColor: P.bg, texColor: P.bg, texSize: 22});
  text(g,'GRPO',330,265,37,P.bg);
  g.tex('J = \\mathbb{E}\\bigl[\\frac{1}{G}\\sum_i', 645, 265, 30, 'formula', {color: P.bg});
  g.tex('\\frac{1}{L_i}', 915, 265, 30, 'formula', {color: P.bg});
  g.tex('\\sum_t', 1090, 265, 30, 'formula', {color: P.bg});
  g.tex('\\frac{1}{\\sigma}', 1205, 265, 30, 'formula', {color: P.bg});
  g.tex('S_{i,t}(R_i - \\mu)\\bigr]', 1445, 265, 34, 'formula', {color: P.bg});
  g.line([865,282,mix(865,965,length),mix(282,245,length)],P.coral,6,length,false,true);
  g.line([1160,282,mix(1160,1250,sigma),mix(282,245,sigma)],P.coral,6,sigma,false,true);
  g.line([258,326,1662,326],P.axis,1);
  text(g,'Dr. GRPO',330,398,35,P.bg,compare);
  g.tex('J = \\mathbb{E}\\bigl[\\frac{1}{G}\\sum_i', 645, 398, 30, 'formula', {color: P.bg, a: compare});
  g.tex('\\frac{1}{L_{\\max}}', 925, 398, 30, 'formula', {color: P.bg, a: compare});
  g.tex('\\sum_t', 1090, 398, 30, 'formula', {color: P.bg, a: compare});
  g.tex('S_{i,t}(R_i - \\mu)\\bigr]', 1445, 398, 34, 'formula', {color: P.bg, a: compare});
  bracket(g,850,1000,446,10,P.blue,budget);
  text(g,'固定生成预算',925,487,23,P.bg,budget);
  bracket(g,1375,1525,446,10,P.green,mean);
  anchor(g,'保留去均 · Keep Mean Centering',1450,487,mean,P.bg);
  g.tex('S_{i,t}(A) = \\min\\!\\left(r_{i,t} A,\\; \\operatorname{clip}(r_{i,t}, 1 - \\varepsilon, 1 + \\varepsilon)\\, A\\right)', 779, 562, 26, 'formula', {color: P.bg, a: compare});
  g.tex('r_{i,t} = \\frac{\\pi_\\theta}{\\pi_{\\text{old}}}', 1436, 562, 24, 'formula', {color: P.bg, a: compare});
  g.line([258,617,1662,617],P.axis,1);
  anchor(g,'无偏回归 · Dr. GRPO Fix',474,689,compare,P.bg);
  text(g,'在线采样点 · 未触发截断',987,689,30,P.bg,online);
  g.path([[1449,687],[1467,705],[1512,654]],P.green,7,online,true);
  text(g,'Liu et al., 2025',1620,771,20,P.bg,1,'source');
};
