import {Clock, Stage, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix};
export type Scene = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Align = 'left' | 'center' | 'right';

/** Tween from a signed word onset, or across the interval between two words. */
export function on(b: Clock, cue: string, frames = 28, delay = 0) {
  return ease((b.frame - b.row.cues[cue] - delay + 1) / frames);
}
export function between(b: Clock, from: string, to: string) {
  const start = b.row.cues[from];
  return ease((b.frame - start) / (b.row.cues[to] - start));
}
export function toTail(b: Clock, from: string) {
  return ease((b.frame-b.row.cues[from])/(b.tail-1-b.row.cues[from]));
}

export function type(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, color: string = P.white, align: Align = 'center', role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {font:'math', a, color, align});
}

/** Stack the two scripts separately so each uses its own face and baseline. */
export function term(g: Stage, zh: string, en: string, x: number, y: number,
    a = 1, align: Align = 'left', rise = 1) {
  if (g.bilingual) {
    g.text(zh, x, y, 35, 'anchor', {a, align, rise});
    g.text(en, x, y+56, 25, 'anchor', {font:'math', a, align, rise, color:P.lightCyan});
  } else {
    g.text(en, x, y, 32, 'anchor', {font:'math', a, align, rise});
  }
}

export function cell(g: Stage, box: Bounds, value: string, fill: string, size: number,
    a = 1, textAlpha = a, role: TextRole = 'sample') {
  g.glass(box, fill, a);
  type(g, value, box[0]+box[2]/2, box[1]+box[3]/2, size, textAlpha, P.white, 'center', role);
}

export function mass(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  if (w > 0 && h > 0) g.data([x, y, w, h], color, .86*a);
}

export function bracket(g: Stage, left: number, right: number, y: number, hook: number,
    a = 1, color: string = P.gold) {
  g.path([[left,y+hook], [left,y], [right,y], [right,y+hook]], color, 3, a, true);
}

/** Composite a whole instrument, including its text, at one visibility. */
export function layer(g: Stage, a: number, draw: () => void) {
  if (a <= 0) return;
  const first = g.items.length;
  draw();
  if (a < 1) for (let i=first; i<g.items.length; i++) g.items[i].a *= a;
}

export function trace(g: Stage, pointAt: (t: number) => Point, end: number,
    color: string, width: number, a = 1, dashed = false) {
  if (a <= 0 || end <= 0) return;
  const points: Point[] = Array.from({length:49}, (_, i) => pointAt(end*i/48));
  g.path(points, color, width, a, true, dashed);
}
