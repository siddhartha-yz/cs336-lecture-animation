import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Align = 'left' | 'center' | 'right';

export const on = (b: Clock, cue: string, frames = 26) => b.fade(cue, frames / 60);
export const off = (b: Clock, cue: string, frames = 20) =>
  1 - ease((b.frame - b.row.cues[cue] + frames) / frames);
export const travel = (b: Clock, a: string, z: string) =>
  ease((b.frame - b.row.cues[a]) / (b.row.cues[z] - b.row.cues[a]));

// Screen ink and its support share an envelope, but stay independent during a resize.
export function mono(g: Stage, s: string, x: number, y: number, size = 30, a = 1,
    align: Align = 'left', color: string = P.white) {
  g.text(s, x, y, size, 'sample', {font:'mono', align, a, color});
}
export function math(g: Stage, s: string, x: number, y: number, size = 38, a = 1,
    color: string = P.white, align: Align = 'left') {
  g.text(s, x, y, size, 'formula', {font:'math', align, a, color});
}
export function term(g: Stage, zh: string, en: string, x: number, y: number, a = 1) {
  if (g.bilingual) {
    g.text(zh, x, y, 36, 'anchor', {align:'left', a, rise:a});
    x += 36 * zh.length + 25;
    en = '·  ' + en;
  }
  g.text(en, x, y, 33, 'anchor', {font:'math', align:'left', a, color:P.lightCyan});
}
export function cell(g: Stage, box: Bounds, text: string, color: string, a = 1, size = 29) {
  g.glass(box, color, a);
  mono(g, text, box[0] + box[2]/2, box[1] + box[3]/2, size, a, 'center');
}
export function nib(g: Stage, x: number, y: number, a = 1) {
  g.data([x-5, y-12, 10, 24], P.gold, .86*a);
}
export function bracket(g: Stage, x: number, end: number, y: number, depth: number,
    a = 1, color: string = P.gold) {
  g.path([[x,y+depth],[x,y],[end,y],[end,y+depth]],color,3,a,true);
}

// Parameterize by actual travelled length so the pen keeps moving through elbows.
export function trace(g: Stage, points: Point[], progress: number, color: string,
    a = 1, width = 3): Point {
  const lengths = points.slice(1).map(([x,y],i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let d = clamp(progress) * lengths.reduce((sum,len) => sum+len,0);
  const visible: Point[] = [points[0]];
  for (const [i,length] of lengths.entries()) {
    const [x,y] = points[i], [X,Y] = points[i+1];
    if (d < length) {
      visible.push([mix(x,X,d/length),mix(y,Y,d/length)]);
      break;
    }
    visible.push([X,Y]);
    d -= length;
  }
  g.path(visible,color,width,a,true);
  return visible[visible.length-1];
}
