import {Clock, Stage, P, anchor, before, glass, ink, mix, on, pin, solid, span, travel} from './ink';

function bookPage(g:Stage, b:Clock, a:number) {
  if(a<=0)return;
  // https://jax-ml.github.io/scaling-book/inference/ — discussion of generation sharding.
  // The excerpt concerns *independent servers*. Each diagrammed server owns a complete W.
  g.paper([222,176,1476,550],a);
  ink(g,'How to Scale Your Model',278,252,44,a,P.bg,'left');
  ink(g,'All About Transformer Inference',278,316,30,a,P.bg,'left');
  ink(g,'“spin up multiple servers with copies',280,435,36,a,P.bg,'left');
  ink(g,'of the model at a smaller batch size.”',280,491,36,a,P.bg,'left');
  const mark=on(b,'horizontal');
  for(let i=0;i<3;i++){
    const x=1010+i*202, y=375;
    g.rect([x,y,163,111],P.bg,1.8,a,true);
    ink(g,'W',x+82,y+35,30,a,P.bg);
    for(let j=0;j<4;j++){
      const xx=x+20+31*j;
      g.rect([xx,y+72,25,19],P.bg,1.2,a,true);
      g.line([xx+4,y+80,xx+20,y+80],P.bg,1.4,a);
    }
    g.line([x+82,y+111,x+82,540],P.bg,1.7,mark*a,false,true);
  }
  span(g,1092,1496,549,P.bg,a*mark);
  ink(g,'R + R + ⋯ + R',1294,603,31,a*mark,P.bg);
  g.text('Austin et al. · Scaling Book',1662,689,18,'source',{font:'serif',align:'right',color:P.bg,a});
}

export function replicas(g:Stage, b:Clock) {
  bookPage(g,b,before(b,'resume',46));
  const a=on(b,'resume',40);
  if(a<=0)return;
  const copies=on(b,'copies'), same=on(b,'same'), sum=on(b,'multiply');
  anchor(g,'部署 M 份独立副本','M Independent Replicas',225,127,32,a*on(b,'deploy')*before(b,'factor'));
  const cards=[{x:228,name:'1'},{x:536,name:'2'},{x:952,name:'M'}];
  for(const [i,card] of cards.entries()){
    const {x,name}=card, y=260, w=255, cx=x+w/2;
    const instance=i===0?a:a*copies;
    ink(g,'Replica '+name,cx,211,32,instance);
    const input=x+25;
    g.line([input,179,input,y-8],P.lightCyan,1.9,instance,true,true);
    solid(g,[input-7,169,14,15],P.cyan,instance);
    glass(g,[x,y,w,243],P.blue,instance);
    ink(g,'H100',cx,306,34,instance);
    // Identical model and minibatch in each enclosure; no connections between HBM banks.
    for(let r=0;r<3;r++){
      solid(g,[x+33,357+r*33,133,21],P.green,instance);
      g.line([x+102,357+r*33,x+102,378+r*33],P.white,1,instance);
      solid(g,[x+182,357+r*33,37,21],P.cyan,instance);
    }
    for(let j=0;j<7;j++)g.line([x+28+j*33,503,x+28+j*33,514],P.blue,1.7,instance);
    span(g,x+36,x+w-36,548,P.gold,same*instance);
    ink(g,'t',cx,584,30,same*instance,P.gold);
    // Collect outputs only; all model reads terminate at their own card.
    g.line([cx,629,cx,682],P.green,2.3,instance*mix(.6,1,sum),false,true);
    const rounds=travel(b,'sharding','book')*3, phase=rounds%1;
    pin(g,cx,mix(631,680,phase),P.green,instance*sum*Math.sin(Math.PI*phase)**2,5.5);
  }
  ink(g,'⋯',872,385,43,a*copies);
  const gx=1326, gw=364;
  ink(g,'Per user',gx,214,32,a,P.white,'left');
  glass(g,[gx,261,gw,113],P.gold,a);
  ink(g,'t',gx+gw/2,317,43,on(b,'latency')*before(b,'same')*a);
  ink(g,'t  ×  1',gx+gw/2,317,43,same*a);
  ink(g,'All replicas',gx,447,32,a,P.white,'left');
  glass(g,[gx,493,gw,113],P.green,a);
  ink(g,'R',gx+gw/2,549,43,on(b,'throughput')*before(b,'multiply')*a);
  ink(g,'R  ×  M',gx+gw/2,549,43,sum*a);
  const bus=a*mix(.6,1,sum);
  g.path([[355.5,682],[1508,682],[1508,628]],P.green,2.7,bus,true);
  pin(g,mix(355.5,1508,travel(b,'multiply','factor')),682,P.green,a*sum,6.4);
  anchor(g,'单卡延迟原封不动','Same Per-Replica Latency',228,743,28,same*a);
  anchor(g,'总吞吐干净倍增 M 倍','M× Total Throughput',1690,743,28,on(b,'factor')*a,'right');
}

export function servingTriangle(g:Stage, b:Clock) {
  const ttft=on(b,'ttft'), prefill=on(b,'prefill'), ready=on(b,'cache');
  anchor(g,'首字延迟归属预填充','TTFT Driven by Prefill',960,145,33,ttft,'center');
  const px=654, top=201, prompt=travel(b,'prompt','cache');
  ink(g,'Prompt',px-28,top+23,28,1,P.white,'right');
  for(let i=0;i<8;i++){
    const xx=px+i*52;
    g.rect([xx,top,44,43],P.cyan,1.6,1,true);
    solid(g,[xx,top+43*(1-prompt),44,43*prompt],P.cyan);
  }
  g.line([1082,222,1187,222],P.lightCyan,2.4,prefill,true,true);
  g.rect([1206,201,46,43],P.gold,1.6,1,true);
  solid(g,[1206,201,46,43],P.gold,ready);
  ink(g,'Token 1',1278,223,27,on(b,'token'),P.white,'left');
  span(g,px,1229,264,P.cyan,prefill);
  ink(g,'TTFT = t₁ − t₀',945,312,35,ttft);
  // Separate reading lanes: a single user's interval on the left, simultaneous outputs on the right.
  const small=on(b,'small'), latency=on(b,'latency'), throughput=on(b,'throughput');
  const larger=travel(b,'larger','throughput'), bx=mix(622,1310,larger);
  ink(g,'Decode Latency',228,370,34,1,P.white,'left');
  ink(g,'Throughput',1690,370,34,1,P.white,'right');
  const x0=263,x1=mix(550,440,small)+136*larger-55*on(b,'shrink',55),y=446;
  g.line([228,y,670,y],P.axis,1.8,1,true,true);
  for(const x of [x0,x1]){
    solid(g,[x-10,y-17,20,34],P.gold);
    g.line([x,y+23,x,y+43],P.gold,1.5,latency);
  }
  span(g,x0,x1,503,P.gold,latency);
  ink(g,'Δt',x0+(x1-x0)/2,541,28,latency,P.gold);
  for(let r=0;r<4;r++){
    const yy=421+r*25;
    g.line([1284,yy,1688,yy],P.axis,1.4,1,false,true);
    for(let j=0;j<5;j++){
      const xx=1316+j*80;
      g.rect([xx-6,yy-7,13,14],P.green,1.3,1,true);
      solid(g,[xx-6,yy-7,13,14],P.green,throughput);
    }
  }
  ink(g,'B / t',1500,543,29,throughput,P.green);
  const frame=on(b,'triangle');
  // The top and left tethers terminate on the small-batch stop. The right one pulls the other way.
  g.line([856,347,777,421],P.cyan,2.3,frame,false,true);
  g.line([777,421,673,567],P.cyan,2.3,frame,true,true);
  g.line([657,483,606,568],P.gold,2.4,frame,true,true);
  g.line([1395,527,1321,568],P.green,2.4,frame,true,true);
  const left=605,right=1326,rail=600;
  g.line([left,rail,right,rail],P.white,2.5,1,false,true);
  for(let j=0;j<=12;j++){
    const xx=mix(left,right,j/12);
    g.line([xx,rail-6,xx,rail+6],P.axis,1.2);
  }
  pin(g,bx,rail,P.gold,1,10);
  g.line([bx,rail+12,bx,rail+47],P.gold,1.9,1,false,true);
  solid(g,[bx-14,rail+47,28,10],P.gold);
  ink(g,'Small B',left-25,rail,31,small,P.gold,'right');
  ink(g,'Large B',right+25,rail,31,on(b,'larger'),P.green,'left');
  anchor(g,'小批保交互大批冲量','Small B vs Large B',960,697,28,small*before(b,'actFive'),'center');
  const act=on(b,'actFive'), shrink=on(b,'shrink',55);
  g.line([960,622,960,698],P.gold,3,act,true,true);
  const w=mix(396,216,shrink), xx=960-w/2;
  for(let i=0;i<8;i++)solid(g,[xx+i*w/8,721,w/8-3,30],P.cyan,act);
  ink(g,'KV Cache Size C',xx-29,736,30,act,P.white,'right');
  anchor(g,'缩缓存打破三难死结','Shrink KV Cache (Act 5)',1192,737,25,act);
}
