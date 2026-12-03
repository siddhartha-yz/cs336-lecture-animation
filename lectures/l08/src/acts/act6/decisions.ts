import {Stage, P, type Painter, type Point, between, bracket, ease, mix, on, packet, term, text} from './ink';

const decisions = [
  ['Fit in HBM','W + activations',P.gold],
  ['Replicate','ZeRO-1/2  ·  FSDP',P.green],
  ['Accumulate','Microbatches M',P.cyan],
] as const;

function decisionTree(g: Stage, intensities: number[], open=1) {
  const x = 249;
  for (const [i,[verb,axis,c]] of decisions.entries()) {
    const y = 257+i*199, a = intensities[i]*open;
    if (i<2) g.line([x,y+22,x,y+173],P.axis,2,open,true,true);
    g.path([[x,y-12],[x+12,y],[x,y+12],[x-12,y],[x,y-12]],c,3,a,true);
    g.line([x+16,y,x+44,y],c,2,a);
    text(g,verb,x+70,y,39,P.white,a,'left');
    text(g,axis,x+70,y+57,27,c,a,'left');
  }
}

function nvlinkBox(g: Stage, y: number, exposed: number, fill: number, a: number) {
  const x=762, w=509;
  g.rect([x,y,w,155],P.gold,2,a,true);
  g.line([x+38,y+119,x+w-38,y+119],P.gold,2.5,a);
  for (let i=0;i<8;i++) {
    const X=x+20+60*i, online=ease(exposed-i);
    g.rect([X,y+22,45,69],P.lightCyan,1.4,a*(.32+.68*online));
    const h=48*fill;
    g.data([X+7,y+82-h,31,h*.45-1],P.cyan,a*online);
    g.data([X+7,y+82-h*.55,31,h*.55],P.green,a*online);
    g.line([X+22,y+91,X+22,y+119],P.gold,1.6,a);
    g.dot(X+22,y+119,3.4,P.gold,a);
  }
}

export const fitReplica: Painter = (g,b) => {
  const open = b.intro(.4), local=between(b,'local','eight'), offNode=between(b,'pipe','fits');
  term(g,'单副本显存','Fit one replica',213,104,46);
  decisionTree(g,[.64+.36*on(b,'fit'),.25,.25],open);
  const input=on(b,'fit')*(1-on(b,'local'));
  for (const [i,[symbol,c,cue]] of [['W',P.green,'fit'],['A',P.cyan,'activations']].entries()) {
    const y=273+60*i;
    text(g,symbol,603,y,27,c,input*on(b,cue),'right');
    const route: Point[]=[[633,y],[735,y]];
    g.line([633,y,735,y],c,1.5,input*on(b,cue),true);
    packet(g,route,between(b,cue,'hbm'),c,input);
  }
  text(g,'NVLink  ·  TP / EP ≤ 8',1016,193,32,P.gold,.44+.56*on(b,'tensor'));
  nvlinkBox(g,240,1+7*local,mix(.96,.63,offNode),open);
  const remote = on(b,'pipe',45);
  const boundary=1-on(b,'exceeds');
  text(g,'Dense → TP',887,463,28,P.lightCyan,on(b,'tensor')*boundary);
  text(g,'MoE → EP',1158,463,28,P.purple,on(b,'expert')*boundary);
  g.line([1015,410,1015,511],P.orange,2.5,remote,true,true);
  text(g,'PP / ZeRO-3',1060,463,29,P.white,remote,'left');
  nvlinkBox(g,530,8,.63,remote);
  const remoteWire: Point[]=[[1015,414],[1015,504]];
  packet(g,remoteWire,between(b,'pipe','zero'),P.orange,remote);
  text(g,'8 × 80 GB = 640 GB',1016,755,34,P.gold,on(b,'eight'));

  const x=1477, w=75, bottom=695, limit=366;
  const level = mix(224,320,local)+87*offNode;
  text(g,'HBM / GPU',1513,163,32);
  g.rect([x,209,w,bottom-209],P.white,1.8,open,true);
  const inside = Math.max(limit,level);
  g.data([x+9,inside+2,w-18,bottom-inside-12],P.green,open);
  if (level<limit) g.data([x+9,level,w-18,limit-level],P.coral,open);
  g.line([x-30,limit,x+w+34,limit],P.gold,2.4,1,false,true,true);
  text(g,'80 GB',x+w+55,limit,28,P.gold,1,'left');
  text(g,'W + A',1513,755,30);
  const fail = on(b,'exceeds')*(1-on(b,'pipe'));
  text(g,'> 80 GB',x+w+53,272,26,P.coral,fail,'left');
  text(g,'Fits',x+w+52,464,31,P.green,ease((level-limit)/25),'left');
};

function accumulator(g: Stage, amount: number, a: number) {
  const cx=834, cy=780, r=62;
  const arc: Point[]=[];
  for (let i=0;i<=32;i++) {
    const angle=Math.PI*(1+i/32);
    arc.push([cx+r*Math.cos(angle),cy+r*Math.sin(angle)]);
  }
  g.path(arc,P.cyan,2,a,true);
  const angle=Math.PI*(1.12+.73*amount);
  g.line([cx,cy,cx+(r-9)*Math.cos(angle),cy+(r-9)*Math.sin(angle)],P.cyan,3,a,false,true);
  g.dot(cx,cy,5,P.cyan,a);
  text(g,'M',cx,cy+37,29,P.white,a);
  for (let i=0;i<6;i++) {
    const x=950+i*68;
    g.rect([x,740,48,47],P.cyan,1.5,a*.52);
    g.data([x+5,745,38,37],P.cyan,a*ease(1+5*amount-i));
  }
  g.line([1380,764,1468,764],P.cyan,2,a,true,true);
  text(g,'Σ ∇L',1545,764,36,P.white,a);
}

export const scaleReplicas: Painter = (g,b) => {
  const data=on(b,'data'), accum=on(b,'accumulate',46);
  const fold=between(b,'cluster','scale'), copies=between(b,'scale','groups');
  term(g,'副本扩展','Scaling replicas',213,104,46);
  decisionTree(g,[mix(.78+.22*on(b,'fits'),.25,on(b,'stop')),mix(.70,1,data)-.52*accum,.25+.75*accum]);
  const x=830, y=276, h=311, w=mix(704,5,fold);
  const grid=1-fold;
  const enter=ease((b.frame-10)/17);
  text(g,'16,384 GPUs',1662,107,34,P.green,on(b,'cluster')*(1-on(b,'scale')),'right');
  text(g,'TP = 8',x+352,209,33,P.gold,on(b,'eight')*grid);
  text(g,'PP = 16',x-30,y+h/2,29,P.orange,on(b,'sixteen')*grid,'right');
  g.glass([x,y,w,h],P.green,enter);
  for (let i=1;i<8;i++) g.line([x+i*w/8,y,x+i*w/8,y+h],P.lightCyan,1.6,grid*enter*(.43+.57*on(b,'tensor')));
  for (let i=1;i<16;i++) g.line([x,y+i*h/16,x+w,y+i*h/16],P.orange,1.3,grid*enter*(.43+.57*on(b,'pipe')));
  // One strip now denotes the whole 8 × 16 replica. Exactly 128 such strips fit.
  for (let i=0;i<128;i++) {
    const X=x+i*5.75+(i-i%8)/8*6.4, lit=ease(127*copies+1-i);
    if (i%8===0) g.line([X,y-10,X,y-18],P.axis,1.4,fold);
    g.data([X,y,4.1,h],P.green,fold*lit);
  }
  bracket(g,x,x+829,y-24,P.green,fold);
  text(g,'128 DP',x+413,202,36,P.green,on(b,'groups',35));
  text(g,'8 × 16 = 128 GPUs / replica',x+352,650,32,P.white,on(b,'replica')*grid);
  text(g,'128 × 128 = 16,384 GPUs',x+415,644,38,P.white,on(b,'scale',68));
  accumulator(g,between(b,'micro','utilization'),accum);
};

function device(g: Stage, x: number, y: number, w: number, c: string, a: number) {
  g.glass([x,y-17,w,34],c,a);
  for (let i=1;i<4;i++) g.line([x+i*w/4,y-16,x+i*w/4,y+16],c,1.2,a);
}

function ruleDrawing(g: Stage, row: number, y: number, a: number, travel: number) {
  const x=746;
  if (row===0) {
    device(g,x,y,83,P.gold,a);
    g.line([x+106,y,x+170,y],P.green,2,a,true);
    for (let i=0;i<5;i++) device(g,x+202+55*i,y,40,P.green,a*(.32+.68*ease(5*travel+1-i)));
  } else if (row===1) {
    g.rect([x,y-32,466,64],P.gold,2,a,true);
    g.line([x+26,y,x+440,y],P.gold,2,a);
    for (let i=0;i<8;i++) device(g,x+20+55*i,y,39,P.gold,a);
  } else if (row===2) {
    for (let i=0;i<3;i++) {
      device(g,x+i*175,y,112,P.orange,a);
      if (i<2) {
        const route: Point[]=[[x+i*175+117,y],[x+(i+1)*175-8,y]];
        g.line([...route[0],...route[1]],P.orange,2,a,true);
        packet(g,route,2*travel-i,P.gold,a,5);
      }
    }
  } else if (row===3) {
    g.data([x+4,y-10,24,20],P.lightCyan,a);
    for (let i=0;i<4;i++) {
      const Y=y+(i-1.5)*16, branch: Point[]=[[x+40,y],[x+117,y],[x+252,Y],[x+322,Y]];
      g.path(branch,P.purple,1.7,a*(i===2?1:.42),true);
      g.glass([x+329,Y-5,109,10],P.purple,a);
      if (i===2) packet(g,branch,travel,P.gold,a,5);
    }
  } else {
    const ring: Point[]=[[x+58,y-21],[x+406,y-21],[x+406,y+21],[x+58,y+21],[x+58,y-21]];
    g.path(ring,P.lightCyan,2,a,true);
    for (const [X,Y] of ring.slice(0,4)) g.data([X-12,Y-8,24,16],P.lightCyan,a);
    packet(g,ring,travel,P.gold,a,5);
  }
}

const rules = [
  ['Replica','Min MP, max DP','min','max','local'],
  ['NVLink domain','Local TP / EP','local','nvlink','pipe'],
  ['Across nodes','Pipeline parallelism','pipe','nodes','moe'],
  ['MoE routing','Prefer EP over TP','moe','expert','context'],
  ['Long sequences','CP / Ring Attention','context','ring','speechEnd'],
] as const;

export const megatronRules: Painter = (g,b) => {
  term(g,'并行规则','Megatron-Core',209,101,46);
  const open = between(b,'handbook','rules');
  for (const [i,[condition,choice,start,action,end]] of rules.entries()) {
    const y=237+119*i, active=on(b,start), travel=between(b,start,end);
    const a=.15+.27*ease(5*open+1-i)+.58*active;
    g.line([211,y+56,1707,y+56],P.axis,1.3,.67,false,true);
    text(g,condition,270,y,33,P.white,a,'left');
    ruleDrawing(g,i,y,a,travel);
    text(g,choice,1280,y,29,P.white,a,'left');
    const tick=on(b,action,27);
    g.path([[216,y],[224,y+9],[242,y-13]],P.gold,3.3,tick,true);
  }
  g.text('NVIDIA Megatron-Core Guidelines',1707,816,21,'source',{align:'right',a:on(b,'handbook')});
};
