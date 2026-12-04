import {Stage, Clock, P, anchor, axes, contact, credit, curve, ease, enter, ink, mix,
  observed, ring, travel, until, windowLabel, type Point, type Plot} from './marks';
import {attainable, epochs, seedBillions, validationByEpoch, validationBySize} from './measurements';

export function lockedCorpus(g: Stage,b: Clock) {
  const a=enter(b,'open',21), lock=enter(b,'data'), infinite=enter(b,'infinite');
  g.glass([227,190,471,228],P.blue,a);
  ink(g,'Fixed Corpus U',462,250,40,a);
  const hues=[P.cyan,P.green,P.blue,P.purple,P.cyan,P.green,P.blue,P.purple];
  for(let j=0;j<8;j++)g.data([266+50*j,326,44,44],hues[j],.88*a);
  const close=travel(b,'data','extreme');
  for(const x of [244,682]){
    const y=mix(152,188,close);
    g.path([[x-15,y+3],[x-15,y-26],[x+15,y-26],[x+15,y+3]],P.coral,4,lock,true);
    g.glass([x-23,y+3,46,28],P.coral,lock);
  }
  for(const [i,name] of ['Epochs','Model Size'].entries()){
    const y=529+140*i,release=travel(b,'infinite',i?'models':'epochs');
    ink(g,name,231,y-50,31,a,'left');
    g.line([233,y,555,y],P.gold,2.8,a,false,true);
    g.line([555,y,678,y],P.gold,2.8,a,true,true,true);
    for(let j=0;j<7;j++)g.line([247+j*65,y-5,247+j*65,y+9],P.white,1.4,a);
    const x=mix(264,627,release);
    g.data([x-8,y-15,16,30],P.gold,.88*a);
    ink(g,'∞',707,y,39,infinite,'left',P.gold,'formula');
  }
  const p={left:935,right:1666,top:204,bottom:536};
  axes(g,p,a);
  ink(g,'Validation Loss',p.left,152,36,a,'left');
  const xx=(i: number)=>mix(956,1636,i/7), yy=(v: number)=>mix(492,234,(v-3.75)/1.25);
  for(const loss of [3.8,4.2,4.6,5.0]){
    g.line([924,yy(loss),935,yy(loss)],P.white,1.5,a);
    ink(g,loss.toFixed(1),898,yy(loss),24,a,'right');
  }
  const lead=.14*travel(b,'open','ask')+.29*travel(b,'fixed','epochs')+.57*travel(b,'single','overfit');
  // These are the eight best validation endpoints across epoch counts, not
  // successive points along one training run. The return at 128 is measured.
  for(let i=0;i<epochs.length;i++){
    const x=xx(i), y=yy(validationByEpoch[i]);
    g.line([x,537,x,546],P.white,1.5,a);
    ink(g,String(epochs[i]),x,578,23,a);
    const lit=ease((lead-i/7+.033)/.033)*a;
    observed(g,x,y,i>3?P.coral:P.cyan,lit,6);
    if(i<7){
      const part=Math.min(1,Math.max(0,7*lead-i));
      g.line([x,y,mix(x,xx(i+1),part),mix(y,yy(validationByEpoch[i+1]),part)],i>=3?P.coral:P.cyan,3.6,part*a,false,true);
    }
  }
  ink(g,'Epochs',p.right,631,26,a,'right');
  ring(g,xx(7),yy(validationByEpoch[7]),14,P.coral,enter(b,'overfit'));
  const under=a*until(b,'spare');
  ink(g,'Training loss',875,672,28,under,'left');
  // Only the direction of the training objective is drawn in this unnumbered
  // strip. The adjacent four validation samples use the paper's parameter sweep.
  curve(g,t=>[881+261*t,705+37*(1-Math.exp(-3*t))],P.green,under,0,mix(.22,1,lead),3.2);
  g.line([1148,742,1220,742],P.green,2.1,under*enter(b,'single'),false,true,true);
  ink(g,'150M → 1.4B',1292,672,27,under,'left');
  validationBySize.forEach((v,i)=>{
    const x=1300+i*100,y=709+(3.84-v)*355,seen=enter(b,'models')*under;
    observed(g,x,y,P.cyan,seen,4.8);
    if(i)g.line([x-100,709+(3.84-validationBySize[i-1])*355,x,y],P.cyan,2.5,seen);
  });
  const slots=enter(b,'spare');
  windowLabel(g,[865,684,372,73],'Strong Regularization',P.purple,slots,28);
  windowLabel(g,[1270,684,422,73],'Multi-Model Ensembling',P.gold,enter(b,'budget'),28);
  anchor(g,b,'open','single','固定语料无限算力 · Fixed Text, Infinite FLOPs',228,819,32);
  anchor(g,b,'single','spare','单模型收益递减 · Diminishing Returns',228,819,32);
  anchor(g,b,'spare',null,'解锁昂贵新招数 · Expensive Tricks Unlocked',228,819,32);
  credit(g,'Kim, Kotha, Liang & Hashimoto, 2025',1693,824,enter(b,'stanford'));
}

export const seedColors=[P.coral,P.cyan,P.green];
export const tickLabels=['0.2B','0.4B','0.8B','1.6B'];
export function seedX(p: Plot,t: number) {return mix(p.left+24,p.right-22,t);}
export function seedY(p: Plot,loss: number) {return mix(p.bottom-16,p.top+11,(loss-2.6)/1.2);}
export function seedFit(p: Plot,series: number,t: number): Point {
  const s=attainable[series],d=seedBillions[0]*(seedBillions[3]/seedBillions[0])**t;
  return [seedX(p,t),seedY(p,s.c+s.k*d**-s.p)];
}
export function seedCurves(g: Stage,p: Plot,strength: number[],end = 1) {
  attainable.forEach((s,i)=>{
    const a=strength[i];
    curve(g,t=>seedFit(p,i,t),seedColors[i],a,0,end,3.5,i!==0,55);
    s.values.forEach((v,j)=>{
      const u=j/3,on=a*ease((end-u+.042)/.042),x=seedX(p,u),y=seedY(p,v);
      if(i===0)observed(g,x,y,seedColors[i],on,5.8);
      else ring(g,x,y,6.6,seedColors[i],on,2.5);
    });
  });
}
export function seedTicks(g: Stage,p: Plot,xInk: number,yInk: number) {
  tickLabels.forEach((s,i)=>{
    const x=seedX(p,i/3);g.line([x,p.bottom,x,p.bottom+9],P.white,1.5,xInk);
    ink(g,s,x,p.bottom+43,25,xInk);
  });
  for(const loss of [2.6,3,3.4,3.8]){
    const y=seedY(p,loss);g.line([p.left-10,y,p.left,y],P.white,1.5,yInk);
    ink(g,loss.toFixed(2),p.left-34,y,25,yInk,'right');
  }
}

// An explicit four-member logit calculation powers the miniature distributions.
// The probability ribbon on the collector is softmax(mean(logits)), not an
// arithmetic mean of the probabilities painted on the four source models.
const logits=[[1.4,.8,-.2],[.5,1.1,.1],[1.25,.15,.7],[.92,.65,.22]];
function softmax(z: number[]) {const e=z.map(Math.exp),s=e.reduce((x,y)=>x+y,0);return e.map(v=>v/s);}
const predictions=logits.map(softmax);
const ensemble=softmax(logits[0].map((_,i)=>logits.reduce((sum,z)=>sum+z[i],0)/logits.length));
function probability(g: Stage,x: number,y: number,w: number,h: number,p: number[],a: number) {
  const colors=[P.cyan,P.purple,P.green];
  for(let j=0;j<p.length;j++){const width=w*p[j];g.data([x,y,width,h],colors[j],.87*a);x+=width;}
}
export function ensembles(g: Stage,b: Clock) {
  const a=enter(b,'open',20), independent=enter(b,'independent'),regular=enter(b,'regularize');
  const mixed=enter(b,'logits'), rows=[267,360,453,546];
  ink(g,'Fixed Corpus U',232,167,34,a,'left');
  ink(g,'Seed Tokens',1666,166,33,a,'right');
  g.data([245,229,28,358],P.blue,.86*a);
  rows.forEach((y,i)=>{
    const active=mix(.25,1,independent)*a;
    g.line([274,y,342,y],P.cyan,2.3,active,true,true);
    g.glass([355,y-33,114,66],P.blue,a);
    ink(g,'M'+['₁','₂','₃','₄'][i],412,y,31,a,'center',P.white,'formula');
    g.line([479,y,509,y],P.white,1.7,active,true);
    probability(g,522,y-13,152,26,predictions[i],active);
    g.path([[687,y],[718,y],[718,412],[752,412]],P.gold,2.0,active,true);
    const u=travel(b,'independent','logits');g.dot(mix(687,718,u),y,4.5,P.white,Math.sin(Math.PI*u)*active);
  });
  g.glass([755,328,190,167],P.gold,mix(.40,1,mixed)*a);
  ink(g,'Mean logits',850,369,25,mixed);
  probability(g,778,420,144,32,ensemble,mixed);
  ink(g,'Logit-Averaging Ensemble',599,631,30,mixed);
  ink(g,'Tuned Regularization',235,713,26,regular,'left');
  g.line([555,713,902,713],P.purple,3,a,false,true);
  const u=travel(b,'tools','regularize');contact(g,mix(574,839,u),709,P.purple,a*mix(.40,1,regular));
  const p={left:1080,right:1685,top:248,bottom:620};
  axes(g,p,a);seedTicks(g,p,a,a);
  const first=enter(b,'plot'), span=mix(.12,1,travel(b,'plot','grow'));
  seedCurves(g,p,[first,enter(b,'tuned'),enter(b,'combined')],span);
  const firstRead=travel(b,'each','tuned');
  ring(g,...seedFit(p,0,1-firstRead),10,P.gold,enter(b,'each')*until(b,'tuned'),2.1);
  // The jaws touch the two readouts at the same 0.2B seed budget.
  const cal=enter(b,'measure'), x=seedX(p,0),y0=seedY(p,attainable[0].values[0]),y1=seedY(p,attainable[2].values[0]);
  const jaw=mix(y0,y1,travel(b,'measure','look'));
  g.path([[x+13,y0],[x+30,y0],[x+30,jaw],[x+13,jaw]],P.white,2.8,cal,true);
  const gain=(attainable[0].values[0]-attainable[2].values[0]).toFixed(2);
  ink(g,'0.2B   ΔL ≈ '+gain,p.left,181,29,enter(b,'drop'),'left',P.gold,'number');
  const along=mix(.22,.70,travel(b,'parallel','exponent'));
  const [xx,yy]=seedFit(p,2,along);
  const m=travel(b,'slopes','parallel');
  const [targetX,targetY]=seedFit(p,2,along+.16*m);
  g.path([[xx,yy],[targetX,yy],[targetX,targetY]],P.white,2.1,enter(b,'slopes'),true);
  const names=['Standard Baseline','Regularized','Regularized + Ensembled'];
  names.forEach((s,i)=>{
    const xx=i===1?1420:1021,y=i===2?766:711;
    const visibility=[first,enter(b,'tuned'),enter(b,'combined')][i];
    g.line([xx,y,xx+35,y],seedColors[i],3.8,visibility,false,false,i!==0);
    ink(g,s,xx+55,y,24,visibility,'left');
  });
  anchor(g,b,'train','measure','独立模型 logits 集成 · Logit Ensembling',232,827,31);
  anchor(g,b,'measure','parallel','同语料压低损失 · Vertical Loss Drop',232,827,31);
  anchor(g,b,'parallel',null,'截距移动斜率依旧 · Offset Shifts, Slope Stays',232,827,31);
}
