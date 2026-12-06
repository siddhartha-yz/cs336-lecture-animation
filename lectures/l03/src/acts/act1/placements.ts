import {Stage,Clock,P,beat,travel,ramp,swapAt,clamp,ease,mix,cycle,light,tail,fadeExcept,text,formula,block,plus,packet,pointAt,samples,type Pt} from './ink';
import {rig,R,slot,branchOffset,type Gate} from './residual';

const benchX=488,barX=1092,barBottom=655,barStep=19,baseH=22,hStep=8.5;
function layerIndex(g:Stage,depth:number){
  const x=202,base=729,dy=16.1;
  for(let i=0;i<32;i++){
    const y=base-i*dy,sel=clamp(1-Math.abs(depth-i)),ink=mix(.40,.93,clamp(depth-i+1));
    g.data([x,y,71,7],sel>.5?P.gold:P.blue,ink);
    g.line([x+97,y+4,x+126,y+4],P.axis,1.2,.48);
  }
  text(g,'32',x+33,185,28,P.white);text(g,'1',x+33,771,27,P.white);
  const y=base-depth*dy+3;
  g.line([x+81,y,benchX-63,y],P.gold,1.7,.75,false,false,true);
  g.dot(x+81,y,4,P.gold);
}
function depthAxes(g:Stage){
  g.line([barX-14,barBottom+2,barX+32*barStep+7,barBottom+2],P.axis,2,1,true,true);
  g.line([barX-14,barBottom+2,barX-14,287],P.axis,2,1,true,true);
  for(const i of [0,7,15,23,31]){
    const x=barX+barStep*i+8;
    g.line([x,barBottom+2,x,barBottom+10],P.axis,1.6,.9);
    text(g,String(i+1),x,barBottom+37,24,P.white);
  }
  text(g,'层深 · Depth',barX+31*barStep+32,barBottom+88,26,P.white,1,'right');
}
// An explicit uncorrelated-increment model, not reported model measurements.
// Hold the variance axis fixed when switching the measured object from x to Δx.
function depthBars(g:Stage,depth:number,delta:number,focus:number){
  for(let i=0;i<32;i++){
    const a=clamp(depth+1-i);
    if(a<=0)continue;
    const h=mix(baseH+(i+1)*hStep,baseH+hStep,delta)*a;
    const ink=delta>=1?P.green:P.orange;
    g.data([barX+i*barStep,barBottom-h,16,h],ink,(.80+.16*clamp(1-Math.abs(i-focus)))*clamp(2*a));
  }
}
export function growth(g:Stage,b:Clock){
  const f=b.frame,read=travel(b,'raw','depth'),depth=31*ease(read);
  const move=travel(b,'candidate','beforeAdd'),can=beat(b,'candidate',20);
  text(g,'纯前置 · Pre-Norm',446,90,40,P.white);
  layerIndex(g,depth);
  rig(g,benchX,f,[slot(benchX,'entry',P.green,1,'Norm')],{op:'Sublayer',glow:.85,flow:1});
  // Loosely dock the empty frame at the output before the following shot
  // installs the actual block. The input operator remains in place for now.
  const bx=benchX+branchOffset;
  const ghostPath:Pt[]=[[bx+133,452],[bx+133,R.outlet],[bx,R.outlet]];
  const [gx,gy]=pointAt(ghostPath,ease(move));
  g.rect([gx-93,gy-30,186,60],P.gold,2.4,can,true,true);
  g.tex('\\Delta x_\\ell',benchX+170,R.join-36,31,'formula',{color:P.lightCyan});
  g.tex('\\operatorname{Var}(x_\\ell)',1394,210,48,'formula',{color:P.orange});
  depthAxes(g);depthBars(g,depth,0,depth);
  const tipX=barX+barStep*depth+8,tipY=barBottom-baseH-(depth+1)*hStep;
  g.dot(tipX,tipY-5,5,P.gold,.8,true);
  g.tex('\\operatorname{Cov}(x_\\ell, \\Delta x_\\ell) = 0',1375,806,27,'formula',{color:P.white,a:.84});
  g.tex('x_{\\ell+1} = x_\\ell + \\Delta x_\\ell',563,820,31,'formula',{color:P.white});
  fadeExcept(g,tail(b),m=>(m.kind!=='text'||m.value!=='纯前置 · Pre-Norm')&&(m.kind!=='tex'||!['x_{\\ell+1} = x_\\ell + \\Delta x_\\ell','\\Delta x_\\ell'].includes(m.latex)));
}
export function sandwich(g:Stage,b:Clock){
  const f=b.frame,dbl=beat(b,'entrance',24);
  const [oldTitle,newTitle]=swapAt(b,'sandwich',12,14);
  const [oldAxis,newAxis]=swapAt(b,'outside',16,22);
  const [oldEq,newEq]=swapAt(b,'entrance',10,12);
  const begin=ramp(f,32,58),change=beat(b,'bounded',94);
  const seated=beat(b,'grok',36);
  const gates:Gate[]=[slot(benchX,'entry',P.green,1-begin,'Norm'),
    slot(benchX,'entry',P.cyan,dbl,'Norm'),slot(benchX,'outlet',P.lightCyan,seated*(1-dbl),'Norm'),
    slot(benchX,'outlet',P.green,dbl,'Norm')];
  text(g,'支路后置 · Post-sublayer norm',450,90,36,P.white,oldTitle);
  text(g,'双归一化 · Sandwich norm',450,90,38,P.white,newTitle);
  layerIndex(g,31);const firstRig=g.items.length;
  rig(g,benchX,f,gates,{op:'Sublayer',glow:1,flow:1,dashed:'outlet',candidate:1-seated});
  const endRig=g.items.length;
  const models=[['Grok','grok',1010],['Gemma 2','gemma',1278],['OLMo 2','olmo',1557]] as const;
  for(const [name,key,x] of models)text(g,name,x,96,30,P.lightCyan,oldTitle*beat(b,key));
  // When the endpoint first comes into focus, compare the branch increments
  // on their own axis. The residual sum does not inherit a bound.
  g.tex('\\operatorname{Var}(x_\\ell)',1394,210,48,'formula',{color:P.orange,a:oldAxis});
  g.tex('\\operatorname{Var}(\\Delta x_\\ell)',1394,210,48,'formula',{color:P.green,a:newAxis});
  depthAxes(g);
  // Two distinct quantities: the orange accumulator is removed with its label.
  // The green update profile is bounded by the same normalization at every depth.
  if(oldAxis>0){
    const old=new Stage();depthBars(old,31,0,31);
    for(const m of old.items){m.a*=oldAxis;g.items.push(m);}
  }
  if(newAxis>0){
    const h=133;
    for(let i=0;i<32;i++){
      const on=clamp((newAxis*39-i)/7);
      g.data([barX+i*barStep,barBottom-h*on,16,h*on],P.green,.87*newAxis);
    }
    g.line([barX-14,barBottom-h,barX+32*barStep,barBottom-h],P.green,1.8,newAxis,false,false,true);
    text(g,'1',barX-31,barBottom-h,24,P.green,newAxis,'right');
    g.tex('\\gamma = 1',1425,barBottom-h-53,28,'formula',{color:P.white,a:newAxis*(.62+.38*change)});
  }
  g.tex('\\operatorname{Cov}(x_\\ell, \\Delta x_\\ell) = 0',1375,806,27,'formula',{color:P.white,a:oldAxis*.84});
  text(g,'支路增量 · Branch update',1375,803,30,P.green,newAxis);
  g.tex('x + \\operatorname{Norm}(f(x))',564,820,31,'formula',{color:P.white,a:oldEq*seated});
  g.tex('x + \\operatorname{Norm}(f(\\operatorname{Norm}(x)))',564,820,31,'formula',{color:P.white,a:newEq});
  fadeExcept(g,tail(b,34),(m,i)=>i>=firstRig&&i<endRig&&!(m.kind==='text'&&m.value!=='Norm'));
}

const trunk=960,left=594,right=1416,topNorm:Pt=[left,219];
function topology(g:Stage,b:Clock,a:number){
  if(a<=0)return;
  const f=b.frame,guard=beat(b,'outside',34),spr=beat(b,'sprinkle',60),qk=beat(b,'attention',42);
  // Pull back from the live sandwich block. Its trunk, addition, two norms
  // and operator move to their new addresses before the second branch opens.
  const u=ramp(f,12,120),tr=mix(benchX,trunk,u),bot=mix(R.bottom,784,u),top=mix(R.top,94,u);
  const lowerJoin=mix(R.join,466,u),upperJoin=167;
  for(const dx of [-25,25])g.line([tr+dx*u,bot+6,tr+dx*u,top+9],P.gold,2.2,(.38+.62*guard)*a*u,false,true);
  const legs=u<.01?[[bot,lowerJoin+16],[lowerJoin-16,top]]:[
    [bot,lowerJoin+16],[lowerJoin-16,mix(top,upperJoin+15,u)],[mix(top,upperJoin-15,u),top],
  ];
  for(const [lo,hi] of legs){
    g.line([tr,lo,tr,hi],P.cyan,12,(.34-.14*u)*a);
    g.line([tr,lo,tr,hi],P.white,4.2,a,hi===top,true);
  }
  for(const isAttn of [false,true]){
    const branch=isAttn?mix(benchX+branchOffset,right,u):left;
    const split=isAttn?mix(R.split,750,u):428,join=isAttn?lowerJoin:upperJoin;
    const op=isAttn?mix(R.op,614,u):307,input=isAttn?mix(R.entry,704,u):383;
    const output=isAttn?mix(R.outlet,519,u):219;
    const aa=isAttn?a:a*u,ink=isAttn?P.blue:P.purple,dir=isAttn?1:-1;
    const h=isAttn?mix(62,105,u):58,nw=isAttn?mix(178,166,u):166,nh=isAttn?mix(55,42,u):42;
    g.dot(tr,split,5,P.white,aa,true);plus(g,tr,join,P.white,aa,15);
    g.path([[tr,split],[branch,split],[branch,input+nh/2]],ink,2.8,aa,true);
    g.line([branch,input-nh/2,branch,op+h/2],ink,2.8,aa,true);
    g.line([branch,op-h/2,branch,output+nh/2],ink,2.8,aa,true);
    g.path([[branch,output-nh/2],[branch,join],[tr+dir*16,join]],ink,2.8,aa,true);
    g.line([tr+dir*38,join,tr+dir*16,join],ink,2.8,aa,true);
    block(g,branch,input,nw,nh,isAttn?P.cyan:P.green,'Norm',24,aa*(1-u*(1-.42-.58*spr)));
    if(isAttn)block(g,branch,output,nw,nh,P.green,'Norm',24,aa*(1-u*(1-.42-.58*guard)));
    const w=isAttn?mix(226,327,u):206;
    g.glass([branch-w/2,op-h/2,w,h],ink,aa);
    if(isAttn){
      text(g,'Attention',branch,op-24,26,P.white,aa*u);
      for(const [i,label] of ['Q','K'].entries()){
        const xx=branch+(i?65:-65);
        g.rect([xx-44,op+2,88,34],P.gold,1.8,aa*u*(.22+.76*qk),true,true);
        text(g,label,xx,op+19,21,P.white,aa*u*(.48+.52*qk));
      }
    }else text(g,'FFN',branch,op,29,P.white,aa);
    const t=cycle(f+(isAttn?105:0),210);
    packet(g,[[tr,split],[branch,split]],t,ink,aa*light(t),5);
  }
  text(g,'主干净空 · Residual stream',trunk-57,829,30,P.gold,a*u);
  text(g,'QK-Norm',right+126,793,29,P.lightCyan,a*qk);
  // An actual branch update trace settles when the outside norms light up.
  const calm=beat(b,'calm',65);
  const wave=samples(70,t=>[246+354*t,624+(10+34*(1-calm))*Math.sin(33*t)*Math.exp(-9*(t-.48)**2)]);
  g.path(wave,P.green,2.8,a*u*(.36+.64*spr),true);
  text(g,'Δx',231,623,24,P.white,a*u,'right');
}

export function inside(g:Stage,b:Clock){
  const z=travel(b,'open','math'),zoom=ease(z),vanish=ramp(z,0,.48),appear=ramp(b.frame,12,120);
  topology(g,b,1-vanish);
  const target:Pt=[mix(topNorm[0],960,zoom),mix(topNorm[1],445,zoom)];
  const s=mix(1,7.45,zoom),w=166*s,h=42*s,c=target[0],y=target[1];
  // Move the physical glass window; its small label goes away before it
  // grows. The contents are drawn at their own fixed optical size.
  g.glass([c-w/2,y-h/2,w,h],P.green,appear*(.62+.38*Math.max(beat(b,'sprinkle'),zoom)));
  text(g,'Norm',c,y,24,P.white,appear*(1-ramp(z,0,.20)));
  const inn=ramp(z,.63,.32),mem=beat(b,'memory',31);
  if(inn>0){
    text(g,'归一化 · Normalization',c-w/2+57,y-h/2+45,30,P.white,inn,'left');
    formula(g,'x',c-450,y+15,39,inn);
    const vals=[.78,-.46,.27,.87,-.65,.34,.59,-.24];
    vals.forEach((v,i)=>{
      const xx=c-386+i*30;
      g.data([xx,y+14-Math.max(0,v)*62,21,Math.abs(v)*62],v>0?P.lightCyan:P.gold,inn*.92);
    });
    g.line([c-397,y+14,c-136,y+14],P.white,1.4,inn);
    g.line([c-93,y+14,c+51,y+14],P.white,2.4,inn,true);
    g.tex('\\mu,\\; \\sigma^2',c+178,y+14,46,'formula',{color:P.white,a:inn});
    // The memory reads are the unfinished edge handed to the next act.
    for(let i=0;i<4;i++)g.rect([c+360+i*27,y-9,22,46],P.cyan,1.7,mem*inn,true);
    text(g,'GPU memory',c+411,y+76,23,P.lightCyan,mem*inn);
  }
}
