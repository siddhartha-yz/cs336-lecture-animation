import {Clock, Stage, P, anchor, cell, cross, label, mix, on, ring, tile, wire, type Point} from './ink';

export function exciseCritic(g: Stage, b: Clock) {
  const cut = on(b,'excise',76), variance = on(b,'variance'), baseline = on(b,'expected');
  const measured = on(b,'observed',32), advantage = on(b,'gap',38);
  anchor(g,'切除评论家 · Drop Value Network',544,179,P.purple);
  anchor(g,'预期对比 · Expected 5 vs. Got 6',1350,179,P.lightCyan);
  g.glass([232,235,624,400],P.blue);
  cell(g,'PPO',344,325,132,76,P.blue);
  g.glass([744-68,325-38,136,76],P.green);
  g.tex('\\pi_\\theta', 744, 325, 38, 'formula', {color: P.white});
  wire(g,[[411,325],[675,325]],P.cyan,on(b,'policy',86));
  g.dot(539,325,8,P.white);
  g.line([539,325,539,mix(438,373,cut)],P.purple,4);
  const cy = mix(493,555,cut), opacity = mix(1,.28,cut);
  g.glass([365,cy-49,348,98],P.purple,opacity);
  g.tex('V(q)', 613, cy, 36, 'formula', {color: P.purple, a: opacity});
  // A miniature critic with two weight layers is removed as a unit.
  for (const dy of [-23,0,23]) for (const out of [-15,15]) {
    g.line([413,cy+dy,486,cy+out],P.purple,2,opacity);
  }
  for (const dy of [-23,0,23]) tile(g,413,cy+dy,10,10,P.purple,opacity);
  for (const dy of [-15,15]) tile(g,486,cy+dy,12,12,P.purple,opacity);

  const snip = on(b,'scalpel',53), x = mix(490,533,snip), y = 402;
  const opening = mix(18,2,cut);
  for (const sign of [-1,1]) {
    ring(g,x-60,y+sign*(opening+5),12,P.gold,snip,3);
    g.line([x-49,y+sign*opening,x+42,y-sign*opening],P.gold,4,snip);
  }
  g.dot(x,y,4,P.white,snip);
  label(g,'REINFORCE',394,718,28,P.gloss,variance);
  const noisy: Point[] = [0,8,-23,29,-35,18,-27,32,-9,4].map((d,i)=>[500+i*20,718+d]);
  g.path(noisy,P.coral,3,variance,true);
  label(g,'高方差',777,718,24,P.coral,variance);

  const left=1060, unit=80, axisY=450;
  g.glass([973,235,702,400],P.blue);
  g.line([left-20,axisY,left+7*unit,axisY],P.gloss,3);
  for(let i=0;i<=7;i++) g.line([left+i*unit,axisY-9,left+i*unit,axisY+11],P.gloss,2);
  const x5=left+5*unit, x6=x5+unit;
  label(g,'预期',x5,309,24,P.lightCyan,baseline);
  label(g,'5',x5,365,62,P.lightCyan,baseline,'number');
  g.line([x5,406,x5,axisY],P.lightCyan,3,baseline);
  g.dot(x5,axisY,8,P.lightCyan,baseline);
  label(g,'实测',x6,574,24,P.gold,measured);
  label(g,'6',x6,525,56,P.gold,measured,'number');
  g.line([x6,axisY,x6,481],P.gold,3,measured);
  g.dot(x6,axisY,8,P.gold,measured);
  tile(g,mix(x5,(x5+x6)/2,advantage),axisY,Math.max(.1,unit*advantage),9,P.green,advantage);
  label(g,'6 − 5 = +1',1234,536,43,P.green,advantage);
  anchor(g,'优势差值 · Advantage +1',1350,718,P.green,advantage);
}

export function peerFan(g: Stage, b: Clock) {
  const score=on(b,'score'), fan=on(b,'empirical',110), mean=on(b,'mean',54);
  anchor(g,'同题多采 · Sample 10 Peers',954,151,P.lightCyan);
  cell(g,'q',954,236,146,77,P.blue,46);
  const heights=[99,163,90,204,137,184,112,215,157,129];
  const bottom=664, average=heights.reduce((s,h)=>s+h,0)/heights.length;
  const targetX=388, targetY=bottom-245;
  const target: Point[]=[[954,275],[954,316],[targetX,363],[targetX,targetY-12]];
  wire(g,target,P.gold,on(b,'score',108));
  tile(g,targetX,(targetY+bottom)/2,58,bottom-targetY,P.gold);
  label(g,'Score = 5',targetX-20,731,34,P.gold,score);
  heights.forEach((h,i)=>{
    const x=604+104*i, top=bottom-h;
    const path:Point[]=[[954,316],[x,383],[x,top-10]];
    const sampled=on(b,'ten',72,i*2);
    wire(g,path,P.cyan,sampled,mix(.22,1,fan));
    const extent=h*mix(.12,1,sampled);
    tile(g,x,bottom-extent/2,39,extent,P.cyan,mix(.35,1,fan));
  });
  g.line([286,bottom+1,1657,bottom+1],P.axis,2);
  const y=bottom-average;
  g.line([304,y,mix(304,1656,mean),y],P.white,2,mean,false,true,true);
  g.tex('\\mu', 1699, y, 36, 'formula', {color: P.white, a: mean});
  g.path([[310,targetY],[289,targetY],[289,y],[310,y]],P.green,4,on(b,'advantage'),true);
  anchor(g,'组内均线 · Group Mean μ',864,733,P.lightCyan,mean);
  anchor(g,'实证基线 · Empirical Baseline',1421,733,P.green,on(b,'advantage'));
}

export function promptGroups(g: Stage, b: Clock) {
  anchor(g,'按题分组 · Group by Prompt',960,145,P.lightCyan);
  const centers=[478,960,1442], groups=on(b,'group'), pooling=on(b,'pool');
  for(let i=0;i<3;i++){
    const cx=centers[i];
    g.glass([cx-73,232-37.5,146,75],P.blue);
    g.tex(['q_1','q_2','q_3'][i], cx, 232, 38, 'formula', {color: P.white});
    g.glass([cx-200,307,400,282],P.cyan,mix(.64,1,groups));
    const labels=['o_1','o_2','\\dots','o_G'];
    labels.forEach((name,j)=>{
      const x=cx+(j-1.5)*90;
      const h=21+(i*3+j*2)%5*9, sampled=on(b,'sample',70,j*6);
      if(j===2){g.tex(name, x, 442, 32, 'formula', {color: P.gloss});return;}
      wire(g,[[cx,270],[cx,287],[x,318],[x,370]],P.blue,sampled);
      for(let k=0;k<3;k++) tile(g,x,387+k*(h/2),45,11,P.cyan,mix(.30,1,sampled));
      g.tex(name, x, 495, 26, 'formula', {color: P.white});
    });
    g.tex('R_1 \\; \\dots \\; R_G', cx, 548, 27, 'formula', {color: P.gold, a: on(b, 'rewards')});
  }
  for(let i=0;i<2;i++){
    const x=(centers[i]+centers[i+1])/2;
    g.line([x-31,446,x+31,446],P.gloss,2,pooling,false,false,true);
    cross(g,x,446,14,pooling);
  }
  anchor(g,'拒绝混均 · No Cross-Prompt Pool',475,657,P.coral,pooling);
  anchor(g,'组内求均 · Outer Group Average',1275,657,P.gold,on(b,'average'));
  label(g,'DeepSeekMath   Eq. 3',486,745,27,P.gloss);
  g.tex('\\frac{1}{G}\\sum_i \\frac{1}{L_i}\\sum_t', 1275, 745, 34, 'formula', {color: P.white, a: on(b, 'average'), write: on(b, 'average')});
}

