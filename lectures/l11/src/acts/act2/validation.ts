import {Clock, Stage, P, ease, mix, axes, clearBefore, curve, label, pin, reveal,
  star, stroke, sweep, xTick, yTick, type Point} from './plot';
import {bigRuns,fitSamples,fixedRates,floorLoss,forecast,valleys} from './measurements';
import {columnSite} from './deepseek';

export function allocations(g:Stage,b:Clock){
  const a=reveal(b,'open'), spread=sweep(b,'open','collapse');
  const equation=reveal(b,'product'), sizes=reveal(b,'sizes'), identity=reveal(b,'collapse',66);
  const split=sweep(b,'sizes','duration'), area=3220;
  const order=[0,1,2,4,5], numerals=['₁','₂','₃','₄','₅'];
  // These five symbolic factorizations of C₀ explain the projection. Their N,D
  // are not individual measured identities inferred from the learning-rate plot.
  const l=1074,r=1675,base=691,top=217;
  const m=(u:number)=>.22+.71*u;
  const at=(u:number):Point=>[mix(l,r,m(u)),base-96/m(u)];
  axes(g,{left:l,right:r,top,bottom:base},a);
  label(g,'Tokens D',l,top-43,29,a,'left');
  label(g,'M  (FLOPs / token)',r,base+47,28,a,'right');
  curve(g,at,P.gold,equation,sweep(b,'product','equal'),3.3);
  label(g,'C = M · D',r,101,49,equation,'right');
  label(g,'总算力折叠尺寸数据 · C = M·D Hides N & D',230,98,36,reveal(b,'collapse')*clearBefore(b,'equal'),'left');
  label(g,'同算力藏异尺寸模型 · Different Sizes, Same C',230,98,36,reveal(b,'equal'),'left');
  const ink=[P.green,P.lightCyan,P.cyan,P.blue,P.purple];
  const [columnX,firstY]=columnSite(fixedRates[0]);
  const lastY=columnSite(fixedRates.at(-1)!)[1],topY=mix(firstY,239,spread);
  g.glass([mix(columnX,294,spread)-25,topY-27,50,mix(lastY,635,spread)-topY+54],P.gold,a*(1-identity));
  for(const [i,index] of order.entries()){
    const [oldX,oldY]=columnSite(fixedRates[index]);
    const cy=239+i*99, x=mix(oldX,294,spread), y=mix(oldY,cy,spread);
    pin(g,[x,y],P.gloss,a,8.5);
    pin(g,[x,y],ink[i],sizes,8.5);
    const opens=ease((identity-i*.07)/.71);
    g.line([x+15,y,x+15+88*opens,y],ink[i],2.4,opens,false,true);
    const xx=422, tagA=opens;
    g.glass([xx,cy-38,219,76],ink[i],tagA);
    label(g,'(N'+numerals[i]+', D'+numerals[i]+')',xx+109.5,cy,32,tagA);
    // The area is identical in all five rectangles. Width denotes M, height D.
    const width=mix(Math.sqrt(area),283*m(i/4),split),height=area/width;
    const rectX=700;
    g.data([rectX,cy-height/2,width,height],ink[i],.87*equation);
    const [X,Y]=at(i/4);
    pin(g,[X,Y],ink[i],sizes,7.6);
  }
  const large=reveal(b,'bigger'),small=reveal(b,'smaller');
  label(g,'Smaller N · Longer D',1648,251,32,small,'right',P.white);
  label(g,'Larger N · Shorter D',1648,392,32,large,'right',P.white);
  label(g,'η',294,167,34,equation);
  label(g,'M × D',834,167,30,reveal(b,'times'));
  label(g,'单按算力拟合的短板 · Confounding Drawback',228,815,34,reveal(b,'noise'),'left');
  label(g,'Fixed C confounds model size N',1678,815,30,reveal(b,'confound'),'right');
}

// Quadratic regression of validation loss on log10(M), independently per fixed
// budget. Centring on its own observations keeps the three-column solve conditioned.
function fitValley(row:Point[]){
  const mid=row.reduce((s,p)=>s+p[0],0)/row.length;
  const mat=Array.from({length:3},()=>[0,0,0,0]);
  for(const [m,y] of row){
    const z=m-mid, powers=[1,z,z*z];
    for(let i=0;i<3;i++){
      for(let j=0;j<3;j++)mat[i][j]+=powers[i]*powers[j];
      mat[i][3]+=powers[i]*y;
    }
  }
  for(let i=0;i<3;i++){
    const pivot=mat[i][i];
    for(let k=i;k<4;k++)mat[i][k]/=pivot;
    for(let j=0;j<3;j++)if(j!==i){
      const weight=mat[j][i];
      for(let k=i;k<4;k++)mat[j][k]-=weight*mat[i][k];
    }
  }
  const [c,b,a]=mat.map(r=>r[3]);
  const value=(m:number)=>c+b*(m-mid)+a*(m-mid)**2;
  const vertex=mid-b/(2*a);
  return {value,vertex,minimum:value(vertex)};
}
const fittedValleys=valleys.map(fitValley);

export function stepsAndValleys(g:Stage,b:Clock){
  const a=reveal(b,'open'), l=284,r=936,base=685,top=253;
  const X=(d:number)=>mix(l,r,d),Y=(lr:number)=>mix(base,top,lr);
  axes(g,{left:l,right:r+37,top:183,bottom:base},a);
  label(g,'η / peak',l,136,31,a,'left');
  // Warmup is in steps. Its width is enlarged in its own inset, outside the
  // percentage axis: no assumed conversion of 2,000 steps into a token fraction.
  const seam=l+87, start=seam+37;
  const warm=reveal(b,'warm'), flat=reveal(b,'schedule');
  stroke(g,[[l+12,base],[seam-27,top],[seam,top]],P.cyan,a,mix(.34,1,sweep(b,'open','warm')),4.3);
  const doubleSlash=(yy:number)=>{
    g.line([seam+6,yy+9,seam+17,yy-9],P.white,2.2,a);
    g.line([seam+18,yy+9,seam+29,yy-9],P.white,2.2,a);
  };
  doubleSlash(top);doubleSlash(base);
  const step1=X(.80),step2=X(.90);
  const preview=sweep(b,'open','warm');
  g.line([start,top,mix(start,step1,preview),top],P.gloss,2.3,a*clearBefore(b,'schedule'),false,true);
  g.line([start,top,mix(start,step1,flat),top],P.green,4.6,flat,false,true);
  const first=reveal(b,'drop',54),second=reveal(b,'second',46);
  stroke(g,[[step1,top],[step1,Y(.316)],[step2,Y(.316)]],P.green,first,first,4.5);
  stroke(g,[[step2,Y(.316)],[step2,Y(.10)],[r,Y(.10)]],P.gold,second,second,4.6);
  pin(g,[step1,Y(.316)],P.green,reveal(b,'level'),8);
  pin(g,[step2,Y(.1)],P.gold,reveal(b,'ninety'),8);
  yTick(g,l,Y(1),'1',a);yTick(g,l,Y(.316),'.316',reveal(b,'level'));yTick(g,l,Y(.1),'.10',second);
  xTick(g,step1,base,'80%',reveal(b,'eighty'));
  g.line([step2,base,step2,base+8],P.white,1.6,reveal(b,'ninety'));
  label(g,'90%',step2,base+87,26,reveal(b,'ninety'));
  g.line([r,base,r,base+8],P.white,1.6,second);
  label(g,'100%',r+10,base+42,26,second,'left');
  label(g,'2,000-step warmup',l+54,189,27,warm,'left');
  label(g,'80% 与 90% 两级降速 · 31.6% @ 80%, 10% @ 90%',229,77,35,reveal(b,'ninety')*clearBefore(b,'valleys'),'left');
  label(g,'Tokens consumed',X(.40),776,26,flat);
  const plot={left:1021,right:1701,top:199,bottom:687};
  axes(g,plot,a);
  label(g,'Validation bits / byte',plot.left,142,30,a,'left');
  const position=(logM:number,loss:number):Point=>
    [mix(plot.left+23,plot.right-24,(logM-7.95)/2.65),mix(plot.bottom-18,plot.top+20,(loss-.82)/.82)];
  for(const [q,txt] of [[8,'10⁸'],[9,'10⁹'],[10,'10¹⁰']] as const)
    xTick(g,position(q,1)[0],plot.bottom,txt,a);
  const inks=[P.cyan,P.orange,P.green,P.coral,P.purple,P.blue,P.pink,P.lightCyan];
  const sweepBudgets=sweep(b,'sweep','valleys'), carve=reveal(b,'carve',48), balanced=reveal(b,'balanced');
  for(const [i,row] of valleys.entries()){
    const lit=ease((sweepBudgets-i*.074)/.46);
    const trace=fittedValleys[i];
    // Trace the smallest measured budget while the speaker introduces replication.
    const intro=i===0?sweep(b,'open','replication'):1;
    const show=Math.max(i===0?.83*a:i===1?.8*reveal(b,'replication'):0,lit);
    const x0=row[0][0],x1=row.at(-1)![0];
    curve(g,t=>{const m=mix(x0,x1,t);return position(m,trace.value(m));},inks[i],show,intro,2.2);
    for(const [m,loss] of row){
      const point=ease((intro*1.2-(m-x0)/(x1-x0))/.2);
      pin(g,position(m,loss),inks[i],show*point,4.9);
    }
    pin(g,position(trace.vertex,trace.minimum),P.gold,carve*lit,6.6);
  }
  stroke(g,fittedValleys.map(v=>position(v.vertex,v.minimum)),P.gold,balanced,balanced,2.8,true);
  label(g,'M  (FLOPs / token)',plot.right,776,26,a,'right');
  label(g,'干净等算力 U 形谷底 · Clean IsoFLOP Valleys',229,78,36,reveal(b,'valleys'),'left');
  label(g,'开源大算力复现验证 · Chinchilla Replicated',1682,839,34,balanced,'right');
}

export function extrapolation(g:Stage,b:Clock){
  const a=reveal(b,'open'), l=311, r=1666, top=192, base=701;
  axes(g,{left:l,right:r+24,top,bottom:base},a);
  // Real bits/byte tick labels on a log-excess-loss ordinate. This turns the
  // paper's power law into a straight forecast without straightening observations.
  const x=(c:number)=>mix(l+30,r-17,(c-16.7)/7.65);
  const y=(loss:number)=>mix(base-18,top+35,Math.log((loss-floorLoss)/(.595-floorLoss))/
    Math.log((1.47-floorLoss)/(.595-floorLoss)));
  label(g,'Validation bits / byte',l,139,33,a,'left');
  label(g,'log (L − E)',l+456,139,25,a,'left');
  for(const value of [.6,.8,1,1.4])yTick(g,l,y(value),value.toFixed(1),a);
  for(const [exp,tick] of [[17,'10¹⁷'],[18,'10¹⁸'],[20,'10²⁰'],[22,'10²²'],[24,'10²⁴']] as const)
    xTick(g,x(exp),base,tick,a);
  label(g,'Non-embedding FLOPs C',r,791,28,a,'right');
  const measured=sweep(b,'open','small'), fit=reveal(b,'fit');
  for(const [i,[C,loss]] of fitSamples.entries()){
    const visible=ease((measured-i*.064)/.55);
    pin(g,[x(Math.log10(C)),y(loss)],P.cyan,visible,8);
  }
  const limit=Math.log10(fitSamples.at(-1)![0]);
  const right=mix(limit,24.22,sweep(b,'heldout','stars'));
  const guide=(t:number):Point=>[x(t),y(forecast(t))];
  stroke(g,[guide(16.82),guide(limit)],P.gold,fit,fit,3.3,true);
  stroke(g,[guide(limit),guide(right)],P.gold,reveal(b,'heldout'),1,3.3,true);
  label(g,'小跑拟合外推虚线 · Small-Run Fit Line',1678,77,37,reveal(b,'fit')*clearBefore(b,'stars'),'right');
  const names=['seven','sixtySeven'];
  const landed=reveal(b,'both',35), read=reveal(b,'bits');
  // Different label rows leave the two measured stars in their original positions.
  for(const [i,run] of bigRuns.entries()){
    const lit=reveal(b,names[i],29),xx=x(run.logC),yy=y(run.loss);
    const ly=264+i*111, left=1154;
    const port=left+276+i*66, fly=sweep(b,names[i],i?'stars':'tokens');
    const sx=mix(port,xx,fly),sy=mix(ly+40,yy,fly);
    label(g,'DeepSeek '+run.name,left,ly,36,lit,'left');
    label(g,'2T tokens',1664,ly,28,lit*reveal(b,'tokens'),'right');
    label(g,'≈ '+run.loss.toFixed(2)+' bits/byte',left,ly+49,25,read,'left');
    g.path([[port,ly+34],[xx,ly+34],[xx,yy-28]],P.gloss,1.5,landed*.81,true);
    star(g,sx,sy,15+3*reveal(b,'stars'),lit);
  }
  label(g,'7B 与 67B 两实星 · 7B & 67B (2T) Stars',1679,77,36,reveal(b,'stars'),'right');
  label(g,'验证比特率精准命中 · Accurate bits/byte Forecast',226,826,33,read,'left');
  label(g,'DeepSeek-AI, 2024',1683,858,19,reveal(b,'paper'),'right',P.white,'source');
}
