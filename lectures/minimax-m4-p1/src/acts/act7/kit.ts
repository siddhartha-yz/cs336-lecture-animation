import {Stage, Clock, P, ink, on, at, ease, mix, packet, trace, arc, cycle, type XY} from '../act1/kit';
export {Stage, Clock, P, ink, on, at, ease, mix, packet, trace, arc, cycle};
export type {XY};
export type Scene = (g: Stage, b: Clock) => void;

export function heading(g: Stage, en: string, zh: string, a: number) {
  ink(g, en, 200, 117, 49, a, P.white, 'left');
  ink(g, zh, 202, 180, 27, a, P.gloss, 'left');
}

export function stroke(g: Stage, pts: XY[], t: number, color: string, width=4, a=1) {
  g.path(trace(pts, t), color, width, a, true);
}

export function curve(fn: (u: number) => XY, samples=40): XY[] {
  return Array.from({length:samples+1}, (_, i) => fn(i/samples));
}

// A short bilingual legend outside the measured geometry.
export function legend(g: Stage, x: number, y: number, en: string, zh: string, a: number, color: string) {
  ink(g, en, x, y, 30, a, color);
  ink(g, zh, x, y+48, 24, a, P.gloss);
}

export function block(g: Stage, x: number, y: number, w: number, h: number,
    label: string, color: string, a: number, size=27) {
  g.glass([x,y,w,h],color,a);
  ink(g,label,x+w/2,y+h/2,size,a);
}

// Normalized travel from one narrated event to the next.
export function span(b: Clock, from: string, to: string) {
  return ease((b.frame-at(b,from))/(at(b,to)-at(b,from)));
}
