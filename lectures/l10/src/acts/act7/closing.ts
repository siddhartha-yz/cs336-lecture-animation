import {Stage, Clock, P, anchor, before, bracket, glass, ink, mix, on,
  pin, tile, wire} from './geometry';

function courseRail(g:Stage,b:Clock) {
  const next=on(b,'next',88), scaling=on(b,'scaling',44);
  // Same lecture order and strip coordinates as the opening request.
  const stops=[
    {x:225,w:416,s:'L09   Scaling Laws I',c:P.purple},
    {x:744,w:432,s:'L10   Inference',c:P.gold},
    {x:1278,w:416,s:'L11   Scaling Laws II',c:P.lightCyan},
  ] as const;
  const top=160;
  stops.forEach(({x,w,s,c},i)=>{
    glass(g,[x,top,w,57],c,i===0?.72:1);
    ink(g,s,x+w/2,top+28,30,1);
    if(i<2)g.line([x+w+18,top+28,stops[i+1].x-18,top+28],P.white,1.8,.86,true);
  });
  const x=mix(stops[1].x,stops[2].x,next), w=mix(stops[1].w,stops[2].w,next);
  tile(g,[x,top-6,w,5],P.gold);
  anchor(g,'预告进阶缩放定律 II','Next: L11 Scaling Laws II',1694,96,30,next,'right',P.gold);
  ink(g,'Tatsu',1694,253,24,on(b,'tatsu'),P.gold,'right');
  g.line([1280,225,1280+414*scaling,225],P.gold,1.5,scaling,false,true);
}

function frozenBank(g:Stage,b:Clock) {
  const weight=on(b,'weights',42), decode=on(b,'decode',62);
  ink(g,'Transformer',215,304,40,1,P.white,'left');
  glass(g,[218,357,291,186],P.blue,.84+.16*weight);
  for(let r=0;r<5;r++)for(let c=0;c<8;c++){
    const x=235+32*c, y=373+31*r;
    tile(g,[x,y,25,23],(c+2*r)%5<2?P.lightCyan:P.cyan,.56+.44*weight);
  }
  ink(g,'Frozen weights',365,587,29,1);
  const y=672;
  for(let k=0;k<4;k++)tile(g,[222+k*41,y-10,30,20],P.cyan,.38+.62*decode);
  wire(g,[[393,y],[485,y],[493,y-8],[493,555]],P.cyan,1,.56+.44*decode,true);
  ink(g,'Request',217,720,25,1,P.lightCyan,'left');
}

function cacheHeads(g:Stage,x:number,y:number,a:number) {
  for(let j=0;j<4;j++){
    const xx=x+17+j*29;
    tile(g,[xx,y-22,19,14],P.cyan,a);
    g.line([xx+9.5,y-6,x+58+(j<2?-24:35),y+12],P.cyan,1.7,a);
  }
  for(const dx of [21,80])tile(g,[x+dx,y+12,28,15],P.lightCyan,a);
}
function packedBits(g:Stage,x:number,y:number,a:number,prune:number) {
  for(let k=0;k<8;k++){
    const active=k===2||k===5?1-prune:1;
    g.rect([x+4+16*k,y-13,13,26],P.gold,1.25,a,true);
    tile(g,[x+4+16*k,y-13,13,26],P.gold,a*active);
  }
}
function verification(g:Stage,x:number,y:number,a:number) {
  for(let j=0;j<4;j++){
    const xx=x+6+j*33;
    g.rect([xx,y-21,25,18],P.purple,1.4,a,true);
    tile(g,[xx,y+5,25,16],j===3?P.coral:P.green,a);
  }
}
function frames(g:Stage,x:number,y:number,a:number) {
  const destinations=[3,0,2];
  for(let j=0;j<4;j++){
    const xx=x+7+32*j;
    g.rect([xx,y+8,23,17],P.green,1.3,a,true);
    if(j===3)continue;
    tile(g,[xx,y-22,23,13],P.green,a);
    g.line([xx+11.5,y-7,x+18.5+32*destinations[j],y+6],P.green,1.5,a);
  }
}

export function closing(g:Stage,b:Clock) {
  courseRail(g,b);
  frozenBank(g,b);
  const gqa=on(b,'gqa'), quant=on(b,'quant'), draft=on(b,'draft'), os=on(b,'os');
  const bytes=on(b,'bytes',62), accurate=on(b,'accuracy'), future=on(b,'future');
  const routes=[
    {y:307,c:P.cyan,a:gqa,s:'Shrink KV'},
    {y:407,c:P.gold,a:quant,s:'Cut bits & size'},
    {y:507,c:P.purple,a:draft,s:'Lossless speedup'},
    {y:607,c:P.green,a:os,s:'OS serving'},
  ];
  const spine=578, bus=1332;
  wire(g,[[526,450],[spine,450]],P.lightCyan,1,1);
  g.line([spine,routes[0].y,spine,routes[3].y],P.lightCyan,2.2,.74,false,true);
  routes.forEach(({y,c,a,s},i)=>{
    const light=.24+.76*a;
    pin(g,spine,y,c,light);
    wire(g,[[spine+10,y],[637,y]],c,1,light,true);
    // Each miniature is an actual operation on data: grouped heads, packed bits,
    // draft verification, and logical-to-physical mapping.
    const x=650;
    if(i===0)cacheHeads(g,x,y,light);
    if(i===1)packedBits(g,x,y,light,on(b,'prune'));
    if(i===2)verification(g,x,y,light);
    if(i===3)frames(g,x,y,light);
    ink(g,s,830,y-11,31,a,P.white,'left');
    g.line([1235,y,bus-12,y],c,2.1,light,true,true);
    pin(g,bus,y,c,light,4.8);
  });
  ink(g,'GQA',830,332,23,gqa,P.lightCyan,'left');
  ink(g,'· MLA',894,332,23,on(b,'mla'),P.lightCyan,'left');
  ink(g,'· Window',993,332,23,on(b,'window'),P.lightCyan,'left');
  ink(g,'Quant',830,432,23,quant,P.gold,'left');
  ink(g,'· Prune',914,432,23,on(b,'prune'),P.gold,'left');
  ink(g,'Speculative',830,532,23,draft,P.purple,'left');
  ink(g,'PagedAttention',830,632,23,on(b,'paging'),P.green,'left');
  ink(g,'· Orca',1040,632,23,on(b,'batch'),P.green,'left');

  g.line([bus,307,bus,607],P.gold,2,.72,false,true);
  wire(g,[[bus+7,457],[1405,457]],P.gold,1,.58+.42*on(b,'goal'),true);
  // The HBM bus exposes fewer transfers on the same wires, while the weights remain fixed.
  ink(g,'HBM',1564,326,46,.66+.34*on(b,'bound'),P.gold);
  for(let i=0;i<7;i++){
    const y=387+i*20;
    g.line([1437,y,1692,y],P.axis,1.3,.78,false,true);
    const a=.85*(i%3===0?1:1-bytes);
    for(let j=0;j<6;j++)tile(g,[1441+j*42,y-4,29,8],P.gold,a);
  }
  ink(g,'Move fewer bytes',1565,558,31,bytes,P.gold);
  ink(g,'Keep accuracy',1565,607,28,accurate,P.white);
  anchor(g,'四路合围显存带宽墙','4 Pillars Beat HBM Wall',1696,674,29,on(b,'goal')*before(b,'next'),'right',P.gold);

  // A state passed along time, a prefix accumulator and a refinement trajectory.
  const y=748;
  const items=[{x:597,label:'SSMs',a:on(b,'ssm')},{x:914,label:'Linear attention',a:on(b,'linear')},
    {x:1339,label:'Diffusion',a:on(b,'diffusion')}];
  items.forEach(({x,label,a},i)=>{
    if(i===0){
      for(let j=0;j<3;j++){
        tile(g,[x+j*28,y-7,13,14],P.green,a);
        if(j<2)g.line([x+j*28+15,y,x+j*28+25,y],P.green,1.6,a,true);
      }
    }else if(i===1){
      for(let j=0;j<4;j++)tile(g,[x+j*17,y+9-5*(j+1),11,5*(j+1)],P.green,a);
    }else{
      for(let j=0;j<7;j++){
        const xx=x+j*11;
        const spread=13*(1-j/6);
        pin(g,xx,y+spread*Math.cos(2*j),P.green,a,3);
        pin(g,xx,y-spread*Math.cos(2*j),P.green,a,3);
      }
    }
    ink(g,label,x+95,y,26,a,P.white,'left');
  });
  bracket(g,596,1693,778,-8,P.green,future);
  anchor(g,'推理原生架构新前沿','SSM · Linear Attn · Diffusion',600,827,30,future,'left',P.green);
}
