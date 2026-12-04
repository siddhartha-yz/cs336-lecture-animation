import {Clock, Stage, P, type Color, type Point, on, span, before, phase, mix, ink, cite,
  axes, curve, point, star, stroke, ruler, ring} from './geometry';
import {tay,web} from './measurements';

const upX=(u:number)=>267+493*u, downX=(u:number)=>1132+507*u;
const upY=(ppl:number)=>mix(646,251,(ppl+1.7)/.35);
const downY=(score:number)=>mix(646,251,(score-72)/8);
function linkedModel(g:Stage,i:number,c:Color,a:number,t:number){
  const d=tay[i],from:Point=[upX(d.x),upY(d.ppl)],to:Point=[downX(d.x),downY(d.glue)];
  // All order changes happen in the gap between the two real parameter plots.
  const wire:Point[]=[from,[795,from[1]],[1086,to[1]],to];
  stroke(g,wire,t,c,a,3.3);
  point(g,...from,9,c,a);point(g,...to,9,c,a*phase(t,.86,1));
}
export function ranking(g:Stage,b:Clock){
  const a=on(b,'start',24),up=on(b,'upstream'),fit=span(b,'pretrain','params');
  const plot=span(b,'study','climbs'),move=span(b,'move','order');
  const red=on(b,'twelve'),green=on(b,'deeper'),won=on(b,'won');
  axes(g,245,687,788,202,a);axes(g,1112,687,1674,202,a);
  const open=a*before(b,'pretrain');
  // Layer sections belong to the two T5 models; each slice is a pair of decoder layers.
  for(const [j,n] of [6,16].entries()){
    const cx=391+j*211;
    for(let i=0;i<n;i++)g.data([cx,608-18*i,112,10],j?P.green:P.coral,.84*open);
  }
  ring(g,1373,462,34,P.purple,open,2.3);
  ink(g,'?',1373,462,26,open);
  ink(g,'Pretraining Neg Log Perplexity ↑',244,168,30,up,'left');
  ink(g,'Fine-Tuned SuperGLUE ↑',1675,168,31,on(b,'downstream'),'right');
  for(const left of [245,1112])ink(g,'Parameters  (log)',left+541,728,28,a,'right');
  ink(g,'上游困惑度整齐划一 · Orderly Upstream PPL',237,100,31,on(b,'study')*before(b,'led'),'left');
  const mean=tay.reduce((s,d)=>s+d.ppl,0)/tay.length, mx=tay.reduce((s,d)=>s+d.x,0)/tay.length;
  const slope=tay.reduce((s,d)=>s+(d.x-mx)*(d.ppl-mean),0)/tay.reduce((s,d)=>s+(d.x-mx)**2,0);
  curve(g,u=>{const x=mix(.09,.955,u);return [upX(x),upY(mean+slope*(x-mx))];},P.blue,fit,fit,2.6,true);
  tay.forEach((d,i)=>{
    const lit=phase(plot,i*.046,.33+i*.046), scatter=phase(move,i*.043,.40+i*.043);
    point(g,upX(d.x),upY(d.ppl),6.3,P.cyan,lit);
    point(g,downX(d.x),downY(d.glue),6.3,P.purple,scatter);
  });
  ink(g,'下游 SuperGLUE 排位洗牌 · Scrambled SuperGLUE',1684,100,30,on(b,'glue'),'right');
  const hi=tay[12],deep=tay[10];
  linkedModel(g,12,P.coral,red,span(b,'twelve','led'));
  linkedModel(g,10,P.green,green,span(b,'deeper','won'));
  star(g,upX(hi.x),upY(hi.ppl),21,red);
  star(g,downX(deep.x),downY(deep.glue),21,won);
  ink(g,'NL12-XXXL',242,792,32,red,'left',P.coral);
  ink(g,'NL32-XL',526,792,32,green,'left',P.green);
  ink(g,'NL32-XL 反超 NL12-XXXL · Ranking Reversal',1678,793,30,won,'right');
  ink(g,'−1.36 → 77.9',242,847,25,red*won,'left');
  ink(g,'−1.49 → 79.9',526,847,25,won,'left');
  for(const v of [-1.65,-1.50,-1.35])ink(g,v.toFixed(2).replace('-','−'),217,upY(v),22,up,'right');
  for(const v of [74,77,80])ink(g,String(v),1711,downY(v),22,on(b,'fine'),'left');
  cite(g,'Yi Tay et al., 2021',on(b,'study'));
}

export function handoff(g:Stage,b:Clock){
  const a=on(b,'start'),post=on(b,'post'),flaw=on(b,'flaws');
  const praise=on(b,'ppl'),pass=span(b,'pre','problem'),forecast=on(b,'concrete'),change=span(b,'swap','optimizer');
  const verify=on(b,'check');
  ink(g,'预训练与后训练交接 · Pre- to Post-Training',235,110,34,on(b,'post')*before(b,'concrete'),'left');
  // Two rails retain the crossed colors of the ranking comparison before straightening.
  const straighten=span(b,'start','handoff');
  for(const [i,c] of [P.green,P.coral].entries()){
    const y=483+i*22;
    g.path([[225,y],[628,y],[1200,mix(505-i*22,y,straighten)],[1688,mix(505-i*22,y,straighten)]],
      c,2.5,a*mix(.83,.46,straighten),true);
  }
  g.glass([238,301,428,92],P.cyan,a);
  g.glass([1239,301,443,92],P.orange,a);
  ink(g,'Pretraining Team',452,346,35,a);
  ink(g,'Post-Training Team',1460,346,34,post);
  g.line([285,301,285,171],P.green,3,a,false,true);
  g.glass([285,165,346,67],P.green,praise);
  const wave=(b.frame-b.row.cues.ppl)/23;
  for(const y of [165,232])curve(g,t=>[631+55*t,y+t*7*Math.sin(wave-3*t)],
    P.green,praise,1,2.3,false,12);
  ink(g,'PPL Looks Great',450,198,28,praise);
  g.path([[577,200],[585,209],[601,187]],P.white,2.8,praise,true);
  const px=mix(469,1378,pass),py=438,ww=158;
  g.glass([px-ww/2,py-24,ww,49],P.blue,a);
  // The defect travels with this exact coefficient. The post-training station
  // illuminates a cell which was already present at the source of the handoff.
  for(let i=0;i<6;i++){
    const x=px-58+i*21;
    g.data([x,py-8,12,16],i===3?P.coral:P.lightCyan,.86*a*(i===3?mix(.68,1,flaw):1));
  }
  ring(g,px+11,py,17,P.coral,flaw);
  ink(g,'Checkpoint W',px,553,27,a);
  ink(g,'Predicted Optimizer Gain  ΔPPL',236,637,29,on(b,'scaling'),'left');
  ink(g,'Verified Downstream Transfer?',1672,637,30,verify,'right');
  ruler(g,238,849,702,14,P.cyan,a);
  const x=mix(476,701,change);
  g.line([476,681,476,721],P.cyan,2.2,forecast);
  ink(g,'PPL₁',476,755,23,forecast);
  ink(g,'PPL₂',701,755,23,on(b,'optimizer'));
  g.data([476,692,Math.max(.1,x-476),11],P.gold,.88*forecast*change);
  g.line([x,676,x,721],P.gold,3,forecast);
  g.rect([1114,673,558,64],P.orange,2,a,true,true);
  ink(g,'?',1393,705,30,verify,'center',P.white);
  ink(g,'精确预判上游收益 · Predict Numeric Gain',236,802,31,forecast,'left');
  ink(g,'必须实测下游迁移 · Verify Transfer Separately',1674,804,31,verify,'right');
}

const noisyBatch=web.slice(5).map(p=>Math.log(p.batch/(2.1e8*p.loss**-4.8)));
const downstream=tay.filter(d=>d.name!=='NL32-LG');
// Two least-squares predictions use the same prefix of the measured downstream
// scores. Beyond its last training site the two fits need not agree.
function fitPrefix(samples:Point[],quadratic:boolean){
  const m=quadratic?3:2;
  const normal=Array.from({length:m},(_,r)=>Array.from({length:m+1},(_,c)=>
    samples.reduce((s,[x,y])=>s+x**(r+(c===m?0:c))*(c===m?y:1),0)));
  for(let r=0;r<m;r++){
    const pivot=normal[r][r];
    for(let c=r;c<=m;c++)normal[r][c]/=pivot;
    for(let k=0;k<m;k++)if(k!==r){
      const factor=normal[k][r];for(let c=r;c<=m;c++)normal[k][c]-=factor*normal[r][c];
    }
  }
  return (u:number)=>normal.reduce((s,row,i)=>s+row[m]*u**i,0);
}
const firstParam=downstream[0].x,trainRange=downstream[7].x-firstParam;
const subset:Point[]=downstream.slice(0,8).map(d=>[(d.x-firstParam)/trainRange,d.glue]);
const lineFit=fitPrefix(subset,false),curvedFit=fitPrefix(subset,true);

export function variance(g:Stage,b:Clock){
  const a=on(b,'start'),single=on(b,'single'),decimal=on(b,'decimal'),lens=span(b,'perplexity','decimal');
  const lr=span(b,'rate','noisy'),jag=span(b,'direct','jagged'),guess=on(b,'extrapolate'),proxy=on(b,'low');
  const cx=552,cy=394,r=147;
  // A real magnifier and a decimal vernier share a focal point. The ticks are
  // instrument resolution, not confidence intervals estimated from a singleton.
  ring(g,cx,cy,r,P.blue,a,4);ring(g,cx,cy,r-9,P.lightCyan,a*.72,1.7);
  g.line([cx-91,cy+88,cx-173,cy+171],P.lightCyan,9,a,false,true);
  const tick=37+34*lens;
  for(let i=-1;i<=1;i++){
    const x=cx+i*tick;
    ink(g,(2.14+i*.01).toFixed(2),x,cy-48,22,decimal);
    g.line([x,cy+34,x,cy+51],P.cyan,2.2,a,false,true);
  }
  g.line([cx-88,cy+34,cx+88,cy+34],P.cyan,1.8,a,false,true);
  point(g,cx,cy,11,P.cyan,a);ring(g,cx,cy,20,P.gold,single);
  ink(g,'Perplexity Singleton',242,190,37,on(b,'point'),'left');
  ink(g,'2.14 ± 0.01',552,592,44,decimal,'center',P.gold,'number');
  ink(g,'Variance ~ 2nd Decimal Place',552,653,26,decimal);
  const supports=[['Massive Text','massive'],['Homogeneous Data','homogeneous'],['Huge Eval','eval']];
  supports.forEach(([s,c],i)=>{
    const x=237+i*223;g.data([x,722,181,10],P.cyan,.83*on(b,c));
    ink(g,s,x+90,769,22,on(b,c));
  });
  ink(g,'单次训练稳至百分位 · Singleton ~0.01 Var',239,120,31,single*before(b,'low'),'left');
  const left=1029,end=1683;
  axes(g,left,442,end,224,a);axes(g,left,734,end,509,a);
  ink(g,'LR / Bcrit Noise',left,180,31,on(b,'rate'),'left');
  ink(g,'Jagged Downstream Curve',left,476,28,on(b,'direct'),'left');
  const bx=(i:number)=>mix(left+25,end-20,i/(noisyBatch.length-1));
  const top=noisyBatch.map((v,i):Point=>[bx(i),mix(411,246,(v+.67)/1.87)]);
  stroke(g,top,lr,P.coral,lr,3.8);
  const dx=(x:number)=>mix(left+25,end-25,x);
  const dy=(v:number)=>mix(709,535,(v-72)/8);
  const lower=downstream.map(d=>[dx(d.x),dy(d.glue)] as Point);
  const probe=on(b,'downstream',56)*before(b,'almost');
  stroke(g,lower,probe*.65,P.purple,probe*.70,3);
  stroke(g,lower,jag,P.purple,jag,3.7);
  for(const [i,p] of lower.entries())point(g,...p,4.6,P.purple,phase(jag,i/14,(i+1)/14));
  const ext=span(b,'extrapolate','practice');
  for(const [f,c] of [[lineFit,P.cyan],[curvedFit,P.gold]] as const){
    curve(g,u=>[dx(firstParam+trainRange*u),dy(f(u))],c,guess,1+ext*.45,2.6,true);
  }
  ink(g,'学习率与下游锯齿噪 · Noisy LR & Downstream',1681,119,30,on(b,'whereas'),'right');
  ink(g,'先低方差再验迁移 · Low-Var Proxy First',1668,822,32,proxy,'right');
  g.line([813,827,955,827],P.green,2.6,on(b,'verify'),true,true);
}
