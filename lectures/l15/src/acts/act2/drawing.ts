import {Clock, Stage, ease} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
export type Curve = (t: number) => Point;

export function label(g: Stage, value: string, x: number, y: number, size = 30,
    a = 1, align: 'left'|'center'|'right' = 'center', color: string = P.white) {
  g.text(value, x, y, size, 'sample', {align, a, color, font: 'math'});
}

export function source(g: Stage, value: string, a: number) {
  g.text(value, 1670, 849, 21, 'source', {align:'right', font:'serif', a});
}

// Clear the previous caption before admitting the next pair of languages.
export function anchors(g: Stage, b: Clock, entries: [string, string][]) {
  entries.forEach(([cue, value], i) => {
    const next = entries[i + 1];
    const out = next ? ease((b.row.cues[next[0]] - b.frame) / 16) : 1;
    g.text(value, 960, 98, 36, 'anchor', {a:b.fade(cue, .34) * out});
  });
}

export function trace(g: Stage, curve: Curve, end: number, color: string, width = 4,
    a = 1, dashed = false) {
  if (end <= 0 || a <= 0) return;
  const points: Point[] = Array.from({length:65}, (_, i) => curve(end * i / 64));
  g.path(points, color, width, a, true, dashed);
}

export function axes(g: Stage, x: number, y: number, width: number, height: number) {
  g.line([x,y,x+width,y], P.white, 2, .85, true, true);
  g.line([x,y,x,y-height], P.white, 2, .85, true, true);
}
