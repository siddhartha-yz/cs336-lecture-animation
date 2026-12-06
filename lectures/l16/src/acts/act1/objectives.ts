import {Stage, Clock, P, mix, ease, ink, on, span, anchor, tile, trace, pulse, type Point} from './ink';

export function checker(g: Stage, b: Clock) {
  const open = on(b, 'rlvr', 125), example = span(b, 'thinking', 'counterexample');
  const checked = on(b, 'counterexample'), chain = on(b, 'chains', 85);
  // The two speech balloons share an axis with the checker, but only the right branch closes a proof.
  g.glass([236, 314, 330, 286], P.cyan);
  ink(g, 'SFT + RLHF', 401, 365, 40, P.lightCyan);
  for (let i = 0; i < 2; i++) {
    const x = 306 + i * 42, y = 412 + i * 69;
    g.rect([x, y, 150, 42], P.lightCyan, 2, .85, true);
    g.path([[x+18,y+42],[x+18,y+52],[x+33,y+42]], P.lightCyan, 2);
    for (let j = 0; j < 3 - i; j++) tile(g,x+30+j*39,y+21,25,5,P.cyan);
  }
  ink(g, 'ChatGPT', 401, 659, 32, P.white, mix(.55,1,on(b,'chat')));
  // A common post-training rail forks into the dialogue milestone and the new verification wing.
  g.path([[401,314],[401,242],[572,242],[572,385]],P.cyan,2,.8,true);
  g.path([[1241,676],[1241,755],[1625,755],[1625,688]],P.green,2,.5+.5*checked,true);
  const edge = mix(653, 1664, open);
  g.line([570, 385, edge, 385], P.gold, 2, .86, false, true);
  g.dot(edge,385,5,P.gold);
  anchor(g,'可验证强化学习 · RLVR',880,220,36,.65+.35*open);
  anchor(g,'长思维链 · Long CoT',894,713,31,.55+.45*open,P.green);
  const nodes: Point[] = [[626,511],[722,551],[815,459],[922,518],[1022,444],[1127,510],[1241,495]];
  nodes.forEach(([x,y],i) => {
    const a = mix(.35,1,ease(open*3-i*.23));
    if(i) {
      const prev=nodes[i-1];
      g.line([...prev,x,y],P.green,3,a,false,true);
      pulse(g,prev,[x,y],b.frame-i*19,P.white,chain);
    }
    tile(g,x,y,19,19,P.green,a);
  });
  // Two jaws flank the path; the verdict appears downstream of the gate.
  for(const y of [440,550]) tile(g,1241,y,22,80,P.gold,.6+.4*open);
  ink(g,'验证器',1241,638,26,P.gold,open);
  g.line([1255,495,1332,495],P.green,3,.65+.35*example,true);
  g.glass([1357,425,299,139],P.green,.5+.5*example);
  g.path([[1455,495],[1488,525],[1556,455]],P.green,8,checked,true);
  anchor(g,'离散几何反例 · Erdős Counterexample',1512,643,22,.45+.55*example);
}

export function proxy(g: Stage, b: Clock) {
  const extension=mix(.23,1,span(b,'overopt','quality'));
  const brake=on(b,'regularize',142), barrier=on(b,'annotation',88);
  anchor(g,'代理过优化 · RM Overoptimization',689,183,37);
  g.line([297,239,297,684],P.axis,2,1,false,true);
  g.line([296,684,1320,684],P.axis,2,1,true,true);
  for(const y of [331,429,527,625]) g.line([304,y,1220,y],P.axis,1,.44,false,false,true);
  ink(g,'算力投入 / KL 漂移',850,743,29,P.gloss);
  // More regularization pushes the turnover right. Both versions eventually fall.
  const x=(u:number)=>310+910*u;
  const rm=(u:number):Point=>[x(u),616-300*u-49*u*u];
  const quality=(u:number,shift:number):Point=>{
    const lag=u-.18*shift*Math.sin(Math.PI*u);
    return [x(u),619-235*Math.sin(Math.PI*lag)+48*lag];
  };
  trace(g,u=>quality(u,0),extension,P.axis,.55*brake,2,false);
  trace(g,rm,extension,P.purple);
  trace(g,u=>quality(u,brake),extension,P.green);
  ink(g,'代理分数',412,285,25,P.purple);
  ink(g,'真实质量',589,285,25,P.green);
  const wallX=mix(1388,1301,barrier);
  for(let r=0;r<8;r++) for(let c=0;c<2;c++)
    tile(g,wallX+36*c+(r%2)*13,324+r*44,32,38,P.coral,.34+.66*barrier);
  anchor(g,'标注瓶颈 · Annotation Bottleneck',1490,217,22,.65+.35*barrier);
  anchor(g,'正则极限 · KL Only Delays',1505,694,22,.55+.45*brake);
  g.path([[1596,590],[1688,590],[1688,754],[1338,754],[1338,671]],P.blue,1.8,.55+.45*brake,true);
  g.line([1410,578,1624,578],P.blue,4,.8);
  tile(g,mix(1422,1608,brake),578,21,44,P.lightCyan);
}

export function endpoint(g: Stage, b: Clock) {
  const win=on(b,'win'), push=span(b,'compute','improves'), course=on(b,'algorithms',72);
  const upper=342, lower=568;
  anchor(g,'搜索视角 · Search vs. Learning',715,185,36);
  g.glass([247,249,920,187],P.purple,.72);
  g.glass([247,469,920,205],P.green,.9);
  ink(g,'RLHF',349,upper,32,P.white);
  // With a fuzzy target the optimizer can move away even as its proxy improves.
  g.path([[447,upper],[628,upper],[730,334],[863,294]],P.purple,4,1,true);
  g.line([823,306,866,293],P.purple,4,1,true);
  for(let i=0;i<19;i++) {
    const q=i*2.4;
    g.dot(978+Math.cos(q)*(29+i*2.6),upper+Math.sin(q)*(12+i*1.7),16+(i%4)*3,P.purple,.12,true);
  }
  const bx=280, by=495, pitch=23;
  for(let i=0;i<6;i++){
    g.line([bx,by+i*pitch,bx+5*pitch,by+i*pitch],P.gloss,1.4);
    g.line([bx+i*pitch,by,bx+i*pitch,by+5*pitch],P.gloss,1.4);
  }
  [[1,1],[2,1],[3,2],[4,3],[2,2],[1,3],[3,3]].forEach(([x,y],i)=>{
    g.dot(bx+x*pitch,by+y*pitch,9,i<4?P.white:P.blue,1,true);
  });
  ink(g,'AlphaGo',338,643,23);
  const xEnd=mix(613,977,push);
  g.line([446,lower,995,lower],P.green,1,.55);
  g.line([446,lower,xEnd,lower],P.green,5,1,true,true);
  g.rect([1004,526,96,84],P.green,2,.8,true);
  g.path([[1022,570],[1042,586],[1082,547]],P.green,5,win,true);
  anchor(g,'明确胜负 · Exact Win-Loss',744,745,31);
  g.path([[1094,676],[1094,751],[1217,751],[1217,380],[1250,380]],P.green,1.8,.55+.45*course,true);
  anchor(g,'课程两翼 · Algorithms & Reports',1451,252,22,.6+.4*course);
  g.glass([1265,331,373,100],P.cyan,.52+.48*course);
  ink(g,'核心算法',1451,381,35,P.white,.56+.44*course);
  g.line([1451,450,1451,529],P.gold,3,1,true);
  pulse(g,[1451,451],[1451,523],b.frame,P.gold,course);
  const report=on(b,'reports',20);
  g.glass([1265,551,373,100],P.gold,.51+.49*report);
  ink(g,'开源模型报告',1451,601,33,P.white,.55+.45*report);
}
