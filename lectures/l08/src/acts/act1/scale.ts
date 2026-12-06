import {Stage,Clock,P,after,between,cycle,ease,ink,mix,on,off,panelLabel,ramp,signal, type XY} from './ink';

// One outlined group in the point-of-view at each zoom level. The overview's
// 16 × 8 tiles regroup the same 16,384 chips; a tile is a counting unit, not a rack spec.
export function datacenter(g:Stage,b:Clock){
  const node=on(b,'node',92),pod=on(b,'rack',117),field=on(b,'field',174);
  const lx=224,ty=145,W=1472,H=675,dx=W/16,dy=H/8;
  const tileX=lx+7.5*dx,tileY=ty+3.5*dy;
  const pw=mix(1072,dx-8,field),ph=mix(526,dy-8,field);
  const px=mix(960,tileX,field),py=mix(451,tileY,field);
  const pack=ease(pod),unitW=pw/4*.91,unitH=ph/4*.85;
  const nw=mix(904,unitW,pack),nh=mix(402,unitH,pack);
  const nx=mix(960,px-pw*3/8,pack),ny=mix(451,py-ph*3/8,pack);
  const chipZoom=on(b,'node',66);
  const cw=mix(mix(420,381,ease(b.frame/b.row.cues.node)),nw*.20,chipZoom);
  const ch=mix(mix(180,166,ease(b.frame/b.row.cues.node)),nh*.35,chipZoom);
  const cx=mix(960,nx-nw*3/8,chipZoom),cy=mix(451,ny-nh/4,chipZoom);
  const detail=1-ease((field-.46)/.54);
  // Neighbours are placed at their final pitch, then lit only after the original
  // object has physically cleared that footprint. No superimposed giant nodes.
  function clearance(x:number,y:number,w:number,h:number,X:number,Y:number,bw:number,bh:number){
    return Math.max(Math.abs(x-X)-(w+bw)/2,Math.abs(y-Y)-(h+bh)/2);
  }
  for(let r=0;r<8;r++)for(let c=0;c<16;c++){
    const x=lx+c*dx+4,y=ty+r*dy+4,tw=dx-8,th=dy-8;
    const gap=clearance(x+tw/2,y+th/2,tw,th,px,py,pw,ph);
    const spread=ease((field-.05-.13*Math.hypot((c-7)/9,(r-3)/6))/.58);
    const clear=mix(ease(gap/150),1,ramp(after(b,'field'),174,34));
    const a=spread*(c===7&&r===3?1-detail:clear);
    g.glass([x,y,tw,th],P.cyan,a*.88);
    // Four rows by four server lanes in every counting tile, eight GPUs per server.
    for(let j=1;j<4;j++){
      g.line([x+4,y+th*j/4,x+tw-4,y+th*j/4],P.lightCyan,1.4,a*.57);
      g.line([x+tw*j/4,y+4,x+tw*j/4,y+th-4],P.cyan,1.2,a*.45);
    }
  }
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    if(!r&&!c)continue;
    const x=px+pw*((c+.5)/4-.5),y=py+ph*((r+.5)/4-.5);
    const gap=clearance(x,y,unitW,unitH,nx,ny,nw,nh);
    const a=pod*detail*mix(ease(gap/145),1,ramp(after(b,'rack'),117,34));
    g.rect([x-unitW/2,y-unitH/2,unitW,unitH],P.lightCyan,2,a,true);
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const w=unitW*.20,h=unitH*.35;
      g.data([x+unitW*((i+.5)/4-.5)-w/2,y+unitH*((j+.5)/2-.5)-h/2,w,h],P.cyan,a);
    }
  }
  g.rect([px-pw/2,py-ph/2,pw,ph],P.lightCyan,2,on(b,'rack',91)*detail,true);
  g.rect([nx-nw/2,ny-nh/2,nw,nh],P.gold,2.5,node*detail,true);
  for(let r=0;r<2;r++)for(let c=0;c<4;c++){
    const single=!r&&!c,x=single?cx:nx+nw*((c+.5)/4-.5),y=single?cy:ny+nh*((r+.5)/2-.5);
    if(single){
      // The selected die stays glass as it recedes. draw.ts uses .38 for a glass fill.
      const box:[number,number,number,number]=[x-cw/2,y-ch/2,cw,ch];
      if(detail){g.items.push({kind:'rect',box,fill:P.cyan,st:0,a:detail*.36/.38,main:true,material:'glass'});
        g.rect(box,P.cyan,2,detail,true);}
    }else{
      const a=ramp(after(b,'node'),54+5*c+5*r,40)*detail;
      g.data([x-nw*.10,y-nh*.175,nw*.20,nh*.35],P.cyan,a);
    }
  }
  const dieText=1-on(b,'node',24);
  ink(g,'Single GPU',cx,cy,46,dieText);
  const nodeText=node*(1-on(b,'rack',20)),podText=ramp(after(b,'rack'),78,31)*(1-on(b,'field',20));
  ink(g,'八卡节点 · 8-GPU Node',960,711,40,nodeText);
  ink(g,'机柜群 · Rack Pod',960,790,38,podText);
  const overview=on(b,'center',16),axes=on(b,'four',35),topo=on(b,'sharding',38);
  ink(g,'数据中心即计算机 · Datacenter as Computer',lx,78,40,field,P.white,'left');
  ink(g,'16,384 GPUs',lx+W,78,56,overview,P.gold,'right','number');
  ink(g,'128 GPUs / tile',lx,862,29,field,P.lightCyan,'left','formula');
  ink(g,'四维混合并行 · 4D Parallelism',lx+W,862,31,axes*off(b,'sharding'),P.white,'right');
  ink(g,'拓扑感知切分 · Topology-Aware Sharding',lx+W,862,31,topo,P.white,'right');
  const colors=[P.green,P.gold,P.cyan,P.purple];
  // Shard boundaries stop crossing tiles and land on physical group boundaries.
  const lock=on(b,'topology',81),sweepTime=Math.min(b.frame,b.row.cues.topology)-b.row.cues.four;
  colors.forEach((color,i)=>{
    ink(g,['TP','DP','PP','CP'][i],650+83*i,862,28,axes,color,'center','formula');
    const u=cycle(sweepTime,340+i*19,i*.23),a=axes*mix(ease(u/.09)*ease((1-u)/.09),1,lock);
    const k=mix(i<2?u:1-u,[3/16,2/8,12/16,6/8][i],lock);
    const pos=i%2===0?lx+k*W:ty+k*H;
    if(i%2===0){
      g.line([pos,ty,pos,ty+H],color,12,a*.20);g.line([pos,ty,pos,ty+H],color,3.5,a);
    }else{
      g.line([lx,pos,lx+W,pos],color,11,a*.20);g.line([lx,pos,lx+W,pos],color,3.5,a);
    }
  });
}

export function walls(g:Stage,b:Clock){
  const twin=on(b,'twin',28),compute=on(b,'compute',47),exa=between(b,'compute','exa');
  const memory=on(b,'memory',28),limit=on(b,'limit',25),shard=on(b,'partition',85);
  const y=681,step=99;
  const chartInk=mix(.70,1,twin),memInk=mix(.34,1,memory);
  ink(g,'算力墙 · Compute',237,132,43,chartInk,P.white,'left');
  ink(g,'FLOP/s  ·  log₁₀',242,212,28,chartInk,P.lightCyan,'left','formula');
  const ticks=['10¹⁴','10¹⁵','10¹⁶','10¹⁷','10¹⁸'];
  ticks.forEach((s,i)=>{
    const yy=y-i*step;
    g.line([342,yy,873,yy],P.axis,i?1:2,chartInk,false,true);
    ink(g,s,309,yy,27,chartInk,P.white,'right','number');
  });
  // H100 SXM dense BF16: 989.4 TFLOP/s in the NVIDIA H100 architecture whitepaper.
  const single=step*Math.log10(9.894)*mix(.85,1,compute);
  g.data([418,y-single,116,single],P.blue);
  const h=step*(.99+3.01*exa);
  g.data([651,y-h,128,h],P.gold,mix(.22,1,exa));
  ink(g,'H100',476,731,34);ink(g,'Dense BF16',476,784,26,.90,P.lightCyan);
  ink(g,'Cluster',715,731,34);ink(g,'ExaFLOP/s',715,784,28,exa,P.gold);
  g.line([954,171,954,755],P.axis,1.4,.75);
  ink(g,'显存墙 · Memory',1043,132,43,memInk,P.white,'left');
  // Capacity belongs to the enclosure; state slabs have semantics, not invented GB totals.
  const x=1068,w=436,capY=619,base=690;
  g.rect([x,capY,w,base-capY],P.white,2,mix(.46,1,memory),true,true);
  ink(g,'80 GB HBM',x+w/2,750,39,mix(.58,1,limit),P.white,'center','number');
  const names=['Weights','Gradients','Optimizer','Activations'];
  const levels=[[566,112],[490,58],[337,135],[257,62]];
  ['weights','gradients','optimizer','live'].forEach((key,i)=>{
    const a=on(b,key,36),[top,height]=levels[i];
    const yy=top+17*(1-a),sw=(w-56)/4;
    for(let k=0;k<4;k++){
      const xx=x+28+sw*k;
      g.data([xx+8*shard*(k-1.5),yy,sw-(2+6*shard),height],P.coral,.84*a);
    }
    ink(g,names[i],x+w+34,yy+height/2,26,a,P.white,'left');
  });
  // The capacity plane cuts through weights alone, before gradient or Adam state is added.
  g.line([x-13,capY,x+w+10,capY],P.coral,3,limit,false,true);
  g.tex('10^{13}\\text{ tokens}',715,212,30,'formula',{a:on(b,'tokens',32),color:P.gold});
}

export function cliff(g:Stage,b:Clock){
  const inner=on(b,'inner',36),sw=on(b,'switch',28),bw=on(b,'nv',15);
  const out=on(b,'out',45),ib=on(b,'ib',36),fall=on(b,'drop',56),cliff=on(b,'cliff',34);
  const box:[number,number,number,number]=[211,230,787,421];
  ink(g,'机内高速孤岛 · H100',211,145,42,1,P.white,'left');
  g.rect(box,P.green,2,mix(.56,1,inner),true);
  const bus:[number,number,number,number]=[258,497,692,67];
  for(let i=0;i<8;i++){
    const x=299+87*i,y=336;
    g.line([x,y+36,x,bus[1]],P.gold,4,mix(.22,.94,sw),false,true);
    g.data([x-30,y-29,60,63],P.green,mix(.70,1,inner));
    const p:XY[]=[[x,y+36],[x,bus[1]]];
    signal(g,p,cycle(b.frame,110,i/8),P.gold,mix(.35*on(b,'divide',45),1,sw),5);
  }
  g.glass(bus,P.gold,mix(.42,1,sw));panelLabel(g,'NVSwitch',bus,35,mix(.58,1,sw));
  ink(g,'8 × H100',604,604,31,1,P.green,'center','number');
  g.line([950,531,1085,531],P.coral,3,mix(.18,1,out),true,true);
  g.line([998,193,998,699],P.lightCyan,1.5,mix(.22,.76,out),false,false,true);
  ink(g,'机箱边界 · Chassis Boundary',604,736,34,out);
  ink(g,'每卡带宽 · Bandwidth / GPU',1410,145,37);
  const base=645,max=358,h1=max*mix(.34,1,between(b,'switch','nv')),h2=max/9;
  g.line([1113,base,1732,base],P.axis,2,1,false,true);
  g.data([1186,base-h1,129,h1],P.gold,mix(.55,1,bw));
  // A packet crosses the box at the inner rate and meets the lower outer rate.
  const falling=on(b,'drop',62),traceY=base-mix(max,h2,falling);
  g.line([1332,base-max,1686,base-max],P.gold,1.4,out*(1-falling),false,false,true);
  g.line([1686,base-max,1686,traceY],P.coral,2.5,falling*off(b,'cliff'),true);
  g.line([1493,traceY,1623,traceY],P.coral,3,ib*(1-falling));
  g.data([1494,base-h2*fall,129,h2*fall],P.coral,fall);
  ink(g,'900 GB/s',1250,base-h1-43,41,bw,P.gold,'center','number');
  ink(g,'100 GB/s',1558,base-h2-42,38,on(b,'bothDir',26),P.coral,'center','number');
  ink(g,'NVLink',1250,699,32);ink(g,'IB / RoCE',1558,699,32,mix(.4,1,ib));
  ink(g,'双向 · Bidirectional',1709,214,27,bw,P.white,'right');
  ink(g,'单向 → 50 GB/s',1558,773,26,on(b,'singleDir',24),P.white,'center','number');
  ink(g,'≈10×',1558,320,60,cliff,P.coral,'center','number');
}
