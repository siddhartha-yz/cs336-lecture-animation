import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type {Bounds};
export type Point = [number, number];
export type Draw = (g: Stage, b: Clock) => void;

export const on = (b: Clock, cue: string, duration = 30, delay = 0) =>
  ease((b.frame - b.row.cues[cue] - delay) / duration);
export const span = (b: Clock, start: string, end: string) =>
  ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
export const retire = (b: Clock, at: string, frames = 22) => 1 - on(b, at, frames, -frames);

export function ink(g: Stage, value: string, x: number, y: number, size: number, a = 1,
    color: string = P.white, role: TextRole = 'anchor', align: 'left'|'center'|'right' = 'center') {
  g.text(value, x, y, size, role, {a, color, align, font: 'math'});
}

// A term belongs to the device underneath it. Give the two scripts their own baseline and face.
export function term(g: Stage, zh: string, en: string, x: number, y: number, a = 1,
    align: 'left'|'center'|'right' = 'left') {
  g.text(zh, x, y, 35, 'anchor', {a, align, rise: clamp(3*a), font: 'serif'});
  ink(g, en, x, y + 54, 25, a, P.lightCyan, 'anchor', align);
}

export function glass(g: Stage, box: Bounds, color: string, a = 1) {
  g.glass(box, color, .95*a);
}
export function tag(g: Stage, box: Bounds, value: string, color: string, a = 1, size = 36, textA = a) {
  glass(g, box, color, a);
  ink(g, value, box[0] + box[2]/2, box[1] + box[3]/2, size, textA);
}
export function chip(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.data([x-w/2, y-h/2, w, h], color, .86*a);
}
export function bracket(g: Stage, [x,y,w,h]: Bounds, a = 1, cap = 16) {
  g.path([[x+cap,y],[x,y],[x,y+h],[x+cap,y+h]], P.gold, 3, a, true);
  g.path([[x+w-cap,y],[x+w,y],[x+w,y+h],[x+w-cap,y+h]], P.gold, 3, a, true);
}
// A moving read head rides the margins. The slot through its middle stays open for type.
export function readHead(g: Stage, [x,y,w,h]: Bounds, a = 1) {
  for (const [edge,dir] of [[x,1],[x+w,-1]]) {
    g.path([[edge+dir*16,y],[edge,y],[edge,y+14]],P.gold,3,a,true);
    g.path([[edge+dir*16,y+h],[edge,y+h],[edge,y+h-14]],P.gold,3,a,true);
  }
}

// The shared join already carries the outgoing apparatus for 26 frames. Give a
// replacement label or wire its turn after the outgoing type has cleared.
export function enterNewMarks(g: Stage, b: Clock, first = 0) {
  if (b.frame>=45) return;
  const a = ease((b.frame-24)/21);
  for (let i=first;i<g.items.length;i++) g.items[i].a *= a;
}

// Parameterize by distance, so packets and the ends of drawn wires agree even at bends.
export function route(points: Point[]) {
  const distance = [0];
  for (let i=1; i<points.length; i++) {
    distance.push(distance[i-1]+Math.hypot(points[i][0]-points[i-1][0], points[i][1]-points[i-1][1]));
  }
  function segment(u: number) {
    const d = clamp(u)*distance[distance.length-1];
    let i = 1;
    while (i<points.length-1 && distance[i]<d) i++;
    const t = (d-distance[i-1])/(distance[i]-distance[i-1] || 1);
    const p: Point = [mix(points[i-1][0],points[i][0],t), mix(points[i-1][1],points[i][1],t)];
    return {i,p};
  }
  return {
    points,
    at: (u: number) => segment(u).p,
    trace(g: Stage, u: number, color: string, width = 2.5, a = 1) {
      if (u<=0 || a<=0) return;
      const {i,p} = segment(u);
      g.path([...points.slice(0,i),p], color, width, a, true);
    },
  };
}
export function curve(p: Point, p1: Point, p2: Point, q: Point) {
  return route(Array.from({length:33}, (_,i): Point => {
    const t=i/32, s=1-t;
    return [s**3*p[0]+3*s*s*t*p1[0]+3*s*t*t*p2[0]+t**3*q[0],
      s**3*p[1]+3*s*s*t*p1[1]+3*s*t*t*p2[1]+t**3*q[1]];
  }));
}
export function packet(g: Stage, wire: ReturnType<typeof route>, u: number, color: string, a = 1, size = 12) {
  const visible = a*ease(u/.07)*ease((1-u)/.07);
  if (visible<=0) return;
  chip(g, ...wire.at(u), size, size, color, visible);
}
