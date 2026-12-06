import type {Bounds} from '../../stage';
import {P, arc, axes, between, bit, candidate, curve, ease, graphPoint, label, mix,
  on, probe, type Scene} from './ink';

export const oneBand: Scene = (g,b) => {
  label(g,'固定相似度与带宽 · s = 0.8, b = 5, r = 10',585,166,22);
  label(g,'带内命中率指数衰减 · Exponentially strict per band',1374,166,22);
  g.glass([234,224,711,478],P.blue);
  label(g,'Row',303,270,25,P.gloss);
  label(g,'P(all rows so far)',603,270,27,P.gloss);
  const sweep=between(b,'probability','power');
  for(let j=0;j<10;j++){
    const x=387, y=316+j*38, p=.8**(j+1), step=ease(10*sweep-j);
    label(g,String(j+1),303,y,22);
    g.rect([x,y-9,502,18],P.axis,1,.72,true);
    g.data([x,y-9,mix(1,502*p,step),18],j===9?P.gold:P.cyan,step);
  }
  g.glass([1020,224,653,478],P.purple);
  label(g,'P(row match)',1352,282,31,P.gloss);
  g.tex('s = 0.8', 1352, 354, 46, 'formula', {color: P.lightCyan, a: mix(.42, 1, on(b, 'similarity'))});
  g.line([1096,421,1607,421],P.axis,2);
  g.tex('0.8 \\times 0.8 = 0.64', 1352, 488, 35, 'formula', {color: P.white, a: on(b, 'independent')});
  g.tex('P(\\text{band}) = s^r', 1352, 577, 41, 'formula', {color: P.white, a: on(b, 'product'), write: on(b, 'product')});
  g.tex('0.8^{10} \\approx 0.107374', 1352, 646, 38, 'formula', {color: P.gold, a: on(b, 'result')});
  label(g,'10 行连乘 · Single band: 0.8¹⁰ ≈ 10.7%',960,792,32);
};

export const atLeastOne: Scene = (g,b) => {
  const box:Bounds=[291,300,607,374];
  label(g,'候选率的 S 形曲线 · S-shaped transition',590,176,22);
  label(g,'全带落空再取补 · P = 1 − (1 − sʳ)ᵇ',1355,176,22);
  axes(g,box);
  curve(g,box,s=>s**10,P.lightCyan,1,.8);
  const drawn=between(b,'candidate','curve');
  curve(g,box,s=>candidate(s,5,10),P.gold,drawn);
  const s=.8, p=candidate(s,5,10);
  const a=on(b,'example');
  probe(g,box,s,s**10,P.lightCyan,a);
  const [x,y]=graphPoint(box,s,p);
  const [,base]=graphPoint(box,s,s**10);
  const jump=on(b,'jump',90);
  g.line([x,base,x,mix(base,y,jump)],P.gold,3,jump);
  bit(g,x,mix(base,y,jump),9,true,P.gold,jump);
  label(g,'1 band',807,616,22,P.lightCyan);
  label(g,'5 bands',773,375,24,P.gold,on(b,'curve'));

  g.glass([1000,247,687,466],P.blue);
  for(let i=0;i<5;i++){
    const bx=1043+i*123;
    g.rect([bx,287,104,49],P.gloss,1.3,.85,true);
    const miss=i===0?on(b,'miss'):on(b,'all',70);
    for(let j=0;j<10;j++) g.data([bx+7+j*9.2,300,5.2,22],P.cyan,mix(.6,.18,miss));
    g.line([bx+11,328,bx+91,296],P.coral,2.5,miss);
  }
  g.tex('P(\\text{miss } 1) = 1 - s^r', 1344, 413, 34, 'formula', {color: P.white, a: on(b, 'miss')});
  g.tex('P(\\text{miss all } b) = (1 - s^r)^b', 1344, 495, 34, 'formula', {color: P.white, a: on(b, 'all')});
  g.line([1060,551,1628,551],P.axis,2);
  g.tex('P(\\text{candidate}) = 1 - (1 - s^r)^b', 1344, 606, 32, 'formula', {color: P.gold, a: on(b, 'subtract'), write: on(b, 'subtract')});
  g.tex('\\approx 0.433308', 1344, 672, 40, 'number', {color: P.gold, a: on(b, 'result')});
  label(g,'5 带抬升候选率 · s = 0.8 → P ≈ 0.4333',960,797,32);
};

export const moveTheCurve: Scene = (g,b) => {
  const box: Bounds=[285,285,728,396];
  label(g,'每带行数增加使曲线右移 · Higher r shifts right',644,164,22);
  axes(g,box);
  const rows=between(b,'rows','right'), bands=between(b,'bands','left');
  curve(g,box,s=>candidate(s,10,10),P.gloss);
  curve(g,box,s=>candidate(s,10,mix(10,20,rows)),P.cyan,1,on(b,'rows'));
  curve(g,box,s=>candidate(s,mix(10,20,bands),20),P.gold,1,on(b,'bands'));

  const low=on(b,'probeLow')*(1-on(b,'probeHigh',65));
  probe(g,box,.7,candidate(.7,10,mix(10,20,rows)),P.lightCyan,low);
  probe(g,box,.9,candidate(.9,10,20),P.cyan,on(b,'probeHigh'));
  probe(g,box,.9,candidate(.9,20,20),P.gold,on(b,'highResult'));
  // Each knob rotates between its two calibrated stops. Curve parameters move with it.
  g.glass([1083,220,604,245],P.blue);
  for(const [i,k] of [rows,bands].entries()){
    const cx=1245+i*279,cy=360,c=i===0?P.cyan:P.gold;
    const lo=Math.PI*1.15,hi=Math.PI*1.85,theta=mix(lo,hi,k);
    g.path(arc(cx,cy,74,lo,hi),P.gloss,3,1,true);
    for(let j=0;j<=10;j++){
      const angle=mix(lo,hi,j/10);
      g.line([cx+69*Math.cos(angle),cy+69*Math.sin(angle),
        cx+80*Math.cos(angle),cy+80*Math.sin(angle)],P.axis,2);
    }
    g.line([cx,cy,cx+64*Math.cos(theta),cy+64*Math.sin(theta)],c,5);
    bit(g,cx,cy,9,true,c);
    label(g,i===0?'r':'b',cx,249,28,c);
    label(g,'10 → 20',cx,410,29,P.white);
  }
  label(g,'相似度 0.70 的误报 · False candidates at s = 0.70',1382,519,22);
  label(g,'0.249',1231,578,42,P.gloss,on(b,'probeLow'),'number');
  label(g,'→  0.008',1480,578,42,P.cyan,on(b,'lowResult'),'number');
  label(g,'增加带数提高召回 · Recall at s = 0.90',1382,654,22);
  label(g,'0.726',1231,720,42,P.cyan,on(b,'probeHigh'),'number');
  label(g,'→  0.925',1480,720,42,P.gold,on(b,'highResult'),'number');
  const legend=['b = 10, r = 10','b = 10, r = 20','b = 20, r = 20'];
  legend.forEach((s,i)=>{
    const c=[P.gloss,P.cyan,P.gold][i],x=327+i*260;
    g.line([x-65,791,x-29,791],c,4);
    g.text(s,x-13,791,22,'formula',{color:c,align:'left',font:'math'});
  });
};

export const kneeLocation: Scene = (g,b) => {
  const bands=20, rows=450, t=(1/bands)**(1/rows), p=candidate(t,bands,rows);
  const full:Bounds=[297,249,642,99], zoom:Bounds=[297,500,642,206], start=.98;
  const fn=(s:number)=>candidate(s,bands,rows);
  label(g,'9,000 个哈希 · b = 20, r = 450',606,155,22);
  axes(g,full);
  curve(g,full,fn,P.gold,1,.92);
  const inset=on(b,'zoom',76), edge=graphPoint(full,start,0)[0];
  g.rect([edge,full[1],full[0]+full[2]-edge,full[3]],P.lightCyan,2,inset);
  // Keep the global [0,1] ruler visible above the magnification.
  g.path([[edge,389],[edge,405],[zoom[0],444]],P.lightCyan,1.6,inset*.65);
  g.line([939,389,939,444],P.lightCyan,1.6,inset*.65);
  axes(g,zoom,start);
  curve(g,zoom,fn,P.gold,1,mix(.36,1,inset),start);
  probe(g,zoom,t,p,P.green,on(b,'threshold'),start);
  const [px,py]=graphPoint(zoom,t,p,start);
  label(g,'0.9934',px,zoom[1]+zoom[3]+33,22,P.gold,on(b,'threshold'),'number');
  label(g,'0.6415',236,py,21,P.green,on(b,'chance'),'number');

  g.glass([1025,222,646,536],P.blue);
  label(g,'横轴的拐点阈值 · Knee on the similarity axis',1348,275,22);
  g.tex('b \\cdot s^r = 1', 1348, 344, 40, 'formula', {color: P.white, a: on(b, 'expect')});
  g.tex('t = \\left(\\frac{1}{20}\\right)^{1/450}', 1348, 422, 30, 'formula', {color: P.white, a: on(b, 'solve'), write: on(b, 'solve')});
  g.tex('t \\approx 0.9934', 1348, 492, 36, 'number', {color: P.gold, a: on(b, 'threshold')});
  g.line([1092,534,1604,534],P.axis,2);
  label(g,'纵轴的候选概率 · Candidate probability at t',1348,577,22);
  g.tex('P(t) = 1 - \\left(1 - \\frac{1}{20}\\right)^{20}', 1348, 649, 29, 'formula', {color: P.white, a: on(b, 'single'), write: on(b, 'single')});
  g.tex('\\approx 0.6415', 1348, 718, 38, 'number', {color: P.green, a: on(b, 'chance')});
  g.tex('P(t) \\to 1 - \\frac{1}{e} \\approx 0.632', 647, 808, 25, 'formula', {color: P.green, a: on(b, 'limit')});
  label(g,'Lee et al., 2021',1567,836,18,P.gloss,1,'source');
};
