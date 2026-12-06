import {miniature} from './activations';
import {P, at, focus, gelu, mix, node, relu, ring, sigmoid, signed, swap, swish, term, text,
  trace, tween, type Draw, type Pt, type Stage} from './ink';

const forkX=426,mergeX=1190,midY=536,hiY=426,loY=649;
function classic(g:Stage,a:number) {
  term(g,'双矩阵','Classic MLP',462,166,29,a);
  const names=['x','W₁','φ','W₂','y'];
  [524,750,972,1200,1450].forEach((x,i)=>{
    if(i)g.line([x-160,246,x-48,246],P.white,2.4,a,true,true);
    if(i===0||i===4)text(g,names[i],x,246,38,P.white,a);
    else node(g,[x-43,213,86,66],names[i],P.blue,a,32);
  });
}
const upper:Pt[]=[[forkX,midY],[forkX,hiY],[600,hiY]];
const lower:Pt[]=[[forkX,midY],[forkX,loY],[600,loY]];

function fork(g:Stage, gate:number, value:number, product:number, down:number, a=1) {
  g.line([294,midY,forkX,midY],P.white,3,a,false,true);
  text(g,'x',259,midY,48,P.white,a);g.dot(forkX,midY,6,P.white,a,true);
  trace(g,upper,gate,P.cyan,3.4,a,true,4);trace(g,lower,value,P.gold,3.4,a,true,4);
  node(g,[600,hiY-40,154,80],'x W₁',P.cyan,gate*a,38);
  g.line([755,hiY,807,hiY],P.cyan,3,gate*a,true,true);
  node(g,[812,hiY-40,132,80],'φ(·)',P.cyan,gate*a,39);
  node(g,[600,loY-40,154,80],'x V',P.gold,value*a,38);
  trace(g,[[944,hiY],[1082,hiY],[1130,midY],[mergeX-34,midY]],gate,P.cyan,3.3,a);
  trace(g,[[754,loY],[1082,loY],[1130,midY],[mergeX-34,midY]],value,P.gold,3.3,a);
  ring(g,mergeX,midY,32,P.green,product*a,3);
  text(g,'⊙',mergeX,midY,40,P.white,product*a);
  trace(g,[[mergeX+33,midY],[1360,midY]],product,P.green,3.6,a,true,5);
  node(g,[1360,midY-40,147,80],'W₂',P.green,down*a,40);
  g.line([1508,midY,1647,midY],P.white,3.2,down*a,true,true);
  text(g,'y',1680,midY,47,P.white,down*a);
}

export const architecture:Draw=(g,b)=>{
  const gate=at(b,'gate',42),active=at(b,'activation',44),v=at(b,'parallel',72);
  const mul=at(b,'product',55),down=at(b,'down',65);
  const close=tween(b,'open',102),room=tween(b,'open',27,83);
  miniature(g,mix(240,201,close),170,mix(1250,167,close),mix(402,115,close),swish,P.gold,1-.82*gate);
  classic(g,(1-.82*gate)*room);
  // The second arm is a separate projection of x, not the output of W1.
  fork(g,Math.max(.18,gate),Math.max(.18*gate,v),Math.max(.18*gate,mul),Math.max(.18*gate,down),room);
  term(g,'双路门控','Gated linear unit',218,343,34,gate,'left',P.white,gate);
  const dau=at(b,'dauphin',22),sh=at(b,'shazeer',22);
  text(g,'Dauphin et al., 2017',933,164,25,P.lightCyan,dau*(1-.82*active),'left');
  text(g,'→   Shazeer, 2020',1234,164,25,P.green,sh*(1-.82*active),'left');
  g.tex('\\varphi(x W_1)',871,353,27,'formula',{color:P.cyan,a:active*(1-mul)});
  g.tex('d \\to h',686,728,28,'formula',{color:P.gold,a:at(b,'width',25)});
  g.tex('h \\to d',1434,621,28,'formula',{color:P.green,a:down});
  term(g,'逐元素乘','Entrywise product',1189,763,30,mul,'center',P.green,mul);
  g.tex('y = (\\varphi(x W_1) \\odot x V) W_2',910,836,34,'formula',{color:P.white,a:down});
};

const gatesA=[.05,.28,.81,.96,.13,.64],gatesB=[.92,.08,.41,.22,.96,.05];
const valsA=[1.20,-.74,.86,-1.08,.56,.94],valsB=[.48,.92,-1.12,.73,-.82,1.16];
const logit=(g:number)=>Math.log(g/(1-g));

// Signed rails share a zero and a scale: the product can be read directly
// as a fraction of the value above it, including for negative features.
function bar(g:Stage,x:number,y:number,v:number,color:string,a:number) {
  g.line([x-68,y+7,x+68,y+7],P.axis,1.2,a);
  g.line([x,y-12,x,y+20],P.white,1.25,.8*a);
  if(Math.abs(v)>.003)g.data([x+Math.min(0,52*v),y,Math.abs(52*v),14],color,.91*a);
  text(g,signed(v),x,y-30,28,P.white,a);
}
export const valves:Draw=(g,b)=>{
  const detail=at(b,'static',45);
  if(detail<1) {
    classic(g,.18*(1-detail));fork(g,1,1,1,1,1-detail);
    term(g,'逐元素乘','Entrywise product',1189,763,30,1-detail,'center',P.green);
  }
  if(!detail)return;
  const gates=at(b,'gate',52),token=at(b,'token',78),product=at(b,'scale',50);
  // Interpolate the two (pre-activation, value) projections of the input.
  const t=token*(1-tween(b,'coupling',95));
  const a=detail,back=at(b,'linear',44),ray=at(b,'backward',82);
  term(g,'逐通道阀门','Channel-wise gates',204,123,39,a);
  text(g,'“dog”',1398,126,32,P.cyan,a*focus(1-t),'center','sample','mono');
  text(g,'↔',1498,126,31,P.white,a);
  text(g,'“man”',1590,126,32,P.gold,a*focus(t),'center','sample','mono');
  const [thresholdOut,gateIn]=swap(gates),plain=a*thresholdOut,dual=a*gateIn;
  term(g,'硬阈值','Threshold',206,292,31,plain);g.tex('z > 0',207,344,30,'formula',{color:P.cyan,a:plain,align:'left'});
  term(g,'投影','Projection',206,477,31,plain);g.tex('z = x W_1',207,524,30,'formula',{color:P.gold,a:plain,align:'left'});
  term(g,'输出','ReLU',206,665,31,plain);g.tex('\\max(0, z)',207,712,30,'formula',{color:P.green,a:plain,align:'left'});
  term(g,'门值','Gate',206,292,31,dual);g.tex('g = \\sigma(x W_1)',207,344,30,'formula',{color:P.cyan,a:dual,align:'left'});
  term(g,'线性支路','Value',206,477,31,dual);g.tex('v = x V',207,524,31,'formula',{color:P.gold,a:dual,align:'left'});
  term(g,'乘积','Product',206,665,31,dual*focus(product));g.tex('h = g \\odot v',207,712,30,'formula',{color:P.green,a:dual*focus(product),align:'left'});
  for(let i=0;i<6;i++){
    const x=579+i*208,gate=sigmoid(mix(logit(gatesA[i]),logit(gatesB[i]),t));
    const v=mix(valsA[i],valsB[i],t),openness=mix(v>0?1:0,gate,gates);
    text(g,'i = '+(i+1),x,209,24,P.lightCyan,a);
    const h=139;g.glass([x-h/2,316,h,25],P.cyan,a);
    if(openness>0)g.data([x-h/2,316,h*openness,25],P.cyan,a*.9);
    g.line([x-h/2+h*openness,307,x-h/2+h*openness,349],P.white,2.1,a);
    text(g,openness.toFixed(2),x,278,31,P.white,a);
    bar(g,x,508,v,i===3&&ray>.02?P.green:P.gold,a);
    if(plain)bar(g,x,690,relu(v),P.green,plain);
    if(product)bar(g,x,690,v*gate,P.green,a*product);
  }
  const [productOut,gradientIn]=swap(back);
  const front=a*productOut*at(b,'coupling',30);
  g.tex('h_i = \\sigma(a_i)\\, v_i',965,807,38,'formula',{color:P.green,a:front});
  // Adjoint signal from h to v. The derivative is the gate value, not 1:
  // there is no σ′ here, but a closed gate still attenuates this gradient.
  const x4=579+3*208,dx=52*gatesA[3]*valsA[3];
  const path:Pt[]=[[x4+dx,697],[x4-93,697],[x4-93,414],[335,414],[335,449]];
  trace(g,path,back,P.green,2.8,a);
  trace(g,path,ray,P.white,3.4,a*(1-.6*tween(b,'flat',43)),false,6);
  g.tex('\\frac{\\partial h_4}{\\partial v_4} = g_4 = 0.96',966,804,34,'formula',{color:P.green,a:a*gradientIn});
};

const familyNames=['ReGLU','GeGLU','SwiGLU'],familyColors=[P.lightCyan,P.purple,P.gold];
const memberNames=[['ReLU','GELU','Swish'],['T5 v1.1','Gemma 2 / 3 / 4'],['PaLM','LLaMA 1–4','Qwen','OLMo','CS336 A1']];
export const families:Draw=(g,b)=>{
  const rr=at(b,'relu',24),ge=at(b,'gelu',25),sw=at(b,'swish',27);
  const compare=at(b,'compare',55),won=at(b,'gated',40);
  const weights=[(1-ge),(ge*(1-sw)),sw];
  const h=[rr*(1-ge),Math.max(ge*(1-sw),compare),sw];
  term(g,'门控命名','Gate functions',192,127,39);
  g.tex('h = \\varphi(a) \\odot v',762,236,41,'formula',{color:P.white});
  const ys=[361,511,661],slotX=644,slotY=358,slotW=302,slotH=271;
  // All three activations fit the very same socket and retain the same linear branch.
  const named=['reglu','geglu','swiglu'].map(k=>at(b,k,18));
  for(let i=0;i<3;i++){
    const y=ys[i],hi=focus(h[i]),color=familyColors[i];
    miniature(g,195,y-56,114,86,[relu,gelu,swish][i],color,hi);
    text(g,memberNames[0][i],339,y,36,P.white,hi,'left');
    g.path([[465,y],[519,y],[573,489],[slotX,489]],color,2.4,hi,true);
    if(h[i]>.02)g.dot(573,489,5.2,color,h[i],true);
  }
  const functions=[relu,gelu,swish];
  for(let i=0;i<3;i++) {
    const a=weights[i]*(1-compare);if(!a)continue;
    g.glass([slotX,slotY,slotW,slotH],familyColors[i],a);
    miniature(g,slotX+47,slotY+25,slotW-94,135,functions[i],familyColors[i],a);
    text(g,h[i]>.001?memberNames[0][i]:'φ(a)',slotX+slotW/2,slotY+211,46,P.white,a*(1-named[i]));
    text(g,familyNames[i],slotX+slotW/2,slotY+211,47,P.white,a*named[i]);
  }
  if(compare){
    g.glass([slotX,slotY,slotW,slotH],P.green,compare);
    [gelu,swish].forEach((fn,i)=>miniature(g,slotX+47,slotY+25,slotW-94,135,fn,familyColors[i+1],compare));
    text(g,'φ(a)',slotX+slotW/2,slotY+211,47,P.white,compare);
    text(g,'GeGLU',1106,245,26,P.purple,compare,'left');
    text(g,'SwiGLU',1106,411,26,P.gold,compare,'left');
  }
  const v:Pt[]=[[890,718],[1002,718],[1002,518]];
  text(g,'v',855,718,37,P.gold);
  g.path(v,P.gold,2.7,1,true);g.line([946,489,975,489],P.white,3);
  ring(g,1002,489,25,P.green,1,2.6);text(g,'⊙',1002,489,33,P.white);
  term(g,'模型谱系','Model families',1160,175,33);
  const group=(x:number,y:number,names:string[],revs:number[],strength:number,col:string,spacing:number)=>{
    names.forEach((s,i)=>{
      const yy=y+i*spacing,opacity=Math.max(.18,revs[i]*strength);
      g.line([x-65,yy,x-20,yy],col,2,opacity,false,true);
      g.dot(x-15,yy,4,col,opacity,true);
      text(g,s,x,yy,32,P.white,opacity,'left');
    });
  };
  const G=focus(ge*(1-sw)+compare*.82),S=focus(sw);
  g.path([[1027,489],[1102,489],[1102,284],[1210,284]],P.purple,2.6,G,true);
  g.line([1210,284,1210,341],P.purple,2,G);
  group(1275,284,memberNames[1],[at(b,'t5'),at(b,'gemma')],G,P.purple,57);
  g.path([[1027,489],[1102,489],[1102,451],[1210,451],[1210,723]],P.gold,2.6,S,true);
  group(1275,451,memberNames[2],['palm','llama','qwen','olmo','a1'].map(k=>at(b,k)),S,P.gold,68);
  g.tex('\\varphi(a) \\cdot v',793,779,35,'formula',{color:P.gold,a:won});
};
