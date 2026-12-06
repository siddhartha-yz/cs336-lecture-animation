import {Clock, Stage, P, type Point, on, phase, span, before, mix, ink, axes, stroke,
  point, ring, cite, ruler} from './geometry';
import {dial} from './batches';
import {widths, type Sweep} from './measurements';

type Field={left:number;right:number;top:number;bottom:number};
const sweepField:Field={left:1008,right:1680,top:240,bottom:668};
const reference:Field={left:260,right:880,top:395,bottom:694};
const baseField:Field={left:1053,right:1680,top:216,bottom:692};
const xAt=(f:Field,lr:number)=>mix(f.left+24,f.right-21,(lr+18.45)/9.7);
const yAt=(f:Field,loss:number)=>mix(f.bottom-20,f.top+12,(loss-3.67)/3.2);
function sweepAxes(g:Stage,f:Field,a:number,labels:number,pinned=false){
  axes(g,f.left,f.bottom,f.right,f.top,a);
  for(const v of [-18,-15,-12,-9]){
    const x=xAt(f,v);
    g.line([x,f.bottom,x,f.bottom+7],P.axis,1.7,a);
    ink(g,String(v).replace('-','−'),x,f.bottom+37,22,labels);
  }
  ink(g,pinned?'log₂ Base LR η₀':'log₂ Learning Rate η',f.right,f.bottom+83,30,labels,'right');
}
function series(s:Sweep,pinned:boolean){
  const start=pinned?-17:s.start;
  return (pinned?s.pinned:s.standard).map((loss,i):Point=>[start+i*.5,loss]);
}
function minimum(s:Sweep,pinned:boolean):Point{
  const pts=series(s,pinned),i=pts.reduce((m,p,i)=>p[1]<pts[m][1]?i:m,0);
  const [x,y]=pts[i];
  // Interpolate the valley between adjacent sampled rates; keep measured loss differences.
  const lo=pts[i-1][1],hi=pts[i+1][1];
  return [x+.25*(lo-hi)/(lo+hi-2*y),y];
}
function spectrum(g:Stage,f:Field,pinned:boolean,amps:number[],progress:number[],feet:number){
  widths.forEach((s,i)=>{
    const pts=series(s,pinned).map(([lr,l]):Point=>[xAt(f,lr),yAt(f,l)]);
    stroke(g,pts,progress[i],s.color,amps[i],3.7);
    const [lr,l]=minimum(s,pinned),x=xAt(f,lr),y=yAt(f,l);
    const hit=amps[i]*feet*phase(progress[i],.78,.95);
    g.line([x,y,x,f.bottom-1],s.color,1.7,hit,false,true,true);
    point(g,x,y,5.9,s.color,hit);
  });
}
function crossSection(g:Stage,left:number,top:number,pitch:number,depthGap:number,cells:number,
    a:number,init:number,steps:number){
  const size=pitch*.79,available=Math.max(1,cells),height=Math.min(42,depthGap*.48);
  for(let layer=0;layer<3;layer++){
    const y=top+layer*depthGap;
    for(let i=0;i<16;i++){
      const fraction=Math.min(1,Math.max(0,available-i));
      if(!fraction)continue;
      const x=left+i*pitch;
      const box:[number,number,number,number]=[x,y,size*fraction,height];
      g.data(box,P.blue,.86*a*fraction);
      if(layer)g.data(box,layer===1?P.purple:P.green,.88*a*fraction*(layer===1?init:steps));
      if(layer<2){
        g.line([x+size*fraction/2,y+height,x+size*fraction/2,y+depthGap],P.lightCyan,1.35,.55*a*fraction,false,true);
        if(i+1<available)g.line([x+size/2,y+height,x+pitch+size/2,y+depthGap],P.blue,1.2,.46*a*fraction,false,true);
      }
    }
    // The purple and green overlays are independently timed to the two changes in μP.
    if(layer!==0){
      const highlight=layer===1?init:steps;
      g.rect([left-8,y-7,pitch*available+8,height+14],layer===1?P.purple:P.green,2.5,highlight,true);
    }
  }
}
export function trackRate(g:Stage,b:Clock){
  const a=on(b,'start'),mlp=on(b,'mlp'),drift=on(b,'drift'),rule=on(b,'rule');
  const expansion=[span(b,'scale','optimal'),span(b,'drift','grows'),span(b,'updating','rule')];
  const widen=2+2*expansion[0]+4*expansion[1]+8*expansion[2];
  const active=[on(b,'rate',85),expansion[0],expansion[1],expansion[2]];
  const selected=[before(b,'scale'),on(b,'optimal')*before(b,'drift'),
    on(b,'grows')*before(b,'updating'),on(b,'rule')];
  const knob=a*before(b,'consider');
  dial(g,521,434,-2.3+1.65*span(b,'knob','rate'),knob);
  ink(g,'Learning Rate η',521,566,36,on(b,'rate')*knob);
  crossSection(g,257,288,32,111,widen,on(b,'consider'),0,0);
  g.path([[228,285],[215,285],[215,553],[228,553]],P.lightCyan,2.2,a,true);
  ink(g,'MLP',242,203,36,on(b,'mlp'),'left');
  ink(g,'Fixed depth',249,608,27,on(b,'fixed'),'left');
  widths.forEach((s,i)=>ink(g,'w = '+s.width,835,202,35,mlp*selected[i],'right',P.gold,'number'));
  ruler(g,253,765,664,8,P.blue,a);
  g.data([253+32*widen-6,649,12,23],P.gold,.88*mlp);
  ink(g,'固定深度横向拓宽 · Fixed Depth, Scale Width',235,119,31,on(b,'consider')*before(b,'extrapolate'),'left');
  sweepAxes(g,sweepField,a,a);
  ink(g,'Training Loss',1008,181,32,a,'left');
  spectrum(g,sweepField,false,active,active,drift);
  const valleys=widths.map(s=>{const [lr,l]=minimum(s,false);return [xAt(sweepField,lr),yAt(sweepField,l)] as Point;});
  stroke(g,valleys,span(b,'rule','minima'),P.orange,rule,3.2,true);
  ink(g,'常规谷底向左漂移 · Minima Drift Left (1/w)',1681,120,31,drift,'right');
  widths.forEach((s,i)=>{
    const xx=255+i*145;
    g.line([xx,740,xx+24,740],s.color,4,a*mix(.40,1,active[i]),false,true);
    ink(g,String(s.width),xx+43,740,24,a*mix(.70,1,active[i]),'left');
  });
  g.tex('\\eta_{\\text{opt}} \\propto \\frac{1}{w}',241,820,34,'formula',{a:rule,align:'left',color:P.gold,write:on(b,'rule',42)});
  ink(g,'预测旋钮落点外推 · Extrapolate LR Knob',1683,818,31,on(b,'extrapolate'),'right');
}

export function alignRate(g:Stage,b:Clock){
  const a=on(b,'start'),shift=span(b,'start','moving'),init=on(b,'init'),layers=on(b,'layer');
  const pin=on(b,'pinned'),mu=on(b,'maximal'),both=on(b,'both'),predict=on(b,'predict'),reuse=on(b,'reuse');
  // First clear the shared upper-left space vertically; only then does the
  // moving reference enter the network's horizontal footprint.
  const fold=span(b,'start','school');
  const move=(key:keyof Field)=>mix(sweepField[key],reference[key],key==='top'?fold:shift);
  const f:Field={left:move('left'),right:move('right'),top:move('top'),bottom:move('bottom')};
  const refAlpha=mix(1,.56,shift);
  const refInk=mix(refAlpha,.18,pin)+.58*predict*before(b,'reparam');
  sweepAxes(g,f,refAlpha,(1-shift)*before(b,'start',12));
  spectrum(g,f,false,Array(4).fill(refInk),[1,1,1,1],1);
  const refs=widths.map(s=>{const [lr,l]=minimum(s,false);return [xAt(f,lr),yAt(f,l)] as Point;});
  g.path(refs,P.orange,2.7,refInk,true,true);
  // Shrink the same fixed-depth section to make room for the migrating standard curves.
  crossSection(g,mix(257,283,fold),mix(288,232,fold),mix(32,24,fold),mix(111,39,fold),
    16,1,init,layers);
  ink(g,'Init Scale',732,255,24,init,'left',P.purple);
  ink(g,'Layer Step',732,316,24,layers,'left',P.green);
  ink(g,'初始化与分层步长 · Init & Layerwise Steps',243,146,31,on(b,'rescale')*before(b,'maximal'),'left');
  ink(g,'Standard',886,365,25,on(b,'moving'),'right');
  // Keep the destination rate scale on the bench as the first graph slides
  // across. Its ticks are the reference against which a drift is measured.
  ruler(g,1067,1679,748,12,P.blue,a*before(b,'rescale'));
  ink(g,'Base Learning Rate',1679,810,28,a*before(b,'rescale'),'right');
  const enter=on(b,'rescale',35);
  // During the comparison the left network's scale and the right sweep span
  // the same instrument height, including the width-indexed scale below.
  sweepAxes(g,baseField,enter,enter,true);
  ink(g,'Training Loss',baseField.left,169,30,enter,'left');
  const reveal=[on(b,'optimal',54),on(b,'base',50),on(b,'pinned',49),on(b,'width',57)];
  const refX=xAt(baseField,-10);
  g.line([refX,baseField.top+2,refX,baseField.bottom],P.gold,3.2,pin,false,true);
  spectrum(g,baseField,true,reveal,reveal,1);
  ink(g,'Optimal Base LR η₀*',1679,169,29,pin,'right',P.gold);
  ink(g,'Maximal Update Parameterization',1690,110,37,mu*before(b,'mu'),'right',P.gold);
  ink(g,'最大更新参数化 μP · Maximal Update (μP)',1690,110,32,on(b,'mu'),'right');
  ink(g,'基础学习率原位对齐 · Aligned Base LR Minima',1478,831,28,on(b,'same')*before(b,'mu'),'right');
  g.glass([275,744,400,83],P.orange,both);
  ink(g,'Predict Shift',475,785,32,predict);
  g.glass([724,762,312,72],P.gold,both);
  ink(g,'Pin via μP',880,798,33,on(b,'reparam'));
  ring(g,refX,yAt(baseField,minimum(widths[3],true)[1]),12,P.gold,reuse,2.6);
  cite(g,'Yang et al., 2022 · Yao et al., 2023',on(b,'mu'));
}
