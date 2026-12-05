// Coordinate system shared by the seven drawing surfaces. All sizes are in 1080p pixels.
import {Clock, Stage, mix} from './stage';
import {PALETTE as P} from './theme/palette';

export function label(g: Stage, anchor: string, quantity: string) {
  g.text(anchor, 270, 130, 43, 'anchor', {align:'left'});
  g.text(quantity, 1640, 132, 34, 'formula', {align:'right', color:P.gold});
}
export const focus = (b: Clock) => b.fade('focus', .7);
export const ink = (active: boolean, t: number) => active ? 1 : mix(.82,.20,t);
export type Bar = readonly [name:string, value:number, display:string, color:string];
// Common origin and scale: readers can compare lengths, including tiny nonzero values.
export function bars(g: Stage, b: Clock, data: readonly Bar[], active: number) {
  const max = Math.max(...data.map(d => d[1])), t = focus(b);
  data.forEach(([name,value,display,color], i) => {
    const y = 236 + 405*i/(data.length-1), a = ink(i===active,t);
    g.text(name, 466,y+25,30,'anchor',{align:'right'});
    g.line([500,y+51,1570,y+51],P.axis,1);
    if (value>0) g.data([500,y,1070*value/max,50],color,a);
    g.text(display, 1596,y+25,32,'number',{align:'left',color:i===active?P.gold:P.white});
  });
}
export type Lane = readonly [name:string, blocks:readonly string[], color:string];
// A row is one named tensor, link, resource or operator; cells denote discrete partitions, not durations.
export function lanes(g: Stage, b: Clock, data: readonly Lane[], active: number) {
  const t=focus(b);
  data.forEach(([name,blocks,color],i) => {
    const y = 230+390*i/(data.length-1), step=1152/blocks.length, a=ink(i===active,t);
    g.text(name,450,y+38,30,'anchor',{align:'right'});
    blocks.forEach((text,j) => {
      const x=490+j*step;
      g.glass([x,y,step-7,76],color,a);
      g.text(text,x+(step-7)/2,y+38,32,'formula',{a:mix(.72,1,a)});
    });
  });
}
export function cells(g: Stage, rows: number, cols: number, x: number, y: number,
    width: number, height: number, paint: (r:number,c:number)=>readonly [string,number]) {
  const dx=width/cols, dy=height/rows, gap=Math.min(8, dx/8, dy/8);
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) {
    const [color,alpha]=paint(r,c);
    g.data([x+c*dx,y+r*dy,dx-gap,dy-gap],color,alpha);
  }
}
