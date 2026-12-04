import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Point = [number, number];
type Anchor = readonly [cue: string, chinese: string, english: string];
export type Painter = (g: Stage, b: Clock) => void;

export function between(b: Clock, first: string, last: string): number {
  return ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
}

export function anchors(g: Stage, b: Clock, entries: readonly Anchor[]) {
  entries.forEach(([cue, chinese, english], i) => {
    const next = entries[i + 1];
    // The old inscription has cleared the line before the new word is spoken.
    const leave = next ? ease((b.row.cues[next[0]] - b.frame) / 22) : 1;
    const a = b.fade(cue, .42) * leave;
    g.text(g.bilingual ? chinese + ' · ' + english : chinese, 960, 88, 36, 'anchor', {a});
  });
}

export function label(g: Stage, value: string, x: number, y: number, size = 28, a = 1,
    align: 'left' | 'right' | 'center' = 'center') {
  g.text(value, x, y, size, 'sample', {align, a, font: /\p{Script=Han}/u.test(value) ? 'serif' : 'math'});
}

export function number(g: Stage, value: string, x: number, y: number, size: number, a = 1) {
  g.text(value, x, y, size, 'number', {a, font: 'math'});
}

// A caliper lies outside the object it measures. Positive depth opens upwards.
export function bracket(g: Stage, x0: number, x1: number, y: number, a = 1, depth = 13) {
  g.path([[x0,y-depth], [x0,y], [x1,y], [x1,y-depth]], P.gold, 2.5, a, true);
}

// The creased corner and the text strokes form a single movable printed leaf.
export function folio(g: Stage, x: number, y: number, w: number, h: number,
    lengths: readonly number[], color: string, a = 1) {
  const fold = Math.min(.22*w, .21*h);
  g.path([[x,y], [x+w-fold,y], [x+w,y+fold], [x+w,y+h], [x,y+h], [x,y]], color, 2, a, true);
  g.path([[x+w-fold,y], [x+w-fold,y+fold], [x+w,y+fold]], color, 1.5, a);
  lengths.forEach((length,i) => {
    const lineY = y+h*(.33 + .46*i/Math.max(1,lengths.length-1));
    g.line([x+.16*w,lineY,x+w*(.16+.65*length),lineY], color, 2.6, a);
  });
}

export function cubic(p: Point, a: Point, b: Point, q: Point, steps = 24): Point[] {
  return Array.from({length: steps+1}, (_,i) => {
    const t = i/steps, s = 1-t;
    return [s*s*s*p[0]+3*s*s*t*a[0]+3*s*t*t*b[0]+t*t*t*q[0],
            s*s*s*p[1]+3*s*s*t*a[1]+3*s*t*t*b[1]+t*t*t*q[1]];
  });
}

// Use distance along the wire so turns do not change the speed of a signal.
function partialPath(points: readonly Point[], t: number): Point[] {
  const lengths = points.slice(1).map(([x,y],i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let remaining = clamp(t)*lengths.reduce((sum,n) => sum+n, 0);
  const out: Point[] = [points[0]];
  for (const [i,len] of lengths.entries()) {
    if (remaining < len) {
      const u = remaining/len;
      out.push([mix(points[i][0],points[i+1][0],u), mix(points[i][1],points[i+1][1],u)]);
      break;
    }
    out.push(points[i+1]);
    remaining -= len;
  }
  return out;
}

export function trace(g: Stage, points: Point[], t: number, color: string, st = 3, a = 1) {
  if (t > 0) g.path(t >= 1 ? points : partialPath(points,t), color, st, a, true);
}

export function signal(g: Stage, points: Point[], t: number, color: string, a = 1) {
  if (t <= 0 || t >= 1) return;
  const path = partialPath(points,t);
  const [x,y] = path[path.length-1];
  const ink = a * ease(t/.09) * ease((1-t)/.09);
  g.dot(x,y,10,color,.18*ink);
  g.dot(x,y,4,color,ink);
}
