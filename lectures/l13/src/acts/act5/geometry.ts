import {Clock, Stage, clamp, ease, mix, type Text, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Ink = typeof P[keyof typeof P];

export const on = (b: Clock, cue: string, frames = 30) => b.fade(cue, frames / 60);
export const before = (b: Clock, cue: string, frames = 20) =>
  ease((b.row.cues[cue] - b.frame) / frames);
export const between = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));

type LetterStyle = Partial<Pick<Text, 'align' | 'font' | 'weight'>> & {color?: Ink; role?: TextRole};
export function type(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, {align = 'center', font = 'math', color = P.white, role = 'sample', weight = 400}: LetterStyle = {}) {
  g.text(value, x, y, size, role, {a: clamp(a), align, font, color, weight});
}

export function anchors(g: Stage, b: Clock, phrases: readonly (readonly [string, string])[], y = 113) {
  phrases.forEach(([cue, text], i) => {
    const next = phrases[i + 1];
    const a = on(b, cue, 24) * (next ? before(b, next[0]) : 1);
    type(g, text, 960, y, 35, a, {role: 'anchor'});
  });
}

export function credit(g: Stage, text: string, a = 1) {
  type(g, text, 1670, 850, 20, a, {align: 'right', font: 'serif', role: 'source'});
}

/** An open measuring jaw. Its ends always enclose the same unit on a given scale. */
export function bracket(g: Stage, left: number, right: number, y: number, a = 1) {
  g.path([[left, y - 13], [left, y], [right, y], [right, y - 13]], P.gold, 2.6, a, true);
}

export function cubic(start: Point, c1: Point, c2: Point, end: Point): Point[] {
  return Array.from({length: 21}, (_, i) => {
    const t = i / 20, s = 1 - t;
    return [s*s*s*start[0] + 3*s*s*t*c1[0] + 3*s*t*t*c2[0] + t*t*t*end[0],
      s*s*s*start[1] + 3*s*s*t*c1[1] + 3*s*t*t*c2[1] + t*t*t*end[1]];
  });
}

/** Draw a partial wire by length. The signal travels continuously through each elbow. */
export function trace(g: Stage, points: Point[], u: number, color: Ink, a = 1, width = 3) {
  if (u <= 0 || a <= 0) return;
  if (u >= 1) {
    g.path(points, color, width, a, true);
    return;
  }
  const lengths = points.slice(1).map(([x,y], i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let remaining = u * lengths.reduce((sum, length) => sum + length, 0);
  const prefix: Point[] = [points[0]];
  for (let i = 0; i < lengths.length; i++) {
    const next = points[i+1];
    if (remaining <= lengths[i] && lengths[i] > 0) {
      const t = remaining / lengths[i];
      prefix.push([mix(points[i][0], next[0], t), mix(points[i][1], next[1], t)]);
      break;
    }
    prefix.push(next);
    remaining -= lengths[i];
  }
  const [x,y] = prefix[prefix.length-1];
  g.path(prefix, color, width, a * ease(u*7), true);
  g.dot(x, y, 6, color, a*Math.sin(Math.PI*u), true);
}

export function envelope(g: Stage, x: number, y: number, w: number, h: number, color: Ink, a: number) {
  g.glass([x, y, w, h], color, a);
  g.path([[x,y], [x+w/2,y+h*.59], [x+w,y]], color, 2, a, true);
  g.line([x,y+h,x+w*.34,y+h*.44], color, 1.3, a);
  g.line([x+w,y+h,x+w*.66,y+h*.44], color, 1.3, a);
}

export function lock(g: Stage, x: number, y: number, s: number, color: Ink, a: number) {
  const arch = cubic([x-11*s,y], [x-12*s,y-27*s], [x+12*s,y-27*s], [x+11*s,y]);
  g.path(arch, color, 2.8*s, a, true);
  g.glass([x-18*s,y,36*s,26*s], color, a);
  g.line([x,y+8*s,x,y+17*s], color, 2*s, a);
}

/** A cut-corner manuscript with a folded leaf; the interior is free for the specimen. */
export function leaf(g: Stage, x: number, y: number, w: number, h: number, color: Ink, a: number) {
  const fold = Math.min(29, w*.18, h*.22);
  g.path([[x,y],[x+w-fold,y],[x+w,y+fold],[x+w,y+h],[x,y+h],[x,y]], color, 2.4, a, true);
  g.path([[x+w-fold,y],[x+w-fold,y+fold],[x+w,y+fold]], color, 1.7, a, true);
}
