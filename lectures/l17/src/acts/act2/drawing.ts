import {mix, Stage, type Clock} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];

export function heading(g: Stage, value: string, detail: string, ink: string) {
  g.line([202, 104, 202, 151], ink, 5);
  g.text(value, 228, 127, 38, 'anchor', {align:'left'});
  g.text(detail, 1710, 128, 27, 'formula', {align:'right', color:P.white});
}

export function note(g: Stage, value: string, x: number, y: number, a=1, size=26) {
  g.text(value, x, y, size, 'anchor', {a});
}

export function math(g: Stage, value: string, x: number, y: number, size=34, a=1, color: string=P.white) {
  g.text(value, x, y, size, 'formula', {a, color, font:'math'});
}

export function vector(g: Stage, x: number, y: number, w: number, h: number, ink: string, a=1) {
  const profile=[.35,.81,.59,.94,.47,.69,.28,.55];
  profile.forEach((v,i)=>g.data([x+i*w/8,y+(1-v)*h,w/8-3,h*v],ink,a));
}

export function bezier(p:Point, q:Point, r:Point, s:Point, t:number): Point {
  const v=1-t;
  return [v**3*p[0]+3*v*v*t*q[0]+3*v*t*t*r[0]+t**3*s[0],
          v**3*p[1]+3*v*v*t*q[1]+3*v*t*t*r[1]+t**3*s[1]];
}

export function thread(g:Stage, p:Point,q:Point,r:Point,s:Point, color:string, a:number, progress=1, width=2) {
  const pts=Array.from({length:25},(_,i)=>bezier(p,q,r,s,progress*i/24));
  g.path(pts,color,width,a,true);
}

// A hound in profile. The same drawing can be clipped into movable image patches.
const contours:Point[][]=[
  [[7,39],[9,46],[14,50],[22,48],[32,43],[47,44],[56,42],[61,36],[65,28],[70,25],[78,26],[83,30],[85,34],[94,36],[95,39],[91,43],[82,44],[78,46],[76,55],[73,61],[72,77],[78,80],[77,82],[68,82],[65,63],[60,63],[57,72],[58,80],[53,80],[50,64],[38,64],[31,63],[25,68],[19,77],[23,80],[23,82],[13,82],[14,74],[20,62],[19,57],[12,55],[7,50],[5,44],[7,39]],
  [[63,35],[67,32],[74,33],[76,39],[73,48],[69,51],[65,48],[63,42],[63,35]],
  [[59,53],[62,58],[70,60],[74,58]], [[26,48],[34,47],[42,49],[47,48]],
  [[28,64],[28,71],[33,77],[38,78]], [[81,36],[83,36]], [[91,37],[94,38]]
];

export function hound(g:Stage, x:number, y:number, size:number, a=1) {
  for(const pts of contours) {
    g.path(pts.map(([u,v])=>[x+size*u/100,y+size*v/100]),P.white,Math.max(1.7,size*.014),a);
  }
}

// Liang–Barsky clipping retains stroke continuity when individual tiles separate.
function crop(p:Point,q:Point,l:number,t:number,r:number,b:number):Point[] {
  let lo=0, hi=1;
  const dx=q[0]-p[0],dy=q[1]-p[1];
  for(const [v,d] of [[-dx,p[0]-l],[dx,r-p[0]],[-dy,p[1]-t],[dy,b-p[1]]]) {
    if(v===0) { if(d<0) return []; }
    else if(v<0) lo=Math.max(lo,d/v);
    else hi=Math.min(hi,d/v);
  }
  return lo>=hi?[]:[[p[0]+lo*dx,p[1]+lo*dy],[p[0]+hi*dx,p[1]+hi*dy]];
}
const tiles=Array.from({length:9},(_,i)=>{
  const l=(i%3)*100/3,t=Math.trunc(i/3)*100/3;
  const paths:Point[][]=[];
  for(const contour of contours) for(let j=1;j<contour.length;j++){
    const segment=crop(contour[j-1],contour[j],l,t,l+100/3,t+100/3);
    if(segment.length)paths.push(segment.map(([x,y])=>[(x-l)*.03,(y-t)*.03]));
  }
  return paths;
});
export function patch(g:Stage,i:number,x:number,y:number,size:number,a:number,edges:number) {
  g.glass([x,y,size,size],P.blue,.56*a);
  g.rect([x,y,size,size],P.cyan,2,edges*a,true);
  for(const segment of tiles[i])g.path(segment.map(([u,v])=>[x+size*u,y+size*v]),P.white,Math.max(1.6,size*.037),a);
}

export function lattice(g:Stage,x:number,y:number,size:number,n:number,color:string,a=1) {
  g.rect([x,y,size,size],color,2,a,true);
  for(let i=1;i<n;i++){
    const d=i*size/n;
    g.line([x+d,y,x+d,y+size],color,1.25,a);
    g.line([x,y+d,x+size,y+d],color,1.25,a);
  }
}
