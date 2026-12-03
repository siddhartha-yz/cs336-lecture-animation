import {Clock, Stage, clamp, ease, mix, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type Ink = (typeof P)[keyof typeof P];
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;
export const ranks = [0, 1, 2, 3] as const;
export const batchInk = [P.cyan, P.gold, P.purple, P.green] as const;

export function appear(b: Clock, word: string, frames = 26, delay = -8) {
  return ease((b.frame - b.row.cues[word] - delay) / frames);
}

// Mechanical positions at spoken events. Ease between events on the same clock.
export function position(b: Clock, stops: readonly (readonly [string, number])[], initial = 0) {
  let frame = 0, value = initial;
  for (const [word, next] of stops) {
    const end = b.row.cues[word];
    if (b.frame < end) return mix(value, next, ease((b.frame - frame) / (end - frame)));
    frame = end;
    value = next;
  }
  return value;
}

export function label(g: Stage, value: string, x: number, y: number, size: number,
  color: Ink = P.white, alpha = 1, align: Text['align'] = 'center', font: Text['font'] = 'math') {
  g.text(value, x, y, size, font === 'mono' ? 'sample' : 'formula', {color, a: alpha, align, font});
}

export function term(g: Stage, zh: string, en: string, x: number, y: number, size: number,
  color: Ink = P.white, alpha = 1, align: Text['align'] = 'left') {
  g.text(g.bilingual ? zh + ' · ' + en : zh, x, y, size, 'anchor',
    {color, a: alpha, align, font: 'serif', rise: clamp(alpha * 4)});
}

export function bracket(g: Stage, left: number, right: number, y: number, tick: number, ink: Ink, alpha = 1) {
  g.path([[left, y + tick], [left, y], [right, y], [right, y + tick]], ink, 2.4, alpha, true);
}

export function fraction(g: Stage, top: string, bottom: string, x: number, y: number,
  width: number, size: number, color: Ink, alpha = 1) {
  label(g, top, x, y - size * .85, size, color, alpha);
  g.line([x - width / 2, y, x + width / 2, y], color, 2, alpha, false, true);
  label(g, bottom, x, y + size * .85, size, color, alpha);
}
