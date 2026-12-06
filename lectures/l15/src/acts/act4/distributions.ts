import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {headings, math, section, trace} from './drawing';

const left = 307, right = 1595, floor = 716;
const gaussian = (x: number, mu: number, sd: number) => Math.exp(-.5*((x-mu)/sd)**2)/sd;
const modes = [.18, .46, .77];
const widths = [.065, .096, .06];
const prior = [.23, .46, .31];
const density = (x: number, weights: number[]) =>
  modes.reduce((sum, mode, i) => sum + weights[i]*gaussian(x, mode, widths[i]), 0);
const px = (u: number) => mix(left, right, u);
const py = (d: number) => floor - 64*d;

function axes(g: Stage) {
  g.line([left, floor, right + 27, floor], P.white, 1.7, .9, true, true);
  g.line([left, floor, left, 237], P.white, 1.7, .9, true, true);
  for (let i = 1; i <= 10; i++) {
    const x = px(i/10);
    g.line([x, floor + 2, x, floor + 12], P.white, 1.4);
  }
  math(g, 'y | x', right, 764, 28);
}

export function imitate(g: Stage, b: Clock) {
  headings(g, b, [
    ['model','预训练与微调皆属生成建模','Generative Modeling Paradigm'],
    ['fit','忠实拟合条件文本分布','Fit Reference Distribution'],
    ['diversity','天然保留语料的多峰多样','Preserves Natural Diversity'],
  ], P.cyan);
  section(g, 359, 243, '参考数据分布', P.cyan);
  math(g, 'p', 591, 244, 35);
  math(g, 'data', 620, 258, 20);
  math(g, '(y | x)', 691, 244, 30);
  const model = b.fade('model'), samples = b.fade('samples', 2.4);
  const fit = b.fade('fit', 2.7), diversity = b.fade('diversity', 1.2);
  section(g, 1030, 243, '模型分布   Pretraining & SFT', P.green, model);
  axes(g);
  // Equal-width strips carry the reference probability density. All peaks share a scale.
  for (let i = 0; i < 81; i++) {
    const u = (i+.5)/81, d = density(u, prior);
    const h = 64*d;
    g.line([px(u), floor-2, px(u), floor-2-h], P.cyan, 10, .12+.22*samples, false, true);
  }
  g.path(trace(u => [px(u), py(density(u,prior))]), P.cyan, 4, 1, true);
  const curve = (u: number) => mix(gaussian(u,.51,.23), density(u,prior), fit);
  g.path(trace(u => [px(u), py(curve(u))]), P.green, 3, model, true, true);
  const read = b.fade('threshold', 6.5);
  const x = mix(.035,.958,read), y = py(density(x,prior));
  const scan = b.fade('threshold')*(1-model);
  g.line([px(x), floor, px(x), y], P.gold, 2, scan);
  g.dot(px(x),y,7,P.gold,scan);
  modes.forEach(mu => g.dot(px(mu),py(density(mu,prior)),7,P.gold,diversity));
  g.tex('p(y \\mid x)', 395, 331, 33, 'formula', {color: P.white});
}

export function optimize(g: Stage, b: Clock) {
  headings(g,b,[
    ['start','告别模仿分布，转向追求高奖励','From Fitting to Maximizing'],
    ['policy','策略概率追逐标量奖励','Policy Chases Reward r(x, y)'],
    ['free','可以偏离原始分布形状','Mimicking the Distribution Is Optional'],
  ],P.gold);
  axes(g);
  const reward = b.fade('reward',1.1), policy = b.fade('policy');
  section(g,359,243,'策略   π(y | x)',P.cyan);
  section(g,1030,243,'奖励   r(x, y)',P.gold,reward);
  // Exponential tilting on a common reply grid preserves mass as reward attracts probability.
  const r = (u: number) => .16 + .07*Math.sin(11*u) + .67*Math.exp(-((u-.77)**2)/.012)
    + .21*Math.exp(-((u-.28)**2)/.008);
  const tilt = b.fade('chase',3.0)*.52;
  const grid = trace(u => [u, density(u,prior)*Math.exp(tilt*r(u))],1,160);
  const normalize = grid.reduce((s,[,d],i) => s + d*(i===0||i===160?.5:1),0)/160;
  // The unnormalised Gaussian above omits the common 1/sqrt(2π) factor.
  const pts = grid.map(([u,d]):[number,number] => [px(u),py(d*Math.sqrt(2*Math.PI)/normalize)]);
  for (let i=2; i<pts.length; i+=3) {
    const [x,y]=pts[i];
    g.line([x,floor-2,x,y],P.cyan,12,.22,false,true);
  }
  g.path(trace(u => [px(u),py(density(u,prior))]),P.white,1.5,.40*policy,true,true);
  g.path(pts,P.cyan,4,1,true);
  g.path(trace(u => [px(u),565-285*r(u)]),P.gold,4,reward,true);
  g.tex('\\max\\; \\mathbb{E}_\\pi[r(x, y)]', 602, 327, 36, 'formula', {color: P.white, a: b.fade('objective'), write: b.fade('objective')});
  const tag=(x:number,value:string,a:number) => {
    g.glass([x,788,440,64],P.gold,a);
    math(g,value,x+220,820,26,a);
  };
  tag(480,'Product engagement',b.fade('engagement'));
  tag(1000,'Solving math problems',b.fade('math'));
}

const slots = [414, 692, 970, 1248, 1526];
const labels = ['y_1','y_2','y_3','y^\\star','y_5'];
const scores = [.45,.66,.34,1,.57];
const dispersed = [.16,.23,.19,.25,.17];
function candidates(g:Stage, prob:number[], rewards:number[], reveal:number, focus:number, collapse:number) {
  const bottom=724;
  g.line([287,bottom,1637,bottom],P.white,1.8,.95,false,true);
  g.line([287,bottom,287,242],P.white,1.8,.9,true,true);
  slots.forEach((x,i)=>{
    const rh=295*rewards[i], ph=420*prob[i], top=bottom-rh;
    g.data([x-55,top,35,rh],P.gold,.18+.69*reveal);
    const w=i===3?mix(42,12,collapse):42;
    g.data([x+24-w/2,bottom-ph,w,ph],P.cyan,ph>0?.85:0);
    if(i===3) {
      // Overlay the gold needle continuously while retaining the cyan probability layer.
      g.data([x+24-w/2,bottom-ph,w,ph],P.gold,.90*collapse);
      g.dot(x-37.5,top-15,6,P.gold,focus);
    }
    g.tex(labels[i], x, 763, 32, 'formula', {color: P.white});
  });
  section(g,382,237,'奖励   r(x, y)',P.gold);
  section(g,1174,237,'概率   π(y | x)',P.cyan);
}

export function question(g: Stage,b:Clock) {
  headings(g,b,[
    ['start','无惩罚纯最大化期望奖励','Unregularized Max E[r(x, y)]'],
    ['champion','存在唯一最高分冠军回答','Unique Highest-Reward y★'],
    ['question','最优策略分布会成何模样？','What Shape Does Optimal π Take?'],
  ],P.gold);
  const champion=b.fade('champion');
  candidates(g,dispersed,scores,b.fade('rewards'),champion,0);
  g.tex('x', 382, 326, 38, 'formula', {color: P.white, a: b.fade('fixed')});
  const raw=b.fade('raw'), sum=b.fade('sum');
  g.tex('\\max_{\\pi}', 550, 332, 38, 'formula', {color: P.white, a: raw});
  g.tex('\\sum_{y} \\pi(y \\mid x)\\, r(x, y)', 830, 332, 38, 'formula', {color: P.white, a: sum, write: sum});
  g.text('?',1544,339,78,'question',{font:'math',color:P.gold,a:b.fade('question')});
  // The shared compositor freezes this pose and places the sole timer at (960, 831).
}

export function pointMass(g:Stage,b:Clock) {
  headings(g,b,[
    ['collapse','全部概率坍缩至唯一单点','Collapses to Point Mass π(y★) = 1'],
    ['zero','其余候选的概率全部归零','Zero Mass on All Other Replies'],
    ['warning','第 7 幕将重访模式坍缩','Foreshadows Mode Collapse'],
  ],P.gold);
  const c=b.fade('collapse',1.35), restore=b.fade('restore',1.1);
  const tied=b.fade('tie',1.0)*(1-restore), split=b.fade('split',1.15)*(1-restore);
  const probabilities=dispersed.map((p,i)=>mix(p,i===3?1:0,c) + (i===1?1:i===3?-1:0)*.42*split);
  const rewards=scores.map((r,i)=>i===1?mix(r,1,tied):r);
  candidates(g,probabilities,rewards,1,1-tied,c);
  g.tex('\\pi(y^\\star \\mid x) = 1.0', 749, 323, 44, 'formula', {color: P.white, a: b.fade('mass') * (1 - tied)});
  g.tex('r(y_2) = r(y^\\star)', 749, 323, 42, 'formula', {color: P.white, a: tied});
  const other=b.fade('zero')*(1-tied);
  g.tex('\\pi(y \\mid x) = 0 \\quad (y \\ne y^\\star)', 960, 834, 30, 'formula', {color: P.white, a: other * (1 - b.fade('warning'))});
  g.tex('\\pi(y_2 \\mid x) + \\pi(y^\\star \\mid x) = 1', 960, 834, 32, 'formula', {color: P.white, a: tied});
  section(g,593,834,'模式坍缩   →   Act 7',P.coral,b.fade('warning'));
}
