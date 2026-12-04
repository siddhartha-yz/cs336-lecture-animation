import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Ink = (typeof P)[keyof typeof P];
export type Box = {left:number; top:number; right:number; bottom:number};

export const reveal = (b:Clock, cue:string, frames=24) => b.fade(cue,frames/60);
export const sweep = (b:Clock, from:string, to:string) =>
  ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const clearBefore = (b:Clock, next:string, frames=20) => ease((b.row.cues[next]-b.frame)/frames);

export function label(g:Stage, s:string, x:number, y:number, size:number, a=1,
    align:'left'|'right'|'center'='center', color:Ink=P.white, role:TextRole='formula') {
  g.text(s,x,y,size,role,{a,color,align,font:role==='source'?'serif':'math',
    rise:/\p{Script=Han}/u.test(s)?a:1});
}

export function axes(g:Stage, p:Box, a:number, ink:Ink=P.gloss) {
  g.line([p.left,p.bottom,p.right,p.bottom],ink,1.9,a,true,true);
  g.line([p.left,p.bottom,p.left,p.top],ink,1.9,a,true,true);
}

export function xTick(g:Stage, x:number, y:number, s:string, a:number, ink:Ink=P.white) {
  g.line([x,y,x,y+8],ink,1.6,a);
  label(g,s,x,y+42,26,a,'center',ink,'number');
}
export function yTick(g:Stage, x:number, y:number, s:string, a:number, ink:Ink=P.white) {
  g.line([x-8,y,x,y],ink,1.6,a);
  label(g,s,x-33,y,25,a,'right',ink,'number');
}

export function pin(g:Stage, [x,y]:Point, ink:Ink, a:number, r=7) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.3,ink,.89*a,true);
}

export function curve(g:Stage, at:(t:number)=>Point, ink:Ink, a:number, end=1, width=4, dashed=false) {
  if(a<=0 || end<=0)return;
  const points:Point[]=[at(0)];
  for(let k=1;k<64 && k/64<end;k++)points.push(at(k/64));
  points.push(at(end));
  g.path(points,ink,width,a,true,dashed);
}

// Follow measured knots or a staircase at constant arc-length speed, including verticals.
export function stroke(g:Stage, knots:Point[], ink:Ink, a:number, end=1, width=4, dashed=false) {
  if(a<=0 || end<=0)return;
  if(end>=1){g.path(knots,ink,width,a,true,dashed);return;}
  const lengths=knots.slice(1).map(([x,y],i)=>Math.hypot(x-knots[i][0],y-knots[i][1]));
  let remaining=end*lengths.reduce((sum,v)=>sum+v,0);
  const drawn:Point[]=[knots[0]];
  for(const [i,length] of lengths.entries()){
    const [x,y]=knots[i], [X,Y]=knots[i+1];
    if(remaining<length){
      const t=remaining/length;
      drawn.push([mix(x,X,t),mix(y,Y,t)]);break;
    }
    drawn.push(knots[i+1]);remaining-=length;
  }
  g.path(drawn,ink,width,a,true,dashed);
}

export function hBracket(g:Stage, left:number, right:number, y:number, ink:Ink, a:number) {
  g.path([[left,y-10],[left,y],[right,y],[right,y-10]],ink,2.6,a,true);
}
export function vBracket(g:Stage, x:number, y1:number, y2:number, ink:Ink, a:number) {
  g.path([[x-10,y1],[x,y1],[x,y2],[x-10,y2]],ink,2.6,a,true);
}

// A filled five-point measurement symbol. The renderer only exposes stroked paths.
// Each arm is hatched from its two inner corners toward its tip, inside its outline.
const starVertices:Point[]=Array.from({length:10},(_,k)=>{
  const angle=(k/5-.5)*Math.PI, r=k%2?.45:1;
  return [r*Math.cos(angle),r*Math.sin(angle)];
});
export function star(g:Stage, x:number, y:number, r:number, a:number) {
  if(a<=0)return;
  const at=([u,v]:Point):Point=>[x+r*u,y+r*v];
  const outline=starVertices.map(at);
  g.dot(x,y,r*.46,P.gold,.91*a,true);
  for(let k=0;k<10;k+=2){
    const p=outline[(k+9)%10],q=outline[(k+1)%10],tip=outline[k],fill:Point[]=[];
    for(let j=0;j<=12;j++){
      const [l,h]=j%2?[q,p]:[p,q], t=j/12;
      fill.push([mix(l[0],tip[0],t),mix(l[1],tip[1],t)],[mix(h[0],tip[0],t),mix(h[1],tip[1],t)]);
    }
    g.path(fill,P.gold,1.6,.9*a,true);
  }
  g.path([...outline,outline[0]],P.white,1.25,a,true);
}
