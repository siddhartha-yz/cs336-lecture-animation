import {Clock,Stage,P,four,ink,ease,on,ramp,outgoing,incoming,labelBox,
  pointAlong,stream,term,text,tile,title,type XY} from './bench';

const pitch=140;
const loc=(r:number,j:number):XY=>[447+pitch*j,307+pitch*r];
// Keep the diagonal fixed. Mirror each pair across it on opposite sides of
// the crease. The two paths use half-pitch aisles: a travelling number never
// passes through another number, even for the long 3 ↔ 12 swap.
function lanes(lo:number,hi:number):[XY[],XY[]]{
  const a:XY[]=[loc(lo,hi),loc(lo,hi+.5)];
  for(let k=0;k<hi-lo;k++)a.push(loc(lo+k+1.5,hi-k+.5),loc(lo+k+1.5,hi-k-.5));
  a.push(loc(hi+.5,lo),loc(hi,lo));
  const p=loc(lo,hi),q=loc(hi,lo);
  return [a,a.map(([x,y])=>[p[0]+q[0]-x,p[1]+q[1]-y])];
}
const swaps=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]].map(([lo,hi])=>({lo,hi,paths:lanes(lo,hi)}));
function tokenDispatch(g:Stage,b:Clock,alpha:number){
  const load=on(b,'load',44);
  term(g,'词元','Tokens',1154,322,31,alpha);
  term(g,'专家','Experts',1622,322,31,alpha);
  // Deliberately unequal dispatch counts illustrate routing, not a measured load.
  const packets=[[0,0],[0,2],[1,2],[2,1],[2,2],[3,0],[3,3]];
  const ys=(i:number)=>402+93*i;
  const received=[0,0,0,0];
  for(const [s,d] of packets){
    const k=received[d]++;
    const y0=ys(s),y1=ys(d);
    const path:XY[]=[[1204,y0],[1254,y0],[1485,y1],[1540,y1]];
    g.path(path,ink[d],2,alpha*(.43-.20*load),true);
    const u=ramp(b.frame,b.row.cues.route+12*s+8*k,b.row.cues.experts+12*s+8*k);
    stream(g,path,u,ink[d],alpha,7);
    const a=alpha*ease((u-.9)/.1);
    g.data([1559+k*24,y1-8,16,16],ink[d],a*.95);
  }
  for(const r of four){
    labelBox(g,1140,ys(r),82,48,'R'+r,P.cyan,alpha,26);
    text(g,'E'+r,1665,ys(r),29,ink[r],alpha);
  }
  term(g,'负载均衡','Expert load',1400,769,31,alpha*load,'center',P.lightCyan);
}
export function transpose(g:Stage,b:Clock){
  title(g,b,'全对全','All-to-All');
  const size=on(b,'slot',46,-48)*(1-on(b,'balanced',46,-55)),moe=on(b,'moe',51);
  g.tex('(r, j) \\to (j, r)',1690,124,38,'formula',{color:P.lightCyan,a:outgoing(moe),align:'right'});
  term(g,'专家路由','MoE dispatch',1690,124,38,incoming(moe),'right',P.lightCyan);
  const scale=1-.56*size, w=106*scale,h=82*scale;
  const axis=on(b,'dest',40);
  for(const r of four){
    const [x,y]=loc(r,r);
    labelBox(g,205,y,140,68,'Rank '+r,P.cyan,1,29);
    if(r<3)g.path([[x+62,y+62],[x+78,y+78]],P.gold,2.5,axis,true);
  }
  const shot=b.row.cues;
  const times=[shot.slot,shot.dest,shot.transpose-33,shot.row0-8,shot.row1,shot.balanced-131,shot.balanced-47];
  const pos:XY[][]=four.map(r=>four.map(j=>loc(r,j)));
  for(const [k,s] of swaps.entries()){
    const u=ramp(b.frame,times[k],times[k+1]);
    const a=ease(u/.16)*ease((1-u)/.16)*.60;
    for(const [i,path] of s.paths.entries()){
      const r=i?s.hi:s.lo,j=i?s.lo:s.hi;
      g.path(path,ink[j],2.1,a,true);
      pos[r][j]=pointAlong(path,u);
    }
  }
  for(const r of four)for(const j of four){
    const read=on(b,'r0',28,-37)*(1-on(b,'slot',24));
    const a=1-.80*read*(1-on(b,'r'+r,23,-9));
    const [x,y]=pos[r][j];
    // During the braid the numeric type changes only by a fade-through,
    // leaving both type sizes fixed (no interpolation of font metrics).
    g.data([x-w/2,y-h/2,w,h],ink[j],a*(j===2?.96:.84));
    const fg=j===2?P.bg:P.white;
    text(g,String(4*r+j),x,y,39,fg,a*(1-ease(2*size)),'center','number');
    text(g,String(4*r+j),x,y,24,fg,a*ease(2*size-1),'center','number');
  }
  // Isolate one entire column. Its four distances from the pivot remain
  // constant as it swings into a row, explaining the full permutation.
  const turn=ramp(b.frame,shot.slot,shot.row0)*Math.PI/2, balanced=on(b,'balanced',36,-17);
  const side=outgoing(moe),row0=on(b,'row0',25);
  term(g,'第零列','Column 0',1402,276,34,side*outgoing(row0));
  term(g,'零号卡','Rank 0',1402,276,34,side*incoming(row0),'center',P.lightCyan);
  for(const j of four){
    const [x,y]=[1202+113*j*Math.sin(turn),381+113*j*Math.cos(turn)];
    tile(g,x,y,73,52,4*j,ink[0],side*(.24+.76*on(b,'r'+j,23)),32);
  }
  term(g,'等量交换','Balanced transpose',1390,584,33,side*balanced,'center',P.gold);
  tokenDispatch(g,b,incoming(moe));
}
