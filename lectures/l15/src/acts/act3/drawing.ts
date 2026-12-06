import {Clock, Stage, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
export type CaptionKey = readonly [cue: string, text: string];

export function on(b: Clock, cue: string, frames = 36) {
  return ease((b.frame - b.row.cues[cue]) / frames);
}

// Fade out before the next word, leaving each inscription on its own baseline.
export function anchors(g: Stage, b: Clock, list: readonly CaptionKey[]) {
  list.forEach(([cue, text], i) => {
    const end = i + 1 < list.length ? b.row.cues[list[i + 1][0]] : Infinity;
    const a = on(b, cue, 24) * ease((end - b.frame) / 24);
    g.text(text, 960, 118, 37, 'anchor', {a});
  });
}

export function ink(g: Stage, text: string, x: number, y: number, size = 30,
                    a = 1, color: string = P.white, align: 'left' | 'right' | 'center' = 'center') {
  g.text(text, x, y, size, 'formula', {a, color, align, font:'math'});
}

export function source(g: Stage, text: string, a = 1) {
  g.text(text, 1670, 844, 20, 'source', {align:'right', a});
}

export function tile(g: Stage, box: Bounds, text: string, color: string, a = 1, size = 32) {
  g.glass(box, color, a);
  ink(g, text, box[0] + box[2]/2, box[1] + box[3]/2, size, a);
}

export function curve(g: Stage, point: (t: number) => Point, t: number, color: string,
                      width = 4, a = 1, dashed = false) {
  if (t <= 0 || a <= 0) return;
  const points = Array.from({length: 49}, (_, i) => point(t * i / 48));
  g.path(points, color, width, a, true, dashed);
}

export function cubic(start: Point, c1: Point, c2: Point, end: Point) {
  return (t: number): Point => {
    const coord = (axis: 0 | 1) => mix(
      mix(mix(start[axis], c1[axis], t), mix(c1[axis], c2[axis], t), t),
      mix(mix(c1[axis], c2[axis], t), mix(c2[axis], end[axis], t), t), t);
    return [coord(0), coord(1)];
  };
}

export function bead(g: Stage, xy: Point, r: number, color: string, a = 1) {
  g.dot(...xy, r, color, a, true);
  g.dot(...xy, r * .40, P.white, a);
}
