import {anchor, bracket, cue, mix, P, tag, text, type Draw} from './ink';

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
      text(g,['x₁','x₂','x₃'][i],panel+64,y,26,colors[i]);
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
  tag(g,[991,648,690,102],'每道题的权重 ∝ 1/σ(x)',P.coral,mix(.38,1,weights),31);
};

export const lengthWeights: Draw = (g,b) => {
  const sum = cue(b,'sum',170), divide = cue(b,'divide',230), bias = cue(b,'depends',115);
  anchor(g,'整答求和 · Token Sum Gradient',719,166);
  anchor(g,'逐答除长 · Per-Response 1/L_i',1434,166);
  text(g,'同题回答 y',388,166,22,P.gloss);
  g.glass([232,235,1456,347],P.blue);
  text(g,'Σ_t ∇ log π(y_t | x, y₁ … y_(t−1))',814,287,31);
  text(g,'逐词系数',1462,287,25,P.gloss);
  // Both strips use the same unit length. An answer ten times as long
  // contains ten times as many boxes. Each box represents ten tokens.
  [40,400].forEach((length,i) => {
    const y = 388+i*109, x = 527, n = length/10;
    text(g,i===0?'L₁ = 40':'L₂ = 400',378,y,33);
    for(let j=0;j<n;j++) {
      g.data([x+j*16,y-13,13,26],i===0?P.gold:P.lightCyan,mix(.60,1,sum));
    }
    g.line([1254,y,1309,y],P.axis,2,1,true);
    const area = mix(1, i===0 ? 1 : .1, divide);
    const side = 48*Math.sqrt(area);
    g.line([1358,y-35,1358,y],P.gloss,2);
    g.data([1358-side/2,y,side,side],i===0?P.gold:P.lightCyan);
    text(g,'1',1529,y,37,P.white,1-divide);
    text(g,i===0?'1/40':'1/400',1529,y,37,P.white,divide);
  });
  text(g,'每格 10 tokens',648,547,21,P.gloss);
  anchor(g,'梯度扭曲 · Length-Dependent Bias',607,689);
  tag(g,[961,635,724,109],'y  →  L_i  →  1/L_i',P.coral,mix(.43,1,bias),35);
};

export const correction: Draw = (g,b) => {
  const compare = cue(b,'compare',90), mean = cue(b,'mean',80);
  const length = cue(b,'length',58), sigma = cue(b,'sigma',66);
  const budget = cue(b,'budget',108), online = cue(b,'online',120);
  // The clipped surrogate is positively homogeneous in A. Isolating 1/σ
  // outside it makes both removed factors separately addressable on paper.
  g.paper([173,98,1574,713]);
  anchor(g,'删双分母 · Drop 1/L_i & 1/σ',501,165,1,P.bg);
  text(g,'GRPO',330,265,37,P.bg);
  text(g,'J = E [ (1/G) Σ_i',645,265,37,P.bg);
  text(g,'1/L_i',915,265,38,P.bg);
  text(g,'Σ_t',1090,265,39,P.bg);
  text(g,'1/σ',1205,265,38,P.bg);
  text(g,'S_it(R_i − μ) ]',1445,265,38,P.bg);
  g.line([865,282,mix(865,965,length),mix(282,245,length)],P.coral,6,length,false,true);
  g.line([1160,282,mix(1160,1250,sigma),mix(282,245,sigma)],P.coral,6,sigma,false,true);
  g.line([258,326,1662,326],P.axis,1);
  text(g,'Dr. GRPO',330,398,35,P.bg,compare);
  text(g,'J = E [ (1/G) Σ_i',645,398,37,P.bg,compare);
  text(g,'1/L_max',925,398,37,P.bg,compare);
  text(g,'Σ_t',1090,398,39,P.bg,compare);
  text(g,'S_it(R_i − μ) ]',1445,398,38,P.bg,compare);
  bracket(g,850,1000,446,10,P.blue,budget);
  text(g,'固定生成预算',925,487,23,P.bg,budget);
  bracket(g,1375,1525,446,10,P.green,mean);
  anchor(g,'保留去均 · Keep Mean Centering',1450,487,mean,P.bg);
  text(g,'S_it(A) = min( r_it A, clip(r_it, 1−ε, 1+ε) A )',779,562,27,P.bg,compare);
  text(g,'r_it = πθ / πold',1436,562,27,P.bg,compare);
  g.line([258,617,1662,617],P.axis,1);
  anchor(g,'无偏回归 · Dr. GRPO Fix',474,689,compare,P.bg);
  text(g,'在线采样点 · 未触发截断',987,689,30,P.bg,online);
  g.path([[1449,687],[1467,705],[1512,654]],P.green,7,online,true);
  text(g,'Liu et al., 2025',1620,771,20,P.bg,1,'source');
};
