import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;
export const on = (b: Clock, cue: string, frames = 36) => b.fade(cue, frames / 60);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

export function label(g: Stage, value: string, x: number, y: number, size: number,
    color: string = P.white, a = 1, role: TextRole = 'anchor') {
  g.text(value, x, y, size, role, {color, a, font: role === 'source' ? 'serif' : 'math'});
}

export function arc(cx: number, cy: number, r: number, from: number, to: number, n = 64): Point[] {
  return Array.from({length: n + 1}, (_, i) => {
    const theta = mix(from, to, i / n);
    return [cx + r * Math.cos(theta), cy + r * Math.sin(theta)];
  });
}

export function ring(g: Stage, x: number, y: number, r: number, color: string, a = 1, width = 2) {
  g.path(arc(x, y, r, 0, 2 * Math.PI), color, width, a, true);
}

export function bit(g: Stage, x: number, y: number, r: number, set: boolean, color: string, a = 1) {
  g.dot(x, y, r, set ? P.white : P.axis, a, true);
  g.dot(x, y, r - 1.5, set ? color : P.bg, a, true);
}

export function check(g: Stage, x: number, y: number, r: number, color: string, a = 1) {
  g.path([[x-r,y],[x-r/4,y+r*.7],[x+r,y-r*.85]], color, Math.max(1.8,r/3), a);
}

// Trace a physical connection from its source. The tip has constant speed around corners.
export function trace(g: Stage, points: Point[], t: number, color: string, width = 3, a = 1) {
  if (t <= 0) return;
  const lengths = points.slice(1).map(([x,y], i) => Math.hypot(x-points[i][0],y-points[i][1]));
  let distance = clamp(t) * lengths.reduce((acc, len) => acc + len, 0);
  const visible = [points[0]];
  for (const [i,len] of lengths.entries()) {
    if (len === 0) continue;
    const k = Math.min(distance / len, 1);
    visible.push([mix(points[i][0],points[i+1][0],k),mix(points[i][1],points[i+1][1],k)]);
    distance -= k * len;
    if (distance <= 0) break;
  }
  g.path(visible,color,width,a,true);
}

export const candidate = (s: number, bands: number, rows: number) =>
  -Math.expm1(bands * Math.log1p(-Math.pow(s, rows)));

export function graphPoint([x,y,w,h]: Bounds, s: number, p: number, start = 0): Point {
  return [x + w * (s-start)/(1-start), y + h*(1-p)];
}

export function axes(g: Stage, box: Bounds, start = 0) {
  const [x,y,w,h] = box;
  for (let i = 1; i <= 4; i++) {
    const u = i/4;
    g.line([x+w*u,y,x+w*u,y+h],P.axis,1,.34);
    g.line([x,y+h*u,x+w,y+h*u],P.axis,1,.34);
  }
  g.path([[x,y],[x,y+h],[x+w,y+h]],P.gloss,2.5,1,true);
  label(g,'P',x-28,y-39,24,P.gloss);
  label(g,'1',x-27,y,20,P.gloss);
  label(g,start === 0 ? '0' : start.toFixed(2),x,y+h+32,22,P.gloss);
  label(g,'1',x+w,y+h+32,22,P.gloss);
  label(g,'Jaccard  s',x+w/2,y+h+34,24,P.gloss);
}

export function curve(g: Stage, box: Bounds, fn: (s: number) => number,
    color: string, t = 1, a = 1, start = 0) {
  const points: Point[] = Array.from({length: 161}, (_, i) => {
    const s = mix(start,1,i*t/160);
    return graphPoint(box,s,fn(s),start);
  });
  g.path(points,color,4,a,true);
}

export function probe(g: Stage, box: Bounds, s: number, p: number, color: string, a: number, start = 0) {
  const [x,y] = graphPoint(box,s,p,start);
  g.path([[box[0],y],[x,y],[x,box[1]+box[3]]],color,2,a*.72,false,true);
  bit(g,x,y,8,true,color,a);
}
