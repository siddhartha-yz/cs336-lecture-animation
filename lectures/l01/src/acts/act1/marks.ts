import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

export function label(g: Stage, value: string, x: number, y: number, size = 30,
  color: string = P.white, a = 1, align: Align = 'left', role: TextRole = 'anchor', rise = 1) {
  g.text(value, x, y, size, role, {color, a, align, font: 'math', rise});
}
export function code(g: Stage, value: string, x: number, y: number, size = 24, a = 1, color: string = P.white) {
  g.text(value, x, y, size, 'sample', {color, a, align: 'left', font: 'mono'});
}
export function source(g: Stage, value: string, x: number, y: number, a = 1, color: string = P.white) {
  g.text(value, x, y, 21, 'source', {color, a, align: 'right', font: 'serif'});
}
export function glass(g: Stage, box: Bounds, color: string, a = 1, fill = .34) {
  if (a <= 0) return;
  // The stock glass mark multiplies its fill alpha by .38. Keep its rim independent.
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: a * fill / .38, material: 'glass', main: true});
  g.rect(box, color, 2, a, true);
}
export const phase = (b: Clock, name: string, frames = 27) => b.fade(name, frames / 60);
export const leaving = (b: Clock, name: string, frames = 22) => 1-ease((b.frame-b.row.cues[name]+frames)/frames);
export const span = (b: Clock, a: string, z: string) => ease((b.frame - b.row.cues[a]) / (b.row.cues[z] - b.row.cues[a]));
export const head = (g: Stage, v: string, a = 1) => label(g, v, 230, 104, 40, P.white, a);
export const railY = 718;
export function rail(g: Stage, y = railY, a = 1) {
  g.line([230, y, 1690, y], P.axis, 2, a, true, true);
}
// Reveal a polyline by traversed length so elbows, forks and short segments do
// not change the speed of a signal. No wall clock or random state.
export function trace(g: Stage, pts: Point[], p: number, color: string, width = 3, a = 1, tip = 0, main = true) {
  if (p <= 0 || a <= 0 || pts.length < 2) return;
  const lengths = pts.slice(1).map(([x,y],i) => Math.hypot(x-pts[i][0], y-pts[i][1]));
  let left = clamp(p) * lengths.reduce((u,v) => u+v, 0);
  const drawn: Point[] = [pts[0]];
  for (let i = 0; i < lengths.length; i++) {
    const q = lengths[i] ? Math.min(1, left/lengths[i]) : 1;
    drawn.push([mix(pts[i][0],pts[i+1][0],q),mix(pts[i][1],pts[i+1][1],q)]);
    left -= lengths[i]; if (left <= 0) break;
  }
  g.path(drawn, color, width, a, main);
  const [x,y] = drawn[drawn.length-1]; if (tip) g.dot(x,y,tip,color,a,main);
}
export function grid(g: Stage, x: number, y: number, cols: number, rows: number, w: number, h: number,
  color: string, a = 1, lit = 1) {
  if (a <= 0) return;
  const sx=w/cols, sy=h/rows;
  // One filled data body and shared white dividers, not two overdrawn borders per cell.
  const n = Math.round(clamp(lit)*cols*rows);
  const full = Math.floor(n/cols), rem = n%cols;
  if (full) {
    g.data([x,y,w,sy*full],color,a);
    for(let i=1;i<cols;i++) g.line([x+i*sx,y,x+i*sx,y+sy*full],P.white,1,a);
    for(let j=1;j<full;j++) g.line([x,y+j*sy,x+w,y+j*sy],P.white,1,a);
  }
  if (rem) {
    const top=y+full*sy;
    g.data([x,top,rem*sx,sy],color,a);
    for(let i=1;i<rem;i++) g.line([x+i*sx,top,x+i*sx,top+sy],P.white,1,a);
  }
}
