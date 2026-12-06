// Coordinates are in the common 1920 × 1080 camera. The subtitle band starts at 900.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Scene = (g:Stage, b:Clock) => void;
export const enter = (b:Clock, key:string, duration=44) => b.fade(key,duration/60);

export function text(g:Stage, value:string, x:number, y:number, size:number,
    a=1, color:string=P.white, role:TextRole='sample', align:'left'|'center'|'right'='center'){
  g.text(value,x,y,size,role,{color,a,align,font:'math'});
}

export function anchor(g:Stage, value:string, x:number, y:number, size:number, a=1){
  text(g,value,x,y,size,a,P.white,'anchor');
}

export function glassLabel(g:Stage, box:Bounds, value:string, color:string, size:number, a=1){
  g.glass(box,color,a);
  text(g,value,box[0]+box[2]/2,box[1]+box[3]/2,size,a);
}

function pointOn(points:Point[], u:number):Point{
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  let d=clamp(u)*lengths.reduce((sum,len)=>sum+len,0);
  for(let i=0;i<lengths.length;i++){
    if(d<=lengths[i]){
      const t=lengths[i] ? d/lengths[i] : 0;
      return [mix(points[i][0],points[i+1][0],t),mix(points[i][1],points[i+1][1],t)];
    }
    d-=lengths[i];
  }
  return points[points.length-1];
}

// Packets taper into both sockets, including at the periodic wrap.
export function wire(g:Stage, points:Point[], color:string, frame:number,
    active:number, offset=0, period=168, idle=.34){
  g.path(points,color,2.6,mix(idle,1,active),true);
  const u=(frame/period+offset)%1;
  const a=ease(u/.08)*ease((1-u)/.08)*active;
  const p=pointOn(points,u);
  g.dot(...p,10,color,.22*a);
  g.dot(...p,5.5,color,a);
  g.dot(...p,2,P.white,a);
}

export function disk(g:Stage, x:number, y:number, r:number, color:string, a=1){
  g.dot(x,y,r+1.25,P.white,a,true);
  g.dot(x,y,r,color,a,true);
}

export function ring(g:Stage,x:number,y:number,rx:number,ry:number,color:string,a=1){
  const pts:Point[]=Array.from({length:81},(_,i)=>{
    const t=Math.PI*2*i/80;
    return [x+rx*Math.cos(t),y+ry*Math.sin(t)];
  });
  g.path(pts,color,3,a,true);
}

// A folded source sheet. Indents identify code without inventing file names or content.
export function sheet(g:Stage,x:number,y:number,w:number,h:number,color:string,a=1,variant=0){
  const fold=w*.21;
  g.path([[x,y],[x+w-fold,y],[x+w,y+fold],[x+w,y+h],[x,y+h],[x,y]],color,2.5,a,true);
  g.path([[x+w-fold,y],[x+w-fold,y+fold],[x+w,y+fold]],color,2,a);
  [0,1,2,3].forEach(i=>{
    const indent=(i+variant)%3===1 ? .25 : .13;
    const width=[.48,.36,.58,.42][(i+variant)%4]*w;
    g.data([x+w*indent,y+h*(.36+i*.14),width,h*.046],color,a);
  });
}

export function tower(g:Stage,cx:number,bottom:number,w:number,color:string,a=1){
  const pitch=Math.min(27,w*.19);
  for(let i=0;i<4;i++){
    const width=w*(1-i*.11);
    const y=bottom-i*pitch;
    g.data([cx-width/2,y-pitch*.64,width,pitch*.64],color,a);
    g.line([cx-width/2+12,y-pitch*.36,cx-width/2+26,y-pitch*.36],P.white,2,a);
  }
}
