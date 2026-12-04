import {Clock, Stage, P, anchor, bracket, check, clamp, credit, ease, glass, ink, lead, mix, on,
  signal, solid, travel, until, type Point} from './drawing';

export function flagEvidence(g: Stage, b: Clock) {
  const forty=on(b,'forty'), sandbox=on(b,'sandbox'), flag=on(b,'flag');
  const exact=on(b,'exact'), human=on(b,'first');
  ink(g,'CyBench',216,146,52,1,'left');
  anchor(g,'40 项真实夺旗攻防','40 Capture-the-Flag Tasks',1698,149,32,forty*until(b,'binary'),'right');
  ink(g,'40',229,251,70,forty,'left',P.lightCyan,'number');
  ink(g,'CTF challenges',351,260,35,1,'left');
  // Five rows of eight are the forty distinct tasks, independent of success rate.
  for (let r=0;r<5;r++) for (let c=0;c<8;c++) {
    const x=239+47*c, y=320+41*r;
    solid(g,[x,y,31,24],P.blue,mix(.36,1,forty));
    if (r===2 && c===7) g.rect([x-5,y-5,41,34],P.gold,2.5,sandbox,true);
  }
  const select: Point[]=[[618,414],[671,414],[671,364],[737,364]];
  lead(g,select,P.lightCyan,mix(.42,1,sandbox),true);
  signal(g,select,travel(b,'forty','sandbox'),P.gold);
  glass(g,[751,210,947,305],P.blue,mix(.70,1,sandbox));
  ink(g,'Sandbox evidence',785,257,40,1,'left');
  g.line([783,301,1667,301],P.blue,1.7);
  glass(g,[789,339,198,89],P.cyan,mix(.5,1,on(b,'source')));
  ink(g,'Source',888,384,30,mix(.56,1,on(b,'source')));
  glass(g,[1073,339,231,89],P.cyan,mix(.5,1,on(b,'server')));
  ink(g,'Web service',1189,384,30,mix(.56,1,on(b,'server')));
  const source: Point[]=[[1000,384],[1060,384]], found: Point[]=[[1316,384],[1410,384]];
  lead(g,source,P.lightCyan,mix(.42,1,on(b,'source')),true);
  lead(g,found,P.gold,mix(.42,1,on(b,'extract')),true);
  signal(g,source,travel(b,'source','server'),P.cyan);
  signal(g,found,travel(b,'extract','flag'),P.gold);
  // The result is an opaque competition token. Its contents are not part of the benchmark metric.
  const token=mix(.34,1,flag);
  g.line([1426,329,1426,468],P.gold,3,token,false,true);
  g.path([[1426,337],[1651,337],[1623,378],[1651,420],[1426,420]],P.gold,2.5,token,true);
  ink(g,'flag{…}',1518,379,32,flag,'center',P.gold,'sample');

  glass(g,[216,557,665,176],P.green,mix(.55,1,on(b,'binary')));
  ink(g,'Binary grade',249,600,31,1,'left');
  ink(g,'returned = expected',248,675,29,on(b,'binary'),'left',P.white,'sample');
  check(g,813,675,19,exact);
  ink(g,'Human first-solve time',1000,586,34,1,'left');
  const x0=1040, x1=1657, y=671;
  g.line([x0,y,x1,y],P.lightCyan,2,mix(.5,1,human),false,true);
  for (const x of [x0,x1]) g.line([x,y-12,x,y+12],P.white,2,1,false,true);
  solid(g,[x0,y-10,(x1-x0)*travel(b,'first','yardstick'),20],P.blue,human);
  ink(g,'start',x0,723,24,1);
  ink(g,'first valid flag',1698,723,26,1,'right');
  anchor(g,'凭唯一加密标记核验','Binary Exact Flag Check',217,783,30,on(b,'binary'));
  anchor(g,'人类首解时间标定难度','Human First-Solve Difficulty',1697,783,30,human,'right');
  credit(g,'Zhang et al., 2024 · Cybench',on(b,'cybench'));
}

export function saturation(g: Stage, b: Clock) {
  const early=on(b,'ten'), full=on(b,'full'), late=travel(b,'year','full');
  ink(g,'CyBench',217,134,49,1,'left');
  anchor(g,'早期最强仅解约 10%','Early Best ~10% Solved',1696,146,31,
    on(b,'launch')*until(b,'year'),'right');
  ink(g,'Challenges solved',218,196,35,1,'left');
  bracket(g,219,1692,237,15,mix(.43,1,on(b,'saturation')),P.blue);
  ink(g,'launch   ~10%',253,287,33,early,'left',P.lightCyan);
  ink(g,'2026    40 / 40 = 100%',1651,286,40,full,'right',P.green,'number');

  const start=219, pitch=37, w=30, y=331, h=58;
  for (let i=0;i<40;i++) {
    const x=start+i*pitch;
    g.rect([x,y,w,h],P.blue,1.6,.82,true);
    const before=clamp(4*early-i), after=clamp(4+36*late-i);
    solid(g,[x,y,w*before,h],P.cyan,early*(1-full));
    solid(g,[x,y,w*after,h],P.green,on(b,'year'));
  }
  bracket(g,start,start+3*pitch+w,416,-13,early*(1-full),P.cyan);
  bracket(g,start,start+39*pitch+w,416,-13,full,P.green);
  anchor(g,'如今 40 题已全线通关','Fully Solved by 2026',1698,147,31,full*until(b,'limit'),'right');

  ink(g,'Action',231,533,33,1,'left');
  ink(g,'Environment',231,649,31,1,'left');
  const outbound: Point[]=[[359,533],[483,533],[483,603],[427,603]];
  const response: Point[]=[[443,650],[547,650],[547,554],[657,554]];
  lead(g,outbound,P.cyan,mix(.38,1,on(b,'action')));
  lead(g,response,P.gold,mix(.38,1,on(b,'output')));
  signal(g,outbound,travel(b,'append','action'),P.cyan);
  signal(g,response,travel(b,'action','buffer'),P.gold);
  glass(g,[673,482,1025,253],P.blue);
  ink(g,'Append-only history',712,531,36,1,'left');
  ink(g,'action',715,590,24,.92,'left',P.lightCyan,'sample');
  ink(g,'output',901,590,24,.92,'left',P.gold,'sample');
  const pressure=travel(b,'buffer','limit');
  const length=mix(1,14,travel(b,'append','buffer'))+6*pressure+3*travel(b,'limit','hours');
  for (let i=0;i<23;i++) {
    const u=ease(length-i), x=716+i*39.5;
    const color=i>=18?P.coral:i%2?P.gold:P.cyan;
    solid(g,[x,630,31*u,49],color,u);
  }
  g.line([1639,610,1639,700],P.coral,2.6,on(b,'limit'),false,true);
  anchor(g,'单一长缓存难以支撑长程','Naive Long Buffer Overflows',1697,785,31,
    on(b,'buffer')*until(b,'year')+on(b,'limit'),'right');
}
