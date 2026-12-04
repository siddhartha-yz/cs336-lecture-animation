import {Stage, Clock, P, anchor, bracket, contact, credit, enter, ink, mix, observed, travel, until} from './marks';

// The source pools retain their order while the compute window changes. E, D,
// C, A, B, F are the quality-sorted buckets on CS336 p.26 (Goyal et al.).
const buckets=['E','D','C','A','B','F'];
const colors=[P.green,P.green,P.cyan,P.blue,P.axis,P.axis];
const start=270, end=1644;
function gate(g: Stage,x: number,y: number,a: number) {
  g.path([[x-13,y-25],[x,y-25],[x,y+40],[x-13,y+40]],P.gold,3,a,true);
  contact(g,x,y-29,P.gold,a);
}
export function filtering(g: Stage,b: Clock) {
  const a=enter(b,'open',19),narrow=enter(b,'small'),wide=enter(b,'frontier');
  const unit=(end-start)/6, nX=start+unit-.5;
  ink(g,'Higher Quality',start,156,31,a,'left');ink(g,'Lower Quality',end,156,31,a,'right');
  buckets.forEach((name,i)=>{
    const x=start+i*unit,c=colors[i];
    // A bucket is many documents. Source membership stays visible even in the
    // desaturated tail, and no document moves when the admission gate opens.
    for(let j=0;j<8;j++){
      const left=x+j*unit/8;
      g.data([left,202,unit/8-2,111],c,.84*a);
    }
    ink(g,name,x+unit/2,355,27,a);
  });
  const compare=enter(b,'paper')*until(b,'small');
  const sample=mix(start+unit*.42,end-unit*.42,travel(b,'paper','filter'));
  g.path([[sample-9,214],[sample,224],[sample+9,214]],P.white,2.7,compare,true);
  g.line([sample,224,sample,305],P.white,2.2,compare,false,true);
  const focus=travel(b,'small','clean'),admit=travel(b,'optimal','fresh');
  const smallGate=mix(start+unit*3,nX,focus),largeGate=mix(nX,start+unit*3,admit);
  const smallY=451, largeY=631;
  for(const [j,y] of [smallY,largeY].entries()){
    const on=mix(.27,1,j?wide:narrow)*a,mouth=j?largeGate:smallGate;
    g.line([start,y+21,end,y+21],P.axis,2.0,a,false,true);
    for(let k=0;k<36;k++){
      const x=start+k*(end-start)/36,w=(end-start)/36-4;
      const fraction=Math.min(1,Math.max(0,(mouth-x)/w));
      const color=colors[Math.trunc(k/6)]; // fixed bucket membership, independent of frame
      if(fraction>0)g.data([x,y,w*fraction,33],color,.87*on);
    }
    gate(g,mouth,y,on);
  }
  ink(g,'Small Compute Budget',end,410,31,a,'right');
  ink(g,'Frontier Compute Budget',end,582,31,a,'right');
  bracket(g,start,smallGate,smallY+47,12,P.gold,narrow);
  const pass=travel(b,'clean','frontier');
  const head=mix(start+4,nX-4,pass);
  g.line([head,smallY-5,head,smallY+37],P.white,3,enter(b,'clean')*until(b,'frontier'),false,true);
  ink(g,'1 pass',nX+57,smallY+67,28,enter(b,'clean'),'left');
  // The upper return loop is confined to the unused space between the gates.
  const warning=enter(b,'strict')*(1-admit),t=travel(b,'repeat','more');
  const loop=(s: number): [number,number]=>[start+unit*(.50+.45*Math.cos(2*Math.PI*s)),563+22*Math.sin(2*Math.PI*s)];
  const loopPoints=Array.from({length:49},(_,j)=>loop(j/48));g.path(loopPoints,P.coral,2.8,warning,true);
  g.dot(...loop(2.6*t),6,P.coral,warning);ink(g,'Repeated pool',721,563,25,warning*until(b,'optimal'),'left',P.white);
  ink(g,'10× compute',926,750,28,wide,'right',P.gold,'number');
  bracket(g,start,largeGate,largeY+52,15,P.gold,wide);
  ink(g,'Fresh documents',start,largeY+113,28,enter(b,'loose'),'left');
  const improvement=enter(b,'trade');
  // The paper measures ImageNet top-1 error. These two markers share the
  // rightmost measured compute budget on p.26; they are not LM loss values.
  ink(g,'ImageNet error · 640M samples',end,699,26,improvement,'right');
  g.line([1086,744,1633,744],P.axis,2,improvement,false,true);
  observed(g,1121,744,P.green,improvement,7);
  observed(g,1586,744,P.coral,improvement,7);
  g.line([1564,744,1143,744],P.green,2.6,improvement,true);
  ink(g,'E+D+C  ≈ 0.58',1121,790,24,improvement);
  ink(g,'E only  ≈ 0.68',1586,790,24,improvement);
  // Leave four neutral ticks in register with the incoming loss chart. No
  // numeric conversion is made between filtering rank and seed-token count.
  const ticks=enter(b,'discount');
  for(let k=0;k<4;k++){
    const x=mix(538,1510,k/3);
    g.line([x,largeY+12,x,largeY+30],P.white,2.3,ticks);
  }
  anchor(g,b,'open','small','质量排序语料带 · Quality-Ranked Corpus',258,821,32);
  anchor(g,b,'small','optimal','小算力严苛精筛 · Strict Filter at Low FLOPs',258,821,32);
  anchor(g,b,'optimal',null,'大算力动态放宽 · Looser Filter at Scale',258,821,32);
  credit(g,'Goyal et al., 2024',1676,848,enter(b,'paper'));
}
