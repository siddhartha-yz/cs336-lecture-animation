import {Clock,Stage,P,clamp,ease,mix,type Pt,type View,ROW,COL,RESHAPE,X,Y,SIX,
  rowOrder,slot,matrix,term,code,math,curve,trace,pulse,good,cross,fader,at,arrive,between} from './apparatus';

const windows:{v:View;cx:number;cw:number;name:string;stride:string;cue?:string}[]=[
  {v:X,cx:264,cw:73,name:'x',stride:'stride (3, 1)'},
  {v:ROW,cx:585,cw:58,name:'x[0]',stride:'stride 1',cue:'row'},
  {v:COL,cx:850,cw:58,name:'x[:, 1]',stride:'offset 1 · stride 3',cue:'column'},
  {v:RESHAPE,cx:1165,cw:58,name:'x.view(3, 2)',stride:'stride (2, 1)',cue:'reshape'},
  {v:Y,cx:1532,cw:62,name:'y = x.transpose(1, 0)',stride:'stride (1, 3)',cue:'transpose'},
];
const band={x:430,y:659,w:168,h:68};
const base:Pt=[band.x+4,band.y-7];
function wire(cx:number,bottom:number):Pt[]{
  return [[cx,bottom+9],[cx,494],...curve([cx,494],[cx,527],[mix(cx,base[0],.52),569]).slice(1),
    ...curve([mix(cx,base[0],.52),569],[base[0],615],base).slice(1)];
}
function sharedBench(g:Stage,b:Clock,writing:boolean){
  const write=writing&&at(b,'write'),values=write?[100,...SIX.slice(1)]:SIX;
  // Settle the pre-write emphasis before the address is written. There is
  // never a cross-dissolve between a stored 1 and a stored 100.
  const swap=writing?1-.62*arrive(b,'writePrep',18)*(1-fader(b,'write',12)):1;
  const focused=writing?null:[...windows].reverse().find(w=>w.cue&&at(b,w.cue));
  const joined=writing?1:fader(b,'zeroCopied',24);
  const wasMentioned=(key?:string)=>!key||writing?1:fader(b,key,25);
  const connected=writing?1:fader(b,'share',24);
  const y=354;
  // Lines terminate on the storage base, NOT the first element of each view.
  // In particular, the first tensor element of x[:,1] is one element farther on.
  windows.forEach((w,i)=>{
    const a=wasMentioned(w.cue);
    const path=wire(w.cx,y+w.v.rows*57/2);
    trace(g,path,writing?1:a,P.cyan,.72*a,2.2);
    if(writing&&i!==2)pulse(g,[...path].reverse(),clamp((b.frame-b.row.cues.write)/38),P.gold,7);
    if(!writing&&w.cue)pulse(g,path,fader(b,w.cue,45),P.lightCyan,6);
  });
  for(const [i,w] of windows.entries()){
    const a=wasMentioned(w.cue);
    const involved=focused&&(w===focused||i===0);
    const lenses=writing?fader(b,'alias',32)*(1-fader(b,'inplace',30)):0;
    const focus=writing?(i===0||i===4?1:1-.80*lenses):!focused||involved?1:mix(.20,1,joined);
    code(g,w.name,w.cx,174,i===4?26:29,P.white,a,'center');
    code(g,w.stride,w.cx,219,23,i===2?P.gold:P.lightCyan,a,'center');
    matrix(g,w.v,values,w.cx,y,w.cw,57,a,(k)=>{
      const target=write&&k===0;
      const emphasize=!writing&&i===0&&focused&&!joined&&rowOrder(focused.v).includes(k);
      return {color:target?P.gold:emphasize?P.lightCyan:P.blue,solid:target||!!emphasize,
        alpha:focus*(k===0?swap:1)};
    },31);
  }
  SIX.forEach((_,i)=>{
    const lit=write&&i===0;
    slot(g,[band.x+band.w*i,band.y,band.w,band.h],values[i],lit?P.gold:P.blue,i===0?swap:1,true,39);
  });
  g.dot(...base,6,P.cyan,1,true);
  term(g,'物理存储 · Storage',band.x,770,29,P.lightCyan);
  if(writing){
    code(g,'x[0][0] = 100',band.x,825,34,P.gold,fader(b,'write',16));
    code(g,'y[0][0] == 100',band.x+band.w*6,825,34,P.green,fader(b,'readHundred',12),'right');
    g.rect([1465,262,73,66],P.gold,3,fader(b,'inspect')*(1-fader(b,'alias')));
  }else{
    code(g,'untyped_storage().data_ptr()',band.x,825,26,P.white,fader(b,'verify',25));
    code(g,'same_storage(x, y) == True',band.x+band.w*6,770,26,P.green,connected,'right');
    code(g,'0 bytes copied',band.x+band.w*6,825,29,P.green,joined,'right');
  }
}
export function views(g:Stage,b:Clock){
  term(g,'零拷贝视图 · Zero-copy views',151,90,40);
  sharedBench(g,b,false);
  // Only the two stride entries trade places; the buffer never budges.
  const a=fader(b,'swap',20)*(1-fader(b,'verify',22));
  if(a>0){
    const u=ease(between(b,'swap','swapped')),dy=19*Math.sin(Math.PI*u);
    code(g,'stride',1290,90,27,P.white,a);
    math(g,'(',1439,90,36,P.white,a);math(g,',',1500,90,31,P.white,a);math(g,')',1561,90,36,P.white,a);
    math(g,'3',mix(1464,1535,u),90-dy,36,P.gold,a);
    math(g,'1',mix(1535,1464,u),90+dy,36,P.green,a);
  }
}
export function mutation(g:Stage,b:Clock){
  term(g,'原地写入 · In-place mutation',151,90,40);
  sharedBench(g,b,true);
  // The single write lands on every alias on the SAME frame; only its tracer travels.
  const p:Pt[]=[[150,248],[171,248],[188,267],[188,289]];
  trace(g,p,arrive(b,'write',27),P.gold,fader(b,'assign')*(1-fader(b,'inspect')),3,7);
  const link=fader(b,'setY')*(1-fader(b,'assign'));
  g.rect([1465,262,135,184],P.lightCyan,2.5,link);
}

export function question(g:Stage,b:Clock){
  const v=fader(b,'view',26),t=fader(b,'transpose',26),chain=fader(b,'chain',24);
  const fail=fader(b,'error',13),reason=fader(b,'strideError',20),six=fader(b,'six',24);
  const top=253,low=524;
  term(g,'零拷贝 · Zero-copy',174,140,32,P.lightCyan);
  code(g,'x',321,292,33,P.white,1,'center');
  matrix(g,X,SIX,321,390,71,66);
  const fork=(endY:number,u:number)=>{
    trace(g,[[436,390],[481,390],[520,endY],[827,endY]],u,P.lightCyan,u,2.5);
  };
  fork(top,v);fork(low,t);
  code(g,'x.view(3, 2)',556,top-42,29,P.white,v);
  code(g,'x.transpose(1, 0)',540,low-43,26,P.white,t);
  matrix(g,RESHAPE,SIX,918,top,63,52,v);
  matrix(g,Y,SIX,918,low,63,52,t);
  good(g,1013,top,v);good(g,1013,low,t);
  code(g,'stride (1, 3)',918,low+110,24,P.lightCyan,t,'center');
  math(g,'y',845,low-112,37,P.white,t);

  const a=chain;
  trace(g,[[1038,low],[1289,low]],a,P.lightCyan,a,3,5);
  code(g,'y.view(2, 3)',1146,low-45,28,P.white,a,'center');
  // The target only has a shape: the failed call never produces six new values.
  for(let r=0;r<2;r++)for(let c=0;c<3;c++)
    g.rect([1370+c*72,low-59+r*59,72,59],fail>.5?P.coral:P.lightCyan,2,a*.72,true,true);
  cross(g,1323,low,18,fail);
  code(g,'RuntimeError',1477,low+104,38,P.coral,fail,'center');
  code(g,"view size is not compatible with input tensor's size and stride",960,711,28,P.white,reason,'center');
  term(g,'步长不兼容 · Incompatible stride',1474,low-115,29,P.coral,reason,'center');
  code(g,'numel = 6',321,548,28,P.gold,six,'center');
  // Leave the centre at y=836 free for the post-voice ring from story.ts.
}

const visit=rowOrder(Y),addressCues=['addr0','addr3','addr1','addr4','addr2','addr5'];
const rail={x:664,y:516,w:169,h:59};
const sourceX=(i:number)=>rail.x+rail.w*(i+.5);
const tracePoints:Pt[]=visit.map((i,k)=>[sourceX(i),180+k*49]);

export function contiguous(g:Stage,b:Clock){
  const transpose=fader(b,'transpose',32),walk=fader(b,'traverse',24),no=fader(b,'false',16);
  const proof=fader(b,'noStrides',22),copy=fader(b,'contiguous',24),paid=fader(b,'cost',23);
  const cursor=addressCues.reduce((n,key,i)=>at(b,key)?i:n,-1);
  const current=cursor>=0?visit[cursor]:-1;
  term(g,'访存次序 · Traversal',rail.x,96,38,P.lightCyan);
  for(const [i] of SIX.entries()){
    const x=sourceX(i);
    g.line([x,155,x,rail.y-43],P.axis,1,walk*.80);
    math(g,String(i),x,rail.y-25,26,P.lightCyan,walk);
  }
  if(cursor>=0){
    for(let i=1;i<visit.length;i++){
      const prog=arrive(b,addressCues[i],Math.min(18,b.row.cues[addressCues[i]]-b.row.cues[addressCues[i-1]]));
      trace(g,[tracePoints[i-1],tracePoints[i]],prog,P.coral,1,3.7);
    }
    for(let i=0;i<=cursor;i++)g.dot(...tracePoints[i],i===cursor?8:5,P.coral,1,true);
  }
  code(g,'x',296,151,35,P.white,1-transpose,'center');
  code(g,'y = x.T',296,151,35,P.white,transpose,'center');
  // Rearrange each logical cell, keeping the physical strip fixed.
  SIX.forEach((v,i)=>{
    const sx=296-1.5*76+i%3*76,sy=321-65+Math.floor(i/3)*65;
    const dx=296-76+Math.floor(i/3)*76,dy=321-1.5*65+(i%3)*65;
    const lit=current===i&&walk>0&&copy<1;
    slot(g,[mix(sx,dx,transpose),mix(sy,dy,transpose),76,65],v,lit?P.coral:P.blue,1,lit);
  });
  code(g,'y.is_contiguous()',154,464,27,P.white,no);
  code(g,'False',154,523,46,P.coral,no);
  math(g,'0 → 3 → 1',155,619,39,P.white,proof*(1-copy),'left');
  math(g,'+3 ≠ −2',155,677,44,P.coral,proof*(1-copy),'left');
  for(const [i,v] of SIX.entries()){
    const selected=i===current&&copy<1;
    slot(g,[rail.x+i*rail.w,rail.y,rail.w,rail.h],v,selected?P.coral:P.blue,1,true,34);
  }
  // z owns a new address range. Each write reads the ORIGINAL slot selected by y.
  const newY=688,travel=betweenCopy(b);
  code(g,'z = y.contiguous()',154,newY+24,27,P.orange,copy);
  for(let k=0;k<visit.length;k++){
    const from=visit[k],u=clamp(travel*6-k),x=rail.x+k*rail.w;
    g.rect([x,newY,rail.w,rail.h],P.orange,2,copy*.72,true);
    if(u>0){
      const fromPt:Pt=[sourceX(from),rail.y+rail.h+5],toPt:Pt=[sourceX(k),newY-5];
      pulse(g,[fromPt,toPt],u,P.gold,7);
    }
    if(u>=1)slot(g,[x,newY,rail.w,rail.h],SIX[from],P.orange,1,true,34);
  }
  const done=travel>=1?1:0;
  code(g,'z.view(2, 3)',154,794,29,P.green,done);
  code(g,'same_storage(x, z) == False',rail.x,808,25,P.white,done);
  math(g,'+Memory   +Bandwidth',1678,806,31,P.orange,paid,'right');
}
function betweenCopy(b:Clock){
  return clamp((b.frame-b.row.cues.copy)/(b.row.cues.copied-b.row.cues.copy));
}
