import {Clock, Stage, P, type Point, on, span, before, phase, clamp, mix, ink, axes,
  curve, arrow, stroke} from './geometry';

// Six short words from the recorded English line. Each cell here is one stream
// item. The count is derived from actual crossings of the SGD inlet.
const vocabulary=['one','pass','SGD','where','every','batch','is','brand','new','unseen','text','leaving'];
function conveyor(g:Stage,y:number,position:number,a:number,repeat:boolean){
  const left=247,right=735,inlet=right-55,pitch=117;
  g.line([left,y+45,right,y+45],repeat?P.purple:P.cyan,2.2,a,false,true);
  // Items outside the viewing aperture fade fully before being recycled.
  for(let i=-4;i<=18;i++){
    const x=inlet+(position-i)*pitch;
    if(x<left+47||x>inlet)continue;
    const edge=clamp((x-left-47)/30)*clamp((inlet-x)/22),k=Math.max(0,i-1);
    const token=vocabulary[repeat?k%3:k];
    if(!token)continue;
    const color=repeat?P.purple:k%2?P.blue:P.cyan;
    g.glass([x-52,y-29,104,58],color,a*edge);
    ink(g,token,x,y,22,a*edge);
  }
  arrow(g,[751,y],[795,y],repeat?P.purple:P.cyan,a,2.8);
  g.glass([815,y-34,137,68],repeat?P.purple:P.blue,a);
  ink(g,'SGD',884,y,31,a);
}
export function streams(g:Stage,b:Clock){
  const a=on(b,'start'),train=on(b,'training'),held=on(b,'held'),first=on(b,'pass'),fresh=span(b,'fresh','match');
  const tiny=on(b,'gap'),replay=span(b,'repeat','excuse'),code=on(b,'skip');
  ink(g,'One-Pass SGD',238,188,36,a,'left');
  ink(g,'Fresh Stream',891,190,30,first,'right');
  ink(g,'Multi-Epoch Repetition',239,499,32,a*mix(.76,1,replay),'left');
  const delivered=span(b,'pass','match')*6;
  conveyor(g,309,delivered,a,false);
  conveyor(g,592,6*replay,a,true);
  // The return bend actually connects the model output back to the old input.
  const loop:Point[]=[[895,638],[895,694],[266,694],[266,649]];
  stroke(g,loop,replay,P.purple,on(b,'repeat'),3);
  arrow(g,[266,664],[266,646],P.purple,phase(replay,.88,1),3);
  const labels=on(b,'test');
  g.line([1112,126,1153,126],P.cyan,4,a,false,false);ink(g,'Train Loss',1174,126,27,train,'left');
  g.line([1380,126,1421,126],P.green,4,a,false,false);ink(g,'Held-Out Val Loss',1442,126,27,labels,'left');
  const left=1087,right=1680;
  axes(g,left,431,right,223,a);axes(g,left,731,right,508,a);
  const x=(u:number)=>mix(left+23,right-20,u);
  const trend=(u:number)=>.87*(1-Math.exp(-3.1*u))+.13*u;
  const upper=(u:number):Point=>[x(u),239+153*trend(u)];
  // These are explanatory trajectories. No synthetic trial markers or measured
  // validation values are superimposed on the train/validation pair.
  const u=clamp(.33+.20*span(b,'training','clean')+.47*fresh);
  const valA=held*(1-.75*code*(1-replay));
  curve(g,t=>[x(t),upper(t)[1]-8],P.green,valA,u,3.4);
  curve(g,upper,P.cyan,train,u,3.4);
  ink(g,'单遍训练近乎验证 · One-Pass Train ≈ Val',241,109,32,first*before(b,'skip'),'left');
  ink(g,'极小泛化差距 · Tiny Gen Gap',1674,466,27,tiny,'right');
  const lower=(t:number):Point=>[x(t),544+85*trend(t)+84*phase(t,.48,1)];
  const valid=(t:number):Point=>[x(t),537+86*trend(t)-35*phase(t,.48,1)];
  const stop=mix(.48,1,replay);
  curve(g,valid,P.green,a*mix(.43,1,replay),stop,3.6);
  curve(g,lower,P.cyan,a*mix(.43,1,replay),stop,3.6);
  // One break in the common path, with a visible wedge between the two readings.
  for(let j=0;j<12;j++){
    const t=.52+.038*j;
    const [xx,lo]=lower(t),hi=valid(t)[1],amount=phase(stop,t,t+.045);
    g.line([xx,hi+3,xx,lo-3],P.coral,3,.62*amount,false,true);
  }
  ink(g,'多遍复读两线分叉 · Multi-Epoch Diverges',1680,810,31,on(b,'epochs'),'right');
  ink(g,'Tokens Read',240,783,28,first,'left');
  const total=delivered+6*replay;
  for(let i=0;i<12;i++){
    const xx=424+i*39;
    g.rect([xx,770,25,25],P.blue,1.6,first,true);
    g.data([xx,770,25,25],i<6?P.cyan:P.purple,.88*phase(total,i,i+.45));
  }
  ink(g,String(Math.floor(delivered)+Math.floor(6*replay)),947,784,31,first,'right',P.white,'number');
}
