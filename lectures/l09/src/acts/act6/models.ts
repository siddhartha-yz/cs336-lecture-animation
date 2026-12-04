import {equation} from './equations';
import {Clock, Stage, P, anchor, axes, bead, circle, credit, curve, ease, enter, ink, mix, motion,
  pane, ruler, until, xTick, type Ink, type XY} from './drawing';

export function kaplanAllocation(g:Stage,b:Clock) {
  const n=enter(b,'n'),d=enter(b,'d'),derive=enter(b,'solve');
  const ratio=enter(b,'divide'),power=enter(b,'difference');
  pane(g,265,194,596,72,P.cyan,'N = Parameters',37,1);
  pane(g,1087,194,574,72,P.green,'D = Training Tokens',37,1);
  const light=enter(b,'flip')*until(b,'n');
  g.line([285,290,mix(285,839,motion(b,'flip','correct')),290],P.cyan,3.3,light,false,true);
  g.line([1107,290,mix(1107,1640,motion(b,'correct','swap')),290],P.green,3.3,light,false,true);

  const z=.41*motion(b,'solve','nPower')+.29*motion(b,'slow','dPower')+.30*motion(b,'divide','difference');
  const compute=16**z;
  const scale=42,baseline=686;
  g.line([283,baseline,918,baseline],P.axis,2.3,1,false,true);
  for(const [i,e,c,active] of [[0,.73,P.cyan,n],[1,.27,P.green,d]] as const){
    const x=385+i*286,h=scale*compute**e;
    g.data([x,baseline-h,119,h],c,.88);
    g.line([x-17,baseline-scale,x+136,baseline-scale],P.white,1.3,.65,false,false,true);
    ink(g,i===0?'N':'D',x+60,732,35,1,'center',c);
    ink(g,(compute**e).toFixed(2)+'×',x+60,baseline-h-33,32,active,'center',P.white,'number');
  }
  ruler(g,345,800,493,z,P.gold);
  ink(g,'C',294,800,33,1,'center',P.gold);
  ink(g,compute.toFixed(1)+'×',912,800,29,derive,'left',P.gold,'number');
  const f={left:1096,right:1664,top:386,bottom:685};
  axes(g,f);
  ink(g,'D / N',1097,333,33,1,'left');
  ink(g,'C',1664,732,30,1,'right');
  const at=(t:number):XY=>[1122+503*t,665-249*16**(-.46*t)];
  const pre=until(b,'divide'),q=compute**(-.46);
  const length=418*q;
  g.data([1131,500,length,33],P.green,.84*pre);
  g.line([1131,568,1549,568],P.cyan,3.2,pre,false,true);
  ink(g,'Tokens per parameter',1131,435,27,pre,'left');
  ink(g,'C / C₀ = 1',1131,622,28,pre*until(b,'solve'),'left');
  const sweep=.61*motion(b,'divide','shrink')+.39*motion(b,'shrink','difference');
  curve(g,at,P.orange,ratio,4.0,sweep);
  if(ratio)bead(g,at(sweep),P.gold,ratio);
  const exprWidth=equation(g,'subtract',1096,751,31,ratio,'left',P.orange);
  equation(g,'ratioResult',1096+exprWidth,751,31,power,'left',P.orange);
  ink(g,'GPT-3 Era: Giant Dense Models',1662,805,29,enter(b,'era'),'right');
  credit(g,'Kaplan et al., 2020',derive,1663,852);
  equation(g,'nKaplan',238,125,33,enter(b,'nPower')*until(b,'dPower'));
  equation(g,'dKaplan',238,125,33,enter(b,'dPower')*until(b,'difference'));
  equation(g,'budgetRatio',238,125,33,power);
}

// Source Fig. 1 positions are logarithmic. Zoom the cluster without disturbing its ordering.
const sky={left:283,right:1190,top:218,bottom:695};
const starX=(lgC:number)=>mix(331,1150,(lgC-22.93)/1.25);
const starY=(lgN:number)=>mix(653,256,(lgN-10.57)/1.18);
const history=[
  {name:'GPT-3',n:175e9,c:3.14e23,color:P.gold},
  {name:'Gopher',n:280e9,c:5.76e23,color:P.coral},
  {name:'MT-NLG',n:530e9,c:1.17e24,color:P.purple},
] as const;
const gx=starX(Math.log10(history[1].c)),gy=starY(Math.log10(history[1].n)),cy=starY(Math.log10(70e9));
const starOutline:XY[]=Array.from({length:11},(_,i)=>{
  const theta=i*Math.PI/5-Math.PI/2,r=i%2?.438:1;
  return [Math.cos(theta)*r,Math.sin(theta)*r];
});
function star(g:Stage,x:number,y:number,r:number,color:Ink,a:number,fill:boolean) {
  if(a<=0)return;
  const shape=(radius:number):XY[]=>starOutline.map(([u,v])=>[x+u*radius,y+v*radius]);
  if(fill){
    // Nested contours fill a concave star in the shared stroke-only Canvas vocabulary.
    for(let ring=1;ring<13;ring++)g.path(shape(r*ring/13),color,r/5,.89*a,true);
    g.path(shape(r),P.white,1.35,a,true);
  }else g.path(shape(r),color,3.5,a,true);
}
function skyAxes(g:Stage,a=1) {
  axes(g,sky,a);
  ink(g,'Parameters N',sky.left,168,32,a,'left');
  ink(g,'Compute C · FLOPs',784,776,30,a,'right');
  xTick(g,starX(23),sky.bottom,'10²³',a);
  xTick(g,starX(24),sky.bottom,'10²⁴',a);
  for(const v of [100e9,300e9]){
    const y=starY(Math.log10(v));
    g.line([sky.left-8,y,sky.left,y],P.white,1.4,a);
    ink(g,(v/1e9)+'B',sky.left-29,y,24,a,'right');
  }
}
function historicalStars(g:Stage,a:number,gopher:number,guide:number,extend:number,candidate:number,candidateY=cy) {
  if(a<=0)return;
  // Kaplan's published slope, with its line registered to the historical cluster.
  const path=(t:number):XY=>{
    const c=mix(23.03,24.10,t);
    return [starX(c),starY(Math.log10(320e9)+.73*(c-Math.log10(history[1].c)))];
  };
  curve(g,path,P.orange,guide*a,2.8,1,true);
  for(const [i,h] of history.entries()){
    const x=starX(Math.log10(h.c)),y=starY(Math.log10(h.n));
    star(g,x,y,i===1?28:20,h.color,a,true);
  }
  g.line([gx,gy+32,gx,mix(gy+32,cy+42,extend)],P.gold,3.7,a*extend,false,true);
  star(g,gx,candidateY,24,P.lightCyan,candidate*a,false);
  ink(g,'Gopher · 280B',gx-63,gy-64,31,gopher*a,'right');
  ink(g,'GPT-3',starX(Math.log10(history[0].c))-35,starY(Math.log10(history[0].n))+63,25,a,'right');
  ink(g,'MT-NLG',starX(Math.log10(history[2].c))+16,starY(Math.log10(history[2].n))-65,25,a);
}
export function differentStar(g:Stage,b:Clock) {
  const s=enter(b,'stars',32),v=motion(b,'vertical','gopher'),sm=enter(b,'smaller');
  const descend=motion(b,'down','smaller');
  skyAxes(g);historicalStars(g,s,enter(b,'gopher'),.38+.62*enter(b,'kaplan'),v,enter(b,'down'),mix(gy+51,cy,descend));
  circle(g,gx,gy,41,P.gold,enter(b,'record')*until(b,'proof'));
  // Arrows are in their own column; the plot's empty candidate stays unlabelled through the hold.
  g.line([1324,321,1324,596],P.cyan,3.5,1,true,true);
  g.line([1578,596,1578,321],P.green,3.5,1,true,true);
  ink(g,'N',1324,267,42,1,'center',P.cyan);
  ink(g,'D',1578,267,42,1,'center',P.green);
  ink(g,'Smaller Model',1324,647,29,sm);
  ink(g,'More Tokens',1578,647,29,enter(b,'tokens'));
  ink(g,'?',1451,536,52,enter(b,'evidence'),'center',P.gold);
  ink(g,'C fixed',1451,460,35,enter(b,'vertical'),'center',P.gold);
  anchor(g,b,'既有巨星非最优证明 · Trained Star ≠ Optimal','record','smaller',284,110);
  anchor(g,b,'同预算线候选小星 · Smaller N, More D','smaller','question',284,110);
  anchor(g,b,'何种证据证明更优？ · What Proves Better?','question',undefined,284,110);
  // story.ts freezes the pose and owns the single gold timer at (960,831).
}

export function matchedBudget(g:Stage,b:Clock) {
  const name=enter(b,'name'),green=enter(b,'opening',32);
  const move=motion(b,'dataset','victory'),skyInk=1-enter(b,'dataset',49);
  skyAxes(g,skyInk);historicalStars(g,skyInk,1,1,1,1-green);
  // Register the newly lit star on the held question's outline before it becomes the loss measurement.
  star(g,mix(gx,745,move),mix(cy,431,move),24,P.green,green*(1-move),true);
  const matchedInk=until(b,'methods');
  // Two equal lengths stand for one compute budget; the trained pair changes size below them.
  g.data([1300,185,356,22],P.coral,.88*matchedInk);
  g.data([1300,227,356,22],P.green,.88*matchedInk*green);
  circle(g,gx,gy,40,P.coral,enter(b,'giants')*until(b,'showdown'));
  ink(g,'2022',1316,133,35,enter(b,'year')*until(b,'authors'),'left');
  ink(g,'DeepMind · 2022',1316,133,35,enter(b,'authors')*until(b,'methods'),'left');
  ink(g,'Gopher Budget',1301,333,29,enter(b,'budget')*until(b,'methods'),'left');
  ink(g,'5.76',1300,410,52,enter(b,'mantissa',14)*until(b,'methods'),'left',P.gold);
  ink(g,'× 10²³',1436,410,51,enter(b,'exponent',14)*until(b,'methods'),'left',P.gold);
  ink(g,'FLOPs',1301,468,29,enter(b,'flops',14)*until(b,'methods'),'left');
  ink(g,'Chinchilla',gx+52,cy+1,36,name*until(b,'dataset',22),'left',P.green);
  ink(g,'70B',gx+52,cy+57,31,enter(b,'size',14)*until(b,'dataset',22),'left');
  // Independent, held-out PG-19 losses in actual bits per byte, on a common zero baseline.
  // Hoffmann et al., Table A5: gutenberg_pg_19.
  const bars=ease((b.frame-b.row.cues.dataset-48)/65);
  ink(g,'PG-19 · bits / byte',295,225,33,bars,'left');
  const base=702,scale=492;
  g.line([294,base,975,base],P.axis,2.2,bars,false,true);
  g.line([294,base,294,298],P.axis,2.2,bars,true,true);
  for(const [i,loss,c] of [[0,.656,P.coral],[1,.548,P.green]] as const){
    const x=412+i*321;
    const result=enter(b,'victory',34);
    g.rect([x,base-332,110,332],c,1.8,bars*until(b,'victory',18)*.78,true,true);
    g.data([x,base-loss*scale*result,110,loss*scale*result],c,.88*bars*result);
    ink(g,loss.toFixed(3),x+55,base-loss*scale*result-41,39,bars*result,'center',P.white,'number');
    ink(g,i?'Chinchilla · 70B':'Gopher · 280B',x+55,760,30,bars);
  }
  ink(g,'0',252,base,24,bars);
  const r=enter(b,'ratio'),methods=enter(b,'methods');
  ink(g,'1.4T / 70B',1321,590,45,enter(b,'dataset'),'left');
  g.line([1321,635,1634,635],P.green,2.4,r,false,true);
  ink(g,'≈ 20 tokens / param',1321,685,32,r,'left',P.green);
  const m=.75*motion(b,'three','check')+.25*motion(b,'check','law');
  for(const [i,txt] of ['①  Lower Envelope','②  IsoFLOPs','③  Joint Fit'].entries()){
    const a=methods*ease((m-.14*i)/.70);
    pane(g,1300,215+i*99,368,72,([P.cyan,P.gold,P.purple] as const)[i],txt,29,a);
  }
  anchor(g,b,'等算力实测正面胜出 · Chinchilla Beats Gopher','victory','methods',284,110);
  anchor(g,b,'70B 参数与 1.4T 词元 · 70B & 1.4T (20:1)','ratio','victory',284,110);
  anchor(g,b,'三套独立交叉方法 · 3 Estimation Methods','methods',undefined,284,110);
  credit(g,'Hoffmann et al., 2022 · DeepMind',enter(b,'authors'));
}
