import {Stage, Clock, P, anchor, axes, bracket, curve, enter, ink, mix,
  ring, travel, until, type Plot, type Point} from './marks';
import {seedCurves, seedFit, seedTicks, seedX, seedY} from './compute';

const questionPlot: Plot={left:350,right:1658,top:248,bottom:633};
function marksUnderTicks(g: Stage,p: Plot,a: number,labels: number) {
  for(let j=0;j<3;j++){
    const x=seedX(p,j/3),end=seedX(p,(j+1)/3),y=p.bottom+77;
    bracket(g,x+2,end-2,y,11,P.gold,a);
    ink(g,'×2',(x+end)/2,y+49,33,labels,'center',P.gold,'number');
  }
}
export function inspectAxes(g: Stage,b: Clock) {
  const a=enter(b,'open',20), enlarge=travel(b,'open','student');
  const p={left:mix(1080,questionPlot.left,enlarge),right:mix(1685,questionPlot.right,enlarge),
    top:questionPlot.top,bottom:mix(620,questionPlot.bottom,enlarge)};
  axes(g,p,a);seedTicks(g,p,a,a);
  seedCurves(g,p,[a,a,a],mix(.36,1,travel(b,'open','recall')));
  const recall=enter(b,'recall')*until(b,'horizontal');
  const point=seedFit(p,0,mix(.10,.80,travel(b,'recall','graph')));
  ring(g,...point,13,P.white,recall,2.4);
  const base=seedFit(p,0,.14),slope=seedFit(p,0,mix(.14,.43,travel(b,'earlier','power')));
  g.path([base,[slope[0],base[1]],slope],P.white,2,enter(b,'earlier')*until(b,'graph'),true);
  ink(g,'Loss',p.left+42,p.top-13,32,a,'left');
  ink(g,'Seed Tokens',1656,765,28,a,'right');
  // The two readouts name the quantities first; only the student's final
  // question turns them into alternatives. No tick multiplier is disclosed.
  const name=a*until(b,'ask'),suspense=enter(b,'ask');
  const left: [number,number,number,number]=[251,124,537,76];
  const right: [number,number,number,number]=[1087,124,583,76];
  g.glass(left,P.cyan,a);g.glass(right,P.purple,a);
  ink(g,'Seed-token count',519,162,31,name);ink(g,'Attainable loss',1378,162,31,name);
  ink(g,'True Linear Law?',519,162,33,suspense);ink(g,'Disguised Power Law?',1378,162,33,enter(b,'axes'));
  const narrow=enter(b,'vertical')*until(b,'inspect');
  const x=seedX(p,1)+19,y0=seedY(p,mix(3.75,2.90,travel(b,'vertical','loss'))),y1=seedY(p,2.68);
  g.path([[x+9,y0],[x+23,y0],[x+23,y1],[x+9,y1]],P.white,2.1,narrow,true);
  const trace=enter(b,'loss')*until(b,'inspect'),s=travel(b,'loss','inspect');
  ring(g,...seedFit(p,2,mix(.16,.89,s)),11,P.gold,trace,2.3);
  const inLens=enter(b,'horizontal'),search=travel(b,'inspect','closely');
  const intervals=[0,1];
  intervals.forEach(i=>bracket(g,seedX(p,i/3)+1,seedX(p,(i+1)/3)-1,707,9,P.gold,inLens));
  const lensX=mix(seedX(p,1/6),seedX(p,.5),search),lensY=735;
  ring(g,lensX,lensY,22,P.gold,inLens,3.5);
  g.line([lensX+16,lensY+16,lensX+38,lensY+27],P.gold,5,inLens,false,true);
  anchor(g,b,'open','vertical','看似线性的坐标 · Linear-Looking Axes',245,817,32);
  anchor(g,b,'vertical','ask','窄范围损失刻度 · Narrow Loss Window',245,817,32);
  anchor(g,b,'ask',null,'规律变了还是伪装？ · Linear or Disguised?',245,817,31);
  // posesFor freezes this pose. Its central timer at (960,831) has open space
  // through the entire post-voice interval, including under the loupe handle.
}

const power=(n: number)=>n**-1.4;
const exponential=(n: number)=>Math.exp(-1.4*(n-1));
const tangent=(n: number)=>1-1.4*(n-1);
function lossRulers(g: Stage,b: Clock,p: Plot) {
  const move=travel(b,'plain','other'),a=move*until(b,'zoom');
  if(a<=0)return;
  const x1=mix(1430,1211,move),x2=1601,lo=2.7,hi=2.9;
  const y=(v: number,log: boolean)=>mix(628,298,log?Math.log(v/lo)/Math.log(hi/lo):(v-lo)/(hi-lo));
  const linked=enter(b,'narrow')*a;
  ink(g,'Loss',x1,202,34,a);ink(g,'log Loss',x2,202,34,a);
  for(const x of [x1,x2])g.line([x,277,x,655],P.lightCyan,2.2,a,false,true);
  for(let i=0;i<5;i++){
    const v=lo+.05*i,plain=y(v,false),log=y(v,true);
    ink(g,v.toFixed(2),x1-41,plain,26,a,'right');
    if(i===0||i===2||i===4)ink(g,v.toFixed(2),x2+36,log,26,a,'left');
    g.line([x1-10,plain,x1+10,plain],P.white,2,a);
    g.line([x2-10,log,x2+10,log],P.white,2,a);
    g.line([x1+12,plain,x2-12,log],i===2?P.gold:P.blue,i===2?3:1.6,linked,false,true);
  }
  const read=mix(hi,lo,travel(b,'narrow','zoom'));
  const py=y(read,false),ly=y(read,true);
  g.line([x1+12,py,x2-12,ly],P.white,2.6,linked,false,true);
  g.dot(x1,py,5.5,P.gold,linked);g.dot(x2,ly,5.5,P.gold,linked);
  const x=p.right+40;
  g.path([[x-12,seedY(p,hi)],[x,seedY(p,hi)],[x,seedY(p,lo)],[x-12,seedY(p,lo)]],P.gold,2.5,linked,true);
}
function taylorWindow(g: Stage,b: Clock,a: number) {
  if(a<=0)return;
  const p={left:1015,right:1688,top:269,bottom:662};
  axes(g,p,a);
  const tiny=travel(b,'zoom','tiny'),wide=travel(b,'linear','doubt');
  const lo=mix(mix(.78,.92,tiny),.49,wide),hi=mix(mix(1.27,1.08,tiny),2.55,wide);
  const left=mix(p.left+69,p.left+19,wide),right=mix(p.right-65,p.right-18,wide);
  const minimum=Math.min(exponential(hi),power(hi)),maximum=Math.max(exponential(lo),power(lo));
  const x=(n: number)=>mix(left,right,(n-lo)/(hi-lo));
  const y=(v: number)=>mix(p.bottom-42,p.top+43,(v-minimum)/(maximum-minimum));
  const at=(fn:(n: number)=>number)=>(n: number): Point=>[x(n),y(fn(n))];
  // Change the actual viewport. At high magnification the two families and
  // the common tangent traverse the entire window practically on top of one
  // another. Pulling back shows what happened beyond the original support.
  for(const xx of [left,right]){
    g.line([xx,274,xx,644],P.lightCyan,1.8,a*.80,false,true);
    g.path([[xx-6,280],[xx,272],[xx+6,280]],P.lightCyan,2,a);
  }
  for(const [fn,color] of [[power,P.cyan],[exponential,P.purple]] as const){
    curve(g,at(fn),color,a,.92,1.08,4.6);
    curve(g,at(fn),color,a,lo,.92,3.5,true);
    curve(g,at(fn),color,a,1.08,hi,3.5,true);
  }
  const slope=enter(b,'taylor');
  curve(g,at(tangent),P.white,a*slope,Math.max(lo,.85),Math.min(hi,1.16),2.4);
  ring(g,x(1),y(1),8,P.gold,a*slope,2.2);
  g.line([p.left+18,713,p.left+55,713],P.cyan,3.8,a);
  ink(g,'Power Law (n⁻ᵅ)',p.left+81,713,26,a,'left');
  g.line([p.left+345,713,p.left+382,713],P.purple,3.8,a);
  ink(g,'Exponential (e⁻ᵏⁿ)',p.left+402,713,26,a,'left');
  ink(g,'Taylor Approximation Zoom',p.right,211,37,a,'right');
}
export function revealAxis(g: Stage,b: Clock) {
  const a=enter(b,'open',18),contract=travel(b,'hidden','other');
  const p={left:mix(questionPlot.left,253,contract),right:mix(questionPlot.right,854,contract),
    top:mix(questionPlot.top,250,contract),bottom:questionPlot.bottom};
  axes(g,p,1);seedTicks(g,p,1,1);seedCurves(g,p,[1,1,1]);
  marksUnderTicks(g,p,a,a);
  // A drafting divider laid across a physical interval. Its span is invariant
  // while its feet walk between ticks, before the spoken numeric readout.
  const divider=enter(b,'explain')*until(b,'ticks');
  const left=seedX(p,mix(0,1/3,travel(b,'explain','read'))),right=left+(seedX(p,1)-seedX(p,0))/3;
  const center=(left+right)/2;
  g.path([[left,p.bottom-10],[center,p.bottom-56],[right,p.bottom-10]],P.gold,2.6,divider,true);
  ring(g,center,p.bottom-56,6,P.gold,divider,2);
  const tickWords=['two','four','eight','sixteen'];
  tickWords.forEach((cue,j)=>{
    const x=seedX(p,j/3),light=enter(b,cue,10)*until(b,'hidden');
    g.line([x-21,p.bottom-2,x+21,p.bottom-2],P.gold,3.2,light);
  });
  ink(g,'Loss',p.left+mix(42,25,contract),p.top-mix(13,22,contract),32,1,'left');
  const readout=enter(b,'hidden');
  ink(g,'Hidden Log Axis',p.left,167,38,readout,'left');
  // Preserve the original board during the 26f join; open the new coordinate
  // system only once its left edge is clear of the retreating seed-token axis.
  lossRulers(g,b,p);
  taylorWindow(g,b,enter(b,'zoom',28));
  const progress=travel(b,'read','double')*until(b,'hidden');
  const x=mix(seedX(p,0),seedX(p,1),progress);
  g.line([x,p.bottom-18,x,p.bottom],P.gold,2.5,progress*until(b,'hidden'));
  anchor(g,b,'open','taylor','暗藏翻倍对数轴 · Hidden ×2 Log Ticks',237,827,32);
  anchor(g,b,'taylor','widen','局部泰勒切线近似 · Local Taylor Tangent',237,827,32);
  anchor(g,b,'widen',null,'窄窗难辨幂律指数 · Power vs Exponential',237,827,32);
}
