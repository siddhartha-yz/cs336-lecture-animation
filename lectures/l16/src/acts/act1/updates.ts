import {Stage, Clock, P, mix, ease, on, span, ink, anchor, tile, pulse} from './ink';

export function reinforce(g: Stage, b: Clock) {
  const identity=on(b,'identity',100), weight=on(b,'reward',85);
  const sample=on(b,'sample',110), pos=on(b,'positive'), neg=on(b,'negative');
  anchor(g,'核心恒等式 · REINFORCE Identity',960,186,36);
  g.path([[323,492],[323,408],[266,408],[266,377]],P.blue,2,.72,true);
  g.glass([242,248,1436,128],P.blue,.75+.25*identity);
  // Position the parameter / distribution subscripts below their own operators.
  const base=310, sub=331;
  const term=(s:string,x:number)=>ink(g,s,x,base,51);
  const index=(s:string,x:number)=>ink(g,s,x,sub,26,P.lightCyan);
  term('∇',475); index('θ',504); term('E',544); index('π',570);
  term('[R]',642); term('=',751); term('E',836); index('π',860);
  term('[',907); ink(g,'R',960,base,52,P.gold,.7+.3*weight);
  term('·',1016); term('∇',1073); index('θ',1100); term('log',1176);
  term('π',1266); index('θ',1292); term('(y | x)]',1400);
  g.line([935,351,985,351],P.gold,3,weight);
  g.glass([244,493,201,106],P.cyan);
  ink(g,'πθ',344,546,48,P.lightCyan);
  const ys=[469,622];
  for (let i=0;i<2;i++) {
    const y=ys[i], col=i?P.coral:P.green, sign=i?neg:pos;
    g.path([[445,546],[500,546],[556,y],[605,y]],P.cyan,2,.87,true);
    pulse(g,[500,546],[556,y],b.frame-29*i,P.white,sample);
    for(let j=0;j<6;j++) tile(g,640+j*43,y,31,32,col,.55+.45*sample);
    g.line([902,y,982,y],col,3,.9,true);
    g.glass([1006,y-31,159,62],col,.72+.28*sign);
    ink(g,i?'R < 0':'R > 0',1086,y,28,col);
    g.line([1188,y,1293,y],col,2,1,true);
    // Same score gradient, opposite displacement in log probability.
    const endY=y+(i?1:-1)*mix(20,63,sign);
    g.line([1340,y,1540,y],P.axis,2);
    g.line([1450,y,1450,endY],col,5,1,true,true);
    tile(g,1510,endY,38,8,col);
  }
  g.path([[1286,623],[1286,781],[1598,781],[1598,620]],P.green,1.8,.58+.42*weight,true);
  anchor(g,'正负加权 · Signed Weight R',1086,748,22,.7+.3*weight);
  anchor(g,'加权微调 · Weighted SFT',1472,748,22,.6+.4*on(b,'sft'));
}

export function reuse(g: Stage, b: Clock) {
  const wait=span(b,'fresh','expensive'), reuse=span(b,'reuse','updates');
  const gym=on(b,'walking',54), dota=on(b,'five',39);
  const start=532, stride=260;
  anchor(g,'采样代价 · Sampling Bottleneck',710,182,36);
  g.glass([241,262,226,98],P.coral,.75);
  g.glass([241,468,226,98],P.green,.79);
  ink(g,'纯同策略',354,310,35);
  ink(g,'TRPO / PPO',354,516,35,P.lightCyan);
  g.line([start,367,1626,367],P.axis,2,1,true);
  g.line([start,573,1626,573],P.axis,2,1,true);
  for(let i=0;i<4;i++) {
    const x=start+i*stride;
    g.rect([x,277,182,66],P.coral,1.5,1,true);
    const fill=ease(4*wait-i);
    g.data([x+4,281,mix(6,174,fill),58],P.coral,.85);
    tile(g,x+217,310,39,66,P.green,.5+.5*fill);
  }
  g.data([start,482,182,66],P.coral);
  // One saved rollout fans into four optimizer steps on the lower clock.
  const busY=441;
  g.line([start+91,480,start+91,busY],P.lightCyan,2);
  g.line([start+91,busY,1471,busY],P.lightCyan,2);
  for(let i=0;i<4;i++) {
    const x=821+216*i, a=.48+.52*ease(4*reuse-i);
    g.line([x,busY,x,472],P.lightCyan,2,a,true);
    tile(g,x,515,114,66,P.green,a);
    ink(g,String(i+1),x,515,33,P.bg,a,'number');
    pulse(g,[x,busY],[x,471],b.frame-i*24,P.gold,reuse);
  }
  anchor(g,'轨迹复用 · Rollout Reuse',452,616,27,.7+.3*reuse);
  anchor(g,'强化主战机 · PPO Workhorse',757,743,25,.65+.35*on(b,'workhorse'));
  g.glass([1020,670,260,112],P.blue,.55+.45*gym);
  // An articulated walker and a five-member arena squad use separate emblems.
  const gait=Math.sin(b.frame/28)*gym;
  const hip=1067;
  g.dot(hip+4,694,8,P.lightCyan,.8);
  g.line([hip+3,704,hip,728],P.lightCyan,3);
  for(const s of [-1,1]) g.path([[hip,728],[hip+s*(10+5*gait),741],[hip+s*(15+8*gait),754]],P.lightCyan,3);
  ink(g,'Gym',1180,711,27); ink(g,'步行控制',1180,746,22);
  g.glass([1307,670,320,112],P.gold,.5+.5*dota);
  for(let i=0;i<5;i++) {
    const t=i*Math.PI*2/5-Math.PI/2;
    tile(g,1363+22*Math.cos(t),726+22*Math.sin(t),11,11,P.gold,.65+.35*dota);
  }
  ink(g,'Dota 2',1495,706,26);
  ink(g,'OpenAI Five',1495,746,23);
}
