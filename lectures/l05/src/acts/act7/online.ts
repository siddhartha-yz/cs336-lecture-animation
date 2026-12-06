import type {Stage} from '../../stage';
import {P, bracket, compact, correction, ease, enter, line, logits, mass, math, max0, max1, mix,
  newSum, oldSum, shifted, smooth, term, type Draw} from './ink';

const floor=569;
const col=(i:number)=>223+i*94+(i>=4?56:0);
const tileMid=(i:number)=>(col(i*4)+col(i*4+3))/2;
const ink=(i:number)=>i<4?P.lightCyan:P.gold;
const rawH=logits.map(x=>325*x/max1);
const unitH=254;
const barW=55;

function rail(g:Stage,i:number,a:number){
  const x=col(i*4)-47;
  bracket(g,x,floor+88,376,i===0?P.lightCyan:P.gold,a,11);
  math(g,'Tile '+(i+1),tileMid(i),floor+127,29,i===0?P.lightCyan:P.gold,a);
}
function bars(g:Stage,heights:number[],params:{old:number;arrive:number;labels:number;ghost?:number;scan?:number;peak?:number}){
  for(let i=0;i<8;i++){
    const old=i<4, a=old?params.old*(params.scan===undefined?1:.22+.78*smooth(params.scan*4,i,1)):
      params.arrive*(i===5?(params.peak??1):1);
    const x=col(i)+(old?0:56*(1-params.arrive));
    if(old&&params.ghost)g.rect([x-barW/2,floor-unitH*shifted[i],barW,unitH*shifted[i]],
      P.lightCyan,1.5,params.ghost,false,true);
    g.data([x-barW/2,floor-heights[i],barW,heights[i]],ink(i),a);
    math(g,'ln '+mass[i],x,floor+40,25,P.white,a*params.labels);
  }
}
export const riddle: Draw=(g,b)=>{
  const scanned=enter(b,'old',70),mx=enter(b,'maximum'),stored=enter(b,'mass');
  const arrive=enter(b,'arrive',52),higher=enter(b,'higher'),locked=enter(b,'lock',40),ask=enter(b,'ask');
  term(g,'分数','Logits',181,135,39);
  term(g,'寄存器','Registers',1147,135,39);
  rail(g,0,1);rail(g,1,.17+.83*arrive);
  const dim=1-.80*locked;
  bars(g,rawH,{old:dim,arrive,labels:1,scan:enter(b,'stream',155),peak:higher});
  const xx=col(2),yy=floor-rawH[2];
  line(g,179,yy-22,553,yy-22,P.lightCyan,mx*dim,2,false,true);
  g.tex('m_0',xx,yy-56,30,'formula',{color:P.lightCyan,a:mx*dim});
  const top=floor-rawH[5];
  line(g,606,top-22,979,top-22,P.gold,higher,2,false,true);
  g.tex('m_1 > m_0',col(5),top-59,32,'formula',{color:P.gold,a:higher});
  g.tex('m_0 = \\ln 8',1148,262,42,'formula',{color:P.lightCyan,a:mx,align:'left'});
  g.tex('\\ell_0 = \\sum \\exp(x - m_0)',1148,347,36,'formula',{color:P.white,a:scanned,align:'left',write:scanned});
  g.rect([1148,408,470,42],P.lightCyan,1.5,scanned,true);
  let x=1148;
  for(const v of shifted.slice(0,4)){
    const w=470*v/oldSum;
    g.data([x,408,w,42],P.cyan,stored);x+=w;
  }
  g.tex('\\ell_0 = '+compact(oldSum),1148,500,34,'formula',{color:P.lightCyan,a:stored,align:'left'});
  g.tex('m_1 = \\ln 16',1148,580,38,'formula',{color:P.gold,a:higher,align:'left'});
  // The question occupies its own lane; story.ts owns the timer at (960, 836).
  g.tex('\\ell_0 \\times',1150,699,50,'formula',{color:P.white,a:ask,align:'left'});
  g.rect([1320,642,222,111],P.gold,2.4,ask,true,true);
  math(g,'?',1431,699,72,P.gold,ask);
  term(g,'已读','No reread',tileMid(0),765,28,P.lightCyan,locked,'center');
};

export const rescale: Draw=(g,b)=>{
  const algebra=enter(b,'identity',42),old=enter(b,'old'),factor=enter(b,'factor');
  const scale=enter(b,'scale',80),safe=enter(b,'safe'),add=enter(b,'add',50),exact=enter(b,'exact');
  const ratio=mix(1,correction,scale);
  const h=shifted.map((v,i)=>mix(rawH[i],unitH*v*(i<4?ratio:1),algebra));
  term(g,'分数','Logits',181,135,39,P.white,1-algebra);
  term(g,'平移指数','Shifted weights',181,135,39,P.white,algebra);
  const change=enter(b,'exponents',55);
  term(g,'寄存器','Registers',1147,135,39,P.white,1-smooth(change,0,.44));
  term(g,'重标定','Rescaling',1147,135,39,P.white,smooth(change,.54,.46));
  rail(g,0,1);rail(g,1,1);
  bars(g,h,{old:.20+.8*algebra,arrive:1,labels:1-algebra,ghost:scale*.40});
  for(let i=0;i<8;i++)math(g,compact(shifted[i]*(i<4?ratio:1)),col(i),floor+40,26,ink(i),algebra);
  g.tex('\\exp(x - m_1)',1148,249,40,'formula',{color:P.white,a:algebra,align:'left',write:algebra});
  g.tex('= \\exp(x - m_0) \\cdot r',1148,321,40,'formula',{color:P.white,a:old,align:'left',write:old});
  const slot=1-enter(b,'identity',65);
  g.tex('\\ell_0 \\times',1150,699,50,'formula',{color:P.white,a:slot,align:'left'});
  g.rect([1320,642,222,111],P.gold,2.4,slot,true,true);
  math(g,'?',1431,699,72,P.gold,slot);
  g.tex('r = \\exp(m_0 - m_1)',1148,430,42,'formula',{color:P.gold,a:factor,align:'left',write:factor});
  g.tex('= \\frac{8}{16} = \\frac{1}{2}',1180,504,32,'formula',{color:P.gold,a:factor,align:'left'});
  g.tex('0 < r \\le 1',1148,586,31,'formula',{color:P.gold,a:safe,align:'left'});
  // A moving reference mark measures the same contraction as the four blue weights.
  const rx=1157,rw=462,ry=666;
  line(g,rx,ry,rx+rw,ry,P.gold,factor,2);
  for(const [v,lab] of [[0,'0'],[.5,'½'],[1,'1']] as const){
    line(g,rx+v*rw,ry-8,rx+v*rw,ry+8,P.gold,factor,1.6);
    math(g,lab,rx+v*rw,ry+42,27,P.white,factor);
  }
  g.dot(rx+rw*ratio,ry,8,P.gold,factor,true);
  g.tex('\\ell_0 \\times r = 1',tileMid(0),236,30,'formula',{color:P.lightCyan,a:smooth(scale,.80,.20)});
  g.tex('\\sum \\exp(x - m_1) = '+compact(newSum),tileMid(1),236,28,'formula',{color:P.gold,a:add});
  g.tex('\\ell_1 = r\\,\\ell_0 + \\sum \\exp(x - m_1) = 1 + 2 = 3',180,776,34,'formula',{color:P.green,a:add,align:'left',write:add});
  term(g,'代数误差','Error = 0.000',1148,777,31,P.green,exact);
  math(g,'Milakov & Gimelshein, 2018',1148,838,22,P.white,factor,'left','source');
};

// Each column of the two-feature value example is a basis vector. The same
// scalar rescales both registers; the division happens only after all tiles.
export const accumulate: Draw=(g,b)=>{
  const output=enter(b,'output'),reg=enter(b,'register'),pair=enter(b,'pair'),scale=enter(b,'scale',70);
  const add=enter(b,'add',65),div=enter(b,'divide',56),once=enter(b,'once');
  const r=mix(1,correction,scale), l=oldSum*r+newSum*add;
  term(g,'平移指数','Shifted weights',181,135,39);
  term(g,'片上累加','On-chip accumulation',1030,135,37,P.white,.35+.65*output);
  const colors=[P.lightCyan,P.gold];
  for(let k=0;k<2;k++){
    const x=273+351*k, top=620, unit=151, a=k===0?1:.18+.82*pair, m=k===0?r:1;
    let y=top;
    for(const z of shifted.slice(k*4,k*4+4)){
      const h=unit*m*z;
      g.data([x,y-h,157,h],colors[k],a); y-=h;
    }
    // The dotted outline is the previous register extent, not another tile read.
    if(k===0)g.rect([x,top-oldSum*unit,157,oldSum*unit],P.lightCyan,1.3,scale*.55,true,true);
    math(g,k===0?'Tile 1':'Tile 2',x+78,660,31,colors[k],a);
    math(g,k===0?'v = (1, 0)':'v = (0, 1)',x+78,708,32,P.white,a);
    math(g,'Σ = '+compact((k===0?oldSum:newSum)*m),x+78,280,38,colors[k],a);
  }
  g.tex('r = \\exp(m_0 - m_1)',181,797,42,'formula',{color:P.gold,a:.65+.35*enter(b,'same'),align:'left'});
  const gx=1030,gy=307,gw=657,gh=353,a=.22+.78*output;
  g.glass([gx,gy,gw,gh],P.green,a);
  math(g,'A   (Bᵣ × d)',gx+36,gy+54,38,P.white,a*(1-smooth(div,0,.40)),'left');
  math(g,'O   (Bᵣ × d)',gx+36,gy+54,38,P.white,a*smooth(div,.55,.45),'left');
  math(g,'ℓ = '+compact(l),gx,224,48,P.gold,.28+.72*reg,'left');
  for(let k=0;k<2;k++){
    const y=gy+140+k*118;
    const v=(k===0?oldSum*r:newSum*add)/mix(1,l,div);
    math(g,k===0?'d₁':'d₂',gx+44,y,32,P.white,a);
    line(g,gx+103,y+24,gx+423,y+24,P.green,a,1.4);
    if(v>.001) g.data([gx+103,y-14,158*v,27],colors[k],a);
    math(g,div===1?(k===0?'1 / 3':'2 / 3'):compact(v),gx+536,y,38,P.white,a);
  }
  math(g,'A ← r A + exp(Sᵢⱼ − m₁) Vⱼ',gx,721,39,P.green,output*(1-smooth(div,0,.40)),'left');
  math(g,'O = A / ℓ',gx,721,46,P.green,smooth(div,.55,.45),'left');
  term(g,'行末一次','One division',gx,783,30,P.white,once);
};
