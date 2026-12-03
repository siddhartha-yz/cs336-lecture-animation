import {Stage, P, type Painter, type Point, between, bracket, clamp, ease, mix, on, packet, term, text} from './ink';

type Cell = readonly [value: string, saves: boolean];
const strategies: readonly [name: string, cells: readonly Cell[]][] = [
  ['DDP',      [['W replicated', false], ['Full activations', false], ['DP replicas', false], ['No layer gather', true]]],
  ['ZeRO-1/2', [['W replicated', false], ['Full activations', false], ['DP replicas', false], ['DDP volume', true]]],
  ['FSDP',     [['W sharded', true], ['Full activations', false], ['DP replicas', false], ['3Ψ traffic', false]]],
  ['PP',       [['By stage', true], ['By stage', true], ['M / bubbles', false], ['Peer to peer', true]]],
  ['TP + SP',  [['W / T', true], ['A / T', true], ['None', true], ['NVLink', false]]],
  ['CP / EP',  [['EP: experts', true], ['CP: tokens', true], ['None', true], ['Ring / all-to-all', false]]],
];

export const strategyMatrix: Painter = (g,b) => {
  // The small, unlettered grid on the chapter opener unfolds into the same six rows.
  const chapter = 1 - ease((b.frame - 208) / 32);
  const unfold = ease((b.frame - 207) / 91);
  // Unfold the cells before typesetting them at their final width.
  const letters = ease((unfold-.68)/.32);
  const left = mix(1070,180,unfold), right = mix(1610,1740,unfold);
  const heading = mix(1064,423,unfold), pitch = (right-heading)/4;
  const top = mix(276,253,unfold), rowH = mix(55,85,unfold);
  term(g,'第六幕','Act VI',230,250,35,chapter,'left',P.gold);
  g.text('混合并行',223,379,91,'anchor',{a:chapter,align:'left',rise:b.intro(.5)});
  text(g,'The 3D/4D Parallelism Playbook',230,494,44,P.lightCyan,chapter,'left');
  term(g,'并行权衡','Trade-off matrix',184,116,47,unfold);

  const limits = on(b,'drawback',45);
  const assemble = clamp((b.frame-240)/(b.row.cues.table-240));
  const fsdp = on(b,'fsdp') * (1-on(b,'tp')), tensor = on(b,'tp') * (1-on(b,'pipe'));
  const pipe = on(b,'pipe') * (1-on(b,'bubbles',48));
  const emphasis = fsdp + tensor + pipe;
  const headers = ['Weight HBM','Activation HBM','Batch tax','Bandwidth'];
  const words = ['weights','activations','batch','bandwidth','drawback'];
  for (const [j,name] of headers.entries()) {
    const x = heading + j*pitch;
    g.line([x,top,x,top+6*rowH],P.axis,1.4,unfold*.65,false,true);
    text(g,name,x+pitch/2,top-58,31,P.white,letters);
    const spoken = on(b,words[j],16)*(1-on(b,words[j+1],22));
    g.line([x+19,top-15,x+pitch-19,top-15],P.gold,3,spoken);
  }
  for (const [i,[name,cells]] of strategies.entries()) {
    const y = top+i*rowH, cy = y+rowH/2;
    const active = i===2 ? fsdp : i===4 ? tensor : i===3 ? pipe : 0;
    const rowLit = ease(6*assemble-i);
    const ink = (1-.79*(emphasis-active))*(1-.63*unfold*(1-rowLit));
    text(g,name,left+20,cy,34,P.white,letters*ink,'left');
    g.line([left,y,right,y],P.axis,1.4,.85,false,true);
    for (const [j,[value,saves]] of cells.entries()) {
      const x = heading+j*pitch, c = saves ? P.green : P.coral;
      const strength = saves ? .9 : mix(.40,1,limits);
      const a = ink * strength;
      // Even the folded marks encode an advantage (check) or a cost (minus).
      const markX = x+mix(pitch/2,31,ease(unfold/.62));
      if (saves) g.path([[markX-8,cy],[markX-2,cy+7],[markX+11,cy-8]],c,3.8,a,true);
      else g.line([markX-9,cy,markX+9,cy],c,4,a,false,true);
      if (!saves) {
        g.glass([x+9,y+7,pitch-18,rowH-14],c,.36*limits*ink*unfold);
        const hit = i===4 && j===3 ? on(b,'nvlink')*tensor : active;
        g.rect([x+9,y+7,pitch-18,rowH-14],c,2.3,hit);
      }
      text(g,value,x+65,cy,27,P.white,letters*ink,'left');
    }
  }
  g.line([left,top+6*rowH,right,top+6*rowH],P.axis,1.5,1,false,true);
  term(g,'无单一最优','No dominant strategy',1735,824,32,on(b,'dominates',34),'right',P.gold);
};

function expansionRail(g: Stage, y: number, name: string, color: string, travel: number) {
  const start = 1190, step = 61;
  text(g,name,start-34,y,31,P.white,1,'right');
  g.line([start,y,start+7*step+76,y],P.axis,2,1,true,true);
  for (let i=0;i<8;i++) {
    const lit = ease(7*travel+1-i);
    g.rect([start+i*step,y-12,35,24],color,1.4,.34);
    g.data([start+i*step,y-12,35,24],color,lit);
  }
  const x = start+7*step*travel+17;
  g.path([[x-7,y+32],[x,y+24],[x+7,y+32]],color,2.5,1,true);
}

export const batchBudget: Painter = (g,b) => {
  const replicas = between(b,'replicas','bubbles'), micro = between(b,'pipeline','cap');
  const n = 1+3*replicas, m = 1+3*micro;
  const left = 254, right = 1652, top = 244, bar = right-left-20;
  term(g,'全局批预算','Global batch budget',224,96,42);
  // Explicit baselines keep N_d and B_crit together in both Canvas engines.
  const eqY=169;
  text(g,'B =',687,eqY,49,P.gold,1,'left');
  text(g,'N',803,eqY,49,P.gold,1,'left');
  text(g,'d',843,eqY+18,23,P.gold,1,'left');
  text(g,'× M × b ≤ B',885,eqY,49,P.gold,1,'left');
  text(g,'crit',1183,eqY+18,24,P.gold,1,'left');
  for (const [x,X,c,from,to] of [
    [803,856,P.green,'data','count'],[939,991,P.orange,'count','micro'],[1051,1085,P.gold,'micro','replicas'],
  ] as const) g.line([x,219,X,219],c,3,on(b,from,14)*(1-on(b,to,14)));
  g.rect([left,top,right-left,73],P.gold,2.8,.56+.44*on(b,'budget'),true);
  for (let r=0;r<4;r++) {
    const group = clamp(n-r);
    const slot = bar/16;
    const x = left+10+r*m*slot;
    for (let j=0;j<4;j++) {
      const part = clamp(m*group-j);
      if (part>0) g.data([x+j*slot,top+12,(slot-7)*part,49],P.gold,ease(part/.30));
    }
    const groupWidth=m*group*slot-7;
    if (groupWidth>0) bracket(g,x,x+groupWidth,top+92,P.green,group*on(b,'replicas'),-8);
  }
  g.line([right+9,top-16,right+9,top+90],P.gold,3,.45+.55*on(b,'cap'),false,true);
  term(g,'副本与微批','Replicas × microbatches',254,396,32);
  term(g,'模型内扩展','Within a replica',1034,389,32);

  const actuators = [
    {label:'FSDP',symbol:'N',p:replicas,c:P.green,word:'data'},
    {label:'PP',symbol:'M',p:micro,c:P.orange,word:'count'},
  ];
  for (const [i,{label,symbol,p,c,word}] of actuators.entries()) {
    const y = 494+143*i;
    text(g,label,256,y,32,P.white,1,'left');
    const min = 402, max = 776;
    const x = i ? mix(max,min,p) : mix(min,max,p);
    g.rect([min,y-12,max-min,24],c,1.7,1,true);
    g.glass([i?x:min,y-12,i?max-x:x-min,24],c);
    g.data([x-7,y-26,14,52],c);
    text(g,symbol,836,y,38,c,.4+.6*on(b,word));
    if (!i) text(g,'d',857,y+13,21,c,.4+.6*on(b,word));
  }
  bracket(g,254,885,730,P.gold,.6,-10);
  term(g,'临界批大小','Critical batch size',570,783,29,.42+.58*on(b,'cap'),'center',P.gold);
  expansionRail(g,480,'TP + SP',P.cyan,between(b,'tensor','chips'));
  expansionRail(g,596,'CP',P.lightCyan,between(b,'context','chips'));
  expansionRail(g,712,'EP',P.purple,between(b,'expert','speechEnd'));
  text(g,'ΔB = 0',1654,790,36,P.gold,on(b,'chips'),'right');
};

const domains = [
  {box:[386,337,622,250], name:'NVSwitch', use:'TP + SP  /  local EP', c:P.gold, cue:'tensor', next:'context'},
  {box:[328,287,738,350], name:'Adjacent nodes', use:'CP  /  long sequences', c:P.lightCyan, cue:'context', next:'pipe'},
  {box:[270,237,854,450], name:'Cross-rack leaf–spine', use:'PP  /  point to point', c:P.orange, cue:'pipe', next:'fsdp'},
  {box:[212,187,970,550], name:'Cluster fabric', use:'FSDP  /  ZeRO-1 DP', c:P.green, cue:'fsdp', next:'speechEnd'},
] as const;

export const hardwareDomains: Painter = (g,b) => {
  term(g,'互连层级','Link domains',212,104,47);
  const order = between(b,'inner','outer');
  for (const [i,d] of domains.entries()) {
    const [x,y,w,h] = d.box;
    const [X,Y] = [x+w,y+h];
    const focus = on(b,d.cue)*(i===3 ? 1 : 1-on(b,d.next));
    const a = .34+.60*focus+.06*ease(4*order-i);
    g.rect([x,y,w,h],d.c,2.6,a,true);
    if (i===1) {
      // Neighbouring CP ranks advance a K/V block one hop at a time.
      const route: Point[] = [[499,y],[697,y],[895,y]];
      for (const [X,Y] of route) g.glass([X-14,Y-9,28,18],d.c,a);
      const t=2*between(b,'adjacent','pipe');
      packet(g,route.slice(0,2),t,d.c,1,7);
      packet(g,route.slice(1),t-1,d.c,1,7);
    } else if (i===2) {
      // A PP boundary tensor has just one peer across this rack link.
      const start=x+163, end=X-163, pass=between(b,'peer','rack');
      for (const port of [start,end]) g.glass([port-19,y-12,38,24],d.c,a);
      g.line([start+23,y,end-24,y],d.c,2.2,a,true);
      g.data([mix(start+30,end-54,pass),y-6,25,12],d.c,focus);
    } else if (i===3) {
      const ring: Point[] = [[x+w/2,y],[X,y],[X,Y],[x,Y],[x,y],[x+w/2,y]];
      packet(g,ring,between(b,'fsdp','speechEnd'),d.c,1,8);
      for (const [X,Y] of ring.slice(1,5)) g.dot(X,Y,4.3,d.c,.35+.65*on(b,'fabric'));
    }
    const lineY = 220+i*145;
    g.line([1243,lineY-27,1243,lineY+58],d.c,4,.45+.55*focus,false,true);
    text(g,d.name,1274,lineY-5,32,P.white,.68+.32*focus,'left');
    text(g,d.use,1274,lineY+49,26,d.c,.65+.35*focus,'left');
  }
  const sync = between(b,'layers','context');
  g.line([451,462,943,462],P.gold,4,.88,false,true);
  for (let i=0;i<8;i++) {
    const x = 477+(i%4)*146, upper = i<4;
    const y = upper ? 383 : 500;
    g.glass([x-34,y,68,41],P.gold);
    for (let k=0;k<3;k++) g.data([x-22+16*k,y+11,12,19],P.gold,.83);
    g.line([x,upper?424:500,x,462],P.gold,2);
    const u = ease(sync*2-(upper?0:1));
    g.dot(x,mix(upper?424:462,upper?462:500,u),4.7,P.lightCyan,Math.sin(u*Math.PI));
  }
  text(g,'NVLink  ·  900 GB/s per GPU',695,805,37,P.gold,on(b,'nvlink'));
};
