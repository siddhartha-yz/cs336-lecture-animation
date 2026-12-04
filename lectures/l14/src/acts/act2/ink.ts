import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;
type Align = 'left' | 'center' | 'right';

// Durations are the travel or exposure of a mark, in frames. Endpoints come from the word clock.
function wordFrame(b: Clock, cue: string) {
  const frame = b.row.cues[cue];
  if (frame === undefined) throw Error(b.row.id + ': missing word cue ' + cue);
  return frame;
}
export function since(b: Clock, cue: string, duration = 24, offset = 0) {
  return ease((b.frame - wordFrame(b, cue) - offset) / duration);
}
export function until(b: Clock, cue: string, duration = 20) {
  return 1 - since(b, cue, duration, -duration);
}
export function between(b: Clock, from: string, to: string) {
  const start = wordFrame(b, from);
  return ease((b.frame - start) / (wordFrame(b, to) - start));
}
export function numberOn(b: Clock, cue: string) {
  return since(b, cue, 12, -6);
}

export function ink(g: Stage, value: string, x: number, y: number, size: number,
  a = 1, color: string = P.white, align: Align = 'center', role: TextRole = 'anchor',
  font: 'math' | 'mono' = 'math') {
  g.text(value, x, y, size, role, {font, color, align, a});
}
export function term(g: Stage, zh: string, en: string, a: number) {
  g.text(g.bilingual ? zh + ' · ' + en : en, 216, 104, 45, 'anchor',
    {font: 'math', align: 'left', rise: a, a});
}
export function terms(g: Stage, b: Clock, from: [string, string], to: [string, string], cue: string) {
  term(g, ...from, b.intro() * until(b, cue));
  term(g, ...to, since(b, cue));
}
export function glass(g: Stage, box: Bounds, color: string, a = 1) {
  g.glass(box, color, .96 * a);
}
export function solid(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  if (w > 0 && h > 0) g.data([x, y, w, h], color, .86 * a);
}
export function cell(g: Stage, box: Bounds, name: string, color: string, a = 1, size = 35) {
  glass(g, box, color, a);
  ink(g, name, box[0] + box[2] / 2, box[1] + box[3] / 2, size, a);
}

export function layer(g: Stage, opacity: number, paint: () => void, textOpacity = 1) {
  if (opacity <= 0) return;
  const first = g.items.length;
  paint();
  if (opacity < 1 || textOpacity < 1) {
    for (let i = first; i < g.items.length; i++) {
      const mark = g.items[i];
      mark.a *= opacity * (mark.kind === 'text' ? textOpacity : 1);
    }
  }
}

// The gold lip sits in its own gutter underneath the word or sample being read.
export function head(g: Stage, x: number, y: number, a = 1, width = 38) {
  solid(g, x - width / 2, y, width, 5, P.gold, a);
  g.path([[x - 7, y + 15], [x, y + 8], [x + 7, y + 15]], P.gold, 2.5, a);
}
export function bracket(g: Stage, x: number, y: number, w: number, h: number, a = 1) {
  const lip = 17;
  g.path([[x + lip, y], [x, y], [x, y + h], [x + lip, y + h]], P.gold, 3, a, true);
  g.path([[x + w - lip, y], [x + w, y], [x + w, y + h], [x + w - lip, y + h]],
    P.gold, 3, a, true);
}

// Advance a single packet by arc length. It fades at the ports, including when parked.
export function packet(g: Stage, route: Point[], t: number, color: string, opacity = 1) {
  if (t <= 0 || t >= 1 || opacity <= 0) return;
  const lengths = route.slice(1).map(([x, y], i) => Math.hypot(x - route[i][0], y - route[i][1]));
  let distance = t * lengths.reduce((sum, v) => sum + v, 0);
  for (const [i, length] of lengths.entries()) {
    if (distance <= length && length > 0) {
      const u = distance / length;
      const a = opacity * ease(t / .08) * ease((1 - t) / .08);
      g.dot(mix(route[i][0], route[i + 1][0], u), mix(route[i][1], route[i + 1][1], u),
        7, color, a);
      return;
    }
    distance -= length;
  }
}
