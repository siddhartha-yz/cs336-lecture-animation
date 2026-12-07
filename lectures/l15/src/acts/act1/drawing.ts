import {Clock, Stage, clamp, ease, mix, type Bounds, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type {Bounds, Point};
export type Painter = (g: Stage, clock: Clock) => void;

// Smoothly interpolate between two named word onsets in cut.json.
export function travel(b: Clock, from: string, to: string): number {
  const cues = b.row.cues;
  const span = Math.max(1, cues[to] - cues[from]);
  return ease((b.frame - cues[from]) / span);
}

// Smooth fade-out ending at a named cue (over `seconds` before the cue).
export function fadeOutBefore(b: Clock, cue: string, seconds = 0.45): number {
  const f = b.row.cues[cue];
  return ease((f - b.frame) / (seconds * 60));
}

// Smooth cross-fade weight starting at cue: returns [outgoing, incoming].
export function crossfade(b: Clock, cue: string, seconds = 0.5): readonly [number, number] {
  const inc = b.fade(cue, seconds);
  return [1 - inc, inc];
}

export function label(
  g: Stage,
  value: string,
  x: number,
  y: number,
  size = 28,
  a = 1,
  align: 'left' | 'center' | 'right' = 'center',
  color: string = P.white,
  weight: 400 | 700 = 400,
) {
  g.text(value, x, y, size, 'anchor', {font: 'serif', color, a, align, weight});
}

export function mathLabel(
  g: Stage,
  value: string,
  x: number,
  y: number,
  size = 28,
  a = 1,
  align: 'left' | 'center' | 'right' = 'center',
  color: string = P.white,
) {
  g.text(value, x, y, size, 'formula', {font: 'math', color, a, align});
}

export function numberText(
  g: Stage,
  value: string,
  x: number,
  y: number,
  size = 42,
  a = 1,
  align: 'left' | 'center' | 'right' = 'center',
  color: string = P.gold,
) {
  g.text(value, x, y, size, 'number', {font: 'math', color, a, align, weight: 700});
}

export function mono(
  g: Stage,
  value: string,
  x: number,
  y: number,
  size = 24,
  a = 1,
  align: 'left' | 'center' | 'right' = 'left',
  color: string = P.white,
) {
  g.text(value, x, y, size, 'sample', {font: 'mono', color, a, align});
}

export function source(g: Stage, value: string, a = 1) {
  g.text(value, 1828, 860, 19, 'source', {align: 'right', color: P.gloss, a: a * 0.78});
}

// Luminous adjacent-hue data tile (replaces legacy glass cards).
export function tile(
  g: Stage,
  box: Bounds,
  fill: string,
  fill2: string,
  {
    dir = 'x',
    line = fill2,
    st = 1.4,
    a = 1,
    main = true,
  }: {dir?: 'x' | 'y'; line?: string; st?: number; a?: number; main?: boolean} = {},
) {
  g.gradRect(box, fill, fill2, {dir, line, st, a, main});
}

// Crisp open-canvas hairline frame with a luminous top accent strip (no translucent box fill).
export function framePanel(
  g: Stage,
  box: Bounds,
  accent: string,
  accent2: string,
  a = 1,
  main = true,
) {
  if (a <= 0) return;
  const [x, y, w, h] = box;
  g.rect([x, y, w, h], P.axis, 1.4, a * 0.72, main);
  g.gradRect([x, y, w, 5], accent, accent2, {dir: 'x', line: accent2, st: 0, a, main});
}

export function checkMark(g: Stage, x: number, y: number, s: number, a: number, color: string = P.green) {
  g.path([[x - s, y], [x - s * 0.28, y + s * 0.72], [x + s, y - s * 0.78]], color, 4.5, a);
}

export function crossMark(g: Stage, x: number, y: number, s: number, a: number, color: string = P.coral) {
  g.path([[x - s * 0.72, y - s * 0.72], [x + s * 0.72, y + s * 0.72]], color, 4.5, a);
  g.path([[x + s * 0.72, y - s * 0.72], [x - s * 0.72, y + s * 0.72]], color, 4.5, a);
}

export function bracket(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  a: number,
  main = false,
) {
  const d = 16;
  g.path([[x + d, y], [x, y], [x, y + h], [x + d, y + h]], color, 2.8, a, main);
  g.path([[x + w - d, y], [x + w, y], [x + w, y + h], [x + w - d, y + h]], color, 2.8, a, main);
}
