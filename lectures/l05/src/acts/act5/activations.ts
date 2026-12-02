import {type Painter, type Stage, type Clock, type XY, P, clamp, ease, cue, on, label, wire, packet} from './ink';

const valueX=[225,548,871,1194], values=['x','S₂','S₁','out'];
const y=305,top=532;
function sigmoid(g:Stage,cx:number,cy:number,ink:typeof P.green|typeof P.gold,a:number,s=1){
  const pts:XY[]=Array.from({length:25},(_,i)=>{
    const t=(i-12)/12;return [cx+45*s*t,cy-32*s*Math.tanh(2.9*t)];
  });
  g.path(pts,ink,4*s,a,true);
}
function chain(g:Stage,b:Clock,rev:boolean){
  label(g,'三层激活 · Stacked sigmoids',183,127,52,P.white,1,'left');
  const chain=rev?1:.46+.54*on(b,'chain',32);
  for(let i=0;i<4;i++){
    const x=valueX[i];
    label(g,values[i],x,y,43,P.white,chain);
    if(i===3)continue;
    const X=valueX[i+1],cx=(x+X)/2;
    wire(g,[[x+46,y],[cx-69,y]],P.green,chain,3,true);
    sigmoid(g,cx,y,P.green,chain);
    wire(g,[[cx+68,y],[X-(i===2?63:49),y]],P.green,chain,3,true);
    label(g,'σ',cx,y-82,31,P.green,chain);
    if(!rev){
      const u=(b.frame-cue(b,'sigmoid')-i*28)/27;
      if(u>0&&u<1)g.dot(cx-45+u*90,y-32*Math.tanh(2.9*(u*2-1)),6,P.gold,1,true);
    }
  }
}
function checkpointRail(g:Stage,b:Clock,rev:boolean){
  const drop=rev?1:on(b,'discard',46);
  const preview=rev?0:on(b,'recompute',48)*(1-on(b,'chain',43));
  const saved=rev?1:Math.max(preview,on(b,'save',26)),reload=rev?1:on(b,'backward',20);
  g.glass([183,top,1085,100],P.blue);
  label(g,'HBM',218,top+50,38,P.white,1,'left');
  for(const [i,x] of valueX.slice(1,3).entries()){
    const yy=top+50;
    const occupied=saved*(1-drop);
    const inPath:XY[]=[[x-24,354],[x-24,top-24]],outPath:XY[]=[[x+24,top-24],[x+24,354]];
    wire(g,inPath,P.green,occupied,3,true);
    wire(g,outPath,P.cyan,occupied*reload,3,true);
    if(!rev){
      const u=(b.frame-cue(b,i===0?'s2':'s1'))/40;
      if(u>0&&u<1)packet(g,inPath,u,P.green,1,15);
    }
    g.rect([x-64,yy-21,128,42],P.gold,2,drop,true,true);
    g.glass([x-64,yy-31,128,62],P.green,occupied);
    label(g,values[i+1],x,yy,27,P.white,occupied);
    if(preview>0)packet(g,inPath,((b.frame+i*66)%142)/142,P.green,preview,14);
  }
}
function recomputeLane(g:Stage,b:Clock,rev:boolean){
  const show=rev?1:on(b,'rerun',35);
  label(g,'反向重算 · Recompute',185,684,30,P.gold,show,'left');
  // Inputs and derivative leave the *ends*; no register value takes an HBM detour.
  const L=546,R=1014,Y=699;
  g.rect([L,655,R-L,130],P.gold,2.2,show,true,!rev);
  const active=rev?on(b,'rerun',29):0;
  for(const x of [644,764])sigmoid(g,x,Y,P.gold,show*(.26+.74*active),.71);
  wire(g,[[689,Y],[713,Y]],P.gold,show,2,true);
  wire(g,[[812,Y],[862,Y]],P.gold,show,2,true);
  label(g,'∂',925,Y,43,P.white,show*(.48+.52*active));
  if(!rev){
    label(g,'?',469,752,49,P.gold,show);
    return;
  }
  const load=on(b,'backward',24),dx=on(b,'dx',18);
  label(g,'x, dout',377,752,30,P.lightCyan,load);
  wire(g,[[458,748],[520,748]],P.cyan,load,3,true);
  wire(g,[[R+22,Y],[1102,Y]],P.green,dx,3,true);
  label(g,'dx',1171,Y,40,P.green,dx);
  const u=clamp((b.frame-cue(b,'rerun'))/(cue(b,'registers')-cue(b,'rerun')))*2;
  for(const [i,x] of [644,764].entries()){
    const t=clamp(u-i);
    label(g,values[i+1],x,752,26,P.gold,ease(t));
    if(t>0&&t<1)g.dot(x+(2*t-1)*31.95,Y-22.72*Math.tanh(2.9*(2*t-1)),6,P.gold,1,true);
  }
}
const ledgerX=1361;
function ledgerRow(g:Stage,Y:number,name:string,alpha:number,fill:number[],writeFrom:number,emptyAlpha:number){
  label(g,name,ledgerX,Y,33,P.white,alpha,'left');
  for(let i=0;i<4;i++){
    const x=ledgerX+i*75;
    g.rect([x,Y+42,55,36],P.blue,1.8,emptyAlpha,true);
    g.data([x,Y+42,55,36],i<writeFrom?P.cyan:P.green,fill[i]??0);
  }
}
function ledgerTitle(g:Stage){label(g,'全局访存 · HBM ops',ledgerX,158,34,P.lightCyan,1,'left');}
export const question:Painter=(g,b)=>{
  chain(g,b,false);checkpointRail(g,b,false);recomputeLane(g,b,false);ledgerTitle(g);
  const save=on(b,'save',28),bw=on(b,'backward',24),total=on(b,'eight',12),ask=on(b,'ask',18);
  ledgerRow(g,273,'Fwd : 1R + 3W',save,[save,save,save,save],1,.32+.68*save);
  ledgerRow(g,421,'Bwd : 3R + 1W',bw,[bw,bw,bw,bw],3,.32+.68*bw);
  label(g,'8',ledgerX,614,93,P.coral,total,'left','math','number');
  label(g,'→',ledgerX+86,614,55,P.white,ask,'left');
  label(g,'?',ledgerX+188,614,87,P.gold,ask,'left','math','question');
  label(g,'保留 · Save',ledgerX,722,29,P.coral,total,'left');
  label(g,'重算 · Rerun',ledgerX+181,722,29,P.gold,ask,'left');
};
export const reveal:Painter=(g,b)=>{
  chain(g,b,true);checkpointRail(g,b,true);recomputeLane(g,b,true);ledgerTitle(g);
  const read=on(b,'read',14),out=on(b,'write',14),bw=on(b,'backward',26);
  const dout=on(b,'dout',14),rx=on(b,'x',14),dx=on(b,'dx',14);
  const total=on(b,'five',14),ratio=on(b,'fraction',18);
  // Read x at the head and write out at the tail. The later backward
  // contributes two *different* inbound operands, dout and x.
  const x=259,X=1194;
  const up:XY[]=[[x,top-24],[x,361]],down:XY[]=[[X,361],[X,top-24]];
  wire(g,up,P.cyan,read,3.3,true);wire(g,down,P.green,out,3.3,true);
  label(g,'Read x',x+40,423,27,P.lightCyan,read,'left');
  label(g,'Write out',X-35,423,27,P.green,out,'right');
  for(const [path,k,ink] of [[up,'read',P.cyan],[down,'write',P.green]] as const){
    const u=(b.frame-cue(b,k))/40;if(u>0&&u<1)packet(g,path,u,ink);
  }
  ledgerRow(g,273,'Fwd : 1R + 1W',.4+.6*read,[read,out],1,.7);
  ledgerRow(g,421,'Bwd : 2R + 1W',bw,[dout,rx,dx],2,.7);
  label(g,'8',ledgerX,614,93,P.coral,1,'left','math','number');
  label(g,'→',ledgerX+86,614,55,P.white,1,'left');
  label(g,'?',ledgerX+188,614,87,P.gold,1-total,'left');
  label(g,'5',ledgerX+188,614,93,P.green,total,'left','math','number');
  for(let i=0;i<8;i++){
    const xx=ledgerX+i*39;
    g.rect([xx,698,29,31],P.coral,1.5,ratio*.8,true);
    if(i<5)g.data([xx,698,29,31],P.green,ratio);
  }
  label(g,'5/8 HBM traffic',ledgerX,786,40,P.gold,ratio,'left');
};
