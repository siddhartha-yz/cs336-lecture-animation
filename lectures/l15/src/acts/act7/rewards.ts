import {Stage, Clock, P, on, between, anchors, mix, math, trace, type Point} from './geometry';

const peak = .60, left = 322, width = 1280, floor = 717;
const gold = (u: number) => .095 + .53 * (u <= peak
  ? 1 - ((u - peak) / peak) ** 2 : 1 - .90 * ((u - peak) / (1 - peak)) ** 2);
const proxy = (u: number) => .095 + 1.9*u - 1.62*u*u + .58*u*u*u;
const map = (u:number, v:number):Point => [left+u*width, floor-421*v];

function rewardAxes(g: Stage) {
  g.text('奖励分数',left,205,28,'anchor');
  for(const [x,label,color] of [[820,'Proxy RM',P.coral],[1155,'Gold RM',P.green]] as const){
    g.line([x-104,205,x-53,205],color,5);
    g.text(label,x+47,205,30,'anchor');
  }
  g.line([left,250,left,floor],P.gloss,2,1,false,true);
  g.line([left,floor,1644,floor],P.gloss,2,1,true,true);
  g.tex('\\sqrt{\\operatorname{KL}(\\pi \\parallel \\pi_{\\text{ref}})}', 1475, 764, 30, 'formula', {color: P.white});
}

function rewardCurves(g: Stage, p: number, h: number, shade: number) {
  trace(g,u=>map(u,proxy(u)),P.coral,p,1,5);
  trace(g,u=>map(u,gold(u)),P.green,h,1,5);
  // Vertical slices compare two rewards at the same policy distance.
  for(let i=0;i<26;i++){
    const u=mix(peak,1,i/25), a=shade*Math.min(1,Math.max(0,(Math.min(p,h)-u)*24));
    g.line([...map(u,gold(u)),...map(u,proxy(u))],P.coral,5,.27*a);
  }
}
export function divergence(g: Stage,b: Clock) {
  anchors(g,b,[['open','代理狂飙 · Proxy RM Rises'],['gold','真实坠落 · Gold RM Drops'],['drop','过度优化 · Reward Overoptimization']]);
  rewardAxes(g);
  const early=.21+.12*between(b,'votes','pressure')+.1*between(b,'axes','diverge');
  const u=early+.13*between(b,'move','gold')+(peak-.56)*between(b,'gold','peak')+
    (1-peak)*on(b,'drop',65);
  rewardCurves(g,u,u,on(b,'peak'));
  const [x,py]=map(u,proxy(u)), [hx,hy]=map(u,gold(u));
  g.line([x,py,x,floor],P.coral,1.5,.7,false,false,true);
  g.dot(x,py,9,P.coral,1,true);
  g.dot(hx,hy,9,P.green,1,true);
  // Early in the shot, accumulate preference votes without implying a measured sample count.
  const votes=on(b,'votes')*(1-on(b,'study'));
  for(let i=0;i<5;i++){
    const y=402+i*17, x=1138+i*50;
    g.line([x,y,x,y+38],i%2?P.coral:P.green,4,votes,true);
  }
  g.text('偏好反馈',1240,565,28,'anchor',{a:votes});
  g.text('Gao, Schulman & Hilton (2022)',322,826,23,'source',{align:'left',a:on(b,'study')});
}

export function brake(g: Stage,b: Clock) {
  anchors(g,b,[['open','古德哈特 · Goodhart Divergence'],['regularizer','机械刹车 · KL Regularizer Brake'],['stop','峰顶停步 · Stop Near Gold Peak']]);
  rewardAxes(g);
  rewardCurves(g,1,1,1);
  const [px,py]=map(peak,gold(peak));
  const rise=on(b,'regularizer',95), cost=between(b,'cost','brake'), stop=between(b,'brake','peak');
  const u=.26+.58*between(b,'sample','weird')+.06*cost-.30*stop;
  const [x,y]=map(u,gold(u));
  g.line([px,floor,px,mix(floor,py-37,rise)],P.gold,5,rise);
  g.line([px-24,py-37,px+24,py-37],P.gold,5,rise);
  g.line([x,y,x,floor],P.white,1.5,1,false,false,true);
  g.dot(x,y,14,P.white,1,true);
  g.dot(x,y,10,P.green);
  g.tex('\\beta\\operatorname{KL}(\\pi \\parallel \\pi_{\\text{ref}})', 658, 324, 38, 'formula', {color: P.white, a: rise});
  // A spring spans the actual overshoot. It compresses into the stop as the cursor returns.
  const tension=on(b,'cost')*(1-stop);
  const coil:Point[]=[];
  for(let j=0;j<=64;j++) coil.push([mix(px,x,j/64),648+15*Math.sin(12*Math.PI*j/64)]);
  g.path(coil,P.gold,3,tension);
  const weird=on(b,'weird',58);
  g.text('自然措辞',469,784,24,'anchor',{a:1-.82*weird});
  g.text('请比较这两种回答。',469,841,27,'sample',{a:1-.82*weird});
  const warning=weird*(1-.82*stop);
  g.text('代理高分区 · 怪异措辞',1140,784,24,'anchor',{a:warning});
  g.text('当然！当然！当然！',1140,841,27,'sample',{a:warning});
  g.text('黄金奖励峰值',767,841,26,'anchor',{a:stop});
}

const modes=Array.from({length:35},(_,i)=>{
  const hill=(c:number,s:number)=>Math.exp(-.5*((i-c)/s)**2);
  return .02+.62*hill(5,2)+.9*hill(16,3.3)+.71*hill(28,2.4);
});
const total=modes.reduce((s,v)=>s+v,0);
const probs=modes.map(v=>v/total);
const entropy=(values:number[])=>-values.reduce((h,p)=>h+(p>0?p*Math.log(p):0),0);
const initialH=entropy(probs);

export function diversity(g:Stage,b:Clock) {
  anchors(g,b,[['open','香农熵 · Policy Entropy H(π)'],['point','模式坍缩 · Mode Collapse'],['safest','单点归零 · Zero-Entropy Spike']]);
  const preview=between(b,'point','zero'), squeeze=between(b,'concentrate','safest');
  const collapse=.24*preview+.76*squeeze;
  const post=probs.map((p,i)=>p*(1-collapse)+(i===16?collapse:0));
  g.glass([370,173,1180,105],P.blue,.66);
  g.tex('H(\\pi) = -\\sum_{y} \\pi(y \\mid x) \\log \\pi(y \\mid x)', 960, 226, 36, 'formula', {color: P.white});
  g.text('预训练 / SFT',544,333,31,'anchor');
  g.text('RLHF',1370,333,34,'anchor');
  for(const [i,x,data,color] of [[0,213,probs,P.cyan],[1,1046,post,P.coral]] as const) {
    const mid=x+322, h=i?entropy(post)/initialH:1;
    // Entropy is calculated from the very same normalized masses as the skyline.
    g.line([mid-116,393,mid+116,393],P.axis,4);
    g.line([mid-116,393,mid-116+232*h,393],color,6);
    g.dot(mid-116+232*h,393,8,P.white);
    const y0=717, step=18.4;
    g.line([x-11,y0+3,x+35*step+9,y0+3],P.white,2,1,false,true);
    // Square-root probability scale keeps minority responses visible as their mass drains.
    data.forEach((p,j)=>{
      const height=275*Math.sqrt(p), bx=x+j*step;
      g.data([bx,y0-height,13,height],color,1);
    });
    g.tex('\\sqrt{\\pi(y \\mid x)}', x + 76, 475, 25, 'formula', {color: P.white});
    g.text(i?'优化后的回答':'固定提示的回答',mid,772,26,'sample');
  }
  g.line([895,616,1011,616],P.gold,3,1,true);
  g.tex('H(\\pi) \\to 0', 1510, 474, 31, 'formula', {color: P.white, a: on(b, 'zero')});
  g.text('独立于代理作弊的坍缩',960,845,29,'anchor',{a:on(b,'independent')});
}
