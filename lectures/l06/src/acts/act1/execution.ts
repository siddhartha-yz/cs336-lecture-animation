import {type Painter, type Stage, type Pt, P, enter, ease, mix, leave, phase, context, label, math, code, packet} from './ink';

function arrowLane(g:Stage,x:number,y:number,h:number,ink:string,a:number){
  g.data([x-8,y-8,16,16],ink,a);
  g.line([x,y+14,x,y+h],ink,2.4,a,true,true);
}

export const execution: Painter = (g,b) => {
  const thread=enter(b,'thread'), group=enter(b,'cta',38), grid=enter(b,'grid',32),
    one=enter(b,'oneSM'),priv=enter(b,'private'),floor=enter(b,'levels');
  const launch=context(grid);
  label(g,'发射网格 · Kernel Grid',213,125,39,P.white,launch);
  g.rect([211,183,758,510],P.cyan,2.6,launch,true);
  // Upper-right CTA stays pinned to the SM. Its neighbours belong to the grid,
  // not to this particular SM's local address space.
  for(let r=0;r<2;r++)for(let c=0;c<2;c++){
    const x=245+c*354,y=219+r*216,selected=r===0&&c===1;
    const a=selected?context(group):context(grid)*.74;
    g.rect([x,y,327,182],P.green,2.2,a,true);
    if(selected){
      label(g,'线程 · Thread f(i)',x+24,y+38,27,P.gold,context(thread)*leave(b,'cta'));
      label(g,'Thread Block / CTA',x+24,y+38,26,P.white,group);
    }else label(g,`CTA ${r*2+c}`,x+24,y+36,26,P.white,a);
    for(let lane=0;lane<8;lane++){
      const focus=selected&&lane===7;
      arrowLane(g,x+34+lane*37,y+85,61,P.gold,focus?context(thread):a*context(group));
    }
  }
  const left=enter(b,'ctaName'),sched=enter(b,'schedule');
  g.path([[909,307],[942,307],[942,315],[969,315]],P.gold,1.9,priv,true);
  const edge=969,box=1215;
  g.line([edge+22,315,box-26,315],P.gold,2.2,context(priv),true,true);
  code(g,'threadIdx.x',1091,272,23,P.gold,priv,'center');
  g.line([edge+22,543,box-26,543],P.green,2.4,context(sched),true,true);
  label(g,'1 CTA',1091,499,27,P.green,left,'center');
  const flight=phase(b,'schedule',128);
  packet(g,[[edge+26,543],[box-32,543]],flight,P.green,sched,6);
  label(g,'单颗 SM',box,125,39,P.lightCyan,context(one));
  g.rect([box,183,480,457],P.lightCyan,2.5,context(floor),true);
  label(g,'私有 · Registers',box+38,239,33,P.white,context(priv));
  for(let i=0;i<8;i++)g.data([box+40+i*50,290,39,49],P.gold,(i===0?1:.19)*context(thread));
  label(g,'共享 · SRAM',box+38,438,33,P.white,context(one));
  g.glass([box+39,491,257,102],P.green,context(sched));
  g.glass([box+296,491,145,102],P.lightCyan,context(sched));
  label(g,'Shared Memory',box+167,543,28,P.white,context(sched),'center');
  label(g,'L1',box+370,543,31,P.white,context(sched),'center');
  // The outer memory levels from the preceding view sit outside the SM.
  g.glass([box,668,216,64],P.purple,.7);
  g.glass([box+248,668,232,64],P.blue,.7);
  label(g,'L2 Cache',box+108,700,25,P.white,.9,'center');
  label(g,'HBM',box+364,700,25,P.white,.9,'center');
  const clusters=enter(b,'clusters'),tm=enter(b,'tensor');
  g.rect([211,753,758,62],P.lightCyan,1.6,.22*clusters,false,true);
  label(g,'H100 / B200  ·  Thread Block Clusters',590,785,27,P.white,.48*clusters,'center');
  g.rect([1215,753,480,62],P.purple,1.6,.22*tm,false,true);
  label(g,'B200  ·  Tensor Memory',1455,785,27,P.white,.48*tm,'center');
};

export const whyBlocks: Painter = (g,b) => {
  const f=b.frame, elt=enter(b,'element'), coupled=enter(b,'softmax',32),
    needed=enter(b,'share'), off=enter(b,'detour',32), on=enter(b,'local',42);
  const top=mix(1,.20,coupled);
  label(g,'逐元素 · GELU',217,123,38,P.lightCyan,top*mix(.62,1,enter(b,'gelu')));
  code(g,'x[i]',240,200,29,P.white,top);
  code(g,'f(x[i])',240,294,29,P.white,top);
  for(let i=0;i<12;i++){
    const x=551+i*98;
    g.data([x-17,182,34,30],P.lightCyan,top*context(elt));
    g.data([x-17,280,34,30],P.gold,top*mix(.32,1,enter(b,'independent')));
    g.line([x,221,x,268],P.gold,2,top,true,true);
    packet(g,[[x,221],[x,267]],phase(b,'element',99),P.gold,top*elt,4);
  }
  const lo=context(coupled);
  label(g,'协作 · Softmax',217,394,38,P.white,lo);
  label(g,'/ MatMul',510,394,38,P.white,context(enter(b,'matmul')));
  // Same four round trips: move the turn-around point, not the endpoints.
  const x0=234,pitch=266;
  const aLocal=enter(b,'block',35), memY=mix(766,609,on);
  g.rect([206,442,1150,249],P.green,2.5,aLocal,true);
  for(let j=0;j<4;j++){
    const x=x0+j*pitch;
    const from=x+44,to=x+181;
    for(const end of [from,to]){
      g.data([end-15,479,30,31],P.gold,lo);
    }
    const pts:Pt[]=[[from,522],[from,memY-14],[to,memY-14],[to,522]];
    const red=off*(1-on), green=on;
    g.path(pts,P.coral,2.8,red,true);
    g.path(pts,P.green,3.0,green,true);
    const t=((Math.max(0,f-b.row.cues.detour)/153)+Math.max(0,f-b.row.cues.local)*(1/53-1/153))%1;
    packet(g,pts,t,P.coral,red,6);
    packet(g,pts,t,P.green,Math.min(green,enter(b,'exchange',14)),6);
    // Before HBM is proposed, only the need to exchange values is known.
    g.line([from+9,539,to-10,539],P.gold,1.8,needed*(1-off),true,false,true);
  }
  g.glass([213,767,1124,64],P.blue,context(off)*mix(1,.18,on));
  label(g,'HBM',775,799,26,P.white,context(enter(b,'hbm'))*mix(1,.18,on),'center');
  g.glass([234,609,1094,63],P.green,on);
  label(g,'Shared Memory',784,640,25,P.white,enter(b,'local',16,40),'center');
  const hx=1405;
  label(g,'片外往返',hx,739,34,P.coral,off*(1-on));
  label(g,'HBM detour',hx,786,29,P.white,off*(1-on));
  label(g,'单块 · 1 SM',hx,486,35,P.green,aLocal);
  label(g,'Thread Block',hx,539,32,P.white,aLocal);
  code(g,'__syncthreads()',hx,617,24,P.green,enter(b,'shared'));
  // The initially ungrouped input threads remain on screen while the question is being posed.
  if(f<b.row.cues.element){
    const a=1-enter(b,'open',b.row.cues.element);
    for(let j=0;j<4;j++){
      const x=x0+j*pitch;
      g.line([x+45,532,x+45,570],P.gold,2,.45*a,true,true);
    }
  }
};

export const warps: Painter = (g,b) => {
  const warp=enter(b,'warp',26),lanes=enter(b,'lanes',26),lock=enter(b,'lockstep'),
    branch=enter(b,'branch',26),serial=enter(b,'serial',22),hide=enter(b,'hide',25),
    go=enter(b,'zero',14),stall=enter(b,'stall');
  const x=228,step=23,w=18,y0=332,y1=481;
  label(g,'线程束 · Warp',x,160,43,P.white);
  label(g,'Thread Block',x,227,28,P.green,leave(b,'warp'));
  math(g,'64 threads  /  2 warps',x,228,32,P.lightCyan,warp);
  // First inspect one thread address. Once grouped, the instruction masks
  // act on the whole warp; there is no serial sweep through its 32 lanes.
  const address=leave(b,'warp',22), at=Math.min(63,Math.floor((b.frame%500)*64/500));
  code(g,'threadIdx.x = '+at,x+300,227,25,P.gold,address);
  const bOn=enter(b,'serial',34), aOn=enter(b,'split',22)*(1-bOn);
  const exit=1-hide;
  for(let r=0;r<2;r++){
    const y=r?y1:y0,mode=r===0?branch*exit:0;
    label(g,'Warp '+r,x,y-47,27,P.white,context(warp));
    for(let i=0;i<32;i++){
      const xx=x+i*step,box:[number,number,number,number]=[xx,y,w,55];
      const base=r?mix(.86,.2,branch)*mix(1,.55,go):mix(.84,.16,mode);
      g.rect(box,P.lightCyan,1.4,.51,true);
      g.data(box,P.lightCyan,base*context(lanes)*(r?1-go:1));
      if(r===1)g.data(box,P.green,go);
      if(i+32*r===at)g.data(box,P.gold,address);
      if(r===0 && mode>0){
        const a=(i%2===1?aOn:bOn)*exit;
        g.data(box,i%2===1?P.coral:P.gold,a);
      }
    }
  }
  const xLast=x+31*step+w;
  label(g,'0',x,y1+86,23,P.lightCyan,1,'center');
  label(g,'31',xLast-8,y1+86,23,P.lightCyan,1,'center');
  g.path([[x,602],[x,616],[xLast,616],[xLast,602]],P.lightCyan,1.6,context(warp),true);
  // Once a warp diverges, both masks issue in time order, not on parallel tracks.
  code(g,'if (cond) A; else B;',x,666,25,P.white,branch);
  g.glass([x,713,308,60],P.coral,branch);
  g.glass([x+336,713,308,60],P.gold,serial);
  label(g,'A  ·  odd lanes',x+154,743,27,P.white,branch,'center');
  label(g,'B  ·  even lanes',x+490,743,27,P.white,serial,'center');
  // SM issue trace. The common endpoint is the zero-width context switch.
  const sx=1160,end=1712,edge=1353,issueY=356,otherY=501;
  label(g,'束切换 · Warp Switch',1093,160,40,P.white,context(hide));
  label(g,'SM scheduler',1093,229,28,P.green,context(hide));
  for(const [y,id] of [[issueY,0],[otherY,1]]){
    label(g,'W'+id,sx-27,y+26,26,P.white,context(enter(b,'resident')),'right');
    g.line([sx,y+75,end,y+75],P.axis,2,1,false,true);
  }
  g.data([sx,issueY,edge-sx-4,64],P.lightCyan,context(lock));
  g.rect([edge,issueY,end-edge,64],P.blue,2,context(hide),true,true);
  label(g,'HBM load',edge+30,issueY-42,29,P.lightCyan,hide);
  label(g,'100+ cycles',edge+(end-edge)/2,issueY+32,25,P.lightCyan,stall,'center');
  g.line([edge,issueY+82,edge,otherY-18],P.gold,3,enter(b,'switch',14),true,true);
  g.glass([edge,otherY,(end-edge)*go,68],P.green,go);
  label(g,'Tensor Core',edge+(end-edge)/2,otherY+34,28,P.white,enter(b,'zero',14,13),'center');
  g.path([[edge,otherY+88],[edge,otherY+125],[edge+62,otherY+125]],P.gold,2,go);
  math(g,'0 cycles',edge+85,otherY+125,43,P.gold,go);
  g.line([sx,726,end,726],P.axis,2,context(hide),true,true);
  label(g,'issue time',end,769,25,P.white,context(hide),'right');
};
