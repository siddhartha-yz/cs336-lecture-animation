import {Clock, Stage, P, ease, mix, on, off, travel, mono, math, term, cell, nib, bracket,
  trace, type Point} from './ink';

const tokenNames = ['the','cat','in','the','hat'];
const tokenX = [332,480,628,776,924];

function hashPairs(g: Stage, b: Clock) {
  const bins = on(b,'pairs',32), a = bins*b.exit(.44);
  const slots = 8, start = 778, step = 111, binY = 635;
  const targetX = start+2*step+43;
  const lines: Point[][] = [
    [[571,361],[700,361],[766,420],[targetX-17,420],[targetX-17,binY-9]],
    [[571,506],[700,506],[760,551],[targetX+17,551],[targetX+17,binY-9]],
  ];
  ['the cat','cat in'].forEach((s,i) => {
    cell(g,[260,320+145*i,294,82],s,P.cyan,a,36);
    const path = lines[i];
    g.path(path,P.cyan,2,.34*a,true);
    const u = travel(b,i?'pairs':'neighbors',i?'bins':'fixed');
    const tip = trace(g,path,u,P.gold,a,3);
    nib(g,...tip,a);
  });
  math(g,'MurmurHash  mod  8',start,286,39,on(b,'hash',16)*a);
  const hit = on(b,'bins',10);
  for (let j=0;j<slots;j++) {
    const selected = j===2, focus = selected?1:mix(1,.18,hit);
    const box: [number,number,number,number] = [start+j*step,binY,86,59];
    g.data(box,P.cyan,.86*bins*focus*(selected?1-hit:1));
    if (selected) g.data(box,P.gold,.86*bins*hit);
    math(g,String(j),start+j*step+43,binY+101,32,bins*focus,P.white,'center');
  }
}

export function classifierProjection(g: Stage, b: Clock) {
  const diagram = off(b,'pairs',32);
  term(g,'词向量','Embedding',242,113,b.intro()*off(b,'class'));
  term(g,'类别分数','Class score',242,113,on(b,'class')*off(b,'pairs'));

  const labels = off(b,'token',30), t = on(b,'target'), r = on(b,'raw');
  g.glass([246,179,452,117],P.blue,labels);
  g.glass([742,179,452,117],P.green,labels);
  mono(g,'Stanford University',273,238,28,labels);
  mono(g,'asdf asdf asdf',770,238,28,labels);
  math(g,'T',657,237,38,t*labels,P.white,'center');
  math(g,'R',1149,237,38,r*labels,P.white,'center');

  // Five actual tokens. Like-coordinate strips travel together into one mean embedding.
  // The sixteen rows are the implementation's H components, with no invented parameter values.
  const mean = travel(b,'mean','output');
  const classifier = on(b,'classifier'), activate = on(b,'separate',42), component = on(b,'vector',22);
  g.line([254,654,1148,654],P.axis,1.5,diagram,false,true);
  tokenNames.forEach((s,i) => {
    const x = tokenX[i];
    cell(g,[x-64,688,128,68],s,P.cyan,diagram,30);
    const sampled = .24+.76*ease(activate*5-i*.69);
    const contribution = 72/tokenNames.length;
    const movingX = mix(x-36,1034+i*contribution,mean);
    const width = mix(72,contribution,mean);
    for (let j=0;j<16;j++) {
      const y = 390+j*15;
      const band = mix(.35,1,component);
      g.data([movingX,y,width,10],P.cyan,.86*sampled*band*diagram*classifier);
    }
  });
  math(g,'W(x)',258,350,37,on(b,'fastText')*diagram,P.lightCyan);
  const meanInk = on(b,'mean',18)*diagram;
  math(g,'h = Σ W(xᵢ) / L',1032,710,32,meanInk,P.gold);
  const classes = mix(.56,1,classifier)*diagram;
  const rail: Point[] = [[1147,501],[1244,501]];
  g.path(rail,P.cyan,2.5,classes,true);
  const point = trace(g,rail,travel(b,'output','scores'),P.gold,on(b,'output')*diagram);
  nib(g,...point,on(b,'output')*diagram);
  g.glass([1261,413,403,177],P.blue,classes);
  const generic = off(b,'token');
  math(g,'T',1358,503,46,on(b,'label')*classes*generic,P.white,'center');
  math(g,'R',1562,503,46,on(b,'other')*classes*generic,P.white,'center');
  g.line([1461,440,1461,563],P.blue,1.5,generic*classes);
  math(g,'U(h)',1460,502,40,on(b,'token')*off(b,'class')*classes,P.white,'center');
  math(g,'y = softmax(U(h))',1460,456,34,on(b,'class')*classes,P.white,'center');
  mono(g,'y[0] … y[K−1]',1460,531,26,on(b,'class',14)*classes,'center');

  // The only paper in this act, from “token” to “average”. Keep the code on one typeset line.
  const paper = on(b,'token',21)*off(b,'average',23);
  g.paper([246,154,1044,150],paper);
  g.text('y = softmax(U(W(x).mean(dim=0)))',287,209,36,'sample',
    {font:'mono',align:'left',color:P.bg,a:paper});
  g.text('Stanford CS336 · fastText',1259,268,23,'source',
    {font:'math',align:'right',color:P.bg,a:paper});

  const pass = on(b,'pass')*off(b,'neighbors');
  nib(g,mix(266,1004,travel(b,'pass','pairs')),770,pass);
  hashPairs(g,b);
}

const p = [.1,.2,.3,.4], q = [.4,.3,.2,.1];
const ratios = ['1/4','2/3','3/2','0.4 / 0.1 = 4'];

export function densityRatio(g: Stage, b: Clock) {
  const ink = b.exit(.48);
  term(g,'密度比','Density ratio',242,113,b.intro()*off(b,'sample'));
  term(g,'重采样','Resampling',242,113,on(b,'sample')*ink);
  const compare = off(b,'dsir',32);
  const example = on(b,'word',40), equal = on(b,'equally',24);
  g.glass([244,211,515,84],P.cyan,compare);
  math(g,'x',288,253,43,compare);
  math(g,'p(x)',246,402,43,compare,P.green);
  math(g,'q(x)',246,560,43,compare,P.blue);
  const x = 410, width = 494;
  for (const [i,color] of [P.green,P.blue].entries()) {
    const y = 376+i*158, t = i?equal:example;
    g.data([x,y,mix(130,width,t),52],color,.86*compare);
  }
  g.line([x+width,353,x+width,614],P.gold,2,equal*compare,false,true,true);
  g.glass([1080,352,590,258],P.blue,compare);
  math(g,'p(x)',1268,416,48,compare,P.white,'center');
  g.line([1156,478,1379,478],P.gold,2,compare,false,true);
  math(g,'q(x)',1268,546,48,compare,P.white,'center');
  math(g,'= 1',1506,477,62,equal*compare,P.white,'center');

  const chart = on(b,'dsir',30)*ink;
  const measured = on(b,'distributions',30), weight = on(b,'rawP',10);
  const selected = on(b,'weights',35), more = on(b,'more',36);
  const base = 526;
  math(g,'x',243,223,39,chart);
  math(g,'p',247,342,46,chart,P.green);
  math(g,'q',247,414,46,chart,P.blue);
  math(g,'w = p / q',243,640,38,on(b,'divide')*chart,P.gold);
  for (let i=0;i<4;i++) {
    const cx = 487+315*i, focus = i===3?1:mix(1,.18,selected);
    g.glass([cx-103,182,206,80],P.cyan,chart);
    math(g,String(i),cx,222,42,chart,P.white,'center');
    g.line([cx-118,base,cx+118,base],P.axis,1.5,chart,false,true);
    for (const [j,prob] of [p[i],q[i]].entries()) {
      const bx = cx+(j?24:-94), h = prob*480*measured;
      if (h>0) g.data([bx,base-h,70,h],j?P.blue:P.green,.86*focus*chart);
      math(g,prob.toFixed(1),bx+35,573,33,measured*focus*chart,P.white,'center');
    }
    math(g,ratios[i],cx,641,i===3?35:36,weight*focus*chart,P.gold,'center');
  }
  bracket(g,1293,1572,283,-12,selected*chart);
  // Normalize over the sampled tickets, not the four distinct vocabulary values.
  const sampled = on(b,'sample',24);
  g.glass([244,708,632,88],P.blue,sampled);
  math(g,'x₁,  x₂,  …,  x₁₀₀  ∼  q',560,752,36,sampled,P.white,'center');
  g.line([900,752,965,752],P.gold,2,sampled,true);
  math(g,'P(j) =',1008,752,39,sampled);
  math(g,'wⱼ',1366,713,33,sampled,P.gold,'center');
  g.line([1184,752,1548,752],P.gold,2,sampled);
  math(g,'Σₖ wₖ',1366,792,33,sampled,P.white,'center');
  nib(g,mix(1293,1572,more),283,more*chart);
}
