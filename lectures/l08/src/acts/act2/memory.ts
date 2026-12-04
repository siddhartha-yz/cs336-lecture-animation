import {Stage,Clock,P,ease,mix,F,span,term,txt,credit,solid,hBrace,vBrace,fracRank,
  bracketArc,flight,stack,byteParts,partColors} from './ink';

const rackLeft=233,rackStep=239,rackW=161,rackBase=657,rackH=300;

export function ddp(g:Stage,b:Clock) {
  // Four seconds of chapter identity on the existing voice clock. The colored
  // spine in the chapter is literally the stack that travels into GPU 0.
  const enter=ease((b.frame-240)/70), chapter=1-ease((b.frame-214)/26);
  const ca=ease((b.frame+1)/36)*chapter;
  term(g,'第二幕','Act II',361,292,38,ca,'left',P.gold,ca);
  txt(g,'ZeRO',349,432,156,P.white,ca,'left');
  term(g,'零冗余优化器','Zero Redundancy Optimizer',362,567,33,ca,'left',P.lightCyan,ca);
  const batch=F(b,'batch',42),split=span(b,'divide','local'),local=F(b,'local',45);
  const sync=span(b,'sync','elements'),traffic=F(b,'elements',22),bytes=F(b,'bytes',24);
  const mem=F(b,'memory',64),zero=F(b,'zero',24),copies=F(b,'replicas',52);
  term(g,'朴素数据并行','Naive DDP',183,126,50,enter,'left',P.white,enter);
  txt(g,'B',rackLeft+1.5*rackStep+rackW/2,201,43,P.gold,batch*(1-split));
  for(let k=0;k<4;k++) {
    const x=rackLeft+k*rackStep,cx=x+rackW/2;
    const pos=mix(1246,x,enter),a=k===0?1:enter;
    const base=mix(642,rackBase,enter),w=mix(116,rackW,enter),h=mix(356,rackH,enter);
    stack(g,pos,base,w,h,a);
    g.rect([x-15,rackBase-rackH-13,rackW+30,rackH+26],P.lightCyan,2,enter*.76,true);
    txt(g,'GPU '+k,cx,310,29,P.white,enter);
    const bx=mix(rackLeft+1.5*rackStep+rackW/2+(k-1.5)*60,cx,split);
    solid(g,bx-28,mix(242,263,split),56,20,P.gold,batch);
    const gy=rackBase-rackH*4/16;
    g.rect([x-2,gy-2,rackW+4,rackH*2/16+4],P.orange,3,local*(1-mem));
    if(k<3)txt(g,'=',cx+rackStep/2,512,37,P.gold,copies);
    g.line([cx,rackBase+15,cx,718],P.lightCyan,2,sync,false,true);
  }
  const rate=F(b,'throughput',35);
  fracRank(g,'B',1452,220,36,81,P.gold,split*(1-F(b,'throughput',27,-29)));
  term(g,'吞吐','Throughput',1452,164,27,rate*(1-mem),'center',P.green);
  txt(g,'∝ N',1448,232,43,P.green,rate*(1-mem));
  txt(g,'d',1498,249,25,P.green,rate*(1-mem));
  const left=rackLeft+rackW/2,right=left+3*rackStep;
  g.line([left,718,right,718],P.lightCyan,3,sync,true,true);
  g.line([right,737,left,737],P.lightCyan,3,sync,true,true);
  for(let k=0;k<3;k++){
    const u=((b.frame-b.row.cues.reduce)/102-k*.12)%1;
    flight(g,[left+k*rackStep,718],[left+(k+1)*rackStep,718],u,P.white,sync,0,5);
    flight(g,[left+(k+1)*rackStep,737],[left+k*rackStep,737],u,P.lightCyan,sync,0,5);
  }
  txt(g,'All-Reduce',420,800,36,P.lightCyan,F(b,'reduce',22));
  txt(g,'2Ψ elements',715,800,34,P.white,traffic);
  txt(g,'4Ψ bytes',990,800,31,P.white,bytes);
  const cx=1470,cy=498,r=139;
  bracketArc(g,cx,cy,r,Math.PI,2*Math.PI,P.axis,3,enter);
  for(let k=0;k<9;k++){
    const t=Math.PI*(1+k/8),u=Math.cos(t),v=Math.sin(t);
    g.line([cx+(r-13)*u,cy+(r-13)*v,cx+(r+4)*u,cy+(r+4)*v],k===0?P.coral:P.axis,2,enter);
  }
  // Savings are zero throughout: the needle never swings to a fictitious gain.
  g.line([cx,cy,cx-r+24,cy],P.coral,5,mem,true,true);
  g.dot(cx,cy,8,P.coral,mem);
  txt(g,'0×',cx,598,102,P.coral,zero);
  term(g,'单卡节省','Memory saved',cx,699,30,enter,'center');
}

export function byteAudit(g:Stage,b:Clock) {
  const zoom=ease(b.frame/119),dims=[2,2,4,4,4],cols=[P.cyan,P.orange,P.green,P.green,P.green];
  const x=mix(rackLeft,621,zoom),w=mix(rackW,278,zoom),base=mix(rackBase,753,zoom),h=mix(rackH,494,zoom);
  const lit=[F(b,'params',30),F(b,'grads',35),F(b,'master',29),F(b,'momentum',30),F(b,'variance',30)];
  const names=['BF16   W','BF16   ∇W','FP32   Master W','FP32   1st moment m','FP32   2nd moment v'];
  term(g,'字节账本','AdamW',183,126,50,zoom,'left',P.white,zoom);
  txt(g,'Ψ parameters',1709,128,33,P.white,F(b,'count',26),'right');
  let bottom=base;
  dims.forEach((d,i)=>{
    const dh=h*d/16,top=bottom-dh,mid=top+dh/2;
    // Start on the actual DDP stack; then leave the uncounted bytes in outline.
    const weightInk=i===0?.62+.38*F(b,'weights',46):.16+.84*lit[i];
    const a=mix(1,weightInk,zoom);
    solid(g,x,top,w,dh,cols[i],a);
    g.rect([x,top,w,dh],cols[i],1.6,zoom*.64,true);
    const ink=(.22+.78*lit[i])*zoom;
    g.line([560,mid,x-21,mid],cols[i],1.7,ink,false,true);
    txt(g,names[i],531,mid,34,P.white,i===0?zoom*(.64+.36*lit[i]):ink,'right');
    txt(g,d+'Ψ',962,mid,36,cols[i],ink);
    bottom=top;
  });
  const opt=F(b,'optimizer',32),total=F(b,'total',30),ledger=F(b,'ledger',44);
  vBrace(g,1054,base-h,base-h/4,-17,P.green,ledger*(.30+.70*opt));
  txt(g,'12Ψ',1165,449,66,P.green,opt);
  txt(g,'Optimizer',1165,514,29,P.green,F(b,'fp32',36));
  vBrace(g,1338,base-h,base,-20,P.gold,zoom*(.28+.72*total));
  txt(g,'?',1506,475,83,P.gold,ledger*(1-F(b,'total',20,-22)));
  txt(g,'16Ψ',1506,475,92,P.gold,total);
  txt(g,'bytes',1506,559,33,P.white,total);
  const count=F(b,'count',30);
  let cell=0;
  dims.forEach((n,i)=>{
    for(let k=0;k<n;k++,cell++){
      const tx=1360+cell*20;
      g.rect([tx,653,17,26],P.white,1,count*.40,true);
      solid(g,tx,653,17,26,cols[i],lit[i]);
    }
  });
  txt(g,'B / parameter',1519,720,28,P.white,count);
}

export function duplicates(g:Stage,b:Clock) {
  const model=F(b,'model',38),mult=span(b,'multiply','total'),total=F(b,'total',22);
  const limit=F(b,'limit',30),oom=F(b,'oom',34),cluster=F(b,'cluster',35);
  const base=709,h=419,cy=base-h*80/120;
  term(g,'副本','DDP replicas',183,126,49);
  txt(g,'16',301,215,46,P.white,1,'left');
  txt(g,'B/param',377,215,34,P.white,1-F(b,'model',24,-24),'left');
  txt(g,'× 7.5B',382,215,44,P.white,model,'left');
  txt(g,'= 120 GB',562,215,44,P.gold,total,'left');
  const barH=h*mult;
  stack(g,409,base,151,barH,.73+.27*model);
  g.line([250,base+2,690,base+2],P.axis,2,1,false,true);
  g.line([248,base,248,base-h-23],P.axis,2,1,true,true);
  const ty=base-h;
  for(const [y,v] of [[base,'0'],[cy,'80'],[ty,'120']] as const){
    g.line([239,y,254,y],P.axis,2);txt(g,v,218,y,25,P.white,1,'right');
  }
  txt(g,'GB',206,ty-51,26,P.white,1,'right');
  // The reference line is interrupted at the bar. It cannot be mistaken
  // for a fourth kind of training state.
  g.line([256,cy,399,cy],P.coral,2.7,limit,false,true,true);
  g.line([570,cy,729,cy],P.coral,2.7,limit,false,true,true);
  txt(g,'A100',650,cy-34,30,P.coral,limit);
  txt(g,'OOM',650,cy+38,33,P.coral,oom);
  txt(g,'7.5B',484,base+49,39,P.gold,model);
  // Before replication, multiply each component of *one* state. Its 90 GB
  // green block is three quarters of 120 GB, not three quarters of the cluster.
  const one=1-F(b,'cluster',30,-34),unitW=822/16;
  let cursor=825;
  byteParts.forEach((n,i)=>{
    const width=n*unitW,c=cursor+width/2;
    solid(g,cursor,455,width,89,partColors[i],one);
    txt(g,['W','∇W','Adam'][i],c,401,34,partColors[i],one);
    txt(g,n+' B',c,603,33,P.white,one*(1-F(b,'multiply',30,-31)));
    txt(g,(7.5*n)+' GB',c,603,29,P.white,one*F(b,'multiply',35));
    cursor+=width;
  });
  hBrace(g,825,cursor,650,-16,P.lightCyan,one);
  txt(g,'Ψ = 7.5B',1236,721,43,P.lightCyan,one*model);
  // Eight rows of eight individual GPUs, each with exactly the same 2:2:12 stack.
  const gx=825,gy=246,pitchX=104,pitchY=58;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const x=gx+c*pitchX,y=gy+r*pitchY,addr=r*8+c;
    const a=F(b,'cluster',42,addr*2.8);
    g.rect([x-3,y-3,61,46],P.lightCyan,1.4,(.22+.24*a)*cluster,true);
    stack(g,x,y+40,55,40,a);
  }
  hBrace(g,gx-3,gx+7*pitchX+58,725,-16,P.lightCyan,cluster);
  txt(g,'64 × 120 GB',1217,790,54,P.gold,F(b,'identical',30));
  txt(g,'Adam: 12 / 16 = ¾',1649,189,28,P.green,F(b,'state',30),'right');
  credit(g,'Rajbhandari et al., 2019',F(b,'source',35));
}

const ranks=[0,21,42,63] as const;
const wx=205,step=239,cw=180,base=665,fullH=338;
type Cuts=[number,number,number];

// Tensor address runs horizontally; height is the byte cost of that state.
// Packing changes aspect ratio, never area. The endpoint has exactly 1/64
// of the original area, both as a vertical address strip and as packed HBM.
function ownership(g:Stage,cuts:Cuts,pack:number,highlight:Cuts,knife:{part:number;t:number},a=1) {
  for(const [i,rank] of ranks.entries()) {
    const x=wx+i*step;
    g.rect([x-8,base-fullH-8,cw+16,fullH+16],P.lightCyan,1.8,.61*a,true);
    txt(g,'GPU '+rank,x+cw/2,base+49,28,P.white,a);
    let top=base,pTop=base;
    for(let j=0;j<3;j++){
      const dh=fullH*byteParts[j]/16;top-=dh;
      const ratio=mix(1,1/64,cuts[j]),width=cw*Math.pow(ratio,1-pack);
      const ph=dh*ratio*cw/width;pTop-=ph;
      const sx=x+(cw-width)*rank/63, sy=mix(top,pTop,pack);
      solid(g,sx,sy,width,ph,partColors[j],highlight[j]*a);
      if(j===knife.part) {
        const t=knife.t,visible=4*t*(1-t);
        const y=top+dh*t;
        g.line([x-7,y,x+cw+7,y],P.gold,3.5,visible,true,true);
        for(let k=1;k<8;k++)g.line([x+cw*k/8,top,x+cw*k/8,top+dh],P.gold,1,visible*.66);
        if(i===0)for(let k=1;k<64;k++)
          g.line([x+cw*k/64,y-5,x+cw*k/64,y+5],P.white,1,visible*.72);
      }
    }
  }
}

// Both bars share a zero and a unit, including the 1.875 GB FSDP sliver.
export function gauge(g:Stage,ref:number,now:number,max:number,name:string,c:string,
    numberAlpha:number,refColor:string=P.coral) {
  const x=1321,x2=1559,w=90,y=665,h=338;
  term(g,'每卡','GB / GPU',1484,231,31,1,'center');
  g.line([1268,y+1,1711,y+1],P.axis,2,1,false,true);
  solid(g,x,y-h*ref/max,w,h*ref/max,refColor,.83);
  solid(g,x2,y-h*now/max,w,h*now/max,c);
  txt(g,String(ref),x+w/2,y-h*ref/max-42,38,refColor);
  txt(g,now.toFixed(1),x2+w/2,y-h*now/max-48,50,c,numberAlpha);
  txt(g,ref===120?'DDP':'ZeRO-1',x+w/2,y+47,28);
  txt(g,name,x2+w/2,y+47,28);
}

export function optimizer(g:Stage,b:Clock) {
  const opt=F(b,'optimizer',42),sh=span(b,'shard','across'),across=F(b,'across',84);
  const preserved=F(b,'full',38),owner=F(b,'owner',45),formula=F(b,'formula',28);
  term(g,'优化器分片','ZeRO-1',183,126,49);
  txt(g,'Ψ = 7.5B   ·   64 GPUs',1711,128,33,P.white,1,'right');
  const x0=wx+cw/2,x3=wx+3*step+cw/2;
  txt(g,'FP32   W, m, v',x0,238,31,P.green,opt*(1-owner),'left');
  txt(g,'BF16   W, ∇W',x3,238,31,P.lightCyan,preserved,'right');
  // The 64 slot indices are addresses, not four oversized "quarter shards".
  ownership(g,[0,0,across],0,[1-.76*opt*(1-preserved),1-.76*opt*(1-preserved),1],{part:2,t:sh});
  const shareX=wx+cw/128;
  g.line([shareX,base-fullH-13,shareX,275],P.gold,1.8,owner);
  txt(g,'1 / 64',shareX+3,232,37,P.gold,owner);
  gauge(g,120,7.5*(4+12*mix(1,1/64,across)),120,'ZeRO-1',P.green,F(b,'result',24));
  txt(g,'4Ψ   +',523,802,47,P.white,formula);
  fracRank(g,'12Ψ',681,798,36,96,P.green,formula);
}

export function fullySharded(g:Stage,b:Clock) {
  const W=span(b,'params','zero'),all=F(b,'partition',57);
  const pack=span(b,'pack','formula'),formula=F(b,'formula',30);
  const newCase=F(b,'eight',45);
  term(g,'全分片','ZeRO-3 / FSDP',183,126,49);
  txt(g,'Ψ = 7.5B   ·   64 GPUs',1711,128,33,P.white,1,'right');
  ownership(g,[W,1,1],pack,[1,.75+.25*all,.75+.25*all],{part:0,t:W});
  // Re-open one retained shard at its true internal area ratio, on a separate
  // scale; a leader ends at the glass edge, not through its data or label.
  const detail=all,dx=512,dw=392,dy=229;
  stack(g,dx,dy+35,dw,56,detail);
  g.path([[wx+step+cw*21/64,base-fullH-18],[wx+step+cw*21/64,dy+53],[dx+dw*.18,dy+53]],
    P.lightCyan,1.6,detail,true);
  txt(g,'W, ∇W, Adam',dx+dw+29,dy+8,26,P.white,detail,'left');
  txt(g,'Shard 21',dx-25,dy+8,27,P.lightCyan,detail,'right');
  const displayed=7.5*(2*mix(1,1/64,W)+14/64);
  gauge(g,120,displayed,120,'FSDP',P.gold,F(b,'result',24));
  const ticks=F(b,'ranks',54),match=span(b,'reference','collapse');
  for(let k=1;k<64;k++){
    const y=base-fullH*k/64;
    g.line([1321,y,1321+(k%8===0?31:12),y],P.white,1,ticks*.77);
  }
  const shardTop=base-fullH/64;
  g.line([1412,shardTop,mix(1412,1558,match),shardTop],P.gold,1.8,match,false,true,true);
  fracRank(g,'16Ψ',642,798,37,105,P.gold,formula);
  // Separate the lecture's eight-card example from the 64-card byte ledger:
  // 640 GB / 50B is the *available budget*, not an AdamW fit result.
  term(g,'八卡预算','8 × A100',907,810,28,newCase,'left',P.lightCyan);
  txt(g,'640 GB / 50B = 12.8 B/param',1710,810,30,P.white,newCase,'right');
}
