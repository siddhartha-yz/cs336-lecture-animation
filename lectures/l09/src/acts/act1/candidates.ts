import {Clock, Stage, P, appear, axes, ease, glass, mix, retire, ring, sample,
  text, trace, travel, type XY} from './geometry';
import {bellForecast, digitErrors} from './observations';

const left=243,right=1650,limit=160000;
const nAt=(t:number)=>1000*(limit/1000)**t;
const toU=(n:number)=>Math.log(n/1000)/Math.log(limit/1000);
const observed=toU(9000);
// The rival is a shifted logarithm fitted to the four independent 1993 measurements.
// Both families pass within 0.0012 of each other at those sites, then separate.
const logarithm=(n:number)=>.05520309-.01015148*Math.log(n/1000-.84327991);
const ordinate=(e:number)=>698-5060*e;
const at=(n:number,width:number,fn:(n:number)=>number):XY=>[left+width*toU(n),ordinate(fn(n))];
function observations(g:Stage,width:number,a:number) {
  for(const [n,e] of digitErrors.slice(0,4))sample(g,left+width*toU(n),ordinate(e),P.cyan,a,8);
}

export function whyPower(g:Stage,b:Clock) {
  const a=appear(b,'tour'),asked=appear(b,'question'),fit=appear(b,'fit'),principle=appear(b,'principle');
  const width=right-left,h=left+width*observed;
  const mark=travel(b,'tour','question'),draw=travel(b,'testing','power');
  const open=travel(b,'where','empirical');
  const headings=[
    {x:222,w:662,color:P.gold,year:'1993 · Bell Labs Classifiers',yearCue:'bell',label:'Pure Empirical Curve Fitting?',cue:'fit'},
    {x:1020,w:682,color:P.purple,year:'2017 · Neural Networks',yearCue:'neural',label:'Principled Underlying Law?',cue:'principle'},
  ];
  for(const [i,s] of headings.entries()){
    glass(g,[s.x,132,s.w,81],s.color,a);
    const recall=a*retire(b,i?'nlp':s.yearCue);
    text(g,i?'Neural Scaling':'Classifier Error',s.x+34,173,30,recall,'left');
    trace(g,t=>[s.x+s.w-238+174*t,155+(i?33*t:36*(1-Math.exp(-3*t)))],
      i?P.gold:P.cyan,recall);
    if(i)text(g,'2001 · NLP Benchmarks',s.x+s.w/2,173,32,appear(b,'nlp')*retire(b,'neural'));
    text(g,s.year,s.x+s.w/2,173,32,appear(b,s.yearCue)*retire(b,s.cue));
    text(g,s.label,s.x+s.w/2,173,32,appear(b,s.cue));
  }
  text(g,'Observed Data Regime',left,273,31,a,'left');
  text(g,'Extrapolation Zone',right+43,273,31,asked,'right');
  axes(g,{left:left-23,right:right+54,top:317,bottom:743},a);
  g.line([h,315,h,727],P.gold,2.0,asked,false,true,true);
  for(const [j,[n,e]] of digitErrors.slice(0,4).entries()){
    const lit=ease((mark-.13*j)/.50);
    sample(g,left+width*toU(n),ordinate(e),P.cyan,lit,8);
  }
  for(const [fn,color] of [[bellForecast,P.gold],[logarithm,P.purple]] as const){
    const pos=(t:number)=>at(nAt(t),width,fn);
    trace(g,pos,color,draw,0,observed*draw,color===P.gold?5:2.5,color===P.purple);
    trace(g,pos,color,open,observed,mix(observed,.960,open),3.5+appear(b,'curves'),true);
    const [x,y]=pos(1);
    ring(g,x,y,34,P.white,asked,2.4+.7*appear(b,'justify'));
    text(g,'?',x,y,29,asked);
  }
  observations(g,width,draw);
  const smallProbe=travel(b,'student','pause'),site=mix(.03,observed-.025,smallProbe);
  ring(g,...at(nAt(site),width,bellForecast),13,P.cyan,draw*retire(b,'pause'));
  text(g,'Power Law (n⁻ᵅ)',354,649,28,appear(b,'power'),'left');
  text(g,'Logarithmic Fit',354,702,26,draw,'left');
  g.line([260,649,322,649],P.gold,3.6,draw);
  g.line([260,702,322,702],P.purple,3.4,draw,false,false,true);
  text(g,'观测区重合外推岔开 · Fit Overlap, Fork Ahead',228,811,31,draw*retire(b,'fit'),'left');
  text(g,'经验拟合还是定律 · Curve Fit vs Principle?',228,811,29,fit*retire(b,'shape'),'left');
  text(g,'幂律从何而来 · Why Power Laws?',228,811,34,appear(b,'shape'),'left');
  text(g,'1993 → 2017',1692,810,30,principle,'right');
  // The shared compositor freezes this pose and supplies its single x=960 timer
  // for [1891,2071). The bottom central lane is free for its entire swept circle.
}

export function candidate(g:Stage,b:Clock) {
  const contract=travel(b,'theory','candidate'),width=mix(right-left,630,contract);
  const fit=appear(b,'fit'),theory=appear(b,'theory'),physics=appear(b,'physics');
  const reject=appear(b,'valid',38),go=travel(b,'next','modern');
  const live=1-go,plotInk=retire(b,'modern',60),rightEdge=1695;
  // Keep the bare axes on the board between units, including the frame of the relabel.
  const axisTop=mix(317,266,travel(b,'honest','history'));
  axes(g,{left:left-23,right:mix(left+width+45,rightEdge,go),top:mix(axisTop,239,go),bottom:743});
  const pos=(fn:(n:number)=>number)=>(t:number)=>at(nAt(t),width,fn);
  // Anchor the shifted power at the same first observation and choose n₀ so
  // the zero-sample limit is 1. The measured-range slope still tends to −α.
  const floorError=.0255,amplitude=bellForecast(1000)-floorError,alpha=.756;
  const offset=1000/(((1-floorError)/amplitude)**(1/alpha)-1);
  const bounded=(n:number)=>floorError+amplitude*((n+offset)/(1000+offset))**(-alpha);
  const boundary=appear(b,'boundary'),valid=(n:number)=>mix(bellForecast(n),bounded(n),boundary);
  trace(g,pos(valid),P.gold,plotInk,0,observed,4);
  trace(g,pos(valid),P.gold,plotInk,observed,1,3.8,true);
  const rival=plotInk*mix(1,.16,reject);
  trace(g,pos(logarithm),P.purple,rival,0,observed,2.6,true);
  trace(g,pos(logarithm),P.purple,rival,observed,1,3.6,true);
  observations(g,width,plotInk*mix(.82,1,travel(b,'honest','history')));
  g.line([left+width*observed,323,left+width*observed,721],P.gold,1.8,live,false,false,true);
  glass(g,[221,152,669,88],P.cyan,fit*live);
  text(g,'Empirical Fit Confirmed',555,196,38,fit*live);
  text(g,'实为经验拟合 · Pure Empirical Fit',231,796,32,fit*retire(b,'valid'),'left');
  text(g,'No Unique Golden Rule',1685,171,40,appear(b,'golden')*live,'right',P.orange);
  // The two tests remove candidates for different reasons. The lower panel checks
  // a classifier's chance limit and asymptotic error floor. A shifted power
  // E∞ + A (n+n₀)⁻ᵅ can have both a finite low-data limit and a power-law tail.
  const x=1003,w=692,ly=255,py=502;
  glass(g,[x,ly,w,195],P.green,theory*live);
  text(g,'Statistical Learning Theory',x+31,ly+45,32,theory*live,'left');
  text(g,'Error Decay Rates',x+31,ly+102,25,appear(b,'learning')*live,'left');
  g.tex('\\varepsilon(n) - \\varepsilon_\\infty \\propto n^{-\\alpha}',x+31,ly+158,30,'formula',{a:appear(b,'rate')*live,align:'left',color:P.white,write:appear(b,'rate')});
  trace(g,t=>[x+422+217*t,ly+86+69*t],P.green,appear(b,'decay')*live);
  glass(g,[x,py,w,193],P.gold,physics*live);
  text(g,'Physics Boundary Limits',x+31,py+42,32,physics*live,'left');
  g.tex('n \\to 0',x+33,py+102,27,'formula',{a:physics*live,align:'left',color:P.white});
  g.tex('\\varepsilon(0) \\le 1',x+33,py+150,26,'formula',{a:appear(b,'boundary')*live,align:'left',color:P.white});
  g.tex('n \\to \\infty',x+344,py+102,27,'formula',{a:physics*live,align:'left',color:P.white});
  g.tex('\\varepsilon(n) \\to \\varepsilon_\\infty',x+344,py+150,26,'formula',{a:appear(b,'limits')*live,align:'left',color:P.white});
  const inset=appear(b,'limits')*live, ceilingY=py+79, floorY=py+152;
  g.line([x+520,ceilingY,x+650,ceilingY],P.white,1.5,inset);
  g.line([x+520,floorY,x+650,floorY],P.green,2,inset);
  trace(g,t=>[x+520+130*t,mix(floorY,ceilingY,(bounded(25*(256**t-1))-floorError)/(1-floorError))],P.gold,inset);
  const floor=ordinate(.0255);
  g.line([left+26,floor,left+width+3,floor],P.green,2.2,appear(b,'limits')*live,false,true,true);
  g.tex('\\varepsilon_\\infty',left+width,floor-49,26,'formula',{a:appear(b,'limits')*live,align:'right',color:P.white});
  const bad=at(limit,width,logarithm);
  g.line([bad[0]-10,bad[1]-10,bad[0]+10,bad[1]+10],P.coral,2.8,reject*live);
  g.line([bad[0]-10,bad[1]+10,bad[0]+10,bad[1]-10],P.coral,2.8,reject*live);
  text(g,'理论速率与极限筛镜 · Theory Rates & Physics Limits',1695,746,28,physics*live,'right');
  text(g,'自然候选非金律 · Natural Candidate, Not Law',1695,811,30,reject*retire(b,'modern'),'right');
  // Retire the old units before drawing log Error. Nothing interpolates between error units.
  const next=appear(b,'modern',24);
  text(g,'log Error',left-22,183,39,next,'left',P.white,'formula');
  text(g,'log n',rightEdge,797,35,next,'right',P.white,'formula');
  for(let i=1;i<=6;i++){
    const xTick=mix(left-23,rightEdge-22,i/7);
    g.line([xTick,743,xTick,753],P.axis,1.7,next);
    const y=743-i*69;
    g.line([left-31,y,left-23,y],P.axis,1.7,next);
  }
  const run=travel(b,'data','power'), ink=retire(b,'natural',32);
  const line=(t:number):XY=>[left+30+(rightEdge-left-112)*t,298+320*t];
  trace(g,line,P.gold,next*ink,0,run,4.6);
  // Equal horizontal log increments have the same vertical drop. These vertices
  // are calculated slope constructions, never fresh observations in the new units.
  for(const start of [.16,.51]){
    const [x1,y1]=line(start),[x2,y2]=line(start+.27),progress=ease((run-start)/.27);
    const xx=mix(x1,x2,progress),yy=mix(y1,y2,progress);
    g.path([[x1,y1],[xx,y1],[xx,yy]],P.cyan,2.4,ink*progress,true);
    for(let i=0;i<24;i++){
      const t=(i+.5)/24;
      if(progress>0)g.items.push({kind:'rect',box:[mix(x1,xx,i/24),y1,(xx-x1)/24,(yy-y1)*t],
        fill:P.cyan,st:0,a:.29*ink*progress,main:true});
    }
  }
  text(g,'Δ log n',line(.295)[0],line(.16)[1]-37,26,ink*run,'center',P.white,'formula');
}
