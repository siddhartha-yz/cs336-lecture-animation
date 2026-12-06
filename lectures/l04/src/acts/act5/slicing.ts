import {P,Stage,type Scene,type Pt,type Bounds,beat,ease,mix,txt,term,solid,line,path,signal,phase,
  hbrace,blendBox,focus,incoming,outgoing} from './ink';

// Two rows of eight FFNs. Splitting divides *width*, never the height or the budget.
const X=182,STEP=128,W=111,H=113,TOP=311,DY=144;
const coarsePicks=[2,11];
// One leftmost leaf in each row becomes shared; the remaining 31 stay in row order.
const SHARED=[0,32],PORTS=[9,18,29,37,46,57];
const finePicks=[...SHARED,...PORTS];
const isParentPick=(i:number)=>coarsePicks.includes(i);
const parent=(i:number):Bounds=>[X+(i%8)*STEP,TOP+Math.floor(i/8)*DY,W,H];
function child(i:number):Bounds{
  const [x,y,w,h]=parent(Math.floor(i/4));
  const width=(w-3*4)/4;
  return [x+(i%4)*(width+4),y,width,h];
}
function calipers(g:Stage,total:number,active:number,totalEq=0,activeEq=0){
  const x=X-6,X2=X+7*STEP+W+6;
  hbrace(g,x,X2,223,20,P.white,total);
  hbrace(g,x,X2,663,-20,P.white,active);
  // The tick marks do not move when the cells behind them are re-cut.
  for(let k=1;k<16;k++){
    const tx=mix(x,X2,k/16);
    line(g,tx,223,tx,223+(k%4?7:13),P.white,1.6,total);
  }
  term(g,'总参数','Total params',x,168,33,P.white,total);
  term(g,'激活算力','Active compute',x,727,33,P.white,active);
  txt(g,'16 units',X2,163,43,P.white,total*outgoing(totalEq),'right');
  g.tex('64 \\times \\tfrac{1}{4} = 16',X2,163,40,'formula',{color:P.gold,a:total*incoming(totalEq),align:'right'});
  txt(g,'2 units',X2,723,43,P.white,active*outgoing(activeEq),'right');
  g.tex('8 \\times \\tfrac{1}{4} = 2',X2,723,40,'formula',{color:P.gold,a:active*incoming(activeEq),align:'right'});
}
function knife(g:Stage,y:number,a:number){
  if(a<=0)return;
  for(let c=0;c<8;c++){
    const [x]=parent(c);
    line(g,x+W/4,y,x+3*W/4,y,P.gold,2,a);
    for(let j=1;j<=3;j++){
      const p=x+W*j/4;
      path(g,[[p-4,y+8],[p,y+18],[p+4,y+8]],P.gold,2.3,a);
      line(g,p,y,p,y+11,P.gold,2,a);
    }
  }
}
function bank(g:Stage,split:number,redistribute:number,selected:number){
  for(let i=0;i<16;i++){
    const [x,y,w,h]=parent(i),picked=isParentPick(i);
    const op=1-selected*(picked?0:.80);
    solid(g,x,y,w,h,P.blue,op*(1-split));
    if(picked)solid(g,x,y,w,h,P.gold,selected*(1-split));
    if(split<=0)continue;
    for(let j=0;j<4;j++){
      const n=4*i+j,[tx,ty,tw,th]=child(n);
      const pulse=mix(picked?1:0,finePicks.includes(n)?1:0,redistribute);
      // All four pieces occupy the parent's footprint before the kerfs open.
      const box=blendBox([x+j*w/4,y,w/4,h],[tx,ty,tw,th],split);
      g.data(box,P.cyan,split*mix(1,.20,selected));
      g.data(box,P.gold,split*selected*pulse);
    }
  }
}
const countX=1498;
function mixtures(g:Stage,a:number){
  term(g,'组合数','Mixtures',countX,309,32,P.lightCyan,a,'center');
}
function pairs(g:Stage,a:number){
  txt(g,'C(16, 2)',countX,400,44,P.white,a);
  txt(g,'120',countX,516,91,P.gold,a,'center','number');
}
export const budget:Scene=(g,b)=>{
  const t=beat(b,'total',35),v=beat(b,'active',35),two=beat(b,'two',20);
  const full=beat(b,'sixteen',30),q=beat(b,'knife',30);
  // The apparatus is already there while the engineer locks the two constraints.
  const op=.30+.70*full;
  calipers(g,.26+.74*t,.26+.74*v);
  bank(g,0,0,two);
  txt(g,'16 × FFN',X+500,605,33,P.lightCyan,op);
  term(g,'等预算','Iso-budget',countX,165,34,P.white,beat(b,'total',32),'center');
  mixtures(g,.36+.64*two);pairs(g,two);
  knife(g,267,q);
  term(g,'如何切分？','How to slice?',countX,682,32,P.gold,q,'center',q);
};
function choose(n:number,k:number){
  let v=1;for(let j=1;j<=k;j++)v=v*(n-j+1)/j;return Math.round(v);
}
const maximum=choose(64,8);
export const segmentation:Scene=(g,b)=>{
  const cut=beat(b,'cut',58),split=beat(b,'quarter',84),pick=beat(b,'eight',38);
  const sum=beat(b,'totalEq',23),sumK=beat(b,'activeEq',23);
  const roll=beat(b,'count',104),finish=beat(b,'billion',22);
  calipers(g,1,1,sum,sumK);
  bank(g,split,pick,1);
  // Each horizontal pass trims the same three inner boundaries in each full-width FFN.
  knife(g,mix(267,425,cut),1-beat(b,'quarter',64));
  knife(g,mix(430,565,split),cut*(1-split));
  const w=beat(b,'sixtyFour',25);
  txt(g,'16 × FFN',X+500,605,33,P.lightCyan,1-w);
  txt(g,'64 × ¼ FFN',X+365,605,33,P.lightCyan,w);
  txt(g,'Top-8',X+687,605,33,P.gold,pick);
  const fine=beat(b,'fine',30);
  term(g,'等预算','Iso-budget',countX,165,34,P.white,1-fine,'center');
  term(g,'细粒度切分','Fine-grained',countX,165,34,P.cyan,beat(b,'fine',25,22),'center',fine);
  const count=beat(b,'count',20),before=incoming(w)*outgoing(count);
  mixtures(g,outgoing(w)+incoming(count));
  term(g,'切分前','Before splitting',countX,309,32,P.lightCyan,before,'center',w);
  pairs(g,1-beat(b,'count',18,-18));
  txt(g,'C(64, 8) = ?',countX,658,33,P.white,before*pick);
  const start=beat(b,'count',20);
  txt(g,'C(64, 8)',countX,400,44,P.white,start);
  if(start>0){
    const value=Math.round(120*Math.exp(Math.log(maximum/120)*roll));
    txt(g,value.toLocaleString('en-US'),countX,515,55,P.gold,start*outgoing(finish),'center','number');
    g.tex('\\approx 4.4 \\times 10^9',countX,506,64,'formula',{color:P.gold,a:incoming(finish)});
    txt(g,maximum.toLocaleString('en-US'),countX,594,32,P.white,finish,'center','number');
  }
};

const hues=[P.cyan,P.magenta,P.lightCyan,P.purple,P.blue];
function isolated(i:number):Bounds{
  const row=Math.floor(i/32),col=i%32;
  if(col===0)return [323+row*59,323,45,182];
  return [671+(col-1)*34,311+row*132,26,107];
}
export const shared:Scene=(g,b)=>{
  const old=1-beat(b,'separate',27),out=beat(b,'separate',136,21);
  const headings=beat(b,'sharedOn',36),shared=beat(b,'sharedOn',38);
  const seats=beat(b,'seats',27);
  const bypass=beat(b,'bypass',36),all=beat(b,'all',25),top=beat(b,'top',35);
  const absorb=beat(b,'absorb',110),free=beat(b,'free',60);
  calipers(g,old,old,1,1);
  term(g,'细粒度切分','Fine-grained',countX,165,34,P.cyan,old,'center');
  mixtures(g,old);
  txt(g,'C(64, 8)',countX,400,44,P.white,old);
  g.tex('\\approx 4.4 \\times 10^9',countX,506,64,'formula',{color:P.gold,a:old});
  txt(g,maximum.toLocaleString('en-US'),countX,594,32,P.white,old,'center','number');
  txt(g,'64 × ¼ FFN',X+365,605,33,P.lightCyan,old);
  txt(g,'Top-8',X+687,605,33,P.gold,old);
  term(g,'共享专家','Shared experts',373,195,38,P.green,headings,'center',headings);
  term(g,'路由专家','Routed experts',1195,195,41,P.white,headings,'center',headings);
  for(let i=0;i<64;i++){
    const dst=isolated(i),[x,y,w,h]=blendBox(child(i),dst,out);
    const hot=finePicks.includes(i);
    if(SHARED.includes(i)){
      solid(g,x,y,w,h,P.gold,1-shared);
      solid(g,x,y,w,h,P.green,shared);
    }else{
      solid(g,x,y,w,h,P.cyan,focus(hot?1:0)*(1-free));
      solid(g,x,y,w,h,hues[i%hues.length],focus(hot?1:0)*free);
      solid(g,x,y,w,h,P.gold,hot?(1-free):0);
      if(hot)solid(g,x,y,w,6,P.gold,free);
      // One repeated grammar stripe per routed expert retracts into the shared branch.
      const stripe=out*(1-absorb);
      solid(g,x+3,y+h-14,w-6,5,P.orange,stripe);
    }
  }
  const input:Pt=[375,719],fork:Pt=[375,625],routed:Pt=[1199,625];
  const feed:Pt[]=[input,fork,[744,625]],dispatch:Pt[]=[[938,625],routed,[1199,573]];
  path(g,feed,P.blue,2.5,bypass);
  path(g,dispatch,P.blue,2.5,bypass);
  g.glass([756,591,170,68],P.blue,bypass);
  txt(g,'Router',841,626,34,P.white,bypass,'center','anchor');
  for(const x of [345.5,404.5]){
    const direct:Pt[]=[input,fork,[x,625],[x,523]];
    path(g,direct,P.white,2.7,bypass);
    signal(g,direct,phase(b,'bypass',104),P.green,bypass,7);
  }
  const tick=phase(b,'bypass',104);
  if(tick<.55)signal(g,feed,tick/.55,P.gold,bypass,7);
  if(tick>.60)signal(g,dispatch,(tick-.60)/.40,P.gold,bypass,7);
  g.dot(...input,9,P.white,out,true);
  g.tex('x_t',326,719,34,'formula',{color:P.white,a:out});
  txt(g,'2 / 8',373,251,28,P.white,seats*(1-bypass));
  txt(g,'100%',259,566,35,P.green,all);
  txt(g,'Top-6 / 62',1341,627,34,P.gold,top);
  txt(g,'2 + 6 = 8',1199,753,49,P.white,beat(b,'fixed',29));
  // Six packets, rather than sixty-two superimposed curves, carry the duplicate pattern home.
  for(const [j,i] of PORTS.entries()){
    const [x,y,w]=isolated(i);
    const t=ease((b.frame-b.row.cues.absorb-j*7)/78);
    if(t<=0||t>=1)continue;
    const target=isolated(SHARED[j%2]);
    const px=mix(x+w/2,target[0]+target[2]/2,t),py=mix(y+66,399,t)-98*Math.sin(Math.PI*t);
    solid(g,px-9,py-3,18,6,P.orange,Math.sin(Math.PI*t));
  }
  for(const i of SHARED){
    const [x,y,w,h]=isolated(i);
    for(let j=0;j<3;j++)solid(g,x+7,y+h-47+j*11,w-14,4,P.orange,absorb);
  }
};
