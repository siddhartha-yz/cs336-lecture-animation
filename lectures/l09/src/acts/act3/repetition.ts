import {Stage, Clock, P, anchor, axes, bracket, contact, credit, curve, ease, enter, ink,
  mix, observed, ring, travel, until, type Point} from './marks';
import {epochObservations, freshProfile, repeatProfile, repeatScale} from './measurements';

// Two contiguous four-position excerpts from the signed English narration.
// The word “the” occurs in both documents. Both positions count towards U.
const documents=['the','same','seed','text','the','whole','parallel','line'];
const stripes=[P.cyan,P.lightCyan,P.blue,P.cyan,P.purple,P.magenta,P.pink,P.purple];
const ledgerBottom=730, counterX=[374,551];
function counters(g: Stage, unique: number, seen: number, scale: number, a: number, cap: number) {
  g.path([[288,512],[288,ledgerBottom],[657,ledgerBottom]],P.axis,1.9,a,true);
  [unique,seen].forEach((v,i)=>{
    const h=scale*v, x=counterX[i];
    if(h>0)g.data([x-38,ledgerBottom-h,76,h],i?P.gold:P.cyan,.88*a);
  });
  const y=ledgerBottom-scale*unique;
  g.line([counterX[0]-56,y-8,counterX[0]+56,y-8],P.coral,3.3,cap,false,true);
  ink(g,'Unique U',counterX[0],773,28,a);ink(g,'Seen D',counterX[1],773,28,a);
}
export function tokens(g: Stage,b: Clock) {
  const a=enter(b,'open',20),reread=enter(b,'second'),account=enter(b,'track');
  const left=248,right=1672,pitch=(right-left)/8;
  // A single read head makes two continuous rewind trips. The counters integrate
  // only forward reads, so flying back to the start never subtracts from D.
  const first=travel(b,'open','positions'),back=travel(b,'positions','second');
  const second=travel(b,'second','double'),again=travel(b,'standard','stream');
  const third=travel(b,'stream','separate');
  const read=first+second+third, position=first-back+second-again+third;
  const x=mix(left+10,right-10,position);
  const lift=74*(Math.sin(Math.PI*back)+Math.sin(Math.PI*again));
  ink(g,'Document A',left,160,32,a,'left');ink(g,'Document B',left+4*pitch,160,32,a,'left');
  documents.forEach((value,j)=>{
    const xx=left+j*pitch, c=j<4?P.cyan:P.purple;
    g.glass([xx,229,pitch-4,91],c,a);
    ink(g,value,xx+(pitch-4)/2,275,34,a);
    g.data([xx,342,pitch-4,17],stripes[j],.87*a);
    ink(g,'p'+['₁','₂','₃','₄','₅','₆','₇','₈'][j],xx+(pitch-4)/2,398,26,a,'center',P.white,'formula');
  });
  g.path([[left,209],[left,198],[right-4,198],[right-4,209]],P.axis,1.7,a,true);
  // Stay below the document headers on the return: the path above the tape
  // is compressed vertically into its own narrow clearance lane.
  contact(g,x,227-lift*.21,P.gold,a);
  g.line([x,320,x,354],P.gold,3.1,a,false,true);
  counters(g,first,read,61,a,enter(b,'positions'));
  ink(g,'Token positions',275,468,29,a,'left');
  const laneX=871, w=787;
  ink(g,'Processed stream',laneX,468,32,a,'left');
  [first,second,third].forEach((pass,k)=>{
    const y=535+k*72;
    ink(g,['I','II','III'][k],laneX-36,y+15,25,a,'right');
    for(let j=0;j<8;j++){
      const xx=laneX+j*w/8, ww=w/8-5;
      g.rect([xx,y,ww,30],P.axis,1.2,a*.8,true);
      const fill=Math.min(1,Math.max(0,8*pass-j));
      if(fill>0)g.data([xx,y,ww*fill,30],stripes[j],.86*a);
    }
  });
  bracket(g,laneX,laneX+w-5,724,11,P.gold,enter(b,'total'));
  const same=travel(b,'same','cap'),compareX=laneX+44+(w-96)*same;
  g.path([[compareX,569],[compareX,602]],P.white,2.5,enter(b,'same')*until(b,'standard'),true);
  const extra=travel(b,'separate','scarce'),jawX=625;
  g.path([[jawX-10,669],[jawX,669],[jawX,669-122*extra],[jawX-10,669-122*extra]],
    P.gold,2.5,enter(b,'separate'),true);
  ink(g,'D = U',1648,777,31,enter(b,'positions')*until(b,'second'),'right',P.gold,'formula');
  ink(g,'D = 2U',1648,777,31,enter(b,'double')*until(b,'stream'),'right',P.gold,'formula');
  ink(g,'D = 3U',1648,777,31,enter(b,'separate'),'right',P.gold,'formula');
  anchor(g,b,'open','second','独有词元位置 U · Unique Positions U',246,838,31);
  anchor(g,b,'second','track','已读词元总数 D · Total Tokens Seen D',246,838,31);
  anchor(g,b,'track',null,'复读令两计数分道 · Repetition Splits D & U',246,838,31);
  // Link the second occurrence of the same word to its distinct position.
  const compare=travel(b,'fix','unique');
  for(const j of [0,4])g.line([left+j*pitch+27,333,left+j*pitch+pitch-31,333],P.white,2.1,compare*(1-reread));
  g.line([688,730,766,730],P.gold,2.2,account,true);
}

// Redraw the curves through their registered centres on the original log-epoch
// abscissa. Markers are reserved for the measured models in Fig. 1 (left).
const paperX=(epochs: number)=>mix(873,1571,Math.log(epochs)/Math.log(100));
const paperY=(loss: number)=>mix(569,298,(loss-2.18)/(.72));
function profileValue(profile: number[][], epoch: number) {
  let j=0;
  while(j<profile.length-2 && profile[j+1][0]<epoch)j++;
  const [a,l]=profile[j],[z,h]=profile[j+1];
  return mix(l,h,Math.log(epoch/a)/Math.log(z/a));
}
function paperChart(g: Stage,b: Clock,a: number,epoch: number) {
  if(a<=0)return;
  g.paper([737,158,947,536],a);
  ink(g,'Return on compute when repeating',782,207,35,a,'left',P.bg);
  ink(g,'Final test loss',780,263,24,a,'left',P.bg);
  g.line([1048,256,1090,256],P.bg,3.3,a);
  ink(g,'Repeat fit',1118,256,23,a,'left',P.bg);
  g.line([1273,256,1315,256],P.bg,3.6,a,false,false,true);
  ink(g,'Fresh projection',1344,256,23,a,'left',P.bg);
  axes(g,{left:852,right:1606,top:292,bottom:578},a,P.bg);
  for(const loss of [2.2,2.4,2.6,2.8]){
    const y=paperY(loss);g.line([840,y,852,y],P.bg,1.6,a);
    ink(g,loss.toFixed(1),815,y,23,a,'right',P.bg);
  }
  for(const epoch of [1,4,10,40,100]){
    const x=paperX(epoch);g.line([x,578,x,589],P.bg,1.5,a);
    ink(g,String(epoch),x,617,24,a,'center',P.bg);
  }
  ink(g,'Epochs',974,655,25,a,'left',P.bg);
  const base=enter(b,'repeat'),future=enter(b,'fresh');
  const fn=(profile: number[][])=>(t: number): Point=>[paperX(100**t),paperY(profileValue(profile,100**t))];
  curve(g,fn(freshProfile),P.bg,a*future,0,1,4.5,true,68);
  curve(g,fn(freshProfile),P.blue,a*future,0,1,2.1,true,68);
  curve(g,fn(repeatProfile),P.bg,a*base,0,1,4.4,false,68);
  // The grey-backed projection on the printed figure is a fit, including
  // its flat right tail. There are no empirical markers in that tail.
  epochObservations.forEach(([n,loss])=>observed(g,paperX(n),paperY(loss),P.gold,a*base,5.3,P.bg));
  const x=paperX(epoch),y=paperY(profileValue(repeatProfile,epoch));
  const scan=a*enter(b,'recipe');
  g.line([x,293,x,576],P.bg,4.2,scan*.95,false,true);
  g.line([x,293,x,576],P.gold,2.6,scan,false,true);
  ring(g,x,y,12,P.bg,scan,2.5);
  // Magnification of the same two source traces at passes 2–7. The small
  // but nonzero four-pass gap is visible without exaggerating the main axes.
  const detail=a*enter(b,'near')*until(b,'past');
  g.rect([1209,307,356,107],P.bg,1.4,detail,true);
  const ix=(n: number)=>mix(1228,1545,Math.log(n/2)/Math.log(3.5));
  const iy=(v: number)=>mix(398,323,(v-2.45)/.25);
  const reach=mix(2,7,travel(b,'near','penalty'));
  for(const [i,pr] of [repeatProfile,freshProfile].entries())
    curve(g,n=>[ix(n),iy(profileValue(pr,n))],P.bg,detail,2,reach,i?2:2.7,!!i);
  for(const [n,loss] of epochObservations){
    if(n>=2)observed(g,ix(n),iy(loss),P.gold,detail*ease((reach-n+.1)/.45),3.6,P.bg);
  }
  credit(g,'Muennighoff et al., 2023',1650,656,a,P.bg);
}

export function discount(g: Stage,b: Clock) {
  const a=enter(b,'open',18),paper=enter(b,'paper',33)*until(b,'weight',34);
  const newWeights=enter(b,'weight',30),early=a*until(b,'paper',25);
  const scan=travel(b,'train','four'),beyond=travel(b,'past','dashed');
  const epoch=4**scan * 10**beyond;
  const scale=mix(61,Math.min(61,196/epoch),enter(b,'recipe'));
  const displayed=mix(3,epoch,travel(b,'open','study'));
  counters(g,1,mix(displayed,1+4*travel(b,'weight','fifth'),newWeights),mix(scale,38,newWeights),a,a);
  ink(g,'Fixed unique text',246,208,35,a,'left');
  ink(g,'U',245,300,66,a,'left',P.cyan,'formula');
  // Keep the actual document identities beside the U readout when paper
  // leaves. The shrinking marginal blocks to the right refer to this one tape.
  stripes.forEach((color,j)=>g.data([338+j*41,263,37,51],color,.87*a));
  bracket(g,338,662,330,12,P.cyan,a);
  const rep=enter(b,'repeat');
  ink(g,'D / U',245,418,39,rep,'left',P.gold,'formula');
  ink(g,'= 1',399,419,36,enter(b,'recipe')*until(b,'train'),'left',P.white,'number');
  ink(g,'≈ 4 epochs',399,419,32,enter(b,'four')*until(b,'past'),'left',P.white,'number');
  ink(g,'> 4 epochs',399,419,32,enter(b,'past')*until(b,'weight'),'left',P.white,'number');
  ink(g,'= 5',399,419,32,enter(b,'fifth'),'left',P.white,'number');
  // A matched compute bracket is already in place as the paper enters.
  for(const [j,key] of ['Repeated text','Fresh tokens'].entries()){
    const y=286+j*180;
    ink(g,key,798,y,35,early,'left');
    for(let k=0;k<8;k++)g.data([801+k*99,y+48,91,48],j?P.green:stripes[k],.87*early);
  }
  bracket(g,797,1626,645,19,P.white,early);
  paperChart(g,b,paper,epoch);
  const wx=882,baseY=632;
  ink(g,'D′ = U + U R* (1 − exp(−R/R*))',742,202,39,newWeights,'left',P.white,'formula');
  ink(g,'R = D/U − 1',742,268,29,enter(b,'decay'),'left',P.white,'formula');
  ink(g,'Added effective tokens',742,336,30,newWeights,'left');
  const completion=travel(b,'weight','fifth');
  for(let j=0;j<5;j++){
    const x=wx+164*j;
    const delta=j===0?1:repeatScale*(Math.exp(-(j-1)/repeatScale)-Math.exp(-j/repeatScale));
    const lit=ease(5*completion-j+.12),height=226*delta*lit;
    if(height>0)g.data([x-39,baseY-height,78,height],P.green,.88*newWeights);
    g.line([x-52,baseY,x+52,baseY],P.white,1.5,newWeights);
    ink(g,j===4?'5+':String(j+1),x,baseY+44,29,newWeights);
  }
  ink(g,'Epoch',739,baseY+44,25,newWeights,'left');
  g.line([832,716,1631,716],P.green,2.1,newWeights,true,true);
  ink(g,'ΔD′ > 0',1656,768,30,enter(b,'helps'),'right',P.green,'formula');
  anchor(g,b,'four','past','四遍内近乎无损 · ~4 Epochs Near-Fresh',243,837,32);
  anchor(g,b,'past','weight','超四遍落后新数据 · Diverges Past 4 Passes',243,837,32);
  anchor(g,b,'weight',null,"指数衰减有效数据 · Diminishing Effective D'",243,837,32);
}
