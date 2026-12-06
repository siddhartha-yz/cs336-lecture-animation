import {Stage,Clock,P,F,mix,clamp,ease,term,txt,credit,block,bar,ring,trace,type Point} from './ink';
import {LN,RMS,CHECKPOINTS} from './measurements';

// Chosen so that mean(x²)=4 exactly, but mean(x)≠0: RMS rescales without
// hiding the distinction between scaling and centering in a zero-mean example.
const X=[-3,-2,-1,0,1,2,2,3];
const mu=X.reduce((a,v)=>a+v,0)/X.length;
const ms=X.reduce((a,v)=>a+v*v,0)/X.length;
const eps=1e-6,sd=Math.sqrt(ms-mu*mu+eps);
const railX=[780,975,1330,1545], railW=[150,310,170,165];
const classic=['− μ','÷ √(σ² + ε)','⊙ γ','+ β'];
const rmsOps=['− μ','÷ √(mean(x²) + ε)','⊙ γ','+ β'];

function opRail(g:Stage,y:number,rms:boolean,active:number[],removed:number,a:number) {
  if(a<=0)return;
  for(let i=0;i<4;i++){
    const x=railX[i],w=railW[i],keep=!(rms&&(i===0||i===3));
    const live=a*active[i];
    if(i<3)g.line([x+w+4,y+43,railX[i+1]-8,y+43],P.white,2,
      a*.58*(rms&&i!==1?1-removed:1),true);
    if(keep)block(g,[x,y,w,86],(rms?rmsOps:classic)[i],rms?P.green:P.blue,live,i===1?32:40);
    else {
      const lift=removed*20;
      block(g,[x,y-lift,w,86],classic[i],P.blue,live*(1-removed),40);
      // Empty ink only: the original operators can actually be seen leaving.
      g.rect([x,y,w,86],P.gold,2,live*4*removed*(1-removed),true,true);
    }
  }
}
export function operators(g:Stage,b:Clock) {
  const chapter=1-F(b,'bench',30), bench=F(b,'bench',30);
  const a=.72+.28*bench,rms=F(b,'rms',50),strip=F(b,'strip',92);
  const cent=F(b,'center',80),div=F(b,'divide',88),scaled=F(b,'rmsDivide',100);
  // Let the eye follow the bars, then read the settled decimals. Eight
  // continuously changing labels would trigger eight overlapping dissolves.
  const changing=([['center',80],['divide',88],['rms',50],['rmsDivide',100]] as const)
    .reduce((max,[k,len])=>Math.max(max,F(b,k,13,-14)*(1-F(b,k,16,len))),0);
  // The same eight coordinates stay on screen through the chapter and both operations.
  const axis=475,y0=230,dy=59,sx=58;
  const processed=F(b,'center',32)*(1-F(b,'rms',30))+F(b,'rmsDivide',40);
  txt(g,'x',244,149,55,P.lightCyan,1-processed,'left');
  txt(g,'y',244,149,55,P.green,processed,'left');
  txt(g,'∈ ℝ⁸',291,151,32,P.white,1,'left');
  g.line([axis,201,axis,690],P.white,1.6,a,false,true);
  for(let i=0;i<X.length;i++){
    const y=y0+i*dy,orig=X[i];
    const ln=(orig-cent*mu)*mix(1,1/sd,div);
    const val=mix(ln,orig*mix(1,1/Math.sqrt(ms+eps),scaled),rms);
    const size=Math.abs(val)*sx;
    txt(g,String(i+1),226,y,21,P.lightCyan,.82);
    g.line([263,y,661,y],P.axis,1,.44);
    if(orig)g.rect([Math.min(axis,axis+orig*sx),y-13,Math.abs(orig)*sx,26],P.white,1,.38*bench,true,true);
    if(size>.6)bar(g,Math.min(axis,axis+val*sx),y-11,size,22,rms>.5?P.green:P.cyan,a);
    else g.dot(axis,y,3.2,P.lightCyan,a,true);
    txt(g,(Object.is(val,-0)?0:val).toFixed(2).replace(/\.00$/,''),728,y,23,P.white,a*(1-changing),'right','number');
  }
  if(chapter>0){
    term(g,'第二幕','Act II',806,287,33,chapter,'left',P.gold);
    txt(g,'少即是多',799,417,110,P.white,chapter,'left','anchor');
    txt(g,'Less Is More',806,539,62,P.lightCyan,chapter,'left','anchor');
  }
  if(bench<=0)return;
  term(g,'层归一化','LayerNorm',780,192,43,bench,'left',P.lightCyan);
  const active=['mean','divide','gain','bias'].map(k=>.22+.78*F(b,k,22));
  opRail(g,247,false,active,0,bench*mix(1,.42,strip));
  // Calculated, not independent keyframes. Before affine gain/bias, let
  // γ=1, β=0 for the numeric column; the rail retains the learned operators.
  g.tex('\\mu = 0.25',780,389,31,'formula',{color:P.white,a:bench*F(b,'mean')*(1-.78*rms),align:'left'});
  g.tex('\\gamma = 1,\\; \\beta = 0,\\; \\varepsilon = 10^{-6}',1108,389,27,'formula',{color:P.white,a:bench*F(b,'gain')*(1-.76*rms),align:'left'});
  const y=510;
  term(g,'均方根归一化','RMSNorm',780,y-70,43,rms,'left',P.green);
  opRail(g,y,true,[1,1,1,1],strip,rms);
  credit(g,'Zhang & Sennrich, 2019',1710,y-69,rms);
  g.tex('\\operatorname{mean}(x^2) = 4',975,665,36,'formula',{color:P.green,a:F(b,'rmsDivide'),align:'left'});
  g.tex('y \\approx x / 2',1330,664,42,'formula',{color:P.white,a:F(b,'rescale'),align:'left'});
  const switchA=F(b,'strip',28)*(1-F(b,'rmsDivide',26));
  term(g,'去均值与偏置','Drop μ & β',975,667,29,switchA,'left',P.gold);
}

function checkpointPlot(g:Stage,b:Clock,a:number) {
  const [x1,x2]=[1174,1632],top=266,base=635,py=(v:number)=>base-(v-1.7)/(2.3-1.7)*(base-top);
  const p=F(b,'training',185), cmp=F(b,'loss',92);
  term(g,'验证损失','Validation loss',1060,160,38,a);
  g.line([1120,top,1120,base],P.axis,2,a,false,true);
  g.line([1120,base,1698,base],P.axis,2,a,true,true);
  [1.8,2,2.2].forEach(v=>{g.line([1113,py(v),1127,py(v)],P.axis,2,a);txt(g,v.toFixed(1),1097,py(v),21,P.white,a,'right');});
  CHECKPOINTS.forEach((s,i)=>{const x=i?x2:x1;g.line([x,base,x,base+8],P.axis,2,a);
    txt(g,s.toLocaleString('en-US'),x,base+34,23,P.white,a);});
  // Only measured endpoints are marked. The links guide the eye between
  // observations; there are no invented intermediate losses.
  [LN,RMS].forEach((run,i)=>{
    const ink=i?P.green:P.gold, alpha=a*(i?cmp:1);
    const y1=py(run.early),y2=py(run.loss);
    g.dot(x1,y1,7,ink,alpha,true);
    g.line([x1,y1,mix(x1,x2,p),mix(y1,y2,p)],ink,3.2,alpha,false,true,true);
    if(p>.97)g.dot(x2,y2,7,ink,alpha*clamp((p-.97)/.03),true);
    // Distinct leader heights keep a 0.017 difference legible without inflating the data.
    const labelY=i?y2+45:y2-41;
    g.line([x2,y2+(i?9:-9),x2,labelY+(i?-17:17)],ink,1.4,alpha*p);
    txt(g,run.loss.toFixed(3),x2,labelY,25,ink,alpha*p);
  });
  txt(g,'LayerNorm',1282,251,24,P.gold,a);
  txt(g,'RMSNorm',1488,251,24,P.green,cmp*a);
  txt(g,'steps',1695,714,21,P.white,a,'right');
}
export function geometry(g:Stage,b:Clock) {
  const cx=485,cy=462,R=149;
  const asPoint=(x:number,y:number):Point=>[cx+R*x,cy-R*y];
  const raw:[number,number]=[1.54,.72], p0=asPoint(...raw);
  const cm=(raw[0]+raw[1])/2,unit=1/Math.sqrt(2);
  const c:Point=[raw[0]-cm,raw[1]-cm];
  const classic=F(b,'classic'),center=F(b,'center',70),shift=F(b,'shift',110),rad=F(b,'radial',163);
  term(g,'特征平面','Feature plane',213,146,36);
  g.line([220,cy,811,cy],P.axis,2,1,true,true);g.line([cx,696,cx,199],P.axis,2,1,true,true);
  g.tex('x_1 / \\sqrt{d}',796,cy+36,22,'formula');g.tex('x_2 / \\sqrt{d}',cx-19,198,22,'formula',{color:P.white,align:'right'});
  ring(g,cx,cy,R,P.cyan,.64,2,true);
  const cost=F(b,'cost',52);
  txt(g,'γ = 1',230,703,24,P.white,1-cost,'left');
  const len=Math.hypot(...raw), endR=asPoint(raw[0]/len,raw[1]/len);
  g.line([cx,cy,p0[0],p0[1]],P.lightCyan,2,.7,false,true,true);
  g.dot(...p0,8,P.white,1,true);txt(g,'x',p0[0]+17,p0[1]-22,34);
  const currentR:Point=[mix(p0[0],endR[0],rad),mix(p0[1],endR[1],rad)];
  g.line([cx,cy,...currentR],P.cyan,4,.85);g.dot(...currentR,9,P.cyan,rad,true);
  txt(g,'RMSNorm',endR[0]+46,endR[1]+33,26,P.lightCyan,rad,'left');
  // In the displayed x/√d coordinates the RMS=1 locus is the unit circle.
  const [cX,cY]=asPoint(...c),std=asPoint(unit,-unit),endL=asPoint(unit+.30,-unit+.40);
  trace(g,[p0,[cX,cY]],center,P.purple,3,classic,6);
  trace(g,[[cX,cY],std],F(b,'shift',64),P.purple,3,classic,6);
  trace(g,[std,endL],F(b,'shift',58,67),P.purple,3,classic,7);
  txt(g,'LayerNorm',std[0]-1,std[1]+51,27,P.purple,shift);
  if(cost>0){
    // Take the extra affine input off the blackboard and onto a memory bus.
    const x0=341,x1=645,yy=735;
    txt(g,'HBM',x0-16,yy,23,P.lightCyan,cost,'right');
    txt(g,'SRAM',x1+16,yy,23,P.gold,cost,'left');
    const t=clamp((b.frame-b.row.cues.cost)/180);
    const x=mix(x0+38,x1-44,ease(t));
    g.line([x0,yy,x-26,yy],P.white,2,cost,false,true);
    g.line([x+26,yy,x1,yy],P.white,2,cost,true,true);
    block(g,[x-20,yy-21,40,42],'β',P.orange,cost,24);
  }
  const emp=F(b,'training',52);
  if(emp<1){
    const a=1-emp;
    g.line([1026,265,1669,265],P.purple,2,a,true,true);
    term(g,'平移','Recenter + shift',1030,217,33,a,'left',P.purple);
    g.tex('x - \\mu\\mathbf{1}',1050,323,42,'formula',{color:P.white,a,align:'left'});
    txt(g,'→',1287,323,37,P.white,classic*a);
    g.tex('z + \\beta',1431,323,42,'formula',{color:P.white,a:classic*a,align:'left'});
    g.line([1026,514,1669,514],P.cyan,2,a,true,true);
    term(g,'径向缩放','Radial scaling',1030,464,33,a,'left',P.lightCyan);
    g.tex('x \\to \\frac{x}{\\operatorname{rms}(x)}',1046,575,38,'formula',{color:P.white,a,align:'left'});
  }
  if(emp>0)checkpointPlot(g,b,emp);
  const design=F(b,'design',45);
  term(g,'软硬协同设计','Architecture × Systems Co-Design',966,800,37,design,'center',P.gold,design);
}
