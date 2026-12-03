import {Stage,Clock,P,after,bent,chip,cycle,ink,mix,on,off,signal,type XY} from './ink';

// Data parallelism separates examples; model parallelism separates the operator.
// At the handoff the same green replicas shed two thirds of their stored weight
// tiles: an FSDP rank still processes its own batch but does not store a full W.
export function roadmap(g:Stage,b:Clock){
  const open=on(b,'split',98),data=on(b,'data',40),batch=on(b,'batches',47);
  const sync=on(b,'sync',50),model=on(b,'model',40),layers=on(b,'layers',48);
  const pass=on(b,'activation',40),overlap=on(b,'overlap',65),zero=on(b,'zero',30);
  const shift=36*(1-open),L=202+shift,R=1086-shift,top=237,w=632,height=426;
  g.glass([L,top,w,height],P.green,mix(.42,.77,data));
  g.glass([R,top,w,height],P.cyan,mix(.39,.74,model));
  ink(g,'数据并行 · Data Parallelism',L+w/2,148,42,open*mix(.72,1,data));
  ink(g,'模型并行 · Model Parallelism',R+w/2,148,42,open*mix(.72,1,model));
  const overview=off(b,'split');
  ink(g,'无损扩展 · Lossless Scaling',960,148,42,on(b,'lossless',25)*overview);
  ink(g,'FLOP/s ↑',923,756,37,on(b,'throughput',19)*overview,P.gold,'right','formula');
  ink(g,'GB ↑',997,756,37,on(b,'capacity',19)*overview,P.lightCyan,'left','formula');
  const sliceColors=[P.green,P.gold,P.purple],left=[L+106,L+316,L+526],right=[R+106,R+316,R+526];
  const yW=471;
  left.forEach((x,i)=>{
    const lo=x-64;
    // A minibatch is partitioned across ranks. All three local operators start identical.
    const bx=mix(L+w/2+(i-1)*106,x,batch),pitch=mix(23,30,batch);
    ink(g,['B₀','B₁','B₂'][i],x,290,33,batch,P.white,'center','formula');
    for(let j=0;j<4;j++)
      chip(g,bx+(j-1.5)*pitch,338,20,16,sliceColors[i],mix(.63,1,batch));
    g.line([x,365,x,418],P.green,2.5,mix(.43,1,batch),true);
    signal(g,[[x,359],[x,423]],cycle(b.frame,98,i*.29),sliceColors[i],batch,5);
    g.rect([lo,yW-37,128,74],P.green,2,mix(.65,1,data),true);
    for(let j=0;j<3;j++){
      const a=mix(1,j===i?1:.14,overlap);
      g.data([lo+12+j*36,yW-21,31,42],sliceColors[j],a*.91);
    }
    ink(g,'W',x,549,29,off(b,'overlap')*.97,P.white,'center','formula');
    g.line([x,581,x,602],P.green,3,sync*(1-overlap));
    ink(g,['W₀','W₁','W₂'][i],x,549,29,overlap,P.gold,'center','formula');
    if(i<2)signal(g,[[x,602],[left[i+1],602]],cycle(b.frame,137,i*.38),P.gold,sync*(1-overlap),6);
  });
  ink(g,'Batch B',L+w/2,290,33,off(b,'batches'),P.white,'center','formula');
  g.line([left[0],602,left[2],602],P.green,3,sync*(1-overlap));
  // A single activation crosses model boundaries; it is not a copy of the full batch.
  right.forEach((x,i)=>{
    // The active example is PP: three whole layers leave one stack, in order.
    // TP/SP, CP and EP name other decompositions; no pipeline hop is attributed to them.
    const cx=mix(R+w/2,x,layers),cy=mix(yW+57*(i-1),yW,layers);
    const h=mix(46,99,layers),ww=mix(187,128,layers);
    ink(g,['Layer 0','Layer 1','Layer 2'][i],x,313,31,layers,P.white);
    g.rect([cx-ww/2,cy-h/2,ww,h],P.cyan,2,mix(.62,1,model),true);
    for(let r=0;r<3;r++)for(let c=0;c<4;c++){
      const col=[P.blue,P.cyan,P.lightCyan][i];
      chip(g,cx+(c-1.5)*ww/4.8,cy+(r-1)*h/3.4,ww/5.8,h/4.7,col,mix(.58,1,layers));
    }
    if(i<2){
      const x0=x+66,x1=right[i+1]-66;
      g.line([x0,yW,x1,yW],P.lightCyan,3,layers*mix(.30,1,pass),true);
      signal(g,[[x0,yW],[x1,yW]],cycle(b.frame,127,i*.43),P.gold,pass,6);
    }
  });
  ink(g,'Model W',R+w/2,313,33,off(b,'layers'),P.white,'center','formula');
  ink(g,'激活 · Activations',R+w/2,590,30,pass);
  ink(g,'DDP   ·   ZeRO-1/2',L+w/2,730,32,data,P.green);
  ink(g,'PP   ·   TP + SP   ·   CP   ·   EP',R+w/2,730,32,model,P.lightCyan,'center','formula');
  // The storage shards meet at FSDP, without ever moving the data-parallel batch.
  const join:XY=[960,659];
  left.forEach((x,i)=>{
    const path=bent([[x,581],[x,607+i*14],[915,607+i*14],join],12);
    g.path(path,P.gold,1.9,.62*overlap);
    signal(g,path,cycle(after(b,'overlap'),100,i*.27),P.gold,overlap,5.5);
  });
  g.glass([880,664,160,72],P.gold,overlap);ink(g,'FSDP',960,700,40,overlap);
  ink(g,'零冗余 · ZeRO',960,811,39,zero,P.gold);
}
