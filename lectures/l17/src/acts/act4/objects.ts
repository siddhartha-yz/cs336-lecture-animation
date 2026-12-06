import {Clock, Stage, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;

export function on(b: Clock, cue: string, frames = 48) {
  return b.fade(cue, frames / 60);
}

export function anchor(g: Stage, x: number, y: number, value: string, a = 1, size = 27) {
  g.text(value, x, y, size, 'anchor', {a});
}

export function math(g: Stage, x: number, y: number, value: string, size = 32, a = 1, color: string = P.white) {
  g.text(value, x, y, size, 'formula', {font: 'math', a, color});
}

// A moving bead follows arclength, including the corners of a wire.
export function wire(g: Stage, points: Point[], color: string, progress: number, a = 1) {
  g.path(points, color, 2, a * .66, true);
  const lengths = points.slice(1).map(([x,y],i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let distance = progress * lengths.reduce((sum,n) => sum+n, 0);
  for (const [i,len] of lengths.entries()) {
    if (distance <= len || i === lengths.length-1) {
      const t = len ? distance/len : 0;
      g.dot(mix(points[i][0],points[i+1][0],t),mix(points[i][1],points[i+1][1],t),
        6, color, a * Math.sin(Math.PI * progress), true);
      break;
    }
    distance -= len;
  }
}

export function lattice(g: Stage, box: Bounds, nx: number, ny: number, color: string, a = 1) {
  const [x,y,w,h] = box;
  g.rect(box, color, 2, a, true);
  for (let c=1;c<nx;c++) g.line([x+w*c/nx,y,x+w*c/nx,y+h],color,1,a*.75);
  for (let r=1;r<ny;r++) g.line([x,y+h*r/ny,x+w,y+h*r/ny],color,1,a*.75);
}

// The same horizon and moving sun identify a still, a pair, and successive exposures.
export function exposure(g: Stage, box: Bounds, phase: number, a=1, color: string=P.cyan) {
  const [x,y,w,h]=box;
  const contour=(points:Point[], ink:string, weight:number, alpha:number) =>
    g.path(points.map(([u,v])=>[x+u*w,y+v*h]),ink,weight,alpha,true);
  g.glass(box,color,a*.84);
  contour([[.06,.71],[.24,.47],[.34,.61],[.54,.29],[.73,.60],[.82,.46],[.94,.63]],P.lightCyan,2.4,a);
  contour([[.06,.84],[.26,.66],[.42,.76],[.64,.54],[.80,.70],[.94,.62]],P.white,2.2,a);
  g.dot(x+w*(.18+.61*phase),y+h*(.30-.12*Math.sin(phase*Math.PI)),Math.min(w,h)*.065,P.gold,a,true);
}

type Stroke = {from:Point;to:Point;color:string;weight:number};
const print: Stroke[]=[];
function stroke(from:Point,to:Point,color:string=P.white,weight=.005) {
  print.push({from,to,color,weight});
}
// Typeset once in page coordinates so adjacent crops really reconstruct the same page.
stroke([.09,.08],[.78,.08],P.white,.020);
stroke([.09,.13],[.53,.13],P.lightCyan,.010);
stroke([.09,.18],[.91,.18],P.gloss,.004);
for (let col=0;col<2;col++) {
  const x=.09+.445*col;
  for (let r=0;r<23;r++) {
    const y=.225+.031*r;
    if ((col===0 && r>=6 && r<=14) || (col===1 && r>=13 && r<=17)) continue;
    const width=.35-(r%5===4?.10:.016*(r%3));
    stroke([x,y],[x+width,y],P.gloss,.006);
  }
}
stroke([.11,.61],[.11,.42],P.gloss);
stroke([.11,.61],[.43,.61],P.gloss);
const trace:Point[]=[[.12,.58],[.18,.55],[.22,.56],[.28,.49],[.32,.51],[.40,.43]];
trace.slice(1).forEach((p,i)=>stroke(trace[i],p,P.cyan,.010));
const jShape:Point[]=[[.59,.64],[.70,.64],[.681,.64],[.681,.716],[.677,.738],[.662,.752],[.637,.758],[.612,.754],[.596,.741],[.594,.728]];
const iShape:Point[]=[[.77,.64],[.855,.64],[.813,.64],[.813,.755],[.768,.755],[.856,.755]];
for (const letter of [jShape,iShape]) letter.slice(1).forEach((p,i)=>stroke(letter[i],p,P.white,.012));

export function page(g:Stage, box:Bounds, uv:Bounds=[0,0,1,1], a=1, border:string=P.cyan) {
  const [x,y,w,h]=box, [u,v,du,dv]=uv;
  g.rect(box,border,2,a,true);
  for (const {from:[sx,sy],to:[ex,ey],color,weight} of print) {
    let lo=0, hi=1;
    // Clip the manuscript strokes in source space, before expanding the selected region.
    for (const [origin,delta,min,max] of [[sx,ex-sx,u,u+du],[sy,ey-sy,v,v+dv]]) {
      if (!delta) { if (origin<min || origin>max) hi=-1; continue; }
      const l=(min-origin)/delta, r=(max-origin)/delta;
      lo=Math.max(lo,Math.min(l,r)); hi=Math.min(hi,Math.max(l,r));
    }
    if (hi<=lo) continue;
    const px=(t:number)=>x+w*(mix(sx,ex,t)-u)/du;
    const py=(t:number)=>y+h*(mix(sy,ey,t)-v)/dv;
    g.line([px(lo),py(lo),px(hi),py(hi)],color,Math.min(12,Math.max(1,weight*w/du)),a);
  }
}
export const letterCrop: Bounds=[.55,.595,.345,.21];

export function ring(g:Stage,x:number,y:number,r:number,color:string,a=1,fraction=1,width=3) {
  const points:Point[]=Array.from({length:49},(_,i)=>{
    const t=i/48*Math.PI*2*fraction-Math.PI/2;
    return [x+r*Math.cos(t),y+r*Math.sin(t)];
  });
  g.path(points,color,width,a,true);
}

export function progressBetween(b:Clock,from:string,to:string) {
  return ease((b.frame-b.row.cues[from])/(b.row.cues[to]-b.row.cues[from]));
}
