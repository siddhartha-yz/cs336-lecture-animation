import {Stage, Clock, P, mix, ease, on, span, ink, anchor, tile, pulse, lock, trace, type Point} from './ink';
import {texWithGloss} from '../../instruments';

export function policies(g: Stage, b: Clock) {
  const details=on(b,'details',90), jitter=on(b,'scores',60);
  const outer=on(b,'outer',94), snap=on(b,'snapshot',68), frozen=on(b,'frozen',47);
  anchor(g,'实现敏感 · 37 PPO Details',538,198,35);
  g.glass([237,270,602,365],P.orange,.73);
  // 5 rows of 7 cogs and a final pair, all with individually cut teeth.
  for(let i=0;i<37;i++) {
    const r=Math.floor(i/7), c=i%7;
    const x=309+c*75, y=316+r*53;
    const glow=.65+.35*details*(.5+.5*Math.sin(b.frame/32+i*1.7));
    const teeth:Point[]=Array.from({length:33},(_,j)=>{
      const theta=j*Math.PI/16+.07*Math.sin(b.frame/45+i)*jitter;
      const radius=j%4===0||j%4===3?14:19;
      return [x+radius*Math.cos(theta),y+radius*Math.sin(theta)];
    });
    g.path(teeth,P.orange,2.4,glow,true);
    g.dot(x,y,4.5,P.gold,glow);
  }
  ink(g,'Engstrom et al., 2020',532,687,23,P.gloss,1,'source');
  g.line([279,745,798,745],P.axis,1.5);
  trace(g,u=>[279+519*u,744-(8+21*jitter)*Math.sin(61*u+2*jitter*Math.sin(b.frame/24))*Math.sin(17*u)],
    1,P.orange,.95,2.6,false);

  // The buffer encloses the optimizer. Within it, only the sampling snapshot advances.
  g.glass([930,239,735,465],P.blue,.55+.45*outer);
  ink(g,'AlpacaFarm',1111,292,31);
  ink(g,'轨迹缓存',1498,292,26,P.lightCyan);
  g.rect([982,351,632,300],P.lightCyan,1.6,.64+.36*outer,true);
  const slider=mix(1092,1282,snap);
  g.line([1057,464,1309,464],P.cyan,3);
  tile(g,slider,464,43,44,P.cyan);
  g.tex('\\rho = \\frac{\\pi_\\theta}{\\pi_{\\text{old}}}', 1463, 465, 28, 'formula', {color: P.white});
  texWithGloss(g, '采样快照 · Snapshot', '\\pi_{\\text{old}}', 1191, 401, 22, {glossColor: P.white, texColor: P.lightCyan, texSize: 23});
  g.line([1057,589,1309,589],P.blue,3);
  lock(g,1092,584,P.blue,.74+.26*frozen);
  g.tex('\\operatorname{KL}(\\pi_\\theta \\parallel \\pi_{\\text{ref}})', 1463, 588, 28, 'formula', {color: P.white});
  texWithGloss(g, '冻结锚点 · Frozen', '\\pi_{\\text{ref}}', 1183, 530, 22, {glossColor: P.white, texColor: P.lightCyan, texSize: 23});
  g.path([[1584,704],[1584,745],[1012,745],[1012,722]],P.cyan,2,.5+.5*outer,true);
  pulse(g,[1553,745],[1035,745],b.frame,P.cyan,outer);
}

export function critic(g: Stage, b: Clock) {
  const buffer=on(b,'buffer',66), dual=on(b,'critic',64);
  const estimate=span(b,'predicts','advantages'), fit=on(b,'regresses',75);
  const kl=span(b,'token','multi');
  anchor(g,'逐词惩罚 · Token-Level KL',907,174,35);
  const first=386, pitch=190, tokenY=295;
  for(let i=0;i<7;i++) {
    const x=first+i*pitch;
    if(i<6) g.line([x+43,tokenY,x+pitch-46,tokenY],P.lightCyan,2.5,1,true);
    tile(g,x,tokenY,82,46,P.blue);
    const a=.26+.74*ease(7*kl-i);
    lock(g,x,237,P.gold,a);
    g.line([x,254,x,269],P.gold,2,a);
  }
  anchor(g,'评论家双职 · Critic Dual Role',960,406,31,.68+.32*dual);
  const boxes=[{x:475,title:'价值预测',detail:'V(s_t) \\to A_t'},{x:1445,title:'回报回归',detail:'V(s_t) \\leftarrow G_t'}];
  for(const {x,title,detail} of boxes) {
    g.glass([x-180,414,360,149],P.purple,.63+.37*dual);
    ink(g,title,x,458,32);
    g.tex(detail, x, 519, 32, 'formula', {color: P.purple, a: .72 + .28 * dual});
  }
  g.path([[475,413],[475,366],[737,366],[737,331]],P.purple,2.5,.63+.37*estimate,true);
  g.line([737,366,737,333],P.purple,2.5,1,true);
  g.line([1445,637,1445,580],P.purple,3,.6+.4*fit,true);
  pulse(g,[1445,632],[1445,579],b.frame,P.purple,fit);
  // Prefixes travel out of the left bank; realized return leaves the right bank.
  g.line([475,637,475,580],P.lightCyan,3,.66+.34*estimate,true);
  pulse(g,[475,632],[475,579],b.frame,P.lightCyan,estimate);
  texWithGloss(g, '前缀', 's_t', 594, 607, 24, {glossColor: P.lightCyan, texColor: P.lightCyan});
  texWithGloss(g, '回报', 'G_t', 1321, 607, 24, {glossColor: P.purple, texColor: P.purple});
  g.glass([250,647,1420,111],P.cyan,.65+.35*buffer);
  anchor(g,'经验缓存 · Experience Buffer',518,703,25);
  for(let r=0;r<3;r++) for(let c=0;c<12-r*2;c++)
    tile(g,866+61*c,680+23*r,43,13,c===11-r*2?P.gold:P.blue,.72+.28*buffer);
}

export function sampledKL(g: Stage, b: Clock) {
  const cut=on(b,'clamps',96), remove=on(b,'remove',82), applied=cut*(1-remove);
  const diverge=span(b,'blow','finicky'), individual=on(b,'negative',68);
  anchor(g,'采样对数差 · Sampled Log-Ratio d',740,191,34);
  g.glass([379,215,672,88],P.blue,.73);
  g.tex('d = \\log \\pi - \\log \\pi_{\\text{ref}}', 715, 261, 34, 'formula', {color: P.lightCyan});
  const zero=661, base=634, pitch=62;
  const heights=[28,54,91,139,191,235,207,141,87,43,22];
  g.line([264,base,1082,base],P.axis,2,1,true,true);
  g.line([zero,base+9,zero,339],P.gloss,1.8,.83,false,false,true);
  ink(g,'0',zero,674,24,P.gloss);
  ink(g,'d',1076,674,26,P.gloss);
  for(let i=0;i<heights.length;i++) {
    const d=i-4, x=zero+(d-.5)*pitch, negative=d<=0;
    const h=heights[i];
    // Outlines preserve the raw sample histogram while negative charges coalesce at 0.
    g.rect([x-23,base-h,46,h],negative?P.coral:P.blue,1.4,.46+.38*individual,true);
    const cx=negative?mix(x,zero,applied):x;
    const cy=negative?mix(base-h/2,base-9-(4-i)*19,applied):base-h/2;
    tile(g,cx,cy,negative?mix(46,18,applied):46,negative?mix(h,18,applied):h,
      negative?P.coral:P.cyan,.86);
  }
  const sy=mix(365,319,remove);
  for(const s of [-1,1]) {
    g.dot(zero+27*s,sy-20,9,P.gold,.7+.3*cut);
    g.path([[zero+27*s,sy-20],[zero,sy],[zero-19*s,sy+29]],P.gold,3,.7+.3*cut,true);
  }
  g.path([[zero,693],[zero,701],[462,701],[462,783],[908,783],[908,704]],P.gold,1.6,.57+.43*applied,true);
  anchor(g,'0 点截断 · Clamp max(d, 0)',692,746,30);
  anchor(g,'脆性补丁 · Fragile PPO Hack',1446,253,22);
  g.glass([1214,327,449,332],P.coral,.69+.31*remove);
  ink(g,'训练损失',1437,377,29);
  g.line([1260,601,1619,601],P.axis,2,1,true);
  g.line([1260,601,1260,418],P.axis,2);
  const at=(u:number):Point=>[1264+326*u,551+21*(1-Math.exp(-5*u))+5*Math.sin(12*u)
    -149*ease((u-.73)/.27)];
  trace(g,at,mix(.69,1,diverge),P.coral,1,4);
  ink(g,'局部稳定补丁 ≠ KL 定义',1441,724,25,P.gloss);
}

function trainingCurve(g:Stage,x:number,up:boolean,t:number) {
  const color=up?P.green:P.coral;
  ink(g,up?'任务奖励':'−KL',x+174,600,25,color);
  g.line([x,741,x+361,741],P.axis,1.6,1,true);
  g.line([x,741,x,633],P.axis,1.6);
  trace(g,u=>[x+343*u,up?718-75*u+3*Math.sin(10*u):645+68*u-3*Math.sin(9*u)],
    mix(.22,1,t),color);
}

export function returns(g: Stage, b: Clock) {
  const set=on(b,'one',53), cancel=span(b,'collapse','return');
  const reduced=on(b,'return',57);
  anchor(g,'广义优势 · GAE γ = λ = 1',640,169,32);
  g.glass([249,207,905,95],P.blue,.67);
  g.tex('\\delta_t = r_t + \\gamma V(s_{t+1}) - V(s_t)', 711, 255, 38, 'formula', {color: P.white});
  const preSet = Math.max(0, Math.min(1, 1 - set * 2.4));
  const postSet = Math.max(0, Math.min(1, (set - 0.52) * 2.2));
  g.tex('\\sum_l (\\gamma\\lambda)^l \\delta_{t+l}', 1442, 254, 34, 'formula', {color: P.lightCyan, a: preSet});
  g.tex('\\gamma = \\lambda = 1', 1442, 254, 36, 'formula', {color: P.gold, a: postSet});
  g.glass([246,323,1428,132],P.blue);
  // Adjacent columns are successive residuals. Keep the outer value and rewards;
  // only equal-and-opposite intermediate values meet at the cancellation point.
  const tokens=[
    {s:'-V(s_t)',x:376,c:P.lightCyan},{s:'+ r_t',x:551,c:P.green},
    {s:'+V(s_{t+1})',x:754,c:P.gold},{s:'-V(s_{t+1})',x:988,c:P.gold},
    {s:'+ r_{t+1}',x:1192,c:P.green},{s:'+ \\dots',x:1498,c:P.gloss},
  ];
  tokens.forEach(({s,x,c},i)=>{
    const inner=i===2||i===3;
    g.tex(s, inner ? mix(x, 872, cancel) : x, 389, 34, 'formula', {color: c, a: 1 - (inner ? cancel : reduced)});
  });
  g.line([809,388,936,388],P.gold,2,Math.sin(Math.PI*cancel));
  g.tex('G_t - V(s_t)', 956, 389, 44, 'formula', {color: P.green, a: reduced, write: reduced});
  anchor(g,'中间项对消 · Telescoping V(s)',946,513,29,.7+.3*cancel);
  trainingCurve(g,774,true,span(b,'healthy','climbs'));
  trainingCurve(g,1276,false,on(b,'kl',52));
  anchor(g,'训练态势 · Reward Up & -KL Down',472,674,22);
}
