import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
export type Heading = readonly [cue: string, chinese: string, english: string];

export function headings(g: Stage, b: Clock, lines: readonly Heading[], color: string) {
  lines.forEach(([cue, chinese, english], i) => {
    // Clear the previous inscription before exposing the next on the same baseline.
    const first = b.row.cues[cue];
    const next = lines[i + 1];
    const enter = ease((b.frame - first) / 18);
    const leave = next ? ease((b.frame - b.row.cues[next[0]] + 13) / 13) : 0;
    const a = enter * (1 - leave);
    g.line([244, 80, 244, 153], color, 4, a);
    g.text(chinese, 272, 99, 42, 'anchor', {align: 'left', a});
    g.text(english, 274, 151, 26, 'anchor', {align: 'left', font: 'math', a});
  });
}

export function math(g: Stage, value: string, x: number, y: number, size = 32, a = 1) {
  g.text(value, x, y, size, 'formula', {font: 'math', a});
}

export function trace(fn: (u: number) => Point, end = 1, samples = 80): Point[] {
  return Array.from({length: samples + 1}, (_, i) => fn(end * i / samples));
}

export function section(g: Stage, x: number, y: number, text: string, color: string, a = 1) {
  g.line([x, y - 12, x, y + 12], color, 4, a);
  g.text(text, x + 22, y, 26, 'anchor', {align: 'left', a});
}

export function source(g: Stage, credit: string, a = 1) {
  g.text(credit, 1668, 841, 20, 'source', {align: 'right', a});
}

export function ledger(g: Stage, x: number, y: number, width: number, lengths: number[], color: string, a: number) {
  lengths.forEach((l, i) => g.line([x, y + 19*i, x + width*l, y + 19*i], color, 3, a));
}

export function along(a: Point, b: Point, t: number): Point {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
}
