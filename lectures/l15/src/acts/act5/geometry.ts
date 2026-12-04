import {ease, mix, type Clock, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, ease, mix};
export type {Clock, Stage};
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;

export function caption(g: Stage, text: string, x: number, y: number, size = 28,
    a = 1, align: 'left' | 'center' | 'right' = 'center', color: string = P.white) {
  g.text(text, x, y, size, 'anchor', {a, align, color});
}

export function number(g: Stage, text: string, x: number, y: number, size = 32,
    a = 1, color: string = P.white) {
  g.text(text, x, y, size, 'number', {font: 'math', a, color});
}

// The next spoken anchor takes over the same line after the previous ink clears.
export function headings(g: Stage, b: Clock, entries: [string, string][]) {
  entries.forEach(([cue, title], i) => {
    const start = b.row.cues[cue];
    const end = i + 1 < entries.length ? b.row.cues[entries[i + 1][0]] : Infinity;
    const a = ease((b.frame - start) / 25) * ease((end - b.frame) / 22);
    caption(g, title, 228, 112, 42, a, 'left');
  });
}

export function ring(g: Stage, x: number, y: number, rx: number, ry: number,
    color: string, width = 2, a = 1) {
  const pts: Point[] = Array.from({length: 65}, (_, i) => {
    const t = i * Math.PI / 32;
    return [x + rx * Math.cos(t), y + ry * Math.sin(t)];
  });
  g.path(pts, color, width, a, true);
}

export function node(g: Stage, x: number, y: number, r: number, color: string, a = 1) {
  g.dot(x, y, r, P.white, a, true);
  g.dot(x, y, r - 1.3, color, a, true);
}

export function person(g: Stage, x: number, y: number, color: string, a = 1) {
  ring(g, x, y, 24, 24, color, 2, a);
  g.dot(x, y - 6, 6, color, a);
  g.path([[x-13,y+10],[x-9,y+4],[x+9,y+4],[x+13,y+10]], color, 3, a);
}

export function tick(g: Stage, x: number, y: number, color: string, a: number, scale = 1) {
  g.path([[x-10*scale,y],[x-3*scale,y+7*scale],[x+12*scale,y-9*scale]], color, 3.5, a);
}

export function boxText(g: Stage, x: number, y: number, w: number, h: number,
    text: string, color: string, size = 28, a = 1) {
  g.glass([x,y,w,h], color, a);
  caption(g, text, x+w/2, y+h/2, size, a);
}
