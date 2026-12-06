import {Clock, Stage, P, type Point, mix, clamp, on, span, before, phase, point, ring, axes,
  arrow, curve, stroke, ink, cite} from './geometry';
import {texWithGloss} from '../../instruments';
import {runs,errors,eMin,sMin,web} from './measurements';

const costX=(steps:number,left:number)=>left+603*Math.log2(steps/.71)/Math.log2(9/.71);
const costY=(examples:number)=>698-444*Math.log2(examples/.72)/Math.log2(4/.72);
function costPlane(g:Stage,left:number,a:number){
  axes(g,left,698,left+633,222,a);
  ink(g,'Examples E',left,176,32,a,'left');
  ink(g,'Steps S',left+625,752,31,a,'right');
}
function limits(g:Stage,left:number,s:number,e:number){
  const x=costX(1,left),y=costY(1);
  g.line([x,698,x,248],P.axis,2,s,false,true,true);
  g.line([left,y,left+625,y],P.axis,2,e,false,true,true);
  ring(g,x,698,6,P.cyan,s);ring(g,left,y,6,P.green,e);
  g.tex('S_{\\min}',x,746,24,'formula',{a:s,color:P.white});
  g.tex('E_{\\min}',left+623,y+32,24,'formula',{a:e,align:'right',color:P.white});
}
const costPoint=(i:number,left:number):Point=>[costX(runs[i].hit/sMin,left),costY(runs[i].examples/eMin)];
const indexLabels=['B₁','B₂','B₃','B₄','B₅'];

export function hitting(g:Stage,b:Clock){
  const a=on(b,'start'),target=on(b,'target'),sweep=span(b,'sweep','time');
  const count=on(b,'counts'),s=on(b,'huge'),e=on(b,'tiny');
  const left=1048, x0=245,x1=860,top=229,base=560;
  const x=(steps:number)=>x0+28+(x1-x0-49)*Math.log(steps/40)/Math.log(1150/40);
  const y=(err:number)=>top+36+247*Math.log(.5/err)/Math.log(.5/.1);
  costPlane(g,left,a);
  axes(g,x0,base,x1,top,a);
  ink(g,'SVHN · Training Error',x0,174,32,a,'left');
  ink(g,'Steps S',x1,600,25,a,'right');
  ink(g,'首次撞线达标测量 · First Hitting Time',237,104,32,on(b,'mechanical')*before(b,'identity'),'left');
  g.line([x0,y(.1),x1,y(.1)],P.green,3,target,false,true);
  ink(g,'Target 0.10',x0,601,25,target,'left',P.green);
  for(const [i,r] of runs.entries()){
    const ready=phase(sweep,(4-i)*.115,.52+(4-i)*.115);
    const preview=phase(span(b,'start','measure'),i*.07,.66+i*.07);
    const head=.67*preview*(1-ready)+ready;
    const pts=r.steps.map((s,j):Point=>[x(s),y(errors[j])]);
    stroke(g,pts,head,r.color,Math.max(.88*preview,ready),3.6);
    const landed=phase(head,.8,.83);
    const origin:Point=[x(r.hit),y(.1)],dest=costPoint(i,left);
    point(g,...origin,6.3,r.color,landed);
    const send=phase(head,.83,1);
    // The moving observation travels below the plotting fields, clear of the axis labels.
    const u=phase(send,0,1), moving:Point=[mix(origin[0],dest[0],u),
      mix(origin[1],dest[1],u)+52*Math.sin(u*Math.PI)];
    point(g,...moving,7.3,r.color,landed*Math.sin(send*Math.PI));
    point(g,...dest,8,r.color,landed*phase(send,.85,1));
    const kx=288+i*107;
    g.data([kx,674,35,13],r.color,.84*a);
    ink(g,indexLabels[i],kx+18,722,25,a*before(b,'counts'));
  }
  const ledger=on(b,'identity');
  // Walk through the same five B, S observations while reading the ledger.
  // The two screen units are fixed: the area really is proportional to examples.
  const choice=2+2*span(b,'identity','huge')-4*span(b,'huge','tiny');
  const idx=Math.min(3,Math.floor(choice)),u=choice-idx;
  const batch=mix(runs[idx].batch,runs[idx+1].batch,u);
  const steps=mix(runs[idx].hit,runs[idx+1].hit,u);
  const width=242*batch/256,height=86*steps/runs[0].hit;
  const pos:Point=[costX(steps/sMin,left),costY(steps*batch/eMin)];
  ring(g,...pos,13.5,P.gold,ledger);
  
  g.data([245,799-height,width,height],P.cyan,.85*ledger);
  ink(g,'B',245+width/2,840,26,ledger);
  ink(g,'S',211,799-height/2,26,ledger);
  ink(g,'账本恒等式 E = B·S · Identity E = B·S',537,762,26,count,'left');
  limits(g,left,s,e);
  ink(g,'Huge B',left+187,746,23,s,'left');
  ink(g,'Tiny B',left+477,costY(1)+32,23,e,'right');
  ink(g,'McCandlish et al., 2018 · SVHN',1700,869,18,on(b,'measure'),'right',P.white,'source');
  texWithGloss(g,'双渐近极限 ·','S_{\\min} / E_{\\min}',1680,815,28,{align:'right',glossColor:P.white,texColor:P.lightCyan,a:s});
}

function rulerForExcess(g:Stage,a:number){
  for(const y of [435,505]){
    g.line([1267,y,1693,y],P.axis,1.7,a,false,true);
    for(let k=0;k<6;k++)g.line([1267+77*k,y,1267+77*k,y+9],P.axis,1.6,a,false,true);
  }
}
export function hyperbola(g:Stage,b:Clock){
  // At frame zero this entire coordinate system, ticks and all five observations
  // coincide exactly with the preceding shot. It slides intact to the derivation.
  const slide=span(b,'start','pairs'),left=mix(1048,247,slide),fit=on(b,'fit',70);
  const divide=on(b,'divide'),examples=on(b,'examples'),product=on(b,'product');
  const equal=span(b,'balance','twiceS'),ratio=on(b,'ratio'),cancel=on(b,'cancel',31),finish=on(b,'batch');
  costPlane(g,left,1);limits(g,left,1,1);
  for(const [i,r] of runs.entries())point(g,...costPoint(i,left),8,r.color,1);
  ink(g,'双曲线折中方程 · Hyperbolic Tradeoff',244,105,33,on(b,'start')*before(b,'balance'),'left');
  cite(g,'McCandlish et al., 2018',on(b,'start'));
  const at=(s:number):Point=>[costX(s,left),costY(1+1/(s-1))];
  curve(g,t=>at(1.354*(8.4/1.354)**t),P.cyan,fit,fit,3.7,true);
  const cursor=mix(6.5,2,equal),[cx,cy]=at(cursor),sx=costX(1,left),ey=costY(1);
  g.line([sx,cy,cx,cy],P.gold,2,divide,false,true,true);
  g.line([cx,cy,cx,ey],P.gold,2,examples,false,true,true);
  ring(g,cx,cy,12,P.gold,divide,3.1);
  g.tex('\\left(\\frac{S}{S_{\\min}} - 1\\right)',1058,239,30,'formula',{a:divide,align:'left',color:P.white});
  g.tex('\\times\\left(\\frac{E}{E_{\\min}} - 1\\right)',1058,314,30,'formula',{a:examples,align:'left',color:P.white});
  g.tex('= 1',1589,314,42,'formula',{a:product,align:'left',color:P.gold});
  // Unit-height strips encode the *normalized* excesses on a common linear scale.
  // Their areas are equal at (2, 2), independently of the logarithmic plot axes.
  rulerForExcess(g,slide);
  const unit=77,ws=unit*(cursor-1),we=unit/(cursor-1);
  g.tex('S / S_{\\min} - 1',1058,413,25,'formula',{a:divide,align:'left',color:P.white});
  g.tex('E / E_{\\min} - 1',1058,483,25,'formula',{a:examples,align:'left',color:P.white});
  g.data([1267,397,ws,33],P.cyan,.84*divide);
  g.data([1267,467,we,33],P.purple,.84*examples);
  const double=on(b,'twiceS'),doubleE=on(b,'twiceE');
  texWithGloss(g,'两倍步数两倍样本 ·','(2S_{\\min},\\; 2E_{\\min})',233,815,28,{align:'left',glossColor:P.white,texColor:P.gold,a:double});
  g.tex('B_{\\text{crit}} = \\frac{E}{S}',1058,581,31,'formula',{a:ratio,align:'left',color:P.white});
  // Digits and variables occupy separate columns, so the cancellation strokes
  // cross just the two factors of 2. Retire that fraction before the quotient lands.
  const frac=ratio*before(b,'batch');
  g.tex('=',1311,581,34,'formula',{a:ratio,color:P.white});
  ink(g,'2',1374,546,32,frac);g.tex('E_{\\min}',1455,546,31,'formula',{a:frac,color:P.white});
  g.line([1348,581,1511,581],P.white,2.4,frac);
  ink(g,'2',1374,617,32,frac);g.tex('S_{\\min}',1455,617,31,'formula',{a:frac,color:P.white});
  for(const yy of [546,617])g.line([1356,yy+16,1391,yy-16],P.coral,3.2,frac*cancel);
  g.tex('(2S_{\\min},\\; 2E_{\\min})',1080,131,30,'formula',{a:doubleE*before(b,'batch'),align:'left',color:P.gold});
  g.tex('\\frac{E_{\\min}}{S_{\\min}}',1350,581,36,'formula',{a:finish,align:'left',color:P.gold,write:on(b,'batch',40)});
  ink(g,'Examples / Update',1060,685,33,on(b,'numerator'),'left');
  texWithGloss(g,'约去系数得临界批 ·','B_{\\text{crit}} = E_{\\min} / S_{\\min}',1698,784,28,{align:'right',glossColor:P.white,texColor:P.gold,a:on(b,'crit')});
}

export function noiseScale(g:Stage,b:Clock){
  const a=on(b,'start'),cov=on(b,'trace'),mean=on(b,'norm'),compare=on(b,'weigh');
  const sweep=span(b,'repeat','power'),law=on(b,'power',54),fine=span(b,'closer','variance');
  const origin:Point=[321,445];
  ink(g,'梯度噪声尺度估计 · Noise Scale Tr(Σ)/‖g‖²',231,122,32,on(b,'proxy')*before(b,'climbs'),'left');
  ink(g,'Per-Sample Noise',237,218,31,cov,'left',P.orange);
  const gradients:Point[]=[[93,-103],[151,-67],[203,-106],[120,22],[187,13],
    [109,-151],[212,-39],[146,-116],[174,44],[81,-53]];
  const meanX=gradients.reduce((acc,v)=>acc+v[0],0)/gradients.length;
  const meanY=gradients.reduce((acc,v)=>acc+v[1],0)/gradients.length;
  const shrink=mix(1,.65,fine);
  const gx=origin[0]+1.75*meanX,gy=origin[1]+1.14*meanY;
  for(const [i,[dx,dy]] of gradients.entries()){
    const tip:Point=[gx+1.75*(dx-meanX)*shrink,gy+1.14*(dy-meanY)*shrink];
    arrow(g,origin,tip,i%2?P.orange:P.coral,a*mix(.61,.92,cov)*mix(1,.66,mean),3.2);
    g.line([gx,gy,...tip],P.orange,1.65,cov*mix(.68,.28,compare),false,true,true);
  }
  arrow(g,origin,[gx,gy],P.cyan,mean,6.2);
  point(g,...origin,7,P.cyan,a);
  ink(g,'Mean Gradient g',239,524,27,mean,'left',P.cyan);
  g.tex(`B_{\\text{noise}} = \\frac{\\textcolor{${P.orange}}{\\operatorname{Tr}(\\Sigma)}}{\\textcolor{${P.cyan}}{\\|g\\|^2}}`,236,668,40,'formula',{a:on(b,'proxy'),align:'left',color:P.white,write:on(b,'divide',42)});

  const x0=1031,right=1678,top=223,base=704;
  axes(g,x0,base,right,top,a);
  ink(g,'Bcrit  (tokens)',x0,173,34,a,'left');
  ink(g,'Train Loss L  (log)',right,784,27,a,'right');
  const x=(l:number)=>mix(x0+32,right-25,Math.log(l/3.4)/Math.log(10.3/3.4));
  const y=(v:number)=>mix(base-22,top+9,Math.log(v/2150)/Math.log(1100000/2150));
  for(const loss of [4,6,10]){
    const xx=x(loss);g.line([xx,base,xx,base+8],P.axis,2,a);
    ink(g,String(loss),xx,740,22,a);
  }
  for(const [v,l] of [[1e4,'10⁴'],[1e5,'10⁵'],[1e6,'10⁶']] as const){
    const yy=y(v);g.line([x0-8,yy,x0,yy],P.axis,2,a);ink(g,l,x0-25,yy,22,a,'right');
  }
  // A measurement in log coordinates has a known domain before the target sweep begins.
  // Show the loss range in which the published WebText2 fits were made.
  const range=on(b,'proxy')*before(b,'repeat');
  g.line([x(3.7),base-69,x(10),base-69],P.green,2,range,false,true,true);
  for(const loss of [3.7,10])ring(g,x(loss),base-69,7,P.green,range);
  ink(g,'Loss Range',right-7,276,31,range,'right');
  // The descending target on the level gauge selects an independently measured WebText2 point.
  const chosen=[web[0],web[2],web[4],web[6],web[9],web[12],web[14]];
  ink(g,'Target L',825,255,25,on(b,'repeat'));
  g.line([825,328,825,667],P.axis,2.1,a,false,true);
  chosen.forEach((v,i)=>{
    const yy=333+i*54;
    g.line([803,yy,847,yy],P.green,2.2,a*.64,false,true);
    const hit=phase(sweep,i/8,(i+1)/8);
    point(g,x(v.loss),y(v.batch),7.6,P.cyan,hit);
  });
  const cursor=333+324*clamp(sweep*8/7);
  g.line([781,cursor,861,cursor],P.green,4,on(b,'repeat'),false,true);
  curve(g,t=>{const l=10*.352**t;return [x(l),y(2.1e8*l**-4.8)];},P.gold,law,law,3.5,true);
  g.tex('B_{\\text{crit}} \\approx 2.1 \\times 10^8 \\cdot L^{-4.8}',1670,120,33,'formula',{a:law,align:'right',color:P.gold,write:on(b,'power',44)});
  ink(g,'目标越低批量越大 · Lower Loss → Larger B',238,813,30,on(b,'lower')*before(b,'climbs'),'left');
  ink(g,'WebText2 干净幂律 · Clean Power-Law Growth',237,813,30,on(b,'climbs'),'left');
  cite(g,'Kaplan et al., 2020 · WebText2',on(b,'web'));
}
