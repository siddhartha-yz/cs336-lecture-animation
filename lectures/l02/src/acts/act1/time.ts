import {type Painter, Clock, Stage, clamp, mix, ease, on, between, ink, term, mono, line, measure, P} from './marks';

const inputX=[211,478,745], inputW=[245,245,280], inputColors=[P.cyan,P.green,P.gold];
const names=['N','D','G'], units=['parameters','tokens','H100 GPUs'];
const values=['70B','15T','1,024'];

function fold(g: Stage, a=1) {
  line(g,1068,145,1068,766,P.axis,.8*a,1.4);
  term(g,'训练时间','Wall time',211,132,40,P.white,a);
}
function inputs(g: Stage, levels: number[], a=1) {
  for(let i=0;i<3;i++){
    const x=inputX[i],w=inputW[i],u=levels[i],c=inputColors[i];
    g.glass([x,214,w,92],c,a*(.18+.82*u));
    ink(g,names[i],x+23,260,28,c,(1-u)*a);
    mono(g,values[i],x+22,259,40,P.white,u*a);
    ink(g,units[i],x+5,330,23,c,a);
  }
}
function timeLine(g: Stage, a=1) {
  ink(g,'t  =',213,467,48,P.white,a);
  line(g,322,467,1025,467,P.white,a,2.4);
}
function idleMemory(g: Stage, a: number) {
  term(g,'参数上限','Parameter ceiling',1125,133,35,P.lightCyan,a);
  for(let i=0;i<8;i++) g.glass([1125+i*77,230,64,83],P.blue,a);
  measure(g,1125,1728,346,a,P.lightCyan);
  ink(g,'HBM',1426,387,36,P.lightCyan,a,'center');
  ink(g,'P = ?',1426,556,78,P.white,a,'center');
}
function unknown(g: Stage,x: number,y: number,w: number,text: string,a: number) {
  g.rect([x,y,w,63],P.gold,1.5,a,false,true);
  ink(g,text,x+w/2,y+32,32,P.gold,a,'center');
}
export const riddleTime: Painter = (g,b) => {
  const a=on(b,'open',28), n=on(b,'params',17), d=on(b,'tokens',17), cards=on(b,'cards',17);
  fold(g,a); idleMemory(g,.17*a);
  inputs(g,[n,d,cards],a);
  timeLine(g,a);
  const factors=on(b,'tokens',25);
  ink(g,'work',664,416,38,P.white,a*(1-factors),'center');
  ink(g,'work(N, D)',664,416,40,P.white,a*factors,'center');
  ink(g,'work / day',664,521,36,P.white,a*(1-cards),'center');
  ink(g,'G × work / GPU-day',664,521,36,P.white,a*cards,'center');
  // Put the terms where they will be substituted in the next shot.
  term(g,'餐巾纸算账','Napkin math',213,642,26,P.lightCyan,a);
  const seek=on(b,'days',20), pulse=.82+.18*Math.cos((b.frame-b.row.cues.days)*Math.PI/58);
  unknown(g,623,624,384,'?  days',a*(.52+.48*seek)*pulse);
};

function paper(g: Stage, b: Clock) {
  const a=on(b,'sheet',34), head=on(b,'sparse',15), foot=on(b,'footnote',28);
  const n=on(b,'dense',20), h=on(b,'half',20);
  const x=1127,y=225,w=576;
  g.paper([x,y,w,283],a);
  ink(g,'NVIDIA H100 SXM',x+30,y+45,29,P.bg,a);
  line(g,x+30,y+78,x+w-29,y+78,P.axis,a,1.2);
  ink(g,'BFLOAT16 Tensor Core*',x+30,y+117,23,P.bg,a);
  ink(g,'1,979 teraFLOPS',x+w-29,y+117,28,P.bg,a*mix(.22,1,head),'right');
  line(g,x+30,y+154,x+w-29,y+154,P.axis,a,1);
  ink(g,'* With sparsity',x+31,y+194,29,P.bg,a*mix(.22,1,foot));
  g.text('NVIDIA H100 Datasheet',x+w-26,y+248,18,'source',{font:'serif',color:P.bg,align:'right',a});
  // 2:4 means two nonzero entries in each group of four, not two GPUs.
  const states=[1,0,1,0];
  states.forEach((v,i)=>{
    const bx=x+36+i*60;
    g.rect([bx,580,49,48],P.coral,1.6,foot);
    if(v)g.data([bx,580,49,48],P.orange,foot*.87);
  });
  term(g,'稀疏','2:4 sparsity',x+34,662,25,P.coral,foot);
  // Split a ruler representing the advertised throughput into equal halves.
  // A diagonal cuts the actual midpoint; only the dense half stays lit.
  const rx=x+315, rw=211;
  g.data([rx,586,rw/2,36],P.lightCyan,head*.88);
  g.data([rx+rw/2,586,rw/2,36],P.lightCyan,head*.88*mix(1,.18,h));
  line(g,rx+rw/2-12,634,rx+rw/2-12+24*h,634-59*h,P.coral,h,4);
  ink(g,'÷ 2',rx+rw/2,662,32,P.coral,h,'center');
  ink(g,'989.5 TFLOP/s',x+287,738,51,P.lightCyan,n,'center');
}
export const riddleWork: Painter = (g,b) => {
  fold(g); inputs(g,[1,1,1]); timeLine(g);
  idleMemory(g,.17*(1-on(b,'sheet',20)));
  const six=on(b,'six',16), sub=on(b,'substitute',25), result=on(b,'work',15);
  ink(g,'work(N, D)',664,416,40,P.white,1-six,'center');
  g.tex('6 N D',670,416,56,'formula',{color:P.gold,a:six*(1-sub),align:'center'});
  g.tex('6 \\times 70 \\times 10^9 \\times 15 \\times 10^{12}',670,401,40,'formula',{color:P.gold,a:sub*(1-result),align:'center'});
  g.tex('6.30 \\times 10^{24}\\text{ FLOPs}',670,416,50,'formula',{color:P.gold,a:result,align:'center'});
  const transfer=between(b,'substitute','work');
  for(let i=0;i<2;i++){
    const pulse=Math.sin(Math.PI*transfer);
    if(pulse>0)g.dot(mix(inputX[i]+inputW[i]/2,530+i*220,transfer),mix(348,377,transfer),4.5,inputColors[i],pulse);
  }
  const den=on(b,'denominator',25), peak=on(b,'dense',21);
  ink(g,'G × work / GPU-day',664,521,36,P.white,1-den,'center');
  ink(g,'G  ×',363,526,33,P.white,den);
  unknown(g,465,493,280,'peak',den*(1-peak));
  ink(g,'989.5 TFLOP/s',605,526,32,P.lightCyan,peak,'center');
  ink(g,'×  MFU  ×  s/day',774,526,30,P.white,den);
  term(g,'总工作量','Training FLOPs',211,650,26,P.gold,six);
  if(b.frame>=b.row.cues.sheet)paper(g,b);
};

function calendar(g: Stage, x: number, y: number, w: number, days: number, a: number) {
  const slot=w/5;
  for(let i=0;i<5;i++) {
    const f=clamp(days/30-i);
    g.rect([x+i*slot,y,slot-5,37],P.gold,1.3,a);
    if(f>0)g.data([x+i*slot,y,(slot-5)*f,37],P.gold,.88*a);
  }
}
export const resultDays = (6*70e9*15e12)/(1024*989.5e12*.5*86400);

export const riddleDays: Painter = (g,b) => {
  fold(g); inputs(g,[1,1,1]); timeLine(g);
  g.tex('6.30 \\times 10^{24}\\text{ FLOPs}',670,416,50,'formula',{color:P.gold,a:1,align:'center'});
  const mfu=on(b,'mfu',22), half=on(b,'half',18), c=on(b,'cards',18), peak=on(b,'rate',18),
    factor=on(b,'factor',18), sec=on(b,'seconds',18), daily=on(b,'daily',18), div=on(b,'divide',32);
  const stages:[string,string,number,string,number][]=[
    ['1,024','GPUs',c,P.gold,385],['989.5','TFLOP/s',peak,P.lightCyan,571],
    ['0.5','MFU',Math.max(factor,half),P.green,747],['86,400','s/day',sec,P.white,931]
  ];
  stages.forEach(([v,u,p,col,x],i)=>{
    ink(g,['G','989.5','η','s/day'][i],x,519,34,P.white,1-p,'center');
    ink(g,v,x,519,36,col,p,'center');
    ink(g,u,x,563,22,P.white,p,'center');
    if(i<3)ink(g,'×',x+[88,92,90][i],519,26,P.white,.65,'center');
  });
  const x=215,y=700,w=807,util=mix(1,.5,half);
  term(g,'日吞吐','FLOPs / day',x,648,26,P.green);
  g.rect([x,y,w,40],P.white,1.5,1,true);
  g.data([x,y,w*util,40],P.green,.84);
  for(let i=1;i<8;i++)line(g,x+w*i/8,y+42,x+w*i/8,y+53,P.axis,1,1.5);
  g.tex('4.38 \\times 10^{22}\\text{ FLOPs/day}',x+w,649,30,'formula',{color:P.green,a:daily,align:'right'});
  const answer=on(b,'days',16), month=on(b,'months',40);
  term(g,'稠密峰值','Dense peak',1124,138,30,P.lightCyan);
  ink(g,'989.5 TFLOP/s',1124,217,51,P.lightCyan);
  line(g,1124,293,1688,293,P.axis,1,1.4);
  term(g,'利用率','MFU',1124,342,28,P.green,mfu);
  ink(g,'0.5',1674,342,44,P.green,half,'right');
  ink(g,'? days',1124,507,77,P.gold,(.18+.72*div)*(1-answer));
  ink(g,resultDays.toFixed(1),1120,507,99,P.gold,answer);
  ink(g,'days',1401,527,43,P.gold,answer);
  ink(g,'≈ 144 days',1126,602,44,P.white,answer);
  calendar(g,1126,700,572,resultDays*month,Math.max(.18,answer));
  term(g,'近五个月','≈ 5 months',1697,778,27,P.gold,month,'right');
};
