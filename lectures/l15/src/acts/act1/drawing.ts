import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix};
export type Point = [number, number];
export type Painter = (g: Stage, clock: Clock) => void;

// Interpolate between the named word onsets, including across long spoken clauses.
export function travel(b: Clock, from: string, to: string) {
  const cues = b.row.cues;
  return ease((b.frame - cues[from]) / (cues[to] - cues[from]));
}

type Heading = readonly [cue: string, chinese: string, english: string];
export function headings(g: Stage, b: Clock, phrases: readonly Heading[]) {
  phrases.forEach(([cue, zh, en], i) => {
    const next = phrases[i + 1];
    const fadeOut = next ? ease((b.row.cues[next[0]] - b.frame) / 17) : 1;
    const a = b.fade(cue, .35) * fadeOut;
    g.text(zh + ' · ' + en, 960, 118, 37, 'anchor', {a});
  });
}

export function type(g: Stage, value: string, x: number, y: number, size = 30,
    a = 1, align: 'left' | 'center' | 'right' = 'center', color: string = P.white) {
  g.text(value, x, y, size, 'formula', {font: 'math', color, a, align});
}

export function code(g: Stage, value: string, x: number, y: number, size = 25, a = 1) {
  g.text(value, x, y, size, 'sample', {font: 'mono', a, align: 'left'});
}

export function source(g: Stage, value: string, a = 1) {
  g.text(value, 1676, 849, 20, 'source', {align: 'right', a});
}

export function ruleLines(g: Stage, x: number, y: number, widths: number[],
    spacing: number, color: string, a: number, thickness = 4) {
  widths.forEach((width, i) => g.line([x, y + i * spacing, x + width, y + i * spacing], color, thickness, a));
}

export function check(g: Stage, x: number, y: number, s: number, a: number) {
  g.path([[x-s, y], [x-s*.27, y+s*.72], [x+s, y-s*.8]], P.green, 5, a);
}

export function bracket(g: Stage, x: number, y: number, w: number, h: number,
    color: string, a: number) {
  const d = 15;
  g.path([[x+d,y], [x,y], [x,y+h], [x+d,y+h]], color, 3, a);
  g.path([[x+w-d,y], [x+w,y], [x+w,y+h], [x+w-d,y+h]], color, 3, a);
}
