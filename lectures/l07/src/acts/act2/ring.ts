// Directed ring r → (r+1) mod 4. In the reduction, start shard j at j+1:
// its third receive is at j, matching the diagonal ownership in the lecture.
import {Stage,Clock,P,four,ink,input,sums,clamp,ease,mix,ramp,arrow,labelBox,tile,type XY} from './bench';

export type Leg = 'reduce'|'gather';
export const wrap = (n:number) => (n+4)%4;
export function packet(leg:Leg,hop:number,sender:number){
  const col=wrap(sender-hop-(leg==='reduce'?1:0));
  let value=0;
  if(leg==='reduce'){
    for(let k=0;k<=hop;k++)value+=input(wrap(sender-k),col);
  }else value=sums[col];
  return {col,value};
}
export function reception(leg:Leg,hop:number,rank:number){
  const {col,value}=packet(leg,hop,wrap(rank-1));
  return {col,value:value+(leg==='reduce'?input(rank,col):0)};
}
export type Hop={leg:Leg;n:number;start:number;end:number;u:number;land:number};
export function hops(b:Clock,leg:Leg,keys:readonly string[]):Hop[]{
  return [0,1,2].map(n=>{
    const start=b.row.cues[keys[n]],end=b.row.cues[keys[n+1]];
    return {leg,n,start,end,u:ramp(b.frame,start,end),land:ramp(b.frame,end-16,end)};
  });
}
function circle(cx:number,cy:number,r:number,a:number):XY{
  return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
}
const turn=Math.PI/2;
export function ring(g:Stage,cx:number,cy:number,r:number,rounds:Hop[],a=1){
  const active=rounds.find(h=>h.u>0&&h.u<1);
  const fade=active?ease(active.u/.12)*ease((1-active.u)/.12):0;
  for(const s of four){
    const start=(s-1)*turn,lo=start+82/r,hi=start+turn-82/r;
    let tip=1;
    const segment=(from:number,to:number)=>{
      if(to<=from)return;
      const path=Array.from({length:19},(_,i)=>circle(cx,cy,r,mix(from,to,i/18)));
      g.path(path,P.lightCyan,2.6,.70*a,true);
    };
    if(active){
      // Top/bottom ranks present a wide edge, side ranks a short edge.
      // Keep the packet clear of both, and open a moving gap in the wire:
      // neither the stroke nor an arrowhead shows through a travelling digit.
      const guard=(rank:number)=>Math.asin((rank%2===0?92:71)/r);
      const angle=mix(start+guard(s),start+turn-guard(s+1),active.u);
      const gap=54*fade/r;
      segment(lo,Math.min(hi,angle-gap));
      segment(Math.max(lo,angle+gap),hi);
      tip=1-fade*(1-ease((Math.abs(hi-angle)*r-65)/15));
      const {col,value}=packet(active.leg,active.n,s);
      const [x,y]=circle(cx,cy,r,angle);
      tile(g,x,y,52,40,value,ink[col],a*fade,25);
    }else segment(lo,hi);
    arrow(g,[circle(cx,cy,r,hi-.025),circle(cx,cy,r,hi)],P.lightCyan,.70*a*tip,2.6);
  }
  for(const s of four){
    const [x,y]=circle(cx,cy,r,(s-1)*turn);
    labelBox(g,x,y,86,55,'R'+s,P.cyan,a,29);
  }
}
// At hop k the fragment sent by r is independent of all draws and frame
// sampling. The readout uses the very same receives as the circulating chips.
export function gatherPresence(rank:number,col:number,rounds:Hop[]){
  if(rank===col)return 1;
  const arrival=rounds.find(h=>reception('gather',h.n,rank).col===col)!;
  return clamp(arrival.land);
}
