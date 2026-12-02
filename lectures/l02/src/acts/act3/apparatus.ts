// Primitives for the storage, operator and transfer instruments. Coordinates are 1080p.
import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Pt = [number, number];
type Align = 'left' | 'center' | 'right';

export const fader = (b:Clock, key:string, frames=24) => b.fade(key, frames/60);
export const at = (b:Clock, key:string) => b.frame >= b.row.cues[key];
export const between = (b:Clock, from:string, to:string) =>
  clamp((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
export const arrive = (b:Clock, key:string, frames=24) =>
  ease(1+(b.frame-b.row.cues[key])/frames);
export function term(g:Stage, value:string, x:number,y:number,size=30, color:string=P.white,a=1,align:Align='left'){
  g.text(value,x,y,size,'anchor',{font:'math',color,a,align,rise:a});
}
export function code(g:Stage, value:string, x:number,y:number,size=28,color:string=P.white,a=1,align:Align='left'){
  g.text(value,x,y,size,'sample',{font:'mono',color,a,align});
}
export function math(g:Stage, value:string, x:number,y:number,size=36,color:string=P.white,a=1,align:Align='center'){
  g.text(value,x,y,size,'formula',{font:'math',color,a,align});
}

// The travelling point and the already-inked line follow the very same measured path.
export function walk(points:Pt[],t:number):Pt[]{
  if(!points.length)return [];
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let left=clamp(t)*lengths.reduce((u,v)=>u+v,0);
  const out:Pt[]=[points[0]];
  for(let i=0;i<lengths.length;i++){
    const q=lengths[i]===0?1:Math.min(1,left/lengths[i]);
    out.push([mix(points[i][0],points[i+1][0],q),mix(points[i][1],points[i+1][1],q)]);
    if(left<=lengths[i])break;
    left-=lengths[i];
  }
  return out;
}
export function trace(g:Stage,points:Pt[],u:number,ink:string,a=1,width=3,tip=0){
  if(a<=0||u<=0)return;
  const drawn=walk(points,u);
  g.path(drawn,ink,width,a,true);
  if(tip){const [x,y]=drawn[drawn.length-1];g.dot(x,y,tip,ink,a,true);}
}
export function pulse(g:Stage,points:Pt[],u:number,color:string,size=7,a=1){
  if(u<=0||u>=1||a<=0)return;
  const p=walk(points,u);const [x,y]=p[p.length-1];
  g.dot(x,y,size,color,a,true);
}
export function curve(from:Pt, control:Pt, to:Pt):Pt[]{
  return Array.from({length:25},(_,i)=>{
    const t=i/24,k=1-t;return [k*k*from[0]+2*k*t*control[0]+t*t*to[0],k*k*from[1]+2*k*t*control[1]+t*t*to[1]];
  });
}
export function brace(g:Stage, x:number,y:number,w:number,color:string,a=1){
  g.path([[x,y-10],[x,y],[x+w*.5-8,y],[x+w*.5,y+7],[x+w*.5+8,y],[x+w,y],[x+w,y-10]],color,2,a);
}
export function good(g:Stage,x:number,y:number,a:number){
  trace(g,[[x-10,y],[x-3,y+8],[x+14,y-10]],a,P.green,a,4);
}
export function cross(g:Stage,x:number,y:number,r:number,a=1){
  g.line([x-r,y-r,x+r,y+r],P.coral,4,a);g.line([x-r,y+r,x+r,y-r],P.coral,4,a);
}
export function slot(g:Stage,box:Bounds,value:string|number,color:string,a=1,solid=false,size=34){
  if(a<=0)return;
  if(solid)g.data(box,color,a);else g.glass(box,color,a);
  const ink=solid&&(color===P.gold||color===P.lightCyan)?P.bg:P.white;
  const [x,y,w,h]=box;
  g.text(String(value),x+w/2,y+h/2,size,'number',{font:'math',color:ink,a});
}
// Shape, offset and stride select a storage element, not a second copy of its value.
export type View={rows:number;cols:number;sr:number;sc:number;offset:number};
export const X:View={rows:2,cols:3,sr:3,sc:1,offset:0};
export const Y:View={rows:3,cols:2,sr:1,sc:3,offset:0};
export const ROW:View={rows:1,cols:3,sr:3,sc:1,offset:0};
export const COL:View={rows:2,cols:1,sr:3,sc:1,offset:1};
export const RESHAPE:View={rows:3,cols:2,sr:2,sc:1,offset:0};
export const SIX=[1,2,3,4,5,6] as const;
export const idx=(v:View,r:number,c:number)=>v.offset+r*v.sr+c*v.sc;
export const rowOrder=(v:View)=>Array.from({length:v.rows*v.cols},(_,i)=>idx(v,Math.floor(i/v.cols),i%v.cols));
export type CellInk={color?:string;alpha?:number;solid?:boolean};
export function matrix(g:Stage,v:View,values:readonly number[],cx:number,cy:number,w:number,h:number,a=1,
  style:(index:number,r:number,c:number)=>CellInk=()=>({}),size=34){
  if(a<=0)return;
  const x=cx-v.cols*w/2,y=cy-v.rows*h/2;
  for(let r=0;r<v.rows;r++)for(let c=0;c<v.cols;c++){
    const k=idx(v,r,c),s=style(k,r,c);
    slot(g,[x+c*w,y+r*h,w,h],values[k],s.color??P.blue,a*(s.alpha??1),s.solid,size);
  }
}
// Many tiny elements, one body and shared dividers (16×32, 32×32 etc.).
export function lattice(g:Stage,box:Bounds,rows:number,cols:number,color:string,a=1){
  if(a<=0)return;
  const [x,y,w,h]=box;g.data(box,color,a);
  for(let i=1;i<cols;i++)g.line([x+w*i/cols,y,x+w*i/cols,y+h],P.white,1,.48*a);
  for(let i=1;i<rows;i++)g.line([x,y+h*i/rows,x+w,y+h*i/rows],P.white,1,.48*a);
}
